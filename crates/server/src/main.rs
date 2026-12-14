//! `cimmeria-server`: the game server, running the Auth, Base and Cell services and the
//! admin REST API in one process.
//!
//! Starts all three game services (Auth HTTP on 13001, Base UDP on 32832,
//! Cell UDP on 32833), the admin REST API (HTTP on 8443), and waits for a
//! shutdown signal (SIGINT/Ctrl-C, or SIGTERM from `docker stop` /
//! Watchtower / systemd) before tearing down gracefully.
//!
//! # Environment variables
//!
//! | Variable | Default | Description |
//! |---|---|---|
//! | `AUTH_HOST` | `0.0.0.0` | Auth service bind address |
//! | `AUTH_PORT` | `13001` | Auth service port (BaseApp connections) |
//! | `LOGON_PORT` | `8081` | Auth HTTP port (SOAP client login). Also serves the four launcher telemetry routes (`/api/auth/dev-session`, `/api/auth/dev-session/refresh`, `/api/telemetry/upload-{chunk,bundle}`) and nothing else from the admin API, so remote launchers need no config (decision @Cadacious, 2026-09-29). A fifth, `/api/telemetry/launcher-summary` (desktop launcher attempt summaries), is merged beside them. It is anonymous (no token; an `Authorization` header is never read), accepts only its exact schema-1 JSON payload and is rate-limited per address by `CIMMERIA_TELEMETRY_SUMMARY_QUOTA_PER_IP`. The owner approved serving it on this port on 2026-10-04, which extends that decision to it. No launcher build has a summary endpoint yet, so nothing calls it. Two more anonymous routes, `/api/cooked/v1/index` and `/api/cooked/v1/category/{id}` (the launcher cooked-data presync), are merged beside them; `CIMMERIA_COOKED_PRESYNC_DISABLED` below is their kill switch. |
//! | `AUTH_TLS_CERT_PATH` | unset | PEM certificate chain for the auth HTTPS listener. The TLS listener starts only when both cert and key paths are set. |
//! | `AUTH_TLS_KEY_PATH` | unset | PEM private key for the auth HTTPS listener (paired with `AUTH_TLS_CERT_PATH`). |
//! | `AUTH_PROXY_ADDR` | unset | Bind address of the auth reverse-proxy listener, e.g. `0.0.0.0:13480`. For a TLS-terminating reverse proxy only: the proxy must send `X-Forwarded-Proto: https` and `X-Forwarded-For`. It must never be published to the internet. Unparsable values log `reason=bad_auth_proxy_addr` and leave it off. |
//! | `AUTH_PROXY_TRUSTED_PEERS` | `127.0.0.0/8,::1,172.16.0.0/12` | Comma-separated CIDR networks allowed to send the proxy's `X-Forwarded-*` headers. Any other socket peer is treated as plain HTTP. A list with a bad entry logs `reason=bad_auth_proxy_trusted_peers` and keeps the default. |
//! | `AUTH_TLS_RELOAD_INTERVAL_SECS` | `30` | How often the background watcher polls the auth TLS cert/key file mtimes and hot-reloads the live config when either changes (e.g. a Let's Encrypt renewal), without restarting the server. `0` disables the watcher. Only active when the TLS listener is configured (cert + key paths set). |
//! | `CIMMERIA_AUTH_PROVIDERS` | `config/auth-providers.toml` | Path to the sign-in providers file. A missing file means no providers; a file the server refuses (bad TOML, a literal secret, an insecure base URL) stops the server at startup. |
//! | `CIMMERIA_IDP_DISCORD_SECRET` | unset | Client secret of the `discord` provider. Example of the `CIMMERIA_IDP_<ID>_SECRET` pattern: secrets go only in env, never in the providers file. |
//! | `CIMMERIA_IDP_GOOGLE_SECRET` | unset | Client secret of the `google` provider. Example of the `CIMMERIA_IDP_<ID>_SECRET` pattern, as above. |
//! | `CIMMERIA_IDP_DISABLED` | off | Set to `1` to run with no sign-in providers: `/auth/v1/*` answers `503 {"error":"disabled"}`, except `providers` and the launch-ticket routes. |
//! | `CIMMERIA_IDP_SIGNUP_DISABLED` | off | Set to `1` to close new account creation through sign-in (`signup_open=false`); existing accounts still sign in. |
//! | `CIMMERIA_ENGAGE_MUSIC` | off | `1`, `true` or `yes` makes the cell send the client's engagement-music sequences (onSequence 5005 combat enter/leave, 5012 enemy aggro, 5013 leash, 5014 death; set 1025) on each player's combat edges. Off by default until a lab probe proves the client handles them (NM-H03c). Read once at cell start. See docs/gameplay/combat-system.md § Engagement music. |
//! | `CIMMERIA_HYBRID_WALK_FIRE` | off | `1`, `true` or `yes` lets a hybrid Staff Jaffa fire its ranged attack while walking to cover when it faces its target, has line of sight and is outside the client melee window (D-NM102). Off until lab row L12 passes (NM-J37). Read once, lazily, on the first walk-fire decision (not at cell start). See docs/architecture/cover-system.md. |
//! | `CIMMERIA_SOAP_RELAY_DISABLED` | off | Set to `1` to report `soap_relay=false` on `GET /auth/v1/providers`, so launchers do not use the SOAP relay. |
//! | `BASE_HOST` | `0.0.0.0` | BaseApp UDP bind address |
//! | `BASE_EXTERNAL` | `127.0.0.1` | BaseApp address advertised to game clients |
//! | `BASE_PORT` | `32832` | BaseApp UDP port |
//! | `CELL_PORT` | `50000` | CellApp port |
//! | `MINIGAME_HOST` | `0.0.0.0` | Minigame SmartFoxServer TCP bind address |
//! | `MINIGAME_PORT` | `30000` | Minigame SmartFoxServer TCP port; also the port the client is told to dial. Change it only to run a second server on one host. |
//! | `ADMIN_PORT` | `8443` | Admin REST API port |
//! | `ADMIN_BIND` | `127.0.0.1` | Admin REST API bind address. Loopback by default because the admin API has **no authentication** (#439); only set `0.0.0.0` with JWT wired and a trusted network path. The container image sets `0.0.0.0` because a published port cannot reach an in-container loopback bind; there the `-p` publish is the exposure control. Launcher telemetry (`/api/auth/dev-session`, `/api/telemetry/*`) is served here and on `LOGON_PORT`; remote launchers use `LOGON_PORT`, so this bind can stay narrow. |
//! | `DB_URL` | `host=localhost port=5433 user=w-testing password=w-testing dbname=sgw` | PostgreSQL connection string. When set, the server refuses to start (exit 1, `reason=database_connect_failed`) if it cannot connect within 30 s or the credentials are rejected. Empty runs the server with no database, for development only: logins are then refused unless `DEVELOPER_MODE` is on. `cimmeria-server --check-db` connects with it, runs `SELECT 1` and exits 0, or prints a sanitised reason and exits 1, within `PGCONNECT_TIMEOUT` seconds (default 5); the container uses it before start and as its healthcheck. |
//! | `PROTOCOL_DIGEST` | `58AFA196...` | 32-char hex digest sent in auth response |
//! | `DEVELOPER_MODE` | `false` | `1`/`true`/`yes` turns it on. Skips the Phase 1 protocol-digest check. Only when `DB_URL` is also empty does it accept any well-formed login unchecked as account 1, access level 99, with a WARN (`reason=dev_mode_no_db_login`) at startup and on each login. In a binary built with `--features lab-chaos` it also installs the lab chaos registry at startup (one WARN, `event=lab_chaos_enabled`); without it that build logs one INFO (`event=lab_chaos_off`) and stays chaos-free. |
//! | `MERCURY_ENCRYPTION_VERSION` | `1` | Mercury wire-encryption version applied to every session. `1` = legacy (only version unpatched clients understand), `2` = modernized. Server-wide; no per-client negotiation yet. Unknown values fall back to `1`. |
//! | `RUST_LOG` | `info` | Log filter (e.g. `debug`, `cimmeria_services=trace`) |
//! | `CIMMERIA_TELEMETRY_HMAC_SECRET` | unset | HMAC-SHA256 secret for the dev-session token mint at `/api/auth/dev-session` (launchers and lab supervisors) and the upload endpoints at `/api/telemetry/upload-{chunk,bundle}`, whose client-side rows land in SigNoz as `service.name = cimmeria-client`. See [docs/operations/telemetry.md](../../../docs/operations/telemetry.md). Unset or shorter than 32 bytes ⇒ every mint and upload returns 500, logged as `dev_session_secret_unusable` at startup (WARN) and per request (ERROR). On the colo it comes from `/opt/cimmeria/.env` through `docker/compose.yml`. |
//! | `CIMMERIA_TELEMETRY_UPLOAD_ENDPOINT` | unset (no default until LT-41) | Upload **base** URL handed back in the dev-session response; callers append `/upload-chunk` and `/upload-bundle`. Blank counts as unset. Use an `https://` URL, e.g. `https://play.cimmeria.app/api/telemetry`. Unset, the server derives `https://<Host>/api/telemetry` only when the request carries a valid `Host` and `X-Forwarded-Proto: https`, else uses a loopback `Host` from a loopback peer, else the mint answers 503 `no_upload_endpoint`; there is no localhost fallback (Docker Desktop needs this set). The proxy must pass `Host`, `X-Forwarded-Proto: https` and `X-Forwarded-For`. A plain-http, loopback or non-https value is used as given with a startup WARN. Logged once at startup, with its source and, for a DNS host, the origin. See [docs/operations/telemetry.md](../../../docs/operations/telemetry.md). |
//! | `CIMMERIA_TELEMETRY_KILL_SWITCH` | unset | Set to `1` to pause telemetry: every mint and refresh, the launcher-summary ingest route and the two upload routes (tokens already issued included) return 503 + Retry-After. |
//! | `CIMMERIA_TELEMETRY_QUOTA_WINDOW_SECS` | `3600` | Fixed window the dev-session mint/refresh quotas below are counted over. |
//! | `CIMMERIA_TELEMETRY_MINT_QUOTA_PER_IP` | `120` | Mints allowed per peer address per window on `/api/auth/dev-session`; over quota returns 429 + `Retry-After`. `0` disables. Note that a whole team behind one NAT or reverse proxy shares one bucket — raise it there. |
//! | `CIMMERIA_TELEMETRY_MINT_QUOTA_PER_INSTALL` | `30` | Mints allowed per `install_id` per window. A speed bump for a launcher stuck relaunching, not a boundary: `install_id` is caller-supplied. `0` disables. |
//! | `CIMMERIA_TELEMETRY_REFRESH_QUOTA_PER_IP` | `480` | Refreshes with a valid token allowed per peer address per window on `/api/auth/dev-session/refresh`. Charged only after the token verifies. `0` disables. |
//! | `CIMMERIA_TELEMETRY_REFRESH_BAD_QUOTA_PER_IP` | `30` | Refresh calls whose token fails verification, per peer address per window; over it returns 429. Kept apart from the valid-token counter so junk cannot lock launchers out. `0` disables. |
//! | `CIMMERIA_TELEMETRY_SUMMARY_QUOTA_PER_IP` | `12` | Requests allowed per peer address per minute on `/api/telemetry/launcher-summary` (owner decision, 2026-10-04); over quota returns 429 + `Retry-After` of 61 s at most. `0` disables. The window is a fixed 60 s of that route's own: `CIMMERIA_TELEMETRY_QUOTA_WINDOW_SECS` does not change it. That route is anonymous, so this is its rate limit: anyone can post correctly shaped rows within it. It is charged before anything is parsed, so malformed and refused requests count too. The allowance is shared by everyone behind one address, such as a NAT, a reverse proxy or a tunnel; 12 a minute leaves room for many launchers, and an operator with a large deployment behind one address may need to raise it. The route also honours `CIMMERIA_TELEMETRY_KILL_SWITCH`. |
//! | `CIMMERIA_TELEMETRY_UPLOAD_QUOTA_PER_SESSION` | `120` | `/api/telemetry/upload-chunk` requests per session (token `session_id`) per minute; over it returns 429 + `Retry-After`. `0` disables. Size budgets are fixed; see [docs/operations/telemetry.md](../../../docs/operations/telemetry.md#upload-size-and-rate-limits). |
//! | `CIMMERIA_TELEMETRY_UPLOAD_QUOTA_PER_IP` | `600` | `/api/telemetry/upload-chunk` requests per peer address per minute, across sessions. `0` disables. Everyone behind one NAT or proxy shares it. |
//! | `CIMMERIA_TELEMETRY_BUNDLE_QUOTA_PER_SESSION` | `6` | `/api/telemetry/upload-bundle` requests per session per hour. `0` disables. |
//! | `CIMMERIA_TELEMETRY_BUNDLE_QUOTA_PER_IP` | `30` | `/api/telemetry/upload-bundle` requests per peer address per hour. `0` disables. |
//! | `CIMMERIA_TELEMETRY_MAX_SESSION_SECS` | `86400` | Longest a single minted session may be extended by chained refreshes, measured from the original mint. Past it, refresh returns 401 and the launcher mints a fresh session. |
//! | `CIMMERIA_COOKED_PRESYNC_DISABLED` | unset | `1` or `true` turns off the two anonymous launcher cooked-data presync routes served on `LOGON_PORT` (`/api/cooked/v1/index` and `/api/cooked/v1/category/{id}`): both answer 503 `disabled`, and launchers skip the presync and launch. Read per request. The operator bypass for a failed catalog build. See `docs/engine/cooked-data-pipeline.md`. |
//! | `CIMMERIA_COOKED_PRESYNC_QUOTA_PER_IP` | `60` | Requests allowed per peer address per minute across the two presync routes; over quota returns 429 + `Retry-After: 60`. `0` disables. Shared by everyone behind one address. |
//! | `OTEL_EXPORTER_OTLP_ENDPOINT` | unset | OTLP collector endpoint (e.g. `http://otel-collector:4317`). Unset ⇒ OTLP exporter disabled; logs and Mercury packet events never leave the process via OTLP. See [docs/operations/signoz-deployment.md](../../../docs/operations/signoz-deployment.md). |
//! | `OTEL_EXPORTER_OTLP_PROTOCOL` | `grpc` | `grpc` (default) or `http/protobuf`. |
//! | `OTEL_SERVICE_NAME` | `cimmeria-server` | Shown as `service.name` in SigNoz's service map. |
//! | `OTEL_RESOURCE_ATTRIBUTES` | unset | Comma-separated `k=v` resource attrs piped onto every span. Common: `service.namespace=cimmeria`. It does **not** override `deployment.environment`, `cimmeria.deploy_env`, `host.name` or `service.version`: the server sets those explicitly (see `CIMMERIA_DEPLOY_ENV` below), and an explicit builder attribute wins the SDK's resource merge. |
//! | `OTEL_TRACES_SAMPLER` | `always_on` | `always_on`, `always_off`, or `traceidratio` with `OTEL_TRACES_SAMPLER_ARG`. |
//! | `CIMMERIA_DEPLOY_ENV` | `dev` | Sets `deployment.environment` **and** `cimmeria.deploy_env` on every span/log/metric resource. Typical values: `dev`, `staging`, `colo`. SigNoz dashboards split aggregates on this so colo production data isn't polluted by dev-laptop noise. The same resource also carries `host.name` (the OS hostname) and `service.version` (the build's commit, see `CIMMERIA_GIT_SHA`). |
//! | `CIMMERIA_GIT_SHA` | unset | **Build time only**, read by `crates/server/build.rs`, never at runtime. Becomes the OTLP `service.version` resource attribute. The container build sets it from the `CIMMERIA_GIT_SHA` Docker build arg (`release-container.yml` passes `github.sha`); a source build falls back to `git rev-parse HEAD`, then `unknown`. |
//! | `CIMMERIA_LAB_MCP_BIND` | unset | Bind address for the live-research-lab MCP endpoint (issue #687), e.g. `127.0.0.1:8451`. **No default** — the endpoint stays OFF unless this *and* `CIMMERIA_LAB_MCP_TOKEN` are both set. It runs on its OWN `TcpListener`, never on the admin API router (which defaults to loopback but still has no auth until JWT lands). Keep it off player-facing interfaces. |
//! | `CIMMERIA_AMMO_FINITE_SPECIAL` | on | The `ammo.finite_special` feature flag (ammo campaign, [docs/analysis/ammo/](../../../docs/analysis/ammo/README.md), D-AM11). Unset or `1`/`true`/`on`/`yes`: reloads of special ammo draw rounds from the bags, and every shot applies its ammo type's `ammo_modifiers` row (damage, penetration, damage type, on-hit effect, support-dart ally targeting). `0`/`false`/`off`/`no` is the rollback lever: free reloads and unmodified shots, as before the campaign. It does not withdraw the pushed ammo item definitions (9000-9014), the loot rows or the GM commands. An unrecognised value logs a WARN (`target: ammo`, `event=feature_flag_invalid`) and turns the flag off. Read once at startup. |
//! | `CIMMERIA_MINIGAME_START_DIALOG` | off | The `minigame.start_dialog` feature flag (MG-21, D-MG19). Unset or `0`/`false`/`off`/`no`: a minigame launch sends `StartMinigame` at once. `1`/`true`/`on`/`yes`: the player first sees the pre-game dialog (client 53) and Play or Cancel answers it, with a 60 s offer window. An unrecognised value logs a WARN (`target: minigame`, `event=feature_flag_invalid`) and the flag stays off. Read once at startup. |
//! | `CIMMERIA_LAB_MCP_ALLOWED_HOSTS` | unset | Extra `Host` header values the lab MCP endpoint accepts, comma-separated (`10.0.0.5`, `lab.example:8444`), added to `localhost`, `127.0.0.1` and `::1`. The MCP transport's DNS-rebinding guard answers any other `Host` with 403, so a remote client needs the address it dials listed here. |
//! | `CIMMERIA_LAB_MCP_TOKEN` | unset | Shared bearer token for the lab MCP endpoint. Must be **≥32 bytes** or the endpoint logs an error and refuses to start. Every request must present `Authorization: Bearer <token>` (constant-time compared). |
//!
//! # Example
//!
//! ```sh
//! RUST_LOG=debug cargo run -p cimmeria-server
//! ```

