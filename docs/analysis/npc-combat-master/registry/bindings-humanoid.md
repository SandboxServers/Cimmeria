# Binding registry: humanoids by weapon class (NM-C04)

Packet: NM-C04 (docs only, no runtime change). Findings: NF-07, NF-11, NF-13. Format: contract C5 (`work-packets.md`, section C5) and handoff 10 (`evidence/lomiada-master-handoff-2026-11-29.txt`, section 10).

Status: TEST ONLY / NOT TESTED LIVE. Nothing here is live-verified. Rows are built from the client package evidence named in each cell, not from a lab run.

## How to read this file

- One row per (template, attack or reaction). Only `server-row-possible` rows may become seed rows (NM-C13, NM-C14, NM-D07..D18).
- The ten fields are those of handoff 10: package and export; skeleton or body type; animation name; AnimTree node; original event or ability; server sequence and parameters; expected timing; actual client playback; missing links; proposed correction.
- `classes` gives one letter per field, in field order: O = ORIGINAL CLIENT VERIFIED, L = EARLIEST LEGACY DATA, C = CURRENT CIMMERIA IMPLEMENTATION, S = STRONGLY INFERRED, R = RECONSTRUCTED, U = UNRESOLVED.
- Status labels: every row is Not tested. A row with verdict unresolved is also Unresolved; a server-row-possible or client-patch row is Strongly inferred unless its classes letters are all O (then Original asset verified).
- `U` in a cell means the field was not established in this packet. The row's verdict then says what is still open.
- The findings doc `docs/reverse-engineering/findings/goauld-and-unas-combat-evidence.md` and `hit-reaction-pipeline.md` carry most of the client facts reused here. Agent-memory reused: `goauld-unas-combat-evidence-nr07.md`, `straegis-fighter-beacon-nr08.md`, `creature-animation-path-nx07.md`, `npc-hit-sequence-names-nm-c05.md`.

## Weapon classes and body sets

| Weapon class | Templates in scope | Body set (export) | Attack AnimSet | Hit AnimSet | Client evidence |
|---|---|---|---|---|---|
| staff | 34, 1380, 1381, 351, 352 | `BS_JaffaMale`, Jaffa body `JM_Animation` (female `JF_Animation` for the female variants) | `StaffMelee`: `sMAttack1`..`sMAttack3` | `StaffMelee` and `StaffRanged` have `sHit`, `cHit`, `sHitC`, `cHitC`; no `sHitS`/`cHitS`; no `StaffShared` set | findings doc, section table rows "Jaffa male and female" and "JM hit sequences" |
| staff (human variant, reference) | 1395 is SMG, not staff; the human staff set is listed for comparison only | `BS_HumanMale`, `HM_Animation` | `StaffMelee` has `sHitC`; `sHitS` lives in a separate `StaffShared` set | `StaffShared` holds `sHitS`/`cHitS` | `hit-reaction-pipeline.md`, human male row |
| SMG | 1395, 24, 10 (Col Marsh, pet) | `BS_HumanMale` (export 57, `BodyStances` row 3: Combat 0, MeleeDistance 0, Weapon 2) | `HM_Animation` / `TwoHanded` (export 1864): shot recoil `sRecoilBlend` (1745, 0.667 s), `cRecoilBlend` (1751, 0.667 s); `Generic` also loads | `TwoHanded` has `sHit`, `cHit`, `sHitS`, `cHitS`, `sHitC`, `cHitC` | `WP-Human.WP_SMG_1A` export 137 `Weapon = 2`; `worknotes/nm-d09a-smg-stance.md` F1-F2 (ORIGINAL CLIENT VERIFIED, 0-based exports) |
| pistol | none in this packet's list | `BS_HumanMale` | U | U | `WP-Human.WP_Pistol_1A` exists (`entity-template-seed-authoring.md`); no template in scope uses it. Recorded for NM-E06 |
| unarmed | 82 (Bull Jaffa), and the unarmed Jaffa family | `BS_JaffaMale` | `Hand2Hand`: `sMAttack1`..`sMAttack4` | `Hand2Hand` has `sHitS`/`cHitS`; `sHit` in every stance | `goauld-unas-combat-evidence-nr07.md` (Hand2Hand); the only unarmed melee Kismet is `KD_WP-Human` `HM-Hand2Hand_Melee_*`, none for the Jaffa body |
| ribbon | 211, 210, 1404 | `BS_GoauldMale` / `BS_GoauldFemale` (210 male and 1404 female per the completion matrices) | male `GM_Animation.RibbonDevice`: `sMAttack1`, `sMAttack2`, aim grid `sAIM_*`/`cAIM_*`, `sAimIdle`, `cAimIdle`; female `GF_Animation.RibbonDevice`: aim grid only | U (no ribbon hit set traced) | `goauld-and-unas-combat-evidence.md` section 3 (AnimSet table); `WP-Goauld.upk` (35 `WP_Ribbon_<Element>_<n>A`) |
| none (summoned pet, no weapon) | 353 | BS_GoauldMale | U | U | not traced here |
| summoned pet | 350 (Straegis Fighter, `MOB_StraegisFighter`) | `MOB_StraegisFighter` | `Generic` AnimSet: `sBeamShoot`, `sSkySummon`, `sEmitAura`, `sKnockdown*`, `sDeath1` | `Generic`: `sHit`, `sHitC`; no `sHitS` | `straegis-fighter-beacon-nr08.md`; `npc-hit-sequence-names-nm-c05.md` (which hit plays is UNRESOLVED) |

