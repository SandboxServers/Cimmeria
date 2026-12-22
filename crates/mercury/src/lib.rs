//! # cimmeria-mercury
//!
//! Implementation of the Mercury network protocol used by Stargate Worlds.
//! Mercury is a reliable UDP protocol with fragmentation, channel management,
//! and AES-256-CBC encryption. This implementation must produce wire output
//! that is **byte-identical** to the original C++ BigWorld/Mercury stack.
//!
//! Additionally provides TCP inter-service framing via the Unified protocol
//! (length-prefixed messages between Auth, Base, and Cell services).

pub mod bundle;
pub mod channel;
pub mod channel_bundle;
pub mod clock;
pub mod codec;
pub mod encryption;
pub mod firehose;
pub mod instrumentation;
pub mod messages;
pub mod packet;
mod proofc_prelude;
pub mod transport;
pub mod unified;
pub mod unpacker;

/// Recording `Transport` fake for byte-exact fan-out assertions. Available to
/// mercury's own tests and to consumer crates that enable the `test-support`
/// feature; excluded from production builds. See [`test_transport`].
#[cfg(any(test, feature = "test-support"))]
pub mod test_transport;

/// Chaos-testing `BidirectionalTransport` wrapper with seeded drop / latency
/// / duplicate filters. Behind `test-support` so production builds never
/// pull in the RNG state. Used by services-layer chaos integration tests
/// that wrap the real recv loop's transport. See
/// `docs/architecture/network-chaos-testing.md`.
#[cfg(any(test, feature = "test-support"))]
pub mod lossy_transport;

/// Tier 2 loopback Mercury session harness. Pairs two `Channel`s on real
/// loopback `UdpSocket`s and runs end-to-end protocol tests covering reliable
/// delivery under simulated loss, fragment reassembly, keepalive cadence,
/// encryption round-trip, the handshake, ack aggregation, and adaptive RTO
/// convergence. Available to mercury's own tests and to consumer crates that
/// enable the `test-harness` feature; excluded from production builds. See
/// `docs/architecture/mercury-loopback-harness.md` for the rationale and
/// for how this differs from [`test_transport`] (Tier 1, byte-exact fan-out)
/// and from the content-aware wireclient layer above it.
///
/// The pcap-replay submodule (under `test_harness::pcap_replay`) depends on
/// `pcap-file` and `etherparse` which live in `[dev-dependencies]`, so the
/// pcap-replay path is gated to `cfg(test)` inside the harness module
/// itself rather than the broader `test-harness` feature.
#[cfg(any(test, feature = "test-harness"))]
pub mod test_harness;

/// Model of the SGW client's bundle iterator (header-in-one-packet rule),
/// for tests that assert a server-built bundle survives the client's message
/// loop.
#[cfg(any(test, feature = "test-support", feature = "test-harness"))]
pub mod client_model;

/// Mercury protocol constants — these MUST match the C++ implementation exactly.
///
/// Values are derived from reverse-engineering the original BigWorld Mercury
/// networking layer as used by Stargate Worlds (protocol version 391).
pub mod consts {
    /// Maximum UDP packet size including headers (MTU-safe).
    pub const PACKET_MAX_SIZE: usize = 1472;

    /// Size of the Mercury packet header (1-byte flags field).
    pub const HEADER_SIZE: usize = 1;

    /// Maximum payload body per packet after header and footers.
    pub const MAX_BODY: usize = 1348;

    /// Receive window size for reliable sequencing: how far ahead of the
    /// next expected sequence a reliable packet may arrive and still be
    /// buffered for in-order delivery.
    ///
    /// 512, the SGW client's own value: the `Channel` constructor
    /// (`ghidra://SGW.exe@0x01576bf0`) writes `0x200` to `Channel+0x2c`,
    /// `ChannelInternal`'s constructor (`ghidra://SGW.exe@0x0158c7b0`)
    /// copies it to `+0x30`, and `UnAckedHandler::queueAckForPacket`
    /// (`ghidra://SGW.exe@0x0158cba0`) rejects a sequence further ahead
    /// than that. A smaller window would drop packets the server's
    /// deferred-send queue can legitimately have in flight behind one loss.
    pub const RX_WINDOW_SIZE: usize = 512;

