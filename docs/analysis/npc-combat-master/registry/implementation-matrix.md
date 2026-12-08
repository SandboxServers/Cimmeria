# NPC combat master: implementation matrix (NM-L07b, D-NM96)

> **Type:** reference. **Audience:** the orchestrator, per-family audit owners, the owner. **Last updated:** 2026-12-07. **Companions:** [npc-completion.md](npc-completion.md) (C17), [../addendum-7-ledger.md](../addendum-7-ledger.md), [../addendum-7-disposition.md](../addendum-7-disposition.md).

This matrix sits **beside** C17, not in place of it. **C17 stays unpopulated: 0 of 239 stage cells filled in every stage (D-NM86).** Nothing below is a C17 cell and none may be reported as one.

Columns: **Inventory** is research or a dossier that exists (not that anything is implemented). **Integration** is what is merged on main (TEST ONLY / NOT TESTED LIVE unless stated). **Client-verified playback** is only an original-client check graded by a lab run; none exists, so every cell reads "none" and the player's 2026-12-07 report is quoted in the notes as an observation.

| Area (disposition section) | Inventory | Integration | Client-verified playback | Dec 7 player observation (OBSERVED) |
|---|---|---|---|---|
| Drone and Fighter, Straegis 78 (4.1, 4.6) | `npc/straegis-fighter-78.md`, `re/death-presentation.md` | NM-U07 trace merged; death chain not fixed | none | no animation, stays standing after death; "A possible melee attack animation was observed" (4.6a); [disposition](../addendum-7-disposition.md) 4.1, 4.6 |
| ScavDog 76 (4.2) | `npc/scavdog-76.md` | U04, U05 traces merged; D45 speed merged earlier | none | bite and death seen; no hit reaction, drool, name; [disposition](../addendum-7-disposition.md) 4.2 |
| Jaffa family (4.3, 4.4) | `npc/jaffa-family.md` | U01, U02, U14 analysis merged; D-NM89 answered 2026-12-08 (melee only inside reach); NM-U03 Ready | none | visible projectile reported (4.3a); staff melee "no longer reliably present" (4.3h); Bull Jaffa raises a hand "resembling a rally or gathering signal" (4.4a); [disposition](../addendum-7-disposition.md) 4.3, 4.4 |
| Rotation, all bodies (4.2j, 4.5b, 5a) | NM-T01, NM-T04 | U16 row-shape and U16a chase-turn rows merged (TEST ONLY); U17 not started | none | slow, stepped; [disposition](../addendum-7-disposition.md) 4.2j, 4.5b, 5a |
| Titan 79 (4.12) | `npc/straegis-titan-79.md` | U06 trace merged; D36..D38 earlier | none | motionless; no presentation; [disposition](../addendum-7-disposition.md) 4.12 |
| Beacon (4.13) | patch 019 research | attack removed (D-NM62 (c)) | none | idle and death seen; [disposition](../addendum-7-disposition.md) 4.13 |
| Rocket body 70 (4.14) | route 1618/1619/3128/3129 audit pending | none new | none | "possible rocket-launch animation" (4.14a) and death animation (4.14b); no projectile or attack effect (4.14c), no sounds (4.14d), no hit reactions (4.14e); [disposition](../addendum-7-disposition.md) 4.14 |
| Ashrak (4.15) | `design/ashrak-reconstruction-proposal.md` | U09, U10 merged; D-NM92, D-NM93 open | none | underwear, A-pose, high Health, no disengage; [disposition](../addendum-7-disposition.md) 4.15 |
| Organic creatures: AMBRat, Carnosaur, Rhinolion (4.9 to 4.11) | `re/` death notes (NM-C10 for 74, 75) | none new | none | running or death seen; no attack, sound; [disposition](../addendum-7-disposition.md) 4.9 to 4.11 |
| Rooted bodies (4.7, 4.8) | route 1625/3135 | none new | none | attack seen on 4.8; no sound on either; [disposition](../addendum-7-disposition.md) 4.7, 4.8 |
| Execution model, all attacks (10.1) | U18 timeline | U18 merged | none | sound, animation, damage out of sync; [disposition](../addendum-7-disposition.md) 10.1 |
| Loot rotation (20.1) | `design/round-robin-rotation.md` | O03 ownership (A5/A6); rotation unchanged | none | not observed in the session; [disposition](../addendum-7-disposition.md) 20.1 |
| Engagement music (19) | cue list in disposition | built, default off | none | "No combat music was heard" (5p); default off in code (CURRENT CIMMERIA IMPLEMENTATION); the deployed setting is not recorded; [disposition](../addendum-7-disposition.md) 19 |
| NID Guard (4.5) | none new | aggro cue merged earlier (NM-S03b, #2262) | none | hit reactions "relatively reliable" (4.5a); rotation "too slow" (4.5b); no passive-to-combat animation (4.5c); no name-colour change (4.5d); [disposition](../addendum-7-disposition.md) 4.5 |
