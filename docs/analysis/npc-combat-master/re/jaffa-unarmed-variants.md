# Jaffa unarmed variants: Hand2Hand clips, the Bull rally cue, and templates 92, 189, 143, 144 (NM-J14)

Type: research record (analysis). Packet NM-J14, Addendum 8 wave J1a ([work-packets-ad8.md](../work-packets-ad8.md) § 5.4). Research only: no code, no seed change, no lab, no live client. Every row below is a package read or a repo read; nothing here was observed in game unless it says player-reported.

## Sources and hashes

Client files were read from a local client copy, copied to a temporary folder and parsed there with `tools/upk_parser.py` (`PackageReader`) and a throwaway script outside git. Paths are relative to the client root (`Stargate Worlds-QA\Working`).

| # | Client file | Bytes | SHA-256 |
|---|---|---|---|
| S1 | `SGWGame\CookedPC\Packages\Character\JM_Animation.upk` | 14278016 | `07BD23774A47F00AFD1F5BFEC31301C63D522A2097AEE2544A40F67938B55F49` |
| S2 | `SGWGame\CookedPC\Packages\Character\JF_Animation.upk` | 13617769 | `4F8BF58715A2CA29413A62D8AA2A9F792E626B04CABBD006297FE5AD5600C6FC` |
| S3 | `SGWGame\CookedPC\Packages\Character\BS_JaffaMale.upk` | 1988974 | `9E08B3942743341379A00584187C1682A4C3CF091DF16FC1FB821C4DD602D9A3` |
| S4 | `SGWGame\CookedPC\Packages\Character\BS_JaffaFemale.upk` | 1284866 | `E10683A96130244DC16FE679FC2FB4BF0CADBE1A70CB5C4E5A3DB3C44507EA76` |
| S5 | `SGWGame\CookedPC\Packages\Character\KD_WP-Human.upk` | 355111 | `BE57CFBDF9E8AE81A3BCD17E351E68D8783677EC228F9C529DED4763631A7B91` |
| S6 | `SGWGame\CookedPC\Packages\Character\WP-Human.upk` | 20425743 | `7A4056D7FB169BF5830B54C3586737B2FB09B3C2650F35EA8849E99BB5F5BE11` |
| S7 | `SGWGame\CookedPC\Packages\Character\KD_WP-Jaffa.upk` | 254078 | `3CF58B12160CFA8321B7437C5E0CA70591ECA6A61655C668DA39D3F715700ECC` |
| S8 | `SGWGame\CookedPC\Packages\KIS-abilities_human.upk` | 5788178 | `EEA0AD485F0B7D3D5734B78B6E02CC303416DB1A95323785EC0F8EBA543C7971` |
| S9 | `SGWGame\CookedPC\Packages\Character\NPC_Jaffa.upk` | 323289 | `17B9135AE7B94BD361A5F0A7AC8856E5FB8511C2871E66F83DA80FEC759C4552` |

Every client hash above except `WP-Human.upk` (S6) equals the row for the same file in [../worknotes/nm-j02-build-identity.md](../worknotes/nm-j02-build-identity.md); J02 has no row for `WP-Human.upk`, so that hash is this note's own.

S6-S9 were copied and hashed for traceability; their facts used here come from the cited findings (S6 export 74, S7 "no Hand2Hand entry", S8 sequences 346/1845), which this pass did not re-derive. Export numbers are 0-based `upk_parser` indexes, as in [aggro-donors.md](../registry/aggro-donors.md) § 5.

Repo sources: [nm-u14-bull-jaffa.md](../worknotes/nm-u14-bull-jaffa.md), [jaffa-family.md](../npc/jaffa-family.md) V3/V5/V6/V9, [assignment-proposals-jaffa.md](../registry/assignment-proposals-jaffa.md), [aggro-donors.md](../registry/aggro-donors.md) § 5, [audit/jaffa-set390.md](../audit/jaffa-set390.md), [audit/jaffa.md](../audit/jaffa.md), [creature-animation-path.md](../../../reverse-engineering/findings/creature-animation-path.md), [reference-npc-presentation.md](../../../reverse-engineering/findings/reference-npc-presentation.md), [npc-ranged-weapon-fx-native.md](../../../reverse-engineering/findings/npc-ranged-weapon-fx-native.md), `db/resources/Entities/Seed/entity_templates.sql` (lines 155, 208, 229, 325, 328, 340, 662) and `npc_aggro_presentation.sql`.

