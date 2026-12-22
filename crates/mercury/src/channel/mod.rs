//! Reliable UDP channel state machine.
//!
//! Each remote peer gets a dedicated `Channel` that tracks the sliding windows
//! for transmit and receive, handles ACK processing, and manages retransmission
//! timers. The channel lifecycle mirrors the C++ `Mercury::Channel` class.
//!
//! # Module layout
//!
//! - [`state`] — lifecycle state ([`ChannelState`]), the peer's
//!   [`LogIdentity`] and per-packet TX/RX bookkeeping records
//!   ([`TxEntry`], [`RxEntry`]).
//! - [`channel_core`] — the [`Channel`] struct and its state-machine impl.
//! - [`ack`] — inbound ACK processing (one ACK retires the one packet it
//!   names) and the transmit-hole watchdog.
//! - [`tx_ack_kernel`] — generated, formally verified sequence ordering and
//!   stall math behind [`ack`].
//! - [`retransmit`] — the per-tick RTO retransmit scan
//!   ([`Channel::check_timeouts`]) and the dead-peer reap check
//!   ([`Channel::is_timed_out`]).
//! - [`retransmit_cap`] — per-entry retransmit caps: a capped packet is
//!   dropped from the window unacked once it reaches its cap
//!   ([`AbandonedPacket`]).
//! - [`rx_order`] — in-order delivery of inbound reliable packets, the
//!   receive gate the SGW client's `queueAckForPacket` implements.
//! - [`rx_order_kernel`] — generated, formally verified sequence and stall
//!   math behind [`rx_order`].
//! - [`fragment_caps`] — the channel's entry into fragment reassembly and
//!   the rate-limited WARN for bundles the reassembly caps drop.
//! - [`health`] — [`Channel::health`], the [`ChannelHealth`] snapshot the
//!   session-end and inactivity rows log.
//! - [`tick`] — the multi-channel tick punch list ([`TickActions`]).
//! - [`rto`] — adaptive retransmission-timeout state.
//! - [`rto_kernel`] — generated, formally verified integer math behind [`rto`].

pub mod rto;

mod ack;
mod channel_core;
mod fragment_caps;
mod health;
mod retransmit;
mod retransmit_cap;
mod retransmit_kernel;
#[cfg(test)]
mod retransmit_kernel_tests;
mod rto_kernel;
mod rx_order;
mod rx_order_kernel;
mod state;
mod tick;
mod tx_ack_kernel;

pub use ack::TxHoleStall;
pub use channel_core::Channel;
pub use rx_order::{RxDelivery, RxOutcome, RxStall};
pub use state::{
    AbandonedPacket, ChannelHealth, ChannelState, LogIdentity, MessageNames, RxEntry, TxEntry,
    TxHole,
};
pub use tick::TickActions;

#[cfg(test)]
mod tests;
