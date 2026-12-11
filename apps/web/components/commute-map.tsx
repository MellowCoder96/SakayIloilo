import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import gsap from "gsap";
import type { FeatureCollection, LineString } from "geojson";
import type { Map as MapLibreMap, MapMouseEvent } from "maplibre-gl";
import { Bookmark, MapPin, Star } from "lucide-react";
import {
  Map,
  MapControls,
  MapMarker,
  MarkerContent,
  MarkerPopup,
  useMap,
} from "@/components/ui/map";
import { Button } from "@/components/ui/button";
import { nameOf, routes, stops, type Route, type Stop } from "@/lib/transit";
import { stopPosition, type Drawing, type Position } from "@/lib/map-data";
import { basemapCamera, basemapStyles, type Basemap } from "@/lib/basemaps";
import type { PinCoordinates, UserMapPin } from "@/lib/map-pins";
import { landmarkImages } from "@/lib/landmark-images";
import Image from "next/image";

type MapPanelProps = {
  basemap: Basemap;
  drawing: Drawing;
  playing: boolean;
  fitRequest: number;
  selectedFrom: Stop | null;
  selectedTo: Stop | null;
  userPins: UserMapPin[];
  placingPin: boolean;
  onPlacePin: (coordinates: PinCoordinates) => void;
  onEditPin: (pin: UserMapPin) => void;
  onRemovePin: (id: string) => void;
  onRoutePick?: (route: Route) => void;
  onReady: () => void;
  onUnavailable: () => void;
};
type LineProperties = {
  route: Route["id"];
  color: string;
  dashed: boolean;
  animate: boolean;
};

const sourceId = "sakay-routes";
const lineIds = [
  "sakay-halo",
  "sakay-line",
  "sakay-return",
  "sakay-flow",
] as const;
const userPinIcons = { place: MapPin, favorite: Star, bookmark: Bookmark };
const landmarkStops = Object.keys(stops) as Stop[];

function RouteLayers({
  data,
  playing,
  onRoutePick,
}: {
  data: FeatureCollection<LineString, LineProperties>;
  playing: boolean;
  onRoutePick?: (route: Route) => void;
}) {
  const { map, isLoaded } = useMap();
  useEffect(() => {
    if (!map || !isLoaded) return;
    map.addSource(sourceId, {
      type: "geojson",
      data: { type: "FeatureCollection", features: [] },
    });
    map.addLayer({
      id: lineIds[0],
      type: "line",
      source: sourceId,
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": "#fff", "line-opacity": 0.78, "line-width": 10 },
    });
    map.addLayer({
      id: lineIds[1],
      type: "line",
      source: sourceId,
      filter: ["==", ["get", "dashed"], false],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": ["get", "color"],
        "line-opacity": 0.96,
        "line-width": 6,
      },
    });
    map.addLayer({
      id: lineIds[2],
      type: "line",
      source: sourceId,
      filter: ["==", ["get", "dashed"], true],
      layout: { "line-cap": "butt", "line-join": "round" },
      paint: {
        "line-color": ["get", "color"],
        "line-dasharray": [2, 2],
        "line-width": 3.5,
      },
    });
    map.addLayer({
      id: lineIds[3],
      type: "line",
      source: sourceId,
      filter: ["==", ["get", "animate"], true],
      layout: { "line-cap": "butt", "line-join": "round", visibility: "none" },
      paint: {
        "line-color": "#edff99",
        "line-dasharray": [3, 4],
        "line-width": 3,
      },
    });
    return () => {
      for (const id of [...lineIds].reverse()) {
        if (map.getLayer(id)) map.removeLayer(id);
      }
      if (map.getSource(sourceId)) map.removeSource(sourceId);
    };
  }, [map, isLoaded]);

  useEffect(() => {
    if (!map || !isLoaded) return;
    map.getSource<import("maplibre-gl").GeoJSONSource>(sourceId)?.setData(data);
  }, [map, isLoaded, data]);

  useEffect(() => {
    if (!map || !isLoaded || !onRoutePick) return;
    const target = [lineIds[1], lineIds[2]];
    const listen = map.on("click", target, (event) => {
      const found = routes.find(
        (route) => route.id === event.features?.[0]?.properties?.route,
      );
      if (found) onRoutePick(found);
    });
    const enter = map.on("mouseenter", target, () => {
      map.getCanvas().style.cursor = "pointer";
    });
    const leave = map.on("mouseleave", target, () => {
      map.getCanvas().style.cursor = "";
    });
    return () => {
      listen.unsubscribe();
      enter.unsubscribe();
      leave.unsubscribe();
      map.getCanvas().style.cursor = "";
    };
  }, [map, isLoaded, onRoutePick]);

  useEffect(() => {
    const flow = lineIds[3];
    if (!map?.getLayer(flow) || !playing) return;
    map.setLayoutProperty(flow, "visibility", "visible");
    const phase = { value: 0 };
    let previousOffset = -1;
    const tween = gsap.to(phase, {
      value: 7,
      duration: 1.05,
      repeat: -1,
      ease: "none",
      onUpdate: () => {
        if (!map.getLayer(flow)) return;
        const offset = Math.floor(phase.value * 4) / 4;
        if (offset === previousOffset) return;
        previousOffset = offset;
        const dash =
          offset <= 3
            ? [offset, 4, 3 - offset, 0]
            : [0, offset - 3, 3, 7 - offset];
        map.setPaintProperty(flow, "line-dasharray", dash);
      },
    });
    return () => {
      tween.kill();
      if (map.getLayer(flow)) map.setLayoutProperty(flow, "visibility", "none");
    };
  }, [map, isLoaded, playing]);

  return null;
}