use std::sync::Arc;

use tokio::sync::broadcast;

use cimmeria_admin_api::ws::broadcast_layer::{LogBuffer, LogEntry};
use cimmeria_common::ServerConfig;
use cimmeria_services::audit::{LoginEvent, LoginEventBuffer};
use cimmeria_services::orchestrator::Orchestrator;

mod config_env_auth;
mod db_check;
mod logging;
mod login_routes;
mod otel;
mod startup_embed;

#[tokio::main]
async fn main() {
    // `--check-db`: the container's database login check. Runs before any
    // logging, Discord or listener setup and exits.
    if std::env::args().nth(1).as_deref() == Some(db_check::FLAG) {
        std::process::exit(db_check::run().await);
    }

    let server_start = std::time::Instant::now();

    // Initialise Discord notifications BEFORE tracing — the tracing
    // layer needs the sender handle, and the panic hook needs the
    // global runtime in place.
    //
    // Failure policy: a *missing* config file is a soft-fail (Discord
    // disabled, server starts normally — the typical local-dev case).
    // An *invalid* config file (parse error, unknown event key, bad
    // webhook URL) is a hard-fail with exit code 2 — the operator
    // edited the file, the typo should not silently hide misconfig.
    let discord_config_path =
        std::env::var("DISCORD_CONFIG_PATH").unwrap_or_else(|_| "config/discord.toml".to_string());
    let discord_runtime = match cimmeria_discord::init(&discord_config_path) {
        Ok(rt) => rt,
        Err(e) => {
            eprintln!(
                "[discord] config error at `{discord_config_path}`: {e}\n\
                 Refusing to start with an invalid Discord config. Fix the file \
                 or remove it to run with Discord disabled."
            );
            std::process::exit(2);
        }
    };
    // True only when the config loaded as an enabled, configured runtime
    // (i.e. file present + parsed). Used to gate the post-Ctrl-C drain.
    let discord_enabled = discord_runtime.config.load().enabled;
    cimmeria_discord::install_panic_hook();

    // Create log broadcast channel and ring buffer (for WebSocket log streaming).
    // The channel holds entries until every subscriber has read them, so its
    // capacity bounds what a slow admin client can pin; a lagging client gets
    // a "lagged" frame and skips ahead.
    let (log_tx, _) = broadcast::channel::<LogEntry>(256);
    let log_buffer = LogBuffer::new();

    // Create login audit channel and ring buffer.
    let (login_tx, _) = broadcast::channel::<LoginEvent>(256);
    let login_buffer = LoginEventBuffer::new();

    // OTLP exporter (optional — requires OTEL_EXPORTER_OTLP_ENDPOINT).
    // Four layers come back: spans, plus one log layer per SigNoz log
    // index — `cimmeria-server` (high-signal), `cimmeria-network` (wire
    // noise at DEBUG/INFO) and `cimmeria-trace` (every TRACE row the
    // log files keep, firehoses sampled). The split is resource-tagged
    // at the OTLP provider level; the routing table is in
    // `logging/filters.rs`. The guard is bound at this scope so it drops
    // *after* the orchestrator's stop_all returns, flushing every
    // in-flight batch on clean shutdown.
    let (otel_layers, _otel_guard) = match otel::init() {
        Some((layers, guard)) => (Some(layers), Some(guard)),
        None => (None, None),
    };

    // Initialise layered tracing — guards must live until shutdown.
    let _guards = logging::init_logging(log_tx.clone(), log_buffer.clone(), otel_layers);

    tracing::trace!(pid = std::process::id(), "Process spawned");

    let config = config_from_env();

    // `cimmeria_discord::init` ran before the subscriber existed, so its own
    // "config file not found" line went nowhere. Restate the outcome here:
    // a colo whose config mount went missing ran for weeks with Discord off
    // and nothing in any log said so.
    tracing::info!(
        target: "cimmeria_discord",
        event = "discord_config",
        path = %discord_config_path,
        file_present = std::path::Path::new(&discord_config_path).exists(),
        enabled = discord_enabled,
        "Discord notifications {}",
        if discord_enabled { "enabled" } else { "disabled" }
    );

    // Ammo campaign feature flag, read once before any service starts.
    cimmeria_entity::ammo_feature::init_finite_special_from_env();

    // Minigame start-dialog feature flag (MG-21), read once with the ammo flag.
    cimmeria_entity::minigame_feature::init_start_dialog_from_env();

    tracing::trace!(
        auth_host = %config.auth_host,
        auth_port = config.auth_port,
        logon_port = config.logon_port,
        base_host = %config.base_host,
        base_external = %config.base_external_host,
        base_port = config.base_port,
        cell_port = config.cell_port,
        developer_mode = config.developer_mode,
        "Configuration loaded"
    );

    // Lab chaos (lab-chaos campaign): compiled in only with `--features
    // lab-chaos`, and live only with DEVELOPER_MODE. Installed before any
    // service starts so the base's transport sees it at bind time.
    #[cfg(feature = "lab-chaos")]
    match cimmeria_services::base::lab_chaos::install(config.developer_mode) {
        Ok(_) => tracing::warn!(
            target: "lab.chaos",
            event = "lab_chaos_enabled",
            "lab chaos is ENABLED: the lab endpoint can degrade any session"
        ),
        Err(refused) => tracing::info!(
            target: "lab.chaos",
            event = "lab_chaos_off",
            reason = %refused,
            "lab chaos is compiled in but off"
        ),
    }

    tracing::info!(
        auth_port = config.auth_port,
        base_port = config.base_port,
        "Starting Cimmeria server"
    );

    let admin_port = config.admin_port;
    let admin_bind = config.admin_bind.clone();
    // Capture the Discord startup embed's port lines before `config` moves
    // into the orchestrator.
    let startup_bind_lines = startup_embed::bind_lines(&config);

    tracing::trace!("Creating orchestrator");
    let developer_mode = config.developer_mode;
    let mut orch = Orchestrator::new(config);
    orch.set_login_event_channel(login_tx.clone(), login_buffer.clone());
    // Launcher telemetry (dev-session mint/refresh + chunk/bundle upload)
    // is also served on the public SOAP login port, so a remote player's
    // launcher reaches it with no config and no secret. Decision
    // (@Cadacious, 2026-09-29): plain HTTP there is acceptable, the game's
    // own login already sends passwords over it. Only those four routes,
    // and the anonymous launcher-summary ingest merged beside them (owner
    // decision, 2026-10-04; see `cimmeria_admin_api::login_port`), go
    // on 8081; the rest of the admin API stays on its private listener.
    login_routes::install(&orch, developer_mode).await;
    let orch = Arc::new(orch);

    tracing::trace!("Calling start_all");
    if let Err(e) = orch.start_all().await {
        tracing::error!("Failed to start services: {e}");
        tracing::trace!(pid = std::process::id(), "Process exiting with code 1");
        std::process::exit(1);
    }

    // Client telemetry names its entity IDs by asking the cell who held each
    // slot when the row was written (NT-40). The upload routes have no router
    // state (they are also on the public login port), so the ingest gets its
    // own small label channel to the cell here, once. Never `cell_tx`: the
    // ingest is reachable from the internet and must not share the gameplay
    // queue.
    {
        let state = orch.state();
        let labels_tx = state.read().await.entity_labels_tx.clone();
        let symbols = cimmeria_admin_api::routes::telemetry::load_client_symbols();
        match labels_tx {
            Some(tx) => {
                cimmeria_admin_api::routes::telemetry::connect_entity_labels(tx);
                tracing::info!(
                    target: "launcher.ingest",
                    client_symbols = symbols,
                    "client telemetry ingest names entity IDs through the cell's label channel"
                );
            }
            None => tracing::warn!(
                target: "launcher.ingest",
                client_symbols = symbols,
                reason = "no_label_channel",
                "client telemetry ingest has no label channel; entity IDs replay unnamed"
            ),
        }
    }

    // Spawn background audit writer to persist login events to the database.
    {
        let state = orch.state();
        let state = state.read().await;
        let audit_pool = state.db.as_ref().map(|db| db.pool().clone());
        drop(state);
        if let Some(pool) = audit_pool {
            let audit_rx = login_tx.subscribe();
            tokio::spawn(audit_writer_loop(pool, audit_rx));
        }
    }

    // Start the admin API (REST + WebSocket) on the configured port.
    // Clone the log ring for the lab MCP endpoint before it moves into the
    // admin router below.
    let lab_log_buffer = log_buffer.clone();
    let admin_router = cimmeria_admin_api::build_router(
        Arc::clone(&orch),
        log_tx.clone(),
        log_buffer,
        login_tx.clone(),
        login_buffer.clone(),
    );
    let admin_addr = format!("{admin_bind}:{admin_port}");
    let admin_listener = match tokio::net::TcpListener::bind(&admin_addr).await {
        Ok(listener) => {
            tracing::info!(addr = %admin_addr, "Admin API listening");
            cimmeria_admin_api::routes::dev_session::log_boot_status();
            listener
        }
        Err(e) => {
            tracing::error!(addr = %admin_addr, "Failed to bind admin API: {e}");
            tracing::trace!(pid = std::process::id(), "Process exiting with code 1");
            std::process::exit(1);
        }
    };
    tokio::spawn(async move {
        // Connect info is required, not decorative: the dev-session
        // mint and refresh endpoints quota-limit by peer address and
        // fail the request without it.
        let service = admin_router.into_make_service_with_connect_info::<std::net::SocketAddr>();
        if let Err(e) = axum::serve(admin_listener, service).await {
            tracing::error!("Admin API server error: {e}");
        }
    });

    // Start the live-research-lab MCP endpoint on its OWN listener (issue
    // #687). Fail-closed: it starts only when CIMMERIA_LAB_MCP_BIND and
    // CIMMERIA_LAB_MCP_TOKEN are both set and the token is >=32 bytes. It is
    // deliberately NOT mounted on the admin router — that binds 0.0.0.0 with
    // no auth and is published to players (#439). Returns None (logged) when
    // disabled/refused/bind-failed; the JoinHandle is held only to keep the
    // task alive for the process lifetime.
    let _lab_mcp = cimmeria_lab_mcp::spawn_if_configured(Arc::clone(&orch), lab_log_buffer).await;

    tracing::info!("Server ready. Press Ctrl-C to stop.");

    if discord_enabled {
        cimmeria_discord::emit_server_startup(
            startup_embed::version(env!("CARGO_PKG_VERSION"), otel::BUILD_SHA),
            startup_bind_lines,
        );
    }

    // Wait for a shutdown signal. On Unix we listen for BOTH SIGINT
    // (Ctrl-C) and SIGTERM. `docker stop`, Watchtower container swaps, and
    // systemd all deliver SIGTERM — without handling it the process is
    // SIGKILLed once the stop grace period elapses, so `stop_all` never
    // runs, the ServerShutdown notification never fires, and the lingering
    // process can race the replacement container's port binds (which is
    // why the post-update startup event looked "missing"). The captured
    // reason flows into the Discord embed so the channel shows *why* the
    // server went down.
    let shutdown_reason = wait_for_shutdown_signal().await;

    tracing::info!(reason = shutdown_reason, "Shutting down…");
    tracing::trace!("Calling stop_all");
    orch.stop_all().await;
    tracing::trace!("stop_all complete");

    // Gate the drain on the runtime actually being enabled and the
    // ServerShutdown event being routable — `discord_runtime` is `Some`
    // even when the config file was missing (we hand back a disabled
    // runtime so the tracing layer + emit_* helpers no-op uniformly),
    // and we don't want to pay 1 s on every shutdown just for that.
    if discord_enabled
        && discord_runtime
            .config
            .load()
            .should_post(cimmeria_discord::EventKind::ServerShutdown)
    {
        let uptime = server_start.elapsed().as_secs();
        cimmeria_discord::emit_server_shutdown(shutdown_reason, uptime);
        // Give the Discord sender task ~1 s to drain before the runtime
        // shuts down. Beyond that, drop on the floor — the orchestrator
        // (or container runtime) is waiting for shutdown to complete.
        tokio::time::sleep(std::time::Duration::from_secs(1)).await;
    }

    tracing::info!("Goodbye.");
    tracing::trace!(pid = std::process::id(), "Process exiting with code 0");
}

