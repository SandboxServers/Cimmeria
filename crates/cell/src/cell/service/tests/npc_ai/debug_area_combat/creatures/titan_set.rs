//! NX-13: the Straegis Titan picks its own set and drops its crystal. Set 360
//! (`ability_sets_straegis_titan.sql`, D-NX3) gives template 79 and its lineup
//! actor 1570 the kit 3500-3503. The gallery Titan (13306) stays neutral, and
//! spawn 14320 alone drops loot table 40 (D-NX8). Set and loot are
//! RECONSTRUCTED (README F7).

mod live_db {
    use cimmeria_cell_world::cell::combat::combat_profile::{
        resolve_npc_combat_profile, CombatProfileSource, PlaceholderPolicy,
    };
    use cimmeria_entity::cell_entity::{AiState, MobAggression};
    use cimmeria_entity::stats::HEALTH;
    use tokio::sync::mpsc;

    use super::super::super::live_db::{fight_space, pass, set_pools};
    use super::super::super::PLAYER;
    use super::super::{creature_row, CREATURE_SPAWNS, TITAN_TAG};
    use crate::cell::spawner::{load_loot_tables, load_spawn_templates, load_spawns_from_db};
    use crate::test_support::require_db_or_skip;

    /// The Titan kit: set 360 holds abilities 3500-3503 in order.
    const KIT: [i32; 4] = [3500, 3501, 3502, 3503];

    /// Template 79 and its lineup actor 1570 both hold set 360, so [3500-3503]
    /// resolves `ExplicitSet` under both placeholder policies, and the Z13 row
    /// is template 79. Revert proof: a NULL set on template 79 leaves the list
    /// empty, so this fails.
    #[tokio::test]
    async fn live_db_titan_picks_set_360() {
        let pool = require_db_or_skip!();
        let templates = load_spawn_templates(&pool).await.expect("templates load");
        for id in [79, 1570] {
            let t = templates
                .get(&id)
                .unwrap_or_else(|| panic!("template {id} is seeded"));
            assert_eq!(t.ability_ids, KIT.to_vec(), "template {id} holds set 360");
            for policy in [
                PlaceholderPolicy::Legacy,
                PlaceholderPolicy::RequireWeaponEvidence,
            ] {
                let p = resolve_npc_combat_profile(&t.ability_ids, None, policy);
                assert_eq!(
                    p.source,
                    CombatProfileSource::ExplicitSet,
                    "{id} {policy:?}"
                );
                assert_eq!(p.abilities, KIT.to_vec(), "{id} {policy:?}");
            }
        }
        let rows: Vec<_> = load_spawns_from_db(&pool)
            .await
            .expect("spawns load")
            .into_iter()
            .filter(|r| CREATURE_SPAWNS.contains(&r.spawn_id))
            .collect();
        assert_eq!(creature_row(&rows, TITAN_TAG).template_id, 79);
    }

    /// The gallery Titan (spawn 13306) keeps its neutral override and never
    /// acquires aggro: a player two metres away, through three passes, is
    /// never on its threat list and takes no damage. Lineup 1570 keeps faction
    /// 1, and its spawn 14030 stays stationary. Revert proof: dropping the
    /// override, or making the row aggressive, fails the threat check; flipping
    /// lineup 1570's faction or spawn 14030's `is_stationary` fails its check.
    #[tokio::test]
    async fn live_db_gallery_titan_stays_neutral() {
        let pool = require_db_or_skip!();
        let templates = load_spawn_templates(&pool).await.expect("templates load");
        let spawns = load_spawns_from_db(&pool).await.expect("spawns load");
        let lineup = templates.get(&1570).expect("lineup 1570 is seeded");
        assert_eq!(lineup.faction, Some(1), "lineup 1570 stays faction 1");
        let stand_in = spawns
            .iter()
            .find(|r| r.spawn_id == 14030)
            .expect("lineup Titan 14030 loads");
        assert_eq!(stand_in.template_id, 1570, "14030 is lineup 1570");
        assert!(stand_in.is_stationary, "14030 is stationary");

        let gallery = spawns
            .into_iter()
            .find(|r| r.spawn_id == 13306)
            .expect("gallery Titan 13306 loads");
        assert_eq!(gallery.template_id, 79, "13306 is a Titan");
        assert_eq!(gallery.aggression_override, Some(MobAggression::Neutral));
        const NPC: u32 = 300_790;
        let (tx, mut rx) = mpsc::channel(65_536);

        let mut mgr = fight_space(&pool, [gallery.x + 2.0, gallery.y, gallery.z]).await;
        set_pools(&mut mgr, PLAYER, 1000, 1000);
        mgr.connect_entity(PLAYER);
        mgr.spawn_npc_from_record(NPC, &gallery).expect("spawn");
        crate::cell::service::npc_ai::force_ai_state(
            mgr.get_entity_mut(NPC).unwrap(),
            AiState::Idle,
        );
        let _ = mgr.compute_aoi_changes();
        for _ in 0..3 {
            pass(&mut mgr, &[NPC], &tx, &mut rx).await;
            let e = mgr.get_entity(NPC).unwrap();
            assert!(!e.threat_list.contains_key(&PLAYER), "13306 aggroed");
        }
        let p = mgr.get_entity(PLAYER).unwrap();
        assert_eq!(p.stats.get(HEALTH).unwrap().cur, 1000, "no hit at 2 m");
    }

    /// Spawn 14320 alone drops loot table 40, and table 40 holds exactly item
    /// 2041 (D-NX8), always, once. No other template-79 spawn has a loot table.
    /// Revert proof: dropping spawn 14320's `loot_table_id` fails the first
    /// check; dropping or changing loot 9160 fails the table check.
    #[tokio::test]
    async fn live_db_titan_loot_table() {
        let pool = require_db_or_skip!();
        let spawns = load_spawns_from_db(&pool).await.expect("spawns load");
        let loot = load_loot_tables(&pool).await.expect("loot tables load");
        let titan = spawns
            .iter()
            .find(|r| r.spawn_id == 14320)
            .expect("Titan spawn 14320 loads");
        assert_eq!(titan.loot_table_id, Some(40), "spawn 14320 drops table 40");
        let entries = loot.get(&40).expect("loot table 40 is seeded");
        assert_eq!(entries.len(), 1, "table 40 holds one entry");
        let e = &entries[0];
        assert_eq!(e.design_id, Some(2041), "table 40 drops item 2041");
        assert_eq!((e.min_quantity, e.max_quantity), (1, 1));
        assert!(
            (e.probability - 1.0).abs() < f32::EPSILON,
            "item 2041 always drops"
        );
        for other in spawns
            .iter()
            .filter(|r| r.template_id == 79 && r.spawn_id != 14320)
        {
            assert_eq!(
                other.loot_table_id, None,
                "spawn {} has no loot table",
                other.spawn_id
            );
        }
    }
}
