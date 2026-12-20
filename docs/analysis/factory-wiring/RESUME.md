# factory-wiring: resume card

> **Type:** Reference · **Audience:** The orchestrator resuming this campaign, the owner · **Updated:** 2026-12-20
> **Companions:** [ledger](README.md), [packets](packets.md#wave-3-pre-r2-paid-shadow-prep), [R2 readiness](worknotes/r2-readiness.md), [R1.5 expected](worknotes/r15-expected.md), [owner steps](worknotes/owner-steps.md)

**State (2026-12-20):** waves 1 and 2 merged (#2358, #2359), FW-AK1 merged (#2361). R1.5 is closed on four passing cases; unauthorized-approval and bot-loop are deferred ([close-out](README.md#r15-close-out)). Live settings, owner-set: `FACTORY_MODE=shadow`, `FACTORY_MODEL=fake`, `FACTORY_PAUSED=0`; wave 3 changes no variable. The owner answered D-FW15 (120 turns, 120 minutes), D-FW16 (token as is) and D-FW27 (flag kept, no tool lock, D-FW30).

**Wave 3 (pre-R2, inert), integration branch `factory-wiring/fw-w3`, worktree `fw-w3`, one PR:**

| Packet | Scope | Agent | Starts |
|---|---|---|---|
| W3-01 | pass the model token by name; secret declared required | packet-coder | now |
| W3-02 | triage-only `plugins/cimmeria-factory` plugin | packet-coder | now |
| W3-03 | `factory/cimmeria/paid-cap.mjs` and its tests | packet-coder | now |
| W3-05 | r15-expected wording, owner steps before R2 | packet-coder | now |
| W3-04 | cap step, markers, `actions: read`, 120/120 | packet-coder | after W3-01, W3-03 on fw-w3 |
| W3-06 | factory.md, activation matrix, `worknotes/r2-uat.md` | documentation-writer | after W3-01..05 on fw-w3 |

**Next, in order:**

1. `ops` commits this ledger (README, packets, RESUME, `worknotes/r2-readiness.md`) on fw-w3, then creates worktrees `w3-01`, `w3-02`, `w3-03`, `w3-05` from the fw-w3 tip.
2. Dispatch those four in one message; review each; merge into fw-w3 with `merge-noff.ps1` in the order W3-01, W3-02, W3-03, W3-05.
3. Worktree `w3-04` from the new tip; then `w3-06`; merge W3-04, then W3-06.
4. Wave review on fw-w3; `ops` opens the one PR when the user asks; retire with `rm-worktree.ps1 --merged-into <PR>`.
5. After merge: the owner runs the pre-flight and the UAT in `worknotes/r2-uat.md`.

**Owner items open:** veto window on 2 paid runs per issue per UTC day and 20 per UTC day, and on D-FW32 to D-FW36; the R2 go-ahead; locking each R2 issue's conversation; D-FW21 (R4).

**Hazards:**

- `factory/**`, `.github/**` and `plugins/**` are LF; `docs/**` is CRLF in the checkout: never renormalize. Never `git worktree prune`, never `git stash`.
- `workflow-guards.test.mjs` counts exactly 30 `cimmeria-` runs-on lines; factory workflows use literal `ubuntu-latest`.
- Job `if:` text stays in the `evalExpr` subset; no step-level `if:` (exactly two `if:` lines in factory-inference.yml). No file named `factory.yml`.
- `factory-admission.yml` non-comment text never contains `write`. No `run:` line contains `${{`.
- `wiring-scripts.test.mjs` needs `paid-cap.mjs` to exist before W3-04 wires it. Never `secrets: inherit`.
- Never write "`main` only", "hosted only" or "dedicated runner class".
