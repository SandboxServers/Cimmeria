# Protocol content map (RS-23)

Inventory of the 15 files in `docs/protocol/` at HEAD 99152b98c. Every `##` heading is classified; citers are the tracked files outside `docs/` that name each protocol file (`git grep -l -F -e "docs/protocol/<file>"`).

Classes:

- `derived`: a method or message table in one of the four `*-dispatch-table.md` files that `doc_conformance` (`crates/wire/src/names/doc_conformance.rs`) reads against `wire::names`. RS-20 ties these to the model.
- `prose: RE`: findings, handshakes, wire formats and every other section. Goes to the wiki `RE:` namespace under dossier D-S7 before S9b.
- `rule`: a project rule that CLAUDE.md or a skill cites. Stays in the server repo, moved to `docs/architecture/` in RS-53.

Note: no `##` heading is named by CLAUDE.md or a skill. `Updating This Document` (message-catalog.md) is classed `rule` as the editing rule that `docs/agents/doc-update-map.md` routes to; that source is outside the CLAUDE.md-or-skill wording.

## Files

| File | Headings | derived | prose: RE | rule | Outside citers |
| --- | --- | --- | --- | --- | --- |
| auto-cycle-button.md | 6 | 0 | 6 | 0 | 3 |
| cell-method-dispatch-table.md | 8 | 3 | 5 | 0 | 25 |
| client-method-dispatch-table.md | 9 | 4 | 5 | 0 | 43 |
| client-verified-wire-formats.md | 8 | 0 | 8 | 0 | 12 |
| entity-property-sync.md | 11 | 0 | 11 | 0 | 2 |
| internal-cell-to-base.md | 4 | 0 | 4 | 0 | 1 |
| item-sequence-lookup.md | 7 | 0 | 7 | 0 | 4 |
| login-handshake.md | 10 | 0 | 10 | 0 | 9 |
| mercury-wire-format.md | 14 | 0 | 14 | 0 | 9 |
| message-catalog.md | 6 | 0 | 5 | 1 | 3 |
| message-dispatch-table.md | 7 | 3 | 4 | 0 | 8 |
| position-updates.md | 13 | 0 | 13 | 0 | 3 |
| README.md | 4 | 0 | 4 | 0 | 2 |
| sgwplayer-base-method-dispatch-table.md | 7 | 2 | 5 | 0 | 9 |
| world-entry-phases.md | 8 | 0 | 8 | 0 | 1 |

## Headings

