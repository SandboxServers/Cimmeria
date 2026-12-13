//! NX-32c tests (TEST ONLY / NOT TESTED LIVE): the Titan's creature-specific
//! melee reach from `resources.npc_melee_reach` (row 79, 7.2 m) and the
//! ranged band it keeps beyond that reach (D-NY13). Live DB: the ability
//! defs and the reach map come from the seed.
//!
//! Revert proof: drop `db/resources/Entities/Seed/npc_melee_reach.sql` (or its
//! `\ir` line) and `live_db_titan_melee_reach_selects_and_holds_band` fails at
//! the 6.7 m assertion, because the melee reach falls back to 3.0 m.
//!
//! NM-B04a (C8): the effective reach floors at 1.0 m, and the chase stop uses
//! the body radius. Pure revert proofs: dropping the `.max(COMBINED_RADII)` in
//! `melee_reach_m` fails `a_reach_row_below_combined_radii_is_floored`;
//! `body_stop_distance` returning `stop_distance` fails
//! `chase_stop_uses_the_body_radius`.
//! Fight wiring: `the_fight_tick_routes_to_the_body_chase_stop` fails when
//! fight.rs passes `stop_distance` to the chase instead of `chase_stop_m`.
//! `live_db_every_reach_row_clears_combined_radii` fails on a seed row under
//! 1.0 m (the `VALUES (79, 0.5)` edit proof).

use std::collections::HashMap;
use std::time::Duration;

use cimmeria_entity::abilities::{AbilityDef, EffectDef};

use crate::cell::combat::{NPC_ATTACK_RANGE, NPC_MELEE_RANGE};
use crate::cell::space_manager::SpaceManager;
use crate::test_support::require_db_or_skip;

use super::chase::policy::COMBINED_RADII;
use super::melee_reach::{chase_stop_m, melee_reach_m};

/// Titan template (`resources.entity_templates`, NX-04 / NX-32c row 79).
const TITAN_TEMPLATE: i32 = 79;
/// A template with no `npc_melee_reach` row.
const PLAIN_TEMPLATE: i32 = 999;
const TITAN: u32 = 700;
const PLAIN: u32 = 701;
/// The spawn-time placeholder (`NPC_DEFAULT_ABILITY`, Pistol Shot 592).
const PLACEHOLDER: i32 = 592;
const MELEE: i32 = 3500;
const RANGED: i32 = 3501;

/// A world with two NPCs. `TITAN` carries the Titan kit (3500 and 3501) and
/// `TITAN_TEMPLATE`; `PLAIN` carries the same kit under `PLAIN_TEMPLATE`.
fn world(
    defs: HashMap<i32, AbilityDef>,
    effects: HashMap<i32, EffectDef>,
    reach: HashMap<i32, f32>,
) -> SpaceManager {
    let mut mgr = SpaceManager::new(1);
    mgr.parse_spaces_xml(
        r#"<?xml version="1.0"?><Spaces>
        <Space WorldName="Agnos" Instanced="false" MinX="-2400" MaxX="2200" MinY="-3200" MaxY="2800" />
        </Spaces>"#,
    )
    .unwrap();
    mgr.create_startup_spaces(
        r#"<?xml version="1.0"?><Spaces><Space WorldName="Agnos" /></Spaces>"#,
    )
    .unwrap();
    mgr.ability_defs = defs;
    mgr.effect_defs = effects;
    mgr.npc_melee_reach = reach;
    for (id, template) in [(TITAN, TITAN_TEMPLATE), (PLAIN, PLAIN_TEMPLATE)] {
        mgr.spawn_npc(id, "Agnos", [0.0, 0.0, 0.0], [0.0; 3])
            .unwrap();
        let e = mgr.get_entity_mut(id).unwrap();
        e.template_id = Some(template);
        // A spawn without a loaded ability set gets the 592 placeholder; the
        // sorted walk would pick it first (no range, so 30 m), so drop it.
        e.abilities.remove_ability(PLACEHOLDER);
        e.abilities.add_ability(MELEE);
        e.abilities.add_ability(RANGED);
    }
    mgr
}

