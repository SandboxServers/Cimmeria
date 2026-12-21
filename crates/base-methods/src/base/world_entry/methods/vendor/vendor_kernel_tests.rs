//! Edge cases of the verified vendor rules: negative inputs, the `i32`
//! limits, and the refusal reasons the handlers report.

use super::cash_refusal_reason;
use super::vendor_kernel::{
    accumulate_nonneg_cost, compute_line_cash_cost, compute_positive_line_qty, credit_sell_payout,
    debit_player_cash, validate_purchase_qty, VendorCashRejection,
};

#[test]
fn purchase_qty_must_be_between_one_and_the_cap() {
    assert!(validate_purchase_qty(1, 9_999));
    assert!(validate_purchase_qty(9_999, 9_999));
    for requested in [i32::MIN, -1, 0, 10_000, i32::MAX] {
        assert!(!validate_purchase_qty(requested, 9_999), "{requested}");
    }
    assert!(!validate_purchase_qty(1, 0));
}

#[test]
fn line_qty_is_exact_and_positive_or_nothing() {
    assert_eq!(compute_positive_line_qty(3, 4), Some(12));
    assert_eq!(compute_positive_line_qty(i32::MAX, 1), Some(i32::MAX));
    assert_eq!(compute_positive_line_qty(i32::MAX, 2), None);
    assert_eq!(compute_positive_line_qty(65_536, 32_768), None);
    for (unit_qty, requested) in [(0, 1), (1, 0), (-1, 1), (1, -1), (-1, -1), (i32::MIN, -1)] {
        assert_eq!(
            compute_positive_line_qty(unit_qty, requested),
            None,
            "{unit_qty} * {requested}"
        );
    }
}

#[test]
fn line_cost_refuses_negative_prices_and_overflow() {
    assert_eq!(compute_line_cash_cost(250, 4), Some(1_000));
    assert_eq!(compute_line_cash_cost(0, i32::MAX), Some(0));
    assert_eq!(compute_line_cash_cost(i32::MAX, 0), Some(0));
    assert_eq!(compute_line_cash_cost(1, i32::MAX), Some(i32::MAX));
    assert_eq!(compute_line_cash_cost(2, i32::MAX), None);
    for (unit_price, requested) in [(-1, 1), (1, -1), (-1, -1), (-1, 0), (i32::MIN, -1)] {
        assert_eq!(
            compute_line_cash_cost(unit_price, requested),
            None,
            "{unit_price} * {requested}"
        );
    }
}

#[test]
fn totals_refuse_negative_terms_and_overflow() {
    assert_eq!(accumulate_nonneg_cost(10, 5), Some(15));
    assert_eq!(accumulate_nonneg_cost(i32::MAX - 1, 1), Some(i32::MAX));
    assert_eq!(accumulate_nonneg_cost(i32::MAX, 0), Some(i32::MAX));
    assert_eq!(accumulate_nonneg_cost(i32::MAX, 1), None);
    assert_eq!(accumulate_nonneg_cost(1, i32::MAX), None);
    assert_eq!(accumulate_nonneg_cost(-1, 5), None);
    assert_eq!(accumulate_nonneg_cost(5, -1), None);
    assert_eq!(accumulate_nonneg_cost(i32::MIN, i32::MIN), None);
}

#[test]
fn debit_never_overdraws_or_mints_cash() {
    assert_eq!(debit_player_cash(100, 100), Ok(0));
    assert_eq!(debit_player_cash(100, 0), Ok(100));
    assert_eq!(debit_player_cash(i32::MAX, i32::MAX), Ok(0));
    assert_eq!(
        debit_player_cash(99, 100),
        Err(VendorCashRejection::InsufficientFunds)
    );
    assert_eq!(
        debit_player_cash(i32::MIN, i32::MAX),
        Err(VendorCashRejection::InsufficientFunds)
    );
    assert_eq!(
        debit_player_cash(-1, 0),
        Err(VendorCashRejection::InsufficientFunds)
    );
    for total_cost in [-1, i32::MIN] {
        assert_eq!(
            debit_player_cash(i32::MAX, total_cost),
            Err(VendorCashRejection::NegativeCost),
            "{total_cost}"
        );
    }
}

#[test]
fn credit_refuses_negative_payouts_and_overflow() {
    assert_eq!(credit_sell_payout(100, 1_000), Some(1_100));
    assert_eq!(credit_sell_payout(i32::MAX - 1, 1), Some(i32::MAX));
    assert_eq!(credit_sell_payout(i32::MAX, 0), Some(i32::MAX));
    assert_eq!(credit_sell_payout(i32::MAX, 1), None);
    assert_eq!(credit_sell_payout(1, i32::MAX), None);
    assert_eq!(credit_sell_payout(100, -1), None);
    assert_eq!(credit_sell_payout(i32::MIN, i32::MAX), Some(-1));
}

#[test]
fn cash_refusals_keep_their_telemetry_reasons() {
    assert_eq!(
        cash_refusal_reason(VendorCashRejection::InsufficientFunds),
        "insufficient_cash"
    );
    assert_eq!(
        cash_refusal_reason(VendorCashRejection::NegativeCost),
        "negative_price"
    );
}
