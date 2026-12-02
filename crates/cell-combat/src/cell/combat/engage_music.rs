//! Server-driven engagement music edges (NM-H03b, default off).
//!
//! The client plays combat music from its Kismet `EngageMusicSystem_Default`,
//! which listens for `onSequence` events 5005 (combat enter/leave), 5012
//! (enemy aggro), 5013 (enemy leash) and 5014 (enemy death) of event set
//! 1025. See `docs/analysis/npc-combat-master/re/engage-music.md`.
//!
//! This is a reconciler, not a set of hooks: `threatened_mobs` has many
//! writers (combat enter/exit, death, leash, release, duels, respawn), so a
//! 100 ms tick diffs each player's set against what it last announced and
//! sends only the differences. Per-player state lives in
//! `CellEntity::extensions`, so a destroyed player starts fresh.
//!
//! RECONSTRUCTED, not lab-proven (NM-H03c owes the probe): the source/target
//! orientation, the player-death rule and the Enter/Leave selector. The
//! orientation lives in [`engage_sequence_endpoints`] only.

use std::collections::BTreeSet;
use std::time::{Duration, Instant};

use tokio::sync::mpsc;

use crate::cell::abilities::wire_ledger::{self, WireCtx};
use crate::cell::abilities::WireRoute;
use crate::cell::combat::{is_dead_state, OOC_HOLSTER_DELAY};
use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::SpaceManager;

/// Event set of the client's EngageMusicSystem sequences.
pub const EMS_EVENT_SET: i32 = 1025;
/// 5005, combat enter and leave share the id.
pub const EMS_COMBAT_STATE: i32 = 5005; // Enter and Leave share the id
/// 5012, an enemy joined the fight.
pub const EMS_ENEMY_AGGRO: i32 = 5012;
/// 5013, an enemy leashed, was released or despawned.
pub const EMS_ENEMY_LEASH: i32 = 5013;
/// 5014, an enemy died.
pub const EMS_ENEMY_DEATH: i32 = 5014;
/// Env var that turns the feature on (default off).
pub const ENV_VAR: &str = "CIMMERIA_ENGAGE_MUSIC";

/// Music tier the client's Balance_Calculator would pick.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum EmsColor {
    Grey,
    Blue,
    Yellow,
    Red,
}

/// Per-player announced state, kept in `CellEntity::extensions`.
#[derive(Default, Debug)]
pub struct EngageMusicState {
    pub playing: bool,
    /// NPC ids announced with 5012 and not yet paired with 5013/5014.
    pub engaged: BTreeSet<u32>,
    pub leave_at: Option<Instant>,
    pub color: Option<EmsColor>,
}

/// One wire edge the reconciler wants sent.
#[derive(Debug, PartialEq, Eq)]
pub enum EmsEdge {
    Enter,
    Leave,
    Aggro(u32),
    Leash(u32),
    Death(u32),
}

/// `1`, `true` or `yes` (trimmed, any case) means on.
pub fn parse_enabled(v: Option<&str>) -> bool {
    v.is_some_and(|s| {
        let s = s.trim();
        s == "1" || s.eq_ignore_ascii_case("true") || s.eq_ignore_ascii_case("yes")
    })
}

/// Reads `CIMMERIA_ENGAGE_MUSIC` once and logs the mode.
pub fn enabled_from_env() -> bool {
    let on = parse_enabled(std::env::var(ENV_VAR).ok().as_deref());
    tracing::info!(target: "threat", event = "engage_music_mode", enabled = on);
    on
}

/// `Balance_Calculator` spread: mean enemy level minus player level, plus
/// one per extra enemy. Telemetry only; never sent.
pub fn ems_spread(player_level: u32, enemy_levels: &[u32]) -> Option<f32> {
    if enemy_levels.is_empty() {
        return None;
    }
    let n = enemy_levels.len() as f32;
    let sum: f32 = enemy_levels.iter().map(|&l| l as f32).sum();
    Some((sum / n - player_level as f32) + (n - 1.0))
}

