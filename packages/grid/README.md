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

| Grid                     | CRS                          | Tiles     | Levels                                  |
| ------------------------ | ---------------------------- | --------- | --------------------------------------- |
| `webMercatorQuad`        | `EPSG:3857`                  | 256 × 256 | 0 to 24                                 |
| `worldCrs84Quad`         | `CRS:84`                     | 256 × 256 | 0 to 23, the first with 2 × 1 tiles     |
| `worldMercatorWgs84Quad` | `EPSG:3395`                  | 256 × 256 | 0 to 24                                 |
| `upsArcticWgs84Quad`     | `EPSG:5041`                  | 256 × 256 | 0 to 24                                 |
| `upsAntarcticWgs84Quad`  | `EPSG:5042`                  | 256 × 256 | 0 to 24                                 |
| `utmQuad(zone)`          | `EPSG:32601` to `EPSG:32660` | 256 × 256 | **1** to 24, the first with 1 × 2 tiles |
| `europeanEtrs89LaeaQuad` | `EPSG:3035`                  | 256 × 256 | 0 to 15                                 |
| `netherlandsRdNewQuad`   | `EPSG:28992`                 | 256 × 256 | 0 to 16                                 |
| `canadianNad83Lcc`       | `EPSG:3978`                  | 256 × 256 | 0 to 25, whose scales do not double     |
| `nasaArctic`             | `EPSG:3413`                  | 512 × 512 | 0 to 8, those of NASA GIBS              |
| `nasaAntarctic`          | `EPSG:3031`                  | 512 × 512 | 0 to 5, those of NASA GIBS              |

All but those of NASA are in the [registry of the OGC](https://github.com/opengeospatial/2D-Tile-Matrix-Set/tree/master/registry/json), and their `id` is the name there, such as `WebMercatorQuad`. An application only gets those that it imports.

- **UTM begins with level 1,** so `z` and the name of a level are not the same: `{ z: 0, x, y }` is a tile of the level `"1"`. The grids are for the northern zones, and go on to the south pole with negative numbers. The OGC has none for `EPSG:32701` to `EPSG:32760`.
- **Many servers have the tiles of `worldCrs84Quad` in `EPSG:4326`.** `{ ...worldCrs84Quad, crs: "EPSG:4326" }` is the grid for them, since x is first in every grid.
- **The scales of Canada in the registry** are for a screen with 96 pixels per inch, and WMTS has pixels of 0.28 mm. `resolution` is right for both.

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

The first level has one row or one column of tiles. They start in the north-west corner of the bounds, and can reach past their east and south. The levels are named from `"0"`, or from the option `firstLevel`.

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