Notes on the staff and ribbon AnimSets:

- The AnimSet that holds the staff melee animation is `StaffMelee` in `JM_Animation` (Jaffa male). The `Hand2Hand` set is the unarmed one.
- The AnimSet that holds the ribbon cast or aim animation is `RibbonDevice` in `GM_Animation` (Goa'uld male) and `GF_Animation` (Goa'uld female). The only cast-pose set found is the aim grid. No sequence named as a cast or sing animation was identified in these packages. Whether a `BS_` body has a cast animation is recorded in the ribbon rows (input for NM-D15).

## Rows

Column key: Tmpl = template id; Att = attack, Hit = reaction; Pkg = package and export; Body = skeleton or body type; Anim = animation name; Node = AnimTree node; Evt = original event or ability; Seq = server sequence and parameters; Tim = expected timing; Play = actual client playback; Miss = missing links; Fix = proposed correction; Verdict; Cls = classes (ten letters).

| Tmpl | Att or Hit | Pkg / export | Body | Anim | Node | Evt | Seq | Tim | Play | Miss | Fix | Verdict | Cls |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 34 Jaffa Staff | Att | `JM_Animation` / `StaffMelee` | Jaffa male | `sMAttack1`..`3` | U | ability 710 Staff Melee AA | U | U (NOT TESTED LIVE) | U | none found for the set itself | Server row naming `sMAttack1` if the stance routes to `StaffMelee` | server-row-possible | OOOUCUUUSS |
| 34 Jaffa Staff | Hit | `JM_Animation` / `StaffMelee` | Jaffa male | `sHit`, `cHit`, `sHitC`, `cHitC`; no `sHitS`/`cHitS` | U | player weapon hit KD on the Jaffa as Target: Burst set 289 HitBurst to cHitS/sHitS (absent in the staff stances), Single set 262 Hit and Melee set 301 HitMelee to cHit/sHit (hit-reaction-pipeline.md, "Player hits NPC") | U | U | glance or burst hit: no `sHitS` in the staff stance | burst hits have no `sHitS` (hit-reaction-pipeline) | UNRESOLVED: which set is loaded alongside `StaffMelee` decides it | unresolved | OOOUSUUUSU |
| 34 Jaffa Staff | Death | U (not traced) | Jaffa male | U | U | U | U | U | U | death set not established in this packet | none until traced | unresolved | UCUUUUUUUU |
| 34 Jaffa Staff | Att (ranged) | `JM_Animation` / `StaffRanged` | BS_JaffaMale | U (sequence names not listed in the findings) | U | ability 584 Staff Auto Attack | U | U | U | StaffRanged attack sequence names not traced | Trace in NM-D10 | unresolved | OCUUCUUUSU |
| 1380 / 1381 Praxis Guard and Lieutenant | Att | `JM_Animation` / `StaffMelee` (same body as 34) | Jaffa male | `sMAttack1`..`3` | U | ability 710 (per seed) | U | U | U | shoulders and cape differ only (`praxis-jaffa-lieutenant-ny08.md`); no NPC-type data client-side | Same as 34 | server-row-possible | OOOUCUUUSS |
| 1380 / 1381 Praxis Guard and Lieutenant | Hit | `JM_Animation` / `StaffMelee` | Jaffa male | `sHit`, `cHit`, `sHitC`, `cHitC`; no `sHitS`/`cHitS` | U | U | U | U | U | as 34 hit row | UNRESOLVED | unresolved | OOOUUUUUSU |
| 82 Bull Jaffa | Att | `JM_Animation` / `Hand2Hand` | Jaffa male | `sMAttack1`..`4` | U | item 2699 "Fists" binds 733 (EventID 6) | U | U (handoff 9.7 reports the fist animation worked in one live session, NOT TESTED LIVE here) | U | no Kismet for Jaffa unarmed melee | Keep current fist binding; no client patch | server-row-possible | OOOUCUUUSS |
| 82 Bull Jaffa | Hit | `JM_Animation` / `Hand2Hand` | Jaffa male | `sHitS`, `cHitS`, `sHit` | U | U | U | U | intermittent hit reactions (handoff 9.7) | which stance set is loaded is UNRESOLVED | Hit row to be checked in NM-A10 | unresolved | OOOUUUUUSU |
| 82 Bull Jaffa | Death | U | Jaffa male | U | U | U | U | U | U | not traced here | none until traced | unresolved | UCUUUUUUUU |
| 1395 Armed human (SMG) | Att | `HM_Animation` / `TwoHanded` (export 1864) | `BS_HumanMale` | `sRecoilBlend` (1745), `cRecoilBlend` (1751) | `sRecoilPlayer`, `cRecoilPlayer` (BodySet `CachedNodeNames`) | ability 559 'Automatic Weapon Auto Attack', event set 15 | seq 15, event 1001, `KIS-SA_Burst_Source`, NVP `getAmmoType=false` (already sent) | 0.667 s clip (NOT TESTED LIVE) | U | none: every KD key and both clips exist (nm-d09a F3-F4) | none; server state in nm-d09a F4 already holds | exists-plays-today | OOOOCCOUSS |
| 1395 Armed human (SMG) | Hit | `HM_Animation` / `TwoHanded` (export 1864) | `BS_HumanMale` | `sHit` (1710), `cHit` (1836), `sHitS` (1792), `cHitS` (1790), `sHitC`, `cHitC` | U | player weapon hit KD (hit-reaction-pipeline.md, "Player hits NPC") | U | U | intermittent hit reactions (handoff 9.4) | no clip is missing; intermittency is lab row V04-2 | none (nm-d09a open item 4) | exists-plays-today | OOOUSUUUSS |
| 1395 Armed human (SMG) | Death | U | `BS_HumanMale` | U | U | U | U | U | U | not traced here | none until traced | unresolved | UCUUUUUUUU |
| 211 Ashrak Assassin | Att (male) | `GM_Animation` / `RibbonDevice` | Goa'uld male | `sMAttack1`, `sMAttack2` | U | ability 710 and 584 (Staff abilities); ribbon weapon type 13 | U | U | U | ribbon Kismet `GA-Ribbon_Melee_01` exists; ability 584 and 710 bind staff-named abilities (handoff 9.6) | Server row naming `sMAttack1` for the male body (only if the stance routes to the named AnimSet; the stance mapping is UNRESOLVED, goauld-and-unas-combat-evidence.md open question 1) | server-row-possible | OOOUCUUUSS |
| 211 Ashrak Assassin | Att (ranged, cast) | `GM_Animation` / `RibbonDevice` | Goa'uld male | aim grid `sAIM_*`, `sAimIdle` | U | 711, 712 (non-electric ribbon) | U | U | U | no cast or sing sequence named in the package; aim grid is the only candidate | Input for NM-D15; decide whether the aim grid is the cast | unresolved | OOOUCUUUSU |
| 211 Ashrak Assassin | Hit | `GM_Animation` / `RibbonDevice` | BS_GoauldMale | U | U | U | U | U | T-pose when hit (handoff 9.6, NOT TESTED LIVE) | no ribbon hit AnimSet traced | Trace in NM-D15 | unresolved | OOUUUUUUSU |
| 211 Ashrak Assassin | Death | U | BS_GoauldMale | U | U | U | U | U | U | not traced | none until traced | unresolved | UCUUUUUUUU |
| 1404 Morrigan (Debug Area) | Att (female ribbon melee) | `GF_Animation` / `RibbonDevice` | BS_GoauldFemale | none (`sMAttack*` absent) | none | 584, 710 (completion-matrix-debug-area.md:103) | none | U | U | no RibbonDevice melee sequence in `GF_Animation` | `client-patch` candidate; a borrowed sequence from another body is not allowed (rule 6) | client-patch | OCSUCUUUUS |
| 210 Haughty Goa'uld | Att | `GM_Animation` / `RibbonDevice` | BS_GoauldMale | `sMAttack1`, `sMAttack2` | U | 584, 710 (completion-matrix-world.md:131) | U | U | U | as the 211 male row | as the 211 male row | server-row-possible | OCOUCUUUSS |
| 24 NID Guard | Att | `HM_Animation` / `TwoHanded` (export 1864) | `BS_HumanMale` | `sRecoilBlend` (1745), `cRecoilBlend` (1751) | `sRecoilPlayer`, `cRecoilPlayer` | ability 559 'Automatic Weapon Auto Attack', ability set 3 (completion-matrix-world.md:10); event set 15 | seq 15, event 1001, `KIS-SA_Burst_Source`, NVP `getAmmoType=false` (already sent) | 0.667 s clip (NOT TESTED LIVE) | delayed or inconsistent audio (handoff 9.16) | animation: none (nm-d09a F3-F4); audio stays with NM-D18 | animation: none; audio: NM-D18 | exists-plays-today (animation) | OOOOCCOUSS |
| 24 NID Guard | Hit | `HM_Animation` (stance sets) | `BS_HumanMale` | sHit, cHit, sHitS, cHitS in most stance sets (not StaffMelee or StaffRanged) | U | player weapon hit KD: Burst set 289 HitBurst to cHitS/sHitS, Single set 262 Hit to cHit/sHit (hit-reaction-pipeline.md, "Player hits NPC") | U | U | unreliable hit reactions (handoff 9.16) | no clip is missing: `TwoHanded` (export 1864) holds every hit clip (nm-d09a, verdict table); intermittency is lab row V04-2 | none (nm-d09a open item 4) | exists-plays-today | OOOUSUUUSS |
| 24 NID Guard | Death | U | `BS_HumanMale` | U | U | U | U | U | U | not traced | none until traced | unresolved | UCUUUUUUUU |
| 350 Straegis Fighter (pet) | Att (melee) | `MOB_StraegisFighter` / `Generic` + `STR-HandToHand_Melee_*` (ComponentKismetData) | `MOB_StraegisFighter` | U (sequence name not in the set list) | U | summon ability 221, 1156 (completion-matrix-world) | U | U | U | melee sequence name is not in `Generic`'s named list ; the same body's ranged attack for template 78 is in bindings-mechanical.md section 2.5 (`sBeamShoot`, ability 221); NM-C13 reconciles | Resolved in NM-D07 | unresolved | OOUUCUUUUU |
| 350 Straegis Fighter (pet) | Hit | `MOB_StraegisFighter` / `Generic` | `MOB_StraegisFighter` | `sHit`, `sHitC` (no `sHitS`) | U | U | U | U | which one plays is UNRESOLVED (NM-C05) | see NM-C05 | Resolved by NM-C05 and NM-D07 | unresolved | OOOUUUUUSU |
| 350 Straegis Fighter (pet) | Death | `MOB_StraegisFighter` / `Death_MOB_StraegisFighter` (ComponentKismetData) | `MOB_StraegisFighter` | `sDeath1` | U | U | U | U | U | none for the death hook | none needed for the death hook | server-row-possible | OOOUUUUUSS |
| 351 Jaffa Soldier (pet) | Att | `JM_Animation` / `StaffMelee` | `BS_JaffaMale` | `sMAttack1`..`3` | U | ability 584, 710, 1652 | U | U | U | as 34 attack | as 34 attack (only if the stance routes to `StaffMelee`; the stance mapping is UNRESOLVED, goauld-and-unas-combat-evidence.md open question 1) | server-row-possible | OOOUCUUUSS |
| 351 Jaffa Soldier (pet) | Hit | `JM_Animation` / `StaffMelee` | `BS_JaffaMale` | `sHit`, `cHit`, `sHitC`, `cHitC`; no `sHitS`/`cHitS` | U | U | U | U | U | as 34 hit | UNRESOLVED | unresolved | OOOUUUUUSU |
| 352 Jaffa Prime (pet) | Att | `JM_Animation` / `StaffMelee` | `BS_JaffaMale` | `sMAttack1`..`3` | U | ability 584, 710, 1654 | U | U | U | as 34 attack | as 34 attack (only if the stance routes to `StaffMelee`; the stance mapping is UNRESOLVED, goauld-and-unas-combat-evidence.md open question 1) | server-row-possible | OOOUCUUUSS |
| 352 Jaffa Prime (pet) | Hit | `JM_Animation` / `StaffMelee` | `BS_JaffaMale` | `sHit`, `cHit`, `sHitC`, `cHitC`; no `sHitS`/`cHitS` | U | U | U | U | U | as 34 hit | UNRESOLVED | unresolved | OOOUUUUUSU |
| 353 Lo'Taur Servant (pet) | Att | U | `BS_GoauldMale` | U | U | ability 1653, 3326..3329 | U | U | U | not traced in this packet | Trace in NM-D16 or NM-E06 | unresolved | UCUUCUUUUU |
| 10 Col Marsh (pet, SMG) | Att | `HM_Animation` / `TwoHanded` (export 1864), as 1395 | `BS_HumanMale` | `sRecoilBlend` (1745), `cRecoilBlend` (1751) | `sRecoilPlayer`, `cRecoilPlayer` | ability 559 'Automatic Weapon Auto Attack', 595 'Automatic Weapon Melee AA' (ability set 366) | 559: seq 15, event 1001, `KIS-SA_Burst_Source`, NVP `getAmmoType=false` (already sent) | 0.667 s clip (NOT TESTED LIVE) | U | 559: none (nm-d09a F3-F4); 595 melee not traced (nm-d09a open item 3) | none for 559 | exists-plays-today (559) | OOOOCCOUSS |
| Pistol | Att | U | BS_HumanMale | U | U | U | U | U | U | no template in scope wears a pistol (WP_Pistol_1A exists) | Trace in NM-E06 | unresolved | UCUUUUUUUU |
| Pistol | Hit | U | BS_HumanMale | U | U | U | U | U | U | no template in scope wears a pistol (WP_Pistol_1A exists) | Trace in NM-E06 | unresolved | UCUUUUUUUU |
| Pistol | Death | U | BS_HumanMale | U | U | U | U | U | U | no template in scope wears a pistol (WP_Pistol_1A exists) | Trace in NM-E06 | unresolved | UCUUUUUUUU |

