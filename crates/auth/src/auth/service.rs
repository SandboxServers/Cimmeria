//! AuthService lifecycle — construction, shard registration, start/stop.

use std::collections::HashMap;
use std::net::SocketAddr;
use std::path::PathBuf;
use std::sync::{Arc, Mutex};
use std::time::Instant;

use axum::serve::{Listener as _, ListenerExt as _};
use axum::{routing::post, Router};
use sqlx::PgPool;
use tokio::net::TcpListener;
use tokio::sync::broadcast;

use cimmeria_common::{PeerNet, ServerConfig};

use crate::audit::{LoginEvent, LoginEventBuffer};
use crate::credential_redaction::CredentialPrefix;

use super::cert_watcher::spawn_cert_watcher;
use super::handlers::{handle_server_selection, handle_user_auth};
use super::proxy::{proxy_layer, require_tls};
use super::tls::{hsts_layer, tls_marker_layer, TlsCertStore, TlsListener};
use super::{
    lifetime_over, AuthError, AuthRouteDeps, HandlerState, IdentityRoutes, LaunchTicketStore,
    PendingLogin, SessionRecord, ShardInfo, REAPER_INTERVAL, SESSION_TTL, TICKET_TTL,
};

// ── AuthService ──────────────────────────────────────────────────────────────

/// Authentication service managing player login via HTTP/SOAP.
pub struct AuthService {
    /// Internal TCP port for BaseApp registration messages (13001).
    pub listener_addr: SocketAddr,
    /// HTTP port for client SOAP login requests (8081).
    pub logon_addr: SocketAddr,
    /// HTTPS port for TLS-terminated SOAP login requests. The TLS listener runs
    /// in parallel with the HTTP listener during the transition window. Only
    /// started when `tls_cert_path` + `tls_key_path` are both set.
    pub tls_addr: SocketAddr,
    /// PEM cert chain path; `None` disables the TLS listener.
    tls_cert_path: Option<PathBuf>,
    /// PEM private key path; `None` disables the TLS listener.
    tls_key_path: Option<PathBuf>,
    /// How often (seconds) the background watcher polls the cert/key mtimes and
    /// hot-reloads on change. `0` disables the watcher.
    tls_reload_interval_secs: u64,
    /// Live cert store (set once `start` loads the cert). Held so `reload_certs`
    /// can hot-swap the cert without restarting the listener.
    cert_store: Option<TlsCertStore>,
    /// Whether the HTTP listener is running.
    pub is_running: bool,
    /// Registered BaseApp shards included in Phase 1 responses.
    pub shards: Vec<ShardInfo>,
    /// Pending logins keyed by ticket; shared with the BaseService for Phase 3 validation.
    pending_logins: Arc<Mutex<HashMap<String, PendingLogin>>>,
    /// Launch tickets (CT-21), shared with `HandlerState` and the identity routes.
    launch_tickets: Arc<LaunchTicketStore>,
    /// `/auth/v1` route builder from `set_identity_routes`; `start` takes it.
    pub(super) identity_routes: Option<IdentityRoutes>,
    /// Bind address of the reverse-proxy listener (`AUTH_PROXY_ADDR`).
    auth_proxy_addr: Option<SocketAddr>,
    /// Socket peers whose `X-Forwarded-*` headers the proxy listener honours.
    auth_proxy_trusted_peers: Arc<Vec<PeerNet>>,
    developer_mode: bool,
    /// A database is configured (`ServerConfig::database_configured`).
    db_configured: bool,
    /// Database connection pool for credential validation.
    db_pool: Option<Arc<PgPool>>,
    /// Login event broadcast channel.
    login_tx: Option<broadcast::Sender<LoginEvent>>,
    /// Login event ring buffer for WebSocket replay.
    login_buffer: Option<LoginEventBuffer>,
    /// Extra routes served on the login listeners next to the SOAP pair.
    /// The composition root passes the launcher telemetry routes here; the
    /// auth crate cannot build them itself (they live in the admin API,
    /// above it in the crate graph).
    public_routes: Option<Router>,
}

