//! NPC cast schedule (NM-A15, D-NM5): after a fired cast the NPC's next
//! launch is set to the moment its earliest ability cooldown ends, instead of
//! waiting for the 2 s AI pass. The wake rides the existing retry sweep
//! (`npc_ai_retry_sweep`, every 100 ms AoI tick); no new tick is added.
//!
//! The seeded cooldowns are read, never changed: this module only decides
//! when the next cast is attempted.
//!
//! CURRENT CIMMERIA IMPLEMENTATION, TEST ONLY / NOT TESTED LIVE.

use std::time::{Duration, Instant};

use crate::cell::space_manager::SpaceManager;

/// The shortest gap between two scheduled NPC casts. EARLIEST LEGACY DATA:
/// NM-A07 recorded no original think interval (the legacy server decided
/// again when an ability ended, `re/client-combat-timing.md`), so this is the
/// legacy launch-retry delay (`deprecated/python/cell/SGWMob.py:287`), the same
/// value as fight.rs `AI_LAUNCH_FAILURE_RETRY_DELAY`.
pub(super) const NPC_CAST_FLOOR: Duration = Duration::from_millis(500);

/// Earliest instant any of `expiries` passes, never before `now + floor`.
/// `None` when `expiries` is empty (the regular AI pass then owns the NPC).
pub(super) fn next_cast_at(expiries: &[Instant], now: Instant, floor: Duration) -> Option<Instant> {
    let earliest = expiries.iter().copied().min()?;
    Some(earliest.max(now + floor))
}

/// After a fired cast: read the NPC's ability cooldowns, keep the entries of
/// abilities the NPC knows whose `expires_at > now`, and set `ai_retry_at` to
/// the next cast instant, registering the NPC in `pending_ai_retries`. Any
/// earlier `ai_retry_at` is replaced: the cast that fired spent it.
pub(super) fn schedule_next_cast(space_mgr: &mut SpaceManager, npc_id: u32, now: Instant) {
    let Some(npc) = space_mgr.get_entity(npc_id) else {
        return;
    };
    let known = npc.abilities.known_ability_ids();
    let entries: Vec<(i32, Instant)> = npc
        .abilities
        .ability_cooldowns()
        .filter(|(id, c)| c.expires_at > now && known.contains(id))
        .map(|(id, c)| (id, c.expires_at))
        .collect();
    let expiries: Vec<Instant> = entries.iter().map(|&(_, t)| t).collect();
    let Some(at) = next_cast_at(&expiries, now, NPC_CAST_FLOOR) else {
        return;
    };
    let Some(&(ability_id, _)) = entries.iter().min_by_key(|&&(_, t)| t) else {
        return;
    };

    let npc_name = space_mgr.entity_label(npc_id);
    let delay_ms = at.saturating_duration_since(now).as_millis() as u64;
    tracing::debug!(
        target: "npc_ai",
        event = "npc_cast_scheduled",
        npc_id,
        npc_name,
        ability_id,
        ability_name = cimmeria_names::book().ability(ability_id),
        delay_ms,
        "NPC AI: next cast scheduled at the earliest cooldown expiry"
    );

    // The cast fired, so any earlier `ai_retry_at` (a failure or aim retry, or the wake
    // that fired this cast) is spent. Keeping it would wake the NPC while the new
    // cooldown runs, hold fire, and drop the schedule back to the 2 s pass.
    if let Some(npc) = space_mgr.get_entity_mut(npc_id) {
        npc.ai_retry_at = Some(at);
    }
    space_mgr.pending_ai_retries.insert(npc_id);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn next_cast_at_picks_the_earliest_expiry() {
        let now = Instant::now();
        let expiries = [
            now + Duration::from_secs(3),
            now + Duration::from_millis(2500),
            now + Duration::from_secs(4),
        ];
        assert_eq!(
            next_cast_at(&expiries, now, NPC_CAST_FLOOR),
            Some(now + Duration::from_millis(2500))
        );
    }

    #[test]
    fn next_cast_at_never_goes_below_the_floor() {
        let now = Instant::now();
        let expiries = [now + Duration::from_millis(100)];
        assert_eq!(
            next_cast_at(&expiries, now, NPC_CAST_FLOOR),
            Some(now + Duration::from_millis(500))
        );
    }

    #[test]
    fn next_cast_at_is_none_without_expiries() {
        let now = Instant::now();
        assert_eq!(next_cast_at(&[], now, NPC_CAST_FLOOR), None);
    }
}
