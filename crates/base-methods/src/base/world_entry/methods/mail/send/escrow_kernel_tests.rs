//! `escrow_kernel` against the rules it replaced, and the constants written
//! in the kernel against the Rust ones.

use cimmeria_entity::inventory::{INV_BANK, INV_BUYBACK, INV_COMMAND_BANK};

use super::super::system::SERVER_HELD_CONTAINERS;
use super::attachment::POSTAGE;
use super::deliver::MAILBOX_CAP;
use super::escrow::MAILABLE_CONTAINERS;
use super::escrow_kernel::*;

const EDGES: [i32; 9] = [i32::MIN, -25, -1, 0, 1, 2, 25, i32::MAX - 1, i32::MAX];

/// The checks `attachment::validate` made before the kernel.
fn old_attachment(cash: i32, cod: bool, item_id: i32, quantity: i32) -> AttachmentVerdict {
    if !(cash != 0 || cod || item_id != 0 || quantity != 0) {
        AttachmentVerdict::TextOnly
    } else if cash < 0 {
        AttachmentVerdict::NegativeCash
    } else if item_id == 0 && quantity != 0 {
        AttachmentVerdict::QuantityWithoutItem
    } else if item_id != 0 && quantity <= 0 {
        AttachmentVerdict::InvalidQuantity
    } else if cod && item_id == 0 {
        AttachmentVerdict::CodWithoutItem
    } else if cod && cash <= 0 {
        AttachmentVerdict::CodWithoutPrice
    } else {
        AttachmentVerdict::Attached
    }
}

#[test]
fn attachment_verdict_matches_the_old_checks() {
    for cash in EDGES {
        for cod in [false, true] {
            for item_id in EDGES {
                for quantity in EDGES {
                    assert_eq!(
                        attachment_verdict(cash, cod, item_id, quantity),
                        old_attachment(cash, cod, item_id, quantity),
                        "cash {cash} cod {cod} item {item_id} x{quantity}"
                    );
                }
            }
        }
    }
}

/// Every cost a validated attachment can have. Negative cash never gets here.
#[test]
fn sender_cost_matches_the_old_sum() {
    for cash in EDGES.into_iter().filter(|c| *c >= 0) {
        for cod in [false, true] {
            let gift = if cod { 0 } else { i64::from(cash) };
            assert_eq!(sender_cost(cash, cod), POSTAGE + gift);
        }
    }
    assert_eq!(sender_cost(-1_000, false), POSTAGE);
}

fn old_source(container_id: i32, bound: bool, stack: i32, quantity: i32) -> SourceVerdict {
    match container_id {
        c if MAILABLE_CONTAINERS.contains(&c) => {}
        INV_BANK..=INV_COMMAND_BANK => return SourceVerdict::InVault,
        INV_BUYBACK => return SourceVerdict::InBuyback,
        _ => return SourceVerdict::NotInCarriedBag,
    }
    if bound {
        SourceVerdict::Bound
    } else if quantity > stack {
        SourceVerdict::ExceedsStack
    } else {
        SourceVerdict::Mailable
    }
}

#[test]
fn source_verdict_matches_the_old_checks() {
    for container_id in (-2..=25).chain([i32::MIN, i32::MAX]) {
        for bound in [false, true] {
            for stack in EDGES {
                for quantity in EDGES {
                    assert_eq!(
                        source_verdict(container_id, bound, stack, quantity),
                        old_source(container_id, bound, stack, quantity),
                        "bag {container_id} bound {bound} {quantity} of {stack}"
                    );
                }
            }
        }
    }
}

/// A whole-row move or a split, exactly as before, for every quantity the
/// checks let through; nothing for the rest.
#[test]
fn split_conserves_the_stack() {
    for stack in 0..=30 {
        for quantity in -2..=32 {
            match split_for_escrow(stack, quantity) {
                Some(split) => {
                    assert!((1..=stack).contains(&quantity));
                    assert_eq!(split.kept() == 0, quantity == stack);
                    assert_eq!(
                        (split.escrowed(), split.kept()),
                        (quantity, stack - quantity)
                    );
                }
                None => assert!(!(1..=stack).contains(&quantity), "{quantity} of {stack}"),
            }
        }
    }
}

#[test]
fn recipient_verdict_matches_the_old_order_and_the_cap() {
    for open in [
        0,
        1,
        MAILBOX_CAP - 1,
        MAILBOX_CAP,
        MAILBOX_CAP + 1,
        i64::MAX,
    ] {
        for ignores in [false, true] {
            assert_eq!(
                recipient_verdict(false, ignores, open),
                RecipientVerdict::Gone
            );
            let want = if ignores {
                RecipientVerdict::Ignoring
            } else if open >= MAILBOX_CAP {
                RecipientVerdict::MailboxFull
            } else {
                RecipientVerdict::Deliver
            };
            assert_eq!(recipient_verdict(true, ignores, open), want, "open {open}");
        }
    }
}

#[test]
fn server_mail_rules_match_the_old_checks() {
    for cash in [
        i64::MIN,
        -1,
        0,
        1,
        i64::from(i32::MAX),
        i64::from(i32::MAX) + 1,
    ] {
        let want = if cash < 0 {
            SystemCashVerdict::Negative
        } else if cash > i64::from(i32::MAX) {
            SystemCashVerdict::TooLarge
        } else {
            SystemCashVerdict::Payable
        };
        assert_eq!(system_cash_verdict(cash), want, "{cash}");
    }
    for max in EDGES {
        assert_eq!(mint_stack_limit(max), max.max(1));
    }
    for container_id in -1..=22 {
        for bound in [false, true] {
            for (owner, expected, recipient) in [(7, 7, 7), (7, 7, 8), (7, 8, 7), (7, 8, 8)] {
                let want = if owner != expected {
                    ServerHeldVerdict::WrongOwner
                } else if !SERVER_HELD_CONTAINERS.contains(&container_id) {
                    ServerHeldVerdict::NotServerHeld
                } else if bound && recipient != owner {
                    ServerHeldVerdict::BoundToOwner
                } else {
                    ServerHeldVerdict::Movable
                };
                assert_eq!(
                    server_held_verdict(owner, expected, container_id, bound, recipient),
                    want,
                    "bag {container_id} bound {bound} {owner}/{expected} to {recipient}"
                );
            }
        }
    }
}
