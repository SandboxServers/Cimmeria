//! Server→client arguments for the Black Market (`onBM*`, client indices
//! 90–95), built with the shared codec, plus the listing-time rules the
//! wire exposes: durations (S5), the time-left bucket (S6), the next minimum
//! bid (D6) and the search page budget (S7).
//!
//! Every layout is `cimmeria-patch-wire`'s (re-exported as
//! `cimmeria_wire::black_market`): the client-patch DLL decodes with the same
//! code, so an argument-order slip like S1 fails a test on both sides
//! instead of arriving as garbage in the auction window. `onBMOpen` (90) is
//! sent by the cell's `open_black_market` action.

use cimmeria_wire::black_market::{
    AuctionItem, Encode, OnBMAuctionRemove, OnBMAuctionUpdate, OnBMAuctions, UIAuctionTime,
    MAX_AUCTION_ITEMS, MAX_STRING_LEN,
};

use super::black_market_kernel::{self as kernel, AuctionTier};
use super::types::AuctionRow;

pub use cimmeria_wire::black_market::{serialize_on_bm_error, BMError};

// ── durations (S5) and the time-left bucket (S6) ─────────────────────────

/// The verified kernel's name for a wire tier.
const fn kernel_tier(tier: UIAuctionTime) -> AuctionTier {
    match tier {
        UIAuctionTime::VeryShort => AuctionTier::VeryShort,
        UIAuctionTime::Short => AuctionTier::Short,
        UIAuctionTime::Medium => AuctionTier::Medium,
        UIAuctionTime::Long => AuctionTier::Long,
        UIAuctionTime::VeryLong => AuctionTier::VeryLong,
    }
}

/// The wire tier for a verified kernel tier.
const fn wire_tier(tier: AuctionTier) -> UIAuctionTime {
    match tier {
        AuctionTier::VeryShort => UIAuctionTime::VeryShort,
        AuctionTier::Short => UIAuctionTime::Short,
        AuctionTier::Medium => UIAuctionTime::Medium,
        AuctionTier::Long => UIAuctionTime::Long,
        AuctionTier::VeryLong => UIAuctionTime::VeryLong,
    }
}

/// Hours a listing of each `UIAuctionTime` tier runs, 1-based as the client
/// sends it. The create form offers Medium, Long and VeryLong. No source
/// gives the shipped durations; this table is design (the branch's guess,
/// moved to the 1-based tiers).
///
/// The kernel holds the same table (a `const fn` cannot call into it); a test
/// keeps the two equal.
pub const fn tier_hours(tier: UIAuctionTime) -> i64 {
    match tier {
        UIAuctionTime::VeryShort => 12,
        UIAuctionTime::Short => 24,
        UIAuctionTime::Medium => 48,
        UIAuctionTime::Long => 72,
        UIAuctionTime::VeryLong => 96,
    }
}

/// The tier a raw `auctionLength` byte asks for, clamped to 1–5: 0 becomes
/// VeryShort and anything above 5 VeryLong. The second value is `true` when
/// the byte was out of range, so the caller can log the clamp. The clamped
/// tier is what is stored and echoed, so storage and duration agree.
pub fn clamp_auction_length(raw: u8) -> (UIAuctionTime, bool) {
    let (tier, clamped) = kernel::clamp_auction_length(raw);
    (wire_tier(tier), clamped)
}

/// How long a listing of `tier` runs, in seconds.
pub fn auction_length_seconds(tier: UIAuctionTime) -> i64 {
    kernel::auction_length_seconds(kernel_tier(tier))
}

/// `AuctionItem.endTimeValue` (S6): the time left, as the smallest tier
/// whose full duration covers it. A fresh listing shows its own tier; one
/// with under 12 hours left, or already due, shows VeryShort. The client
/// picks the row's timer icon from it.
pub fn time_left_bucket(expires_at: i32, now: i32) -> UIAuctionTime {
    wire_tier(kernel::time_left_bucket(
        i64::from(expires_at),
        i64::from(now),
    ))
}

// ── bidding (D6) ──────────────────────────────────────────────────────────

/// The minimum next bid over a standing bid (decision D6): 5% more, and
/// at least 1 more.
pub fn next_min_bid(current: i64) -> i64 {
    kernel::next_min_bid(current)
}

/// The lowest bid the server accepts next: the starting price until someone
/// bids (at least 1), then [`next_min_bid`] over the standing bid.
pub fn required_min_bid(auction: &AuctionRow) -> i64 {
    kernel::required_min_bid(
        auction.current_bidder.is_some(),
        i64::from(auction.current_bid),
        i64::from(auction.starting_price),
    )
}

// ── the AuctionItem row ───────────────────────────────────────────────────

/// Clamp a string to the codec's `STRING` cap on a character boundary. A
/// player name is far shorter; this only keeps a bad row from failing the
/// whole reply.
fn capped(s: &str) -> String {
    let max = MAX_STRING_LEN as usize;
    if s.len() <= max {
        return s.to_owned();
    }
    let mut end = max;
    while !s.is_char_boundary(end) {
        end -= 1;
    }
    s[..end].to_owned()
}

