# @wmts-ts/grid

Tile grids for WMTS and XYZ: one plain object that describes any grid, and the box of a tile. It has no dependencies, and assumes neither web mercator, nor tiles of 256 pixels, nor scales that double.

```sh
npm install @wmts-ts/grid
```

```ts
import { tileBox, webMercatorQuad } from "@wmts-ts/grid";

// The tile 5/16/10 of XYZ, as [west, south, east, north]
const bbox = tileBox(webMercatorQuad, { level: "5", column: 16, row: 10 });
```

A tile that the grid does not have is a `RangeError`. Tiles beside each other have the very same edge between them.

## Grids

| Grid              | CRS         | Tiles     | Levels                     |
| ----------------- | ----------- | --------- | -------------------------- |
| `webMercatorQuad` | `EPSG:3857` | 256 × 256 | 0 to 24                    |
| `nasaArctic`      | `EPSG:3413` | 512 × 512 | 0 to 8, those of NASA GIBS |
| `nasaAntarctic`   | `EPSG:3031` | 512 × 512 | 0 to 5, those of NASA GIBS |

`tileGrid` makes others, whose scale doubles with each level:

```ts
const grid = tileGrid({
  id: "World",
  crs: "CRS:84",
  bounds: [-180, -90, 180, 90], // west, south, east, north, for every CRS
  tileSize: [256, 256],
  levels: 18,
}); // level 0 has 2 × 1 tiles
```

The first level has one row or one column of tiles. They start in the north-west corner of the bounds, and can reach past their east and south.

A grid is a plain object, so you can also write one yourself, with any scales:

```ts
const grid: TileGrid = {
  id: "Mine",
  crs: "EPSG:28992",
  levels: [
    {
      id: "overview", // WMTS allows any name
      resolution: 100, // units of the CRS per pixel
      corner: [0, 640_000], // top left, always x first
      tileSize: [256, 256],
      size: [11, 13], // columns, rows
    },
  ],
};
```
