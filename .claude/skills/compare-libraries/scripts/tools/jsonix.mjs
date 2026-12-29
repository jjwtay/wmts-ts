import { createRequire } from "node:module";

import { limitsOf } from "./shared.mjs";

const require = createRequire(import.meta.url);

/** The layers are in a substitution group, so they have names of their own. */
const layersOf = (document) =>
  (document.value.contents?.datasetDescriptionSummary ?? []).map(({ value }) => value);

const encodingsOf = ({ constraint = [] }) =>
  constraint.flatMap(({ allowedValues }) => allowedValues.valueOrRange.map(({ value }) => value));

export async function loadJsonix() {
  const { Jsonix } = require("jsonix");
  const schemas = require("ogc-schemas");
  const { XLink_1_0: XLink } = require("w3c-schemas");
  // Those that the mappings of WMTS say they need.
  const needed = ["WMTS_1_0", "OWS_1_1_0", "GML_3_1_1", "SMIL_2_0", "SMIL_2_0_Language"];
  const errors = ["OWS_2_0", "WMS_1_3_0_Exceptions"];
  const mappings = [XLink, ...[...needed, ...errors].map((name) => schemas[name])];
  const context = new Jsonix.Context(mappings, {
    namespacePrefixes: {
      "http://www.opengis.net/wmts/1.0": "",
      "http://www.opengis.net/ows/1.1": "ows",
      "http://www.w3.org/1999/xlink": "xlink",
    },
  });
  const read = (xml) => context.createUnmarshaller().unmarshalString(xml);
  return {
    open(xml) {
      const document = read(xml);
      return {
        capabilities() {
          // It reads any document that it has a mapping for, and says which one it is.
          if (document.name.localPart !== "Capabilities") {
            return "by hand";
          }
          const { contents, operationsMetadata, serviceIdentification, serviceProvider, themes } =
            document.value;
          const gets = operationsMetadata?.operation
            .find(({ name }) => name === "GetTile")
            ?.dcp.flatMap(({ http }) => http.getOrPost.map(({ value }) => value));
          return {
            layers: layersOf(document).map((layer) => ({
              name: layer.identifier.value,
              title: layer.title?.[0]?.value,
              formats: layer.format,
              infoFormats: layer.infoFormat,
              styles: layer.style?.map(({ identifier }) => identifier.value),
              defaultStyle: layer.style?.find(({ isDefault }) => isDefault)?.identifier.value,
              legend: layer.style?.flatMap(({ legendURL }) => legendURL ?? [])?.[0]?.href,
              box: (layer.boundingBox ?? [])
                .filter(({ name }) => name.localPart === "WGS84BoundingBox")
                .flatMap(({ value }) => [...value.lowerCorner, ...value.upperCorner]),
              dimensions: Object.fromEntries(
                (layer.dimension ?? []).map((one) => [
                  one.identifier.value,
                  { default: one["_default"], values: one.value },
                ]),
              ),
              grids: layer.tileMatrixSetLink.map(({ tileMatrixSet }) => tileMatrixSet),
              limits: Object.fromEntries(
                layer.tileMatrixSetLink.map((link) => [
                  link.tileMatrixSet,
                  limitsOf(link.tileMatrixSetLimits?.tileMatrixLimits, (one) => [
                    one.tileMatrix,
                    [one.minTileCol, one.minTileRow, one.maxTileCol, one.maxTileRow],
                  ]),
                ]),
              ),
              templates: layer.resourceURL?.filter(({ resourceType }) => resourceType === "tile"),
            })),
            levels: Object.fromEntries(
              (contents?.tileMatrixSet ?? []).map((set) => [
                set.identifier.value,
                set.tileMatrix.map(({ identifier }) => identifier.value),
              ]),
            ),
            kvpUrl: gets?.find((one) => {
              const encodings = encodingsOf(one);
              return encodings.length === 0 || encodings.includes("KVP");
            })?.href,
            title: serviceIdentification?.title?.[0]?.value,
            provider: serviceProvider?.providerName,
            themes: themes?.[0]?.theme?.map(({ identifier }) => identifier.value),
          };
        },
      };
    },
    names: (xml) => layersOf(read(xml)).map(({ identifier }) => identifier.value),
    exception: (xml) => JSON.stringify(read(xml).value),
    rewrite: (xml) => context.createMarshaller().marshalString(read(xml)),
  };
}
