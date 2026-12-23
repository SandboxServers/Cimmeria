//! In-order delivery of inbound **reliable** packets — the receive half of
//! the Mercury channel.
//!
//! # What the SGW client does (the model this file copies)
//!
//! Every inbound packet on a client channel goes through
//! `Nub::processFilteredPacket` (`ghidra://SGW.exe@0x01580ad4`). Once the
//! footers are stripped it splits on `FLAG_RELIABLE` (`0x10`):
//!
//! - **Reliable** packets go to `UnAckedHandler::queueAckForPacket`
//!   (`ghidra://SGW.exe@0x0158cba0`). The ACK is queued first, for every
//!   in-range sequence. Then:
//!   - `seq == inSeqAt` (`ChannelInternal+0x50`): `inSeqAt` advances, and
//!     every packet already buffered at the following sequences is chained
//!     on behind it. The caller processes that chain in sequence order.
//!   - `seq` ahead of `inSeqAt` but within the window (`+0x30`): the packet
//!     is buffered in the slot table at `+0x40` (mask `+0x44`), log string
//!     `"Buffering packet #%d above #%d"` at `0x01b1a040`. Nothing is
//!     delivered.
//!   - A slot already holding that sequence: dropped,
//!     `"Discarding already-buffered packet #%d"` at `0x01b19fe8`.
//!   - Behind `inSeqAt`: dropped, `"Discarding already-seen packet #%d below
//!     inSeqAt #%d"` at `0x01b19f30`.
//!   - Further ahead than the window: dropped with a warning,
//!     `"Sequence number #%d is way out of window #%d!"` at `0x01b19f90`.
//! - **Unreliable** packets skip the window. `FUN_0158bb50` checks them
//!   against a separate dedup structure at `+0x128` and the survivors are
//!   processed immediately, in arrival order.
//!
//! `inSeqAt` starts at `0x10000000` (`SEQ_NULL`) in the `ChannelInternal`
//! constructor (`ghidra://SGW.exe@0x0158c7b0`), and `queueAckForPacket`
//! adopts the first reliable sequence it sees. The window is 512: the
//! `Channel` constructor (`ghidra://SGW.exe@0x01576bf0`) writes `0x200` to
//! `Channel+0x2c`, which `ChannelInternal` copies to `+0x30`.
//!
//! # What this file does
//!
//! [`Channel::receive_parsed`] is the same gate on a [`ParsedPacket`]:
//! reliable packets are released in sequence order, a gap holds everything
//! behind it until the retransmit fills it, duplicates are dropped, and
//! unreliable packets go straight through. Released packets then pass
//! through the per-channel fragment assembler. [`Channel::check_rx_stall`]
//! is the stall watchdog: it warns when one gap has blocked delivery for
//! longer than [`consts::RX_STALL_WARN_MS`], and it never skips the gap.
//!
//! Two deliberate differences from the client:
//!
//! - A packet further ahead than the window is **not** acked, so the sender
//!   keeps retransmitting it until the window reaches it. The client acks it
//!   and drops it, which loses it for good; nothing on the wire depends on
//!   that.
//! - Unreliable packets are not deduplicated. The client's `+0x128`
//!   structure only suppresses network-duplicated unreliable datagrams,
//!   which are all position frames or keepalives that a repeat cannot harm.
//!
//! The sequence arithmetic, the window classification and the stall-warning
//! decision live in `rx_order_kernel`, generated from `rx_order_kernel.pf`,
//! where they are proven for every input.

use bytes::Bytes;
use cimmeria_common::Result;

use crate::consts;
use crate::packet::{Packet, PacketFlags, ParsedPacket, SEQUENCE_MASK};

use super::channel_core::Channel;
use super::rx_order_kernel::{self, RxWindowDecision};
use super::state::RxEntry;

