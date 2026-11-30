# Binding registry: humanoids by weapon class (NM-C04)

Packet: NM-C04 (docs only, no runtime change). Findings: NF-07, NF-11, NF-13. Format: contract C5 (`work-packets.md`, section C5) and handoff 10 (`evidence/lomiada-master-handoff-2026-11-29.txt`, section 10).

Status: TEST ONLY / NOT TESTED LIVE. Nothing here is live-verified. Rows are built from the client package evidence named in each cell, not from a lab run.

## How to read this file

- One row per (template, attack or reaction). Only `server-row-possible` rows may become seed rows (NM-C13, NM-C14, NM-D07..D18).
- The ten fields are those of handoff 10: package and export; skeleton or body type; animation name; AnimTree node; original event or ability; server sequence and parameters; expected timing; actual client playback; missing links; proposed correction.
- `classes` gives one letter per field, in field order: O = ORIGINAL CLIENT VERIFIED, L = EARLIEST LEGACY DATA, C = CURRENT CIMMERIA IMPLEMENTATION, S = STRONGLY INFERRED, R = RECONSTRUCTED, U = UNRESOLVED.
- `U` in a cell means the field was not established in this packet. The row's verdict then says what is still open.
- The findings doc `docs/reverse-engineering/findings/goauld-and-unas-combat-evidence.md` and `hit-reaction-pipeline.md` carry most of the client facts reused here. Agent-memory reused: `goauld-unas-combat-evidence-nr07.md`, `straegis-fighter-beacon-nr08.md`, `creature-animation-path-nx07.md`, `npc-hit-sequence-names-nm-c05.md`.

## Weapon classes and body sets

| Weapon class | Templates in scope | Body set (export) | Attack AnimSet | Hit AnimSet | Client evidence |
|---|---|---|---|---|---|
| staff | 34, 1380, 1381, 351, 352 | `BS_JaffaMale`, Jaffa body `JM_Animation` (female `JF_Animation` for the female variants) | `StaffMelee`: `sMAttack1`..`sMAttack3` | `StaffMelee` and `StaffRanged` have `sHit`/`cHitC` only; no `sHitS`/`cHitS`; no `StaffShared` set | findings doc, section table rows "Jaffa male and female" and "JM hit sequences" |
| staff (human variant, reference) | 1395 is SMG, not staff; the human staff set is listed for comparison only | `BS_HumanMale`, `HM_Animation` | `StaffMelee` has `sHitC`; `sHitS` lives in a separate `StaffShared` set | `StaffShared` holds `sHitS`/`cHitS` | `hit-reaction-pipeline.md`, human male row |
| SMG | 1395, 10 (Col Marsh, pet) | `BS_HumanMale` | U (stance set for the SMG not traced here) | `sHit`, `cHit` in most human stance sets | `WP-Human.WP_SMG_1A` (items seed item 21, `cellblock-asset-audit`); `hit-reaction-pipeline.md` |
| pistol | none in this packet's list | `BS_HumanMale` | U | U | `WP-Human.WP_Pistol_1A` exists (`entity-template-seed-authoring.md`); no template in scope uses it. Recorded for NM-E06 |
| unarmed | 82 (Bull Jaffa), and the unarmed Jaffa family | `BS_JaffaMale` | `Hand2Hand`: `sMAttack1`..`sMAttack4` | `Hand2Hand` has `sHitS`/`cHitS`; `sHit` in every stance | `goauld-unas-combat-evidence-nr07.md` (Hand2Hand); the only unarmed melee Kismet is `KD_WP-Human` `HM-Hand2Hand_Melee_*`, none for the Jaffa body |
| ribbon | 211, 210, 1404; Goa'uld pets 353 | `BS_GoauldMale` / `BS_GoauldFemale` (body mapping for 210 and 1404 not re-verified here) | male `GM_Animation.RibbonDevice`: `sMAttack1`, `sMAttack2`, aim grid `sAIM_*`/`cAIM_*`, `sAimIdle`, `cAimIdle`; female `GF_Animation.RibbonDevice`: aim grid only | U (no ribbon hit set traced) | `goauld-and-unas-combat-evidence.md` section 3 (AnimSet table); `WP-Goauld.upk` (35 `WP_Ribbon_<Element>_<n>A`) |
| NID weapon | 24 | U (`NID` body not traced in this packet) | U | U | Not inspected in this packet; see Missing links |
| summoned pet | 350 (Straegis Fighter, `MOB_StraegisFighter`) | `MOB_StraegisFighter` | `Generic` AnimSet: `sBeamShoot`, `sSkySummon`, `sEmitAura`, `sKnockdown*`, `sDeath1` | `Generic`: `sHit`, `sHitC`; no `sHitS` | `straegis-fighter-beacon-nr08.md`; `npc-hit-sequence-names-nm-c05.md` (which hit plays is UNRESOLVED) |

