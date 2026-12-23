//! Corpse loot rights (NM-O03g): the mode split, the expiry and the view.
//!
//! OWNER DECISION D-NM63 item 17 and R-OA-7. RECONSTRUCTED. NOT TESTED LIVE.

use std::time::{Duration, Instant};

use super::fixture::*;
use super::*;
use crate::cell::space_manager::SpaceManager;

/// A player who is in no squad and is not the owner.
const STRANGER_PID: i32 = 9999;

/// Agnos is loaded, and the owner and its mate exist.
fn world() -> SpaceManager {
    world_with(&[HOLDER, MATE])
}

/// The credit set of a kill by the owner with its squad mate in range.
fn owner_and_mate() -> CreditSet {
    CreditSet {
        owner: Some((HOLDER, 1007)),
        members: vec![(MATE, 1008)],
        contributors: Vec::new(),
    }
}

/// Reverting the Round Robin deal (no `assigned` entries) makes this fail: the
/// items would all stay open to both players at once.
#[test]
fn round_robin_assigns_items_in_turn() {
    let mut mgr = world();
    form_squad(&mut mgr, &[1008]);
    let corpse = corpse_with_loot(&mut mgr, &[1, 2, 3]);
    stamp_loot_rights(&mut mgr, corpse, &owner_and_mate(), Instant::now());
    let r = rights(&mgr, corpse);
    assert_eq!(r.eligible.iter().copied().collect::<Vec<_>>(), [1007, 1008]);
    assert_eq!(r.assigned, [(1, 1007), (2, 1008), (3, 1007)].into());
}

/// Free For All assigns nothing, so every eligible player may take every item.
#[test]
fn free_for_all_assigns_nothing() {
    let mut mgr = world();
    form_squad(&mut mgr, &[1008]);
    mgr.resources.squads_mut().set_loot(1007, 1).unwrap();
    let corpse = corpse_with_loot(&mut mgr, &[1, 2]);
    stamp_loot_rights(&mut mgr, corpse, &owner_and_mate(), Instant::now());
    let r = rights(&mgr, corpse);
    assert!(r.assigned.is_empty());
    assert!(r.may_take(1008, 1, Instant::now()));
    assert!(r.may_take(1007, 2, Instant::now()));
}

/// With no squad the owner alone is eligible, and nothing is assigned.
#[test]
fn no_squad_means_owner_only() {
    let mut mgr = world();
    let corpse = corpse_with_loot(&mut mgr, &[1, 2]);
    let set = CreditSet {
        owner: Some((HOLDER, 1007)),
        members: Vec::new(),
        contributors: Vec::new(),
    };
    stamp_loot_rights(&mut mgr, corpse, &set, Instant::now());
    let r = rights(&mgr, corpse);
    assert_eq!(r.eligible.iter().copied().collect::<Vec<_>>(), [1007]);
    assert!(r.assigned.is_empty());
    assert!(!r.may_see(1008));
}

/// An item dealt to one player stays with it until `open_after` has passed,
/// then every eligible player may take it. Reverting the expiry check keeps
/// the item with its holder forever and fails the last assertion.
#[test]
fn assigned_items_open_to_all_eligible_after_expiry() {
    let mut mgr = world();
    form_squad(&mut mgr, &[1008]);
    let corpse = corpse_with_loot(&mut mgr, &[1, 2]);
    let t0 = Instant::now();
    stamp_loot_rights(&mut mgr, corpse, &owner_and_mate(), t0);
    let r = rights(&mgr, corpse);
    let open = Duration::from_secs(30);
    assert_eq!(r.open_after, open);
    assert!(!r.may_take(1008, 1, t0 + Duration::from_secs(5)));
    assert!(r.may_take(1007, 1, t0 + Duration::from_secs(5)));
    assert!(r.may_take(1008, 1, t0 + open));
}

/// The loot reservation is its own setting (NM-O06h, D-NM78). With expiry 30 s
/// and reservation 5 s, an item dealt to one player opens to the mate at 5 s,
/// not 30 s. Reverting `open_after` to `.expiry` keeps the item with its holder
/// at 5 s, so the first assertion fails.
#[test]
fn reservation_is_independent_of_expiry() {
    let mut mgr = world();
    form_squad(&mut mgr, &[1008]);
    mgr.resources.insert(OwnershipSettings {
        expiry: Duration::from_secs(30),
        range_m: 150.0,
        loot_reservation: Duration::from_secs(5),
    });
    let corpse = corpse_with_loot(&mut mgr, &[1, 2]);
    let t0 = Instant::now();
    stamp_loot_rights(&mut mgr, corpse, &owner_and_mate(), t0);
    let r = rights(&mgr, corpse);
    assert_eq!(r.open_after, Duration::from_secs(5));
    assert!(!r.may_take(1008, 1, t0 + Duration::from_secs(4)));
    assert!(r.may_take(1008, 1, t0 + Duration::from_secs(5)));
}

/// A player outside the eligible set sees no loot at all, and an unknown
/// looter sees nothing either. An eligible player sees only what it may take.
#[test]
fn a_non_eligible_player_sees_nothing() {
    let mut mgr = world();
    form_squad(&mut mgr, &[1008]);
    let corpse = corpse_with_loot(&mut mgr, &[1, 2, 3]);
    let t0 = Instant::now();
    stamp_loot_rights(&mut mgr, corpse, &owner_and_mate(), t0);
    assert!(mgr.loot_view_at(corpse, Some(STRANGER_PID), t0).is_empty());
    assert!(mgr.loot_view_at(corpse, None, t0).is_empty());
    let mine: Vec<i32> = mgr
        .loot_view_at(corpse, Some(1007), t0)
        .iter()
        .map(|li| li.index)
        .collect();
    assert_eq!(mine, [1, 3]);
    assert!(mgr.corpse_loot_remaining(corpse));
}

/// A corpse without loot rights keeps today's shared list for every looter.
#[test]
fn no_rights_means_today_shared_list() {
    let mut mgr = world();
    let corpse = corpse_with_loot(&mut mgr, &[1, 2]);
    let t0 = Instant::now();
    assert_eq!(mgr.loot_view_at(corpse, Some(1007), t0).len(), 2);
    assert_eq!(mgr.loot_view_at(corpse, Some(STRANGER_PID), t0).len(), 2);
    assert_eq!(mgr.loot_view_at(corpse, None, t0).len(), 2);
    assert!(mgr.corpse_loot_remaining(corpse));
}
