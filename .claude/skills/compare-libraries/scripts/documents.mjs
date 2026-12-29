/** The documents that the cases ask about. All are made up, with the structure that servers give theirs. */

const TILES = "https://example.com/tiles";

const get = (url, encoding) =>
  `<ows:Get xlink:href="${url}"><ows:Constraint name="GetEncoding"><ows:AllowedValues><ows:Value>${encoding}</ows:Value></ows:AllowedValues></ows:Constraint></ows:Get>`;
const operation = (name, gets) =>
  `<ows:Operation name="${name}"><ows:DCP><ows:HTTP>${gets}</ows:HTTP></ows:DCP></ows:Operation>`;
export const KVP_URL = "https://example.com/wmts?map=a";
const OPERATIONS = `<ows:OperationsMetadata>${operation("GetCapabilities", get(KVP_URL, "KVP"))}${operation("GetTile", get("https://example.com/rest/", "RESTful") + get(KVP_URL, "KVP"))}${operation("GetFeatureInfo", get("https://example.com/info?", "KVP"))}</ows:OperationsMetadata>`;

/** A whole document. `ServiceIdentification` and so on are only there when they are asked about. */
export const document = (contents, { before = OPERATIONS, after = "" } = {}) =>
  `<?xml version="1.0" encoding="UTF-8"?>
<Capabilities xmlns="http://www.opengis.net/wmts/1.0" xmlns:ows="http://www.opengis.net/ows/1.1" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:gml="http://www.opengis.net/gml" version="1.0.0">${before}<Contents>${contents}</Contents>${after}</Capabilities>`;

const matrix = (id, scale, corner, [columns, rows], [width, height] = [256, 256]) =>
  `<TileMatrix><ows:Identifier>${id}</ows:Identifier><ScaleDenominator>${scale}</ScaleDenominator><TopLeftCorner>${corner}</TopLeftCorner><TileWidth>${width}</TileWidth><TileHeight>${height}</TileHeight><MatrixWidth>${columns}</MatrixWidth><MatrixHeight>${rows}</MatrixHeight></TileMatrix>`;
const matrixSet = (id, crs, ...matrices) =>
  `<TileMatrixSet><ows:Identifier>${id}</ows:Identifier><ows:SupportedCRS>${crs}</ows:SupportedCRS>${matrices.join("")}</TileMatrixSet>`;
const link = (id, limits = "") =>
  `<TileMatrixSetLink><TileMatrixSet>${id}</TileMatrixSet>${limits}</TileMatrixSetLink>`;
const limit = (id, [top, bottom], [left, right]) =>
  `<TileMatrixLimits><TileMatrix>${id}</TileMatrix><MinTileRow>${top}</MinTileRow><MaxTileRow>${bottom}</MaxTileRow><MinTileCol>${left}</MinTileCol><MaxTileCol>${right}</MaxTileCol></TileMatrixLimits>`;
const template = (type, format, path) =>
  `<ResourceURL format="${format}" resourceType="${type}" template="${TILES}/${path}"/>`;
const TILE = "{TileMatrixSet}/{TileMatrix}/{TileRow}/{TileCol}";

/** The scale of zoom 0 in web mercator, and its corner. */
const WORLD = 559082264.0287178;
const CORNER = "-20037508.342789244 20037508.342789244";
/** Both of web mercator, with the name that NASA has for it. */
const PM = matrixSet(
  "PM",
  "urn:ogc:def:crs:EPSG:6.18:3:3857",
  matrix("PM:0", WORLD, CORNER, [1, 1]),
  matrix("PM:1", WORLD / 2, CORNER, [2, 2]),
  matrix("PM:2", WORLD / 4, CORNER, [4, 4]),
);

