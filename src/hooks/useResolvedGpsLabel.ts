import { useEffect, useState } from 'react';
import { LocationMode } from '@/types';
import {
  formatCoordsShort,
  hasValidGpsCoords,
  reverseGeocodeCoordinates,
} from '@/utils/geolocation';

/**
 * Returns the human-readable current location string when GPS Auto-Detect is active.
 * Prefers saved areaLocality, otherwise reverse-geocodes (lat, lng) with a coordinate fallback.
 */
export function useResolvedGpsLabel(
  locationMode: LocationMode,
  latitude?: number | null,
  longitude?: number | null,
  areaLocality?: string | null,
): string | null {
  const isGps =
    locationMode === 'GPS Auto-Detect' && hasValidGpsCoords(latitude, longitude);
  const cleanArea = (areaLocality || '').trim();

  const [resolvedPlace, setResolvedPlace] = useState<string>('');

  useEffect(() => {
    let cancelled = false;
    if (!isGps || cleanArea || latitude == null || longitude == null) {
      setResolvedPlace('');
      return () => {
        cancelled = true;
      };
    }

    reverseGeocodeCoordinates(latitude, longitude).then(place => {
      if (!cancelled && place?.displayLabel) {
        setResolvedPlace(place.displayLabel);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [cleanArea, isGps, latitude, longitude]);

  if (!isGps || latitude == null || longitude == null) {
    return null;
  }
  if (cleanArea) {
    return cleanArea;
  }
  if (resolvedPlace) {
    return resolvedPlace;
  }
  return `GPS (${formatCoordsShort(latitude, longitude)})`;
}
