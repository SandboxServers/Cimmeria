//! The offer rules against the plain Rust they replaced, copied here as the
//! reference.

use super::org_offer_kernel::*;
use super::{PENDING_CREATION_ATTEMPTS, PENDING_CREATION_TTL};

/// No offer, or one in space 7 with every edge of age, budget and flight.
fn offers() -> Vec<Option<Offer>> {
    let ttl = u64::try_from(PENDING_CREATION_TTL.as_nanos()).unwrap();
    let mut all = vec![None];
    for age_ns in [0, 1, ttl - 1, ttl, ttl + 1, u64::MAX] {
        for attempts_left in [0, 1, 2, 3, u8::MAX] {
            for in_flight in [false, true] {
                all.push(Some(Offer {
                    age_ns,
                    space_id: 7,
                    attempts_left,
                    in_flight,
                }));
            }
        }
    }
    all
}

fn old_expired(offer: &Offer) -> bool {
    u128::from(offer.age_ns) >= PENDING_CREATION_TTL.as_nanos()
}

#[test]
fn opening_matches_the_old_rule() {
    for held in offers() {
        let old = match held {
            Some(o) if !old_expired(&o) && o.attempts_left == 0 => OpenPlan::Spent,
            Some(o) if !old_expired(&o) => OpenPlan::Refresh,
            _ => OpenPlan::Create(PENDING_CREATION_ATTEMPTS),
        };
        assert_eq!(open_offer(held), old, "{held:?}");
    }
}

fn old_send(held: Option<Offer>, space_id: u32) -> NameVerdict {
    let Some(p) = held else {
        return NameVerdict::NoOffer;
    };
    if old_expired(&p) {
        return NameVerdict::Expired;
    }
    if p.space_id != space_id {
        return NameVerdict::SpaceChanged;
    }
    if p.in_flight {
        return NameVerdict::InFlight;
    }
    if p.attempts_left == 0 {
        return NameVerdict::Exhausted;
    }
    NameVerdict::Send
}

#[test]
fn sending_a_name_matches_the_old_order() {
    for held in offers() {
        for space_id in [7, 8] {
            assert_eq!(send_name(held, space_id), old_send(held, space_id));
        }
    }
}

#[test]
fn a_refusal_costs_what_it_did() {
    for attempts in 0..=u8::MAX {
        let left = charge_refusal(attempts);
        assert_eq!(left.attempts_left, attempts.saturating_sub(1));
        assert!(!left.in_flight);
    }
}