Notes on the staff and ribbon AnimSets:

- The AnimSet that holds the staff melee animation is `StaffMelee` in `JM_Animation` (Jaffa male). The `Hand2Hand` set is the unarmed one.
- The AnimSet that holds the ribbon cast or aim animation is `RibbonDevice` in `GM_Animation` (Goa'uld male) and `GF_Animation` (Goa'uld female). The only cast-pose set found is the aim grid. No sequence named as a cast or sing animation was identified in these packages. Whether a `BS_` body has a cast animation is recorded in the ribbon rows (input for NM-D15).

## Rows

Column key: Tmpl = template id; Att = attack, Hit = reaction; Pkg = package and export; Body = skeleton or body type; Anim = animation name; Node = AnimTree node; Evt = original event or ability; Seq = server sequence and parameters; Tim = expected timing; Play = actual client playback; Miss = missing links; Fix = proposed correction; Verdict; Cls = classes (ten letters).

| Tmpl | Att or Hit | Pkg / export | Body | Anim | Node | Evt | Seq | Tim | Play | Miss | Fix | Verdict | Cls |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 34 Jaffa Staff | Att | `JM_Animation` / `StaffMelee` | Jaffa male | `sMAttack1`..`3` | `GoauldAnimTree` (U per node) | ability 710 Staff Melee AA | U | U (NOT TESTED LIVE) | U | none found for the set itself | Server row naming `sMAttack1` if the stance routes to `StaffMelee` | server-row-possible | OOOUCUUUSS |
| 34 Jaffa Staff | Hit | `JM_Animation` / `StaffMelee` | Jaffa male | `sHit`/`cHitC` only | U | KD hit row 262 `Hit` (staff shot, hit-reaction-pipeline) | U | U | glance or burst hit: no `sHitS` in the staff stance | burst hits have no `sHitS` (hit-reaction-pipeline) | UNRESOLVED: which set is loaded alongside `StaffMelee` decides it | unresolved | OOOUUUUUSU |
| 34 Jaffa Staff | Death | U (not traced) | Jaffa male | U | U | U | U | U | U | death set not established in this packet | none until traced | unresolved | UUUUUUUUUU |
| 1380 / 1381 Praxis Guard and Lieutenant | Att | `JM_Animation` / `StaffMelee` (same body as 34) | Jaffa male | `sMAttack1`..`3` | U | ability 710 (per seed) | U | U | U | shoulders and cape differ only (`praxis-jaffa-lieutenant-ny08.md`); no NPC-type data client-side | Same as 34 | server-row-possible | OOOOCUUUSS |
| 1380 / 1381 Praxis Guard and Lieutenant | Hit | `JM_Animation` / `StaffMelee` | Jaffa male | `sHit`/`cHitC` only | U | U | U | U | U | as 34 hit row | UNRESOLVED | unresolved | OOOUUUUUSU |
| 82 Bull Jaffa | Att | `JM_Animation` / `Hand2Hand` | Jaffa male | `sMAttack1`..`4` | U | item 2699 "Fists" binds 733 (EventID 6) | U | U (handoff 9.7 reports the fist animation worked in one live session, NOT TESTED LIVE here) | U | no Kismet for Jaffa unarmed melee | Keep current fist binding; no client patch | server-row-possible | OOOUCUUUSS |
| 82 Bull Jaffa | Hit | `JM_Animation` / `Hand2Hand` | Jaffa male | `sHitS`, `cHitS`, `sHit` | U | U | U | U | intermittent hit reactions (handoff 9.7) | which stance set is loaded is UNRESOLVED | Hit row to be checked in NM-A10 | unresolved | OOOUUUUUSU |
| 82 Bull Jaffa | Death | U | Jaffa male | U | U | U | U | U | U | not traced here | none until traced | unresolved | UUUUUUUUUU |
| 1395 Armed human (SMG) | Att | U (SMG stance set not traced) | `BS_HumanMale` | U | U | U | U | U | U | SMG attack sequence name not established | Trace in NM-D09 | unresolved | UUUUUUUUUU |
| 1395 Armed human (SMG) | Hit | `HM_Animation` (stance sets) | `BS_HumanMale` | `sHit`, `cHit`, `sHitS` in most sets | U | U | U | U | intermittent hit reactions (handoff 9.4) | the SMG's stance set is not identified | Trace in NM-D09 | unresolved | OOOUUUUUSU |
| 1395 Armed human (SMG) | Death | U | `BS_HumanMale` | U | U | U | U | U | U | not traced here | none until traced | unresolved | UUUUUUUUUU |
| 211 Ashrak Assassin | Att (male) | `GM_Animation` / `RibbonDevice` | Goa'uld male | `sMAttack1`, `sMAttack2` | U | ability 710 and 584 (Staff abilities); ribbon weapon type 13 | U | U | U | ribbon Kismet `GA-Ribbon_Melee_01` exists; ability 584 and 710 bind staff-named abilities (handoff 9.6) | Server row naming `sMAttack1` for the male body | server-row-possible | OOOOCCUUSS |
| 211 Ashrak Assassin | Att (ranged, cast) | `GM_Animation` / `RibbonDevice` | Goa'uld male | aim grid `sAIM_*`, `sAimIdle` | U | 711, 712 (non-electric ribbon) | U | U | U | no cast or sing sequence named in the package; aim grid is the only candidate | Input for NM-D15; decide whether the aim grid is the cast | unresolved | OOOOCCUUSU |
| 211 Ashrak Assassin | Att (female ribbon melee) | `GF_Animation` / `RibbonDevice` | Goa'uld female | none (`sMAttack*` absent) | none | 711, 712 | none | U | T-pose risk on hit (handoff 9.6) | no RibbonDevice melee sequence in `GF_Animation` | `client-patch` candidate; a borrowed sequence from another body is not allowed (rule 6) | client-patch | OOOOCCUUUS |
| 210 and 1404 ribbon templates | Att | `GM_Animation` / `RibbonDevice` (male) | U (body set not re-verified) | `sMAttack1`, `sMAttack2` if male | U | U | U | U | U | ribbon rows above apply once the body is confirmed | Confirm body set in NM-D15 | unresolved | UUUUUUUUUU |
| 24 NID Guard | Att | U (NID body not traced in this packet) | U | U | U | U | U | U | delayed or inconsistent audio (handoff 9.16) | not inspected | Trace in NM-D18 and NM-C02 | unresolved | UUUUUUUUUU |
| 24 NID Guard | Hit | U | U | U | U | U | U | U | unreliable hit reactions (handoff 9.16) | not inspected | Trace in NM-D18 | unresolved | UUUUUUUUUU |
| 350 Straegis Fighter (pet) | Att (melee) | `MOB_StraegisFighter` / `Generic` + `STR-HandToHand_Melee_*` (ComponentKismetData) | `MOB_StraegisFighter` | U (sequence name not in the set list) | U | summon ability 221, 1156 (completion-matrix-world) | U | U | U | melee sequence name is not in `Generic`'s named list | Resolved in NM-D07 | unresolved | OOOUUUUUUU |
| 350 Straegis Fighter (pet) | Hit | `MOB_StraegisFighter` / `Generic` | `MOB_StraegisFighter` | `sHit`, `sHitC` (no `sHitS`) | U | U | U | U | which one plays is UNRESOLVED (NM-C05) | see NM-C05 | Resolved by NM-C05 and NM-D07 | unresolved | OOOUUUUUSU |
| 350 Straegis Fighter (pet) | Death | `MOB_StraegisFighter` / `Death_MOB_StraegisFighter` (ComponentKismetData) | `MOB_StraegisFighter` | `sDeath1` | U | U | U | U | U | none for the death hook | none needed for the death hook | server-row-possible | OOOUCUUUSS |
| 351 Jaffa Soldier (pet) | Att | `JM_Animation` / `StaffMelee` | `BS_JaffaMale` | `sMAttack1`..`3` | U | ability 584, 710, 1652 | U | U | U | as 34 attack | as 34 attack | server-row-possible | OOOUCUUUSS |
| 351 Jaffa Soldier (pet) | Hit | `JM_Animation` / `StaffMelee` | `BS_JaffaMale` | `sHit`/`cHitC` only | U | U | U | U | U | as 34 hit | UNRESOLVED | unresolved | OOOUUUUUSU |
| 352 Jaffa Prime (pet) | Att | `JM_Animation` / `StaffMelee` | `BS_JaffaMale` | `sMAttack1`..`3` | U | ability 584, 710, 1654 | U | U | U | as 34 attack | as 34 attack | server-row-possible | OOOUCUUUSS |
| 352 Jaffa Prime (pet) | Hit | `JM_Animation` / `StaffMelee` | `BS_JaffaMale` | `sHit`/`cHitC` only | U | U | U | U | U | as 34 hit | UNRESOLVED | unresolved | OOOUUUUUSU |
| 353 Lo'Taur Servant (pet) | Att | U | `BS_GoauldMale` | U | U | ability 1653, 3326..3329 | U | U | U | not traced in this packet | Trace in NM-D16 or NM-E06 | unresolved | UUUUUUUUUU |
| 10 Col Marsh (pet, SMG) | Att | U (as 1395, SMG stance set not traced) | `BS_HumanMale` | U | U | ability 559, 595 (366 set) | U | U | U | SMG attack sequence not established | Trace in NM-D09 | unresolved | UUUUUUUUUU |

