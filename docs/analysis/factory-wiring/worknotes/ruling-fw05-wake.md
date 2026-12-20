# Ruling: FW-05 apply step has no wake (review pass 1, D1)

> **Type:** Decision · **Audience:** The orchestrator, packet-coders, packet-reviewers · **Updated:** 2026-12-20
> **Companions:** [packets](../packets.md), [ledger](../README.md)

## Finding

D1 in the FW-05 pass-1 review is correct, and the fault is in the spec, not the code. Checked against
the code on the FW-05 base:

- `cmdApply` (`factory/commands/apply.mjs:256-265`) calls `parseWake(a)` and reads `w.hop`, `w.round`,
  `w.subject` and `w.data`. `parseWake` (`factory/commands/shared.mjs:96`) returns `undefined` without
  `--wake`, so `w.hop` throws before any effect.
- `runEntry` (`factory/cimmeria/entry.mjs:77-79`) scopes the write guard to `parseWake(a).subject` only
  when `--wake` is given. Without it the guard has no subject.
- The Contract gave `factory-effects.yml` no inputs and the apply column no `WAKE`, so the coder could
  not have passed one.

## Ruling

Re-spec FW-05 and FW-06. FW-02, FW-03 and FW-04 do not change.

1. **Source of the wake: `admission`, directly.** Effects takes the same JSON array that inference
   takes, from `needs.admission.outputs.wake`. It never reads the wake from the handoff artifact and
   inference does not get an output for it. The inference job runs the model; anything it emits
   (artifact or job output) is model-adjacent. The subject the App token may write to must come from the
   job that admitted the issue, so a bad inference run cannot move the write to another issue. The
   handoff check (FW-02) keeps checking the result only.
2. **FW-03: no change.** Admission already exposes `wake`, `count` and `rejected`, and inference
   already consumes `wake`. Effects is a second reader of an existing output.
3. **FW-05 (rework).**
   - `on.workflow_call.inputs.wake`: `type: string`, `required: true`. No other input.
   - Step `apply` env adds `WAKE: ${{ toJSON(fromJSON(inputs.wake)[0]) }}`, the same text as the
     `fake` and `claude` columns. `fromJSON` stays out of every `if:`; it is allowed in `env:`.
   - Step `apply` runs `node factory/cli.mjs apply --agent triage --wake "$WAKE" --result in/result.json`.
     The no-`${{`-on-`run:` rule still holds.
   - The `check` step gets no `WAKE` and no `GH_TOKEN`; the check stays before the mint.
   - Test additions in `wiring-effects.test.mjs`: the `wake` input is required and the only input;
     the `apply` run line has `--wake "$WAKE"`; its env has the exact `WAKE` line; the `check` step env
     has neither `WAKE` nor `GH_TOKEN`. Revert proof: dropping `--wake "$WAKE"` or the env line fails.
4. **FW-06 (rework).**
   - `effects` caller: `needs: [admission, inference]` and `with: wake: ${{ needs.admission.outputs.wake }}`.
     A caller reads outputs only from its direct `needs`; a transitive read through `inference` is empty.
   - The `effects` `if:` stays exactly the Contract text. Adding `admission` to `needs` changes nothing
     in practice: inference already requires admission to succeed, and the implicit success check is
     unchanged.
   - Test addition in `wiring-dispatcher.test.mjs`: the `effects` block holds both lines above, and
     the `inference` block passes the same `wake:` text.
5. **Wave tail.** FW-07 documents the amended Contract (the effects input and the `WAKE` row); no
   spec change for it. The wave review checks that the integrated `cimmeria-factory.yml` passes a wake
   that `factory-effects.yml` declares as required (a missing required input fails the caller at load).

## Secrets and Environments

- The wake carries issue metadata only: agent, lane, hop, round, subject (type, number, generation,
  approval, claim id and attempt) and data. Admission builds it from the event and from App reads; no
  token, key or credential is part of it. It already crosses jobs as a reusable-workflow output to
  inference, so effects reading it adds no new exposure.
- Fail-closed backstop: the runner drops any job output that contains a masked secret. If a token ever
  reached the wake, effects would get an empty input and the apply step would fail before writing.
- One Environment per job holds: `admit` and `apply` keep `factory-app`; inference's `claude` keeps
  `factory-inference`. The `effects` caller passes a plain string input, not `secrets: inherit` and no
  secret input.

## Fix passes

| Packet | Worktree | Pass | Who | What |
|---|---|---|---|---|
| FW-05 | `fw-05` | 2 | fresh packet-coder | Apply ruling item 3 on top of `cd8e6016a`, then FW-05 review pass 2 |
| FW-06 | `fw-06` | rework | fresh packet-coder | Apply ruling item 4 on top of `65a906efe`, then FW-06 review against the amended spec |

Both use the amended `packets.md` (FW-05 Steps and Test, FW-06 Steps and Static checks, Contract
interfaces and env table). Checks are unchanged: the YAML sanity check, the single test file,
`npm run test:factory`, then `python -m unittest discover -s tools/ci-runners -p "test_workflow_policy.py"`.
Merge order is unchanged.
