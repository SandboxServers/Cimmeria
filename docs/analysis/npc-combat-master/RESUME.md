# RESUME: npc-combat-master

Campaign: master NPC combat reconstruction (handoff `evidence/lomiada-master-handoff-2026-11-29.txt`, UAT of PR #2100). Ledger: [README.md](README.md). Packets: [work-packets.md](work-packets.md).

## State (2026-11-29)

- Design: 104 packets, 29 waves (amendment review: K1 split into K1a and K1b, rolling K3, new NM-B09, C06a, C06b). Nothing is live-verified; no PR #2100 UAT defect is fixed yet.
- Docs PR #2102 (branch `npc-combat-master/docs-2`, worktree `npc-master`) carries the amendment and its review fixes.
- First wave in flight. Reviewed-ship (local commits, integration pending): NM-A01, A03, A06, B01, B03, C05, C06, D04, F01, F02.
- `npc-combat-master/b1-integration` does not exist yet: cut it at 4ab549d29 before NM-B03 merges into it (NM-B03 ruling).

## Decisions (see README Decisions)

- Owner 2026-11-29: D-NM5 per-ability timing; D-NM6 projectile travel; D-NM7 fire while repositioning only when facing; D-NM8, D-NM10, D-NM11 client patches approved (K04..K08, K06); D-NM9, D-NM15, D-NM19, D-NM20, D-NM21.
- D-NM22 and D-NM26 (user): a PR and repo release at each wave boundary, plus a colo release between waves; Daniel Jackson posts each release on Discord after watchtower; sign and publish any client manifest the release needs; lab-load a map or `.upk` patch (owner's lab yes) before it enters the signed manifest.
- D-NM23 (architect): the PR #2101 review points. Amendment D1 ruling: K1a/K1b/K3 split, no dependency cycle.

## Open (owner; the orchestrator asks)

- D-NM24: widen D-NM8 to the whole Titan animation. Blocks NM-K02, K03; if refused, K1b ships NM-K04 alone.
- D-NM25: lab checkpoints NM-V01..V04. If refused, drop them from NM-G03's and wave E3's dependencies.
- D-NM26 point 5: is the colo DEVELOPER_MODE step pre-approved? Until answered, ask at each colo release.

## Next actions

1. `ops`: create `b1-integration` at 4ab549d29; cut the other first-wave integration branches; merge the Reviewed-ship packets in each wave's merge order (A1: NM-A06 first).
2. Re-review NM-A08, C01, C02, D06 against their new text (dispatch rule 11); dispatch NM-C06a once NM-C06 is in `c1-integration`.
3. NM-B09 once `b2-integration` is cut; NM-B04 waits on B09 and B05. NM-C06b is optional (orchestrator's call).
4. Ask the owner D-NM24, D-NM25 and D-NM26 point 5 before K02, K03, any V packet or the next colo release.

## In flight

- NM-A05, B06, D05 (specs unchanged); NM-A08, C01, C02, D06 (branches with no commit; specs changed).

## Rules to remember

- Lab only for NM-V01..V04 (after D-NM25), NM-G03 and patch lab-loads, each after the user's yes. New opcodes, wire crypto and client UI beyond D-NM8/10/11 need their own decision.
- Status docs change once, in NM-G07. Spec-at-gate and rule-11 packets go back to the architect first.
