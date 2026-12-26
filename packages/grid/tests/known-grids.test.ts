import { nasaAntarctic, nasaArctic, tileBox, webMercatorQuad } from "@wmts-ts/grid";
import { describe, expect, it } from "vitest";

describe("webMercatorQuad", () => {
  it("is the grid of the OGC, with its 25 levels", () => {
    const { id, crs, levels } = webMercatorQuad;
    expect([id, crs, levels.length]).toEqual(["WebMercatorQuad", "EPSG:3857", 25]);
    // From the registry of the OGC, which rounds its numbers.
    expect(levels[0]?.resolution).toBeCloseTo(156543.033928041, 8);
    expect(levels[0]).toMatchObject({ id: "0", tileSize: [256, 256], size: [1, 1] });
    expect(levels[0]?.corner[0]).toBeCloseTo(-20037508.3427892, 6);
    expect(levels[0]?.corner[1]).toBeCloseTo(20037508.3427892, 6);
    expect(levels[24]?.resolution).toBeCloseTo(0.0093306919293428, 14);
    expect(levels[24]).toMatchObject({ id: "24", size: [16777216, 16777216] });
  });

  it("has the tiles of XYZ", () => {
    const half = Math.PI * 6378137;
    expect(tileBox(webMercatorQuad, { level: "0", column: 0, row: 0 })).toEqual([
      -half,
      -half,
      half,
      half,
    ]);
    expect(tileBox(webMercatorQuad, { level: "1", column: 1, row: 0 })).toEqual([0, 0, half, half]);
  });
});

/** The scale denominators in the capabilities of NASA GIBS, December 2026. */
const DENOMINATORS = [
  29257142.85714286, 14628571.42857143, 7314285.714285715, 3657142.857142857, 1828571.428571429,
  914285.7142857143, 457142.857142857, 228571.428571429, 114285.714285714,
];

describe.each([
  [nasaArctic, "NasaArctic", "EPSG:3413", 9],
  [nasaAntarctic, "NasaAntarctic", "EPSG:3031", 6],
] as const)("the grid of NASA %#", (grid, id, crs, count) => {
  it("is that of GIBS", () => {
    expect([grid.id, grid.crs, grid.levels.length]).toEqual([id, crs, count]);
    for (const [index, level] of grid.levels.entries()) {
      expect(level).toMatchObject({
        id: String(index),
        corner: [-4194304, 4194304],
        tileSize: [512, 512],
        size: [2 ** (index + 1), 2 ** (index + 1)],
      });
      // A pixel of WMTS is 0.28 mm.
      expect(level.resolution).toBeCloseTo((DENOMINATORS[index] ?? 0) * 0.00028, 6);
    }
  });

  it("has the pole where four tiles meet", () => {
    const box = tileBox(grid, { level: "0", column: 1, row: 0 });
    expect(box).toEqual([0, 0, 4194304, 4194304]);
  });
});
