# Jaffa staff ranged presentation (NM-J13)

Research note for ability 584 (`Staff Auto Attack`, the Jaffa staff ranged
shot) as the Jaffa templates 34, 1380 and 1381 fire it. It adds what
[`staff-projectile.md`](staff-projectile.md) (NM-C08) lacks: the complete key
map of the eight `KD_WP-Jaffa` exports, the body component that binds them to
the staff, where `Muzzle` lives, the client-side impact timing, and the staff's
attach and transition data. Static reads of a local client copy; no live
client, no debugger. Labels follow work-packets-ad8.md section 2 rule R8.

## Sources and hashes

Client files were copied to a temp folder and parsed from the copy. Paths are
relative to the client root; hashes are SHA-256 of the original.

| Source | Bytes | SHA-256 | Used for |
|---|---|---|---|
| `SGWGame\CookedPC\Packages\Character\KD_WP-Jaffa.upk` | 254078 | `3CF58B12160CFA8321B7437C5E0CA70591ECA6A61655C668DA39D3F715700ECC` | KD exports 31, 77, 156, 233, 311, 389, 468, 546, 596, 597 and the melee KDs |
| `SGWGame\CookedPC\Packages\Character\WP-Jaffa.upk` | 6877741 | `22123B123D762304E918A160F85B2CF1369AFC5AB57806DC91161E1B042BDC2F` | body component 436, meshes, sockets, AnimSets, AnimTrees 405/406 |
| `SGWGame\CookedPC\Packages\Character\SGWAnimTrees.upk` | 1384145 | `871F710C1B48897DE53B19CF075032764EA7D657BA44614FD7BE0122DA4C68FD` | `JaffaAnimTree` attachment nodes 299-301 |
| `SGWGame\CookedPC\Packages\Character\BS_JaffaMale.upk` | 1988974 | `9E08B3942743341379A00584187C1682A4C3CF091DF16FC1FB821C4DD602D9A3` | socket `StaffActive`, bone `LHand7Rig` |
| `SGWGame\CookedPC\Packages\Character\NPC_Jaffa.upk` | 323289 | `17B9135AE7B94BD361A5F0A7AC8856E5FB8511C2871E66F83DA80FEC759C4552` | `LHand7Rig` on the named-NPC head meshes |
| `SGWGame\CookedPC\Packages\KIS-abilities_human.upk` | 5788178 | `EEA0AD485F0B7D3D5734B78B6E02CC303416DB1A95323785EC0F8EBA543C7971` | `KIS-SA_Sing_Source` (export 2614), `KIS-SA_Sing_Target` (export 2620) |
| `SGWGame\CookedPC\Packages\Character\VFX-Weapons.upk` | 36905934 | `9A5826E5E2A777787DF9B89AFBF9BA1E618A48D208214BAADD93A19BD573B24C` | hashed only; particle systems named by import path, not parsed |
| `db/resources/Abilities/Seed/abilities.sql` row 584 | repo | - | warmup 0, velocity 100, effect 646, event set 3 |
| `db/resources/Effects/Seed/effects.sql` row 646 | repo | - | effect event set 262 |
| `db/resources/Events/Seed/npc_master_events.sql` set 1644 | repo | - | sequences 3154, 2182, 2617, 2618, 2619, 2969 |
| `crates/resources/src/base/sequence_overrides.rs` 3154 | repo | - | `pfxDart` catalogue override |
| `crates/cell-combat/src/cell/abilities/use_ability/` (`sequence.rs`, `npc_weapon_nvps.rs`, `warmup/mod.rs`, `projectile_travel.rs`) and `damage_apply/hit_sequence.rs` | repo | - | what the server sends, and when |

Every client hash above equals the row for the same file in [../worknotes/nm-j02-build-identity.md](../worknotes/nm-j02-build-identity.md).

Export numbers are 1-based. Parsing used `tools/upk_parser.py` and
`tools/kismet_extractor.py` as libraries, with throwaway walkers outside git.

## 1. The staff's body component (new)

ORIGINAL CLIENT VERIFIED (static). `WP-Jaffa` export 436, BodyComponent
`WP_Staff_Plasma_4A`, is the component `npc_projectile_travel.sql` names for
584. Its fields:

