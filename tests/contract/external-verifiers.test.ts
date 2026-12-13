import { describe, expect, it, vi } from 'vitest';
import { CompositeExternalVerifier } from '@/infrastructure/data-sources/composite-external-verifier';
import { verifyLocationWeather } from '@/infrastructure/data-sources/nws-weather-verifier';
import { parseCoordinatePair } from '@/infrastructure/data-sources/weather-schemas';
import { verifyMedicationWithOpenFda } from '@/infrastructure/data-sources/openfda-medication-verifier';

function readUrlInput(input: string | URL | Request): string {
  if (typeof input === 'string') {
    return input;
  }
  return input instanceof URL ? input.href : input.url;
}

function mockWeatherFetch(input: string | URL | Request): Promise<Response> {
  const url = readUrlInput(input);
  if (url.includes('geocoding-api.open-meteo.com')) {
    return Promise.resolve(
      new Response(
        JSON.stringify({
          results: [{ name: 'Austin', country_code: 'US', latitude: 30.2672, longitude: -97.7431 }],
        }),
        { status: 200 },
      ),
    );
  }
  if (url.includes('api.open-meteo.com/v1/forecast')) {
    return Promise.resolve(
      new Response(
        JSON.stringify({
          current: { temperature_2m: 18.5, precipitation: 12.4, wind_speed_10m: 38 },
        }),
        { status: 200 },
      ),
    );
  }
  if (url.includes('api.weather.gov/alerts/active')) {
    return Promise.resolve(
      new Response(
        JSON.stringify({
          features: [{ properties: { headline: 'Flash Flood Warning issued for Travis County' } }],
        }),
        { status: 200 },
      ),
    );
  }
  return Promise.resolve(new Response('{}', { status: 404 }));
}