impl AuthService {
    pub fn new(config: &ServerConfig) -> Self {
        let listener_addr = SocketAddr::from(([127, 0, 0, 1], config.auth_port));
        let auth_ip = config
            .auth_host
            .parse()
            .unwrap_or_else(|_| [0, 0, 0, 0].into());
        let logon_addr = SocketAddr::new(auth_ip, config.logon_port);
        let tls_addr = SocketAddr::new(auth_ip, config.auth_tls_port);

        Self {
            listener_addr,
            logon_addr,
            tls_addr,
            tls_cert_path: config.auth_tls_cert_path.clone(),
            tls_key_path: config.auth_tls_key_path.clone(),
            tls_reload_interval_secs: config.auth_tls_reload_interval_secs,
            cert_store: None,
            is_running: false,
            shards: Vec::new(),
            pending_logins: Arc::new(Mutex::new(HashMap::new())),
            launch_tickets: Arc::new(LaunchTicketStore::default()),
            identity_routes: None,
            auth_proxy_addr: config.auth_proxy_addr,
            auth_proxy_trusted_peers: Arc::new(config.auth_proxy_trusted_peers.clone()),
            developer_mode: config.developer_mode,
            db_configured: config.database_configured(),
            db_pool: None,
            login_tx: None,
            login_buffer: None,
            public_routes: None,
        }
    }

    /// Serve `routes` on the login listeners (HTTP and, when configured,
    /// TLS) alongside `/SGWLogin/*`. Must be called before [`start`].
    ///
    /// The router must be stateless and its paths must not overlap the
    /// SOAP routes (axum panics on an overlap at `start`). Handlers can
    /// extract `ConnectInfo<SocketAddr>`: both listeners serve with it.
    ///
    /// [`start`]: Self::start
    pub fn set_public_routes(&mut self, routes: Router) {
        self.public_routes = Some(routes);
    }

    /// Set the database connection pool for credential validation.
    pub fn set_db_pool(&mut self, pool: Arc<PgPool>) {
        self.db_pool = Some(pool);
    }

    /// Set the login event broadcast channel and buffer.
    pub fn set_login_event_tx(
        &mut self,
        tx: broadcast::Sender<LoginEvent>,
        buffer: LoginEventBuffer,
    ) {
        self.login_tx = Some(tx);
        self.login_buffer = Some(buffer);
    }

    /// Register a BaseApp shard.
    ///
    /// Must be called before [`start`] so the shard appears in Phase 1 responses.
    /// Logs a warning and skips registration if a shard with the same name
    /// already exists (matches C++ `ALREADY_REGISTERED` behaviour).
    pub fn register_shard(&mut self, info: ShardInfo) {
        if self.shards.iter().any(|s| s.name == info.name) {
            tracing::warn!(name = %info.name, "Duplicate shard name — skipping registration");
            return;
        }
        tracing::info!(
            name = %info.name, host = %info.host, port = info.port,
            protected = info.protected, "Registering shard"
        );
        self.shards.push(info);
    }