function UserPinLayer({
  pins,
  placingPin,
  onPlacePin,
  onEditPin,
  onRemovePin,
}: {
  pins: UserMapPin[];
  placingPin: boolean;
  onPlacePin: (coordinates: PinCoordinates) => void;
  onEditPin: (pin: UserMapPin) => void;
  onRemovePin: (id: string) => void;
}) {
  const { map, isLoaded } = useMap();

  useEffect(() => {
    if (!map || !isLoaded) return;
    const canvas = map.getCanvas();
    if (!placingPin) {
      canvas.style.cursor = "";
      return;
    }

    const handleClick = (event: MapMouseEvent) => {
      onPlacePin({
        longitude: event.lngLat.lng,
        latitude: event.lngLat.lat,
      });
    };
    canvas.style.cursor = "crosshair";
    map.on("click", handleClick);
    return () => {
      map.off("click", handleClick);
      canvas.style.cursor = "";
    };
  }, [map, isLoaded, placingPin, onPlacePin]);

  return pins.map((pin) => {
    const Icon = userPinIcons[pin.type];
    return (
      <MapMarker
        key={pin.id}
        longitude={pin.longitude}
        latitude={pin.latitude}
        anchor="bottom"
      >
        <MarkerContent>
          <button
            type="button"
            className={`personal-map-pin ${pin.type}`}
            aria-label={`Saved place: ${pin.text}`}
            title={pin.text}
          >
            <Icon aria-hidden="true" />
          </button>
        </MarkerContent>
        <MarkerPopup closeButton maxWidth="240px">
          <div className="personal-pin-popup">
            <strong>{pin.text}</strong>
            <div className="personal-pin-popup-actions">
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() => onEditPin(pin)}
              >
                Edit
              </Button>
              <Button
                type="button"
                size="xs"
                variant="destructive"
                onClick={() => onRemovePin(pin.id)}
              >
                Remove
              </Button>
            </div>
          </div>
        </MarkerPopup>
      </MapMarker>
    );
  });
}

function LandmarkPins({
  from,
  to,
  placingPin,
}: {
  from: Stop | null;
  to: Stop | null;
  placingPin: boolean;
}) {
  return landmarkStops.map((stop) => {
    const isFrom = stop === from;
    const isTo = stop === to;
    const [longitude, latitude] = stopPosition(stop);
    const label = nameOf(stop);

    return (
      <MapMarker
        key={stop}
        longitude={longitude}
        latitude={latitude}
        anchor="bottom"
      >
        <MarkerContent
          className={`landmark-marker-content${placingPin ? " placing-pin" : ""}`}
        >
          <div className="landmark-marker">
            <button
              type="button"
              className={`landmark-map-pin${isFrom ? " from" : ""}${
                isTo ? " to" : ""
              }`}
              aria-label={`View ${label} landmark details`}
              aria-pressed={isFrom || isTo}
              title={label}
              tabIndex={placingPin ? -1 : undefined}
            >
              <MapPin aria-hidden="true" />
            </button>
          </div>
        </MarkerContent>
        <MarkerPopup closeButton maxWidth="260px">
          <LandmarkPopup stop={stop} />
        </MarkerPopup>
      </MapMarker>
    );
  });
}

