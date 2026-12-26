/** Capabilities of WMTS, written with the structure that servers give theirs. */

export const TILES = "https://example.com/tiles";

const get = (path: string, encoding: string): string =>
  `<ows:Get xlink:href="https://example.com/${path}"><ows:Constraint name="GetEncoding"><ows:AllowedValues><ows:Value>${encoding}</ows:Value></ows:AllowedValues></ows:Constraint></ows:Get>`;

const operation = (name: string, gets: string): string =>
  `<ows:Operation name="${name}"><ows:DCP><ows:HTTP>${gets}</ows:HTTP></ows:DCP></ows:Operation>`;

/** Both encodings for tiles, as ArcGIS Server has them, and parameters for feature info. */
export const OPERATIONS = `<ows:OperationsMetadata>${[
  operation("GetTile", get("rest/", "RESTful") + get("wmts?", "KVP")),
  operation("GetFeatureInfo", get("info?", "KVP")),
].join("")}</ows:OperationsMetadata>`;

const matrix = (id: string, scale: number, corner: string, size: number): string =>
  `<TileMatrix><ows:Identifier>${id}</ows:Identifier><ScaleDenominator>${scale}</ScaleDenominator><TopLeftCorner>${corner}</TopLeftCorner><TileWidth>256</TileWidth><TileHeight>256</TileHeight><MatrixWidth>${size}</MatrixWidth><MatrixHeight>${size}</MatrixHeight></TileMatrix>`;

export const matrixSet = (
  id: string,
  crs: string,
  corner: string,
  scale = 559082264.0287178,
): string =>
  `<TileMatrixSet><ows:Identifier>${id}</ows:Identifier><ows:SupportedCRS>${crs}</ows:SupportedCRS>${matrix(`${id}:0`, scale, corner, 1)}${matrix(`${id}:1`, scale / 2, corner, 2)}</TileMatrixSet>`;

export const MERCATOR = matrixSet(
  "PM",
  "urn:ogc:def:crs:EPSG:6.18:3:3857",
  "-20037508.342789244 20037508.342789244",
);

export const ROADS = `<Layer>
  <ows:Title>Roads</ows:Title>
  <ows:WGS84BoundingBox><ows:LowerCorner>-180 -90</ows:LowerCorner><ows:UpperCorner>180 90</ows:UpperCorner></ows:WGS84BoundingBox>
  <ows:Identifier>roads</ows:Identifier>
  <Style><ows:Identifier>day</ows:Identifier></Style>
  <Style isDefault="true"><ows:Identifier>night</ows:Identifier></Style>
  <Format>image/png</Format><Format>image/jpeg</Format>
  <InfoFormat>text/xml</InfoFormat>
  <Dimension><ows:Identifier>Time</ows:Identifier><Default>2026-01-02</Default><Value>2026-01-01</Value><Value>2026-01-02</Value></Dimension>
  <TileMatrixSetLink><TileMatrixSet>PM</TileMatrixSet><TileMatrixSetLimits>
    <TileMatrixLimits><TileMatrix>PM:1</TileMatrix><MinTileRow>1</MinTileRow><MaxTileRow>1</MaxTileRow><MinTileCol>0</MinTileCol><MaxTileCol>1</MaxTileCol></TileMatrixLimits>
  </TileMatrixSetLimits></TileMatrixSetLink>
  <ResourceURL format="image/png" resourceType="tile" template="${TILES}/{TileMatrix}/{TileRow}/{TileCol}.png"/>
  <ResourceURL format="image/png" resourceType="tile" template="${TILES}/{Time}/{TileMatrix}/{TileRow}/{TileCol}.png"/>
  <ResourceURL format="image/jpeg" resourceType="tile" template="${TILES}/{style}/{TileMatrixSet}/{TileMatrix}/{TileRow}/{TileCol}.jpg"/>
  <ResourceURL format="text/xml" resourceType="FeatureInfo" template="${TILES}/{TileMatrix}/{TileRow}/{TileCol}/{J}/{I}.xml"/>
</Layer>`;

/** A layer without templates, limits, dimensions or a default style, as many servers have it. */
export const RIVERS = `<Layer><ows:Title>Rivers</ows:Title><ows:Identifier>rivers</ows:Identifier><Style><ows:Identifier/></Style><Format>image/png</Format><TileMatrixSetLink><TileMatrixSet>PM</TileMatrixSet></TileMatrixSetLink></Layer>`;

/** A document with `contents`, and with `operations` before it. */
export function capabilitiesXml(contents: string, operations: string = OPERATIONS): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<Capabilities xmlns="http://www.opengis.net/wmts/1.0" xmlns:ows="http://www.opengis.net/ows/1.1" xmlns:xlink="http://www.w3.org/1999/xlink" version="1.0.0">
<ows:ServiceIdentification><ows:Title>Example</ows:Title><ows:ServiceType>OGC WMTS</ows:ServiceType><ows:ServiceTypeVersion>1.0.0</ows:ServiceTypeVersion></ows:ServiceIdentification>
${operations}
<Contents>${contents}</Contents>
</Capabilities>`;
}

export const WHOLE: string = capabilitiesXml(ROADS + RIVERS + MERCATOR);
