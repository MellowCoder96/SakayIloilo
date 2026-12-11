import { useEffect, useMemo, useRef, useState } from "react";
import { FlatList, Image, Keyboard, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { ArrowDownUp, ArrowRight, ChevronDown, CircleDot, MapPin, Search, X } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { jeepneyDirectory, jeepneyNumber, jeepneySource } from "./data/jeepney-directory";
import { landmarkMap, routeLabel, routeSource, tripDrawing } from "./data/map-data";
import { findRides, landmarks, nameOf, stops, type Ride, type Route, type Stop } from "./data/transit";
import { RouteMap } from "./RouteMap";
import { TripEstimates } from "./TripEstimates";
import { Action, Choice, External, palette, ui } from "./ui";

export type TripRequest = { from: Stop; to: Stop; route: Route["id"] };
type Trip = { from: Stop; to: Stop; options: Ride[][] };
type Field = "origin" | "destination";
const places = (Object.keys(stops) as Stop[]).sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
const quickStops: [Stop, string][] = [["sm", "SM City"], ["jaro", "Jaro Plaza"], ["molo", "Molo Plaza"], ["festive", "Festive Walk"]];

function LandmarkField({ field, value, onPress }: { field: Field; value: Stop | null; onPress: () => void }) {
  const origin = field === "origin";
  const label = origin ? "From" : "To";
  const text = value ? nameOf(value) : origin ? "Choose starting point" : "Choose destination";
  const Icon = origin ? CircleDot : MapPin;
  return <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label + ", " + text}
    style={({ pressed }) => [styles.field, pressed && ui.pressed]}>
    <Icon size={21} color={palette.green} />
    <View style={ui.fill}>
      <Text style={ui.label}>{label}</Text>
      <Text style={styles.fieldName}>{text}</Text>
    </View>
    <ChevronDown size={18} color={palette.muted} />
  </Pressable>;
}

function LandmarkPicker({ field, onClose, onSelect }: { field: Field; onClose: () => void; onSelect: (stop: Stop) => void }) {
  const [query, setQuery] = useState("");
  const terms = query.trim().toLowerCase().split(/\s+/);
  const filtered = places.filter((stop) => terms.every((term) => stops[stop].join(" ").toLowerCase().includes(term)));
  return <Modal animationType="slide" onRequestClose={onClose}>
    <SafeAreaView style={[ui.page, styles.picker]} accessibilityViewIsModal>
      <View style={ui.row}>
        <Text accessibilityRole="header" style={[ui.title, ui.fill]}>{field === "origin" ? "Starting point" : "Destination"}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Close landmark search" onPress={onClose} style={styles.iconButton}>
          <X size={22} color={palette.forest} />
        </Pressable>
      </View>
      <View style={styles.input}>
        <Search size={20} color={palette.green} />
        <TextInput accessibilityLabel="Search landmarks" placeholder="Search a landmark or district"
          placeholderTextColor={palette.muted} value={query} onChangeText={setQuery} autoCorrect={false}
          style={[ui.fill, ui.text]} returnKeyType="search" />
      </View>
      <FlatList data={filtered} keyExtractor={(stop) => stop} keyboardShouldPersistTaps="handled"
        ListEmptyComponent={<Text style={ui.muted}>No landmarks match your search.</Text>}
        renderItem={({ item }) => <Pressable accessibilityRole="button" onPress={() => { Keyboard.dismiss(); onSelect(item); }}
          style={({ pressed }) => [styles.place, pressed && ui.pressed]}>
          <MapPin size={19} color={palette.green} />
          <View style={ui.fill}><Text style={ui.heading}>{nameOf(item)}</Text><Text style={ui.muted}>{stops[item][1]}</Text></View>
          <ArrowRight size={17} color={palette.green} />
        </Pressable>} />
    </SafeAreaView>
  </Modal>;
}