## 1 Both Jaffa body sets share one stance table

The tagged `BodyStances` arrays decode to the same nine rows on both bodies (S3 export 52 `BS_JaffaMale`, S4 export 38 `BS_JaffaFemale`). ORIGINAL CLIENT VERIFIED.

| Row | AnimationSet | Combat | MeleeDistance | Weapon |
|---|---|---|---|---|
| 0 | Generic | 0 | 0 | 0 |
| 1 | Relaxed | 2 | 0 | 0 |
| 2 | OneHanded | 0 | 0 | 1 |
| 3 | TwoHanded | 0 | 0 | 2 |
| 4 | Hand2Hand | 1 | 0 | 4 |
| 5 | StaffMelee | 0 | 1 | 3 |
| 6 | StaffRanged | 0 | 2 | 3 |
| 7 | StaffShared | 0 | 0 | 3 |
| 8 | Knife | 0 | 0 | 5 |

Both bodies list `DefaultComponents` = `WP-Human.WP_HandToHand_1A`, `BS_HumanMale.BS_HM_VOXSlot_00` (ORIGINAL CLIENT VERIFIED; the female body was not recorded before this pass). The female body's stance table was UNRESOLVED in [audit/jaffa-set390.md](../audit/jaffa-set390.md) line 32 (NM-C04); it is now read and identical to the male one.

Which rows load follows the union rule of `FUN_00e7b4c0` (keys matched against `pawn+0x3d0..0x3d2`, 0 is a wildcard; [creature-animation-path.md](../../../reverse-engineering/findings/creature-animation-path.md)). Generic (row 0) always loads. Hand2Hand needs Combat 1 (in combat) and Weapon 4. `pawn+0x3d2` is written from `CompositedAppearanceProxy+0x34`, which `FUN_00ebe840` fills from the appearance job (`job[0x1e]`), with a default of 4 at `0x00ec08e5` ([npc-ranged-weapon-fx-native.md](../../../reverse-engineering/findings/npc-ranged-weapon-fx-native.md) line 70). So an unarmed Jaffa in combat loads Generic + Hand2Hand: STRONGLY INFERRED. Two gaps keep it from VERIFIED: what value `job[0x1e]` takes for a component list with no weapon (or with only `WP_HandToHand_1A`), and the address map's note that the proxy ctor `0x00ec0680` sets `+0x34 = 0`, which has to be reconciled with "default 4" (address-map.md line 948 against line 70 of the finding). The second gap is closed by NM-J11 Q4 ([jaffa-weapon-mode.md](jaffa-weapon-mode.md)): `FUN_00ec0840` stores 4 when `+0x34` is 0, so ctor 0 and default 4 agree. The first gap (what `job[0x1e]` holds for a Jaffa with no weapon) is still open (see the last section).

## 2 Q1: the four Hand2Hand attack clips

Read from the `Hand2Hand` AnimSet of each body's animation package (S1 AnimSet export 1747, S2 AnimSet export 1752). Name is the `SequenceName` property; length is `SequenceLength` in seconds; `RateScale` is 1.0 on every clip. ORIGINAL CLIENT VERIFIED.

| Clip | JM_ export | JM_ length (frames) | JF_ export | JF_ length (frames) |
|---|---|---|---|---|
| `sMAttack1` | 1101 | 0.633 s (19) | 1128 | 0.633 s (19) |
| `sMAttack2` | 1091 | 0.667 s (20) | 1114 | 0.667 s (20) |
| `sMAttack3` | 1139 | 0.900 s (27) | 1121 | 0.900 s (27) |
| `sMAttack4` | 1146 | 0.667 s (20) | 1108 | 0.667 s (20) |

The frame counts give 30 frames per second on all eight clips. Hand2Hand has no `cMAttack*` (crouch) attacks and no `RAttack*` clips; it does hold the hit set `sHit` (JM 0.433 s, JF 0.467 s), `sHitS`/`cHitS` (1.0 s both), `sHitC`/`cHitC`, knock-down `sHitKD_*`, `sStunned`, and `sDeath1`/`sDeath2` with poses (JM `sDeath1` 2.333 s, JF 1.900 s). ORIGINAL CLIENT VERIFIED. This closes the "female stance set is not traced" and "Death not traced" rows of [audit/jaffa-set390.md](../audit/jaffa-set390.md) at the asset level only; which death the client picks is not settled here.

