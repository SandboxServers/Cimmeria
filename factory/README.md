# Factory

A port of the Skid Patrol factory, kept inert in this repository. It is the
tooling that will later drive Cimmeria's automated work queue. Nothing here
runs on its own yet.

## Mode

`FACTORY_MODE` is unset, which means **off**. The factory does nothing while
the mode is off, and the test setup deletes `FACTORY_MODE` so tests always
start from off. The workflows read the mode and never set it. The factory is
merged but paused and off (`FACTORY_MODE=off`, `FACTORY_PAUSED=1`); an unset
mode also means off.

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

## Code lane

`cimmeria/code/` and the `factory-code*.yml` workflows turn a labelled issue
into a reviewed pull request. Its switches in `cimmeria/code/lane.json` are on. It stays off until the
repository variable `FACTORY_CODE` is `on`, and it has worked on no issue.
How to use it, its stop codes and how to turn it off are in
[factory-code-lane.md](../docs/architecture/factory-code-lane.md).

## Finalize

`finalize` also writes `stop_report` to `run.json` and the `success` step output; read `success` before `outcome`.

## Testing

From the repository root:

```sh
npm run test:factory
```

The script runs every `factory/tests/**/*.test.mjs` file with
`factory/tests/setup.mjs` preloaded. The suite is offline: `fetch` throws,
and no token is read. In CI the same command runs as the `factory tests`
job inside the `ci` workflow (`.github/workflows/test.yml`). The job runs
when the change classifier marks a change as touching the factory,
including merge groups and files renamed out of `factory/`, and `ci gate`
fails if the job was required and did not pass.

## Upstream sync

Donor-derived files change only through the sync tool, which reads
`upstream/manifest.json` for the pinned donor commit, the transforms and the
local changes. A hand edit to a donor-derived file is recorded with the
sync tool's `record-local` command, or the parity test fails.

## Activation is owner-only

Turning the factory on and setting `FACTORY_MODE` is owner-only. Changes to
this directory that would enable it need the owner's approval. The workflows
that act on GitHub are described in
[docs/architecture/factory.md](../docs/architecture/factory.md#workflows); who
may use their Environments is D-FW2 in the factory-wiring ledger.
