//! NR-27a and NR-27b (D-NY4): the V2 creature attack presentation. The Carnosaur
//! (71), the Rhinolion (75), the Lenny (73) and the Twilla Tree (80) play their own
//! attack set, not the humanoid set 300 or a borrowed set, and the player receives
//! that set's sequence; the Straegis Beacon (77) plays its own event set 1509. Each
//! test runs against the seeded `npc_ability_presentation` and `creature_v2_events`
//! rows. NM-D13 adds the Straegis Titan (79) Ranged Attack, which sends the
//! target beam 3125.

mod live_db {
    use std::time::Instant;

    use cimmeria_content_engine::chain::ChainEngine;
    use tokio::sync::mpsc;

    use super::super::super::live_db::{fight_space, set_pools, spawn};
    use super::super::super::PLAYER;
    use crate::cell::abilities::warmup_tick;
    use crate::cell::content::EngineEvents;
    use crate::cell::messages::CellToBaseMsg;
    use crate::cell::service::npc_ai::npc_ai_tick;
    use crate::cell::spawner::{
        load_event_set_sequences, load_npc_ability_presentation, load_spawn_templates,
    };
    use crate::mercury::method_idx;
    use crate::test_support::require_db_or_skip;

    /// The Carnosaur spawned for the creature presentation tests.
    const CARNOSAUR: u32 = 340_270;
    /// The Rhinolion spawned for the creature presentation tests.
    const RHINOLION: u32 = 340_271;
    /// The Lenny spawned for the creature presentation tests (NR-27b).
    const LENNY: u32 = 340_272;
    /// The Twilla Tree spawned for the Mob Strike test (NR-27b).
    const TWILLA_STRIKE: u32 = 340_273;
    /// The Twilla Tree spawned for the Drone Ranged test (NR-27b).
    const TWILLA_RANGED: u32 = 340_274;
    /// The Straegis Beacon spawned for the Beacon Pulse test (NR-27b).
    const BEACON: u32 = 340_275;
    /// The BattleWalker spawned for the Drone Strike test (NM-C13a).
    const BATTLEWALKER_MELEE: u32 = 340_276;
    /// The BattleWalker spawned for the Drone Ranged test (NM-C13a).
    const BATTLEWALKER_RANGED: u32 = 340_277;
    /// The hostile Malfunctioning Drone spawned for the Drone Ranged test (NM-C13a).
    const HOSTILE_DRONE: u32 = 340_278;
    /// The Straegis Fighter spawned for the Energy Shock test (NM-D07).
    const FIGHTER: u32 = 340_285;
    /// The SGC Jaffa spawned for the staff bolt test (NM-D10).
    const SGC_JAFFA: u32 = 340_286;
    /// The staff Jaffa Guard spawned for the staff bolt test (NM-D10).
    const STAFF_GUARD: u32 = 340_287;
    /// The staff Jaffa Lieutenant spawned for the staff bolt test (NM-D10).
    const STAFF_LIEUTENANT: u32 = 340_288;
    /// The Straegis Titan spawned for the Ranged Attack beam test (NM-D13).
    const TITAN_RANGED: u32 = 340_289;

    /// The first `onSequence` id the player receives from `npc_id`, over at
    /// most six passes (an AI tick, then a warmup tick fired at once).
    async fn first_sequence(
        pool: &sqlx::PgPool,
        template_id: i32,
        npc_id: u32,
        x: f32,
        stationary: bool,
    ) -> Option<i32> {
        let mut templates = load_spawn_templates(pool).await.expect("templates load");
        // NM-D27a: 77 has no set; re-arm 3510 to test its presentation
        if template_id == 77 {
            templates.get_mut(&77).expect("template seeded").ability_ids = vec![3510];
        }
        if stationary {
            templates
                .get_mut(&template_id)
                .expect("template seeded")
                .is_stationary = true;
        }
        let mut mgr = fight_space(pool, [0.0, 0.0, 0.0]).await;
        mgr.sequence_map = load_event_set_sequences(pool)
            .await
            .expect("event set sequences load");
        mgr.ability_presentation = load_npc_ability_presentation(pool)
            .await
            .expect("npc_ability_presentation loads");
        set_pools(&mut mgr, PLAYER, 1000, 1000);
        mgr.connect_entity(PLAYER);
        spawn(&mut mgr, &templates, npc_id, template_id, x, 0.0);
        let _ = mgr.compute_aoi_changes();

        let (tx, mut rx) = mpsc::channel(65_536);
        let engine = ChainEngine::new();
        let events = EngineEvents(&engine);
        let mut sent: Vec<i32> = Vec::new();
        for _ in 0..6 {
            npc_ai_tick(&tx, &mut mgr, &events).await;
            // NM-A10: finish the turn the aim gate held
            crate::cell::service::tests::npc_ai::debug_area_combat::aim::finish_aim(
                &tx, &mut mgr, &events,
            )
            .await;
            if let Some(pc) = mgr
                .get_entity_mut(npc_id)
                .and_then(|e| e.pending_cast.as_mut())
            {
                pc.fire_at = Instant::now();
            }
            warmup_tick(&tx, &mut mgr, &events).await;
            while let Ok(msg) = rx.try_recv() {
                if let CellToBaseMsg::WitnessEntityMethod {
                    witness_id,
                    entity_id,
                    method_index,
                    args,
                    ..
                } = msg
                {
                    if witness_id == PLAYER
                        && entity_id == npc_id
                        && method_index == method_idx::ON_SEQUENCE
                    {
                        sent.push(i32::from_le_bytes(args[..4].try_into().unwrap()));
                    }
                }
            }
            if !sent.is_empty() {
                break;
            }
        }
        sent.first().copied()
    }

