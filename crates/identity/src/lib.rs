//! # cimmeria-identity
//!
//! The identity layer of the Cimmeria server emulator: the provider types
//! (Discord, generic OpenID Connect and the developer-mode mock), the HTTP
//! client their calls share, the loader for `config/auth-providers.toml`, the
//! database repository, the in-memory sign-in stores, the rate limits and the
//! `/auth/v1` routes.
//!
//! This crate sits above `cimmeria-auth` and may depend on it. Nothing below
//! the auth crate may depend on this one, so the login handshake stays
//! independent of the providers. The design and its decisions are in the
//! [campaign ledger](../../../docs/analysis/client-tls-oidc/README.md).

pub mod access_tokens;
pub mod config;
#[cfg(test)]
mod deploy_env_tests;
pub mod http;
pub mod limits;
pub mod link;
pub mod link_code;
pub mod names;
mod proofc_prelude;
pub mod provider;
pub mod providers;
pub mod repo;
pub mod revoke;
pub mod routes;
mod sign_in_rules_kernel;
#[cfg(test)]
mod sign_in_rules_tests;
pub mod stores;
pub mod telemetry;
pub mod wiring;
#[cfg(test)]
mod wiring_smoke_live_db;
