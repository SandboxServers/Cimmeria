//! The session matching rules against the plain Rust they replaced, copied
//! here as the reference.

use super::rules::*;

const ENTITIES: [Option<u32>; 4] = [None, Some(0), Some(7), Some(8)];
const PLAYERS: [Option<i32>; 5] = [None, Some(-1), Some(0), Some(11), Some(12)];
const LOGINS: [u64; 4] = [0, 1, 2, u64::MAX];

fn owners() -> impl Iterator<Item = LiveOwner> {
    ENTITIES.into_iter().flat_map(|entity_id| {
        PLAYERS.into_iter().map(move |player_id| LiveOwner {
            entity_id,
            player_id,
        })
    })
}

#[test]
fn a_login_matches_as_it_did() {
    for owner in owners() {
        for live in LOGINS {
            for player in [-1, 0, 11] {
                for bound in LOGINS {
                    let old = bound != 0
                        && live == bound
                        && owner.entity_id == Some(7)
                        && owner.player_id == Some(player);
                    assert_eq!(same_login(bound, live, 7, player, owner), old);
                }
                let old = player > 0
                    && live != 0
                    && owner.entity_id == Some(7)
                    && owner.player_id == Some(player);
                assert_eq!(may_bind(live, 7, player, owner), old);
            }
        }
    }
}

#[test]
fn a_world_entry_matches_as_it_did() {
    for owner in owners() {
        for bits in 0..16u8 {
            for epoch in [None, Some(4), Some(5), Some(6)] {
                let bit = |n: u8| bits & (1 << n) != 0;
                let facts = EntryFacts {
                    same_connection: bit(0),
                    canceled: bit(1),
                    same_login_time: bit(2),
                    same_key: bit(3),
                    epoch,
                };
                let old = facts.same_connection
                    && !facts.canceled
                    && facts.same_login_time
                    && owner.entity_id == Some(7)
                    && owner.player_id == Some(11)
                    && epoch == Some(5)
                    && facts.same_key;
                assert_eq!(same_entry(facts, 5, 7, 11, owner), old);
            }
        }
    }
}

#[test]
fn entry_numbers_count_as_they_did() {
    for last in [0, 1, u64::MAX - 1, u64::MAX] {
        assert_eq!(next_epoch(last), last.checked_add(1));
    }
}
