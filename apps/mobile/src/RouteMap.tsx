import { useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, ActivityIndicator, AppState, Modal, ScrollView, StyleSheet, Text, View } from "react-native";
import { Camera, GeoJSONSource, Layer, Map, Marker, type CameraRef } from "@maplibre/maplibre-react-native";
import { MapPin } from "lucide-react-native";
import { Accuracy, getForegroundPermissionsAsync, hasServicesEnabledAsync, requestForegroundPermissionsAsync, watchPositionAsync, type LocationObjectCoords, type LocationSubscription } from "expo-location";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, Polyline, Text as SvgText } from "react-native-svg";
import type { FeatureCollection, LineString } from "geojson";
import { basemapCamera, basemaps, basemapStyles, type Basemap } from "./data/basemaps";
import { landmarkMap, stopPosition, type Drawing, type Position } from "./data/map-data";
import { landmarkImages } from "./data/landmark-images";
import { maxUserPins, userPinTypes } from "./data/map-pins";
import { routePhotos } from "./data/route-photos";
import { nameOf, stops, type Stop } from "./data/transit";
import { PinEditor, pinIcons, useSavedPins, type PinDraft } from "./SavedPins";
import { Action, Choice, External, PhotoFrame, palette, ui } from "./ui";

type RouteFeature = { color: string; dashed: boolean; animate: boolean };
const directionLayout = { "line-join": "round" } as const;
const landmarkStops = Object.keys(stops) as Stop[];

function boundsOf(drawing: Drawing) {
  let west = Infinity, south = Infinity, east = -Infinity, north = -Infinity;
  const points = [
    ...drawing.lines.flatMap((item) => item.lines.flatMap((line) => line.coordinates)),
    ...drawing.markers.map(({ stop }) => stopPosition(stop)),
  ];
  for (const [longitude, latitude] of points) {
    west = Math.min(west, longitude);
    east = Math.max(east, longitude);
    south = Math.min(south, latitude);
    north = Math.max(north, latitude);
  }
  return [west, south, east, north] as [number, number, number, number];
}

function Flow({ running }: { running: boolean }) {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    if (!running) return;
    const started = Date.now();
    const timer = setInterval(() => setPhase(Math.floor(((Date.now() - started) % 1100) / 1100 * 28) / 4), 55);
    return () => clearInterval(timer);
  }, [running]);
  const dash = phase <= 3 ? [phase, 4, 3 - phase, 0] : [0, phase - 3, 3, 7 - phase];
  return <Layer id="route-motion" type="line" filter={["==", ["get", "animate"], true]} layout={{ ...directionLayout, visibility: running ? "visible" : "none" }}
    paint={{ "line-color": "#EAFF99", "line-width": 2.7, "line-dasharray": dash }} />;
}

function RouteOutline({ drawing }: { drawing: Drawing }) {
  const [west, south, east, north] = boundsOf(drawing);
  const scale = Math.min(272 / Math.max(east - west, 0.00001), 214 / Math.max(north - south, 0.00001));
  const project = ([lng, lat]: [number, number]) => [
    160 + (lng - (west + east) / 2) * scale,
    130 - (lat - (south + north) / 2) * scale,
  ];
  return <Svg width="100%" height="100%" viewBox="0 0 320 260" accessibilityLabel="Approximate route outline">
    {drawing.lines.flatMap((item) => item.lines.map((line, index) => {
      const points = line.coordinates.map((pair) => project(pair).join(",")).join(" ");
      return <Polyline key={item.id + index} points={points} fill="none" stroke={item.color} strokeWidth={5}
        strokeDasharray={item.dashed || line.approximate ? "7,5" : undefined} strokeLinejoin="round" />;
    }))}
    {drawing.markers.map(({ stop, number }) => {
      const [x, y] = project(stopPosition(stop));
      return <Circle key={stop} cx={x} cy={y} r={number ? 12 : 3} fill={number ? palette.forest : palette.surface}
        stroke={number ? palette.surface : palette.green} strokeWidth={2} />;
    })}
    {drawing.markers.map(({ stop, number }) => {
      if (!number) return null;
      const [x, y] = project(stopPosition(stop));
      return <SvgText key={stop} x={x} y={y + 4} textAnchor="middle" fill="#FFF" fontWeight="700" fontSize={12}>{number}</SvgText>;
    })}
  </Svg>;
}

