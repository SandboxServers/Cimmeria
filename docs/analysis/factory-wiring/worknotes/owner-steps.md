# factory-wiring: owner steps

> **Type:** How-to · **Audience:** The owner, the orchestrator · **Updated:** 2026-12-20
> **Companions:** [ledger](../README.md), [packets](../packets.md)

Packets never change a GitHub setting, variable, label, secret or Environment. The owner does these steps. The orchestrator asks for each one when its packet is next.

## Before the wave 1 PR merges

- Nothing is required. Optional (D-FW2): a review rule on `.github/workflows`.

## Before FW-12 (the live R1.5 run), only with the user's go-ahead (D-FW18)

1. Create the label `factory:opt-in` if it does not exist.
2. Create the repository variable `FACTORY_MODEL` = `fake`.
3. Confirm that the App's bot login is `cimmeria-factory[bot]` (D-FW14). FW-12 also reads the token action's `app-slug` output.
4. During the UAT window only: set `FACTORY_MODE` = `shadow` and `FACTORY_PAUSED` = `0`.
5. Open the test issues that FW-12 lists, as an admin, and add the label to the issues that need it.
6. For the "missing variable" case, delete `FACTORY_PAUSED`, open one more issue, then recreate the variable as `1`.
7. Restore the variables: `FACTORY_MODE` = `off`, `FACTORY_PAUSED` = `1`, and delete `FACTORY_MODEL`.

## Before R2 (paid shadow)

- Answer D-FW15 (turn and rate budgets; folds into RA-4 and D-FR35), D-FW16 (setup-token revocation check), RA-1 and RA-3 (self-hosted inference placement).
- Revoke and reissue `CLAUDE_CODE_OAUTH_TOKEN` once, and check that the old token is refused (D-FW16).
- Optional: add a `FACTORY_APP_CLIENT_ID` variable, so the token action can move from the deprecated `app-id` input to `client-id`. That needs a follow-up packet.

## Before R3 and R4

- D-FW20 (approver roles versus "anyone with write access"), RA-2 (MCP per role), RA-5 (pilot scope), and the R4-6 `factory-lab` Environment.
