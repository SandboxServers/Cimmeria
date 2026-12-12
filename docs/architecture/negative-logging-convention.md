# Negative-Logging Convention

> **Last updated**: 2026-10-04
> **Status**: Convention adopted in issue #304 PR1 (2026-05-24). Applies to
> every new patch that touches an expectation seam.

## What this document covers

When a code path **assumes** a downstream effect will land — a packet will
send, a row will update, a channel send will deliver, a function will
return success — and the assumption fails silently, the failure is
**invisible until a player reports symptoms with no repro**. NPC fails to
spawn, quest fails to advance, teleport silently drops a packet, AoI
packet vanishes into an empty witness map.

This document defines the convention for **negative logs** — log lines
emitted at the point where an expectation is unmet. The goal: every
failure mode of this shape is greppable as a single structured log
event, with enough context for ops to act.

Source: issue #304 (`Negative-logging audit: 40+ expectation seams`).

## The four patterns

### Pattern A — `let _ = tx.send(...)` / `let _ = query.execute(...)`

Endemic in `crates/services/src/`. Errors are silently dropped. **Fix**:
replace bare `let _` with `if let Err(e) = ... { warn!(...) }`. No
call-site needs to handle the error differently — they all just need to
log it. The exception is broadcast channels with optional subscribers
(e.g. `audit.rs::emit_login_event` over `broadcast::Sender`) where "no
subscribers" is the normal case — those stay silent intentionally.

### Pattern B — `rows_affected == 0` inconsistently handled

Some sites warn, some don't. When they do, the count itself is often
omitted from the structured fields. **Fix**: always emit `rows_affected`
and `expected` as paired structured fields so a single ops query
(`rows_affected != expected`) surfaces every divergence in one place.

### Pattern C — Witness / lookup misses logged at `trace!`

The `send_to_witness` family in
[`crates/base-session/src/base/helpers/mod.rs`](../../crates/base-session/src/base/helpers/mod.rs)
historically logged AoI packet drops at `trace!`, making them
invisible without `RUST_LOG=trace`. **Fix**: upgrade to `warn!` for the
entity-to-addr miss (player-visible bug) and `debug!` for the
client-disconnected case (normal during logoff races but should
remain queryable). Both carry a stable `reason` field for triage.

### Pattern D — High-frequency repeat, throttled with a suppressed count

A negative log on a **per-packet or per-tick** seam reports a condition
that usually persists. One player stuck against a wall re-reports the
same rejected position at the client's 10 Hz update rate; one NPC with
no route re-fails every AI tick for as long as the zone is up. Logging
each occurrence is not extra information — it is the same fact, and it
buries every other player's first occurrence underneath it.

Measured: in three days of production logs, `movement.validation_reject`
produced **146,760** WARN rows, **103,818** of them (71%) from a single
entity in Harset.

**Fix**: gate the emission per entity, and make the elision explicit.

| Rule | Why |
|---|---|
| The **first** occurrence for an entity emits immediately | The row that says a problem *started* is the most useful one; delaying it to the end of a window is the wrong trade |
| Subsequent occurrences inside the window are counted, not written | This is the repetition, not new information |
| The next row that does emit carries `suppressed = N` | The magnitude survives. "1 row, suppressed=847" and "1 row, suppressed=0" are very different incidents and a plain rate limiter cannot tell them apart |
| The **counter** increments on every occurrence, throttled or not | A throttle must never deflate the rate an operator alerts on. Log volume and metric volume are separate budgets |
| Throttle state is keyed by entity and released in `destroy_entity` | Bounded by the live entity population, and a recycled `entity_id` must not inherit a predecessor's open window — that would swallow the first reject of a fresh session, the exact row Pattern D exists to protect |

The shared primitive is `LogThrottle` in
[`crates/cell-world/src/cell/space_manager/movement_telemetry/`](../../crates/cell-world/src/cell/space_manager/movement_telemetry/mod.rs),
parameterised on the window so each caller picks its own
(`movement.validation_reject` uses 1 s against a 10 Hz packet rate;
`npc_ai.path_fail` uses 5 s against the AI tick). Reuse it rather than
hand-rolling a second one.

**Do not apply Pattern D to a one-shot seam.** A `rows_affected == 0`
on a mission-complete UPSERT happens once and matters every time;
throttling it would lose events, not repetition. The pattern is for
seams where the *same* entity can re-trigger the *same* condition many
times a second.

#### Testing a throttle

Two guards, both required — the first is the one reviewers forget:

1. **The burst.** N occurrences inside the window produce exactly one
   row, and the next emitted row carries `suppressed = N-1`. A test
   that only asserts "a row was emitted" passes with the throttle
   deleted.
2. **Independence.** A second entity's *first* occurrence is not
   swallowed by the first entity's open window. Without per-entity
   keying the throttle is strictly worse than no throttle.

A third, cheap: state is released on `destroy_entity`.

## Field naming rules

