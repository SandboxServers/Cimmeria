# factory-wiring: owner steps

> **Type:** How-to · **Audience:** The owner, the orchestrator · **Updated:** 2026-12-21
> **Companions:** [ledger](../README.md), [packets](../packets.md), [wave 4 packets](../packets-r3.md) and [group 4C](../packets-r3-commands.md), [R3 UAT](r3-uat.md)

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
8. Restore: set `FACTORY_MODE` = `off` (`FACTORY_PAUSED` is already `1`) and delete `FACTORY_MODEL`. (Superseded on 2026-12-20: the owner kept `shadow`, `fake` and `0` after the UAT.)

## Answered on 2026-12-20

RA-1 to RA-5, the branch limit and write-access use are answered ([owner answers](owner-answers-2026-12-20.md)). D-FW20 follows from them (writers approve).

## Before R2 (paid shadow)

- Answered on 2026-12-20: D-FW15 as amended by D-FW38 and D-FW39 (120 turns, a 120-minute job, a paid run only on run attempt 1 with re-runs refused, one run at a time per issue, and no daily ceiling, no per-issue count and no other spend ceiling; veto any of these before the go-ahead), D-FW16 (the current token is used as is) and D-FW27 (the permission flag stays; no tool lock; the risk is accepted).
- Before the first paid run: the wave 3 PR is merged and the read-only pre-flight in `worknotes/r2-uat.md` passes.
- For each R2 test issue: open it, lock its conversation, then apply `factory:opt-in` as an admin or maintainer (until R2 exits, writers cannot approve, D-FW32).
- Optional: set `FACTORY_MODEL_TRIAGE` or `FACTORY_EFFORT_TRIAGE` to override the triage default (Haiku at high effort, D-FW43). Leave them unset to use the default (D-FW41).
- Give the go-ahead for the R2 UAT; then set `FACTORY_PAUSED=1`, `FACTORY_MODEL=claude`, `FACTORY_PAUSED=0`, in that order, waiting for runs to finish between flips.
- Optional: add a `FACTORY_APP_CLIENT_ID` variable, so the token action can move from the deprecated `app-id` input to `client-id`. That needs a follow-up packet.

## Before R3 (live triage writes)

R2 is done (every case passed on 2026-12-21). The state stays `FACTORY_MODE=shadow`, `FACTORY_MODEL=claude`, `FACTORY_PAUSED=0` until the owner's R3 go-ahead (D-FW48).

- Nothing is needed before the wave 4 PR merges. Merging it turns nothing on.
- Optional, before the shadow command case (C2 in [r3-uat.md](r3-uat.md)): grant the App "Variables: read and write" (D-FW56). Without it, `/factory pause` and `/factory resume` reply that an owner sets `FACTORY_PAUSED` by hand.
- Veto any of the wave 4 owner items before the go-ahead. They are listed in the [ledger](../README.md#decisions) under D-FW46 to D-FW58: write collaborators can approve and pause, the title edit needs re-approval, approver-only context, the refusal of any permission denial, and the items carried to R4.
- Run the pre-flight in [r3-uat.md § 2](r3-uat.md#2-pre-flight-before-the-owner-flips-factory_modetriage): the wave 4 PR and the effort fix are merged, a shadow run shows `haiku/high` and the `factory context: kept` line, the App's permission page matches D-FW3, and the R2 test issues are closed or unlabelled.
- Give the go-ahead for the first live write. Then set `FACTORY_PAUSED=1`, then `FACTORY_MODE=triage`, check that nothing is queued, then `FACTORY_PAUSED=0`, waiting for runs to finish between flips.
- Lock every R3 test issue's conversation before the opt-in label goes on, and keep it locked until R3 exits.
- After the canary passes: set `FACTORY_TRIAGE_LABELS=1` so labels are posted (D-FW49).
- Rollback at any time: `FACTORY_MODE=shadow` (writes stop), `FACTORY_PAUSED=1` (nothing new starts) or `FACTORY_MODE=off`.

## Before R4

- Confirm or change the D-FW21 protected-paths list ([owner answers § D-FW21](owner-answers-2026-12-20.md#d-fw21-proposed-protected-paths-the-owner-confirms-at-r4)), and the R4-6 `factory-lab` Environment.