    /// Event sets 1610 to 1614 each resolve their Ability_End event 1001 to their
    /// own sequence, 3120 to 3124. Revert proof: dropping a seed row or its
    /// `event_sets_sequences` line leaves that key unmapped and fails here.
    #[tokio::test]
    async fn live_db_creature_v2_sets_resolve() {
        let pool = require_db_or_skip!();
        let sequences = load_event_set_sequences(&pool)
            .await
            .expect("event set sequences load");
        assert_eq!(
            sequences.get(&(1610, 1001)),
            Some(&3120),
            "set 1610's Ability_End is sequence 3120"
        );
        assert_eq!(
            sequences.get(&(1611, 1001)),
            Some(&3121),
            "set 1611's Ability_End is sequence 3121"
        );
        assert_eq!(
            sequences.get(&(1612, 1001)),
            Some(&3122),
            "set 1612's Ability_End is sequence 3122"
        );
        assert_eq!(
            sequences.get(&(1613, 1001)),
            Some(&3123),
            "set 1613's Ability_End is sequence 3123"
        );
        assert_eq!(
            sequences.get(&(1614, 1001)),
            Some(&3124),
            "set 1614's Ability_End is sequence 3124"
        );
    }

    /// The Carnosaur (71) at 1.5 m bites, and the first `onSequence` the player
    /// receives from it is sequence 3120, not the humanoid 346. Revert proof:
    /// dropping the `(71, 983)` presentation row sends 346 and this fails.
    #[tokio::test]
    async fn live_db_carnosaur_bite_sends_sequence_3120() {
        let pool = require_db_or_skip!();
        assert_eq!(
            first_sequence(&pool, 71, CARNOSAUR, 1.5, false).await,
            Some(3120),
            "the Carnosaur's Bite plays sequence 3120"
        );
    }

    /// The Rhinolion (75) at 1.5 m strikes with Mob Strike, and the first
    /// `onSequence` the player receives from it is sequence 3121, not 346.
    #[tokio::test]
    async fn live_db_rhinolion_strike_sends_sequence_3121() {
        let pool = require_db_or_skip!();
        assert_eq!(
            first_sequence(&pool, 75, RHINOLION, 1.5, false).await,
            Some(3121),
            "the Rhinolion's Mob Strike plays sequence 3121"
        );
    }

    /// The Lenny (73) at 1.5 m strikes with Mob Strike (1433), and the first
    /// `onSequence` the player receives from it is sequence 3135, the one-shot
    /// route of NM-C14a (set 1625). Revert proof: dropping the `(73, 1433)`
    /// presentation row sends the humanoid 346 and fails.
    #[tokio::test]
    async fn live_db_lenny_strike_sends_sequence_3135() {
        let pool = require_db_or_skip!();
        assert_eq!(
            first_sequence(&pool, 73, LENNY, 1.5, false).await,
            Some(3135),
            "the Lenny's Mob Strike plays sequence 3135"
        );
    }

