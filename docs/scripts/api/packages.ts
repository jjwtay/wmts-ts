/** Which packages the site documents, and where their source is linked. */
import type { ApiPackageEntry } from "./model.ts";

/** The packages the site documents, in sidebar order: every package that is published. */
export const API_PACKAGES: readonly ApiPackageEntry[] = [
  { name: "@wmts-ts/grid", slug: "grid", dir: "packages/grid" },
  { name: "@wmts-ts/parser", slug: "parser", dir: "packages/parser" },
  { name: "@wmts-ts/request", slug: "request", dir: "packages/request" },
  { name: "@wmts-ts/wmts100", slug: "wmts100", dir: "packages/wmts100" },
];

/** The repository the site links to. */
export const REPOSITORY = "https://github.com/jjwtay/wmts-ts";
