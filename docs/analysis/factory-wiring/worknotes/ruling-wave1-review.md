# Ruling: wave 1 review, pass 1 (part A fix, part B decision)

> **Type:** Decision record · **Audience:** The orchestrator, the wave 1 fix coder and writer, the ruling-check reviewer · **Updated:** 2026-12-20
> **Input:** `.claude/reports/factory-wiring/wave1-review-1a.md` and `wave1-review-1b.md` (worktree `fw-main`, reviewed `4d8996ea7`). **Companions:** [ledger](../README.md), [packets](../packets.md), [ruling-fw06-gates.md](ruling-fw06-gates.md), [ruling-fw05-wake.md](ruling-fw05-wake.md)

## Verification

- D1 is real, but not reachable on the wave 1 tip. `route` posts the claim through the guarded client (`entry.mjs:57-63`, `claim.mjs:95`). In `triage` the guard first refuses a paused write (`guard.mjs:77`), and `admit` reads the pause through the API (`policy.mjs:137`), which no job token can read, so with the wave 1 code a `triage` opt-in ends as a green `PAUSED` rejection before the claim. Once FW-09 (wave 2) reads the snapshot and `FACTORY_PAUSED=0`, the POST reaches GitHub with the `issues: read` token, gets 403, has no `.rejection`, and `runEntry` rethrows: a red admission job and no write. The run gate also refuses a claim-less `triage` wake (`run-gate.mjs:35`). Both paths fail closed.
- The claim cannot move later: it must exist before the model (C41 6), and the inference jobs hold no App token (D-FW5). The only writer that keeps admission read-only (R15-3) and one Environment per job is a separate job between `admission` and `inference`. Matrix R3-3 says the App token sits "only in the effects job", so that job also needs R3-3 reconciled; R3-3 is owner-owned (D-FR21a).
- D3 is real. `run` writes `stop.json` and no `result.json` on a stop (`run.mjs:146`). `cmdApply` already handles that shape: a `deferred:` stop writes nothing, any other stop posts a notice (`apply.mjs:276-298`). Only `checkHandoff` rejects it (`handoff.mjs:49`), so the wired path never reaches the existing stop path and every deferral is a red `record` or `effects` job.
- 1a N1 and 1b N1 describe the same defect in `factory.md` § Workflows. 1a's wording is fuller; it is taken, amended for D1 and D2.

## Rulings

### D1: defer the execution claim to R3 (accept with a follow-up, docs now)

Triage is not usable until R3. No code changes in this campaign: the dispatcher gates, admission's `issues: read` token and the run gate stay as they are, and they already fail closed. The R3 campaign builds the claim writer, recorded as a new matrix row R3-13 and decision D-FW22:

- recommended shape: a `claim` job in Environment `factory-app` between `admission` and `inference`, running only in `triage`, that mints `permission-issues: write`, posts the claim through the guarded client, and outputs the wake with `subject.claim`; `inference` and `effects` take that wake in `triage`;
- admission keeps its read-only token (R15-3); no job holds both credentials or two Environments (D-FW5);
- R3 reconciles R3-3 ("its token only in the effects job") with the claim job; that amendment, if needed, is the owner's at R3, not now;
- R3 also makes `apply` refuse a `triage` wake whose claim id is not above 0 (closes the D4 flip race).

Rejected: (a) a write token in admission breaks R15-3 and D-FW5's read-only admission; (b) now: a fourth job is new live-path design that nothing in wave 1 or wave 2 can exercise (R1.5 is shadow, where the guard returns a synthetic claim), and it reopens the FW-03, FW-05 and FW-06 contract after the wave closed.

Not an owner call: the owner already staged triage writes as R3, and activation stays owner-only.

### D2: effects also requires `FACTORY_MODEL == 'claude'` (re-spec, code now)

A canned fake result must never be applied to a real issue with the write token. The `effects` gate becomes:

```text
vars.FACTORY_MODE == 'triage' && format('{0}', vars.FACTORY_PAUSED) == '0' && vars.FACTORY_MODEL == 'claude' && needs.inference.result == 'success'
```

This narrows a ruled gate, so it fails closed and needs no owner. A fake rehearsal in `triage`, if R3's canary wants one, is an explicit R3 change. Decision D-FW23.

### D3: the handoff accepts a stop (re-spec of FW-02, code now)

`checkHandoff` accepts a stop handoff: `stop.json` present, `result.json` absent, and `stop.json` a JSON object whose `reason` is a non-empty string. It returns `{ ok: true, stop }`. Both files present is an error. Neither present keeps the error `result.json: missing`. The credential scan, the name list, the size cap and the symlink rule still cover `stop.json`. `record` then passes on a deferral, and `apply` reaches its existing stop path. Decision D-FW24.

### D4: accepted

