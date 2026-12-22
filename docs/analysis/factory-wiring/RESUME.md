# factory-wiring: resume card

> **Type:** Reference · **Audience:** The orchestrator resuming this campaign, the owner · **Updated:** 2026-12-21
> **Companions:** [ledger](README.md), [wave 4 packets](packets-r3.md) and [group 4C](packets-r3-commands.md), [R3 follow-up packets](packets-r3-followups.md), [R3 UAT](worknotes/r3-uat.md), [R3 results](worknotes/r3-results.md), [owner steps](worknotes/owner-steps.md), [R2 UAT](worknotes/r2-uat.md)

**State (2026-12-21):** waves 1 to 4 and the C12 fix (#2408) are on `main`. **R3 is closed by the owner, and new issues may be opted in (D-FW65).** All cases and the five-issue soak passed; C11 never triggered. Live settings: `FACTORY_MODE=triage`, `FACTORY_MODEL=claude`, `FACTORY_PAUSED=0`, `FACTORY_TRIAGE_LABELS=1`. Evidence: [R3 results](worknotes/r3-results.md).

**Next, in order:**

1. R3 follow-ups ([packets](packets-r3-followups.md)), none built: R3F-01, 02, 03, 05 one at a time on `factory-wiring/r3-followups`, wave review, one PR. Then R3F-04 alone, once IT-13b is on `main`. Until R3F-03 merges, an issue left silent by a GitHub 5xx is recovered by removing and re-adding `factory:opt-in`.
2. W5-04 (admin-only resume, D-FW61) is not built ([packet](../factory-issue-templates/work-packets.md)).
3. Other follow-ups ([list](worknotes/r3-results.md#open-follow-ups)): D-FW58 items; the denial probe on CLI pin changes.
4. R4: not designed or built; the go or no-go is open. D-FW21 is decided.

**Owner veto items:** D-FW46 (write collaborators can pause; refusal replies; one global command group; skipped runs from bot notices); D-FW47 (the R3-3 amendment: claim token outside effects); D-FW50; D-FW52; D-FW53 (donor edits); D-FW54; D-FW55; D-FW57; D-FW58 (deferrals); D-FW63 (no repository settings in factory runs); D-FW66 to D-FW69 (footer wording, read retry, stop note, label re-add stays). **Open owner call:** a job that comments when a run dies before `apply` (reverses part of D-SC7).

**Hazards:**

- `factory/**`, `.github/**` and `plugins/**` are LF; `docs/**` is CRLF. Never `git worktree prune` or `git stash`.
- Packets that share a file never run in parallel. The groups encode this, so keep them. The template campaign edits some R3F files ([overlap](packets-r3-followups.md#overlap-with-the-issue-template-campaign)): tell that session before IT-14b.
- No job holds the model token and an App token together. One Environment per job. Never `secrets: inherit`. No `authorization` outside `factory/lib/github.mjs`.
- Never write the bot login in a doc: point to the `FACTORY_BOT_LOGIN` line in `factory-admission.yml`.
- Agents never change a GitHub variable, label, secret, Environment or setting.