/// Half of the 28-bit sequence space. A modular distance at or beyond this
/// from `expected_rx_seq` means "behind", mirroring the client's
/// `uVar6 < 0x8000001` ahead test in `queueAckForPacket`.
const HALF_SEQ_SPACE: u32 = 0x0800_0000;

/// [`consts::RX_WINDOW_SIZE`] as the kernel takes it. The assertions below
/// make the cast lossless.
const RX_WINDOW: u32 = consts::RX_WINDOW_SIZE as u32;

// The kernel spells the sequence space out as literals. Fail the build if
// the packet format or the window ever stops matching them.
const _: () = {
    assert!(SEQUENCE_MASK == 2 * HALF_SEQ_SPACE - 1);
    assert!(consts::RX_WINDOW_SIZE > 0);
    assert!(consts::RX_WINDOW_SIZE < HALF_SEQ_SPACE as usize);
};

/// What the receive gate did with one inbound packet.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum RxOutcome {
    /// Unreliable, or carrying no sequence number: delivered on arrival.
    Unordered,
    /// The next expected reliable packet. It was delivered, together with
    /// any buffered packets it unblocked.
    InOrder,
    /// Reliable and ahead of a gap: held until the gap fills.
    Buffered,
    /// Reliable and already seen, either delivered or buffered: dropped.
    Duplicate,
    /// Reliable and further ahead than the receive window: dropped and not
    /// acked, so the sender retransmits it.
    OutOfWindow,
}

/// Result of [`Channel::receive_parsed`].
#[derive(Debug, Clone)]
pub struct RxDelivery {
    /// Complete bundle bodies ready for dispatch, in delivery order. Can be
    /// empty (buffered, duplicate, or a fragment of an incomplete bundle),
    /// and can hold several bundles when one packet fills a gap.
    pub bundles: Vec<Bytes>,
    /// The Mercury sequence number of each entry in `bundles`, index for
    /// index: the seq of the packet that carried it, or, for a bundle that
    /// arrived in fragments, the first fragment's (`frag_begin`, the seq the
    /// sender's bundle started on). `None` for a packet with no sequence
    /// footer. Telemetry joins a client press to its server receipt on it
    /// (ability-mechanics AB-T2, the `mercury_seq` on `use_ability_recv`).
    pub bundle_seqs: Vec<Option<u32>>,
    /// The sequence number the caller owes the peer an ACK for, if any.
    /// `Some` for every reliable packet except [`RxOutcome::OutOfWindow`].
    pub ack: Option<u32>,
    /// What the gate did with the packet.
    pub outcome: RxOutcome,
}

/// The sequence a delivered bundle is known by: its first fragment's, or
/// its packet's when it was not fragmented. See [`RxDelivery::bundle_seqs`].
fn bundle_seq(pkt: &ParsedPacket) -> Option<u32> {
    pkt.frag_begin.or(pkt.seq_id).map(|s| s & SEQUENCE_MASK)
}

/// A reliable gap the stall watchdog reported. See
/// [`Channel::check_rx_stall`].
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct RxStall {
    /// How long the gap has blocked delivery.
    pub stalled_for: std::time::Duration,
    /// The missing sequence everything is waiting on.
    pub expected: u32,
    /// Lowest sequence buffered behind the gap.
    pub first_buffered: u32,
    /// Highest sequence buffered behind the gap.
    pub last_buffered: u32,
    /// How many packets are buffered.
    pub buffered: usize,
    /// Window slots in use, from the gap to the highest buffered packet.
    pub depth: usize,
    /// True on the first warning for this gap. False on the throttled
    /// repeats.
    pub first_warning: bool,
}

