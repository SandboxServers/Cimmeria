//! NY-53c (TEST ONLY, NOT TESTED LIVE): Lomiada saw Jaffa ranged FX and sound
//! continue in melee. This pins what the SERVER sends for a Jaffa Guard (1380)
//! at 2 m, at 15 m, and when the player steps from 15 m to 2 m mid-cast.
//!
//! Classes (the packet's): (a) the AI launches 584 inside `NPC_MELEE_RANGE`
//! while 710 cools (allowed by D-NC4/D-NY3, an owner question); NM-U03 (D-NM89,
//! OWNER DECISION 2026-12-08) removes class (a): a Jaffa in reach waits for its
//! melee swing. (b) a 584 phase sequence is sent after a 710 launch (server
//! bug); (c) no wrong send, the FX outlives its cast on the client (RE, folded
//! into NY-53a).

use std::collections::HashMap;

/// One ordered log row: a launch, or an `onSequence` send.
#[derive(Debug, Clone, PartialEq)]
enum Row {
    /// The AI launched `ability` as a new cast, the player `dist` m away.
    Launch { ability: i32, dist: f32 },
    /// An `onSequence` reached the player. `cast` is the InstanceId (the last 4
    /// bytes of the args), `ability` is the cast's ability (taken from the last
    /// launch when the cast is first seen) and `sequence` is the
    /// KismetEventSetSeqID (args bytes 0-3).
    Send {
        cast: i32,
        ability: i32,
        sequence: i32,
    },
}

/// Class (b) check: true when a 584 cast sends after a 710 launch that came
/// while that cast was already in flight. A 584 cast first seen after the 710
/// launch is a new cast and does not count.
fn stale_584_send_after_710(rows: &[Row]) -> bool {
    let mut after_710: HashMap<i32, bool> = HashMap::new();
    for r in rows {
        match r {
            Row::Launch { ability: 710, .. } => {
                for seen in after_710.values_mut() {
                    *seen = true;
                }
            }
            Row::Send {
                ability: 584, cast, ..
            } => {
                if after_710.get(cast) == Some(&true) {
                    return true;
                }
                after_710.entry(*cast).or_insert(false);
            }
            _ => {}
        }
    }
    false
}

#[test]
fn stale_584_check_follows_the_cast_not_the_ability() {
    let send = |cast| Row::Send {
        cast,
        ability: 584,
        sequence: 1,
    };
    let launch = |ability| Row::Launch { ability, dist: 2.0 };
    // Cast 1 was in flight when 710 launched, so its later send is stale.
    assert!(stale_584_send_after_710(&[send(1), launch(710), send(1)]));
    // Cast 2 is a new 584 cast launched after 710, so its send is not stale.
    assert!(!stale_584_send_after_710(&[
        send(1),
        launch(710),
        launch(584),
        send(2)
    ]));
}

/// NM-U02: how many `onSequence` sends carried KismetEventSetSeqID `sequence`.
fn count_sequence(rows: &[Row], sequence: i32) -> usize {
    rows.iter()
        .filter(|r| matches!(r, Row::Send { sequence: s, .. } if *s == sequence))
        .count()
}

#[test]
fn count_sequence_counts_only_matching_sends() {
    let send = |sequence| Row::Send {
        cast: 1,
        ability: 584,
        sequence,
    };
    let rows = [
        send(1845),
        Row::Launch {
            ability: 710,
            dist: 2.0,
        },
        send(3154),
        send(1845),
    ];
    assert_eq!(count_sequence(&rows, 1845), 2);
    assert_eq!(count_sequence(&rows, 3154), 1);
    assert_eq!(count_sequence(&rows, 9), 0);
}

mod live_db {
    use super::super::super::live_db::{fight_space, set_pools, spawn};
    use super::super::super::PLAYER;
    use super::{count_sequence, stale_584_send_after_710, Row};
    use cimmeria_content_engine::chain::ChainEngine;
    use tokio::sync::mpsc;

    use crate::cell::abilities::warmup_tick;
    use crate::cell::content::EngineEvents;
    use crate::cell::messages::CellToBaseMsg;
    use crate::cell::service::npc_ai::{npc_ai_tick, NpcAggroPresentation};
    use crate::cell::spawner::{
        load_event_set_sequences, load_npc_ability_presentation, load_npc_aggro_presentation,
        load_spawn_templates,
    };
    use crate::mercury::method_idx::ON_SEQUENCE;
    use crate::test_support::require_db_or_skip;

    const NPC: u32 = 0x7000_0053;

