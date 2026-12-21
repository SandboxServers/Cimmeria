# factory-wiring: resume card

> **Type:** Reference · **Audience:** The orchestrator resuming this campaign, the owner · **Updated:** 2026-12-21
> **Companions:** [ledger](README.md), [wave 4 packets](packets-r3.md) and [group 4C](packets-r3-commands.md), [R3 UAT](worknotes/r3-uat.md), [R3 results](worknotes/r3-results.md), [owner steps](worknotes/owner-steps.md), [R2 UAT](worknotes/r2-uat.md)

**State (2026-12-21):** waves 1 to 4 and the C12 fix (#2408) are on `main`. **R3: all cases and the five-issue soak passed; C11 never triggered. The owner has not yet said that R3 is closed, or whether new issues may be opted in.** Live settings: `FACTORY_MODE=triage`, `FACTORY_MODEL=claude`, `FACTORY_PAUSED=0`, `FACTORY_TRIAGE_LABELS=1`. Evidence: [R3 results](worknotes/r3-results.md).

**Next, in order:**

1. Ask the owner: is R3 closed, may new issues be opted in, and does #2402's failed first attempt count? Until then, add no `factory:opt-in` label.
2. W5-04 (admin-only resume, D-FW61) is not built ([packet](../factory-issue-templates/work-packets.md)).
3. Follow-ups ([list](worknotes/r3-results.md#open-follow-ups)): GitHub 5xx strands a claim; the footer offers `needs-spec`; a label re-add bypasses a live claim; D-FW58 items; the denial probe on CLI pin changes.
4. R4: not designed or built; the go or no-go is open. D-FW21 is decided.

**Owner veto items:** D-FW46 (write collaborators can pause; refusal replies; one global command group; skipped runs from bot notices); D-FW47 (the R3-3 amendment: claim token outside effects); D-FW50; D-FW52; D-FW53 (donor edits); D-FW54; D-FW55; D-FW57; D-FW58 (deferrals); D-FW63 (no repository settings in factory runs).

**Hazards:**

- `factory/**`, `.github/**` and `plugins/**` are LF; `docs/**` is CRLF. Never `git worktree prune` or `git stash`.
- Packets that share a file never run in parallel. The groups encode this, so keep them.
- No job holds the model token and an App token together. One Environment per job. Never `secrets: inherit`. No `authorization` outside `factory/lib/github.mjs`.
- Never write the bot login in a doc: point to the `FACTORY_BOT_LOGIN` line in `factory-admission.yml`.
- Agents never change a GitHub variable, label, secret, Environment or setting.
