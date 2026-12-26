/** Grids that are used by many. */
import type { TileGrid, TileLevel } from "../types.js";

/** Square levels around the origin, which have twice as many tiles each. */
function squareLevels(
  count: number,
  half: number,
  pixels: number,
  firstSize: number,
): readonly TileLevel[] {
  return Array.from({ length: count }, (_, index): TileLevel => {
    const size = firstSize * 2 ** index;
    return {
      id: String(index),
      resolution: (2 * half) / pixels / size,
      corner: [-half, half],
      tileSize: [pixels, pixels],
      size: [size, size],
    };
  });
}

/**
 * The grid of web mercator that nearly all maps on the web use, with the levels 0 to 24. The OGC
 * calls it `WebMercatorQuad`. The tile `z/x/y` of XYZ is the column `x` and row `y` of level `z`.
 */
export const webMercatorQuad: TileGrid = {
  id: "WebMercatorQuad",
  crs: "EPSG:3857",
  // Half of the equator, on a sphere with the radius of WGS 84.
  levels: /* @__PURE__ */ squareLevels(25, Math.PI * 6378137, 256, 1),
};

/** Where the polar grids of NASA end, in meters from the pole. */
const NASA_HALF = 4194304;

/**
 * The grid of NASA GIBS for the Arctic, down to 32 meters per pixel. Servers name it after its
 * resolution, such as `250m`, and can have fewer levels.
 */
export const nasaArctic: TileGrid = {
  id: "NasaArctic",
  crs: "EPSG:3413",
  levels: /* @__PURE__ */ squareLevels(9, NASA_HALF, 512, 2),
};

/**
 * The grid of NASA GIBS for Antarctica, down to 256 meters per pixel. Servers name it after its
 * resolution, such as `250m`, and can have fewer levels.
 */
export const nasaAntarctic: TileGrid = {
  id: "NasaAntarctic",
  crs: "EPSG:3031",
  levels: /* @__PURE__ */ squareLevels(6, NASA_HALF, 512, 2),
};
