//! Inbound ACK processing — how the transmit side learns a reliable packet
//! arrived — and the transmit-hole watchdog.
//!
//! # One ACK names one packet
//!
//! The SGW client queues an ACK for every reliable packet that carries a
//! valid sequence number, *before* it decides whether to deliver, buffer or
//! drop the packet: `UnAckedHandler::queueAckForPacket`
//! (`ghidra://SGW.exe@0x0158cba0`) inserts the sequence into its ack set
//! (`FUN_0157ac40(this + 0x9c, seq)`) ahead of the `inSeqAt` comparison. So
//! a packet buffered behind a gap is acked while the gap itself is not.
//!
//! The Lomiada capture (`debug/lomiada-broke-in-hallway02/`) shows it on
//! the wire. Server packet #1148 never arrived. About 100 ms later the
//! client acked #1149, then #1150..#1155 in one footer, and so on up to
//! #1358, while its own log read `Buffering packet #1149 above #1148`
//! through `#1358 above #1148`.
//!
//! An ACK is therefore **not** cumulative on a client channel. Reading one
//! as "everything up to N arrived" retires the packet the client is waiting
//! for: the ACK for #1149 would have retired #1148, and #1148 would never
//! have been resent. The client delivers nothing reliable past a gap (see
//! [`super::rx_order`]), so that one retired packet wedges every reliable
//! message after it — entity creates, leaves and method calls — for the
//! rest of the session, while unreliable movement keeps flowing. A player
//! whose channel wedges keeps seeing the entities it already has move
//! around, and never sees anything new arrive.
//!
//! [`Channel::process_ack`] retires exactly the packet an ACK names. A lost
//! packet stays outstanding until [`Channel::check_timeouts`] resends it.
//!
//! # The transmit-hole watchdog
//!
//! Once the peer has acked a packet sent after one that is still
//! outstanding, the peer is holding everything behind that one packet.
//! [`Channel::process_ack_footer`] tracks that hole, and
//! [`Channel::check_tx_hole`] warns (`mercury.tx_hole`, `event=tx_hole_stall`)
//! when it stays open for [`consts::TX_HOLE_WARN_MS`]. It is the server's
//! view of the client's receive stall — the one signal the server has that
//! a client has stopped receiving new entities.
//!
//! The sequence ordering, the `highest_acked` update, the hole test and the
//! stall-warning decision live in `tx_ack_kernel`, generated from
//! `tx_ack_kernel.pf`, where they are proven for every input.

use std::time::Duration;

use crate::consts;
use crate::packet::SEQUENCE_MASK;

use super::channel_core::Channel;
use super::state::{MessageNames, TxEntry, TxHole};
use super::tx_ack_kernel;
use crate::packet::MessageHead;

// The kernel spells the 28-bit sequence space out as literals. Fail the
// build if the packet format ever stops matching them.
const _: () = assert!(SEQUENCE_MASK == 268_435_456 - 1);

/// Remove the entry for `seq` from `deque`, if there is one.
pub(super) fn take_entry(
    deque: &mut std::collections::VecDeque<TxEntry>,
    seq: u32,
) -> Option<TxEntry> {
    let idx = deque.iter().position(|e| e.packet.sequence == seq)?;
    deque.remove(idx)
}

/// A transmit hole the watchdog reported. See [`Channel::check_tx_hole`].
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct TxHoleStall {
    /// Sequence of the reliable packet the peer is missing.
    pub seq: u32,
    /// How long the hole has been open.
    pub stalled_for: Duration,
    /// Highest sequence the peer has acked.
    pub highest_acked: u32,
    /// How many times the missing packet has been retransmitted.
    pub retransmit_count: u32,
    /// Reliable packets still outstanding (TX window plus deferred queue).
    pub outstanding: usize,
    /// Size of the encrypted UDP payload initially sent for the missing seq.
    pub wire_len: usize,
    /// FNV-1a key of that exact payload, shared with client socket logs.
    pub wire_fingerprint: String,
    /// Service dispatch site that sent the packet, when known.
    pub send_site: Option<String>,
    /// Send path and bundle position, if the service supplied them.
    pub send_kind: Option<&'static str>,
    pub fragment_index: Option<usize>,
    pub fragment_count: Option<usize>,
    pub message_count: Option<usize>,
    /// The message the missing packet starts in, when the sender recorded it.
    pub first_message: Option<MessageHead>,
    /// True on the first warning for this hole. False on the throttled
    /// repeats.
    pub first_warning: bool,
}

