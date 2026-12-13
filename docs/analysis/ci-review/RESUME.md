# CI review: resume card

Ledger: [README.md](README.md) (§ Campaign ledger). Packets: [work-packets.md](work-packets.md).

## State (2026-12-12)

- CI-01 (#2333), CI-02 (#2337), CI-03 (#2332) and CI-04 (#2336) are merged to main.
- D-CI1 is applied: ruleset 24891672 grouping is `ALLGREEN` (an admin changed it; the previous state was saved).
- CI-10 (this docs PR) records both; it needs green CI and a merge.
- Not measured yet: the timing effect of CI-01 to CI-04. No queue-run numbers are in the ledger.

## Next action

1. Merge the CI-10 PR with `ship.ps1 merge <PR> --retire ci-10`.
2. Record the evidence in the ledger from `ops` CI reads: CI-01 log line `compare/main...`; CI-03 live test count (about 3,100); CI-04 live build step under 30 s; CI-02 next registry-only run under 3 min.
3. Wave 2 waits on the owner decisions below.

## Rules that never change

- Green CI stays mandatory; no packet touches `gate`, `nightly-report`, `continue-on-error` or the fmt/clippy/build-and-test `if:` conditions.
- `test.yml` stays under 700 lines.
- One PR per packet; no stacking.

## Open owner decisions (wave 2)

- D-CI2 self-hosted return (CI-05), D-CI3 larger runners or split (CI-06), D-CI4 wave enqueue (CI-07), D-CI5 investigation-test waits (CI-08). All BlockedDecision.
