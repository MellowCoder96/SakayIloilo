import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { ArrowRight, Map, MapPin, Route } from "lucide-react-native";
import { Action, palette, ui } from "./ui";

const features = [
  { title: "Plan your ride", text: "Pick two landmarks and find a route.", Icon: Route },
  { title: "Explore the city", text: "See routes and save places on the map.", Icon: Map },
  { title: "Know where to get off", text: "Find boarding, transfer, and drop-off tips.", Icon: MapPin },
];

export function Welcome({ onStart }: { onStart: () => void }) {
  return <ScrollView contentContainerStyle={[ui.stack, styles.screen]}>
    <View style={styles.hero}>
      <Image source={require("../assets/brand.jpg")} style={styles.logo} accessibilityIgnoresInvertColors />
      <Text style={styles.location}>ILOILO CITY</Text>
      <Text accessibilityRole="header" style={styles.title}>Getting around Iloilo starts here.</Text>
      <Text style={styles.copy}>Find the right jeepney or shuttle and see where to board.</Text>
    </View>
    <View style={ui.card}>
      {features.map(({ title, text, Icon }) => <View key={title} style={ui.row}>
        <View style={styles.featureIcon}><Icon size={21} color={palette.forest} /></View>
        <View style={ui.fill}>
          <Text style={ui.heading}>{title}</Text>
          <Text style={ui.muted}>{text}</Text>
        </View>
      </View>)}
    </View>
    <Action label="Let’s get started" icon={<ArrowRight size={19} color={palette.forest} />} onPress={onStart} />
  </ScrollView>;
}

const styles = StyleSheet.create({
  screen: { flexGrow: 1, justifyContent: "center" },
  hero: { borderRadius: 24, padding: 20, gap: 9, backgroundColor: palette.forest },
  logo: { width: 64, height: 64, borderRadius: 16, backgroundColor: "#FFF" },
  location: { color: palette.accent, fontSize: 12, fontWeight: "800", letterSpacing: 1.4, marginTop: 4 },
  title: { color: "#FFFFFF", fontSize: 29, fontWeight: "900", letterSpacing: -0.55 },
  copy: { color: "#E3ECE1", fontSize: 16, lineHeight: 23 },
  featureIcon: { width: 40, height: 40, backgroundColor: palette.soft, alignItems: "center", justifyContent: "center", borderRadius: 12 },
});
