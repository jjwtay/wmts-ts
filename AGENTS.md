# AGENTS.md

## Project Overview

This repository houses the `@wmts-ts` packages: typed libraries for the OGC Web Map Tile Service (WMTS) 1.0.0. [PLAN.md](PLAN.md) has what was agreed, and in which order it is built. Read it first.

- **`@wmts-ts/grid`** (`packages/grid`): tile grids as plain objects, and the box of a tile. It has no dependencies.

A new package is `private` until its first release.

## Tech Stack & Tooling

- **Language:** TypeScript (strict mode enabled)
- **Linter:** `oxlint`
- **Formatter:** `oxfmt`
- **Test Runner:** Vitest, with type-level tests
- **Bundler / Compiler:** `tsc` (per-package `tsconfig.build.json`)

## Repository Structure

- **All Packages in `packages/*`:** Do not place source packages at the repository root. Each has `src/index.ts`, which only re-exports, `src/internal/` and `tests/`.
- **Small Files:** Each file holds a single idea or feature, or a small group of related ones.
- **No Circular Dependencies:** Neither within a package nor between packages.

## WMTS Conventions

- **Boxes and Corners Have x First,** for every CRS. Only what reads or writes WMTS knows its axis order.
- **Assume Nothing About a Grid:** neither web mercator, nor tiles of 256 pixels, nor scales that double, nor levels whose names are numbers.
- **One Function Turns a Tile Into a Box,** so that all protocols get the same box, and can share an image.
- **No Workers and No Requests:** `map-worker` has the workers, and requests are only URLs.

## Strict Test-Driven Development (TDD) Workflow

Every feature, bug fix, or refactor **must** follow the **Red-Green-Refactor** cycle: a failing test first, that fails for the right reason, then the least code that makes it pass, then cleaning up. Test behavior through the public API whenever possible. Include type-level assertions (`expectTypeOf`) for generic or complex public types.

## Coding Conventions

- **Strict TypeScript:** Never use `any`, `@ts-ignore`, or `@ts-expect-error` without an explicit, documented justification. Prefer `unknown` and type guards over `as`.
- **Explicit Exports:** Explicitly type all exported functions, classes, and constants, with a TSDoc comment on each public one.
- **Immutability:** Prefer `readonly` properties, `as const`, and pure functions where practical.
- **Dependency Hygiene:** Shared tooling is in the root `package.json`. Do not add runtime dependencies unless explicitly requested.
- **No Inline Suppressions:** Do not disable rules of `oxlint` in comments. Fix the code instead.

## Definition of Done (Completion Gate)

1. `npm run check` passes: `oxfmt --check`, `oxlint` without warnings, type-checking, tests and build.
2. The `README.md` files are updated to reflect any changes to packages, public APIs, behavior, or examples.
3. A change that affects a published package has a changeset: run `npm run changeset`.
