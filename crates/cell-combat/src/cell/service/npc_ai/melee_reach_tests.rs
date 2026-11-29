//! NX-32c tests (TEST ONLY / NOT TESTED LIVE): the Titan's creature-specific
//! melee reach from `resources.npc_melee_reach` (row 79, 7.2 m) and the
//! ranged band it keeps beyond that reach (D-NY13). Live DB: the ability
//! defs and the reach map come from the seed.
//!
//! Revert proof: drop `db/resources/Entities/Seed/npc_melee_reach.sql` (or its
//! `\ir` line) and `live_db_titan_melee_reach_selects_and_holds_band` fails at
//! the 6.7 m assertion, because the melee reach falls back to 3.0 m.

use std::collections::HashMap;
use std::time::Duration;

use cimmeria_entity::abilities::{AbilityDef, EffectDef};

use crate::cell::combat::{NPC_ATTACK_RANGE, NPC_MELEE_RANGE};
use crate::cell::space_manager::SpaceManager;
use crate::test_support::require_db_or_skip;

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
    assert_eq!(reach.get(&TITAN_TEMPLATE), Some(&7.2), "row 79 is 7.2 m");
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