#[tokio::test]
async fn live_db_titan_melee_reach_selects_and_holds_band() {
    let pool = require_db_or_skip!();
    let defs = crate::cell::spawner::load_ability_defs(&pool)
        .await
        .expect("ability defs load");
    let effects = crate::cell::spawner::load_effect_defs(&pool)
        .await
        .expect("effect defs load");
    let reach = crate::cell::spawner::load_npc_melee_reach(&pool)
        .await
        .expect("melee reach loads");
    assert!(
        (reach[&TITAN_TEMPLATE] - 7.2).abs() < 1e-4,
        "row 79 is 7.2 m (reach + body radius)"
    );
    let mut mgr = world(defs, effects, reach);
    assert!(!mgr.ability_defs[&MELEE].is_ranged, "3500 is a melee swing");
    assert!(mgr.ability_defs[&RANGED].is_ranged, "3501 is ranged");

    // Inside the 7.2 m reach the melee half wins, though 3501 would reach too.
    assert_eq!(
        super::choose_npc_ability_within_reach(TITAN, &mgr, 6.7, NPC_ATTACK_RANGE),
        Some(MELEE),
        "6.7 m is inside the Titan's melee reach"
    );
    // The fight tick's range gate reads the same reach, so 6.7 m is in range.
    let (max_range, _min) =
        super::ability_select::ability_ranges(TITAN, Some(MELEE), &mgr, NPC_ATTACK_RANGE);
    assert_eq!(
        max_range, 7.2,
        "the fight tick's range gate uses the Titan's reach, so 6.7 m is in range"
    );
    // Beyond the reach the swing does not fit; 3501 reaches 7.7 m (30 m).
    assert_eq!(
        super::choose_npc_ability_within_reach(TITAN, &mgr, 7.7, NPC_ATTACK_RANGE),
        Some(RANGED),
        "7.7 m is outside the melee reach, inside the ranged band"
    );
    // With 3501 cooling the Titan holds its band (D-NY3): no swing, no chase.
    mgr.get_entity_mut(TITAN)
        .unwrap()
        .abilities
        .start_ability_cooldown(RANGED, Duration::from_secs(60));
    assert_eq!(
        super::choose_npc_ability_within_reach(TITAN, &mgr, 7.7, NPC_ATTACK_RANGE),
        None,
        "cooling 3501 at 7.7 m: the Titan holds the band"
    );
    // Melee inside its reach still fires while 3501 cools.
    assert_eq!(
        super::choose_npc_ability_within_reach(TITAN, &mgr, 6.7, NPC_ATTACK_RANGE),
        Some(MELEE),
    );
}

#[tokio::test]
async fn live_db_template_without_row_keeps_melee_range() {
    let pool = require_db_or_skip!();
    let defs = crate::cell::spawner::load_ability_defs(&pool)
        .await
        .expect("ability defs load");
    let effects = crate::cell::spawner::load_effect_defs(&pool)
        .await
        .expect("effect defs load");
    let reach = crate::cell::spawner::load_npc_melee_reach(&pool)
        .await
        .expect("melee reach loads");
    let mgr = world(defs, effects, reach);

    assert_eq!(
        super::melee_reach::melee_reach_m(&mgr, PLAIN),
        NPC_MELEE_RANGE,
        "no row keeps the 3.0 m default"
    );
    assert_eq!(
        super::ability_select::ability_ranges(PLAIN, Some(MELEE), &mgr, NPC_ATTACK_RANGE).0,
        NPC_MELEE_RANGE,
        "the fight tick's range gate keeps the 3.0 m default for a template with no row"
    );
    // At 6.7 m the plain NPC cannot swing 3500 (3.0 m reach); the Titan can.
    // Outside the default melee reach the plain NPC fires the ranged 3501.
    assert_eq!(
        super::choose_npc_ability_within_reach(PLAIN, &mgr, 6.7, NPC_ATTACK_RANGE),
        Some(RANGED),
        "6.7 m is outside the default melee reach, so the plain NPC fires 3501"
    );
    assert_eq!(
        super::choose_npc_ability_within_reach(PLAIN, &mgr, 2.0, NPC_ATTACK_RANGE),
        Some(MELEE),
        "2.0 m is inside the default melee reach"
    );
}

/// NM-J26 (D-NM101): the server's whole-metre reach for the client is
/// `melee_reach_m` rounded, for a 7.2 m row, a floored row and a plain
/// template. revert proof: change `NPC_MELEE_RANGE` or `COMBINED_RADII` in
/// only one crate (cell-world mirrors both) and this fails.
#[test]
fn npc_melee_range_for_the_client_matches_the_server_reach() {
    const FLOORED: u32 = 702;
    let mut mgr = world(
        HashMap::new(),
        HashMap::new(),
        HashMap::from([(TITAN_TEMPLATE, 7.2), (80, 0.4)]),
    );
    mgr.spawn_npc(FLOORED, "Agnos", [0.0, 0.0, 0.0], [0.0; 3])
        .unwrap();
    mgr.get_entity_mut(FLOORED).unwrap().template_id = Some(80);
    for id in [TITAN, PLAIN, FLOORED] {
        let npc = mgr.get_entity(id).unwrap();
        assert_eq!(
            mgr.npc_melee_range_m(npc),
            melee_reach_m(&mgr, id).round() as i32,
            "NPC {id}: the client's whole-metre reach matches the server's"
        );
    }
    assert_eq!(mgr.npc_melee_range_m(mgr.get_entity(TITAN).unwrap()), 7);
    assert_eq!(mgr.npc_melee_range_m(mgr.get_entity(FLOORED).unwrap()), 1);
}

