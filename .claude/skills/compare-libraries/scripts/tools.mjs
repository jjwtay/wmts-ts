/**
 * Every library behind the same functions. One that a library does not have is left out, and
 * `undefined` stands for a value that it does not give. "by hand" says that the caller has to do or
 * know something that the library leaves to them. Each is used as somebody who knows it would.
 *
 * - `open(xml)`: reads capabilities once, and gives functions that use them:
 *   - `capabilities()`: what the document has, in one form; see `cases.mjs`.
 *   - `grid(layer, id)`: `{ crs, levels }` with x first and resolutions, the largest pixels first.
 *   - `tileUrl({ layer, grid, level, column, row, format, style?, dimensions?, encoding? })`: a URL, or
 *     "no tile" when the library says that the layer does not have it.
 *   - `zoomUrl({ layer, grid, z, x, y })`: the same, for the zoom of all maps on the web.
 *   - `infoUrl({ ...tile, i, j, infoFormat })`: the URL of GetFeatureInfo.
 * - `names(xml)`: only the names of the layers, for the speed.
 * - `tileBox(grid, level, column, row)`: west, south, east, north. `grid` is as in `documents.mjs`.
 * - `hasTile`, `around`, `tileAt`, `tilesIn`, `levelFor`: other questions about such a grid.
 * - `quadBox(z, x, y)`: a box in the web mercator grid that a library comes with.
 * - `tms(more, column, row)`: a box in a matrix of the Tile Matrix Set standard 2.0.
 * - `getCapabilities(base)`: a URL.
 * - `exception(xml)`: the code and text of an exception.
 * - `rewrite(xml)`: capabilities that are read and written again.
 */
import { loadOurs } from "./tools/wmts-ts.mjs";
import { loadOgcClient } from "./tools/ogc-client.mjs";
import { loadOpenLayers } from "./tools/ol.mjs";
import { loadLoaders } from "./tools/loaders-gl.mjs";
import { loadWmtsCapabilities } from "./tools/wmts-capabilities.mjs";
import { loadMapColonies } from "./tools/map-colonies.mjs";
import { loadJsonix } from "./tools/jsonix.mjs";
import { loadMorecantile } from "./tools/morecantile.mjs";

/** Only the wanted library is loaded, since the speed is measured one at a time. */
export const LOADERS = {
  "wmts-ts": loadOurs,
  ol: loadOpenLayers,
  "loaders.gl": loadLoaders,
  "ogc-client": loadOgcClient,
  "wmts-capabilities": loadWmtsCapabilities,
  "map-colonies": loadMapColonies,
  jsonix: loadJsonix,
  morecantile: loadMorecantile,
};
