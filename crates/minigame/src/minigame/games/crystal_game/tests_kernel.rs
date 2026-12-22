//! `crystal_rules_kernel` against the rules it replaced, kept here as they
//! were written before the kernel.

use super::crystal_rules_kernel::{
    click_wins, judge_click, judge_deadlines, ClickVerdict, DeadlineVerdict,
};
use super::setup::{Board, HEIGHT, WIDTH};

/// The old `Board::press`.
fn old_press(cells: &mut [u8], x: usize, y: usize) -> Vec<(u8, u8, u8)> {
    let mut add = |x: usize, y: usize, delta: u8| {
        let i = x * HEIGHT + y;
        cells[i] = (cells[i] + delta) % 6;
        (x as u8, y as u8, cells[i])
    };
    let mut changed = vec![add(x, y, 2)];
    if x > 0 {
        changed.push(add(x - 1, y, 1));
    }
    if y > 0 {
        changed.push(add(x, y - 1, 1));
    }
    if x + 1 < WIDTH {
        changed.push(add(x + 1, y, 1));
    }
    if y + 1 < HEIGHT {
        changed.push(add(x, y + 1, 1));
    }
    changed
}

/// Every cell of the board, pressed on every uniform starting colour and then
/// once more on the uneven board that leaves.
#[test]
fn every_press_matches_the_old_board() {
    for colour in 0..6 {
        for x in 0..WIDTH {
            for y in 0..HEIGHT {
                let mut board = Board::solved();
                board.cells.fill(colour);
                let mut old = board.cells.clone();
                for (px, py) in [(x, y), (y, x % HEIGHT)] {
                    assert_eq!(
                        board.press(px as u8, py as u8),
                        old_press(&mut old, px, py),
                        "({px}, {py}) on {colour}"
                    );
                    assert_eq!(board.cells, old);
                }
            }
        }
    }
}

#[test]
fn a_press_off_the_board_changes_nothing() {
    let mut board = Board::solved();
    for (x, y) in [(14, 0), (0, 13), (255, 255)] {
        assert_eq!(board.press(x, y), vec![]);
    }
    assert_eq!(board, Board::solved());
}

/// The old win test was `board == Board::solved()`: one wrong cell anywhere
/// must stop the win.
#[test]
fn one_unsolved_cell_anywhere_is_not_a_win() {
    assert!(click_wins(true, false, Board::solved().columns_solved()));
    for i in 0..WIDTH * HEIGHT {
        for colour in [0, 1, 2, 4, 5] {
            let mut board = Board::solved();
            board.cells[i] = colour;
            assert!(!click_wins(true, false, board.columns_solved()));
        }
    }
}

#[test]
fn verdicts_match_the_old_branches() {
    for bits in 0..16u8 {
        let [a, b, c, d] = [1, 2, 4, 8].map(|bit| bits & bit != 0);
        let click = if a {
            ClickVerdict::GameOver
        } else if !b {
            ClickVerdict::BadCoordinates
        } else if !c {
            ClickVerdict::FirstClick
        } else {
            ClickVerdict::Played
        };
        assert_eq!(judge_click(a, b, c), click);
        let deadline = if a {
            DeadlineVerdict::GoesOn
        } else if b {
            if c {
                DeadlineVerdict::Timeout
            } else {
                DeadlineVerdict::GoesOn
            }
        } else if d {
            DeadlineVerdict::NoFirstClick
        } else {
            DeadlineVerdict::GoesOn
        };
        assert_eq!(judge_deadlines(a, b, c, d), deadline);
    }
}
