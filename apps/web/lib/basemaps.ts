import type { StyleSpecification } from "maplibre-gl";

export const basemaps = [
  { id: "osm", label: "OpenStreetMap" },
  { id: "carto", label: "CARTO" },
  { id: "osm-3d", label: "OpenStreetMap 3D" },
] as const;

export type Basemap = typeof basemaps[number]["id"];

const osm: StyleSpecification = {
  version: 8,
  sources: {
    streets: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      maxzoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
    },
  },
  layers: [
    { id: "base", type: "background", paint: { "background-color": "#e9eee6" } },
    { id: "streets", type: "raster", source: "streets", paint: { "raster-saturation": -0.48, "raster-opacity": 0.91 } },
  ],
};

const osm3d: StyleSpecification = {
  ...osm,
  sources: {
    ...osm.sources,
    buildings: { type: "vector", url: "https://tiles.openfreemap.org/planet" },
  },
  layers: [
    ...osm.layers,
    {
      id: "osm-building-extrusions",
      type: "fill-extrusion",
      source: "buildings",
      "source-layer": "building",
      minzoom: 13,
      filter: ["!=", ["get", "hide_3d"], true],
      paint: {
        "fill-extrusion-color": "#c6beb0",
        "fill-extrusion-height": ["coalesce", ["get", "render_height"], 7],
        "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
        "fill-extrusion-opacity": 0.8,
      },
    },
  ],
};

const positron = "https://tiles.openfreemap.org/styles/positron";

export const basemapStyles = {
  osm: { light: osm, dark: osm },
  carto: { light: positron, dark: positron },
  "osm-3d": { light: osm3d, dark: osm3d },
} satisfies Record<Basemap, { light: string | StyleSpecification; dark: string | StyleSpecification }>;

export function basemapCamera(basemap: Basemap) {
  return basemap === "osm-3d" ? { pitch: 52, bearing: -15 } : { pitch: 0, bearing: 0 };
}
