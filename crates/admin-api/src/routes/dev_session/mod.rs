//! Dev-session telemetry auth endpoints.
//!
//! Mints a short-lived HMAC-SHA256 token the launcher uses to upload
//! its session telemetry. The ingest endpoints under
//! [`crate::routes::telemetry`] verify the same token with the same
//! shared `CIMMERIA_TELEMETRY_HMAC_SECRET`.
//!
//! Token shape:
//!
//! ```text
//! payload = base64url(JSON {iss, sub, sid, iat, exp, scope, [kind], [acct], [mid]})
//! sig     = base64url(HMAC-SHA256(secret, payload))
//! token   = payload || "." || sig
//! ```
//!
//! A mint signs the request's hashed `machine_id` in as `mid` (and an
//! `account_name`, when sent, as `acct`), and the mint and every refresh
//! record the stream with the request's address in
//! `cimmeria_auth::auth::client_telemetry`, where world entry looks it up
//! (TG-NET-18).
//!
//! # Trust model
//!
//! Minting needs no credential — the launcher holds no static secret
//! and the `sub` claim is the caller's own `install_id`. What bounds
//! the damage is therefore not authentication but three limits:
//!
//! - the token carries only `telemetry.write`, and the ingest
//!   endpoints refuse a token without it;
//! - mint and refresh are quota-limited per peer address, and mint
//!   additionally per `install_id` ([`quota`]);
//! - a minted session cannot be extended past
//!   `CIMMERIA_TELEMETRY_MAX_SESSION_SECS` by chaining refreshes,
//!   because `iat` records the original mint and is never reset.
//!
//! Binding a mint to a registered installation is still open; it
//! needs a launcher-side handshake.
//!
//! `CIMMERIA_TELEMETRY_KILL_SWITCH=1` makes every mint and refresh
//! return 503 with `Retry-After: 60`. The anonymous launcher-summary
//! ingest ([`crate::routes::telemetry::launcher_summary_routes`]) takes no
//! token from here, but obeys the same switch and counts its per-address
//! quota in a [`quota::WindowTable`].
//!
//! # Module layout
//!
//! - [`token`] — claims, HMAC encode/decode, secret loading, the
//!   endpoint family's error type.
//! - [`quota`] — the fixed-size mint/refresh counter tables.
//! - `handlers` — the two axum handlers and their operator-tunable
//!   policy.

pub(crate) mod forwarded_for;
pub mod quota;
pub mod token;

mod handlers;
pub(crate) mod launcher_kind;
mod refusal_log;
mod session_quota_kernel;
pub(crate) use refusal_log::Throttle;
pub(crate) mod upload_endpoint;

#[cfg(test)]
mod account_name_tests;
#[cfg(test)]
mod forwarded_tests;
#[cfg(test)]
mod launcher_kind_tests;
#[cfg(test)]
mod session_kind_tests;
#[cfg(test)]
mod session_quota_tests;
#[cfg(test)]
mod stream_peer_tests;
#[cfg(test)]
mod tests;
#[cfg(test)]
mod upload_endpoint_tests;

use axum::extract::DefaultBodyLimit;
use axum::routing::post;
use axum::Router;

pub use handlers::{
    mint, refresh, DevSessionRequest, DevSessionResponse, RefreshRequest, TOKEN_TTL_SECONDS,
};
pub use token::{
    decode_token, encode_token, AuthError, TokenClaims, MIN_SECRET_BYTES, SCOPE_TELEMETRY_WRITE,
    SESSION_KIND_LAB, SESSION_KIND_PLAYER,
};

pub(crate) use handlers::{env_u32, kill_switch_active};
pub(crate) use token::load_secret;

// The launcher-summary ingest was the one reader of the mint's policy
// outside this module, for the quota window. It has its own window now, so
// only tests name the type from outside: `mint_for_test` below, and the
// summary test that shows the two windows are separate.
#[cfg(test)]
pub(crate) use handlers::QuotaPolicy;
#[cfg(test)]
pub use token::env_lock;

/// Mint through the real path with fresh quota tables, for the tests of
/// the launcher-summary ingest under [`crate::routes::telemetry`]: they
/// show that a real player or lab token changes nothing on that anonymous
/// route, and a token built by hand would not notice a change to what the
/// mint issues. The caller holds [`env_lock`] and has set the HMAC secret.
#[cfg(test)]
pub(crate) fn mint_for_test(req: DevSessionRequest) -> Result<DevSessionResponse, AuthError> {
    // A loopback Host from a loopback peer is the one-host dev box, so this
    // needs no upload-endpoint env.
    let mut headers = axum::http::HeaderMap::new();
    headers.insert(
        axum::http::header::HOST,
        axum::http::HeaderValue::from_static("localhost:8081"),
    );
    handlers::mint_with_headers(
        &handlers::Tables::new(),
        &QuotaPolicy::from_env(),
        std::net::IpAddr::V4(std::net::Ipv4Addr::LOCALHOST),
        &headers,
        req,
        std::time::Instant::now(),
        chrono::Utc::now().timestamp(),
    )
}

/// Request-body cap for both routes. The `Json` extractor reads and
/// deserializes the body before any quota is charged, so axum's 2 MiB
/// default would let an over-quota caller still make the server parse
/// megabytes per request. A real mint body is a few hundred bytes.
pub const MAX_BODY_BYTES: usize = 8 * 1024;

/// The handlers read no router state, so the routes fit any router: the
/// admin API nests them under `/api/auth`, and
/// [`crate::login_port_telemetry_router`] mounts them on the public SOAP
/// login port.
pub fn routes<S: Clone + Send + Sync + 'static>() -> Router<S> {
    Router::new()
        .route("/dev-session", post(mint))
        .route("/dev-session/refresh", post(refresh))
        .layer(DefaultBodyLimit::max(MAX_BODY_BYTES))
}

/// Say once, at startup, whether this server can mint and accept telemetry
/// tokens, and where it tells callers to upload. Without it a missing
/// `CIMMERIA_TELEMETRY_HMAC_SECRET` only ever showed as a 500 on the
/// launcher's side and an empty `cimmeria-client` index here.
pub fn log_boot_status() {
    upload_endpoint::log_boot(upload_endpoint::upload_endpoint_env().as_deref());
    let kill_switch = handlers::kill_switch_active();
    match load_secret() {
        Ok(_) => tracing::info!(
            kill_switch,
            "dev-session telemetry: mint and ingest enabled"
        ),
        Err(e) => tracing::warn!(
            reason = "dev_session_secret_unusable",
            "dev-session telemetry: every mint and upload will be refused: {e}"
        ),
    }
}
