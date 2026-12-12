# Jaffa staff melee presentation (ability 710)

Packet NM-J12. Research only, from the local client copy; no code changes, no live client, no x64dbg. Export numbers are 1-based (the tools' listing index plus one), matching `npc-ranged-weapon-fx-kismet.md` and `re/client-combat-timing-2.md`.

## Sources and hashes

Client paths are relative to the client root, as in [nm-j02-build-identity.md](../worknotes/nm-j02-build-identity.md). Each package was copied to a temp folder and the copy parsed; the copy's SHA-256 matched the source.

| Source | Size (bytes) | SHA-256 |
|---|---|---|
| `SGWGame\CookedPC\Packages\Character\KD_WP-Jaffa.upk` | 254078 | `3CF58B12160CFA8321B7437C5E0CA70591ECA6A61655C668DA39D3F715700ECC` |
| `SGWGame\CookedPC\Packages\Character\WP-Jaffa.upk` | 6877741 | `22123B123D762304E918A160F85B2CF1369AFC5AB57806DC91161E1B042BDC2F` |
| `SGWGame\CookedPC\Packages\KIS-abilities_human.upk` | 5788178 | `EEA0AD485F0B7D3D5734B78B6E02CC303416DB1A95323785EC0F8EBA543C7971` |

Every client hash above equals the row for the same file in [../worknotes/nm-j02-build-identity.md](../worknotes/nm-j02-build-identity.md).

Repo sources (worktree at `93fd81794`):

| Source | Used for |
|---|---|
| `worknotes/nm-u01-jaffa-melee.md`, `worknotes/nm-u02-jaffa-melee-mix.md` | 710 on templates 34/1380/1381, hypotheses H1-H6, harness counts |
| `npc/jaffa-family.md:36` | 710 -> set 300 -> seq 346; effect 736 -> set 301 -> seq 348-352 |
| `docs/reverse-engineering/findings/npc-ranged-weapon-fx-kismet.md` § `KIS-SA_Melee_Source` | prior walk of #2612 and KD #444/#515/#516 |
| `re/client-combat-timing-2.md:95` | `KIS-SA_Melee_Target` #2613 nodes |
| `db/resources/Abilities/Seed/abilities.sql:5119-5121` | ability 710 row |
| `db/resources/Effects/Seed/effects.sql:7525` | effect 736 row |
| `db/resources/Events/Seed/event_sets.sql:431,771`; `event_sets_sequences.sql:1507-1519`; `sequences.sql:2981,3169-3179`; `sequences_nvp.sql:3647` | event sets 300/301 and their sequences |

Method: `tools/upk_parser.py` (`PackageReader`, names table) plus a throwaway tagged-property walker kept outside git. The parser's own `read_export_properties` misreads `ComponentKismetData` (it assumes the wrong header size and an enum FName on ByteProperty); the walker uses a 4-byte object header and no enum FName, and walked all 1240 KD exports with no errors.

## Q1. KD_WP-Jaffa MeleeInfo (#1), Melee1 (#515), Melee2 (#516)

ORIGINAL CLIENT VERIFIED (static package data):

| Export | Entry name | SequenceEvent | KeyName | ObjectVar (pfx) | FloatVar | StringVar (sfx) | NameVar (clip/socket) | RecoilVar |
|---|---|---|---|---|---|---|---|---|
| #1 | `Anm_JF-Staff_Melee_Info` | 2 | `MeleeInfo` | `WFX-melee` (import) | 2 | `melee_punch/atk/hit` | `Top` | #644 |
| #515 | `JF-Staff_Melee_01` | 2 | `Melee1` | `WFX-Archmelee02` | 0.13 | `melee_punch/atk/miss` | `sMAttack1` | #1158 |
| #516 | `JF-Staff_Melee_02` | 2 | `Melee2` | `WFX-Archmelee01` | 0.15 | `melee_punch/atk/miss` | `sMAttack2` | #1159 |

Related entries read in the same pass:

| Export | Entry | KeyName | Float | sfx | Name |
|---|---|---|---|---|---|
| #444 | `JF-Sing_MELSM` | `singmelee` | 2 | `melee_gen/h2h/miss` | none |
| #443 | `JF-Sing_MEL1H` | `singmelee` | 1 | `melee_gen/h2h/miss` | none |
| #436 | `JF-OneHanded_Melee_01` | `Melee1` | 0.14 | none | `sMAttack1` (no pfx) |

- ObjectRedirectors #599 `Anm_JF-Staff_Melee_01` and #600 `Anm_JF-Staff_Melee_02` point at #515 and #516 (ORIGINAL CLIENT VERIFIED, raw object refs 0x203/0x204). They are rename leftovers, not extra variants.
- The KD names table holds `Melee1`, `Melee2`, `MeleeInfo`, `singmelee`, `sMAttack1`, `sMAttack2` and no `Melee3`, `Melee4` or other `Melee<n>` (ORIGINAL CLIENT VERIFIED).
- How #2612 uses these fields (from the findings doc, re-checked here): `singmelee` Float = variant count; the chosen `Melee<n>` entry's Name drives PlayOneShot, its Float drives a Delay, the `singmelee` sfx drives PlaySound, and the pfx is spawned only when `meleePFX` is true (default `'false'`, #4055). ORIGINAL CLIENT VERIFIED for the graph wiring. Which field PlayOneShot receives, and how long the clip runs, is UNRESOLVED here (see the last section).
- `MeleeInfo` (#1) is not read by #2612: no node in KIS-abilities_human names that key (KIS names table has no `MeleeInfo`). Its consumer is UNRESOLVED; Q2 shows only the cannon components carry it.

## Q2. Which of the 76 WP-Jaffa body components reference which

WP-Jaffa BodyComponents are exports #407-#482. KismetData lists were decoded for all 76. ORIGINAL CLIENT VERIFIED:

| Components | Count | Melee-related KD entries | Socket |
|---|---|---|---|
| #407 `JF-StaffWeapon_01_BC00` | 1 | none (no KismetData at all; BodySetList Jaffa/Human only) | `StaffActive` |
| #408-#412 `WP_JaffaCannon_1A..5A` | 5 | `JF-Staff_Melee_01`, `JF-Staff_Melee_02`, `Anm_JF-Staff_Melee_Info`; **no `singmelee` entry** | `StaffActive` |
| #413-#447 `WP_Staff_{Elec,Fire,Ice,Melee,Plasma,Radiation,Sonic}_1A..5A` | 35 | `JF-Staff_Melee_01`, `JF-Staff_Melee_02`, `JF-Sing_MELSM` (float 2) plus the `*_MELSM_Sing` hit/miss set | `StaffActive` |
| #448-#482 `WP_Zat_*_1A..5A` except #474 | 34 | `JF-OneHanded_Melee_01` (Melee1 only), `JF-Sing_MEL1H` (float 1) | `1HActive` |
| #474 `WP_Zat_Radiation_2A` | 1 | `JF-Sing_MEL1H` listed twice; **no `JF-OneHanded_Melee_01`** | `1HActive` |

- 710's component, `WP_Staff_Plasma_4A` (#436; NM-U01), is in the 35-component staff group: Melee1 + Melee2, `singmelee` = 2, no MeleeInfo.
- No component references a `singmelee` with Float 3 or 4; only #443 (1) and #444 (2) exist.
- Side findings outside 710 (ORIGINAL CLIENT VERIFIED data; effect STRONGLY INFERRED from the #2612 graph, NOT TESTED LIVE): the five cannon components have no `singmelee` key, so #777 / #775 take their `Failed` output (Log #1206) and #2612 plays no melee animation for a cannon wielder. `WP_Zat_Radiation_2A` has `singmelee` = 1 but no `Melee1` key, so #778 would fail for that one component.

## Q3. KIS-SA_Melee_Source (#2612), KIS-SA_Melee_Target (#2613) and the random selectors

The spec's "3793-3796" are real exports: four `SeqVar_RandomInt` nodes, all parented to #2612. ORIGINAL CLIENT VERIFIED:

| RandomInt | Min | Max | Feeds |
|---|---|---|---|
| #3794 | 1 | 1 | (not linked to a switch in the nodes read; unused or a leftover) |
| #3795 | 1 | 2 | Switch #2118 (LinkCount 2) |
| #3796 | 1 | 3 | Switch #2121 (LinkCount 3) |
| #3793 | 1 | 4 | Switch #2120 (LinkCount 4) |

(Coincidence noted: 3793-3801 are also Surge Staff item design ids in the handoff pack; the Kismet exports are what the question means.)

Graph of #2612, ORIGINAL CLIENT VERIFIED:

1. SetString #1863 copies named var `randMelee` (#4059, default `'true'`) into Union #4370; CompareBool #2196: True -> #777, False -> #775.
2. #777 ComponentSlotData, slot `'Weapon'` (#4057), key `'singmelee'` (#4066), Float -> Union #4369. `Loaded` -> Switch #2119; `Failed` -> Log #1206.
3. Switch #2119 (LinkCount 4, index #4369): Link 1 -> SetString #1860 (`Melee1`); Link 2 -> Switch #2118; Link 3 -> Switch #2121; Link 4 -> Switch #2120.
4. Variant SetStrings, all writing `meleeKeyName` target #4063 then -> #778: #1860 = `'Melee1'` (#4062), #1859 = `'Melee2'` (#4064), #1864 = `'Melee3'` (#4060), #1861 = `'Melee4'` (#4065).
   - #2118: Link 1 #1860, Link 2 #1859 (Melee1/Melee2).
   - #2121: #1860, #1859, #1864 (Melee1-3).
   - #2120: #1860, #1859, #1864, #1861 (Melee1-4).
5. #775 (False path) reads the same `singmelee` key; `Loaded` -> SetString #1862, value = named var `meleeKeyName` #4056 (default `'Melee1'`), so a sequence NVP can force any variant name.
6. #778 reads key = `meleeKeyName` and drives the animation, delay, sound and optional pfx (findings doc).

Which selector 710 reaches:

- Seq 346 has no NVP (Q5), so `randMelee` stays `'true'` and the True path runs. ORIGINAL CLIENT VERIFIED graph + CURRENT CIMMERIA IMPLEMENTATION seed.
- On `WP_Staff_Plasma_4A`, `singmelee` Float = 2, so #2119 takes Link 2 -> Switch #2118 with RandomInt #3795 (1-2) -> `Melee1` or `Melee2`. STRONGLY INFERRED: that the Union converts float 2.0 to switch index 2 and that the switch maps index n to Link n (UE3 `SeqAct_Switch` behaviour; not decompiled here).
- Can it pick a variant the component lacks? **Not on the staff path, if the Switch index is one-based (assumed, see the last section).** Melee3 and Melee4 are only reachable through #2121 / #2120 (needs `singmelee` 3 or 4, which no Jaffa component has) or through the False path with an NVP `meleeKeyName` of `Melee3`/`Melee4` (seq 346 has none). STRONGLY INFERRED from static data; NOT TESTED LIVE.

#2613 `KIS-SA_Melee_Target` (seq 348-352, set 301): per `re/client-combat-timing-2.md:95` it holds PlayOneShot #1398/#1399 (bSearchAnimTree), five EffectPulse/hit events and a SeqVar_Float #3047 = 2.0. It does not use the RandomInt nodes; none of #3793-#3796 is parented to it (ORIGINAL CLIENT VERIFIED, ParentSequence fields).

## Q4. Does any package define Melee3/Melee4 for the Staff components

ORIGINAL CLIENT VERIFIED, for the three packages read:

- `KD_WP-Jaffa.upk`: no `Melee3`/`Melee4` name, no KD entry with those keys.
- `WP-Jaffa.upk`: no such name; the staff components reference only `JF-Staff_Melee_01/02`.
- `KIS-abilities_human.upk`: `Melee3`/`Melee4` exist only as SeqVar_String values (#4060, #4065) inside #2612, not as KD entries.

Other KD packages (for example the human or Goa'uld weapon KD packages) were not read; whether they define Melee3/Melee4 for their own components is UNRESOLVED and does not affect the Jaffa staff components, which can only pull KD entries they list.

Seed context, CURRENT CIMMERIA IMPLEMENTATION: sequences 2014, 2267 and 2278-2287 carry `randMelee` `'false'` with `meleeKeyName` `Melee3` or `Melee4` (`sequences_nvp.sql:1375-1377,2207-2209,2251-2289`). Those are other abilities' sequences, not 710's. They are the one route by which a Jaffa staff wielder could request a variant its component lacks (#778 would take `Failed`); which abilities use them, and whether any Jaffa template has them, is UNRESOLVED.

## Q5. What Cimmeria sends for 710 today

CURRENT CIMMERIA IMPLEMENTATION (EARLIEST LEGACY DATA origin: the Giza seed reconstruction):

| Row | Value | Source |
|---|---|---|
| ability 710 `Staff Melee AA` | `ABILITY_TYPE_DD`, cooldown 2, effect_ids `{736}`, event_set_id 300, TCM_Single, velocity 100 | `abilities.sql:5119-5121` |
| effect 736 `Strike Damage` | ability 710, event_set_id 301, script `MeleePhysicalDamage` | `effects.sql:7525` |
| event set 300 `Generic melee weapon source` | sequences 2959, 346 | `event_sets.sql:431`; `event_sets_sequences.sql:1507,1509` |
| event set 301 `Generic melee weapon target` | sequences 348, 349, 350, 351, 352 | `event_sets.sql:771`; `event_sets_sequences.sql:1511-1519` |
| seq 346 | event 1001, `KIS-abilities_human.KIS-SA_Melee_Source` | `sequences.sql:3169` |
| seq 348-352 | events 2002-2006, `KIS-abilities_human.KIS-SA_Melee_Target` | `sequences.sql:3171-3179` |
| seq 2959 | event 1002, `KIS-abilities_human.KIS-SA_Effect_Source` | `sequences.sql:2981` |
| NVP | seq 2959 `sfx1` = `abil_hum/statecast/interupt`; **no NVP for 346 or 348-352** | `sequences_nvp.sql:3647` |
| `npc_ability_presentation` | no row for 710 | `db/resources/Entities/Seed/` |

"Sends" here means the server can name these sequences for 710; whether a given cast was sent, and whether the client played it, is not shown by seed data (NM-U02 covers harness counts).

## Answers

- **Q1** ORIGINAL CLIENT VERIFIED: #1 MeleeInfo (pfx WFX-melee, float 2, sfx `melee_punch/atk/hit`, name `Top`); #515 Melee1 (WFX-Archmelee02, 0.13, `melee_punch/atk/miss`, `sMAttack1`); #516 Melee2 (WFX-Archmelee01, 0.15, same sfx, `sMAttack2`); staff `singmelee` #444 float 2.
- **Q2** ORIGINAL CLIENT VERIFIED: 35 staff components list Melee1+Melee2+`singmelee`(2); 5 cannons list Melee1+Melee2+MeleeInfo with no `singmelee`; 35 Zat components use the one-handed set (34 with Melee1 + `singmelee` 1, #474 without Melee1); #407 has none.
- **Q3** ORIGINAL CLIENT VERIFIED graph, STRONGLY INFERRED runtime: 710's seq 346 reaches #2119 Link 2 -> Switch #2118 / RandomInt #3795 (1-2), so it picks Melee1 or Melee2 only, and cannot pick Melee3/Melee4 on a staff component if the Switch index is one-based (STRONGLY INFERRED; zero-based UNRESOLVED).
- **Q4** ORIGINAL CLIENT VERIFIED: no Melee3/Melee4 for the staff components in any of the three packages; other KD packages UNRESOLVED.
- **Q5** CURRENT CIMMERIA IMPLEMENTATION: 710 -> set 300 (seq 346, 2959), effect 736 -> set 301 (seq 348-352), no NVP on the melee sequences, no presentation row.
- **Missing-variant hypothesis** for 710 on Jaffa staff: stays a HYPOTHESIS. Static data points against it (STRONGLY INFERRED, NOT TESTED LIVE) only if the Switch maps index n to Link n (assumed, not decompiled); a zero-based mapping would send singmelee 2 to #2121 (Melee1-3). It is separately possible for sequences that force `Melee3`/`Melee4` by NVP, and for the cannon and #474 components, which lack a key #2612 needs.

## What this does not settle

- Whether the client actually plays `sMAttack1`/`sMAttack2` for a Jaffa staff NPC. Those clip names are not in the WP-Jaffa names table; the AnimSet that holds them on the Jaffa body (the `JM_Melee_Staff_*` sets or a body package) was not checked. UNRESOLVED.
- Clip durations and whether PlayOneShot gets the KD Name or Name2 field. UNRESOLVED (needs the AnimSet sequence data or a decompile of `SeqAct_ComponentSlotData`).
- The Union float-to-int conversion and switch index mapping are UE3 behaviour assumed, not decompiled. STRONGLY INFERRED.
- Who reads `MeleeInfo` (#1). UNRESOLVED.
- Runtime state that static data cannot show: whether the NPC's equipped component at cast time is `WP_Staff_Plasma_4A` (NM-U01 H2), whether event 1001 reaches the client for the Source, and any client-side NVP. NOT TESTED LIVE.
- Whether other abilities on Jaffa templates use the `Melee3`/`Melee4` NVP sequences (2014, 2267, 2278-2287). UNRESOLVED.