The pending-run replacement and the shadow-to-triage flip race stay accepted (D-FW15, `factory.md` § Concurrency). The flip race's fix (apply refuses a claim-less `triage` wake) is part of R3-13.

### D5: R2 items stay in R2; one nit fixed now

`--dangerously-skip-permissions`, the strip-list `agentEnv` and the missing plugin stay with D-FW17, FW-10, E-R2-1 and E-R2-2. The `\b` in the `gh[pousr]_` pattern misses a token glued to a word character (`x_ghs_...`); drop the `\b` (part of D-FW24, same file as D3). A false positive only fails closed.

## Disposition of the fix notes

| Note | Ruling |
|---|---|
| 1a N1 (a)-(c) | Accepted, with D1 and D2 folded in: docs items W2.2, W2.3, W2.6 |
| 1a N1 (d) | Accepted: code item W1.3 |
| 1a N2 | Applied in the ruling commit by the architect (ledger owner): README packet rows `Integrated (fw-main)`, RESUME rewritten |
| 1a N3 | Accepted: docs item W2.1 |
| 1b N1 | Superseded by 1a N1 (same defect, fuller text) |

## Fix pass (one pass, two commits, in worktree `fw-main`)

`Host: windows`. PowerShell 7 only; begin every call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fw-main;`. Commit with explicit paths, never `git add -A`, never `git stash`, never push. Trailers: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` and `Claude-Session: https://claude.ai/code/session_015Wz3WhYcKj3JMefK5GHCXr`. `factory/**` and `.github/**` are LF; `docs/**/*.md` are CRLF.

### W1: code (packet-coder), first

1. **Effects gate (D2).** `.github/workflows/cimmeria-factory.yml`, the `effects` job `if:` (line 46): replace with the D2 text, one line. `factory/tests/cimmeria/wiring-dispatcher.test.mjs`: set `CONTRACT.effects` to the same text; in the effects test, pass `model: 'claude'` in the true case and in every false case that tests another clause; add false cases for model `fake`, `''` and absent (`absent: ['FACTORY_MODEL']`). Rename the test to say "with the claude model". Grep `factory/tests` for the old effects text and fix any other copy. On revert, the `fake` case returns true.
2. **Stop handoff and pattern (D3, D5).** `factory/cimmeria/handoff.mjs`: pattern 1 becomes `/gh[pousr]_[A-Za-z0-9]{20,}/` (no `\b`); after the walk, if both `result.json` and `stop.json` are present, add `result.json and stop.json: both present`; if only `stop.json` is present, parse it (error `stop.json: not valid JSON`) and require a non-empty string `reason` (error `stop.json: no string reason`), and with no errors return `{ ok: true, stop }`; neither present keeps `result.json: missing`. Update the JSDoc and `@returns`. The main block still prints `handoff ok`. `factory/tests/cimmeria/handoff.test.mjs`: add cases for a deferred stop (`{"reason":"deferred: PAUSED x"}` plus `run.json`) that returns `ok` with `stop.reason`; a stop with `reason: 3`; both files present; and `x_ghs_` plus 30 alphanumerics in `run.json` (error names pattern 1). On revert, each case flips.
3. **Interim comment (1a N1 d).** `.github/workflows/factory-inference.yml`, in the header comment block after the line ending "(D-FW8, C3).": add `# FW-08 (wave 2) adds the fake model; until then FACTORY_FAKE_MODEL is not read and the job is unreachable.` No `secrets.` or `environment` token in it.

Checks, in order: `python -c "import sys,yaml; yaml.safe_load(open(sys.argv[1], encoding='utf-8'))" <file>` for both workflows; `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/wiring-dispatcher.test.mjs factory/tests/cimmeria/handoff.test.mjs`; `npm run test:factory` (0 fail); `python -m unittest discover -s tools/ci-runners -p "test_workflow_policy.py"`. Commit: `factory-wiring wave 1 review fixes, pass 1 (code)`; the body names the assertion that fails on revert for items 1 and 2.

### W2: docs (documentation-writer), after W1

All in CRLF; check with `git diff --stat` that only the edited lines change. No hand edit inside a `<!-- gen:NAME -->` block. Link markup shown below in a code span is written as a live link (no backticks) in the target file; the paths are relative to `docs/architecture/`. Never write "`main` only", "hosted only" or "dedicated runner class".