/// Colour tier for the engaged enemy levels; None when no enemies.
pub fn ems_color(player_level: u32, enemy_levels: &[u32]) -> Option<EmsColor> {
    let spread = ems_spread(player_level, enemy_levels)?;
    Some(if spread <= 2.0 {
        EmsColor::Grey
    } else if spread <= 5.0 {
        EmsColor::Blue
    } else if spread <= 9.0 {
        EmsColor::Yellow
    } else {
        EmsColor::Red
    })
}

/// (event id, source, target). The one place orientation is decided: 5005
/// is player to player; the enemy edges are player to NPC so the client's
/// per-enemy dedup sees distinct enemies. NM-H03c may change only this.
pub fn engage_sequence_endpoints(edge: &EmsEdge, player_id: u32) -> (i32, u32, u32) {
    match *edge {
        EmsEdge::Enter | EmsEdge::Leave => (EMS_COMBAT_STATE, player_id, player_id),
        EmsEdge::Aggro(n) => (EMS_ENEMY_AGGRO, player_id, n),
        EmsEdge::Leash(n) => (EMS_ENEMY_LEASH, player_id, n),
        EmsEdge::Death(n) => (EMS_ENEMY_DEATH, player_id, n),
    }
}

/// All the decisions, pure. Keeps the pairing invariant: every Aggro for an
/// NPC is matched by one Leash/Death before another Aggro for it.
pub fn plan_edges(
    state: &mut EngageMusicState,
    desired: &BTreeSet<u32>,
    dead: &BTreeSet<u32>,
    player_dead: bool,
    now: Instant,
    grace: Duration,
) -> Vec<EmsEdge> {
    let mut out = Vec::new();
    if player_dead && (state.playing || !state.engaged.is_empty()) {
        out.extend(state.engaged.iter().map(|&id| EmsEdge::Leash(id)));
        if state.playing {
            out.push(EmsEdge::Leave);
        }
        *state = EngageMusicState::default();
        return out;
    }
    // A dead player gets no new Enter/Aggro; respawn clears threatened_mobs.
    if player_dead {
        return out;
    }
    let removed: Vec<u32> = state.engaged.difference(desired).copied().collect();
    for id in removed {
        out.push(if dead.contains(&id) {
            EmsEdge::Death(id)
        } else {
            EmsEdge::Leash(id)
        });
        state.engaged.remove(&id);
    }
    let added: Vec<u32> = desired.difference(&state.engaged).copied().collect();
    if !added.is_empty() {
        if !state.playing {
            out.push(EmsEdge::Enter);
            state.playing = true;
        }
        // A re-entry inside the grace sends no new Enter.
        state.leave_at = None;
        for id in added {
            out.push(EmsEdge::Aggro(id));
            state.engaged.insert(id);
        }
    }
    if state.engaged.is_empty() && state.playing {
        match state.leave_at {
            None => state.leave_at = Some(now + grace),
            Some(t) if now >= t => {
                out.push(EmsEdge::Leave);
                state.playing = false;
                state.leave_at = None;
            }
            Some(_) => {}
        }
    }
    out
}

fn edge_name(e: &EmsEdge) -> (&'static str, &'static str) {
    match e {
        EmsEdge::Enter => ("enter", "combat_enter"),
        EmsEdge::Leave => ("leave", "combat_leave"),
        EmsEdge::Aggro(_) => ("aggro", "enemy_aggro"),
        EmsEdge::Leash(_) => ("leash", "enemy_leash"),
        EmsEdge::Death(_) => ("death", "enemy_death"),
    }
}

fn edge_npc(e: &EmsEdge) -> Option<u32> {
    match *e {
        EmsEdge::Aggro(n) | EmsEdge::Leash(n) | EmsEdge::Death(n) => Some(n),
        _ => None,
    }
}

/// 100 ms reconciler: diffs each player's threat set and sends the edges; no-op when disabled.
pub async fn engage_music_tick(
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
    enabled: bool,
) {
    if !enabled {
        return;
    }
    for player_id in space_mgr.all_player_entity_ids() {
        step_player(tx, space_mgr, player_id).await;
    }
}

