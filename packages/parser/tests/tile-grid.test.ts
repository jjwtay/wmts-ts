import {
  canadianNad83Lcc,
  europeanEtrs89LaeaQuad,
  nasaArctic,
  netherlandsRdNewQuad,
  tileBox,
  type TileGrid,
  tileGrid,
  upsAntarcticWgs84Quad,
  upsArcticWgs84Quad,
  utmQuad,
  webMercatorQuad,
  worldCrs84Quad,
  worldMercatorWgs84Quad,
} from "@wmts-ts/grid";
import type { TileMatrixSet } from "@wmts-ts/wmts100";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, expectTypeOf, it } from "vitest";

import {
  parseCapabilities,
  tileGridOf,
  type TileGridOfOptions,
  tileMatrixSetOf,
  UnknownCrsError,
} from "../src/index.js";
import { capabilitiesXml, matrixSet, MERCATOR } from "./helpers/capabilities-xml.js";

const gridOf = (set: string, id: string, options?: TileGridOfOptions): TileGrid =>
  tileGridOf(parseCapabilities(capabilitiesXml(set), adapter), id, options);

describe("tileGridOf", () => {
  it("gives web mercator, with the short name of the CRS and the ids of the levels", () => {
    const grid = gridOf(MERCATOR, "PM");
    expectTypeOf(grid).toEqualTypeOf<TileGrid>();
    expect(grid).toMatchObject({
      id: "PM",
      crs: "EPSG:3857",
      levels: [
        { id: "PM:0", tileSize: [256, 256], size: [1, 1] },
        { id: "PM:1", size: [2, 2] },
      ],
    });
    const box = tileBox(grid, { z: 1, x: 1, y: 0 });
    tileBox(webMercatorQuad, { z: 1, x: 1, y: 0 }).forEach((value, index) => {
      expect(box[index]).toBeCloseTo(value, 2);
    });
  });

  it("puts x first, and counts in degrees", () => {
    const set = matrixSet("G", "urn:ogc:def:crs:EPSG::4326", "90 -180", 279541132.0143589);
    const [first] = gridOf(set, "G").levels;
    expect(first?.corner).toEqual([-180, 90]);
    expect(first?.resolution).toBeCloseTo(180 / 256, 9);
    const crs84 = matrixSet("G", "urn:ogc:def:crs:OGC:1.3:CRS84", "-180 90", 279541132.0143589);
    expect(gridOf(crs84, "G")).toMatchObject({
      crs: "CRS:84",
      levels: [{ corner: [-180, 90] }, {}],
    });
  });

  it("counts in feet where the CRS does", () => {
    const [level] = gridOf(matrixSet("NY", "EPSG:2263", "0 5000", 1000), "NY").levels;
    expect(level?.resolution).toBeCloseTo((1000 * 0.00028) / (1200 / 3937), 9);
  });

  it("has the levels with the largest pixels first", () => {
    const xml = capabilitiesXml(MERCATOR);
    const reversed = xml.replace(
      /(<TileMatrix>.*?<\/TileMatrix>)(<TileMatrix>.*?<\/TileMatrix>)/s,
      "$2$1",
    );
    const { levels } = tileGridOf(parseCapabilities(reversed, adapter), "PM");
    expect(levels.map(({ id }) => id)).toEqual(["PM:0", "PM:1"]);
  });

  it("lets the options win, for a server that has the corner in another order", () => {
    const set = matrixSet("X", "EPSG:3857", "20 -10");
    expect(gridOf(set, "X", { axisOrder: "north-east" }).levels[0]?.corner).toEqual([-10, 20]);
    const [level] = gridOf(set, "X", { metersPerUnit: 2 }).levels;
    expect(level?.resolution).toBeCloseTo((559082264.0287178 * 0.00028) / 2, 6);
  });

  it("does not guess an unknown CRS, and says which options it needs", () => {
    const set = matrixSet("F", "IGNF:WGS84G", "-180 90");
    const error = (options?: TileGridOfOptions) => () => gridOf(set, "F", options);
    expect(error()).toThrow(UnknownCrsError);
    expect(error()).toThrow('"IGNF:WGS84G" is not known: pass axisOrder and metersPerUnit');
    expect(error({ axisOrder: "east-north" })).toThrow("not known: pass metersPerUnit");
    expect(error({ metersPerUnit: 1 })).toThrow("not known: pass axisOrder");
    expect(gridOf(set, "F", { axisOrder: "east-north", metersPerUnit: 111319.49 }).crs).toBe(
      "IGNF:WGS84G",
    );
    // Its unit is known, and only its axis order is not.
    expect(() => gridOf(matrixSet("P", "EPSG:32661", "0 0"), "P")).toThrow("pass axisOrder");
  });

  it("says which grids there are when there is no such one", () => {
    expect(() => gridOf(MERCATOR, "pm")).toThrow('There is no tile matrix set "pm", only "PM"');
  });

  it("refuses a corner that is not a point", () => {
    expect(() => gridOf(matrixSet("X", "EPSG:3857", "1"), "X")).toThrow(/TopLeftCorner/);
  });
});

