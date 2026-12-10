import { useEffect, useState } from "react";
import { BackHandler, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { BookOpen, BusFront, Compass, Route as RouteIcon } from "lucide-react-native";
import { Planner, type TripRequest } from "./src/Planner";
import { Directory, Guide } from "./src/Directory";
import { palette, ui } from "./src/ui";
import type { Route, Stop } from "./src/data/transit";

const tabs = [
  { id: "plan", label: "Plan ride", icon: RouteIcon },
  { id: "routes", label: "Routes", icon: Compass },
  { id: "guide", label: "Ride guide", icon: BookOpen },
] as const;
type Tab = typeof tabs[number]["id"];

export default function App() {
  const [tab, setTab] = useState<Tab>("plan");
  const [request, setRequest] = useState<TripRequest | null>(null);

  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (tab === "plan") return false;
      setTab("plan");
      return true;
    });
    return () => subscription.remove();
  }, [tab]);

  function planRoute(from: Stop, to: Stop, route: Route["id"]) {
    setRequest({ from, to, route });
    setTab("plan");
  }

  return <SafeAreaProvider>
    <SafeAreaView style={ui.page}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <View style={styles.brandIcon}><BusFront size={21} color={palette.accent} /></View>
        <Text style={styles.brand} accessibilityRole="header">Sakay Iloilo</Text>
      </View>
      <View style={[ui.fill, tab !== "plan" && styles.hidden]} importantForAccessibility={tab === "plan" ? "auto" : "no-hide-descendants"}>
        <Planner request={request} visible={tab === "plan"} />
      </View>
      {tab === "routes" && <Directory onPlan={planRoute} />}
      {tab === "guide" && <Guide />}
      <View style={styles.tabBar} accessibilityRole="tablist">
        {tabs.map(({ id, label, icon: Icon }) => {
          const selected = id === tab;
          return <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected }} onPress={() => setTab(id)}
            style={({ pressed }) => [styles.tab, selected && styles.tabSelected, pressed && ui.pressed]}>
            <Icon size={20} color={selected ? palette.forest : palette.muted} />
            <Text style={[styles.tabText, selected && styles.tabTextSelected]}>{label}</Text>
          </Pressable>;
        })}
      </View>
    </SafeAreaView>
  </SafeAreaProvider>;
}

const styles = StyleSheet.create({
  header: { alignItems: "center", flexDirection: "row", gap: 11, paddingHorizontal: 16, paddingVertical: 6, minHeight: 54 },
  brandIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: palette.forest, alignItems: "center", justifyContent: "center" },
  brand: { fontSize: 20, fontWeight: "900", letterSpacing: -0.5, color: palette.forest, flexShrink: 1 },
  hidden: { display: "none" },
  tabBar: { paddingHorizontal: 12, paddingTop: 7, paddingBottom: 5, minHeight: 63, flexDirection: "row", gap: 6, backgroundColor: palette.surface, borderTopWidth: 1, borderColor: palette.line },
  tab: { minHeight: 50, borderRadius: 14, flex: 1, alignItems: "center", justifyContent: "center", gap: 3 },
  tabSelected: { backgroundColor: palette.soft },
  tabText: { color: palette.muted, fontSize: 11, fontWeight: "700", textAlign: "center" },
  tabTextSelected: { color: palette.forest },
});
