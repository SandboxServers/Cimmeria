# NPC combat master: roster defects, creatures, mechanicals and pets

Type: registry (analysis). Packet NM-E07e. Sources: [creatures-mechanicals.md](../audit/creatures-mechanicals.md) and [pets-dummies.md](../audit/pets-dummies.md). Contract: [C13 roster ownership register](../work-packets.md#c13-roster-ownership-register-nm-e09-nm-e10), amended by [C13a (defect registers, amends C13)](../work-packets-e2.md#contract-c13a-defect-registers-amends-c13). Evidence classes and status labels are copied from the cited audit lines; TEST ONLY / NOT TESTED LIVE.

## Defects

| Tid | Family | Category | Defect | Evidence | Original asset (C15) | Alternative binding | Fix packet |
|---|---|---|---|---|---|---|---|
| 1562 | BS_AN_Android / set none | animation | No combat animation; bind pose expected | `audit/creatures-mechanicals.md:239`; ORIGINAL CLIENT VERIFIED (empty AnimSet stub); Known limitation; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E12 |
| 400 | BS_DeployableLow / set none | appearance | Body-to-1012 binding unresolved; no client asset ties it | `audit/creatures-mechanicals.md:249`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E11 |
| 400 | BS_DeployableLow / set none | targeting | Targetable and target frame unresolved; AoE and cone lists | `audit/creatures-mechanicals.md:257`; UNRESOLVED (NM-E07); Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E14 |
| 353 | BS_GoauldMale / set 353 | ability | Attack row presentation unresolved (category by default) | `audit/pets-dummies.md:84`; UNRESOLVED (NM-D16); Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E08 |
| 353 | BS_GoauldMale / set 353 | ability | Never attacks or heals (K12); heal branch absent | `audit/pets-dummies.md:86`; RECONSTRUCTED (PT-11); Known limitation; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E08 |
| 10 | BS_HumanMale / set 366 | ability | SMG attack sequence unresolved (category by default) | `audit/pets-dummies.md:26`; UNRESOLVED (NM-D09); Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E08 |
| 351 | BS_JaffaMale / set 351 | equipment | Staff bolt on a template with no staff component unresolved | `audit/pets-dummies.md:56`; UNRESOLVED (NM-D10); Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E11 |
| 351 | BS_JaffaMale / set 351 | equipment | Staff stance routing to StaffMelee unresolved | `audit/pets-dummies.md:56`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E11 |
| 352 | BS_JaffaMale / set 352 | equipment | Staff bolt on a template with no staff component unresolved | `audit/pets-dummies.md:56`; UNRESOLVED (NM-D10); Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E11 |
| 352 | BS_JaffaMale / set 352 | equipment | Staff stance routing to StaffMelee unresolved | `audit/pets-dummies.md:56`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E11 |
| 70 | BS_MOB_BattleWalker / set 375 | animation | Turret AnimSet unresolved | `audit/creatures-mechanicals.md:88`; UNRESOLVED (NM-C02); Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E12 |
| 70 | BS_MOB_BattleWalker / set 375 | sound | No attack or death sound (M7) | `audit/creatures-mechanicals.md:95`; UNRESOLVED; Known limitation; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E13 |
| 71 | BS_MOB_Carnosaur / set 381 | animation | No attack clip; row 3120 plays nothing | `audit/creatures-mechanicals.md:160`; UNRESOLVED; Known limitation; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E12 |
| 4 | BS_MOB_DroneFlyer / set 2 | animation | Body caches no node names; Flyer_Animset has no attack sequence | `audit/creatures-mechanicals.md:22`; ORIGINAL CLIENT VERIFIED (BM); Known limitation; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | event set 802, beam sequences 1866 and 2894 (beam, not body) | NM-E12 |
| 4 | BS_MOB_DroneFlyer / set 2 | animation | No attack body clip between casts | `audit/creatures-mechanicals.md:33`; ORIGINAL CLIENT VERIFIED (BM); Known limitation; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E12 |
| 4 | BS_MOB_DroneFlyer / set 2 | sound | Interrupt sound on a cast interrupt unverified (M5 path) | `audit/creatures-mechanicals.md:34`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E13 |
| 145 | BS_MOB_DroneFlyer / set 2 | animation | Body caches no node names; Flyer_Animset has no attack sequence | `audit/creatures-mechanicals.md:22`; ORIGINAL CLIENT VERIFIED (BM); Known limitation; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | event set 802, beam sequences 1866 and 2894 (beam, not body) | NM-E12 |
| 145 | BS_MOB_DroneFlyer / set 2 | movement | Patrol or noncombat role unresolved | `audit/creatures-mechanicals.md:40`; UNRESOLVED (NM-E07); Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E14 |
| 1563 | BS_MOB_DroneTank / set none | ability | No ability set; why unresolved (NR-06 found no source) | `audit/creatures-mechanicals.md:49`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | none-found (NR-06) | NM-E08 |
| 1557 | BS_MOB_LennyBaby / set none | animation | LennyBabyAnim has no attack, hit or death clip; AnimSet applicability unresolved | `audit/creatures-mechanicals.md:225`; ORIGINAL CLIENT VERIFIED (LennyBabyAnim); Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E12 |
| 74 | BS_MOB_Rat / set 380 | animation | No attack or hit clip in the asset | `audit/creatures-mechanicals.md:181`; ORIGINAL CLIENT VERIFIED (absent); Known limitation; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E12 |
| 76 | BS_MOB_ScavDog / set 6 | sound | No hit or death sound until activated (M9) | `audit/creatures-mechanicals.md:205`; UNRESOLVED; Known limitation; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E13 |
| 77 | BS_MOB_StraegisBeacon / set 386 | ability | Log names `<Unknown Ability>` for 3510 | `audit/creatures-mechanicals.md:120`; RECONSTRUCTED (D-NX4); Known limitation; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E08 |
| 77 | BS_MOB_StraegisBeacon / set 386 | sound | Interrupt sound unknown (M5 interupt path) | `audit/creatures-mechanicals.md:124`; UNRESOLVED (NM-C09); Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E13 |
| 350 | BS_MOB_StraegisFighter / set 350 | animation | Hit clip sHit or sHitC unresolved; sHitS absent | `audit/pets-dummies.md:44`; UNRESOLVED (NM-C05, NM-D07); Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E12 |
| 350 | BS_MOB_StraegisFighter / set 350 | ability | Whether 78's attack row serves the pet clone unresolved (category by default) | `audit/pets-dummies.md:44`; UNRESOLVED (NM-D07); Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E08 |
| 350 | BS_MOB_StraegisFighter / set 350 | ability | Loses every 1v1 to a Rat; casts wasted on Disengage (K35) | `audit/pets-dummies.md:46`; RECONSTRUCTED (pets campaign); Known limitation; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E08 |
| 78 | BS_MOB_StraegisFighter / set 385 | sound | No sound on any event (M8) | `audit/creatures-mechanicals.md:135`; UNRESOLVED; Known limitation; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E13 |
| 79 | BS_MOB_StraegisTitan / set 360 | ability | Combat log naming of 3500-3503 unresolved (category by default) | `audit/creatures-mechanicals.md:140`; RECONSTRUCTED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E08 |
| 79 | BS_MOB_StraegisTitan / set 360 | client only | Damaged-phase visuals need client patches NM-K03 and NM-K04 | `audit/creatures-mechanicals.md:145`; UNRESOLVED; Known limitation; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-K09 (planned: NM-K03, NM-K04) |
| 80 | BS_MOB_TwillaTree / set 384 | client only | Upper half unresolved; needs client work under NM-K07 | `audit/creatures-mechanicals.md:210`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-K09 (planned: NM-K07) |
| 81 | MOB_AncientDrone_BS / set 374 | client only | No attack animation before the client patch NM-K08 | `audit/creatures-mechanicals.md:105`; ORIGINAL CLIENT VERIFIED (body); Known limitation; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-K09 (planned: NM-K08) |
| 81 | MOB_AncientDrone_BS / set 374 | sound | No sound on attack or death (M7) | `audit/creatures-mechanicals.md:108`; UNRESOLVED; Known limitation; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E13 |
| 69 | MOB_Goauld_Drone / set 373 | targeting | Faction 1 friendly; hostile only if content changes faction | `audit/creatures-mechanicals.md:66`; UNRESOLVED (NM-E07); Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E14 |
| 1396 | MOB_Goauld_Drone / set 373 | sound | No hit sound (M6) | `audit/creatures-mechanicals.md:80`; UNRESOLVED; Known limitation; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E13 |

## Flagged lines that are not defects

| Audit line | Kind | Note |
|---|---|---|
| `audit/creatures-mechanicals.md:10` | narrative | Format legend: field rule. |
| `audit/creatures-mechanicals.md:11` | narrative | Format legend: assignment rule. |
| `audit/creatures-mechanicals.md:14` | narrative | Evidence-class and status-label legend. |
| `audit/creatures-mechanicals.md:50` | proposal | Lineup 1563 proposal; cited again in the proposals file. |
| `audit/creatures-mechanicals.md:216` | duplicate of `audit/creatures-mechanicals.md:210` | Same upper-half gap for 80. |
| `audit/creatures-mechanicals.md:226` | proposal | Lineup 1557 assignment; cited again in the proposals file. |
| `audit/pets-dummies.md:16` | narrative | Format legend: UNRESOLVED packet marker. |
| `audit/pets-dummies.md:18` | narrative | Evidence-class and status-label legend. |
| `audit/pets-dummies.md:27` | duplicate of `audit/pets-dummies.md:98` | Col Marsh fire question, same as the open item. |
| `audit/pets-dummies.md:32` | narrative | Acceptance criterion; the decision is at line 98. |
| `audit/pets-dummies.md:98` | proposal | Col Marsh should fight or not; cited again in the proposals file. |
| `audit/pets-dummies.md:99` | duplicate of `audit/pets-dummies.md:26` | Col Marsh SMG attack sequence, open-items table. |
| `audit/pets-dummies.md:100` | duplicate of `audit/pets-dummies.md:44` | Straegis pet hit sequence, open-items table. |
| `audit/pets-dummies.md:101` | duplicate of `audit/pets-dummies.md:56` | Jaffa pet staff routing, open-items table. |
| `audit/pets-dummies.md:102` | duplicate of `audit/pets-dummies.md:84` | Lo'Taur attack presentation, open-items table. |
