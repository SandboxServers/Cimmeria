# NM-A21: player melee from key press to hit reaction

Status label: **TEST ONLY / NOT TESTED LIVE.** Investigation only: no code, seed or patch changed. Finding: NF-04 (UAT regression row 2, `[FAIL] Eigener Nahkampf funktioniert`, server build 3f87b7e1). Input for NM-A11.

Evidence classes: ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED. Every row also carries a status label (contract C2) and every missing item a C15 status (`work-packets-r3a.md` § C15).

Note on sources. "Legacy" means `deprecated/python/`, the Project Giza reconstruction, not the 2009 server. It is earliest legacy data, not original behaviour. No new Ghidra work was possible this pass: the `SGW` Ghidra project was locked by another session's Ghidra (`SGW.lock`, 2026-11-30 08:56) and no Ghidra MCP instance was running. The client rows use existing findings only, and the open client questions say so.

## 1. Summary

The server accepts a player melee press in most cases, but the client has nothing to draw:

- **Unarmed**, right-click fires `594 Strike`. Its seed row has `event_set_id` NULL (`db/resources/Abilities/Seed/abilities.sql:292-294`). The fire path then sends no `Ability_End` `onSequence` (`use_ability/fire.rs:172-190`, `sequence.rs:25`, outcome `no_event_set`). The client's `onEffectResults` handler plays nothing, and the Kismet hit reaction and weapon-source scripts start from `onSequence`, so a swing and a hit reaction are expected to be missing (STRONGLY INFERRED; whether the player swing also has a non-`onSequence` path is not tested). Damage still lands through `onEffectResults` and `onStateFieldUpdate`, which NM-A03 confirmed: methods 12, 14 and 19, with no `onSequence`.
- **Melee weapon equipped**, right-click fires nothing. `hostile_attack.rs:37-52` asks only for the weapon's RANGED binding (event 7) and answers "This weapon has no ranged attack." The weapon's MELEE binding (event 6) is unreachable by right-click. Legacy fell back to it (`SGWPlayer.py:1169-1171`, `ability = ranged if ranged else melee`).
- **Ranged weapon equipped**, right-click always selects and submits the ranged binding, even in contact range. A "melee" in contact is a shot request. The shared range gate can still refuse a target beyond ranged reach, so a shot is not fired at any distance.
- **When a weapon melee ability does fire** (708 Pistol Melee AA or 595 Automatic Weapon Melee AA, both on event set 300), its sequence 346 is `KIS-SA_Melee_Source`, so it would animate. The range gate still refuses a target beyond the weapon's melee reach (2 to 3 m) with code 42, measured centre to centre with no body radius.

## 2. A21-1: step table

