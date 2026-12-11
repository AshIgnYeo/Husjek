import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";
import { ensureLocationPermission, isNearby } from "./geo";
import { updateDriverLocation, updatePickupStatus } from "./store";

const TASK_NAME = "husjek-driver-location";
const TRIP_KEY = "husjek-active-trip";
const FINISHED = ["arrived", "completed", "cancelled"];

interface Trip {
  id: string;
  destLat: number;
  destLng: number;
  nearbySent: boolean;
}

// Must be defined at module scope so Android can run it while the app is in
// the background. Imported from index.ts before the app registers.
TaskManager.defineTask<{ locations: Location.LocationObject[] }>(TASK_NAME, async ({ data, error }) => {
  if (error || !data?.locations?.length) return;

  const raw = await AsyncStorage.getItem(TRIP_KEY);
  if (!raw) {
    await stopTracking();
    return;
  }
  const trip: Trip = JSON.parse(raw);
  const { latitude, longitude } = data.locations[data.locations.length - 1].coords;

  try {
    const status = await updateDriverLocation(trip.id, latitude, longitude);
    if (FINISHED.includes(status)) {
      await stopTracking();
      return;
    }
    if (!trip.nearbySent && status === "driving" && isNearby(latitude, longitude, trip.destLat, trip.destLng)) {
      await updatePickupStatus(trip.id, "nearby");
      await AsyncStorage.setItem(TRIP_KEY, JSON.stringify({ ...trip, nearbySent: true }));
    }
  } catch {
    // Network blips are expected while driving; the next update retries.
  }
});

/** Shares the driver's location until stopTracking is called, including with the screen off. */
export async function startTracking(pickupId: string, destLat: number, destLng: number) {
  await ensureLocationPermission();

  const raw = await AsyncStorage.getItem(TRIP_KEY);
  const previous: Trip | null = raw ? JSON.parse(raw) : null;
  const trip: Trip = {
    id: pickupId,
    destLat,
    destLng,
    nearbySent: previous?.id === pickupId ? previous.nearbySent : false,
  };
  await AsyncStorage.setItem(TRIP_KEY, JSON.stringify(trip));

  if (await Location.hasStartedLocationUpdatesAsync(TASK_NAME)) return;

  await Location.startLocationUpdatesAsync(TASK_NAME, {
    accuracy: Location.Accuracy.High,
    timeInterval: 5000,
    distanceInterval: 15,
    foregroundService: {
      notificationTitle: "Husjek",
      notificationBody: "Sharing your location until you arrive",
      notificationColor: "#10b981",
    },
  });
}

export async function stopTracking() {
  await AsyncStorage.removeItem(TRIP_KEY);
  try {
    if (await Location.hasStartedLocationUpdatesAsync(TASK_NAME)) {
      await Location.stopLocationUpdatesAsync(TASK_NAME);
    }
  } catch {
    // Already stopped.
  }
}
