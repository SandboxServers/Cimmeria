//! Absorb shields in the damage path: the drain every damage seam shares.
//!
//! A shield is capacity in the `absorb*` stats (`alias.xml`: "how much
//! physical damage to absorb"). The ability shields put it there through
//! the timed effect ledger (`AbsorbShield`, ability-mechanics AB-10), which
//! owns each shield's share; the damage seams drain the stats here and then
//! call `SpaceManager::settle_absorb_shields`, which charges the drain to
//! the shields and takes off the empty ones.
//!
//! **Shields stand in front of Focus.** SGW's Focus is itself the outer
//! damage pool, so a shield that only caught Health damage would sit behind
//! it and do nothing until Focus was gone. The drain applies to Focus and
//! Health damage alike, in the pool's own points, Focus first wherever a
//! seam deals both. Python's `DamageCalc` (which this pipeline follows
//! otherwise) shielded Health only; that left the absorb stats inert for
//! every authored shield, so AB-10 departs from it.
//!
//! Three seams drain:
//!
//! - the pipeline (`calculate_damage_penetrating`): NVP damage on a hit and
//!   a DoT pulse with no script, after armour;
//! - [`absorb_damage_nvps`]: a damage script's `FocusDamage` /
//!   `HealthDamage`, before the script writes the pools (the scripts write
//!   Focus and Health directly, so they never pass the pipeline).

use super::absorb_kernel;
use cimmeria_entity::abilities::{EffectDef, DT_ENERGY, DT_HAZMAT, DT_PHYSICAL, DT_PSIONIC};
use cimmeria_entity::stats::{
    StatList, ABSORB_ENERGY, ABSORB_ENERGY_ENERGY, ABSORB_ENERGY_ITEM, ABSORB_HAZMAT,
    ABSORB_HAZMAT_ENERGY, ABSORB_HAZMAT_ITEM, ABSORB_PHYSICAL, ABSORB_PHYSICAL_ENERGY,
    ABSORB_PHYSICAL_ITEM, ABSORB_PSIONIC, ABSORB_PSIONIC_ENERGY, ABSORB_PSIONIC_ITEM,
    ABSORB_UNTYPED, ABSORB_UNTYPED_ENERGY, ABSORB_UNTYPED_ITEM,
};

/// The `absorb*` stats that soak `damage_type`, the elemental pool first,
/// then its Energy- and item-charged siblings. Untyped damage drains only
/// the untyped pools, and typed damage never the untyped ones.
fn absorb_pools(damage_type: i8) -> &'static [i32] {
    match damage_type {
        DT_PHYSICAL => &[
            ABSORB_PHYSICAL,
            ABSORB_PHYSICAL_ENERGY,
            ABSORB_PHYSICAL_ITEM,
        ],
        DT_ENERGY => &[ABSORB_ENERGY, ABSORB_ENERGY_ENERGY, ABSORB_ENERGY_ITEM],
        DT_HAZMAT => &[ABSORB_HAZMAT, ABSORB_HAZMAT_ENERGY, ABSORB_HAZMAT_ITEM],
        DT_PSIONIC => &[ABSORB_PSIONIC, ABSORB_PSIONIC_ENERGY, ABSORB_PSIONIC_ITEM],
        _ => &[ABSORB_UNTYPED, ABSORB_UNTYPED_ENERGY, ABSORB_UNTYPED_ITEM],
    }
}

/// Drain the pools matching `damage_type` by up to `incoming`. Returns
/// `(damage left after absorption, total absorbed)`.
pub(crate) fn drain_absorption_pools(
    defender: &mut StatList,
    damage_type: i8,
    incoming: i32,
) -> (i32, i32) {
    let pools = absorb_pools(damage_type);
    let drainable = |pool_id: i32| -> i32 {
        defender.get(pool_id).map_or(0, |pool| {
            let floor = pool.min.max(0);
            pool.cur.saturating_sub(floor).max(0)
        })
    };
    let p0 = pools.first().copied().map_or(0, drainable);
    let p1 = pools.get(1).copied().map_or(0, drainable);
    let p2 = pools.get(2).copied().map_or(0, drainable);

    let (remaining, absorbed_total, d0, d1, d2) =
        absorb_kernel::drain_three_pools(incoming, p0, p1, p2);
    for (idx, drain) in [d0, d1, d2].into_iter().enumerate() {
        if drain > 0 {
            if let Some(&pool_id) = pools.get(idx) {
                if let Some(pool) = defender.get_mut(pool_id) {
                    pool.change(-drain);
                }
            }
        }
    }
    (remaining, absorbed_total)
}

/// The damage scripts whose `HealthDamage` lands only when Focus breaks
/// (the bleed gate: no Focus overflow, no Health damage).
const FOCUS_GATED_SCRIPTS: [&str; 2] = ["RangedPhysicalDamage", "MeleePhysicalDamage"];

/// The damage type a scripted pulse deals: `RangedEnergyDamage` is energy
/// (the Incendiary burn), every other script physical. A hit uses the
/// shot's own type instead.
pub(crate) fn script_damage_type(script: Option<&str>) -> i8 {
    match script {
        Some("RangedEnergyDamage") => DT_ENERGY,
        _ => DT_PHYSICAL,
    }
}

