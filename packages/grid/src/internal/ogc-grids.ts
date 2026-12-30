/** Grids in the registry of the OGC, beside that of web mercator. */
import type { BoundingBox, TileGrid, TileLevel } from "../types.js";
import { coveringLevel } from "./covering-level.js";
import { tileGrid } from "./tile-grid.js";

/** The size of the tiles of all these grids, in pixels. */
const TILE = [256, 256] as const;

/**
 * The grid of the OGC for longitudes and latitudes, with the levels 0 to 23. The OGC calls it
 * `WorldCRS84Quad`. Its first level has two tiles beside each other. Many servers have the same
 * tiles in `EPSG:4326`: `{ ...worldCrs84Quad, crs: "EPSG:4326" }` is the grid for them.
 */
export const worldCrs84Quad: TileGrid = /* @__PURE__ */ tileGrid({
  id: "WorldCRS84Quad",
  crs: "CRS:84",
  bounds: [-180, -90, 180, 90],
  tileSize: TILE,
  levels: 24,
});

/** Half of the equator of WGS 84, in meters. */
const HALF_EQUATOR = 20037508.342789244;

/**
 * The grid of the OGC for the mercator projection of the ellipsoid, with the levels 0 to 24. The
 * OGC calls it `WorldMercatorWGS84Quad`. Its numbers are those of web mercator, but its places are
 * up to 43 km nearer to the equator, so the tiles of one do not fit the other.
 */
export const worldMercatorWgs84Quad: TileGrid = /* @__PURE__ */ tileGrid({
  id: "WorldMercatorWGS84Quad",
  crs: "EPSG:3395",
  bounds: [-HALF_EQUATOR, -HALF_EQUATOR, HALF_EQUATOR, HALF_EQUATOR],
  tileSize: TILE,
  levels: 25,
});

/** What the grids of both poles cover. The pole is in the middle, at `[2000000, 2000000]`. */
const AROUND_POLE: BoundingBox = [
  -14440759.350252, -14440759.350252, 18440759.350252, 18440759.350252,
];

/**
 * The grid of the OGC for the Arctic in universal polar stereographic, with the levels 0 to 24. The
 * OGC calls it `UPSArcticWGS84Quad`.
 */
export const upsArcticWgs84Quad: TileGrid = /* @__PURE__ */ tileGrid({
  id: "UPSArcticWGS84Quad",
  crs: "EPSG:5041",
  bounds: AROUND_POLE,
  tileSize: TILE,
  levels: 25,
});

/**
 * The grid of the OGC for Antarctica in universal polar stereographic, with the levels 0 to 24. The
 * OGC calls it `UPSAntarcticWGS84Quad`.
 */
export const upsAntarcticWgs84Quad: TileGrid = /* @__PURE__ */ tileGrid({
  id: "UPSAntarcticWGS84Quad",
  crs: "EPSG:5042",
  bounds: AROUND_POLE,
  tileSize: TILE,
  levels: 25,
});

/**
 * The grid of the OGC for Europe, with the levels 0 to 15. The OGC calls it
 * `EuropeanETRS89_LAEAQuad`. Its corner has x first here, as in every grid, and y first in the
 * documents of the OGC.
 */
export const europeanEtrs89LaeaQuad: TileGrid = /* @__PURE__ */ tileGrid({
  id: "EuropeanETRS89_LAEAQuad",
  crs: "EPSG:3035",
  bounds: [2000000, 1000000, 6500000, 5500000],
  tileSize: TILE,
  levels: 16,
});

/**
 * The grid of the OGC for the Netherlands, with the levels 0 to 16. The OGC calls it
 * `NetherlandsRDNewQuad`.
 */
export const netherlandsRdNewQuad: TileGrid = /* @__PURE__ */ tileGrid({
  id: "NetherlandsRDNewQuad",
  crs: "EPSG:28992",
  bounds: [-285401.92, 22598.08, 595401.92, 903401.92],
  tileSize: TILE,
  levels: 17,
});

/**
 * What the grid of Canada covers. The registry only has the numbers of tiles, from which the east
 * and the south follow to 17 meters: a tile of the last level.
 */
const CANADA: BoundingBox = [-34655800, -5153821, 7148753, 39310000];

/** Scales of the grid of Canada, in millions. After them, it has the same ones in thousands. */
const CANADIAN_SCALES = [145, 85, 50, 30, 17.5, 10, 6, 3.5, 2, 1.2, 0.7, 0.42, 0.25] as const;

/** A pixel of the grid of Canada, in meters: it has 96 of them for an inch of the US survey. */
const CANADIAN_PIXEL = 100 / 3937 / 96;

function canadianLevels(): readonly TileLevel[] {
  return [1e6, 1e3]
    .flatMap((unit) => CANADIAN_SCALES.map((scale) => scale * unit * CANADIAN_PIXEL))
    .map((resolution, index) => coveringLevel(String(index), resolution, CANADA, TILE));
}

/**
 * The grid of the OGC for Canada, with the levels 0 to 25. The OGC calls it `CanadianNAD83_LCC`. Its
 * scales do not double. They are round, from 1:145,000,000 to 1:250, on a screen with 96 pixels per
 * inch. In the capabilities of a server they are other numbers, since WMTS has smaller pixels.
 */
export const canadianNad83Lcc: TileGrid = {
  id: "CanadianNAD83_LCC",
  crs: "EPSG:3978",
  levels: /* @__PURE__ */ canadianLevels(),
};