impl Channel {
    /// Retire the outstanding reliable packet that one ACK names.
    ///
    /// Looks the sequence up in the TX window, then in the deferred queue
    /// (the bytes of a queued entry went on the wire when it was queued, so
    /// the peer can ack it there). A clean round — the packet was never
    /// retransmitted — feeds an RTT sample to the RTO smoother (Karn's
    /// algorithm: the ACK of a retransmitted packet is ambiguous about which
    /// copy arrived). Freed TX-window slots are refilled oldest-first from
    /// the deferred queue so the retransmit scan can see those entries.
    /// Promoted entries keep their `last_sent`, so one that sat in the
    /// queue past its RTO is resent on the next [`Self::check_timeouts`].
    ///
    /// Only the named packet is retired — see the module doc for why an ACK
    /// is not cumulative here. An ACK that names nothing outstanding (a
    /// duplicate, or the ACK of a retransmitted copy that already landed)
    /// changes nothing but `last_received`.
    ///
    /// This does not update the transmit-hole tracking; a caller holding a
    /// whole ACK footer uses [`Self::process_ack_footer`], which does.
    ///
    /// Returns whether a packet was retired.
    pub fn process_ack(&mut self, ack_seq: u32) -> bool {
        // An ACK is peer-originated data: receive-side activity.
        let now = self.clock().now();
        self.last_received = now;

        let seq = ack_seq & SEQUENCE_MASK;
        let retired = if let Some(entry) = take_entry(&mut self.tx_window, seq) {
            if entry.retransmit_count == 0 {
                self.rto_mut()
                    .on_sample(now.duration_since(entry.last_sent));
            }
            true
        } else {
            take_entry(&mut self.unsent_packets, seq).is_some()
        };
        if !retired {
            return false;
        }

        if self
            .highest_acked
            .is_none_or(|highest| tx_ack_kernel::seq_mod_lt(highest, seq))
        {
            // The kernel ignores the current value until there is one.
            self.highest_acked = Some(tx_ack_kernel::advance_highest_acked(
                self.highest_acked.is_some(),
                self.highest_acked.unwrap_or(0),
                seq,
            ));
        }

        while self.tx_window.len() < consts::TX_WINDOW_SIZE {
            match self.unsent_packets.pop_front() {
                Some(entry) => self.tx_window.push_back(entry),
                None => break,
            }
        }
        true
    }

    /// Apply every ACK in one packet's footer, then update the
    /// transmit-hole tracking.
    ///
    /// The hole is judged once per footer, not per ACK, so a footer that
    /// lists its ACKs newest-first (`[1155, 1154, …, 1150]`) does not open
    /// and close a hole on its way through.
    ///
    /// Returns how many packets were retired.
    pub fn process_ack_footer(&mut self, acks: &[u32]) -> usize {
        let retired = acks.iter().filter(|&&seq| self.process_ack(seq)).count();
        self.refresh_tx_hole();
        retired
    }

    /// The oldest outstanding reliable sequence, across the TX window and
    /// the deferred queue. Each is kept sorted, so their fronts suffice.
    fn oldest_outstanding(&self) -> Option<u32> {
        let window = self.tx_window.front().map(|e| e.packet.sequence);
        let queued = self.unsent_packets.front().map(|e| e.packet.sequence);
        match (window, queued) {
            (Some(w), Some(q)) => Some(if tx_ack_kernel::seq_mod_leq(w, q) {
                w
            } else {
                q
            }),
            (w, q) => w.or(q),
        }
    }

