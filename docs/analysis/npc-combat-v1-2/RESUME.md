# npc-combat-v1-2 resume card

Ledger: [README.md](README.md). Packets: [work-packets.md](work-packets.md) (R1-R12, contract C1-C8, waves 1-2) and [work-packets-w3-w7.md](work-packets-w3-w7.md) (NY-20 outcome, § Packet rules P1-P13, waves 3-7). Gate ruling: [worknotes/NY-20.md](worknotes/NY-20.md).

## State (2026-11-28, after gate NY-20)

- Waves 1-2 integrated (NY-01..NY-11) at `3977808df` on `npc-combat-v1-1/integration-nx-nr` (worktree `npc-combat-all`). NY-10 is partial: every presentation row NOT VERIFIED, redone at NY-50.
- NY-20 Done: cancelled NY-21, NY-22, NY-23, NY-24, NY-32, NY-33, NY-36; split NY-22 into NY-22a and NY-24 into NY-24a/NY-24b. All wave 3-4 packets are Haiku packet-coder packets.
- **Current wave: 3** (Ready): NY-24a, NY-25, NY-34, NY-22a, NY-26. Disjoint files, all parallel.
- Wave 4 (BlockedDependency): NY-24b and NY-35 in parallel once NY-22a, NY-24a (and for NY-35, NY-26) are integrated; then NY-31 after NY-24b.

## In flight

- None from NY.

## Next action

1. `ops`: one worktree per wave 3 packet, branched at the integration head (D-NY7): `ny-24a`, `ny-25`, `ny-34`, `ny-22a`, `ny-26`, branches as each packet section names.
2. Dispatch the five packet-coders in one message; report path `<wt>\.claude\reports\npc-combat-v1-2\<packet>-coder.md`.
3. Packet review loop per packet as each returns; then `ops` merges with `merge-noff.ps1` in order NY-24a, NY-25, NY-34, NY-22a, NY-26.
4. Wave 3 review on `npc-combat-all`; fix notes to one fresh packet-coder there.
5. Wave 4: NY-24b and NY-35, then NY-31; merge order NY-24b, NY-35, NY-31; wave review.
6. Wave 5 (NY-40, NY-41) needs NX-16 and NR-15 merged too.
7. NY-50/51 are lab runs: ask "may I use the lab now?" first (D-NY11).

## Open owner decisions

- D-NY8 who signs off sound and on-screen sync -> NY-52 (BlockedDecision).
- Decided 2026-11-28: D-NY3 (hold the ranged band), D-NY4 (presentation table), D-NY5 (UNRESOLVED, no invented names), V2 D-NR13 (the Beacon attacks; noted in the V2 ledger).

## Gates and rules

- G1 no lab audio; G3 a client patch needs a maintainer call; G4 refill by death.
- Docs are CRLF; seeds only under `db/resources/`; reviewers review only the packet's own commits.
