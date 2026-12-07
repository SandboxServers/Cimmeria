//! The aggro cue lifecycle on the four Human and Jaffa bodies (NM-S04a,
//! D-NM61, server half). Live-DB: the template, its aggro row
//! (`resources.npc_aggro_presentation`, set 792 / event 1001) and its cooked
//! sequence come from the seeds, through the production loaders.
//!
//! The bodies: Human male 15, Human female 170, Jaffa male 35 and Jaffa female
//! 112. Each has a row in `db/resources/Entities/Seed/npc_aggro_presentation.sql`,
//! and `setup` asserts the loaded row before any lifecycle step runs.
//!
//! The cue is a server send (`send_aggro_presentation`), called from
//! `sync_combat_stance` when the stance edge announces "in combat". The leash
//! step ends combat the way `combat_stance.rs`'s tests do (threat cleared and
//! the NPC forced to Submit), not through the leash detector. TEST ONLY / NOT
//! TESTED LIVE: this checks the server's send, not what the client plays.

use super::super::live_db::{fight_space, spawn};
use crate::cell::combat::BSF_DEAD;
use crate::cell::messages::CellToBaseMsg;
use crate::cell::service::npc_ai::{force_ai_state, npc_ai_tick, NpcAggroPresentation};
use crate::cell::service::ticks::npc_respawn_tick;
use crate::cell::spawner::load_event_set_sequences;
use crate::cell::spawner::{load_npc_aggro_presentation, load_spawn_templates};
use crate::mercury::method_idx::ON_SEQUENCE;
use cimmeria_entity::cell_entity::AiState;
use tokio::sync::mpsc;

const NPC: u32 = 340_170;
const PLAYER: u32 = 1;
const AGGRO_SET: i32 = 792;
const AGGRO_EVENT: i32 = 1001;

/// A NPC of `template` five units from the watching player, who is its target
/// and its only witness, set Fighting here so the first tick is the combat
/// entry (the aggro scan is not run first). Returns the manager and the cooked
/// sequence id of the aggro pair.
async fn setup(
    pool: &sqlx::PgPool,
    template: i32,
) -> (crate::cell::space_manager::SpaceManager, i32) {
    let templates = load_spawn_templates(pool).await.expect("templates load");
    let mut mgr = fight_space(pool, [0.0; 3]).await;
    spawn(&mut mgr, &templates, NPC, template, 5.0, 0.0);

    let aggro = load_npc_aggro_presentation(pool)
        .await
        .expect("npc_aggro_presentation load");
    assert_eq!(
        aggro.get(&template),
        Some(&(AGGRO_SET, AGGRO_EVENT)),
        "template {template} carries the set 792 / event 1001 aggro row"
    );
    mgr.sequence_map = load_event_set_sequences(pool)
        .await
        .expect("sequence map load");
    let seq = *mgr
        .sequence_map
        .get(&(AGGRO_SET, AGGRO_EVENT))
        .expect("set 792 / event 1001 has a cooked sequence");
    mgr.resources.insert(NpcAggroPresentation(aggro));

    let npc = mgr.get_entity_mut(NPC).expect("the NPC spawned");
    npc.threat_list.insert(PLAYER, 10.0);
    force_ai_state(npc, AiState::Fighting);
    mgr.connect_entity(PLAYER);
    let _ = mgr.compute_aoi_changes();
    assert_eq!(mgr.get_witnesses_of(NPC), vec![PLAYER]);
    (mgr, seq)
}

/// One AI tick; every message it sent, in order.
async fn tick(
    mgr: &mut crate::cell::space_manager::SpaceManager,
) -> Vec<crate::cell::messages::CellToBaseMsg> {
    let (tx, mut rx) = mpsc::channel(512);
    let events =
        crate::cell::content::EngineEvents(&cimmeria_content_engine::chain::ChainEngine::new());
    npc_ai_tick(&tx, mgr, &events).await;
    let mut msgs = Vec::new();
    while let Ok(m) = rx.try_recv() {
        msgs.push(m);
    }
    msgs
}

/// How many aggro cues reached the player: `onSequence` from the NPC whose
/// first four bytes are the cooked sequence id.
fn cue_count(msgs: &[crate::cell::messages::CellToBaseMsg], seq: i32) -> usize {
    msgs.iter()
        .filter(|m| {
            matches!(
                m,
                crate::cell::messages::CellToBaseMsg::WitnessEntityMethod {
                    entity_id: NPC,
                    method_index,
                    args,
                    ..
                } if *method_index == ON_SEQUENCE && args.starts_with(&seq.to_le_bytes())
            )
        })
        .count()
}

