//! Minimap pings (CM 10 `BroadcastMinimapPing`, ORG-04): the membership
//! check and the one-per-second limit.
//!
//! ORG-E1 Q3 found no receive-side message in the client
//! (`receivedMinimapPing` is server-internal and never reaches a client), so
//! a ping is validated and logged, never fanned out.

use std::time::{Duration, Instant};

use cimmeria_entity::organization::duration_ns;

use super::squad_join_kernel::{self as rules, PingVerdict};
use super::SquadRegistry;

/// The shortest gap between two accepted pings from one member.
pub const PING_MIN_INTERVAL: Duration = Duration::from_secs(1);

/// Why a ping was refused.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PingReject {
    /// The caller is in no squad.
    NotInSquad,
    /// The caller is in a squad, but not the one the id names.
    WrongSquad,
    /// Less than [`PING_MIN_INTERVAL`] since the caller's last accepted ping.
    RateLimited,
}

impl PingReject {
    pub fn reason(self) -> &'static str {
        match self {
            PingReject::NotInSquad => "not_in_squad",
            PingReject::WrongSquad => "wrong_squad",
            PingReject::RateLimited => "rate_limited",
        }
    }
}

impl SquadRegistry {
    /// Accept or refuse a ping from `player_id` naming `squad_id`. Only an
    /// accepted ping starts a new interval, so a refused one never pushes
    /// the next allowed ping further out. The rule is verified in
    /// `squad_join_kernel.pf`.
    pub fn check_ping(
        &mut self,
        player_id: i32,
        squad_id: i32,
        now: Instant,
    ) -> Result<(), PingReject> {
        let since_last = self
            .last_ping
            .get(&player_id)
            .map(|&last| duration_ns(now.saturating_duration_since(last)));
        match rules::check_ping(self.squad_of(player_id), squad_id, since_last) {
            PingVerdict::Accepted => {
                self.last_ping.insert(player_id, now);
                Ok(())
            }
            PingVerdict::NotInSquad => Err(PingReject::NotInSquad),
            PingVerdict::WrongSquad => Err(PingReject::WrongSquad),
            PingVerdict::TooSoon => Err(PingReject::RateLimited),
        }
    }
}
