/**
 * The cases: what is asked of every library, and the right answer, worked out by hand from the
 * documents and from the text of WMTS 1.0.0. Each `ask` gets the functions of a library, see
 * `tools.mjs`. A library that does not have the function, or gives `undefined`, does not have it.
 */
import * as documents from "./documents.mjs";

/** Numbers that differ only by rounding are the same. */
const round = (value) => {
  if (typeof value === "number") {
    // No minus zero, and nothing of a millionth of a meter.
    return Number(value.toPrecision(9)) + 0 || 0;
  }
  return Array.isArray(value) ? value.map(round) : value;
};
const near = (value) =>
  Array.isArray(value) ? value.map((one) => (Math.abs(one) < 1e-6 ? 0 : round(one))) : round(value);

const whole =
  (pick, xml = documents.WHOLE) =>
  async (tool) =>
    pick(await (await tool.open(xml)).capabilities());
const layer = (name, pick, xml) =>
  whole(({ layers }) => {
    const found = layers.find((one) => one.name === name);
    return found === undefined ? undefined : pick(found);
  }, xml);
const names = (xml) => whole(({ layers }) => layers.map(({ name }) => name), xml);

/** A grid that a library makes from capabilities, with x first and resolutions. */
const grid =
  (id, pick, xml = documents.GRIDS) =>
  async (tool) => {
    const opened = await tool.open(xml);
    if (opened.grid === undefined) {
      return undefined;
    }
    const found = await opened.grid("roads", id);
    return found === undefined || found === "by hand" ? found : pick(found);
  };
const first =
  (pick) =>
  ({ levels }) => {
    const value = pick(levels[0]);
    return value === "by hand" ? value : near(value);
  };

/** The parameters of a URL, with their names in capitals, and what is before them. */
function parametersOf(url) {
  const { origin, pathname, searchParams } = new URL(url);
  const all = [...searchParams].map(([name, value]) => [name.toUpperCase(), value]);
  return { ...Object.fromEntries(all), address: origin + pathname };
}
const isUrl = (value) => typeof value === "string" && /^https?:/.test(value);
const url = (method, options, xml, wanted) => async (tool) => {
  const opened = await tool.open(xml);
  if (opened[method] === undefined) {
    return undefined;
  }
  const result = await opened[method](options);
  if (!isUrl(result)) {
    return result;
  }
  if (wanted === undefined) {
    // A colon can be there as it is or not, which says the same.
    return decodeURIComponent(result);
  }
  const parameters = parametersOf(result);
  return Object.fromEntries(wanted.map((name) => [name, parameters[name]]));
};
const ROADS = { layer: "roads", grid: "PM", level: "PM:1", column: 1, row: 0, format: "image/png" };
const RIVERS = { ...ROADS, layer: "rivers" };
const tile = (options, xml = documents.WHOLE, wanted) => url("tileUrl", options, xml, wanted);
const TILE_PARAMETERS = [
  "address",
  "MAP",
  "SERVICE",
  "REQUEST",
  "VERSION",
  "LAYER",
  "STYLE",
  "FORMAT",
  "TILEMATRIXSET",
  "TILEMATRIX",
  "TILEROW",
  "TILECOL",
];

const box = (which, level, column, row, expected) => ({
  ask: async (tool) => near(await tool.tileBox?.(documents[which], level, column, row)),
  expected,
});

/** `error` when a function throws, with whether the message has the text of the server. */
async function errorOf(tool, xml) {
  if (tool.open === undefined) {
    return undefined;
  }
  try {
    if ((await (await tool.open(xml)).capabilities()) === "by hand") {
      return "by hand";
    }
  } catch (error) {
    return /No layer x/.test(String(error?.message ?? error)) ? "says why" : "throws";
  }
  return "silent";
}
const exception = (xml, pattern) => ({
  ask: async (tool) => {
    const text = await tool.exception(xml);
    return text === undefined ? undefined : pattern.test(text);
  },
  expected: true,
});

