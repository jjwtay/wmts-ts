import {
  canadianNad83Lcc,
  europeanEtrs89LaeaQuad,
  findTile,
  netherlandsRdNewQuad,
  tileBox,
  type TileGrid,
  upsAntarcticWgs84Quad,
  upsArcticWgs84Quad,
  utmQuad,
  worldCrs84Quad,
  worldMercatorWgs84Quad,
} from "@wmts-ts/grid";
import { describe, expect, expectTypeOf, it } from "vitest";

/** A level in the registry of the OGC: its `id`, `cellSize`, `matrixWidth` and `matrixHeight`. */
type Row = readonly [id: string, cellSize: number, columns: number, rows: number];

/** The first and the last level of each grid whose scale doubles, and the corner with x first. */
const DOUBLING: readonly (readonly [
  grid: TileGrid,
  id: string,
  crs: string,
  corner: readonly [number, number],
  first: Row,
  last: Row,
])[] = [
  [
    worldCrs84Quad,
    "WorldCRS84Quad",
    "CRS:84",
    [-180, 90],
    ["0", 0.703125, 2, 1],
    ["23", 8.381903171539e-8, 16777216, 8388608],
  ],
  [
    worldMercatorWgs84Quad,
    "WorldMercatorWGS84Quad",
    "EPSG:3395",
    [-20037508.3427892, 20037508.3427892],
    ["0", 156543.033928041, 1, 1],
    ["24", 0.0093306919293428, 16777216, 16777216],
  ],
  [
    upsArcticWgs84Quad,
    "UPSArcticWGS84Quad",
    "EPSG:5041",
    [-14440759.350252, 18440759.350252],
    ["0", 128443.4324, 1, 1],
    ["24", 0.007655825, 16777216, 16777216],
  ],
  [
    upsAntarcticWgs84Quad,
    "UPSAntarcticWGS84Quad",
    "EPSG:5042",
    [-14440759.350252, 18440759.350252],
    ["0", 128443.4324, 1, 1],
    ["24", 0.007655825, 16777216, 16777216],
  ],
  [
    utmQuad(1),
    "UTM01WGS84Quad",
    "EPSG:32601",
    [-9501965.72931276, 20003931.4586255],
    ["1", 78140.3572602559, 1, 2],
    ["24", 0.00931505647423934, 8388608, 16777216],
  ],
  [
    europeanEtrs89LaeaQuad,
    "EuropeanETRS89_LAEAQuad",
    "EPSG:3035",
    // The registry has y first: [5500000, 2000000].
    [2000000, 5500000],
    ["0", 17578.125, 1, 1],
    ["15", 0.536441803, 32768, 32768],
  ],
  [
    netherlandsRdNewQuad,
    "NetherlandsRDNewQuad",
    "EPSG:28992",
    [-285401.92, 903401.92],
    ["0", 3440.64, 1, 1],
    ["16", 0.0525, 65536, 65536],
  ],
];

/** The registry rounds the numbers of the poles, so that they are off by up to 2 in 100 million. */
function expectResolution(actual: number | undefined, cellSize: number): void {
  expect((actual ?? 0) / cellSize).toBeCloseTo(1, 7);
}

describe.each(DOUBLING)("the grid of the OGC %#", (grid, id, crs, corner, first, last) => {
  it("is that of the registry", () => {
    expect([grid.id, grid.crs]).toEqual([id, crs]);
    expect(grid.levels).toHaveLength(Number(last[0]) - Number(first[0]) + 1);
    for (const [level, row] of [
      [grid.levels[0], first],
      [grid.levels.at(-1), last],
    ] as const) {
      expect(level).toMatchObject({ id: row[0], size: [row[2], row[3]] });
      expectResolution(level?.resolution, row[1]);
    }
  });

  it("has the same corner in all levels, and twice as many tiles in each", () => {
    for (const [index, level] of grid.levels.entries()) {
      expect(level.id).toBe(String(Number(first[0]) + index));
      expect(level.corner[0]).toBeCloseTo(corner[0], 6);
      expect(level.corner[1]).toBeCloseTo(corner[1], 6);
      expect(level.tileSize).toEqual([256, 256]);
      expect(level.size).toEqual([first[2] * 2 ** index, first[3] * 2 ** index]);
      expectResolution(level.resolution, first[1] / 2 ** index);
    }
  });
});

