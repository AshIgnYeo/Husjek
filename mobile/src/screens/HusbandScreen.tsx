import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { BounceIn, CarBounce, PulseRing, SlideUp } from "../components/Animations";
import { BigButton, Card, ErrorBanner, Header, TextButton, text } from "../components/ui";
import { formatDistance, getCurrentPosition, getDistanceMeters } from "../lib/geo";
import { requestNotificationPermission, sendNotification } from "../lib/notifications";
import { getActivePickup, subscribeToPickup, updatePickupStatus } from "../lib/store";
import { supabase, type PickupRequest } from "../lib/supabase";
import { startTracking, stopTracking } from "../lib/tracking";
import { errorMessage, useOnForeground } from "../lib/useOnForeground";
import { colors } from "../theme";

type Screen = "idle" | "incoming" | "accepted" | "driving";

export default function HusbandScreen({ onSwitch }: { onSwitch: () => void }) {
  const [screen, setScreenState] = useState<Screen>("idle");
  const [pickup, setPickupState] = useState<PickupRequest | null>(null);
  const [etaInput, setEtaInput] = useState("5");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Refs mirror state so the realtime handler always sees the latest values.
  const screenRef = useRef<Screen>("idle");
  const pickupRef = useRef<PickupRequest | null>(null);
  const setScreen = (s: Screen) => {
    screenRef.current = s;
    setScreenState(s);
  };
  const setPickup = (p: PickupRequest | null) => {
    pickupRef.current = p;
    setPickupState(p);
  };

  const sync = useCallback(async () => {
    try {
      const p = await getActivePickup();
      if (!p) {
        await stopTracking();
        setPickup(null);
        setScreen("idle");
        return;
      }
      setPickup(p);
      if (p.status === "pending") setScreen("incoming");
      else if (p.status === "accepted") setScreen("accepted");
      else {
        setScreen("driving");
        startTracking(p.id, p.pickup_lat, p.pickup_lng).catch((e) =>
          setError(errorMessage(e, "Could not share your location"))
        );
      }
    } catch {
      // Offline; the next foreground or realtime event will catch up.
    }
  }, []);

  useEffect(() => {
    requestNotificationPermission().catch(() => {});
    sync();
  }, [sync]);

  useOnForeground(sync);

  useEffect(() => {
    const channel = subscribeToPickup((updated) => {
      const current = pickupRef.current;
      if (updated.status === "pending" && screenRef.current === "idle") {
        setPickup(updated);
        setScreen("incoming");
        sendNotification("Pickup Request!", `She needs a ride from ${updated.pickup_address}`);
      } else if (current && updated.id === current.id) {
        if (updated.status === "cancelled") {
          stopTracking();
          setPickup(null);
          setScreen("idle");
          sendNotification("Ride Cancelled", "The pickup was cancelled.");
        } else {
          setPickup(updated);
        }
      }
    });
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const acceptPickup = async () => {
    if (!pickup) return;
    setLoading(true);
    setError(null);
    try {
      const pos = await getCurrentPosition();
      const eta = parseInt(etaInput, 10) || 5;
      const updated = await updatePickupStatus(pickup.id, "accepted", {
        driver_lat: pos.coords.latitude,
        driver_lng: pos.coords.longitude,
        eta_minutes: eta,
      });
      setPickup(updated);
      setScreen("accepted");
    } catch (e) {
      setError(errorMessage(e, "Failed to accept"));
    } finally {
      setLoading(false);
    }
  };

  const leaveNow = async () => {
    if (!pickup) return;
    setLoading(true);
    setError(null);
    try {
      await startTracking(pickup.id, pickup.pickup_lat, pickup.pickup_lng);
      const updated = await updatePickupStatus(pickup.id, "driving");
      setPickup(updated);
      setScreen("driving");
    } catch (e) {
      setError(errorMessage(e, "Failed to update"));
    } finally {
      setLoading(false);
    }
  };

  const arrived = async () => {
    if (!pickup) return;
    const id = pickup.id;
    await stopTracking();
    setPickup(null);
    setScreen("idle");
    try {
      await updatePickupStatus(id, "arrived");
    } catch (e) {
      setError(errorMessage(e, "Failed to update"));
      sync();
    }
  };

  const declinePickup = async () => {
    if (!pickup) return;
    const id = pickup.id;
    // Clear first so our own cancellation doesn't trigger a "Ride Cancelled" alert.
    setPickup(null);
    setScreen("idle");
    try {
      await updatePickupStatus(id, "cancelled");
    } catch (e) {
      setError(errorMessage(e, "Failed to cancel"));
      sync();
    }
  };

  const switchRole = async () => {
    await stopTracking();
    onSwitch();
  };

  const distance =
    pickup?.driver_lat != null && pickup?.driver_lng != null
      ? getDistanceMeters(pickup.pickup_lat, pickup.pickup_lng, pickup.driver_lat, pickup.driver_lng)
      : null;

  return (
    <View style={styles.flex}>
      <Header emoji="🏎️" title="Husjek Driver" onSwitch={switchRole} />
      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      <ScrollView contentContainerStyle={styles.content}>
        {screen === "idle" && (
          <BounceIn key="idle" style={styles.center}>
            <Text style={[text.hero, { fontSize: 60, marginBottom: 24 }]}>🛋️</Text>
            <Text style={text.title}>All clear</Text>
            <Text style={[text.subtitle, { marginTop: 8 }]}>No pickup requests yet</Text>
            <Text style={styles.hint}>You'll be notified when she needs a ride</Text>
          </BounceIn>
        )}

        {screen === "incoming" && pickup && (
          <BounceIn key="incoming" style={styles.stack}>
            <View style={styles.center}>
              <View style={styles.avatar}>
                <PulseRing color={colors.pinkSoft} />
                <Text style={{ fontSize: 48 }}>👸</Text>
              </View>
              <Text style={[text.title, { marginTop: 16 }]}>Pickup Request!</Text>
              <Text style={[text.small, styles.address]}>📍 {pickup.pickup_address}</Text>
            </View>

            <Card>
              <Text style={[text.small, { marginBottom: 8 }]}>How many minutes before you leave?</Text>
              <View style={styles.etaRow}>
                {["2", "5", "10", "15"].map((m) => (
                  <Pressable
                    key={m}
                    onPress={() => setEtaInput(m)}
                    style={[styles.eta, { backgroundColor: etaInput === m ? colors.green : colors.gray800 }]}
                  >
                    <Text style={[styles.etaLabel, { color: etaInput === m ? colors.white : colors.gray300 }]}>{m}m</Text>
                  </Pressable>
                ))}
              </View>
            </Card>

            <BigButton variant="green" label="Accept Pickup" onPress={acceptPickup} loading={loading} />
            <TextButton label="Can't right now" onPress={declinePickup} />
          </BounceIn>
        )}

        {screen === "accepted" && pickup && (
          <SlideUp key="accepted" style={styles.stack}>
            <View style={styles.center}>
              <Text style={[text.hero, { fontSize: 48, marginBottom: 16 }]}>🏠</Text>
              <Text style={text.title}>Getting ready</Text>
              <Text style={text.subtitle}>ETA: {pickup.eta_minutes} min before leaving</Text>
            </View>

            <Card style={styles.center}>
              <Text style={[text.small, { marginBottom: 4 }]}>Picking up at</Text>
              <Text style={styles.cardText} numberOfLines={1}>{pickup.pickup_address}</Text>
            </Card>

            <BigButton variant="green" emoji="🚗" label="I'm leaving now!" onPress={leaveNow} loading={loading} />
            <TextButton label="Cancel" onPress={declinePickup} />
          </SlideUp>
        )}

        {screen === "driving" && pickup && (
          <SlideUp key="driving" style={styles.stack}>
            <View style={styles.center}>
              <CarBounce>
                <Text style={[text.hero, { fontSize: 48, marginBottom: 16 }]}>🚗💨</Text>
              </CarBounce>
              <Text style={text.title}>{pickup.status === "nearby" ? "You're almost there!" : "On your way!"}</Text>
              <Text style={text.subtitle}>Drive safe!</Text>
            </View>

            {distance !== null && (
              <Card>
                <Text style={text.bigNumber}>{formatDistance(distance)}</Text>
                <Text style={[text.small, styles.centerText, { marginTop: 4 }]}>to destination</Text>
              </Card>
            )}

            <Card style={styles.center}>
              <Text style={[text.small, { marginBottom: 4 }]}>Heading to</Text>
              <Text style={styles.cardText} numberOfLines={1}>{pickup.pickup_address}</Text>
            </Card>

            <BigButton variant="pink" emoji="🎉" label="I've arrived!" onPress={arrived} />
          </SlideUp>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 20, paddingBottom: 32 },
  center: { alignItems: "center" },
  centerText: { textAlign: "center" },
  stack: { width: "100%", maxWidth: 384, gap: 24 },
  hint: { color: colors.gray600, fontSize: 14, marginTop: 24, textAlign: "center" },
  avatar: { width: 112, height: 112, borderRadius: 56, backgroundColor: colors.pinkSoft, alignItems: "center", justifyContent: "center" },
  address: { marginTop: 8, maxWidth: 280, textAlign: "center" },
  etaRow: { flexDirection: "row", gap: 8 },
  eta: { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: "center" },
  etaLabel: { fontSize: 16, fontWeight: "500" },
  cardText: { color: colors.white, fontSize: 14 },
});
