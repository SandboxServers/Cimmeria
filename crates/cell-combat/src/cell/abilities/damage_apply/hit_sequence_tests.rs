//! D-NY1 guards for the target hit sequence (`hit_sequence`): the C7 result
//! code table, the effect planning, and the `onSequence` a hit sends its
//! target. The fixture is Pistol Shot (592, effect 654) with an event set of
//! its own, so the sequence ids are sentinels (`0x7000_0000` block).

use super::super::use_ability::ability_sequence_args;
use super::hit_sequence::{
    plan_effect_sequences, send_target_hit_sequences, target_hit_event, EffectSequence,
};
use super::tests::{drain, make_ability, make_mgr_player_vs_npc};
use super::*;
use crate::test_support::LogCapture;
use cimmeria_entity::abilities::{
    EffectDef, RC_CRITICAL, RC_DOUBLE_CRITICAL, RC_GLANCING, RC_HIT, RC_MISS, RC_NONE,
};
use cimmeria_entity::stats::FOCUS;
use tracing::Level;

const PLAYER: u32 = 1;
const NPC: u32 = 2;
const PISTOL_SHOT: i32 = 592;
const PISTOL_SHOT_EFFECT: i32 = 654;
/// An effect with no event set (its `event_set_id` stays `None`).
const PLAIN_EFFECT: i32 = 655;
/// A second effect on the same event set as Pistol Shot's.
const SHARED_EFFECT: i32 = 656;
const SET: i32 = 0x7000_C0DE;
const SEQ_HIT: i32 = 0x7000_0102;
const SEQ_CRIT: i32 = 0x7000_0103;
const SEQ_MISS: i32 = 0x7000_0106;

/// Pistol Shot with its effect on the sentinel event set, and the set's rows
/// for the hit (2002), the critical (2003) and the miss (2006).
fn sequenced_mgr() -> SpaceManager {
    let mut mgr = make_mgr_player_vs_npc();
    let ability = make_ability(PISTOL_SHOT, vec![PISTOL_SHOT_EFFECT]);
    mgr.ability_defs.insert(PISTOL_SHOT, ability);
    mgr.effect_defs.insert(
        PISTOL_SHOT_EFFECT,
        EffectDef {
            effect_id: PISTOL_SHOT_EFFECT,
            script_name: Some("RangedPhysicalDamage".into()),
            event_set_id: Some(SET),
            params: [("HealthDamage", 15), ("FocusDamage", 150)]
                .into_iter()
                .map(|(k, v)| (k.to_string(), v.to_string()))
                .collect(),
            ..Default::default()
        },
    );
    for (event, seq) in [(2002, SEQ_HIT), (2003, SEQ_CRIT), (2006, SEQ_MISS)] {
        mgr.sequence_map.insert((SET, event), seq);
    }
    let npc = mgr.get_entity_mut(NPC).unwrap();
    for (stat, cur) in [(HEALTH, 1000), (FOCUS, 0)] {
        let s = npc.stats.get_mut(stat).unwrap();
        s.update(0, cur, 1000);
        s.clear_dirty();
    }
    mgr
}

/// Runs one Pistol Shot on a fresh fixture with roll `seq` through the real
/// apply path, and returns what it sent.
async fn pistol_shot_msgs(seq: u32) -> Vec<CellToBaseMsg> {
    let mut mgr = sequenced_mgr();
    let ability = mgr.ability_defs.get(&PISTOL_SHOT).cloned();
    let (tx, mut rx) = mpsc::channel(256);
    let outer = mgr.enter_cast_scope(Some(seq as i32));
    apply_damage_to_target(
        PLAYER,
        NPC,
        PISTOL_SHOT,
        &ability,
        seq,
        false,
        &tx,
        &mut mgr,
    )
    .await;
    mgr.exit_cast_scope(outer);
    drain(&mut rx)
}

/// Whether an `onSequence` with exactly these args was sent. An NPC target's
/// sequence reaches its witnesses as `WitnessEntityMethod` (the fan-out in
/// `messaging::deliver`), a player's own as `EntityMethodCall`: both count.
fn sent_with_args(msgs: &[CellToBaseMsg], args: &[u8]) -> bool {
    msgs.iter().any(|m| match m {
        CellToBaseMsg::EntityMethodCall {
            method_index,
            args: a,
            ..
        }
        | CellToBaseMsg::WitnessEntityMethod {
            method_index,
            args: a,
            ..
        } => *method_index == crate::mercury::method_idx::ON_SEQUENCE && a.as_slice() == args,
        _ => false,
    })
}

