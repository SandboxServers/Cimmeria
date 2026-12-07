//! Unit tests for the ownership policy (OWNER DECISION D-NM63; RECONSTRUCTED,
//! NOT TESTED LIVE). Each test pins one row of the packet's table.

use super::*;

/// A player attacker with the given entity and player ids.
fn player(entity_id: u32, player_id: i32) -> Attacker {
    Attacker::Player {
        entity_id,
        player_id,
    }
}

/// An NPC attacker with the given entity id.
fn npc(entity_id: u32) -> Attacker {
    Attacker::Npc { entity_id }
}

/// A player hold by (entity 1, player 10) tapped at `t0`.
fn player_hold(t0: Instant) -> Option<EncounterOwnership> {
    let mut state = None;
    assert_eq!(
        on_damaging_hit(&mut state, player(1, 10), 5.0, t0),
        TapOutcome::Tapped
    );
    state
}

/// An NPC hold on entity 99 first hit at `t0`.
fn npc_hold(t0: Instant) -> Option<EncounterOwnership> {
    let mut state = None;
    assert_eq!(
        on_damaging_hit(&mut state, npc(99), 5.0, t0),
        TapOutcome::NpcHeld
    );
    state
}

/// The holder that `player_hold` creates: entity 1, player 10.
fn holder_10() -> Holder {
    Holder::Player {
        entity_id: 1,
        player_id: 10,
    }
}

/// D-NM36: reverting the first-hit tap (the `None` + Player arm) makes this fail: the
/// first player hit would not take the hold.
#[test]
fn first_player_hit_taps() {
    let t0 = Instant::now();
    let mut state = None;
    assert_eq!(
        on_damaging_hit(&mut state, player(1, 10), 5.0, t0),
        TapOutcome::Tapped
    );
    let own = state.expect("the first player hit takes the hold");
    assert_eq!(own.holder, holder_10());
    assert_eq!(own.contributors.get(&10).map(|c| c.damage), Some(5.0));
}

/// D-NM36: reverting the contributor-only arm (a second player hit on a
/// player hold) would move the hold, or drop the contribution.
#[test]
fn second_player_hit_only_contributes() {
    let t0 = Instant::now();
    let mut state = player_hold(t0);
    assert_eq!(
        on_damaging_hit(&mut state, player(2, 20), 7.0, t0),
        TapOutcome::Contributed
    );
    let own = state.expect("the hold stays");
    assert_eq!(own.holder, holder_10());
    assert_eq!(own.contributors.get(&20).map(|c| c.damage), Some(7.0));
}

/// Item 15: reverting the `None` + Npc arm makes this fail; the first NPC hit
/// on an untapped NPC would not take an NPC hold.
#[test]
fn npc_first_hit_takes_an_npc_hold() {
    let t0 = Instant::now();
    let state = npc_hold(t0);
    let own = state.expect("the NPC hold is set");
    assert_eq!(own.holder, Holder::Npc { entity_id: 99 });
    assert!(own.contributors.is_empty());
}

/// Item 15: reverting the NPC-hold replacement (the Npc + Player arm) makes this
/// fail; the player hit would stay Ignored and the NPC hold would remain.
#[test]
fn player_hit_replaces_an_npc_hold() {
    let t0 = Instant::now();
    let mut state = npc_hold(t0);
    let t1 = t0 + Duration::from_secs(3);
    assert_eq!(
        on_damaging_hit(&mut state, player(1, 10), 4.0, t1),
        TapOutcome::Replaced
    );
    let own = state.expect("the hold is kept");
    assert_eq!(own.holder, holder_10());
    assert_eq!(own.tapped_at, t1);
    assert_eq!(own.contributors.get(&10).map(|c| c.damage), Some(4.0));
}

/// Item 15: reverting the Player-hold guard (letting an NPC hit change a player
/// hold) makes this fail; the holder would change to the NPC.
#[test]
fn npc_hit_never_replaces_a_player_hold() {
    let t0 = Instant::now();
    let mut state = player_hold(t0);
    assert_eq!(
        on_damaging_hit(&mut state, npc(98), 4.0, t0),
        TapOutcome::Ignored
    );
    let own = state.expect("the hold is kept");
    assert_eq!(own.holder, holder_10());
}

