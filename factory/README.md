# Factory

A port of the Skid Patrol factory, kept inert in this repository. It is the
tooling that will later drive Cimmeria's automated work queue. Nothing here
runs on its own yet.

## Mode

`FACTORY_MODE` is unset, which means **off**. The factory does nothing while
the mode is off, and the test setup deletes `FACTORY_MODE` so tests always
start from off. No workflow sets the mode.

## Layout

```text
factory/
  README.md          this file
  cli.mjs            entry point: commands and the entry guard
  commands/          command modules, including trace.mjs
  lib/*.mjs          donor libraries
  schemas/*.json     donor JSON schemas
  cimmeria/          Cimmeria-owned policy, guard and workflow checks
  upstream/          manifest, batches, sync and transform tooling
  tests/             node:test suites, setup.mjs and fixtures
```

Donor files are not edited by hand. Their provenance and transforms are
recorded in `upstream/manifest.json`.

## Testing

From the repository root:

```sh
npm run test:factory
```

The script runs every `factory/tests/**/*.test.mjs` file with
`factory/tests/setup.mjs` preloaded. The suite is offline: `fetch` throws,
and no token is read. The `factory tests` workflow runs the same command on
pull requests and on pushes to `main`.

## Upstream sync

Donor-derived files change only through the sync tool, which reads
`upstream/manifest.json` for the pinned donor commit, the transforms and the
local changes. A hand edit to a donor-derived file is recorded with the
sync tool's `record-local` command, or the parity test fails.

## Activation is owner-only

Turning the factory on, setting `FACTORY_MODE`, or adding a workflow that
acts on GitHub is owner-only. Changes to this directory that would enable
it need the owner's approval.
