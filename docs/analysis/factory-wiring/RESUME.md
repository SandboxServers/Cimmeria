# factory-wiring: resume card

> **Type:** Reference · **Audience:** The orchestrator resuming this campaign, the owner · **Updated:** 2026-12-20
> **Companions:** [ledger](README.md), [packets](packets.md#wave-3-pre-r2-paid-shadow-prep), [stage models](worknotes/stage-models.md), [R2 readiness](worknotes/r2-readiness.md), [owner steps](worknotes/owner-steps.md)

**State (2026-12-20):** waves 1 and 2 merged (#2358, #2359), FW-AK1 merged (#2361), R1.5 closed. Live settings, owner-set: `FACTORY_MODE=shadow`, `FACTORY_MODEL=fake`, `FACTORY_PAUSED=0`; wave 3 changes no variable. W3-01 to W3-05 are merged on fw-w3 (tip `a6582e993`). The owner then removed the paid-run caps and asked for per-stage Claude models, never Fable (D-FW38 to D-FW45).

**Wave 3 remainder, integration branch `factory-wiring/fw-w3`, worktree `fw-w3`, one PR:**

| Packet | Scope | Agent | Starts |
|---|---|---|---|
| W3-07 | drop the caps and markers, keep attempt 1 (`paid-run.mjs`) | packet-coder | now |
| W3-08 | `stage-models.mjs`, start-up check, `run` defaults | packet-coder | now |
| W3-09 | triage stage variables in both run steps, plugin effort high | packet-coder | after W3-07, W3-08 on fw-w3 |
| W3-06 | factory.md, matrix, owner steps, `worknotes/r2-uat.md` | documentation-writer | after W3-09 on fw-w3 |

**Next, in order:**

1. `ops` commits this ledger update on fw-w3 (README, packets, RESUME, `worknotes/stage-models.md`), then creates `w3-07` and `w3-08` from the fw-w3 tip.
2. Dispatch W3-07 and W3-08 in one message; review each; merge W3-07, then W3-08, with `merge-noff.ps1`.
3. Worktree `w3-09` from the new tip; review; merge. Then `ops` rebases the unused `w3-06` onto the recorded tip; dispatch W3-06; review; merge.
4. Wave review on fw-w3; `ops` opens the one PR when the user asks; retire with `rm-worktree.ps1 --merged-into <PR>`.
5. After merge: the owner runs the pre-flight (with the D-FW45 CLI flag check) and `worknotes/r2-uat.md`.

**Owner veto items:** D-FW39 (no spend ceiling beyond 120 turns, 120 minutes, attempt 1, one at a time per issue); D-FW40 (one-at-a-time narrowed to the work item at R4); D-FW43 (triage effort high, Opus dropped, cpp-implementer and nit-sweeper on Sonnet, non-Claude donor stages mapped to Sonnet); D-FW32 to D-FW36; the R2 go-ahead; D-FW21 (R4).

**Hazards:**

- `factory/**`, `.github/**` and `plugins/**` are LF; `docs/**` is CRLF: never renormalize. Never `git worktree prune`, never `git stash`.
- W3-07 and W3-09 both edit `factory-inference.yml` and `wiring-inference.test.mjs`: never run them in parallel.
- No step-level `if:` (exactly two `if:` lines in factory-inference.yml); no `run:` line contains `${{`; never `secrets: inherit`.
- `FACTORY_MODEL` (fake or claude) is not a stage variable; stage variables always carry `_<ROLE>`. Donor files stay unedited (rule 7).
- Never write "`main` only", "hosted only" or "dedicated runner class".
