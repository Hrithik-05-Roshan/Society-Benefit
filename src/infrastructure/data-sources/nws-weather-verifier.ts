import type { EvidenceRecord } from '@/shared/validation/triage-plan-schema';
import { createCombinedSignal, fetchValidatedJson } from './http-json';
import {
  GeocodingResponseSchema,
  NwsAlertsResponseSchema,
  OpenMeteoForecastResponseSchema,
  parseCoordinatePair,
  type GeocodedPlace,
  type OpenMeteoForecastResponse,
} from './weather-schemas';

function sanitizeLocation(location: string): string {
  return location
    .replace(/[^a-zA-Z0-9,\s.-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
}

function toWeatherSlug(value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'loc';
}

function buildWeatherFallback(location: string, nowIso: string, reason: string): EvidenceRecord {
  const slug = toWeatherSlug(sanitizeLocation(location));
  return {
    claimId: `wx-${slug}`,
    claimValue: location,
    sourceId: 'nws-open-meteo',
    sourceName: 'NWS Alerts & Open-Meteo Weather',
    sourceUrl: 'https://www.weather.gov/',
    sourceType: 'UNAVAILABLE_FALLBACK',
    retrievedAt: nowIso,
    verificationStatus: 'UNVERIFIED',
    freshnessStatus: 'UNAVAILABLE',
    finding: reason,
    conflicts: [],
    missingEvidence: ['Live weather alert feed unavailable; verify local radio/NWS alerts directly.'],
  };
}

async function fetchNwsAlerts(lat: number, lon: number, signal: AbortSignal, fetcher: typeof fetch): Promise<string[]> {
  const url = `https://api.weather.gov/alerts/active?point=${lat.toFixed(4)},${lon.toFixed(4)}`;
  const outcome = await fetchValidatedJson({
    url,
    headers: {
      Accept: 'application/geo+json',
      'User-Agent': 'CivicBridge/1.0 (civic-triage-verification)',
    },
    signal,
    fetcher,
    schema: NwsAlertsResponseSchema,
  });
  if (!outcome.ok) {
    return [];
  }
  return (outcome.data.features ?? [])
    .map((f) => f.properties?.headline ?? f.properties?.event)
    .filter((h): h is string => Boolean(h))
    .slice(0, 3);
}

async function safeFetchForecast(
  url: string,
  signal: AbortSignal,
  fetcher: typeof fetch,
): Promise<OpenMeteoForecastResponse> {
  try {
    const outcome = await fetchValidatedJson({
      url,
      signal,
      fetcher,
      schema: OpenMeteoForecastResponseSchema,
    });
    return outcome.ok ? outcome.data : {};
  } catch {
    return {};
  }
}

function formatCurrentConditions(placeName: string, current: OpenMeteoForecastResponse['current']): string {
  if (!current || current.temperature_2m === undefined || current.temperature_2m === null) {
    return `Verified coordinates for ${placeName}.`;
  }
  const wind = current.wind_speed_10m ?? 0;
  const precip = current.precipitation ?? 0;
  return `Current conditions near ${placeName}: ${String(current.temperature_2m)}°C, wind ${String(wind)} km/h, precip ${String(precip)} mm.`;
}

function formatNwsAlertsSummary(nwsAlerts: readonly string[]): string {
  return nwsAlerts.length > 0
    ? ` Active NWS alerts: ${nwsAlerts.join(' | ')}`
    : ' No active NWS alerts returned at coordinates.';
}

async function fetchConditionsSummary(
  place: GeocodedPlace,
  signal: AbortSignal,
  fetcher: typeof fetch,
  checkNwsAlerts: boolean,
): Promise<string> {
  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${String(place.latitude)}&longitude=${String(place.longitude)}&current=temperature_2m,precipitation,wind_speed_10m`;
  const [forecastData, nwsAlerts] = await Promise.all([
    safeFetchForecast(weatherUrl, signal, fetcher),
    checkNwsAlerts
      ? fetchNwsAlerts(place.latitude, place.longitude, signal, fetcher).catch(() => [])
      : Promise.resolve([]),
  ]);

  return `${formatCurrentConditions(place.name, forecastData.current)}${formatNwsAlertsSummary(nwsAlerts)}`;
}

function buildVerifiedWeatherRecord(originalLocation: string, nowIso: string, finding: string): EvidenceRecord {
  return {
    claimId: `wx-${toWeatherSlug(originalLocation)}`,
    claimValue: originalLocation,
    sourceId: 'nws-open-meteo',
    sourceName: 'NWS Alerts & Open-Meteo Weather',
    sourceUrl: 'https://api.weather.gov/',
    sourceType: 'LIVE_PUBLIC_API',
    retrievedAt: nowIso,
    verificationStatus: 'VERIFIED',
    freshnessStatus: 'LIVE',
    finding,
    conflicts: [],
    missingEvidence: [],
  };
}

async function lookupWeatherRecord(
  cleanLocation: string,
  originalLocation: string,
  nowIso: string,
  signal: AbortSignal,
  fetcher: typeof fetch,
): Promise<EvidenceRecord> {
  const coords = parseCoordinatePair(originalLocation);
  if (coords) {
    const label = `GPS (${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)})`;
    const finding = await fetchConditionsSummary({ name: label, ...coords }, signal, fetcher, true);
    return buildVerifiedWeatherRecord(originalLocation, nowIso, finding);
  }
  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleanLocation)}&count=1&format=json`;
  const outcome = await fetchValidatedJson({
    url: geoUrl,
    signal,
    fetcher,
    schema: GeocodingResponseSchema,
  });
  if (!outcome.ok) {
    const msg =
      outcome.kind === 'http'
        ? `Geocoding failed with status ${String(outcome.status)}.`
        : `Geocoding returned an unexpected payload structure for "${cleanLocation}".`;
    return buildWeatherFallback(cleanLocation, nowIso, msg);
  }
  const place = outcome.data.results?.[0];
  if (!place) {
    return buildWeatherFallback(cleanLocation, nowIso, `No geographic match found for "${cleanLocation}".`);
  }
  const finding = await fetchConditionsSummary(place, signal, fetcher, place.country_code === 'US');
  return buildVerifiedWeatherRecord(originalLocation, nowIso, finding);
}

export async function verifyLocationWeather(params: {
  readonly location: string;
  readonly timeoutMs: number;
  readonly nowIso: string;
  readonly fetchFn?: typeof fetch;
  readonly signal?: AbortSignal;
}): Promise<EvidenceRecord> {
  const cleanLocation = sanitizeLocation(params.location);
  if (cleanLocation.replace(/[^a-zA-Z0-9]/g, '').length < 2) {
    return buildWeatherFallback(params.location, params.nowIso, 'Location string insufficient for geocoding.');
  }

  const signal = createCombinedSignal(params.timeoutMs, params.signal);
  try {
    return await lookupWeatherRecord(cleanLocation, params.location, params.nowIso, signal, params.fetchFn ?? fetch);
  } catch {
    return buildWeatherFallback(
      cleanLocation,
      params.nowIso,
      `Live weather verification timed out or was unreachable for "${cleanLocation}".`,
    );
  }
}