/// Block until the process receives a shutdown signal, returning a short
/// human-readable reason for the Discord `ServerShutdown` embed + logs.
///
/// On Unix we select over SIGTERM and SIGINT: `docker stop`, Watchtower
/// container swaps, and systemd all deliver SIGTERM, while Ctrl-C in an
/// interactive shell delivers SIGINT. Catching SIGTERM is what lets the
/// graceful path (`stop_all` + shutdown notification + drain) run before
/// the container's stop grace period elapses and the kernel SIGKILLs us.
#[cfg(unix)]
async fn wait_for_shutdown_signal() -> &'static str {
    use tokio::signal::unix::{signal, SignalKind};
    let mut sigterm = signal(SignalKind::terminate()).expect("failed to install SIGTERM handler");
    let mut sigint = signal(SignalKind::interrupt()).expect("failed to install SIGINT handler");
    tokio::select! {
        _ = sigterm.recv() => "SIGTERM (container stop / update)",
        _ = sigint.recv() => "SIGINT (Ctrl-C)",
    }
}

/// Windows has no SIGTERM; Ctrl-C (and the console-close events tokio maps
/// onto it) is the only graceful stop signal.
#[cfg(not(unix))]
async fn wait_for_shutdown_signal() -> &'static str {
    tokio::signal::ctrl_c()
        .await
        .expect("failed to listen for Ctrl-C");
    "Ctrl-C"
}

