# NM-U06 Titan motionless: lifecycle trace

> Type: worknote (investigation). Packet NM-U06, addendum 7 section 4.12. Written against `ecb15108a`. Docs and one TEST ONLY harness; no runtime code, no seed change.

Player-reported evidence (addendum 7 section 4.12): "The Titan remained completely motionless during the observed test." Which spawn the tester fought is UNRESOLVED (NM-U00 not merged): both candidates are traced.

## 1. Which Titan

| Spawn | Template | Seed row | Behaviour class |
|---|---|---|---|
| 14320 `DebugArea_NT_Titan` at (540, 16.62, -710), respawn 30 | 79 | `db/resources/Worlds/Seed/spawnlist_debug_area_creatures.sql:13` | Live AI: aggressive, set 360, event set 570 (CURRENT CIMMERIA IMPLEMENTATION) |
| 14030 `DebugArea_VisualLineup_79`, lineup 1570 | 1570 | `db/resources/Worlds/Seed/spawnlist_debug_area_lineup.sql:363` | Passive display actor: `is_stationary = true` on the spawn row; faction 1, event set NULL, set 360 on the template row (CURRENT CIMMERIA IMPLEMENTATION, `db/resources/Entities/Seed/entity_templates_debug_area_lineup.sql:460`) |

The lineup Titan is stationary by seed (D-NR4). If the tester fought the lineup Titan (UNRESOLVED, NM-U00), a motionless Titan is the seeded behaviour. A "the Titan should move" expectation applies to spawn 14320 only.

## 2. Static reading (CURRENT CIMMERIA IMPLEMENTATION)

- Template 79: `move_speed` NULL (default), no aggro radius override, no aggression override, ability set 360 (3500 melee, 3501 ranged, 3502/3503 tasker pair), `body_set MOB_StraegisTitan.BS_MOB_StraegisTitan`.
- Aggro radius: `DEFAULT_AGGRO_RADIUS = 18.0` world units, horizontal (`crates/cell-world/src/cell/combat/aggression.rs:25`, `aggro_radius`). A player farther than 18 u never wakes it.
- Other Idle-scan gates: the scan also rejects a player more than 4 u above or below the Titan (`out_of_vertical_band`, `AGGRO_VERTICAL_BAND` in `aggression.rs:37`) and a player with no line of sight (`no_los`; `Unknown` fails closed where a navmesh or collision occluder exists), after same_faction / not_hostile / gm_ignored (CURRENT CIMMERIA IMPLEMENTATION, `crates/cell-combat/src/cell/service/npc_ai/aggro_gates.rs:54-159`). The harness fixture is flat with no navmesh or occluder, so the vertical band and LOS gates are TEST ONLY / NOT TESTED here. Which gate rejected the player in the December 7 session is UNRESOLVED; the reason field of `npc_ai.aggro_scan event=candidate_rejected` in the session log is the discriminator (NM-U00).
- Rooted: `ROOTED_BODY_SETS` holds only the Twilla Tree (`crates/entity/src/cell_entity/rooted_body.rs:15`). The Titan is not rooted, so #2141 / #2188 rooted handling and the facing exemption do not apply to it.
- Phase: `titan/phase.rs` switches S to D at half health; S allows 3500 and 3501 only. The phase hold does not gate movement (`titan/mod.rs`, `ability_allowed`).
- Reach: `npc_melee_reach` row (79, reach 3.0, body radius 4.2) = 7.2 m (`db/resources/Entities/Seed/npc_melee_reach.sql:36`). Client collision 9.25 m (addendum section 17) is larger, so a melee stop at 7.2 m can leave the player visually inside the body (STRONGLY INFERRED).
- Presentation: `npc_ability_presentation` (79, 3501, set 1615), sequence 3125.
- Damaged-phase effects: while in phase D the server re-sends the onSequence pair 3035 (HeartD) and 3036 (IdleD) every 4 s (RESEND_PERIOD, a whole number of the 2 s fight ticks, provisional D-NM51); each client loop ends by pfx1LifeSpan 8.0 s (LIFESPAN), so two loops overlap for 4 s per cycle (CURRENT CIMMERIA IMPLEMENTATION, `crates/cell-combat/src/cell/service/npc_ai/titan/phase_effects.rs:22-27`). The harness never reaches phase D, so these resends are TEST ONLY / NOT TESTED here; the overlap and lifetime measurement belongs to NM-U33.

## 3. Harness rows (TEST ONLY / NOT TESTED LIVE)

