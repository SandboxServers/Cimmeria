//! The proven condition comparisons against copies of the Rust rules they
//! replaced.

use super::condition_kernel::*;
use super::ComparisonOp;

const OPS: [ComparisonOp; 6] = [
    ComparisonOp::Eq,
    ComparisonOp::Neq,
    ComparisonOp::Gte,
    ComparisonOp::Lte,
    ComparisonOp::Gt,
    ComparisonOp::Lt,
];
const VALUES: [i64; 6] = [i64::MIN, -1, 0, 1, 57, i64::MAX];

#[test]
fn comparisons_match_the_old_rules() {
    for op in &OPS {
        for a in VALUES {
            for b in VALUES {
                let old = match op {
                    ComparisonOp::Eq => a == b,
                    ComparisonOp::Neq => a != b,
                    ComparisonOp::Gte => a >= b,
                    ComparisonOp::Lte => a <= b,
                    ComparisonOp::Gt => a > b,
                    ComparisonOp::Lt => a < b,
                };
                assert_eq!(compare(op.into(), a, b), old, "{a} {op:?} {b}");
            }
        }
        for same in [false, true] {
            let old = match op {
                ComparisonOp::Eq => same,
                ComparisonOp::Neq => !same,
                _ => false,
            };
            assert_eq!(compare_unordered(op.into(), Some(same)), old);
        }
        assert!(!compare_unordered(op.into(), None));
    }
}

#[test]
fn below_max_matches_the_old_rule() {
    let options = VALUES.map(Some).into_iter().chain([None]);
    for cur in options.clone() {
        for max in options.clone() {
            let old = match (cur, max) {
                (Some(c), Some(m)) => c < m,
                _ => false,
            };
            assert_eq!(below_max(cur, max), old);
        }
    }
}
