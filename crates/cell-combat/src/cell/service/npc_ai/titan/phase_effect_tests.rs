//! NM-D34-79e-2b tests: the damaged-phase Heart and Idle re-sends.

use std::time::{Duration, Instant};

use super::phase_effects::{due, sequence_args, TitanPhaseFx, LIFESPAN, RESEND_PERIOD};
use super::tests::{add_npc, phase, set_health, tick_phase, world, TITAN};
use super::Phase;
use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::SpaceManager;
use crate::test_support::LogCapture;

/// A Titan at `hp` with one connected witness (entity 602) in its AoI.
fn titan_with_witness(hp: i32) -> SpaceManager {
    let mut mgr = world();
    add_npc(&mut mgr, TITAN, hp, true);
    mgr.create_entity(602, "Agnos", [1.0, 0.0, 0.0], [0.0; 3])
        .unwrap();
    let p = mgr.get_entity_mut(602).unwrap();
    p.is_player = true;
    p.player_id = Some(902);
    mgr.connect_entity(602);
    let _ = mgr.compute_aoi_changes();
    mgr
}

/// The sequence ids the witness received, in send order.
fn sequences(msgs: &[CellToBaseMsg]) -> Vec<i32> {
    msgs.iter()
        .filter_map(|m| match m {
            CellToBaseMsg::WitnessEntityMethod {
                witness_id: 602,
                entity_id: TITAN,
                method_index,
                args,
                ..
            } if *method_index == crate::mercury::method_idx::ON_SEQUENCE => {
                Some(i32::from_le_bytes(args[0..4].try_into().unwrap()))
            }
            _ => None,
        })
        .collect()
}

fn has_fx(mgr: &SpaceManager) -> bool {
    mgr.get_entity(TITAN)
        .unwrap()
        .extensions
        .contains::<TitanPhaseFx>()
}

fn backdate_fx(mgr: &mut SpaceManager) {
    let fx = mgr
        .get_entity_mut(TITAN)
        .unwrap()
        .extensions
        .get_mut::<TitanPhaseFx>()
        .expect("timer");
    fx.sent_at = Instant::now().checked_sub(RESEND_PERIOD + Duration::from_secs(1));
}

#[tokio::test]
async fn d_sequences_follow_the_switch_by_one_tick() {
    let mut mgr = titan_with_witness(60);
    assert!(sequences(&tick_phase(&mut mgr).await).is_empty(), "60%");
    set_health(&mut mgr, TITAN, 50);
    assert_eq!(sequences(&tick_phase(&mut mgr).await), vec![3034]);
    assert_eq!(sequences(&tick_phase(&mut mgr).await), vec![3035, 3036]);
}

#[tokio::test]
async fn d_sequences_resend_only_after_the_period() {
    let mut mgr = titan_with_witness(40);
    tick_phase(&mut mgr).await;
    assert_eq!(sequences(&tick_phase(&mut mgr).await), vec![3035, 3036]);
    assert!(sequences(&tick_phase(&mut mgr).await).is_empty(), "not due");
    backdate_fx(&mut mgr);
    assert_eq!(sequences(&tick_phase(&mut mgr).await), vec![3035, 3036]);
}

#[tokio::test]
async fn reset_stops_d_sequences() {
    for cause in ["leash_reset", "death"] {
        let mut mgr = titan_with_witness(40);
        tick_phase(&mut mgr).await;
        tick_phase(&mut mgr).await;
        assert!(has_fx(&mgr), "{cause}: timer while in D");

        super::on_reset(&mut mgr, TITAN, cause);
        assert!(!has_fx(&mgr), "{cause}: timer removed by the reset");
        assert_eq!(phase(&mgr), Some(Phase::S), "{cause}");

        // Still at or below half: only the switch brings D back.
        assert_eq!(
            sequences(&tick_phase(&mut mgr).await),
            vec![3034],
            "{cause}"
        );
    }
}

