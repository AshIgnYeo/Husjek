import { StyleSheet, Text, View } from "react-native";
import { BounceIn, SlideUp } from "../components/Animations";
import { BigButton, text } from "../components/ui";
import { colors } from "../theme";

export default function HomeScreen({ onSelect }: { onSelect: (role: "wife" | "husband") => void }) {
  return (
    <View style={styles.container}>
      <BounceIn style={styles.brand}>
        <Text style={[text.hero, { fontSize: 60, marginBottom: 16 }]}>🚗</Text>
        <Text style={styles.title}>Husjek</Text>
        <Text style={[text.subtitle, { fontSize: 18 }]}>Your personal pickup service</Text>
      </BounceIn>

      <SlideUp style={styles.buttons}>
        <Text style={styles.prompt}>Who are you?</Text>
        <BigButton variant="pink" emoji="👸" label="I need a pickup" onPress={() => onSelect("wife")} />
        <BigButton variant="green" emoji="🏎️" label="I am the driver" onPress={() => onSelect("husband")} />
      </SlideUp>

      <Text style={styles.footer}>Husband + Gojek = Husjek</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 24 },
  brand: { alignItems: "center", marginBottom: 48 },
  title: { color: colors.white, fontSize: 36, fontWeight: "700", marginBottom: 8 },
  buttons: { width: "100%", maxWidth: 384, gap: 16 },
  prompt: { color: colors.gray300, fontSize: 16, textAlign: "center", marginBottom: 8 },
  footer: { color: colors.gray600, fontSize: 14, marginTop: 48 },
});