describe('external data source verifiers', () => {
  it('verifies OpenFDA boxed warning, general warning, and fallback error states', async () => {
    const boxedFetch: typeof fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          results: [
            {
              openfda: { generic_name: ['WARFARIN SODIUM'] },
              boxed_warning: ['WARNING: BLEEDING RISK.'],
            },
          ],
        }),
        { status: 200 },
      ),
    );
    const boxed = await verifyMedicationWithOpenFda({
      drugName: 'Warfarin 5mg',
      timeoutMs: 2000,
      nowIso: '2026-11-28T00:00:00.000Z',
      fetchFn: boxedFetch,
    });
    expect(boxed.verificationStatus).toBe('VERIFIED');
    expect(boxed.finding).toContain('BLEEDING RISK');

    const warnFetch: typeof fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ results: [{ warnings: ['Do not exceed daily limit.'] }] }), {
        status: 200,
      }),
    );
    const warn = await verifyMedicationWithOpenFda({
      drugName: 'Tylenol',
      timeoutMs: 2000,
      nowIso: '2026-11-28T00:00:00.000Z',
      fetchFn: warnFetch,
    });
    expect(warn.finding).toContain('Do not exceed daily limit');

    const emptyFetch: typeof fetch = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ results: [] }), { status: 200 }));
    expect(
      (
        await verifyMedicationWithOpenFda({
          drugName: 'UnknownPill',
          timeoutMs: 1000,
          nowIso: '2026-11-28T00:00:00.000Z',
          fetchFn: emptyFetch,
        })
      ).verificationStatus,
    ).toBe('UNVERIFIED');

    const httpErrFetch: typeof fetch = vi.fn().mockResolvedValue(new Response('{}', { status: 503 }));
    expect(
      (
        await verifyMedicationWithOpenFda({
          drugName: 'Ibuprofen',
          timeoutMs: 1000,
          nowIso: '2026-11-28T00:00:00.000Z',
          fetchFn: httpErrFetch,
        })
      ).sourceType,
    ).toBe('UNAVAILABLE_FALLBACK');

    const basicLabelFetch: typeof fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ results: [{ openfda: { generic_name: ['ASPIRIN'] } }] }), {
        status: 200,
      }),
    );
    const basicLabel = await verifyMedicationWithOpenFda({
      drugName: 'Aspirin',
      timeoutMs: 1000,
      nowIso: '2026-11-28T00:00:00.000Z',
      fetchFn: basicLabelFetch,
    });
    expect(basicLabel.finding).toContain('Verified active FDA drug label record for ASPIRIN');

    const networkErrFetch: typeof fetch = vi.fn().mockRejectedValue(new Error('dns timeout'));
    expect(
      (
        await verifyMedicationWithOpenFda({
          drugName: 'Aspirin',
          timeoutMs: 1000,
          nowIso: '2026-11-28T00:00:00.000Z',
          fetchFn: networkErrFetch,
        })
      ).sourceType,
    ).toBe('UNAVAILABLE_FALLBACK');

    expect(
      (
        await verifyMedicationWithOpenFda({
          drugName: 'X',
          timeoutMs: 1000,
          nowIso: '2026-11-28T00:00:00.000Z',
        })
      ).verificationStatus,
    ).toBe('UNVERIFIED');
  });

  it('geocodes location, aggregates NWS/Open-Meteo, and falls back on network/empty geocode', async () => {
    const fetchMock = vi.fn(mockWeatherFetch) as unknown as typeof fetch;
    const record = await verifyLocationWeather({
      location: 'Austin, TX',
      timeoutMs: 2000,
      nowIso: '2026-11-28T00:00:00.000Z',
      fetchFn: fetchMock,
    });
    expect(record.verificationStatus).toBe('VERIFIED');
    expect(record.finding).toContain('Flash Flood Warning');

    const noGeoFetch: typeof fetch = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ results: [] }), { status: 200 }));
    expect(
      (
        await verifyLocationWeather({
          location: 'NowhereCity',
          timeoutMs: 1000,
          nowIso: '2026-11-28T00:00:00.000Z',
          fetchFn: noGeoFetch,
        })
      ).verificationStatus,
    ).toBe('UNVERIFIED');

    const errGeoFetch: typeof fetch = vi.fn().mockRejectedValue(new Error('offline'));
    expect(
      (
        await verifyLocationWeather({
          location: 'Austin, TX',
          timeoutMs: 1000,
          nowIso: '2026-11-28T00:00:00.000Z',
          fetchFn: errGeoFetch,
        })
      ).sourceType,
    ).toBe('UNAVAILABLE_FALLBACK');

    expect(
      (
        await verifyLocationWeather({
          location: 'A',
          timeoutMs: 1000,
          nowIso: '2026-11-28T00:00:00.000Z',
        })
      ).verificationStatus,
    ).toBe('UNVERIFIED');

    expect(
      (
        await verifyLocationWeather({
          location: '---',
          timeoutMs: 1000,
          nowIso: '2026-11-28T00:00:00.000Z',
        })
      ).verificationStatus,
    ).toBe('UNVERIFIED');

    const badGeoStatus: typeof fetch = vi.fn().mockResolvedValue(new Response('{}', { status: 500 }));
    expect(
      (
        await verifyLocationWeather({
          location: 'Dallas, TX',
          timeoutMs: 1000,
          nowIso: '2026-11-28T00:00:00.000Z',
          fetchFn: badGeoStatus,
        })
      ).sourceType,
    ).toBe('UNAVAILABLE_FALLBACK');

    const nonUsFetch = vi.fn((input: string | URL | Request) => {
      const url = readUrlInput(input);
      if (url.includes('geocoding-api')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              results: [{ name: 'Toronto', country_code: 'CA', latitude: 43.65, longitude: -79.38 }],
            }),
            { status: 200 },
          ),
        );
      }
      return Promise.resolve(new Response('{}', { status: 500 }));
    }) as unknown as typeof fetch;

    const controller = new AbortController();
    const caRes = await verifyLocationWeather({
      location: 'Toronto',
      timeoutMs: 1000,
      nowIso: '2026-11-28T00:00:00.000Z',
      fetchFn: nonUsFetch,
      signal: controller.signal,
    });
    expect(caRes.finding).toContain('Verified coordinates for Toronto');

    const nwsDownUsFetch = vi.fn((input: string | URL | Request) => {
      const url = readUrlInput(input);
      if (url.includes('geocoding-api')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              results: [{ name: 'Austin', country_code: 'US', latitude: 30.26, longitude: -97.74 }],
            }),
            { status: 200 },
          ),
        );
      }
      if (url.includes('api.weather.gov')) {
        return Promise.resolve(new Response('{}', { status: 500 }));
      }
      return Promise.resolve(new Response(JSON.stringify({ current: { temperature_2m: 22 } }), { status: 200 }));
    }) as unknown as typeof fetch;
    const partialWeather = await verifyLocationWeather({
      location: 'Austin, TX',
      timeoutMs: 1000,
      nowIso: '2026-11-28T00:00:00.000Z',
      fetchFn: nwsDownUsFetch,
    });
    expect(partialWeather.finding).toContain('No active NWS alerts returned');

    const forecastThrowFetch = vi.fn((input: string | URL | Request) => {
      const url = readUrlInput(input);
      if (url.includes('geocoding-api')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({ results: [{ name: 'Austin', country_code: 'US', latitude: 30.26, longitude: -97.74 }] }),
            { status: 200 },
          ),
        );
      }
      if (url.includes('api.open-meteo.com/v1/forecast')) {
        return Promise.reject(new Error('Forecast timeout'));
      }
      return Promise.resolve(
        new Response(
          JSON.stringify({
            features: [{ properties: { event: 'Flood Advisory' } }, { properties: {} }],
          }),
          { status: 200 },
        ),
      );
    }) as unknown as typeof fetch;
    const partialAfterForecastThrow = await verifyLocationWeather({
      location: 'Austin, TX',
      timeoutMs: 1000,
      nowIso: '2026-11-28T00:00:00.000Z',
      fetchFn: forecastThrowFetch,
    });
    expect(partialAfterForecastThrow.finding).toContain('Flood Advisory');

    const nullFeaturesFetch = vi.fn((input: string | URL | Request) => {
      const url = readUrlInput(input);
      if (url.includes('geocoding-api')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({ results: [{ name: 'Austin', country_code: 'US', latitude: 30.26, longitude: -97.74 }] }),
            { status: 200 },
          ),
        );
      }
      if (url.includes('api.weather.gov')) {
        return Promise.resolve(new Response(JSON.stringify({}), { status: 200 }));
      }
      return Promise.resolve(new Response(JSON.stringify({ current: { temperature_2m: 20 } }), { status: 200 }));
    }) as unknown as typeof fetch;
    const nullFeaturesRes = await verifyLocationWeather({
      location: 'Austin, TX',
      timeoutMs: 1000,
      nowIso: '2026-11-28T00:00:00.000Z',
      fetchFn: nullFeaturesFetch,
    });
    expect(nullFeaturesRes.finding).toContain('No active NWS alerts');

    const nwsThrowUsFetch = vi.fn((input: string | URL | Request) => {
      const url = readUrlInput(input);
      if (url.includes('geocoding-api')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              results: [{ name: 'Austin', country_code: 'US', latitude: 30.26, longitude: -97.74 }],
            }),
            { status: 200 },
          ),
        );
      }
      if (url.includes('api.weather.gov')) {
        return Promise.reject(new Error('NWS connection reset'));
      }
      return Promise.resolve(new Response(JSON.stringify({ current: { temperature_2m: 22 } }), { status: 200 }));
    }) as unknown as typeof fetch;
    const partialAfterNwsThrow = await verifyLocationWeather({
      location: 'Austin, TX',
      timeoutMs: 1000,
      nowIso: '2026-11-28T00:00:00.000Z',
      fetchFn: nwsThrowUsFetch,
    });
    expect(partialAfterNwsThrow.verificationStatus).toBe('VERIFIED');
    expect(partialAfterNwsThrow.finding).toContain('No active NWS alerts returned');
  });

  it('runs bounded concurrent verification when enabled and skips when disabled', async () => {
    const disabled = new CompositeExternalVerifier({ enabled: false, timeoutMs: 1000 });
    expect(
      await disabled.verifyClaims({
        claims: [],
        medications: ['Tylenol'],
        locations: ['Austin'],
        nowIso: '2026-11-28T00:00:00.000Z',
      }),
    ).toHaveLength(0);

    const fetchMock = vi.fn(mockWeatherFetch) as unknown as typeof fetch;
    const enabled = new CompositeExternalVerifier({
      enabled: true,
      timeoutMs: 2000,
      fetchFn: fetchMock,
    });
    const results = await enabled.verifyClaims({
      claims: [],
      medications: ['Aspirin', 'aspirin ', 'Warfarin', 'Ibuprofen', 'Tylenol'],
      locations: ['Austin, TX', 'austin, tx', 'Dallas, TX', 'Houston, TX'],
      nowIso: '2026-11-28T00:00:00.000Z',
    });
    expect(results).toHaveLength(5);

    const punctOnly = await verifyMedicationWithOpenFda({
      drugName: '---',
      timeoutMs: 1000,
      nowIso: '2026-11-28T00:00:00.000Z',
    });
    expect(punctOnly.claimId).toBe('fda-unknown');
    expect(punctOnly.verificationStatus).toBe('UNVERIFIED');

    vi.stubGlobal('fetch', mockWeatherFetch);
    const defaultFetchVerifier = new CompositeExternalVerifier({ enabled: true, timeoutMs: 1000 });
    const withSignal = await defaultFetchVerifier.verifyClaims({
      claims: [],
      medications: ['Warfarin'],
      locations: ['Austin, TX'],
      nowIso: '2026-11-28T00:00:00.000Z',
      signal: new AbortController().signal,
    });
    expect(withSignal).toHaveLength(2);
    vi.unstubAllGlobals();
  });

  it('produces dosage-distinct claimIds and safely rejects malformed upstream JSON payloads', async () => {
    const fdaMock: typeof fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          results: [{ boxed_warning: ['WARNING: Dose dependent bleeding risk.'] }],
        }),
        { status: 200 },
      ),
    );
    const dose5 = await verifyMedicationWithOpenFda({
      drugName: 'Warfarin 5mg',
      timeoutMs: 1000,
      nowIso: '2026-11-28T00:00:00.000Z',
      fetchFn: fdaMock,
    });
    const dose10 = await verifyMedicationWithOpenFda({
      drugName: 'Warfarin 10mg',
      timeoutMs: 1000,
      nowIso: '2026-11-28T00:00:00.000Z',
      fetchFn: fdaMock,
    });
    expect(dose5.claimId).toBe('fda-warfarin-5mg');
    expect(dose10.claimId).toBe('fda-warfarin-10mg');
    expect(dose5.claimId).not.toBe(dose10.claimId);

    const malformedFda = await verifyMedicationWithOpenFda({
      drugName: 'Warfarin',
      timeoutMs: 1000,
      nowIso: '2026-11-28T00:00:00.000Z',
      fetchFn: vi.fn().mockResolvedValue(new Response(JSON.stringify({ results: 'corrupt' }), { status: 200 })),
    });
    expect(malformedFda.sourceType).toBe('UNAVAILABLE_FALLBACK');
    expect(malformedFda.verificationStatus).toBe('UNVERIFIED');

    const malformedGeo = await verifyLocationWeather({
      location: 'Austin, TX',
      timeoutMs: 1000,
      nowIso: '2026-11-28T00:00:00.000Z',
      fetchFn: vi
        .fn()
        .mockResolvedValue(new Response(JSON.stringify({ results: [{ latitude: 'bad' }] }), { status: 200 })),
    });
    expect(malformedGeo.sourceType).toBe('UNAVAILABLE_FALLBACK');
    expect(malformedGeo.verificationStatus).toBe('UNVERIFIED');

    const malformedWeatherPayloadFetch = vi.fn((input: string | URL | Request) => {
      const url = readUrlInput(input);
      if (url.includes('geocoding-api')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              results: [{ name: 'Dallas', country_code: 'US', latitude: 32.77, longitude: -96.79 }],
            }),
            { status: 200 },
          ),
        );
      }
      if (url.includes('api.open-meteo.com/v1/forecast')) {
        return Promise.resolve(new Response(JSON.stringify({ current: { temperature_2m: 'NaN' } }), { status: 200 }));
      }
      return Promise.resolve(new Response(JSON.stringify({ features: 'corrupt-nws' }), { status: 200 }));
    }) as unknown as typeof fetch;

    const degradedWeather = await verifyLocationWeather({
      location: 'Dallas, TX',
      timeoutMs: 1000,
      nowIso: '2026-11-28T00:00:00.000Z',
      fetchFn: malformedWeatherPayloadFetch,
    });
    expect(degradedWeather.claimId).toBe('wx-dallas-tx');
    expect(degradedWeather.verificationStatus).toBe('VERIFIED');
    expect(degradedWeather.finding).toContain('Verified coordinates for Dallas.');
    expect(degradedWeather.finding).toContain('No active NWS alerts returned');

    expect(parseCoordinatePair('30.2672, -97.7431')).toEqual({ latitude: 30.2672, longitude: -97.7431 });
    expect(parseCoordinatePair(' -33.8688 , 151.2093 ')).toEqual({ latitude: -33.8688, longitude: 151.2093 });
    expect(parseCoordinatePair('95.0, -97.7431')).toBeUndefined();
    expect(parseCoordinatePair('30.2672, 181.0')).toBeUndefined();
    expect(parseCoordinatePair('Austin, TX')).toBeUndefined();

    const directCoordUrls: string[] = [];
    const directCoordFetch = vi.fn((input: string | URL | Request) => {
      const url = readUrlInput(input);
      directCoordUrls.push(url);
      if (url.includes('api.open-meteo.com/v1/forecast')) {
        return Promise.resolve(
          new Response(JSON.stringify({ current: { temperature_2m: 22.1, precipitation: 0, wind_speed_10m: 12 } }), {
            status: 200,
          }),
        );
      }
      if (url.includes('api.weather.gov/alerts/active')) {
        return Promise.resolve(new Response(JSON.stringify({ features: [] }), { status: 200 }));
      }
      throw new Error(`Unexpected geocoding call for direct GPS coords: ${url}`);
    }) as unknown as typeof fetch;

    const gpsResult = await verifyLocationWeather({
      location: '30.2672, -97.7431',
      timeoutMs: 1000,
      nowIso: '2026-11-28T00:00:00.000Z',
      fetchFn: directCoordFetch,
    });
    expect(gpsResult.verificationStatus).toBe('VERIFIED');
    expect(gpsResult.finding).toContain('Current conditions near GPS (30.2672, -97.7431): 22.1°C');
    expect(directCoordUrls.some((url) => url.includes('geocoding-api.open-meteo.com'))).toBe(false);
    expect(directCoordUrls.some((url) => url.includes('point=30.2672,-97.7431'))).toBe(true);

    const outOfRangeGeoFallback = await verifyLocationWeather({
      location: '95.0, -97.7431',
      timeoutMs: 1000,
      nowIso: '2026-11-28T00:00:00.000Z',
      fetchFn: vi.fn().mockResolvedValue(new Response(JSON.stringify({ results: [] }), { status: 200 })),
    });
    expect(outOfRangeGeoFallback.verificationStatus).toBe('UNVERIFIED');
    expect(outOfRangeGeoFallback.finding).toContain('No geographic match found');
  });
});
