# NM-D09a: SMG stance and shot trace for BS_HumanMale (1395, 24, 10)

Packet NM-D09a (docs only, wave D2). Findings NF-01, NF-07. Status: TEST ONLY / NOT TESTED LIVE. Nothing here is live-verified. Every result comes from static reads of the cooked client packages and the seeds; no Ghidra and no lab run were used.

Export numbers are 0-based `upk_parser` indexes unless a cell says "1-based". The Kismet findings doc ([npc-ranged-weapon-fx-kismet.md](../../../reverse-engineering/findings/npc-ranged-weapon-fx-kismet.md)) counts 1-based, so its node numbers are one higher than the ones here (for example its PlayOneShot #1382 is export 1381 here).

## Questions

1. Which AnimSet and stance in `HM_Animation.upk` does `BS_HumanMale` use with `WP-Human.WP_SMG_1A`?
2. In that stance, what is the shot clip, and which hit clips are present?
3. Does the 559 Source script play that clip through the `Weapon` KD, and does the server control a precondition?
4. Verdict per template: 1395 NR36 armed human, 24 NID Guard, 10 Col Marsh (pet).

## Findings with evidence

### F1. The SMG selects the `TwoHanded` stance

- `WP-Human.upk` export 137 `WP_SMG_1A` (BodyComponent; 138 1-based) starts with `Weapon = 2` (ByteProperty, raw `02`). ORIGINAL CLIENT VERIFIED; Original asset verified.
- `BS_HumanMale.upk` export 57 `BS_HumanMale` (BodySet) has nine `BodyStances` rows `{AnimationSet, Combat, MeleeDistance, Weapon}`. ORIGINAL CLIENT VERIFIED; Original asset verified.

| Row | AnimSet | Combat | MeleeDistance | Weapon |
|---|---|---|---|---|
| 0 | Generic | 0 | 0 | 0 |
| 1 | Relaxed | 2 | 0 | 0 |
| 2 | OneHanded | 0 | 0 | 1 |
| 3 | TwoHanded | 0 | 0 | 2 |
| 4 | Hand2Hand | 1 | 0 | 4 |
| 5 | Knife | 0 | 0 | 5 |
| 6 | StaffMelee | 0 | 1 | 3 |
| 7 | StaffRanged | 0 | 2 | 3 |
| 8 | StaffShared | 0 | 0 | 3 |

- The stance filter `FUN_00e7b4c0` loads the union of every row whose keys match the pawn bytes, with 0 a wildcard ([creature-animation-path.md](../../../reverse-engineering/findings/creature-animation-path.md); memory `creature-animation-path-nx07.md`). ORIGINAL CLIENT VERIFIED (prior NX-07 static read).
- With weapon byte 2 the SMG pawn loads `Generic` (row 0) and `TwoHanded` (row 3) in every combat and range state, plus `Relaxed` (row 1) only out of combat. `TwoHanded` has Combat 0 and MeleeDistance 0, so it does not depend on `BSF_InCombat` or `onMeleeRangeUpdate`. STRONGLY INFERRED (row data is ORIGINAL CLIENT VERIFIED; that `pawn+0x3d2` takes the component's `Weapon` byte is the `0x00ec08e5` write in `FUN_00ec0840` per `npc-ranged-weapon-fx-native.md`, not re-read here); Strongly inferred.
- The `AnimationSet` values are imports by name; the AnimSets with those names are `HM_Animation.upk` exports 1856-1864. That the imports resolve to `HM_Animation` is STRONGLY INFERRED (the import's outer package was not printed).

### F2. Shot and hit clips in `TwoHanded` (`HM_Animation` export 1864, 149 sequences)

ORIGINAL CLIENT VERIFIED; Original asset verified (names, export numbers and `SequenceLength` read from each AnimSequence).

| Role | Clip (export, length s) |
|---|---|
| Shot recoil, standing | `sRecoilBlend` (1745, 0.667); pose `sRecoilBlendPose` (1746, 0.033) |
| Shot recoil, crouched | `cRecoilBlend` (1751, 0.667); pose `cRecoilBlendPose` (1762, 0.033) |
| Melee | `sMAttack1` (1713, 0.633), `cMAttack1` (1839, 0.533) |
| Aim | `sAimIdle` (1813, 3.033), `cAimIdle` (1763, 3.000), aim grid `sAIM_*` / `cAIM_*` (27 each) |
| Reload | `sReload1` (1715, 2.467), `sReload2` (1716, 3.333), `sReload3` (1784, 1.667), `cReload1` (1841, 2.500), `cReload2` (1842, 3.667) |
| Hit | `sHit` (1710, 0.433), `cHit` (1836, 0.633), `sHitS` (1792, 1.000), `cHitS` (1790, 1.000), `sHitC` (1854, 0.700), `cHitC` (1833, 0.700) |
| Death | `sDeath1` (1853, 2.300), `sDeath2` (1756, 1.467), `cDeath1` (1832, 2.300), `cDeath2` (1752, 1.467) |

- No AnimSet in `HM_Animation` has a clip named `sRecoil`, `cRecoil` or any "Fire"/"Shoot" clip for a hand weapon. `RecoilBlend` clips exist only in `OneHanded` (1859), `StaffRanged` (1862) and `TwoHanded` (1864). `Generic` (1856) has `xMGun_Fire` and `xMortar_Fire`, which are deployable-weapon clips, not SMG clips. ORIGINAL CLIENT VERIFIED.
- `Generic` has no hit clips; `Relaxed` (1860) has the full hit set but loads only out of combat. ORIGINAL CLIENT VERIFIED.

### F3. The 559 shot plays `sRecoilBlend` / `cRecoilBlend` through the `Weapon` KD

- 559 'Automatic Weapon Auto Attack' has `event_set_id = 15` (`abilities.sql`, seed line 5252 block). Event set 15 holds sequence 15 = event 1001, `KIS-abilities_human.KIS-SA_Burst_Source` (`event_sets_sequences.sql`, `sequences.sql`). The test `crates/cell-catalog/src/cell/spawner/tests/npc_ability_animation.rs:184` asserts set 15. CURRENT CIMMERIA IMPLEMENTATION; Current Cimmeria runtime observed is not claimed.
- Reconciliation: the gate spec says the 559 cast sends "set 3's Source sequence (seq 3, `KIS-SA_Sing_Source`)". The seeds say set 15 / seq 15 / `KIS-SA_Burst_Source`. Sequence 3 is the Sing script (event set 3, ability 584). Template 24's ability set is 3 (`entity_templates.sql:438`), which is probably the source of the "set 3" wording. This trace follows the seed: seq 15. Both scripts play the same two clips (below), so the verdict does not depend on which is sent.
- In `KIS-abilities_human.upk`, `KIS-SA_Burst_Source` (export 2593) PlayOneShot 1380 uses node `cRecoilPlayer` and links its `AnimationName` to SeqVar_Name 3250 `cRecoilBlend`; PlayOneShot 1381 uses node `sRecoilPlayer` and links SeqVar_Name 3249 `sRecoilBlend`. Both have `PriorityOverride = 12`. ORIGINAL CLIENT VERIFIED; Original asset verified.
- `KIS-SA_Sing_Source` (export 2613) PlayOneShot 1399 links SeqVar_Name 3325 `cRecoilBlend`, and 1401 links 3326 `sRecoilBlend`. ORIGINAL CLIENT VERIFIED.
- The node names exist on the body: `BS_HumanMale` `CachedNodeNames` = `Playback, sRecoilPlayer, MaskChooser, RecoilBlend, TorsoBlender, cRecoilPlayer, sRecoilBlend, cRecoilBlend, PlaybackChooser, StationaryChooser, cPlayback, MaskStyleChooser`. ORIGINAL CLIENT VERIFIED.
- The findings doc's Burst table calls the one-shots "`sRecoil` and `cRecoil`". Those are the node comments' short form; the animation names are `sRecoilBlend` / `cRecoilBlend`. Recorded here, not edited in that doc (not in this packet's file list).

### F4. Gates before the recoil one-shot (Burst, event 1001)

The chain in `npc-ranged-weapon-fx-kismet.md` section 1 reaches PlayRecoil and the two one-shots only after each `ComponentSlotData` `Loaded` pin fires. For the SMG every key exists in `KD_WP-Human` (same doc, section 3, `WP_SMG_1A` table): ammo key `Standard` (`HM-Tracer_Standard`), `RecoilLocBurst` / `RecoilRotBurst` (`HM-Rec_2HRepeat_*`, case-insensitive FName match), `burstASR` (`HM-BurstASR_SMG_1A`), then `ComponentSlotAttachment` on slot `Weapon`. ORIGINAL CLIENT VERIFIED (prior NY-04 read, not repeated here).

Server-controlled inputs, each with its current state:

| Input | Needed for | Current state | Class |
|---|---|---|---|
| `WP-Human.WP_SMG_1A` in the NPC's appearance components | `pawn+0x410` slot map has slot `Weapon`; stance byte 2 | seeded on 1395 (`entity_templates_debug_area_roster.sql:7`), 24 (`entity_templates.sql:438`), 10 (`entity_templates.sql:37`) | CURRENT CIMMERIA IMPLEMENTATION |
| `onSequence` seq 15 on event 1001, Source = the NPC | the script runs at all | sent in the launch pass (NM-A02, `nm-a02-sync.md`) | CURRENT CIMMERIA IMPLEMENTATION (test) |
| NVP `getAmmoType=false` | ammo key falls back to `Standard` | sent on NPC phase sequences (`crates/cell-combat/src/cell/abilities/use_ability/npc_weapon_nvps.rs:13`) | CURRENT CIMMERIA IMPLEMENTATION; that the NVP overrides the named var is STRONGLY INFERRED |
| Template weapon_item_id | whether an item id gates the shot | 21 on 1395 and 24, NULL on 10; no server runtime consumer reads it (crates/cell-combat/src/cell/combat/threat/aggro.rs:106; docs/analysis/npc-combat-master/re/ashrak-weapon.md lines 51-52), so the server sends no item id to the client | CURRENT CIMMERIA IMPLEMENTATION (code and seed read); whether the client keys the shot to an NPC item id is UNRESOLVED |
| Target id with a client pawn, Witness view inside the cull radius | tracer direction; no drop | `ability_sequence_args` (`hit-reaction-pipeline.md` NY-03) | CURRENT CIMMERIA IMPLEMENTATION |
| `BSF_InCombat`, `onMeleeRangeUpdate` | not needed for `TwoHanded` | n/a | STRONGLY INFERRED |

No other server-controlled input that gates the one-shot was found in the sources read (not-searched-exhaustively: no Ghidra read of the native appearance and stance code, no lab run). That the item id and the stance state do not gate it is STRONGLY INFERRED, not verified. A ranged NPC needs no new row on this evidence.

## Verdict per template

| Template | Attack (shot) | Hit clips | Evidence class | Status |
|---|---|---|---|---|
| 1395 NR36 armed human | `exists-plays-today` | present in `TwoHanded` | ORIGINAL CLIENT VERIFIED (clips, stance rows); STRONGLY INFERRED (client links, F1 and F4) | Strongly inferred; Not tested |
| 24 NID Guard | `exists-plays-today` | present in `TwoHanded` | ORIGINAL CLIENT VERIFIED (clips, stance rows); STRONGLY INFERRED (client links, F1 and F4) | Strongly inferred; Not tested |
| 10 Col Marsh (pet) | `exists-plays-today` (559 only; 595 melee not traced, open item 3); weapon_item_id NULL, not a gate on this evidence (F4) | present in `TwoHanded` | ORIGINAL CLIENT VERIFIED (clips, stance rows); STRONGLY INFERRED (client links, F1 and F4) | Strongly inferred; Not tested |

Server state that must hold: the first four rows of the F4 table (WP_SMG_1A in the appearance components, onSequence seq 15 on event 1001, the getAmmoType=false NVP, a target with a client pawn inside the cull radius). They all hold in the seeds and code today. The weapon_item_id row is not a precondition on this evidence (NULL on 10, no server consumer; the client side is UNRESOLVED), and the BSF_InCombat row is not needed. If 1395 still shows no recoil in the lab, the cause is client-side or one of the STRONGLY INFERRED links (NVP override, stance byte write, import resolution); lab row V04-2 decides.

## f6 for D09b

None. No verdict is `server-row-possible`, so NM-D09b closes under its `exists-plays-today` branch: the "server-state fix" is the list in F4, which already holds. If the lab shows no recoil, re-spec against that observation, not against a new sequence row.

## Sources read

- `WP-Human.upk` export 137 (`WP_SMG_1A`) tagged properties.
- `BS_HumanMale.upk` export 57 (`BodyStances`, `CachedNodeNames`).
- `HM_Animation.upk` every AnimSet export (1856-1864) and their AnimSequence names and lengths.
- `KIS-abilities_human.upk` exports 1380, 1381, 1399, 1401 (PlayOneShot), 3249, 3250, 3325, 3326 (SeqVar_Name).
- Seeds: `abilities.sql` (559, 595), `event_sets_sequences.sql` (set 15), `sequences.sql` (3, 15), `entity_templates.sql` (10, 24), `entity_templates_debug_area_roster.sql` (1395).
- Docs: `npc-ranged-weapon-fx-kismet.md`, `npc-ranged-weapon-fx-native.md`, `hit-reaction-pipeline.md`, `creature-animation-path.md`, `bindings-humanoid.md`, `nm-a02-sync.md`, `NM-C11.md`.
- Code: `crates/cell-combat/src/cell/abilities/use_ability/npc_weapon_nvps.rs`, `crates/cell-catalog/src/cell/spawner/tests/npc_ability_animation.rs`.
- Tool: `tools/upk_parser.py` as a library with a throwaway scratchpad walker (not committed). No Ghidra.

## Open items

1. Whether the `getAmmoType=false` NVP overrides the Kismet named var on the client. Next source: lab row V04-2, or a Ghidra read of the NVP apply `FUN_00d02140`.
2. Whether `pawn+0x3d2` receives the component `Weapon` byte for an NPC appearance. Next source: Ghidra `FUN_00ec0840` at `0x00ec08e5`, or a lab memory read.
3. 595 'Automatic Weapon Melee AA' (event set 300): `KIS-SA_Melee_Source` reads `singmelee` first (`randMelee` true); the SMG KD table lists no `singmelee` key, only `HM-TwoHanded_Melee_01` (`Melee1` → `sMAttack1`, export 1713 here). Whether the SMG melee falls through to `Melee1` is not traced. not-searched-exhaustively.
4. The hit intermittency (handoff 9.4, 9.16) is not explained by a missing clip: `TwoHanded` has every hit clip. It stays with V04-2.
5. The findings doc's "`sRecoil`/`cRecoil`" wording for Burst (F3) should be corrected in a docs packet.
