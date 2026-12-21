# factory-wiring: resume card

> **Type:** Reference · **Audience:** The orchestrator resuming this campaign, the owner · **Updated:** 2026-12-20
> **Companions:** [ledger](README.md), [packets](packets.md#wave-3-pre-r2-paid-shadow-prep), [stage models](worknotes/stage-models.md), [R2 readiness](worknotes/r2-readiness.md), [owner steps](worknotes/owner-steps.md)

**State (2026-12-20):** waves 1 and 2 merged (#2358, #2359), FW-AK1 merged (#2361), R1.5 closed. Live settings, owner-set: `FACTORY_MODE=shadow`, `FACTORY_MODEL=fake`, `FACTORY_PAUSED=0`; wave 3 changes no variable. W3-01 to W3-09 are merged on fw-w3 (last packet merge `010d6a0d1`, review fixes on top); the wave review and the one PR are next. The owner then removed the paid-run caps and asked for per-stage Claude models, never Fable (D-FW38 to D-FW45).

**Next, in order:**

1. Wave review on fw-w3; `ops` opens the one PR when the user asks; retire with `rm-worktree.ps1 --merged-into <PR>`.
2. After merge: the owner runs the pre-flight (with the D-FW45 CLI flag check) and `worknotes/r2-uat.md`.

**Owner veto items:** D-FW39 (no spend ceiling beyond 120 turns, 120 minutes, attempt 1, one at a time per issue); D-FW40 (one-at-a-time narrowed to the work item at R4); D-FW43 (triage effort high, Opus dropped, cpp-implementer and nit-sweeper on Sonnet, non-Claude donor stages mapped to Sonnet); D-FW32 to D-FW36; the R2 go-ahead; D-FW21 (R4).

**Hazards:**

- `factory/**`, `.github/**` and `plugins/**` are LF; `docs/**` is CRLF: never renormalize. Never `git worktree prune`, never `git stash`.
- W3-07 and W3-09 both edit `factory-inference.yml` and `wiring-inference.test.mjs`: never run them in parallel.
- No step-level `if:` (exactly two `if:` lines in factory-inference.yml); no `run:` line contains `${{`; never `secrets: inherit`.
- `FACTORY_MODEL` (fake or claude) is not a stage variable; stage variables always carry `_<ROLE>`. Donor files stay unedited (rule 7).
- Never write "`main` only", "hosted only" or "dedicated runner class".
