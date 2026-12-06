# NPC combat master: aggro presentation donor record

> Type: reference. Audience: NM-S03b and NM-S03c implementers, the owner (D-NM61), and the NM-D24 dossier. Packet: NM-S03a (docs only, donor research); NM-S03c-1 (seeds row 24); NM-S03c-2 (seeds 23 more Human rows); NM-S03c-3 (seeds 59 Jaffa rows). Inputs: [aggro-presentation.md](aggro-presentation.md) (NM-S02), [state-transitions-aggro.md](../re/state-transitions-aggro.md) (NM-S01), the event seeds under `db/resources/Events/Seed/`, [creature-animation-path.md](../../../reverse-engineering/findings/creature-animation-path.md). Last updated: 2026-12-05.

**Not tested in the game.** Static reading of seeds and repo docs only. No lab, no client launch, no live Ghidra session (the Ghidra MCP had no running instance); one read-only headless Ghidra run on an offline copy of the project kept outside the repo and the client tree (§ 2). § 5 also reads copies of the QA client's `*_Animation.upk` packages offline with `tools/upk_parser.py`; the client tree was not written. Nothing here changes runtime behaviour.

## Summary

- **Two families have a `send` row: Human (the 24 faction-10 human templates with an ability set, § 6) and Jaffa (next bullet).** The donor is the existing event set 792 ("Signal rally source"), event 1001, sequence 1845, which plays only the `xSignalRally` body clip (no sound, no particle). The route is conditional: `xSignalRally` is present in the `HM_` animation package (§ 5), so it stays `send` only if the NPC body also loads the `Generic` AnimSet that holds it (open item 1); otherwise it becomes `wait-V00` and NM-S03b's gate (at least one `send` row) is not met. Label STRONGLY INFERRED: the seed rows are exact, but that the clip is present in the NPC body's loaded AnimSets, and that a rally gesture reads as aggro, are both untested.
- **Jaffa** gets the same donor, route `send`, seeded by NM-S03c-3 (§ 6): `xSignalRally` is present in `JM_` and `JF_` (§ 5), with the same open NPC-body AnimSet check. **Goa'uld** (210, 1404, 1545) falls to `wait-V00`: `xSignalRally` is absent from `GM_` and `GF_` (§ 5).
- **The equip-cue question is not closed: no evidence that the client plays it.** The documented body of `UpdateCombatStanceWeaponSet` swaps the mesh's AnimSets and re-resolves the AnimTree and shows no weapon-Kismet draw cue. The headless decompile of its callees `0x00e79fc0` and `0x00608320` (§ 2) shows no Kismet or sequence call in either body, but `0x00608320` makes an unresolved virtual call and two functions called by `0x00e79fc0` were not decompiled. STRONGLY INFERRED, not ORIGINAL CLIENT VERIFIED. Human, Jaffa and Goa'uld are therefore not `own` with route already sent. See § 2.
- **Every non-humanoid family is `stance-only`**, because no cooked (event set, event) pair plays a creature clip, and D-NM39 forbids a human clip or sound on a creature. Two of them have a clip that could be the source of a new sequence (ScavDog, Straegis Beacon); those are the D-NM61 rows.
- **D-NM61 is not decided here.** It is recorded as `BlockedDecision (owner)` in § 4.

## Labels