/// Item 15: reverting the NPC-on-NPC guard (an NPC hit replacing an NPC hold)
/// makes this fail; the holder would become the second NPC.
#[test]
fn second_npc_never_replaces_an_npc_hold() {
    let t0 = Instant::now();
    let mut state = npc_hold(t0);
    assert_eq!(
        on_damaging_hit(&mut state, npc(98), 4.0, t0),
        TapOutcome::Ignored
    );
    let own = state.expect("the hold is kept");
    assert_eq!(own.holder, Holder::Npc { entity_id: 99 });
}

/// The holder's hit refreshes `last_holder_damage`. Reverting the refresh makes
/// the assertion fail: the timestamp would stay at the tap.
#[test]
fn holder_hit_refreshes_last_damage() {
    let t0 = Instant::now();
    let mut state = player_hold(t0);
    let t1 = t0 + Duration::from_secs(10);
    assert_eq!(
        on_damaging_hit(&mut state, player(1, 10), 3.0, t1),
        TapOutcome::Contributed
    );
    assert_eq!(state.expect("the hold stays").last_holder_damage, t1);
}

/// Items 1 and 9: a squad member's hit refreshes the holder's damage time when
/// the attacker is in the holder's squad, and does not otherwise. Reverting the
/// squad flag makes the first assertion fail.
#[test]
fn squad_member_hit_refreshes_holder_damage() {
    let t0 = Instant::now();
    let t1 = t0 + Duration::from_secs(10);
    let mut squad = player_hold(t0);
    assert_eq!(
        on_damaging_hit_in_squad(&mut squad, player(2, 20), 3.0, t1, true),
        TapOutcome::Contributed
    );
    assert_eq!(squad.expect("the hold stays").last_holder_damage, t1);

    let mut stranger = player_hold(t0);
    on_damaging_hit_in_squad(&mut stranger, player(3, 30), 3.0, t1, false);
    assert_eq!(stranger.expect("the hold stays").last_holder_damage, t0);
}

/// Item 9 (30 s): a player hold with no damage and no presence expires at
/// `expiry`. Reverting `is_expired` to never expire makes the second assertion
/// fail.
#[test]
fn player_hold_expires_after_expiry_without_damage_or_presence() {
    let t0 = Instant::now();
    let own = player_hold(t0).expect("the hold is set");
    let expiry = Duration::from_secs(30);
    assert!(!is_expired(&own, t0 + Duration::from_secs(29), expiry));
    assert!(is_expired(&own, t0 + Duration::from_secs(30), expiry));
}

/// Item 6: a presence sweep keeps a player hold alive past `expiry` from the
/// tap. Reverting the presence term in `is_expired` makes the first assertion
/// fail.
#[test]
fn presence_keeps_a_player_hold() {
    let t0 = Instant::now();
    let mut own = player_hold(t0).expect("the hold is set");
    own.last_presence = t0 + Duration::from_secs(25);
    let expiry = Duration::from_secs(30);
    assert!(!is_expired(&own, t0 + Duration::from_secs(40), expiry));
    assert!(is_expired(&own, t0 + Duration::from_secs(56), expiry));
}

/// An NPC hold expires `expiry` after its last damage, and a same-NPC hit
/// refreshes that damage. Reverting the same-NPC refresh makes the first
/// assertion fail.
#[test]
fn npc_hold_expires_after_expiry_without_its_damage() {
    let t0 = Instant::now();
    let mut state = npc_hold(t0);
    let t1 = t0 + Duration::from_secs(20);
    assert_eq!(
        on_damaging_hit(&mut state, npc(99), 2.0, t1),
        TapOutcome::Ignored
    );
    let own = state.expect("the NPC hold is kept");
    let expiry = Duration::from_secs(30);
    assert!(!is_expired(&own, t0 + Duration::from_secs(40), expiry));
    assert!(is_expired(&own, t0 + Duration::from_secs(50), expiry));
}

/// Item 15: an NPC hold yields no credit set. Reverting the `Npc` arm of
/// `credit_set` makes this fail; the NPC hold would pay someone.
#[test]
fn credit_set_is_none_for_an_npc_hold() {
    let facts = CreditFacts {
        owner_in_space: true,
        members_in_range: vec![(2, 20)],
        contributors_in_range: vec![(3, 30)],
        mode: None,
    };
    assert!(credit_set(Holder::Npc { entity_id: 99 }, &facts).is_none());
}