The Kismet side names the same four clips. `KD_WP-Human` (S5) exports 218-221 are `HM-Hand2Hand_Melee_01..04` with key names `Melee1..Melee4` and name vars `sMAttack1..sMAttack4`; only `_01` (and `_Melee_Info`, export 222, key `MeleeInfo`) also carries the slot name `Top`. Export 788 `HM-Sing_MELH2H` has key `singmelee` and the sound string `melee_gen/h2h/miss`. ORIGINAL CLIENT VERIFIED. Exports 220 and 221 were not listed in [reference-npc-presentation.md](../../../reverse-engineering/findings/reference-npc-presentation.md); they are new here. No Jaffa-specific Hand2Hand KD exists (`KD_WP-Jaffa` has none; earlier finding, not re-derived).

## 3 Q2: template 82 Bull Jaffa

Seed (`entity_templates.sql:155`): body `BS_JaffaMale.BS_JaffaMale`, `AR_J_Bull` armour and the five `BS_JM_*_00` parts, no `WP` component, `weapon_item_id` NULL, set 390, event set 570, faction 10, skin_tint -52773120. CURRENT CIMMERIA IMPLEMENTATION (armour and missing weapon are EARLIEST LEGACY DATA per [audit/jaffa-set390.md](../audit/jaffa-set390.md) line 50).

What set 390 / ability 733 / sequence 346 resolve to on this body:

| Step | Value | Label |
|---|---|---|
| Set 390 | {733 `Fists Melee AA`} | set STRONGLY INFERRED (D-NR6); row EARLIEST LEGACY DATA |
| 733 event set 300, event 1001 | sequence 346 `KIS-abilities_human.KIS-SA_Melee_Source`, no NVP rows | ORIGINAL CLIENT VERIFIED (prior findings) |
| 733 event set 300, event 1002 | sequence 2959 `KIS-SA_Effect_Source` | ORIGINAL CLIENT VERIFIED (prior findings) |
| Weapon KD the Melee source reads | the body default `WP_HandToHand_1A` KD: `singmelee` (miss sound), then `Melee1..Melee4` | the default component is ORIGINAL CLIENT VERIFIED; that 82 uses it because it carries no `WP` component is STRONGLY INFERRED ([reference-npc-presentation.md](../../../reverse-engineering/findings/reference-npc-presentation.md) line 239) |
| Clips played | `sMAttack1..sMAttack4` from JM_ `Hand2Hand`, 0.633-0.900 s (§ 2) | STRONGLY INFERRED (needs the Hand2Hand stance load of § 1 and the key order of `KIS-SA_Melee_Source`, nm-d09a open item 3) |
| Hit sound on a whiff | `melee_gen/h2h/miss` | STRONGLY INFERRED |

Tester evidence is consistent with this chain: Z14 graded "fist animation" PASS on spawn 14363 (handoff 9.7, [audit/jaffa-set390.md](../audit/jaffa-set390.md) line 46). That is player-reported and does not say which of the four clips played.

The one-time aggro cue: `npc_aggro_presentation (82, 792, 1001)`, seeded 2026-12-06 (NM-S03c, `9bbb40868`). Set 792 event 1001 is sequence 1845 `KIS-SA_Effect_Source` with `cAnimOneShot`/`sAnimOneShot` = `xSignalRally` ([aggro-donors.md](../registry/aggro-donors.md) § 5). `xSignalRally` is JM_ export 1040 in the `Generic` AnimSet, 1.433 s (43 frames); JF_ export 1068, same length. ORIGINAL CLIENT VERIFIED (asset). The other signal clips in Generic are `xSignalWatch` (JM 1.400 s), `xSignalPoint` (1.367 s) and `xSignalFreeze` (2.667 s); none of them is in the cue.