    /// Run `secs` of 100 ms passes (AI tick, warmup fired at once, drain). When
    /// `step_in` is set the player is moved to 2 m at the first 584 launch.
    async fn run(
        pool: &sqlx::PgPool,
        template: i32,
        start_x: f32,
        secs: u64,
        step_in: bool,
    ) -> Vec<Row> {
        let templates = load_spawn_templates(pool).await.expect("templates load");
        let mut mgr = fight_space(pool, [0.0, 0.0, 0.0]).await;
        mgr.sequence_map = load_event_set_sequences(pool).await.expect("sequences");
        mgr.ability_presentation = load_npc_ability_presentation(pool)
            .await
            .expect("npc_ability_presentation loads");
        mgr.resources.insert(NpcAggroPresentation(
            load_npc_aggro_presentation(pool)
                .await
                .expect("npc_aggro_presentation loads"),
        ));
        set_pools(&mut mgr, PLAYER, 1_000_000, 1_000_000);
        mgr.connect_entity(PLAYER);
        spawn(&mut mgr, &templates, NPC, template, start_x, 0.0);
        let _ = mgr.compute_aoi_changes();
        let (tx, mut rx) = mpsc::channel(65_536);
        let engine = ChainEngine::new();
        let events = EngineEvents(&engine);

        let mut rows = Vec::new();
        let mut casts: std::collections::HashMap<i32, i32> = Default::default();
        let mut last_expiry: std::collections::HashMap<i32, std::time::Instant> =
            Default::default();
        let mut last_launch = -1;
        let mut stepped = !step_in;
        for _ in 0..secs * 10 {
            npc_ai_tick(&tx, &mut mgr, &events).await;
            // NM-A10: finish the turn the aim gate held
            crate::cell::service::tests::npc_ai::debug_area_combat::aim::finish_aim(
                &tx, &mut mgr, &events,
            )
            .await;
            if let Some(pc) = mgr
                .get_entity_mut(NPC)
                .and_then(|e| e.pending_cast.as_mut())
            {
                pc.fire_at = std::time::Instant::now();
            }
            warmup_tick(&tx, &mut mgr, &events).await;
            // A launch is a new cooldown expiry for that ability. A refunded or
            // swept entry reads as None and is skipped. NM-U03 (review a7-owner-1):
            // the old off-to-on edge missed a 710 relaunched in the pass where its
            // cooldown expired.
            for ability in [584, 710] {
                let expiry = mgr.get_entity(NPC).and_then(|e| {
                    e.abilities
                        .ability_cooldowns()
                        .find(|(id, _)| *id == ability)
                        .map(|(_, c)| c.expires_at)
                });
                if let Some(x) = expiry.filter(|x| last_expiry.get(&ability) != Some(x)) {
                    let p = mgr.get_entity(PLAYER).unwrap().position;
                    let n = mgr.get_entity(NPC).unwrap().position;
                    let dist = (p.x - n.x).hypot(p.z - n.z);
                    last_launch = ability;
                    rows.push(Row::Launch { ability, dist });
                    if !stepped && ability == 584 {
                        stepped = true;
                        mgr.get_entity_mut(PLAYER).unwrap().position.x = n.x - 2.0;
                    }
                    last_expiry.insert(ability, x);
                }
            }
            while let Ok(m) = rx.try_recv() {
                if let CellToBaseMsg::WitnessEntityMethod {
                    witness_id: PLAYER,
                    entity_id: NPC,
                    method_index: ON_SEQUENCE,
                    args,
                    ..
                } = m
                {
                    let sequence = i32::from_le_bytes(args[0..4].try_into().unwrap());
                    let cast = i32::from_le_bytes(args[args.len() - 4..].try_into().unwrap());
                    let ability = *casts.entry(cast).or_insert(last_launch);
                    rows.push(Row::Send {
                        cast,
                        ability,
                        sequence,
                    });
                }
            }
            tokio::time::sleep(std::time::Duration::from_millis(100)).await;
        }
        rows
    }

    fn launches(rows: &[Row]) -> Vec<(i32, f32)> {
        rows.iter()
            .filter_map(|r| match r {
                Row::Launch { ability, dist } => Some((*ability, *dist)),
                _ => None,
            })
            .collect()
    }

