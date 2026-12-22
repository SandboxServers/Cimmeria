//! `claim_kernel` against the rules it replaced, and its written-out constant
//! against the Rust one.

use super::claim_kernel::*;
use super::expiry::MAIL_TTL_SECS;

const CASH: [i64; 9] = [
    i64::MIN,
    -1,
    0,
    1,
    500,
    i32::MAX as i64,
    i32::MAX as i64 + 1,
    i64::MAX - 1,
    i64::MAX,
];
const BOOLS: [bool; 2] = [false, true];

#[test]
fn cash_take_matches_the_old_checks() {
    for cod in BOOLS {
        for cash in CASH {
            let old = if cod {
                CashTake::CodUnpaid
            } else if cash <= 0 {
                CashTake::NoCash
            } else {
                i32::try_from(cash).map_or(CashTake::TooLarge, CashTake::Take)
            };
            assert_eq!(cash_take(cod, cash), old, "cod {cod} cash {cash}");
        }
    }
}

/// The order `pay_cod_tx` refused in: no COD, sender gone, no item, no bag,
/// price past any balance.
#[test]
fn cod_settlement_matches_the_old_checks() {
    for cod in BOOLS {
        for price in CASH {
            assert_eq!(cod_is_payable(cod, price), !(!cod || price <= 0));
            for (sender, item, bag) in triples() {
                let old = if !cod || price <= 0 {
                    CodSettlement::NotCod
                } else if !sender {
                    CodSettlement::CancelSenderGone
                } else if !item {
                    CodSettlement::NoItem
                } else if !bag {
                    CodSettlement::NoCarriedBag
                } else {
                    i32::try_from(price).map_or(CodSettlement::TooExpensive, CodSettlement::Charge)
                };
                assert_eq!(
                    cod_settlement(cod, price, sender, item, bag),
                    old,
                    "cod {cod} price {price} sender {sender} item {item} bag {bag}"
                );
            }
        }
    }
}

fn triples() -> impl Iterator<Item = (bool, bool, bool)> {
    (0..8).map(|i| (i & 1 != 0, i & 2 != 0, i & 4 != 0))
}

#[test]
fn mail_cash_matches_the_old_split() {
    for cash in CASH {
        let cod = mail_cash(true, cash);
        assert_eq!((cod.gift(), cod.cod_price()), (0, cash));
        let gift = mail_cash(false, cash);
        assert_eq!((gift.gift(), gift.cod_price()), (cash, 0));
    }
}

#[test]
fn return_verdict_matches_the_old_checks() {
    for archived in BOOLS {
        for (returned, cod_paid, has_sender) in triples() {
            let old = if archived {
                ReturnVerdict::Archived
            } else if returned {
                ReturnVerdict::AlreadyReturned
            } else if cod_paid {
                ReturnVerdict::CodPaid
            } else if !has_sender {
                ReturnVerdict::NoSender
            } else {
                ReturnVerdict::Returnable
            };
            assert_eq!(
                return_verdict(archived, returned, cod_paid, has_sender),
                old
            );
        }
    }
}

#[test]
fn expiry_time_matches_the_ttl() {
    assert_eq!(MAIL_TTL_SECS, 2_592_000);
    for sent in [i32::MIN, -1, 0, 1_790_000_000, i32::MAX - 1, i32::MAX] {
        assert_eq!(mail_expires_at(sent), sent.saturating_add(MAIL_TTL_SECS));
    }
}

#[test]
fn due_verdict_matches_the_old_checks() {
    let times = [i32::MIN, 0, 99, 100, 101, i32::MAX];
    for archived in BOOLS {
        for expires_at in times.into_iter().map(Some).chain([None]) {
            for now in times {
                let old = if archived {
                    DueVerdict::NeverExpires
                } else if expires_at.filter(|at| *at <= now).is_none() {
                    DueVerdict::NotDue
                } else {
                    DueVerdict::Due
                };
                assert_eq!(due_verdict(archived, expires_at, now), old);
            }
        }
    }
}

#[test]
fn expiry_plan_matches_the_old_checks() {
    for has_item in BOOLS {
        for cod in BOOLS {
            for cash in CASH {
                for (returned, cod_paid, has_sender) in triples() {
                    let gift_cash = if cod { 0 } else { cash };
                    let returnable = !returned && !cod_paid && has_sender;
                    let old = if !has_item && gift_cash == 0 && !(cod && returnable) {
                        ExpiryPlan::Delete
                    } else if returned {
                        ExpiryPlan::KeepReturned
                    } else if cod_paid {
                        ExpiryPlan::KeepCodPaid
                    } else if !has_sender {
                        ExpiryPlan::KeepNoSender
                    } else {
                        ExpiryPlan::SendBack
                    };
                    assert_eq!(
                        expiry_plan(has_item, cod, cash, returned, cod_paid, has_sender),
                        old,
                        "item {has_item} cod {cod} cash {cash} returned {returned} \
                         paid {cod_paid} sender {has_sender}"
                    );
                }
            }
        }
    }
}
