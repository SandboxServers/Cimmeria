//! NPC combat timing data owned by the space manager (D-NM6, NM-A16).
//!
//! The loader fills `projectile_travel` at startup; NM-A17 reads it to hold an
//! NPC projectile's damage until impact.

use std::collections::HashMap;
use std::time::Duration;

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
                Duration::from_secs_f64(f64::from(distance_m) / f64::from(s))
            }
            Self::Speed(_) => Duration::ZERO,
            Self::Fixed(d) => d,
        }
    }
}

impl NpcCombatTiming {
    /// Build from the loader's rows (`resources.npc_projectile_travel`).
    pub fn from_rows(rows: HashMap<i32, TravelRow>) -> Self {
        let projectile_travel = rows
            .into_iter()
            .map(|(id, row)| {
                let t = match row {
                    TravelRow::Speed(s) => ProjectileTravel::Speed(s),
                    TravelRow::Fixed(d) => ProjectileTravel::Fixed(d),
                };
                (id, t)
            })
            .collect();
        Self { projectile_travel }
    }
}

/// Per-ability combat timing rows. Abilities without a row keep immediate damage.
#[derive(Debug, Default)]
pub struct NpcCombatTiming {
    /// ability_id -> projectile travel, from `resources.npc_projectile_travel`.
    pub projectile_travel: HashMap<i32, ProjectileTravel>,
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
}
