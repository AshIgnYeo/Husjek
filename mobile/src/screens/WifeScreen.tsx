import { useCallback, useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { BounceIn, CarBounce, PulseRing, SlideUp } from "../components/Animations";
import LiveMap from "../components/LiveMap";
import { BigButton, Card, ErrorBanner, Header, StatusStep, TextButton, text } from "../components/ui";
import { formatDistance, getCurrentPosition, getDistanceMeters, reverseGeocode } from "../lib/geo";
import { requestNotificationPermission, sendNotification } from "../lib/notifications";
import {
  addSavedLocation,
  createPickupRequest,
  deleteSavedLocation,
  getActivePickup,
  getSavedLocations,
  subscribeToPickup,
  updatePickupStatus,
} from "../lib/store";
import { ACTIVE_STATUSES, supabase, type PickupRequest, type SavedLocation } from "../lib/supabase";
import { errorMessage, useOnForeground } from "../lib/useOnForeground";
import { colors } from "../theme";

type Screen = "idle" | "waiting" | "tracking";

function screenFor(status: PickupRequest["status"]): Screen {
  return status === "pending" ? "waiting" : "tracking";
}

export default function WifeScreen({ onSwitch }: { onSwitch: () => void }) {
  const [screen, setScreen] = useState<Screen>("idle");
  const [pickup, setPickupState] = useState<PickupRequest | null>(null);
  const [savedLocations, setSavedLocations] = useState<SavedLocation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newLocName, setNewLocName] = useState("");
  const [showAddLoc, setShowAddLoc] = useState(false);

  const pickupRef = useRef<PickupRequest | null>(null);
  const setPickup = (p: PickupRequest | null) => {
    pickupRef.current = p;
    setPickupState(p);
  };

  const sync = useCallback(async () => {
    try {
      const p = await getActivePickup();
      setPickup(p);
      setScreen(p ? screenFor(p.status) : "idle");
    } catch {
      // Offline; the next foreground or realtime event will catch up.
    }
  }, []);

  useEffect(() => {
    requestNotificationPermission().catch(() => {});
    sync();
    getSavedLocations().then(setSavedLocations).catch(() => {});
  }, [sync]);

  useOnForeground(sync);

  useEffect(() => {
    const channel = subscribeToPickup((updated) => {
      const current = pickupRef.current;
      if (current && updated.id === current.id) {
        const prev = current.status;
        setPickup(updated);
        if (prev === updated.status) return;

        if (updated.status === "accepted") {
          sendNotification("Pickup Accepted!", `Your driver is getting ready. ETA: ${updated.eta_minutes || "?"} min`);
          setScreen("tracking");
        } else if (updated.status === "driving") {
          sendNotification("Driver is on the way!", "Your driver has left and is heading to you.");
        } else if (updated.status === "nearby") {
          sendNotification("Driver is nearby!", "Almost there! Get ready.");
        } else if (updated.status === "arrived") {
          sendNotification("Driver has arrived!", "Your ride is here!");
          setPickup(null);
          setScreen("idle");
        } else if (updated.status === "cancelled") {
          setPickup(null);
          setScreen("idle");
        }
      } else if (!current && ACTIVE_STATUSES.includes(updated.status)) {
        setPickup(updated);
        setScreen(screenFor(updated.status));
      }
    });
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const requestPickup = async (address: string, lat: number, lng: number) => {
    setLoading(true);
    setError(null);
    try {
      const p = await createPickupRequest(address, lat, lng);
      setPickup(p);
      setScreen("waiting");
    } catch (e) {
      setError(errorMessage(e, "Failed to request pickup"));
    } finally {
      setLoading(false);
    }
  };

  const useCurrentLocation = async () => {
    setLoading(true);
    setError(null);
    try {
      const pos = await getCurrentPosition();
      const address = await reverseGeocode(pos.coords.latitude, pos.coords.longitude);
      await requestPickup(address, pos.coords.latitude, pos.coords.longitude);
    } catch (e) {
      setError(errorMessage(e, "Could not get location"));
    } finally {
      setLoading(false);
    }
  };

  const saveCurrentLocation = async () => {
    if (!newLocName.trim()) return;
    setLoading(true);
    try {
      const pos = await getCurrentPosition();
      const address = await reverseGeocode(pos.coords.latitude, pos.coords.longitude);
      const loc = await addSavedLocation(newLocName.trim(), address, pos.coords.latitude, pos.coords.longitude);
      setSavedLocations((prev) => [...prev, loc]);
      setNewLocName("");
      setShowAddLoc(false);
    } catch (e) {
      setError(errorMessage(e, "Failed to save location"));
    } finally {
      setLoading(false);
    }
  };

  const removeLocation = async (id: string) => {
    try {
      await deleteSavedLocation(id);
      setSavedLocations((prev) => prev.filter((l) => l.id !== id));
    } catch (e) {
      setError(errorMessage(e, "Failed to delete location"));
    }
  };

  const cancelPickup = async () => {
    if (!pickup) return;
    const id = pickup.id;
    setPickup(null);
    setScreen("idle");
    try {
      await updatePickupStatus(id, "cancelled");
    } catch (e) {
      setError(errorMessage(e, "Failed to cancel"));
      sync();
    }
  };

  const onTheWay = pickup ? pickup.status === "driving" || pickup.status === "nearby" : false;
  const distance =
    pickup?.driver_lat != null && pickup?.driver_lng != null
      ? getDistanceMeters(pickup.pickup_lat, pickup.pickup_lng, pickup.driver_lat, pickup.driver_lng)
      : null;

  return (
    <KeyboardAvoidingView style={styles.flex} behavior="height">
      <Header emoji="👸" title="Husjek" onSwitch={onSwitch} />
      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {screen === "idle" && (
          <BounceIn key="idle" style={styles.stack}>
            <View style={[styles.center, { marginBottom: 8 }]}>
              <Text style={[text.hero, { marginBottom: 16 }]}>🚗</Text>
              <Text style={text.title}>Need a ride?</Text>
              <Text style={text.subtitle}>Call your personal driver</Text>
            </View>

            <BigButton variant="pink" emoji="📍" label="Use current location" onPress={useCurrentLocation} loading={loading} />

            {savedLocations.length > 0 && (
              <View style={{ gap: 8 }}>
                <Text style={[text.small, { paddingHorizontal: 4 }]}>Saved locations</Text>
                {savedLocations.map((loc) => (
                  <View key={loc.id} style={styles.savedRow}>
                    <Pressable
                      onPress={() => requestPickup(loc.address, loc.lat, loc.lng)}
                      disabled={loading}
                      style={({ pressed }) => [
                        styles.saved,
                        { backgroundColor: pressed ? colors.cardPressed : colors.card, transform: [{ scale: pressed ? 0.98 : 1 }] },
                      ]}
                    >
                      <Text style={styles.savedName}>{loc.name}</Text>
                      <Text style={text.small} numberOfLines={1}>{loc.address}</Text>
                    </Pressable>
                    <Pressable onPress={() => removeLocation(loc.id)} style={styles.remove} hitSlop={6}>
                      {({ pressed }) => <Text style={{ color: pressed ? colors.red400 : colors.gray600, fontSize: 16 }}>x</Text>}
                    </Pressable>
                  </View>
                ))}
              </View>
            )}

            {!showAddLoc ? (
              <Pressable onPress={() => setShowAddLoc(true)} style={styles.addLoc}>
                {({ pressed }) => (
                  <Text style={{ color: pressed ? colors.white : colors.gray400, fontSize: 16 }}>+ Save current location</Text>
                )}
              </Pressable>
            ) : (
              <View style={styles.savedRow}>
                <TextInput
                  placeholder="Location name (e.g. Office)"
                  placeholderTextColor={colors.gray500}
                  value={newLocName}
                  onChangeText={setNewLocName}
                  style={styles.input}
                  autoFocus
                  returnKeyType="done"
                  onSubmitEditing={saveCurrentLocation}
                />
                <Pressable
                  onPress={saveCurrentLocation}
                  disabled={!newLocName.trim() || loading}
                  style={[styles.save, (!newLocName.trim() || loading) && { opacity: 0.5 }]}
                >
                  <Text style={styles.saveLabel}>Save</Text>
                </Pressable>
              </View>
            )}
          </BounceIn>
        )}

        {screen === "waiting" && pickup && (
          <BounceIn key="waiting" style={[styles.center, { gap: 24 }]}>
            <View style={styles.avatar}>
              <PulseRing color={colors.pinkSoft} />
              <Text style={{ fontSize: 48 }}>📱</Text>
            </View>
            <View style={styles.center}>
              <Text style={text.title}>Calling your driver...</Text>
              <Text style={[text.subtitle, { marginTop: 8 }]}>Waiting for him to accept</Text>
              <Text style={[styles.muted, { marginTop: 16, maxWidth: 280 }]} numberOfLines={1}>
                📍 {pickup.pickup_address}
              </Text>
            </View>
            <Pressable
              onPress={cancelPickup}
              style={({ pressed }) => [styles.cancel, { backgroundColor: pressed ? colors.gray700 : colors.gray800 }]}
            >
              <Text style={{ color: colors.white, fontSize: 16 }}>Cancel</Text>
            </Pressable>
          </BounceIn>
        )}

        {screen === "tracking" && pickup && (
          <SlideUp key="tracking" style={styles.stack}>
            <View style={styles.center}>
              <CarBounce>
                <Text style={[text.hero, { fontSize: 48, marginBottom: 16 }]}>
                  {pickup.status === "accepted" ? "🏠" : pickup.status === "nearby" ? "🚗💨" : "🚗"}
                </Text>
              </CarBounce>
              <Text style={text.title}>
                {pickup.status === "accepted" && "Driver is getting ready"}
                {pickup.status === "driving" && "On the way!"}
                {pickup.status === "nearby" && "Almost there!"}
              </Text>
              {pickup.eta_minutes && pickup.status === "accepted" ? (
                <Text style={text.subtitle}>Leaving in ~{pickup.eta_minutes} min</Text>
              ) : null}
            </View>

            {onTheWay && (
              <LiveMap
                pickupLat={pickup.pickup_lat}
                pickupLng={pickup.pickup_lng}
                driverLat={pickup.driver_lat}
                driverLng={pickup.driver_lng}
              />
            )}

            {distance !== null && onTheWay && (
              <Card>
                <Text style={text.bigNumber}>{formatDistance(distance)}</Text>
                <Text style={[text.small, { textAlign: "center", marginTop: 4 }]}>away from you</Text>
              </Card>
            )}

            <Card style={{ gap: 16 }}>
              <StatusStep
                done={["accepted", "driving", "nearby"].includes(pickup.status)}
                active={pickup.status === "accepted"}
                label="Pickup accepted"
              />
              <StatusStep done={onTheWay} active={pickup.status === "driving"} label="Driver has left" />
              <StatusStep done={pickup.status === "nearby"} active={pickup.status === "nearby"} label="Driver is nearby" />
            </Card>

            <Text style={[styles.muted, { textAlign: "center" }]} numberOfLines={1}>
              📍 Pickup: {pickup.pickup_address}
            </Text>

            <TextButton label="Cancel ride" onPress={cancelPickup} />
          </SlideUp>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 20, paddingBottom: 32 },
  center: { alignItems: "center" },
  stack: { width: "100%", maxWidth: 384, gap: 24 },
  muted: { color: colors.gray500, fontSize: 14 },
  avatar: { width: 128, height: 128, borderRadius: 64, backgroundColor: colors.pinkSoft, alignItems: "center", justifyContent: "center" },
  savedRow: { flexDirection: "row", gap: 8 },
  saved: { flex: 1, paddingVertical: 16, paddingHorizontal: 20, borderRadius: 12 },
  savedName: { color: colors.white, fontSize: 16, fontWeight: "500" },
  remove: { paddingHorizontal: 12, justifyContent: "center" },
  addLoc: { paddingVertical: 12, borderWidth: 1, borderStyle: "dashed", borderColor: colors.gray700, borderRadius: 12, alignItems: "center" },
  input: { flex: 1, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: colors.card, borderRadius: 12, color: colors.white, fontSize: 16 },
  save: { paddingHorizontal: 20, paddingVertical: 12, backgroundColor: colors.pink, borderRadius: 12, justifyContent: "center" },
  saveLabel: { color: colors.white, fontSize: 16, fontWeight: "500" },
  cancel: { paddingHorizontal: 32, paddingVertical: 12, borderRadius: 12 },
});