## Missing links and open items

1. The SMG stance set for `BS_HumanMale` (templates 1395 and 10) is not identified. Owner: NM-D09.
2. The NID body (template 24) was not traced. Owner: NM-D18, NM-C02.
3. The death sets of the staff, unarmed and SMG families were not traced in this packet.
4. The ribbon body mapping for templates 210 and 1404 is not re-verified. The cast question (aim grid versus a true cast sequence) is left for NM-D15.
5. Template 353 (Lo'Taur Servant, `BS_GoauldMale`) and the other rows marked U need the same trace.
6. The Straegis Fighter melee sequence name and the hit choice (`sHit` or `sHitC`) belong to NM-C05 and NM-D07.

## Missing-resource list

- No `sHitS`/`cHitS` for the Jaffa staff stances (`StaffMelee`, `StaffRanged`). No `StaffShared` set exists in `JM_Animation`. Where looked: `hit-reaction-pipeline.md`, Jaffa male row.
- No `RibbonDevice` melee sequence in `GF_Animation` (female ribbon). Where looked: `goauld-and-unas-combat-evidence.md` section 3, female row.
- No cast or sing sequence named in `RibbonDevice` (male or female). Where looked: the same findings section, male row.
- No `Hand2Hand` set in the Goa'uld body. Not needed for the rows here.

## Verdict summary

- Staff attack rows (34, 1380, 1381, 351, 352): server-row-possible, with the hit rows unresolved.
- Unarmed attack (82): server-row-possible.
- Ribbon male attack (211): server-row-possible. Ribbon ranged cast (211): unresolved for NM-D15. Ribbon female melee (211): client-patch.
- Straegis Fighter death (350): server-row-possible. Melee and hit rows: unresolved (NM-C05, NM-D07).
- SMG (1395, 10), NID (24), Lo'Taur Servant (353), 210 and 1404: unresolved.