- `Weapon = 3`, `AimProfileIndex = 4`; body sets: all six Goa'uld, human and
  Jaffa body sets.
- One `BodySockets` entry: slot `Weapon`, socket `StaffActive`, AnimTree
  `WP-Jaffa.JM_Staff_Master_Animtree` (export 406), skeletal mesh
  `JF-StaffWeapon_01` (export 531), no stance entries, no shared parent tree.
- Twenty `KismetData` entries, all on slot `Weapon`: the eight plasma-4A KDs
  below, `JF-Staff_Melee_01/02`, `JF-Equip_SX`, `JF-Unequip_SX`, the two
  recoil KDs, and six `MELSM` melee KDs.

## 2. KD_WP-Jaffa exports (Q1)

ORIGINAL CLIENT VERIFIED (static props). `SequenceEvent` is the KD's byte field,
not a server event id. Particle paths are the KD import paths.

| Export | Name | KeyName | SequenceEvent | Effect | Float | Sound | Anim names | Role |
|---|---|---|---|---|---|---|---|---|
| 31 | `JF-ChargeStart_Staff_Plasma_4A` | `ChargeStart` | 1 | `VFX-Weapons.Jaffa.WFX-StaffCharge` | - | `staff_plasma_1a/hand/chargeASR` | NameVar `Muzzle` | warmup charge at the muzzle |
| 468 | `JF-Sing_Staff_Plasma_4A` | `sing` | 2 | `VFX-Weapons.Jaffa.WFX-SerpentStaffMuzzleFlash` | 0.15 (sfx lead) | `staff_plasma_4a/atk/sing` | - | muzzle flash and fire sound |
| 546 | `JF-Tracer_Staff_Plasma_4A` | `Standard` | - | `VFX-Weapons.Jaffa.WFX-SerpentStaffTracer` | - | - | - | the bolt (ammo key `Standard`) |
| 77 | `JF-Hit_Staff_Plasma_4A` | `Hit` | 7 | `VFX-Weapons.Explosions.WFX-ExploPlasmaSmall` | 0.222 | `staff_plasma_4a/atk/hit` | `cHit`, `sHit` | normal hit |
| 233 | `JF-HitCrit_Staff_Plasma_4A` | `Hit` | 8 | same as 77 | 0.222 | `staff_plasma_4a/atk/hitCrit` | `cHitC`, `sHitC` | critical hit |
| 156 | `JF-HitCrit2x_Staff_Plasma_4A` | `Hit` | 9 | same as 77 | 0.222 | `staff_plasma_4a/atk/hitCrit` | `cHitC`, `sHitC` | double critical |
| 311 | `JF-HitGlance_Staff_Plasma_4A` | `Hit` | 10 | same as 77 | - | `staff_plasma_4a/atk/hitGlance` | - | glancing hit, no reaction anim |
| 389 | `JF-Miss_Staff_Plasma_4A` | `Hit` | 11 | none | - | `staff_plasma_4a/atk/miss` | - | miss: sound only |

The recoil pair, also on the slot: export 596 `Rec_StaffSing_Heavy_Loc`
(`RecoilLoc`, float 0.75, NameVar `xRecoilBlend`, controller
`RightHandRecoilController`, AnimTime 0.5, OutBlendTime 0.2) and export 597
`Rec_StaffSing_Heavy_Rot` (`RecoilRot`, controller
`RightHandRotRecoilController`, AnimTime 0.325, OutBlendTime 0.15).

Notes:

- ORIGINAL CLIENT VERIFIED. Export 31 names a `staff_plasma_1a` sound on a 4A
  weapon. Asset oddity only; 584 has warmup 0, so the charge KD is never
  reached by this ability.
- ORIGINAL CLIENT VERIFIED. The tracer KD 546 holds no speed or timing field.
  The bolt's speed lives only in the Kismet script (section 5).
