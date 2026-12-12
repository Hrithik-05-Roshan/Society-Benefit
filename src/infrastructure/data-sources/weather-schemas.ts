import { z } from 'zod';

const GeocodedPlaceSchema = z.object({
  name: z.string().min(1),
  country_code: z.string().nullish(),
  latitude: z.number(),
  longitude: z.number(),
});

export const GeocodingResponseSchema = z.object({
  results: z.array(GeocodedPlaceSchema).nullish(),
});

export const NwsAlertsResponseSchema = z.object({
  features: z
    .array(
      z.object({
        properties: z.object({ event: z.string().nullish(), headline: z.string().nullish() }).nullish(),
      }),
    )
    .nullish(),
});

export const OpenMeteoForecastResponseSchema = z.object({
  current: z
    .object({
      temperature_2m: z.number().nullish(),
      precipitation: z.number().nullish(),
      wind_speed_10m: z.number().nullish(),
    })
    .nullish(),
});

export type GeocodedPlace = z.infer<typeof GeocodedPlaceSchema>;
export type OpenMeteoForecastResponse = z.infer<typeof OpenMeteoForecastResponseSchema>;

const COORDINATE_PAIR_REGEX = /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/;

/** Parse `"lat, lon"` GPS coordinate pairs into validated WGS84 coordinates. */
export function parseCoordinatePair(
  location: string,
): { readonly latitude: number; readonly longitude: number } | undefined {
  const match = COORDINATE_PAIR_REGEX.exec(location);
  if (!match) {
    return undefined;
  }
  const latitude = Number(match[1]);
  const longitude = Number(match[2]);
  if (!(latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180)) {
    return undefined;
  }
  return { latitude, longitude };
}