impl Channel {
    /// Pin the next reliable sequence number this channel expects from the
    /// peer, instead of adopting the first one that arrives.
    ///
    /// Only use it where the peer's starting sequence is certain. That is
    /// true of the loopback harness peers (both ends start at 0) and of the
    /// wireclient `GameSession` (the server's handshake consumed seqs 1 and
    /// 2). The server does **not** pin client channels. A client that
    /// started anywhere but the pinned value would park every packet
    /// behind a gap that never fills. It adopts the first sequence
    /// instead, as the client's own `queueAckForPacket` does.
    pub fn anchor_rx_seq(&mut self, next_expected: u32) {
        self.expected_rx_seq = rx_order_kernel::mask_seq(next_expected);
        self.rx_anchored = true;
        self.rx_window.clear();
        self.rx_gap_since = None;
        self.rx_stall_warned_at = None;
    }

    /// Whether the receive window has a starting sequence yet, either from
    /// [`Self::anchor_rx_seq`] or from the first reliable packet received.
    pub fn rx_anchored(&self) -> bool {
        self.rx_anchored
    }

    /// Feed one parsed inbound packet through the in-order delivery gate
    /// and the fragment assembler. The live receive path for both the
    /// server's client sessions and the loopback/wireclient harness.
    ///
    /// ACK footers on the packet are not processed here; the caller hands
    /// them to [`Self::process_ack_footer`] for every packet, whatever the gate
    /// decides, as the client does.
    pub fn receive_parsed(&mut self, pkt: ParsedPacket) -> Result<RxDelivery> {
        self.last_received = self.clock().now();

        let seq = match (pkt.is_reliable(), pkt.seq_id) {
            (true, Some(seq)) => seq & SEQUENCE_MASK,
            _ => {
                let bundles: Vec<Bytes> = self.reassemble_parsed(&pkt)?.into_iter().collect();
                let bundle_seqs = vec![bundle_seq(&pkt); bundles.len()];
                return Ok(RxDelivery {
                    bundles,
                    bundle_seqs,
                    ack: None,
                    outcome: RxOutcome::Unordered,
                });
            }
        };

        let (outcome, released) = self.admit(seq, pkt);
        let mut bundles = Vec::new();
        let mut bundle_seqs = Vec::new();
        for pkt in released {
            if let Some(body) = self.reassemble_parsed(&pkt)? {
                bundles.push(body);
                bundle_seqs.push(bundle_seq(&pkt));
            }
        }
        // Whose session the packet came from (TG-MER-04): synced onto the
        // channel by the service's tick, absent until then.
        let identity = self.log_identity;
        match outcome {
            RxOutcome::Buffered => tracing::debug!(
                target: "mercury.rx_order",
                event = "buffered",
                peer = %self.remote_addr,
                account_id = identity.account_id,
                account_name = identity.account_name,
                player_id = identity.player_id,
                player_name = identity.player_name,
                seq,
                expected = self.expected_rx_seq,
                "reliable packet ahead of a gap -- holding it until the gap fills"
            ),
            RxOutcome::Duplicate => tracing::debug!(
                target: "mercury.rx_order",
                event = "duplicate",
                peer = %self.remote_addr,
                account_id = identity.account_id,
                account_name = identity.account_name,
                player_id = identity.player_id,
                player_name = identity.player_name,
                seq,
                expected = self.expected_rx_seq,
                "reliable packet already seen -- dropped, still acked"
            ),
            RxOutcome::OutOfWindow => tracing::warn!(
                target: "mercury.rx_order",
                event = "out_of_window",
                reason = "beyond_rx_window",
                peer = %self.remote_addr,
                account_id = identity.account_id,
                account_name = identity.account_name,
                player_id = identity.player_id,
                player_name = identity.player_name,
                seq,
                expected = self.expected_rx_seq,
                window = consts::RX_WINDOW_SIZE,
                "reliable packet beyond the receive window -- dropped unacked, sender will retransmit"
            ),
            RxOutcome::InOrder | RxOutcome::Unordered => {}
        }
        Ok(RxDelivery {
            bundles,
            bundle_seqs,
            ack: (outcome != RxOutcome::OutOfWindow).then_some(seq),
            outcome,
        })
    }

