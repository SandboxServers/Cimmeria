---
name: client-hostility-compute
description: SGW client per-player hostility (GameBeing+0x13c) compute order at 0x00dea140, recompute chain, and what colours it drives in UnitFrames.lua
metadata:
  type: reference
---

Recovered in NM-O04 (2026-12-01), full write-up in `docs/analysis/npc-combat-master/re/healthbar-colour.md`.

- `0x00dea140(being)` order: group/pet-owner hit (`0x00de8540`) -> 4; GameMob override +0x16c if != 5; generic property 6 (MobAggression) if player+0x135 == 0 and != 5; being id in player+0x178 set -> 1; faction table `0x019d3428`; else +0x135 compare (5 or 1).
- `0x00e6dd30` is `GameEntityBase__GetGenericPropertyInt32` (pet-client-contract). Key 6 IS read by the client, contradicting NA13/NA33's "no consumer for onEntityProperty 6".
- Override handlers `0x00d31bd0` (unchecked INT8) / `0x00d31770` (store 5) -> `0x00e6e330(this,1)` -> vtable +0x2c; GameMob vtable `0x019bbb34`, slot 11 = `0x00dffae0` (recompute, emits Event_Entity_HostilityUpdate).
- UnitFrames.lua colours only the NAME text by hostility (5 rows, no grey); health bar fill is a fixed material (`AlertColor` param exists, unused on the unit-frame meters; `SelfStatus.lua` L328-342 drives `M_HealthAlert`/`M_FocusAlert` on the self-status material).
- Stock UnitFrames.lua subscribes no hostility event; `updateName` runs only via `refreshUnitFrame` (registerFrame, onUnitMappingChanged, onExperienceUpdate), so a method 27/28 recolour shows after the next retarget or experience update unless a patch adds a refresh.
- Gotcha: headless Ghidra on a nearly full C: logs PreSaveTask disk errors but read-only probes still complete.