Is `xSignalRally` the rally gesture the player saw? The Dec 7 player report says the Bull Jaffa "raises its right hand in a gesture resembling a rally or gathering signal when attacking". Evidence for: the cue row for 82 merged the day before the report; the clip name is literally "signal rally"; it sits in Generic, the one AnimSet that loads in every stance; the four Hand2Hand attack clips are fist swings by name and no Hand2Hand clip is a signal. Evidence it is not proven: the build the player ran is not recorded; nobody has watched the clip play to match it to "right hand raised"; and the server sends the cue once per combat-entry edge (`combat_stance.rs:134`, CURRENT CIMMERIA IMPLEMENTATION), so "when attacking" would mean the first swing of a fight, not every swing. The match is a candidate (STRONGLY INFERRED), not ORIGINAL CLIENT VERIFIED, and not established as the cause. A lab read (one fight, first swing versus later swings, with a client sequence log) would settle it.

## 4 Q3: templates 92, 189, 143, 144

| Tid | Body set | Weapon component | Kit (ability set) | Faction | Seed line |
|---|---|---|---|---|---|
| 92 Hyena Jaffa | `BS_JaffaMale` + `AR_J_Hyena` | `WP-Human.WP_HandToHand_1A` | 390 {733} | 10 | 208 |
| 189 Castle_PraxisJaffa_Standoff | `BS_JaffaMale` + `AR_J_Praxis` | none | 4 {584 Staff AA, 710 Staff Melee} | 3 | 662 |
| 143 Ra's Officer (name 8920) | `BS_JaffaMale` + `AR_J_Ra` (`RH101` head) | none | 390 {733} | 10 | 328 |
| 144 Ra's Jaffa (name 7455) | `BS_JaffaMale` + `AR_J_Ra` | none | 390 {733} | 10 | 340 |

All four have `weapon_item_id` NULL and event set 570. CURRENT CIMMERIA IMPLEMENTATION (seed read).

**92.** Its explicit component is the very object the body already lists as default (§ 1), and that object has no mesh, only the socket `2HActive` and the 12 Hand2Hand KD entries (S6 export 74, prior finding). So on the client, 92 and an otherwise identical Jaffa with no component should look and swing the same: STRONGLY INFERRED (no read shows the client treating an explicit copy of a default component differently, and none shows it the same). The original data: the component is EARLIEST LEGACY DATA ([audit/jaffa-set390.md](../audit/jaffa-set390.md) line 61), and 92's female counterpart 122 lacks it. What the original server sent for 92 cannot be told from the seed; the legacy row is the only source. Set 390 for 92 is STRONGLY INFERRED like every set-390 row; the client has no template-to-ability table (NM-E01), so no source says it "should" hold anything else.

**189.** Set 4 binds the staff pair, but the seed gives it no staff. With no `WP` component it falls back to the body default `WP_HandToHand_1A` (STRONGLY INFERRED as for 82), so its weapon byte is whatever an unarmed Jaffa gets (§ 1, STRONGLY INFERRED 4). Then: StaffMelee, StaffRanged and StaffShared never load (they need Weapon 3); `KIS-SA_Melee_Source` for 710 would read the Hand2Hand KD and could draw a fist swing; `KIS-SA_Sing_Source` for 584 (event set 3, sequence 3) finds no ranged key in the Hand2Hand KD and draws no bolt. This is a chain of STRONGLY INFERRED steps, not a client-verified outcome; it matches the NM-E11 equipment defect already filed. The original data: 189 is a CURRENT CIMMERIA IMPLEMENTATION copy of the Praxis staff rows ([audit/jaffa.md](../audit/jaffa.md) line 154); no recovered legacy row gives its kit or a staff. Faction 3 behaviour stays UNRESOLVED (NM-E14). Two coherent shapes exist and need an owner call, not a guess: give it the Praxis staff component like 159/160 (RECONSTRUCTED, the NC-22 precedent) and, for a visible 584 bolt, an `npc_ability_presentation` row `(189, 584, 1644)` as templates 34, 1380 and 1381 have ([jaffa-staff-ranged-presentation.md](jaffa-staff-ranged-presentation.md) section 4; without it set 3 draws no bolt), or give it set 390 to match its empty hands (RECONSTRUCTED). Neither is in the original data.