| File | Line | Heading | Class |
| --- | --- | --- | --- |
| docs/protocol/auto-cycle-button.md | 17 | Wire Path — Button to Handler | prose: RE |
| docs/protocol/auto-cycle-button.md | 108 | Server-Side Behavior — Original Intent | prose: RE |
| docs/protocol/auto-cycle-button.md | 181 | State-Field Handshake | prose: RE |
| docs/protocol/auto-cycle-button.md | 189 | Implementation in Cimmeria | prose: RE |
| docs/protocol/auto-cycle-button.md | 328 | Open Questions | prose: RE |
| docs/protocol/auto-cycle-button.md | 338 | Summary | prose: RE |
| docs/protocol/cell-method-dispatch-table.md | 19 | Wire Encoding | prose: RE |
| docs/protocol/cell-method-dispatch-table.md | 28 | Entity Hierarchy | prose: RE |
| docs/protocol/cell-method-dispatch-table.md | 46 | Interface CellMethods (Indices 0-66) | derived |
| docs/protocol/cell-method-dispatch-table.md | 274 | SGWPlayer Own CellMethods (Indices 67-108) | derived |
| docs/protocol/cell-method-dispatch-table.md | 383 | Summary | prose: RE |
| docs/protocol/cell-method-dispatch-table.md | 404 | Key Methods for Server Implementation | prose: RE |
| docs/protocol/cell-method-dispatch-table.md | 420 | Validation | prose: RE |
| docs/protocol/cell-method-dispatch-table.md | 429 | SGWGmPlayer extension (indices 109+) — #473 / CAT-N-04 | derived |
| docs/protocol/client-method-dispatch-table.md | 41 | BigWorld Flattening Rule | prose: RE |
| docs/protocol/client-method-dispatch-table.md | 67 | Summary | prose: RE |
| docs/protocol/client-method-dispatch-table.md | 89 | Complete Method Table | derived |
| docs/protocol/client-method-dispatch-table.md | 370 | Client handler bindings | prose: RE |
| docs/protocol/client-method-dispatch-table.md | 446 | Wire Encoding | prose: RE |
| docs/protocol/client-method-dispatch-table.md | 460 | SGWMob Client Method Dispatch Table | derived |
| docs/protocol/client-method-dispatch-table.md | 509 | SGWPet Client Method Dispatch Table | derived |
| docs/protocol/client-method-dispatch-table.md | 539 | SGWGmPlayer Client Method Dispatch Table | derived |
| docs/protocol/client-method-dispatch-table.md | 559 | Derivation | prose: RE |
| docs/protocol/client-verified-wire-formats.md | 17 | Purpose | prose: RE |
| docs/protocol/client-verified-wire-formats.md | 33 | Master Message Table | prose: RE |
| docs/protocol/client-verified-wire-formats.md | 78 | Critical Findings | prose: RE |
| docs/protocol/client-verified-wire-formats.md | 214 | Connection Lifecycle (Complete Sequence) | prose: RE |
| docs/protocol/client-verified-wire-formats.md | 279 | Client Binary Function Addresses | prose: RE |
| docs/protocol/client-verified-wire-formats.md | 305 | Client-to-Server Message Table | prose: RE |
| docs/protocol/client-verified-wire-formats.md | 325 | C++ Server vs Client Binary Discrepancies | prose: RE |
| docs/protocol/client-verified-wire-formats.md | 359 | Detailed Documentation Index | prose: RE |
| docs/protocol/entity-property-sync.md | 19 | Overview | prose: RE |
| docs/protocol/entity-property-sync.md | 23 | Property Flags | prose: RE |
| docs/protocol/entity-property-sync.md | 52 | Property Distribution in SGW Entity Defs | prose: RE |
| docs/protocol/entity-property-sync.md | 85 | Synchronization Flow | prose: RE |
| docs/protocol/entity-property-sync.md | 148 | Entity Creation Property Streaming | prose: RE |
| docs/protocol/entity-property-sync.md | 180 | Level of Detail (LoD) | prose: RE |
| docs/protocol/entity-property-sync.md | 186 | Event Stamps | prose: RE |
| docs/protocol/entity-property-sync.md | 190 | Related Documents | prose: RE |
| docs/protocol/entity-property-sync.md | 197 | Event Stamps vs Simple Overwrite: Property Update Ordering | prose: RE |
| docs/protocol/entity-property-sync.md | 271 | Incremental Update Flag Behavior in the Cache Stamp System | prose: RE |
| docs/protocol/entity-property-sync.md | 417 | TODO | prose: RE |
| docs/protocol/internal-cell-to-base.md | 9 | Space, world entry, AoI, persistence and progression | prose: RE |
| docs/protocol/internal-cell-to-base.md | 192 | Position, appearance, equipment, currency and abilities | prose: RE |
| docs/protocol/internal-cell-to-base.md | 309 | GM, authoring, teleport and witnesses | prose: RE |
| docs/protocol/internal-cell-to-base.md | 434 | Minigame boundary | prose: RE |
| docs/protocol/item-sequence-lookup.md | 15 | TL;DR verdict | prose: RE |
| docs/protocol/item-sequence-lookup.md | 21 | Schema mapping — what `item_event_id` actually is | prose: RE |
| docs/protocol/item-sequence-lookup.md | 71 | Python reference — `getItemSequence` | prose: RE |
| docs/protocol/item-sequence-lookup.md | 110 | Ghidra cross-check — client wire receiver | prose: RE |
| docs/protocol/item-sequence-lookup.md | 126 | Implementation guidance for Cimmeria | prose: RE |
| docs/protocol/item-sequence-lookup.md | 148 | Open questions | prose: RE |
| docs/protocol/item-sequence-lookup.md | 158 | Evidence trail | prose: RE |
| docs/protocol/login-handshake.md | 16 | Overview | prose: RE |
| docs/protocol/login-handshake.md | 22 | Phase 1: Authentication (SOAP/HTTP) | prose: RE |
| docs/protocol/login-handshake.md | 174 | Phase 2: Server Selection (SOAP/HTTP) | prose: RE |
| docs/protocol/login-handshake.md | 266 | Phase 3: World Entry (Mercury/UDP) | prose: RE |
| docs/protocol/login-handshake.md | 452 | Client Integrity Challenge Protocol | prose: RE |
| docs/protocol/login-handshake.md | 509 | Error Recovery | prose: RE |
| docs/protocol/login-handshake.md | 577 | Connection Parameters | prose: RE |
| docs/protocol/login-handshake.md | 606 | Sequence Diagram | prose: RE |
| docs/protocol/login-handshake.md | 636 | Related Documents | prose: RE |
| docs/protocol/login-handshake.md | 642 | TODO | prose: RE |
| docs/protocol/mercury-wire-format.md | 19 | Overview | prose: RE |
| docs/protocol/mercury-wire-format.md | 25 | Packet Structure | prose: RE |
| docs/protocol/mercury-wire-format.md | 164 | Message Format | prose: RE |
| docs/protocol/mercury-wire-format.md | 337 | Request-Reply Protocol | prose: RE |
| docs/protocol/mercury-wire-format.md | 389 | Piggyback Packet Format | prose: RE |
| docs/protocol/mercury-wire-format.md | 434 | Bundles | prose: RE |
| docs/protocol/mercury-wire-format.md | 468 | Acknowledgement Model | prose: RE |
| docs/protocol/mercury-wire-format.md | 546 | BundleUnpacker Reassembly Algorithm | prose: RE |
| docs/protocol/mercury-wire-format.md | 649 | Channels | prose: RE |
| docs/protocol/mercury-wire-format.md | 693 | Client Event-to-Message ID Mapping | prose: RE |
| docs/protocol/mercury-wire-format.md | 754 | Encryption | prose: RE |
| docs/protocol/mercury-wire-format.md | 767 | Base-Cell Protocol | prose: RE |
| docs/protocol/mercury-wire-format.md | 777 | Related Documents | prose: RE |
| docs/protocol/mercury-wire-format.md | 784 | TODO | prose: RE |
| docs/protocol/message-catalog.md | 48 | How Events Work | prose: RE |
| docs/protocol/message-catalog.md | 66 | Event_NetOut — Client to Server (253 messages) | prose: RE |
| docs/protocol/message-catalog.md | 350 | Event_NetIn — Server to Client (167 messages) | prose: RE |
| docs/protocol/message-catalog.md | 408 | Cooked-Data Resource Cache (BASEMSG) | prose: RE |
| docs/protocol/message-catalog.md | 479 | Implementation Coverage Summary | prose: RE |
| docs/protocol/message-catalog.md | 505 | Updating This Document | rule |
| docs/protocol/message-dispatch-table.md | 16 | Overview | prose: RE |
| docs/protocol/message-dispatch-table.md | 53 | Server-to-Client Messages (ClientInterface) | derived |
| docs/protocol/message-dispatch-table.md | 159 | Client-to-Server Messages (ServerInterface) | derived |
| docs/protocol/message-dispatch-table.md | 196 | Dispatch Table Structure | prose: RE |
| docs/protocol/message-dispatch-table.md | 257 | Known Entity Method IDs | derived |
| docs/protocol/message-dispatch-table.md | 296 | Wire Format Examples | prose: RE |
| docs/protocol/message-dispatch-table.md | 335 | Cross-References | prose: RE |
| docs/protocol/position-updates.md | 19 | Overview | prose: RE |
| docs/protocol/position-updates.md | 23 | Client-to-Server: Movement Updates | prose: RE |
| docs/protocol/position-updates.md | 85 | Server-to-Client: Entity Position Updates | prose: RE |
| docs/protocol/position-updates.md | 127 | Movement Controllers | prose: RE |
| docs/protocol/position-updates.md | 168 | Volatile Properties | prose: RE |
| docs/protocol/position-updates.md | 186 | Configuration | prose: RE |
| docs/protocol/position-updates.md | 200 | AoI Integration | prose: RE |
| docs/protocol/position-updates.md | 214 | Ghidra RE: avatarUpdate Variants Used by SGW (sgw.exe) | prose: RE |
| docs/protocol/position-updates.md | 284 | Ghidra RE: Packed Position and Direction Formats | prose: RE |
| docs/protocol/position-updates.md | 336 | Ghidra RE: Entity ID Aliasing | prose: RE |
| docs/protocol/position-updates.md | 359 | Ghidra RE: Client-Side Prediction and Movement Filtering | prose: RE |
| docs/protocol/position-updates.md | 470 | Related Documents | prose: RE |
| docs/protocol/position-updates.md | 477 | TODO | prose: RE |
| docs/protocol/README.md | 7 | Documents | prose: RE |
| docs/protocol/README.md | 28 | Key References | prose: RE |
| docs/protocol/README.md | 36 | Generated export | prose: RE |
| docs/protocol/README.md | 40 | Message Count Summary | prose: RE |
| docs/protocol/sgwplayer-base-method-dispatch-table.md | 23 | Wire Encoding | prose: RE |
| docs/protocol/sgwplayer-base-method-dispatch-table.md | 28 | Flattening Order | prose: RE |
| docs/protocol/sgwplayer-base-method-dispatch-table.md | 39 | Interface BaseMethods (Indices 0-21) | derived |
| docs/protocol/sgwplayer-base-method-dispatch-table.md | 107 | SGWPlayer Own BaseMethods (Indices 22+) | derived |
| docs/protocol/sgwplayer-base-method-dispatch-table.md | 124 | Summary | prose: RE |
| docs/protocol/sgwplayer-base-method-dispatch-table.md | 135 | Key Methods for Server Implementation | prose: RE |
| docs/protocol/sgwplayer-base-method-dispatch-table.md | 146 | Verification | prose: RE |
| docs/protocol/world-entry-phases.md | 16 | Overview | prose: RE |
| docs/protocol/world-entry-phases.md | 22 | Phase 5a: RESET_ENTITIES | prose: RE |
| docs/protocol/world-entry-phases.md | 47 | Phase 5b-A: CREATE_BASE_PLAYER + onClientMapLoad | prose: RE |
| docs/protocol/world-entry-phases.md | 89 | Phase 5b-B: VIEWPORT + CELL + POSITION | prose: RE |
| docs/protocol/world-entry-phases.md | 139 | Fragmented mapLoaded Bundle | prose: RE |
| docs/protocol/world-entry-phases.md | 201 | C++ vs Rust Timing | prose: RE |
| docs/protocol/world-entry-phases.md | 236 | Rotation Order Convention | prose: RE |
| docs/protocol/world-entry-phases.md | 247 | Related Documents | prose: RE |