describe("the grids of the poles", () => {
  it.each([upsArcticWgs84Quad, upsAntarcticWgs84Quad])(
    "have the pole where four tiles meet %#",
    (grid) => {
      const [west, south] = tileBox(grid, { level: "1", column: 1, row: 0 });
      expect(west).toBeCloseTo(2000000, 6);
      expect(south).toBeCloseTo(2000000, 6);
    },
  );
});

describe("utmQuad", () => {
  it("has a grid for each zone, and only the zone is another", () => {
    const { levels } = utmQuad(1);
    expect(utmQuad(33)).toEqual({ id: "UTM33WGS84Quad", crs: "EPSG:32633", levels });
    expect(utmQuad(60)).toEqual({ id: "UTM60WGS84Quad", crs: "EPSG:32660", levels });
    expectTypeOf(utmQuad).toEqualTypeOf<(zone: number) => TileGrid>();
  });

  it("goes from pole to pole, with the equator between the first two tiles", () => {
    const north = tileBox(utmQuad(33), { level: "1", column: 0, row: 0 });
    const south = tileBox(utmQuad(33), { level: "1", column: 0, row: 1 });
    expect(north[1]).toBeCloseTo(0, 6);
    expect(south[1]).toBeCloseTo(-20003931.4586255, 6);
  });

  it("begins with level 1, which is z 0 as in every grid but web mercator", () => {
    expect(findTile(utmQuad(33), { z: 0, x: 0, y: 1 })?.level.id).toBe("1");
    expect(findTile(utmQuad(33), { level: "0", column: 0, row: 0 })).toBeUndefined();
    expect(findTile(utmQuad(33), { z: 24, x: 0, y: 0 })).toBeUndefined();
  });

  it.each([0, 61, -1, 32.5, Number.NaN])("refuses zone %d", (zone) => {
    expect(() => utmQuad(zone)).toThrow(RangeError);
  });
});

/**
 * All levels of `CanadianNAD83_LCC` in the registry. Its `scaleDenominator` is not that of WMTS: it
 * is for a screen with 96 pixels per inch, and not for pixels of 0.28 mm. So this has the `cellSize`.
 */
const CANADIAN: readonly Row[] = [
  ["0", 38364.6600626534, 5, 5],
  ["1", 22489.6283125899, 8, 8],
  ["2", 13229.1931250529, 13, 14],
  ["3", 7937.51587503175, 21, 22],
  ["4", 4630.21759376852, 36, 38],
  ["5", 2645.83862501058, 62, 66],
  ["6", 1587.50317500635, 103, 110],
  ["7", 926.043518753704, 177, 188],
  ["8", 529.167725002116, 309, 329],
  ["9", 317.50063500127, 515, 548],
  ["10", 185.20870375074, 882, 938],
  ["11", 111.125222250444, 1470, 1563],
  ["12", 66.1459656252646, 2469, 2626],
  ["13", 38.3646600626534, 4257, 4528],
  ["14", 22.4896283125899, 7262, 7723],
  ["15", 13.2291931250529, 12344, 13130],
  ["16", 7.93751587503175, 20574, 21882],
  ["17", 4.63021759376852, 35269, 37512],
  ["18", 2.64583862501058, 61720, 65646],
  ["19", 1.58750317500635, 102866, 109409],
  ["20", 0.926043518753704, 176341, 187558],
  ["21", 0.529167725002116, 308596, 328227],
  ["22", 0.31750063500127, 514327, 547044],
  ["23", 0.18520870375074, 881703, 937790],
  ["24", 0.111125222250444, 1469505, 1562983],
  ["25", 0.0661459656252645, 2468768, 2625811],
];

describe("canadianNad83Lcc", () => {
  it("is that of the registry, whose scales do not double", () => {
    const { id, crs, levels } = canadianNad83Lcc;
    expect([id, crs]).toEqual(["CanadianNAD83_LCC", "EPSG:3978"]);
    expect(levels).toHaveLength(CANADIAN.length);
    for (const [index, [name, cellSize, columns, rows]] of CANADIAN.entries()) {
      expect(levels[index]).toMatchObject({
        id: name,
        corner: [-34655800, 39310000],
        tileSize: [256, 256],
        size: [columns, rows],
      });
      expect((levels[index]?.resolution ?? 0) / cellSize).toBeCloseTo(1, 12);
    }
  });
});
