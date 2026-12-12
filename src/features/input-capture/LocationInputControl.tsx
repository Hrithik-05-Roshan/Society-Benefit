'use client';

import { Loader2, LocateFixed, MapPinOff } from 'lucide-react';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { safeLookup } from '@/shared/utilities/safe';
import { MAX_LOCATION_LENGTH } from '@/shared/validation/constants';

const GEO_OPTIONS: PositionOptions = {
  enableHighAccuracy: false,
  timeout: 10_000,
  maximumAge: 60_000,
};

const GEO_ERROR_MESSAGES: Readonly<Record<string, string>> = {
  '1': 'Location permission denied. Type your city or state below.',
  '2': 'Live GPS position is unavailable right now. Type your city or state below.',
  '3': 'Live location request timed out. Retry or type your city or state below.',
};

const emptySubscribe = () => () => undefined;

function getGeolocationApi(): Geolocation | undefined {
  if (typeof navigator === 'undefined') {
    return undefined;
  }
  return 'geolocation' in navigator ? navigator.geolocation : undefined;
}

function getButtonLabel(isLocating: boolean, geoSupported: boolean): string {
  if (isLocating) {
    return 'Detecting Location...';
  }
  return geoSupported ? 'Use Live Location' : 'GPS Unavailable (Type Area)';
}

function LocationButtonIcon(props: { readonly isLocating: boolean; readonly geoSupported: boolean }) {
  if (props.isLocating) {
    return <Loader2 className="h-4 w-4 animate-spin text-blue-700" aria-hidden="true" />;
  }
  if (props.geoSupported) {
    return <LocateFixed className="h-4 w-4 text-blue-700" aria-hidden="true" />;
  }
  return <MapPinOff className="h-4 w-4 text-slate-500" aria-hidden="true" />;
}

function LocationHeaderBar(props: {
  readonly isLocating: boolean;
  readonly geoSupported: boolean;
  readonly onDetect: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <label htmlFor="location-hint-input" className="text-sm font-semibold text-slate-900">
        City / State or Live Coordinates (Optional)
      </label>
      <button
        type="button"
        onClick={props.onDetect}
        disabled={!props.geoSupported || props.isLocating}
        aria-busy={props.isLocating}
        className="cb-cmd-btn"
      >
        <LocationButtonIcon isLocating={props.isLocating} geoSupported={props.geoSupported} />
        {getButtonLabel(props.isLocating, props.geoSupported)}
      </button>
    </div>
  );
}

interface LiveLocationControllerParams {
  readonly onChangeLocation: (next: string) => void;
  readonly requestSeqRef: React.RefObject<number>;
  readonly setIsLocating: (val: boolean) => void;
  readonly setStatusMessage: (msg: string) => void;
}

function executeGeolocationLookup(params: LiveLocationControllerParams): void {
  const geo = getGeolocationApi();
  if (!geo) {
    params.setStatusMessage('Browser geolocation is unavailable; type your city or state below.');
    return;
  }
  const activeSeq = params.requestSeqRef.current + 1;
  params.requestSeqRef.current = activeSeq;
  params.setIsLocating(true);
  params.setStatusMessage('Requesting device location for weather and hazard checks...');

  geo.getCurrentPosition(
    (position) => {
      if (params.requestSeqRef.current !== activeSeq) {
        return;
      }
      const coords = `${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)}`;
      params.onChangeLocation(coords);
      params.setIsLocating(false);
      params.setStatusMessage(`Live coordinates captured (${coords}). Weather & hazard checks will use this location.`);
    },
    (error) => {
      if (params.requestSeqRef.current !== activeSeq) {
        return;
      }
      const mapped = safeLookup(GEO_ERROR_MESSAGES, String(error.code));
      params.setIsLocating(false);
      params.setStatusMessage(mapped ?? 'Unable to retrieve live location; type your city or state below.');
    },
    GEO_OPTIONS,
  );
}

function useLiveLocation(onChangeLocation: (next: string) => void) {
  const [isLocating, setIsLocating] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const requestSeqRef = useRef(0);
  const geoSupported = useSyncExternalStore(
    emptySubscribe,
    () => Boolean(getGeolocationApi()),
    () => false,
  );

  useEffect(
    () => () => {
      requestSeqRef.current += 1;
    },
    [],
  );

  const detectLocation = () => {
    executeGeolocationLookup({ onChangeLocation, requestSeqRef, setIsLocating, setStatusMessage });
  };

  const cancelPendingLookup = () => {
    requestSeqRef.current += 1;
    setIsLocating(false);
  };

  return { isLocating, statusMessage, geoSupported, detectLocation, cancelPendingLookup };
}

/**
 * Location input field with progressive-enhancement browser geolocation capture and manual fallback.
 */
export function LocationInputControl(props: {
  readonly locationHint: string;
  readonly onChangeLocation: (next: string) => void;
}) {
  const liveLoc = useLiveLocation(props.onChangeLocation);
  return (
    <div className="space-y-1.5">
      <LocationHeaderBar
        isLocating={liveLoc.isLocating}
        geoSupported={liveLoc.geoSupported}
        onDetect={liveLoc.detectLocation}
      />
      <input
        id="location-hint-input"
        type="text"
        maxLength={MAX_LOCATION_LENGTH}
        value={props.locationHint}
        onChange={(e) => {
          liveLoc.cancelPendingLookup();
          props.onChangeLocation(e.target.value);
        }}
        placeholder="e.g., Austin, TX or 30.2672, -97.7431"
        className="cb-cmd-input min-h-10"
      />
      <span className="field-caption">Sirf public weather alerts aur storm warnings check karne ke liye.</span>
      {liveLoc.statusMessage && (
        <p className="text-xs text-slate-700" aria-live="polite">
          {liveLoc.statusMessage}
        </p>
      )}
    </div>
  );
}