**143 and 144.** No weapon component, set 390, so they resolve exactly as 82 (§ 3): Hand2Hand `sMAttack1..4` and the one-time `xSignalRally` cue (rows `(143, 792, 1001)` and `(144, 792, 1001)`). Original data: armour, missing weapon and name text are EARLIEST LEGACY DATA ([audit/jaffa-set390.md](../audit/jaffa-set390.md) line 363); 144 matches 99 part for part and 143 differs only in the `RH101` head. The names "Ra's Officer" and "Ra's Jaffa" do not prove a different kit; the Ra rank-and-file rows (202-205, 1406) carry staffs while these two do not, which [jaffa-family.md](../npc/jaffa-family.md) V9 records as a possible assignment defect not filed. Nothing in the packages read here links a template id to a kit, so what they "should" hold is UNRESOLVED; set 390 stands as STRONGLY INFERRED.

## Answers

- **Q1:** ORIGINAL CLIENT VERIFIED: both Jaffa bodies use one stance table (Hand2Hand = Combat 1, Weapon 4). The Hand2Hand attacks are `sMAttack1` 0.633 s, `sMAttack2` 0.667 s, `sMAttack3` 0.900 s and `sMAttack4` 0.667 s, the same on JM_ (exports 1101/1091/1139/1146) and JF_ (1128/1114/1121/1108). `KD_WP-Human` exports 218-221 map `Melee1..4` to them.
- **Q2 (clip set):** STRONGLY INFERRED: on 82, set 390, ability 733 and sequence 346 resolve to the body-default `WP_HandToHand_1A` KD and JM_ `Hand2Hand` `sMAttack1..4`, with `melee_gen/h2h/miss` on a whiff. The tester's "fist animation" PASS is consistent with this (player-reported).
- **Q2 (rally):** UNRESOLVED. Candidate (STRONGLY INFERRED as a candidate, not as the cause): the set 792 cue `xSignalRally` (JM_ Generic export 1040, 1.433 s), sent once on entering combat, matches the Dec 7 player report by clip name and by seed date. It is not part of the 733 attack. No clip was watched, the player's build is not recorded, and the report says "when attacking" where the server sends the cue once per fight. Not verified in game.
- **Q3 (92):** STRONGLY INFERRED: `WP_HandToHand_1A` duplicates the body default and has no mesh, so it should change nothing visible. Component EARLIEST LEGACY DATA; set 390 STRONGLY INFERRED.
- **Q3 (189):** STRONGLY INFERRED: staff kit (set 4) on empty hands. Staff stances never load, 584 draws no bolt and 710 may swing a fist. No original data for its kit or a staff; fixing it needs an owner choice (see the proposals file).
- **Q3 (143, 144):** STRONGLY INFERRED: unarmed, set 390, the same presentation as 82. Armour and missing weapon EARLIEST LEGACY DATA. A distinct officer kit is UNRESOLVED (no source).

## What this does not settle

- The value of `CompositedAppearanceProxy+0x34` (`job[0x1e]`) for a Jaffa with no weapon or with only `WP_HandToHand_1A`, and the "ctor sets 0" against "default 4" note. Needs a decompile of `FUN_00ebe840`, the job builder and `0x00ec08e5`. This pass did not run Ghidra; NM-J11 did, headless and read-only, on the existing project ([jaffa-weapon-mode.md](jaffa-weapon-mode.md)). NM-J11 Q4 reads the default: `FUN_00ec0840` stores 4 when `+0x34` is 0, so the ctor value 0 and the default 4 agree; what `job[0x1e]` holds for a Jaffa with no weapon is still open.
- The key order and random choice in `KIS-SA_Melee_Source` (`singmelee` first, then `Melee1..N`): nm-d09a open item 3, still open. NM-J12 Q3 decodes the graph shape ([jaffa-staff-melee-presentation.md](jaffa-staff-melee-presentation.md)); the `singmelee` Float of the Hand2Hand KD export 788 is not recorded here, so which `Melee<n>` switch the fist path reaches is still open.
- Whether the client treats an explicit `WP_HandToHand_1A` on 92 any differently from the body default.
- Whether `xSignalRally` is the gesture in the Dec 7 report, and whether it plays on the first swing only. Needs a lab fight (not done; R11).
- Which death and hit clips the client picks on these bodies.
- The kit 189, 143 and 144 had in retail. No package read here holds a template-to-ability link.