/// NM-B04 (C8): a row under `COMBINED_RADII` is floored at 1.0 m; a template
/// with no row keeps `NPC_MELEE_RANGE`. Revert-proof: dropping the floor in
/// `melee_reach_m` gives 0.4 here.
#[test]
fn a_reach_row_below_combined_radii_is_floored() {
    let mgr = world(
        HashMap::new(),
        HashMap::new(),
        HashMap::from([(TITAN_TEMPLATE, 0.4)]),
    );
    assert_eq!(melee_reach_m(&mgr, TITAN), COMBINED_RADII);
    assert_eq!(melee_reach_m(&mgr, PLAIN), NPC_MELEE_RANGE);
}

/// NM-B04: the Titan's stop is its 1.42 m body (test radius) plus 0.25 m,
/// 1.67 m at a 6.06 m reach; a template with no body row stops at 1.0 m.
/// Revert-proof: `body_stop_distance` returning `stop_distance` fails the first assert.
#[test]
fn chase_stop_uses_the_body_radius() {
    let mut mgr = world(
        HashMap::new(),
        HashMap::new(),
        HashMap::from([(TITAN_TEMPLATE, 6.06)]),
    );
    mgr.npc_body_radius.insert(TITAN_TEMPLATE, 1.42);
    assert!((chase_stop_m(&mgr, TITAN, 0.0, 6.06) - 1.67).abs() < 1e-4);
    assert_eq!(chase_stop_m(&mgr, PLAIN, 0.0, 3.0), 1.0);
}

/// NM-B04: with no body row the Titan keeps today's 1.0 m stop.
#[test]
fn a_template_without_a_body_row_keeps_todays_stop() {
    let mgr = world(
        HashMap::new(),
        HashMap::new(),
        HashMap::from([(TITAN_TEMPLATE, 7.2)]),
    );
    assert_eq!(chase_stop_m(&mgr, TITAN, 0.0, 7.2), 1.0);
}

/// NM-B04 (C8, the seed guard): every `npc_melee_reach` row has an effective
/// reach of at least `COMBINED_RADII`. Revert proof: `VALUES (79, 0.5)` in the
/// seed fails this test (restore the seed byte for byte afterwards).
#[tokio::test]
async fn live_db_every_reach_row_clears_combined_radii() {
    let pool = require_db_or_skip!();
    let low: Vec<(i32, f32)> = sqlx::query_as(
        "SELECT template_id, reach_m + body_radius_m FROM resources.npc_melee_reach \
         WHERE reach_m + body_radius_m < 1.0 ORDER BY template_id",
    )
    .fetch_all(&pool)
    .await
    .expect("reach rows");
    assert!(
        low.is_empty(),
        "npc_melee_reach rows under COMBINED_RADII (C8): {low:?}"
    );
}

/// NM-B04a: the fight tick routes a chase to `chase_stop_m`, not to the bare
/// `stop_distance`. The fixture guard (template 24, no abilities, so the
/// 30 m fallback range) chases a player on the same Cellblock mesh island.
/// With a 1.42 m test body its routed goal sits 1.42 + 0.25 = 1.67 m from the
/// player. With no body row it sits 1.0 m away, today's stop. Revert proof:
/// fight.rs back to `super::chase::policy::stop_distance(min_range, max_range)`
/// puts the first goal at 1.0 m and fails the assert.
#[tokio::test]
async fn the_fight_tick_routes_to_the_body_chase_stop() {
    use crate::test_fixtures::npc_detectors as fx;
    use cimmeria_entity::cell_entity::AiState;

    /// `MessHall_Guard1` and `Hallway01_Guard` spawns: one mesh island
    /// (`detector_tests::path`).
    const FROM: [f32; 3] = [-96.25, 34.591, -91.59];
    const TO: [f32; 3] = [-128.853, 39.552, -73.534];

    for (body, want) in [(Some(1.42_f32), 1.67_f32), (None, 1.0)] {
        let (mut mgr, _) = fx::cellblock_mgr();
        if let Some(b) = body {
            mgr.npc_body_radius.insert(24, b);
        }
        fx::add_npc(&mut mgr, "Castle_CellBlock", FROM, None, AiState::Fighting);
        fx::add_threat_player(&mut mgr, "Castle_CellBlock", TO);
        fx::ai_tick(&mut mgr).await;
        let route = mgr
            .get_entity(fx::NPC)
            .unwrap()
            .leash
            .chase_route
            .expect("the fight tick planned a chase route");
        let d = ((route.goal.x - TO[0]).powi(2) + (route.goal.z - TO[2]).powi(2)).sqrt();
        assert!(
            (d - want).abs() < 1e-3,
            "body {body:?}: chase goal {d} m from the player, want {want}"
        );
    }
}