#[tokio::test]
async fn reset_from_s_sends_and_logs_nothing() {
    let mut mgr = titan_with_witness(100);
    tick_phase(&mut mgr).await;
    let logs = LogCapture::install();
    super::on_reset(&mut mgr, TITAN, "death");
    assert!(!has_fx(&mgr));
    assert!(!logs
        .all()
        .iter()
        .any(|r| r.has_field("event", "titan_phase_effects_stopped")));
}

#[tokio::test]
async fn non_titan_gets_no_phase_effects() {
    let mut mgr = world();
    add_npc(&mut mgr, TITAN, 40, false);
    mgr.create_entity(602, "Agnos", [1.0, 0.0, 0.0], [0.0; 3])
        .unwrap();
    let p = mgr.get_entity_mut(602).unwrap();
    p.is_player = true;
    p.player_id = Some(902);
    mgr.connect_entity(602);
    let _ = mgr.compute_aoi_changes();
    for _ in 0..2 {
        assert!(sequences(&tick_phase(&mut mgr).await).is_empty());
    }
    assert!(!has_fx(&mgr));
}

#[tokio::test]
async fn phase_effects_log_start_and_stop_once() {
    let mut mgr = titan_with_witness(40);
    let logs = LogCapture::install();
    tick_phase(&mut mgr).await;
    tick_phase(&mut mgr).await;
    super::on_reset(&mut mgr, TITAN, "death");
    super::on_reset(&mut mgr, TITAN, "death");

    let rows = |event: &str| {
        logs.all()
            .into_iter()
            .filter(|r| r.has_field("event", event))
            .collect::<Vec<_>>()
    };
    let started = rows("titan_phase_effects_started");
    assert_eq!(started.len(), 1);
    assert!(started[0].has_field("cause", "health_below_50"));
    assert!(started[0].has_field("entity_id", &TITAN.to_string()));
    let stopped = rows("titan_phase_effects_stopped");
    assert_eq!(stopped.len(), 1);
    assert!(stopped[0].has_field("cause", "death"));
}

#[test]
fn due_respects_the_period() {
    let t0 = Instant::now();
    assert!(due(None, t0));
    assert!(due(Some(t0), t0 + RESEND_PERIOD));
    assert!(!due(
        Some(t0),
        t0 + RESEND_PERIOD - Duration::from_millis(1)
    ));
}

/// The fight tick is 2 s, so `due` is only seen at 2 s steps. A 4 s period
/// fires on the second tick; a 5 s period would wait for the third (6 s).
#[test]
fn resend_on_two_second_tick_grid_fires_at_four_seconds() {
    let t0 = Instant::now();
    let first = (1u32..=4)
        .find(|k| due(Some(t0), t0 + Duration::from_secs(2) * *k))
        .expect("due within four ticks");
    assert_eq!(first, 2, "4 s period: first due on the second 2 s tick");
}

/// The overlap of two client loops is `LIFESPAN - RESEND_PERIOD` = 4 s per
/// re-send. Whether the client shows it is a lab question (NM-V12 "no
/// accumulating particles"); `LIFESPAN` is not changed here.
#[test]
fn resend_overlap_stays_under_lifespan() {
    // Worst gap: the period plus one 2 s tick of lateness.
    assert!(RESEND_PERIOD + Duration::from_secs(2) < LIFESPAN);
}

#[test]
fn transition_bytes_unchanged() {
    let mut want = Vec::new();
    want.extend_from_slice(&3034i32.to_le_bytes());
    want.extend_from_slice(&(TITAN as i32).to_le_bytes());
    want.extend_from_slice(&(TITAN as i32).to_le_bytes());
    want.push(1);
    want.extend_from_slice(&0.0f32.to_le_bytes());
    want.extend_from_slice(&0u32.to_le_bytes());
    want.push(0);
    want.extend_from_slice(&0i32.to_le_bytes());
    // The spec's 28 bytes is a miscount: the fields sum to 26.
    assert_eq!(want.len(), 26);
    assert_eq!(sequence_args(3034, TITAN), want);
}
