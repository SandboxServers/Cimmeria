# factory-wiring: R1.5 expected outcomes

> **Type:** Reference · **Audience:** The owner (R1.5 UAT), the reviewer grading FW-12 · **Updated:** 2026-12-20
> **Companions:** [packets](../packets.md) (FW-11, FW-12), [owner steps](owner-steps.md), [activation matrix](../../factory-replacement/worknotes/activation-matrix.md) (R15-4, R15-8)

These are the outcomes the R1.5 shadow run must show, written down before the first live run (R15-4). Each row is the offline trace committed under `factory/tests/fixtures/cimmeria/r15/<case>.expected.json`; `factory/tests/cimmeria/r15-outcomes.test.mjs` re-runs each fixture and compares it with the committed file. The live run is FW-12 and the owner does its steps; nothing here runs a model or writes to GitHub.

Each case is one issue opened or changed in the UAT repository while `FACTORY_MODE=shadow`, `FACTORY_MODEL=fake` and `FACTORY_PAUSED` is read at job start. The five refusal fixtures state `triage` mode and shadow-opted-in states `shadow`; the admission gates treat `shadow` and `triage` alike (`factory/cimmeria/policy.mjs`, the triage event check), so the codes carry over.

## Cases

| Case | Fixture (offline trace) | Issue to open in the UAT (labels, actor role) | Admission | Inference | Record | Effects | Rejection code | Attempted writes in the offline trace: route plus apply / full flow |
|---|---|---|---|---|---|---|---|---|
| shadow-opted-in | `fixtures/cimmeria/traces/shadow-opted-in.json` | Complete body; `factory:opt-in` applied by a maintain-role user; pause variable `0` | Passes; one wake (triage) | Runs the fake model once | Runs (shadow) | Skipped | none | 3 / 12 |
| not-opted-in | `fixtures/cimmeria/r15/not-opted-in.json` | Complete body; no `factory:opt-in` label; opened by a maintain-role user; pause `0` | Refused | Skipped (no wake) | Skipped (see note 1) | Skipped | `NOT_OPTED_IN` | 0 / 3 |
| paused-1 | `fixtures/cimmeria/rejections/paused-variable.json` | Complete body; `factory:opt-in` applied by a maintain-role user; pause variable `1` | Refused | Skipped | Skipped | Skipped | `PAUSED` | 0 / 1 |
| paused-missing | `fixtures/cimmeria/r15/paused-missing.json` | Complete body; `factory:opt-in` applied by a maintain-role user; pause variable deleted | Refused | Skipped | Skipped | Skipped | `PAUSED` | 0 / 1 |
| unauthorized-approval | `fixtures/cimmeria/r15/unauthorized-approval.json` | Complete body; `factory:opt-in` applied by a triage-role user (not in `approverRoles`); pause `0` | Refused | Skipped | Skipped | Skipped | `UNAUTHORIZED_APPROVAL` | 0 / 4 |
| bot-loop | `fixtures/cimmeria/rejections/bot_loop-sender.json` | Complete body; `factory:opt-in` label; the event's sender is a bot account (type `Bot`), not a person | Refused | Skipped | Skipped | Skipped | `BOT_LOOP` | 0 / 0 |

The last column is the offline trace's `summary`. Route plus apply is the `attempted` count: the write requests the trace records (the claim and the apply writes). The full flow adds the trace's reads. The live run cannot show these numbers. In shadow the guard forwards no write, so the live `factory requests` notice counts reads only. R1.5 run 50678466448 showed `writes=0` in every notice, with 4 reads in `admission / admit` and 12 reads in all (4 plus 8 in `inference / fake`); these are reads, so they are not comparable with the table. Grade a live run on `writes=0`, the guard's shadow log of recorded writes, and live reads at most the R15-8 limits (22 and 32); never compare the live notice with this column.

Notes:

1. The `record` gate needs `inference` to succeed (`.github/workflows/cimmeria-factory.yml`), so `record` runs only after an inference run. A refusal is therefore visible in the admission job's log and in the trace, not in a `record` job. FW-12 grades refusals from the admission log.
2. The `effects` job is skipped in every shadow case: its gate needs `triage` mode and `FACTORY_MODEL == 'claude'` (D-FW23).
3. `UNAUTHORIZED_APPROVAL` holds before and after D-FW20 adds `write` to `approverRoles`, because the labeller has the `triage` role and never the `write` role. This packet leaves `policy.json` unchanged; the R2 change to it must keep this row.
4. The UAT owner chooses how the bot-sender event is produced. It must not be a write by the factory; the case passes only if the refusal is `BOT_LOOP` and no write appears on the issue.

## Checks

- `factory/tests/cimmeria/r15-outcomes.test.mjs`: each case's trace equals its committed file, its rejection codes and wake count match this table, and the request counts are within R15-8.
- A changed gate or changed code moves the trace bytes or the codes, so the test fails.
