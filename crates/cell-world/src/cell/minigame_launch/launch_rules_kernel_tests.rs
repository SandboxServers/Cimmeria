//! The proven minigame start checks against copies of the Rust rules they
//! replaced.

use super::launch_rules_kernel::*;

fn bit(bits: u32, i: u32) -> bool {
    bits & (1 << i) != 0
}

#[test]
fn start_checks_match_the_old_rules() {
    for b in 0..1u32 << 5 {
        let (same_player, dead, same_space, playing, offer) =
            (bit(b, 0), bit(b, 1), bit(b, 2), bit(b, 3), bit(b, 4));
        // `drain_refusal` as it was.
        let old = if !same_player {
            StartCheck::PlayerMismatch
        } else if dead {
            StartCheck::PlayerDead
        } else if !same_space {
            StartCheck::PlayerMoved
        } else if playing {
            StartCheck::AlreadyPlaying
        } else if offer {
            StartCheck::OfferPending
        } else {
            StartCheck::MayStart
        };
        assert_eq!(
            queued_check(same_player, dead, same_space, playing, offer),
            old
        );
        // `accept_offer` as it was: `now >= expires_at` is no time left, and
        // dead or moved gave one reason.
        for left in [0, 1, u64::MAX] {
            let old = if left == 0 {
                "offer_expired"
            } else if !same_player {
                "player_mismatch"
            } else if dead || !same_space {
                "stale_offer"
            } else if playing {
                "already_playing"
            } else {
                "ok"
            };
            let new = match accept_check(left, same_player, dead, same_space, playing) {
                StartCheck::OfferExpired => "offer_expired",
                StartCheck::PlayerMismatch => "player_mismatch",
                StartCheck::PlayerDead | StartCheck::PlayerMoved => "stale_offer",
                StartCheck::AlreadyPlaying => "already_playing",
                StartCheck::MayStart => "ok",
                StartCheck::OfferPending => "unreachable",
            };
            assert_eq!(new, old, "{b:b} {left}");
        }
    }
}