export function RouteMap({ drawing, description, selectedFrom, selectedTo }: {
  drawing: Drawing;
  description: string;
  selectedFrom?: Stop | null;
  selectedTo?: Stop | null;
}) {
  const [basemap, setBasemap] = useState<Basemap>("osm-3d");
  const [playing, setPlaying] = useState(false);
  const [foreground, setForeground] = useState(AppState.currentState !== "background");
  const [outline, setOutline] = useState(false);
  const [fitRequest, setFitRequest] = useState(0);
  const [readyStyle, setReadyStyle] = useState<Basemap | null>(null);
  const [placing, setPlacing] = useState(false);
  const [draft, setDraft] = useState<PinDraft | null>(null);
  const [landmark, setLandmark] = useState<Stop | null>(null);
  const [location, setLocation] = useState<LocationObjectCoords | null>(null);
  const [locationStatus, setLocationStatus] = useState("");
  const [tracking, setTracking] = useState(false);
  const { pins, ready: pinsReady, busy, error } = useSavedPins();
  const camera = useRef<CameraRef>(null);
  const centered = useRef(false);

  useEffect(() => {
    let mounted = true;
    const applyPreference = (reduce: boolean) => { if (mounted) setPlaying(!reduce); };
    void AccessibilityInfo.isReduceMotionEnabled().then(applyPreference).catch(() => {});
    const motion = AccessibilityInfo.addEventListener("reduceMotionChanged", applyPreference);
    const app = AppState.addEventListener("change", (state) => setForeground(state === "active"));
    return () => { mounted = false; motion.remove(); app.remove(); };
  }, []);

  const bounds = useMemo(() => boundsOf(drawing), [drawing]);
  const data = useMemo<FeatureCollection<LineString, RouteFeature>>(() => ({
    type: "FeatureCollection",
    features: drawing.lines.flatMap((item) => item.lines.map((line) => ({
      type: "Feature",
      geometry: { type: "LineString", coordinates: line.coordinates },
      properties: { color: item.color, dashed: item.dashed || line.approximate, animate: item.animate && !line.approximate },
    }))),
  }), [drawing]);

  useEffect(() => {
    if (outline || readyStyle !== basemap) return;
    camera.current?.fitBounds(bounds, {
      ...basemapCamera(basemap),
      padding: { top: 42, right: 38, bottom: 38, left: 38 },
      duration: 0,
    });
  }, [bounds, basemap, fitRequest, outline, readyStyle]);

  useEffect(() => {
    if (!tracking || !foreground || !location || outline || readyStyle !== basemap || centered.current || !camera.current) return;
    camera.current.jumpTo({ center: [location.longitude, location.latitude], zoom: 14 });
    centered.current = true;
  }, [tracking, foreground, location, outline, readyStyle, basemap]);

  useEffect(() => {
    if (!tracking) return;
    if (outline) {
      setLocationStatus("Live location paused until the street map is open.");
      return;
    }

    // Expo pauses and resumes the same native watch as the Android activity changes state.
    let active = true;
    let subscription: LocationSubscription | undefined;
    let resumeListener: ReturnType<typeof AppState.addEventListener> | undefined;
    setLocationStatus("Finding your location…");

    function stopWithMessage(message: string) {
      setTracking(false);
      setLocation(null);
      setLocationStatus(message);
    }

    function reportWatchError() {
      if (active) stopWithMessage("Couldn’t start live location. Check your Android location settings and try again.");
    }

    async function subscribe() {
      const watch = await watchPositionAsync(
        { accuracy: Accuracy.High, timeInterval: 3000, distanceInterval: 5, mayShowUserSettingsDialog: false },
        ({ coords }) => {
          if (!active || AppState.currentState !== "active") return;
          setLocation(coords);
          setLocationStatus("Live location is on.");
        },
        () => {
          if (active && AppState.currentState === "active") setLocationStatus("Waiting for a location signal…");
        },
      );
      if (active) subscription = watch;
      else watch.remove();
    }

    async function startWatching() {
      let permission = await getForegroundPermissionsAsync();
      if (!active) return;
      if (!permission.granted && permission.canAskAgain) {
        permission = await requestForegroundPermissionsAsync();
      }
      if (!active) return;
      if (!permission.granted) {
        stopWithMessage("Allow location access for Sakay Iloilo in Android settings, then try again.");
        return;
      }

      const enabled = await hasServicesEnabledAsync();
      if (!active) return;
      if (!enabled) {
        stopWithMessage("Turn on Location in Android settings, then try again.");
        return;
      }
      if (AppState.currentState === "active") {
        await subscribe();
        return;
      }
      resumeListener = AppState.addEventListener("change", (state) => {
        if (state !== "active") return;
        resumeListener?.remove();
        resumeListener = undefined;
        if (active) void subscribe().catch(reportWatchError);
      });
    }

    void startWatching().catch(reportWatchError);
    return () => {
      active = false;
      resumeListener?.remove();
      subscription?.remove();
    };
  }, [tracking, outline]);

  const animated = data.features.some((line) => line.properties.animate);
  const numbered = drawing.markers.filter((marker) => marker.number !== undefined);
  const canPlace = pinsReady && !busy && pins.length < maxUserPins && !outline && readyStyle === basemap;

  function placePin([longitude, latitude]: Position) {
    setDraft({ longitude, latitude });
    setPlacing(false);
  }

  function toggleLocation() {
    if (tracking) {
      setTracking(false);
      setLocation(null);
      setLocationStatus("Live location is off.");
      return;
    }
    centered.current = false;
    setLocation(null);
    setTracking(true);
  }

  return <View style={ui.card}>
    <Text accessibilityRole="header" style={ui.title}>Iloilo route map</Text>
    <Text style={ui.muted}>{description}</Text>
    <Text style={ui.label}>MAP STYLE</Text>
    <View style={ui.wrap}>
      {basemaps.map(({ id, label }) => <Choice key={id} label={label} selected={!outline && basemap === id}
        onPress={() => {
          if (basemap === id && !outline) return;
          setReadyStyle(null);
          setBasemap(id);
          setOutline(false);
          setPlacing(false);
        }} />)}
    </View>
    <View style={ui.wrap}>
      <Choice label={placing ? "Cancel placement" : "Add a pin"} disabled={!placing && !canPlace}
        onPress={() => setPlacing((value) => !value)} />
      {(!outline || tracking) && <Choice label={tracking ? "Stop live location" : "My location"}
        onPress={toggleLocation} disabled={!tracking && readyStyle !== basemap} />}
    </View>
    {locationStatus ? <Text accessibilityLiveRegion="polite" style={ui.muted}>{locationStatus}</Text> : null}
    {tracking && typeof location?.accuracy === "number" &&
      <Text style={ui.muted}>Accuracy about {Math.max(1, Math.round(location.accuracy))} m.</Text>}
    {placing && <Text accessibilityLiveRegion="polite" style={ui.muted}>Tap a location on the map to place your pin.</Text>}
    {!outline && !placing && <Text style={ui.muted}>
      Drag to move the map. Pinch to zoom or twist with two fingers to rotate.
      {basemap === "osm-3d" ? " Slide two fingers up or down to tilt." : ""}
    </Text>}
    <View style={styles.frame}>
      {/* Explicit dragPan also lets MapLibre keep map touches from the enclosing Android ScrollView. */}
      {outline ? <RouteOutline drawing={drawing} /> : <Map key={basemap} mapStyle={basemapStyles[basemap]}
        style={ui.fill} androidView="texture" logo={false} compass
        dragPan touchZoom doubleTapZoom touchRotate touchPitch={basemap === "osm-3d"}
        onDidFinishLoadingMap={() => setReadyStyle(basemap)}
        onDidFailLoadingMap={() => { setReadyStyle(null); setOutline(true); setPlacing(false); }}
        onPress={placing ? ({ nativeEvent }) => placePin(nativeEvent.lngLat) : undefined}>
        <Camera ref={camera} maxZoom={17}
          initialViewState={{ center: [122.551, 10.714], zoom: 12.25, ...basemapCamera(basemap) }} />
        <GeoJSONSource id="sakay-routes" data={data}>
          <Layer id="route-halo" type="line" layout={directionLayout} paint={{ "line-color": "#FFF", "line-width": 9 }} />
          <Layer id="route-solid" type="line" layout={{ ...directionLayout, "line-cap": "round" }}
            filter={["==", ["get", "dashed"], false]} paint={{ "line-color": ["get", "color"], "line-width": 6 }} />
          <Layer id="route-approximate" type="line" layout={directionLayout}
            filter={["==", ["get", "dashed"], true]} paint={{ "line-color": ["get", "color"], "line-width": 4, "line-dasharray": [2, 2] }} />
          <Flow running={foreground && playing && animated} />
        </GeoJSONSource>
        {landmarkStops.map((stop) => {
          const milestone = numbered.find((marker) => marker.stop === stop);
          const from = stop === selectedFrom;
          const to = stop === selectedTo;
          const position = stopPosition(stop);
          return <Marker key={stop} id={stop} lngLat={position} anchor={milestone ? "center" : "bottom"}
            onPress={({ nativeEvent }) => placing ? placePin(nativeEvent.lngLat) : setLandmark(stop)}>
            <View accessible={!placing} accessibilityRole="button"
              accessibilityLabel={`View ${nameOf(stop)} landmark details`}
              accessibilityState={{ selected: from || to }}
              accessibilityActions={placing ? undefined : [{ name: "activate" }]}
              onAccessibilityAction={({ nativeEvent }) => {
                if (!placing && nativeEvent.actionName === "activate") setLandmark(stop);
              }}
              style={[styles.pin, !milestone && !from && !to && styles.landmarkPin, from && styles.fromPin, to && styles.toPin]}>
              {milestone ? <Text style={[styles.pinText, to && styles.toPinText]}>{milestone.number}</Text>
                : <MapPin size={15} color={to ? palette.forest : "#FFF"} />}
            </View>
          </Marker>;
        })}
        {pins.map((pin) => {
          const Icon = pinIcons[pin.type];
          return <Marker key={pin.id} id={pin.id} lngLat={[pin.longitude, pin.latitude]} anchor="bottom"
            onPress={({ nativeEvent }) => placing ? placePin(nativeEvent.lngLat) : setDraft(pin)}>
            <View accessibilityLabel={`Saved place: ${pin.text}`} style={styles.savedMarker}>
              <Icon size={19} color={palette.forest} fill={palette.accent} />
            </View>
          </Marker>;
        })}
        {tracking && location && <GeoJSONSource id="sakay-my-location" data={{
          type: "Feature",
          properties: {},
          geometry: { type: "Point", coordinates: [location.longitude, location.latitude] },
        }}>
          <Layer id="my-location-halo" type="circle" paint={{
            "circle-radius": 11, "circle-color": "#2563EB", "circle-opacity": 0.28,
          }} />
          <Layer id="my-location-dot" type="circle" paint={{
            "circle-radius": 6, "circle-color": "#2563EB", "circle-stroke-color": "#FFF", "circle-stroke-width": 2,
          }} />
        </GeoJSONSource>}
      </Map>}
      {!outline && readyStyle !== basemap && (
        <View pointerEvents="none" accessibilityLiveRegion="polite" style={styles.mapLoading}>
          <ActivityIndicator size="small" color={palette.green} />
          <Text style={ui.muted}>Loading street map…</Text>
        </View>
      )}
    </View>
    <View style={ui.wrap}>
      {!outline && <Choice label="Fit route" onPress={() => setFitRequest((count) => count + 1)} />}
      {!outline && animated && <Choice label={playing ? "Pause animation" : "Play animation"} onPress={() => setPlaying((value) => !value)} />}
      <Choice label={outline ? "Show street map" : "Use route outline"} onPress={() => {
        setReadyStyle(null);
        setOutline((value) => !value);
        setPlacing(false);
      }} />
    </View>
    {numbered.map(({ stop, title, number }) => <External key={stop} label={`${number}. ${title} ${nameOf(stop)}`} url={landmarkMap(stop)} />)}
    {!outline && <View style={styles.landmarkGuide} accessibilityLabel="Landmark pin guide">
      <View style={ui.wrap}>
        <View style={ui.row}><MapPin size={15} color={palette.muted} /><Text style={ui.muted}>Landmarks</Text></View>
        <View style={ui.row}><MapPin size={15} color={palette.forest} fill={palette.forest} /><Text style={ui.muted}>From</Text></View>
        <View style={ui.row}><MapPin size={15} color={palette.forest} fill={palette.accent} /><Text style={ui.muted}>To</Text></View>
      </View>
      <Text style={ui.muted}>Tap a landmark pin to see its name, area, and photo.</Text>
    </View>}
    <Text style={ui.muted}>{outline ? "Showing the route outline. Street tiles require an internet connection." : "Paths are approximate. Confirm the signboard and loading area before boarding."}</Text>
    {!outline && basemap === "carto" && <Text style={ui.muted}>CARTO Positron design, adapted by OpenMapTiles</Text>}
    {!outline && basemap === "osm-3d" && <Text style={ui.muted}>Zoom in to see 3D buildings where mapped.</Text>}
    <Text accessibilityRole="header" style={ui.heading}>My map pins</Text>
    {error ? <Text accessibilityRole="alert" style={styles.pinError}>{error}</Text> : null}
    {pinsReady && <Text style={ui.muted}>{pins.length} / {maxUserPins} saved on this device</Text>}
    {!!pins.length && <View style={ui.wrap}>
      {pins.map((pin) => <Choice key={pin.id}
        label={`${userPinTypes.find((type) => type.id === pin.type)?.label} · ${pin.text}`}
        onPress={() => { setPlacing(false); setDraft(pin); }} />)}
    </View>}
    {draft && <PinEditor key={draft.id ?? "new"} draft={draft} onClose={() => setDraft(null)} />}
    {landmark && <LandmarkDetails stop={landmark} onClose={() => setLandmark(null)} />}
  </View>;
}