    /// The Twilla Tree (80) at 1.5 m stays put and strikes with Mob Strike, the
    /// melee ability picked first in reach, so the first sequence is 3123.
    /// Revert proof: dropping the `(80, 1433)` presentation row sends 346 and fails.
    #[tokio::test]
    async fn live_db_twilla_strike_sends_sequence_3123() {
        let pool = require_db_or_skip!();
        assert_eq!(
            first_sequence(&pool, 80, TWILLA_STRIKE, 1.5, true).await,
            Some(3123),
            "the Twilla Tree's Mob Strike plays sequence 3123"
        );
    }

    /// The Twilla Tree (80) at 8 m stays put and fires Drone Ranged (1216), so the
    /// first sequence is 3124, not the borrowed drone set 15. Revert proof:
    /// dropping the `(80, 1216)` presentation row makes the tree play set 15's
    /// sequence and fails here.
    #[tokio::test]
    async fn live_db_twilla_ranged_sends_sequence_3124() {
        let pool = require_db_or_skip!();
        assert_eq!(
            first_sequence(&pool, 80, TWILLA_RANGED, 8.0, true).await,
            Some(3124),
            "the Twilla Tree's Drone Ranged plays sequence 3124"
        );
    }

    /// The Straegis Beacon (77) at 8 m stays put and fires Beacon Pulse (3510),
    /// whose own `event_set_id` 1509 plays sequence 2834. Ability 3510 has no
    /// presentation row. Revert proof: dropping 3510's `event_set_id` fails here.
    #[tokio::test]
    async fn live_db_beacon_pulse_sends_sequence_2834() {
        let pool = require_db_or_skip!();
        assert_eq!(
            first_sequence(&pool, 77, BEACON, 8.0, true).await,
            Some(2834),
            "the Beacon Pulse plays sequence 2834"
        );
    }

    /// Event sets 1618 to 1620 each resolve their Ability_End event 1001 to their
    /// own sequence, 3128 to 3130 (NM-C13a). Event set 1632 resolves 1001 to 3142
    /// and 1002 to 2894 (NM-D07). Event set 1644 resolves 1001 to 3154 and keeps
    /// set 3's 1000, 1002 rows (NM-D10). Revert proof: dropping a seed row or its
    /// `event_sets_sequences` line leaves that key unmapped and fails here.
    #[tokio::test]
    async fn live_db_npc_master_sets_resolve() {
        let pool = require_db_or_skip!();
        let sequences = load_event_set_sequences(&pool)
            .await
            .expect("event set sequences load");
        assert_eq!(
            sequences.get(&(1618, 1001)),
            Some(&3128),
            "set 1618's Ability_End is sequence 3128"
        );
        assert_eq!(
            sequences.get(&(1619, 1001)),
            Some(&3129),
            "set 1619's Ability_End is sequence 3129"
        );
        assert_eq!(
            sequences.get(&(1620, 1001)),
            Some(&3130),
            "set 1620's Ability_End is sequence 3130"
        );
        assert_eq!(
            sequences.get(&(1632, 1001)),
            Some(&3142),
            "set 1632's Ability_End is sequence 3142 (NM-D07)"
        );
        assert_eq!(
            sequences.get(&(1632, 1002)),
            Some(&2894),
            "set 1632's interrupt row is sequence 2894 (NM-D07)"
        );
        assert_eq!(
            sequences.get(&(1644, 1001)),
            Some(&3154),
            "set 1644's Ability_End is sequence 3154 (NM-D10)"
        );
        assert_eq!(
            sequences.get(&(1644, 1000)),
            Some(&2182),
            "set 1644 keeps set 3's event 1000 row (NM-D10)"
        );
        assert_eq!(
            sequences.get(&(1644, 1002)),
            Some(&2969),
            "set 1644 keeps set 3's event 1002 row (NM-D10)"
        );
    }

    /// The BattleWalker (70) at 1.5 m strikes with Drone Strike (1186), and the
    /// first `onSequence` the player receives from it is sequence 3128, not the
    /// humanoid 346. Revert proof: dropping the `(70, 1186)` presentation row
    /// sends 346 and fails here.
    #[tokio::test]
    async fn live_db_battlewalker_strike_sends_sequence_3128() {
        let pool = require_db_or_skip!();
        assert_eq!(
            first_sequence(&pool, 70, BATTLEWALKER_MELEE, 1.5, true).await,
            Some(3128),
            "the BattleWalker's Drone Strike plays sequence 3128"
        );
    }

