import { copyFile } from "node:fs/promises";

// Keep mapcn's worker matched to the locked MapLibre version.
await copyFile(
  new URL("../node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url),
  new URL("../public/maplibre-gl-worker.mjs", import.meta.url),
);