/// Kill the NPC through the production death path, with no XP grant. Returns
/// every message the kill sent.
async fn kill(mgr: &mut crate::cell::space_manager::SpaceManager) -> Vec<CellToBaseMsg> {
    let (tx, mut rx) = mpsc::channel(512);
    let killed =
        crate::cell::abilities::kill_npc_out_of_band(NPC, PLAYER, true, false, &tx, mgr).await;
    assert!(killed, "the NPC dies");
    let mut msgs = Vec::new();
    while let Ok(m) = rx.try_recv() {
        msgs.push(m);
    }
    msgs
}

/// Three ticks on one combat entry send exactly one cue in total. Revert
/// proof: with `announce` as `fighting || told_in_combat` (no once-per-entry
/// guard) the cue goes out on every tick; the run that proved it counted 6,
/// so this fails.
async fn entry_sends_one_cue(pool: &sqlx::PgPool, template: i32) {
    let (mut mgr, seq) = setup(pool, template).await;
    let mut total = 0;
    for _ in 0..3 {
        total += cue_count(&tick(&mut mgr).await, seq);
    }
    assert_eq!(total, 1, "template {template}: one cue per combat entry");
}

/// After the entry cue, ten more Fighting ticks send no cue. Revert proof:
/// without the once-per-entry guard each of the ten ticks sends one, so this
/// fails with a count of 10.
async fn not_resent_while_fighting(pool: &sqlx::PgPool, template: i32) {
    let (mut mgr, seq) = setup(pool, template).await;
    assert_eq!(cue_count(&tick(&mut mgr).await, seq), 1);
    let mut later = 0;
    for _ in 0..10 {
        later += cue_count(&tick(&mut mgr).await, seq);
    }
    assert_eq!(later, 0, "template {template}: no cue while fighting");
}

/// Leaving combat and re-entering it sends the cue once more, and only once.
/// Revert proof: with `announce` as `!told_in_combat` only (no `!bit_was_set`
/// clause) and the clear branch removed, the re-entry sends 0 cues, so the
/// count is not 1. Limit: this does not drive the leash detector (see the
/// module header); it covers the stance edge only.
async fn leash_then_reengage_sends_once_more(pool: &sqlx::PgPool, template: i32) {
    let (mut mgr, seq) = setup(pool, template).await;
    assert_eq!(cue_count(&tick(&mut mgr).await, seq), 1);

    let npc = mgr.get_entity_mut(NPC).expect("the NPC");
    npc.threat_list.clear();
    force_ai_state(npc, AiState::Submit);
    let left = tick(&mut mgr).await;
    assert_eq!(
        cue_count(&left, seq),
        0,
        "template {template}: no cue as combat ends"
    );

    let npc = mgr.get_entity_mut(NPC).expect("the NPC");
    npc.threat_list.insert(PLAYER, 10.0);
    force_ai_state(npc, AiState::Fighting);
    let again = cue_count(&tick(&mut mgr).await, seq) + cue_count(&tick(&mut mgr).await, seq);
    assert_eq!(again, 1, "template {template}: one cue on re-engage");
}

/// A dead NPC sends no cue on the kill or the two ticks after it. Not run as a
/// revert: nothing here shows the dead-state skip is what keeps it silent. The
/// forced-Fighting corpse is a separate ignored finding, see
/// `corpse_forced_to_fighting_sends_none`.
async fn death_sends_none_after(pool: &sqlx::PgPool, template: i32) {
    let (mut mgr, seq) = setup(pool, template).await;
    assert_eq!(cue_count(&tick(&mut mgr).await, seq), 1);

    let kill_msgs = kill(&mut mgr).await;
    assert_eq!(
        cue_count(&kill_msgs, seq),
        0,
        "template {template}: the kill sends no cue: {kill_msgs:#?}"
    );
    assert_ne!(
        mgr.get_entity(NPC).expect("the NPC").state_field & BSF_DEAD,
        0,
        "template {template}: the NPC is dead"
    );

    let mut after = 0;
    for _ in 0..2 {
        after += cue_count(&tick(&mut mgr).await, seq);
    }
    assert_eq!(after, 0, "template {template}: no cue after death");
}

