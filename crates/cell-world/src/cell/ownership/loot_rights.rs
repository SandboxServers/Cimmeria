//! Who may take a corpse's loot (NM-O03g, ruling R-OA-7).
//!
//! The rights are frozen at death from the owner's credit set. The owner and
//! the squad members in range are eligible. The squad's loot mode decides the
//! split: Round Robin deals the corpse's items in list order to the eligible
//! players, sorted by `player_id`, and cycles; Free For All assigns nothing.
//! An assigned item opens to every eligible player once `open_after` has passed
//! since the rights were stamped. With no squad, the owner alone is eligible.
//!
//! OWNER DECISION D-NM63 (items 3, 4 and 17) and D-NM71 (30 s); the hold is the loot reservation, ARCHITECT RULING D-NM78.
//! RECONSTRUCTED. NOT TESTED LIVE.

use std::collections::{BTreeMap, BTreeSet};
use std::time::{Duration, Instant};

use cimmeria_entity::organization::SquadLootType;

use crate::cell::space_manager::SpaceManager;
use crate::cell::squad::SquadResources;

use super::{CreditSet, OwnershipSettings};

/// Loot rights on a corpse, a `CellEntity::extensions` entry. Absent means the
/// legacy shared list. Server-only.
#[derive(Debug, Clone)]
pub struct LootRights {
    /// The `player_id`s that may see the corpse's loot.
    pub eligible: BTreeSet<i32>,
    /// Item index -> `player_id` the item is dealt to (Round Robin only).
    pub assigned: BTreeMap<i32, i32>,
    /// When the rights were stamped, at death.
    pub stamped_at: Instant,
    /// How long an assigned item stays with its player.
    pub open_after: Duration,
}

impl LootRights {
    /// Whether `player_id` may take the item at `item_index` at `now`.
    pub fn may_take(&self, player_id: i32, item_index: i32, now: Instant) -> bool {
        if !self.eligible.contains(&player_id) {
            return false;
        }
        match self.assigned.get(&item_index) {
            None => true,
            Some(&holder) => holder == player_id || now >= self.stamped_at + self.open_after,
        }
    }

    /// Whether `player_id` may see the corpse's loot window at all.
    pub fn may_see(&self, player_id: i32) -> bool {
        self.eligible.contains(&player_id)
    }
}

/// The loot mode of the squad the credit set's owner (or, with no owner, its
/// first member) belongs to. `None` when that player has no squad.
fn squad_loot_mode(space_mgr: &SpaceManager, set: &CreditSet) -> Option<SquadLootType> {
    let pid = set
        .owner
        .map(|(_, pid)| pid)
        .or_else(|| set.members.first().map(|&(_, pid)| pid))?;
    let squads = space_mgr.resources.squads();
    let sid = squads.squad_of(pid)?;
    squads.squad(sid).map(|s| s.loot())
}

/// Freezes the loot rights of `corpse` from its kill's credit `set` at `now`.
/// The corpse's `loot` items are dealt in list order when the mode is Round
/// Robin. A corpse that is gone is left as it is.
///
/// OWNER DECISION D-NM63. RECONSTRUCTED. NOT TESTED LIVE.
pub fn stamp_loot_rights(space_mgr: &mut SpaceManager, corpse: u32, set: &CreditSet, now: Instant) {
    let open_after = space_mgr
        .resources
        .get::<OwnershipSettings>()
        .copied()
        .unwrap_or_default()
        .loot_reservation;
    let mode = squad_loot_mode(space_mgr, set);
    let mut eligible: BTreeSet<i32> = set.owner.map(|(_, pid)| pid).into_iter().collect();
    if mode.is_some() {
        eligible.extend(set.members.iter().map(|&(_, pid)| pid));
    }
    let indices: Vec<i32> = match space_mgr.get_entity(corpse) {
        Some(e) => e.loot.iter().map(|item| item.index).collect(),
        None => return,
    };
    let mut assigned = BTreeMap::new();
    if mode == Some(SquadLootType::RoundRobin) && !eligible.is_empty() {
        let order: Vec<i32> = eligible.iter().copied().collect();
        for (n, index) in indices.into_iter().enumerate() {
            assigned.insert(index, order[n % order.len()]);
        }
    }
    if let Some(e) = space_mgr.get_entity_mut(corpse) {
        e.extensions.insert(LootRights {
            eligible,
            assigned,
            stamped_at: now,
            open_after,
        });
    }
}
