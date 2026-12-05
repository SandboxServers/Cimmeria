# Straegis Titan restoration plan (NM-D06)

Status: TEST ONLY / NOT TESTED LIVE. Nothing here is live-verified. Docs only: no code, no seed.
Titan = template 79 (spawn 14320); Debug Area lineup 1570 shares the body.
Base: `origin/main` db93bfe41. Every export number is 0-based unless marked `#` (1-based KIS export, as in NY-54g). The index base was confirmed with `tools/upk_parser.py`: AnimSet 29, AnimTree 30, BodyComponent 31, BodySet 32 in `MOB_StraegisTitan.upk`. K01 edits.json takes a 1-based export (or a Package.Group.Object path): add 1 to every 0-based number in this file before writing it into edits.json (BodySet 32 becomes "export": 33).
Labels: each claim carries an evidence class and a status label (packet rule 10). Abbreviated labels are not used.

## 1. Baseline (cited, not re-derived)

- **NX-04** `docs/reverse-engineering/findings/straegis-titan-assets.md` §1-2. ORIGINAL CLIENT VERIFIED / Original asset verified. AnimSet `StraegisTitan_Anim` (29) with 12 sequences (17-28), none with notifies. AnimTree `MOB_StraegisTitan_Animtree` (30): `BlendBySpeed` to `sIdle1`, `sWalkF`, `sRunF` (`BlendBySpeed` (12) Idle → `AnimNodeBlendList` (13) → `AnimNodeSequence` (14) `sIdle1`). No `AnimNodeSlot` and no sequence-list player.
- **NX-04** §4. BodySet `BS_MOB_StraegisTitan` (32) holds `BodyMaterials`, `Physics` and `RefSkelMesh` only. `BodyStances` and `AnimationTreeName` are absent. BodyComponent `MOB_StraegisTitan00` (31): `BodyParticles` and `KismetData` count 0. Socket `Loot` on bone `Origin` (40). Physics box on bone `Leg01`.
- **NX-32d** `docs/reverse-engineering/findings/straegis-titan-animation-path.md` §2-4. ORIGINAL CLIENT VERIFIED / Original asset verified for the missing fields and the byte scan. The bind-pose result is STRONGLY INFERRED / Strongly inferred (U1). §3 gives the per-sequence paths. §4 gives the three-part client recipe; it is not cut before U1 and NR-41b H1 are answered.
- **NX-32d** §5. Client collision cylinder radius 34 UU, half-height 78 UU. The Titan's reach is 7.2 m (3.0 m plus the 4.2 m box half-width): STRONGLY INFERRED / Strongly inferred.
- **NX-32d** §6. `RotationRate` 20000 from `Engine.u` `Default__Pawn`, which is 109.86 degrees per second. Whether the client applies it to a remote NPC is UNRESOLVED (U5), narrowed by NM-T01 Q5 ([remote-yaw-filter.md](remote-yaw-filter.md#q5-u5-does-a-remote-pawns-yaw-also-go-through-rotationrate)): STRONGLY INFERRED that the client does not turn a remote pawn at `RotationRate`; the turn it draws is `SGWAvatarFilter`'s extrapolation of the yaw rows ([Q3](remote-yaw-filter.md#q3-render-delay-cadence-and-a-worked-60-fps-example)), neither a snap nor a `RotationRate` turn.
- **NX-05** `docs/reverse-engineering/findings/straegis-titan-vfx-and-tasker.md` §2-3, §6-8. ORIGINAL CLIENT VERIFIED / Original asset verified for the 17 particle systems, the `CreateTasker` (about 4.6 s) and `DetonateTasker` (about 3.3 s) timelines, and the absence of any tasker minion (display strings 8091, 8126, 8127 only).
- **NY-54g** `docs/reverse-engineering/findings/straegis-titan-beam-heart.md` §1-4. ORIGINAL CLIENT VERIFIED / Original asset verified for the graph. H3 is confirmed: `Effect_Source` aims the beam at the source. The target-aimed route is `KIS-SA_Beam_Source_Generic`. Heart, Base and Idle have no shipped carrier (D-NY18).
- **NY-54c** `docs/reverse-engineering/findings/creature-oneshot-activation.md` TL;DR and §5. A one-shot needs its node in the pawn's name cache, which the BodySet fills from `CachedNodeNames`. The Titan's BodySet caches none, so its one-shots play nothing. ORIGINAL CLIENT VERIFIED / Original asset verified (BodySet fact); STRONGLY INFERRED / Strongly inferred (the link). The Fighter and Beacon BodySets cache `Playback`.
- Cited: [worknotes/nm-d02-log-names.md](../worknotes/nm-d02-log-names.md) sections 1 and 2 (which field the server telemetry and the client log read).

## 2. Behaviour table

Verdicts: `server-row-possible`, `client-patch`, `server-code`, `unresolved`. "Server today" means the seed or test line named in the source finding; `titan_presentation.rs` and `titan_kit.rs` were read for section 4 only.

| # | Item | Client has (asset, export, base) | Server today | Verdict | Owner | Evidence / status |
|---|---|---|---|---|---|---|
| 1 | AnimSet and AnimTree | AnimSet `StraegisTitan_Anim` 29; AnimTree `MOB_StraegisTitan_Animtree` 30 (NX-04 §2) | No row can bind an AnimSet to the mesh (NX-32d §4) | client-patch | NM-K02 | ORIGINAL CLIENT VERIFIED / Original asset verified (assets); binding STRONGLY INFERRED / Strongly inferred |
| 2 | BodySet `AnimationTreeName` and `BodyStances` | Both absent on BodySet 32 (NX-04 §4) | No row can write them | client-patch | NM-K02 | ORIGINAL CLIENT VERIFIED / Original asset verified (absent); the field identity of +0x74 is STRONGLY INFERRED (U2) |
| 3 | Idle | `sIdle1` 25, 2.667 s, in the tree | None needed | client-patch | NM-K02 | ORIGINAL CLIENT VERIFIED / Original asset verified (tree); playing it is STRONGLY INFERRED / Strongly inferred |
| 4 | Walk and run | `sWalkF` 24, 2.0 s; `sRunF` 20, 2.0 s, both in the tree | None needed | client-patch | NM-K02 | As row 3 |
| 5 | Melee attack | `DMelee_FINAL` 27, 5.0 s, not in the tree | Seed one-shot 3030 (`sAnimOneShot`, `cAnimOneShot`) | client-patch | NM-K02 | ORIGINAL CLIENT VERIFIED / Original asset verified (sequence); play path STRONGLY INFERRED / Strongly inferred |
| 6 | Ranged attack (animation) | `DRAttack_FINAL` 28, 4.333 s, not in the tree | Seed one-shot 3031 (set 1551, see row 11) | client-patch | NM-K02 | As row 5 |
| 7 | Hit reactions | `sHit` 18, 1.3 s, not in the tree | No hit one-shot seeded (NX-32d §3) | client-patch | NM-K03 | ORIGINAL CLIENT VERIFIED / Original asset verified; play path STRONGLY INFERRED / Strongly inferred |
| 8 | Death | `Death` 21, 10.967 s, not in the tree; `Str-TitanDeath*` #35172-#35176 (NX-05 §2) | None | client-patch (death node UNRESOLVED, U3) | NM-K03 | ORIGINAL CLIENT VERIFIED / Original asset verified (sequence, systems); node UNRESOLVED |
| 9 | Phase transition | `DTransition` 17, 2.7 s, not in the tree | Seed one-shot 3034 | client-patch | NM-K03 | ORIGINAL CLIENT VERIFIED / Original asset verified; play path STRONGLY INFERRED / Strongly inferred |
| 10 | Tasker creation and detonation | `CreateTasker` 22, 5.633 s; `DentonateTasker_FINAL` 26, 4.333 s; `Str-TitanCreateTasker` #35171, `Str-TitanDetonateTasker` #35177 | Seed one-shots 3032 and 3033; no minion in the client | unresolved | none (architect) for the minion; the animation follows rows 1-6 | ORIGINAL CLIENT VERIFIED / Original asset verified (names, absence of minion); reading STRONGLY INFERRED / Strongly inferred |
| 11 | Ranged beam targeting | `Str-TitanRangedAttack` #35184 with `'beamtarget'`; `KIS-SA_Beam_Source_Generic` #2593 (`#`) | Seed 3031 in set 1551 uses `Effect_Source`, which aims at the source (NY-54g §1) | server-row-possible | Authored (NM-D13, #2195; block 1615, sequence 3125 and its override; TEST ONLY / NOT TESTED LIVE; beam lab rows owed) | ORIGINAL CLIENT VERIFIED / Original asset verified (graph); the new row is RECONSTRUCTED / Reconstructed; TEST ONLY |
| 12 | Heart and base effects | `Str-TitanHeart` #35178, `Str-TitanBase` #35169, `Str-TitanIdle` #35181; no socket, no `BodyParticles` (NX-04 §4) | None (NY-54g §3) | client-patch | NM-K04 (D-NM8) | ORIGINAL CLIENT VERIFIED / Original asset verified (systems); placement STRONGLY INFERRED / Strongly inferred |
| 13 | Damaged-phase effects | `Str-TitanHeartD` #35179, `Str-TitanIdleD` #35182 (no `BaseD`); `DIdle1` 23, `DRunF` 19 with no tree branch | Phase change at 50 % in `titan/phase.rs` spawns nothing (NY-54g §3) | client-patch (animation: NM-K03; particle: NM-K04) | NM-K03, NM-K04 | ORIGINAL CLIENT VERIFIED / Original asset verified (names, counts); the trigger is STRONGLY INFERRED / Strongly inferred |
| 14 | Melee reach | Client cylinder 34 UU (NX-32d §5); box half-width 4.2 m; reach 7.2 m | Row 79 reach 7.2 m (NX-32d §5) | server-code | NM-B03, NM-B04 | ORIGINAL CLIENT VERIFIED / Original asset verified (cylinder); reach 7.2 m STRONGLY INFERRED / Strongly inferred |
| 15 | Combat log and ability identification | Not in the four findings or NY-54c | Not read | unresolved | NM-E05 to NM-E07 | UNRESOLVED (NM-D06). The method is in worknotes/nm-d02-log-names.md section 1 (NM-D02); the Titan name pairing stays UNRESOLVED |
| 16 | Target portrait and bars | Not in the cited sources | Not read | unresolved | NM-A04, A08, A13, K06 (step-3 candidates, not checked) | UNRESOLVED (NM-D06) |
| 17 | Combat reset and effect cleanup | `SeqEvent_EffectRemoved` #2526 end branch (NY-54g §3); `SetObject` #1704 clears pfx1 (NX-05 §4.2) | Self-applied loop not seeded | server-code | NM-A12, B08 | ORIGINAL CLIENT VERIFIED / Original asset verified (nodes); whether the end ends a loop is UNRESOLVED (NY-54g OQ6) |

## 3. Edit lists

Columns: # | package | export path | export index and base | property | array index | value read | value wanted | K01 variant | evidence / status. The K01 contract is in `work-packets-k1.md`. `absent` means the property is missing today.

### 3.1 NM-K02 (items 1-6)

| # | package | export path | export index and base | property | array index | value read | value wanted | K01 variant | evidence / status |
|---|---|---|---|---|---|---|---|---|---|
| E1 | `MOB_StraegisTitan.upk` | `MOB_StraegisTitan.BS_MOB_StraegisTitan` | 32, 0-based | `AnimationTreeName` | none | absent | `MOB_StraegisTitan.MOB_StraegisTitan_Animtree` | `none fits: K01 has no string variant (the client reads AnimationTreeName as an FString, NX-32d §1; the tag type is STRONGLY INFERRED)` | ORIGINAL CLIENT VERIFIED / Original asset verified (absent); value and field identity STRONGLY INFERRED / Strongly inferred (U2) |
| E2 | `MOB_StraegisTitan.upk` | `MOB_StraegisTitan.BS_MOB_StraegisTitan` | 32, 0-based | `BodyStances` | 0 | absent | one entry: stance bytes (0, 0, 0); AnimSet `StraegisTitan_Anim` (29). Remaining fields UNRESOLVED (the parser decodes names only) | `none fits: struct array, no own donor` | ORIGINAL CLIENT VERIFIED / Original asset verified (absent); fields UNRESOLVED. The Fighter's row is not a donor (rule 6). The full value cannot be written yet |
| E3 | `MOB_StraegisTitan.upk` | `MOB_StraegisTitan.MOB_StraegisTitan_Animtree` | 30, 0-based | AnimTree nodes | n/a | no `PlaybackChooser`, no `Playback` | new AnimNodeBlendList `PlaybackChooser` with Child1 = node 12 (`BlendBySpeed`) and Child2 = new `SGWAnim_SequenceListPlayer` `Playback`; parent: either between `AnimTree` 30 and `BlendBySpeed` 12 (ScavDog layout, NX-32d §4 part 3), or as a second child of the Idle `AnimNodeBlendList` 13 (NX-04 §2, STRONGLY INFERRED); the choice is UNRESOLVED (NR-41b H1) | `none fits: needs a new export` (node class, parent, child index, node name as stated) | STRONGLY INFERRED / Strongly inferred (ScavDog layout). NR-41b H1: this layout alone plays nothing; `MaskChooser` and `MaskStyleChooser` are also needed (NR-41b U1 open). The architect rules on new exports (D-NM27) |
| E4 | `MOB_StraegisTitan.upk` | `MOB_StraegisTitan.BS_MOB_StraegisTitan` | 32, 0-based | `CachedNodeNames` | none | absent | `["Playback"]`; it must name the node from E3 | `NameArray` | ORIGINAL CLIENT VERIFIED / Original asset verified (absent); the cache rule STRONGLY INFERRED / Strongly inferred (NY-54c §5) |

Notes for K02: `DMelee_FINAL` and `DRAttack_FINAL` are already in AnimSet 29, so they need no edit. They play only after E2, E3 and E4. The sequences and the walk and run rows need E1 and E2 only.

### 3.2 NM-K03 (items 7-9 and the animation part of 13)

| # | package | export path | export index and base | property | array index | value read | value wanted | K01 variant | evidence / status |
|---|---|---|---|---|---|---|---|---|---|
| E5 | `MOB_StraegisTitan.upk` | `MOB_StraegisTitan.BS_MOB_StraegisTitan` | 32, 0-based | `CachedNodeNames` | none | absent | `["Playback"]`, identical to E4; no new name is needed (E8 reuses `Playback`). If U3 later adds a `Death` node, K03 replaces the array with `["Playback", "Death"]` | `NameArray` | As E4 |
| E6 | `MOB_StraegisTitan.upk` | `MOB_StraegisTitan.MOB_StraegisTitan_Animtree` | 30, 0-based | death node | n/a | no death node | node `Death`; class, parent and child index UNRESOLVED (U3) | `none fits: needs a new export` (node class: sequence-list player by analogy, UNRESOLVED; parent: UNRESOLVED; child index: UNRESOLVED; node name `Death`) | UNRESOLVED (U3). Death 21 (10.967 s) has no node in any shipped tree for the Titan |
| E7 | `MOB_StraegisTitan.upk` | `MOB_StraegisTitan.MOB_StraegisTitan_Animtree` | 30, 0-based | D-locomotion branch | n/a | no `D*` branch | branch for `DIdle1` 23 and `DRunF` 19; class, parent and child index UNRESOLVED (U3) | `none fits: needs a new export` | UNRESOLVED (U3). The tree has no `D*` branch (NX-32d §3) |
| E8 | `MOB_StraegisTitan.upk` | `MOB_StraegisTitan.MOB_StraegisTitan_Animtree` | 30, 0-based | hit and phase one-shots | n/a | none | `sHit` 18 and `DTransition` 17 use the `Playback` node from E3 | n/a: no edit of its own; the one-shots use the E3 node, so the new export is counted once, under E3 | ORIGINAL CLIENT VERIFIED / Original asset verified (sequence); play path STRONGLY INFERRED / Strongly inferred. No hit one-shot row is seeded (server gap for the architect) |

E4 and E5 write one property; K02 and K03 apply E4 once, and a K03 edit is needed only if E6 gets a node name.

### 3.3 NM-K04 (item 12 and the particle part of 13; D-NM8, separate from the body animation)

| # | package | export path | export index and base | property | array index | value read | value wanted | K01 variant | evidence / status |
|---|---|---|---|---|---|---|---|---|---|
| E9 | `MOB_StraegisTitan.upk` | `MOB_StraegisTitan.MOB_StraegisTitan00` (BodyComponent) | 31, 0-based | `BodyVisuals[0].BodyParticles` (a field of the `BodyVisuals` element, not a property of the component; NM-K04 cut 2026-12-02) | none | count 0 (absent) | Heart and Base entries naming `Straegis-VFX.Str-TitanHeart` and `Straegis-VFX.Str-TitanBase`; for row 13, `Str-TitanHeartD` and `Str-TitanIdleD`; sockets UNRESOLVED (D-NY18 design; open question 7 of NY-54g) | `none fits: struct array, no own donor` | ORIGINAL CLIENT VERIFIED / Original asset verified (count 0); socket names UNRESOLVED |
| E10 | `MOB_StraegisTitan.upk` | `MOB_StraegisTitan.MOB_StraegisTitan00` (BodyComponent) | 31, 0-based | `KismetData` | none | count 0 (absent) | UNRESOLVED: no shipped Kismet spawns the Heart or Base (NY-54g §3); dropped by NM-K04, not needed because `BodyParticles` is always on | `none fits: struct array, no own donor` | ORIGINAL CLIENT VERIFIED / Original asset verified (count 0); value UNRESOLVED |
| E11 | `MOB_StraegisTitan.upk` | `MOB_StraegisTitan.Mesh_StraegisTitan` (SkeletalMesh) | 39, 0-based | `Sockets` | 1 | `Loot` on bone `Origin` (export 40 only) | new sockets `Heart` on `Bone_Heart` and `Base` on `Origin`, no offset (RECONSTRUCTED by NM-K04; graded at the lab-load) | `none fits: needs a new export` (SkeletalMeshSocket, parent 39, names and bones UNRESOLVED) | ORIGINAL CLIENT VERIFIED / Original asset verified (sockets); names UNRESOLVED |

The server-only option (`KIS-SA_Effect_Target` on `Origin`, NY-54g §3) is not an edit. It is optional and lab-gated: RECONSTRUCTED / Known limitation.

## 4. Beam rows for NM-D13

Restated from NY-54g §2 (not re-derived):

- Event set 1615 "Straegis Titan Ranged Attack (target beam)".
- Sequence 3125 `KIS-abilities_human.KIS-SA_Beam_Source_Generic` on event 1001.
- NVPs `pfxBeam` = `Straegis-VFX.Str-TitanRangedAttack` and `abilityDelay` = `0`.
- `event_sets_sequences` (1615, 3125).
- Ability 3501: `event_set_id` 1551 becomes 1615 (`db/resources/Abilities/Seed/abilities_straegis_titan.sql`).
- Labels: ORIGINAL CLIENT VERIFIED / Original asset verified (KIS path and NVP names); the rows are RECONSTRUCTED / Reconstructed; TEST ONLY.

Constraints (NY-54g §2):

1. The server keys sequences by `(event_set_id, event_id)` (`crates/cell-catalog/src/cell/spawner/abilities.rs`). 3125 and 3031 both use event 1001, so they cannot share set 1551. Repoint 3501 to 1615 (preferred).
2. A `SEQUENCE_OVERRIDES` entry for 3125 is needed in `crates/resources/src/base/sequence_overrides.rs`.
3. `titan_presentation.rs` (L7-26) hard-codes sets 1550-1554 and sequences 3030-3034 and queries only those ranges, so adding 1615 and 3125 and leaving 1551 and 3031 in place does not break it (CURRENT CIMMERIA IMPLEMENTATION / Not tested). `titan_kit.rs:13` hard-codes ability 3501 on set 1551, so repointing 3501 to 1615 fails it and its constant must become 1615. Neither that test, `abilities_straegis_titan.sql` nor `sequence_overrides.rs` is in NM-D13's Files list (`work-packets-d3.md` L20): the architect must add them, or choose the `npc_ability_presentation.sql` route that list does name. Owner: architect.
4. Contract C3 (`work-packets.md` L54-60): NM-D13 owns event set 1615 and sequence 3125 only, in `db/resources/Events/Seed/creature_v2_events.sql`; any further event set or sequence in this route needs a new C3 block (architect).

Answers:

**(a) Aim gate (D-NM4).** UNRESOLVED (U5), narrowed by NM-T01 Q5 ([remote-yaw-filter.md](remote-yaw-filter.md#q5-u5-does-a-remote-pawns-yaw-also-go-through-rotationrate)): STRONGLY INFERRED that the client does not turn a remote pawn at `RotationRate`; the turn it draws is `SGWAvatarFilter`'s extrapolation of the yaw rows ([Q3](remote-yaw-filter.md#q3-render-delay-cadence-and-a-worked-60-fps-example)), neither a snap nor a `RotationRate` turn. U5 stays open until the NM-V07 lab grid confirms it. The beam aims at the target dummy, but its start point is the Titan's muzzle offset relative to the actor's origin and facing (NY-54g §2; NX-05 §3 offsets (900, 0, -200) and (700, 0, -200)). It spawns 1.0 s after `ActionEnd` (`SpawnDelay`, `abilityDelay` 0). A turn of 180 degrees at `RotationRate` takes 1.64 s (180 / 109.86, RECONSTRUCTED arithmetic). Before NM-T01 the two readings were a `RotationRate` turn (a target behind the Titan gets a beam from the wrong side, so a gate is needed) and a snap to the sent yaw (no client-side gate). NM-T01 makes both unlikely: the drawn yaw follows the yaw rows about one row (100 ms) late ([Q3](remote-yaw-filter.md#q3-render-delay-cadence-and-a-worked-60-fps-example)), STRONGLY INFERRED until NM-V07. Probe line for NM-V03: watch `Rotation` of a turning NPC across ticks, and read the beam's spawn yaw (U5).

**(b) Open question 5 (NY-54g).** UNRESOLVED. Once 3501 uses 3125, `DRAttack_FINAL` loses its carrier (3031; NY-54g §2 constraint 4). Option: a second event in set 1615, for example `ActionBegin`, with `Effect_Source`, `useAnims` 1 and no particle. The map is keyed by `(event_set_id, event_id)` (`abilities.rs:53-81`, CURRENT CIMMERIA IMPLEMENTATION / Not tested), so set 1615 can hold a second event with an `event_id` other than 1001 (the `ActionBegin` event id is not stated in NY-54g and must be read from `KIS-SA_Effect_Source`'s start events, #2400). The second sequence needs its own id, and C3 gives NM-D13 only 3125: the architect assigns an id or records a limitation. Even with a carrier, the attack plays only after E3 and E4. Owner: architect (design and map check).

**(c) Field 7 timing.** ORIGINAL CLIENT VERIFIED / Original asset verified for the values: `abilityDelay` 0 and `SpawnDelay` 1.0 s (NY-54g §2). A non-zero delay, if one is ever needed, comes from the clip length: `DRAttack_FINAL` is 4.333 s (NX-04 §2). No universal delay is used (D-NM5, D-NM6). RECONSTRUCTED / Reconstructed for that use.

## 5. Missing resources

| Resource | Where looked | Owner |
|---|---|---|
| `PlaybackChooser` and `Playback` nodes | `MOB_StraegisTitan.upk` export table (NX-04 §1-2); no other package names the tree (NX-32d §2) | architect (D-NM27) |
| Death node; `D*` locomotion branch | NX-04 §2; NX-32d §3 (U3) | architect |
| Heart, Base and Idle sockets; `BodyParticles` and `KismetData` entries | NX-04 §4; NY-54g §3 and §4 | NM-K04 with D-NY18 |
| `Center` and `Muzzle` bone or socket names | Mesh sockets (NX-04 §4); NY-54g §4 | architect |
| Titan `Weapon` slot data for `KIS-SA_Beam_Source` | Titan and Straegis packages (NX-05 §5); NX-07 owns it | NX-07 |
| Hit-reaction one-shot row | No row seeded (NX-32d §3) | architect (server row) |
| Tasker minion creature | No package, mesh or template; name strings 8091, 8126, 8127 only (NX-05 §6) | architect |
| Server collision cylinder for the Titan | Package has none (NX-04 §4) | UNRESOLVED |
| `BodyStances` fields beyond the key and AnimSet | `tools/upk_parser.py` names only | parser work (not in this packet) |
| Trigger for `HeartD` and `IdleD` | Client and seeds show none (NY-54g §3) | architect |

## 6. Open items

- **U1** (NX-32d). Does the live Titan have no AnimTree and zero AnimSets? Probe line for NM-V03: mesh `+0x2a0` (expect null), AnimSet count `+0x2fc` (expect 0), and a screenshot of the pose.
- **U2** (NX-32d). Is BodySet `+0x74` the `AnimationTreeName` property? Probe line for NM-V03: read `+0x74` on the Fighter's BodySet. Default-tree conflict: [turning-creatures.md § 2.15](../registry/turning-creatures.md#215-templates-79-and-1570-straegis-titan-walker-multi-legged).
- **U3** (NX-32d). How were `Death`, `DIdle1` and `DRunF` meant to play? Blocks E6 and E7.
- **U4** (NX-32d). Compressed packages were not scanned.
- **U5** (NX-32d). Does the client turn a remote NPC at `RotationRate`? Blocks answer (a). Narrowed by NM-T01 Q5 ([remote-yaw-filter.md](remote-yaw-filter.md#q5-u5-does-a-remote-pawns-yaw-also-go-through-rotationrate)): STRONGLY INFERRED that the client does not turn a remote pawn at `RotationRate`; the turn it draws is `SGWAvatarFilter`'s extrapolation of the yaw rows (Q3), neither a snap nor a `RotationRate` turn. U5 stays open until the NM-V07 lab grid confirms it.
- **NR-41b H1 and U1; NX-07 U5** (mask nodes). Block E3.
- **NY-54g OQ5, OQ6, OQ8.** Answer (b); the loop end; the beam end lag (probe line T-BM).
- **Row 15.** The method is in worknotes/nm-d02-log-names.md section 1 (NM-D02).
- **Row 16.** Not covered by the cited sources.
- **Row 10 minion.** Architect ruling.
- Repoint of 3501: `titan_kit.rs:13`, the ability seed and `sequence_overrides.rs` are outside NM-D13's Files list (architect).
- K01 needs a string variant, or K02 records a limitation; architect, with D-NM27.
- **New exports** (E3, E6, E7, E11). Architect ruling under D-NM27: extend K01 through `crates/upk/src/patcher/object_clone.rs`, or record a limitation.