    /// Open, move or close the transmit hole after an ACK footer.
    pub(super) fn refresh_tx_hole(&mut self) {
        let now = self.clock().now();
        let hole_seq = match (self.oldest_outstanding(), self.highest_acked) {
            (Some(oldest), Some(highest))
                if tx_ack_kernel::is_tx_hole_candidate(oldest, highest) =>
            {
                Some(oldest)
            }
            _ => None,
        };
        if self.tx_hole.map(|h| h.seq) == hole_seq {
            return;
        }
        // Whose session the hole is in (TG-MER-04): synced onto the channel
        // by the service's tick, absent until then.
        let identity = self.log_identity;
        // The previous hole, if any, is closed: its packet was acked, or it
        // was the first of several missing packets and the next one now
        // leads. Say so only for a hole that was reported as a stall.
        if let Some(closed) = self.tx_hole.take() {
            if closed.warned_at.is_some() {
                tracing::info!(
                    target: "mercury.tx_hole",
                    event = "tx_hole_closed",
                    peer = %self.remote_addr,
                    account_id = identity.account_id,
                    account_name = identity.account_name,
                    player_id = identity.player_id,
                    player_name = identity.player_name,
                    seq = closed.seq,
                    open_ms = saturating_ms(now.saturating_duration_since(closed.since)),
                    "reliable packet the peer was missing has been acked -- its held messages are released"
                );
            }
        }
        if let (Some(seq), Some(highest)) = (hole_seq, self.highest_acked) {
            self.tx_holes += 1;
            tracing::debug!(
                target: "mercury.tx_hole",
                event = "tx_hole_open",
                peer = %self.remote_addr,
                account_id = identity.account_id,
                account_name = identity.account_name,
                player_id = identity.player_id,
                player_name = identity.player_name,
                seq,
                highest_acked = highest,
                "peer acked a later reliable packet first -- this one was lost or reordered"
            );
            self.tx_hole = Some(TxHole {
                seq,
                since: now,
                warned_at: None,
            });
        }
    }

    /// The transmit hole currently open, if any, and how long it has been
    /// open. For diagnostics.
    pub fn open_tx_hole(&self) -> Option<(u32, Duration)> {
        let hole = self.tx_hole?;
        Some((
            hole.seq,
            self.clock().now().saturating_duration_since(hole.since),
        ))
    }

    /// Transmit-hole watchdog: report a hole that has stayed open too long.
    ///
    /// Call it from the channel's periodic tick. It logs a WARN
    /// (`mercury.tx_hole`, `event=tx_hole_stall`) when a hole first crosses
    /// [`consts::TX_HOLE_WARN_MS`], then at most once per
    /// [`consts::TX_HOLE_REWARN_MS`] while the same hole stays open. `Some`
    /// is returned only on the ticks that warn. [`TxHoleStall::first_warning`]
    /// marks the first warning for a hole, and [`Self::tx_hole_stalls`]
    /// counts those.
    ///
    /// A normal loss closes well inside the threshold: the retransmit scan
    /// resends the missing packet after one RTO. A hole that outlives it
    /// means the resends are not getting through, and the peer is still
    /// holding every reliable message behind the missing one.
    pub fn check_tx_hole(&mut self) -> Option<TxHoleStall> {
        self.check_tx_hole_named(|_| MessageNames::default())
    }