    /// Start the HTTP/SOAP login listener on `logon_addr`.
    ///
    /// Spawns an axum server as a background tokio task. Returns once the
    /// listener is bound; the task runs until the process exits.
    pub async fn start(&mut self) -> Result<(), AuthError> {
        tracing::info!(addr = %self.logon_addr, "Starting auth HTTP listener");
        tracing::trace!(
            shard_count = self.shards.len(),
            developer_mode = self.developer_mode,
            "Auth service config"
        );
        self.log_credential_mode();

        let sessions = Arc::new(Mutex::new(HashMap::new()));
        let pending_logins = Arc::clone(&self.pending_logins);

        // Clone Arcs for the reaper task *before* moving into HandlerState.
        let reaper_sessions = Arc::clone(&sessions);
        let reaper_pending = Arc::clone(&pending_logins);
        let reaper_tickets = Arc::clone(&self.launch_tickets);

        let state = Arc::new(HandlerState {
            shards: self.shards.clone(),
            sessions,
            pending_logins,
            developer_mode: self.developer_mode,
            db_configured: self.db_configured,
            db: self.db_pool.clone(),
            launch_tickets: Arc::clone(&self.launch_tickets),
            login_tx: self.login_tx.clone(),
            login_buffer: self.login_buffer.clone(),
        });

        // HSTS is layered on the shared Router so *both* listeners stamp
        // `Strict-Transport-Security` on every response. (Per RFC 6797 a UA
        // only *honours* it when received over HTTPS; stamping it on the HTTP
        // path too is harmless and simplifies the shared-Router wiring.)
        let mut app = Router::new()
            .route("/SGWLogin/UserAuth", post(handle_user_auth))
            .route("/SGWLogin/ServerSelection", post(handle_server_selection))
            .with_state(state);
        if let Some(extra) = self.public_routes.clone() {
            tracing::info!(addr = %self.logon_addr, "Login listener also serves extra public routes");
            app = app.merge(extra);
        }
        // Identity routes (CT-22): built once the pool is known and nested at
        // `/auth/v1` behind `require_tls`, so a request without `TlsConn` gets
        // 403. Nested before the HSTS layer so the header covers them too.
        if let Some(build) = self.identity_routes.take() {
            let deps = AuthRouteDeps {
                db: self.db_pool.clone(),
                launch_tickets: Arc::clone(&self.launch_tickets),
                developer_mode: self.developer_mode,
            };
            let routes = build(deps).layer(axum::middleware::from_fn(require_tls));
            app = app.nest("/auth/v1", routes);
        }
        let app = app.layer(axum::middleware::from_fn(hsts_layer));

        tracing::trace!(addr = %self.logon_addr, "Binding TCP listener for auth HTTP");
        let listener = TcpListener::bind(self.logon_addr).await.map_err(|e| {
            tracing::error!(addr = %self.logon_addr, error = %e, "Failed to bind auth TCP listener");
            e
        })?;
        // Fall back to the configured bind addr rather than panicking —
        // `local_addr()` can fail on an unusual socket state and we already
        // know where we bound.
        tracing::info!(addr = %listener.local_addr().unwrap_or(self.logon_addr), "Auth HTTP listener bound");

        // Reverse-proxy listener (CT-22): the same routes, served only to a
        // TLS-terminating proxy. `proxy_layer` vets its headers and adds the
        // TLS marker; the plain and TLS listeners never run it.
        if let Some(proxy_addr) = self.auth_proxy_addr {
            let proxy_listener = TcpListener::bind(proxy_addr).await.map_err(|e| {
                tracing::error!(addr = %proxy_addr, error = %e, "Failed to bind auth proxy listener");
                e
            })?;
            tracing::info!(addr = %proxy_listener.local_addr().unwrap_or(proxy_addr), "Auth proxy listener bound");
            let proxy_app = app.clone().layer(axum::middleware::from_fn_with_state(
                self.auth_proxy_trusted_peers.clone(),
                proxy_layer,
            ));
            tokio::spawn(async move {
                if let Err(e) = axum::serve(
                    proxy_listener,
                    proxy_app.into_make_service_with_connect_info::<SocketAddr>(),
                )
                .await
                {
                    tracing::error!("Auth proxy server error: {e}");
                }
            });
        }

        // Spawn the session/ticket reaper before the HTTP server so it's
        // already running when the first request arrives.
        {
            let sessions = reaper_sessions;
            let pending = reaper_pending;
            let tickets = reaper_tickets;
            tokio::spawn(async move {
                loop {
                    tokio::time::sleep(REAPER_INTERVAL).await;
                    let now = std::time::Instant::now();
                    let (expired_sessions, expired_tickets) =
                        reap_expired(&sessions, &pending, now);
                    let expired_launch_tickets = tickets.reap(now);
                    if expired_sessions > 0 || expired_tickets > 0 || expired_launch_tickets > 0 {
                        tracing::debug!(
                            expired_sessions,
                            expired_tickets,
                            expired_launch_tickets,
                            "Reaped expired auth entries"
                        );
                    }
                }
            });
        }

        // ── TLS listener (parallel HTTPS) ───────────────────────────────────
        // Start the HTTPS listener *before* moving `app` into the HTTP server
        // task — both listeners serve the same Router (cloned cheaply; a Router
        // clone shares the inner service). The TLS listener only starts when
        // both cert and key paths are configured; otherwise the server is
        // HTTP-only and this is a no-op.
        if let (Some(cert), Some(key)) = (&self.tls_cert_path, &self.tls_key_path) {
            tracing::info!(addr = %self.tls_addr, cert = %cert.display(), "Starting auth TLS listener");
            let store = TlsCertStore::load(cert, key).map_err(|e| {
                tracing::error!(error = %e, "Failed to load auth TLS certificate");
                std::io::Error::new(std::io::ErrorKind::InvalidInput, e.to_string())
            })?;
            // Stash the store so reload_certs() can hot-swap the cert later.
            self.cert_store = Some(store.clone());
            // Hold a handle for the mtime watcher, which we start only *after* a
            // successful bind — a bind failure (e.g. port in use) returns below
            // and must not leave a watcher task running orphaned.
            let watcher_store = store.clone();

            let tls_listener = TlsListener::bind(self.tls_addr, store).await.map_err(|e| {
                tracing::error!(addr = %self.tls_addr, error = %e, "Failed to bind auth TLS listener");
                e
            })?;
            // Fall back to the configured bind addr rather than panicking —
            // `local_addr()` can fail on an unusual socket state and we already
            // know where we bound.
            tracing::info!(addr = %tls_listener.local_addr().unwrap_or(self.tls_addr), "Auth TLS listener bound");

            // `tap_io` (a no-op here) routes the custom listener through axum's
            // blanket `Connected<IncomingStream<TapIo<L,F>>> for L::Addr` impl,
            // which is what makes `into_make_service_with_connect_info::
            // <SocketAddr>()` legal over a non-`TcpListener` listener. The auth
            // handlers extract `ConnectInfo<SocketAddr>`, so the HTTPS path must
            // surface the peer address exactly like the HTTP path.
            let tls_listener = tls_listener.tap_io(|_io| {});

            // Layer the TLS marker onto the TLS Router clone *only*. This is
            // what lets the login handler distinguish a TLS request (plaintext
            // password allowed) from a plain-HTTP one (plaintext rejected).
            let tls_app = app
                .clone()
                .layer(axum::middleware::from_fn(tls_marker_layer));
            tokio::spawn(async move {
                tracing::trace!("Auth TLS server task started");
                if let Err(e) = axum::serve(
                    tls_listener,
                    tls_app.into_make_service_with_connect_info::<SocketAddr>(),
                )
                .await
                {
                    tracing::error!("Auth TLS server error: {e}");
                }
                tracing::trace!("Auth TLS server task exited");
            });

            // Listener is bound and serving — now start the background mtime
            // watcher so an operator's cert rotation (e.g. a Let's Encrypt
            // renewal) is hot-reloaded without a restart. `0` disables it; the
            // watcher no-ops in that case.
            spawn_cert_watcher(watcher_store, self.tls_reload_interval_secs);
        } else {
            tracing::debug!("Auth TLS listener not configured (cert/key paths unset); HTTP-only");
        }

        tracing::trace!("Spawning auth HTTP server task");
        tokio::spawn(async move {
            tracing::trace!("Auth HTTP server task started");
            if let Err(e) = axum::serve(
                listener,
                app.into_make_service_with_connect_info::<SocketAddr>(),
            )
            .await
            {
                tracing::error!("Auth HTTP server error: {e}");
            }
            tracing::trace!("Auth HTTP server task exited");
        });

        self.is_running = true;
        Ok(())
    }