const ROADS = `<Layer>
<ows:Title>Roads &amp; paths</ows:Title><ows:Abstract>All of them</ows:Abstract>
<ows:WGS84BoundingBox><ows:LowerCorner>5 47</ows:LowerCorner><ows:UpperCorner>15 55</ows:UpperCorner></ows:WGS84BoundingBox>
<ows:Identifier>roads</ows:Identifier>
<Style><ows:Title>Day</ows:Title><ows:Identifier>day</ows:Identifier></Style>
<Style isDefault="true"><ows:Title>Night</ows:Title><ows:Identifier>night</ows:Identifier><LegendURL format="image/png" xlink:href="https://example.com/legend?a=1&amp;s=night" width="20" height="20"/></Style>
<Format>image/png</Format><Format>image/jpeg</Format><InfoFormat>text/xml</InfoFormat><InfoFormat>text/html</InfoFormat>
<Dimension><ows:Identifier>Time</ows:Identifier><Default>2026-01-02</Default><Value>2026-01-01</Value><Value>2026-01-02</Value></Dimension>
${link("PM", `<TileMatrixSetLimits>${limit("PM:0", [0, 0], [0, 0])}${limit("PM:1", [0, 0], [1, 1])}</TileMatrixSetLimits>`)}${link("GEO")}
${template("tile", "image/png", `{Style}/{Time}/${TILE}.png`)}${template("tile", "image/jpeg", `{style}/{Time}/${TILE}.jpg`)}
${template("FeatureInfo", "text/xml", `{Style}/{Time}/${TILE}/{J}/{I}.xml`)}
</Layer>`;
/** Without templates, limits, dimensions or a default style. */
const RIVERS = `<Layer><ows:Title><![CDATA[Rivers <all>]]></ows:Title><ows:Identifier>rivers</ows:Identifier><Style><ows:Identifier>blue lines</ows:Identifier></Style><Format>image/png</Format><InfoFormat>text/xml</InfoFormat>${link("PM")}</Layer>`;
const GEO = matrixSet(
  "GEO",
  "urn:ogc:def:crs:EPSG::4326",
  matrix("0", 279541132.0143589, "90.0 -180.0", [2, 1]),
  matrix("1", 139770566.00717944, "90.0 -180.0", [4, 2]),
);
export const WHOLE = document(ROADS + RIVERS + PM + GEO, {
  before: `<ows:ServiceIdentification><ows:Title>Maps of the city</ows:Title><ows:ServiceType>OGC WMTS</ows:ServiceType><ows:ServiceTypeVersion>1.0.0</ows:ServiceTypeVersion></ows:ServiceIdentification><ows:ServiceProvider><ows:ProviderName>The city</ows:ProviderName><ows:ServiceContact/></ows:ServiceProvider>${OPERATIONS}`,
  after:
    "<Themes><Theme><ows:Title>Traffic</ows:Title><ows:Identifier>traffic</ows:Identifier><LayerRef>roads</LayerRef></Theme></Themes>",
});

/** The same, with a prefix for WMTS and none for OWS. */
export const PREFIXED = WHOLE.replaceAll(/<(\/?)([A-Z])/g, "<$1wmts:$2")
  .replaceAll("ows:", "")
  .replace(
    'xmlns="http://www.opengis.net/wmts/1.0"',
    'xmlns:wmts="http://www.opengis.net/wmts/1.0"',
  )
  .replace('xmlns:ows="', 'xmlns="');

const simple = (name, more = "", format = "<Format>image/png</Format>") =>
  `<Layer><ows:Title>${name}</ows:Title><ows:Identifier>${name}</ows:Identifier><Style isDefault="true"><ows:Identifier>default</ows:Identifier></Style>${format}${more}</Layer>`;

/** A layer whose limits are not numbers, before a good one. */
export const INVALID = document(
  simple(
    "bad",
    link(
      "PM",
      `<TileMatrixSetLimits>${limit("PM:0", ["none", "none"], [0, 0])}</TileMatrixSetLimits>`,
    ),
  ) +
    simple("good", link("PM")) +
    PM,
);
/** `1` is as good as `true` in XML, and the default style is the second. */
export const FLAG = document(
  simple("roads", link("PM")).replace(
    '<Style isDefault="true"><ows:Identifier>default</ows:Identifier></Style>',
    '<Style><ows:Identifier>day</ows:Identifier></Style><Style isDefault="1"><ows:Identifier>night</ows:Identifier></Style>',
  ) + PM,
);
/** Two templates in one format, of which one has a dimension, and a name of a level that needs care. */
export const TWO_TEMPLATES = document(
  simple(
    "roads",
    `<Dimension><ows:Identifier>Time</ows:Identifier><Default>2026-01-02</Default><Value>2026-01-02</Value></Dimension>${link("PM")}${template("tile", "image/png", `newest/${TILE}.png`)}${template("tile", "image/png", `{Time}/${TILE}.png`)}`,
  ) + PM,
);
/** Two parts of one level, as NASA has them for layers that cross the edge of the world. */
export const TWO_PARTS = document(
  simple(
    "roads",
    `${link("PM", `<TileMatrixSetLimits>${limit("PM:2", [0, 3], [0, 0])}${limit("PM:2", [0, 3], [3, 3])}</TileMatrixSetLimits>`)}${template("tile", "image/png", `${TILE}.png`)}`,
  ) + PM,
);
/** Another way to say GetEncoding: none at all, which means parameters. */
export const NO_ENCODING = document(simple("roads", link("PM")) + PM, {
  before: `<ows:OperationsMetadata>${operation("GetTile", `<ows:Get xlink:href="${KVP_URL}"/>`)}</ows:OperationsMetadata>`,
});
/** With parameters, and a dimension. */
export const KVP_TIME = document(
  simple(
    "roads",
    `<Dimension><ows:Identifier>Time</ows:Identifier><Default>2026-01-02</Default><Value>2026-01-02</Value></Dimension>${link("PM")}`,
  ) + PM,
);

