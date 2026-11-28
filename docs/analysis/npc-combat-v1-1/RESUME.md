# NPC combat V1.1: resume card

Campaign folder: `docs/analysis/npc-combat-v1-1/`. Ledger: [README.md](README.md). Packets: [work-packets.md](work-packets.md) (waves 0-1), [work-packets-w2-w5.md](work-packets-w2-w5.md) (waves 2-5). Owner questions: [worknotes/owner-questions.md](worknotes/owner-questions.md).

## State (2026-11-28, wave boundary)

- NX-01..09 are integrated on `npc-combat-v1-1/integration-nx-nr` (worktree `npc-combat-all`), each reviewed `ship`, or accepted by architect ruling for NX-04 and NX-07. Wave 0 passed its wave review.
- V1.1 and V2 ship as **one combined PR** from that branch (D-NX12). Every later packet branches from the integration head (`ops` "branch at SHA"; `mk-worktree.ps1` alone cuts from `origin/main`) and merges back with `merge-noff.ps1`.
- Owner decided on 2026-11-28: D-NX1 (G1 stands), D-NX2 (Horden gets 983 Bite, invisible, RECONSTRUCTED), D-NX3 (Titan-only 3500-3503, RECONSTRUCTED).
- F11 (the s/D sets) is still UNRESOLVED, leaning to a damage phase. 35.15 is `eye_height`, not a scale (D-NX9 amended).

## Next action

1. Ask the owner the five V1.1 questions in `worknotes/owner-questions.md` (D-NX4-8), together with V2's D-NR6, D-NR7 and D-NR10.
2. Dispatch **NX-17** now (packet-coder). It merges after V2's NR-03, because both edit `docs/content/debug-area.md`.
3. Dispatch the **NX-10** architect gate (`kit-spec.md`). Run it after D-NX5 and D-NX6 are answered, or now with both options carried and marked.
4. Wave 2 (NX-11, 12a, 14, 15, then 12b, 13, 16) starts from the integration head once NX-10 lands. NX-13 needs D-NX8, NX-14 needs D-NX6 and NX-15 needs D-NX5.
5. NX-07F (docs-only stance reconciliation) waits for U9. U6 (pawn velocity) goes into the next lab session. Ask first.

## In flight

| Packet | Worktree | Status |
|---|---|---|
| none | | |

## Open owner decisions (all BlockedDecision; questions in worknotes/owner-questions.md)

- D-NX4: recommend accepting "<Unknown Ability>" and skipping NX-18.
- D-NX5: recommend a ground point plus a delayed area hit, with no minion, RECONSTRUCTED.
- D-NX6: recommend a one-time damage phase at 50% health, RECONSTRUCTED.
- D-NX7: recommend `image: true` screenshots plus one owner watch session.
- D-NX8: recommend loot table 40 with item 2041 on Debug Area spawn 14320 only.

## Gates and lab

Gates: G1 Horden has no animation in any build; G2 neither creature has sound; G3 the lab has no audio; G4 the Titan kit was never cooked; G5 research needs the owner's client tree. Lab: wave 4 only; ask "may I use the lab now?" and wait for a yes (D-NX10).