/// The `AuctionItem` for `row` as of `now`, with the seller's display name.
pub fn auction_item(row: &AuctionRow, seller_name: &str, now: i32) -> AuctionItem {
    AuctionItem {
        sequence_id: row.sequence_id,
        item_def_id: row.item_def_id,
        stack_size: row.stack_size,
        durability: row.durability,
        charges: row.charges,
        current_bid: row.current_bid,
        buyout_price: row.buyout_price,
        end_time_value: time_left_bucket(row.expires_at, now) as u8,
        next_min_bid_price: required_min_bid(row).min(i64::from(i32::MAX)) as i32,
        seller_name: capped(seller_name),
    }
}

/// Encode an argument list whose strings are already capped and whose
/// array is already within [`MAX_AUCTION_ITEMS`], which cannot fail.
fn encode(args: &impl Encode) -> Vec<u8> {
    args.to_bytes()
        .expect("strings are capped and the page is bounded before encoding")
}

/// `onBMAuctionUpdate(AuctionItem)`.
pub fn serialize_on_bm_auction_update(row: &AuctionRow, seller_name: &str, now: i32) -> Vec<u8> {
    encode(&OnBMAuctionUpdate {
        auction_item: auction_item(row, seller_name, now),
    })
}

/// `onBMAuctionRemove(INT32 sequenceId)`.
pub fn serialize_on_bm_auction_remove(sequence_id: i32) -> Vec<u8> {
    encode(&OnBMAuctionRemove { sequence_id })
}

// ── search paging (S1, S7) ────────────────────────────────────────────────

/// Largest `onBMAuctions` argument payload sent in one message. The reply
/// is one unfragmented entity message: Mercury's body is 1,348 bytes
/// (`cimmeria_mercury::consts::MAX_BODY`), less 8 for the extended
/// entity-method header (id, length, entity id, sub-index), leaving room
/// for 35 piggybacked acks. At the typical 50-byte row that is about 23
/// rows, more than two of the UI's 8-row pages.
pub const AUCTIONS_ARG_BUDGET: usize = 1_200;

/// `onBMAuctions` fixed bytes: the array count, `totalResults`, `clientKey`.
const AUCTIONS_FIXED_LEN: usize = 12;

/// Wire size of one `AuctionItem` with `seller_name`.
fn item_wire_len(item: &AuctionItem) -> usize {
    AuctionItem::MIN_WIRE_LEN + item.seller_name.len()
}

/// How many of `rows`, taken in order, fit one `onBMAuctions` within
/// [`AUCTIONS_ARG_BUDGET`] and [`MAX_AUCTION_ITEMS`].
pub fn rows_that_fit<'a>(
    rows: impl IntoIterator<Item = &'a (AuctionRow, String)>,
    now: i32,
) -> usize {
    let mut size = AUCTIONS_FIXED_LEN;
    let mut n = 0;
    for (row, name) in rows {
        let len = item_wire_len(&auction_item(row, name, now));
        if size + len > AUCTIONS_ARG_BUDGET || n >= MAX_AUCTION_ITEMS as usize {
            break;
        }
        size += len;
        n += 1;
    }
    n
}

/// Build `onBMAuctions(items, totalResults, clientKey)` (S1: the `.def`
/// order), taking rows from `rows` in order while the payload stays within
/// [`AUCTIONS_ARG_BUDGET`] and [`MAX_AUCTION_ITEMS`]. Returns the payload
/// and how many rows it carries. `total_results` is the full match count,
/// never the page size.
pub fn serialize_on_bm_auctions(
    rows: &[(AuctionRow, String)],
    total_results: i32,
    client_key: i32,
    now: i32,
) -> (Vec<u8>, usize) {
    let sent = rows_that_fit(rows, now);
    let auction_items: Vec<AuctionItem> = rows[..sent]
        .iter()
        .map(|(row, name)| auction_item(row, name, now))
        .collect();
    let args = encode(&OnBMAuctions {
        auction_items,
        total_results,
        client_key,
    });
    debug_assert!(args.len() <= AUCTIONS_ARG_BUDGET);
    (args, sent)
}

#[cfg(test)]
mod tests;

/// Boundaries of the delegation to the verified kernel.
#[cfg(test)]
mod boundary_tests {
    use super::*;

    /// The `i32` time columns are widened before they are subtracted, so the
    /// far ends of the range neither panic nor wrap into the wrong bucket.
    #[test]
    fn time_left_bucket_holds_at_the_i32_extremes() {
        assert_eq!(
            time_left_bucket(i32::MAX, i32::MIN),
            UIAuctionTime::VeryLong
        );
        assert_eq!(
            time_left_bucket(i32::MIN, i32::MAX),
            UIAuctionTime::VeryShort
        );
        assert_eq!(
            time_left_bucket(i32::MAX, i32::MAX),
            UIAuctionTime::VeryShort
        );
    }

    #[test]
    fn next_min_bid_saturates_at_i64_max() {
        assert_eq!(next_min_bid(i64::MAX - 1), i64::MAX);
        assert_eq!(next_min_bid(i64::MAX), i64::MAX);
    }

    /// `tier_hours` is a second copy of the kernel's duration table.
    #[test]
    fn tier_table_matches_the_kernel() {
        for tier in UIAuctionTime::ALL {
            assert_eq!(wire_tier(kernel_tier(tier)), tier);
            assert_eq!(kernel::tier_hours(kernel_tier(tier)), tier_hours(tier));
            assert_eq!(auction_length_seconds(tier), tier_hours(tier) * 3_600);
            assert_eq!(clamp_auction_length(tier as u8), (tier, false));
        }
    }
}