## Missing links and open items

1. Closed by NM-D09a: the SMG (`WP_SMG_1A`, `Weapon = 2`) loads `HM_Animation` `TwoHanded` (export 1864) plus `Generic`; the shot clips are `sRecoilBlend` / `cRecoilBlend`, and every hit clip is present. Verdict `exists-plays-today` for 1395, 24 and 10 (`worknotes/nm-d09a-smg-stance.md`). The 595 melee path stays open there (item 3).
2. The NID death set (template 24) was not traced; its attack and hit rows are closed by NM-D09a (rows above). Owner: NM-D18, NM-C02.
3. The death sets of the staff, unarmed and SMG families were not traced in this packet.
4. The ribbon body mapping is taken from the completion matrices (210 male, 1404 female), not re-checked in the client. The cast question (aim grid versus a true cast sequence) is left for NM-D15.
5. Template 353 (Lo'Taur Servant, `BS_GoauldMale`) and the other rows marked U need the same trace.
6. The Straegis Fighter melee sequence name and the hit choice (`sHit` or `sHitC`) belong to NM-C05 and NM-D07; the same body's ranged attack for template 78 is in bindings-mechanical.md section 2.5 (`sBeamShoot`, ability 221); NM-C13 reconciles.

## Missing-resource list

- No `sHitS`/`cHitS` for the Jaffa staff stances (`StaffMelee`, `StaffRanged`). No `StaffShared` set exists in `JM_Animation`. Where looked: `hit-reaction-pipeline.md`, Jaffa male row.
- No `RibbonDevice` melee sequence in `GF_Animation` (female ribbon). Where looked: `goauld-and-unas-combat-evidence.md` section 3, female row.
- No cast or sing sequence named in `RibbonDevice` (male or female). Where looked: the same findings section, male row.
- No `Hand2Hand` set in the Goa'uld body. Not needed for the rows here.

## Verdict summary

- Staff attack rows (34, 1380, 1381, 351, 352): server-row-possible, with the hit rows unresolved.
- Unarmed attack (82): server-row-possible.
- Ribbon male attack (211, 210): server-row-possible. Ribbon ranged cast (211): unresolved for NM-D15. Ribbon female melee (1404): client-patch.
- Straegis Fighter death (350): server-row-possible. Melee and hit rows: unresolved (NM-C05, NM-D07).
- SMG (1395, 10), NID (24) and Lo'Taur Servant (353): unresolved.
