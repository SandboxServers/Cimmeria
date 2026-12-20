# factory-wiring: owner steps

> **Type:** How-to · **Audience:** The owner, the orchestrator · **Updated:** 2026-12-20
> **Companions:** [ledger](../README.md), [packets](../packets.md)

Packets never change a GitHub setting, variable, label, secret or Environment. The owner does these steps. The orchestrator asks for each one when its packet is next.

## Before the wave 1 PR merges

- Nothing is required. Optional (D-FW2): a review rule on `.github/workflows`.

## Before FW-12 (the live R1.5 run), only with the user's go-ahead (D-FW18)

A queued or running run can read a variable you have just changed, so each step below waits for its runs to finish first.

1. Create the label `factory:opt-in` if it does not exist.
2. Create the repository variable `FACTORY_MODEL` = `fake`.
3. Confirm that the App's bot login is `cimmeria-factory[bot]` (D-FW14). FW-12 also reads the token action's `app-slug` output.
4. During the UAT window only: set `FACTORY_MODE` = `shadow` and `FACTORY_PAUSED` = `0`.
5. Open the test issues that FW-12 lists (`worknotes/r15-expected.md`), except the two PAUSED cases, as an admin, and add the label to the issues that need it. Wait until every `factory` run for them has finished (the Actions tab, workflow `factory`: none queued or in progress) before you change a variable.
6. Missing variable: delete `FACTORY_PAUSED`, open the "PAUSED with a missing variable" issue, and wait until its runs have finished.
7. Paused with `1`: create `FACTORY_PAUSED` = `1`, open the "PAUSED with `1`" issue, and wait until its runs have finished.
8. Restore: set `FACTORY_MODE` = `off` (`FACTORY_PAUSED` is already `1`) and delete `FACTORY_MODEL`.

## Answered on 2026-12-20

RA-1 to RA-5, the branch limit and write-access use are answered ([owner answers](owner-answers-2026-12-20.md)). D-FW20 follows from them (writers approve).

## Before R2 (paid shadow)

- Confirm or change the D-FW15 numbers the architect proposed from the donor defaults: 15 turns, Haiku at low effort, 60 minutes, one run at a time per issue, 1 paid run per issue per day, 10 paid runs per day, the coded request budgets ([owner answers § D-FW15](owner-answers-2026-12-20.md#d-fw15-donor-defaults-and-the-proposed-first-stage-budgets)).
- Answer D-FW16 (setup-token revocation check). Revoke and reissue `CLAUDE_CODE_OAUTH_TOKEN` once, and check that the old token is refused.
- Optional: add a `FACTORY_APP_CLIENT_ID` variable, so the token action can move from the deprecated `app-id` input to `client-id`. That needs a follow-up packet.

## Before R4

- Confirm or change the D-FW21 protected-paths list ([owner answers § D-FW21](owner-answers-2026-12-20.md#d-fw21-proposed-protected-paths-the-owner-confirms-at-r4)), and the R4-6 `factory-lab` Environment.
