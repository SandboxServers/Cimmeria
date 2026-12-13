//! Walk-fire (NM-J33, D-NM102): may an NPC that is walking to its cover slot
//! fire? A ranged-only NPC fires when it faces and aims at its target, as it
//! always has (D-NM7). A hybrid (set 4) also fires, but only behind
//! `CIMMERIA_HYBRID_WALK_FIRE` (off by default until lab row L12 passes), when
//! its ranged mode is active, it faces its target, has line of sight and an
//! ability, and it is outside the client melee window (D-NM89). The client
//! facts (presentation, locomotion) are checked in the lab, not here.
//! TEST ONLY / NOT TESTED LIVE.

use std::sync::OnceLock;

use crate::cell::combat::engage_music::parse_enabled;
use crate::cell::space_manager::SpaceManager;

use super::tactical_profile::{
    ability_role, AbilityRole, CoverBand, EngageMode, TacticalIntent, TacticalProfile,
};

#[cfg(test)]
use std::cell::Cell;

/// Env var that lets a hybrid fire while walking to cover (default off).
pub(super) const ENV_VAR: &str = "CIMMERIA_HYBRID_WALK_FIRE";
/// J26 rounds the reach to whole metres; the client may flip to melee mode inside this window.
pub(super) const CLIENT_MODE_MARGIN_M: f32 = 0.5; // RECONSTRUCTED

/// The inputs to the walk-fire decision for one NPC on one tick.
#[derive(Debug, Clone, Copy, PartialEq)]
pub(super) struct WalkFireCheck {
    pub ranged_only: bool,
    pub mode: EngageMode,
    pub intent: TacticalIntent,
    pub role: AbilityRole,
    pub dist_m: f32,
    pub client_melee_m: i32,
    pub in_range: bool,
    pub has_los: bool,
    pub faces_target: bool,
    pub has_ability: bool,
}

/// The walk-fire verdict: fire, or hold with the first reason that applies.
#[derive(Debug, PartialEq, Eq)]
pub(super) enum WalkFire {
    Fire,
    Hold(&'static str),
}

/// The walk-fire verdict. The holds are checked in this order; the first one
/// that applies is the reason. A hybrid's shot waits on the switch.
pub(super) fn walk_fire(c: &WalkFireCheck, hybrid_switch_on: bool) -> WalkFire {
    if !c.in_range {
        return WalkFire::Hold("out_of_range");
    }
    if !c.has_los {
        return WalkFire::Hold("no_los");
    }
    if !c.has_ability {
        return WalkFire::Hold("no_ability");
    }
    if !c.faces_target {
        return WalkFire::Hold("not_facing");
    }
    if c.ranged_only {
        return WalkFire::Fire;
    }
    if c.mode != EngageMode::Hybrid {
        return WalkFire::Hold("not_ranged_kit");
    }
    if !hybrid_switch_on {
        return WalkFire::Hold("hybrid_switch_off");
    }
    if c.intent != TacticalIntent::RangedEngage {
        return WalkFire::Hold("melee_intent");
    }
    if c.role != AbilityRole::AttackRanged {
        return WalkFire::Hold("not_ranged_role");
    }
    // The client default reach is 2 m when the template gives none.
    let melee = if c.client_melee_m > 0 {
        c.client_melee_m as f32
    } else {
        2.0
    };
    if c.dist_m <= melee + CLIENT_MODE_MARGIN_M {
        return WalkFire::Hold("client_melee_mode");
    }
    WalkFire::Fire
}

#[cfg(test)]
thread_local! {
    static OVERRIDE: Cell<Option<bool>> = const { Cell::new(None) };
}

/// Test hook: forces the hybrid switch on or off for this thread, or back to
/// the environment with `None`.
#[cfg(test)]
pub(super) fn set_hybrid_walk_fire_for_test(v: Option<bool>) {
    OVERRIDE.with(|o| o.set(v));
}

/// Whether hybrids may fire while walking. Reads `CIMMERIA_HYBRID_WALK_FIRE`
/// once per process and logs the mode on that first read.
pub(super) fn hybrid_walk_fire_enabled() -> bool {
    #[cfg(test)]
    {
        if let Some(v) = OVERRIDE.with(|o| o.get()) {
            return v;
        }
    }
    static ON: OnceLock<bool> = OnceLock::new();
    *ON.get_or_init(|| {
        let on = parse_enabled(std::env::var(ENV_VAR).ok().as_deref());
        tracing::info!(target: "npc_ai", event = "walk_fire_mode", enabled = on);
        on
    })
}

/// Whether the walking NPC may fire this tick. Builds the check from the live
/// world and logs DEBUG `walk_fire_held` for a hybrid held by the switch's
/// conditions while the switch is on.
#[allow(clippy::too_many_arguments)]
pub(super) fn may_fire_walking(
    space_mgr: &SpaceManager,
    npc_id: u32,
    target_id: u32,
    chosen: Option<i32>,
    in_range: bool,
    has_los: bool,
    dist_m: f32,
    ranged_only: bool,
    profile: &TacticalProfile,
    band: &CoverBand,
) -> bool {
    let def = chosen.and_then(|id| space_mgr.ability_defs.get(&id));
    let client_melee_m = space_mgr
        .get_entity(npc_id)
        .map_or(0, |npc| space_mgr.npc_melee_range_m(npc));
    let check = WalkFireCheck {
        ranged_only,
        mode: profile.mode,
        intent: band.intent,
        role: ability_role(def, space_mgr),
        dist_m,
        client_melee_m,
        in_range,
        has_los,
        faces_target: super::facing_gate::faces_target(space_mgr, npc_id, target_id),
        has_ability: chosen.is_some(),
    };
    let on = hybrid_walk_fire_enabled();
    match walk_fire(&check, on) {
        WalkFire::Fire => true,
        WalkFire::Hold(reason) => {
            if profile.mode == EngageMode::Hybrid && on {
                // The book's name borrows a temporary, so it is owned before the event.
                let ability_name =
                    chosen.and_then(|id| cimmeria_names::book().ability(id).map(str::to_owned));
                tracing::debug!(
                    target: "npc_ai",
                    event = "walk_fire_held",
                    npc_id,
                    npc_name = space_mgr.entity_label(npc_id),
                    target_id,
                    target_name = space_mgr.entity_label(target_id),
                    ability_id = chosen,
                    ability_name = ability_name.as_deref(),
                    reason,
                    "NPC AI: hybrid held its walking shot"
                );
            }
            false
        }
    }
}
