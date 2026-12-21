# CI review: resume card

Ledger: [README.md](README.md) (section Campaign ledger). Queue speedups: [queue-latency.md](queue-latency.md) (findings) and [queue-speedups-packets.md](queue-speedups-packets.md) (packets CI-23 to CI-31).

## State (2026-12-21)

- Current wave: 0. CI-23 (ledger commit) and CI-24 (wave enqueue process, D-CI4 and D-CI-V) are in flight, one PR each, both cut from `origin/main`.
- Waves 1 to 3 of the original campaign are merged (wave 3 landed as #2349 on 2026-12-14, per queue-latency.md).
- Owner approved on 2026-12-21: D-CI-T, D-CI-U, D-CI9, D-CI4 and D-CI8. Not approved: D-CI7 and D-CI3. D-CI-V is accepted (the owner may veto).
- Wave 1 packets: CI-25, CI-26, CI-27, CI-28, CI-29, CI-30. Wave 2: CI-31 (BlockedDependency).

## Next action

Dispatch wave 1 after wave 0 merges (CI-23 first, then CI-24). Queue all six wave 1 PRs in one message once the wave review returns `ship`. Merge order: CI-25, CI-29, CI-28, CI-26, CI-27, CI-30.

## Open item

- D-CI8a (Open; BlockedDecision only if CI-31 finds it necessary): the hakari regen commit is pushed with `GITHUB_TOKEN`, which starts no workflow. CI-30 dispatches `test.yml` on the branch. If GitHub does not count that run's `ci gate` toward the PR's required check, the alternatives need a deploy key or an app token, which is an owner call.

## Rules that never change

- Green CI stays mandatory. `ci gate` stays the one required check and fails closed. No `continue-on-error`, no masking `|| true`, no always-green check.
- No settings changes: no ruleset, repo setting, variable, label or secret writes. The admin bypass on ruleset 24891672 stays (D-CI7).
- `docs/**` is CRLF; `.github/**` and new `.py` files are LF. `test.yml` stays under 700 lines.
- PowerShell only on win32; no cargo outside the lane. Never `git worktree prune`. No push without the owner.
- One PR per packet; each packet edits only the lines its section names.
