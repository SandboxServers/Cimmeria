//! Tests for the engagement-music reconciler (NM-H03b). In-memory, no sleeps:
//! the leave grace is expired by moving `leave_at` into the past.

use super::*;
use crate::cell::combat::{
    clear_dead_npc_from_all_player_threat, drain_npc_from_player_combat, enter_player_combat,
    generate_threat, AggroCause, BSF_DEAD,
};
use crate::mercury::method_idx;

const SEQ_STATE: i32 = 2708;
const SEQ_AGGRO: i32 = 2715;
const SEQ_LEASH: i32 = 2722;
const SEQ_DEATH: i32 = 2716;

/// (seq, source, target)
type Sent = (i32, u32, u32);

fn make_mgr(npcs: &[u32]) -> SpaceManager {
    let mut mgr = SpaceManager::new(1);
    let xml = r#"<?xml version="1.0"?><Spaces><Space WorldName="Agnos" Instanced="false" MinX="0" MaxX="100" MinY="0" MaxY="100" /></Spaces>"#;
    let cxml = r#"<?xml version="1.0"?><Spaces><Space WorldName="Agnos" /></Spaces>"#;
    mgr.parse_spaces_xml(xml).unwrap();
    mgr.create_startup_spaces(cxml).unwrap();
    add_player(&mut mgr, 1);
    for &n in npcs {
        add_npc(&mut mgr, n);
    }
    for (ev, seq) in [(5005, 2708), (5012, 2715), (5013, 2722), (5014, 2716)] {
        mgr.sequence_map.insert((EMS_EVENT_SET, ev), seq);
    }
    mgr
}

fn add_player(mgr: &mut SpaceManager, id: u32) {
    mgr.create_entity(id, "Agnos", [10.0, 0.0, 10.0], [0.0; 3])
        .unwrap();
    let p = mgr.get_entity_mut(id).unwrap();
    p.is_player = true;
    p.level = 10;
    mgr.connect_entity(id);
}

fn add_npc(mgr: &mut SpaceManager, id: u32) {
    mgr.spawn_npc(id, "Agnos", [15.0 + id as f32 * 0.01, 0.0, 15.0], [0.0; 3])
        .unwrap();
    mgr.get_entity_mut(id).unwrap().level = 10;
}

fn drain(rx: &mut mpsc::Receiver<CellToBaseMsg>) -> Vec<Sent> {
    let mut out = Vec::new();
    while let Ok(m) = rx.try_recv() {
        if let CellToBaseMsg::EntityMethodCall {
            method_index, args, ..
        } = m
        {
            if method_index != method_idx::ON_SEQUENCE {
                continue;
            }
            let seq = i32::from_le_bytes(args[0..4].try_into().unwrap());
            let src = u32::from_le_bytes(args[4..8].try_into().unwrap());
            let tgt = u32::from_le_bytes(args[8..12].try_into().unwrap());
            // Rows 11/12 guard: only the four music sequences may leave.
            assert!(
                [SEQ_STATE, SEQ_AGGRO, SEQ_LEASH, SEQ_DEATH].contains(&seq),
                "unexpected sequence {seq}"
            );
            out.push((seq, src, tgt));
        }
    }
    out
}

async fn tick(
    mgr: &mut SpaceManager,
    rx: &mut mpsc::Receiver<CellToBaseMsg>,
    tx: &mpsc::Sender<CellToBaseMsg>,
) -> Vec<Sent> {
    engage_music_tick(tx, mgr, true).await;
    drain(rx)
}

fn expire_grace(mgr: &mut SpaceManager) {
    let s = mgr
        .get_entity_mut(1)
        .unwrap()
        .extensions
        .get_mut::<EngageMusicState>()
        .unwrap();
    s.leave_at = Some(Instant::now() - Duration::from_secs(1));
}

fn state(mgr: &SpaceManager) -> Option<&EngageMusicState> {
    mgr.get_entity(1)?.extensions.get::<EngageMusicState>()
}

fn count(sent: &[Sent], seq: i32) -> usize {
    sent.iter().filter(|s| s.0 == seq).count()
}

