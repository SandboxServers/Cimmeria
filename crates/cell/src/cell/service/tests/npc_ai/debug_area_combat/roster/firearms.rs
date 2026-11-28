//! NR-12 (B1, D-NR5): the firearm humans take set 366 = {559 Automatic Weapon
//! Auto Attack, 595 melee AA} (STRONGLY INFERRED, `weapon-map.md`) and no longer
//! the 592 placeholder. Lineup 1411 and 1450 mirror V1 set 1, and lineup 1412,
//! 1426, 1438 and 1448 mirror their sources V1 set 3 (D-NR4; ruling
//! `worknotes/NR-12-ruling.md`, which overrides batch-spec section 4 for these four).

/// The thirteen B1 templates on set 366: the nine world rows (1331 included, see
/// `WORLD_FIREARMS`) and the four lineup rows 1410, 1433, 1434 and 1436.
const SET_366: [i32; 13] = [
    10, 174, 175, 178, 187, 188, 419, 425, 1331, 1410, 1433, 1434, 1436,
];

/// The B1 world templates (`S3`): all friendly, so no B1 world spawn fights a player.
const WORLD_FIREARMS: [i32; 9] = [10, 174, 175, 178, 187, 188, 419, 425, 1331];

/// Each of the 19 B1 rows carries its set: 13 on 366, the four set-3 lineup
/// mirrors (1412 of source 24, 1426 of 146, 1438 of 215, 1448 of 170) on V1 set 3,
/// and the two set-1 mirrors (1411 of source 15, 1450 of source 219) on V1 set 1.
/// Revert proof: reverting any one row, 174 included, fails here by id.
#[test]
fn firearms_templates_carry_their_set() {
    let mut pairs: Vec<(i32, i32)> = SET_366.iter().map(|&id| (id, 366)).collect();
    pairs.extend([
        (1412, 3),
        (1426, 3),
        (1438, 3),
        (1448, 3),
        (1411, 1),
        (1450, 1),
    ]);
    assert_eq!(pairs.len(), 19);
    super::assert_set_for_templates(&pairs);
}

mod live_db {
    use std::collections::HashMap;

    use cimmeria_entity::cell_entity::AiState;
    use cimmeria_entity::stats::{FOCUS, HEALTH};
    use tokio::sync::mpsc;

    use super::super::super::live_db::{fight_space, pass, set_pools};
    use super::super::super::{PLAYER, WORLD};
    use super::WORLD_FIREARMS;
    use crate::cell::service::npc_ai::force_ai_state;
    use crate::cell::spawner::{load_spawn_templates, SpawnRecord};
    use crate::test_support::require_db_or_skip;

    /// Template 4's faction, alignment and pools, under the sentinel
    /// `template_id`, with template 174's body, components and resolved
    /// abilities. The probe is hostile, and it knows exactly what 174 knows.
    fn probe_174(templates: &HashMap<i32, SpawnRecord>, template_id: i32) -> SpawnRecord {
        let src = templates.get(&174).expect("seeded template 174");
        let mut record = templates.get(&4).expect("seeded template 4").clone();
        record.template_id = template_id;
        record.template_name = format!("NR12_PROBE_{template_id:x}");
        record.body_set = src.body_set.clone();
        record.components = src.components.clone();
        record.ability_ids = src.ability_ids.clone();
        record.world_name = WORLD.to_string();
        record
    }

    /// A firearm human (template 174's probe) at 8 m knows exactly 559 and 595,
    /// never 592, and within four passes it damages the player. Revert proof:
    /// with 174's set reverted to NULL the probe knows nothing (or 592 under the
    /// old placeholder policy), so the first check fails.
    #[tokio::test]
    async fn live_db_firearm_human_probe_fights_with_366() {
        let pool = require_db_or_skip!();
        let templates = load_spawn_templates(&pool).await.expect("templates");
        let mut mgr = fight_space(&pool, [0.0, 0.0, 0.0]).await;
        set_pools(&mut mgr, PLAYER, 1000, 1000);
        mgr.connect_entity(PLAYER);
        const NPC: u32 = 340_120;
        let mut record = probe_174(&templates, 0x7000_0340);
        record.tag = Some(format!("CIMMERIA_TEST_NR12_{NPC}"));
        (record.x, record.y, record.z) = (8.0, 0.0, 0.0);
        mgr.spawn_npc_from_record(NPC, &record).expect("spawn");
        force_ai_state(mgr.get_entity_mut(NPC).unwrap(), AiState::Idle);
        let known = |mgr: &crate::cell::space_manager::SpaceManager| {
            let mut ids = mgr.get_entity(NPC).unwrap().abilities.known_ability_ids();
            ids.sort();
            ids
        };
        assert_eq!(known(&mgr), vec![559, 595], "the probe knows set 366");
        let _ = mgr.compute_aoi_changes();
        let (tx, mut rx) = mpsc::channel(65_536);
        let mut hurt = false;
        for _ in 0..4 {
            pass(&mut mgr, &[NPC], &tx, &mut rx).await;
            let ids = known(&mgr);
            assert!(!ids.contains(&592), "never Pistol Shot: {ids:?}");
            assert_eq!(ids, vec![559, 595], "the set stays exact");
            let p = mgr.get_entity(PLAYER).unwrap();
            let (health, focus) = (
                p.stats.get(HEALTH).unwrap().cur,
                p.stats.get(FOCUS).unwrap().cur,
            );
            if health < 1000 || focus < 1000 {
                hurt = true;
                break;
            }
        }
        assert!(
            hurt,
            "the firearm human never hit the player in four passes"
        );
    }

    /// Every B1 world template is friendly: faction 1, 3 or 9 in
    /// `resources.entity_templates`, so none of them is armed against a player
    /// (batch-spec S3). Revert proof: a hostile faction on any row fails by id.
    #[tokio::test]
    async fn live_db_b1_world_templates_stay_friendly() {
        let pool = require_db_or_skip!();
        for id in WORLD_FIREARMS {
            let faction: i64 = sqlx::query_scalar(
                "SELECT faction::bigint FROM resources.entity_templates WHERE template_id = $1",
            )
            .bind(id)
            .fetch_one(&pool)
            .await
            .unwrap_or_else(|e| panic!("template {id} has a faction: {e}"));
            assert!(
                matches!(faction, 1 | 3 | 9),
                "template {id} is faction {faction}"
            );
        }
    }
}
