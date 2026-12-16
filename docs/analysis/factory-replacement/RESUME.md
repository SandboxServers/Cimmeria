# factory-replacement: resume card

> **Type:** Reference · **Audience:** The orchestrator resuming this campaign · **Updated:** 2026-12-16
> **Companions:** [ledger](README.md), [work packets](work-packets.md), [waves 2-4, 5c, 5d](packets-w2-w5.md), [wave 5a](packets-w5a.md), [wave 5b and review-2 passes](packets-w5b.md), [first review](worknotes/astra-review.md), [second review ruling](worknotes/astra-review-2.md)

**State (2026-12-16):** W1 to W5b integrated except FR-36; `factory-replacement/fr-main` tip `164d0b5f7` (rollback SHA 9a02a36). FR-36 is `7a117996d` on its branch, under review. The second independent review (read at `358ba01cd`; source and probes not supplied) is folded in as reopened passes FR-38.2, FR-33.2, FR-34.2, FR-41.2, FR-33.3, FR-33.4, FR-33.5 with contracts C18 to C20; no new packet. Suite at `164d0b5f7` on Node 22.23.2: 1,576 tests, 1,483 pass, 92 skip, 0 fail, 1 todo (P7). Ops bases worktrees with `mk-worktree.ps1`; the coder's first command is `git merge --ff-only <fr-main tip>`.

**Start here:**

1. Campaign-packet § 0: check that no peer runs this campaign.
2. FR-36: send [worknotes/FR-36.md](worknotes/FR-36.md) to a packet-coder as a fix pass on the FR-36 branch, then the review; merge; W5b wave review. If FR-36 already merged, the addendum is step 0 of FR-34.2.
3. W5c: FR-38.2 and FR-40 in parallel (merge in that order); then FR-33.2; then FR-34.2; then FR-41.2; then FR-33.3. Wave review.
4. W5d: FR-33.4; then FR-33.5; then FR-24, FR-23, FR-35 in parallel (merge in that order); then FR-25. Wave review.
5. FR-39 on the reviewed tip; campaign review with the [amended brief](packets-w2-w5.md#wave-5c-and-5d-review-2-passes-rejection-cases-reference-scan-capabilities-skips-docs-12-packets) (item 3 checks every review-2 row's tests and revert proofs); FR-26. Re-run FR-39 if the review's fixes change code.
6. Every brief pastes the W5 rules 1-13 ([packets-w5a.md](packets-w5a.md#w5-rules-every-w5a-w5b-and-w5c-packet-the-packet-carries-these-claudemd-is-not-read)); review-2 passes also paste the four review-2 rules and their contract (C18, C19 or C20) from [packets-w5b.md](packets-w5b.md#review-2-passes-w5c-and-w5d). Give the donor's absolute path (`_donor\skid-patrol-2219`), the `fr-main` tip and the attribution lines.
7. If Astra's probe files arrive, a packet-reviewer runs them against the tip as a cross-check; our named tests stay the acceptance.

**Hazards:**

- No push, no PR, no GitHub settings, no secrets, no live workflows. Activation is owner-only.
- Never write a real login, token or IP. T7 rewrites donor logins by hash; FR-24 scans for them.
- Ported files change only through `factory/upstream/sync.mjs`; unrecorded edits fail the parity test. FR-40, FR-33.2, FR-41.2, FR-33.3 and FR-33.5 all record L4 hashes in `FR-15.json`: keep them serial.
- Goldens change only where a packet names the diff; any other diff is `blocked`.
- A pass over its request budget returns `blocked` with counts; never drop a safeguard to fit.
- `factory/**`, `.github/**` LF; `docs/**` CRLF. No cargo; node runs directly; Python through the lane.
- Never `git worktree prune`; retire each packet worktree once merged into `fr-main`.

**Open decisions (BlockedDecision):** D-FR15 push and campaign PR; D-FR16 close #2351; D-FR18 App and bot login; D-FR19 opt-in label, approver roles, first live mode; D-FR21 queue trust; D-FR22 origins; D-FR23 required-check design; D-FR24 licence basis; D-FR25 vocabulary and lifecycle; D-FR26 pause source; D-FR27 path policy; D-FR28 reapproval policy; D-FR29 API budgets and claim TTL. D-FR15 and D-FR24 block shipping; none blocks coding.

**Next ledger update:** at the W5b boundary (after FR-36).
