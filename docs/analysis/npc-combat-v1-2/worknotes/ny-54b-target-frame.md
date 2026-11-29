# NY-54b: what the server sends a target frame

**TEST ONLY / NOT TESTED LIVE.** No runtime code changed. Every server-side claim below is campaign class CURRENT CIMMERIA IMPLEMENTATION, Lomiada label "Current Cimmeria runtime observed" (read from a live-DB cell test and the wire composer, not a client). What the client does with it is UNRESOLVED / "Not tested" until NY-54a and lab row X4.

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
| interaction_type | 0 | 0 | `INTERACTION_TYPE` (3) |
| entity_flags | 0 | 0 | `ON_ENTITY_FLAGS` (4) |
| event_set_id | 570 | 570 | `ON_KISMET_EVENT_SET_UPDATE` (9) |
| tint | none (`onEntityTint(0, 0, 0)`) | none | `ON_ENTITY_TINT` (10) |
| state_field | 0 | 0 | `ON_STATE_FIELD_UPDATE` (19) |
| Health on enter | min 0, cur 250, max 250 | same | `onStatUpdate` (20) and `onStatBaseUpdate` (21) |
| Focus on enter | 0 / 200 / 200 | same | same two calls |
| body set | `MOB_StraegisTitan.BS_MOB_StraegisTitan`, 1 component | `BS_HumanMale.BS_HumanMale`, 7 components | `BeingAppearance` (26) |
| after one hit | one `onStatUpdate` (20): Health 0/250/250, Focus 0/120/200 | identical | `WitnessEntityMethod`, method 20 |

Not captured by the test: the payloads of `ON_VISIBLE` (8) and `ON_TARGET_UPDATE` (16).

Cascade order, both templates: 9, 26, 10, 3, 11, 4, 8, 15, 16, 24, 25, 19, 21, 20.

## Differences between 79 and 24

Three differ: `name_id` (7135 vs 7417), body set, and component count (1 vs 7).
Every other captured field is identical: class and level, faction, alignment,
`interaction_type`, `entity_flags`, `event_set_id`, `tint`, `state_field`, the
enter and base stat rows, the cascade order and the hit fan-out. Frames 8 and
16 are not compared. So among the captured fields nothing distinguishes the
Titan from a working humanoid. If the Titan's frame is wrong on the client,
these tests say the cause is not a missing or different send of those fields;
look at the client-side reads (NY-54a) or the appearance send (26).

## There is no separate max-Health or max-Focus field

Max is the third member of each stat triple (`[min, cur, max]`). Both Health and
Focus are in `onStatUpdate` (20) and `onStatBaseUpdate` (21) at enter. Only
20 follows a hit.

## Where each send is built

- Enter data: `crates/wire/src/cell/messages/data.rs:168` (`NpcAoIData::from_entity`),
  carried by `CellToBaseMsg::EnteredAoI` from `compute_aoi_changes`.
- Cascade: `crates/wire/src/mercury/aoi/create.rs:161`
  (`compose_create_entity_cascade_body`), built by `build_create_entity_cascade`
  at `:115`. Name ID at 235-245, level at 305-311, alignment at 322-328,
  faction at 330-336, stat base and stat at 363-376, appearance via
  `append_appearance` at 426.
- The base sends the cascade from
  `crates/base-world-entry/src/base/world_entry/cell_dispatch/aoi.rs:162`
  (`entered_aoi`; cascade built at 233).
- Pre-`onClientReady` path: `crates/base-world-entry/src/base/world_entry/cell_dispatch/aoi_dispatch.rs:208`
  (`entered_aoi`) buffers the same data as `DeferredAoiMsg::EnteredAoI`
  (254-266) while the witness is not yet ready.
- Hit send: `crates/cell-combat/src/cell/abilities/damage_apply/hit_wire.rs:110`
  (`ON_STAT_UPDATE`, `WireRoute::SelfAndWitnesses` at 112; also 69, 86),
  delivered as `WitnessEntityMethod` at `crates/cell-combat/src/cell/abilities/messaging.rs:410`.

## Not covered

Health damage after a hit (the test hit is Focus-only), a live client's read of
any of this, and the payloads of frames 8 and 16.
