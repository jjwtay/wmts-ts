import { globSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const packagesDir = fileURLToPath(new URL("../../packages/", import.meta.url));

interface Manifest {
  readonly name: string;
  readonly dependencies?: Readonly<Record<string, string>>;
  readonly peerDependencies?: Readonly<Record<string, string>>;
}

const packages = globSync("*/package.json", { cwd: packagesDir })
  .toSorted()
  .map((file) => ({
    dir: path.join(packagesDir, path.dirname(file)),
    manifest: JSON.parse(readFileSync(path.join(packagesDir, file), "utf8")) as Manifest,
  }));

/** The npm packages that the modules under `dir` import, types included. */
function importedPackages(dir: string): string[] {
  const names = globSync("src/**/*.ts", { cwd: dir }).flatMap((file) =>
    [
      ...readFileSync(path.join(dir, file), "utf8").matchAll(
        /^(?:import|export|\}) [^;]*?from "((?:@[^/"]+\/)?[^./"][^/"]*)[^"]*";/gm,
      ),
    ].map((match) => match[1] ?? ""),
  );
  return [...new Set(names)].filter((name) => !name.startsWith("node:")).toSorted();
}

describe("the packages", () => {
  it("are found, with their imports", () => {
    expect(packages.map(({ manifest }) => manifest.name)).toEqual([
      "@wmts-ts/grid",
      "@wmts-ts/parser",
      "@wmts-ts/request",
      "@wmts-ts/wmts100",
    ]);
    // It is for everything that has tiles, so it stays small.
    expect(importedPackages(packages[0]?.dir ?? "")).toEqual([]);
    expect(importedPackages(packages[2]?.dir ?? "")).toEqual(["@wmts-ts/grid"]);
  });

  // The type declarations keep type-only imports, so those have to be installed too.
  it.each(packages.map(({ dir, manifest }) => [manifest.name, dir, manifest] as const))(
    "%s declares every package it imports",
    (_, dir, manifest) => {
      const declared = { ...manifest.dependencies, ...manifest.peerDependencies };
      // The types of a package can be a package of their own, such as `@types/geojson`.
      const isDeclared = (name: string) => name in declared || `@types/${name}` in declared;
      expect(importedPackages(dir).filter((name) => !isDeclared(name))).toEqual([]);
    },
  );
});
