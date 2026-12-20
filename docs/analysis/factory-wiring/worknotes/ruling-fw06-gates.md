# Ruling: FW-06 gate semantics (review pass 1, verdict decision)

> **Type:** Decision record · **Audience:** The orchestrator, the FW-06 fix coder, the wave 1 reviewer · **Updated:** 2026-12-20
> **Input:** `.claude/reports/factory-wiring/FW-06-review-1.md` (in worktree `fw-06`, reviewed 65a906efe). **Companion:** [ruling-fw05-wake.md](ruling-fw05-wake.md) (the `effects` caller change, applied in the same fix pass).

## Verification

- `evalExpr` resolves a missing path to `null` (`path()`, `workflow-guards.mjs:75-82`). `looseEq(null, '0')` takes the mixed-type branch, `num(null) === num('0')` is `0 === 0`, so `evalExpr("vars.FACTORY_PAUSED == '0'", { vars: {} })` is true. D1 is real in the evaluator.
- GitHub's documented `==` rules match the evaluator: mixed types coerce to a number, null is 0, `''` is 0, and "GitHub ignores case when comparing strings". The expressions and variables reference pages do not state what an unset `vars.X` returns. GitHub is widely observed to render it as `''`, which makes `'' == '0'` a string compare and closes the gate, but the contract must not lean on undocumented behaviour, and the test oracle (`evalExpr`) disagrees.
- Only the pause clause is exposed. `null == 'shadow'`, `null == 'fake'` and `null == '1'` are `0 == NaN` or `0 == 1`, all false.
- No GitHub expression compares strings with case: `==`, `contains`, `startsWith` and `endsWith` all ignore it. A case-strict gate cannot be written. D2 is real and permanent.
- In-code reads are exact today: `loadPolicy` (`MODES.includes`), `run-gate.mjs` (`LIVE_MODES.includes`), FW-01's `startupRefusal` (any non-empty value not in `MODES` is refused), FW-09's snapshot (`'0'` only runs). No code reads `FACTORY_MODEL`; the job choice happens in GitHub (`inputs.model == 'fake'` in the callee), and the fake job sets `FACTORY_FAKE_MODEL: '1'`, which FW-08 reads exactly.

## Ruling

### D1: re-spec the pause clause (contract change, FW-06 fix pass)

Both gates compare `format('{0}', vars.FACTORY_PAUSED) == '0'`. The new Contract rows:

| Job | `if:` |
|---|---|
| `inference` | `needs.admission.outputs.count == '1' && format('{0}', vars.FACTORY_PAUSED) == '0' && (vars.FACTORY_MODEL == 'fake' \|\| vars.FACTORY_MODEL == 'claude')` |
| `effects` | `vars.FACTORY_MODE == 'triage' && format('{0}', vars.FACTORY_PAUSED) == '0' && needs.inference.result == 'success'` |

`admission` and `record` are unchanged. Why `format`: it turns the operand into a string, so the compare is string to string and null can never coerce to 0. It fails closed under every possible rendering: null as `''` closes, null as `'null'` closes, and an evaluation error skips the job. `evalExpr` already implements `format` with null as `''`. The alternative `vars.FACTORY_PAUSED == '0' && vars.FACTORY_PAUSED != ''` also works under the documented coercion, but it reads as a tautology and invites a later "simplification"; rejected.

The job-env snapshot (`FACTORY_PAUSED_SNAPSHOT: ${{ vars.FACTORY_PAUSED }}`) needs no change: an env value renders null as `''`, and FW-09 treats `''` as a missing variable (paused).

### D2: gates stay case-insensitive; the code stays exact

- The gates are coarse filters; the code is the authority. The disagreement points the safe way: the gate may let a mis-cased value through, and the code then refuses it.
- `FACTORY_MODE=SHADOW` or `Triage`: `admission` starts, `node factory/cli.mjs route` hits FW-01's start-up check, which exits 1 with `invalid configuration`. The admission job fails, so `inference`, `record` and `effects` are skipped (their `if:` has an implicit `success()`). Effect: a red run, a read-only App token minted, no writes.
- `FACTORY_MODEL=Fake` or `CLAUDE`: the dispatcher gate and the callee's job gate both match without case, so `Fake` behaves exactly as `fake`, and `CLAUDE` as `claude`. Both sides are GitHub, so they agree. Only the owner can set the variable, so this grants nothing new.
- `FACTORY_PAUSED` holds digits only; case does not apply.
- Do not lowercase anything in code (`policy.mjs`, `run-gate.mjs`, `startup.mjs`, `pause.mjs`). Lenient parsing would turn a typo into a live mode with no signal; the red run is the signal.
- Guard the agreement with a test (below), so lowercasing in `startup.mjs` later fails a test.

### Owner mention, not a decision

D2 needs no `BlockedDecision`. The owner should know three facts, which FW-07 now documents: set values in lowercase; a mis-cased `FACTORY_MODE` gives a red admission run and no writes; `FACTORY_MODEL` matches without case. The orchestrator relays this in the wave 1 PR body.

## Fix pass (one fresh packet-coder in worktree `fw-06`)

Apply this ruling and [ruling-fw05-wake.md](ruling-fw05-wake.md) together; the FW-06 spec in [packets.md](../packets.md) carries both.

1. `.github/workflows/cimmeria-factory.yml`: the `inference` and `effects` `if:` lines become the two rows above, byte for byte, one line each. The `effects` caller gets `needs: [admission, inference]` and `with: wake: ${{ needs.admission.outputs.wake }}` (FW-05 ruling).
2. `factory/tests/cimmeria/wiring-dispatcher.test.mjs`:
   - Update `CONTRACT` to the new text.
   - `gate()` takes `absent: [...]` and deletes those names from `vars`; add an explicit-`null` case.
   - Add the absent and `null` pause cases for `inference` and `effects`, deleting only `FACTORY_PAUSED` so the other clauses stay true. These fail on the old text.
   - Add absent `FACTORY_MODE` (admission false) and absent `FACTORY_MODEL` (inference false).
   - Add `SHADOW` and `Triage` as admission true, and `Fake` as inference true, each with a comment that GitHub compares without case.
   - Add the gate-code agreement test: `t.skip` when `factory/cimmeria/startup.mjs` is absent, dynamic import, mis-cased modes pass `admission` and are refused by `startupRefusal('route', ...)` (and `'apply'` for `Triage`); `shadow` and `triage` give `null`.
   - Add the FW-05 ruling's static check (the `effects` needs and both `wake:` lines).
3. Checks as in the packet (rule 8 YAML check, the single file, `npm run test:factory`, `test_workflow_policy.py`). The commit body names the failing-on-revert assertions: the absent-pause cases (old gate text) and the agreement test (lowercased `startup.mjs`).

No other packet changes code. FW-07 gains one content bullet (owner-facing case and pause facts). FW-01, FW-04, FW-08 and FW-09 stay as specified.

## Wave review carry-over

- The cross-file checks and the agreement test must not skip on the integrated tip (D3 of the review).
- Confirm the callee interfaces match the caller: `wake` and `model` into inference, `wake` into effects, `wake` and `count` out of admission.