function LandmarkPopup({ stop }: { stop: Stop }) {
  const image = landmarkImages[stop];

  return (
    <div className="landmark-popup">
      <Image
        className="landmark-popup-image"
        src={image.src}
        alt={image.alt}
        width={520}
        height={300}
        unoptimized
      />
      <div className="landmark-popup-details">
        <strong>{nameOf(stop)}</strong>
        <span>
          <MapPin aria-hidden="true" />
          {stops[stop][1]}
        </span>
      </div>
    </div>
  );
}

function MapReadySignal({ onReady }: { onReady: () => void }) {
  const { isLoaded } = useMap();

  useEffect(() => {
    if (isLoaded) onReady();
  }, [isLoaded, onReady]);

  return null;
}

function MapCamera({
  drawing,
  request,
  basemap,
}: {
  drawing: Drawing;
  request: number;
  basemap: Basemap;
}) {
  const { map, isLoaded } = useMap();
  const previous = useRef<{
    map: MapLibreMap;
    drawing: Drawing;
    request: number;
    basemap: Basemap;
  } | null>(null);

  useEffect(() => {
    if (!map || !isLoaded) return;
    const last = previous.current;
    const needsFit =
      !last ||
      last.map !== map ||
      last.drawing !== drawing ||
      last.request !== request;
    const is3d = basemap === "osm-3d";
    const changedPitchMode =
      !last || last.map !== map || (last.basemap === "osm-3d") !== is3d;
    previous.current = { map, drawing, request, basemap };

    const camera = basemapCamera(basemap);
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)")
      .matches
      ? 0
      : 500;
    if (changedPitchMode) {
      if (is3d) {
        map.dragRotate.enable();
        map.touchPitch.enable();
      } else {
        map.dragRotate.disable();
        map.touchPitch.disable();
      }
    }

    if (!needsFit) {
      if (changedPitchMode) map.easeTo({ ...camera, duration });
      return;
    }

    const points = [
      ...drawing.lines.flatMap((route) =>
        route.lines.flatMap((line) => line.coordinates),
      ),
      ...drawing.markers.map(({ stop }) => stopPosition(stop)),
    ];

    if (!points.length) return;

    const sw: Position = [...points[0]];
    const ne: Position = [...points[0]];

    for (const [lng, lat] of points) {
      sw[0] = Math.min(sw[0], lng);
      sw[1] = Math.min(sw[1], lat);
      ne[0] = Math.max(ne[0], lng);
      ne[1] = Math.max(ne[1], lat);
    }

    map.fitBounds([sw, ne], {
      ...camera,
      padding: 47,
      maxZoom: 15.75,
      duration,
    });
  }, [map, isLoaded, drawing, request, basemap]);
  return null;
}

