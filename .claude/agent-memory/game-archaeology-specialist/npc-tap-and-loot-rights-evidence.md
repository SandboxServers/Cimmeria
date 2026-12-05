---
name: npc-tap-and-loot-rights-evidence
description: Where the original NPC tap / kill-credit / loot-rights design lives (SGWMob.def CELL_PUBLIC tap props, Lootable eligibility lists, awardSquadXP) and what is absent (no tap strings in SGW.exe, Lua or .u)
metadata:
  type: reference
---

Full write-up: `docs/analysis/npc-combat-master/re/encounter-ownership.md` (NM-O01, 2026-12-01).

- The eight repo `entities/defs/` files (SGWMob, Lootable, OrganizationMember, SGWPlayer, alias.xml, enumerations.xml, SGWPlayerGroupAuthority, GroupAuthority) are SHA-256-identical to the QA client's `Common\res\entities\defs\` copies, so def facts are an original client asset.
- Tap state: `tappedEntity`/`tappedSquad` INT32 and `tappedSquadMembers` ARRAY<INT32>, all CELL_PUBLIC (never reach a client); damage lists CELL_PRIVATE. Behaviour behind them is lost; legacy Python implements none of it.
- SGW.exe (sha 109F3077…5783) has zero ASCII/UTF-16 hits for tappedEntity, tappedSquad, Tapped, onSquadLooterResponse, awardSquadXP. Strings-only scan; no Ghidra xrefs yet.
- Only client-visible link: `onOverrideAggressionToTappedEntities` -> `onAggressionOverrideUpdate`. Whether `unitHostilityToPlayer` reads it is open (NM-O04).
- Condition feedback 136/137 (TappedPlayers…OnMissionStep) cites handler 1301; named only as a handler id in `enumerations.xml` comments (1210, 1344, 1345); no handler body in defs, Lua or seeds; cooked paks unsearched.
- Stale elsewhere: npc-ai-spawn-advisor's "DoT kills skip credit" note; `pulse.rs` now routes through `kill_npc_out_of_band`.