## Outside citers

- `auto-cycle-button.md`: `.claude/agent-memory/game-archaeology-specialist/auto-cycle-findings.md`, `.claude/agent-memory/main-session/reference_auto_cycle_client_telemetry_2026_10_03.md`, `tools/add_doc_metadata.py`
- `cell-method-dispatch-table.md`: `.agents/skills/re-lookup/SKILL.md`, `.claude/agent-memory/items-systems-advisor/wire_format_trainer.md`, `.claude/agent-memory/main-session/reference_dev_workbench_slash_1a_2026_10_16.md`, `.claude/agent-memory/main-session/reference_dev_workbench_slash_28_54_2026_10_16.md`, `.claude/agent-memory/main-session/reference_dev_workbench_slash_2a_2026_10_16.md`, `.claude/agent-memory/main-session/reference_dev_workbench_slash_2b_2026_10_16.md`, `.claude/agent-memory/rust-gameserver-dev/gm-kill-target-sentinel.md`, `.claude/agent-memory/server-authority-enforcer/reference_combat_exploit_classes.md`, `.claude/skills/re-lookup/SKILL.md`, `crates/cell-console/src/cell/console/gm/mod.rs`, `crates/cell-methods/src/cell/cell_methods/mod.rs`, `crates/cell-world/src/cell/dispatch/gm_gate.rs`, `crates/cell/src/cell/dispatch/ability_receipt.rs`, `crates/cell/src/cell/dispatch/mod.rs`, `crates/client-telemetry/src/hooks/ability_trace/decode.rs`, `crates/lab/src/workbench/fixtures/stock_slash_addendum.json`, `crates/lab/src/workbench/slash_catalog.rs`, `crates/patch-wire/src/black_market/methods.rs`, `crates/patch-wire/src/black_market/tests/def_order.rs`, `crates/wire/src/cell/cell_methods/mod.rs`, `crates/wire/src/mercury/mod.rs`, `crates/wireclient/src/calls.rs`, `crates/wireclient/src/session.rs`, `tools/add_doc_metadata.py`, `tools/telemetry-coverage/abilities.py`
- `client-method-dispatch-table.md`: `.agents/skills/re-lookup/SKILL.md`, `.claude/agent-memory/combat-systems-advisor/ontimerupdate-wire-and-clock.md`, `.claude/agent-memory/items-systems-advisor/project_crafting_system.md`, `.claude/agent-memory/items-systems-advisor/wire_format_trainer.md`, `.claude/agent-memory/rust-gameserver-dev/dialog-set-bind-carries-no-dialog-id.md`, `.claude/agent-memory/rust-gameserver-dev/gm-tail-dispatch-doc-filename-trap.md`, `.claude/agent-memory/rust-gameserver-dev/method-idx-duplicate-table-drift.md`, `.claude/agents/items-systems-advisor.md`, `.claude/skills/re-lookup/SKILL.md`, `.codex/agents/items-systems-advisor.toml`, `.github/copilot-instructions.md`, `.github/instructions/rust-services.instructions.md`, `.opencode/agents/items-systems-advisor.md`, `codecov.yml`, `crates/admin-api/src/routes/telemetry/replay_native.rs`, `crates/base-session/src/base/cooked_sync/recent_display.rs`, `crates/base-world-entry/src/base/world_entry/cell_dispatch/method_join.rs`, `crates/cell-combat/src/cell/abilities/wire_ledger/decode.rs`, `crates/cell-console/src/cell/console/net.rs`, `crates/cell-interactions/src/cell/interactions/dhd.rs`, `crates/cell-interactions/src/cell/interactions/trainer.rs`, `crates/cell-methods/src/cell/cell_methods/player/crafting/tests.rs`, `crates/client-telemetry/src/hooks/ability_trace/clock.rs`, `crates/client-telemetry/src/hooks/ability_trace/recv_methods.rs`, `crates/entity/src/cell_entity/entity_tint.rs`, `crates/entity/src/crafting.rs`, `crates/patch-wire/src/black_market/methods.rs`, `crates/patch-wire/src/black_market/tests/def_order.rs`, `crates/wire-log/src/wire_log/decoders/generated.rs`, `crates/wire-log/src/wire_log/decoders/mod.rs`, `crates/wire-log/src/wire_log/decoders/outbound.rs`, `crates/wire/src/cell/client_methods/mod.rs`, `crates/wire/src/cell/dispatch/constants.rs`, `crates/wire/src/cell/vault.rs`, `crates/wire/src/crafting/mod.rs`, `crates/wire/src/mercury/def_conformance/flatten.rs`, `crates/wire/src/mercury/mod.rs`, `crates/wire/src/mercury/protocol/resources.rs`, `crates/wire/src/names/mod.rs`, `crates/wireclient/src/semantic/mod.rs`, `tools/add_doc_metadata.py`, `tools/telemetry-coverage/abilities.py`, `tools/wire_decoder_codegen.py`
- `client-verified-wire-formats.md`: `.github/copilot-instructions.md`, `crates/admin-api/src/routes/telemetry/client_symbols.tsv`, `crates/protocol-model/README.md`, `crates/protocol-model/evidence.toml`, `crates/protocol-model/src/evidence.rs`, `crates/protocol-model/tests/golden.rs`, `crates/protocol-model/tests/golden/pages/messages.md`, `crates/protocol-model/tests/golden/protocol.json`, `crates/resources/src/base/resources/mod.rs`, `crates/wire/src/cell/spawn_record.rs`, `crates/wire/src/mercury/mod.rs`, `tools/add_doc_metadata.py`
- `entity-property-sync.md`: `crates/common/src/types.rs`, `tools/add_doc_metadata.py`
- `internal-cell-to-base.md`: `crates/wire/src/cell/messages/cell_to_base.rs`
- `item-sequence-lookup.md`: `crates/admin-api/src/routes/telemetry/client_symbols.tsv`, `crates/cell-catalog/src/cell/spawner/abilities.rs`, `crates/cell-combat/src/cell/abilities/resolve.rs`, `tools/add_doc_metadata.py`
- `login-handshake.md`: `.claude/agent-memory/main-session/reference_client_idle_send_cadence.md`, `.claude/agent-memory/network-security-auth/baseapp-login-retry-train.md`, `crates/README.md`, `crates/auth/src/auth/mod.rs`, `crates/base-session/src/base/mod.rs`, `crates/base/src/base/login/mod.rs`, `crates/base/src/base/mod.rs`, `crates/services/src/base/mod.rs`, `tools/add_doc_metadata.py`
- `mercury-wire-format.md`: `.claude/agent-memory/bigworld-engine-advisor/interface-element-length-escape.md`, `.claude/agent-memory/bigworld-engine-advisor/message-id-00-direction-split.md`, `.claude/agent-memory/bigworld-engine-advisor/reliable-datagram-size-budget.md`, `.claude/agent-memory/main-session/project_mercury_tx_hole_size.md`, `.claude/agent-memory/main-session/reference_mercury_selective_acks.md`, `crates/admin-api/src/routes/telemetry/client_symbols.tsv`, `crates/base-session/src/base/helpers/reliable_fit.rs`, `crates/mercury/src/lib.rs`, `tools/add_doc_metadata.py`
- `message-catalog.md`: `.claude/agent-memory/documentation-writer/reference_campaign_closeout_status_docs.md`, `.claude/agent-memory/social-systems-engineer/reference_chat_speaker_flags.md`, `crates/admin-api/src/routes/telemetry/client_symbols.tsv`
- `message-dispatch-table.md`: `.agents/skills/re-lookup/SKILL.md`, `.claude/agent-memory/game-archaeology-specialist/iterator-residue-1341.md`, `.claude/skills/re-lookup/SKILL.md`, `crates/wire-log/src/wire_log/client_names.rs`, `crates/wire/src/names/messages.rs`, `tools/add_doc_metadata.py`, `tools/frag_debug.py`, `tools/telemetry-coverage/abilities.py`
- `position-updates.md`: `.claude/agent-memory/game-archaeology-specialist/avatar-update-rotation-source.md`, `crates/wire/src/mercury/aoi/update.rs`, `tools/add_doc_metadata.py`
- `README.md`: `.github/workflows/test.yml`, `crates/protocol-model/README.md`
- `sgwplayer-base-method-dispatch-table.md`: `.agents/skills/re-lookup/SKILL.md`, `.claude/skills/re-lookup/SKILL.md`, `crates/base/src/base/dispatch/tests/routing_logging.rs`, `crates/wire/src/base/duel.rs`, `crates/wire/src/base/names.rs`, `crates/wire/src/base/organization.rs`, `crates/wireclient/src/session.rs`, `tools/add_doc_metadata.py`, `tools/telemetry-coverage/abilities.py`
- `world-entry-phases.md`: `tools/add_doc_metadata.py`
