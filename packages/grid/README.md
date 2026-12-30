# @wmts-ts/grid

Tile grids for WMTS and XYZ: one plain object that describes any grid, and the box of a tile. It has no dependencies, and assumes neither web mercator, nor tiles of 256 pixels, nor scales that double.

```sh
npm install @wmts-ts/grid
```

```ts
import { tileBox, webMercatorQuad } from "@wmts-ts/grid";

// The tile 5/16/10 of XYZ, as [west, south, east, north]
const bbox = tileBox(webMercatorQuad, { z: 5, x: 16, y: 10 });
```

A tile that the grid does not have is a `RangeError`. `findTile` gives `undefined` for it instead, and the level of one that it has. Tiles beside each other have the very same edge between them.

`tileImage` gives the same box with the size of the image, for drawing the tile. The last argument is how many pixels of the image there are for one of the page:

```ts
const { crs, bbox, width, height } = tileImage(webMercatorQuad, { z: 5, x: 16, y: 10 }, 2);
// EPSG:3857, the box of the tile, and 512 × 512 pixels
```

`tilesAround` gives the up to eight tiles that touch one, never past the edge of the grid, such as to load them before a map is moved:

```ts
const tiles = tilesAround(webMercatorQuad, { z: 5, x: 16, y: 10 });
const boxes = tiles.map((tile) => tileBox(webMercatorQuad, tile));
```

## Which tile

Every function takes a tile in one of two ways, and never a mix of them:

- `{ level, column, row }`, as WMTS has it. `level` is the `id` of the level, which can be any text.
- `{ z, x, y }`, as map libraries have it. `x` is the column and `y` the row, from the north-west.

What `z` is depends on the grid:

- **In web mercator,** it is the zoom that all maps on the web have, wherever the grid starts and whatever its levels are called. A grid whose first level is zoom 6 has no `z: 0`.
- **In any other grid,** it is the position in `levels`, from 0. That is how OpenLayers and Proj4Leaflet count too.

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