    /// [`Self::check_tx_hole`], with `name` identifying the missing packet's
    /// first message for the WARN (`msg_id`, `msg_name`, `method_name`) from
    /// its retained entry. It runs only on a tick that warns, so the service
    /// can afford to decrypt the retained bytes and look the names up; the
    /// send path records nothing for it.
    pub fn check_tx_hole_named(
        &mut self,
        name: impl FnOnce(&TxEntry) -> MessageNames,
    ) -> Option<TxHoleStall> {
        let hole = self.tx_hole?;
        let now = self.clock().now();
        let stalled_for = now.saturating_duration_since(hole.since);
        let stalled_ms = saturating_ms(stalled_for);
        let first_warning = hole.warned_at.is_none();
        // The kernel ignores this until a warning has been given.
        let since_last_warn_ms = hole
            .warned_at
            .map_or(0, |last| saturating_ms(now.saturating_duration_since(last)));
        if !tx_ack_kernel::should_warn_tx_hole(
            stalled_ms,
            consts::TX_HOLE_WARN_MS,
            !first_warning,
            since_last_warn_ms,
            consts::TX_HOLE_REWARN_MS,
        ) {
            return None;
        }
        self.tx_hole = Some(TxHole {
            warned_at: Some(now),
            ..hole
        });
        if first_warning {
            self.tx_hole_stalls += 1;
        }

        let retransmit_count = self
            .tx_window
            .iter()
            .chain(self.unsent_packets.iter())
            .find(|e| e.packet.sequence == hole.seq)
            .map_or(0, |e| e.retransmit_count);
        let entry = self
            .tx_window
            .iter()
            .chain(self.unsent_packets.iter())
            .find(|e| e.packet.sequence == hole.seq);
        let stall = TxHoleStall {
            seq: hole.seq,
            stalled_for,
            highest_acked: self.highest_acked.unwrap_or(hole.seq),
            retransmit_count,
            outstanding: self.tx_window.len() + self.unsent_packets.len(),
            wire_len: entry.map_or(0, |e| e.raw_bytes.len()),
            wire_fingerprint: entry.map_or_else(String::new, |e| {
                crate::instrumentation::wire_fingerprint(&e.raw_bytes)
            }),
            send_site: entry.and_then(|e| e.send_site.clone()),
            send_kind: entry.and_then(|e| e.send_kind),
            fragment_index: entry.and_then(|e| e.fragment_index),
            fragment_count: entry.and_then(|e| e.fragment_count),
            message_count: entry.and_then(|e| e.message_count),
            first_message: entry.and_then(|e| e.first_message),
            first_warning,
        };
        let names = entry.map(name).unwrap_or_default();
        let identity = self.log_identity;
        tracing::warn!(
            target: "mercury.tx_hole",
            event = "tx_hole_stall",
            reason = "peer_missing_reliable_packet",
            peer = %self.remote_addr,
            account_id = identity.account_id,
            account_name = identity.account_name,
            player_id = identity.player_id,
            player_name = identity.player_name,
            seq = stall.seq,
            highest_acked = stall.highest_acked,
            retransmit_count = stall.retransmit_count,
            outstanding = stall.outstanding,
            wire_len = stall.wire_len,
            wire_fingerprint = %stall.wire_fingerprint,
            send_site = stall.send_site.as_deref().unwrap_or(""),
            send_kind = stall.send_kind.unwrap_or(""),
            fragment_index = ?stall.fragment_index,
            fragment_count = ?stall.fragment_count,
            message_count = ?stall.message_count,
            // The first message in the held packet, named by the caller.
            msg_id = names.msg_id,
            msg_name = names.msg_name,
            method_name = names.method_name,
            stalled_ms,
            first_warning,
            "peer has acked later reliable packets but not this one -- it is holding every \
             reliable message behind it (entity creates, leaves, method calls) until a resend lands"
        );
        Some(stall)
    }
}

/// Whole milliseconds in `value`, saturating at `u64::MAX` instead of
/// wrapping.
fn saturating_ms(value: Duration) -> u64 {
    value.as_millis().min(u64::MAX as u128) as u64
}

#[cfg(test)]
mod tx_ack_kernel_bridge_tests {
    use std::sync::Arc;

    use super::*;
    use crate::packet::Packet;
    use crate::test_harness::TestClock;

    const HALF_SEQ_SPACE: u32 = 0x0800_0000;

    fn channel_with_sent(seqs: &[u32]) -> (Channel, Arc<TestClock>) {
        let clock = Arc::new(TestClock::new());
        let mut ch = Channel::with_clock("127.0.0.1:9000".parse().unwrap(), clock.clone());
        for &seq in seqs {
            let mut pkt = Packet::new(Default::default(), seq, bytes::Bytes::new());
            pkt.sequence = seq;
            ch.register_sent_packet(pkt, bytes::Bytes::from_static(b"x"))
                .unwrap();
        }
        (ch, clock)
    }

