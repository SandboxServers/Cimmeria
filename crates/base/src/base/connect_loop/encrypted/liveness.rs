//! Which client datagrams prove the client is still alive.
//!
//! `last_recv` is the tick-sync loop's inactivity clock: 60 s without a
//! refresh and the session is reaped. A refresh must come from the client,
//! not from someone who can put bytes on the wire with its source address:
//!
//! - **Forged or garbage datagrams** fail the HMAC and never get here.
//! - **Replayed datagrams** pass the HMAC (a sniffer captured them whole).
//!   So passing decryption is not enough: the datagram must also do
//!   something the session has not seen before.
//!
//! A decrypted datagram refreshes the clock when any of these holds:
//!
//! 1. It is reliable and the channel's receive gate accepted it as new
//!    (`InOrder` or `Buffered`). A replay is `Duplicate`, and a far-ahead
//!    forgery cannot be built without the key.
//! 2. Its ACK footer retired at least one of our outstanding reliable
//!    packets. A replayed ACK names a packet already retired.
//! 3. It is unreliable and its sequence number is newer than any unreliable
//!    sequence the session has seen ([`UnreliableHighWater`]). The client
//!    numbers its unreliable packets on their own counter, apart from the
//!    reliable one (`docs/drafts/spec/mercury-wire-format.md`, the
//!    receiver's unreliable dedup at `ChannelInternal+0x128`), so its
//!    position updates and per-tick bundles advance it and a replay does
//!    not. An idle in-world client sends about six of these a second
//!    (`reference_client_idle_send_cadence`), so it never goes stale.
//!
//! A datagram with none of these (a replay, a duplicate retransmit, an
//! unsequenced unreliable packet) is still processed as before. It just
//! does not keep the session alive.

use std::time::Instant;

use cimmeria_mercury::channel::RxOutcome;

use super::super::super::ConnectedClientState;
use super::liveness_kernel::{self, Receipt};

/// The newest unreliable sequence number the session has seen, kept in its
/// extensions. Absent until the first sequenced unreliable packet.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(super) struct UnreliableHighWater(pub(super) u32);

/// Whether one decrypted datagram proves the client is alive, updating the
/// unreliable high-water mark as a side effect. `outcome` is the receive
/// gate's verdict (`None` when the gate rejected the packet), and
/// `unreliable_seq` the sequence of an unreliable packet. The rule is verified
/// in `liveness_kernel.pf`.
fn is_fresh(
    state: &mut ConnectedClientState,
    outcome: Option<RxOutcome>,
    unreliable_seq: Option<u32>,
    acks_retired: usize,
) -> bool {
    let receipt = match outcome {
        Some(RxOutcome::InOrder | RxOutcome::Buffered) => Receipt::NewReliable,
        Some(RxOutcome::Unordered) => Receipt::Unreliable(unreliable_seq),
        Some(RxOutcome::Duplicate | RxOutcome::OutOfWindow) | None => Receipt::Stale,
    };
    let newest = state.extensions.get::<UnreliableHighWater>().map(|h| h.0);
    let verdict = liveness_kernel::judge(receipt, acks_retired, newest);
    if let Some(mark) = verdict.new_mark {
        state.extensions.insert(UnreliableHighWater(mark));
    }
    verdict.fresh
}

/// Refresh the session's `last_recv` when the datagram is fresh (see the
/// module doc). Called under the `connected` lock, once per decrypted
/// datagram, after the receive gate.
pub(super) fn record(
    state: &mut ConnectedClientState,
    outcome: Option<RxOutcome>,
    unreliable_seq: Option<u32>,
    acks_retired: usize,
) {
    if is_fresh(state, outcome, unreliable_seq, acks_retired) {
        if let Ok(mut at) = state.last_recv.lock() {
            *at = Instant::now();
        }
    }
}

/// The rule against the plain Rust it replaced, copied here as the reference.
#[cfg(test)]
mod tests {
    use cimmeria_mercury::packet::SEQUENCE_MASK;

    use super::liveness_kernel::{judge, seq_after, Receipt};

    fn old_seq_after(seq: u32, prev: u32) -> bool {
        let ahead = seq.wrapping_sub(prev) & SEQUENCE_MASK;
        ahead != 0 && ahead < SEQUENCE_MASK.div_ceil(2)
    }

    /// Returns (fresh, the mark stored).
    fn old_judge(receipt: Receipt, acks: usize, newest: Option<u32>) -> (bool, Option<u32>) {
        let mut fresh = acks > 0;
        let mut mark = None;
        match receipt {
            Receipt::NewReliable => fresh = true,
            Receipt::Unreliable(seq) => {
                if let Some(seq) = seq.map(|s| s & SEQUENCE_MASK) {
                    if newest.is_none_or(|high| old_seq_after(seq, high)) {
                        mark = Some(seq);
                        fresh = true;
                    }
                }
            }
            Receipt::Stale => {}
        }
        (fresh, mark)
    }

    const HALF: u32 = 1 << 27;

    fn edges() -> Vec<u32> {
        [0, 1, 2, HALF, SEQUENCE_MASK, SEQUENCE_MASK + 1, u32::MAX]
            .into_iter()
            .flat_map(|n| [n.wrapping_sub(1), n, n.wrapping_add(1)])
            .collect()
    }

    #[test]
    fn sequence_comparison_wraps() {
        assert!(seq_after(1, 0));
        assert!(!seq_after(0, 0));
        assert!(!seq_after(0, 1));
        assert!(
            seq_after(0, SEQUENCE_MASK),
            "0 follows the top of the space"
        );
        assert!(!seq_after(SEQUENCE_MASK, 0));
    }

    #[test]
    fn the_verified_rule_matches_the_old_one() {
        for a in edges() {
            for b in edges() {
                assert_eq!(seq_after(a, b), old_seq_after(a, b), "{a:#x} {b:#x}");
            }
        }
        let receipts = edges()
            .into_iter()
            .map(|seq| Receipt::Unreliable(Some(seq)))
            .chain([
                Receipt::Unreliable(None),
                Receipt::NewReliable,
                Receipt::Stale,
            ]);
        for receipt in receipts {
            for newest in edges().into_iter().map(Some).chain([None]) {
                for acks in [0, 1, usize::MAX] {
                    let new = judge(receipt, acks, newest);
                    assert_eq!(
                        (new.fresh, new.new_mark),
                        old_judge(receipt, acks, newest),
                        "{receipt:?} after {newest:?}, {acks} acks"
                    );
                }
            }
        }
    }
}
