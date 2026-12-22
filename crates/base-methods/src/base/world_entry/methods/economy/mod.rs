//! Verified money rules of the Black Market, the player trade and the vendor.
//!
//! Each `.pf` file here is the source; the sibling `.rs` is generated from it by
//! `proofc`. Edit the `.pf`, never the `.rs`. The kernels share one directory
//! because `use` only resolves in the importing file's directory or below.
//!
//! - `economy_types`: the wallet debit and credit rules, imported by the trade
//!   and vendor kernels and called directly by the vendor handlers.
//! - `black_market_kernel`: listing, bidding and settlement rules.
//! - `trade_swap_kernel`: the cash settlement and parking slots of a trade.
//! - `vendor_kernel`: purchase quantities, line prices and price totals.

pub(super) mod black_market_kernel;
pub(super) mod economy_types;
pub(super) mod trade_swap_kernel;
pub(super) mod vendor_kernel;

#[cfg(test)]
mod economy_types_tests;