#[tokio::test]
async fn combat_start_sends_enter_then_aggro_once() {
    let mut mgr = make_mgr(&[100]);
    let (tx, mut rx) = mpsc::channel(256);
    let _ = enter_player_combat(&mut mgr, 1, 100);
    assert_eq!(
        tick(&mut mgr, &mut rx, &tx).await,
        vec![(SEQ_STATE, 1, 1), (SEQ_AGGRO, 1, 100)]
    );
    assert!(tick(&mut mgr, &mut rx, &tx).await.is_empty());
}

#[tokio::test]
async fn escalation_counts_each_enemy_once_and_colour_turns_blue_at_four() {
    let mut mgr = make_mgr(&[100, 101, 102, 103]);
    let (tx, mut rx) = mpsc::channel(256);
    let mut all = Vec::new();
    for n in [100, 101, 102, 103] {
        let _ = enter_player_combat(&mut mgr, 1, n);
        all.extend(tick(&mut mgr, &mut rx, &tx).await);
    }
    assert_eq!(count(&all, SEQ_STATE), 1);
    let targets: Vec<u32> = all
        .iter()
        .filter(|s| s.0 == SEQ_AGGRO)
        .map(|s| s.2)
        .collect();
    assert_eq!(targets, vec![100, 101, 102, 103]);
    for n in 1..=3usize {
        assert_eq!(ems_color(10, &vec![10; n]), Some(EmsColor::Grey));
    }
    assert_eq!(ems_color(10, &[10; 4]), Some(EmsColor::Blue));
    assert_eq!(state(&mgr).unwrap().color, Some(EmsColor::Blue));
}

#[tokio::test]
async fn deescalation_pairs_every_aggro() {
    let mut mgr = make_mgr(&[100, 101, 102]);
    let (tx, mut rx) = mpsc::channel(256);
    for n in [100, 101, 102] {
        let _ = enter_player_combat(&mut mgr, 1, n);
    }
    let mut all = tick(&mut mgr, &mut rx, &tx).await;
    let _ = drain_npc_from_player_combat(&mut mgr, 100);
    mgr.get_entity_mut(101).unwrap().state_field |= BSF_DEAD;
    let _ = clear_dead_npc_from_all_player_threat(&mut mgr, 101);
    all.extend(tick(&mut mgr, &mut rx, &tx).await);
    assert!(all.contains(&(SEQ_LEASH, 1, 100)));
    assert!(all.contains(&(SEQ_DEATH, 1, 101)));
    assert_eq!(count(&all, SEQ_LEASH), 1);
    assert_eq!(count(&all, SEQ_DEATH), 1);
    assert_eq!(
        count(&all, SEQ_AGGRO),
        count(&all, SEQ_LEASH) + count(&all, SEQ_DEATH) + state(&mgr).unwrap().engaged.len()
    );
}

#[tokio::test]
async fn combat_end_waits_for_grace_then_leaves_once() {
    let mut mgr = make_mgr(&[100]);
    let (tx, mut rx) = mpsc::channel(256);
    let _ = enter_player_combat(&mut mgr, 1, 100);
    tick(&mut mgr, &mut rx, &tx).await;
    let _ = drain_npc_from_player_combat(&mut mgr, 100);
    let t1 = tick(&mut mgr, &mut rx, &tx).await;
    assert_eq!(t1, vec![(SEQ_LEASH, 1, 100)]);
    assert!(tick(&mut mgr, &mut rx, &tx).await.is_empty());
    expire_grace(&mut mgr);
    assert_eq!(tick(&mut mgr, &mut rx, &tx).await, vec![(SEQ_STATE, 1, 1)]);
    assert!(tick(&mut mgr, &mut rx, &tx).await.is_empty());
}

