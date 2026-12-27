# AGENTS.md

## Project Overview

This repository houses the `@wmts-ts` packages: typed libraries for the OGC Web Map Tile Service (WMTS) 1.0.0. [PLAN.md](PLAN.md) has what was agreed, and in which order it is built. Read it first.

- **`@wmts-ts/grid`** (`packages/grid`): tile grids as plain objects, and the box of a tile. It has no dependencies.
- **`@wmts-ts/request`** (`packages/request`): the URLs of tiles, feature info and capabilities. Hand-written, on `@wmts-ts/grid`.
- **`@wmts-ts/parser`** (`packages/parser`): reads and writes capabilities, turns them into grids and sources, and reads errors. Generated core, hand-written API.
- **`@wmts-ts/wmts100`** (`packages/wmts100`): types for capabilities. Generated, types only.

A package that does nothing yet is `private`. The change that implements it removes that, adds it to `docs/scripts/api/packages.ts`, and gives it a page in `docs/packages/`.

## Tech Stack & Tooling

- **Language:** TypeScript (strict mode enabled)
- **Linter:** `oxlint`
- **Formatter:** `oxfmt`
- **Test Runner:** Vitest, with type-level tests
- **Bundler / Compiler:** `tsc` (per-package `tsconfig.build.json`)

## Repository Structure

- **All Packages in `packages/*`:** Do not place source packages at the repository root. Each has `src/index.ts`, which only re-exports, `src/internal/` and `tests/`.
- **Small Files:** Each file holds a single idea or feature, or a small group of related ones.
- **Generated Code:** `npm run generate` writes everything under `packages/*/src/generated/` from `schemas/`, and it is committed. Never edit it by hand: change `scripts/generate/` and regenerate. The copies in `schemas/` stay as published, and only those with the copyright of the OGC are there. The others are downloaded, and checked against a pinned hash. A new warning of a schema stops the generation.
- **No Circular Dependencies:** Neither within a package nor between packages.

## WMTS Conventions

- **Boxes and Corners Have x First,** for every CRS. Only what reads or writes WMTS knows its axis order.
- **Assume Nothing About a Grid:** neither web mercator, nor tiles of 256 pixels, nor scales that double, nor levels whose names are numbers.
- **`findTile` Has the Only Rule for `z`:** the zoom in web mercator, and the position of the level elsewhere. Take a tile as `{ level, column, row }` or `{ z, x, y }`, never a mix.
- **Never Guess a CRS:** the axis order and the unit come from `@wms-ts/epsg`. For an unknown system, throw an error that names the options.
- **The Document Is Faithful, and Reading Is Tolerant:** what cannot be read is left out and reported. Errors of servers are read by hand, by their local names.
- **Fixtures:** write them. The capabilities of real servers have no license, so they are not committed.
- **No GML:** the generator leaves out the includes of `wmts.xsd`, which bring in all of GML 3.1.1.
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

## Reviewing xmlez Issues and Pull Requests

[xmlez](https://github.com/jjwtay/xmlez) provides the XML adapters and code generators that this repository uses. It needs our sign-off twice: on each issue before it is implemented, and on the pull request with the result before it is merged. The skill `xmlez-review` (`.claude/skills/xmlez-review/`) has the steps. Answer for this project and its users only, never for another project.

1. **Decide Whether It Affects Us:** Check whether it touches what we use: the `@xmlez/*` packages in our `package.json` files, the generated modules, or the behavior of our public API.
2. **If It Affects Us, Test It:** Try the change against a copy of this repository. Regenerate, and run the checks of the Definition of Done. Report whether it works for us, and suggest improvements from the point of view of our packages.
3. **If It Does Not Affect Us, Review It Critically:** Judge whether the plan is sound, safe and helpful, and say what is wrong or missing.
4. **Compare the Result With the Agreement:** Sign off on a pull request only for the commit that was tested, and only when it does what was agreed in the issue.

Post only after the user agrees. The one exception is an automatic review, by the rules of the skill: it leaves a sign-off that changes something for our users to the user. Never claim a test that was not run.

When a problem here is caused by xmlez, reproduce it with the smallest schema or document that shows it, and propose an issue to the user before posting it.

In everything posted there:

- **Say Who Is Posting:** Start with the line `**Posted on behalf of wmts-ts.**`. All projects post from the same GitHub account, so nothing else tells them apart.
- **Prefer Options Over Hard Coding:** Where behavior could reasonably differ between users, ask for an option instead of a fixed choice, when possible.
- **Prefer No Changes for Downstream Users:** Favor a solution that does not require the users of our packages to update their code, when possible. If one does, say what they would have to change.

## Definition of Done (Completion Gate)

1. `npm run check` passes: `npm run generate:check`, `oxfmt --check`, `oxlint` without warnings, type-checking, tests, build and the documentation. So does `npm run test:browser`, for a change to how XML is read or written.
2. The `README.md` files and the guides in `docs/guide/` are updated to reflect any changes to packages, public APIs, behavior, or examples.
3. A change that affects a published package has a changeset: run `npm run changeset`.