    /// How long a reliable gap may block in-order delivery before the
    /// receive-stall watchdog (`Channel::check_rx_stall`) warns. The
    /// client's resend timeout is max(2.5 x smoothed RTT, 50 ms), so once
    /// its RTT settles a lost packet recovers far inside this. Its RTT
    /// starts at 1 s, though, so a loss in the first seconds of a session
    /// waits 2.5 s for the first resend and can warn here first. See
    /// docs/reverse-engineering/findings/client-mercury-receive-path.md,
    /// section Receive limits.
    pub const RX_STALL_WARN_MS: u64 = 2_000;

    /// Minimum spacing between repeat warnings for one unfilled gap, so a
    /// wedged channel logs a steady trickle rather than a flood.
    pub const RX_STALL_REWARN_MS: u64 = 10_000;

    /// How long a transmit hole may stay open before the watchdog
    /// (`Channel::check_tx_hole`) warns: the peer has acked a later
    /// reliable packet but not an earlier one, so it is holding every
    /// reliable message behind the missing one. One resend after a single
    /// loss closes it well inside this, as it does for [`RX_STALL_WARN_MS`].
    pub const TX_HOLE_WARN_MS: u64 = 2_000;

    /// Minimum spacing between repeat warnings for one open transmit hole.
    pub const TX_HOLE_REWARN_MS: u64 = 10_000;

    /// Transmit window size — limits unacknowledged in-flight reliable
    /// packets per channel.
    ///
    /// Still **32**, but not for the reason first given. The value was
    /// chosen on the belief that the unmodified client's receive slot
    /// store holds 32 entries. It holds 512: `Channel`'s constructor
    /// (`ghidra://SGW.exe@0x01576bf0`) writes `0x200` to `Channel+0x2c`,
    /// and `ChannelInternal`'s constructor (`ghidra://SGW.exe@0x0158c7b0`)
    /// reads it at `0x0158C801` (`MOV EAX,[EDI+0x2C]`, not a constant) for
    /// both the out-of-window bound (`+0x30`) and the slot-store capacity
    /// (mask `0x1FF` at `+0x44`). The client's own log agrees: in
    /// `debug/lomiada-broke-in-hallway02/` it buffered 210 packets above
    /// one gap without a slot collision. A client patched down to 32 is
    /// not the stock client. Raising this value is #353.
    ///
    /// The cap does not limit what goes on the wire: a send past it goes
    /// out at once and is tracked in the deferred-send queue (see
    /// [`MAX_UNSENT_PACKETS`]) until an ACK frees a slot. It only decides
    /// which outstanding packets the retransmit scan looks at.
    pub const TX_WINDOW_SIZE: usize = 32;

    /// Per-channel cap on the deferred-send queue used when the TX window
    /// is full.
    ///
    /// When `Channel::register_sent_packet` would overflow `TX_WINDOW_SIZE`,
    /// the packet is held in a per-channel queue and promoted into the TX
    /// window as ACKs free slots. The queue prevents the silent-best-effort
    /// downgrade that the previous overflow path performed.
    ///
    /// The cap exists so a genuinely dead channel (peer has stopped acking
    /// entirely) cannot grow unbounded. 1024 = 32× the TX window, which
    /// gives a comfortable transient-stall margin while keeping per-channel
    /// memory bounded. When the cap is hit the new send returns an error;
    /// the inactivity timeout will reap the channel shortly thereafter.
    pub const MAX_UNSENT_PACKETS: usize = 1024;

    /// Milliseconds before a reliable packet is considered lost and retransmitted.
    pub const ACK_TIMEOUT_MS: u64 = 700;

    /// Maximum retransmission attempts before the channel is considered dead.
    pub const MAX_RETRIES: u32 = 20;