    /// Process an inbound [`Packet`], treating it as reliable and
    /// inserting it into the RX window.
    ///
    /// Returns `Ok(Some(packets))` with any newly in-order packets that
    /// can be delivered upstream, or `Ok(None)` if we are still waiting
    /// for earlier sequences. Packet-level twin of [`Self::receive_parsed`]
    /// sharing the same window; kept for callers that hold a legacy
    /// [`Packet`]. It skips fragment reassembly.
    pub fn receive_packet(&mut self, packet: Packet) -> Result<Option<Vec<Packet>>> {
        let seq = packet.sequence;
        self.last_received = self.clock().now();

        // Instrument: inbound UDP packet observed. Every received packet is
        // recorded, duplicates included, because those are the anomalies
        // the analytical store needs to surface.
        crate::instrumentation::record_udp_packet(
            crate::instrumentation::Direction::In,
            seq,
            packet.flags.0,
            packet.body.len(),
            self.remote_addr,
        );

        let parsed = ParsedPacket {
            flags: packet.flags.0,
            body: packet.body,
            seq_id: Some(seq),
            first_req_offset: None,
            frag_begin: None,
            frag_end: None,
            acks: Vec::new(),
        };
        let (_, released) = self.admit(seq & SEQUENCE_MASK, parsed);
        if released.is_empty() {
            return Ok(None);
        }
        Ok(Some(
            released
                .into_iter()
                .map(|p| Packet {
                    flags: PacketFlags::from_byte(p.flags),
                    sequence: p.seq_id.unwrap_or_default(),
                    body: p.body,
                })
                .collect(),
        ))
    }

    /// The window itself: place `pkt` (reliable, sequence `seq`) and return
    /// what happened plus every packet now deliverable in order.
    fn admit(&mut self, seq: u32, pkt: ParsedPacket) -> (RxOutcome, Vec<ParsedPacket>) {
        if !self.rx_anchored {
            // queueAckForPacket: `if (inSeqAt == SEQ_NULL) inSeqAt = seq;`
            self.expected_rx_seq = rx_order_kernel::mask_seq(seq);
            self.rx_anchored = true;
        }

        // A buffered offset is proven to be inside the window, so the slot
        // table never grows past `RX_WINDOW_SIZE`.
        let decision = rx_order_kernel::classify_rx_packet(seq, self.expected_rx_seq, RX_WINDOW);
        let offset = match decision {
            RxWindowDecision::Duplicate => return (RxOutcome::Duplicate, Vec::new()),
            RxWindowDecision::OutOfWindow => return (RxOutcome::OutOfWindow, Vec::new()),
            RxWindowDecision::InOrder => 0,
            RxWindowDecision::BufferAt(offset) => offset as usize,
        };

        while self.rx_window.len() <= offset {
            self.rx_window.push_back(None);
        }
        if self.rx_window[offset].is_some() {
            return (RxOutcome::Duplicate, Vec::new());
        }
        self.rx_window[offset] = Some(RxEntry {
            packet: pkt,
            received_at: self.last_received,
        });

        let mut released = Vec::new();
        while let Some(Some(_)) = self.rx_window.front() {
            if let Some(Some(entry)) = self.rx_window.pop_front() {
                released.push(entry.packet);
            }
            self.expected_rx_seq = rx_order_kernel::advance_seq(self.expected_rx_seq, 1);
        }
        // Stall-watchdog bookkeeping. An empty window means no gap. A
        // window that is still non-empty after the head moved means the
        // old gap filled and a new one is now blocking, so its clock
        // restarts.
        if self.rx_window.is_empty() {
            self.rx_gap_since = None;
            self.rx_stall_warned_at = None;
        } else if !released.is_empty() || self.rx_gap_since.is_none() {
            self.rx_gap_since = Some(self.last_received);
            self.rx_stall_warned_at = None;
        }

        let outcome = if released.is_empty() {
            RxOutcome::Buffered
        } else {
            RxOutcome::InOrder
        };
        (outcome, released)
    }