#[tokio::test]
async fn player_death_leashes_all_then_leaves_at_once() {
    let mut mgr = make_mgr(&[100, 101]);
    let (tx, mut rx) = mpsc::channel(256);
    for n in [100, 101] {
        let _ = enter_player_combat(&mut mgr, 1, n);
    }
    tick(&mut mgr, &mut rx, &tx).await;
    mgr.get_entity_mut(1).unwrap().state_field |= crate::cell::combat::PLAYER_STATE_DEAD;
    let sent = tick(&mut mgr, &mut rx, &tx).await;
    assert_eq!(
        sent,
        vec![(SEQ_LEASH, 1, 100), (SEQ_LEASH, 1, 101), (SEQ_STATE, 1, 1)]
    );
    let s = state(&mgr).unwrap();
    assert!(!s.playing && s.engaged.is_empty());
}

#[tokio::test]
async fn dead_player_with_lingering_threat_sends_nothing_after_reset() {
    let mut mgr = make_mgr(&[100, 101]);
    let (tx, mut rx) = mpsc::channel(256);
    for n in [100, 101] {
        let _ = enter_player_combat(&mut mgr, 1, n);
    }
    tick(&mut mgr, &mut rx, &tx).await;
    mgr.get_entity_mut(1).unwrap().state_field |= crate::cell::combat::PLAYER_STATE_DEAD;
    let sent = tick(&mut mgr, &mut rx, &tx).await;
    assert_eq!(
        sent,
        vec![(SEQ_LEASH, 1, 100), (SEQ_LEASH, 1, 101), (SEQ_STATE, 1, 1)]
    );
    // threatened_mobs still lists the NPCs: no Enter/Aggro while dead.
    for _ in 0..3 {
        assert!(tick(&mut mgr, &mut rx, &tx).await.is_empty());
        assert!(state(&mgr).unwrap().engaged.is_empty());
    }
}

#[tokio::test]
async fn npc_death_sends_death_not_leash() {
    let mut mgr = make_mgr(&[100]);
    let (tx, mut rx) = mpsc::channel(256);
    let _ = enter_player_combat(&mut mgr, 1, 100);
    tick(&mut mgr, &mut rx, &tx).await;
    mgr.get_entity_mut(100).unwrap().state_field |= BSF_DEAD;
    let _ = clear_dead_npc_from_all_player_threat(&mut mgr, 100);
    let sent = tick(&mut mgr, &mut rx, &tx).await;
    assert_eq!(sent, vec![(SEQ_DEATH, 1, 100)]);
}

#[tokio::test]
async fn leash_sends_leash_not_death() {
    let mut mgr = make_mgr(&[100]);
    let (tx, mut rx) = mpsc::channel(256);
    let _ = enter_player_combat(&mut mgr, 1, 100);
    tick(&mut mgr, &mut rx, &tx).await;
    let _ = drain_npc_from_player_combat(&mut mgr, 100);
    assert_eq!(
        tick(&mut mgr, &mut rx, &tx).await,
        vec![(SEQ_LEASH, 1, 100)]
    );
}

#[tokio::test]
async fn reset_and_reaggro_pairs_in_order() {
    let mut mgr = make_mgr(&[100]);
    let (tx, mut rx) = mpsc::channel(256);
    let _ = enter_player_combat(&mut mgr, 1, 100);
    tick(&mut mgr, &mut rx, &tx).await;
    let _ = drain_npc_from_player_combat(&mut mgr, 100);
    let mut sent = tick(&mut mgr, &mut rx, &tx).await;
    let _ = enter_player_combat(&mut mgr, 1, 100);
    sent.extend(tick(&mut mgr, &mut rx, &tx).await);
    assert_eq!(sent, vec![(SEQ_LEASH, 1, 100), (SEQ_AGGRO, 1, 100)]);
}

#[tokio::test]
async fn zone_transition_destroyed_player_sends_nothing_and_restarts_fresh() {
    let mut mgr = make_mgr(&[100]);
    let (tx, mut rx) = mpsc::channel(256);
    let _ = enter_player_combat(&mut mgr, 1, 100);
    tick(&mut mgr, &mut rx, &tx).await;
    mgr.destroy_entity(1);
    assert!(tick(&mut mgr, &mut rx, &tx).await.is_empty());
    add_player(&mut mgr, 1);
    let _ = enter_player_combat(&mut mgr, 1, 100);
    assert_eq!(
        tick(&mut mgr, &mut rx, &tx).await,
        vec![(SEQ_STATE, 1, 1), (SEQ_AGGRO, 1, 100)]
    );
}

