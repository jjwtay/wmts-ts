# Contributing

wmts-ts is an npm workspaces monorepo: every package lives in `packages/*`, and this site lives in `docs/`. The conventions are in [AGENTS.md](https://github.com/jjwtay/wmts-ts/blob/main/AGENTS.md). In short, changes are test-driven, strictly typed, linted with oxlint and formatted with oxfmt.

## Commands

```sh
npm install
npm test               # vitest, and types
npm run test:browser   # what needs the DOMParser of a browser, in Chromium
npm run generate       # the types and the parser, from schemas/
npm run generate:check # whether they are up to date
npm run typecheck      # tsc --noEmit for every package, the scripts and this site
npm run lint           # oxlint, zero warnings
npm run format         # oxfmt
npm run build          # tsc -> packages/*/dist
npm run docs:dev       # this site, while editing
npm run docs:build     # this site, into docs/.vitepress/dist
npm run check          # all of the above but test:browser
```

The browser is needed once: `npx playwright install --only-shell chromium`.

The API reference comes from the doc comments in the source. The page of each package is its `README.md`.

## Generated code

`npm run generate` writes the types of `@wmts-ts/wmts100` from the schemas of the OGC, and the parser from those types. `schemas/` has unmodified copies. Two schemas of the W3C do not say under which terms they can be copied, so they are downloaded and checked against a pinned hash.

## Releasing

All `@wmts-ts/*` packages share one version, managed with [changesets](https://github.com/changesets/changesets):

```sh
npm run changeset   # describe a change that should be released; commit the file
npm run version     # apply pending changesets: versions, changelogs, lockfile
npm run release     # npm run check, then publish what is not on npm yet
```

Packages are published with only `dist`. In this repository each package's `exports` also has a `@wmts-ts/source` condition pointing at its TypeScript source, so that tests never need a build. `scripts/source-condition.ts` removes it from `package.json` while a package is packed, and puts it back afterwards.