    /// Receive-stall watchdog: report a reliable gap that has blocked
    /// in-order delivery for longer than [`consts::RX_STALL_WARN_MS`].
    ///
    /// Call it from the channel's periodic tick. It logs a WARN
    /// (`mercury.rx_order`, `event=rx_stall`) when a gap first crosses the
    /// threshold, then at most once per [`consts::RX_STALL_REWARN_MS`]
    /// while the same gap stays open. `Some` is returned only on the ticks
    /// that warn. [`RxStall::first_warning`] marks the first warning for a
    /// gap, and [`Self::rx_stalls`] counts those.
    ///
    /// It never skips the gap. The SGW client does not skip one either:
    /// `queueAckForPacket` only advances `inSeqAt` on the exact next
    /// sequence. A packet that never arrives wedges the client too, until
    /// the sender's retry cap or the inactivity timeout drops the channel.
    pub fn check_rx_stall(&mut self) -> Option<RxStall> {
        let since = self.rx_gap_since?;
        let now = self.clock().now();
        let stalled_for = now.saturating_duration_since(since);
        let stalled_ms = saturating_ms(stalled_for);
        let first_warning = self.rx_stall_warned_at.is_none();
        // The kernel ignores this until a warning has been given.
        let since_last_warn_ms = self
            .rx_stall_warned_at
            .map_or(0, |last| saturating_ms(now.saturating_duration_since(last)));
        if !rx_order_kernel::should_warn_rx_stall(
            stalled_ms,
            consts::RX_STALL_WARN_MS,
            !first_warning,
            since_last_warn_ms,
            consts::RX_STALL_REWARN_MS,
        ) {
            return None;
        }
        self.rx_stall_warned_at = Some(now);
        if first_warning {
            self.rx_stalls += 1;
        }

        let buffered: Vec<u32> = self
            .rx_window
            .iter()
            .enumerate()
            .filter(|(_, slot)| slot.is_some())
            .map(|(i, _)| rx_order_kernel::advance_seq(self.expected_rx_seq, i as u32))
            .collect();
        let stall = RxStall {
            stalled_for,
            expected: self.expected_rx_seq,
            first_buffered: buffered.first().copied().unwrap_or(self.expected_rx_seq),
            last_buffered: buffered.last().copied().unwrap_or(self.expected_rx_seq),
            buffered: buffered.len(),
            depth: self.rx_window.len(),
            first_warning,
        };
        let identity = self.log_identity;
        tracing::warn!(
            target: "mercury.rx_order",
            event = "rx_stall",
            reason = "reliable_gap_unfilled",
            peer = %self.remote_addr,
            account_id = identity.account_id,
            account_name = identity.account_name,
            player_id = identity.player_id,
            player_name = identity.player_name,
            expected = stall.expected,
            first_buffered = stall.first_buffered,
            last_buffered = stall.last_buffered,
            buffered = stall.buffered,
            depth = stall.depth,
            stalled_ms,
            first_warning,
            "reliable gap is blocking in-order delivery -- the peer has not resent the missing packet"
        );
        Some(stall)
    }
}

/// Whole milliseconds in `value`, saturating at `u64::MAX` instead of
/// wrapping.
fn saturating_ms(value: std::time::Duration) -> u64 {
    value.as_millis().min(u64::MAX as u128) as u64
}

#[cfg(test)]
mod rx_order_kernel_bridge_tests {
    use std::sync::Arc;
    use std::time::Duration;

    use super::*;
    use crate::packet::{FLAG_HAS_SEQUENCE, FLAG_ON_CHANNEL, FLAG_RELIABLE};
    use crate::test_harness::TestClock;

    fn reliable(seq: u32) -> ParsedPacket {
        ParsedPacket {
            flags: FLAG_ON_CHANNEL | FLAG_HAS_SEQUENCE | FLAG_RELIABLE,
            body: Bytes::from_static(b"x"),
            seq_id: Some(seq),
            first_req_offset: None,
            frag_begin: None,
            frag_end: None,
            acks: Vec::new(),
        }
    }

