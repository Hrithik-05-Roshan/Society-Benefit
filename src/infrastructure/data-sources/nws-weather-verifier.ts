import type { EvidenceRecord } from '@/shared/validation/triage-plan-schema';

interface GeocodedPlace {
  readonly name: string;
  readonly country_code?: string;
  readonly latitude: number;
  readonly longitude: number;
}

interface GeocodingResponse {
  readonly results?: readonly GeocodedPlace[];
}

interface NwsAlertsResponse {
  readonly features?: ReadonlyArray<{
    readonly properties?: { readonly event?: string; readonly headline?: string };
  }>;
}

interface OpenMeteoForecastResponse {
  readonly current?: {
    readonly temperature_2m?: number;
    readonly precipitation?: number;
    readonly wind_speed_10m?: number;
  };
}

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
    missingEvidence: [
      'Live weather alert feed unavailable; verify local radio/NWS alerts directly.',
    ],
  };
}

async function fetchNwsAlerts(
  lat: number,
  lon: number,
  signal: AbortSignal,
  fetcher: typeof fetch,
): Promise<string[]> {
  const url = `https://api.weather.gov/alerts/active?point=${lat.toFixed(4)},${lon.toFixed(4)}`;
  const res = await fetcher(url, {
    headers: {
      Accept: 'application/geo+json',
      'User-Agent': 'CivicBridge/1.0 (civic-triage-verification)',
    },
    signal,
  });
  if (!res.ok) {
    return [];
  }
  const data = (await res.json()) as NwsAlertsResponse;
  return (data.features ?? [])
    .map((f) => f.properties?.headline ?? f.properties?.event)
    .filter((h): h is string => Boolean(h))
    .slice(0, 3);
}

async function fetchConditionsSummary(
  place: GeocodedPlace,
  signal: AbortSignal,
  fetcher: typeof fetch,
): Promise<string> {
  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${String(place.latitude)}&longitude=${String(place.longitude)}&current=temperature_2m,precipitation,wind_speed_10m`;
  const [forecastRes, nwsAlerts] = await Promise.all([
    fetcher(weatherUrl, { signal }),
    place.country_code === 'US'
      ? fetchNwsAlerts(place.latitude, place.longitude, signal, fetcher).catch(() => [])
      : Promise.resolve([]),
  ]);

  const forecastData = forecastRes.ok
    ? ((await forecastRes.json()) as OpenMeteoForecastResponse)
    : {};
  const temp = forecastData.current?.temperature_2m;
  const conditions =
    temp !== undefined
      ? `Current conditions near ${place.name}: ${String(temp)}°C, wind ${String(forecastData.current?.wind_speed_10m ?? 0)} km/h, precip ${String(forecastData.current?.precipitation ?? 0)} mm.`
      : `Verified coordinates for ${place.name}.`;
  const alerts =
    nwsAlerts.length > 0
      ? ` Active NWS alerts: ${nwsAlerts.join(' | ')}`
      : ' No active NWS alerts returned at coordinates.';
  return `${conditions}${alerts}`;
}

async function lookupWeatherRecord(
  cleanLocation: string,
  originalLocation: string,
  nowIso: string,
  signal: AbortSignal,
  fetcher: typeof fetch,
): Promise<EvidenceRecord> {
  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleanLocation)}&count=1&format=json`;
  const geoRes = await fetcher(geoUrl, { signal });
  if (!geoRes.ok) {
    return buildWeatherFallback(
      cleanLocation,
      nowIso,
      `Geocoding failed with status ${String(geoRes.status)}.`,
    );
  }
  const geoData = (await geoRes.json()) as GeocodingResponse;
  const place = geoData.results?.[0];
  if (!place) {
    return buildWeatherFallback(
      cleanLocation,
      nowIso,
      `No geographic match found for "${cleanLocation}".`,
    );
  }
  const finding = await fetchConditionsSummary(place, signal, fetcher);
  return {
    claimId: `wx-${toWeatherSlug(cleanLocation)}`,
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

export async function verifyLocationWeather(params: {
  readonly location: string;
  readonly timeoutMs: number;
  readonly nowIso: string;
  readonly fetchFn?: typeof fetch;
  readonly signal?: AbortSignal;
}): Promise<EvidenceRecord> {
  const cleanLocation = sanitizeLocation(params.location);
  if (cleanLocation.replace(/[^a-zA-Z0-9]/g, '').length < 2) {
    return buildWeatherFallback(
      params.location,
      params.nowIso,
      'Location string insufficient for geocoding.',
    );
  }

  const fetcher = params.fetchFn ?? fetch;
  const timeoutSignal = AbortSignal.timeout(params.timeoutMs);
  const signal = params.signal ? AbortSignal.any([params.signal, timeoutSignal]) : timeoutSignal;

  try {
    return await lookupWeatherRecord(
      cleanLocation,
      params.location,
      params.nowIso,
      signal,
      fetcher,
    );
  } catch {
    return buildWeatherFallback(
      cleanLocation,
      params.nowIso,
      `Live weather verification timed out or was unreachable for "${cleanLocation}".`,
    );
  }
}