C2 labels as in [aggro-presentation.md](aggro-presentation.md#labels-and-search-status). No label is above STRONGLY INFERRED unless the row says otherwise. NM-C01 stays STRONGLY INFERRED. Seed facts are CURRENT CIMMERIA IMPLEMENTATION (`db/resources/` is a reconstruction of the cooked data, not the original server's database). Status for every row: `TEST ONLY / NOT TESTED LIVE`.

## Rules applied (D-NM39)

1. Prefer the NPC's own clip or sound.
2. A donor must be functionally and anatomically suitable. No human sound and no humanoid clip on an unrelated creature.
3. The cue plays at the transition only.
4. `send` only when an existing cooked (event set, event) pair already plays the cue on the Source pawn and nothing else. A cue that needs a new cooked sequence, a new Kismet script, an edited UPK, or a server sequence row whose route is not established (the `KIS-superAbilityGeneral` one-shot route, open until the NM-V00 rerun) is `patch` or `wait-V00`.
5. Do not reuse set 1025 events 5005 and 5012-5014 (Engage Music, player only).

## 1. Donor rows

Columns: family (templates); presentation; event set, event, sequence; what it plays; donor NPC and package; compatibility; rationale; route; C2 label.

Seed lookups (CURRENT CIMMERIA IMPLEMENTATION): set 792 name `event_sets.sql`; set to sequence `event_sets_sequences.sql` (792 to 1845); sequence 1845 is event 1001 on script `KIS-abilities_human.KIS-SA_Effect_Source` (`sequences.sql`); its name-value rows are `cAnimOneShot = xSignalRally`, `sAnimOneShot = xSignalRally`, `useAnims = true` and nothing else (`sequences_nvp.sql`).

| Family (templates) | Presentation | Set, event, sequence | Plays | Donor and package | Compatibility | Rationale | Route | Label |
|---|---|---|---|---|---|---|---|---|
| Human (faction-10 human templates with an ability set, checked per template in § 6). Seeded by NM-S03c-1 (24) and NM-S03c-2 (the other 23, § 6); set 792 event 1001; NOT TESTED LIVE. | `donor` | 792, 1001, 1845 | `xSignalRally` body one-shot, nothing else | the avatar clip itself; humanoid NPC bodies borrow the avatar AnimSets (`NPC_Human` holds no sequences, S01 § 3.2) | skeleton: human avatar (same family); body class human; size n/a | the only cooked pair found whose whole content is one human body clip | `send`, pending the NPC-body AnimSet check (§ 5); else `wait-V00` | STRONGLY INFERRED (seed exact; presence on the NPC pawn and look in game untested); package presence ORIGINAL CLIENT VERIFIED (§ 5); NPC-body load UNRESOLVED |
| Jaffa (`JM_`/`JF_` bodies) | `donor` | 792, 1001, 1845 | as above | as above | Jaffa bodies also borrow avatar AnimSets (S01 § 3.2); `xSignalRally` present in the `Generic` AnimSet of `JM_` and `JF_` (§ 5) | same body class as the clip's owner (humanoid) | `send`, pending the NPC-body AnimSet check; else `wait-V00` | STRONGLY INFERRED; package presence ORIGINAL CLIENT VERIFIED (§ 5); NPC-body load UNRESOLVED. Seeded by NM-S03c-3 (§ 6). |
| Goa'uld (210, 1404, 1545) | `donor` (candidate) | 792, 1001, 1845 | as above | as above | `xSignalRally` absent from `GM_` and `GF_` (§ 5) | as Jaffa | `wait-V00` (see § 4 and § 5) | STRONGLY INFERRED; package absence ORIGINAL CLIENT VERIFIED (§ 5) |
| Ashrak (211) | `stance-only` | none | none | none | body rig not traced here | no clip or pair found | not applicable | UNRESOLVED (body not traced) |
| Unas (105-110, 132-137) | `stance-only` | none | none | none | body rig not traced | no clip found (S01 § 6) | not applicable | UNRESOLVED |
| DroneTank (4, 145, 1563) | `stance-only` | none | none | none | | `MOB_CA_DroneTank` has no alert clip (S01) | not applicable | ORIGINAL CLIENT VERIFIED (absence of clip), C15 `not found by the searches performed` |
| Malfunctioning Drone (1396; 69 is peaceful) | `stance-only` | none | none | none | | `mob_caDroneFlyer` has idle and hover only (S01) | not applicable | as above |
| Ancient Drone (81) | `stance-only` | none | none | none | | no clip or sound found (S01 § 6) | not applicable | as above |
| BattleWalker (70) | `stance-only` | none | none | none | | no clip or sound found (S01 § 6) | not applicable | as above |
| Straegis Fighter (78), Titan (79) | `stance-only` | none | none | none | | no clip or sound found (S01 § 6) | not applicable | as above |
| Carnosaur (71) | `stance-only` | none | none | none | | no clip or sound found (S01 § 6) | not applicable | as above |
| Lenny (73, 1557) | `stance-only` | none | none | none | | no clip or sound found (S01 § 6) | not applicable | as above |
| AMBRat (74), Rhinolion (75), Twilla Tree (80) | `stance-only` | none | none | none | | no clip or sound found (S01 § 6) | not applicable | as above |
| Android (1562) | `stance-only` | none | none | none | | no clip or sound found (S01 § 6) | not applicable | as above |
| ScavDog (76) | `stance-only` now; `own` candidate | none | own clip candidate: `mob_scav` shake (sequence name only) | none | own body | a one-shot would need a new sequence row; route not established | `wait-V00` | STRONGLY INFERRED (clip name from S01; use as aggro untested) |
| Straegis Beacon (77, 1568) | `stance-only` now; `own` candidate | none | own clips `Activate`, `Wakeup_*` | none | own body | clips exist but nothing starts them; set 1502 plays only a particle effect, not the body clip | `wait-V00` (and see D-NM60) | STRONGLY INFERRED |
| Microwave Emitter deployable (400) | `stance-only` | none | none | none | | C15 `not searched exhaustively` | not applicable | UNRESOLVED |
| Pets and summons (10, 350-353) | `stance-only` | none | none | none | | stance re-key only | not applicable | CURRENT CIMMERIA IMPLEMENTATION |
| Asgard | `stance-only` | none | none | none | | no audit row | not applicable | UNRESOLVED |

Sets rejected as donors, with the reason (all CURRENT CIMMERIA IMPLEMENTATION, from the seeds):

| Set (sequence) | Why not |
|---|---|
| 622 Intimidate source (1163) | plays `xShout` plus a particle effect (`PFX-Intimidate`) and an `abil_hum/unique/intimidation` sound: more than a body clip, and a human sound |
| 793 Signal rally source #2 (1846) | same content as 792 (`xSignalRally` only, `KIS-SA_Effect_Source`, event 1001; `sequences_nvp.sql:1079-1081`); a second pair for the same clip, not chosen because 792 comes first |
| 956 Vocal (shout) source (2075) | `xShout`, `PFX-vocal`, delayed effects: particle effect on top of the clip |
| 944, 945, 947, 948 Vocal ability sources (2063, 2064, 2066, 2067) | ability effects of their own; no body clip content found in the name-value rows read |
| 1502 Straegis Beacon activate (2827) | `Str-Beaconactivate` particle effect only; not the creature's `Activate` clip |
| 1025 events 5005, 5012-5014 | Engage Music, player only (rule 5) |
| 5001 and 5000 (set 1025: sequences 2140, 2753) | death and spawn, not aggro |

Not checked: the full name-value rows of every set in `event_sets.sql` (the keyword scan covered names only: `roar|alert|aggro|taunt|growl|notice|scream|shout|howl|equip|draw|wake|activate|threat|engage|intimid|bark|warn|cry|rally|hiss|snarl`). C15 `not searched exhaustively`.

## 2. The equip-cue question (S01 § 2 open item)

**Question.** Does the client play the weapon-owned equip cue (`HM-/JF-/GA-Equip_*`, `ComponentKismetData`) on the `BSF_InCombat` stance edge for humans, Jaffa and Goa'uld?

**Answer: no evidence that it does; the traced function does something else.** Trace order followed: docs first, then headless Ghidra. The Ghidra MCP had no running instance, so no live decompile was done.

- Headless Ghidra, read-only, on an offline copy of the SGW project (`Probe.java` with `D:` and `X:` on both addresses; run 2026-12-05). `0x00e79fc0` only stores two bytes at `+0x3d0` and `+0x3d1`, from the results of two calls (`FUN_00dff430`, `FUN_00dff880`, not decompiled). `0x00608320` checks `+0x2a0` for null and makes one virtual call through slot `0x118` on that object (target not resolved). Neither body has a Kismet or sequence call in its decompile: answer no, for the bodies decompiled (ORIGINAL CLIENT VERIFIED, static). Callers: `0x00e79fc0` only from `UpdateCombatStanceWeaponSet`; `0x00608320` from `UpdateCombatStanceWeaponSet` and from the `USeqAct_FreezeThaw` action.
- The edge reaches `GameBeing::onStateFieldUpdate` (`0x00e01c90`) and, on bit `0x08` only, `UpdateCombatStanceWeaponSet` (`0x00e7b4c0`). ORIGINAL CLIENT VERIFIED ([creature-animation-path.md § 1.3](../../../reverse-engineering/findings/creature-animation-path.md)).
- That function refreshes the stance bytes, empties the mesh AnimSets array, re-adds each BodySet stance entry whose keys match, repeats for component meshes, then calls `0x00608320` to re-resolve the AnimTree. It contains no Kismet or sequence call in the documented body. ORIGINAL CLIENT VERIFIED (mechanism, per that finding).
- Not traced: `FUN_00dff430` and `FUN_00dff880` (callees of `0x00e79fc0`) and the target of the virtual call in `0x00608320`. So the absence of an equip cue is STRONGLY INFERRED, not verified.
- The equip and unequip entries are `ComponentKismetData` owned by the weapon ([S01 § 3.2](../re/state-transitions-aggro.md)). What fires them (equip action, holster state `BSF_Holster` bit 8, or something else) is UNRESOLVED.

**Consequence.** Human, Jaffa and Goa'uld are not `own` with route `already sent`. They have no equip-cue exemption, which is why § 1 gives them the set 792 donor candidate. [aggro-presentation.md](aggro-presentation.md) open items are updated with this answer. To close it as verified, resolve the virtual call in `0x00608320` and decompile `FUN_00dff430` and `FUN_00dff880` (callees of `0x00e79fc0`; re-lookup order: Ghidra MCP, then headless) or watch the lab client at the `BSF_InCombat` edge; both need the owner's go-ahead for lab use.

## 3. Must stay peaceful

Copied from [aggro-presentation.md § 2](aggro-presentation.md#2-must-stay-peaceful) (seed facts, CURRENT CIMMERIA IMPLEMENTATION; line numbers are there). S03c pins that **none** of these templates has a row in the aggro presentation seed.

| Class | Templates |
|---|---|
| Vendor, general | 300, 314, 415 |
| Vendor, armour, weapons, consumables, craft | 1302; 1610-1616; 63812-63828; 63831-63854 |
| Organisation registrar | 330, 331, 63811, 63830 |
| Trainer | 301, 360, 1300, 1301, 1590-1595, 63804-63808, 63829, 63809 |
| Banker | 370, 371, 372, 63810 |
| Auction | 305 |
| Quest giver | 260 (Sgt. Kaerlia), 302, 390, 63855 |
| Mission world object | 445-448; 2320-2326; 2328-2335 |
| Normal loot corpses (not a service) | 304, 410, 416 |
| Peaceful by test | 69 (drone), 63861 (ambient Free Jaffa Warrior) |

Kaerlia (260) carries ability set 3 and is peaceful by a seed comment only ("she never fights"); no test pins it. S03c adds the guard, and the no-row pin covers her. This is an open item from aggro-presentation.md, now assigned to S03c.

## 4. Owner batch D-NM61

D-NM61 asks the owner: aggro rows that need a client patch or wait on the V00 route. **`BlockedDecision (owner)`. Nothing here decides it.** One line per row; none is `patch` in the strict sense yet, because no `own` clip was verified playable on the pawn.

| Row | Route | What it would need |
|---|---|---|
| ScavDog (76) shake clip as an aggro one-shot | `wait-V00` | a new sequence row (new event set and sequence ids from the free blocks) using the `mob_scav` shake clip; if V00 shows the one-shot route does not work, a cooked sequence or Kismet edit (client patch) |
| Straegis Beacon (77, 1568) `Activate` / `Wakeup_*` | `wait-V00`, D-NM60 | the same new sequence row; the clips exist but no cooked asset starts them, and the Beacon's rotation rule is UNRESOLVED (D-NM60) |
| Goa'uld humanoids (210, 1404, 1545), `xSignalRally` absent from `GM_` and `GF_` (§ 5) | `wait-V00` | a new sequence row that plays a clip they do have, or a package edit (client patch) |
| Any creature the owner wants a vocal or growl for | `patch` | a new FMOD event and a Kismet sequence that plays it: no creature bank holds an alert, growl or roar event (S01 § 3.3) |

Options for the owner per row: accept `stance-only`, or approve the listed work. The default if nothing is decided is `stance-only`.

## 5. `xSignalRally` package check (NM-S03a-2, open item 1)

Offline check, 2026-12-05, on copies of the QA client's `Working\SGWGame\CookedPC\Packages\Character\*_Animation.upk` (read from the copies only; the client tree was not written). Tool: `tools/upk_parser.py` (`PackageReader`), driven by a throwaway script that reads each `AnimSequence` export's `SequenceName` property. Cooked exports are all named `AnimSequence` with instance numbers, so the clip name is the `SequenceName` value, not the export name. The parser's tagged-property walk throws on 21 `AnimSequence` exports (16 in `HM_`, 4 in `JM_`, 1 in `GF_`); for those the script found the `SequenceName` `NameProperty` tag in the export bytes directly. The fallback is a byte scan for the tag, not a parsed read; the `GF_` and `GM_` absence also rests on the name-table check (the name is not in either name table). Every `AnimSequence` export in all six packages resolved to a name.

| Prefix | Package | `AnimSequence` exports resolved | `xSignalRally` | AnimSet holding it | Label |
|---|---|---|---|---|---|
| `HM_` | `HM_Animation.upk` | 786 of 786 | present (export 1096) | `Generic` | ORIGINAL CLIENT VERIFIED (asset present in the inspected QA build) |
| `HF_` | `HF_Animation.upk` | 759 of 759 | present (export 1062) | `Generic` | ORIGINAL CLIENT VERIFIED (asset present); not one of the five asked prefixes, checked because the human female body is its own package |
| `JM_` | `JM_Animation.upk` | 738 of 738 | present (export 1040) | `Generic` | ORIGINAL CLIENT VERIFIED (asset present) |
| `JF_` | `JF_Animation.upk` | 738 of 738 | present (export 1068) | `Generic` | ORIGINAL CLIENT VERIFIED (asset present) |
| `GM_` | `GM_Animation.upk` | 732 of 732 | absent; the name is not in the package's name table either | n/a | ORIGINAL CLIENT VERIFIED (absence in this package), C15 searched exhaustively within this package only |
| `GF_` | `GF_Animation.upk` | 726 of 726 | absent; the name is not in the package's name table either | n/a | ORIGINAL CLIENT VERIFIED (absence in this package), C15 searched exhaustively within this package only |

Control: `xShout` resolves in both `GM_` (export 750) and `GF_` (export 804), so the search does find clips in the Goa'uld packages. `HM_` and `HF_` also hold `xSignalCome`; all four hold `xSignalFreeze`, `xSignalPoint` and `xSignalWatch`. `xSignalCome` is not in the `JM_` or `JF_` name table (name-table presence only, not an export read).

What this settles and what it does not:

- **Human and Jaffa:** the clip the set 792 donor plays exists in the `Generic` AnimSet of each human and Jaffa animation package. The package half of open item 1 is closed for these four packages.
- **Goa'uld (210, 1404, 1545):** `xSignalRally` is not in `GM_` or `GF_`. Under § 1's own rule the Goa'uld row's condition is not met and it falls to `wait-V00` (a new sequence with a clip the `GM_`/`GF_` bodies have, or a package edit); see § 4; the § 1 row now says `wait-V00`. Whether a Goa'uld NPC body loads a human or Jaffa AnimSet instead of its own was not checked.
- **Not settled offline:** whether the NPC pawn for template 24 (or a Jaffa NPC) loads the `Generic` AnimSet from these packages at run time. Package presence is not playback. What would decide it: the NPC body's archetype or mesh package listing its `AnimSets`, or a lab probe of the pawn's loaded AnimSets (owner's yes needed for lab use). That part stays UNRESOLVED.
- **NM-C01 stays STRONGLY INFERRED.** Nothing here upgrades it, and the § 1 labels already carry the package result (rows Human, Jaffa, Goa'uld). Status: `TEST ONLY / NOT TESTED LIVE`.

## 6. Per-template check (NM-S03c)

Rule (D-NM64, § 2 of the NM-S03c cut): a template gets the set 792 donor row only if it is faction 10, has a human or Jaffa body set, has a non-null ability set and has `interaction_type` 0. The check is static: it reads those seed columns and nothing else, and the NPC-body AnimSet load stays UNRESOLVED for every row, as it is for 24.

| Templates | Body set | Package | Ability sets | Route | Label |
|---|---|---|---|---|---|
| 24 | BS_HumanMale | HM_ | 3 | send (seeded, S03c-1) | STRONGLY INFERRED; NOT TESTED LIVE |
| 15, 1377 | BS_HumanMale | HM_ | 1 | send (seeded, S03c-2) | STRONGLY INFERRED; NOT TESTED LIVE |
| 146, 148, 169, 171, 181-186, 218, 222, 223, 1372, 1375, 1376 | BS_HumanMale | HM_ | 3 | send (seeded, S03c-2) | STRONGLY INFERRED; NOT TESTED LIVE |
| 151, 152, 1341 | BS_HumanMale | HM_ | 390 | send (seeded, S03c-2) | STRONGLY INFERRED; NOT TESTED LIVE |
| 1395 | BS_HumanMale | HM_ | 366 | send (seeded, S03c-2) | STRONGLY INFERRED; NOT TESTED LIVE |
| 170 | BS_HumanFemale | HF_ | 3 | send (seeded, S03c-2) | STRONGLY INFERRED; NOT TESTED LIVE |
| 34, 35, 200, 202, 203, 208, 221, 1380, 1381 | BS_JaffaMale | JM_ | 4 | send (seeded, S03c-3) | STRONGLY INFERRED; NOT TESTED LIVE |
| 82-102, 111, 142-144, 1340, 1342, 1343 | BS_JaffaMale | JM_ | 390 | send (seeded, S03c-3) | STRONGLY INFERRED; NOT TESTED LIVE |
| 112-131, 138, 139 | BS_JaffaFemale | JF_ | 390 | send (seeded, S03c-3) | STRONGLY INFERRED; NOT TESTED LIVE |

Excluded: the non-faction-10 humanoids 10, 187, 188, 425, 1331, 1370, 1373 and 1374 (factions 3, 9, 27 and 29, not hostile to players), the faction-1 humanoids (§ 3 and the lineup 1410-1524), and Kaerlia 260. Unas 105-110 and 132-137, and 1310-1313 and 1333 (faction 10, no ability set; directive § 12.3), get no row. The faction-1 Jaffa 159, 160, 201, 204-207, 209, 351, 352, 440, 442, 444, 1406 and the lineup, and the faction-3 Jaffa 189 and 1371, get no row.

## Open items

- Package half done in § 5: `xSignalRally` is present in `HM_`, `HF_`, `JM_`, `JF_` and absent from `GM_`, `GF_`. Still open: whether the NPC body loads the `Generic` AnimSet that holds it.
- Resolve the virtual call in `0x00608320` and decompile `FUN_00dff430` and `FUN_00dff880` (callees of `0x00e79fc0`) to finish § 2.
- Look at the cue in the lab once S03b and S03c exist; the owner's yes is needed for lab use.
- Whether a rally gesture reads as aggro is a taste call for the D-NM39 owner decision per NPC; this record only lists the cue that exists.

Companions: [aggro-presentation.md](aggro-presentation.md), [state-transitions-aggro.md](../re/state-transitions-aggro.md), [work-packets-x6.md § 6](../work-packets-x6.md#6-nm-s03a-aggro-presentation-donor-record), [npc-completion.md](npc-completion.md).
