---
name: npc-weapon-slot-native-ny05
description: SeqAct_ComponentSlotData/Attachment/GetAmmoType natives (vtables 0x019cc2a4/0x019cc12c/0x019cc41c), pawn+0x410 slot map, Loaded gate, ammo = entity property 3, onTargetUpdate handler FUN_00e018b0
metadata:
  type: project
---

NY-05 (npc-combat-v1-2, 2026-11-28), static headless Ghidra. Full write-up: `docs/reverse-engineering/findings/npc-ranged-weapon-fx-native.md`.

- SeqAct natives sit at vtable slots 85 (Activated) and 86 (DeActivated). ComponentSlotData `FUN_00dcbba0`/`FUN_00dc9fc0`; Attachment `FUN_00dcb710`; GetAmmoType `FUN_00dca660`.
- Weapon slot data is `ASGWGamePawn+0x410` (name-keyed map), rebuilt by `FUN_00e7bcf0` from `pawn+0x3c4` component records (variant chosen by `pawn+0x3c0`, writer unknown) at ApplyToPawn `FUN_00ec0840`. No item or inventory read.
- `Loaded` = OutputLinks[0] fires only when the slot key is in the map (flag `this+0xf4` bit 0); else OutputLinks[1].
- GetAmmoType reads entity property map `entity+0x44` key 3 (`push 3` at `0x00dca75c`) = GENERICPROPERTY_AmmoTypeId; absent -> 0. So NPCs need only `onEntityProperty(3, N)`.
- `onTargetUpdate` GameBeing handler `FUN_00e018b0` -> `pawn+0x3ac` for non-local beings; GameBeing handler registration is `FUN_00e02ab0`. Neither target nor melee range gates the slot nodes.
- Gotcha: `Start-Process -ArgumentList` splits a space-joined token string; only the first Probe token runs. Call `pwsh -File run.ps1 -tk "..."` directly.

**Why:** these anchors answer "why does NPC ranged FX not fire" without re-deriving the SeqAct vtables.
**How to apply:** check the slot key in the `WP-*` prefab and the ammo property before suspecting targets or stance. Related: [[creature-kismet-keyname-event-set-link]].
