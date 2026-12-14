import Geolocation from '@react-native-community/geolocation';
import { PermissionsAndroid, Platform } from 'react-native';

export interface DetectedCoords {
  latitude: number;
  longitude: number;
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
        timeout: enableHighAccuracy ? 10000 : 15000,
        maximumAge: 60000,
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

  try {
    return await getPositionPromise(true);
  } catch {
    // Fallback to coarse/network location if fine GPS times out indoors
    return await getPositionPromise(false);
  }
}
