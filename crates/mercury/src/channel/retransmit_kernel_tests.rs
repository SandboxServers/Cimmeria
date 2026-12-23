//! `retransmit_kernel` against the rules it replaced, kept here as they were
//! written before the kernel.

use super::retransmit_kernel::{is_peer_gone, judge_unacked, ResendVerdict};
use crate::consts;

#[test]
fn unacked_packets_are_judged_as_before() {
    let counts = [0, 1, 2, 19, 20, 21, u32::MAX];
    let caps = [None, Some(0), Some(1), Some(20), Some(u32::MAX)];
    for expired in [false, true] {
        for resent in counts {
            for cap in caps {
                let old = if !expired {
                    ResendVerdict::Waits
                } else if cap.is_some_and(|cap| resent >= cap) {
                    ResendVerdict::GiveUp
                } else {
                    ResendVerdict::Resend
                };
                assert_eq!(judge_unacked(expired, resent, cap), old);
            }
        }
    }
}

/// The old test asked whether any packet was over the limit, the new one
/// whether the most resent one is.
#[test]
fn a_peer_is_gone_exactly_when_it_was() {
    let limit = consts::MAX_RETRIES;
    let dead = consts::MERCURY_PEER_DEAD_MS;
    let windows: [&[u32]; 6] = [
        &[],
        &[0, 0],
        &[limit],
        &[0, limit + 1, 3],
        &[limit, limit, limit],
        &[u32::MAX],
    ];
    for window in windows {
        for idle in [0, dead - 1, dead, dead + 1, u64::MAX] {
            let old = window.iter().any(|&count| count > limit) || idle > dead;
            let most = window.iter().copied().max().unwrap_or(0);
            assert_eq!(
                is_peer_gone(most, limit, idle, dead),
                old,
                "{window:?}, {idle} ms"
            );
        }
    }
}
