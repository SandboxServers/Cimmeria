# Owner questions after waves 0-1 (NX and NR)

Type: worknote. Written by the architect at the 2026-11-28 wave boundary. Audience: the orchestrator, who asks the owner.

Each question has two options. The recommended option is first. The evidence path is the file to read before answering. All eight are **BlockedDecision** until the owner answers. NX-10 and NR-10 can start before then and carry both options, clearly marked.

Already decided (owner, 2026-11-28; not asked again): D-NX1, D-NX2 (Horden gets 983 Bite, invisible, RECONSTRUCTED), D-NX3 (Titan-only abilities 3500-3503, RECONSTRUCTED), D-NR1, D-NR2, D-NR3 and D-NR5.

## V1.1 (Straegis Titan)

### D-NX4: the name a player sees for a new Titan ability

The client shows "<Unknown Ability>" in the combat log and floating text for an ability id outside its catalogue (3500+). It does not crash or drop the hit.

- **(A, recommended)** Accept "<Unknown Ability>" for 3500-3503 and skip NX-18. It is cosmetic, it saves a Rust packet, and NX-18 can still be built later.
- **(B)** Build NX-18: an ability-override category that adds the four names at startup through the #840 resync, so the client shows the real names.

Evidence: `docs/reverse-engineering/findings/npc-unknown-ability-id.md` § 2 Q2 and § 3.

### D-NX5: the tasker mechanic

The client has no tasker creature: no mesh, body set, animation set or template. Text string 8091 "Straegis Tasker" is the only trace. `CreateTasker` is a 4.6 s converge-then-flash effect, and `DetonateTasker` is a 3.3 s fixed beam with no actor target and no area shape.

- **(A, recommended)** No minion. `CreateTasker` (3502) marks a ground point under the target, and `DetonateTasker` (3503) hits that point as a delayed area attack. The radius, delay and damage are RECONSTRUCTED and labelled so.
- **(B)** Presentation only. 3502 and 3503 play their animations and effects but do no damage and leave no ground point.

Evidence: `docs/reverse-engineering/findings/straegis-titan-vfx-and-tasker.md` § 3, § 6 and § "D-NX5 facts for the owner".

### D-NX6: what the Titan's `D` animation set means

Both Titan attacks exist only in the `D` set (`DMelee_FINAL`, `DRAttack_FINAL`), joined to the `s` set by `DTransition`. The client cannot switch a creature between the two sets as a combat stance: a stance only chooses an AnimSet, and the Titan has one. The `D`-suffixed effects read as damaged-state variants. This is still UNRESOLVED, with a lean to a damage phase.

- **(A, recommended)** A damage phase. At 50% health the Titan switches once: `DTransition` plays, and from then on it uses the `D` idle and attacks. The 50% threshold is RECONSTRUCTED. NX-10 decides which abilities each phase may cast.
- **(B)** No phase. The attacks play their `D` sequences as one-shots from the first fight, and NX-14 adds only a test that no phase mechanic runs.

Evidence: `docs/reverse-engineering/findings/creature-animation-path.md` § 1.4 and § 5; `docs/reverse-engineering/findings/straegis-titan-assets.md` § 2 and § 5; `docs/reverse-engineering/findings/straegis-titan-vfx-and-tasker.md` § 2.

### D-NX7: how animation and effects are verified in the lab

- **(A, recommended)** The lab driver takes `lab_screenshot` with `image: true` at fixed beats (aggro, each cast, 50% health, death). The owner or user also watches one short session and signs off that animation and effects stay in sync. Sound stays NOT VERIFIED (G3).
- **(B)** Screenshots only, graded by the orchestrator. There is no owner watch session, so sync is not verified.

Evidence: `docs/analysis/npc-combat-v1-1/README.md` D-NX7 and gate G3; V1 `docs/analysis/npc-combat-reference/w4-lab-results.md` (V1 verified no presentation).

### D-NX8: Titan loot

Item 2041 "Theme crystal from a Straegis Titan" and mission A04 "A Different Drummer" (kill a Titan) exist in the client. No loot table links them.

- **(A, recommended)** New loot table 40 holding item 2041, on the Debug Area spawn 14320 only. It is a RECONSTRUCTED link from the item text. World template 79 and mission A04 do not change.
- **(B)** No loot change.

Evidence: `docs/analysis/npc-combat-v1-1/README.md` F7; `docs/analysis/npc-combat-v1-1/work-packets-w2-w5.md` § NX-13 step 4.

## V2 (remaining roster)

### D-NR6: hostile unarmed humans and Jaffa (batch B7, 62 rows)

The Jaffa body has the swing animation (`Hand2Hand` `sMAttack1`..`4`), and the client's unarmed weapon is item 2699 "Fists" with ability 733. No Jaffa-body unarmed Kismet hook exists. Whether an NPC with no weapon plays the swing is a lab question.

- **(A, recommended)** Give the B7 hostiles 733 Fists Melee AA, labelled STRONGLY INFERRED. The V2 lab session (NR-40) checks the swing. Friendly NPCs keep holding fire.
- **(B)** Hold fire. The B7 rows go to NR-34's hold-fire pins.

Evidence: `docs/reverse-engineering/findings/goauld-and-unas-combat-evidence.md` § 3.3 and § 7 row 4; `docs/analysis/npc-combat-v2/backlog.md` B7.

### D-NR7: Goa'uld with the Elec ribbon device

The only seeded Goa'uld weapon is `WP_Ribbon_Elec_1A`, on templates 210, 211, 1404, 1535, 1536 and 1545. In the client, the Elec ribbon items bind 710 Staff Melee AA and 584 Staff Auto Attack. Only the non-electric ribbon items bind 711/712. The female ribbon set has no melee swing.

- **(A, recommended)** Do what the client does. The six Elec-ribbon templates get 710/584, labelled EARLIEST LEGACY DATA (the item binding). Goa'uld with no weapon component hold fire, and any boss special waits for its own evidence.
- **(B)** Give them the ribbon-device pair 711/712, which the names suggest but the Elec items do not bind.

Evidence: `docs/reverse-engineering/findings/goauld-and-unas-combat-evidence.md` § 5.2, § 7 rows 1a, 1d and 1e, and § "What this means for the decisions".

### D-NR10: Twilla Tree

The Twilla has attack animations on both halves: `sMAttack1` and `sRAttack1-3` (STRONGLY INFERRED, from the cooked file). Mission `_207` and dialogs `_496`, `_602`, `_771` and `_908` call it a hostile infestation. No cooked ability names it.

- **(A, recommended)** A RECONSTRUCTED stationary set: 1433 Mob Strike in melee range plus one ranged ability that NR-10 picks. The pairing is labelled RECONSTRUCTED.
- **(B)** Hold fire. The Twilla goes to NR-34's hold-fire pins.

Evidence: `docs/reverse-engineering/findings/mechanical-and-other-creature-assets.md` § 2 (Twilla Tree), § 6 and § 7 item 3.
