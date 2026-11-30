//! NM-B08 guard 5: the respawn timer follows the seed, and a kill drops the
//! seeded loot. Respawn runs on the humanoid (template 82, spawn 13340) and the
//! creature (template 71, spawn 13312). Neither carries a loot table in the
//! seeds, so the loot half runs on the Z12 NID Guard (tag `DebugArea_Ref_NID`,
//! template 24, loot table 2), the NPC whose UAT row "Loot und Respawn
//! funktionieren" passed (ruling pass 1, D1). That is a fixture choice for this
//! guard, not a generic substitution.
//!
//! Revert proofs are listed per test. TEST ONLY / NOT TESTED LIVE. Evidence:
//! `docs/analysis/npc-combat-master/`.

use super::super::PLAYER;
use super::super::{add_player, npc_id, scene, world_records};
use super::disengage_and_switch::{record, CREATURE_SPAWN, HUMANOID_SPAWN};
use tokio::sync::mpsc;

use cimmeria_entity::cell_entity::AiState;
use cimmeria_entity::stats::HEALTH;

/// Guard 5 (respawn): the dead NPC's respawn timer is the seeded value of its
/// `spawnlist` row, and when it is due the NPC returns Idle at full health.
/// Revert proof: make the due filter in `ticks/npc_respawn/mod.rs` never match;
/// the Idle assert fails.
#[tokio::test]
async fn respawn_timer_is_armed_and_fires_from_the_seed() {
    let records = world_records();
    for spawn in [HUMANOID_SPAWN, CREATURE_SPAWN] {
        let r = record(&records, spawn);
        let Some(mut mgr) = scene(&records) else {
            return;
        };
        let npc = npc_id(r);
        let pos = mgr.get_entity(npc).unwrap().position;
        add_player(&mut mgr, PLAYER, [pos.x + 3.0, pos.y, pos.z]);
        let (tx, _rx) = mpsc::channel(256);
        let _ =
            crate::cell::abilities::kill_npc_out_of_band(npc, PLAYER, true, true, &tx, &mut mgr)
                .await;
        let e = mgr.get_entity(npc).unwrap();
        assert_eq!(
            e.respawn_secs, r.respawn_secs,
            "spawn {spawn} respawn is seeded"
        );
        let secs = r
            .respawn_secs
            .expect("fixture: both rows carry a respawn timer");
        let due = e.respawn_at.expect("a killed NPC arms its respawn timer");
        let left = due.saturating_duration_since(std::time::Instant::now());
        assert!(
            left.as_secs_f32() > secs as f32 - 2.0 && left.as_secs_f32() <= secs as f32 + 0.5,
            "spawn {spawn} respawns in {left:?}, seed {secs} s"
        );
        assert!(
            r.loot_table_id.is_none(),
            "fixture: spawn {spawn} carries no loot table; loot is guarded on the NID Guard"
        );

        // Make the timer due and run the production respawn tick.
        mgr.get_entity_mut(npc).unwrap().respawn_at = Some(std::time::Instant::now());
        crate::cell::service::ticks::npc_respawn_tick(&tx, &mut mgr).await;
        let e = mgr.get_entity(npc).unwrap();
        assert_eq!(e.ai_state(), AiState::Idle, "spawn {spawn} is back Idle");
        let h = e.stats.get(HEALTH).unwrap();
        assert_eq!(h.cur, h.max, "spawn {spawn} respawns at full health");
    }
}

mod live_db {
    use super::super::super::live_db::fight_space;
    use super::super::super::reference::ref_row;
    use super::super::super::PLAYER;
    use super::super::super::{world_records, WORLD};
    use super::super::NID;
    use super::{record, CREATURE_SPAWN, HUMANOID_SPAWN};
    use crate::cell::messages::CellToBaseMsg;
    use crate::test_support::require_db_or_skip;
    use cimmeria_entity::cell_entity::AiState;
    use tokio::sync::mpsc;

    /// Guard 5 against the database: the loader's `spawnlist` row agrees with
    /// the seed file the scene is built from. Revert proof: edit the row in the
    /// test database only (not the seed) and rerun; it fails.
    #[tokio::test]
    async fn live_db_spawn_respawn_matches_the_seed() {
        let pool = require_db_or_skip!();
        let records = world_records();
        for spawn in [HUMANOID_SPAWN, CREATURE_SPAWN] {
            let row: Option<i32> = sqlx::query_scalar(
                "SELECT respawn_secs FROM resources.spawnlist WHERE spawn_id = $1",
            )
            .bind(spawn)
            .fetch_one(&pool)
            .await
            .unwrap_or_else(|e| panic!("spawn {spawn} row: {e}"));
            assert_eq!(
                row.map(|v| v as u32),
                record(&records, spawn).respawn_secs,
                "spawn {spawn} respawn_secs"
            );
        }
    }

    /// Guard 5 (loot, ruling D1): killing the NID Guard (loot table 2) while
    /// fighting a player leaves its seeded 100 % item (2893) on the corpse and
    /// the normal-loot cursor bit set. Only 2893 is asserted; the other rows
    /// are probabilistic. Revert proof: comment out the `generate_loot_on_death`
    /// call in `abilities/death/mod.rs`; the item assert fails.
    #[tokio::test]
    async fn live_db_nid_guard_kill_drops_its_seeded_loot() {
        let pool = require_db_or_skip!();
        let records = world_records();
        let mut rec = ref_row(&records, NID.0).clone();
        assert_eq!(rec.loot_table_id, Some(2), "fixture: the NID Guard's table");
        let mut mgr = fight_space(&pool, [3.0, 0.0, 0.0]).await;
        mgr.connect_entity(PLAYER);
        rec.world_name = WORLD.to_string();
        (rec.x, rec.y, rec.z) = (0.0, 0.0, 0.0);
        let npc = 300_400;
        mgr.spawn_npc_from_record(npc, &rec).expect("spawn");
        let _ = mgr.compute_aoi_changes();
        let _ = crate::cell::combat::enter_player_combat(&mut mgr, PLAYER, npc);
        let e = mgr.get_entity_mut(npc).unwrap();
        e.threat_list.insert(PLAYER, 10.0);
        crate::cell::service::npc_ai::force_ai_state(e, AiState::Fighting);
        let (tx, _rx) = mpsc::channel::<CellToBaseMsg>(4096);
        let killed =
            crate::cell::abilities::kill_npc_out_of_band(npc, PLAYER, true, true, &tx, &mut mgr)
                .await;
        assert!(killed, "the NID Guard is killed");
        let corpse = mgr.get_entity(npc).unwrap();
        assert!(
            corpse.loot.iter().any(|l| l.design_id == Some(2893)),
            "the seeded 100 % item 2893 is on the corpse: {:?}",
            corpse.loot
        );
        assert_ne!(
            corpse.interaction_type_flags & crate::cell::abilities::INT_NORMAL_LOOT,
            0,
            "the corpse shows the loot cursor"
        );
    }
}
