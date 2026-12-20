# Wire the offline factory to GitHub Actions (wave 1: inert)

> **Type:** Reference · **Audience:** Reviewers, the owner · **Updated:** 2026-12-20

## What this adds

PR #2356 merged the offline Node factory. Nothing ran it. This PR adds the GitHub Actions wiring, and the factory stays **off**: `FACTORY_PAUSED=1` and `FACTORY_MODE=off` are set, and the dispatcher triggers only on `issues` events, so no factory job runs on this PR.

- `cimmeria-factory.yml`: the dispatcher (`name: factory`, `issues` only, `permissions: {}`), with per-issue concurrency on the inference and effects jobs and a shadow-only `record` job.
- `factory-admission.yml`, `factory-inference.yml`, `factory-effects.yml`: `workflow_call`-only. Admission and effects use Environment `factory-app`; inference uses `factory-inference`. No job holds both the model credential and an App token. The jobs hand off through a schema-checked artifact (`factory/cimmeria/handoff.mjs`).
- A start-up check that stops an invalid `FACTORY_MODE` with `factory: refused: invalid configuration: ...` (exit 1) and refuses a misplaced credential.
- The model credential is `CLAUDE_CODE_OAUTH_TOKEN`, a Claude subscription token, not an API key. Docs and the activation matrix are corrected to match.

## What to know

- **Triage mode cannot be used yet.** Admission holds a read-only App token, so the execution claim is deferred to R3 (D-FW22, matrix row R3-13). Shadow mode is unaffected.
- **Gates compare case-insensitively** (a GitHub Actions rule). `FACTORY_MODE=SHADOW` starts admission and the start-up check then refuses it: a red run with no writes. `FACTORY_MODEL=Fake` behaves like `fake`.
- **The pause snapshot is not read by code yet** (FW-09, wave 2). Until then every admitted run ends as paused.
- **Residual risk (D-FW2):** anyone with write access can push a branch workflow that uses either Environment; the mode and pause gates do not protect the secrets from a modified workflow. The owner accepted this.
- Not touched: `policy.json`, `paths.json`, the donor repository, and every GitHub setting, variable, secret and Environment.

## Tests and checks

- Factory suite on Node 22.22.0: 1999 tests, 1906 pass, 0 fail, 93 skipped. No wiring, handoff, start-up or gate-agreement test is skipped. New tests fail when their change is reverted.
- Review: each packet reviewed to `ship`; two architect rulings (effects `wake` input, gate semantics) and one wave ruling were applied and checked.
- `actionlint` on the four workflows: see the PR checks.

## Doc-update-map rows touched

`docs/architecture/factory.md`, `factory/README.md`, the factory-replacement activation matrix and ledger lines, and the `docs/analysis/factory-wiring/` campaign folder.

## Next

Wave 2 (fake model, pause snapshot, environment allowlist, R1.5 expected outcomes) follows as a second PR. The live R1.5 shadow run needs the owner's go-ahead. A status-comment gap table is in `docs/analysis/factory-wiring/worknotes/status-comments.md`.
