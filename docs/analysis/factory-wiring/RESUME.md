# factory-wiring: resume card

> **Type:** Reference · **Audience:** The orchestrator resuming this campaign, the owner · **Updated:** 2026-12-20
> **Companions:** [ledger](README.md), [packets](packets.md), [wave 1 ruling](worknotes/ruling-wave1-review.md), [flag ruling](worknotes/ruling-runargs-permissions.md), [status comments](worknotes/status-comments.md), [owner answers](worknotes/owner-answers-2026-12-20.md), [owner steps](worknotes/owner-steps.md)

**State (2026-12-20):** the wave 2 PR is through its final review passes on `factory-wiring/fw-w2` (worktree `fw-w2`, tip `2602648c2`). Merged there: FW-08..FW-11 and SC-01a, SC-01b, SC-02a, SC-02b. Nothing from fw-w2 is pushed. The owner kept `--dangerously-skip-permissions` (D-FW27); FW-14 is not built. The factory is off: `FACTORY_PAUSED=1`, `FACTORY_MODE=off`, no `FACTORY_MODEL`.

**Next, in order:**

1. Apply any open final wave review fix notes with a fresh packet-coder in fw-w2, then re-check; stop when the review says ship.
2. `ops` pushes fw-w2 and opens the wave 2 PR only when the user asks.
3. FW-12 only after the user says go (D-FW18). The owner does the variable flips.

**Owner decisions open:** D-SC1 (commands), D-SC2 (pause comments), D-FW27 (reconfirm the kept flag at R2). The owner may also veto D-SC6's admission preview and D-SC7.

**Still blocked on the owner (none blocks wave 2):** D-FW15 budget numbers and D-FW16 setup-token revocation (both block R2); D-FW18 FW-12 go-ahead; D-FW21 protected-paths list (blocks R4).

**Hazards:**

- `factory/**` and `.github/**` are LF; `docs/**` is CRLF in the checkout and LF in the index: never renormalize. Never `git worktree prune`, never `git stash`.
- `workflow-guards.test.mjs` counts exactly 30 `cimmeria-` runs-on lines: factory workflows use literal `ubuntu-latest`.
- Job `if:` text stays in the `evalExpr` subset; no step-level `if:`. Do not name a file `factory.yml`.
- `factory-admission.yml` non-comment text must not contain `write` (a wiring test), so no step name may use it.
- Never write "`main` only", "hosted only" or "dedicated runner class". Credential is `CLAUDE_CODE_OAUTH_TOKEN`.