/// Run a damage script's `FocusDamage` then `HealthDamage` NVPs through the
/// target's shields, rewriting each to what gets through. Returns the total
/// absorbed. `effect` is the caller's copy (already scaled for cover and
/// ammo), never the shared def.
///
/// A Focus-gated script (`RangedPhysicalDamage`, `MeleePhysicalDamage`)
/// deals its `HealthDamage` only when its Focus damage breaks through, so
/// only its `FocusDamage` passes the shield: a shield that eats all of it
/// held, exactly as a Focus pool that eats all of it holds, and is not
/// charged for Health damage the script would never deal. If the shield
/// breaks, what is left reaches Focus and the script's own bleed rule runs
/// on it. Every other script deals both pools, so both pass the shield.
pub(crate) fn absorb_damage_nvps(
    defender: &mut StatList,
    effect: &mut EffectDef,
    damage_type: i8,
) -> i32 {
    let gated = effect
        .script_name
        .as_deref()
        .is_some_and(|s| FOCUS_GATED_SCRIPTS.contains(&s));
    let names: &[&str] = if gated {
        &["FocusDamage"]
    } else {
        &["FocusDamage", "HealthDamage"]
    };
    let mut absorbed = 0;
    for &name in names {
        if !effect.params.contains_key(name) {
            continue;
        }
        let asked = effect.param_i32(name);
        if asked <= 0 {
            continue;
        }
        let (left, took) = drain_absorption_pools(defender, damage_type, asked);
        if took > 0 {
            effect.params.insert(name.to_string(), left.to_string());
            absorbed += took;
        }
    }
    absorbed
}

#[cfg(test)]
mod tests {
    use super::*;
    use cimmeria_entity::abilities::DT_ENERGY;

    fn defender(physical: i32) -> StatList {
        let mut s = StatList::new();
        s.get_mut(ABSORB_PHYSICAL)
            .unwrap()
            .update(0, physical, 1000);
        s
    }

    fn script_effect(focus: i32, health: i32) -> EffectDef {
        let mut e = EffectDef::default();
        e.params.insert("FocusDamage".into(), focus.to_string());
        e.params.insert("HealthDamage".into(), health.to_string());
        e
    }

    /// Focus first: a 160-point shield eats an ungated script's 150 Focus
    /// and 10 of its 15 Health.
    #[test]
    fn a_scripts_damage_drains_the_shield_focus_first() {
        let mut stats = defender(160);
        let mut e = script_effect(150, 15);
        assert_eq!(absorb_damage_nvps(&mut stats, &mut e, DT_PHYSICAL), 160);
        assert_eq!(e.param_i32("FocusDamage"), 0);
        assert_eq!(e.param_i32("HealthDamage"), 5);
        assert_eq!(stats.get(ABSORB_PHYSICAL).unwrap().cur, 0);
    }

    /// **Guard: a Focus-gated script's shield pays only for Focus.** The
    /// shield eats all of `RangedPhysicalDamage`'s 150 Focus and is not
    /// charged its 15 Health, which the script deals only when Focus breaks
    /// (so the Health half stays as authored for that gate). On revert the
    /// shield pays 160 and `HealthDamage` drops to 5.
    #[test]
    fn a_focus_gated_script_pays_the_shield_for_focus_only() {
        let mut stats = defender(160);
        let mut e = script_effect(150, 15);
        e.script_name = Some("RangedPhysicalDamage".into());
        assert_eq!(absorb_damage_nvps(&mut stats, &mut e, DT_PHYSICAL), 150);
        assert_eq!(e.param_i32("FocusDamage"), 0);
        assert_eq!(e.param_i32("HealthDamage"), 15);
        assert_eq!(stats.get(ABSORB_PHYSICAL).unwrap().cur, 10);
    }

    #[test]
    fn a_pulse_takes_its_damage_type_from_the_script() {
        assert_eq!(script_damage_type(Some("RangedEnergyDamage")), DT_ENERGY);
        assert_eq!(
            script_damage_type(Some("RangedPhysicalDamage")),
            DT_PHYSICAL
        );
        assert_eq!(script_damage_type(None), DT_PHYSICAL);
    }

    #[test]
    fn a_shield_of_another_type_lets_the_script_through() {
        let mut stats = defender(500);
        let mut e = script_effect(150, 15);
        assert_eq!(absorb_damage_nvps(&mut stats, &mut e, DT_ENERGY), 0);
        assert_eq!(e.param_i32("FocusDamage"), 150);
        assert_eq!(stats.get(ABSORB_PHYSICAL).unwrap().cur, 500);
    }

    #[test]
    fn drain_three_pools_conserves_damage_at_i32_max() {
        let mut stats = StatList::new();
        stats
            .get_mut(ABSORB_PHYSICAL)
            .unwrap()
            .update(0, 1_000_000_000, i32::MAX);
        stats
            .get_mut(ABSORB_PHYSICAL_ENERGY)
            .unwrap()
            .update(0, 1_000_000_000, i32::MAX);
        stats
            .get_mut(ABSORB_PHYSICAL_ITEM)
            .unwrap()
            .update(0, 500_000_000, i32::MAX);
        let (left, absorbed) = drain_absorption_pools(&mut stats, DT_PHYSICAL, i32::MAX);
        assert_eq!(left, 0);
        assert_eq!(absorbed, i32::MAX);
        assert_eq!(stats.get(ABSORB_PHYSICAL).unwrap().cur, 0);
        assert_eq!(stats.get(ABSORB_PHYSICAL_ENERGY).unwrap().cur, 0);
        assert_eq!(
            stats.get(ABSORB_PHYSICAL_ITEM).unwrap().cur,
            500_000_000 - (i32::MAX - 2_000_000_000)
        );
    }
}