class MapBoundary extends Component<
  { children: ReactNode; fallback: ReactNode; onUnavailable: () => void },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onUnavailable();
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function RouteSketch({ drawing }: { drawing: Drawing }) {
  const points = [
    ...drawing.lines.flatMap((route) =>
      route.lines.flatMap((line) => line.coordinates),
    ),
    ...drawing.markers.map(({ stop }) => stopPosition(stop)),
  ];

  if (!points.length) return null;

  const minX = Math.min(...points.map((p) => p[0]));
  const minY = Math.min(...points.map((p) => p[1]));
  const scale = Math.min(
    580 / (Math.max(...points.map((p) => p[0])) - minX || 1),
    265 / (Math.max(...points.map((p) => p[1])) - minY || 1),
  );
  const x = (lng: number) => 28 + (lng - minX) * scale;
  const y = (lat: number) => 296 - (lat - minY) * scale;

  return (
    <div className="map-sketch">
      <p role="status">
        The street map is unavailable. The route outline is shown here.
      </p>
      <svg
        viewBox="0 0 640 325"
        role="img"
        aria-label="Approximate route outline"
      >
        {drawing.lines.flatMap((route) =>
          route.lines.map((line, index) => (
            <polyline
              key={route.id + "-" + index}
              fill="none"
              stroke={route.color}
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={
                route.dashed || line.approximate ? "5 5" : undefined
              }
              points={line.coordinates
                .map(([lng, lat]) => x(lng) + "," + y(lat))
                .join(" ")}
            />
          )),
        )}
        {drawing.markers.map(({ stop, number }) => {
          const [lng, lat] = stopPosition(stop);
          return (
            <g key={stop}>
              <title>{nameOf(stop)}</title>
              <circle
                cx={x(lng)}
                cy={y(lat)}
                r={number ? 9 : 4}
                fill="#173c2d"
                stroke="white"
                strokeWidth="2"
              />
              {number && (
                <text
                  x={x(lng)}
                  y={y(lat) + 4}
                  textAnchor="middle"
                  fill="white"
                  fontSize="10"
                >
                  {number}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function CommuteMap({
  basemap,
  drawing,
  playing,
  fitRequest,
  selectedFrom,
  selectedTo,
  userPins,
  placingPin,
  onPlacePin,
  onEditPin,
  onRemovePin,
  onRoutePick,
  onReady,
  onUnavailable,
}: MapPanelProps) {
  const [location, setLocation] = useState<GeolocationCoordinates | null>(null);
  const [locationStatus, setLocationStatus] = useState("");
  const data = useMemo<FeatureCollection<LineString, LineProperties>>(
    () => ({
      type: "FeatureCollection",
      features: drawing.lines.flatMap((route) =>
        route.lines.map((line) => ({
          type: "Feature",
          geometry: { type: "LineString", coordinates: line.coordinates },
          properties: {
            route: route.route.id,
            color: route.color,
            dashed: route.dashed || line.approximate,
            animate: route.animate && !line.approximate,
          },
        })),
      ),
    }),
    [drawing],
  );

  return (
    <MapBoundary
      fallback={<RouteSketch drawing={drawing} />}
      onUnavailable={onUnavailable}
    >
      <div className="map-viewport">
        <Map
          styles={basemapStyles[basemap]}
          theme="light"
          center={[122.551, 10.714]}
          zoom={12.25}
          scrollZoom={false}
          dragRotate={false}
          touchPitch={false}
          cooperativeGestures={true}
          className="commute-map"
        >
          <MapControls
            position="top-left"
            showZoom
            showCompass={basemap === "osm-3d"}
            showFullscreen
            showLocate
            onLocationChange={setLocation}
            onLocationStatus={setLocationStatus}
          />
          <MapReadySignal onReady={onReady} />
          <RouteLayers
            data={data}
            playing={playing}
            onRoutePick={placingPin ? undefined : onRoutePick}
          />
          <MapCamera drawing={drawing} request={fitRequest} basemap={basemap} />
          <LandmarkPins
            from={selectedFrom}
            to={selectedTo}
            placingPin={placingPin}
          />
          {drawing.markers
            .filter(({ number }) => number)
            .map(({ stop, number }) => {
              const [longitude, latitude] = stopPosition(stop);
              const isFrom = stop === selectedFrom;
              const isTo = stop === selectedTo;
              return (
                <MapMarker
                  key={stop}
                  longitude={longitude}
                  latitude={latitude}
                >
                  <MarkerContent
                    className={
                      placingPin ? "map-route-stop-content placing-pin" : undefined
                    }
                  >
                    <button
                      type="button"
                      aria-label={`View ${nameOf(stop)} landmark details`}
                      className={`trip-pin${isFrom ? " from" : ""}${
                        isTo ? " to" : ""
                      }`}
                    >
                      {number}
                    </button>
                  </MarkerContent>
                  <MarkerPopup closeButton maxWidth="260px">
                    <LandmarkPopup stop={stop} />
                  </MarkerPopup>
                </MapMarker>
              );
            })}
          <UserPinLayer
            pins={userPins}
            placingPin={placingPin}
            onPlacePin={onPlacePin}
            onEditPin={onEditPin}
            onRemovePin={onRemovePin}
          />
          {location && (
            <MapMarker
              longitude={location.longitude}
              latitude={location.latitude}
              className="!pointer-events-none"
            >
              <MarkerContent className="!cursor-default">
                <span
                  role="img"
                  aria-label="Your last reported location"
                  className="block size-4 rounded-full border-2 border-white bg-blue-600 ring-4 ring-blue-600/30"
                />
              </MarkerContent>
            </MapMarker>
          )}
        </Map>
      </div>
      <p
        className={locationStatus ? "px-4 py-2 text-sm text-muted-foreground" : "sr-only"}
      >
        <span role="status">{locationStatus}</span>
        {location && <> Accuracy about {Math.max(1, Math.round(location.accuracy))} m.</>}
      </p>
    </MapBoundary>
  );
}