    /// NM-U03 (D-NM89, OWNER DECISION 2026-12-08): at 2 m the Jaffa Guard
    /// launches only its staff melee (710), one per 2 s cooldown, and never the
    /// ranged 584 (class (a) is gone). Revert proof: the step 0 baseline rows
    /// (584 launches at 2 m) fail the `no 584` assertion.
    #[tokio::test]
    async fn live_db_jaffa_melee_casts_at_2m_waits_for_710() {
        let pool = require_db_or_skip!();
        let rows = run(&pool, 1380, 2.0, 20, false).await;
        eprintln!("NM-U03 2 m rows: {rows:#?}");
        let l = launches(&rows);
        assert_eq!(l.first().map(|x| x.0), Some(710), "710 first: {l:?}");
        assert!(
            l.iter().all(|(a, _)| *a != 584),
            "D-NM89: no 584 launch inside melee reach: {l:?}"
        );
        let n710 = l.iter().filter(|(a, _)| *a == 710).count();
        assert!(n710 >= 4, "at least 4 launches of 710 in 20 s: {l:?}");
        assert!(
            n710 <= 11,
            "at most 11 launches of 710 in 20 s (one per 2 s cooldown): {l:?}"
        );
        assert_eq!(
            count_sequence(&rows, 3154),
            0,
            "no projectile presentation at 2 m: {rows:#?}"
        );
    }

    /// NY-53c / NM-U03: at 15 m only 584 launches, and no melee sequence is
    /// sent. The projectile's presentation (3154) still sends at range.
    /// Revert proof: a wait widened beyond reach would hold fire here, and the
    /// 15 m launches would vanish.
    #[tokio::test]
    async fn live_db_jaffa_melee_casts_at_15m_launch_only_584() {
        let pool = require_db_or_skip!();
        let rows = run(&pool, 1380, 15.0, 20, false).await;
        eprintln!("NY-53c 15 m rows: {rows:#?}");
        let l = launches(&rows);
        assert!(
            !l.is_empty(),
            "the Jaffa Guard must cast at 15 m: {rows:#?}"
        );
        assert!(
            l.iter().all(|(a, d)| *a == 584 || *d <= 3.0),
            "at 15 m only 584 may launch while the player is far: {l:?}"
        );
        assert!(
            count_sequence(&rows, 3154) > 0,
            "the projectile's presentation still sends at range: {rows:#?}"
        );
    }

    /// NY-53c: the player steps from 15 m to 2 m at the first 584 launch. No 584
    /// sequence follows a 710 launch from a cast already in flight (class (b)
    /// absent in these runs).
    #[tokio::test]
    async fn live_db_jaffa_melee_casts_step_in_switches_to_710_without_stale_584() {
        let pool = require_db_or_skip!();
        let rows = run(&pool, 1380, 15.0, 20, true).await;
        eprintln!("NY-53c step-in rows: {rows:#?}");
        let l = launches(&rows);
        assert!(
            l.iter().any(|(a, _)| *a == 584),
            "a 584 launch at range: {l:?}"
        );
        assert!(
            l.iter().any(|(a, _)| *a == 710),
            "a 710 launch after the step: {l:?}"
        );
        assert!(
            !stale_584_send_after_710(&rows),
            "a 584 sequence was sent after a 710 launch: {rows:#?}"
        );
    }

    /// NM-U03 (D-NM89): the guard for NM-U02's rows. For each Jaffa template
    /// (34, 1380, 1381) at 2 m over 30 s the launches are staff melee (710)
    /// only, at most one per 2 s cooldown, with no projectile (584) and no
    /// 3154 send. Prints the NM-U02 rows. Revert proof: the step 0 baseline
    /// (`NM-U02` rows, 11 launches of 584 per template) fails `no 584`.
    #[tokio::test]
    async fn live_db_jaffa_melee_mix_at_2m_is_staff_melee_only() {
        let pool = require_db_or_skip!();
        for template in [34, 1380, 1381] {
            let rows = run(&pool, template, 2.0, 30, false).await;
            let l = launches(&rows);
            let n = |a: i32| l.iter().filter(|x| x.0 == a).count();
            let max_dist = l.iter().map(|x| x.1).fold(0.0_f32, f32::max);
            eprintln!(
                "NM-U02 template={template} launches_710={} launches_584={} first={} seq1845={} seq3154={} max_dist={max_dist:.2}",
                n(710),
                n(584),
                l.first().map_or(-1, |x| x.0),
                count_sequence(&rows, 1845),
                count_sequence(&rows, 3154),
            );
            eprintln!("NM-U02 template={template} launch list: {l:?}");
            assert_eq!(
                n(584),
                0,
                "template {template}: D-NM89 no 584 at 2 m: {l:?}"
            );
            assert!(
                n(710) >= 6,
                "template {template}: at least 6 launches of 710 in 30 s: {l:?}"
            );
            assert!(
                n(710) <= 16,
                "template {template}: at most 16 launches of 710 in 30 s: {l:?}"
            );
            assert_eq!(
                count_sequence(&rows, 3154),
                0,
                "template {template}: no projectile presentation at 2 m: {rows:#?}"
            );
            assert!(
                max_dist <= 4.0,
                "template {template} launched {max_dist} m away: {l:?}"
            );
        }
    }
}
