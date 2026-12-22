//! The proven armour step against the arithmetic it replaced.

use super::armour_kernel::{armour_rating, damage_after_armour};
use super::{resolve_damage, QrResult};
use cimmeria_entity::abilities::{
    DT_ENERGY, DT_HAZMAT, DT_PHYSICAL, DT_PSIONIC, DT_UNTYPED, RC_HIT,
};
use cimmeria_entity::stats::{
    StatList, DAMAGE, ENERGY_AF, ENERGY_DENSITY, FORTITUDE, HAZMAT_AF, HAZMAT_DENSITY, HEALTH,
    HEALTH_RES, MITIGATION, PENETRATION, PHYSICAL_AF, PHYSICAL_DENSITY, PSIONIC_AF,
    PSIONIC_DENSITY,
};

const EDGES: [i32; 13] = [
    i32::MIN,
    i32::MIN + 1,
    -50_001,
    -100,
    -1,
    0,
    1,
    2,
    100,
    50_000,
    1 << 30,
    i32::MAX - 1,
    i32::MAX,
];

/// Same result as `(rolled - mitigated).max(0)` and `factor + density`
/// wherever those did not overflow.
fn check_pair(a: i32, b: i32) {
    if let Some(left) = a.checked_sub(b) {
        assert_eq!(damage_after_armour(a, b), left.max(0), "{a} - {b}");
    }
    if let Some(sum) = a.checked_add(b) {
        assert_eq!(armour_rating(a, b), sum, "{a} + {b}");
    }
}

#[test]
fn the_kernel_matches_plain_arithmetic() {
    for a in -1500..=1500 {
        for b in -1500..=1500 {
            check_pair(a, b);
        }
    }
    for a in EDGES {
        for b in EDGES.into_iter().chain(-1500..=1500) {
            check_pair(a, b);
            check_pair(b, a);
        }
    }
}

/// A plain subtraction wraps here in a release build: the resisted hit would
/// deal two billion damage and the huge one none.
#[test]
fn an_overflowing_step_stops_at_the_limit() {
    assert_eq!(damage_after_armour(i32::MIN, 1), 0);
    assert_eq!(damage_after_armour(i32::MAX, -1), i32::MAX);
    assert_eq!(armour_rating(i32::MAX, 1), i32::MAX);
    assert_eq!(armour_rating(i32::MIN, -1), i32::MIN);
}

/// One target and shooter, by the stats the armour step and its input read.
#[derive(Debug, Clone, Copy)]
struct Fixture {
    factor: i32,
    density: i32,
    mitigation: i32,
    penetration: i32,
    /// Fortitude and health resistance.
    resist: (i32, i32),
    damage_bonus: i32,
}

const PLAIN: Fixture = Fixture {
    factor: 0,
    density: 0,
    mitigation: 0,
    penetration: 0,
    resist: (0, 0),
    damage_bonus: 0,
};

fn set(stats: &mut StatList, id: i32, value: i32) {
    stats.get_mut(id).unwrap().update(i32::MIN, value, i32::MAX);
}

impl Fixture {
    fn stats(&self, factor_id: i32, density_id: i32) -> (StatList, StatList) {
        let (mut attacker, mut defender) = (StatList::new(), StatList::new());
        set(&mut attacker, DAMAGE, self.damage_bonus);
        set(&mut attacker, PENETRATION, self.penetration);
        set(&mut defender, factor_id, self.factor);
        set(&mut defender, density_id, self.density);
        set(&mut defender, MITIGATION, self.mitigation);
        set(&mut defender, FORTITUDE, self.resist.0);
        set(&mut defender, HEALTH_RES, self.resist.1);
        (attacker, defender)
    }

    /// The pipeline up to absorption as it was before the kernel, or `None`
    /// where its `i32` arithmetic overflowed.
    fn old_damage(
        &self,
        typed: bool,
        roll: &QrResult,
        base: i32,
        scale: f64,
        mult: f64,
    ) -> Option<i32> {
        let raw = base as f64 * roll.qr_rand * 2.0;
        if raw <= 0.0 {
            return Some(0);
        }
        let damage_bonus = self.damage_bonus as f64 / 100.0 + 1.0;
        let stat_resist = self.resist.0 as f64 * 0.01 + self.resist.1 as f64 * 0.01;
        let af = if typed {
            self.factor.checked_add(self.density)?
        } else {
            0
        };
        let (miti, pen) = (self.mitigation as f64, self.penetration as f64);
        let mult = if mult > 0.0 && mult.is_finite() {
            mult
        } else {
            1.0
        };
        let af_mitigation = (af as f64 * (miti - pen).max(0.0) / 100.0 / mult).round() as i32;
        let res_damage = raw * damage_bonus * (1.0 - stat_resist);
        let qr_damage = (res_damage * (1.0 + roll.qr) * scale).round() as i32;
        Some(qr_damage.checked_sub(af_mitigation)?.max(0))
    }
}