    fn anchored_at(seq: u32) -> (Channel, Arc<TestClock>) {
        let clock = Arc::new(TestClock::new());
        let mut ch = Channel::with_clock("127.0.0.1:9000".parse().unwrap(), clock.clone());
        ch.anchor_rx_seq(seq);
        (ch, clock)
    }

    #[test]
    fn the_window_wraps_from_the_last_28_bit_sequence_to_zero() {
        assert_eq!(rx_order_kernel::mask_seq(u32::MAX), SEQUENCE_MASK);
        assert_eq!(rx_order_kernel::advance_seq(SEQUENCE_MASK, 1), 0);
        assert_eq!(rx_order_kernel::seq_offset(0, SEQUENCE_MASK), 1);

        // Bits above the 28th are not part of the sequence.
        let (mut ch, _) = anchored_at(0xF000_0000 | SEQUENCE_MASK);
        assert_eq!(ch.expected_rx_seq, SEQUENCE_MASK);

        assert_eq!(ch.admit(0, reliable(0)).0, RxOutcome::Buffered);
        assert_eq!(ch.rx_window.len(), 2, "the gap slot plus seq 0");
        let (outcome, released) = ch.admit(SEQUENCE_MASK, reliable(SEQUENCE_MASK));
        assert_eq!(outcome, RxOutcome::InOrder);
        assert_eq!(released.len(), 2);
        assert_eq!(ch.expected_rx_seq, 1);
    }

    #[test]
    fn hostile_sequence_jumps_never_grow_the_window() {
        for expected in [0, 1_000, SEQUENCE_MASK] {
            let (mut ch, _) = anchored_at(expected);
            for (jump, outcome) in [
                (RX_WINDOW, RxOutcome::OutOfWindow),
                (HALF_SEQ_SPACE - 1, RxOutcome::OutOfWindow),
                (HALF_SEQ_SPACE, RxOutcome::Duplicate),
                (SEQUENCE_MASK, RxOutcome::Duplicate),
            ] {
                let seq = expected.wrapping_add(jump) & SEQUENCE_MASK;
                let (got, released) = ch.admit(seq, reliable(seq));
                assert_eq!(got, outcome, "expected {expected}, jump {jump:#x}");
                assert!(released.is_empty());
                assert!(ch.rx_window.is_empty(), "no slot may be allocated");
                assert_eq!(ch.expected_rx_seq, expected);
            }

            let edge = expected.wrapping_add(RX_WINDOW - 1) & SEQUENCE_MASK;
            assert_eq!(ch.admit(edge, reliable(edge)).0, RxOutcome::Buffered);
            assert_eq!(ch.rx_window.len(), consts::RX_WINDOW_SIZE);
        }
    }

    #[test]
    fn stall_warnings_fire_exactly_on_their_thresholds() {
        let ms = Duration::from_millis(1);
        let (mut ch, clock) = anchored_at(0);
        ch.receive_parsed(reliable(1)).unwrap();

        clock.advance(Duration::from_millis(consts::RX_STALL_WARN_MS) - ms);
        assert_eq!(ch.check_rx_stall(), None);
        clock.advance(ms);
        assert!(ch.check_rx_stall().expect("first warning").first_warning);

        clock.advance(Duration::from_millis(consts::RX_STALL_REWARN_MS) - ms);
        assert_eq!(ch.check_rx_stall(), None);
        clock.advance(ms);
        assert!(!ch.check_rx_stall().expect("repeat warning").first_warning);
        assert_eq!(ch.rx_stalls, 1);
    }

    #[test]
    fn stall_milliseconds_saturate() {
        assert_eq!(saturating_ms(Duration::from_micros(1_999_999)), 1_999);
        assert_eq!(saturating_ms(Duration::MAX), u64::MAX);
    }
}
