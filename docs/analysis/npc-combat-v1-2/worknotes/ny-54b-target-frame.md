# NY-54b: what the server sends a target frame

**TEST ONLY / NOT TESTED LIVE.** No runtime code changed. Every claim below is
class `server-side, read from a live-DB test` (the cell and the wire composer),
not observed on a client. Lomiada's label (Q11) for each: **suspected**, until
the NY-54a client-side read says what the frame reads.

Tests: `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/creatures/target_frame_investigation.rs`
(`live_db_investigation_target_frame_titan_79`, `..._nid_24`). One NPC 10 m from
`PLAYER`, `PLAYER` at 1000/1000, one Focus-only hit (hand-built ability 579,
effect 641, 80 Focus).

## What a witness receives

| Field | Template 79 (Titan) | Template 24 (NID) | Carried by |
|---|---|---|---|
| class_id / level | 4 / 1 | 4 / 1 | `EnteredAoI` event, `onLevelUpdate` (15) |
| name | `name_id` 7135 | `name_id` 7417 | `onBeingNameIDUpdate` (11); no `display_name`, so no `onBeingNameUpdate` (17) |
| faction / alignment | 10 / 0 | 10 / 0 | `onFactionUpdate` (25), `onAlignmentUpdate` (24) |
| Health on enter | min 0, cur 250, max 250 | same | `onStatUpdate` (20) and `onStatBaseUpdate` (21) |
| Focus on enter | 0 / 200 / 200 | same | same two calls |
| body set | `MOB_StraegisTitan.BS_MOB_StraegisTitan`, 1 component | `BS_HumanMale.BS_HumanMale`, 7 components | `BeingAppearance` (26) |
| after one hit | one `onStatUpdate` (20): Health 0/250/250, Focus 0/120/200 | identical | `WitnessEntityMethod`, method 20 |

Cascade order, both templates: 9, 26, 10, 3, 11, 4, 8, 15, 16, 24, 25, 19, 21, 20.

## Differences between 79 and 24

Only three: `name_id` (7135 vs 7417), body set, and component count (1 vs 7).
Level, faction, alignment, the stat rows, the cascade order and the hit
fan-out are identical. Nothing server-side distinguishes the Titan from a
working humanoid in the stats or identity it sends. If the Titan's frame is
wrong on the client, these tests say the cause is not a missing or different
stat/name/level/faction send; look at the client-side reads (NY-54a) or the
appearance send (26).

## There is no separate max-Health or max-Focus field

Max is the third member of each stat triple (`[min, cur, max]`). Both Health and
Focus are in `onStatUpdate` (20) and `onStatBaseUpdate` (21) at enter. Only
20 follows a hit.

## Where each send is built

- Enter data: `crates/wire/src/cell/messages/data.rs` (`NpcAoIData::from_entity`),
  carried by `CellToBaseMsg::EnteredAoI` from `compute_aoi_changes`.
- Cascade: `crates/wire/src/mercury/aoi/create.rs`
  (`compose_create_entity_cascade_body`); the base sends it from
  `crates/base-world-entry/src/base/world_entry/cell_dispatch/aoi.rs` (`entered_aoi`).
- Hit send: `crates/cell-combat/src/cell/abilities/damage_apply/hit_wire.rs`
  (`ON_STAT_UPDATE`, `WireRoute::SelfAndWitnesses`), delivered as
  `WitnessEntityMethod` by `crates/cell-combat/src/cell/abilities/messaging.rs`.

## Not covered

Health damage after a hit (the test hit is Focus-only), a live client's read of
any of this, and the cascade's frames 9 and 10 (not decoded here).