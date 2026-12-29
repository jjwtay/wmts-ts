/** Times one library on capabilities of 3000 layers, and prints a line of JSON. */
import { performance } from "node:perf_hooks";
import process from "node:process";

import { document } from "./documents.mjs";
import { LOADERS } from "./tools.mjs";

const LAYERS = 3000;
const LEVELS = 20;
const MAX_RUNS = 9;
const MAX_TIME = 700;

const range = (count, make) => Array.from({ length: count }, (_, index) => make(index)).join("");
const layer = (index) =>
  `<Layer><ows:Title>Layer ${index}</ows:Title><ows:Abstract>What layer ${index} shows, and where it comes from.</ows:Abstract><ows:WGS84BoundingBox><ows:LowerCorner>5 47</ows:LowerCorner><ows:UpperCorner>15 55</ows:UpperCorner></ows:WGS84BoundingBox><ows:Identifier>l${index}</ows:Identifier><Style isDefault="true"><ows:Title>A style</ows:Title><ows:Identifier>default</ows:Identifier><LegendURL format="image/png" xlink:href="https://example.com/legend?layer=l${index}"/></Style><Format>image/png</Format><InfoFormat>text/xml</InfoFormat><Dimension><ows:Identifier>Time</ows:Identifier><Default>2026-01-02</Default><Value>2026-01-01/2026-01-02/P1D</Value></Dimension><TileMatrixSetLink><TileMatrixSet>PM</TileMatrixSet><TileMatrixSetLimits>${range(4, (level) => `<TileMatrixLimits><TileMatrix>${level}</TileMatrix><MinTileRow>0</MinTileRow><MaxTileRow>${2 ** level - 1}</MaxTileRow><MinTileCol>0</MinTileCol><MaxTileCol>${2 ** level - 1}</MaxTileCol></TileMatrixLimits>`)}</TileMatrixSetLimits></TileMatrixSetLink><ResourceURL format="image/png" resourceType="tile" template="https://example.com/l${index}/{Time}/{TileMatrix}/{TileRow}/{TileCol}.png"/></Layer>`;
const level = (index) =>
  `<TileMatrix><ows:Identifier>${index}</ows:Identifier><ScaleDenominator>${559082264.0287178 / 2 ** index}</ScaleDenominator><TopLeftCorner>-20037508.342789244 20037508.342789244</TopLeftCorner><TileWidth>256</TileWidth><TileHeight>256</TileHeight><MatrixWidth>${2 ** index}</MatrixWidth><MatrixHeight>${2 ** index}</MatrixHeight></TileMatrix>`;
const xml = document(
  `${range(LAYERS, layer)}<TileMatrixSet><ows:Identifier>PM</ows:Identifier><ows:SupportedCRS>urn:ogc:def:crs:EPSG::3857</ows:SupportedCRS>${range(LEVELS, level)}</TileMatrixSet>`,
);

const tool = process.argv[2];
const { log } = console;
Object.assign(console, { log() {}, warn() {} });
const { names } = await LOADERS[tool]();
const times = [];
let found;
const begin = performance.now();
while (times.length < 3 || (times.length < MAX_RUNS && performance.now() - begin < MAX_TIME)) {
  const start = performance.now();
  const all = await names(xml);
  times.push(performance.now() - start);
  found = all.filter(Boolean).length;
}
times.sort((a, b) => a - b);
log(
  JSON.stringify({
    megabytes: Number((xml.length / 1e6).toFixed(1)),
    isComplete: found === LAYERS,
    runs: times.length,
    medianMs: Math.round(times[Math.floor(times.length / 2)]),
    bestMs: Math.round(times[0]),
  }),
);
process.exit(0);
