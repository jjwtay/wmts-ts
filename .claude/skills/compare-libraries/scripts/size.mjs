/** Bundles every library for the browser, for one job at a time. Writes `results/size.json`. */
import { writeFileSync } from "node:fs";
import process from "node:process";
import { gzipSync } from "node:zlib";

import { build } from "esbuild";

const adapter = 'import { domParserAdapter as a } from "@xmlez/adapter-domparser";';

const ENTRIES = {
  "capabilities: wmts-ts": `${adapter} import { parseCapabilities, layersOf } from "@wmts-ts/parser"; globalThis.f = (x) => layersOf(parseCapabilities(x, a));`,
  "capabilities: ol": `import C from "ol/format/WMTSCapabilities.js"; globalThis.f = (x) => new C().read(x);`,
  "capabilities: loaders.gl": `import { WMTSCapabilitiesLoader as L } from "@loaders.gl/ogc/wmts/bundled"; globalThis.f = (x) => L.parseTextSync(x);`,
  "capabilities: wmts-capabilities": `import C from "wmts-capabilities"; globalThis.f = (x) => new C(x).toJSON();`,
  "capabilities to tiles: wmts-ts": `${adapter} import { parseCapabilities, tileSourceOf } from "@wmts-ts/parser"; import { getTileUrl } from "@wmts-ts/request"; globalThis.f = (x, l, g, t) => getTileUrl(tileSourceOf(parseCapabilities(x, a), l, { grid: g }), t);`,
  "capabilities to tiles: ol": `import C from "ol/format/WMTSCapabilities.js"; import W, { optionsFromCapabilities as o } from "ol/source/WMTS.js"; globalThis.f = (x, l) => new W(o(new C().read(x), { layer: l }));`,
  "capabilities to tiles: loaders.gl": `import { WMTSCapabilitiesLoader as L } from "@loaders.gl/ogc/wmts/bundled"; import { WMTSImageTileSource as S } from "@loaders.gl/ogc/wms/bundled"; globalThis.f = (u, x) => new S(u, { wmts: { capabilities: L.parseTextSync(x) } });`,
  "capabilities to tiles: ogc-client, only WMTS": `import { WmtsEndpoint } from "@camptocamp/ogc-client"; globalThis.f = WmtsEndpoint;`,
  "URLs of a known grid: wmts-ts": `import { getTileUrl, getFeatureInfoUrl } from "@wmts-ts/request"; import { webMercatorQuad as g } from "@wmts-ts/grid"; globalThis.f = [getTileUrl, getFeatureInfoUrl, g];`,
  "URLs of a known grid: ol": `import W from "ol/source/WMTS.js"; import G from "ol/tilegrid/WMTS.js"; globalThis.f = [W, G];`,
  "boxes: wmts-ts": `import { tileBox } from "@wmts-ts/grid"; globalThis.f = tileBox;`,
  "boxes: ol": `import G from "ol/tilegrid/TileGrid.js"; globalThis.f = G;`,
  "boxes: math.gl of loaders.gl": `import { getTileBounds } from "@math.gl/geospatial/tiles"; globalThis.f = getTileBounds;`,
  "boxes: morecantile": `import { xy_bounds } from "@developmentseed/morecantile"; globalThis.f = xy_bounds;`,
};
const sizes = {};
await Promise.all(
  Object.entries(ENTRIES).map(async ([name, contents]) => {
    try {
      const { outputFiles } = await build({
        stdin: { contents, resolveDir: process.cwd() },
        bundle: true,
        minify: true,
        format: "esm",
        platform: "browser",
        write: false,
        logLevel: "silent",
        outdir: "bundle",
      });
      const script = outputFiles.find(({ path }) => path.endsWith(".js"));
      sizes[name] = gzipSync(script.contents, { level: 9 }).length;
    } catch (error) {
      sizes[name] = `error: ${error.message.slice(0, 200).replaceAll("\n", " ")}`;
    }
  }),
);
const inOrder = Object.fromEntries(Object.keys(ENTRIES).map((name) => [name, sizes[name]]));
for (const [name, size] of Object.entries(inOrder)) {
  const text = typeof size === "number" ? `${(size / 1000).toFixed(1)} KB gzip` : size;
  console.log(name.padEnd(46), text);
}
writeFileSync("results/size.json", JSON.stringify(inOrder));
