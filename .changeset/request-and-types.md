---
"@wmts-ts/grid": minor
"@wmts-ts/request": minor
"@wmts-ts/wmts100": minor
---

- `@wmts-ts/request` is new: the URLs of tiles, feature info and capabilities, with a template or with parameters.
- `@wmts-ts/wmts100` is new: types for capabilities.
- `@wmts-ts/grid` takes a tile as `{ z, x, y }` too, and `findTile` finds one without an error. `z` is the zoom in web mercator, and the position of the level in other grids. `Tile` is now a type for both ways. No code that calls `tileBox` has to change. Code that reads `level`, `column` or `row` of a `Tile` should use `LevelTile`.
