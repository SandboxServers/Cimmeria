//! `livewire_rules_kernel` against the rules it replaced, kept here as they
//! were written before the kernel.

use super::*;

/// The old `processmove` checks: the refusal, or `None` for a cut.
fn old_refusal(
    started: bool,
    wire: Option<(char, bool)>,
    playfield_active: bool,
) -> Option<CutVerdict> {
    if !started {
        return Some(CutVerdict::NotStarted);
    }
    let Some((prefix, cut)) = wire else {
        return Some(CutVerdict::UnknownWire);
    };
    if cut {
        return Some(CutVerdict::AlreadyCut);
    }
    if prefix == 'p' && !playfield_active {
        return Some(CutVerdict::PlayfieldInactive);
    }
    (!matches!(prefix, 'g' | 'p' | 'o' | 'm')).then_some(CutVerdict::UnknownKind)
}

#[test]
fn cuts_match_the_old_checks() {
    for bits in 0..8u8 {
        let [started, cut, active] = [1, 2, 4].map(|bit| bits & bit != 0);
        assert_eq!(
            judge_cut(started, None, cut, active),
            old_refusal(started, None, active).expect("no wire is always refused")
        );
        for prefix in ['g', 'p', 'm', 'o', 'x'] {
            let taken = match prefix {
                'g' => CutVerdict::CutsGoal,
                'p' => CutVerdict::CutsPlayfield,
                'm' => CutVerdict::CutsMoving,
                _ => CutVerdict::CutsObstacle,
            };
            let old = old_refusal(started, Some((prefix, cut)), active).unwrap_or(taken);
            let kind = wire_kind(&format!("{prefix}1"));
            assert_eq!(judge_cut(started, Some(kind), cut, active), old);
        }
    }
    assert_eq!(wire_kind(""), WireKind::Other);
}

#[test]
fn goals_are_counted_and_won_as_before() {
    for goals in 0..8 {
        for cut in 0..8 {
            for is_goal in [false, true] {
                let mut old = cut;
                if is_goal {
                    old += 1;
                }
                let new = after_cut(cut, goals, is_goal);
                assert_eq!((new.cut, new.won), (old, old == goals));
            }
        }
    }
}
