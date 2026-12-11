import { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";
import { colors } from "../theme";

type Variant = "pink" | "green" | "secondary";

const variantColors: Record<Variant, { base: string; pressed: string; disabled: string }> = {
  pink: { base: colors.pink, pressed: colors.pinkPressed, disabled: colors.pinkDisabled },
  green: { base: colors.green, pressed: colors.greenPressed, disabled: colors.greenDisabled },
  secondary: { base: colors.gray800, pressed: colors.gray700, disabled: colors.gray800 },
};

export function BigButton({
  label,
  emoji,
  onPress,
  variant,
  loading,
  disabled,
  style,
}: {
  label: string;
  emoji?: string;
  onPress: () => void;
  variant: Variant;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const palette = variantColors[variant];
  const isDisabled = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.big,
        {
          backgroundColor: isDisabled ? palette.disabled : pressed ? palette.pressed : palette.base,
          transform: [{ scale: pressed ? 0.95 : 1 }],
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.white} />
      ) : (
        <View style={styles.row}>
          {emoji ? <Text style={styles.bigEmoji}>{emoji}</Text> : null}
          <Text style={styles.bigLabel}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function TextButton({ label, onPress, style }: { label: string; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable onPress={onPress} style={[styles.textButton, style]} hitSlop={8}>
      {({ pressed }) => <Text style={[styles.textButtonLabel, pressed && { color: colors.red400 }]}>{label}</Text>}
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Header({ emoji, title, onSwitch }: { emoji: string; title: string; onSwitch: () => void }) {
  return (
    <View style={styles.header}>
      <View style={styles.row}>
        <Text style={styles.headerEmoji}>{emoji}</Text>
        <Text style={styles.headerTitle}>{title}</Text>
      </View>
      <Pressable onPress={onSwitch} hitSlop={10}>
        <Text style={styles.switch}>Switch</Text>
      </Pressable>
    </View>
  );
}

export function ErrorBanner({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  return (
    <View style={styles.error}>
      <Text style={styles.errorText}>
        {message}{" "}
        <Text style={styles.errorDismiss} onPress={onDismiss}>
          dismiss
        </Text>
      </Text>
    </View>
  );
}

export function StatusStep({ done, active, label }: { done: boolean; active: boolean; label: string }) {
  return (
    <View style={styles.row}>
      <View style={[styles.stepRing, active && { borderColor: colors.greenRing }]}>
        <View style={[styles.stepDot, { backgroundColor: done ? colors.greenDone : colors.gray700 }]}>
          <Text style={[styles.stepMark, { color: done ? colors.white : colors.gray400 }]}>{done ? "✓" : "·"}</Text>
        </View>
      </View>
      <Text style={[styles.stepLabel, { color: done ? colors.white : colors.gray500 }]}>{label}</Text>
    </View>
  );
}

export const text = StyleSheet.create({
  title: { color: colors.white, fontSize: 24, fontWeight: "700", textAlign: "center" },
  subtitle: { color: colors.gray400, fontSize: 16, textAlign: "center", marginTop: 4 },
  small: { color: colors.gray400, fontSize: 14 },
  hero: { fontSize: 56, textAlign: "center" },
  bigNumber: { color: colors.greenText, fontSize: 30, fontWeight: "700", textAlign: "center" },
});

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  big: { width: "100%", paddingVertical: 20, borderRadius: 16, alignItems: "center", justifyContent: "center", minHeight: 68 },
  bigEmoji: { fontSize: 20 },
  bigLabel: { color: colors.white, fontSize: 20, fontWeight: "600" },
  textButton: { paddingVertical: 12, alignItems: "center", width: "100%" },
  textButtonLabel: { color: colors.gray500, fontSize: 14 },
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 20 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingVertical: 16 },
  headerEmoji: { fontSize: 24 },
  headerTitle: { color: colors.white, fontSize: 20, fontWeight: "700" },
  switch: { color: colors.gray500, fontSize: 14 },
  error: { marginHorizontal: 20, marginBottom: 16, padding: 12, backgroundColor: colors.redBg, borderWidth: 1, borderColor: colors.redBorder, borderRadius: 12 },
  errorText: { color: colors.redText, fontSize: 14 },
  errorDismiss: { textDecorationLine: "underline" },
  stepRing: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: "transparent", alignItems: "center", justifyContent: "center", marginRight: 4 },
  stepDot: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  stepMark: { fontSize: 14, fontWeight: "700" },
  stepLabel: { fontSize: 16 },
});
