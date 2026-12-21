# Stage models: gh-aw-factory donor and the Cimmeria roster

> **Type:** Reference · **Audience:** The architect, W3-08's coder and reviewer, the owner · **Updated:** 2026-12-20
> **Companions:** [ledger](../README.md) (D-FW38 to D-FW45), [packets § W3-08](../packets.md#w3-08-per-stage-model-and-effort-config)

A read-only survey of the on-disk `gh-aw-factory` repo, then the Cimmeria mapping W3-08 builds. Every donor stage is a gh-aw workflow whose frontmatter sets `engine.id: copilot`, `engine.model` (a `name?effort=level` selector) and `max-turns`. Each model can be overridden by a repo variable `FACTORY_MODEL_<STAGE>`.

## Donor table

| Donor stage | Model | Effort | Max turns / timeout | Source file (frontmatter) |
| --- | --- | --- | --- | --- |
| refine (intake, triage) | claude-haiku-5.5 | high | 50 / 30 min | `.github/workflows/central-refine.md` lines 32-36 |
| research | claude-haiku-5.5 | high | 40 / 30 min | `central-research.md` lines 32-36 |
| plan | claude-sonnet-5.5 | high | 40 / 30 min | `central-plan.md` lines 32-36 |
| implement | mai-code-2 | high | 120 / 45 min | `central-implement.md` lines 34-41 |
| repair (fix rounds) | mai-code-2 | high | 80 / 45 min | `central-repair.md` lines 34-41 |
| doctor (CI fixes) | mai-code-2 | high | 80 / 45 min | `central-doctor.md` lines 34-41 |
| review, rounds 1-2 | gpt-6.3-astra | medium | 40 / 30 min | `central-review.md` lines 33-45 |
| review, round 3 and later | gpt-6.2-sol | high | 40 / 30 min | `central-review.md` line 41 |
| docs | claude-sonnet-5.5 | medium | 50 / 30 min | `central-docs.md` lines 34-42 |
| docs-review | gpt-6.3-astra | medium | 40 / 30 min | `central-docs-review.md` lines 32-39 |
| verify (stack up, browser) | claude-sonnet-5.5 | medium | 60 / 45 min | `central-verify.md` lines 35-38, 117 |
| maintain | mai-code-2 | medium | 50 / 30 min | `central-maintain.md` lines 34-41 |
| diagnose | claude-sonnet-5.5 | medium | 40 / 30 min | `central-diagnose.md` lines 32-36 |
| telemetry-probe | not set in frontmatter | n/a | 3 / 10 min | `central-telemetry-probe.md` lines 24-27 |

Donor rules:

- **Override variables.** `FACTORY_MODEL_PLAN`, `_REFINE`, `_RESEARCH`, `_IMPLEMENT`, `_REPAIR`, `_DOCTOR`, `_REVIEW_EARLY`, `_REVIEW_LATE`, `_DOCS`, `_DOCS_REVIEW`, `_VERIFY`, `_MAINTAIN` and `_DIAGNOSE`. The effort rides in the same value (`name?effort=level`).
- **Review rounds.** The round is read from the dispatched `intent_id` (`:round-2` or no suffix means early), `central-review.md` line 41. Review runs on a different provider from the implementer by design.
- **Budgets.** Per-stage `max-turns` and `timeout-minutes` as in the table. No token budget and no per-issue or per-day cap.
- No donor stage uses Opus. The lock files also name a fable model; Cimmeria never adopts it (owner, 2026-12-20).

## Cimmeria side

Cimmeria's stages are the 18 roles of `ROSTER` in `factory/lib/routes.mjs` (lines 16-36). Only `triage` runs in R2; every other role is configuration until its stage lands (R3, R4). `runArgs` in `factory/commands/run.mjs` already passes `--model` and `--effort`; today they come from the CLI argument, then the wake, then `ROSTER`. W3-08 adds a Cimmeria-owned table and repo variables in front of `ROSTER` without editing the donor-derived files (D-FW41 to D-FW44).

Model names: Claude only, given as the CLI aliases `haiku`, `sonnet`, `opus` or a full id (`claude-haiku-5-5`, `claude-sonnet-5-5`, `claude-opus-5-5`). The donor's dotted names are Copilot selector names; the CLI form is the hyphenated id. Basis: **donor** means the donor's Claude stage gives the model and effort; **mapped** means the donor uses a non-Claude model there and the nearest Claude model was chosen by the architect; **choice** means the donor has no matching stage.

| Cimmeria role | ROSTER today | Nearest donor stage | Default after W3-08 | Basis |
| --- | --- | --- | --- | --- |
| triage | haiku / low | refine, research | haiku / high | donor (effort changes low to high) |
| spec-writer | sonnet / high | plan | sonnet / high | donor |
| architect | opus / medium | plan | sonnet / high | donor (Opus dropped) |
| story-writer | opus / high | implement (mai-code-2) | sonnet / high | mapped (Opus dropped) |
| cpp-implementer | haiku / high | implement (mai-code-2) | sonnet / high | mapped |
| content-builder | sonnet / medium | implement (mai-code-2) | sonnet / high | mapped |
| test-engineer | sonnet / medium | implement (mai-code-2) | sonnet / high | mapped |
| review-fixer | sonnet / medium | repair (mai-code-2) | sonnet / high | mapped; the wake's `fixModel` still picks haiku for the first fix rounds |
| build-doctor | sonnet / high | doctor (mai-code-2) | sonnet / high | mapped |
| code-reviewer | sonnet / high | review rounds 1-2 (gpt) | sonnet / medium | mapped; the late-round escalation is not wired (D-FW43) |
| line-reviewer | sonnet / medium | review rounds 1-2 (gpt) | sonnet / medium | mapped |
| originality-reviewer | sonnet / medium | docs-review (gpt) | sonnet / medium | mapped |
| docs-keeper | sonnet / medium | docs | sonnet / medium | donor |
| verify | sonnet / medium | verify | sonnet / medium | donor |
| playtest-analyst | sonnet / medium | diagnose | sonnet / medium | donor |
| perf-sentinel | sonnet / low | diagnose | sonnet / medium | choice |
| release-captain | sonnet / low | maintain (mai-code-2) | sonnet / medium | mapped |
| nit-sweeper | haiku / medium | maintain (mai-code-2) | sonnet / medium | mapped |

Not borrowed: the donor's per-stage turns and timeouts (the owner's 120 turns and 120-minute job stand, D-FW15), its provider split for review, and its fallback chain (`GH_AW_MODEL_*`). Telemetry-probe has no Cimmeria role.
