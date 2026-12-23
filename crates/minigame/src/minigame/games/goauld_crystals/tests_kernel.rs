//! `goauld_rules_kernel` against the rules it replaced, kept here as they were
//! written before the kernel.

use super::goauld_rules_kernel::{
    after_swap, are_side_by_side, click_on_red, clock_tick, edge_is_free, edge_to_remove,
    goal_after_removal, goal_on, is_out_of_time, judge_move, line_after_removal, neighbour,
    BoardCell, ClockTick, Edge, MoveKind, RedClick,
};
use super::Goal;

/// The largest board of the game (spec section 4).
const WIDTH: usize = 14;
const HEIGHT: usize = 12;

fn old_neighbours(x: usize, y: usize, w: usize, h: usize) -> Vec<(usize, usize)> {
    let left = x.checked_sub(1).map(|nx| (nx, y));
    let up = y.checked_sub(1).map(|ny| (x, ny));
    let right = (x + 1 < w).then_some((x + 1, y));
    let down = (y + 1 < h).then_some((x, y + 1));
    [left, up, right, down].into_iter().flatten().collect()
}

fn old_goal_on(side: u8, offset: usize, w: usize, h: usize) -> Goal {
    let (x, y) = match side {
        0 => (offset, 0),
        1 => (w - 1, offset),
        2 => (offset, h - 1),
        _ => (0, offset),
    };
    Goal { side, offset, x, y }
}

fn old_edge_is_free(edge: Edge, w: usize, h: usize, goals: [Goal; 2]) -> bool {
    goals.iter().all(|goal| match edge {
        Edge::Top => goal.y != 0,
        Edge::Bottom => goal.y != h - 1,
        Edge::Left => goal.x != 0,
        Edge::Right => goal.x != w - 1,
    })
}

/// Every goal a `w` x `h` board can have.
fn goals(w: usize, h: usize) -> Vec<Goal> {
    (0..4u8)
        .flat_map(|side| {
            let length = if side % 2 == 0 { w } else { h };
            (0..length).map(move |offset| old_goal_on(side, offset, w, h))
        })
        .collect()
}

#[test]
fn neighbours_come_in_the_old_order() {
    for w in 1..=WIDTH {
        for h in 1..=HEIGHT {
            for x in 0..w {
                for y in 0..h {
                    let new: Vec<_> = (0..4)
                        .filter_map(|direction| neighbour(x, y, w, h, direction))
                        .map(|cell| (cell.x, cell.y))
                        .collect();
                    assert_eq!(new, old_neighbours(x, y, w, h), "({x}, {y}) of {w}x{h}");
                }
            }
        }
    }
}

/// Every pair of colours, side by side and apart: path mode, the adjacent swap
/// and the refusals as the old two tests decided them.
#[test]
fn moves_match_the_old_path_and_swap_tests() {
    for a in 0..=5u8 {
        for b in 0..=5u8 {
            for side_by_side in [false, true] {
                let old = if (a == 1 && b == 0) || (a == 0 && b == 1) {
                    MoveKind::AlongPath
                } else if side_by_side && a <= 2 && b <= 2 {
                    MoveKind::Swap
                } else {
                    MoveKind::Refused
                };
                assert_eq!(
                    judge_move(a, b, side_by_side),
                    old,
                    "{a} {b} {side_by_side}"
                );
            }
        }
    }
    for i in 0..WIDTH * HEIGHT {
        for j in 0..WIDTH * HEIGHT {
            let [a, b] = [i, j].map(|k| BoardCell {
                x: k / HEIGHT,
                y: k % HEIGHT,
            });
            let distance = a.x.abs_diff(b.x) + a.y.abs_diff(b.y);
            assert_eq!(are_side_by_side(a, b), distance == 1);
        }
    }
}

#[test]
fn swaps_and_red_clicks_match_the_old_counters() {
    for colour in 0..=5u8 {
        for left in 0..4u32 {
            let (mut old_colour, mut old_left) = (colour, left);
            if old_colour == 2 {
                if old_left > 0 {
                    old_left -= 1;
                } else {
                    old_colour = 3;
                }
            }
            let new = after_swap(colour, left);
            assert_eq!((new.colour, new.free_yellow_moves), (old_colour, old_left));
            for remove in 0..4u32 {
                let old = if left > 0 && colour == 4 {
                    RedClick::TurnsYellow
                } else if remove > 0 && colour == 4 {
                    RedClick::Removed
                } else {
                    RedClick::Unchanged
                };
                assert_eq!(click_on_red(colour, left, remove), old);
            }
        }
    }
}

/// Every pair of goals on several board sizes, and both removal orders: the
/// edge that goes, and where both goals and every other line end up.
#[test]
fn removed_edges_and_moved_goals_match_the_old_rules() {
    for (w, h) in [(WIDTH, HEIGHT), (5, 4), (3, 3), (2, 2)] {
        for start in goals(w, h) {
            assert_eq!(goal_on(start.side, start.offset, w, h), start);
            for finish in goals(w, h) {
                let [a, b] = [start, finish].map(|goal| BoardCell {
                    x: goal.x,
                    y: goal.y,
                });
                let free = |edge| edge_is_free(edge, w, h, a, b);
                for (top_first, order) in [
                    (false, [Edge::Bottom, Edge::Top, Edge::Left, Edge::Right]),
                    (true, [Edge::Top, Edge::Bottom, Edge::Right, Edge::Left]),
                ] {
                    let old = order
                        .into_iter()
                        .find(|&edge| old_edge_is_free(edge, w, h, [start, finish]));
                    let new = edge_to_remove(
                        top_first,
                        free(Edge::Top),
                        free(Edge::Bottom),
                        free(Edge::Left),
                        free(Edge::Right),
                    );
                    assert_eq!(new, old, "{start:?} {finish:?} of {w}x{h}");
                    let Some(edge) = new else { continue };
                    let (row, index) = match edge {
                        Edge::Top => (true, 0),
                        Edge::Bottom => (true, h - 1),
                        Edge::Left => (false, 0),
                        Edge::Right => (false, w - 1),
                    };
                    let (new_w, new_h) = if row { (w, h - 1) } else { (w - 1, h) };
                    for goal in [start, finish] {
                        let mut offset = goal.offset;
                        if (goal.side == 1 || goal.side == 3) == row && offset > index {
                            offset -= 1;
                        }
                        let old = old_goal_on(goal.side, offset, new_w, new_h);
                        assert_eq!(goal_after_removal(goal, w, h, row, index), Ok(old));
                    }
                }
            }
        }
    }
    for line in 0..WIDTH {
        for index in 0..WIDTH {
            let old = (line != index).then(|| if line > index { line - 1 } else { line });
            assert_eq!(line_after_removal(line, index), old);
        }
    }
}

#[test]
fn the_clock_matches_the_old_branches() {
    for clock in 0..5u32 {
        for ticks_left in 0..5u32 {
            let old = match clock {
                1 => ClockTick::CountsDown,
                2 | 3 => match ticks_left.saturating_sub(1) {
                    0 => ClockTick::Resumes,
                    left => ClockTick::Held(left),
                },
                _ => ClockTick::Stopped,
            };
            assert_eq!(clock_tick(clock, ticks_left), old);
        }
        for bits in 0..32u8 {
            let [ended, spent, passed, clicked, waited] =
                [1, 2, 4, 8, 16].map(|bit| bits & bit != 0);
            // Both callers had already returned for a game that had ended.
            let old = !ended && ((clock == 1 && (spent || passed)) || (!clicked && waited));
            assert_eq!(
                is_out_of_time(ended, clock, spent, passed, clicked, waited),
                old
            );
        }
    }
}