describe("tileMatrixSetOf", () => {
  it("is the reverse of tileGridOf", () => {
    const dutch = tileGrid({
      id: "Dutch",
      crs: "EPSG:28992",
      bounds: [-285401.92, 22598.08, 595401.92, 903401.92],
      tileSize: [256, 256],
      levels: 15,
    });
    const world = tileGrid({
      id: "World",
      crs: "EPSG:4326",
      bounds: [-180, -90, 180, 90],
      tileSize: [512, 512],
      levels: 10,
    });
    for (const grid of [webMercatorQuad, nasaArctic, dutch, world]) {
      const set = tileMatrixSetOf(grid);
      expectTypeOf(set).toEqualTypeOf<TileMatrixSet>();
      const back = tileGridOf(
        { kind: "Capabilities", version: "1.0.0", Contents: { TileMatrixSet: [set] } },
        grid.id,
      );
      expect(back.crs).toBe(grid.crs);
      back.levels.forEach((level, index) => {
        const { resolution, ...rest } = grid.levels[index] ?? {};
        expect(level).toMatchObject(rest);
        expect(level.resolution / (resolution ?? 0)).toBeCloseTo(1, 12);
      });
    }
  });

  it("writes the CRS as OGC does, and the corner in its axis order", () => {
    const grid = tileGrid({
      id: "World",
      crs: "EPSG:4326",
      bounds: [-180, -90, 180, 90],
      tileSize: [256, 256],
      levels: 1,
    });
    expect(tileMatrixSetOf(grid)).toMatchObject({
      Identifier: { value: "World" },
      SupportedCRS: "urn:ogc:def:crs:EPSG::4326",
      TileMatrix: [{ TopLeftCorner: [90, -180], MatrixWidth: 2, MatrixHeight: 1 }],
    });
    expect(tileMatrixSetOf({ ...grid, crs: "CRS:84" })).toMatchObject({
      SupportedCRS: "urn:ogc:def:crs:OGC:1.3:CRS84",
      TileMatrix: [{ TopLeftCorner: [-180, 90] }],
    });
  });

  it("knows the system of every grid of the OGC", () => {
    const zones = Array.from({ length: 60 }, (_, index) => utmQuad(index + 1));
    const others = [
      canadianNad83Lcc,
      europeanEtrs89LaeaQuad,
      netherlandsRdNewQuad,
      upsAntarcticWgs84Quad,
      upsArcticWgs84Quad,
      worldCrs84Quad,
      worldMercatorWgs84Quad,
    ];
    for (const grid of [...zones, ...others]) {
      expect(tileMatrixSetOf(grid).TileMatrix).toHaveLength(grid.levels.length);
    }
  });

  it("writes the grids of Europe and Canada as servers have them", () => {
    // The corner has y first in this system.
    const europe = tileMatrixSetOf(europeanEtrs89LaeaQuad);
    expect(europe.SupportedCRS).toBe("urn:ogc:def:crs:EPSG::3035");
    expect(europe.TileMatrix[0]?.TopLeftCorner).toEqual([5500000, 2000000]);
    // From the capabilities of Natural Resources Canada, December 2026.
    const [first] = tileMatrixSetOf(canadianNad83Lcc).TileMatrix;
    expect(first?.ScaleDenominator).toBeCloseTo(137016643.080888, 4);
    expect(first?.TopLeftCorner).toEqual([-34655800, 39310000]);
  });

  it("needs options for an unknown CRS too", () => {
    const grid = { ...webMercatorQuad, crs: "ESRI:54030" };
    expect(() => tileMatrixSetOf(grid)).toThrow(UnknownCrsError);
    expect(tileMatrixSetOf(grid, { axisOrder: "east-north", metersPerUnit: 1 }).SupportedCRS).toBe(
      "ESRI:54030",
    );
  });
});
