import type {
  Capabilities,
  DatasetDescriptionSummary,
  Layer,
  TileMatrix,
  TileMatrixSet,
} from "@wmts-ts/wmts100";
import { describe, expectTypeOf, it } from "vitest";

describe("@wmts-ts/wmts100", () => {
  it("types the root element of capabilities, with its layers and grids", () => {
    expectTypeOf<Capabilities["kind"]>().toEqualTypeOf<"Capabilities">();
    type Contents = NonNullable<Capabilities["Contents"]>;
    expectTypeOf<Contents["TileMatrixSet"]>().toEqualTypeOf<readonly TileMatrixSet[] | undefined>();
    expectTypeOf<Contents["DatasetDescriptionSummary"]>().toEqualTypeOf<
      readonly (DatasetDescriptionSummary | Layer)[] | undefined
    >();
  });

  it("has numbers where the schema has them", () => {
    expectTypeOf<TileMatrix["ScaleDenominator"]>().toEqualTypeOf<number>();
    expectTypeOf<TileMatrix["TopLeftCorner"]>().toEqualTypeOf<readonly number[]>();
  });

  it("accepts a grid written as an object", () => {
    const grid: TileMatrixSet = {
      kind: "TileMatrixSet",
      Identifier: { value: "PM" },
      SupportedCRS: "urn:ogc:def:crs:EPSG::3857",
      TileMatrix: [
        {
          kind: "TileMatrix",
          Identifier: { value: "0" },
          ScaleDenominator: 559082264.0287178,
          TopLeftCorner: [-20037508.342789244, 20037508.342789244],
          TileWidth: 256,
          TileHeight: 256,
          MatrixWidth: 1,
          MatrixHeight: 1,
        },
      ],
    };
    expectTypeOf(grid).toEqualTypeOf<TileMatrixSet>();
  });
});
