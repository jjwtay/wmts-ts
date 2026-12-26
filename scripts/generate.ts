/**
 * Generates the types of WMTS documents from their schemas.
 *
 * Run `npm run generate` after changing a schema or updating `@xmlez/*`. With `--check`
 * (`npm run generate:check`) nothing is written, and the exit code is 1 when a generated module
 * is out of date.
 */
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { emit } from "./generate/output.ts";
import { TARGETS } from "./generate/targets.ts";
import { generateTypesModule } from "./generate/types-module.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const check = process.argv.includes("--check");

for (const target of TARGETS) {
  const code = await generateTypesModule(target, root);
  const current = await emit(path.join(root, target.types), code, check);
  console.log(`${current ? "Up to date" : check ? "Out of date" : "Wrote"}: ${target.types}`);
  if (check && !current) {
    console.error("Run `npm run generate` to update the generated modules.");
    process.exitCode = 1;
  }
}