// ── Audit persistence ────────────────────────────────────────────────────────

/// Background task that persists [`LoginEvent`]s to the `login_audit` table.
///
/// Tolerates DB unavailability — logs a warning and keeps running.
async fn audit_writer_loop(pool: sqlx::PgPool, mut rx: broadcast::Receiver<LoginEvent>) {
    tracing::info!("Audit writer started");
    loop {
        match rx.recv().await {
            Ok(event) => {
                if let Err(e) = cimmeria_services::audit::persist_login_event(&pool, &event).await {
                    tracing::warn!(
                        error = %e,
                        phase = %event.phase,
                        outcome = %event.outcome,
                        "Failed to write login audit event"
                    );
                }
            }
            Err(broadcast::error::RecvError::Lagged(n)) => {
                tracing::warn!(skipped = n, "Audit writer lagged, events dropped");
            }
            Err(broadcast::error::RecvError::Closed) => break,
        }
    }
    tracing::info!("Audit writer shutting down");
}

// ── Config ───────────────────────────────────────────────────────────────────

/// Build a [`ServerConfig`] from environment variables, falling back to defaults.
fn config_from_env() -> ServerConfig {
    let mut cfg = ServerConfig::default();

    config_env_auth::apply(&mut cfg);
    if let Ok(v) = std::env::var("BASE_HOST") {
        cfg.base_host = v;
    }
    if let Ok(v) = std::env::var("BASE_EXTERNAL") {
        cfg.base_external_host = v;
    }
    if let Ok(v) = std::env::var("BASE_PORT") {
        if let Ok(p) = v.parse() {
            cfg.base_port = p;
        }
    }
    if let Ok(v) = std::env::var("MINIGAME_HOST") {
        cfg.minigame_host = v;
    }
    if let Ok(v) = std::env::var("MINIGAME_PORT") {
        if let Ok(p) = v.parse() {
            cfg.minigame_port = p;
        } else {
            tracing::warn!(value = %v, "MINIGAME_PORT is not a port number; keeping default");
        }
    }
    if let Ok(v) = std::env::var("CELL_PORT") {
        if let Ok(p) = v.parse() {
            cfg.cell_port = p;
        }
    }
    if let Ok(v) = std::env::var("ADMIN_PORT") {
        if let Ok(p) = v.parse() {
            cfg.admin_port = p;
        }
    }
    if let Ok(v) = std::env::var("ADMIN_BIND") {
        // An empty value (e.g. compose `${ADMIN_BIND:-}`) would format to
        // ":8443" and fail the bind; keep the loopback default instead.
        let v = v.trim();
        if !v.is_empty() {
            cfg.admin_bind = v.to_string();
        }
    }
    if let Ok(v) = std::env::var("DB_URL") {
        cfg.db_connection_string = v;
    }
    if let Ok(v) = std::env::var("PROTOCOL_DIGEST") {
        cfg.protocol_digest = v;
    }
    if let Ok(v) = std::env::var("DEVELOPER_MODE") {
        cfg.developer_mode = matches!(v.to_lowercase().as_str(), "1" | "true" | "yes");
    }
    if let Ok(v) = std::env::var("MERCURY_ENCRYPTION_VERSION") {
        if let Ok(parsed) = v.parse::<u8>() {
            cfg.mercury_encryption_version = parsed;
        } else {
            tracing::warn!(
                value = %v,
                "MERCURY_ENCRYPTION_VERSION is not a number; keeping default"
            );
        }
    }

    cfg
}

#[cfg(test)]
mod tests {
    /// The regression guard for the lab-chaos feature rule: no crate may turn
    /// `lab-chaos` on through a dependency entry, because feature unification
    /// would then compile the chaos registry into every server build.
    #[cfg(not(feature = "lab-chaos"))]
    #[test]
    fn default_build_has_no_lab_chaos() {
        // black_box keeps clippy's assertions_on_constants off a check whose
        // whole point is the value of a constant.
        let compiled = std::hint::black_box(cimmeria_services::base::lab_chaos::COMPILED);
        assert!(
            !compiled,
            "lab-chaos is compiled into a build that did not ask for it"
        );
    }

    #[test]
    fn minigame_port_env_overrides_default() {
        std::env::set_var("MINIGAME_PORT", "30100");
        assert_eq!(super::config_from_env().minigame_port, 30100);
        std::env::set_var("MINIGAME_PORT", "not-a-port");
        assert_eq!(super::config_from_env().minigame_port, 30000);
        std::env::remove_var("MINIGAME_PORT");
    }
}
