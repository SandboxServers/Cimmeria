//! NPC combat timing data owned by the space manager (D-NM6, NM-A16).
//!
//! The loader fills `projectile_travel` at startup; NM-A17 reads it to hold an
//! NPC projectile's damage until impact.

use std::collections::HashMap;
use std::time::{Duration, Instant};

use cimmeria_entity::abilities::AbilityDef;

use crate::cell::spawner::TravelRow;

/// How long one NPC projectile takes from launch to impact.
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum ProjectileTravel {
    /// Metres per second; delay = distance / speed.
    Speed(f32),
    /// A fixed launch-to-impact delay.
    Fixed(Duration),
}

impl ProjectileTravel {
    /// Launch-to-impact delay over `distance_m` metres.
    pub fn delay(self, distance_m: f32) -> Duration {
        match self {
            Self::Speed(s) if s > 0.0 && distance_m > 0.0 => {
                Duration::try_from_secs_f64(f64::from(distance_m) / f64::from(s))
                    .unwrap_or(Duration::ZERO)
            }
            Self::Speed(_) => Duration::ZERO,
            Self::Fixed(d) => d,
        }
    }
}

impl NpcCombatTiming {
    /// Build from the loader's rows (`resources.npc_projectile_travel`).
    pub fn from_rows(rows: Vec<(i32, String, TravelRow)>) -> Self {
        let mut projectile_travel: HashMap<i32, HashMap<String, ProjectileTravel>> = HashMap::new();
        for (id, weapon, row) in rows {
            let t = match row {
                TravelRow::Speed(s) => ProjectileTravel::Speed(s),
                TravelRow::Fixed(d) => ProjectileTravel::Fixed(d),
            };
            projectile_travel.entry(id).or_default().insert(weapon, t);
        }
        Self {
            projectile_travel,
            pending_hits: Vec::new(),
        }
    }

    /// Travel for `ability_id` cast by an NPC whose visual components are
    /// `components`; the first component with a row wins. `None` keeps
    /// immediate damage (D-A16-1: ability 584 is shared by the Jaffa staff
    /// and the Ashrak ribbon, whose beam delay is UNRESOLVED).
    pub fn travel_for(&self, ability_id: i32, components: &[String]) -> Option<ProjectileTravel> {
        let by_weapon = self.projectile_travel.get(&ability_id)?;
        components
            .iter()
            .find_map(|c| by_weapon.get(c.as_str()).copied())
    }
}

/// The target part of an NPC cast whose projectile is still in flight
/// (NM-A17). `drain_due_hits` resolves it when `due` passes.
#[derive(Debug)]
pub struct PendingHit {
    /// When the projectile arrives.
    pub due: Instant,
    /// The NPC that fired it.
    pub caster_id: u32,
    /// The entity it was aimed at.
    pub target_id: u32,
    /// The ability fired.
    pub ability_id: i32,
    /// The launch's per-cast sequence number (the cast id).
    pub effect_seq: u32,
    /// `routed.target_def`, cloned at launch: the cast minus its off-target halves.
    pub target_def: Option<AbilityDef>,
}

/// Per-ability combat timing rows. Abilities without a row keep immediate damage.
#[derive(Debug, Default)]
pub struct NpcCombatTiming {
    /// ability_id -> weapon component -> travel.
    pub projectile_travel: HashMap<i32, HashMap<String, ProjectileTravel>>,
    /// Hits whose projectile has not landed yet, in launch order.
    pub pending_hits: Vec<PendingHit>,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn speed_delay_scales_with_distance() {
        let t = ProjectileTravel::Speed(100.0);
        assert_eq!(t.delay(20.0), Duration::from_millis(200));
        assert_eq!(t.delay(40.0), Duration::from_millis(400));
        assert_eq!(t.delay(0.0), Duration::ZERO);
    }

    #[test]
    fn fixed_delay_ignores_distance() {
        let t = ProjectileTravel::Fixed(Duration::from_millis(350));
        assert_eq!(t.delay(1.0), Duration::from_millis(350));
        assert_eq!(t.delay(80.0), Duration::from_millis(350));
    }

    #[test]
    fn speed_delay_never_panics() {
        assert_eq!(
            ProjectileTravel::Speed(f32::MIN_POSITIVE).delay(f32::MAX),
            Duration::ZERO
        );
        assert_eq!(
            ProjectileTravel::Speed(100.0).delay(f32::INFINITY),
            Duration::ZERO
        );
    }

    #[test]
    fn travel_for_needs_the_weapon_component() {
        let t = NpcCombatTiming::from_rows(vec![(
            584,
            "WP-Jaffa.WP_Staff_Plasma_4A".into(),
            TravelRow::Speed(100.0),
        )]);
        let staff: Vec<String> = ["BS_JaffaMale.BS_JM_Head_00", "WP-Jaffa.WP_Staff_Plasma_4A"]
            .map(String::from)
            .into();
        let ribbon: Vec<String> = vec!["WP-Goauld.WP_Ribbon_Elec_1A".into()];
        assert_eq!(
            t.travel_for(584, &staff),
            Some(ProjectileTravel::Speed(100.0))
        );
        assert_eq!(t.travel_for(584, &ribbon), None);
        assert_eq!(t.travel_for(985, &staff), None);
    }
}
