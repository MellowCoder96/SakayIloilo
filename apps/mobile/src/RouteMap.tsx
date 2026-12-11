import { useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, AppState, StyleSheet, Text, View } from "react-native";
import { Camera, GeoJSONSource, Layer, Map, Marker, type CameraRef } from "@maplibre/maplibre-react-native";
import Svg, { Circle, Polyline, Text as SvgText } from "react-native-svg";
import type { FeatureCollection, LineString } from "geojson";
import { basemapCamera, basemaps, basemapStyles, type Basemap } from "./data/basemaps";
import { landmarkMap, stopPosition, type Drawing } from "./data/map-data";
import { maxUserPins, userPinTypes } from "./data/map-pins";
import { nameOf } from "./data/transit";
import { PinEditor, pinIcons, useSavedPins, type PinDraft } from "./SavedPins";
import { Choice, External, palette, ui } from "./ui";

type RouteFeature = { color: string; dashed: boolean; animate: boolean };
const directionLayout = { "line-join": "round" } as const;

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

export function RouteMap({ drawing, description }: { drawing: Drawing; description: string }) {
  const [basemap, setBasemap] = useState<Basemap>("osm-3d");
  const [playing, setPlaying] = useState(false);
  const [foreground, setForeground] = useState(AppState.currentState !== "background");
  const [outline, setOutline] = useState(false);
  const [fitRequest, setFitRequest] = useState(0);
  const [readyStyle, setReadyStyle] = useState<Basemap | null>(null);
  const [placing, setPlacing] = useState(false);
  const [draft, setDraft] = useState<PinDraft | null>(null);
  const { pins, ready: pinsReady, busy, error } = useSavedPins();
  const camera = useRef<CameraRef>(null);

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

  const animated = data.features.some((line) => line.properties.animate);
  const numbered = drawing.markers.filter((marker) => marker.number !== undefined);
  const canPlace = pinsReady && !busy && pins.length < maxUserPins && !outline && readyStyle === basemap;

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
    </View>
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
        onPress={placing ? ({ nativeEvent }) => {
          const [longitude, latitude] = nativeEvent.lngLat;
          setDraft({ longitude, latitude });
          setPlacing(false);
        } : undefined}>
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
        {drawing.markers.map(({ stop, title, number }) => <Marker key={stop} id={stop} lngLat={stopPosition(stop)}>
          <View accessible accessibilityLabel={title ? `${number}. ${title} ${nameOf(stop)}` : nameOf(stop)}
            style={number ? styles.pin : styles.dot}>
            {number ? <Text style={styles.pinText}>{number}</Text> : null}
          </View>
        </Marker>)}
        {pins.map((pin) => {
          const Icon = pinIcons[pin.type];
          return <Marker key={pin.id} id={pin.id} lngLat={[pin.longitude, pin.latitude]} anchor="bottom"
            onPress={placing ? undefined : () => setDraft(pin)}>
            <View accessibilityLabel={`Saved place: ${pin.text}`} style={styles.savedMarker}>
              <Icon size={19} color={palette.forest} fill={palette.accent} />
            </View>
          </Marker>;
        })}
      </Map>}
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
  </View>;
}

const styles = StyleSheet.create({
  frame: { height: 322, borderColor: palette.line, borderWidth: 1, borderRadius: 15, backgroundColor: "#E8EEDF", overflow: "hidden" },
  pin: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: "#FFF", backgroundColor: palette.forest, alignItems: "center", justifyContent: "center" },
  pinText: { color: "#FFF", fontSize: 13, fontWeight: "900", includeFontPadding: false },
  dot: { width: 9, height: 9, borderRadius: 5, borderWidth: 1.5, borderColor: palette.green, backgroundColor: "#FFF" },
  savedMarker: { width: 32, height: 32, borderRadius: 16, borderWidth: 1.5, borderColor: palette.forest, backgroundColor: palette.accent, alignItems: "center", justifyContent: "center" },
  pinError: { color: palette.danger, fontSize: 14 },
});
