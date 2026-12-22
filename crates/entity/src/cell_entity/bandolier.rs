//! Bandolier ammo read/write helpers.
//!
//! Per-slot ammo lives on `BandolierItem.current_ammo` and is mirrored to
//! the `Stat[AMMO_SLOT_1+slot]` map. These helpers are the read/write path
//! for fire, reload, slot swap, and ammo-change; the shadow scalars that
//! used to live on `CellEntity` were removed in Stage C.

use super::{bandolier_kernel, CellEntity};

/// Number of `AmmoSlot{N}` stats (`AMMO_SLOT_1..=AMMO_SLOT_5`).
const AMMO_SLOT_STATS: usize = 5;

impl CellEntity {
    /// Read the active slot's current ammo, or 0 if no item equipped.
    pub fn active_ammo(&self) -> i32 {
        self.bandolier_items
            .get(&self.active_bandolier_slot)
            .map_or(0, |i| i.current_ammo)
    }

    /// Read the active slot's clip size, or 0 if no item equipped.
    pub fn active_clip_size(&self) -> i32 {
        self.bandolier_items
            .get(&self.active_bandolier_slot)
            .map_or(0, |i| i.clip_size)
    }

    /// Read the active slot's selected ammo type, or 0 if no item equipped.
    pub fn active_ammo_type(&self) -> i32 {
        self.bandolier_items
            .get(&self.active_bandolier_slot)
            .map_or(0, |i| i.cur_ammo_type)
    }

    /// Set ammo for a slot, mirroring to the AmmoSlot{N} stat. Returns the
    /// clamped value, or `None` if the slot is unequipped.
    ///
    /// Marks the slot dirty in `bandolier_ammo_dirty` for batched persistence.
    pub fn set_slot_ammo(&mut self, slot_id: i32, current: i32) -> Option<i32> {
        let item = self.bandolier_items.get_mut(&slot_id)?;
        item.current_ammo = bandolier_kernel::clamp_ammo(current, item.clip_size);
        let clamped = item.current_ammo;
        if let Some(stat_id) = bandolier_kernel::ammo_stat_id(crate::stats::AMMO_SLOT_1, slot_id) {
            if let Some(stat) = self.stats.get_mut(stat_id) {
                stat.set_current(clamped);
            }
        }
        self.bandolier_ammo_dirty.insert(slot_id);
        Some(clamped)
    }

    /// Rebuild every `AmmoSlot{N}` stat from the current bandolier set, after
    /// the set has been replaced.
    ///
    /// Each stat reads `0 / current_ammo / clip_size` from the item in its
    /// slot, with the ammo clamped into `[0, max(0, clip_size)]`. A slot with
    /// no item reads `0 / 0 / 0`, so its bar clears. The items themselves are
    /// not changed.
    pub fn reseed_ammo_stats(&mut self) {
        let items: [_; AMMO_SLOT_STATS] =
            std::array::from_fn(|slot| self.bandolier_items.get(&(slot as i32)));
        let current = items.map(|item| item.map_or(0, |i| i.current_ammo));
        let clip_size = items.map(|item| item.map_or(0, |i| i.clip_size));
        let table = bandolier_kernel::ammo_slot_table(&current, &clip_size);
        for (slot_id, slot) in (0i32..).zip(table) {
            if let Some(stat_id) =
                bandolier_kernel::ammo_stat_id(crate::stats::AMMO_SLOT_1, slot_id)
            {
                if let Some(stat) = self.stats.get_mut(stat_id) {
                    stat.update(0, slot.loaded(), slot.capacity());
                }
            }
        }
    }

    /// Refill the active slot's magazine to its `clip_size`. Returns the new
    /// ammo value, or `None` if no slot is equipped.
    pub fn refill_active_slot(&mut self) -> Option<i32> {
        let slot = self.active_bandolier_slot;
        let max = self.bandolier_items.get(&slot).map(|i| i.clip_size)?;
        self.set_slot_ammo(slot, max)
    }
}