- ORIGINAL CLIENT VERIFIED. In `KIS-SA_Sing_Target` the hit KD's float feeds
  the var titled `sfx lead` (#3079), the duration of Delay #904. After it the
  script plays the hit sound, the target's reaction one-shot (#1411/#1412,
  skipped when the target is the local player, #2368) and, when `showHitPfx`
  is true, the hit emitter. So 0.222 s is the hit's presentation lead.
- ORIGINAL CLIENT VERIFIED. The melee KDs on the same component use
  different keys (`singmelee`, `Hitmelee`, `Melee1`, `Melee2`, `equip`,
  `unequip`). No key collides with `sing`, `Standard` or `Hit`.

## 3. Muzzle (Q2)

- ORIGINAL CLIENT VERIFIED. Both `KIS-SA_Sing_Source` emitters (#2032 muzzle
  flash, #2033 bolt) carry `BoneName = Muzzle`, AttachTarget #3628 (titled
  `Equiped Weapon Mesh`). ComponentSlotAttachment #726 (slot `Weapon`) fills
  that var, so the attach target is the weapon mesh, not the character.
- ORIGINAL CLIENT VERIFIED. The weapon mesh is `JF-StaffWeapon_01` (body
  socket in section 1). Its five sockets (exports 572-576) are `LHand`,
  `LHandJaffa`, `LHandGM`, `LHandGF` and `LHandHF`, all on bone `LHand`. There
  is no `Muzzle` socket.
- ORIGINAL CLIENT VERIFIED. The name `Muzzle` (name index 987) occurs in the
  serialized data of all 39 staff and zat meshes (exports 530-568) and in
  every staff AnimSet's `TrackBoneNames`, including
  `JF-StaffWeapon_01_ClosedAnimset`/`OpenAnimset` (304/305) and
  `JM_Plasma_Staff_300_*` (366-368). STRONGLY INFERRED: `Muzzle` is a bone of
  the staff skeleton. Only bone names go into an AnimSet's track list.
- UNRESOLVED. How SGW's `SeqAct_SpawnEmitter` resolves `BoneName` (socket
  first and then bone, or bone only) was not decompiled. Either order finds
  the bone on this mesh. This refines H4 in `staff-projectile.md`: the name is
  not a socket, but a bone is there to attach to.
- Not the BodyComponent or the AnimTree. The body component names a socket
  only for the weapon's placement on the character (`StaffActive`). The weapon
  AnimTree 406 has no attachment node.

## 4. What draws the bolt today (Q3)

- CURRENT CIMMERIA IMPLEMENTATION. Sequence 3154 does not carry `pfxDart` in
  the `onSequence`. The server adds a category-1 catalogue entry that the
  client receives through the #840 resync (`sequence_overrides.rs`, nvps
  `pfxDart` =
  `VFX-Weapons.Jaffa.WFX-SerpentStaffTracer`). The `onSequence` itself
  carries only the sequence id and `getAmmoType=false`
  (`npc_weapon_nvps.rs`), with ImpactTime 0.0 (`sequence.rs`).
- ORIGINAL CLIENT VERIFIED (graph topology). `KIS-SA_Sing_Source` has exactly
  one event node, SeqEvent_ActionEnd #2425. With `getAmmoType=false`, #2203
  takes the False branch: #785 (`Standard`, KD 546) -> #788/#787 recoil ->
  #786 (`sing`, KD 468) -> #726 slot attachment -> Delay #886 (0.04 s) ->
  Delay #888 (sfx lead, 0.15 s from KD 468) -> SetObject #1713 (`tracer` :=
  `pfxDart` #3620) -> CompareObject #2362 (not Null) -> SpawnEmitter #2033.
  The value the slot lookup loads for `tracer` is overwritten by `pfxDart`
  before the spawn. So with the override the bolt is `WFX-SerpentStaffTracer`,
  the same asset KD 546 names. Without `pfxDart` the compare fails and no bolt
  spawns (NM-C08 H2).
  UNRESOLVED: whether the client binds a string NVP to the Object variable
  #3620 `pfxDart` is the NM-C12 R1 lab check (`npc_master_events.sql`
  comment), and the client plays 3154 only if its catalogue holds the entry
  (`sequence_overrides.rs` header); an id missing from the client's catalogue is a silent no-op.
