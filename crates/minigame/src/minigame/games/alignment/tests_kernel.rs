//! The Alignment kernels against the rules they replaced, kept here as they
//! were written before the kernels.

use super::alignment_rules_kernel::{
    add_points, bonus_seconds, goals_met, judge_tick, judge_victory, piece_points, rarest_type,
    TickVerdict, VictoryVerdict,
};
use super::hex_board_kernel::{
    are_touching, clone_steps, hex_step, moved, opposite, turned, HexCell, HexStep,
};
use super::moves_gravity::{slide_step, walk_step};
use super::*;

type Pos = (i64, i64);

const OFFSETS_EVEN: [(i32, i32); 6] = [(-1, 0), (-1, 1), (0, 1), (1, 0), (0, -1), (-1, -1)];
const OFFSETS_ODD: [(i32, i32); 6] = [(-1, 0), (0, 1), (1, 1), (1, 0), (1, -1), (0, -1)];

fn is_even(y: i64) -> bool {
    y.rem_euclid(2) == 0
}

fn old_neighbour(size: usize, x: usize, y: usize, n: usize) -> Option<(usize, usize)> {
    let offsets = if y.is_multiple_of(2) {
        OFFSETS_EVEN
    } else {
        OFFSETS_ODD
    };
    let nx = x as i32 + offsets[n].0;
    let ny = y as i32 + offsets[n].1;
    if nx < 0 || ny < 0 {
        return None;
    }
    let (nx, ny) = (nx as usize, ny as usize);
    (nx < size && ny < size).then_some((nx, ny))
}

fn old_slide_step(d: u8, (x, y): Pos) -> Pos {
    let even = is_even(y);
    match d {
        0 => (x + 1, y),
        1 if even => (x, y - 1),
        1 => (x + 1, y - 1),
        2 if even => (x - 1, y - 1),
        2 => (x, y - 1),
        3 => (x - 1, y),
        4 if even => (x - 1, y + 1),
        4 => (x, y + 1),
        5 if even => (x, y + 1),
        _ => (x + 1, y + 1),
    }
}

fn old_walk_step(d: u8, (x, y): Pos) -> Pos {
    let up = |even_dx: i64, odd_dx: i64| (x + if is_even(y + 1) { even_dx } else { odd_dx }, y + 1);
    let down =
        |even_dx: i64, odd_dx: i64| (x + if is_even(y - 1) { even_dx } else { odd_dx }, y - 1);
    match d {
        0 => (x - 1, y),
        1 => up(0, -1),
        2 => up(1, 0),
        3 => (x + 1, y),
        4 => down(1, 0),
        _ => down(0, -1),
    }
}

fn old_clone_sources(d: u8, (x, y): Pos) -> (Pos, Pos) {
    let even = is_even(y);
    match d {
        0 => ((x + 1, y), (x + 1, y)),
        1 if even => ((x, y - 1), (x, y - 1)),
        1 => ((x - 1, y - 1), (x - 1, y - 1)),
        2 => {
            let test = if even { (x - 1, y - 1) } else { (x, y - 1) };
            (test, (x, y - 1))
        }
        3 => ((x - 1, y), (x - 1, y)),
        4 if even => ((x - 1, y + 1), (x - 1, y + 1)),
        4 => ((x, y + 1), (x, y + 1)),
        5 => {
            let copy = if even { (x, y + 1) } else { (x + 1, y + 1) };
            ((x + 1, y), copy)
        }
        _ => ((x, y), (x, y)),
    }
}

/// Every cell and direction of every board size the tiers use.
#[test]
fn neighbours_and_touching_match_the_old_offset_tables() {
    for size in [8, 9, 10] {
        let board = vec![vec![Piece::plain(1); size]; size];
        for x in 0..size {
            for y in 0..size {
                let mut around = Vec::new();
                for n in 0..6 {
                    let old = old_neighbour(size, x, y, n);
                    assert_eq!(setup::neighbour(&board, x, y, n), old, "({x}, {y}) {n}");
                    around.extend(old);
                }
                for bx in 0..size {
                    for by in 0..size {
                        assert_eq!(
                            are_touching(HexCell { x, y }, HexCell { x: bx, y: by }),
                            around.contains(&(bx, by)),
                            "({x}, {y}) and ({bx}, {by})"
                        );
                    }
                }
            }
        }
    }
}

/// The walks and the clones also start from cells just off the board.
#[test]
fn walks_slides_and_clones_match_the_old_tables() {
    for d in 0..6 {
        for x in -5..15 {
            for y in -5..15 {
                let pos = (x, y);
                assert_eq!(walk_step(d, pos), old_walk_step(d, pos), "walk {d} {pos:?}");
                assert_eq!(
                    slide_step(d, pos),
                    old_slide_step(d, pos),
                    "slide {d} {pos:?}"
                );
                let steps = clone_steps(d, is_even(y));
                let at = |step: HexStep| (x + i64::from(step.dx), y + i64::from(step.dy));
                assert_eq!(
                    (at(steps.test), at(steps.copy)),
                    old_clone_sources(d, pos),
                    "clone {d} {pos:?}"
                );
            }
        }
    }
    assert_eq!(opposite(6), 6);
    assert_eq!(hex_step(6, true), HexStep { dx: 0, dy: 0 });
}

