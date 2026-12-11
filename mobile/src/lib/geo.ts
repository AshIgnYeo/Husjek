import * as Location from "expo-location";

/** Distance between two points in metres (Haversine formula). */
export function getDistanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)}m`;
  return `${(meters / 1000).toFixed(1)}km`;
}

const NEARBY_THRESHOLD_METERS = 500;

export function isNearby(lat1: number, lng1: number, lat2: number, lng2: number): boolean {
  return getDistanceMeters(lat1, lng1, lat2, lng2) <= NEARBY_THRESHOLD_METERS;
}

export async function ensureLocationPermission(): Promise<void> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== "granted") {
    throw new Error("Location permission is needed. Turn it on for Husjek in Settings.");
  }
}

export async function getCurrentPosition(): Promise<Location.LocationObject> {
  await ensureLocationPermission();
  return Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
}

export async function reverseGeocode(lat: number, lng: number): Promise<string> {
  const fallback = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  try {
    const [place] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
    if (!place) return fallback;
    if (place.formattedAddress) return place.formattedAddress;
    const parts = [place.name, place.street, place.city, place.postalCode].filter(Boolean);
    return parts.length ? parts.join(", ") : fallback;
  } catch {
    return fallback;
  }
}
