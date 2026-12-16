# factory-replacement: resume card

> **Type:** Reference · **Audience:** The orchestrator resuming this campaign · **Updated:** 2026-12-16
> **Companions:** [ledger](README.md), [work packets](work-packets.md), [waves 2-5](packets-w2-w5.md), [recon](worknotes/recon.md)

**State (2026-12-16):** waves 1-3 done and shipped (FR-01..FR-18; wave reviews = ship). `factory-replacement/fr-main` tip d848178a1 (rollback SHA 9a02a36). Next: wave 4 (FR-19, FR-20, FR-21, FR-27 in parallel, then FR-22). Packet worktrees fr-01..fr-18 stay until close-out. Open owner call from the FR-18 review: the real GitHub client sends the token on any absolute-URL GET, and the guard allows all GETs. Ops cannot base a worktree on `fr-main`: create it with `mk-worktree.ps1` (origin/main base), then the coder runs `git merge --ff-only <fr-main tip>` first. `merge-noff.ps1` takes no message. 27 packets: W1 (6) done, W2 (6), W3 (6), W4 (5, FR-27 from the [FR-11 ruling](worknotes/FR-11.md)), W5 (3), close-out (1).

**Start here:**

1. Campaign-packet § 0: check that no peer runs this campaign. The SessionStart hook's "active campaign: event-factory" is stale; FR-02 marks it historical.
2. Now, in parallel: FR-01, FR-02, FR-03. Then FR-05 (after FR-01), then FR-04 (after FR-03 and FR-05) and FR-06 (after FR-05).
3. W2: FR-07 and FR-08 in parallel, then FR-09, then FR-10, FR-11 and FR-12 in parallel.
4. W3: FR-13, FR-14 in parallel; FR-15 then FR-16; FR-17 then FR-18 (FR-17 may start once FR-08 is on `fr-main`).
5. W4: FR-19, FR-20, FR-21, FR-27 in parallel, then FR-22. W5: FR-23, FR-24, then FR-25. Campaign review, then FR-26.
6. Each brief gives the donor's absolute path (`_donor\skid-patrol-2219`, sibling of the main checkout) and the attribution lines.

**Hazards:**

- No push, no PR, no GitHub settings, no secrets, no live workflows. Activation is owner-only.
- Never write a real login, token or IP. T7 rewrites donor logins by hash; FR-24 scans for them.
- Ported files change only through `factory/upstream/sync.mjs`; unrecorded edits fail the parity test.
- `factory/**`, `.github/**` LF; `docs/**` CRLF. No cargo; node runs directly.
- Windows-only donor failures (symlink, exec bit, shell shim) are skipped on win32 only, through a `HOST:` T5 entry (rule c3, [FR-14 ruling](worknotes/FR-14.md)). They first run on the campaign PR's Linux job.
- `cli.mjs` may exceed 700 lines on `fr-main` only between FR-15 and FR-16.
- Never `git worktree prune`; retire each packet worktree once merged into `fr-main`.

**Open decisions (BlockedDecision):** D-FR15 push and campaign PR; D-FR16 close #2351; D-FR17 licence/NOTICE text; D-FR18 App and bot login; D-FR19 opt-in label, approver roles, first live mode; D-FR20 `factory tests` required. Only D-FR15 and D-FR17 block shipping; none blocks coding.

**Next ledger update:** at the wave 4 boundary (the README status table still shows packets as Ready; refresh it then).