/// What an unshielded target with `i32::MAX` health loses.
fn new_damage(
    (attacker, defender): &mut (StatList, StatList),
    damage_type: i8,
    roll: &QrResult,
    base: i32,
    scale: f64,
    mult: f64,
) -> i32 {
    defender
        .get_mut(HEALTH)
        .unwrap()
        .update(0, i32::MAX, i32::MAX);
    resolve_damage(
        roll,
        base,
        scale,
        mult,
        damage_type,
        HEALTH,
        attacker,
        defender,
    )
    .dealt
}

/// `resolve_damage` deals what it dealt before, over a grid of rolls, bases,
/// scales, penetration multipliers and stats, NaN and infinities included.
#[test]
fn the_pipeline_deals_the_same_damage() {
    let fixtures = [
        PLAIN,
        Fixture {
            factor: 40,
            mitigation: 15,
            ..PLAIN
        },
        Fixture {
            factor: 50_000,
            density: 7,
            mitigation: 100,
            penetration: -100,
            resist: (10, 50),
            damage_bonus: 100,
        },
        Fixture {
            factor: 333,
            mitigation: 25,
            penetration: 10,
            resist: (3, 0),
            damage_bonus: -37,
            ..PLAIN
        },
        // Resists more than everything: the roll goes negative.
        Fixture {
            factor: 200,
            mitigation: 50,
            resist: (7, 2000),
            ..PLAIN
        },
        // A negative rating adds damage. No shipped stat can go there.
        Fixture {
            factor: -500,
            density: 20,
            mitigation: 30,
            ..PLAIN
        },
        Fixture {
            factor: i32::MAX,
            mitigation: 1000,
            ..PLAIN
        },
    ];
    let (inf, nan) = (f64::INFINITY, f64::NAN);
    let (mut compared, mut landed, mut overflowed) = (0u32, 0u32, 0u32);
    for f in fixtures {
        let mut stats = f.stats(PHYSICAL_AF, PHYSICAL_DENSITY);
        for qr_rand in [0.0, 1e-9, 0.07, 0.2, 0.5, 0.8125, 1.0, inf, nan] {
            for qr in [-3.0, -1.0, -0.35, 0.0, 0.1, 1.43, 5.0, inf, nan] {
                let roll = QrResult {
                    qr_rand,
                    result_code: RC_HIT,
                    qr,
                };
                for base in [i32::MIN, 0, 1, 7, 100, 4875, 50_000, i32::MAX] {
                    for scale in [0.0, 0.4, 0.745, 0.9, 1.0, 1.25, inf, nan] {
                        for mult in [0.0, 0.5, 0.75, 1.0, 1.1, 2.0, 1e-30, inf, nan] {
                            let new = new_damage(&mut stats, DT_PHYSICAL, &roll, base, scale, mult);
                            let Some(old) = f.old_damage(true, &roll, base, scale, mult) else {
                                overflowed += 1;
                                continue;
                            };
                            assert_eq!(
                                new, old,
                                "{f:?} rand={qr_rand} qr={qr} base={base} scale={scale} mult={mult}"
                            );
                            compared += 1;
                            landed += u32::from(old > 0);
                        }
                    }
                }
            }
        }
    }
    println!("compared {compared}, landed {landed}, old code overflowed {overflowed}");
    assert!(landed > 50_000 && compared > 300_000);
}

/// Each damage type still reads its own armour pair, and untyped none.
#[test]
fn each_damage_type_reads_its_own_armour() {
    let f = Fixture {
        factor: 300,
        density: 45,
        mitigation: 20,
        ..PLAIN
    };
    let pairs = [
        (DT_PHYSICAL, PHYSICAL_AF, PHYSICAL_DENSITY),
        (DT_ENERGY, ENERGY_AF, ENERGY_DENSITY),
        (DT_HAZMAT, HAZMAT_AF, HAZMAT_DENSITY),
        (DT_PSIONIC, PSIONIC_AF, PSIONIC_DENSITY),
    ];
    let roll = QrResult {
        qr_rand: 0.5,
        result_code: RC_HIT,
        qr: 0.0,
    };
    for (_, factor_id, density_id) in pairs {
        let mut stats = f.stats(factor_id, density_id);
        for (hit, hit_factor, _) in pairs.into_iter().chain([(DT_UNTYPED, 0, 0)]) {
            let old = f
                .old_damage(hit_factor == factor_id, &roll, 100, 1.0, 1.0)
                .unwrap();
            let new = new_damage(&mut stats, hit, &roll, 100, 1.0, 1.0);
            assert_eq!(new, old, "type {hit} against armour {factor_id}");
        }
    }
}