Harness: `creatures/titan_lifecycle_investigation.rs`, test `live_db_titan_lifecycle_rows_at_8_20_40m`. Template 79 spawned in `fight_space`, player at the origin with 100000 Health, 10 passes of 2 s per distance. Command: `pwsh tools/build-lane/live-db-test.ps1 titan_lifecycle --no-capture`. No navmesh or collision is loaded in this fixture (the fixture's own limitation), so no wall or LOS gating is exercised.

| Distance | AI state (all passes) | Launches (10 passes) | Position moved | Yaw |
|---|---|---|---|---|
| 8 m | Fighting from pass 0 | 9, all ability 3501 (ranged); 3500 never | 0.00 m | one -1.571 rad turn on pass 1, then 0 |
| 20 m | Idle | 0 | 0.00 m | 0 |
| 40 m | Idle | 0 | 0.00 m | 0 |

Observed (TEST ONLY): at 8 m the Titan is AI-active but never closes the 8 m gap (0.00 m moved over 20 s) and casts ranged 3501 each pass. At 20 m and 40 m it stays Idle: both are beyond the 18 u aggro radius and the Idle AI has no wander or patrol for template 79, so it produces no motion at all. The phase column stayed S in every row: the harness does not damage the Titan.

## 4. Findings

- **U06-F1** (CURRENT CIMMERIA IMPLEMENTATION, TEST ONLY): outside 18 u the spawn-14320 Titan is Idle and fully motionless, as seeded. The Titan body is about 35 m (seed eye_height 35.15, npc/straegis-titan-79.md:38, STRONGLY INFERRED); a tester at 20 m or more could see it close yet stand outside aggro. A perception gap is a CANDIDATE cause (which spawn the tester fought and where they stood are UNRESOLVED), not the finding. Vertical-band and LOS rejection at the real spawn are further CANDIDATE causes (UNRESOLVED).
- **U06-F2** (TEST ONLY): inside aggro at 8 m the Titan fights from where it stands: it turns once, casts 3501 and does not move. Why it does not chase: the D-NY3 ranged hold (`tactical_range.rs:14-39`, OWNER DECISION D-NY3 2026-11-28, RECONSTRUCTED) keeps an NPC beyond melee reach (7.2 m) in place while a known ranged ability reaches the target; 3501 reaches 8 m (STRONGLY INFERRED from the code; the harness rows are consistent with it; the 3501 max range itself was not read). The hold is the owner-decided behaviour, not a defect. A player who stands at 8 to 18 m sees a Titan that casts but does not walk. Whether 3501 at 8 m shows a visible animation on the client is UNRESOLVED (client side; V16).
- **U06-F3** (STRONGLY INFERRED): the lineup Titan 1570 is stationary and passive by seed; a motionless report on it would match the seed.
- **U06-F4** (UNRESOLVED): client package loading and animation presentation of the Titan idle are not testable server-side. Patch 020 is not assumed to be a cause (task instruction); no evidence either way here.
- No server fix is obvious beyond the owner-level question in U06-F2, so none is written.

## Hand-off

| Finding id | Observation (quoted, § 4 row id) | Candidate cause | Label | Evidence (file:line, commit, test row) | Fix route: seed / server code / client patch / owner decision / none | Proposed packet |
|---|---|---|---|---|---|---|
| U06-F1 | "completely motionless" (4.12) | Player outside the 18 u aggro radius (harness rows), or rejected by out_of_vertical_band or no_los at the real spawn (not testable in the harness); Idle has no wander. Which gate: UNRESOLVED | CURRENT CIMMERIA IMPLEMENTATION, TEST ONLY | `aggression.rs:25`; harness rows dist=20 and 40; `aggro_gates.rs:54-159` | owner decision (aggro radius or idle motion for a 35 m body; no D-NM id yet) | NM-U22 (if the owner asks) |
| U06-F2 | same | D-NY3 ranged hold (STRONGLY INFERRED) | TEST ONLY / NOT TESTED LIVE | harness rows dist=8, 0.00 m moved, 9 x 3501; `tactical_range.rs:14-39` | owner decision (whether a 9.25 m client cylinder / 35 m body should override D-NY3 for template 79) | NM-U22 |
| U06-F3 | same | Lineup Titan 1570 is stationary and passive by seed | CURRENT CIMMERIA IMPLEMENTATION | `db/resources/Entities/Seed/entity_templates_debug_area_lineup.sql:460`, `db/resources/Worlds/Seed/spawnlist_debug_area_lineup.sql:363` | none | none |
| U06-F4 | same | Client animation or package state | UNRESOLVED | none | client patch (K02/K03, patch 020 investigation) | NM-V16 question |