    /// The comparator `register_sent_packet` sorted with before it used the
    /// kernel's.
    fn channel_seq_mod_leq(a: u32, b: u32) -> bool {
        let diff = (a & SEQUENCE_MASK).wrapping_sub(b & SEQUENCE_MASK) & SEQUENCE_MASK;
        diff == 0 || diff > 0x0800_0000
    }

    /// The queues are sorted and read with the same comparator now. It must
    /// order them as the old one did, including at exactly half the space.
    #[test]
    fn kernel_order_matches_the_channel_comparator_and_is_asymmetric() {
        let points = [
            0,
            1,
            HALF_SEQ_SPACE - 1,
            HALF_SEQ_SPACE,
            HALF_SEQ_SPACE + 1,
            SEQUENCE_MASK - 1,
            SEQUENCE_MASK,
            SEQUENCE_MASK + 1,
            u32::MAX,
        ];
        for a in points {
            for b in points {
                let leq = tx_ack_kernel::seq_mod_leq(a, b);
                let lt = tx_ack_kernel::seq_mod_lt(a, b);
                let same = a & SEQUENCE_MASK == b & SEQUENCE_MASK;
                assert_eq!(leq, channel_seq_mod_leq(a, b), "{a:#x} <= {b:#x}");
                assert_eq!(lt, leq && !same, "{a:#x} < {b:#x}");
                assert!(!(lt && tx_ack_kernel::seq_mod_lt(b, a)), "{a:#x}, {b:#x}");
            }
        }
        // Exactly half the space apart: neither comes first.
        assert!(!tx_ack_kernel::seq_mod_leq(0, HALF_SEQ_SPACE));
        assert!(!tx_ack_kernel::seq_mod_leq(HALF_SEQ_SPACE, 0));
    }

    #[test]
    fn highest_acked_moves_forward_across_the_wrap_and_never_back() {
        assert!(tx_ack_kernel::seq_mod_lt(SEQUENCE_MASK, 0));
        assert!(!tx_ack_kernel::seq_mod_lt(0, SEQUENCE_MASK));

        let (mut ch, _) = channel_with_sent(&[SEQUENCE_MASK - 1, SEQUENCE_MASK, 0]);
        assert!(ch.process_ack(SEQUENCE_MASK));
        assert_eq!(ch.highest_acked, Some(SEQUENCE_MASK));
        // Bits above the 28th are not part of the sequence.
        assert!(ch.process_ack(0xF000_0000));
        assert_eq!(ch.highest_acked, Some(0));
        assert!(ch.process_ack(SEQUENCE_MASK - 1));
        assert_eq!(
            ch.highest_acked,
            Some(0),
            "a late ACK must not move it back"
        );
    }

    #[test]
    fn hole_warnings_fire_exactly_on_their_thresholds() {
        let ms = Duration::from_millis(1);
        let (mut ch, clock) = channel_with_sent(&[SEQUENCE_MASK, 0]);
        ch.process_ack_footer(&[0]);
        assert_eq!(ch.open_tx_hole().map(|(seq, _)| seq), Some(SEQUENCE_MASK));

        clock.advance(Duration::from_millis(consts::TX_HOLE_WARN_MS) - ms);
        assert_eq!(ch.check_tx_hole(), None);
        clock.advance(ms);
        assert!(ch.check_tx_hole().expect("first warning").first_warning);

        clock.advance(Duration::from_millis(consts::TX_HOLE_REWARN_MS) - ms);
        assert_eq!(ch.check_tx_hole(), None);
        clock.advance(ms);
        assert!(!ch.check_tx_hole().expect("repeat warning").first_warning);
        assert_eq!(ch.tx_hole_stalls, 1);
    }

    #[test]
    fn hole_milliseconds_saturate() {
        assert_eq!(saturating_ms(Duration::from_micros(1_999_999)), 1_999);
        assert_eq!(saturating_ms(Duration::MAX), u64::MAX);
    }
}