| Field | Required? | Notes |
|---|---|---|
| `player_id` | when applicable | The affected player. No aliases (`pid`). Log it, and every other numeric id (`design_id`, `account_id`, `entity_id`), **as a number**: pass an `Option<i32>` as the value itself (`player_id = e.player_id`), which omits the field when `None`, never `?e.player_id` or `%`. SigNoz types an attribute by the values it receives, so one Debug-formatted `"Some(72)"` creates a second, string-typed `player_id` key that a `player_id = 72` filter silently misses (2026-09-29: the bandolier equip-display rows; `design_id: "Some(5224)"` on `Player looted item`). |
| `entity_id` | when applicable | The affected entity. No aliases (`eid`). |
| `mob_id` / `mission_id` / `chain_id` / `step_id` / `space_id` / `cell_id` | when applicable | Canonical names per the existing logging surface. |
| `<prefix>_name` next to every ID (`ability_name`, `item_name`, `template_name`, `player_name`, `account_name`, `target_name`, …) | always, when the name resolves | The ID's name, under the same prefix, per [instrumentation-discipline.md § Rule 6](instrumentation-discipline.md#rule-6--every-id-field-is-paired-with-its-name), which holds the full key table and its exceptions. Pass an `Option<&str>` so an unresolved name is left out; never `"unknown"`, `""` or `"None"`. Use `player_name`, not `character_name`. Social sweep renames (NT-26): `type_id` on items is `item_type_id`, `item_def_id` is `item_type_id`, the chat `target` text is `chat_target`, and a Black Market `sequence_id` logged as an auction is `auction_id`. An NPC line carries `entity_name` (or `npc_name` beside `npc_id`) **and** the `template_id` + `template_name` pair. An ID with nothing to name is marked `// nt:id-only <reason>`. |
| `<key>_names` next to every bitflag word (`state_field_names`, `flags_names`, `interaction_flags_names`, `recipient_flags_names`, `from_mask_names`, …) | always, beside the raw word | The set bits' names joined `A\|B\|C` in the enum's order, from the flag set's one `FlagSet` table (`cimmeria_common::flag_names`): `STATE_FLAGS` (`cimmeria_wire::state_field`), `EFFECT_FLAGS` (cell-combat `cone_aoe`), `INTERACTION_FLAGS` (`cimmeria_entity::interaction_flags`), `MAIL_FLAGS` (`cimmeria_wire::cell::mail::codes::flags`), `ORG_PERMISSIONS` (`cimmeria_entity::organization`), `PACKET_FLAGS` (`cimmeria_mercury::packet`). Log it with `%`: `state_field, state_field_names = %STATE_FLAGS.render(state_field)`. Bits no token names render as one hex remainder (`BSF_Dead\|0x200`), and a zero word renders `0x0`. Each table is pinned to `entities/defs/enumerations.xml` by a test. A numeric enum code gets a name the same way: `error_code` pairs with `error_name` (`cimmeria_names::book().error_code`), and a code from another vocabulary logs its Rust enum with `?` under its domain's key (the Black Market's `bm_error = ?error`). Leave `_names` off rows exported per packet or per tick: the OTLP appender allocates a string per field per event. NT-31. |
| `<domain>_arg` (`design_arg`, `mission_arg`, `template_arg`, `name_or_id_arg`), `target_raw` | GM console input that failed to parse | The raw text or out-of-range number a GM typed where an ID was expected. It is not an ID, so it has no name and never takes an `_id` key: a typed `DesignId` that isn't a number is logged as `mission_arg` / `template_arg` / `design_arg` (item), never `design_id`. A parsed one is logged under its domain key (`mission_id`, `template_id`, `item_type_id`) with its name (NT-27). |
| `account_name` on login lines | when the account resolved | The login name beside `account_id`. The auth (`auth/handlers.rs`) and Phase 3 (`base/login`) lines that resolved an account log it as `account_name`; NT-24 retired their old `user` key. A failed login with no matching account has no `account_id`; it still logs the name the client typed as `account_name`, which may name no account (TG-NET-04 retired the last `user` keys in `auth/handlers.rs`). Never a password, key or ticket (see [Credential fields](#credential-fields)). |
| Names for closed enum IDs (`bag_name`, `stat_name`, `target_type_name`, `event_name`) | beside the ID | A small client enum logged as an ID is named from its `entities/defs/enumerations.xml` token, through one table each, pinned to the XML by a test: `cimmeria_entity::inventory::bag_name` (`EInventoryContainerId`, beside `bag_id`), `cimmeria_entity::stats::stat_name` (`EStats`, beside `stat_id`), `cimmeria_entity::abilities::target_type_name` (`ETargetType`, beside `target_type_id`) and `sequence_event_name` (`ESequenceEventType`, beside `event_id`). Content IDs that may be `None` resolve through `cimmeria_cell_world::cell::effects::content_names` (`ability_name`, `effect_name`, `template_name`, `item_name`). NT-20. |
| `rows_affected` + `expected` | always paired on DB writes | Pair so a single ops query catches divergence. |
| `phase` | optional | Short string naming a sub-step (e.g. `"create_base"` \| `"cascade"`). |
| `reason` | optional | Short string naming why the expectation was unmet (e.g. `"entity_to_addr_miss"`, `"oneshot_dropped"`, `"rows_affected_zero"`). An expected miss logs at DEBUG under its own reason: a witness-send miss for a witness whose session just ended is `"witness_session_ended"`, not a WARN. |
| `world` | when the seam is space-scoped | The **world name**, not only `space_id`. A space id is a runtime allocation that means nothing outside the running process, so a log carrying only `space_id` cannot be grouped by zone after the fact. Pair them — `space_id` still identifies the instance. `world` is Rule 6's name key for `space_id` and `world_id`; don't use `world_name`. |
| `chain_name` | beside every `chain_id` | `content_chains.description`, from `cimmeria_names::book().chain` or, inside the content engine, `Chain::label`. A chain with no description leaves the field off (the loader no longer invents `chain_<id>`). NT-21 |
| `suppressed` | required on a Pattern D seam | Count of occurrences elided since this seam last emitted for this entity. `0` on the first row of an episode. |

Keys the named-telemetry sweeps renamed while pairing them (Rule 6), so a saved query on the old key finds nothing after the change:

| Event | Old key | New key | Sweep |
|---|---|---|---|
| `navmesh_mode_summary` (target `movement.navmesh`, startup) | `world_name` | `world` | NT-23 |
| `AoI: dynamicUpdate InteractionType (base→merged)` | `player_id` (held the witness's entity id) | `witness_id` + `witness_name` | NT-23 |
| `TeleportPlayer: persistence UPDATE matched 0 rows` / `failed to persist position` | `pid` | `player_id` + `player_name` | NT-23 |
| `Content: adding dialog set` / `removing dialog set` and the other `AddDialogSet` / `RemoveDialogSet` executor rows | `dialog_set_id` (always held a `dialog_set_maps` row) | `dialog_set_map_id` + `dialog_set_map_name` (the topic text) | NT-21 |
| `consumable_*` cell rows, the `RemoveItem` executor rows, `content.send_system_mail`, `fire_item_equipped` | `type_id` | `item_type_id` + `item_name` | NT-21 |
| Cell loot rows: `Player looted item`, `loot_restored`, `loot_restore_failed`, `loot_grant_send_failed` | `type_id`, `design_id` | `item_id` + `item_name` | NT-21 |
| The interact dispatcher's target-resolved row | `tmpl_id` | `target_template_id` + `target_template_name` | NT-21 |
| `send_loot_display`, the vendor open rows, `send_dialog_display` | `player_id` (held the player's entity id) | `entity_id` + `entity_name` | NT-21 |
| The `spawn_entity` executor rows and the DHD rows | `world_name` | `world` | NT-21 |
| The spawn rows in `space_manager/npc_population.rs` | `name` (held the template name) | `template_name` | NT-25 |
| `active_slot_change` (the auto-attack resolved row in `bandolier/active_slot.rs`) | `resolved_ranged_ability` (`?Some(..)`) | `resolved_ability_id` (a number) + `resolved_ability_name`; `item_id` is now a bare number | TG-CMB-05 |
| `npc_respawn_recreate` (`npc_respawn` tick) and the stargate loader (`spawner/stargates.rs`); also the `npc_respawns_total` metric label | `world_name` | `world` | NT-25 |
| The respawn tick's witness re-create WARN (`spawner.npc_respawn`) | `reason = "cell_to_base_closed"` | `reason = "base_channel_closed"` (the shared cell→base send reason) | TG-NPC-12 |
| `npc_ai.aggro_scan event=candidate_rejected` | `player_id` + `player_name` (held the witness's entity id and label) | `witness_id` + `witness_name`; `player_id` now holds the sgw character id, beside `account_id`, `account_name`, `player_name` (left out for an NPC witness) | TG-NPC-07 |
| `npc_ai.aggro_scan event=assist_rejected` | `player_id` + `player_name` (held the fight target's entity id and label) | `target_entity_id` + `target_entity_name`, plus `target_account_id`, `target_account_name`, `target_player_id`, `target_player_name` for a player target | TG-NPC-07 |
| `npc_ai.leash event=player_combat_exit` | `player_id` + `player_name` (held the player's entity id and label) | `entity_id` + `entity_name`; `player_id` now holds the sgw character id, beside `account_id`, `account_name`, `player_name` | TG-NPC-07 |
| The ability loader (`spawner/abilities.rs`) | `type_id` (an `abilities.type_id` enum label) | `ability_type` | NT-25 |
| `Loaded player data for mapLoaded` (`player_load/core/player_data.rs`) | `name` (held the character name) | `player_name` | NT-28c |
| `Added Cimmeria item definition` (`resources/apply_overrides.rs`, boot) | `name` (held the item name) | `item_name` | NT-50a |
| `triggerClientHintedGenericRegion` (accepted) | `tag` | `region_name` (left off when the tag is blank) | NT-28a |
| `triggerClientHintedGenericRegion refused` | `region_tag` | `region_name` (left off when the region is unknown) | NT-28a |
| `interact: no items_event_sets binding` (`event = weapon_unbound`) | `item_id` (held the weapon's design id) | `item_type_id` + `item_name` | NT-28a |
| `setRingTransporterDestination` | `destination_id` | `destination_region_id` + `destination_region_name` | NT-28a |
| `PersistPosition` rows (`cell_dispatch/position.rs`) | `position` (the coordinate array, `?position`) | `x`, `y`, `z` (floats) | TG-DB-04 |
| `useItem` and `UseInventoryItem send to base failed` | `target_id` (the client's raw target) | `wire_target_id` + `wire_target_name` | NT-28a |
| `friction: server sees the player inside a region…` (`signal = region_dwell_no_hint`) | `region_tag` | `region_name` | NT-28a |

### Credential fields

Never log a credential value in full, at any level: this covers SIDs, tickets, session keys, passwords and password hashes, and raw request bodies that carry them. Disk logs, the admin `/ws/logs` stream and SigNoz all keep what they receive, and a harvested SID or ticket is enough to hijack a pending login ([#440](https://github.com/SandboxServers/Cimmeria/issues/440)).

Log a redacted prefix under a `*_prefix` field instead, using `CredentialPrefix` from `crates/auth/src/credential_redaction.rs`:

```rust
tracing::debug!(ticket_prefix = %CredentialPrefix(&ticket), "Phase 2 generated session credentials");
```

The prefix is six characters, which is enough to correlate one login's events and far too short to replay. `CredentialPrefix` slices on character boundaries, so it is safe on client-supplied input of any length. Don't use `&value[..6]`: it panics on short or non-ASCII input. For a request body, log `body_len` rather than the body. `auth/credential_log_guard.rs` is the regression guard: it runs a full login under `LogCapture` and fails if any captured event contains a credential.

Two deliberate exceptions remain. Credentials of six characters or fewer appear in full in `CredentialPrefix` output — there is nothing left to truncate — and the `UDP_IN` TRACE hex dump in `base/connect_loop/mod.rs` captures pre-encryption packet bytes, including the ticket field in `baseAppLogin`. That dump is required for wire-level debugging; production login tickets are long enough that the prefix rule still holds in practice.

## Witness refusal causes (TG-AOI-05)

A `RequestEntityUpdate` id that is not in the witness's AoI is refused at WARN with `reason = "not_in_witness_aoi"` and a `cause` that says why. The checks run in this order, so the first match wins:

| `cause` | Meaning | Fields |
|---|---|---|
| `entity_gone` | The requested id names no entity in any space. | `witness_id`, `entity_id`, `reason` |
| `other_space` | The entity exists in a different space from the witness. | `witness_id`, `entity_id`, `reason` |
| `not_introduced_yet` | The witness is in the same space but has no AoI state yet, so the AoI tick has not introduced anything. | `witness_id`, `entity_id`, `reason` |
| `outside_aoi` | The entity is in the same space and the witness has AoI state, but the entity is not in its witness set. | `witness_id`, `entity_id`, `reason` |

## Level discipline

| Level | When |
|---|---|
| `trace!` | **Never** for expectation failures. Reserve for high-volume sample-only diagnostics. |
| `debug!` | Expectation unmet, normal/transient (e.g. client disconnected mid-AoI-update). |
| `warn!` | Expectation unmet, player-visible, recoverable (e.g. NPC stuck, fragment will retry). |
| `error!` | Expectation unmet, player-visible, unrecoverable or state-corrupting (e.g. `rows_affected == 0` on mission-complete UPSERT, reward grant failure). |

## Message shape

Every negative log message MUST include:

1. **The system** (e.g. `"PlaySequence: …"`, `"AoI reliable: …"`).
2. **What was expected vs what actually happened**.
3. **The player-facing consequence** (or "may hold stale state" if no immediate user impact).

| | |
|---|---|
| ❌ Bad | `"send failed"` |
| ✅ Good | `"MissionUpdate (complete) send failed -- completion will not persist to DB"` |

## Defensible exceptions

Not every silent send is a bug. The following patterns are intentionally
silent and should NOT be promoted:

- **`broadcast::Sender` with optional subscribers** — `audit.rs:109`
  emits login events to whoever's listening on the WebSocket bus. Zero
  subscribers is normal.
- **`oneshot` reply channels where the receiver may have timed out** —
  `world_entry_db.rs:242`, `base_messages/mod.rs:69` fall back to a
  default reply when the requester has dropped. Logging here would spam
  during load-shedding.
- **`sqlx::Transaction::rollback()`** — `let _ = tx.rollback().await`
  inside an error arm. Rollback failure during error handling is
  recoverable noise; the caller has already logged the originating
  error.

When in doubt, add a `// Defensible silent send: <reason>` comment so
the next sweep doesn't churn the site.

## Regression-guard testing

Per [TESTING.md](../../TESTING.md), every PR that changes a negative-log
seam MUST include at least one guard that fails when the fix is
reverted. For log-only changes, use the `LogCapture` helper in
[`crates/services/src/test_support.rs`](../../crates/services/src/test_support.rs):

```rust
let capture = LogCapture::install();
some_function_that_logs().await;
assert!(
    capture
        .find_event(Level::WARN, "AoI", "entity_to_addr_miss")
        .is_some(),
    "issue #304: must emit WARN with reason=entity_to_addr_miss; \
     reverting to trace! breaks ops visibility"
);
```

Pin both **level** and a **stable structured field** (typically
`reason`) so a generic level-only revert AND a field-removing revert
both trip the test.

## Application: issue #304 PR series

The convention landed alongside PR1, which swept ~25 silent-drop seams
across `cell`, `base`, and `content/`. Subsequent PRs in the series:

- **PR1.5** — `world_entry_appearance/mod.rs:378` `rows_affected==0` guard
  on the relocated `first_login` UPDATE (landed with PR1).
- **PR2** — mission rewards dispatch implementation (T1-12 `todo!()`).
- **PR3** — Tier 2 state-desync logging, split by subsystem.
- **PR4** — Tier 3 operational canaries.

See issue #304 for the full per-seam catalog and tier ratings.

## Cross-IP session-binding seams (issue #442)

The SOAP login handoff records the issuing client IP on the Phase-1
`SessionRecord` and the Phase-2 `PendingLogin`. Consuming that SID or
ticket from a **different** IP is the replay signature of a harvested
session token (a stolen SID or ticket is enough to hijack a pending
login). Both consumption seams log at `warn!`:

| Seam | `reason` | Fields |
|---|---|---|
| Phase 2 SID consumption in `auth/handlers.rs::handle_server_selection` | `session_ip_mismatch` | `account_id`, `account_name`, `sid_prefix`, `session_ip`, `client_ip` |
| Phase 3 ticket consumption in `base/login/mod.rs::handle_login` | `ticket_ip_mismatch` | `account_id`, `account_name`, `ticket_ip`, `client_ip` |

These are **warn-first** by design: NAT and IPv4/IPv6 dual-stack can
surface a different IP for the same physical client, and the false
positive rate has to be measured (via these rows) before the gate
hardens to a rejection. The `client_ips_match` helper in
`auth/mod.rs` normalises IPv4-mapped-IPv6 (`::ffff:a.b.c.d`) to its
IPv4 form so the dual-stack case does not pollute the signal.

The two rows are **not** equal-confidence. Phase 2 compares two requests
on the same TCP SOAP listener minutes apart, so a mismatch there is a
strong signal and is the seam to harden first. Phase 3 compares the
Phase-2 **TCP** source against the Mercury **UDP** source: carrier-grade
NAT pools that map TCP and UDP to different egress addresses, and a
genuinely dual-stack client (IPv6 SOAP, IPv4 Mercury — `client_ips_match`
cannot reconcile those), both produce a legitimate mismatch on every
login. Expect a high benign rate on `ticket_ip_mismatch` and never harden
Phase 3 to a rejection on this comparison alone. `sid_prefix` joins a
Phase-2 mismatch to the Phase-1 `Phase 1 generated SID` row without
logging the credential.

## Login refusal reasons (TG-NET-04)

The Phase 1 and Phase 2 refusals listed in the table below each log one row
with a `reason`. None of the rows carries the password, the SID or a
ticket. Each `reason` is pinned by a `LogCapture` test in `auth/handlers_tests.rs`.

| Seam | Level | `reason` | Fields |
|---|---|---|---|
| Phase 1 `handle_user_auth`, SKU is not `SGW_BETA` | `info!` | `unknown_sku` | `peer_ip` |
| Phase 1, plaintext over TLS outside 1 to 128 bytes | `info!` | `plaintext_length` | `peer_ip` |
| Phase 1, valid login with no shards registered | `warn!` | `no_shards` | `account_id`, `account_name`, `peer_ip` |
| Phase 2 `handle_server_selection`, no `SID` cookie | `info!` | `sid_missing` | `peer_ip` |
| Phase 2, SID never issued or already consumed | `info!` | `sid_unknown` | `peer_ip` |
| Phase 2, SID older than the 300 s session TTL | `info!` | `sid_expired` | `account_id`, `account_name`, `sid_age_secs`, `peer_ip` |
| Phase 2, selected shard does not exist | `info!` | `unknown_shard` | `account_id`, `account_name`, `peer_ip` |

Key change (TG-NET-04): the `user` field on the `auth/handlers.rs` rows
(plaintext over HTTP, invalid credentials, disabled account, DB query
failure, developer-mode fallback, no database) is now `account_name`.
`peer_ip` is the new key for the client address on the refusal rows.

## Database startup and credential-check seams

A configured database (`DB_URL` not empty) is required. The server
refuses to start without it, and Phase 1 never accepts a credential it
could not check. These rows say which state the server is in:

| Seam | Level | `reason` | Meaning |
|---|---|---|---|
| `orchestrator_database.rs::connect_database` | `error!` | `database_connect_failed` | `DB_URL` is set and the connection failed or timed out (refused, wrong user, password or database). `start_all` returns `DatabaseFailed` and the process exits 1. Field: `error`. |
| `orchestrator_database.rs::connect_database` | `warn!` | `no_database_configured` | `DB_URL` is empty: the server starts with no database. Field: `developer_mode`. |
| `AuthService::start` (once) and `handle_user_auth` (each login) | `warn!` | `dev_mode_no_db_login` | Developer mode with no database configured: every well-formed login is accepted unchecked as account 1, access level 99. Developer use only. |
| `AuthService::start` (once) and `handle_user_auth` (each login) | `error!` | `db_pool_missing` | A database is configured but the auth service has no pool. The orchestrator never starts this way, so it is a wiring fault; every login is refused with code 10. |
| `AuthService::start` (once) and `handle_user_auth` (each login) | `error!` | `no_database` | No database and developer mode off: every login is refused with code 10. |

The guards are the `start_all_fails_when_configured_database_*` tests in
`crates/services/src/orchestrator_database.rs` and the
`dev_mode_*` / `no_dev_mode_*` tests in `crates/auth/src/auth/handlers.rs`.

## NPC attack-animation seams (NA43)

An NPC attack that cannot resolve its Ability_End `onSequence` still
deals its damage, so the player takes hits from a guard that never
visibly fires. `cell/abilities/use_ability/sequence.rs` WARNs on target
`abilities.sequence` (`event = "ability_end"`) for **NPC attackers
only**. Most player abilities have no event set (1851 of the 1886
seeded), so the same condition on a player click is not a defect. The
WARN fires when the cast fires (`use_ability/fire.rs`), which for a
warmup ability is the warmup tick, not the launch (AT-10).

| `outcome` | Seam | Fields |
|---|---|---|
| `no_ability_def` | the ability has no loaded `resources.abilities` row | `source_id`, `target_id`, `ability_id`, `suppressed` |
| `no_event_set` | `event_set_id` is NULL, so no sequence is looked up | same |
| `no_end_sequence` | the event set has no event-1001 sequence | same, plus `event_set_id` |
| `no_witnesses` | the Ability_End went out to zero AoI witnesses, and a player is present (a player has the shooter within their AoI radius (the target's range does not count: a player who sees only the target cannot see the shooter), or the target or a threat-list entry is a player or a player's pet, deployable or lab dummy: `SpaceManager::player_present`, DA-F2). An NPC shooting an NPC with no player around writes nothing | same, plus `sequence_id`, `present_via` (`player_side`, `aoi` or `threat_list`) and `world`. A `threat_list` row (a player fighting the NPC from outside AoI) is DEBUG and not throttled; the other two are WARN |
| `stance_not_announced` | the Ability_End reached a witness but the NPC's `BSF_InCombat` stance had not (the shot came from outside the Fighting pass, or the stance sync regressed): the client draws no muzzle flash, tracer or weapon sound | same, plus `sequence_id`, `witness_count` |

This is a Pattern D seam with one deliberate difference: the throttle
(`SpaceManager::ability_sequence_log`, 60 s window) is keyed by
**ability id**, not entity. The first three outcomes are facts about a
seed row, and every NPC firing that ability repeats the same fact. The
state is bounded by the ability table, so nothing is released in
`destroy_entity`. The success rows (`ability_begin`, `ability_end`,
`ability_interrupt`, at DEBUG) carry `witness_count`.

Ability_Begin and Ability_Interrupt are deliberately not WARN seams. A
missing Begin leaves only the charge unanimated, and the Ability_End
WARN names the same seed row when the shot fires. An interrupted cast
deals no damage, so a missing Interrupt is not a hit from an invisible
attacker.

The guards are `use_ability/tests/sequence.rs` (each WARN, the NPC-only
scope, and the burst and independence throttle guards),
`use_ability/tests/sequence_phases.rs` (the WARN rides the Ability_End
into the warmup tick; Interrupt never WARNs) and
`service/tests/npc_ai/attack_sequence.rs` (`witness_count = 2` on a real
fight tick). The stance row is guarded by `use_ability/tests/sequence.rs`
(`an_npc_shot_before_its_stance_was_announced_warns`) and
`service/tests/npc_ai/combat_stance.rs` (a real fight tick announces
`BSF_InCombat` before the shot, once per fight, and announces the clear). The seed side is linted by the live-DB
`spawner/tests/npc_ability_animation.rs`.

## Encrypted-channel decrypt rejects

A datagram from a registered session that fails to decrypt is dropped
and the session stays up. The legacy C++ `EncryptionFilter` did the
same, and a teardown here would let anyone who can spoof the client's
source address end the session with one garbage datagram. The seam is
`base/connect_loop/encrypted/decrypt_reject.rs`, and it logs at `warn!`:

| `reason` | Meaning | Fields |
|---|---|---|
| `login_retry_on_channel` | The datagram is the client's **plaintext** `baseAppLogin` arriving after the server registered the encrypted channel. The client retries every 300 ms until its login reply handler finishes, so a train of these means the server replied and the client never completed the login. `reply_outstanding = true` means the server has not seen the client ACK the reply (seq 1): it was probably lost, and a resend is pending. `false` means the client acked it and is retrying anyway. Look client-side, not at the keys. | `addr`, `account_id`, `account_name`, `raw_len`, `reply_outstanding` |
| `decrypt_fail` | Anything else that fails the length, HMAC, or padding check: a key mismatch, a stale session, or a forged or corrupted packet. | `addr`, `account_id`, `account_name`, `raw_len`, `error` |

These rows carry `reason`, never `disconnect_reason`. That field is kept
for rows that report a real teardown, such as `session.end` and
`Client entities cleaned up`. A per-session disconnect query must not
count dropped datagrams.

`session.end` also carries end-cause hints (TG-NET-02), so one row says
how the session ended without joining other rows:

| Field | Meaning |
|---|---|
| `logoff_requested` | `true` when the client asked for a full exit (`SGWPlayer.logOff(1)`, `path=logoff_full_exit`) before the session ended. A full exit keeps the session until the client disconnects or the 60 s reap fires, so `disconnect_reason` stays the real mechanism (`client_disconnect`, `inactivity_timeout`) and this flag says the player meant to leave. `inactivity_timeout` with `logoff_requested=true` is a clean quit whose disconnect never arrived, not a crash. |
| `idle_ms` | Milliseconds since the last fresh datagram from the client (`last_recv`) when the session ended. |
| `in_world` | The character was listed online (past `onClientReady`) when the session ended: `false` for a drop during world entry, and after a `logOff` already took the character out of the world. |
| `world` | The world name; absent when the session had none. |

`Client entities cleaned up` carries `player_id` and `player_name` beside
the numeric `player_entity_id` (it used to ship as `"Some(n)"`).

Only a login whose ticket is already consumed reaches
`login_retry_on_channel`. A plaintext `baseAppLogin` with a fresh ticket
on an established channel is a client killed and relaunched on its fixed
UDP port, and goes to `handle_login` instead
([login-handshake.md](../protocol/login-handshake.md#a-client-relaunched-on-the-same-addressport)).
Its rows:

| `reason` | Level | Meaning | Fields |
|---|---|---|---|
| `relaunch_takeover` | `info!` if `old_idle_ms >= 15000`, else `warn!` | The fresh ticket is for the live session's account: the old session is evicted and the new login accepted. One row per takeover; the old session's `session.end` row carries `disconnect_reason = relaunch_takeover`. INFO means the old session had gone silent (a crash and relaunch); WARN means it was still receiving packets. | `addr`, `account_id`, `account_name`, `player_id`, `player_name`, `old_session_secs`, `old_idle_ms`, `old_in_world` |
| `duplicate_login` | `info!` if `old_idle_ms >= 15000`, else `warn!` | A fresh login for an account whose live session sits on another address evicts it, after a `LOGGED_OFF` to that address. The same INFO/WARN split as `relaunch_takeover`: INFO for a crashed client that relaunched on a new port, WARN for a real concurrent login. | `account_id`, `account_name`, `player_id`, `player_name` (the old session), `old_addr`, `addr`, `old_session_secs`, `old_idle_ms`, `old_in_world` |
| `send_failed` (on `LOGGED_OFF`) | `debug!` | The `LOGGED_OFF` sent to a displaced session on another address failed. The eviction goes ahead regardless. | `old_addr`, `error` |
| `relaunch_account_mismatch` | `warn!` | The fresh ticket is for another account and may not displace the live session. Refused, the ticket burned, the live session kept. A spoofed source address looks like this. Also `error!`, with only the ticket fields, when the session lock is poisoned. | `addr`, `account_id`, `account_name`, `player_id`, `player_name` (the live session), `ticket_account_id`, `ticket_account_name`, `ticket_ip_matches` |
| `address_reclaimed` | `warn!` | The session on the address is another account's that registered with a ticket issued to a different IP, and this login's ticket was issued to this address's IP: a squatter on a spoofed address. It is evicted (its teardown carries `disconnect_reason = address_reclaimed`) and the login accepted. | `addr`, `account_id`, `account_name`, `player_id`, `player_name` (the squatter), `ticket_account_id`, `ticket_account_name` |
| `ticket_expired` | `warn!` | Any Phase 3 login whose ticket is older than `TICKET_TTL` (30 s). The ticket is burned and nothing registered. | `addr`, `account_id`, `account_name`, `ticket_age_ms` |
| `ticket_unknown` | `warn!` | A Phase 3 login whose ticket is not in the pending map: unknown or already consumed. Refused; nothing registered. | `addr`, `ticket_prefix` |
| `address_still_occupied` | `error!` | A login found a session it may not displace on its address, before eviction (`stage = before_eviction`) or still there after it (`after_eviction`), and was refused rather than orphan it. The address claim rules this out, so a row means a bug. | `addr`, `account_id`, `account_name`, `stage` |
| `session_replaced` | `info!` | A task that resolved the address before a takeover found a newer session there and left it alone: the old tick-sync loop's teardown (with `disconnect_reason`), or a gate-transfer step (with `entity_id` and `step`: `reset_entities`, `store_pending_world_entry` or `abandon_unspaced_session`). | `addr`, `account_id`, `account_name`, `player_id`, `player_name` (the new session), plus `disconnect_reason` or `entity_id` and `step` |
| `session_gone_or_replaced` | `warn!` | A `playCharacter` handler found, after an await, that the session it latched on was torn down or replaced by a newer one (`stage`: `before_reset_entities` or `store_world_entry`). The entry is abandoned: no RESET_ENTITIES, nothing stored, and the entity it created is destroyed on the cell (`DestroyEntity`, nothing persisted) and freed. | `addr`, `account_id`, `account_name`, `player_id`, `player_name`, `entity_id`, `entity_name` (the abandoned entry), `stage` |

## Unconsumed SIDs and tickets (TG-NET-05)

The auth reaper (`auth/service.rs::reap_expired`) drops every Phase 1 SID past `SESSION_TTL` and every Phase 2 ticket past `TICKET_TTL` that no login consumed. Each drop is one row at `info!`; the DEBUG count summary stays.

| `reason` | Level | Meaning | Fields |
|---|---|---|---|
| `ticket_unconsumed` | `info!` | A Phase 2 ticket outlived `TICKET_TTL` before BaseApp consumed it. | `account_id`, `account_name`, `issued_ip`, `age_ms`, `ticket_prefix` |
| `sid_unconsumed` | `info!` | A Phase 1 SID outlived `SESSION_TTL` before the Phase 2 selection consumed it. The prefix is `sid_prefix`, not `ticket_prefix`. | `account_id`, `account_name`, `issued_ip`, `age_ms`, `sid_prefix` |

## Cross-space cast refusal (#906)

`useAbility` resolves its target id with `SpaceManager::get_entity`, which searches every space. A player's cast at a target that is not in the caster's space is refused in `use_ability/fire_los.rs` (at launch, which is also the fire for a zero-warmup cast) with one row on target `abilities` at `debug!`: `event = "cast_refused"`, `reason = "target_other_space"`, `entity_id`, `account_id`, `player_id`, `ability_id`, `target_id`, `caster_space_id`, `target_space_id`, `error_code`. DEBUG, because only a forged or stale packet names such a target, and a WARN would let it flood the log. The refusal is not silent: the caster gets `onErrorCode(0, ability_id, 0)`. If that cannot be queued, a WARN `cast_refused_send_failed` with the same identity fields says so. The guard is `a_target_in_another_space_is_refused_at_launch` in `use_ability/tests/target_validity.rs`.

## Abandoned reliable resends (#842)

Every reliable packet the base sends resends until it is acked, except
the two login handshake packets: the reply (seq 1) and the time-sync
(seq 2) are capped at `HANDSHAKE_RETRANSMIT_CAP` (6) resends, because
some clients never ack them. When a capped packet expires again at its
cap, the channel drops it from the TX window and
`collect_pending_retransmits` (`base-session` `base/helpers`) logs one
`warn!` for it, never repeated:

| `event` | `reason` | Fields |
|---|---|---|
| `reliable_resend_abandoned` | `retransmit_cap_reached` | `addr`, `account_id`, `account_name`, `seq`, `retransmit_count` |

A row with `seq = 1` means the client never acked the login reply
through seven sends. If the login also stalled, look for
`login_retry_on_channel` rows from the same `addr`. A row with `seq = 2`
on a session that played normally is a client that ignores the
time-sync ACK, not a fault. `login/tests/handshake_retransmit.rs` pins the
cap, the fields and the one-row-per-packet rule.

## Pet command seams (PT-04)

The owner's pet commands (cell methods 88-90, `cell_methods/player/pet/`) carry a client-supplied pet id. The ownership guard (CAT-C-11 / #462) resolves it through `SpaceManager::owned_pet`, which logs every mismatch once on target `pets.command` at `debug!` (`event = "ownership_rejected"`, `reason`, the caller as `caller_id` plus its `account_id` / `player_id`). DEBUG, because a client can name any id at will. The handler adds no second row, but the refusal is never silent: the caller also gets `onErrorCode`.

| `reason` | Meaning | `onErrorCode` |
|---|---|---|
| `not_owner` | The id is another player's pet. `owner_id` names the real owner | 236 `IsNotPetOwner` |
| `not_a_pet` | The id is an NPC, a player, or nothing | 236 |
| `pet_gone` | The registry still lists the pet, but its entity is gone (the teardown sweep has not run) | 190 `DoesNotHavePet` |
| `owner_identity_mismatch` | The caller holds the owner's entity id but is not the player who summoned the pet: the id was reused before the sweep (#870) | 236 |

Refusals after the guard use the same target. Two stay at WARN because an operator should see them: `ability_not_in_list` for an ability the server has a definition for (a stale bar or a seed bug), and `cast_refused` (a cast every pre-check passed but `handle_use_ability` still refused). Everything else logs at DEBUG. That covers ordinary play (a cooldown, a friendly or out-of-range target, a wall in the way, a slot 4 or 5 from the small pet bar) and values only a forged packet sends (an ability id with no definition, a target in another space, a bad toggle value). The split follows `useAbility`'s not-known path, which logs undefined ids at DEBUG so a client cannot flood the WARN index. Each refusal also sends the owner an `onErrorCode` paired with a `CHAN_FEEDBACK` chat line (`pets::order_feedback_text`: the shipped client has no Lua consumer for `onErrorCode`, AT-E1), or re-sends the pet bar or stance. The target rule is the pet AI's (`npc_ai::pet::fight_refusal`), so a refused target logs `target_not_combatant` (a player, pet or SGWBeing) or `target_not_hostile` (fails `combat::player_may_attack`). The full list is in [observability.md](observability.md) (`pets.command`).

`malformed_args` is a WARN and is not throttled. A flood of short packets writes one row per packet; a Pattern D throttle keyed by `(player_id, reason)` is the follow-up if that shows up in practice.

Every `pets.command` row the handlers write carries `owner_id` (the caller's entity id) and the owner's `account_id` / `player_id` from `SpaceManager::player_identity`. `player/pet/tests/telemetry.rs` pins each `reason`, its level and those identity fields in one table-driven `LogCapture` test, and the guard's `ownership_rejected` rows in a second one.

The guards are in `cell_methods/player/pet/tests/guard.rs`. They cover another player's pet, an NPC id, a nonexistent id, a negative id, a stale registry entry and a reused owner entity id, for each command, and they fail when the `owned_pet` call is removed, weakened to "is a pet", or narrowed to the registry map without the per-pet summoner check (worknote `docs/analysis/pets/worknotes/pt-04.md`).

## Bank move and grant refusals (BV-01)

Target `bank`, all WARN. Each refusal carries the player-activity pair
(`account_id`, `player_id`) plus `entity_id`, so "player X tried to move Y
at time T and it failed" is answerable from SigNoz alone.

Every ID on these rows, and on the BV-03, BV-07 and grant rows below,
carries its Rule 6 name when the server knows it: `account_name`,
`player_name`, `entity_name` (the player's character), `item_name`,
`org_name`, and `container_name` under each container key's prefix
(`target_container_name`: `MAIN`, `BANK`, ...). The base names players,
accounts and organizations from `cimmeria_entity::known_names`, filled at
login, `playCharacter` and the organization row reads, so a helper deep in
a transaction can name them without the session. An instance `item_id`
whose type the line has not read yet, slot indexes, the banker and the
corpse (NPC entities the base cannot name) are marked `// nt:id-only`.
`type_id` became `item_type_id` on every base inventory row (NT-22).

| `event` (also the message prefix) | `reason` | Fields |
|---|---|---|
| `move_rejected` | `source_container_not_player_movable`, `target_container_not_player_movable` (the vault reasons are in the BV-03 section) | `account_id`, `player_id`, `entity_id`, `item_id`, `item_type_id`, `quantity`, `stack_size`, `source_container_id`, `source_slot_id`, `target_container_id`, `target_slot_id` |
| `move_resync_skipped` | `refused_item_not_owned` (the refused move named an item the player does not own: a forged packet), `lock_timeout` (the move lock or the item's row lock could not be taken; an unlocked resend could overtake a concurrent write, so the client keeps its optimistic position until the next update of that item), `resync_read_failed` | `account_id` (when it was read before the failure), `player_id`, `entity_id`, `item_id` |
| `move_rejected` (infrastructure) | `move_lock_begin_failed`, `move_lock_failed` (the move lock or the item's row lock), `refusal_context_query_failed`, `move_lock_release_failed` | `player_id`, `entity_id`, `item_id`; `account_id` only on `move_lock_release_failed`, the one failure after the account is read |
| `grant_rejected` | `grant_into_storage_container` | `account_id`, `player_id`, `entity_id`, `item_type_id`, `quantity`, `target_container_id` |
| `grant_rejected` (infrastructure) | `account_lookup_failed` | `player_id`, `entity_id`, `item_type_id`, `target_container_id` (no `account_id`: that is what failed to load) |

The item fields of `move_rejected` are read at refusal time under the
per-player move lock and the item's row lock, so they are the item's
committed position, and they are omitted (not zero) when the player does
not own the item. The `LogCapture` guards are in
`inventory/move_/allowlist_tests.rs`, `refusal_resync_tests.rs` and
`refusal_infra_tests.rs` (the infrastructure reasons, injected with an
unreachable pool or a lock held under a short `lock_timeout`), and
`inventory/grant/vault_guard_tests.rs`. `resync_read_failed` and
`move_lock_release_failed` have no guard: each needs the connection to
fail after both locks were taken on it, which nothing can inject.

## Vault open refusals and send seams (BV-02)

Target `bank`, WARN, on the cell. Every row carries `account_id` and
`player_id` (omitted, not zeroed, when the cell does not know them) and
`entity_id`. Each refusal also sends the player a `CHAN_FEEDBACK` chat line,
because `onErrorCode` has no Lua consumer in the shipped client (AT-E1).

| `event` | `reason` | Fields |
|---|---|---|
| `vault_open_rejected` | `out_of_range` (a Banker click from beyond the interact distance, or from another space), `not_gm` (`.bank` from a player), `banker_missing` (the Banker vanished between the range gate and the arm) | `banker_id`, `distance` (absent when the Banker is in another space or gone) |
| `vault_open_send_failed` | `base_channel_closed` (the `onVaultOpen` send to the base failed: the session is open but the window never appeared) | `banker_id`, `error` |
| `bank_feedback_send_failed` | `base_channel_closed` (a refusal line could not be queued) | `error` |

A lookup miss on the player's own entity is `vault_open_rejected` with
`reason = player_entity_missing`, `entity_id` and `banker_id`, and no
`account_id` or `player_id`, which are read from the entity that is missing
(BV-02 logged it on the crate's own target; BV-03 moved it under `bank` so a
query on the target finds every open refusal). The `LogCapture`
guards are in `cell-interactions` `cell/interactions/bank/telemetry_tests.rs`
(one per reason and seam) and `cell-console` `console/tests/bv02_bank.rs`
(`not_gm`).

## Team and Command vault open refusals (BV-07)

Target `bank`, WARN; `not_in_org` is INFO (a normal refusal with a chat line, not a fault). `org_vault_open_rejected` carries `reason`, `org_id`
(when known), `org_type`, `scope`, `banker_id`, and on the base
`space_id` and `distance`. Each reason with a player to tell also sends a
`CHAN_FEEDBACK` line.

| Side | `reason` | Meaning |
|---|---|---|
| base | `not_in_org` | the player is in no Team or Command of that type |
| base | `not_a_member`, `no_such_org`, `wrong_org_type`, `player_missing` | the check under the organization lock failed |
| base | `player_unknown` | the cell sent no `player_id` |
| base | `open_query_failed` | a database error, logged at ERROR with it first |
| base | `cell_channel_closed` | the grant could not reach the cell; no window opens |
| cell | `banker_not_pinned`, `out_of_range`, `banker_missing` | the grant arrived after the player moved on |
| cell | `stale_entity`, `player_entity_missing` | the entity is another character, or gone; no line |

A refused Team or Command vault move is `org_move_rejected` (WARN,
`bank`), with the reasons listed in `docs/gameplay/inventory-system.md`
§ "Moving items in and out of a Team or Command vault", a line, and a
snap-back under the move's locks; `move_lock_begin_failed` and
`move_lock_failed` mean the snap-back was skipped. A committed move whose
vault rows could not be read back is `org_move_resync_failed
reason=vault_read_failed`. Guards: `base-methods`
`inventory/org_vault/tests/moves.rs`, one per reason.

A closed base channel on the cell's request is `vault_open_send_failed
reason=base_channel_closed` with the `scope`. The `LogCapture` guards are
`cell-interactions` `bank/org_open_tests.rs` and `bank/telemetry_tests.rs`,
and `base-methods` `inventory/org_vault/tests/open.rs`.

## Treasury transfer refusals (BV-08)

Target `bank`, WARN. `org_cash_rejected` carries `reason`, `account_id`,
`player_id`, `entity_id`, `org_id`, `direction`, `amount` and the balances
the refusal read (`player_cash_before` / `_after`, `org_cash_before` /
`_after`, equal because nothing moved). Every reason but `actor_mismatch`
sends a `CHAN_FEEDBACK` line; the table is in
`docs/gameplay/organization-system.md` § "The treasury". `zero_amount` is
logged on the cell, the rest on the base. `no_permission` adds `perm`
(`DepositCash` or `WithdrawCash`) and `permissions`; `query_failed` adds
`error`. The `LogCapture` guards, one per reason: `base-session`
`org_cash/tests/{refusals,transfers,race}.rs`, `base-world-entry`
`tests_dispatch_arms/org_arms.rs` (`db_unavailable`, `actor_mismatch` at
the arm), and `cell-org` `organization/tests/router.rs`
(`zero_amount`).

## Team vault expansion refusals (BV-09)

Target `bank`, WARN `expand_rejected` with `scope`, `trigger = gm_console`,
`offered_slots`, and the organization's fields once read (`org_id`,
`org_type`, `rank`, `vault_slots`, `price`, `org_cash`). Every reason sends
a line; the table is in `docs/gameplay/inventory-system.md` § "Expanding
the Team vault". The `LogCapture` guards: `base-methods`
`inventory/org_vault/tests/expand/{purchase,refusals}.rs` (one per base
reason but `price_missing`, `row_changed`, `wrong_org_type`, `no_such_org`
and `player_missing`, which need shared seed rows or a racing delete; the
module doc says why), `base-world-entry` `tests_dispatch_arms/bank_arm.rs`
(`db_unavailable` at the arm), and `cell-console`
`tests/bv09_orgvaultexpand.rs` (`not_gm`, `bad_args`).

## Vault moves, use and removal (BV-03)

Target `bank`. The cell attaches a vault verdict to every forwarded
inventory request (`VaultAccess`); the base logs what it did with it. Every
bank refusal also sends a `CHAN_FEEDBACK` line before the snap-back.

| `event` | Level | `reason` | Fields |
|---|---|---|---|
| `move_rejected` | WARN | the verdict's label: `no_vault_session`, `banker_out_of_range`, `banker_gone`, `banker_other_space`, `vault_session_other_space`, `player_missing`, `vault_scope_mismatch`; and `target_slot_beyond_bank_slots`, `mission_item_not_bankable`, `item_not_allowed_in_container`, `split_onto_occupied_slot` | the BV-01 fields, plus `vault_end` (`source` or `target`), `banker_id`, `distance`, `gm_override`, and `bank_slots` on the slot refusal |
| `move_accepted` | DEBUG | none (success) | `account_id`, `player_id`, `entity_id`, `item_id`, `item_type_id`, `quantity`, `kind`, source and target container and slot, `source_stack_before`/`after`, `target_stack_before`/`after`, `bank_slots`, `banker_id`, `distance`, `gm_override` |
| `use_rejected` | WARN | `container_not_accessible` (a use or removal of an item in buyback, the org vaults, or the personal vault without an open verdict) | `account_id`, `player_id`, `entity_id`, `item_id`, `container`, `op` (`use` or `remove`), `vault_reason`, `banker_id` |
| `use_rejected` (infrastructure) | WARN | `account_lookup_failed` | `player_id`, `entity_id`, `item_id` (no `account_id`: that is what failed to load) |
| `bank_feedback_send_failed` | WARN | `no_client_address` (a refusal line had no session address to go to) | `player_id`, `entity_id`, `item_id` |

The `LogCapture` guards are in `inventory/move_/vault_move_tests.rs`,
`vault_move_shape_tests.rs`, `vault_refusal_tests.rs` and
`allowlist_tests.rs` (every `move_rejected` reason the base produces, and
`move_accepted`), and `inventory/core/access_tests.rs` (`use_rejected`, its
infrastructure reason with an unreachable pool, and `no_client_address`).
The verdict labels the base passes through are each pinned where they are
made, in `cell-interactions` `bank/tests.rs`
(`vault_access_maps_every_verdict`); `vault_scope_mismatch` in the `wire` and
`container_policy` unit tests.

## Grant and loot hand-back seams

Target `cimmeria_base_methods::base::world_entry::methods::inventory::ammo` (module path). A loot pickup takes the item off the corpse before the
base writes it to the looter's inventory, so every way the grant can fail
is a seam: the item goes back on the corpse, or its loss is logged.

| `event` (also the message prefix) | Level | `reason` | Fields |
|---|---|---|---|
| `grant_refused` | INFO | `container_full`, `database_error`, `not_grantable_container` (the grant resolved to buyback, 16) | `account_id`, `player_id`, `entity_id`, `item_type_id`, `quantity`, `container_id` |
| `grant_outcome_unknown` | WARN | `commit_outcome_unknown` | as `grant_refused` |
| `lookup_failed` | WARN | (`phase = placement`) | `player_id`, `entity_id`, `item_type_id`, `requested_container_id`, `error` |
| `loot_restored` | INFO | the refusal: `storage_only`, `container_full`, `no_database`, `database_error` | `account_id`, `player_id`, `entity_id`, `corpse_id`, `index`, `item_id` + `item_name` (the item type; `type_id` before NT-21), `qty`, `container_id`, `reflagged` |
| `loot_restore_failed` | WARN | `corpse_gone`, `corpse_changed`, `index_taken` (cell); `cell_channel_closed` (base) | as `loot_restored`, plus `refusal`; the base row's item key is `item_type_id` |
| `loot_restore_skipped` | WARN | `commit_outcome_unknown` | `account_id`, `player_id`, `entity_id`, `corpse_id`, `index`, `item_type_id`, `qty` |
| `loot_grant_send_failed` | WARN | `restored`, or the restore miss | `player_id`, `entity_id`, `corpse_id`, `index`, `item_id` + `item_name` (`type_id` before NT-21), `qty`, `restored` |
| `feedback_send_failed` | WARN | `send_error` | `account_id`, `player_id`, `entity_id` |

Only a refusal raised before the commit is handed back. A `COMMIT` that
failed with a server error rolled back and is handed back too; one that
failed without an answer (I/O, a closed pool) may have landed, so the item
stays off the corpse (`loot_restore_skipped`) rather than risk a second
copy. The `LogCapture` guards are in `inventory/grant/fall_through_tests.rs`,
`inventory/grant/loot_refusal_tests.rs`, `vendor/purchase/tests.rs` and the
cell's `interactions/loot/restore_tests.rs`. `grant_outcome_unknown`,
`loot_restore_skipped`, `lookup_failed` and `feedback_send_failed` have no
`LogCapture` guard: each needs a connection or channel to fail at one
exact step, which nothing can inject; the commit classification itself is
unit-tested (`persist::tests`).

## Silent loot drops (TG-ITM-09)

Target `interactions`. The cell takes a loot item off a corpse before it hands
it to the base, so three losses on the cell side were silent: the corpse gone
after its item left the list, a cash grant that never reached the base, and an
`onLootDisplay` send that failed. Each is a WARN now. `loot_item_lost` is
defensive: the corpse was found a moment earlier with no await between, so it
is not expected to fire. A container that vanished before its roll is a
`loot.container_refused` INFO row with `reason = container_gone` (the content
executor, `open_loot`). That row is also defensive and logs only; it is
unreachable on a press because the range check before it already refuses a
missing container with the out-of-range feedback line.

| `event` (also the message prefix) | Level | `reason` | Fields |
|---|---|---|---|
| `loot_item_lost` | WARN | `entity_missing` | `account_id`, `player_id`, `entity_id`, `target_eid`, `index`, `item_id` + `item_name`, `quantity` |
| `loot_cash_lost` | WARN | `base_channel_closed` | `account_id`, `player_id`, `entity_id`, `target_eid`, `index`, `amount` |
| `loot_display_lost` | WARN | `base_channel_closed` | `entity_id`, `entity_name`, `npc_entity_id`, `npc_entity_name` |

The guard for the cash row is `loot/tests.rs`, `loot_cash_send_failure_warns`.

## Loot roll outcome (TG-ITM-02)

Target `abilities`, in `cell/abilities/loot_drop.rs` (`generate_loot_on_death`). A
silent return on the on-death roll used to hide why an NPC dropped nothing. The
no-table case is the normal path, so it is DEBUG. Every roll ends with a DEBUG
`loot_rolled` row (`entries`, `dropped`, `loot_table_id` + `loot_table_name`); a
zero `dropped` is a real result, not a miss. The two misses are WARN.

| `event` (also the message prefix) | Level | `reason` | Fields |
|---|---|---|---|
| `loot_skipped` | DEBUG | `no_loot_table` | `target_eid` |
| `loot_table_empty` | WARN | `table_has_no_rows` | `target_eid`, `loot_table_id`, `loot_table_name` |
| `loot_skipped` | WARN | `entity_missing` | `target_eid`, `loot_table_id` |

The guards are `abilities/loot_drop.rs`, `unknown_loot_table_warns_table_has_no_rows`
and `probability_zero_logs_loot_rolled_with_no_drops`.

## Native consumable seams (decision 28)

A heal or buff item used from the bags ([consumables.md](../gameplay/consumables.md)). The cell rows use the module's own target (`cimmeria_cell_content::cell::content::consumable_use`), the base rows `cimmeria_base_methods::...::consume_for_use`, the stat-buff rows `abilities`. Every row carries `entity_id`, `account_id` and `player_id`, each with its name; the cell's use rows also `item_type_id` + `item_name` (`type_id` before NT-21) and, when known, `instance_id` and `ability_id` + `ability_name`; the base rows carry `item_type_id` + `item_name` (NT-22).

| `event` | Level | `reason` | Extra fields |
|---|---|---|---|
| `consumable_refused` | INFO | `already_at_max`, `dead` | `stat_id`, `stat_cur`, `stat_max` (at max). The player also gets `onErrorCode` and a chat line |
| `consumable_refused` | WARN | `consumable_not_implemented` | `item_id` (the instance), `cause` (why the ability is not native). A bag consumable (`{1,17}`) with no chain whose effect is not implemented; the player gets the chat line only. Mission items and the 597 filler never log it |
| `consumable_skipped` | DEBUG | `placeholder_ability` (the 597 filler), `effect_not_native`, `no_ability_def`, `no_effects` | chains decide the use |
| `consumable_skipped` | INFO | `chain_owns_item` | an `item_use` chain owns the item |
| `consumable_skipped` | WARN | `no_instance_id` | an `ItemUsed` without an instance; nothing consumed |
| `consumable_consume_send_failed` | ERROR | `cell_to_base_closed` | `error` |
| `consumable_feedback_send_failed` | WARN | `cell_to_base_closed` | `method_index`: the refusal could not be shown |
| `consumable_consume_refused` (base) | INFO | `not_removed` | `remove_instance` logged the cause (row gone, another type, inaccessible container) |
| `consumable_apply_send_failed` (base) | ERROR | `cell_channel_closed` | a consumed unit whose effect is lost |
| `consumable_apply_skipped` | WARN | `entity_gone`, `no_native_plan`, `dead_at_apply` | a consumed unit whose effect was not applied |
| `stat_buff_skipped` | WARN | `no_stat_nvps`, `no_duration`, `target_missing`, `stat_missing` | `effect_id`, `stat_id`: a seed defect |

The success rows are `consumable_used` (INFO, before and after HEALTH and FOCUS), `consumable_consumed` (base, DEBUG), and `stat_buff_applied` / `stat_buff_removed` (INFO, `reason` = `expired`, `replaced`, `removed` or `died`, with `stat_before` / `stat_after`; since ability mechanics AB-04 also `toggled_off`, `removed_by_moniker`, `damage`, `revive`, `bandolier_swap` and `cleansed`, and an `effect_bar_overflow` INFO row when one side of the client's effect bar passes ten icons). `LogCapture` guards: `the_refusal_logs_reason_already_at_max`, `the_not_implemented_refusal_logs_its_reason` and `a_user_who_died_before_the_consume_landed_is_not_healed` in `cell/content/consumable_use_tests.rs`, and the `no_stat_nvps`, `no_duration` and `replaced` rows in `cell-world`'s `effects/stat_buff/tests.rs`.

## Disconnect-teardown `DisconnectEntity` seam (issue #999)

`destroy_client_entities` (`crates/base-session/src/base/helpers/session_teardown.rs`) used
to return the player's entity id to `EntityManager`'s free list *before*
telling the cell to tear the mirrored cell entity down, over a bare
`let _ = tx.try_send(BaseToCellMsg::DisconnectEntity { .. })`. A full or
closed Base→Cell channel dropped the notice silently, and — independent of
channel capacity — a concurrent login could recycle the freed id via
`EntityManager::allocate_id`'s FIFO free list before the cell had even seen
the disconnect, so the old session's `DisconnectEntity` landed on and
destroyed the *new* player's cell entity.

`BaseToCellMsg::DisconnectEntity` now carries a `reply_tx: oneshot::Sender<()>`
that the cell fires once `handle_disconnect_entity` runs to completion (same
shape as `CreateEntity`'s existing `reply_tx`). `destroy_client_entities`
spawns a task that sends the message and awaits that reply before returning
the id to the free list -- it does **not** await inline. The function is
called from the base's single UDP receive loop (`client_disconnect`,
`duplicate_login`) and the per-session tick-sync loop
(`inactivity_timeout`), so waiting on a cell round trip there would pause
packet intake for every connected player whenever the cell is busy or the
shared Base→Cell channel is backpressured. Either failure WARNs (no
`target:` override) with `entity_id`, `entity_name`, `account_id`,
`account_name` and `disconnect_reason`:

| Level | Message | Meaning |
|---|---|---|
| WARN | `destroy_client_entities: DisconnectEntity send failed` | The Base→Cell channel send itself failed (closed or, in practice, a receiver that has shut down) |
| WARN | `destroy_client_entities: cell dropped the DisconnectEntity reply without confirming teardown` | The send succeeded but the oneshot reply was dropped without firing (the cell task ended mid-handler) |

In both cases the id is **withheld from the free list permanently** rather
than freed on a best-effort basis: an entity id is an `i32` counter with
effectively unbounded headroom, so leaking one costs nothing, while reusing
one whose teardown was never confirmed can hand a live cell entity's identity
to a brand-new session. A caller that never returns the id to a free list in
the first place (`gate_travel::abandon_unspaced_session`, the `SGWPlayer`
`logOff` arm in `base/dispatch/session.rs` — neither holds an
`EntityManager` handle) constructs the `reply_tx` and drops the receiver
immediately; the cell's `let _ = reply_tx.send(())` is a defensible silent
send in that case; nobody is waiting.

The `LogCapture` guards are
`base-session` `base/helpers/disconnect_teardown.rs`:
`disconnect_entity_send_failure_warns_and_withholds_the_id` (the WARN and the
withheld id) and `player_entity_id_is_withheld_from_reuse_until_the_cell_confirms_teardown`
(the concurrency guard — drives `destroy_client_entities` on its own task,
intercepts the `DisconnectEntity` before replying, and proves a concurrent
`EntityManager::create_entity` call does not receive the id under teardown).

## Logout position-save seam (TG-DB-03)

On `DisconnectEntity`, the cell's `persist_last_position` (`crates/cell/src/cell/service/base_messages/lifecycle.rs`) hands a player's live position to the base as `PersistPosition`. A cell-side skip and a base-side write that never ran look the same in the database, so each outcome logs on its own. NPCs stay silent: they have no `sgw_player` row to update.

| Level | Message | Meaning |
|---|---|---|
| WARN | `DisconnectEntity: entity not found — last position not persisted` (`reason = "entity_missing"`, `entity_id`) | The entity id is no longer in the cell's space manager when the teardown runs, so there is no position to read |
| WARN | `DisconnectEntity: player has no player_id — last position not persisted` (`reason = "player_id_missing"`, the identity fields) | A player entity that never received its `player_id` (a session that dropped before character select). The position cannot be stored, and the next login resumes at the previous stored position |
| DEBUG | `DisconnectEntity: last position queued for persistence` (`event = "persist_position_queued"`, the identity fields, `world`, `x`, `y`, `z`) | The `PersistPosition` was queued on the Cell→Base channel. This is the normal path, so it is DEBUG |

The identity fields are `account_id`, `account_name`, `player_id` and `player_name` (Rule 5), with `entity_id` + `entity_name` (Rule 6). The `player_id_missing` row omits `player_id` when it is `None`; it is never sent as `"None"`. A failed send keeps its existing WARN (`PersistPosition send failed`, `error = %e`). Pinned by `persist_position_skip_and_queue_rows` in the same file.

## NPC-vs-NPC target refusals and NPC-only kills (#1009)

Two seams, both carrying both entities' ids and factions so a standoff can be debugged from SigNoz alone:

- **A hostile NPC the Idle scan passed over.** `npc_ai.aggro_scan` at `debug!`, `event = "npc_candidate_rejected"`, Pattern D: at most one row per `(npc, target, reason)` per 10 s, with `suppressed = N`. Fields: `npc_id`, `tag`, `npc_faction`, `target_id`, `target_tag`, `target_faction`, `target_ai_state`, `reason` (`dead`, `target_evading`, `target_unavailable`, `out_of_vertical_band`, `out_of_radius`, `no_los`), `npc_to_target`, `dy`, `aggro_radius`. DEBUG because it is the normal state of a standoff whose sides stand just out of range. Only HOSTILE pairs are candidates: a same-faction neighbour is not a refusal and writes nothing, or every guard post would log a row per neighbour per tick. Written by `detectors::aggro_scan::report_npc_rejects` (`cimmeria-cell-world`). Guard: `service::tests::npc_ai::npc_vs_npc::a_hostile_npc_out_of_radius_is_refused_with_a_row` pins the level, the reason and both factions, and `friendly_rows_never_engage_and_log_nothing` pins the silence for non-hostile pairs.
- **An NPC-only kill.** `loot.drop` at `info!`, `event = "skipped"`, `reason = "npc_only_kill"`: `target_eid`, `target_tag`, `target_faction`, `loot_table_id`, `attacker_id`, `attacker_tag`, `attacker_faction`. INFO like the death itself (low frequency, and it explains a corpse with no loot cursor). Guard: `abilities::death::npc_only_kill_tests::an_npc_only_kill_says_why_nothing_dropped`.

## Combat and effects key changes (NT-20)

- `threat` `enter_combat` / `exit_combat` logged the player's **entity** id as `player_id`. It is now `entity_id` (with `entity_name`), and `player_id` / `account_id` carry the character's and account's ids per Rule 5.
- The loot roll rows (`loot_generated`, `loot_entry_bad_quantity`) logged the item type as `design_id = ?Some(..)`. They now log `item_type_id` (a number; `item_id` is for instances) with `item_name`, and keep `design_id`, as a number, for the cell/base loot join.

A deferred effect row (a pulse, an expiry, a removal) names its invoker from the snapshot the effect took when it landed (`SpaceManager::caster_label`, `invoker_identity` and `invoker_name` on `TimedEffect` and `ActiveEffectInstance`; the name is an NPC's too, so a mob's DoT and debuff rows name it after it died), never from whoever holds the invoker's entity id now: the id may have been reused. A pet's `owner_name` comes from the summon-time identity for the same reason (#889).

## Bandolier ammo flush (TG-ITM-11)

`crates/cell-combat/src/cell/cell_methods/inventory/bandolier/active_slot.rs` sends one `BandolierAmmoUpdate` per dirty bandolier slot. It is called from world transitions, respawn, ring transport and logout (`flush_dirty_bandolier_ammo_at_logout`, from `lifecycle.rs`).

| Level | Row | When |
|---|---|---|
| WARN | `event = "bandolier_slot_dropped"`, `reason = "no_item"`, identity, `slot_id` | A dirty slot has no item any more (swapped out first): its ammo marker is dropped, nothing is persisted |
| WARN | `BandolierAmmoUpdate send failed; leaving slot dirty for retry`, `error`, item pair, `current_ammo`, `account_id`, `account_name`, `unsent`; on the logout path also `reason = "ammo_lost_at_logout"` | The base channel refused the update. Elsewhere the next flush retries; at logout the entity is destroyed next, so that ammo is lost |
| DEBUG | module-path target, `event = "bandolier_flush"`, identity, `sent`, `dropped`, `unsent`, `at_logout` | Once per flush with a non-empty dirty set |

Guards: `active_slot_flush_tests::bandolier_flush_reports_dropped_and_unsent` and `bandolier_flush_at_logout_warns_ammo_lost`.

## Character delete cascade (TG-SOC-02)

Target `org`, `character.delete_cascade`, emitted by `delete_character` after its commit: WARN when held cash, mail attachments, listings or mail cash were lost (the player can feel it), else DEBUG. Fields: `player_id`, `player_name`, `account_id`, `account_name`, and the counts `auctions_destroyed` (listings the character sold), `held_cash_destroyed` and `bids_held_lost` (open bids the character stood on), `mail_destroyed`, `mail_attachments_destroyed` (escrowed items), `cod_mails` (unpaid COD mail), `mail_cash_destroyed` (cash on non-COD mail) and `bid_history_rows` (`sgw_auction_bid` rows the character placed). Restorable detail, so an operator can restore by hand: `auction_sequence_ids`, `auction_item_ids`, `held_bid_auction_ids` with `held_bid_amounts` (same order), `mail_ids` and `mail_attachment_item_ids`, each comma-joined and capped at 50 entries, with `truncated = true` when any list was capped. The other cascades (inventory, missions, abilities, cooldowns, contacts, expertise) are not itemised. The counts are read inside the delete transaction, at READ COMMITTED before the DELETE, before the cascade and the Black Market trigger run; they can differ slightly from what the cascade removes when mail expires concurrently. A failed count is logged at WARN as `character.delete_cascade_count_failed` and the delete goes on without the counts. This row is the only record of what a delete destroys (D-TG9). Guard: `base-session` `organization/persistence/tests/delete_cascade.rs`, `live_db_character_delete_logs_cascade_counts`, `live_db_character_delete_with_nothing_logs_debug`, `live_db_character_delete_seller_with_bidder_refunds_bidder`.

## Outbox replays (TG-ITM-03)

`crates/base-session/src/base/outbox/mod.rs` holds base→cell events that must not be lost (for example `ItemUsed`) until the cell takes them. Every WARN on the outbox (dispatch failed, poison row, mark-delivered failed, send failed) carries `outbox_id`, `entity_id` and `event_type`, so a stuck row names whose event it is. A successful replay from `drain_undelivered` writes INFO `event = "outbox_replayed"` with `outbox_id`, `entity_id`, `event_type` and `attempts`. A replayed `ItemUsed` re-runs its chain, so this row is how a possible double consume shows up. The entity id is a runtime id with no stored name (`nt:id-only`). Guard: `outbox::tests::live_db::live_db_outbox_replay_logs_event_type`.

## Bandolier ammo writeback seam (TG-ITM-06)

Target `cimmeria_base_methods::base::world_entry::methods::inventory::ammo` (module path). The bandolier ammo writeback (`update_bandolier_ammo`, `base-methods` `inventory/ammo.rs`) is a write guard keyed on the slot's instance id. A zero-row result means the slot is empty or its item was swapped, so the ammo the cell computed for that slot is dropped. That is a loss the player can feel, so it is a WARN, not a DEBUG.

| `event` | Level | `reason` | Fields |
|---|---|---|---|
| `ammo_writeback_stale` | WARN | `slot_empty_or_instance_swapped` | `player_id`, `player_name`, `rows_affected` (0), `expected` (1), `slot_id`, `expected_instance_id`, `current_ammo`, `cur_ammo_type` |

Guard: `live_db_update_no_op_when_slot_holds_different_type` in `inventory/ammo.rs` pins the level, the event, both counts and the reason.

## Player-load degraded fallbacks (TG-DB-07)

Every fallback in the player-load loaders logs `event = "player_load_degraded"` with a stable `reason` and `error` (`error = %e`) at `error!`, except `no_db_pool` (offline mode, expected), which logs at `debug!`. The message states the consequence. Identity fields are the ones in scope: `account_id` / `account_name` where the loader has the account (`query_player_load_data`), `player_id` / `player_name` everywhere.

| `reason` | Site | Fields |
|---|---|---|
| `player_row_missing` | `player_load/core/player_data.rs`, no `sgw_player` row for the account and player | `player_id`, `player_name`, `account_id`, `account_name` |
| `no_db_pool` | `player_data.rs`, no database pool configured (`debug!`) | the above |
| `player_query_failed` | `player_data.rs`, the base row read | the above, plus `error` |
| `equipment_visuals_query_failed` | `player_data.rs`, the equipment-slot visuals | the above, plus `error` |
| `weapon_visual_query_failed` | `player_data.rs`, the active bandolier weapon visual | the above, plus `error` |
| `inventory_query_failed` | `player_load/core/inventory_items.rs` | `player_id`, `player_name`, `error` |
| `bandolier_query_failed` | `player_load/meta.rs`, `query_bandolier_items` | `player_id`, `player_name`, `error` |
| `missions_query_failed` | `missions/mod.rs`, `query_saved_missions` (read-only callers); at world entry `missions/state_lock.rs`, after the retries, with `attempts` (TG-DB-12) | `player_id`, `player_name`, `error` |

Only `missions_query_failed` says a re-accept will overwrite saved progress, the #411-class data loss; at world entry it now locks the missions instead (see TG-DB-12 below). Guard: `player_load/core/player_data.rs` `degraded_tests::player_load_fallbacks_log_degraded_reason` pins the level, `event` and `reason` for the three reasons reachable with the database down. `player_row_missing` is pinned by the live-DB test `live_db_query_player_load_data_account_mismatch_returns_default` (`player_load/core/mod.rs`). The equipment and weapon visual reasons need fault injection and are untested. `no_db_pool` and `bandolier_query_failed` have no guard.

## Appearance refresh outcomes (TG-ITM-01, TG-ITM-14)

`refresh_player_appearance` (`base-methods/.../inventory/appearance.rs`) says why it gave up. When a DB pool exists and the load returns a different player (the loader's default "naked human male" payload), the refresh retries the load once after 200 ms (D-TG11), but only when the first attempt failed in under 1 s, and the retry itself is cut off after 2 s. The bandolier and equip callers await the refresh on the base's single cell-to-base loop, so a hung database must not hold every player's traffic for a second 30 s acquire timeout: a slow first failure aborts at once. If the load is not retried, or the retry fails or times out, the refresh aborts: nothing is cached in `cached_appearance_args` and nothing is sent to the player or the witnesses, so everyone keeps the last good appearance, and it logs `appearance_refresh_aborted` at WARN. The load error itself is on the loader's ERROR `player_load_degraded` row, one per attempt. With `db_pool = None` (offline mode) the default payload is the only appearance there is, so the refresh still sends it and logs `appearance_refresh_degraded` at DEBUG, because the loader already logged `no_db_pool` at DEBUG. A skip is WARN, except when the witness's session ended within the departed-witness window: that is a normal race, so DEBUG.

TG-ITM-14 retired the live-pool ERROR `appearance_refresh_degraded` row: a failed load with a pool now logs `appearance_refresh_aborted` (WARN) and no `appearance_refreshed` row.

Known gaps, not caught by the abort:

- **Partial loads.** Only a failed base-row load comes back as the default payload. When the equipment-visuals or weapon-visual sub-query in `player_load/core/player_data.rs` fails, the loader logs `player_load_degraded` (`equipment_visuals_query_failed` or `weapon_visual_query_failed`) and returns the real `player_id` with those visuals stripped. The refresh cannot tell that from a good load, so the stripped appearance is still cached and sent.
- **Holster drift.** `RefreshAppearance` (`base-world-entry/.../cell_dispatch/bandolier.rs`) sets the `weapon_holstered` mirror before it calls the refresh. After an abort the mirror can disagree with the holster state the clients show until the next successful refresh.
- **The first attempt is not bounded.** Only the retry is capped; a first load against a hung pool still holds the cell-to-base loop for up to the 30 s acquire timeout.

| Event | Level | `reason` | Fields |
|---|---|---|---|
| `appearance_refresh_aborted` | WARN | `cause = "player_load_failed"` (a field) | `attempts` (1 or 2), `elapsed_ms`, `retry` (`skipped_slow_failure`, `failed`, `timed_out`), `entity_id`, `entity_name`, `account_id`, `account_name`, `player_id`, `player_name` |
| `appearance_refresh_degraded` | DEBUG (offline mode only) | `cause = "player_load_failed"` (a field) | `entity_id`, `account_id`, `account_name`, `player_id`, `player_name` |
| `appearance_refresh_skipped` | WARN | `entity_to_addr_miss`, `client_state_missing`, `entity_missing` | `entity_id`, `entity_name`, `account_id`, `account_name`, `player_id`, `player_name` |
| `appearance_refresh_skipped` | DEBUG | `witness_session_ended` | as above |
| `appearance_refreshed` | DEBUG | none; an offline refresh (default payload) is still logged with `degraded = true` | `entity_id`, `account_id`, `account_name`, `player_id`, `player_name`, `holstered`, `component_count`, `bodyset`, `degraded` |

Guards in `inventory/appearance_tests.rs`: `failed_load_does_not_cache_or_send_default_appearance` pins the abort against an unreachable pool (the previous cached args are kept, nothing goes to the client or the cell, the loader fails exactly twice, one WARN `appearance_refresh_aborted` with `attempts = 2` and `retry = "failed"`, no success row). Three paused-time tests drive `load_with_bounded_retry` with a fake loader: `bounded_retry_skips_the_retry_after_a_slow_failure` (one attempt, `skipped_slow_failure`), `bounded_retry_times_out_a_hung_retry` (`timed_out` within the 2 s cap) and `bounded_retry_retries_a_fast_failure_once`. `appearance_refresh_logs_degraded_and_skips` pins the offline DEBUG (no ERROR with `db_pool = None`), the `degraded = true` success row, the `client_state_missing` WARN and the DEBUG-after-departure (with no new WARN). The `entity_missing` skip is not pinned: it needs the mapping removed during the awaited load, which the test setup cannot do deterministically.

### Shutdown unsaved-state report (TG-DB-01)

When the cell's message loop is told to shut down (every colo deploy), it reports what it is about to lose before it breaks: `crates/cell/src/cell/service/shutdown_report.rs`, called from the `shutdown.notified()` arm of `message_loop.rs`.

| Level | Row | When |
|---|---|---|
| WARN | `event = "player_state_not_persisted"`, `reason = "server_shutdown"`, identity, `world`, `x`/`y`/`z`, `dirty_ammo_slots` | Once per in-world player the shutdown flush (below) did not save. Its position and any dirty bandolier ammo are lost |
| INFO | `event = "shutdown_unsaved_summary"`, `players_in_world`, `players_not_persisted`, `players_with_dirty_ammo` | Once per shutdown. The last two count only the players not saved |

NPCs log nothing.

### Shutdown flush (TG-DB-02)

Before that report, the cell saves every in-world player through the base (`crates/cell/src/cell/service/shutdown_flush.rs`, `cell_dispatch/shutdown_flush.rs`), in parallel, for up to 10 s (D-TG15). Stop order: [service-architecture.md](service-architecture.md#rust-server-stop-order).

| Level | Row | When |
|---|---|---|
| INFO | `event = "shutdown_flush_started"`, `players_in_world`, `deadline_ms` | Once per shutdown, before the request goes to the base |
| INFO | `event = "shutdown_flush_finished"`, `players_in_world`, `saved`, `missed`, `elapsed_ms` | Once per shutdown, after the base answers or the wait ends |
| WARN | `event = "shutdown_flush_failed"`, `reason` (`base_channel_closed`, `reply_dropped`, `deadline_reached`) | The base never answered: every player counts as missed and gets the WARN above |
| WARN | `event = "shutdown_flush_task_failed"`, `reason = "task_panicked"`, `error` | A player's save task panicked; that player counts as missed |
| DEBUG | `event = "shutdown_flush_deadline_reached"`, `abandoned` | The base hit the deadline and aborted the saves still running |
| DEBUG | `event = "shutdown_flush_reply_dropped"`, `reason = "cell_stopped_waiting"` | The cell stopped waiting before the base answered |
| WARN | `event = "bandolier_slot_dropped"`, `reason = "no_item"`, identity, `slot_id` | A dirty ammo slot holds no bandolier item when the flush builds its request: there is nothing to save, so the slot is left out and its dirty marker cleared. Same row as TG-ITM-11's logout flush |

Each save writes through `PersistPosition` and `BandolierAmmoUpdate`'s writers, so a failed write also logs that writer's own WARN (below) with its reason. A player missed for any reason gets exactly one `player_state_not_persisted`.

`player_state_not_persisted` is conservative: it can over-report. A save the base aborts at the deadline may already have committed its write, and a write that lands after the cell stopped waiting still counts as missed, so a player it names may in fact be saved. It never under-reports. While the cell waits for the base's answer it does not drain base-to-cell messages; anything the base sends the cell in that window is handled (or dropped) by the shutdown that follows.

### Sessions open at stop (TG-NET-10)

After the cell's flush, `BaseService::stop` (`crates/base/src/base/service.rs`) ends the session row of every session still holding a player entity. It only logs; nothing is torn down, and it adds no await to the stop.

| Level | Row | When |
|---|---|---|
| INFO | target `session.end`, `disconnect_reason = "server_shutdown"`, identity, `entity_id`, `entity_name`, `addr`, `session_secs` | Once per session with a player entity. Without it, a stop left those sessions with a `session.start` and no end |
| INFO | `sessions_open_at_stop` (every session in the map, account-only ones included), `sessions_ended` | Once per stop |

Guard: `service.rs` `tests::stop_ends_each_live_session`.

## Logout position persistence (TG-DB-04)

`PersistPosition` (`cell_dispatch/position.rs`) writes the player's last world and point when the session ends. Its rows name the player by Rule 5 (`account_id` and `account_name` from the `RETURNING account_id` of the UPDATE, `player_id` and `player_name`) and carry the position as numbers `x`, `y` and `z`. The character name falls back to the known-names cache when the session has already closed, so the disconnect row is not blank. A name that cannot be resolved is left off.

| Level | Message | Meaning |
|---|---|---|
| INFO | `PersistPosition: persisted` | The row was written (`account_id`, `account_name`, `player_id`, `player_name`, `world`, `x`, `y`, `z`) |
| WARN | `PersistPosition: no rows updated (player row missing?)` | Zero rows matched: `rows_affected = 0`, `expected = 1`, `reason = "player_row_missing"` (Pattern B counts) |
| WARN | `PersistPosition: DB write failed (next login will use the previous position)` | The UPDATE failed: `reason = "db_write_failed"`, `error = %e` |
| DEBUG | `PersistPosition: no database pool, position not stored` | No pool (test, repl or smoke mode): `reason = "no_db_pool"` |

The non-finite refusal keeps its WARN and `reason = "non_finite_position"`. Guards: `cell_dispatch::position::tests::live_db_logout_position_round_trips_with_world_id` (the account id and the cached player name on the INFO row) and `live_db_persist_no_row_is_silent_warn` (the two counts on the zero-row WARN).

## Deferred content actions dropped on teardown (TG-MIS-07)

A content chain's delayed actions (`content_actions.delay_ms > 0`) wait in `SpaceManager::pending_content_actions`. When the entity leaves before the delay elapses, `destroy_entity` or `disconnect_entity` drops the queue. A dropped `grant_item` or `advance_step` loses player progress, so a non-empty drop writes one WARN: `event = "deferred_actions_dropped"`, `reason` = `destroy_entity` or `disconnect`, Rule 5 identity (`account_id`, `account_name`, `player_id`, `player_name`), `entity_id` with `entity_name`, `dropped` (a count), `chain_ids` and `action_kinds` (via `player_journal::action_kind`). An empty queue writes nothing. Message: `deferred content actions dropped`. Written by `log_dropped_content_actions` in `cell/space_manager/entities.rs`. Guards: `destroy_entity_drops_pending_content_actions` and `disconnect_entity_drops_pending_content_actions` in `cell/space_manager/deferred_content_actions.rs` assert the WARN, `reason` and `dropped`.

## Dropped mission journal frames (TG-MIS-08)

Mission client frames (`onMissionUpdate`, `onStepUpdate`, `onObjectiveUpdate`) go from the cell to the base over a bounded `mpsc` channel. A closed channel means the client never sees the journal change. `send_mission_frame` in `cell/missions/mod.rs` (`cimmeria-cell-content`) makes that send visible: one WARN per refused frame, `event = "mission_frame_dropped"`, `reason = "base_channel_closed"`, `frame` (the method name), Rule 5 identity (`account_id`, `account_name`, `player_id`, `player_name`), `entity_id` with `entity_name`, `mission_id` with `mission_name`, `error`. Message: `Mission journal frame not queued: the base channel is closed`. Written from the accept, abandon, advance-step and objective-completion paths in `missions/lifecycle.rs` and `missions/progression.rs`. Guard: `accept_with_closed_base_channel_warns_frame_dropped` in `missions/lifecycle_tests.rs` asserts the WARN and `frame = onMissionUpdate`.

## Unreadable saved missions lock (TG-DB-12, D-TG18)

World entry no longer falls back to "no saved missions" (that let a re-accept overwrite completed progress, #411). `missions/state_lock.rs` in `cimmeria-base-methods` retries the read after 200, 400 and 800 ms, each attempt cut off after 2 s (about 9.4 s at worst). If every attempt fails, the base locks the player, sends `MissionStateUnknown` to the cell before `InitPlayerState`, and re-reads every 30 s until it succeeds. The cell (`cell/missions/state_lock.rs` in `cimmeria-cell-content`) refuses every accept, abandon, step advance, objective completion and completion, drops any content chain that changes a mission whole, and saves nothing. Each player-facing refusal also sends the feedback line "Mission data unavailable, try again shortly." The base refuses any `sgw_mission` write for a locked player as a backstop. The cell also holds mission changes from `CreateEntity` until `InitPlayerState` (`reason = "saved_missions_pending"`). Refusal rows and feedback lines are throttled to one per entity per 5 s; each admitted row carries `suppressed`, the refusals swallowed since the last one (Pattern D).

| Level | Row | When |
|---|---|---|
| WARN | `event = "saved_missions_read_retry"`, `reason = "query_failed"` or `"timeout"`, `player_id`, `player_name`, `attempt`/`attempts`, `wait_ms` (world entry), `error` | One world-entry read attempt failed or ran past 2 s and will be retried, or a 30 s background read failed |
| ERROR | `event = "player_load_degraded"`, `reason = "missions_query_failed"`, `last_failure` (`query_failed` or `timeout`), `player_id`, `player_name`, `attempts`, `error` | Every world-entry attempt failed; the missions are locked |
| DEBUG | `event = "mission_state_lock_skipped"`, `reason = "no_cell_channel"` | Every attempt failed but there is no cell channel (dev); nothing is locked |
| INFO | `event = "mission_state_locked"`, `reason = "saved_missions_unreadable"`, Rule 5 identity, `entity_id`, `entity_name` | The cell locked the tracker |
| WARN | `event = "mission_state_unknown"`, `reason = "saved_missions_unreadable"` or `"saved_missions_pending"`, `site`, Rule 5 identity, `entity_id`, `entity_name`, `mission_id`, `mission_name`, `suppressed`, and `chain_id`, `chain_name` when `site = "chain"` | A mission change was refused (at most one row per entity per 5 s). `site` is `chain`, `accept`, `abandon`, `advance_step`, `complete_objective`, `complete`, `gm_missionfail` or a persist site (`accept`, `complete`, `advance_step`, `complete_objective`) |
| WARN | the same `event` and `reason`, `site = "persist"`, `player_id`, `player_name`, `mission_id`, `mission_name`, `status` | The base backstop refused an `sgw_mission` write for a locked player |
| WARN | `event = "mission_state_unknown"`, `reason = "cell_channel_closed"` | `MissionStateUnknown` could not reach the cell; the base backstop still holds |
| INFO | `event = "saved_missions_read_retried"` | A world-entry read succeeded on a retry |
| INFO | `event = "saved_missions_read_recovered"`, `attempts`, `count`, `delivered` | The background read succeeded; the base unlocked and sent `SavedMissionsRecovered` |
| INFO | `event = "mission_state_recovered"`, Rule 5 identity, `count` | The cell restored the missions, resent the journal and unlocked ("Mission data restored." to the player) |
| INFO | `event = "player_loaded_replayed"`, `entity_id`, `entity_name`, `player_id`, `player_name`, `world`, `chains` | After recovery, the `player_loaded` mission chains the lock dropped are re-fired |
| DEBUG | `event = "player_loaded_replay_skipped"`, `reason = "nothing_deferred"` | Recovery found no dropped `player_loaded` chain to replay |
| DEBUG | `event = "mission_state_retry_stopped"`, `reason = "session_gone"` | The session ended while locked; the background read stopped |
| DEBUG | `event = "mission_state_recovery_ignored"`, `reason = "not_locked"` | A duplicate recovery; nothing changed |

Guards: the live-DB test `live_db_unreadable_missions_block_reaccept` (`crates/services/src/mission_state_lock_tests.rs`) makes the read fail, re-accepts a completed mission and asserts the refusal, the feedback line, both WARNs and the unchanged row. `missions::state_lock::tests` (base) pins the retry count, the final ERROR, the persist WARN and the recovery unlock; `cell::missions::state_lock_tests` pins the cell refusal, the whole-chain drop and the recovery unlock.

## Boot effect-script registration (TG-CMB-04)

The cell's boot check of effect `script_name`s (`cell/service/startup.rs`) names only real missing registrations. `EffectScripts::unregistered` (`cell/effects/registry.rs` in `cimmeria-cell-world`) skips a blank `script_name` and the `NATIVE_EFFECT_NAMES` entries: `Reload` (effect 658) runs through the reload pipeline. Those rows are logged once at INFO, not WARN. The shipped seed has no unregistered script left, so a normal boot writes no WARN.

| Level | Row | When |
|---|---|---|
| WARN | `event = "effect_script_unregistered"`, `reason = "no_registered_script"`, `count`, `scripts` | An effect row names a script no registered script answers (once per boot) |
| INFO | `event = "effect_script_native"`, `reason = "native_or_blank"`, `count`, `scripts` (script name to effect ids) | Effect rows name a blank or native script, which needs no registered script (once per boot) |

Guards: `unregistered_skips_blank_and_native` (`cell/effects/registry.rs` in `cimmeria-cell-world`) pins the skip; `every_seeded_script_name_is_registered` (`cell/effects/registry.rs` in `cimmeria-cell-effect-scripts`) pins an empty missing list on the seed.

## Instance population summary and unknown-world skips (TG-NPC-06)

`spawn_npcs_from_records` (`space_manager/npc_population.rs` in `cimmeria-cell-world`) used to skip a record whose `world_name` has no startup space without a word. It now WARNs once per world whose name is absent from spaces.xml (`space_mgr.worlds`), with the count of records it skipped. A record for a known instanced world (such as Castle_CellBlock) is skipped by design and does not WARN; those skips are counted in one DEBUG row per call. `spawn_instance_npcs_from_records` writes one INFO summary per instanced space, with `record_count` counting only that instance's world.

| Level | Row | When |
|---|---|---|
| WARN | target `spawner`, `event = "spawn_world_unknown"`, `world`, `records` | A DB spawn record names a world absent from spaces.xml; the records are skipped (once per world per boot) |
| DEBUG | target `spawner`, `event = "spawn_instanced_skipped"`, `records` | DB spawn records name a known instanced world, which spawns per instance; the records are skipped (once per call, only when nonzero) |
| INFO | target `spawner`, `event = "instance_populated"`, `world`, `space_id`, `record_count`, `spawned`, `failed` | Once per instanced space after its NPCs spawn |

Guards: `spawn_unknown_world_warns_once_per_world`, `spawn_instanced_world_skips_without_warn`, `spawn_instance_summary_row_counts_spawned_and_failed` and `spawn_instance_summary_row_counts_failed_spawn` (`spawner_tests/spawn_records.rs` in `cimmeria-cell-world`) pin the WARN, the instanced skip and the summary fields.

## UDP connection-reset throttle (TG-MER-10)

On Windows, a `send_to` to a closed port makes the next `recv_from` fail with WSAECONNRESET (10054). That error is per destination, not a socket failure, and the receive loop carries on. `log_connreset()` in `base/connect_loop/mod.rs` throttles it (Pattern D). The first reset writes at once. The resets inside the next 10 s are counted, and the next row carries them in `suppressed`. The throttle is process-wide, not keyed by entity or peer. Every reset, written or counted, bumps `udp_connreset_total`.

| Level | Row | When |
|---|---|---|
| DEBUG | message `UDP recv: WSAECONNRESET (10054) -- remote closed, continuing`, `reason = "icmp_port_unreachable"`, `suppressed` | A UDP recv returned WSAECONNRESET; at most one row per 10 s |

Guard: `connreset_burst_writes_one_row` in `base/connect_loop/mod.rs` (a burst of 50 resets writes one row; the next row after the window carries `suppressed = 49`).

## Post-commit move drops (TG-ITM-05)

Target `inventory`-side `move_/after_commit.rs` in `cimmeria-base-methods`. A move is committed before these side effects run, so a failure here cannot undo it. The cell notification used to be `let _ = cell_tx.send(...)`, and the equipment appearance lookup used `.ok().flatten()`, so both losses were silent. The notification drop is now a WARN. A failed appearance lookup is an ERROR, and the refresh is skipped. The DEBUG move row also carries the containers, the swapped occupant and `source_deleted`.

| Level | Row | When |
|---|---|---|
| WARN | `event = "move_cell_notify_failed"`, `reason = "cell_channel_closed"`, `entity_id`, `entity_name`, `player_id`, `player_name`, `item_id`, `item_name`, `error` | A committed move could not reach the cell's `InventoryItemMoveApplied`, so the cell's copy of the container is stale |
| ERROR | `event = "move_appearance_lookup_failed"`, `entity_id`, `entity_name`, `player_id`, `player_name`, `item_type_id`, `item_name`, `error` | The equipment appearance lookup failed; the appearance refresh is skipped |
| DEBUG | `Inventory move persisted`, plus `source_container_id`, `source_container_name`, `target_container_id`, `target_container_name`, `swapped_item_id` (when a swap), `source_deleted` | Each committed move |

Guard: `live_db_dropped_cell_receiver_warns_and_move_row_has_new_fields` in `move_/after_commit.rs` drops the cell receiver, asserts the WARN and its fields, and asserts the move row's new fields.

## Deferred-AoI cap drops (TG-AOI-01)

A witness that is pre-`onClientReady` or in a cinematic hold buffers its AoI traffic (`push_deferred` in `base-session/src/base/deferred_aoi.rs`). At the cap the message is dropped, and the drop names it. `kind` is `entered`, `left`, `method`, `witness_method` or `invisible`; an `entity_id` is absent for `method`, which names no entity, rather than a placeholder. The entered and left paths in `aoi_dispatch.rs` (`cell_dispatch`, `cimmeria-base-world-entry`) keep the `DeferOutcome`, so a buffer write that finds the session already gone is logged too.

| Level | Row | When |
|---|---|---|
| WARN | `event = "deferred_dropped"`, `reason = "buffer_full"`, `kind`, `entity_id`, `witness_name` (when set), `buffered` | The witness's buffer is at the cap; the message is dropped |
| DEBUG | `event = "deferred_dropped"`, `reason = "session_gone"`, `kind`, `entity_id` | An entered or left AoI message found no session to buffer it |

Guard: `push_deferred_drops_at_cap` (`base-session`) captures the WARN and asserts `event`, `entity_id` and `kind`.

## Base-to-cell send seam (TG-MER-05)

Every base send to the cell goes through `send_to_cell` (`crates/base/src/base/connect_loop/cell_send.rs`): the cell-method arms and the `EntityMove` relay.

| Level | Row | When |
|---|---|---|
| WARN | `event = "cell_send_failed"`, `reason = "cell_channel_closed"`, `error`, `addr`, identity, `msg_kind`, `method_index` + `method_name` | The cell receiver was dropped: the player's call is lost |
| WARN | `event = "cell_channel_backpressure"`, `waited_ms`, `queue_free`, `msg_kind`, `suppressed` | A send waited 50 ms or more on a full cell queue. Pattern D: one row per 5 s for the whole channel; `base_cell_channel_stalls_total` counts every stall |

Guards: `dropped_receiver_logs_cell_channel_closed`, `stalled_send_logs_backpressure_row`, `second_stall_in_window_is_suppressed` in `cell_send.rs`.

## Inbound bundle-walk drops (TG-MER-06)

Every client message the inbound bundle walk drops (`encrypted/mod.rs`, `account_arms.rs`, `cell_arms.rs` under `crates/base/src/base/connect_loop/`) goes through `bundle_drop::log_drop`. The row is `event = "inbound_message_dropped"` with `addr`, identity, `msg_id` + `msg_name`, `method_index` + `method_name` when the walk decoded one, `entity_type`, `payload_len` and `suppressed`. Pattern D: one row per 5 s per session address and reason. The `reason` set is closed (`DropReason`):

| Level | `reason` | When |
|---|---|---|
| WARN | `bundle_truncated` | A length prefix or fixed width runs past the bundle; carries `offset` and `body_len`. The rest of the bundle is lost |
| WARN | `unhandled_msg_id` | A system message id with no arm |
| WARN | `unhandled_account_method` | An Account base method with no handler at character select |
| WARN | `malformed_args` | A cell method payload shorter than its 4-byte entityId prefix |
| WARN | `subslot_missing_index` | A `0xBD` sub-slot cell method with no sub-index byte |
| DEBUG | `no_player_entity` | A movement update (`0x03`) before the session has a player entity |
| DEBUG | `before_world_entry` | A cell method before the session has a player entity |
| DEBUG | `map_loaded_pending` | A cell method other than `mapLoaded` while world entry waits for it. Only that message is dropped; the walk goes on |

`AUTHENTICATE received -- ignored` moved from DEBUG to TRACE: the client prepends one to every bundle.

Guards: `bundle_walk_drops_have_reasons`, `bundle_truncated_row_carries_offset_and_body_len`, `map_loaded_pending_drops_only_its_message` in `encrypted/bundle_drop_tests.rs`; `drop_burst_writes_one_row_per_window`, `drop_throttle_keys_are_independent` in `bundle_drop.rs`.

## NPC attack-not-fired throttle (TG-NPC-05)

An attack tick whose `handle_use_ability` call returns false (cooldown race, no ammo, out of range) used to WARN on every retry, about twice a second per NPC. `warn_attack_not_fired()` in `service/npc_ai/fight_warn.rs` in `cimmeria-cell-combat` throttles it (Pattern D, `admit_warn`, keyed by NPC). The first row in a 15 s window writes at once. The retries inside it are counted, and the next row carries them in `suppressed`. The retry itself is scheduled whether or not the row is written.

| Level | Row | When |
|---|---|---|
| WARN | target `npc_ai`, `event = "attack_not_fired"`, `reason = "handle_use_ability_returned_false"`, `npc_id` + `npc_name`, `template_id` + `template_name`, `world`, `space_id`, `target` + `target_name`, `suppressed` | An attack tick fired nothing; at most one row per NPC per 15 s |

Guard: `retry_burst_warns_once_and_a_second_npc_is_not_swallowed` in `service/npc_ai/fight_warn.rs` (three retries write one row; a second NPC's first row is not swallowed; the row after the window carries `suppressed = 2`).

## Trade cancel and refusal rows (TG-SOC-06)

Targets `cimmeria_cell_interactions::cell::trade::state` (module path) and the cell-methods trade handlers. Every `beginTrading` refusal logs `event = "trade.session_refused"` at its existing level. The INFO row `trade.session_cancelled` carries a `reason` from a closed list per call site: `user_cancel` (the player cancelled), `bad_proposal` (a proposal update was rejected), `out_of_range` (a partner walked away mid-trade), `handoff_out_of_range` (a partner was out of range at the commit handoff) and `disconnect` (a teardown from logout or entity destroy). `trade.execute_requested` marks the handoff to base. Both cancel and execute rows carry the Rule 5 identity: `account_id`, `account_name`, `player_id`, `player_name`, with `target_*` for the partner. Guard: `disconnect_cancel_logs_reason_disconnect` in `cell-methods` `trade/tests/handlers.rs`.

## Inline move refusals (TG-ITM-04)

The player-bag move path (`inventory/move_/`) refuses a move in five places that used to write a bare WARN. Each now writes one row under `target: "inventory"` with `event = "move_rejected"` and a `reason`, the identity pair (`account_id`, `account_name`, `player_id`, `player_name`) and the item and container ids with their names. The vault refusals keep their own `bank` rows (BV-01).

| Level | `reason` | When |
|---|---|---|
| WARN | `invalid_slot` | Target container or slot outside the container's range (`move_/mod.rs`) |
| WARN | `source_not_found` | The instance id has no row for the player (`move_/mod.rs`) |
| WARN | `over_stack` | Quantity above the source stack; adds `quantity`, `stack_size`, source container (`move_/mod.rs`) |
| WARN | `not_allowed_in_container` | The type's `container_sets` excludes the target; adds both containers (`move_/finish.rs`) |
| WARN | `split_onto_occupied` | A partial stack dropped on an occupied slot; adds both containers (`choose_shape` in `move_/finish.rs`, also reached from the org path) |

Guards: the `live_db_move_refusal_*` tests in `move_/named_log_tests.rs`, one per reason, each asserting the WARN level, target, `event`, `reason`, account and player identity and the item id.

## Minigame session end (TG-MG-03)

`run_session` in `crates/minigame/src/minigame/server/mod.rs` returns a `SessionEnd` whose `EndReason` names the exit that stopped the session. `handle_connection` logs it once on the closing row, `event = "minigame.session_end"`, with `end_reason`, `outcome` (`victory`, `defeat` or `canceled`), `duration_ms` and `room_id` beside the Rule 6 identity. The abort row (`Minigame aborted without a result`) carries the same `end_reason`.

| Level | Row | When |
|---|---|---|
| INFO | `event = "minigame.session_end"`, `end_reason`, `outcome`, `duration_ms`, `room_id`, identity | Every minigame session that reached `handle_connection`, once, after the registry entry is removed |
| INFO | message `Minigame aborted without a result`, `end_reason` | The game loop ended without a victory or defeat; `end_reason` is the same value as above |

`end_reason` is one of `victory`, `defeat`, `client_closed`, `read_error`, `frame_too_long`, `idle_timeout` or `send_failed`. A send that fails after a result was reported keeps the result's reason.

Guards: `an_idle_session_reports_idle_timeout_as_canceled` and `a_closed_socket_reports_client_closed` in `server/timeout_tests.rs`.

## Inert effect WARN (TG-CMB-03)

An effect with no script and no NVP damage does nothing on its target. `PlannedEffect::log` (`cell/abilities/effect_plan.rs` in `cimmeria-cell-combat`) writes that landing as a `reason = "no_script"` `effect_planned` row at DEBUG, and also the WARN below. Pattern D, keyed by `(ability_id, effect_id)` in a process-wide map (not by entity): the first row for a pair writes at once, the rows inside the next 60 s are counted, and the next row carries them in `suppressed`.

| Level | Row | When |
|---|---|---|
| WARN | target `abilities.effect`, `event = "effect_inert"`, Rule 5 identity, `entity_id`, `entity_name` (the caster), `caster_kind` (`player` or `npc`), `ability_id`, `ability_name`, `effect_id`, `effect_name`, `target_id`, `target_name`, `target_player_id`, `target_player_name`, `suppressed` | An effect with no script and no NVP damage landed on a target (once per pair per 60 s) |

Guards: `one_no_script_plan_warns_once`, `burst_writes_one_row_then_reports_suppressed` and `another_effect_id_is_not_swallowed` in `cell/abilities/effect_plan.rs` (`cimmeria-cell-combat`).

## Stale combat state (TG-CMB-02)

A player stuck "in combat" never regenerates and never holsters, and nothing checked for it. The vitals sample tick (`cell/service/ticks/vitals.rs`) now runs `log_combat_state_stale` (`cell-combat`, `combat/vitals.rs`) for every living player: WARN `target: "threat"`, `event = "combat_state_stale"`, identity, with `reason`:

| `reason` | Meaning |
|---|---|
| `mob_gone` | A threat entry names an entity that no longer exists |
| `mob_dead` | A threat entry names a dead entity |
| `bit_without_threat` | `BSF_InCombat` is set but the threat table is empty |
| `threat_without_bit` | The threat table has entries but `BSF_InCombat` is clear |

Pattern D: one row per (entity, reason) per 60 s, carrying `suppressed`; the throttle is forgotten when the entity is destroyed. Guards: the seven `log_combat_state_stale` tests in `combat/vitals.rs` (one per reason, a consistent-state silence case, a burst and an independence test).

## Minigame result and start seam (TG-MG-01)

`cell_dispatch/minigame.rs` in `cimmeria-base-world-entry`. A minigame result is forwarded to the cell for its victory chains; when that hand-off cannot happen the chains never run, so it is logged. The identity is the entity pair (`entity_id`, `entity_name`) and the result is named by `result_code` and `result`.

| Level | `reason` | When | Fields |
|---|---|---|---|
| ERROR | `cell_channel_closed` | `MinigameResult` reached the base, but the cell's receiver was dropped; the victory chains are lost | entity pair, `result_code`, `result`, `chain_count`, `error` |
| WARN | `no_cell_channel` | No cell channel is configured; the victory chains are lost | entity pair, `result_code`, `result`, `chain_count` |
| WARN | `minigame_server_disabled` | `StartMinigame` with no minigame registry; the player is never sent `onStartMinigame` | entity pair, `game_name` |
| WARN | `register_refused` | The session registry refused the ticket (duplicate); the player is never sent `onStartMinigame` | entity pair, `game_name` |

Guards: `cell_dispatch/tests.rs` `minigame_result_with_dropped_cell_receiver_logs_error`, `minigame_result_without_cell_channel_logs_warn` and `start_minigame_with_disabled_server_logs_warn`.

## Malformed interact and dialog calls (TG-MIS-10)

`interact` (`interaction/interact.rs`) and `dialogButtonChoice` (`interaction/dialog.rs`) used to drop a short payload or fall back to `player_id` 0 with no trace. Both now log. A payload shorter than its layout (`interact` needs 4 bytes, `dialogButtonChoice` needs 8) is dropped with no chain fired and writes one WARN: `reason = "malformed_args"`, `args_len`, `need`, Rule 5 identity, `entity_id` with `entity_name`. Message: `interact: truncated args, dropping` or `dialogButtonChoice: truncated args, dropping`. When a chain is about to fire for a player with no `player_id` yet, `chain_player_id` in `interact.rs` (shared by both handlers) logs a WARN first: `reason = "player_id_missing"`, `call` (the handler name: `interact` or `dialogButtonChoice`), Rule 5 identity, `entity_id` with `entity_name`. One click logs at most one such row, even when both the tag/template dispatch and the dialog fall-through would fire a chain. The chain still fires with `player_id` 0; the row only records the gap. Message: `player has no player_id, chain fires with player_id 0`.

Guard: `short_dialog_choice_payload_logs_malformed_args` in `interaction/dialog_choice_gate_tests.rs` sends a 4-byte `dialogButtonChoice` and asserts the WARN with `reason = "malformed_args"` and that the method is still consumed. `short_interact_payload_logs_malformed_args` (same file) sends a 3-byte `interact` and asserts `args_len=3` and `need=4`. `interact_without_player_id_logs_one_missing_row_per_click` (same file) asserts exactly one `player_id_missing` row with `call=interact`.

## Base mission persist rows (TG-MIS-11)

`handle_mission_update` and `try_query_saved_missions` (`base/world_entry/methods/missions/mod.rs` in `cimmeria-base-methods`). The persist rows used to carry no step, and a failed write put the error in the message. Every row below has `player_id`, `player_name`, `mission_id` and `mission_name`; `current_step_id` is a number (absent when the mission has no current step) beside `current_step_name`. A failed saved-missions read keeps its TG-DB-07 row (`missions_query_failed`, above), so `query_failed` is not used here.

| Level | `reason` | When | Fields |
|---|---|---|---|
| DEBUG | none | `Mission state persisted`: the UPSERT succeeded | `current_step_id`, `current_step_name`, `status`, `repeats` |
| ERROR | `db_write_failed` | `Failed to persist mission` (the UPSERT) or `Failed to delete abandoned mission` (an abandon with no repeats) | `current_step_id`, `current_step_name`, `status`, `error` |
| DEBUG | `no_db_pool` | `MissionUpdate: no DB pool` (the write) or `Saved missions not read: no DB pool` (the read); dev only | identity only |

Guards: `live_db_persist_row_carries_step_and_reason` in `missions/tests.rs` asserts `current_step_id=7` on the persisted row, then writes for a player with no `sgw_player` row so the foreign key fails, and asserts the ERROR with `reason = "db_write_failed"`, `current_step_id` and `error`. `saved_missions_read_without_a_pool_logs_no_db_pool` (same file) pins the no-pool read row.

## Unsent onEndAidWait on respawn (TG-CMB-10)

`handle_respawn` (`cell/respawn/mod.rs` in `cimmeria-cell-interactions`) closes the Defeat Window with `onEndAidWait` before it reanchors or travels. A closed base channel leaves the window open on the client, so the failed send is logged rather than dropped. The cross-world INFO row carries the identity too.

| Level | Row | When | Fields |
|---|---|---|---|
| WARN | `event = "wire_send_failed"`, `method = "onEndAidWait"`, `reason = "base_channel_closed"`, `error` | The cell-to-base send of `onEndAidWait` failed | identity (`account_id`, `account_name`, `player_id`, `player_name`), `entity_id`, `entity_name` |

Guard: `a_closed_base_channel_logs_the_unsent_end_aid_wait` in `cell/respawn/tests/respawn_send_failures.rs` (a dropped receiver gives the WARN with `reason`).

## Minigame victory for an unknown entity (TG-MG-09)

`cell/service/base_messages/minigame.rs`, `handle_minigame_result`. A victory whose `entity_id` is not in the cell's space manager still fires its `on_victory_chains` with player 0, as it always has; the WARN row says the player those chains name is not there. The entity has no name to give, so `entity_id` is `// nt:id-only`.

| Level | `reason` | When | Fields |
|---|---|---|---|
| WARN | `entity_missing` | `MinigameResult` with `result_code` 1 and `get_entity` misses; the chains fire for player 0 | `entity_id`, `chain_count`, `result` |

Guard: `base_messages/tests/minigame.rs` `minigame_victory_for_unknown_entity_warns` (LogCapture: `reason`, `entity_id`, `chain_count`, `result`).

## Duplicate minigame session (TG-MG-04)

`crates/minigame/src/minigame/session.rs`, `SessionRegistry::register`. A second register for an entity that already has a session is refused. The row says why: `existing_connected` separates a double interact on a launch still loading (INFO) from a refusal while a game is live, or a launch that has sat past the 2 s window (WARN). The identity is the entity pair (`entity_id`, `entity_name`); the games are `existing_game` and `requested_game`. The ticket is never logged.

| Level | `reason` | When | Fields |
|---|---|---|---|
| INFO | `duplicate_session` | A second register while the first session is unclaimed and under 2 s old | entity pair, `existing_connected = false`, `existing_age_ms`, `existing_game`, `requested_game` |
| WARN | `duplicate_session` | A second register against a claimed session, or an unclaimed one older than 2 s (#1303) | entity pair, `existing_connected = true` or `false`, `existing_age_ms`, `existing_game`, `requested_game` |

Guards: `session_tests.rs` `duplicate_register_while_pending_logs_info` and `duplicate_register_after_connect_logs_warn` (LogCapture: `reason`, `existing_connected`, `existing_game`, `requested_game`).

## Leave and invisible send failures (TG-AOI-08)

`cell_dispatch/aoi.rs` in `cimmeria-base-world-entry`. `left_aoi` and `entity_invisible` each send one reliable packet to a witness. A non-`Sent` outcome leaves that witness showing the entity, so the outcome is kept and a failure logs WARN `target: "aoi.create_send_failed"`, `event = "create_send_failed"`, with `phase` = `leave` or `invisible`. The fields match the create seam: `witness_id` + `witness_name`, `entity_id` + `entity_name`, `phase`, `addr_resolved`, `reason`. A sent packet logs nothing new.

| `reason` | Meaning |
|---|---|
| `entity_to_addr_miss` | The witness has no `entity_to_addr` mapping; `addr_resolved = false` |
| `client_disconnected` | The witness's client state is gone |
| `send_error` | The transport refused the packet |

Guard: `left_aoi_unmapped_witness_warns_leave_send_failure` in `cell_dispatch/aoi.rs`, which asserts `phase=leave`, `entity_id` and `reason=entity_to_addr_miss`.

## Contact-list header ops (TG-SOC-10)

`handlers/header_ops.rs` in `cimmeria-base-session`. Every row carries `event` (`contacts.list_created`, `contacts.list_deleted`, `contacts.list_renamed`, `contacts.list_flags_updated`) and the identity pair `account_id` + `account_name`, beside `player_id` + `player_name`. A failed create logs WARN with `reason` and `error = %e`; its message is the constant `ContactListCreate: list not created`.

| `reason` | Meaning |
|---|---|
| `duplicate_name` | Postgres rejected the unique `(player_id, name)` key (`is_unique_violation()`) |
| `db_write_failed` | Any other insert error |

Guard: `live_db_header_ops_log_event_account_and_duplicate_reason` in `handlers/header_ops/tests.rs` asserts `event` and `account_id` on each op and `reason=duplicate_name` on the second create. `no_pool_rows_carry_event_and_account` guards the no-pool rows.
## Cinematic AoI hold lifecycle (TG-AOI-06)

`release` in `cinematic_aoi_hold/mod.rs` (`cimmeria-base-world-entry`) and `log_discarded_on_teardown` in `base/deferred_aoi.rs` (`cimmeria-base-session`). A `release` that finds no hold to end used to return silently. It now logs DEBUG `target: "aoi.cinematic_hold"`, `event = "hold_release_skipped"`, with `witness_id` + `witness_name` and `reason`; `witness_name` is absent when the session is gone. A teardown inside a hold with a non-empty buffer logs INFO `event = "hold_abandoned"` with `discarded` (buffered messages), `held_ms` and the account and player identity fields. An intro-only buffer, which the entity-method row skips, is covered by this row.

| `reason` | Meaning |
|---|---|
| `session_gone` | The session is no longer in the connected map |
| `no_hold` | The session has no cinematic hold to end |
| `already_releasing` | Another task has claimed the hold and is flushing it |
| `token_mismatch` | The releasing task belongs to an earlier hold |

Guard: `release_without_a_session_logs_session_gone` in `cinematic_aoi_hold/tests.rs`, and `teardown_inside_a_hold_logs_the_abandoned_buffer` in `base/deferred_aoi.rs`.

## DoT kill with no credited player (TG-NPC-13)

`effects/pulsing/pulse.rs` in `cimmeria-cell-combat`. When a damage-over-time pulse kills an NPC and `dot_kill_credit` finds no player to credit, the kill still lands but no mission or loot credit follows. This happens, for example, when a pet's owner is gone. That branch was silent; it now logs WARN `target: "abilities"`, `event = "kill_credit_no_player"`, `reason = "no_credited_player"`, `source = "dot"`, with the invoker's identity, `entity_id` + `entity_name`, `target_id` + `target_name`, `npc_tag` and `cast_id`. It mirrors the direct-hit row in `kill_credit.rs`. An NPC-only kill (a plain NPC invoker: not a player and no `PetState`; abilities decision 32) credits nobody by design and stays silent: it writes no `kill_credit_no_player` row. A pet whose owner has left, or a vanished invoker, still WARNs.

Guards: `registered_pet_dot_kill_without_owner_warns_no_credited_player` (the WARN, with `source=dot`, `event=kill_credit_no_player` and `target_id`) and `npc_dot_kill_stays_silent_when_nobody_is_credited` (a plain NPC's DoT kill logs no `kill_credit_no_player` row), both in `use_ability/tests/registered_pet_kill_credit.rs`.

## Contact-list short args (TG-SOC-09)

`contact_list/mod.rs` in `cimmeria-cell-methods`. Five contact-list ops (delete, rename, flags update, add members, remove members) drop a call whose args are shorter than its layout. Each logs one WARN `event = "contacts.call_malformed"` with `reason = "malformed_args"`, `op`, `args_len`, `need`, `entity_id` + `entity_name`, and `account_id` + `account_name`. The `create` op keeps its own WARN and is not part of this row. A well-formed call logs nothing new.

Guard: `short_args_log_a_malformed_row_per_op` in `contact_list/tests.rs`, which drives `dispatch` with two bytes per op and asserts `reason`, `op` and the entity and account fields on each row.

## Chat malformed and relay refusals (TG-SOC-08)

`crates/base/src/base/dispatch/chat_malformed.rs`, called from `dispatch/chat.rs`. Two WARN rows on `target: "chat"`. Both carry `player_id` + `player_name`, `account_id` + `account_name` and `reason`.

- `event = "chat.malformed"`: a `sendPlayerCommunication` or `chatJoin` payload that does not decode, so no text reaches a handler. Adds `payload_len`.
- `event = "chat.relay_failed"`: a line that passed every gate but was not delivered. Adds `channel`, and `entity_id` + `entity_name` when the speaker has an entity.

| `reason` | Event | Meaning |
|---|---|---|
| `empty_payload` | `chat.malformed` | The `sendPlayerCommunication` payload is empty |
| `bad_target` | `chat.malformed` | The target WSTRING does not decode |
| `bad_text` | `chat.malformed` | The text WSTRING does not decode |
| `bad_channel_name` | `chat.malformed` | The `chatJoin` channel name or password does not decode |
| `cell_channel_closed` | `chat.relay_failed` | The base-to-cell send failed (receiver dropped) |
| `no_cell_channel` | `chat.relay_failed` | The base holds no sender to the cell |
| `entity_missing` | `chat.relay_failed` | The speaker has no entity to speak as |

The player's feedback is unchanged. Guards: one `LogCapture` test per reason in `chat_malformed.rs`, from `empty_payload_is_logged_as_malformed` to `speaker_without_entity_is_logged_as_relay_failed`.

## Character-create refusals (TG-DB-08)

`character_create/refusal_log.rs` in `cimmeria-base`. Every refused `createCharacter` writes exactly one row, `event = "character_create_failed"`, message "character creation refused", before `onCharacterCreateFailed` goes to the client. Each row carries the account (`addr`, `account_id`, `account_name`), the code sent (`error_code` paired with its `ErrorStrings` moniker as `error_name`), and what was refused once it has been parsed: `player_name` (the requested name) and `char_def_id`. `reason` is the `Reason` enum, not a string, and `Reason::level` gives each reason its level, so a misspelt reason can't compile or fall through to a default level. The levels are the ones each site logged at before.

The start-profile check (`start_profile.rs`, `resolve_start`) logs nothing itself: it returns its reason, error and profile to the handler, which writes the one row. Starter-kit helpers keep their own precise ERROR rows (`starter_abilities_load_failed`, `starter_item_failed`, `starter_grant_failed`); the refusal row is the client-facing summary, at WARN, with `reason = starter_kit_failed`, `cause` naming the helper's event and `kit_failure` its reason, so the database is not blamed for a kit that could not be placed.

| Level | `reason` | When | Extra fields |
|---|---|---|---|
| WARN | `name_parse_failed` | The name or extra name is not a readable WSTRING | `error` |
| INFO | `name_rejected` | The name breaks the format rules | `rule` |
| INFO | `extra_name_rejected` | The extra name breaks the format rules | `rule`, `extra_name` |
| WARN | `malformed_args` | The payload ends before the CharDef, the visual choices or the skin tint | |
| INFO | `invalid_skin_tint` | The skin tint is outside 0..=15 | `skin_tint_color_id` |
| WARN | `unknown_char_def` | No CharDef row | |
| WARN | `no_db_pool` | No database is attached | |
| ERROR | `query_failed` | The visual-group query failed | `error` |
| ERROR | `start_profiles_load_failed` | The start profiles could not be read | `error` |
| ERROR | `no_start_profile` | The CharDef has no start profile | |
| ERROR | a `ProfileProblem` reason (`empty_world`, `origin_position`, `start_level_out_of_range`, `legacy_kit_on_canonical_profile`, ...) | The start profile has a problem | `profile_id`, `world`, `detail` (every problem) |
| ERROR | `start_world_unknown` | The profile's world is not in `resources.worlds` | `profile_id`, `world` |
| ERROR | `start_world_not_loaded` | The cell announced no space for the profile's world | `profile_id`, `world` |
| ERROR | `db_error` | The profile's `world_id` lookup failed | `profile_id`, `world`, `error` |
| WARN | `starter_kit_failed` | The starter kit could not be loaded, placed or recorded; the helper's ERROR row has the cause | `cause`, `kit_failure`, `player_id` after the insert |
| WARN | `invalid_visual_group` | A choice names a visual group the CharDef lacks | `vg_id`, `choice_id` |
| WARN | `forced_group_choice` | A choice targets a forced visual group | `vg_id`, `choice_id` |
| WARN | `invalid_choice` | A choice is not in its visual group | `vg_id`, `choice_id` |
| WARN | `missing_optional_choice` | An optional visual group has no choice | `vg_id` |
| INFO | `name_taken` | The insert hit `sgw_player_player_name_key` | |
| ERROR | `db_write_failed` | The transaction could not open, the insert failed, or the commit failed | `error`, `player_id` after the insert |

`char_def_id`, `profile_id`, `vg_id`, `choice_id` and `skin_tint_color_id` are `nt:id-only`: their rows carry no name column. Guards: `fail_code_tests.rs` `unknown_char_def_is_invalid_character_type` (asserts `event`, `reason`, `account_id`, `char_def_id`, `error_code` and `error_name`) and `skin_tint_out_of_range_is_invalid_skin_color` (asserts `event`, `reason`, `account_id`, `skin_tint_color_id`, `char_def_id` and `player_name`); `refusal_log.rs` `every_reason_has_its_documented_spelling_and_level` (the table above as literals, every variant covered); and `profile_live_db_tests.rs` `a_start_world_with_no_cell_space_refuses_and_rolls_back_live_db` (exactly one `character_create_failed` row, ERROR, `reason = start_world_not_loaded`, with `account_id`, `char_def_id`, `profile_id` and `world`).

## Spatial chat send failures (TG-SOC-07)

`cell/console/chat/spatial.rs` in `cimmeria-cell-console`. A `say`, `emote` or `yell` line sent into a closed base channel was dropped by `let _`. Each failed send now logs WARN `target: CHAT_LOG_TARGET`, `event = "chat.spatial_send_failed"`, `reason = "base_channel_closed"`: one row per witness (`target_entity_id` + `target_entity_name`, and the `target_player_*` / `target_account_*` identity), and one for the speaker's echo (`entity_id` + `entity_name`, the speaker's identity). Both carry `channel`. The broadcast row is DEBUG `event = "chat.spatial_broadcast"` with the speaker's identity and `ignored`, the count of witnesses withheld by an Ignore list. A sent line logs nothing new.

Guard: `spatial_send_into_closed_channel_warns` in `chat/tests/spatial.rs`, which drops the receiver and asserts three WARN rows (two witnesses and the echo) with `reason=base_channel_closed`.

## Catch-all handler warnings (TG-MER-11)

Two catch-alls carry the owning player's identity now. Both are WARN.

| Row | Fields | When |
|---|---|---|
| WARN `Datagram handler error` in `base/connect_loop/mod.rs` | `reason = "handler_error"`, `error` (a field, not in the message), `addr`, and the identity from `identity_for_addr` | A datagram handler returned an error; the identity is empty for an address with no session |
| WARN `Unhandled cell method call` in `cell/dispatch/router.rs` | `entity_id` + `entity_name`, `account_id` + `account_name`, `player_id` + `player_name` (from `SpaceManager::player_identity`), `method_index`, `method_name`, `args_len` | A cell method index has no registered handler |

Guard: `unhandled_cell_method_warns_with_method_index_and_args_len` in `cell/dispatch/router.rs` sets an account id on the test entity and asserts `account_id = 77` on the WARN row.

## Death and revive rows (TG-CMB-06)

`death/mod.rs` in `cimmeria-cell-combat` writes `target_killed` with the Rule 5 identity keys: `attacker_id` + `attacker_name`, `target_id` + `target_name`, and the player-side identity quartet (the attacker when it is a player, otherwise the target). `ability_id` is `Option<i32>` and is left out when unknown, never `-1`. `death/side_effects.rs` writes `player.death` with `killer_id`, `killer_name` (left out for an environment kill, never `""`), `world` as a bare name, and the identity quartet. `cell_methods/player/combat` gives `callForAid` and `player revived` the identity quartet and `world`.

Guard: `death/row_keys_tests.rs`. `environment_kill_death_row_names_world_and_no_killer` asserts `player.death` has `world = "Castle"` and no `killer_name`; `player_kill_target_killed_row_names_the_attacker_player_id` asserts `target_killed` carries the player attacker's `player_id`.

## Datagrams from unknown addresses (TG-NET-12)

`connect_loop/mod.rs` in `cimmeria-base`. A datagram from an address with no session used to be a TRACE row. Internet scanners hit that path, and it was invisible at the exported level. It now logs INFO `event = "unknown_peer_datagram"` with `addr`, `flags` (the first byte) and `suppressed`, under the constant message "Datagram from unknown address". The rate is Pattern D, per address: the first datagram logs at once, then at most one row per 60 s with the swallowed count in `suppressed`. At most 256 addresses are tracked; past that, the one whose window opened longest ago is evicted.

Guards: `unknown_peer_burst_writes_one_row_per_window` and `unknown_peer_addresses_are_throttled_independently`.

## MinigamePlayer stub rows (TG-MG-02)

`cell_methods/minigame.rs` in `cimmeria-cell-methods`. Every MinigamePlayer stub logs each call once at INFO, with the entity pair and `args_len`, whatever the payload. Each arm reads only the INT32s that `entities/defs/interfaces/MinigamePlayer.def` declares for it; a field whose bytes are missing is left out, never `0`. `endCurrentMinigame` declares no arguments, so `winner_*` and `loser_*` are gone. Key changes: `winner_id`, `winner_name`, `loser_id`, `loser_name`, `host_entity_id`, `host_entity_name`, `target_entity_id`, `target_entity_name`, `game_def_id`, `help_level` are removed; `target_player_id` and `target_player_name` (spectate), `calling_player_id` and `calling_player_name` (accept, decline) and `contact_id` and `contact_name` (contact request) are new. The stubs still do nothing: minigame behaviour is #1303's.

| Level | Message | When | Fields |
| --- | --- | --- | --- |
| INFO | `UNIMPLEMENTED: <method>` | Every call to a MinigamePlayer stub | entity pair, `args_len`, the declared INT32s and their name pairs |

Guard: `cell_methods/minigame_names_tests.rs` `end_current_minigame_logs_with_wire_payload`. A 4-byte `00000000` payload gives the INFO row with `args_len = 4`. The earlier `args.len() >= N` guard logged nothing for it, so reverting fails the test.

## Cell-to-base dispatch slow WARN (TG-DB-05)

The base's cell-to-base loop in `base/service.rs` times each `route_cell_message` call. A dispatch that takes 250 ms or more writes one WARN. `msg_kind` is the fixed snake_case name from `CellToBaseMsg::kind()` (`cell_to_base_kind.rs` in `cimmeria-wire`), never payload text. The rows are throttled per `msg_kind` (Pattern D): the first is written at once, then at most one per 10 s, carrying `suppressed`. `queue_depth` is the cell channel's backlog when the dispatch finished.

| Level | Row | When |
|---|---|---|
| WARN | `event = "cell_dispatch_slow"`, `msg_kind`, `elapsed_ms`, `queue_depth`, `suppressed` | A cell-to-base dispatch took 250 ms or more; at most one row per kind per 10 s |

Guard: `base/dispatch_timing.rs` tests. `slow_dispatch_burst_writes_one_row_per_window` captures the WARN and asserts `suppressed` is `0` and then `49` after a burst of 50. `slow_dispatch_throttle_is_per_kind` checks that a second kind's first row is not swallowed and that a fast dispatch writes nothing.

## Cell tick timing rows (NY-53o)

The cell tick loop in `cell/service/message_loop.rs` times each tick body and its start lateness against the instant the interval scheduled it (`cell/service/tick_timing.rs`). A tick whose body takes 100 ms or more, or that starts 100 ms or more late, writes one WARN. The WARN is throttled under one key (Pattern D): the first row is written at once, then at most one per 10 s, carrying `suppressed`. Every 600 ticks (60 s) an INFO row carries the window's maxima, and the window resets. The rows measure the loop only. Since NM-A25 the interval does not replay missed ticks (`MissedTickBehavior::Delay`); the one NPC movement tick after a stall steps the elapsed time instead, capped at four periods (`tick_timing::movement_step_scale`).

| Level | Row | When |
|---|---|---|
| WARN | `event = "cell_tick_slow"`, `tick`, `ai_tick`, `elapsed_ms`, `late_ms`, `suppressed` | A tick body or start lateness took 100 ms or more; at most one row per 10 s |
| INFO | `event = "cell_tick_window"`, `ticks`, `max_elapsed_ms`, `max_late_ms`, `over_50ms`, `ai_tick_max_elapsed_ms` | Every 600 ticks; `over_50ms` counts bodies of 50 ms or more, and `ai_tick` marks every 20th tick |

Guard: `cell/service/tick_timing.rs` tests. `slow_tick_burst_writes_one_row_per_window` captures the WARN and asserts `suppressed` is `0` and then `49` after a burst of 50. `late_tick_alone_is_slow` checks that a late start alone writes the WARN. `fast_tick_writes_no_warn` checks that ticks under 100 ms write nothing. `window_row_after_600_ticks` checks the INFO row's maxima and that the window resets.

## Startup cache-load failures and summary (TG-DB-09)

`cell/service/startup.rs` and `startup_report.rs` in `cimmeria-cell`. Each startup cache that fails to load used to log a free-text `warn!("Failed to load …")`. It now logs WARN `event = "cache_load_failed"` with `cache` (a fixed name), `error = %e` and `consequence` (what runs without the cache). Sites that already had their own level or event keep that row. Every failure, whichever row it uses, also lands in one INFO `event = "startup_caches"` per boot, with `failed_count` and `failed_caches`. `failed_count = 0` on a clean boot. The base's resource-cache WARN in `base/service.rs` carries the same fields inline; the base crate has no summary row.

Guards: `startup_report.rs` tests `cache_failed_logs_structured_warn`, `startup_summary_counts_two_failures`, `startup_summary_logs_zero_when_nothing_failed`, and `start_logs_one_startup_summary_per_boot`, which asserts exactly one summary row per `start()`.

## Target hit sequence seams (NY-11, NY-53h)

- `no_sequence_for_event` (`abilities.sequence`, DEBUG, `outcome = "no_sequence_for_event"`): an effect's event set has no row for the event a hit sends (2002 to 2006). That effect plays nothing and the hit goes on. It is a negative log, not a WARN: a set without the row is content NY-03 tracks, not a fault in the cell. Fields: `effect_id`, `effect_script`, `event_set_id`, `event_id`, `event_name`.
- `no_hit_sequence` (`abilities.sequence`, DEBUG, `event = "effect_hit"`, `outcome = "no_hit_sequence"`): a hit (2002 to 2006) whose plan is empty, so no `onSequence` went out and the target cannot flinch. One row per hit. `effects_with_set = 0` means no effect of the ability has an event set. A higher count means every set lacks the event's row, and each such effect also writes `no_sequence_for_event`. It is DEBUG because it is a content fact and NPC-vs-NPC hits write it too. Fields: `ability_id`, `ability_name`, `event_id`, `event_name`, `source_id`, `target_id`, `result_code`, `effect_count`, `effects_with_set`.
- `no_event_for_result_code` (`abilities.sequence`, DEBUG, `event = "effect_hit"`, `outcome = "no_event_for_result_code"`): the hit's result code has no `Effect_Hit_*` event (`RC_NONE`, or a code outside `target_hit_event`'s table), so nothing is planned. Fields: `ability_id`, `ability_name`, `source_id`, `target_id`, `result_code`.

## Related

- [TESTING.md](../../TESTING.md) — Test-type picker; regression-guard rules.
- [doc-update-map.md](../agents/doc-update-map.md) and [pre-pr-checks.md](../agents/pre-pr-checks.md) — Doc-update map; pre-PR checklist.
- [crates/services/src/test_support.rs](../../crates/services/src/test_support.rs)
  — `LogCapture` helper used by guards.
