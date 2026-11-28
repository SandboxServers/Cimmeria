//! D-NY1 guards for the target hit sequence (`hit_sequence`): the C7 result
//! code table, the effect planning, and the `onSequence` a hit sends its
//! target. The fixture is Pistol Shot (592, effect 654) with an event set of
//! its own, so the sequence ids are sentinels (`0x7000_0000` block).

use super::super::rng::pseudo_random_seed;
use super::super::use_ability::ability_sequence_args;
use super::hit_sequence::{plan_effect_sequences, target_hit_event, EffectSequence};
use super::tests::{drain, make_ability, make_mgr_player_vs_npc};
use super::*;
use cimmeria_entity::abilities::{
    EffectDef, RC_CRITICAL, RC_DOUBLE_CRITICAL, RC_GLANCING, RC_HIT, RC_MISS, RC_NONE,
};
use cimmeria_entity::stats::FOCUS;

const PLAYER: u32 = 1;
const NPC: u32 = 2;
const PISTOL_SHOT: i32 = 592;
const PISTOL_SHOT_EFFECT: i32 = 654;
/// An effect with no event set (its `event_set_id` stays `None`).
const PLAIN_EFFECT: i32 = 655;
/// A second effect on the same event set as Pistol Shot's.
const SHARED_EFFECT: i32 = 656;
const SET: i32 = 0x7000_0001;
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

/// The first `effect_seq` whose roll on Pistol Shot against the NPC is `want`
/// (the roll `seq_rolling` uses, for the exact result code).
fn seq_with_result(mgr: &SpaceManager, want: u8) -> u32 {
    let qr = combat::calculate_qr(
        &mgr.get_entity(PLAYER).unwrap().stats,
        &mgr.get_entity(NPC).unwrap().stats,
        false,
    );
    (1..10_000)
        .find(|&seq| {
            let seed = pseudo_random_seed(PLAYER, PISTOL_SHOT, seq);
            combat::calculate_result(qr, seed).result_code == want
        })
        .expect("a seed in range rolls the wanted result")
}

/// Whether an `onSequence` with exactly these args was sent.
fn sent_with_args(msgs: &[CellToBaseMsg], args: &[u8]) -> bool {
    msgs.iter().any(|m| {
        matches!(
            m,
            CellToBaseMsg::EntityMethodCall { method_index, args: a, .. }
                if *method_index == crate::mercury::method_idx::ON_SEQUENCE
                    && a.as_slice() == args
        )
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
    let mut mgr = sequenced_mgr();
    let ability = mgr.ability_defs.get(&PISTOL_SHOT).cloned();
    let seq = seq_with_result(&mgr, RC_HIT);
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
    let msgs = drain(&mut rx);

    let want = ability_sequence_args(SEQ_HIT, PLAYER, NPC as i32, 0);
    assert!(sent_with_args(&msgs, &want), "no 2002 onSequence sent");
    assert!(
        !sent_with_args(
            &msgs,
            &ability_sequence_args(SEQ_MISS, PLAYER, NPC as i32, 0)
        ),
        "a hit sends no miss sequence"
    );
}

/// **Guard (D-NY1).** A miss sends the `Effect_Hit_Miss` (2006) sequence, not
/// the hit one. Revert proof as above.
#[tokio::test]
async fn a_miss_sends_the_miss_sequence() {
    let mut mgr = sequenced_mgr();
    let ability = mgr.ability_defs.get(&PISTOL_SHOT).cloned();
    let seq = seq_with_result(&mgr, RC_MISS);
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
    let msgs = drain(&mut rx);

    let want = ability_sequence_args(SEQ_MISS, PLAYER, NPC as i32, 0);
    assert!(sent_with_args(&msgs, &want), "no 2006 onSequence sent");
    assert!(
        !sent_with_args(
            &msgs,
            &ability_sequence_args(SEQ_HIT, PLAYER, NPC as i32, 0)
        ),
        "a miss sends no hit sequence"
    );
}
