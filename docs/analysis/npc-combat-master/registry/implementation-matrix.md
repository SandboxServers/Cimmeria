# NPC combat master: implementation matrix (NM-L07b, D-NM96)

> **Type:** reference. **Audience:** the orchestrator, per-family audit owners, the owner. **Last updated:** 2026-12-07. **Companions:** [npc-completion.md](npc-completion.md) (C17), [../addendum-7-ledger.md](../addendum-7-ledger.md), [../addendum-7-disposition.md](../addendum-7-disposition.md).

This matrix sits **beside** C17, not in place of it. **C17 stays unpopulated: 0 of 239 stage cells filled in every stage (D-NM86).** Nothing below is a C17 cell and none may be reported as one.

Columns: **Inventory** is research or a dossier that exists (not that anything is implemented). **Integration** is what is merged on main (TEST ONLY / NOT TESTED LIVE unless stated). **Client-verified playback** is only an original-client check graded by a lab run; none exists, so every cell reads "none" and the player's 2026-12-07 report is quoted in the notes as an observation.

| Area (disposition section) | Inventory | Integration | Client-verified playback | Dec 7 player observation (OBSERVED) |
|---|---|---|---|---|
| Drone and Fighter, Straegis 78 (4.1, 4.6) | `npc/straegis-fighter-78.md`, `re/death-presentation.md` | NM-U07 trace merged; death chain not fixed | none | no animation, stays standing after death |
| ScavDog 76 (4.2) | `npc/scavdog-76.md` | U04, U05 traces merged; D45 speed merged earlier | none | bite and death seen; no hit reaction, drool, name |
| Jaffa family (4.3, 4.4) | `npc/jaffa-family.md` | U01, U02, U14 analysis merged; D-NM89 open | none | ranged and aggro seen; staff melee unreliable |
| Rotation, all bodies (4.2j, 4.5b, 5a) | NM-T01, NM-T04 | U16, U16a ruling merged; U17 not started | none | slow, stepped |
| Titan 79 (4.12) | `npc/straegis-titan-79.md` | U06 trace merged; D36..D38 earlier | none | motionless; no presentation |
| Beacon (4.13) | patch 019 research | attack removed (D-NM62 (c)) | none | idle and death seen |
| Rocket body 70 (4.14) | route 1618/1619/3128/3129 audit pending | none new | none | launch animation and death seen; no projectile, sound |
| Ashrak (4.15) | `design/ashrak-reconstruction-proposal.md` | U09, U10 merged; D-NM92, D-NM93 open | none | underwear, A-pose, high Health, no disengage |
| Organic creatures: AMBRat, Carnosaur, Rhinolion (4.9 to 4.11) | `re/` death notes (NM-C10 for 74, 75) | none new | none | running or death seen; no attack, sound |
| Rooted bodies (4.7, 4.8) | route 1625/3135 | none new | none | attack seen on 4.8; no sound on either |
| Execution model, all attacks (10.1) | U18 timeline | U18 merged | none | sound, animation, damage out of sync |
| Loot rotation (20.1) | `design/round-robin-rotation.md` | O03 ownership (A5/A6); rotation unchanged | none | not observed in the session |
| Engagement music (19) | cue list in disposition | built, default off | none | none heard (flag unset) |