/// **Guard (C7).** Every row of the result table: the four hit codes map to
/// 2002, 2003, 2004, 2005 and the miss to 2006; `RC_NONE` plays nothing.
#[test]
fn target_hit_event_follows_the_result_code_table() {
    for (code, event) in [
        (RC_NONE, None),
        (RC_HIT, Some(2002)),
        (RC_CRITICAL, Some(2003)),
        (RC_DOUBLE_CRITICAL, Some(2004)),
        (RC_GLANCING, Some(2005)),
        (RC_MISS, Some(2006)),
    ] {
        assert_eq!(target_hit_event(code), event, "result code {code}");
    }
}

/// **Guard.** An effect with no event set plays nothing, so only the effect
/// with a set gives a row. Reverting to "any effect" gives two rows.
#[test]
fn plan_uses_the_effect_event_set_and_skips_effects_without_one() {
    let mut mgr = sequenced_mgr();
    mgr.effect_defs.insert(
        PLAIN_EFFECT,
        EffectDef {
            effect_id: PLAIN_EFFECT,
            ..Default::default()
        },
    );
    let rows = plan_effect_sequences(&mgr, &[PISTOL_SHOT_EFFECT, PLAIN_EFFECT], 2002);
    assert_eq!(
        rows,
        vec![EffectSequence {
            effect_id: PISTOL_SHOT_EFFECT,
            event_set_id: SET,
            event_id: 2002,
            sequence_id: SEQ_HIT,
        }]
    );
}

/// **Guard.** Two effects on one event set that share a sequence play it
/// once. Reverting the dedup gives two rows.
#[test]
fn plan_sends_a_shared_sequence_once() {
    let mut mgr = sequenced_mgr();
    mgr.effect_defs.insert(
        SHARED_EFFECT,
        EffectDef {
            effect_id: SHARED_EFFECT,
            event_set_id: Some(SET),
            ..Default::default()
        },
    );
    let rows = plan_effect_sequences(&mgr, &[PISTOL_SHOT_EFFECT, SHARED_EFFECT], 2002);
    assert_eq!(rows.len(), 1, "{rows:?}");
    assert_eq!(rows[0].sequence_id, SEQ_HIT);
}

/// **Guard (D-NY1).** A hit sends the effect's `Effect_Hit_Normal` (2002)
/// `onSequence` to the target's audience, from the attacker, with the args
/// the legacy `playSequence` packs. Revert proof: removing the call in
/// `hit_wire` leaves no such message.
#[tokio::test]
async fn a_hit_sends_the_hit_sequence_to_the_target_audience() {
    let want = ability_sequence_args(SEQ_HIT, PLAYER, NPC as i32, 0);
    // The roll decides the result code, so the first roll that lands a hit
    // (2002 sent) is the one checked: it must not also send the miss.
    for seq in 1..400 {
        let msgs = pistol_shot_msgs(seq).await;
        if sent_with_args(&msgs, &want) {
            assert!(
                !sent_with_args(
                    &msgs,
                    &ability_sequence_args(SEQ_MISS, PLAYER, NPC as i32, 0)
                ),
                "a hit sends no miss sequence"
            );
            return;
        }
    }
    panic!("no roll in 1..400 sent the 2002 onSequence to the target");
}

/// **Guard (D-NY1).** A miss sends the `Effect_Hit_Miss` (2006) sequence, not
/// the hit one. Revert proof as above.
#[tokio::test]
async fn a_miss_sends_the_miss_sequence() {
    let want = ability_sequence_args(SEQ_MISS, PLAYER, NPC as i32, 0);
    for seq in 1..400 {
        let msgs = pistol_shot_msgs(seq).await;
        if sent_with_args(&msgs, &want) {
            assert!(
                !sent_with_args(
                    &msgs,
                    &ability_sequence_args(SEQ_HIT, PLAYER, NPC as i32, 0)
                ),
                "a miss sends no hit sequence"
            );
            return;
        }
    }
    panic!("no roll in 1..400 sent the 2006 onSequence to the target");
}

/// The `abilities.sequence` rows of one outcome from a capture.
fn outcome_rows(
    logs: &crate::test_support::LogCaptureGuard,
    outcome: &str,
) -> Vec<crate::test_support::Captured> {
    logs.all()
        .into_iter()
        .filter(|c| c.target == "abilities.sequence" && c.has_field("outcome", outcome))
        .collect()
}

