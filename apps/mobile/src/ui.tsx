import type { ReactNode } from "react";
import { Image, Linking, Pressable, StyleSheet, Text, View, type ImageSourcePropType } from "react-native";
import { ArrowUpRight } from "lucide-react-native";

export const palette = {
  background: "#F4F6EE",
  surface: "#FFFFFF",
  forest: "#163E2D",
  ink: "#15271E",
  green: "#246345",
  accent: "#CAEF70",
  soft: "#E8F1E3",
  line: "#DCE5D9",
  muted: "#51665B",
  danger: "#963919",
};

export const ui = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.background },
  stack: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 22, gap: 16 },
  card: { backgroundColor: palette.surface, borderRadius: 24, borderWidth: 1, borderColor: palette.line, padding: 16, gap: 12 },
  title: { color: palette.ink, fontSize: 24, fontWeight: "800", letterSpacing: -0.55 },
  heading: { color: palette.ink, fontSize: 17, fontWeight: "800", lineHeight: 23 },
  text: { color: palette.ink, fontSize: 15, lineHeight: 22 },
  muted: { color: palette.muted, fontSize: 14, lineHeight: 20 },
  label: { color: palette.muted, fontSize: 12, fontWeight: "800", letterSpacing: 0.7 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  fill: { flex: 1 },
  pressed: { opacity: 0.76 },
  separator: { height: 1, backgroundColor: palette.line },
});

export function Action({ label, icon, onPress, secondary = false, disabled = false }: {
  label: string; icon?: ReactNode; onPress: () => void; secondary?: boolean; disabled?: boolean;
}) {
  return <Pressable
    accessibilityRole="button"
    disabled={disabled}
    onPress={onPress}
    style={({ pressed }) => [controls.action, secondary && controls.secondary, (pressed || disabled) && ui.pressed]}>
    {icon}
    <Text style={controls.actionText}>{label}</Text>
  </Pressable>;
}

export function Choice({ label, selected, onPress, disabled = false }: { label: string; selected?: boolean; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected, disabled }}
    onPress={onPress} disabled={disabled}
    style={({ pressed }) => [controls.choice, selected && controls.choiceSelected, (pressed || disabled) && ui.pressed]}>
    <Text style={controls.choiceText}>{label}</Text>
  </Pressable>;
}

export function External({ label, url }: { label: string; url: string }) {
  return <Pressable accessibilityRole="link" onPress={() => { void Linking.openURL(url).catch(() => {
    // A device without a browser can still use the bundled route guide.
  }); }} style={({ pressed }) => [ui.row, controls.link, pressed && ui.pressed]}>
    <Text style={controls.linkText}>{label}</Text>
    <ArrowUpRight size={15} color={palette.green} />
  </Pressable>;
}

export function PhotoFrame({ source, label }: { source: ImageSourcePropType; label: string }) {
  return <View style={controls.photoFrame}>
    <Image source={source} style={controls.photo} resizeMode="cover" accessibilityLabel={label} accessible />
  </View>;
}

const controls = StyleSheet.create({
  photoFrame: { alignSelf: "stretch", aspectRatio: 1.8, overflow: "hidden", borderRadius: 16, backgroundColor: palette.soft },
  photo: { width: "100%", height: "100%" },
  action: { alignItems: "center", flexDirection: "row", justifyContent: "center", minHeight: 50, borderRadius: 15, backgroundColor: palette.accent, paddingHorizontal: 14, paddingVertical: 10, gap: 8 },
  secondary: { backgroundColor: palette.soft },
  actionText: { color: palette.forest, fontSize: 15, fontWeight: "800", flexShrink: 1 },
  choice: { minHeight: 44, justifyContent: "center", borderRadius: 13, paddingVertical: 7, paddingHorizontal: 11, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.surface },
  choiceSelected: { backgroundColor: palette.soft, borderColor: "#A4BFA6" },
  choiceText: { color: palette.forest, fontSize: 13, fontWeight: "700" },
  link: { alignSelf: "flex-start", minHeight: 44 },
  linkText: { color: palette.green, fontSize: 14, fontWeight: "700", flexShrink: 1 },
});
