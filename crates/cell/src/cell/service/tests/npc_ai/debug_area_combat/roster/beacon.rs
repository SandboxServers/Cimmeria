//! NR-37 (B9 Straegis Beacon, D-NR13): template 77 and its lineup row 1568 take
//! set 386 = {3510 Straegis Beacon Pulse}. The Beacon attacks. The client holds
//! no Beacon attack, so 3510 (effect 9180, NR-37) is RECONSTRUCTED (NR-34r § 4).
//! Z14 spawn 14346 sets `is_stationary`, so the Beacon holds its pen.

use super::{assert_set_for_templates, roster_row, world_records};

/// The tag of the Z14 spawn that places the Straegis Beacon.
const BEACON_TAG: &str = "DebugArea_NR_Straegis_Beacon";

/// Template 77 and lineup row 1568 carry set 386. Revert proof: reverting the
/// template 77 row to NULL fails this by name.
#[test]
fn beacon_templates_carry_set_386() {
    assert_set_for_templates(&[(77, 386), (1568, 386)]);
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

    /// The Straegis Beacon (template 77) at 8 m, held stationary as
    /// spawn 14346 holds it. It knows exactly [3510], never 592, damages the
    /// player within four passes, and its x and z stay within 0.1 m. Revert
    /// proof: a NULL set on template 77 leaves the list empty, and the first
    /// assertion fails.
    #[tokio::test]
    async fn live_db_beacon_fights_without_moving() {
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

        let mut known = Vec::new();
        let mut hurt = false;
        for _ in 0..4 {
            pass(&mut mgr, &[NPC], &tx, &mut rx).await;
            known = mgr.get_entity(NPC).unwrap().abilities.known_ability_ids();
            assert!(!known.contains(&592), "the Beacon knows {known:?}");
            let p = mgr.get_entity(PLAYER).unwrap();
            if p.stats.get(HEALTH).unwrap().cur < 1000 || p.stats.get(FOCUS).unwrap().cur < 1000 {
                hurt = true;
                break;
            }
        }
        known.sort_unstable();
        assert_eq!(known, vec![3510], "set 386 is the Beacon Pulse");
        assert!(hurt, "the Beacon never damaged the player in four passes");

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