/** One layer for many grids, whose matrix sets have the names that are asked for. */
const SETS = {
  HTTP: ["http://www.opengis.net/def/crs/EPSG/0/3857", matrix("0", WORLD, CORNER, [1, 1])],
  GOOGLE: ["urn:ogc:def:crs:EPSG::900913", matrix("0", WORLD, CORNER, [1, 1])],
  CRS84: ["urn:ogc:def:crs:OGC:1.3:CRS84", matrix("0", 279541132.0143589, "-180 90", [2, 1])],
  UTM: ["urn:ogc:def:crs:EPSG::25832", matrix("0", 1000000, "200000 6200000", [10, 10])],
  // North first, as most of Europe has it, and in meters.
  LAEA: ["urn:ogc:def:crs:EPSG::3035", matrix("0", 1000000, "5500000 2000000", [50, 60])],
  // New York, in feet of the US.
  FEET: ["urn:ogc:def:crs:EPSG::2263", matrix("0", 1000000, "900000 300000", [2, 2])],
  // South Africa: how far to the west, and then to the south.
  WEST: ["urn:ogc:def:crs:EPSG::2048", matrix("0", 1000000, "100000 2700000", [3, 3])],
  UNKNOWN: ["urn:ogc:def:crs:EPSG::999999", matrix("0", 1000000, "500 1000", [1, 1])],
  UNSORTED: [
    "urn:ogc:def:crs:EPSG::3857",
    matrix("fine", WORLD / 4, CORNER, [4, 4]),
    matrix("coarse", WORLD, CORNER, [1, 1]),
    matrix("middle", WORLD / 2, CORNER, [2, 2]),
  ],
  // Levels of zoom 6 and 7 of all maps on the web, with other names.
  LATE: [
    "urn:ogc:def:crs:EPSG::3857",
    matrix("a", WORLD / 64, CORNER, [64, 64]),
    matrix("b", WORLD / 128, CORNER, [128, 128]),
  ],
};
const names = Object.keys(SETS);
export const GRIDS = document(
  simple(
    "roads",
    names.map((name) => link(name)).join("") + template("tile", "image/png", `${TILE}.png`),
  ) + names.map((name) => matrixSet(name, ...SETS[name])).join(""),
);

/** Grids on their own, with x first for every one. */
const level = (id, resolution, corner, tileSize, size) => ({
  id,
  resolution,
  corner,
  tileSize,
  size,
});
const HALF = Math.PI * 6378137;
export const QUAD = {
  id: "Quad",
  crs: "EPSG:3857",
  levels: Array.from({ length: 19 }, (_, z) =>
    level(String(z), (2 * HALF) / 256 / 2 ** z, [-HALF, HALF], [256, 256], [2 ** z, 2 ** z]),
  ),
};
/** Tiles that are not square, another corner in each level, and scales that do not double. */
export const ODD = {
  id: "Odd",
  crs: "EPSG:25832",
  levels: [
    level("wide", 100, [0, 1_000_000], [512, 256], [4, 5]),
    level("moved", 30, [10_000, 900_000], [512, 256], [12, 13]),
  ],
};

// Errors ---------------------------------------------------------------------

const report = (
  content,
  namespace = "http://www.opengis.net/ows/1.1",
  version = ' version="1.0.0"',
) =>
  `<?xml version="1.0" encoding="UTF-8"?><ows:ExceptionReport xmlns:ows="${namespace}"${version}>${content}</ows:ExceptionReport>`;
const exception = (code, text) =>
  `<ows:Exception exceptionCode="${code}" locator="LAYER"><ows:ExceptionText>${text}</ows:ExceptionText></ows:Exception>`;
export const EXCEPTION = report(exception("InvalidParameterValue", "No layer x"));
export const TWO_EXCEPTIONS = report(
  exception("InvalidParameterValue", "No layer x") + exception("NoApplicableCode", "Try later"),
);
/** Without a version, and with the text at the wrong place. */
export const LOOSE_EXCEPTION =
  '<ExceptionReport xmlns="http://www.opengis.net/ows/1.1"><Exception exceptionCode="InvalidParameterValue">No layer x</Exception></ExceptionReport>';
/** Of OWS 2.0. */
export const NEW_EXCEPTION = report(
  exception("InvalidParameterValue", "No layer x"),
  "http://www.opengis.net/ows/2.0",
);
/** Of WMS, which proxies give for WMTS as well. */
export const WMS_EXCEPTION =
  '<?xml version="1.0"?><ServiceExceptionReport version="1.3.0" xmlns="http://www.opengis.net/ogc"><ServiceException code="LayerNotDefined">No layer x</ServiceException></ServiceExceptionReport>';
export const HTML =
  "<html><head><title>Sign in</title></head><body><p>Sign in first</p></body></html>";