    /// Whether Phase 1 accepts any well-formed credential unchecked as
    /// account 1 / access level 99: developer mode on, no database
    /// configured and no pool. Every other state checks credentials against
    /// the database, or refuses the login when there is none.
    pub fn dev_login_fallback_active(&self) -> bool {
        self.developer_mode && !self.db_configured && self.db_pool.is_none()
    }

    /// Log, once at start, how Phase 1 checks credentials. The developer
    /// fallback is a WARN so it cannot go unnoticed in an operator's logs.
    fn log_credential_mode(&self) {
        if self.dev_login_fallback_active() {
            tracing::warn!(
                reason = "dev_mode_no_db_login",
                "Developer mode is on and no database is configured: every \
                 well-formed login is accepted unchecked as account 1 with \
                 access level 99. Never run this on a reachable network."
            );
        } else if self.db_pool.is_none() {
            let reason = if self.db_configured {
                "db_pool_missing"
            } else {
                "no_database"
            };
            tracing::error!(
                reason,
                "Auth service has no database connection: every login will be refused"
            );
        }
    }

    /// Hot-reload the auth TLS certificate from the configured cert/key paths.
    ///
    /// Re-reads the PEM files and atomically swaps the live `rustls::ServerConfig`
    /// so new connections pick up the rotated cert without restarting the
    /// listener. In-flight connections keep the config they handshook with.
    ///
    /// Returns `AuthError::NotRunning` if TLS was never configured/started. An
    /// mtime/SIGHUP watcher that calls this on a schedule is a documented
    /// follow-up — this is the reload *seam*.
    pub fn reload_certs(&self) -> Result<(), AuthError> {
        match &self.cert_store {
            Some(store) => store.reload().map_err(|e| {
                tracing::error!(error = %e, "auth TLS cert reload failed");
                AuthError::Network(std::io::Error::new(
                    std::io::ErrorKind::InvalidInput,
                    e.to_string(),
                ))
            }),
            None => {
                tracing::warn!("reload_certs called but auth TLS is not configured");
                Err(AuthError::NotRunning)
            }
        }
    }

