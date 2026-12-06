//! Main CellService message-processing loop and tick scheduler.

use std::sync::Arc;

use sqlx::PgPool;
use tokio::sync::{mpsc, Notify};

use cimmeria_cell_world::cell::plugin::TickStage;
use cimmeria_content_engine::chain::ChainEngine;

use super::super::content;
use super::super::messages::{BaseToCellMsg, CellToBaseMsg, EntityLabelsRequest};
use super::super::space_manager::SpaceManager;
use super::super::spawner;

/// Main CellService message processing loop.
///
/// Exits when `shutdown` is notified, the BaseToCell channel closes, or the
/// task is dropped. `CellService::stop()` uses the `shutdown` arm to request
/// a clean exit and then awaits the join handle.
///
/// `labels_rx` carries the telemetry ingest's entity-label questions
/// (NT-40). Its arm runs only while the gameplay queue is empty, so a flood
/// of uploads can delay a label answer but never a gameplay message.
#[allow(clippy::too_many_arguments)]
pub(super) async fn run_cell_loop(
    rx: &mut mpsc::Receiver<BaseToCellMsg>,
    labels_rx: &mut Option<mpsc::Receiver<EntityLabelsRequest>>,
    tx: &mpsc::Sender<CellToBaseMsg>,
    mut space_mgr: SpaceManager,
    mut engine: ChainEngine,
    db_pool: Option<Arc<PgPool>>,
    spawn_records: Vec<spawner::SpawnRecord>,
    shutdown: Arc<Notify>,
) {
    tracing::debug!("Cell service message loop started");

    let mut tick_interval = super::tick_timing::tick_interval();
    let mut aoi_tick_counter: u32 = 0;
    let engage_music_on = crate::cell::combat::engage_music::enabled_from_env();
    let mut timing = super::tick_timing::TickTiming::default();
    let mut last_tick_started: Option<tokio::time::Instant> = None;

    loop {
        tokio::select! {
            _ = shutdown.notified() => {
                tracing::info!("Cell service received shutdown signal — exiting loop");
                // TG-DB-02 (D-TG15): save every in-world player through the
                // base, in parallel, for up to SHUTDOWN_FLUSH_DEADLINE; then
                // warn for each player the flush missed.
                let saved = super::shutdown_flush::flush_players_on_shutdown(
                    tx,
                    &mut space_mgr,
                    super::super::messages::SHUTDOWN_FLUSH_DEADLINE,
                )
                .await;
                super::shutdown_report::report_unsaved_on_shutdown(&space_mgr, &saved);
                break;
            }
            msg = rx.recv() => {
                match msg {
                    Some(BaseToCellMsg::ReloadContentEngine) => {
                        tracing::info!("Hot-reloading content engine from database");
                        // The name book reloads with the content, so a seed
                        // rename shows in log lines without a restart. It
                        // goes first: the chain loader's warnings name their
                        // chains and templates from the book.
                        if let Some(pool) = db_pool.as_deref() {
                            cimmeria_names::reload(pool).await;
                        }
                        engine = content::build_engine(db_pool.as_deref()).await;
                        tracing::info!(chains = engine.chain_count(), "Content engine reloaded");
                    }
                    Some(msg) => super::base_messages::handle_base_message(msg, tx, &mut space_mgr, &engine, &spawn_records).await,
                    None => {
                        tracing::info!("Cell service channel closed — shutting down");
                        break;
                    }
                }
            }
            // Gameplay first: the precondition is checked each time round
            // the loop, so a label question is taken only when no gameplay
            // message is queued. The arm is never polled otherwise. Each
            // answer is bounded (ENTITY_LABEL_QUERY_CAP hash lookups) and is
            // skipped when the ingest already gave up.
            req = next_label_request(labels_rx), if rx.is_empty() => {
                if let Some(req) = req {
                    space_mgr.answer_entity_labels(req);
                }
            }
            scheduled = tick_interval.tick() => {
                let started = tokio::time::Instant::now();
                // NM-A25: the movement tick after a stall covers the elapsed time.
                let step_scale = last_tick_started.map_or(1.0, |prev| {
                    super::tick_timing::movement_step_scale(started.saturating_duration_since(prev))
                });
                last_tick_started = Some(started);
                // `.instrument()` wrapping `async { … }.await` — the tick
                // body awaits, so a thread-local guard from `.entered()`
                // would silently fall off across runtime thread switches.
                use tracing::Instrument;
                let tick_span = tracing::debug_span!(
                    "cell.tick",
                    tick = aoi_tick_counter,
                );
                async {
                    super::ticks::run_aoi_tick(tx, &mut space_mgr).await;

                    aoi_tick_counter = aoi_tick_counter.wrapping_add(1);

                // Promote pending reloads whose warmup deadline has elapsed.
                // Runs before NPC movement so any onStatUpdate from the refill
                // is delivered in the same tick as other AoI-driven updates.
                super::ticks::reload_completion_tick(tx, &mut space_mgr).await;

                // Fire deferred holster for any player whose
                // out-of-combat grace window has elapsed (Phase 3 of
                // ). Cheap — the inner filter short-circuits to
                // the empty set unless someone just exited combat.
                super::ticks::holster_timer_tick(tx, &mut space_mgr).await;
                crate::cell::combat::engage_music::engage_music_tick(tx, &mut space_mgr, engage_music_on).await;

                // Promote pending reload-while-holstered (Phase A → B):
                // any player whose draw animation has had time to play
                // gets the actual reload kicked off now. Cheap, same
                // filter shape as the holster tick.
                super::ticks::pending_reload_tick(tx, &mut space_mgr).await;

                // Promote queued attack-while-holstered: any player
                // whose draw window has elapsed gets the deferred
                // ability dispatched. Same filter shape — short-circuits
                // when the queue is empty.
                super::ticks::pending_attack_tick(tx, &mut space_mgr, &engine).await;

                // Ability warmups (AT-10): interrupt any caster that moved
                // off the spot, then fire every cast whose warmup has
                // expired. Walks `pending_casts`, so it short-circuits when
                // nobody is warming up.
                crate::cell::abilities::warmup_tick(tx, &mut space_mgr, &content::EngineEvents(&engine))
                    .await;

                // Fire any content-engine action deferred by
                // `content_actions.delay_ms > 0` (C08a) whose delay has
                // elapsed — e.g. "play a sequence, then N ms later, show
                // a dialog". Same tick-drain shape as the two calls
                // above; short-circuits when the queue is empty.
                content::deferred_content_action_tick(tx, &mut space_mgr, &engine).await;
                content::letter_turn_in_retry_tick(tx, &mut space_mgr);

                // Open any stargate whose dial timer has elapsed: fires
                // `Stargate_MakeGate` to the dialer and their witnesses
                // and makes the gate crossable. Same tick-drain shape;
                // short-circuits when nobody is dialling.
                super::super::gate_travel::gate_dial_tick(tx, &mut space_mgr).await;

                // Run the deferred world transition for any stargate
                // crossing whose post-crossing cinematic hold (NA35) has
                // elapsed — `Stargate_CrossGate`/`onStargatePassage`
                // already went out and the traveller's movement is
                // locked; this is what actually issues `RESET_ENTITIES`.
                // Same tick-drain shape; short-circuits when nobody is
                // mid-crossing.
                super::super::gate_travel::crossing_tick(tx, &mut space_mgr).await;

                // Plugin hooks at this stage (#962): the duel tick (SS-D1)
                // expires unanswered challenges, engages duels whose countdown
                // has run out and runs the safety ends. Returns at once when
                // nobody is duelling.
                space_mgr
                    .plugins()
                    .clone()
                    .run_tick(TickStage::AfterGateCrossing, tx, &mut space_mgr)
                    .await;

                // Drive the server-side auto-cycle loop: re-fire any
                // armed player's stashed ability against the LIVE
                // current_target_id whenever its cooldown has cleared.
                // Cooldown gate is the rate limiter; the eligibility
                // filter short-circuits when nobody is auto-cycling.
                // Engine is threaded for the kill-credit hook:
                // loop-driven kills against quest-tagged NPCs fire
                // `EntityDeath` so KillCount missions advance via the
                // same content-engine path as manual right-click kills.
                super::ticks::auto_cycle_tick(tx, &mut space_mgr, &engine).await;

                // Promote queued bandolier slot swap: any player whose
                // Item_Unequip animation window has elapsed gets the
                // deferred slot change finalized (active slot update +
                // Item_Equip for the new weapon).
                super::ticks::pending_slot_swap_tick(tx, &mut space_mgr).await;

                // Drive ring transporter timers (hide / warmup / cooldown).
                // Each transporter holds its own deadlines; this tick fires
                // the transitions and dispatches their effects.
                super::super::ring_transport::run_tick_with_engine(
                    tx, &mut space_mgr, &engine,
                ).await;

                // Plugin hooks at this stage (#962): the owner-teardown
                // sweeps. The pets plugin despawns pets whose owner is gone,
                // dead or in another space here (issue #570, PT-01), the
                // self-healing layer under every owner-teardown path.
                space_mgr
                    .plugins()
                    .clone()
                    .run_tick(TickStage::AfterRingTransport, tx, &mut space_mgr)
                    .await;

                // Deployables (Phase 0): remove any whose owner died, left
                // or changed space, or whose lifetime ran out, then fire the
                // pulses that are due. Returns at once when none is live.
                crate::cell::abilities::deployable_tick(
                    tx,
                    &mut space_mgr,
                    &content::EngineEvents(&engine),
                )
                .await;

                // Owner buffs on pets run out, and To The Death kills its
                // pet (PT-08). After the sweep, so a pet whose owner left is
                // already gone; returns at once when no pet is buffed.
                crate::cell::abilities::owner_pet_tick(tx, &mut space_mgr).await;

                // Timed stat buffs (the consumable stimpacks) run out, and
                // the duration icons they owe go to the client. Returns at
                // once when no entity has one.
                crate::cell::effects::stat_buff_tick(tx, &mut space_mgr).await;

                // Plugin hooks at this stage (#962): sends that must follow
                // the AoI tick's CREATE_ENTITY. The pets plugin sends a
                // summoned pet's arrival VFX (PT-03) once its owner
                // witnesses it.
                space_mgr
                    .plugins()
                    .clone()
                    .run_tick(TickStage::AfterStatBuffs, tx, &mut space_mgr)
                    .await;

                // NPC movement runs every AoI tick (100ms) for smooth pathing; after a
                // stall one tick steps the elapsed time, capped (NM-A25).
                super::ticks::npc_movement_tick_scaled(&mut space_mgr, step_scale);
                super::npc_ai::facing_tick(&mut space_mgr);
                // NA02 detectors over every NPC (running in place, ...).
                super::npc_ai::detectors::movement::after_movement_tick(
                    &mut space_mgr,
                    std::time::Instant::now(),
                );

                // NPC AI runs every 20th AoI tick (2 seconds at 100ms intervals)
                if aoi_tick_counter.is_multiple_of(20) {
                    super::npc_ai::npc_ai_tick(tx, &mut space_mgr, &content::EngineEvents(&engine)).await;
                }

                // Retry sweep for NPCs with a pending `ai_retry_at`
                // deadline — runs every AoI tick (100ms) so a
                // `handle_use_ability` launch failure can drive a 500ms
                // retry instead of waiting up to 2 seconds for the
                // natural cadence. The sweep iterates only
                // `space_mgr.pending_ai_retries`, the NPCs with a scheduled
                // retry, so the per-tick cost is O(pending), usually zero,
                // and an empty set returns at once. See
                // `npc_ai::npc_ai_retry_sweep` for the rationale.
                super::npc_ai::npc_ai_retry_sweep(tx, &mut space_mgr, &content::EngineEvents(&engine)).await;
                // NM-A17: land NPC projectiles that have arrived.
                crate::cell::abilities::drain_due_hits(tx, &mut space_mgr, std::time::Instant::now()).await;

                // In-combat player vitals sample (`vitals` `combat_sample`),
                // every 2 s; see `ticks::vitals` for the budget.
                if aoi_tick_counter.is_multiple_of(super::ticks::VITALS_SAMPLE_EVERY_TICKS) {
                    super::ticks::vitals_sample_tick(&mut space_mgr);
                }

                // Out-of-combat HP/focus regen — 1 Hz (every 10th 100ms tick).
                // Cadence is wired here so the per-call delta in `regen_tick`
                // can stay "points per second" without an internal time check.
                if aoi_tick_counter.is_multiple_of(10) {
                    super::ticks::regen_tick(tx, &mut space_mgr).await;
                    // NPC respawn promotion — also 1 Hz. Cadence here
                    // because respawn timers are second-granular; the
                    // scan filter on `ai_state == Dead` short-circuits
                    // when no NPC is currently waiting to come back.
                    // See `ticks::npc_respawn` for the full state +
                    // wire-burst sequence.
                    super::ticks::npc_respawn_tick(tx, &mut space_mgr).await;
                    // Encounter ownership (NM-O03d): a hold ends when its owner
                    // is out of range past the expiry, or its NPC holder is gone.
                    cimmeria_cell_world::cell::ownership::ownership_sweep_tick(&mut space_mgr, std::time::Instant::now());
                    // Lab dummies (AB-L2, D-AU6) whose 10 minutes are up.
                    // Returns at once when none is standing.
                    crate::cell::console::abilities::lab_dummy_tick(tx, &mut space_mgr).await;
                    // `.spawnrandom` batches (CH-13) whose copies did not
                    // all answer in time report what they have. Returns at
                    // once when none is open.
                    crate::cell::console::spawn_batch::spawn_batch_tick(tx, &mut space_mgr).await;
                    // Training dummies (D-DA7) get no AI turn and so no
                    // leash: one whose fight went quiet lets its attackers
                    // out of combat here.
                    crate::cell::combat::training_dummy_combat_tick(tx, &mut space_mgr).await;
                    // Cover-detection — also 1 Hz. Scans every player for
                    // proximity to loaded cover sets; fires
                    // OnPlayerEnteredCover / OnPlayerLeftCover /
                    // OnPlayerInCoverDuration on transitions. Short-
                    // circuits when no cover data was loaded at startup.
                    super::ticks::cover_detection_tick(tx, &mut space_mgr, &engine).await;
                    // Occluder paging (NA27) — also 1 Hz. Unpacks the
                    // line-of-sight pages near each player and drops the
                    // rest; a world with no `.occ` has nothing to do.
                    space_mgr.refresh_occluder_residency();
                    // Crafting stations in reach — also 1 Hz. One
                    // grid query per player; reports only changes, which
                    // drive the base's `onUpdateCraftingOptions`. The gate
                    // itself is recomputed per request, so the cadence
                    // only affects the window's label.
                    super::ticks::crafting_station_tick(tx, &mut space_mgr).await;
                }

                // Channel-interrupt-on-movement sweep — BEFORE the
                // pulse tick so cancelled channels don't fire one
                // last pulse on this same tick. Short-circuits when
                // no entity has any active channels.
                super::super::effects::channel_interrupt_on_movement_tick(
                    tx,
                    &mut space_mgr,
                )
                .await;

                // Active-effect pulsing — DoT / HoT / timed debuff
                // pulses fire whenever their per-instance schedule
                // elapses. Runs every AoI tick (100ms) so pulse
                // intervals down to 0.1s resolve correctly. The
                // entity filter inside the tick short-circuits when
                // nobody has any active effects — cheap on idle
                // worlds.
                super::super::effects::effect_pulse_tick(
                    &content::EngineEvents(&engine),
                    tx,
                    &mut space_mgr,
                )
                .await;

                // Safety drain for the `entity_health_below` queue. Every
                // damage path drains its own samples at the seam (see
                // `content::fire_pending_health_below`); this bounds how
                // long a sample from a path that forgot to — or from a
                // content action that dealt damage from inside a chain —
                // can sit unfired. Cheap: an empty queue returns before
                // touching the engine.
                super::super::content::fire_pending_health_below(
                    &engine,
                    tx,
                    &mut space_mgr,
                )
                .await;

                // `player_entered_combat` (CS-03): the threat seam queues a
                // player whose BSF_InCombat just went on; fire the chains
                // here. An empty queue returns before touching the engine.
                super::super::content::fire_pending_combat_entries(
                    &engine,
                    tx,
                    &mut space_mgr,
                )
                .await;
                }
                .instrument(tick_span)
                .await;
                let tick = aoi_tick_counter;
                timing.note_tick(
                    tick,
                    tick.is_multiple_of(20),
                    started.saturating_duration_since(scheduled),
                    started.elapsed(),
                    std::time::Instant::now(),
                );
            }
        }
    }

    tracing::debug!("Cell service message loop exited");
}

/// The next label question, or `None` once the ingest's sender is gone,
/// after which the arm never fires again. With no channel, never ready.
async fn next_label_request(
    rx: &mut Option<mpsc::Receiver<EntityLabelsRequest>>,
) -> Option<EntityLabelsRequest> {
    let Some(r) = rx.as_mut() else {
        return std::future::pending().await;
    };
    let req = r.recv().await;
    if req.is_none() {
        *rx = None;
    }
    req
}