- CURRENT CIMMERIA IMPLEMENTATION. Per 584 shot the server sends one caster
  `onSequence` (3154, event 1001) to the caster's witnesses. Warmup is 0, so
  no `Ability_Begin` goes out (`warmup/mod.rs`, `handle.rs:653`). After the
  travel delay it sends one target-hit `onSequence` (263 or 309-312,
  InstanceId 0, no NVPs, `hit_sequence.rs`). One send is the one the client's
  `Sing_Source` script would use for the bolt; the hit send is the one
  `Sing_Target` would use for the impact (STRONGLY INFERRED from the graph;
  not observed). TEST ONLY / NOT TESTED LIVE: server-side sends of 3154 are
  counted in `jaffa_melee_casts.rs`; no client observation backs the count.
- "Server sent" is not "client played". No capture shows the client drawing
  the bolt from this send.

## 5. Speed and impact timing (Q4)

- ORIGINAL CLIENT VERIFIED. Bolt velocity is the literal SeqVar_Float #3049 =
  10000.0 (no VarName, so no NVP can change it). With ImpactTime 0 the
  script computes impact time = distance / 10000 (#2277, #1054, #1296), floors
  it at 0.04 s (#2278/#3050) and feeds it to the particle system with the
  direction to the target's `hitSocket` (`Center`) (#1752, #1035, #1751). The
  frame comment on #2816 says tracers ignore the server's impact time.
- STRONGLY INFERRED. At the project's 100 UU per metre, 10000 UU/s is
  100 m/s, equal to 584's seed `velocity` 100 and to the
  `npc_projectile_travel.sql` speed.
- CURRENT CIMMERIA IMPLEMENTATION. The server defers damage and the hit
  `onSequence` by distance / 100 m/s, with no lead (`projectile_travel.rs`
  `defer_target_part`, `travel.delay(distance)`).
- STRONGLY INFERRED (no link between the Source and Target scripts was found
  in the two graphs). The client does not time the hit to the bolt. The hit is
  a separate
  server send, and the target script runs when it arrives. What lines the two
  up is two authored leads. STRONGLY INFERRED arithmetic, assuming equal
  network latency for both sends and ignoring frame time. Let t0 be the
  server's fire time and d the distance in metres:
  - The bolt spawns at t0 + 0.04 + 0.15 = t0 + 0.19 s (Delays #886 and #888)
    and reaches the target at t0 + 0.19 + d/100.
  - The hit `onSequence` leaves at t0 + d/100. The impact effect, sound and
    reaction appear 0.222 s later (section 2), at t0 + 0.222 + d/100.
  - So the impact shows about 0.03 s after the bolt lands. The server's
    lead-free delay matches the client's own leads.
- UNRESOLVED. #2033 also carries `SpawnDelay = 1.0`. If the client honours it
  as seconds, the bolt would spawn about 1 s later than above and land about
  1 s after its impact. Its runtime meaning is still open (NM-C08 C12).
- UNRESOLVED. The health change rides the server's damage path at
  t0 + d/100, 0.222 s before the visible impact. When the client shows it was
  not checked.

## 6. Placement and the OtoC/CtoO transitions (Q5)

ORIGINAL CLIENT VERIFIED (static props) unless marked.

- Right hand. The staff mesh attaches to the character socket `StaffActive`
  (body component 436). On the Jaffa male reference skeleton that socket is
  export 270 in `BS_JaffaMale`, on bone `Bip01_R_Hand`, offset
  (11.05, -3.69, -1.07).
- Left hand. `JaffaAnimTree` node 301, an `SGWAnim_Attachment` named
  `StaffAttachment`, binds `SocketName StaffActive` to
  `AttachmentBoneName LHandJaffa`, with `OffsetBone LHand7Rig`,
  `RotationBone Bip01_L_Hand`, `RightHandBone Bip01_R_Hand`,
  `TwistBone LForeTwist` and RightHandRotationOffset (788, 11283, 32675).
  `LHandJaffa` is the staff socket on bone `LHand`, offset (-0.3, -9.72, 2.45)
  (export 573). STRONGLY INFERRED: this places the left hand on the staff
  shaft while the staff rides the right hand. `LHand7Rig` is a bone on the
  twelve `BS_JaffaMale` meshes and on three `NPC_Jaffa` head meshes. Sibling
  nodes 299/300 (`2HandedAttachment`, socket `2HActive`, bones `LHandJaffa` /
  `LHandJaffaRX`) cover the two-handed socket.
- Transitions. Weapon AnimTree 406 (`JM_Staff_Master_Animtree`) has an
  `SGWAnim_MaskChooser` (527) with two choices, `Idle` (node 138, `Idle1`,
  looping) and `Transistion` (spelled so in the asset). The second is
  `SGWAnim_TransitionByStance` 529:
  - stance Combat 1 -> 2 with Weapon 3 plays `OtoC`; Combat 2 -> 1 with Weapon 3
  plays `CtoO`. UNRESOLVED: NM-J11 (`jaffa-weapon-mode.md`, Q4) reads Combat 1 as
  in combat and 2 as out of combat, so the direction of these two entries does
  not match the reading O = out of combat, C = combat. Either the letters mean
  something else (open, closed) or the entries are reversed; the clip data below
  is not enough to tell. Weapon 3 matches the body component's `Weapon = 3`.
- These clips play on the weapon mesh, not on the character. Neither
  transition changes the attach socket or the left-hand node; placement is
  the same before and after.
- Clip data. `JM_Plasma_Staff_300_Transition` (368): `CtoO` 0.467 s
  (14 frames), `OtoC` 0.333 s (10 frames). `JM_Bor_Staff_Transition`: `CtoO`
  0.367 s and `OtoC` 0.6 s, each with one `AnimNotify_SGWSound` at time 0
  (`staff_ice_1a/hand/arm`, `staff_ice_1a/hand/away`).
- Gap. The bound mesh `JF-StaffWeapon_01` has only
  `JF-StaffWeapon_01_ClosedAnimset` (304: `Idle1`, `1to2`) and `_OpenAnimset`
  (305: `Idle1`, `2to1`), with no `OtoC`/`CtoO`. The body component names no
  AnimSets. UNRESOLVED: which AnimSets the client binds to this weapon at run
  time. If only 304/305, the transition clips are missing on this staff.
- Asset oddity. The mesh's own tree 405 (`JF-StaffWeapon_01_Animtree`, not
  the one body component 436 binds) lists the same transition twice
  (Combat 1 -> 2 plays `2to1`) and has no reverse entry.
- Equip KDs. `JF-Equip_SX` (export 45, SequenceEvent 24, `cRXtoSM`/`sRXtoSM`,
  float 11) and `JF-Unequip_SX` (export 595, SequenceEvent 25,
  `cSMtoRX`/`sSMtoRX`) hold the character's ranged-to-staff-melee swap anims.
  Out of scope for 584.
- CURRENT CIMMERIA IMPLEMENTATION. The server announces `BSF_InCombat` on a
  fighting NPC before its first shot (`tests/npc_ai/combat_stance.rs`).
  ORIGINAL CLIENT VERIFIED (NM-J11 Q4, [jaffa-weapon-mode.md](jaffa-weapon-mode.md)):
  `BSF_InCombat` sets the pawn's Combat stance byte (`pawn+0x3D0`: 1 in combat,
  2 out). UNRESOLVED: that weapon AnimTree 406 reads that byte for `OtoC`/`CtoO`,
  and the entry direction (see above).

## 7. Defect candidates (duplicate projectile, damage or impact)

None of these is a confirmed cause; each is a candidate.

| Id | Candidate | Label |
|---|---|---|
| DC-1 | Set 1644 also maps sequences 2182 (event 1000), 2617 (1004), 2618 (1007) and 2619 (1006). These are the same `KIS-SA_Sing_Source` script without a `pfxDart` override. If any of those events is ever sent for 584 (a warmup above 0, or a new phase sender), the client would run the full source script again: a second muzzle flash, fire sound and recoil, and no bolt (the `pfxDart` compare fails). Today it is latent: warmup is 0 and no sender for 1004-1007 was found in `cell-combat`. | STRONGLY INFERRED (effect); CURRENT CIMMERIA IMPLEMENTATION (not sent today) |
| DC-2 | Effect 646's event set 262 maps 2008 (`Effect_Pulse_End`) to sequence 1805, again `KIS-SA_Sing_Source`. An effect-phase sender added later would give the same second flash and sound as DC-1. Latent: no effect-phase 2008 sender exists. | STRONGLY INFERRED (effect); CURRENT CIMMERIA IMPLEMENTATION (not sent today) |
| DC-3 | No duplicate bolt, damage or impact found on today's path: one caster send, one deferred hit per shot (`projectile_travel.rs`), and no KD key collision on the slot (section 2). | CURRENT CIMMERIA IMPLEMENTATION, ORIGINAL CLIENT VERIFIED (keys); TEST ONLY / NOT TESTED LIVE |
| DC-4 | Not a duplicate. If `SpawnDelay 1.0` is honoured, the bolt lands about 1 s after its impact effect (section 5). | UNRESOLVED |

## Answers

- Q1 (KD exports): ORIGINAL CLIENT VERIFIED. 31 is the warmup charge
  (`WFX-StaffCharge`, a 1A charge sound, at `Muzzle`); 468 is the muzzle flash
  and fire sound with a 0.15 s sfx lead; 546 is the bolt, `WFX-SerpentStaffTracer`,
  under ammo key `Standard`, with no timing; 77/233/156 are hit, crit and
  double crit (`WFX-ExploPlasmaSmall`, 0.222 s presentation lead, `cHit`/`sHit`
  or `cHitC`/`sHitC` reactions); 311 is a glance with no reaction anim; 389 is
  a miss, sound only. Recoil KDs 596/597 play on the right-hand controllers.
- Q2 (muzzle): ORIGINAL CLIENT VERIFIED that the staff mesh has no `Muzzle`
  socket. STRONGLY INFERRED that `Muzzle` is a bone of the staff skeleton (in
  every staff AnimSet's track list). The emitters attach to the weapon mesh
  that ComponentSlotAttachment returns. UNRESOLVED: the exact socket-or-bone
  lookup order in client code.
- Q3 (3154 / what draws the bolt): CURRENT CIMMERIA IMPLEMENTATION. 3154 names
  `pfxDart` only through the server's catalogue override, in the catalogue
  entry, not in the `onSequence`. One caster send per shot is the send whose
  script path (STRONGLY INFERRED from the graph) spawns the bolt at SpawnEmitter
  #2033; the target-hit send is the one whose script path plays the impact.
  Neither was observed on a client. UNRESOLVED: whether the client binds a
  string NVP to the Object variable #3620 `pfxDart` is the NM-C12 R1 lab check
  (`npc_master_events.sql` comment), and the client plays 3154 only if its
  catalogue holds the entry (`sequence_overrides.rs` header).
- Q4 (speed and timing): ORIGINAL CLIENT VERIFIED that the speed is a literal
  10000 UU/s (STRONGLY INFERRED 100 m/s). STRONGLY INFERRED: the client does not time the hit to
  the bolt; it plays the hit when the server's hit send arrives, plus 0.222 s.
  STRONGLY INFERRED: with the server's distance/100 m/s delay, the impact
  shows about 0.03 s after the bolt lands. UNRESOLVED while `SpawnDelay 1.0`
  is unexplained.
- Q5 (placement and transitions): ORIGINAL CLIENT VERIFIED. The staff rides
  `StaffActive` (`Bip01_R_Hand`), and `JaffaAnimTree` `StaffAttachment` puts
  the left hand on the staff's `LHandJaffa` socket through `LHand7Rig`.
  `OtoC`/`CtoO` are weapon-mesh clips chosen by the stance Combat byte with
  Weapon 3; they do not move the attachment. UNRESOLVED: the bound mesh
  `JF-StaffWeapon_01` has no `OtoC`/`CtoO` in its own AnimSets.

## What this does not settle

- What SGW's `SpawnDelay` does on `SeqAct_SpawnEmitter`, and the socket-or-bone
  lookup order for `BoneName`. Resolves with a decompile of the class's
  activation in `SGW.exe` (Ghidra).
- Which AnimSets the client binds to the weapon mesh at run time, and whether
  weapon AnimTree 406 reads the `Combat` stance byte (`BSF_InCombat` sets it:
  NM-J11). Resolves with a
  decompile of the body-socket attach path, or a client observation.
- Whether the client draws the bolt and the 0.222 s impact as computed here.
  Needs a lab observation of a Jaffa 584 shot (not in scope: no live client).
- When the client shows the health change relative to the visible impact.
- The `SequenceEvent` byte's meaning on the KDs (1, 2, 7-11, 24, 25) beyond
  the pattern seen here.
