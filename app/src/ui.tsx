import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { BackIcon } from "./icons";
import { colors } from "./theme";

export function Button({
  label,
  onPress,
  disabled,
  variant = "primary",
  style,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: "primary" | "secondary";
  style?: object;
}) {
  const primary = variant === "primary";
  return (
    <Pressable
      role="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      style={[styles.button, primary ? styles.primary : styles.secondary, disabled && styles.disabled, style]}
    >
      <Text style={[styles.buttonText, { color: primary ? "#fff" : colors.ink }]}>{label}</Text>
    </Pressable>
  );
}

export function Header({ title, subtitle, onBack, right }: { title: string; subtitle?: string; onBack?: () => void; right?: ReactNode }) {
  return (
    <View style={styles.header}>
      {onBack && (
        <Pressable role="button" accessibilityLabel="Zurück" onPress={onBack} style={styles.back}>
          <BackIcon color={colors.ink} />
        </Pressable>
      )}
      <View style={{ flex: 1 }}>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  button: { borderRadius: 14, paddingHorizontal: 16, paddingVertical: 13, alignItems: "center", justifyContent: "center" },
  primary: { backgroundColor: colors.blue },
  secondary: { backgroundColor: colors.bg, borderWidth: 1, borderColor: "#d1d5db" },
  disabled: { opacity: 0.4 },
  buttonText: { fontWeight: "600", fontSize: 15 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    backgroundColor: colors.bg,
  },
  back: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.greySoft, alignItems: "center", justifyContent: "center" },
  subtitle: { fontSize: 13, color: colors.muted },
  title: { fontSize: 20, fontWeight: "700", color: colors.ink },
});