| # | Step | Code site | Evidence class | What can fail | Status label |
|---|---|---|---|---|---|
| 1 | UAT weapon and action | `evidence/PR2100_Live_UAT_Raw_2026-11-29.txt:388-406`; `evidence/uat-row-reconciliation.md:78`; `evidence/uat-row-map-3.md:144` | UNRESOLVED | The tester's weapon, key and client display are not recorded (see § 5) | Unresolved |
| 2a | Unarmed: which ability | `hostile_attack.rs:18-19,44` (594); seed `abilities.sql:292-294` | CURRENT CIMMERIA IMPLEMENTATION | 594 has no `event_set_id`: no animation. 594 needs no weapon (`item_monikers` `{}`). Target type 2 `TCM_Single`, flags 277 (`AF_USE_WEAPON_RANGE`), cooldown 1 s, effect 656 `MeleePhysicalDamage` | Not tested (seed and code read) |
| 2b | Melee weapon: which ability | `hostile_attack.rs:45-50` (event 7 only); `items_event_sets` event 6 (`docs/protocol/item-sequence-lookup.md:41-66`); e.g. item 55 -> 708, item 21 -> 595 | CURRENT CIMMERIA IMPLEMENTATION | Right-click never selects event 6. A melee-only weapon gets `NoRangedAttack`; a ranged weapon selects and submits its ranged ability at any distance (the shared range gate may still refuse it) | Not tested (code read) |
| 2c | Legacy selection | `deprecated/python/cell/SGWPlayer.py:1166-1183` | EARLIEST LEGACY DATA | Legacy took `ranged if ranged else melee` and armed `BSF_AutoCycling`. Cimmeria drops the melee fallback | Strongly inferred |
| 2d | Requirements of the weapon melee abilities | `abilities.sql:5111-5113` (708: 1.5 s, flags 277, `item_monikers` `{2445422768}`, set 300); `abilities.sql:5243-5245` (595: 2 s, flags 277, `{3175425141}`, set 300) | CURRENT CIMMERIA IMPLEMENTATION | Wrong active weapon -> `WrongWeaponType` (`handle.rs:251-256,366-370`). No stance or facing field in the row | Not tested (seed read) |
| 3a | Client: what right-click sends | `docs/reverse-engineering/findings/right-click-routing-on-corpse.md:11-28,48-57` (`FUN_00e84b20` -> `Event_NetOut_Interact`) | ORIGINAL CLIENT VERIFIED (corpse); STRONGLY INFERRED (live hostile) | A right-click on a target reaches `FUN_00e84b20` and sends `Event_NetOut_Interact`, traced for a corpse (x32dbg); the same path is STRONGLY INFERRED for a live hostile. A `useAbility` follows from the server's reroute and its auto-cycle loop (`interact.rs`), not from the click. | Strongly inferred |
| 3b | Client: range check on a targeted cast | `ability-resolution-pipeline.md:127-129` (`AbilitySet_EmitUseAbilityOrGroundTarget` 0x00d2ae40 emits AbilityID and TargetID only) | ORIGINAL CLIENT VERIFIED | No client-side range or facing refusal is known for a targeted `useAbility`; that the server is the only gate is UNRESOLVED (melee-specific facing checks and the client's own selection path, items 1 and 2, were not searched) | Unresolved (emit op verified static) |
| 3c | Client: melee-range state | `onMeleeRangeUpdate` method 22, handler `FUN_00e01b80` stores range x100 at `gb+0x150`; `GameBeing_IsTargetInMeleeRange` 0x00dff880; poll `FUN_00dff930` (cache `gb+0x154`); stance filter `FUN_00e7b4c0` reads `pawn+0x3d1` (`.claude/agent-memory/game-archaeology-specialist/creature-animation-path-nx07.md:12-14`; durable finding `docs/reverse-engineering/findings/creature-animation-path.md`: stance bytes, `FUN_00dff880`, method 22) | ORIGINAL CLIENT VERIFIED (functions); UNRESOLVED (callers) | Cimmeria never sends method 22, so `gb+0x150` keeps its default. Whether this changes the player's own attack key or anim is not known. `FUN_00dff880` measures squared centre-to-centre distance (`pawn` locations `+0xdc..+0xe4`) against `(gb+0x150)^2`, with no body radius (`creature-animation-path.md:32`, ORIGINAL CLIENT VERIFIED). Its target is the pawn's `+0x3b0` actor (target or focus, STRONGLY INFERRED). | Unresolved |
| 3d | Client: refusal text | `onErrorCode` 42 `OutsideWeaponRange` (`cast_range.rs:23-25,50-57`) | CURRENT CIMMERIA IMPLEMENTATION | The client's own text for code 42 was not read this pass | Not tested |
| 4a | Server: handler entry | `interact` -> `right_click_attack` (`hostile_attack.rs:56-80`) -> `handle_use_ability_with_kill_credit` -> `handle_use_ability` (`use_ability/handle.rs:60`) | CURRENT CIMMERIA IMPLEMENTATION | See 4b | Not tested (code read) |
| 4b | Server: early returns | `handle.rs`: no beneficial target 125; caster missing 186, dead 190; incapacitated 193 (feedback); already warming 200 (silent); not known 207-247 (feedback for a server-known id); wrong weapon 251 (feedback); cooldown 257 (silent); no mechanics 261 (feedback); shield full 270; target dead 284 (silent); target gate 290-305; range 311-315 (feedback 42); fire-time LOS 428-441 (code 39 or 0); holster and swap hold 446-457; reloading 479, no ammo 485 (silent, ranged only). Each logs one `abilities` row through `gate_rows` | CURRENT CIMMERIA IMPLEMENTATION | Silent refusals give the player nothing: cooldown, already warming, target dead | Not tested (code read) |
| 4c | Server: range constant and radius | `crates/entity/src/abilities/range.rs:40` (`DEFAULT_ABILITY_MAX_RANGE` 30 m), `:184-218` (`ability_range_bounds`, `caster_range_bounds`, weapon melee pair through `for_kind(false)`); `cast_range.rs:36-48`; distance `entity.position.distance_to(&target.position)` (`handle.rs:313`) | CURRENT CIMMERIA IMPLEMENTATION | Centre to centre, no target radius. 594 (flags 277, bit 4 = `AF_USE_WEAPON_RANGE`) with no weapon falls back to 30 m, with a melee weapon takes the weapon's melee reach; a 2-3 m melee weapon refuses a big target in contact. Body radius: neither side subtracts one. The runtime radius per body is UNRESOLVED (`re/collision-radii.md:124`), so no radius can be seeded from this packet. | Current Cimmeria runtime observed (NM-A03 fixtures) |
| 5a | After acceptance: attack sequence | `fire.rs:172-190` -> `play_ability_sequence` (`sequence.rs:205-222`), lookup `(event_set_id, 1001 Ability_End)`; `presentation.rs:27-29` (a player always keeps the ability's own set) | CURRENT CIMMERIA IMPLEMENTATION | 594: set NULL -> nothing sent (`no_event_set`; the WARN is NPC-only, `sequence.rs:30-34`, so a player's case leaves no WARN). 708/595: set 300 -> sequence 346 `KIS-abilities_human.KIS-SA_Melee_Source` (`event_sets_sequences.sql:1507-1509`, `sequences.sql:3169`) | Not tested (seed and code read) |
| 5b | Impact and damage | `fire::fire_cast` -> `onEffectResults` (14), `onStateFieldUpdate` (19), cooldown `onTimerUpdate` (12) (`worknotes/nm-a03-player-melee.md` § 3) | CURRENT CIMMERIA IMPLEMENTATION | Damage applies without any sequence | Current Cimmeria runtime observed (unit tests) |
| 5c | Hit reaction on the target | `docs/reverse-engineering/findings/hit-reaction-pipeline.md`; `.claude/agent-memory/game-archaeology-specialist/hit-reaction-pipeline-ny03.md:10-13` (durable finding `docs/reverse-engineering/findings/hit-reaction-pipeline.md`): `onEffectResults` body `FUN_00d05370` plays nothing; `onSequence` `FUN_00d05790` drops when the Source is not a client entity, and its play function `FUN_00d06f30` drops when the Source has no pawn; `Melee_Target` reads `HitMelee` (SeqVar 4077) from the Source weapon KD | ORIGINAL CLIENT VERIFIED | No source `onSequence` -> no `Melee_Target` -> no hit reaction. The only unarmed melee Kismet is human male (`KD_WP-Human` `HM-Hand2Hand_Melee_*`, `.claude/agent-memory/game-archaeology-specialist/goauld-unas-combat-evidence-nr07.md:15`) | Original asset verified (scripts); Strongly inferred (the no-reaction result) |
| 6 | Repeated presses | `handle.rs:257-260` (`OnCooldown`, silent); cooldown `handle.rs:497-508` (594: 1 s; 0.5 s when the row has 0). No global cooldown exists in `crates/` (search for `global cooldown` and `gcd`: only `crates/wire/src/firehose/mod.rs`, unrelated) | CURRENT CIMMERIA IMPLEMENTATION | Presses inside 1 s are dropped with no feedback. The client cooldown display follows `onTimerUpdate`; whether the client itself blocks a press while it shows a cooldown is UNRESOLVED | Not tested (code read) |
| 7 | Ranged path that works | Shared: `interact` reroute, `right_click_attack`, `handle_use_ability` (all gates), `check_cast_range`, `caster_range_bounds` and `for_kind(true)`, `fire::fire_cast`, `play_ability_sequence`. Ranged-only: ammo gates `handle.rs:470-491`, set 3 (`KIS-SA_Sing_Source`, sequence 3 and 2182/2617-2619). Guards: `player_ranged_attack_lands_at_ten_metres`, `player_ranged_weapon_attack_lands_at_ten_metres` | CURRENT CIMMERIA IMPLEMENTATION | A fix that changes `for_kind`, `check_cast_range` or `play_ability_sequence` for everyone also changes ranged. Keep the change keyed on melee (event 6, `is_ranged` false) | Current Cimmeria runtime observed (NM-A03 guards) |

## 3. A21-2: ranked candidate causes

Ranked by how directly each explains "own melee does not work" with today's code. The tester's state is unknown (§ 5), so every cause below is a candidate. None is confirmed for the live run.

### Cause 1. Unarmed Strike has no event set, so nothing animates

- Evidence: `abilities.sql:292-294` (`event_set_id` NULL); `fire.rs:176-190`; `sequence.rs:205-207`; NM-A03 outbound list (no method 1 `onSequence`); hit reactions only from `onSequence` (step 5c). CURRENT CIMMERIA IMPLEMENTATION plus ORIGINAL CLIENT VERIFIED. `sequence.rs:32-34` notes that some player abilities animate through other paths; none is identified for 594. Seed analogue: item 2699 'Fists' binds 733 'Fists Melee AA' on event 6, and 733 carries event set 300 (`items_event_sets.sql` row 86; `abilities.sql` 733; `registry/bindings-humanoid.md:46`). CURRENT CIMMERIA IMPLEMENTATION.
- Tells it apart: V01-5b (unarmed right-click). If the target's health drops but the player shows no swing and the target shows no flinch, it is this cause. Server side: a fixture test that asserts an accepted 594 sends no method-1 call (it already holds in NM-A03), and a live-DB check that 594's row has no set.
- C15: a melee source sequence exists (`KIS-SA_Melee_Source`, sequence 346 on set 300; human-male unarmed clips `HM-Hand2Hand_Melee_*`). Status `exists-needs-binding`: 594 has no set binding it. Whether set 300 is right for an unarmed strike, rather than a hand-to-hand set, is not settled (see open item 3).

### Cause 2. Right-click never fires the weapon's melee binding

- Evidence: `hostile_attack.rs:4-8,37-52`. Legacy fallback `SGWPlayer.py:1169-1171` (EARLIEST LEGACY DATA). CURRENT CIMMERIA IMPLEMENTATION.
- Effect: a melee-only weapon gives "This weapon has no ranged attack." and nothing fires. A ranged weapon in contact fires a shot, never the 708/595-style melee. A player holding item 2699 'Fists' (event 6 only) gets `NoRangedAttack`.
- Tells it apart: V01-5a (the UAT weapon by right-click). A feedback line "This weapon has no ranged attack." or a gunshot in contact identifies it. Fixture: right-click with an item that has only an event-6 binding and assert `NoRangedAttack`, no `useAbility`.
- What the original client and server chose between melee and ranged on contact is UNRESOLVED (no original server; Ghidra locked). Legacy is a reconstruction, not proof.

### Cause 3. Range gate measures centre to centre at the weapon's melee reach

- Evidence: `handle.rs:311-315`, `cast_range.rs:36-48`, `range.rs:184-218`; NM-A03 fixture: 2 m weapon refused at 2.5 m with code 42. CURRENT CIMMERIA IMPLEMENTATION.
- Applies to any hotbar press of an ability with `AF_USE_WEAPON_RANGE` (flag value 4, in the flags 277 of 594, 708 and 595) while a melee weapon is equipped: 594 Strike (the starter ability) and the weapon abilities 708 and 595 (`bandolier/weapon_abilities.rs:11-42`). The NM-A03 fixture is 594 with a 2 m weapon. Right-click never reaches it (cause 2). With an empty bandolier slot, 594 falls back to its own range (30 m) and never hits this.
- Tells it apart: V01-5a with the weapon's melee ability on the hotbar, (594, 708 or 595) pressed in contact with a large NPC. An `onErrorCode` 42 line ("out of range") identifies it. Fixture: NM-A03's 2.5 m case.

### Cause 4. The client never gets `onMeleeRangeUpdate`

- Evidence: method 22 handler `FUN_00e01b80`, `gb+0x150`; Cimmeria never sends it; legacy sent it only when non-zero (`SGWBeing.py:509-510`). ORIGINAL CLIENT VERIFIED for the handler; effect on the player's attack UNRESOLVED.
- Known effect: the NPC stance filter (`pawn+0x3d1`). Unknown: whether the player's own melee selection or anim key (`GameBeing_BuildCombatAnimKey` 0x00e79fc0) reads `gb+0x150`.
- Tells it apart: lab only. Read `gb+0x150` and `+0x154` on the player's GameBeing during V01-5a (`client_mem_read`), then repeat with method 22 sent. Needs a client RE pass on the callers of 0x00dff880 and 0x00dff930 first.

### Cause 5. Cooldown swallows repeated presses

- Evidence: `handle.rs:257-260` silent refusal; 594 is 1 s, 708 1.5 s, 595 2 s. CURRENT CIMMERIA IMPLEMENTATION.
- Explains "the second strike does nothing", not "melee never works".
- Tells it apart: V01-5c (ten repeated attacks). The count of `ability_launched` rows against `use_ability_on_cooldown` rows (`reason=on_cooldown`) in the server log for the session. Fixture: two presses 0.5 s apart, the second refused.

### Not a cause: the ranged pipeline

- V01-5d (one ranged shot) is the control. Rows 1 and 3 to 7 passed, and row 3 ("own attack animations") may cover ranged only (`uat-row-reconciliation.md:78`). A ranged shot that animates while a melee press does not points at causes 1 to 3, not at the shared gate.

## 4. Test map for NM-A11

| Test | Kind | Separates |
|---|---|---|
| Accepted 594 sends no method 1 | Fixture (exists in NM-A03) | Cause 1 |
| 594 row has no event set, 708/595 have set 300 | Live-DB | Cause 1 |
| Right-click with a melee-only item gives `NoRangedAttack` | Fixture | Cause 2 |
| Right-click with item 2699 equipped gives `NoRangedAttack` | Fixture | Cause 2 |
| Right-click with a ranged item in contact fires event 7 | Fixture | Cause 2 |
| 2.5 m with a 2 m melee weapon refused with 42 | Fixture (exists in NM-A03) | Cause 3 |
| Two presses 0.5 s apart, second refused silently | Fixture | Cause 5 |
| V01-5a weapon right-click; V01-5b unarmed; V01-5c ten presses; V01-5d one shot | Lab | All, against the live client |
| `gb+0x150` read during V01-5a | Lab, after client RE | Cause 4 |

## 5. A21-3: the UAT weapon

**UNRESOLVED.** No item id, item name, key or right-click is recorded.

Sources read, with what they hold:

- `evidence/PR2100_Live_UAT_Raw_2026-11-29.txt:388-406`: the "Allgemein – Regressionstests" block, row 2 `[FAIL] Eigener Nahkampf funktioniert`. No weapon, key or observation text for the row.
- `evidence/uat-row-reconciliation.md:78`: row 3 PASS may cover ranged only. No weapon.
- `evidence/uat-row-map-3.md:144`: row 2 -> NF-04, NM-A03, NM-A11. No weapon.
- Handoff § 5 (lines 149-172): what to inspect; no weapon.
- `worknotes/nm-a03-player-melee.md` § 1: the weapon is UNRESOLVED there too; item 4100 is a fixture placeholder.
- `worknotes/lomiada-review-3.md:36` and `lomiada-review-3-subpoints.md` 15.1 and 15.8: map to V01-5a..5d and NM-A15. No weapon.

C15 status: `not-searched-exhaustively`. Next sources: the tester's session in SigNoz for build 3f87b7e1 (`interact` rows, `abilities` gate rows (`use_ability_*`, for example `use_ability_on_cooldown`, with `ability_id`) and the active bandolier item, `weapon_unbound` rows from `hostile_attack.rs`), and the tester's bandolier inventory on the colo DB (rebuilt from seeds each deploy, so only if read before the next deploy). Ask the tester which weapon and which button.

## 6. Open items

1. The client's own melee selection (does any key or hotbar default send a melee ability, or only `interact`?): UNRESOLVED. Next: callers of 0x00dff880 and 0x00dff930, and of `GameBeing_BuildCombatAnimKey` 0x00e79fc0, in Ghidra when the project is free.
2. Client facing check before `useAbility`: none known (step 3b). Not searched for melee specifically: `not-searched-exhaustively`.
3. Which event set an unarmed Strike played in 2009: UNRESOLVED. Candidates are set 300 (`Generic melee weapon source`, sequence 346 `KIS-SA_Melee_Source`) and a hand-to-hand set using `KD_WP-Human` `HM-Hand2Hand_Melee_*`. Searched so far: `abilities.sql` (594 row), `event_sets.sql`, `event_sets_sequences.sql`, `sequences.sql`, `items_event_sets.sql` and `items.sql` for item 2699. Not searched: the cooked `KIS-abilities_human` package for a hand-to-hand source sequence, and other archetype or female bindings. C15 `not-searched-exhaustively`. Binding a set for 594 is a seed change with an owner question, not an A21 action. Also open: whether the 2009 client equipped item 2699 for an unarmed player (then 733, not 594, is the unarmed press): UNRESOLVED, `not-searched-exhaustively`.
4. Client text for `onErrorCode` 42 and for a cooldown-blocked press: Not tested.
5. Whether the tester knew 594 (the starter list `592, 594, 597, 1218, 1646` is a test fixture, NM-A03 § 1): if not, an unarmed right-click gets the not-known feedback (`handle.rs:207-247,350-363`). Live-DB check on the tester's known abilities: Not tested.