    /// The BattleWalker (70) at 8 m stays put and fires Drone Ranged (1216), so the
    /// first sequence is 3129. Revert proof: dropping the `(70, 1216)` presentation
    /// row makes it play the borrowed drone set and fails here.
    #[tokio::test]
    async fn live_db_battlewalker_ranged_sends_sequence_3129() {
        let pool = require_db_or_skip!();
        assert_eq!(
            first_sequence(&pool, 70, BATTLEWALKER_RANGED, 8.0, true).await,
            Some(3129),
            "the BattleWalker's Drone Ranged plays sequence 3129"
        );
    }

    /// The hostile Malfunctioning Drone (1396) at 8 m stays put and fires Drone
    /// Ranged (1216), so the first sequence is 3130. Revert proof: dropping the
    /// `(1396, 1216)` presentation row makes it play the borrowed drone set and fails.
    #[tokio::test]
    async fn live_db_hostile_drone_ranged_sends_sequence_3130() {
        let pool = require_db_or_skip!();
        assert_eq!(
            first_sequence(&pool, 1396, HOSTILE_DRONE, 8.0, true).await,
            Some(3130),
            "the hostile drone's Drone Ranged plays sequence 3130"
        );
    }

    /// The Straegis Fighter (78) at 8 m stays put and fires Energy Shock (221), so
    /// the first sequence is 3142 (NM-D07), not the Beam_Source 1866 of set 802.
    /// Revert proof: dropping the `(78, 221, 1632)` presentation row sends 1866
    /// and fails here.
    #[tokio::test]
    async fn live_db_fighter_energy_shock_sends_sequence_3142() {
        let pool = require_db_or_skip!();
        assert_eq!(
            first_sequence(&pool, 78, FIGHTER, 8.0, true).await,
            Some(3142),
            "the Straegis Fighter's Energy Shock plays sequence 3142"
        );
    }

    /// The SGC Jaffa (34) at 8 m stays put and fires Staff Auto Attack (584), so
    /// the first sequence is 3154 (NM-D10), the pfxDart bolt. Revert proof:
    /// dropping the `(34, 584, 1644)` presentation row sends the borrowed set's
    /// sequence and fails here.
    #[tokio::test]
    async fn live_db_sgc_jaffa_staff_shot_sends_sequence_3154() {
        let pool = require_db_or_skip!();
        assert_eq!(
            first_sequence(&pool, 34, SGC_JAFFA, 8.0, true).await,
            Some(3154),
            "the SGC Jaffa's Staff Auto Attack plays sequence 3154"
        );
    }

    /// The staff Jaffa Guard (1380) at 8 m fires Staff Auto Attack (584), so the
    /// first sequence is 3154 (NM-D10). Revert proof: dropping the `(1380, 584,
    /// 1644)` presentation row sends the borrowed set's sequence and fails here.
    #[tokio::test]
    async fn live_db_staff_guard_staff_shot_sends_sequence_3154() {
        let pool = require_db_or_skip!();
        assert_eq!(
            first_sequence(&pool, 1380, STAFF_GUARD, 8.0, true).await,
            Some(3154),
            "the staff Jaffa Guard's Staff Auto Attack plays sequence 3154"
        );
    }

    /// The staff Jaffa Lieutenant (1381) at 8 m fires Staff Auto Attack (584), so
    /// the first sequence is 3154 (NM-D10). Revert proof: dropping the `(1381, 584,
    /// 1644)` presentation row sends the borrowed set's sequence and fails here.
    #[tokio::test]
    async fn live_db_staff_lieutenant_staff_shot_sends_sequence_3154() {
        let pool = require_db_or_skip!();
        assert_eq!(
            first_sequence(&pool, 1381, STAFF_LIEUTENANT, 8.0, true).await,
            Some(3154),
            "the staff Jaffa Lieutenant's Staff Auto Attack plays sequence 3154"
        );
    }

    /// The Straegis Titan (79) at 12 m, outside its 3 m melee reach and inside
    /// its 18 m aggro radius, stays put and fires Ranged Attack (3501), so the
    /// first sequence is 3125 (NM-D13), the target beam, not 3031 of set 1551.
    /// Revert proof: dropping the `(79, 3501, 1615)` presentation row sends
    /// 3031 and fails here.
    #[tokio::test]
    async fn live_db_titan_ranged_sends_sequence_3125() {
        let pool = require_db_or_skip!();
        assert_eq!(
            first_sequence(&pool, 79, TITAN_RANGED, 12.0, true).await,
            Some(3125),
            "the Straegis Titan's Ranged Attack plays sequence 3125"
        );
    }
}
