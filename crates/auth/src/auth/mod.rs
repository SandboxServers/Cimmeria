//! Authentication service — HTTP/SOAP login handshake (Phases 1 and 2).
//!
//! Phase 1: client POSTs `SGWLoginRequest` to `/SGWLogin/UserAuth`. Server
//! validates credentials and returns the shard list.
//!
//! Phase 2: client POSTs `SGWSelectServerRequest` to
//! `/SGWLogin/ServerSelection`. Server generates a session key and ticket and
//! returns the BaseApp connection info.
//!
//! See `docs/protocol/login-handshake.md` for the full protocol spec.

mod cert_watcher;
pub mod client_telemetry;
mod credentials;
mod handlers;
mod identity_hook;
pub mod launch_ticket;
mod password_check;
mod password_hash;
mod proxy;
mod service;
mod session_kind;
mod soap_request;
mod soap_response;
pub(crate) mod test_hooks;
mod ticket_login;
mod tls;

#[cfg(test)]
mod account_name_guard;

#[cfg(test)]
mod credential_log_guard;

#[cfg(test)]
mod login_smoke;

#[cfg(test)]
mod handlers_tests;

#[cfg(test)]
mod identity_schema_live_db;

#[cfg(test)]
mod session_expiry_tests;

#[cfg(test)]
mod handlers_ticket_tests;

#[cfg(test)]
mod tls_smoke;

pub use identity_hook::{AuthRouteDeps, IdentityRoutes};
pub use launch_ticket::{LaunchTicketStore, MintedTicket, TicketCheck, TicketGuard};
pub use password_check::{verify_account_password, PasswordCheck};
pub use service::AuthService;
pub use session_kind::{session_kind, SESSION_KIND_LAB, SESSION_KIND_PLAYER};
pub use tls::{TlsCertStore, TlsError, TlsListener};

use std::collections::HashMap;
use std::net::IpAddr;
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use sqlx::PgPool;
use tokio::sync::broadcast;

use crate::audit::{LoginEvent, LoginEventBuffer};

// ── Expiration constants ─────────────────────────────────────────────────────

/// How long a Phase 1 session cookie (SID) remains valid before Phase 2
/// must consume it.  C++ had no explicit TTL but sessions were effectively
/// short-lived; 5 minutes is generous.
const SESSION_TTL: Duration = Duration::from_secs(300);

/// How long a Phase 2 ticket remains valid before Phase 3 must consume it.
/// Matches the C++ `ShardLogonQueue::TicketExpiration` (30 seconds).
/// Enforced twice: the reaper sweeps expired tickets every
/// `REAPER_INTERVAL`, and the BaseApp checks the age again when it
/// consumes a ticket at Phase 3 (`cimmeria-base` `login::handle_login`), so a
/// ticket cannot outlive this by up to one reaper interval.
pub const TICKET_TTL: Duration = Duration::from_secs(30);

/// How often the background reaper sweeps expired sessions and tickets.
const REAPER_INTERVAL: Duration = Duration::from_secs(10);

/// Whether `age` has used up `ttl`, decided by `session_ticket_kernel.pf`.
/// Both are read as whole seconds, which is exact because every lifetime here
/// is a whole number of seconds.
fn lifetime_over(age: Duration, ttl: Duration) -> bool {
    crate::session_ticket_kernel::ttl_expired(age.as_secs(), ttl.as_secs())
}

// ── Protocol constants ───────────────────────────────────────────────────────

/// Expected MD5 digest of the entity definitions sent by the client.
const PROTOCOL_DIGEST: &str = "58AFA196AD3AC4F65CADD99BFF23B799";

const LOGIN_NS: &str = concat!(
    r#"xmlns:ns2="http://www.stargateworlds.com/xml/sgwlogin" "#,
    r#"xmlns:ns3="http://www.cheyenneme.com/xml/cmebase" "#,
    r#"xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" "#,
    r#"xsi:schemaLocation="sgwLogin http://www.stargateworlds.com/xml/sgwlogin""#
);

const SELECT_NS: &str = concat!(
    r#"xmlns:ns3="http://www.stargateworlds.com/xml/sgwlogin" "#,
    r#"xmlns:ns1="http://www.cheyenneme.com/xml/cmebase" "#,
    r#"xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" "#,
    r#"xsi:schemaLocation="sgwLogin http://www.stargateworlds.com/xml/sgwlogin""#
);

/// XML declaration prefix matching the original C++ auth server output.
const XML_DECL: &str = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>";

// ── Error types ──────────────────────────────────────────────────────────────

#[derive(Debug, thiserror::Error)]
pub enum AuthError {
    #[error("Invalid credentials for user '{0}'")]
    InvalidCredentials(String),

    #[error("Account '{0}' is locked")]
    AccountLocked(String),

    #[error("Service not running")]
    NotRunning,