async fn step_player(
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
    player_id: u32,
) {
    // Immutable reads first; no entity borrow crosses an await.
    let Some(p) = space_mgr.get_entity(player_id) else {
        return;
    };
    let player_level = p.level;
    let account_id = p.account_id;
    let player_dead = is_dead_state(p.state_field);
    let desired: BTreeSet<u32> = p
        .threatened_mobs
        .iter()
        .copied()
        .filter(|&id| space_mgr.get_entity(id).is_some_and(|n| !n.is_player))
        .collect();
    let (has_state, prior): (bool, BTreeSet<u32>) = match p.extensions.get::<EngageMusicState>() {
        Some(s) => (s.playing, s.engaged.clone()),
        None => (false, BTreeSet::new()),
    };
    if desired.is_empty() && prior.is_empty() && !has_state {
        return;
    }
    let dead: BTreeSet<u32> = prior
        .union(&desired)
        .copied()
        .filter(|&id| {
            space_mgr
                .get_entity(id)
                .is_some_and(|n| is_dead_state(n.state_field))
        })
        .collect();

    let Some(p) = space_mgr.get_entity_mut(player_id) else {
        return;
    };
    let mut state = p
        .extensions
        .remove::<EngageMusicState>()
        .unwrap_or_default();
    let edges = plan_edges(
        &mut state,
        &desired,
        &dead,
        player_dead,
        Instant::now(),
        OOC_HOLSTER_DELAY,
    );

    let levels: Vec<u32> = state
        .engaged
        .iter()
        .filter_map(|&id| space_mgr.get_entity(id).map(|n| n.level))
        .collect();
    let who = space_mgr.player_identity(player_id);
    let color = ems_color(player_level, &levels);
    if color != state.color {
        tracing::info!(
            target: "threat", event = "engage_music_color", player_id, player_name = who.player_name,
            account_id, account_name = who.account_name,
            from = ?state.color, to = ?color, enemy_count = levels.len(),
            spread = ?ems_spread(player_level, &levels)
        );
        state.color = color;
    }
    let tags: Vec<(u32, Option<String>)> = edges
        .iter()
        .filter_map(edge_npc)
        .map(|id| (id, space_mgr.get_entity(id).and_then(|n| n.tag.clone())))
        .collect();
    if let Some(p) = space_mgr.get_entity_mut(player_id) {
        p.extensions.insert(state);
    }

    for edge in &edges {
        let (event_id, source, target) = engage_sequence_endpoints(edge, player_id);
        let (name, reason) = edge_name(edge);
        let npc = edge_npc(edge);
        let npc_name = npc.map(|id| space_mgr.entity_label(id));
        let npc_tag = npc
            .and_then(|id| tags.iter().find(|t| t.0 == id))
            .and_then(|t| t.1.clone());
        let Some(&seq) = space_mgr.sequence_map.get(&(EMS_EVENT_SET, event_id)) else {
            // info: the `threat` target only reaches SigNoz from INFO up.
            tracing::info!(
                target: "threat", event = "engage_music_skipped", reason = "no_sequence",
                event_id, event_name = name, edge = name, player_id, player_name = who.player_name
            );
            continue;
        };
        tracing::info!(
            target: "threat", event = "engage_music_edge", edge = name, event_id, event_name = name,
            sequence_id = seq, sequence_name = name, player_id, player_name = who.player_name, account_id,
            account_name = who.account_name, npc_id = ?npc, npc_name = ?npc_name, npc_tag = ?npc_tag
        );
        let args = cimmeria_wire::cell::kismet::build_on_sequence_args_pair(seq, source, target, 0);
        wire_ledger::send(
            player_id,
            crate::mercury::method_idx::ON_SEQUENCE,
            args,
            WireRoute::SelfOnly,
            WireCtx::new("engage_music").reason(reason),
            tx,
            space_mgr,
        )
        .await;
    }
}

#[cfg(test)]
#[path = "engage_music_tests.rs"]
mod tests;