    /// Stop the auth service.
    pub async fn stop(&mut self) {
        tracing::info!("Stopping authentication service");
        self.is_running = false;
        tracing::trace!("Authentication service stopped");
    }

    /// Consume a pending login by ticket.
    ///
    /// Called by the BaseService when a `baseAppLogin` Mercury message arrives.
    /// Returns `None` if the ticket is unknown or has already been consumed.
    pub fn take_pending_login(&self, ticket: &str) -> Option<PendingLogin> {
        self.pending_logins.lock().ok()?.remove(ticket)
    }

    /// Return a cloned `Arc` pointing to the pending-logins map.
    ///
    /// Used by the orchestrator to wire the shared map into `BaseService`
    /// before starting services, so the BaseService can validate Phase 3 tickets.
    pub fn pending_logins_arc(&self) -> Arc<Mutex<HashMap<String, PendingLogin>>> {
        Arc::clone(&self.pending_logins)
    }

    /// The per-launch ticket store (CT-21), shared with the login handlers.
    pub fn launch_tickets(&self) -> Arc<LaunchTicketStore> {
        Arc::clone(&self.launch_tickets)
    }
}

/// Drop every session and ticket older than its TTL as of `now`, logging one
/// INFO row per unconsumed entry. Returns `(sessions, tickets)` dropped.
fn reap_expired(
    sessions: &Mutex<HashMap<String, SessionRecord>>,
    pending: &Mutex<HashMap<String, PendingLogin>>,
    now: Instant,
) -> (usize, usize) {
    let expired_sessions: Vec<(String, SessionRecord)> = {
        let mut map = sessions.lock().unwrap();
        let keys: Vec<String> = map
            .iter()
            .filter(|(_, s)| lifetime_over(now.duration_since(s.created), SESSION_TTL))
            .map(|(k, _)| k.clone())
            .collect();
        keys.into_iter()
            .filter_map(|k| map.remove(&k).map(|s| (k, s)))
            .collect()
    };
    for (sid, s) in &expired_sessions {
        tracing::info!(
            reason = "sid_unconsumed",
            account_id = s.account_id,
            account_name = %s.account_name,
            issued_ip = %s.client_ip,
            age_ms = now.duration_since(s.created).as_millis(),
            sid_prefix = %CredentialPrefix(sid),
            "Auth SID expired before it was used"
        );
    }

    let expired_tickets: Vec<PendingLogin> = {
        let mut map = pending.lock().unwrap();
        let keys: Vec<String> = map
            .iter()
            .filter(|(_, p)| lifetime_over(now.duration_since(p.created), TICKET_TTL))
            .map(|(k, _)| k.clone())
            .collect();
        keys.iter().filter_map(|k| map.remove(k)).collect()
    };
    for p in &expired_tickets {
        tracing::info!(
            reason = "ticket_unconsumed",
            account_id = p.account_id,
            account_name = %p.account_name,
            issued_ip = %p.client_ip,
            age_ms = now.duration_since(p.created).as_millis(),
            ticket_prefix = %CredentialPrefix(&p.ticket),
            "Auth ticket expired before BaseApp consumed it"
        );
    }

    (expired_sessions.len(), expired_tickets.len())
}

#[cfg(test)]
#[path = "service_tests.rs"]
mod tests;