/// **Guard (NY-53h).** A hit whose effect has no event set plans nothing and
/// writes one `no_hit_sequence` row at DEBUG. Revert proof: removing the
/// `no_hit_sequence` row fails this test and the next one.
#[tokio::test]
async fn a_hit_with_no_event_set_logs_no_hit_sequence() {
    let mut mgr = sequenced_mgr();
    mgr.effect_defs.insert(
        PLAIN_EFFECT,
        EffectDef {
            effect_id: PLAIN_EFFECT,
            ..Default::default()
        },
    );
    let (tx, mut rx) = mpsc::channel(64);
    let logs = LogCapture::install();
    send_target_hit_sequences(PLAYER, NPC, PISTOL_SHOT, &[PLAIN_EFFECT], RC_HIT, &tx, &mgr).await;
    let rows = outcome_rows(&logs, "no_hit_sequence");
    assert_eq!(rows.len(), 1, "{rows:?}");
    let r = &rows[0];
    assert_eq!(r.level, Level::DEBUG);
    for (k, v) in [
        ("event", "effect_hit"),
        ("ability_id", "592"),
        ("event_id", "2002"),
        ("effect_count", "1"),
        ("effects_with_set", "0"),
    ] {
        assert!(r.has_field(k, v), "{k}={v} missing from {r:?}");
    }
    assert!(drain(&mut rx).is_empty());
}

/// **Guard (NY-53h).** A glance with no `Effect_Hit_Glancing` row logs the
/// per-effect `no_sequence_for_event` and one `no_hit_sequence` with
/// `effects_with_set = 1`. Revert proof: as above.
#[tokio::test]
async fn a_glance_with_no_set_row_logs_both_rows() {
    let mgr = sequenced_mgr();
    let (tx, _rx) = mpsc::channel(64);
    let logs = LogCapture::install();
    send_target_hit_sequences(
        PLAYER,
        NPC,
        PISTOL_SHOT,
        &[PISTOL_SHOT_EFFECT],
        RC_GLANCING,
        &tx,
        &mgr,
    )
    .await;
    assert_eq!(outcome_rows(&logs, "no_sequence_for_event").len(), 1);
    let rows = outcome_rows(&logs, "no_hit_sequence");
    assert_eq!(rows.len(), 1, "{rows:?}");
    assert!(rows[0].has_field("event_id", "2005"), "{rows:?}");
    assert!(rows[0].has_field("effects_with_set", "1"), "{rows:?}");
}

/// **Guard (NY-53h).** A result code with no `Effect_Hit_*` event writes
/// `no_event_for_result_code` and no `no_hit_sequence`. Revert proof: removing
/// the `no_event_for_result_code` row fails this test.
#[tokio::test]
async fn a_result_code_with_no_event_logs_no_event_for_result_code() {
    let mgr = sequenced_mgr();
    let (tx, _rx) = mpsc::channel(64);
    let logs = LogCapture::install();
    send_target_hit_sequences(
        PLAYER,
        NPC,
        PISTOL_SHOT,
        &[PISTOL_SHOT_EFFECT],
        RC_NONE,
        &tx,
        &mgr,
    )
    .await;
    let rows = outcome_rows(&logs, "no_event_for_result_code");
    assert_eq!(rows.len(), 1, "{rows:?}");
    assert!(rows[0].has_field("result_code", "0"), "{rows:?}");
    assert!(rows[0].has_field("ability_id", "592"), "{rows:?}");
    assert!(outcome_rows(&logs, "no_hit_sequence").is_empty());
}

/// **Guard (NY-53h).** A hit that sends its sequence writes neither empty-plan
/// row. Revert proof: writing `no_hit_sequence` unconditionally fails this test.
#[tokio::test]
async fn a_hit_that_sends_writes_no_empty_row() {
    let mgr = sequenced_mgr();
    let (tx, mut rx) = mpsc::channel(64);
    let logs = LogCapture::install();
    send_target_hit_sequences(
        PLAYER,
        NPC,
        PISTOL_SHOT,
        &[PISTOL_SHOT_EFFECT],
        RC_HIT,
        &tx,
        &mgr,
    )
    .await;
    assert!(sent_with_args(
        &drain(&mut rx),
        &ability_sequence_args(SEQ_HIT, PLAYER, NPC as i32, 0)
    ));
    assert!(outcome_rows(&logs, "no_hit_sequence").is_empty());
    assert!(outcome_rows(&logs, "no_event_for_result_code").is_empty());
}