export const CASES = {
  capabilities: {
    "names of the layers": { ask: names(documents.WHOLE), expected: ["roads", "rivers"] },
    "a title with an entity": { ask: layer("roads", (l) => l.title), expected: "Roads & paths" },
    "a title in CDATA": { ask: layer("rivers", (l) => l.title), expected: "Rivers <all>" },
    "formats of the tiles": {
      ask: layer("roads", (l) => l.formats),
      expected: ["image/png", "image/jpeg"],
    },
    "formats of feature info": {
      ask: layer("roads", (l) => l.infoFormats),
      expected: ["text/xml", "text/html"],
    },
    styles: { ask: layer("roads", (l) => l.styles), expected: ["day", "night"] },
    "default style": { ask: layer("roads", (l) => l.defaultStyle), expected: "night" },
    'default style, written as "1"': {
      ask: layer("roads", (l) => l.defaultStyle, documents.FLAG),
      expected: "night",
    },
    "URL of a legend": {
      ask: layer("roads", (l) => l.legend),
      expected: "https://example.com/legend?a=1&s=night",
    },
    "geographic box": { ask: layer("roads", (l) => l.box), expected: [5, 47, 15, 55] },
    "default of a dimension": {
      ask: layer("roads", (l) => l.dimensions?.Time?.default),
      expected: "2026-01-02",
    },
    "values of a dimension": {
      ask: layer("roads", (l) => l.dimensions?.Time?.values),
      expected: ["2026-01-01", "2026-01-02"],
    },
    "grids of a layer": { ask: layer("roads", (l) => l.grids), expected: ["PM", "GEO"] },
    "limits of a layer, with a 0 as NASA has it": {
      ask: layer("roads", (l) => l.limits?.PM),
      expected: { "PM:0": [0, 0, 0, 0], "PM:1": [1, 0, 1, 0] },
    },
    "names of the levels": {
      ask: whole(({ levels }) => levels?.PM),
      expected: ["PM:0", "PM:1", "PM:2"],
    },
    "templates of the tiles": {
      ask: layer("roads", (l) => l.templates?.length),
      expected: 2,
    },
    "URL for tiles with parameters": {
      ask: whole((c) => c.kvpUrl),
      expected: documents.KVP_URL,
    },
    "URL for tiles, without its encoding": {
      ask: whole((c) => c.kvpUrl, documents.NO_ENCODING),
      expected: documents.KVP_URL,
    },
    "title of the service": { ask: whole((c) => c.title), expected: "Maps of the city" },
    "name of the provider": { ask: whole((c) => c.provider), expected: "The city" },
    themes: { ask: whole((c) => c.themes), expected: ["traffic"] },
    "elements with a prefix": { ask: names(documents.PREFIXED), expected: ["roads", "rivers"] },
    "layers beside an invalid one": {
      ask: async (tool) => (await names(documents.INVALID)(tool)).includes("good"),
      expected: true,
    },
  },
  grids: {
    // However it is written: ours has a short name, and others a function that compares.
    "a CRS in a URN is EPSG:3857": {
      ask: grid("PM", (g) => g.isCrs("EPSG:3857"), documents.WHOLE),
      expected: true,
    },
    "a CRS in a URL is EPSG:3857": {
      ask: grid("HTTP", (g) => g.isCrs("EPSG:3857")),
      expected: true,
    },
    "900913 is EPSG:3857": { ask: grid("GOOGLE", (g) => g.isCrs("EPSG:3857")), expected: true },
    "resolution in meters": {
      ask: grid(
        "HTTP",
        first((l) => l.resolution),
      ),
      expected: 156543.034,
    },
    "resolution in degrees": {
      ask: grid(
        "GEO",
        first((l) => l.resolution),
        documents.WHOLE,
      ),
      expected: 0.703125,
    },
    "resolution in EPSG:3035": {
      ask: grid(
        "LAEA",
        first((l) => l.resolution),
      ),
      expected: 280,
    },
    "resolution in feet of the US": {
      ask: grid(
        "FEET",
        first((l) => l.resolution),
      ),
      expected: 918.633333,
    },
    "corner in EPSG:4326": {
      ask: grid(
        "GEO",
        first((l) => l.corner),
        documents.WHOLE,
      ),
      expected: [-180, 90],
    },
    "corner in CRS84": {
      ask: grid(
        "CRS84",
        first((l) => l.corner),
      ),
      expected: [-180, 90],
    },
    "corner in EPSG:25832": {
      ask: grid(
        "UTM",
        first((l) => l.corner),
      ),
      expected: [200000, 6200000],
    },
    "corner in EPSG:3035": {
      ask: grid(
        "LAEA",
        first((l) => l.corner),
      ),
      expected: [2000000, 5500000],
    },
    "corner in EPSG:2048, to the west and south": {
      ask: grid(
        "WEST",
        first((l) => l.corner),
      ),
      expected: [-100000, -2700000],
    },
    "the largest pixels first": {
      ask: grid("UNSORTED", (g) => g.order ?? g.levels.map(({ id }) => id).join(" ")),
      expected: "coarse middle fine",
    },
    "an unknown CRS is not guessed": {
      ask: async (tool) => {
        const opened = await tool.open(documents.GRIDS);
        if (opened.grid === undefined) {
          return undefined;
        }
        try {
          const found = await opened.grid("roads", "UNKNOWN");
          const resolution = found?.levels[0].resolution;
          return resolution === undefined || resolution === "by hand" ? "says so" : "guesses";
        } catch {
          return "says so";
        }
      },
      expected: "says so",
    },
  },
  tiles: {
    "box in web mercator": box("QUAD", "5", 16, 10, [0, 6261721.36, 1252344.27, 7514065.63]),
    "box of a tile that is not square": box("ODD", "wide", 1, 2, [51200, 923200, 102400, 948800]),
    "box in a level with another corner": box("ODD", "moved", 1, 2, [25360, 876960, 40720, 884640]),
    "neighbors have the same edge": {
      ask: async (tool) => {
        const at = (column) => tool.tileBox?.(documents.QUAD, "18", column, 7);
        const boxes = await Promise.all(
          Array.from({ length: 200 }, (_, index) => at(131000 + index)),
        );
        return boxes[0] && boxes.slice(1).every(([west], index) => west === boxes[index][2]);
      },
      expected: true,
    },
    "a grid of web mercator that is there": {
      ask: async (tool) => near(await tool.quadBox?.(5, 16, 10)),
      expected: [0, 6261721.36, 1252344.27, 7514065.63],
    },
    "whether a grid has a tile": {
      ask: async (tool) =>
        tool.hasTile && [
          await tool.hasTile(documents.ODD, "wide", 3, 4),
          await tool.hasTile(documents.ODD, "wide", 4, 4),
          await tool.hasTile(documents.ODD, "wide", 3, 5),
        ],
      expected: [true, false, false],
    },
    "the tiles around one, at the edge": {
      ask: async (tool) => tool.around?.(documents.ODD, "wide", 0, 0),
      expected: ["0,1", "1,0", "1,1"],
    },
    "the tile at a point": {
      ask: async (tool) => tool.tileAt?.(documents.ODD, "moved", [30_000, 880_000]),
      expected: [1, 2],
    },
    // From -5,000,000 to 5,000,000, and tiles of zoom 2 are 10,018,754 wide.
    "the tiles in a box": {
      ask: async (tool) => tool.tilesIn?.(documents.QUAD, "2", [-5e6, -5e6, 5e6, 1.2e7]),
      expected: { columns: [1, 2], rows: [0, 2] },
    },
    "the level that is sharp enough": {
      ask: async (tool) => tool.levelFor?.(documents.QUAD, 100),
      expected: "11",
    },
    // Of the Tile Matrix Set standard 2.0, which WMTS 1.0.0 does not have.
    "TMS 2.0, rows from the bottom": {
      ask: async (tool) => near(await tool.tms?.({ cornerOfOrigin: "bottomLeft" }, 1, 1)),
      expected: [2560, 2560, 5120, 5120],
    },
    "TMS 2.0, wider tiles in some rows": {
      ask: async (tool) =>
        near(
          await tool.tms?.(
            { variableMatrixWidths: [{ coalesce: 2, minTileRow: 0, maxTileRow: 0 }] },
            0,
            0,
          ),
        ),
      expected: [0, -2560, 5120, 0],
    },
  },
  requests: {
    GetCapabilities: {
      ask: async (tool) => {
        const result = await tool.getCapabilities?.("https://example.com/wmts?map=a&service=WMTS");
        if (!isUrl(result)) {
          return result;
        }
        const { MAP, SERVICE, REQUEST } = parametersOf(result);
        const count = result.match(/service=/gi).length;
        return { MAP, SERVICE, REQUEST, count };
      },
      expected: { MAP: "a", SERVICE: "WMTS", REQUEST: "GetCapabilities", count: 1 },
    },
    "a template, with the default style and time": {
      ask: tile(ROADS),
      expected: "https://example.com/tiles/night/2026-01-02/PM/PM:1/0/1.png",
    },
    "a template, with another style and time": {
      ask: tile({ ...ROADS, style: "day", dimensions: { Time: "2026-01-01" } }),
      expected: "https://example.com/tiles/day/2026-01-01/PM/PM:1/0/1.png",
    },
    "the template of the second format, with {style}": {
      ask: tile({ ...ROADS, format: "image/jpeg" }),
      expected: "https://example.com/tiles/night/2026-01-02/PM/PM:1/0/1.jpg",
    },
    "the template with a time, for a time": {
      ask: tile({ ...ROADS, dimensions: { Time: "2026-01-02" } }, documents.TWO_TEMPLATES),
      expected: "https://example.com/tiles/2026-01-02/PM/PM:1/0/1.png",
    },
    parameters: {
      ask: tile(RIVERS, documents.WHOLE, TILE_PARAMETERS),
      expected: {
        address: "https://example.com/wmts",
        MAP: "a",
        SERVICE: "WMTS",
        REQUEST: "GetTile",
        VERSION: "1.0.0",
        LAYER: "rivers",
        STYLE: "blue lines",
        FORMAT: "image/png",
        TILEMATRIXSET: "PM",
        TILEMATRIX: "PM:1",
        TILEROW: "0",
        TILECOL: "1",
      },
    },
    "parameters, with a time": {
      ask: tile(ROADS, documents.KVP_TIME, ["LAYER", "TIME"]),
      expected: { LAYER: "roads", TIME: "2026-01-02" },
    },
    "parameters, though there is a template": {
      ask: tile({ ...ROADS, encoding: "kvp" }, documents.WHOLE, ["address", "STYLE", "TILECOL"]),
      expected: { address: "https://example.com/wmts", STYLE: "night", TILECOL: "1" },
    },
    "a tile outside of the limits": { ask: tile({ ...ROADS, row: 1 }), expected: "no tile" },
    "a level that the limits do not have": {
      ask: tile({ ...ROADS, level: "PM:2" }),
      expected: "no tile",
    },
    "limits in two parts of a level, as NASA has them": {
      ask: async (tool) => {
        const urls = [];
        for (const column of [0, 1, 3]) {
          const options = { ...ROADS, level: "PM:2", column, row: 1 };
          urls.push(await tile(options, documents.TWO_PARTS)(tool));
        }
        return urls.find((one) => one === "by hand" || one === undefined) ?? (urls[0] && urls);
      },
      expected: [
        "https://example.com/tiles/PM/PM:2/1/0.png",
        "no tile",
        "https://example.com/tiles/PM/PM:2/1/3.png",
      ],
    },
    "a tile outside of the grid": { ask: tile({ ...RIVERS, row: 2 }), expected: "no tile" },
    "a tile in EPSG:4326": {
      ask: tile({ ...ROADS, grid: "GEO", level: "1", column: 3, row: 1 }),
      expected: "https://example.com/tiles/night/2026-01-02/GEO/1/1/3.png",
    },
    "7/66/44 of web maps, when the grid starts at zoom 6": {
      ask: url("zoomUrl", { layer: "roads", grid: "LATE", z: 7, x: 66, y: 44 }, documents.GRIDS),
      expected: "https://example.com/tiles/LATE/b/44/66.png",
    },
    "feature info with a template": {
      ask: url("infoUrl", { ...ROADS, i: 3, j: 4, infoFormat: "text/xml" }, documents.WHOLE),
      expected: "https://example.com/tiles/night/2026-01-02/PM/PM:1/0/1/4/3.xml",
    },
    "feature info with parameters": {
      ask: url("infoUrl", { ...RIVERS, i: 3, j: 4, infoFormat: "text/xml" }, documents.WHOLE, [
        "address",
        "REQUEST",
        "LAYER",
        "TILECOL",
        "I",
        "J",
        "INFOFORMAT",
      ]),
      expected: {
        address: "https://example.com/info",
        REQUEST: "GetFeatureInfo",
        LAYER: "rivers",
        TILECOL: "1",
        I: "3",
        J: "4",
        INFOFORMAT: "text/xml",
      },
    },
  },
  errors: {
    "text of an exception": exception(documents.EXCEPTION, /No layer x/),
    "code of an exception": exception(documents.EXCEPTION, /InvalidParameterValue/),
    "both of two exceptions": exception(documents.TWO_EXCEPTIONS, /No layer x[^]*Try later/),
    "one with its text at the wrong place": exception(documents.LOOSE_EXCEPTION, /No layer x/),
    "one of OWS 2.0": exception(documents.NEW_EXCEPTION, /No layer x/),
    "one of WMS": exception(documents.WMS_EXCEPTION, /No layer x/),
    "an exception in place of capabilities": {
      ask: (tool) => errorOf(tool, documents.EXCEPTION),
      expected: "says why",
    },
    "a web page in place of capabilities": {
      ask: (tool) => errorOf(tool, documents.HTML),
      expected: "throws",
    },
  },
};
