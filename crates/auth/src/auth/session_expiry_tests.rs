//! The verified expiry rules and the sealed-secret wrapper, as this crate
//! uses them.

use std::time::Duration;

use super::launch_ticket::{TICKET_ABSOLUTE, TICKET_IDLE, TICKET_UNREDEEMED};
use super::{lifetime_over, SESSION_TTL, TICKET_TTL};
use crate::session_ticket_kernel::{seal_ticket, sealed_ticket_expired};

const LIFETIMES: [Duration; 5] = [
    SESSION_TTL,
    TICKET_TTL,
    TICKET_UNREDEEMED,
    TICKET_IDLE,
    TICKET_ABSOLUTE,
];

/// `lifetime_over` reads whole seconds, so a lifetime with a fraction would
/// be cut short.
#[test]
fn every_lifetime_is_a_whole_number_of_seconds() {
    for ttl in LIFETIMES {
        assert_eq!(ttl.subsec_nanos(), 0, "{ttl:?}");
    }
}

#[test]
fn lifetime_over_matches_the_duration_comparison_at_the_boundary() {
    let nano = Duration::from_nanos(1);
    for ttl in LIFETIMES {
        for age in [Duration::ZERO, ttl - nano, ttl, ttl + nano] {
            assert_eq!(lifetime_over(age, ttl), age >= ttl, "{age:?} of {ttl:?}");
        }
    }
}

#[test]
fn sealed_ticket_expires_at_its_lifetime() {
    let ticket = seal_ticket(7, 100, 30);
    assert!(!sealed_ticket_expired(&ticket, 0));
    assert!(!sealed_ticket_expired(&ticket, 129));
    assert!(sealed_ticket_expired(&ticket, 130));
}

/// A contract can't compare secrets: this pins that sealing keeps the one passed in.
#[test]
fn sealed_ticket_keeps_its_secret() {
    for secret in [0, 1, 0xDEAD_BEEF_CAFE_F00D, u64::MAX] {
        assert_eq!(seal_ticket(secret, 100, 30).secret.expose_secret(), secret);
    }
}

/// No proof covers formatting: this pins what the generated wrapper prints.
#[test]
fn sealed_ticket_formatting_never_shows_the_secret() {
    const SECRET: u64 = 0xDEAD_BEEF_CAFE_F00D;
    let ticket = seal_ticket(SECRET, 100, 30);
    assert_eq!(format!("{}", ticket.secret), "[REDACTED]");
    assert_eq!(format!("{:?}", ticket.secret), "[REDACTED]");
    for rendered in [format!("{ticket:?}"), format!("{ticket:#?}")] {
        assert!(rendered.contains("[REDACTED]"), "{rendered}");
        assert!(!rendered.contains(&SECRET.to_string()), "{rendered}");
        let lower = rendered.to_ascii_lowercase();
        assert!(!lower.contains("deadbeef"), "{rendered}");
    }
}