function RideStep({ ride, index, transfer }: { ride: Ride; index: number; transfer: boolean }) {
  const jeepney = jeepneyDirectory.find((entry) => entry.number === ride.route.id);
  const loading = ride.route.id === "airport" && ride.from === "sm"
    ? "Ask for the airport van at the SM City transport terminal."
    : landmarks[ride.from] ?? "Use a designated loading area near this landmark.";
  return <View style={styles.step}>
    <Text style={styles.badge}>{jeepney ? "Route " + jeepneyNumber(jeepney.number) + " · Jeepney" : routeLabel(ride.route)}</Text>
    <Text accessibilityRole="header" style={ui.heading}>{index + 1}. Take a {ride.route.vehicle ?? "jeepney"} toward {ride.direction}</Text>
    {jeepney && <Text style={ui.muted}>{jeepney.name}</Text>}
    <Text style={ui.text}><Text style={styles.bold}>Board near {nameOf(ride.from)}.</Text> {loading}</Text>
    {ride.landmarks[0] && ride.route.id !== "airport" && <Text style={ui.text}>Ask “Maagi ka sa {nameOf(ride.landmarks[0])}?”</Text>}
    {ride.route.note && <Text style={ui.muted}>{ride.route.note}</Text>}
    <Text style={ui.text}><Text style={styles.bold}>Get off near {nameOf(ride.to)}.</Text> {transfer ? "Find the loading area for your next ride." : "Tell the driver your destination when you board."}</Text>
    <External label={jeepney ? "Published jeepney route" : "Airport shuttle information"}
      url={jeepney ? jeepneySource(jeepney.number) : routeSource(ride.route)} />
  </View>;
}

export type LandmarkSelection = { from: Stop | null; to: Stop | null };

export function Planner({ request, visible, selection, onSelectionChange }: {
  request: TripRequest | null;
  visible: boolean;
  selection: LandmarkSelection;
  onSelectionChange: (selection: LandmarkSelection) => void;
}) {
  const { from: origin, to: destination } = selection;
  const [field, setField] = useState<Field | null>(null);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [option, setOption] = useState(0);
  const [error, setError] = useState("");
  const scroll = useRef<ScrollView>(null);
  const mapY = useRef(0);
  const lastRequest = useRef<TripRequest | null>(null);
  const options = trip?.options[option];
  const drawing = useMemo(() => options ? tripDrawing(options) : null, [options]);

  function plan(from: Stop | null, to: Stop | null, preferred?: Route["id"]) {
    if (!from || !to || from === to) {
      setError(!from ? "Choose a starting point." : !to ? "Choose a destination." : "Choose two different landmarks.");
      return;
    }
    setError("");
    setOption(0);
    setTrip({ from, to, options: findRides(from, to, preferred) });
  }

  useEffect(() => {
    if (!request || lastRequest.current === request) return;
    lastRequest.current = request;
    onSelectionChange({ from: request.from, to: request.to });
    plan(request.from, request.to, request.route);
  }, [request, onSelectionChange]);

  function choose(which: Field, stop: Stop) {
    onSelectionChange(which === "origin" ? { ...selection, from: stop } : { ...selection, to: stop });
    setField(null);
    setTrip(null);
    setError("");
  }

  return <>
    <ScrollView ref={scroll} contentContainerStyle={ui.stack} keyboardShouldPersistTaps="handled">
      <View style={styles.hero}>
        <Image accessibilityIgnoresInvertColors source={require("../assets/jeepney.webp")} style={styles.heroImage} resizeMode="cover" />
        <View style={styles.heroCopy}>
          <View style={ui.row}><MapPin size={13} color={palette.accent} /><Text style={styles.heroLocation}>ILOILO CITY</Text></View>
          <Text accessibilityRole="header" style={styles.heroTitle}>Ano sakyan ko?</Text>
        </View>
      </View>
      <View style={ui.card}>
        <Text accessibilityRole="header" style={ui.title}>Plan your ride</Text>
        <View style={styles.fieldGroup}>
          <LandmarkField field="origin" value={origin} onPress={() => setField("origin")} />
          <Pressable accessibilityRole="button" accessibilityLabel="Swap starting point and destination"
            onPress={() => {
              onSelectionChange({ from: destination, to: origin });
              setError("");
              if (trip && origin && destination) plan(destination, origin);
            }} style={({ pressed }) => [styles.swap, pressed && ui.pressed]}>
            <ArrowDownUp color={palette.forest} size={19} />
          </Pressable>
          <LandmarkField field="destination" value={destination} onPress={() => setField("destination")} />
        </View>
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        <Action label="Find my ride" icon={<Search size={19} color={palette.forest} />} onPress={() => plan(origin, destination)} />
        <Text style={ui.label}>POPULAR LANDMARKS</Text>
        <View style={ui.wrap}>{quickStops.map(([stop, label]) =>
          <Choice key={stop} label={label} onPress={() => choose(origin ? "destination" : "origin", stop)} />)}</View>
      </View>
      {trip && <View style={ui.card} onLayout={event => {
        if (visible) scroll.current?.scrollTo({ y: Math.max(0, event.nativeEvent.layout.y - 10), animated: false });
      }}>
        <Text accessibilityRole="header" style={ui.title}>Your ride options</Text>
        <Text style={ui.muted}>{nameOf(trip.from)} → {nameOf(trip.to)}</Text>
        {options ? <>
          {trip.options.length > 1 && <View style={ui.wrap}>{trip.options.map((rides, index) =>
            <Choice key={rides.map((ride) => ride.route.id).join("-")} label={rides.map((ride) => routeLabel(ride.route)).join(" → ")}
              selected={index === option} onPress={() => setOption(index)} />)}</View>}
          <Text style={styles.tripType}>{options.length === 1 ? "Direct ride" : "Transfer near " + nameOf(options[0].to)}</Text>
          <Action secondary label="View route map" icon={<MapPin size={18} color={palette.forest} />}
            onPress={() => scroll.current?.scrollTo({ y: Math.max(0, mapY.current - 10), animated: false })} />
          <TripEstimates rides={options} />
          {options.map((ride, index) => <RideStep key={ride.route.id} ride={ride} index={index} transfer={index < options.length - 1} />)}
        </> : <>
          <Text style={ui.text}>No match among the mapped routes. Try a nearby landmark or ask at a local terminal.</Text>
          <External label="Open destination in Maps" url={landmarkMap(trip.to)} />
        </>}
      </View>}
      {visible && trip && drawing && <View onLayout={(event) => { mapY.current = event.nativeEvent.layout.y; }}>
        <RouteMap drawing={drawing} description={nameOf(trip.from) + " → " + nameOf(trip.to)}
          selectedFrom={trip.from} selectedTo={trip.to} />
      </View>}
    </ScrollView>
    {field && <LandmarkPicker key={field} field={field} onClose={() => setField(null)} onSelect={(stop) => choose(field, stop)} />}
  </>;
}

