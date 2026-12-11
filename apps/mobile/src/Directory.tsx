import { useMemo, useState } from "react";
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { ArrowRight, BookOpen, BusFront, ChevronRight, MapPin, MessageCircle, Search, X } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { findJeepneys, iloiloRouteGuide, iloiloRoutePlan, jeepneyDirectory, jeepneyNumber, jeepneySource, type JeepneyEntry } from "./data/jeepney-directory";
import { networkDrawing, routeLabel, routeSource } from "./data/map-data";
import { routePhotos } from "./data/route-photos";
import { nameOf, routes, stopsIn, type Route, type Stop } from "./data/transit";
import { RouteMap } from "./RouteMap";
import { Action, Choice, External, palette, ui } from "./ui";

type Selection = { entry?: JeepneyEntry; mapped?: Route };
type PlanRoute = (from: Stop, to: Stop, route: Route["id"]) => void;

export function Directory({ onPlan }: { onPlan: PlanRoute }) {
  const [view, setView] = useState<"directory" | "mapped">("directory");
  const [query, setQuery] = useState("");
  const [detail, setDetail] = useState<Selection | null>(null);
  const entries = findJeepneys(query);
  return <>
    <ScrollView contentContainerStyle={ui.stack} keyboardShouldPersistTaps="handled">
      <View style={styles.intro}>
        <Text accessibilityRole="header" style={ui.title}>Explore Iloilo routes</Text>
        <Text style={ui.muted}>Browse 25 published jeepney routes or explore the 10 routes with maps and trip planning.</Text>
        <View style={ui.wrap}>
          <Choice label="Jeepney directory" selected={view === "directory"} onPress={() => setView("directory")} />
          <Choice label="Mapped routes" selected={view === "mapped"} onPress={() => setView("mapped")} />
        </View>
      </View>
      {view === "directory" ? <>
        <View style={styles.search}>
          <Search size={20} color={palette.green} />
          <TextInput accessibilityLabel="Search jeepney routes" placeholder="Route number, landmark, or old name" value={query}
            onChangeText={setQuery} placeholderTextColor={palette.muted} autoCorrect={false} style={[ui.fill, ui.text]} />
        </View>
        {!entries.length && <Text style={ui.muted}>No routes match your search.</Text>}
        {entries.map((entry) => {
          const mapped = routes.find((route) => route.id === entry.number);
          return <RouteRow key={entry.number} label={"Route " + jeepneyNumber(entry.number)}
            title={entry.name} via={entry.landmarks.slice(0, 3).join(" · ")} entry={entry} onOpen={() => setDetail({ entry, mapped })} />;
        })}
      </> : routes.map((mapped) => {
        const entry = jeepneyDirectory.find(({ number }) => number === mapped.id);
        return <RouteRow key={mapped.id} label={routeLabel(mapped)}
          title={mapped.title} via={mapped.via} entry={entry} onOpen={() => setDetail({ entry, mapped })} />;
      })}
    </ScrollView>
    {detail && <RouteDetail selection={detail} onClose={() => setDetail(null)}
      onPlan={(from, to, route) => { setDetail(null); onPlan(from, to, route); }} />}
  </>;
}

function RouteRow({ label, title, via, entry, onOpen }: { label: string; title: string; via: string; entry?: JeepneyEntry; onOpen: () => void }) {
  const photo = entry && routePhotos[entry.image];
  return <Pressable accessibilityRole="button" style={({ pressed }) => [styles.cardRow, pressed && ui.pressed]} onPress={onOpen}>
    {photo && <Image source={photo} style={styles.thumbnail} resizeMode="cover" />}
    <View style={[ui.fill, styles.routeCopy]}>
      <Text style={styles.routeNumber}>{label}</Text>
      <Text style={ui.heading}>{title}</Text>
      <Text style={ui.muted}>{via}</Text>
    </View>
    <ChevronRight color={palette.green} size={20} />
  </Pressable>;
}

