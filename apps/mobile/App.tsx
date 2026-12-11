import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, BackHandler, Image, Pressable, StyleSheet, Text, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { BookOpen, BusFront, Map, Route as RouteIcon } from "lucide-react-native";
import { Planner, type LandmarkSelection, type TripRequest } from "./src/Planner";
import { Directory, Guide } from "./src/Directory";
import { MapExplorer } from "./src/MapExplorer";
import { SavedPinsProvider } from "./src/SavedPins";
import { Welcome } from "./src/Welcome";
import { palette, ui } from "./src/ui";
import type { Route, Stop } from "./src/data/transit";

const tabs = [
  { id: "plan", label: "Plan ride", icon: RouteIcon },
  { id: "map", label: "Map", icon: Map },
  { id: "routes", label: "Routes", icon: BusFront },
  { id: "guide", label: "Ride guide", icon: BookOpen },
] as const;
type Tab = typeof tabs[number]["id"];
const welcomeKey = "sakay-iloilo:welcomed";

export default function App() {
  const [tab, setTab] = useState<Tab>("plan");
  const [request, setRequest] = useState<TripRequest | null>(null);
  const [welcome, setWelcome] = useState<boolean | null>(null);
  const [selection, setSelection] = useState<LandmarkSelection>({ from: null, to: null });
  const [prepared, setPrepared] = useState(false);
  const finishPreparing = useCallback(() => setPrepared(true), []);

  useEffect(() => {
    let mounted = true;
    void AsyncStorage.getItem(welcomeKey).then((value) => {
      if (mounted) setWelcome(value !== "yes");
    }).catch(() => {
      if (mounted) setWelcome(true);
    });
    return () => { mounted = false; };
  }, []);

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

  function start() {
    setWelcome(false);
    void AsyncStorage.setItem(welcomeKey, "yes").catch(() => {});
  }

  return <SafeAreaProvider>
    <SafeAreaView style={ui.page}>
      <StatusBar style="dark" />
      {welcome === null ? <View style={styles.starting}><ActivityIndicator color={palette.green} accessibilityLabel="Loading Sakay Iloilo" /></View>
        : welcome ? <Welcome onStart={start} /> : <SavedPinsProvider onLoaded={finishPreparing}>
        {prepared ? <>
          <View style={styles.header}>
            <Image source={require("./assets/brand.jpg")} style={styles.brandIcon} accessibilityIgnoresInvertColors />
            <Text style={styles.brand} accessibilityRole="header">Sakay Iloilo</Text>
          </View>
          <View style={[ui.fill, tab !== "plan" && styles.hidden]} importantForAccessibility={tab === "plan" ? "auto" : "no-hide-descendants"}>
            <Planner request={request} visible={tab === "plan"} selection={selection} onSelectionChange={setSelection} />
          </View>
          {tab === "map" && <MapExplorer selectedFrom={selection.from} selectedTo={selection.to} />}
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
        </> : <View style={styles.starting} accessibilityLiveRegion="polite">
          <ActivityIndicator color={palette.green} />
          <Text style={ui.heading}>Getting your ride ready</Text>
        </View>}
        </SavedPinsProvider>}
    </SafeAreaView>
  </SafeAreaProvider>;
}

const styles = StyleSheet.create({
  header: { alignItems: "center", flexDirection: "row", gap: 11, paddingHorizontal: 16, paddingVertical: 6, minHeight: 54 },
  brandIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: "#FFF" },
  starting: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10 },
  brand: { fontSize: 20, fontWeight: "900", letterSpacing: -0.5, color: palette.forest, flexShrink: 1 },
  hidden: { display: "none" },
  tabBar: { paddingHorizontal: 12, paddingTop: 7, paddingBottom: 5, minHeight: 63, flexDirection: "row", gap: 6, backgroundColor: palette.surface, borderTopWidth: 1, borderColor: palette.line },
  tab: { minHeight: 50, borderRadius: 14, flex: 1, alignItems: "center", justifyContent: "center", gap: 3 },
  tabSelected: { backgroundColor: palette.soft },
  tabText: { color: palette.muted, fontSize: 11, fontWeight: "700", textAlign: "center" },
  tabTextSelected: { color: palette.forest },
});
