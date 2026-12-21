# factory-wiring: resume card

> **Type:** Reference · **Audience:** The orchestrator resuming this campaign, the owner · **Updated:** 2026-12-21
> **Companions:** [ledger](README.md), [wave 4 packets](packets-r3.md) and [group 4C](packets-r3-commands.md), [R3 UAT](worknotes/r3-uat.md), [owner steps](worknotes/owner-steps.md), [R2 UAT](worknotes/r2-uat.md)

**State (2026-12-21):** waves 1 to 3 merged (#2358, #2359, #2371); R2 (paid shadow) passed. Live settings, owner-set: `FACTORY_MODE=shadow`, `FACTORY_MODEL=claude`, `FACTORY_PAUSED=0`. The effort fix merged (#2378). Wave 4 (R3, live triage writes, W4-01 to W4-14) is merged on fw-r3 in groups 4A, 4B and 4C and ships dark: no write happens until the owner sets `FACTORY_MODE=triage` (D-FW48). D-SC2 is decided as option A (the `/factory pause` and `/factory resume` commands, D-FW46).

**Next, in order:**

1. Groups 4A, 4B and 4C are merged on fw-r3 (merge order in [packets-r3.md](packets-r3.md)); the wave and campaign reviews passed (wave 4 review pass 2 `ship`) and `origin/main` is merged in.
2. Ship ONE PR from `fw-r3` when the user asks (`ship.ps1 pr -C <fw-r3>`); retire the packet worktrees and `fw-r3` with `rm-worktree.ps1 --merged-into <PR>`.
3. After merge: the owner runs [r3-uat.md](worknotes/r3-uat.md) § 2 and the shadow cases, then gives or withholds the R3 go-ahead.

**Open owner decisions (BlockedDecision):**

- the go-ahead for the first live write: `FACTORY_PAUSED=1`, then `FACTORY_MODE=triage`, then `FACTORY_PAUSED=0` (D-FW48);
- granting the App "Variables: read and write" (D-FW56; the token key `permission-actions-variables` is verified, finding 26);
- `FACTORY_TRIAGE_LABELS=1` after the canary (D-FW49).

**Owner veto items:** D-FW46 (write collaborators can pause; refusal replies; one global command group; skipped runs from bot notices); D-FW47 (the R3-3 amendment: claim token outside effects); D-FW50; D-FW52; D-FW53 (donor edits); D-FW54; D-FW55; D-FW57; D-FW58 (deferrals); D-FW63 (no repository settings in factory runs).

**Hazards:**

- `factory/**`, `.github/**` and `plugins/**` are LF; `docs/**` is CRLF. Never `git worktree prune` or `git stash`.
- Packets that share a file never run in parallel. The groups encode this, so keep them.
- No job holds the model token and an App token together. One Environment per job. Never `secrets: inherit`. No `authorization` outside `factory/lib/github.mjs`.
- Never write the bot login in a doc: point to the `FACTORY_BOT_LOGIN` line in `factory-admission.yml`.
- Agents never change a GitHub variable, label, secret, Environment or setting.
