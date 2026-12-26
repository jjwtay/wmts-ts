/** Generates a target's TypeScript types from its schema with `@xmlez/xsd-codegen`. */
import path from "node:path";

import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
import { generateTypesFromXsd } from "@xmlez/xsd-codegen";

import { DOWNLOADED_SCHEMAS, downloadedSchema } from "./downloaded-schemas.ts";
import type { GenerateTarget } from "./targets.ts";
import { vendoredSchemaLoader } from "./vendored-schemas.ts";
import { checkWarnings } from "./warnings.ts";
import { withoutIncludes } from "./without-includes.ts";

/** Reads a schema from its committed copy, or downloads one that has none. */
function schemaLoader(root: string): (location: string) => Promise<string> {
  const vendored = vendoredSchemaLoader(path.join(root, "schemas"));
  const cacheDir = path.join(root, "node_modules/.cache/wmts-ts-schemas");
  return (location) => {
    const sha256 = DOWNLOADED_SCHEMAS[location];
    return sha256 === undefined ? vendored(location) : downloadedSchema(location, sha256, cacheDir);
  };
}

/** The types module of `target`. Throws when its schema has a warning that is not known. */
export async function generateTypesModule(target: GenerateTarget, root: string): Promise<string> {
  const read = schemaLoader(root);
  const load = async (location: string): Promise<string> => {
    const schema = await read(location);
    return target.withoutIncludes.includes(location) ? withoutIncludes(schema, location) : schema;
  };
  const adapter = fastXmlParserAdapter;
  const { code, diagnostics } = await generateTypesFromXsd(target.schema, { adapter, load });
  checkWarnings(target.schema, diagnostics, target.knownWarnings);
  return code;
}