/// Items 3/4: the credit set is owner first, members and contributors sorted by
/// player_id, with no duplicates and no owner repeats. Reverting the dedupe
/// makes the assertions fail.
#[test]
fn credit_set_orders_owner_members_contributors_without_duplicates() {
    let facts = CreditFacts {
        owner_in_space: true,
        members_in_range: vec![(4, 40), (2, 20), (1, 10), (4, 40)],
        contributors_in_range: vec![(9, 90), (2, 20), (3, 30)],
        mode: None,
    };
    let set = credit_set(holder_10(), &facts).expect("a player hold has a credit set");
    assert_eq!(set.owner, Some((1, 10)));
    assert_eq!(set.members, vec![(2, 20), (4, 40)]);
    assert_eq!(set.contributors, vec![(3, 30), (9, 90)]);
}

/// D-NM37: a `Shared` exception moves every in-range contributor into the
/// members and leaves no contributors. Reverting the `Shared` append makes the
/// assertions fail.
#[test]
fn shared_mode_moves_contributors_into_members() {
    let facts = CreditFacts {
        owner_in_space: true,
        members_in_range: vec![(4, 40), (2, 20)],
        contributors_in_range: vec![(3, 30), (9, 90)],
        mode: Some(ExceptionMode::Shared),
    };
    let set = credit_set(holder_10(), &facts).expect("a player hold has a credit set");
    assert_eq!(set.members, vec![(2, 20), (3, 30), (4, 40), (9, 90)]);
    assert!(set.contributors.is_empty());
}

/// Item 4: floor(base / n) per recipient, n = owner + two members. Base 100
/// gives 33 each. Reverting to the full base per recipient makes this fail.
#[test]
fn xp_shares_split_floor_per_recipient() {
    let set = CreditSet {
        owner: Some((1, 10)),
        members: vec![(2, 20), (3, 30)],
        contributors: vec![],
    };
    assert_eq!(xp_shares(100, &set), vec![(1, 33), (2, 33), (3, 33)]);
    assert!(xp_shares(0, &set).is_empty());
}

/// R-OA-3: with the owner absent, the members split the base between them;
/// with no recipients the result is empty. Reverting the `owner.is_some()`
/// term in `xp_shares` (counting the owner anyway) makes the first assertion
/// fail: 100 / 3 gives 33, not 50.
#[test]
fn xp_shares_owner_absent_splits_among_members() {
    let set = CreditSet {
        owner: None,
        members: vec![(2, 20), (3, 30)],
        contributors: vec![],
    };
    assert_eq!(xp_shares(100, &set), vec![(2, 50), (3, 50)]);
    let none = CreditSet {
        owner: None,
        members: vec![],
        contributors: vec![],
    };
    assert!(xp_shares(100, &none).is_empty());
}

/// Item 4 remainder: base 100 over three recipients is 33 each, so 99 is paid
/// and the remainder of 1 is dropped. Rounding the share up (`div_ceil`) makes
/// this fail: each share would be 34 and 102 would be paid.
#[test]
fn xp_split_floors_and_drops_the_remainder() {
    let set = CreditSet {
        owner: Some((1, 10)),
        members: vec![(2, 20), (3, 30)],
        contributors: vec![],
    };
    let shares = xp_shares(100, &set);
    assert_eq!(shares, vec![(1, 33), (2, 33), (3, 33)]);
    let paid: u64 = shares.iter().map(|&(_, xp)| xp).sum();
    assert_eq!(paid, 99, "the remainder of 1 is dropped, not paid");
}

/// Item 4 order: the owner's share comes first, then the members in the order
/// they are listed (by player_id). A change that puts a member before the
/// owner makes the entity order assertion fail.
#[test]
fn xp_split_owner_first_then_members() {
    let set = CreditSet {
        owner: Some((1, 10)),
        members: vec![(3, 30), (2, 20)],
        contributors: vec![],
    };
    let shares = xp_shares(90, &set);
    let eids: Vec<u32> = shares.iter().map(|&(eid, _)| eid).collect();
    assert_eq!(eids, vec![1, 3, 2]);
    assert!(shares.iter().all(|&(_, xp)| xp == 30));
}
