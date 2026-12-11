import AsyncStorage from "@react-native-async-storage/async-storage";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import HomeScreen from "./src/screens/HomeScreen";
import HusbandScreen from "./src/screens/HusbandScreen";
import WifeScreen from "./src/screens/WifeScreen";
import { colors } from "./src/theme";

type Role = "wife" | "husband";
const ROLE_KEY = "husjek-role";

export default function App() {
  const [role, setRole] = useState<Role | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(ROLE_KEY)
      .then((saved) => {
        if (saved === "wife" || saved === "husband") setRole(saved);
      })
      .finally(() => setReady(true));
  }, []);

  const selectRole = (r: Role) => {
    AsyncStorage.setItem(ROLE_KEY, r);
    setRole(r);
  };

  const clearRole = () => {
    AsyncStorage.removeItem(ROLE_KEY);
    setRole(null);
  };

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <SafeAreaView style={styles.root}>
        {!ready ? (
          <View />
        ) : role === "wife" ? (
          <WifeScreen onSwitch={clearRole} />
        ) : role === "husband" ? (
          <HusbandScreen onSwitch={clearRole} />
        ) : (
          <HomeScreen onSelect={selectRole} />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
});