#[test]
fn a_step_never_leaves_the_board_or_wraps() {
    assert_eq!(moved(0, -1, 8), None);
    assert_eq!(moved(7, 1, 8), None);
    assert_eq!(moved(usize::MAX, 1, 8), None);
    assert_eq!(moved(0, 1, usize::MAX), None);
    assert_eq!(moved(6, 1, 8), Some(7));
}

#[test]
fn turns_match_the_old_rotations() {
    let [p1, p2, p3] = [10, 20, 30];
    assert_eq!(turned(1).map(|from| [p1, p2, p3][from]), [p3, p1, p2]);
    assert_eq!(turned(2).map(|from| [p1, p2, p3][from]), [p2, p3, p1]);
}

/// More pieces than fifty full boards could hold, and every cascade count that
/// has its own multiplier.
#[test]
fn points_and_bonus_match_the_old_float_tables() {
    let multipliers = [1.0, 1.5, 3.0, 5.0, 10.0];
    let bonuses = [0.0, 2.0, 5.0, 8.0, 12.0];
    for cascades in 0..12u32 {
        let step = (cascades as usize).min(4);
        assert_eq!(f64::from(bonus_seconds(cascades)), bonuses[step]);
        for count in 0..5000u32 {
            let old = (f64::from(count) * multipliers[step]).floor() as u32;
            assert_eq!(piece_points(count, cascades), old, "{count} x {cascades}");
        }
    }
    assert_eq!(add_points(40, 2), 42);
    assert_eq!(add_points(u32::MAX, 1), u32::MAX);
}

/// Every goal table, with each score just under, on and over its total.
#[test]
fn goals_met_matches_the_old_zip() {
    for tier in 1..=4 {
        for level in 0..=10 {
            let totals = setup::goal_totals(tier, level);
            for pattern in 0..3usize.pow(totals.len() as u32) {
                let scores: Vec<u32> = totals
                    .iter()
                    .enumerate()
                    .map(|(i, total)| total + (pattern / 3usize.pow(i as u32) % 3) as u32 - 1)
                    .collect();
                let old = scores
                    .iter()
                    .zip(&totals)
                    .all(|(score, total)| score >= total);
                assert_eq!(goals_met(&scores, &totals), old, "{scores:?} of {totals:?}");
            }
        }
    }
}

#[test]
fn ticks_and_victories_match_the_old_branches() {
    for paused in (0..260).chain([u32::MAX - 1]) {
        for (over, running) in [(false, false), (false, true), (true, false), (true, true)] {
            let old = if over {
                TickVerdict::TimeUp
            } else if running {
                TickVerdict::CountsDown
            } else if paused + 1 >= 240 {
                TickVerdict::TimeUp
            } else {
                TickVerdict::Paused(paused + 1)
            };
            assert_eq!(judge_tick(over, running, paused), old);
        }
    }
    for phase in [
        Phase::Ready,
        Phase::AwaitCascade,
        Phase::AwaitCheck,
        Phase::AwaitScore,
        Phase::Ended,
    ] {
        for armed in [false, true] {
            let old = if !armed {
                VictoryVerdict::NotEarned
            } else if phase != Phase::Ready {
                VictoryVerdict::NotReady
            } else {
                VictoryVerdict::Won
            };
            assert_eq!(judge_victory(armed, phase), old);
        }
        // Which commands each phase takes, as the old equality checks had it.
        for (command, needed) in [
            (Command::Swap, Phase::Ready),
            (Command::Hint, Phase::Ready),
            (Command::Ability, Phase::Ready),
            (Command::Cascade, Phase::AwaitCascade),
            (Command::CheckForCascade, Phase::AwaitCheck),
            (Command::Score, Phase::AwaitScore),
        ] {
            assert_eq!(takes(phase, command), phase == needed);
        }
    }
}

#[test]
fn drops_and_the_rarest_type_match_the_old_rules() {
    for drop in 0..6 {
        for scored in [false, true] {
            let old = match drop {
                5 => 0,
                index if scored => index + 1,
                index => index,
            };
            assert_eq!(next_drop(drop, scored), old);
        }
    }
    // Counts 0 to 2 for all eight types: every tie and every missing type.
    for pattern in 0..3u32.pow(8) {
        let mut counts = [7u32; 10];
        for (digit, count) in (0..8).zip(&mut counts[1..=8]) {
            *count = pattern / 3u32.pow(digit) % 3;
        }
        let mut least: Option<(usize, u32)> = None;
        for (kind, &count) in counts.iter().enumerate().take(9).skip(1) {
            if count > 0 && least.is_none_or(|(_, best)| count < best) {
                least = Some((kind, count));
            }
        }
        assert_eq!(
            rarest_type(counts),
            least.map(|(kind, _)| kind),
            "{counts:?}"
        );
    }
}

/// Every held mask and bit, for the ability kernel both games share.
#[test]
fn spending_an_ability_matches_the_old_masks() {
    use super::super::ability_kernel::spend_ability;
    for held in (0..1u32 << 15).chain([u32::MAX, 1 << 31, 0xFFFF_8000]) {
        for bit in 0..15 {
            let mask = 1u32 << bit;
            let old = (held & mask != 0).then_some(held & !mask);
            assert_eq!(spend_ability(held, mask), old, "bit {bit} of {held:#x}");
        }
    }
}