/// A corpse forced back to Fighting with a threat on it. Expected to send no
/// cue, but it does: `kill_npc_out_of_band` leaves HEALTH at a positive value
/// (250 on template 15), so `npc_is_incapacitated` does not skip it, and only
/// the `AiState::Dead` skip would. Ignored as a finding (NM-S04a review 1 N1);
/// production code is unchanged.
///
/// Reachable in production in two steps: an out-of-band kill (GM `.kill`, or a
/// DoT pulse) leaves HEALTH positive, then a GM `.debug_follow` or patrol
/// command, or a content `SetNpcAiState` or follow-target action, moves the
/// corpse out of `AiState::Dead` (`set_ai_state_on` has no dead check). After
/// that, auto-aggro or the threat-add preempt takes it to Fighting. This test
/// forces the Fighting state directly to stand in for that sequence. The gap
/// is tracked by follow-up packet NM-S04b (`npc_is_incapacitated` skipping
/// `BSF_DEAD` NPCs), which removes the `#[ignore]`. ARCHITECT RULING NM-S04a-R1.
async fn corpse_forced_to_fighting_sends_none(pool: &sqlx::PgPool, template: i32) {
    let (mut mgr, seq) = setup(pool, template).await;
    assert_eq!(cue_count(&tick(&mut mgr).await, seq), 1);
    kill(&mut mgr).await;

    let npc = mgr.get_entity_mut(NPC).expect("the NPC");
    npc.threat_list.insert(PLAYER, 10.0);
    force_ai_state(npc, AiState::Fighting);
    let mut after = 0;
    for _ in 0..2 {
        after += cue_count(&tick(&mut mgr).await, seq);
    }
    assert_eq!(after, 0, "template {template}: no cue from a corpse");
}

/// After respawn the NPC re-enters combat and the cue is sent once. Not a revert
/// proof for the `|| !bit_was_set` clause: with that clause removed this still
/// passes, because the death-side clear already reset the stance flag (checked,
/// NM-S04a review 1 N2). It guards the respawn re-entry count only.
async fn respawn_then_aggro_sends_once(pool: &sqlx::PgPool, template: i32) {
    let (mut mgr, seq) = setup(pool, template).await;
    assert_eq!(cue_count(&tick(&mut mgr).await, seq), 1);

    let _ = kill(&mut mgr).await;
    let npc = mgr.get_entity_mut(NPC).expect("the NPC");
    npc.respawn_secs = Some(30);
    npc.respawn_at = Some(std::time::Instant::now() - std::time::Duration::from_secs(1));
    let (tx, mut rx) = mpsc::channel(512);
    npc_respawn_tick(&tx, &mut mgr).await;
    while rx.try_recv().is_ok() {}
    assert_eq!(
        mgr.get_entity(NPC).expect("the NPC").state_field & BSF_DEAD,
        0,
        "template {template}: the NPC respawned"
    );

    let npc = mgr.get_entity_mut(NPC).expect("the NPC");
    npc.threat_list.insert(PLAYER, 10.0);
    let mut total = 0;
    for _ in 0..3 {
        total += cue_count(&tick(&mut mgr).await, seq);
    }
    assert_eq!(total, 1, "template {template}: one cue after respawn");
}

/// One body's five lifecycle tests, each gated on the seeded database.
macro_rules! body_suite {
    ($module:ident, $template:expr) => {
        mod $module {
            use super::*;
            use crate::test_support::require_db_or_skip;

            /// Exactly one cue per combat entry. Revert proof: see
            /// `entry_sends_one_cue`.
            #[tokio::test]
            async fn live_db_aggro_cue_once_on_combat_entry() {
                let pool = require_db_or_skip!();
                entry_sends_one_cue(&pool, $template).await;
            }

            /// No cue while the NPC keeps fighting. Revert proof: see
            /// `not_resent_while_fighting`.
            #[tokio::test]
            async fn live_db_aggro_cue_not_resent_while_fighting() {
                let pool = require_db_or_skip!();
                not_resent_while_fighting(&pool, $template).await;
            }

            /// Leash, then re-engage: one more cue. Revert proof: see
            /// `leash_then_reengage_sends_once_more`.
            #[tokio::test]
            async fn live_db_aggro_cue_leash_then_reengage_sends_once_more() {
                let pool = require_db_or_skip!();
                leash_then_reengage_sends_once_more(&pool, $template).await;
            }

            /// Death sends no cue after it. Revert proof: see
            /// `death_sends_none_after`.
            #[tokio::test]
            async fn live_db_aggro_cue_death_sends_none_after() {
                let pool = require_db_or_skip!();
                death_sends_none_after(&pool, $template).await;
            }

            /// Ignored finding: a corpse forced to Fighting gets a cue. See
            /// `corpse_forced_to_fighting_sends_none`.
            #[ignore = "NM-S04a finding: a corpse forced to Fighting gets the cue; fixed by NM-S04b"]
            #[tokio::test]
            async fn live_db_aggro_cue_corpse_forced_fighting_sends_none() {
                let pool = require_db_or_skip!();
                corpse_forced_to_fighting_sends_none(&pool, $template).await;
            }

            /// Respawn, then aggro: one cue. Revert proof: see
            /// `respawn_then_aggro_sends_once`.
            #[tokio::test]
            async fn live_db_aggro_cue_respawn_then_aggro_sends_once() {
                let pool = require_db_or_skip!();
                respawn_then_aggro_sends_once(&pool, $template).await;
            }
        }
    };
}

body_suite!(human_male, 15);
body_suite!(human_female, 170);
body_suite!(jaffa_male, 35);
body_suite!(jaffa_female, 112);