function LandmarkDetails({ stop, onClose }: { stop: Stop; onClose: () => void }) {
  const image = landmarkImages[stop];
  const source = routePhotos[image.src];
  return <Modal animationType="slide" onRequestClose={onClose}>
    <SafeAreaView style={ui.page} accessibilityViewIsModal>
      <ScrollView contentContainerStyle={ui.stack}>
        <View style={ui.card}>
          <Text accessibilityRole="header" style={ui.title}>{nameOf(stop)}</Text>
          <Text style={ui.muted}>{stops[stop][1]}</Text>
          {source && <PhotoFrame source={source} label={image.alt} />}
          <External label="Open landmark in Maps" url={landmarkMap(stop)} />
        </View>
        <Action secondary label="Close landmark details" onPress={onClose} />
      </ScrollView>
    </SafeAreaView>
  </Modal>;
}

const styles = StyleSheet.create({
  frame: { height: 322, borderColor: palette.line, borderWidth: 1, borderRadius: 15, backgroundColor: "#E8EEDF", overflow: "hidden" },
  pin: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: "#FFF", backgroundColor: palette.forest, alignItems: "center", justifyContent: "center" },
  pinText: { color: "#FFF", fontSize: 13, fontWeight: "900", includeFontPadding: false },
  landmarkPin: { width: 25, height: 25, backgroundColor: palette.muted },
  fromPin: { backgroundColor: palette.forest },
  toPin: { backgroundColor: palette.accent },
  toPinText: { color: palette.forest },
  landmarkGuide: { gap: 5 },
  mapLoading: { position: "absolute", alignSelf: "center", top: 12, flexDirection: "row", alignItems: "center", gap: 7, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 12, backgroundColor: palette.surface },
  savedMarker: { width: 32, height: 32, borderRadius: 16, borderWidth: 1.5, borderColor: palette.forest, backgroundColor: palette.accent, alignItems: "center", justifyContent: "center" },
  pinError: { color: palette.danger, fontSize: 14 },
});