const styles = StyleSheet.create({
  hero: { minHeight: 140, justifyContent: "flex-end", overflow: "hidden", borderRadius: 24, backgroundColor: palette.forest },
  heroImage: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%", opacity: 0.57 },
  heroCopy: { padding: 18, gap: 6, backgroundColor: "#163E2DB0" },
  heroLocation: { color: "#ECF5DD", fontSize: 11, fontWeight: "800", letterSpacing: 2 },
  heroTitle: { color: "#FFFFFF", fontSize: 33, lineHeight: 39, fontWeight: "900", letterSpacing: -1 },
  fieldGroup: { gap: 8 },
  field: { minHeight: 62, paddingHorizontal: 12, paddingVertical: 8, flexDirection: "row", alignItems: "center", gap: 10,
    backgroundColor: palette.background, borderColor: palette.line, borderWidth: 1, borderRadius: 15 },
  fieldName: { color: palette.ink, fontSize: 16, fontWeight: "700", lineHeight: 22 },
  swap: { position: "absolute", zIndex: 1, right: 9, top: "50%", transform: [{ translateY: -22 }],
    width: 45, height: 45, borderRadius: 15, alignItems: "center", justifyContent: "center", borderWidth: 1,
    borderColor: palette.line, backgroundColor: palette.surface, elevation: 2 },
  error: { color: palette.danger, fontWeight: "700", fontSize: 14 },
  picker: { paddingHorizontal: 16, paddingTop: 12, gap: 12 },
  iconButton: { height: 48, width: 48, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: palette.soft },
  input: { minHeight: 51, borderRadius: 15, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.line,
    paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 8 },
  place: { minHeight: 62, paddingVertical: 8, paddingHorizontal: 4, flexDirection: "row", alignItems: "center", gap: 12,
    borderBottomWidth: 1, borderColor: palette.line },
  tripType: { color: palette.green, fontSize: 15, fontWeight: "800" },
  step: { backgroundColor: palette.background, borderWidth: 1, borderColor: palette.line, borderRadius: 16, padding: 12, gap: 7 },
  badge: { alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, backgroundColor: palette.soft,
    color: palette.forest, fontSize: 12, fontWeight: "800" },
  bold: { fontWeight: "800" },
});
