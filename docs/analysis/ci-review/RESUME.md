# CI review: resume card

Ledger: [README.md](README.md) (§ Campaign ledger, §6 parallel gating jobs, §7 parked). Packets: [work-packets.md](work-packets.md) § Wave 3.

## State (2026-12-13)

- Merged: CI-01 (#2333), CI-02 (#2337), CI-03 (#2332), CI-04 (#2336), CI-10 (#2339), CI-11 (#2346). D-CI1 is applied (`ALLGREEN`).
- Owner rulings: D-CI5 = parallel gating jobs (ruled nightly only first, reversed the same day). D-CI2 = stay on hosted runners.
- Design (README §6.5): the 24 listed slow live-DB tests run in a new `live-db-slow` job and the 3 lab-chaos steps in a new `lab-chaos` job. Both start with `build-and-test` and gate through `ci gate`; every test still runs on every code merge. Target: about 9 to 10 min per code queue run (limit 11).
- Wave 3: CI-12, CI-13, CI-15, CI-14, CI-16, one integration PR; then CI-22 (own PR) records per-job timings. Nightly-only packets CI-18 to CI-21 are parked (README §7). Nothing dispatched yet.
- The ledger on `origin/main` is the wave 1 version; these three files are newer, untracked copies in the main checkout.

## Next action

1. Campaign-packet § 0: check that no peer coordinator runs this campaign.
2. `ops` cuts `ci-review/wave3` from a fresh `origin/main` and makes a worktree on it. Copy the 3 ledger files in; `ops` commits them with explicit paths. Copy them again before the PR.
3. Stage 3A, in parallel: CI-12 and CI-13 (worktrees `ci-12`, `ci-13`, from `wave3`).
4. Stage 3B: CI-15 (after CI-12 is in `wave3`). Stage 3C: CI-14 (after CI-13 and CI-15). Stage 3D: CI-16 (after CI-14).
5. Merge into `wave3` in this order, each with `merge-noff.ps1`: CI-12, CI-13, CI-15, CI-14, CI-16. Each packet's review loop starts when its coder returns.
6. Wave loop: one `packet-reviewer` over the `wave3` diff. Then one PR labelled `full-ci` and `coverage`; `ship merge` on green CI; retire the packet worktrees with `--merged-into <PR>`.
7. After at least 5 code queue runs: CI-22 (worktree `ci-22` from `origin/main`). A `missed` verdict goes back to the architect.
8. Then CI-09 (docs close-out, status-doc lines once).
9. Still owed from wave 1: the CI-01 log line `compare/main...`, and a registry-only run under 3 min.

## Rules that never change

- Green CI stays mandatory. `ci gate` stays the one required check and fails closed. `needs:` changes only by adding `lab-chaos` and `live-db-slow`. No `continue-on-error` in `test.yml`.
- Only `build-and-test` saves the `build` cache; the new jobs restore it with `save-if: false` (D-CI-R).
- `test.yml` stays under 700 lines. Workflows and `tools/**` are LF; docs are CRLF. PowerShell only; no cargo outside the lane. Never `git worktree prune`.

## Open owner decisions

- D-CI4 (BlockedDecision): wave enqueue as standard merge practice (CI-07). Until ruled, merge one PR at a time.
- Parked: D-CI3 (larger runners, CI-06) until CI-22 reports. D-CI6 is moot (nightly plan parked). CI-08 is the NPC campaign's call.
