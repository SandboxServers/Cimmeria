# factory-wiring: resume card

> **Type:** Reference · **Audience:** The orchestrator resuming this campaign, the owner · **Updated:** 2026-12-20
> **Companions:** [ledger](README.md), [packets](packets.md), [wave 1 ruling](worknotes/ruling-wave1-review.md), [flag ruling](worknotes/ruling-runargs-permissions.md), [status comments](worknotes/status-comments.md), [owner answers](worknotes/owner-answers-2026-12-20.md), [owner steps](worknotes/owner-steps.md)

**State (2026-12-20):** the wave 2 PR is in progress on `factory-wiring/fw-w2` (worktree `fw-w2`). Merged there: FW-08..FW-11, SC-01a and SC-01b. In flight: SC-02b (fix pass done, review pass 2). Nothing from fw-w2 is pushed. The owner kept `--dangerously-skip-permissions` (D-FW27); FW-14 is not built. The factory is off: `FACTORY_PAUSED=1`, `FACTORY_MODE=off`, no `FACTORY_MODEL`.

**Next, in order:**

1. SC-02a: worktree `sc-02a` from the fw-w2 tip, with the wiring-scripts test (D-SC8). Merge it into fw-w2 (no-ff).
2. Merge SC-02b last, once its review says `ship` and `status-preview.mjs` is on fw-w2 (`Test-Path` gate).
3. Final wave review: one fresh packet-reviewer over the full fw-w2 tip; it confirms the scripts-exist test covers `status-preview.mjs`.
4. Fix notes, if any, go to a fresh packet-coder in fw-w2; then re-check.
5. `ops` pushes fw-w2 and opens the wave 2 PR only when the user asks.
6. FW-12 only after the user says go (D-FW18). The owner does the variable flips.

**Owner decisions open:** D-SC1 (commands), D-SC2 (pause comments), D-FW27 (reconfirm the kept flag at R2). The owner may also veto D-SC6's admission preview and D-SC7.

**Still blocked on the owner (none blocks wave 2):** D-FW15 budget numbers and D-FW16 setup-token revocation (both block R2); D-FW18 FW-12 go-ahead; D-FW21 protected-paths list (blocks R4).

**Hazards:**

- `factory/**` and `.github/**` are LF; `docs/**` is CRLF in the checkout and LF in the index: never renormalize. Never `git worktree prune`, never `git stash`.
- `workflow-guards.test.mjs` counts exactly 30 `cimmeria-` runs-on lines: factory workflows use literal `ubuntu-latest`.
- Job `if:` text stays in the `evalExpr` subset; no step-level `if:`. Do not name a file `factory.yml`.
- `factory-admission.yml` non-comment text must not contain `write` (a wiring test), so no step name may use it.
- Never write "`main` only", "hosted only" or "dedicated runner class". Credential is `CLAUDE_CODE_OAUTH_TOKEN`.
