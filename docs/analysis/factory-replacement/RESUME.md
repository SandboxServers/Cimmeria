# factory-replacement: resume card

> **Type:** Reference · **Audience:** The orchestrator resuming this campaign · **Updated:** 2026-12-16
> **Companions:** [ledger](README.md), [work packets](work-packets.md), [waves 2-4, 5c](packets-w2-w5.md), [wave 5a](packets-w5a.md), [wave 5b](packets-w5b.md), [review reconciliation](worknotes/astra-review.md)

**State (2026-12-16):** FR-01 to FR-21 and FR-27 integrated; `factory-replacement/fr-main` tip `b30552860` (rollback SHA 9a02a36). FR-22 at `fafa8adc1` (worktree `fr-22`) is under its ruling check. The independent review is folded in as 15 new packets (FR-28 to FR-42) and amended FR-23 to FR-26: 42 packets, W5a (6), W5b (6), W5c (6), close-out (1). Ops cannot base a worktree on `fr-main`: create it with `mk-worktree.ps1` (origin/main base); the coder's first command is `git merge --ff-only <fr-main tip>`. `merge-noff.ps1` takes no message.

**Start here:**

1. Campaign-packet § 0: check that no peer runs this campaign.
2. FR-22: when its ruling check returns `ship`, merge it as-is into `fr-main` and retire `fr-22`. Its rulings (6 writes, 8 L4 skips, route gate, D2) stay authoritative; D3 is superseded.
3. W5a: FR-28, FR-32, FR-38 in parallel (merge in that order); then FR-29; then FR-30; then FR-31. Wave review.
4. W5b: FR-37, FR-33, FR-41 in parallel; then FR-42 and FR-34 in parallel; then FR-36. Wave review.
5. W5c: FR-24 and FR-40 in parallel; then FR-23 and FR-35; then FR-25 and FR-39. Wave review.
6. Campaign review with the amended brief ([packets-w2-w5.md § Wave 5c](packets-w2-w5.md#wave-5c-rejection-cases-reference-scan-capabilities-skips-sign-off-docs-6-packets)), then FR-26.
7. Every W5 brief pastes the W5 rules 1-13 ([packets-w5a.md](packets-w5a.md#w5-rules-every-w5a-w5b-and-w5c-packet-the-packet-carries-these-claudemd-is-not-read)), the donor's absolute path (`_donor\skid-patrol-2219`), the `fr-main` tip and the attribution lines. FR-39 also gives a scratch directory for the Node zip.

**Hazards:**

- No push, no PR, no GitHub settings, no secrets, no live workflows. Activation is owner-only.
- Never write a real login, token or IP. T7 rewrites donor logins by hash; FR-24 scans for them.
- Ported files change only through `factory/upstream/sync.mjs`; unrecorded edits fail the parity test.
- Goldens change only where a packet names the diff (FR-28, FR-29, FR-33); any other diff is `blocked`.
- `factory/**`, `.github/**` LF; `docs/**` CRLF. No cargo; node runs directly; Python through the lane.
- `HOST:` skips are win32-only; they first run in the `factory` job of `ci` on Linux.
- Never `git worktree prune`; retire each packet worktree once merged into `fr-main`.

**Open decisions (BlockedDecision):** D-FR15 push and campaign PR; D-FR16 close #2351; D-FR18 App and bot login; D-FR19 opt-in label, approver roles, first live mode; D-FR21 queue trust; D-FR22 origins; D-FR23 required-check design; D-FR24 licence basis; D-FR25 vocabulary and lifecycle; D-FR26 pause source and handoff identity; D-FR27 path policy. D-FR15 and D-FR24 block shipping; none blocks coding. D-FR17 and D-FR20 are superseded.

**Next ledger update:** at the W5a boundary.