#[tokio::test]
async fn several_opponents_same_tick_one_enter_ordered_aggros() {
    let mut mgr = make_mgr(&[100, 101, 102]);
    let (tx, mut rx) = mpsc::channel(256);
    for n in [102, 100, 101] {
        let _ = enter_player_combat(&mut mgr, 1, n);
    }
    assert_eq!(
        tick(&mut mgr, &mut rx, &tx).await,
        vec![
            (SEQ_STATE, 1, 1),
            (SEQ_AGGRO, 1, 100),
            (SEQ_AGGRO, 1, 101),
            (SEQ_AGGRO, 1, 102)
        ]
    );
}

#[tokio::test]
async fn never_restarts_per_attack_target_switch_or_tick() {
    let mut mgr = make_mgr(&[100, 101]);
    let (tx, mut rx) = mpsc::channel(256);
    let _ = enter_player_combat(&mut mgr, 1, 100);
    let _ = enter_player_combat(&mut mgr, 1, 101);
    let opening = tick(&mut mgr, &mut rx, &tx).await;
    assert_eq!(opening.len(), 3);
    for i in 0..10 {
        if i < 5 {
            let _ = generate_threat(&mut mgr, 1, 100, 50.0, AggroCause::Damage);
        }
        mgr.get_entity_mut(1).unwrap().current_target_id = Some(if i % 2 == 0 { 100 } else { 101 });
        assert!(tick(&mut mgr, &mut rx, &tx).await.is_empty(), "tick {i}");
    }
}

#[tokio::test]
async fn disabled_sends_nothing_and_stores_nothing() {
    let mut mgr = make_mgr(&[100]);
    let (tx, mut rx) = mpsc::channel(256);
    let _ = enter_player_combat(&mut mgr, 1, 100);
    engage_music_tick(&tx, &mut mgr, false).await;
    assert!(drain(&mut rx).is_empty());
    assert!(state(&mgr).is_none());
}

#[tokio::test]
async fn duel_opponent_is_not_an_enemy() {
    let mut mgr = make_mgr(&[]);
    add_player(&mut mgr, 2);
    let (tx, mut rx) = mpsc::channel(256);
    mgr.get_entity_mut(1).unwrap().threatened_mobs.insert(2);
    let sent = tick(&mut mgr, &mut rx, &tx).await;
    assert_eq!(count(&sent, SEQ_AGGRO), 0);
}

#[test]
fn parse_enabled_and_ems_color_thresholds() {
    for v in [None, Some(""), Some("0"), Some("no")] {
        assert!(!parse_enabled(v), "{v:?}");
    }
    for v in ["1", "TRUE", " yes "] {
        assert!(parse_enabled(Some(v)), "{v:?}");
    }
    assert_eq!(ems_color(10, &[]), None);
    assert_eq!(ems_color(10, &[10]), Some(EmsColor::Grey));
    assert_eq!(ems_color(10, &[13]), Some(EmsColor::Blue));
    assert_eq!(ems_color(10, &[17]), Some(EmsColor::Yellow));
    assert_eq!(ems_color(10, &[20]), Some(EmsColor::Red));
    assert_eq!(ems_color(10, &[10; 4]), Some(EmsColor::Blue));
}

#[tokio::test]
async fn missing_sequence_row_sends_nothing() {
    let mut mgr = make_mgr(&[100]);
    mgr.sequence_map.remove(&(EMS_EVENT_SET, EMS_ENEMY_AGGRO));
    let (tx, mut rx) = mpsc::channel(256);
    let _ = enter_player_combat(&mut mgr, 1, 100);
    assert_eq!(tick(&mut mgr, &mut rx, &tx).await, vec![(SEQ_STATE, 1, 1)]);
    assert!(state(&mgr).unwrap().engaged.contains(&100));
}