    /// Per-tick retransmission work budget — `mercury-wire-format` spec
    /// §1.7 + §2.4.1 R14 + §2.10 S7.
    ///
    /// `Channel::check_timeouts` processes at most this many expired
    /// TX-window entries per scan before yielding. Mirrors the SGW
    /// client's `UnAckedHandler::checkResendTimers` at
    /// `ghidra://SGW.exe@0x0158c420`, which carries an IEEE 754 `5.0`
    /// budget that counts successful resends and stops the pass after six
    /// (see docs/reverse-engineering/findings/client-mercury-receive-path.md,
    /// section Receive limits). Caps the cost of one tick in the pathological
    /// "every TX-window entry is past RTO" case (a sustained link
    /// stall would otherwise have us blast 32 retransmits in a single
    /// tick, possibly making the congestion worse).
    pub const RETRANSMIT_BUDGET_PER_TICK: usize = 5;

    /// Keepalive interval in milliseconds for idle channels.
    pub const KEEPALIVE_INTERVAL_MS: u64 = 1000;

    /// How long a channel may go without observing any peer-originated
    /// packet before it's considered dead and reaped. Mirrors C++ Mercury's
    /// `client_inactivity_timeout` rather than reusing keepalive math —
    /// the two are separate dimensions (we want to keep NAT mappings warm
    /// far more frequently than we want to declare a peer dead).
    pub const MERCURY_PEER_DEAD_MS: u64 = 300_000;

    /// Client-side silence tolerance for *server* quiet (spec §2.4 R10:
    /// `NetInactivityTimeout=15`). The UE3 client tears down after 15 s
    /// without receiving server traffic. The server honors R10 by emitting
    /// tickSync every ~100 ms so the client never hits this edge — not by
    /// using this value as the server's client-inactivity reap timer.
    /// See [`MERCURY_PEER_DEAD_MS`] for Mercury-layer peer-dead bookkeeping.
    pub const UE3_INACTIVITY_TIMEOUT_MS: u64 = 15_000;

    /// Maximum number of fragments a single message may be split across.
    pub const MAX_FRAGMENTS: usize = 64;

    /// Per-channel cap on incomplete fragmented bundles held by the
    /// receive-side `FragmentAssembler`.
    ///
    /// The SGW client keeps a single reassembly group per channel
    /// (`Channel+0x124`, `processPacket` at `ghidra://SGW.exe@0x0157fd20`),
    /// so a BigWorld sender finishes one bundle before it starts the next.
    /// On the reliable path the receive window releases fragments in
    /// sequence order, so a legitimate peer has at most one bundle open at
    /// a time; 16 leaves room for unreliable bundles and for partials left
    /// behind by lost unreliable fragments (there is no time-based sweep).
    /// When a new bundle arrives at the cap, the bundle that arrived
    /// earliest is evicted. See `docs/protocol/mercury-wire-format.md`
    /// § "Receive-side reassembly caps".
    pub const MAX_PENDING_FRAGMENTED_BUNDLES: usize = 16;

    /// Per-channel cap on fragment payload bytes held by incomplete
    /// bundles in the receive-side `FragmentAssembler`.
    ///
    /// 256 KiB. The largest legitimate bundle is
    /// `MAX_FRAGMENTS × PACKET_MAX_SIZE` = 94,208 bytes, so the cap holds
    /// more than two maximal bundles in flight at once. It also holds one
    /// bundle of 64 fragments at the server's 4096-byte receive buffer
    /// (`crates/base/src/base/connect_loop/mod.rs`), so a single bundle
    /// never has to be refused for size alone. When a fragment would
    /// exceed the cap, the earliest-arrived other bundles are evicted
    /// until it fits.
    pub const MAX_PENDING_FRAGMENT_BYTES: usize = 256 * 1024;

    /// Minimum spacing between `mercury.fragment_caps` warnings for one
    /// channel. Cap hits inside the window are counted and reported in the
    /// next warning.
    pub const FRAGMENT_CAP_WARN_INTERVAL_MS: u64 = 10_000;
}
