import Geolocation from '@react-native-community/geolocation';
import { PermissionsAndroid, Platform } from 'react-native';

export interface DetectedCoords {
  latitude: number;
  longitude: number;
}

export interface ReverseGeocodedPlace {
  areaLocality: string;
  city: string;
  district: string;
  state: string;
  displayLabel: string;
}

const reverseGeoCache = new Map<string, ReverseGeocodedPlace>();

function coordsCacheKey(latitude: number, longitude: number): string {
  return `${latitude.toFixed(4)},${longitude.toFixed(4)}`;
}

async function ensureLocationPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return true;
  }

  const fineGranted = await PermissionsAndroid.check(
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
  );
  if (fineGranted) return true;

  const coarseGranted = await PermissionsAndroid.check(
    PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
  );
  if (coarseGranted) return true;

  const result = await PermissionsAndroid.requestMultiple([
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
  ]);

  return (
    result[PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION] ===
      PermissionsAndroid.RESULTS.GRANTED ||
    result[PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION] ===
      PermissionsAndroid.RESULTS.GRANTED
  );
}

function getPositionPromise(enableHighAccuracy: boolean): Promise<DetectedCoords> {
  return new Promise((resolve, reject) => {
    Geolocation.getCurrentPosition(
      pos => {
        resolve({
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
        });
      },
      err => {
        reject(new Error(err?.message || 'Unable to detect GPS location.'));
      },
      {
        enableHighAccuracy,
        timeout: enableHighAccuracy ? 12000 : 15000,
        maximumAge: 0,
      },
    );
  });
}

export async function detectCurrentCoordinates(): Promise<DetectedCoords> {
  const granted = await ensureLocationPermission();
  if (!granted) {
    throw new Error(
      'Location permission denied. Please enable location access in Settings or select city manually.',
    );
  }

  if (Platform.OS === 'android') {
    Geolocation.setRNConfiguration({
      skipPermissionRequests: false,
      authorizationLevel: 'whenInUse',
      locationProvider: 'auto',
    });
  }

  try {
    return await getPositionPromise(true);
  } catch (primaryErr) {
    // Fallback to Android LocationManager if auto/high-accuracy GPS fails indoors
    if (Platform.OS === 'android') {
      Geolocation.setRNConfiguration({
        skipPermissionRequests: false,
        authorizationLevel: 'whenInUse',
        locationProvider: 'android',
      });
      try {
        return await getPositionPromise(true);
      } catch {
        // Fall through to coarse attempt below
      }
    }
    try {
      return await getPositionPromise(false);
    } catch (fallbackErr) {
      const rawMsg =
        (fallbackErr instanceof Error ? fallbackErr.message : '') ||
        (primaryErr instanceof Error ? primaryErr.message : '');
      if (rawMsg.toLowerCase().includes('no location provider available')) {
        throw new Error(
          'Please turn on Location (GPS) in your phone settings and try again.',
        );
      }
      throw fallbackErr instanceof Error
        ? fallbackErr
        : new Error(rawMsg || 'Could not detect location.');
    }
  }
}

export function isDefaultEmulatorCoords(
  latitude?: number | null,
  longitude?: number | null,
): boolean {
  return (
    latitude != null &&
    longitude != null &&
    Math.abs(latitude - 37.421998) < 0.002 &&
    Math.abs(longitude + 122.084) < 0.002
  );
}

export function hasValidGpsCoords(
  latitude?: number | null,
  longitude?: number | null,
): boolean {
  return (
    latitude != null &&
    longitude != null &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    (latitude !== 0 || longitude !== 0)
  );
}

export function formatCoordsShort(latitude: number, longitude: number): string {
  return `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
}

function buildDisplayLabel(parts: string[]): string {
  const unique: string[] = [];
  for (const part of parts) {
    const clean = part.trim();
    if (!clean) continue;
    if (!unique.some(u => u.toLowerCase() === clean.toLowerCase())) {
      unique.push(clean);
    }
  }
  return unique.slice(0, 2).join(', ');
}

async function fetchJsonWithTimeout<T>(
  url: string,
  headers?: Record<string, string>,
  timeoutMs = 5000,
): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers,
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Resolves GPS coordinates into a human-readable locality/city/state label.
 * Never throws; returns null if offline or geocoder is unavailable.
 */
export async function reverseGeocodeCoordinates(
  latitude: number,
  longitude: number,
): Promise<ReverseGeocodedPlace | null> {
  if (!hasValidGpsCoords(latitude, longitude)) {
    return null;
  }

  const key = coordsCacheKey(latitude, longitude);
  const cached = reverseGeoCache.get(key);
  if (cached) {
    return cached;
  }

  const nominatimUrl = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
    String(latitude),
  )}&lon=${encodeURIComponent(String(longitude))}&zoom=14&addressdetails=1`;

  const nomData = await fetchJsonWithTimeout<{
    address?: {
      suburb?: string;
      neighbourhood?: string;
      locality?: string;
      village?: string;
      town?: string;
      city?: string;
      state_district?: string;
      county?: string;
      state?: string;
    };
  }>(nominatimUrl, {
    Accept: 'application/json',
    'Accept-Language': 'en',
    'User-Agent': 'StridenexBlue/1.0',
  });

  if (nomData?.address) {
    const a = nomData.address;
    const area = a.suburb || a.neighbourhood || a.locality || '';
    const city =
      a.city || a.town || a.village || a.state_district || a.county || '';
    const district = a.state_district || a.county || '';
    const state = a.state || '';
    const displayLabel = buildDisplayLabel(
      area && city ? [area, city] : [city || area, state],
    );

    if (displayLabel) {
      const place: ReverseGeocodedPlace = {
        areaLocality: buildDisplayLabel([area, city]) || displayLabel,
        city,
        district,
        state,
        displayLabel,
      };
      reverseGeoCache.set(key, place);
      return place;
    }
  }

  const bdcUrl = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(
    String(latitude),
  )}&longitude=${encodeURIComponent(String(longitude))}&localityLanguage=en`;

  const bdcData = await fetchJsonWithTimeout<{
    locality?: string;
    city?: string;
    principalSubdivision?: string;
  }>(bdcUrl, { Accept: 'application/json' });

  if (bdcData) {
    const area = bdcData.locality || '';
    const city = bdcData.city || bdcData.locality || '';
    const state = bdcData.principalSubdivision || '';
    const displayLabel = buildDisplayLabel(
      area && city && area.toLowerCase() !== city.toLowerCase()
        ? [area, city]
        : [city || area, state],
    );
    if (displayLabel) {
      const place: ReverseGeocodedPlace = {
        areaLocality: displayLabel,
        city,
        district: '',
        state,
        displayLabel,
      };
      reverseGeoCache.set(key, place);
      return place;
    }
  }

  return null;
}