function RouteDetail({ selection, onClose, onPlan }: { selection: Selection; onClose: () => void; onPlan: PlanRoute }) {
  const { entry, mapped } = selection;
  const [direction, setDirection] = useState<number | null>(null);
  const [showMap, setShowMap] = useState(false);
  const drawing = useMemo(() => mapped ? networkDrawing(mapped, direction) : null, [mapped, direction]);
  const label = entry ? "Route " + jeepneyNumber(entry.number) : mapped ? routeLabel(mapped) : "";
  const title = entry?.name ?? mapped?.title ?? label;
  const photo = entry && routePhotos[entry.image];
  return <Modal animationType="slide" onRequestClose={onClose}>
    <SafeAreaView style={ui.page} accessibilityViewIsModal>
      <View style={styles.detailHeader}>
        <Text style={[styles.routeNumber, ui.fill]}>{label}</Text>
        <Pressable onPress={onClose} accessibilityLabel="Close route details" accessibilityRole="button" style={styles.close}>
          <X size={23} color={palette.forest} />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={ui.stack}>
        <Text accessibilityRole="header" style={ui.title}>{title}</Text>
        {photo && (
          <View style={styles.landmarkPhotoFrame}>
            <Image source={photo} style={styles.landmarkPhoto} resizeMode="cover" accessibilityLabel={entry?.imageAlt} accessible />
          </View>
        )}
        {entry && <View style={ui.card}>
          <Text accessibilityRole="header" style={ui.heading}>Key landmarks</Text>
          {entry.landmarks.map((landmark) => <View key={landmark} style={ui.row}>
            <MapPin size={17} color={palette.green} />
            <Text style={[ui.text, ui.fill]}>{landmark}</Text>
          </View>)}
          {entry.olderNames?.length ? <Text style={ui.muted}>Older names · {entry.olderNames.join(" · ")}</Text> : null}
          <External label="Published jeepney route" url={jeepneySource(entry.number)} />
        </View>}
        {mapped ? <>
          <View style={ui.card}>
            <Text accessibilityRole="header" style={ui.heading}>Travel directions</Text>
            {mapped.trips.map(([heading, path]) => {
              const landmarks = stopsIn(path);
              return <View key={heading} style={styles.direction}>
                <Text style={ui.heading}>Toward {heading}</Text>
                <Text style={ui.muted}>{landmarks.map(nameOf).join(" → ")}</Text>
                <Action secondary label="Plan this direction" icon={<ArrowRight size={17} color={palette.forest} />}
                  onPress={() => onPlan(landmarks[0], landmarks[landmarks.length - 1], mapped.id)} />
              </View>;
            })}
            {mapped.id === "airport" && <External label="Airport shuttle information" url={routeSource(mapped)} />}
            <Action label={showMap ? "Hide route map" : "Show route map"} onPress={() => setShowMap((value) => !value)} />
            {showMap && <View style={ui.wrap}>
              <Choice label="Both directions" selected={direction === null} onPress={() => setDirection(null)} />
              {mapped.trips.map(([heading], index) => <Choice key={heading} label={"Toward " + heading}
                selected={index === direction} onPress={() => setDirection(index)} />)}
            </View>}
          </View>
          {showMap && drawing && <RouteMap drawing={drawing} description={direction === null ? mapped.title : "Toward " + mapped.trips[direction][0]} />}
        </> : <Text style={ui.muted}>This route is listed in the directory. Maps and trip planning cover the routes in Mapped routes.</Text>}
      </ScrollView>
    </SafeAreaView>
  </Modal>;
}

const tips = [
  { title: "Read the signboard", copy: "Match the route number and direction. Ask “Maagi ka sa …?” to check if the jeepney passes your landmark.", icon: BusFront },
  { title: "Wait at a loading area", copy: "Use a designated jeepney stop or terminal. For a loop route, check which direction the vehicle is going.", icon: MapPin },
  { title: "Ask to get off", copy: "Tell the driver your landmark when you board. As you approach it, say “Lugar lang” to request a stop.", icon: MessageCircle },
];

export function Guide() {
  return <ScrollView contentContainerStyle={ui.stack}>
    <View style={styles.guideIntro}>
      <BookOpen size={27} color={palette.accent} />
      <Text accessibilityRole="header" style={styles.guideTitle}>First time riding?</Text>
      <Text style={styles.guideCopy}>How to board and get off a jeepney in Iloilo.</Text>
    </View>
    {tips.map(({ title, copy, icon: Icon }) => <View key={title} style={ui.card}>
      <View style={ui.row}><Icon size={20} color={palette.green} /><Text accessibilityRole="header" style={[ui.heading, ui.fill]}>{title}</Text></View>
      <Text style={ui.text}>{copy}</Text>
    </View>)}
    <View style={ui.card}>
      <Text accessibilityRole="header" style={ui.heading}>Route references</Text>
      <Text style={ui.muted}>The directory follows LTFRB Circular 2023-036 and uses the Ilonggo Engineer guide updated April 17, 2025.</Text>
      <External label="Approved LTFRB route plan" url={iloiloRoutePlan} />
      <External label="Ilonggo Engineer route guide" url={iloiloRouteGuide} />
    </View>
  </ScrollView>;
}

const styles = StyleSheet.create({
  intro: { gap: 9 },
  search: { minHeight: 50, flexDirection: "row", alignItems: "center", paddingHorizontal: 12, gap: 9, borderRadius: 15,
    backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.line },
  cardRow: { flexDirection: "row", alignItems: "center", gap: 8, padding: 14, borderRadius: 17, backgroundColor: palette.surface,
    borderColor: palette.line, borderWidth: 1 },
  routeCopy: { gap: 5 },
  thumbnail: { width: 62, height: 68, borderRadius: 10, backgroundColor: palette.soft },
  landmarkPhotoFrame: { alignSelf: "stretch", aspectRatio: 1.8, overflow: "hidden", borderRadius: 16, backgroundColor: palette.soft },
  landmarkPhoto: { width: "100%", height: "100%" },
  routeNumber: { color: palette.green, fontSize: 13, fontWeight: "800" },
  detailHeader: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingTop: 6 },
  close: { width: 48, height: 48, alignItems: "center", justifyContent: "center", borderRadius: 14, backgroundColor: palette.soft },
  direction: { backgroundColor: palette.background, borderRadius: 13, padding: 11, gap: 7 },
  guideIntro: { borderRadius: 24, padding: 18, gap: 9, backgroundColor: palette.forest },
  guideTitle: { color: "#FFFFFF", fontSize: 28, fontWeight: "900", letterSpacing: -0.6 },
  guideCopy: { color: "#EBF4E4", fontSize: 15, lineHeight: 23 },
});