    #[error("Network error: {0}")]
    Network(#[from] std::io::Error),
}

// ── Public types ─────────────────────────────────────────────────────────────

/// Info about a registered BaseApp shard.
#[derive(Clone, Debug)]
pub struct ShardInfo {
    pub name: String,
    pub host: String,
    pub port: u16,
    /// If true, only accounts with `access_level >= 2` may connect.
    pub protected: bool,
}

/// A pending login handoff created by Phase 2 and consumed by Phase 3.
///
/// After the client selects a shard, the auth server generates a session key
/// and ticket and stores a `PendingLogin` here. The BaseApp validates the
/// ticket when the client connects via Mercury UDP (`baseAppLogin` message).
#[derive(Clone)]
pub struct PendingLogin {
    pub account_id: u32,
    /// Human-readable account name (login username). Threaded from the
    /// Phase-1 `SessionRecord` so the BaseApp can surface it (e.g. Discord
    /// notifications) without a second DB lookup at Mercury login.
    pub account_name: String,
    /// Account privilege level (0 = normal, 2+ = admin/GM).
    pub access_level: u32,
    /// The account's `test_account` flag (TG-NET-16), threaded from the
    /// Phase-1 credential check. Phase 3 turns it into the session's
    /// `session_kind` with [`session_kind`].
    pub test_account: bool,
    /// 20-char uppercase hex ticket ID.
    pub ticket: String,
    /// 64-char uppercase hex session key (32-byte AES-256 key).
    pub session_key: String,
    /// Source IP the Phase-2 shard selection came from. Cross-checked at
    /// Phase 3: a ticket consumed from a different IP is logged as a
    /// possible stolen-session replay (issue #442).
    pub client_ip: IpAddr,
    /// When this ticket was created (for expiration).
    pub created: Instant,
    /// Guard of the launch ticket behind this login; `None` for a password
    /// login. Checked at BaseApp admission (CT-79).
    pub ticket_guard: Option<TicketGuard>,
}

// ── Internal types ───────────────────────────────────────────────────────────

#[derive(Default)]
struct LoginReq {
    sku: String,
    account_name: String,
    password: String,
    protocol_digest: String,
}

#[derive(Clone)]
struct SessionRecord {
    account_id: u32,
    access_level: u32,
    test_account: bool,
    account_name: String,
    /// Source IP the Phase-1 login came from. Cross-checked at Phase 2: a
    /// SID consumed from a different IP is logged as a possible
    /// stolen-session replay (issue #442).
    client_ip: IpAddr,
    created: Instant,
    /// Guard of the launch ticket behind this SID; `None` for a password
    /// login. Checked at Phase 2 (CT-78).
    ticket_guard: Option<TicketGuard>,
}

/// Compare two client IPs for cross-phase session binding, normalising the
/// IPv4-mapped-IPv6 form (`::ffff:127.0.0.1`) to plain IPv4 so a
/// dual-stack listener does not false-positive on the same physical client
/// (issue #442 caveat).
pub fn client_ips_match(a: IpAddr, b: IpAddr) -> bool {
    normalize_ip(a) == normalize_ip(b)
}

fn normalize_ip(ip: IpAddr) -> IpAddr {
    match ip {
        IpAddr::V6(v6) => v6
            .to_ipv4_mapped()
            .map(IpAddr::V4)
            .unwrap_or(IpAddr::V6(v6)),
        _ => ip,
    }
}

/// Request-extension marker inserted only by the TLS listener's middleware.
///
/// Its presence in a request's extensions proves the request arrived over the
/// TLS-terminated listener. The handler uses it to gate plaintext-password
/// acceptance: a plaintext credential is only honoured when this marker is
/// present, so a plaintext password can never be accepted over plain HTTP.
#[derive(Clone, Copy)]
pub(super) struct TlsConn;

/// State shared between the axum HTTP handlers.
#[derive(Clone)]
struct HandlerState {
    shards: Vec<ShardInfo>,
    sessions: Arc<Mutex<HashMap<String, SessionRecord>>>,
    pending_logins: Arc<Mutex<HashMap<String, PendingLogin>>>,
    developer_mode: bool,
    /// A database is configured (`ServerConfig::database_configured`).
    /// While it is, a missing pool refuses every login: the developer-mode
    /// fallback login is only for a server with no database configured.
    db_configured: bool,
    db: Option<Arc<PgPool>>,
    /// Live launch tickets (CT-21), shared with `AuthService`.
    launch_tickets: Arc<LaunchTicketStore>,
    login_tx: Option<broadcast::Sender<LoginEvent>>,
    login_buffer: Option<LoginEventBuffer>,
}

#[cfg(test)]
mod tests {
    use super::client_ips_match;
    use std::net::{IpAddr, Ipv4Addr, Ipv6Addr};

    #[test]
    fn same_ipv4_matches() {
        let a: IpAddr = Ipv4Addr::new(203, 0, 113, 20).into();
        let b: IpAddr = Ipv4Addr::new(203, 0, 113, 20).into();
        assert!(client_ips_match(a, b));
    }

    #[test]
    fn ipv4_mapped_ipv6_normalises_to_ipv4() {
        // A dual-stack listener reports an IPv4 peer as the mapped form
        // `::ffff:203.0.113.20`. Comparing it against the bare IPv4 must
        // NOT false-positive (issue #442 caveat).
        let plain: IpAddr = Ipv4Addr::new(203, 0, 113, 20).into();
        let mapped: IpAddr = Ipv6Addr::new(0, 0, 0, 0, 0, 0xffff, 0xcb00, 0x7114).into();
        assert!(client_ips_match(plain, mapped));
        assert!(client_ips_match(mapped, plain));
    }

    #[test]
    fn distinct_ips_do_not_match() {
        let a: IpAddr = Ipv4Addr::new(203, 0, 113, 20).into();
        let b: IpAddr = Ipv4Addr::new(198, 51, 100, 10).into();
        assert!(!client_ips_match(a, b));
    }

    #[test]
    fn ipv6_vs_ipv4_mapped_ipv6_do_not_match() {
        // A genuine IPv6 address (e.g. 2001:db8::1) must not match a
        // mapped IPv4 literal even though both are v6-typed on the wire.
        let v6: IpAddr = "2001:db8::1".parse().unwrap();
        let mapped: IpAddr = Ipv6Addr::new(0, 0, 0, 0, 0, 0xffff, 0xcb00, 0x7114).into();
        assert!(!client_ips_match(v6, mapped));
    }
}
