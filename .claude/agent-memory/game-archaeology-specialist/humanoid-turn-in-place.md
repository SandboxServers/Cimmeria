---
name: humanoid-turn-in-place
description: SGWAnim_TurnInPlace (NM-T02) - accumulated-yaw trigger past 90 deg, root counter-rotation + AimOffset twist + 0.833 s sTurnR/L clips; any pawn incl. remote; cooked-tree and Ghidra anchors
metadata:
  type: project
---

Full record: `docs/analysis/npc-combat-master/re/humanoid-turn-in-place.md` (NM-T02, 2026-12-01).

- Node `SGWAnim_TurnInPlace` (vtable 0x019e481c, TickAnim 0x00e8dd40, GetBestIndex 0x00e8d670) sits on the Idle child of Standing/Crouching BlendBySpeed (Idle band speed < 30 u/s). Weight 0 resets YawOffset.
- It accumulates int16 pawn-yaw deltas (pawn+0xEC). The Rotator (0x00e8daf0) counter-rotates the root; AimOffset nodes with bUseTurnInPlaceOffset get YawOffset/16384. Cooked threshold 0 with +/-16384 entries => clip when |accum| > 90 deg (the script default 4096 is NOT what ships).
- Clips sTurnR/L, cTurnR/L = 0.833 s / 25 frames, in every weapon AnimSet; stance (UpdateCombatStanceWeaponSet 0x00e7b4c0 re-adds AnimSets by 3 key bytes at pawn+0x3D0) only swaps the set.
- There is no local-player gate; the remote yaw comes from SGWAvatarFilter::Output 0x00e81dc0. EnableTurnInPlace 0x00e7b2f0 has one caller (creation-screen camera, always 0).
- Gotcha: BodySet AnimTreeName is not a tagged prop. Read it as a raw string (Jaffa/Goauld name their trees; Human BodySets keep the `Default__BodySet` tree `AvatarAnimTree` (Engine.u #3257, found by NM-T03a)).
- Gotcha: the cooked Children array needs a manual FAnimBlendChild walk (see the scratch topo approach). upk_parser returns raw bytes.

**Why:** H-T1/R2 (did the B02 yaw cap kill the turn) hinged on per-row vs accumulated threshold; it is accumulated.
**How to apply:** for NPC facing work, hold movement during a facing turn; the row size does not matter. See [[npcs-cannot-turn-in-place]] and [[avatar-update-rotation-source]].