1. `docs/architecture/factory.md:15` (1a N3): replace "An unset or unknown value means `off`." with "An unset or empty value means `off`. Inside `loadPolicy` an unknown value also maps to `off`, but the CLI start-up check refuses a set, non-empty value that is not a mode (see `[The start-up check](#the-start-up-check)`)."
2. `factory.md:114`, the `FACTORY_PAUSED` row's meaning cell: "`1` (now) pauses. Only `0` passes the `inference` and `effects` job gates; missing, empty or any other value fails them. The `admission` job gate does not read the pause, so admission still starts in `shadow` and `triage`, with a read-only App token; its `route` code does read the pause (see `[The pause snapshot](#the-pause-snapshot)`)."
3. `factory.md:115`, append to the `FACTORY_MODEL` cell: " The `fake` job sets `FACTORY_FAKE_MODEL=1`, but no code reads it yet: the committed fake model is FW-08 in wave 2, so the `fake` job cannot yet finish a run."
4. `factory.md:127`, the `effects` row: "`FACTORY_MODE` is `triage`, the pause is `0`, `FACTORY_MODEL` is `claude` and `inference` succeeded". Add after the mis-cased bullets (line 133) one bullet: "`effects` needs `FACTORY_MODEL=claude`, so a fake result is never applied to an issue (D-FW23)."
5. `factory.md`, a new paragraph after line 135: "`triage` is not usable before R3 (D-FW22). The route's one write in `triage` is the execution claim, and admission's App token is read-only, so GitHub refuses the claim and the admission job fails; the run gate also refuses a `triage` wake that has no claim. Nothing is written either way. Until FW-09 lands, admission stops a `triage` opt-in as `PAUSED` before that point. R3 adds a separate job that posts the claim (`[activation matrix R3-13](../analysis/factory-replacement/worknotes/activation-matrix.md#r3-live-triage-writes)`)."
6. `factory.md:147` (1a N1 a): after the sentence ending "(D-FW12)." insert: " On this tip nothing reads `FACTORY_PAUSED_SNAPSHOT` yet. The pause check inside `route` and `run` still reads the repository variable through the API (`cimmeria/pause.mjs`), which no job token can read, so it returns `PAUSED` even when the variable is `0`. The snapshot reader is FW-09 in wave 2; until it lands, a job that passes its gate on `0` still stops inside the job with `PAUSED`."
7. `factory.md:151`: replace "a `result.json` that passes the triage schema, and no credential-shaped text." with "no credential-shaped text, and either a `result.json` that passes the triage schema or, when `run` stopped before the model, a `stop.json` with a string `reason` and no `result.json` (D-FW24). On a stop, `apply` writes nothing for a `deferred:` reason and posts a stop notice for any other."
8. `factory.md` § Gaps (after line 361): add the bullet "- The execution claim has no writer yet: admission's App token is read-only (R15-3), so `triage` is not usable until R3 adds a claim job (`[matrix R3-13](../analysis/factory-replacement/worknotes/activation-matrix.md#r3-live-triage-writes)`, D-FW22)." In § What is not ported (line 377), append to the R3 bullet: " Matrix R3-13 (the execution-claim writer, D-FW22)."
9. `docs/analysis/factory-replacement/worknotes/activation-matrix.md`, a new row after R3-12 (columns ID, Requirement, Replaces, Status, Built): `R3-13` | "The execution claim gets a writer before inference. Admission keeps its read-only App token (R15-3), and no job holds two Environments or both credentials (D-FW5). Recommended: a `claim` job in `factory-app` between `admission` and `inference`, only in `triage`, that mints issues write, posts the claim through the guarded client and outputs the wake with its claim for `inference` and `effects`. R3 reconciles R3-3 with that job, and `apply` refuses a `triage` wake whose claim id is not above 0. Until then `triage` is not usable (added 2026-12-20, factory-wiring D-FW22)." | `R15-3, E-R3-2` | "Architect; an R3-3 amendment, if needed, is the owner's (D-FR21a)" | `R3`.

Checks: `npx markdownlint-cli2 --no-globs docs/architecture/factory.md docs/analysis/factory-replacement/worknotes/activation-matrix.md` (0 errors); `python tools/docs-gen/regen.py --check --skip-crate-graph`; `python -m unittest discover -s tools/agent-skills -p "test_ledgers.py"`; `npm run test:factory` (0 fail). Commit: `factory-wiring wave 1 review fixes, pass 1 (docs)`.

### Then

One fresh packet-reviewer runs the wave 1 ruling check over `4d8996ea7..<docs commit>` against this note, report `wave1-ruling-check.md`. Anything but `ship` is BlockedDecision. Before the wave 1 PR merges, run `actionlint` on the four factory workflows where it is installed (1a, Not fixed).

## Ledger changes in the ruling commit

- `README.md`: findings 15 and 16; decisions D-FW22, D-FW23, D-FW24; packet rows FW-01..FW-07 and FW-13 `Integrated (fw-main)`; the R3 stage row names R3-13.
- `packets.md`: the `effects` gate, the `checkHandoff` return shape, FW-02's pattern and stop rule, FW-06's effects cases, and FW-08's and FW-09's duty to remove the interim notes this pass adds.
- `RESUME.md`: rewritten for the wave 1 review state.
