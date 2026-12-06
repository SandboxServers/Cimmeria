//! NR-37 (B9 Straegis Beacon, D-NR13): template 77 and its lineup row 1568 took
//! set 386 = {3510 Straegis Beacon Pulse}. NM-D27a (D-NM40) removed the set:
//! the Beacon has no evidenced attack, so both templates now carry no set. The
//! ability, effect and set rows stay for the patch 019 path and a future
//! proposal, and `/gmsetmobabilityset 386` re-arms a selected Beacon in memory.
//! Z14 spawn 14346 sets `is_stationary`, so the Beacon holds its pen.

use super::super::{opt, seed_rows};
use super::{roster_row, world_records};

/// The tag of the Z14 spawn that places the Straegis Beacon.
const BEACON_TAG: &str = "DebugArea_NR_Straegis_Beacon";

/// Template 77 and lineup row 1568 carry no set (NM-D27a, D-NM40). Revert
/// proof: restoring set 386 on either row fails this by name.
#[test]
fn beacon_templates_carry_no_ability_set() {
    let templates = seed_rows(
        "db/resources/Entities/Seed",
        "entity_templates",
        "entity_templates",
    );
    for template_id in [77, 1568] {
        let row = templates
            .iter()
            .find(|t| opt::<i32>(t, "template_id") == Some(template_id))
            .unwrap_or_else(|| panic!("template {template_id} is not in the seed"));
        assert_eq!(
            opt::<i32>(row, "ability_set_id"),
            None,
            "template {template_id} carries no ability set"
        );
    }
}

/// The Beacon's spawn is 14346 and holds position. Revert proof: dropping the
/// `is_stationary` column or its `true` from the spawn row fails here.
#[test]
fn beacon_pen_is_stationary() {
    let records = world_records();
    let row = roster_row(&records, BEACON_TAG);
    assert_eq!(row.spawn_id, 14346, "the Straegis Beacon is spawn 14346");
    assert!(
        row.is_stationary,
        "the Straegis Beacon does not move (NR-34r)"
    );
}

mod live_db {
    use cimmeria_entity::stats::{FOCUS, HEALTH};
    use tokio::sync::mpsc;

    use super::super::super::live_db::{fight_space, pass, set_pools, spawn};
    use super::super::super::PLAYER;
    use crate::cell::spawner::{
        load_ability_defs, load_effect_defs, load_event_set_sequences, load_spawn_templates,
    };
    use crate::test_support::require_db_or_skip;

    /// The Straegis Beacon (template 77, no set since NM-D27a) at 8 m, held
    /// stationary as spawn 14346 holds it. Over ten passes it knows no ability,
    /// the player's health and focus stay at 1000, and its x and z stay within
    /// 0.1 m. Revert proof: restoring set 386 on template 77 makes the Beacon
    /// know [3510] and damage the player by pass 4, so the health and focus
    /// assertions fail.
    #[tokio::test]
    async fn live_db_beacon_never_attacks() {
        let pool = require_db_or_skip!();
        let mut templates = load_spawn_templates(&pool).await.expect("templates load");
        templates
            .get_mut(&77)
            .expect("template 77 is seeded")
            .is_stationary = true;
        const NPC: u32 = 340_315;
        let (tx, mut rx) = mpsc::channel(65_536);

        let mut mgr = fight_space(&pool, [0.0, 0.0, 0.0]).await;
        set_pools(&mut mgr, PLAYER, 1000, 1000);
        mgr.connect_entity(PLAYER);
        spawn(&mut mgr, &templates, NPC, 77, 8.0, 0.0);
        let _ = mgr.compute_aoi_changes();
        let start = mgr.get_entity(NPC).unwrap().position;

        for _ in 0..10 {
            pass(&mut mgr, &[NPC], &tx, &mut rx).await;
        }
        let known = mgr.get_entity(NPC).unwrap().abilities.known_ability_ids();
        assert!(known.is_empty(), "the Beacon knows {known:?}");
        let p = mgr.get_entity(PLAYER).unwrap();
        assert_eq!(
            p.stats.get(HEALTH).unwrap().cur,
            1000,
            "the Beacon damaged the player's health"
        );
        assert_eq!(
            p.stats.get(FOCUS).unwrap().cur,
            1000,
            "the Beacon damaged the player's focus"
        );

        let now = mgr.get_entity(NPC).unwrap().position;
        assert!(
            (now.x - start.x).abs() <= 0.1 && (now.z - start.z).abs() <= 0.1,
            "the Beacon moved from ({}, {}) to ({}, {})",
            start.x,
            start.z,
            now.x,
            now.z
        );
    }

    /// Ability 3510 (cooldown 3, ranged, effect 9180, event set 1509), effect
    /// 9180 (no script, 16 H and 80 F), and set 1509's Ability_End (sequence 2834).
    /// Revert proof: dropping NVP 502 or the ability row fails the matching line.
    #[tokio::test]
    async fn live_db_beacon_pulse_resolves() {
        let pool = require_db_or_skip!();
        let abilities = load_ability_defs(&pool).await.expect("ability defs load");
        let effects = load_effect_defs(&pool).await.expect("effect defs load");
        let sequences = load_event_set_sequences(&pool)
            .await
            .expect("event set sequences load");

        let ability = abilities.get(&3510).expect("ability 3510 is seeded");
        assert_eq!(ability.cooldown, 3.0, "the Beacon Pulse cooldown");
        assert!(ability.is_ranged, "the Beacon Pulse is ranged");
        assert_eq!(ability.effect_ids, vec![9180], "3510 applies effect 9180");
        assert_eq!(ability.event_set_id, Some(1509), "3510 uses event set 1509");

        let effect = effects.get(&9180).expect("effect 9180 is seeded");
        assert_eq!(effect.script_name, None, "effect 9180 has no script");
        assert_eq!(
            effect.params.get("HealthDamage").map(String::as_str),
            Some("16"),
            "effect 9180 HealthDamage"
        );
        assert_eq!(
            effect.params.get("FocusDamage").map(String::as_str),
            Some("80"),
            "effect 9180 FocusDamage"
        );

        assert_eq!(
            sequences.get(&(1509, 1001)),
            Some(&2834),
            "set 1509's Ability_End is sequence 2834"
        );
    }
}
