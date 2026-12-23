//! Edge cases of the shared wallet rules at the `i32` limits.

use super::economy_types::{credit_naquadah, debit_naquadah, CashRefusal};

#[test]
fn debit_never_overdraws_or_mints_cash() {
    assert_eq!(debit_naquadah(100, 100), Ok(0));
    assert_eq!(debit_naquadah(100, 0), Ok(100));
    assert_eq!(debit_naquadah(i32::MAX, i32::MAX), Ok(0));
    assert_eq!(debit_naquadah(99, 100), Err(CashRefusal::InsufficientFunds));
    assert_eq!(
        debit_naquadah(i32::MIN, i32::MAX),
        Err(CashRefusal::InsufficientFunds)
    );
    assert_eq!(debit_naquadah(-1, 0), Err(CashRefusal::InsufficientFunds));
    for amount in [-1, i32::MIN] {
        assert_eq!(
            debit_naquadah(i32::MAX, amount),
            Err(CashRefusal::NegativeAmount),
            "{amount}"
        );
    }
}

#[test]
fn credit_refuses_negative_amounts_and_overflow() {
    assert_eq!(credit_naquadah(100, 1_000), Some(1_100));
    assert_eq!(credit_naquadah(i32::MAX - 1, 1), Some(i32::MAX));
    assert_eq!(credit_naquadah(i32::MAX, 0), Some(i32::MAX));
    assert_eq!(credit_naquadah(i32::MAX, 1), None);
    assert_eq!(credit_naquadah(1, i32::MAX), None);
    assert_eq!(credit_naquadah(100, -1), None);
    assert_eq!(credit_naquadah(i32::MIN, i32::MAX), Some(-1));
}
