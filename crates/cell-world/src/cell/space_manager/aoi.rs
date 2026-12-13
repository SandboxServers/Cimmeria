//! Area-of-Interest computation.
//!
//! Each tick, we walk every player in every space and diff their previous
//! witness set against the current set of nearby entities. The resulting
//! `EnteredAoI` / `LeftAoI` / `EntityMoved` events are forwarded to the
//! BaseService for client dispatch.

use crate::cell::duel::DuelResources;
use std::collections::{HashMap, HashSet};

use cimmeria_common::EntityId;
use cimmeria_entity::cell_entity::{phase_visible, viewer_phases};

use super::super::messages::CellToBaseMsg;
use super::{EntityNames, SpaceManager};

/// A witness's per-template interaction entries
/// (`CellEntity::available_interactions`).
type PlayerInteractions = HashMap<i32, Vec<(i32, Option<i32>, i64)>>;

impl SpaceManager {
    /// Compute AoI changes for all players across all spaces.
    ///
    /// Returns a list of `CellToBaseMsg` events: `EnteredAoI`, `LeftAoI`, `EntityMoved`.
    pub fn compute_aoi_changes(&mut self) -> Vec<CellToBaseMsg> {
        let mut events = Vec::new();
        // Iterate by id (not `values_mut`) so the per-player body can re-borrow
        // `self.spaces` through the shared helper.
        let space_ids: Vec<u32> = self.spaces.keys().copied().collect();
        for space_id in space_ids {
            let player_ids: Vec<u32> = match self.spaces.get(&space_id) {
                Some(s) if !s.players.is_empty() => s.players.iter().copied().collect(),
                _ => continue,
            };
            for player_id in player_ids {
                self.compute_player_aoi(space_id, player_id, &mut events);
            }
        }
        events
    }

    /// Compute AoI changes for a **single** player immediately, without waiting
    /// for the next AoI tick.
    ///
    /// Called from the `ConnectEntity` handler so a newly-connected player is
    /// introduced to every entity already in range right away. Without this,
    /// the `tokio::select!` in the cell loop can run an AoI tick *before*
    /// `connect_entity` adds the player to `space.players` — that tick hits the
    /// `space.players.is_empty()` guard in [`Self::compute_aoi_changes`] and
    /// skips the whole space, leaving NPCs that were spawned during instance
    /// creation (e.g. the Castle_CellBlock stasis-room corpses) un-introduced
    /// until a later tick or a relog. Updating the witness set here makes the
    /// follow-up ticks idempotent (no double `EnteredAoI`).
    pub fn compute_aoi_changes_for_player(&mut self, player_id: u32) -> Vec<CellToBaseMsg> {
        let mut events = Vec::new();
        if let Some(space_id) = self.entity_space.get(&player_id).copied() {
            self.compute_player_aoi(space_id, player_id, &mut events);
        }
        events
    }

    /// The full AoI-enter introduction of `entity_id` to `witness_id`:
    /// `EnteredAoI` (CREATE_ENTITY + the createOnClient cascade on the base)
    /// followed by the per-witness replays the AoI tick sends after it.
    ///
    /// This is the same event list [`Self::compute_aoi_changes`] emits when
    /// the entity first enters the witness's view. It is public so a caller
    /// that must rebuild the entity on a client that already has it (an NPC
    /// respawn: the corpse's ragdoll only goes away when the pawn is rebuilt)
    /// sends exactly what a fresh witness gets. The caller is responsible
    /// for a preceding `LeftAoI`; this does not touch the witness set.
    ///
    /// Empty when either entity is unknown or they are in different spaces.
    pub fn introduction_events(&self, witness_id: u32, entity_id: u32) -> Vec<CellToBaseMsg> {
        let mut events = Vec::new();
        let Some(space_id) = self.entity_space.get(&witness_id).copied() else {
            return events;
        };
        if self.entity_space.get(&entity_id) != Some(&space_id) {
            return events;
        }
        let Some(interactions) = self
            .spaces
            .get(&space_id)
            .and_then(|s| s.entities.get(&witness_id))
            .map(|w| w.available_interactions.clone())
        else {
            return events;
        };
        self.push_introduction(space_id, witness_id, entity_id, &interactions, &mut events);
        events
    }

    /// Push the introduction of `eid` to `player_id` onto `events`. Shared by
    /// the AoI diff and [`Self::introduction_events`], so an entity rebuilt
    /// on a client gets byte-for-byte what a new witness gets.
    fn push_introduction(
        &self,
        space_id: u32,
        player_id: u32,
        eid: u32,
        player_interactions: &PlayerInteractions,
        events: &mut Vec<CellToBaseMsg>,
    ) {
        let Some(space) = self.spaces.get(&space_id) else {
            return;
        };
        let Some(other) = space.entities.get(&eid) else {
            return;
        };
        // Stable AoI-enter log — `aoi.entity_enter` event
        // name lets SigNoz answer "did entity X enter
        // player Y's view?" without grepping for the
        // EnteredAoI message text. Names are resolved only when the
        // line is on: this runs once per entity per AoI entry.
        if tracing::enabled!(target: "aoi.entity_enter", tracing::Level::DEBUG) {
            let names = EntityNames::of(other);
            tracing::debug!(
                target: "aoi.entity_enter",
                witness_id = player_id,
                witness_name = self.entity_label(player_id),
                entity_id = eid,
                entity_name = names.entity_name,
                template_id = names.template_id,
                template_name = names.template_name,
                space_id = space.space_id,
                world = %space.world_name,
                is_player = other.is_player,
                "AoI: entity entered witness view"
            );
        }
        let npc_data = if !other.is_player {
            // NM-J26: the NPC's melee reach rides the enter burst as
            // onMeleeRangeUpdate (method 22), in whole metres.
            let mut data = super::super::messages::NpcAoIData::from_entity(other);
            data.melee_range_m = Some(self.npc_melee_range_m(other));
            Some(data)
        } else {
            None
        };
        let player_data = other
            .is_player
            .then(|| super::super::messages::PlayerAoIData::from_entity(other));
        events.push(CellToBaseMsg::EnteredAoI {
            witness_id: player_id,
            entity_id: eid,
            space_id: space.space_id,
            class_id: other.class_id,
            position: [other.position.x, other.position.y, other.position.z],
            direction: [other.direction.x, other.direction.y, other.direction.z],
            level: other.level,
            npc_data,
            player_data,
        });
        cimmeria_observability::counter!(
            "aoi_introductions_total",
            "world" => space.world_name.clone(),
        );

        // ── createOnClient: replay an active aggression override ──
        //
        // Python `SGWMob.createOnClient` only sent
        // `onAggressionOverrideUpdate` when `aggressionOverride is
        // not None` (`deprecated/python/cell/SGWMob.py:36-41`) — a
        // faction-derived (no-override) mob sends nothing, matching
        // legacy exactly. Without this replay, a late joiner (or a
        // player who was already out of range) never learns an NPC
        // was armed/disarmed before they arrived; the AoI-enter path
        // is the only place a brand-new witness gets it. NA33:
        // docs/reverse-engineering/findings/npc-aggression-broadcast.md.
        if !other.is_player {
            if let Some(level) = other.aggro.override_level {
                events.push(CellToBaseMsg::WitnessEntityMethod {
                    witness_id: player_id,
                    entity_id: eid,
                    method_index: crate::mercury::method_idx::ON_AGGRESSION_OVERRIDE_UPDATE,
                    args: vec![level.level()],
                    entity_is_player: false,
                });
            }
        }

        // ── createOnClient: an engaged duelist's PvP flag (SS-D2) ──
        //
        // The flag is sent when the duel engages, to the duelists
        // and their witnesses at that moment. A player who comes
        // into range mid-duel gets it here, after the create, or
        // their client would show the duelist unflagged until the
        // end. The flag is presentation only (D-SS23).
        if let Some(msg) =
            crate::cell::duel::pvp_flag_on_enter(self.resources.duels(), player_id, other)
        {
            events.push(msg);
        }

        // ── createOnClient: a pet's owner-only lists (PT-01) ──
        //
        // `onPetAbilityList` / `onPetStanceList` /
        // `onPetStanceUpdate`, to the owner only; empty for any
        // other witness or entity, and for a player who only
        // reused the owner's entity id. The same helper runs on
        // the `requestEntityUpdate` re-emit, so both intro paths
        // agree.
        if let Some(witness) = space.entities.get(&player_id) {
            events.extend(crate::cell::pets::pet_create_on_client_events(
                witness, other, &self.pets,
            ));
        }

        // ── dynamicUpdate: standalone InteractionType update ──
        //
        // In the C++ server, createOnClient() sends InteractionType
        // with the entity's BASE flags (often 0). Then dynamicUpdate()
        // fires and sends InteractionType with the MERGED per-player
        // flags as a separate message. The client treats this as a
        // state change that enables right-click interaction.
        //
        // Reference: src/cellapp/base_client.cpp:455-458
        if other.has_dynamic_properties {
            if let Some(tmpl_id) = other.template_id {
                if let Some(entries) = player_interactions.get(&tmpl_id) {
                    let base = other.interaction_type_flags;
                    let merged = base | entries.iter().fold(0i64, |acc, &(_, _, f)| acc | f);
                    if merged != base {
                        tracing::info!(
                            witness_id = player_id,
                            witness_name = self.entity_label(player_id),
                            entity_id = eid,
                            entity_name = EntityNames::of(other).entity_name,
                            template_id = tmpl_id,
                            template_name = cimmeria_names::book().template(tmpl_id),
                            base,
                            merged,
                            "AoI: dynamicUpdate InteractionType (base→merged)"
                        );
                    }
                    events.push(CellToBaseMsg::WitnessEntityMethod {
                        witness_id: player_id,
                        entity_id: eid,
                        method_index: crate::mercury::method_idx::INTERACTION_TYPE,
                        args: (merged as u64).to_le_bytes().to_vec(),
                        entity_is_player: other.is_player,
                    });

                    // Make the client recompute the NPC's interactability.
                    // `onDuelEntitiesRemove` (152) ERASES the id from the
                    // local player's duel-entity set (`GamePlayer+0x16c`),
                    // a no-op for an NPC that was never in it, then forces
                    // the per-entity interaction-flags recompute. That
                    // recompute is what makes the NPC clickable; the set
                    // itself is never read by the interactability check
                    // (SS-E1 D-Q5, `duel-wire-formats.md`). So the duel's
                    // own 151/153 cannot affect this. Must arrive AFTER
                    // CREATE_ENTITY so the client can find the entity.
                    events.push(CellToBaseMsg::EntityMethodCall {
                        entity_id: player_id,
                        method_index: 152, // onDuelEntitiesRemove
                        args: (eid as i32).to_le_bytes().to_vec(),
                    });
                }
            }
        }
    }

    /// Per-player AoI diff: pushes `EnteredAoI` / `LeftAoI` / `EntityMoved`
    /// events for `player_id` in `space_id` onto `events`, then refreshes the
    /// player's witness set. Shared by [`Self::compute_aoi_changes`] (the tick)
    /// and [`Self::compute_aoi_changes_for_player`] (the connect path).
    fn compute_player_aoi(
        &mut self,
        space_id: u32,
        player_id: u32,
        events: &mut Vec<CellToBaseMsg>,
    ) {
        let Some(space) = self.spaces.get(&space_id) else {
            return;
        };
        let (player_pos, enter_radius, leave_radius, player_interactions, previous_aoi, held) =
            match space.entities.get(&player_id) {
                Some(e) => (
                    e.position,
                    e.aoi_radius,
                    e.aoi_leave_radius(),
                    e.available_interactions.clone(),
                    e.witnesses
                        .iter()
                        .map(|eid| eid.0 as u32)
                        .collect::<HashSet<u32>>(),
                    viewer_phases(e),
                ),
                None => return,
            };

        // Query the grid out to the leave radius: an entity already in
        // view stays until it is past that, one not yet in view enters
        // only inside the (shorter) enter radius. The gap between the two
        // stops an entity at the edge from leaving and being re-created
        // every tick.
        let candidates = space.space.get_entities_in_range(&player_pos, leave_radius);

        // Filter to actual AoI: all entities in range (players + NPCs)
        let mut current_aoi: HashSet<u32> = HashSet::new();
        for candidate_eid in &candidates {
            let cid = candidate_eid.0 as u32;
            if cid == player_id {
                continue; // skip self
            }
            // Exact distance check
            if let Some(other) = space.entities.get(&cid) {
                // A player's cell entity exists from `CreateEntity`, long
                // before its client has loaded the map. Keep it out of
                // everyone's AoI until it can be introduced as a player —
                // see `CellEntity::is_introducible`. Skipping (rather
                // than introducing a placeholder) matters because the
                // witness set below is what makes introduction one-shot.
                // Phase filter: a dropped member of `previous_aoi` leaves below.
                if !other.is_introducible() || !phase_visible(&held, other) {
                    continue;
                }
                let dist_sq = player_pos.distance_squared_to(&other.position);
                let radius = if previous_aoi.contains(&cid) {
                    leave_radius
                } else {
                    enter_radius
                };
                if dist_sq <= radius * radius {
                    current_aoi.insert(cid);
                }
            }
        }

        // Entered AoI: in current but not in previous
        for &eid in &current_aoi {
            if !previous_aoi.contains(&eid) {
                self.push_introduction(space_id, player_id, eid, &player_interactions, events);
            }
        }

        // Left AoI: in previous but not in current
        for &eid in &previous_aoi {
            if !current_aoi.contains(&eid) {
                if tracing::enabled!(target: "aoi.entity_leave", tracing::Level::DEBUG) {
                    let names = self.entity_names(eid);
                    tracing::debug!(
                        target: "aoi.entity_leave",
                        witness_id = player_id,
                        witness_name = self.entity_label(player_id),
                        entity_id = eid,
                        entity_name = names.entity_name,
                        template_id = names.template_id,
                        template_name = names.template_name,
                        space_id = space.space_id,
                        world = %space.world_name,
                        "AoI: entity left witness view"
                    );
                }
                events.push(CellToBaseMsg::LeftAoI {
                    witness_id: player_id,
                    entity_id: eid,
                });
                cimmeria_observability::counter!(
                    "aoi_leaves_total",
                    "world" => space.world_name.clone(),
                );
            }
        }

        // Entity moved: in both, send position updates to this witness
        // (BaseApp can diff to skip no-ops if position unchanged)
        for &eid in &current_aoi {
            if previous_aoi.contains(&eid) {
                if let Some(other) = space.entities.get(&eid) {
                    events.push(CellToBaseMsg::EntityMoved {
                        witness_id: player_id,
                        entity_id: eid,
                        space_id: space.space_id,
                        position: [other.position.x, other.position.y, other.position.z],
                        direction: [other.direction.x, other.direction.y, other.direction.z],
                        velocity: other.velocity,
                        npc_moved_since_last: (!other.is_player)
                            .then(|| self.npc_detectors.moved_last_tick(eid))
                            .flatten(),
                    });
                }
            }
        }

        // The name for the target-cleared line below, looked up before the
        // mutable borrow and only when that line is on.
        let left_target_name = if tracing::enabled!(
            target: super::target_lifetime::LOG_TARGET,
            tracing::Level::DEBUG
        ) {
            self.get_entity(player_id)
                .and_then(|e| e.current_target_id)
                .and_then(|t| u32::try_from(t).ok())
                .filter(|t| previous_aoi.contains(t) && !current_aoi.contains(t))
                .and_then(|t| self.entity_names(t).entity_name)
        } else {
            None
        };

        // The witness-set gauge moves by this player's net change, so its sum
        // over every player in a world is that world's witness-set size.
        let witness_delta = current_aoi.len() as i64 - previous_aoi.len() as i64;
        if witness_delta != 0 {
            cimmeria_observability::gauge_add!(
                "aoi_witness_set_size",
                witness_delta,
                "world" => space.world_name.clone(),
            );
        }

        // Update the witness set
        if let Some(entity) = self
            .spaces
            .get_mut(&space_id)
            .and_then(|s| s.entities.get_mut(&player_id))
        {
            // #844: a target that just left view is no longer selectable.
            // Only on the transition, so a self-target (never in the
            // witness set) is left alone.
            if let Some(t) = entity.current_target_id.and_then(|t| u32::try_from(t).ok()) {
                if previous_aoi.contains(&t) && !current_aoi.contains(&t) {
                    super::target_lifetime::drop_target_if(
                        player_id,
                        entity,
                        t,
                        left_target_name,
                        "target_left_aoi",
                    );
                }
            }
            entity.witnesses = current_aoi.iter().map(|&id| EntityId(id as i32)).collect();
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Entity ids introduced (`EnteredAoI`) to `witness` in this event batch.
    fn entered_for(events: &[CellToBaseMsg], witness: u32) -> Vec<u32> {
        events
            .iter()
            .filter_map(|e| match e {
                CellToBaseMsg::EnteredAoI {
                    witness_id,
                    entity_id,
                    ..
                } if *witness_id == witness => Some(*entity_id),
                _ => None,
            })
            .collect()
    }

    /// Regression guard for the `ConnectEntity` ↔ AoI-tick race: an AoI tick
    /// that runs before `connect_entity` must NOT introduce anything (the
    /// player isn't in `space.players` yet), and the connect-path AoI compute
    /// must introduce every in-range NPC immediately — with no double-introduce
    /// on the following tick.
    #[test]
    fn connect_introduces_aoi_without_waiting_for_tick() {
        let mut mgr = SpaceManager::new(1);
        let xml = r#"<?xml version="1.0"?><Spaces><Space WorldName="Agnos" Instanced="false" MinX="-100" MaxX="100" MinY="-100" MaxY="100" /></Spaces>"#;
        let cxml = r#"<?xml version="1.0"?><Spaces><Space WorldName="Agnos" /></Spaces>"#;
        mgr.parse_spaces_xml(xml).unwrap();
        mgr.create_startup_spaces(cxml).unwrap();

        // Player created but NOT connected (mirrors the window after
        // CreateEntity but before ConnectEntity is processed).
        let player = 1u32;
        mgr.create_entity(player, "Agnos", [0.0, 0.0, 0.0], [0.0; 3])
            .unwrap();
        // Two near-colocated corpses in range (the stasis-room shape).
        let body1 = mgr.allocate_npc_id();
        mgr.spawn_npc(body1, "Agnos", [5.0, 0.0, 5.0], [0.0; 3])
            .unwrap();
        let body2 = mgr.allocate_npc_id();
        mgr.spawn_npc(body2, "Agnos", [6.0, 0.0, 6.0], [0.0; 3])
            .unwrap();

        // 1. The racing tick: player not yet in space.players → space skipped.
        let pre = mgr.compute_aoi_changes();
        assert!(
            entered_for(&pre, player).is_empty(),
            "no introductions before connect (space.players empty)"
        );

        // 2. Connect → immediate introduction of both bodies (the fix).
        mgr.connect_entity(player);
        let on_connect = mgr.compute_aoi_changes_for_player(player);
        let mut entered = entered_for(&on_connect, player);
        entered.sort_unstable();
        assert!(
            entered.contains(&body1) && entered.contains(&body2),
            "both bodies must be introduced on connect, got {entered:?}"
        );

        // 3. Idempotent: the next full tick must NOT re-introduce them.
        let next = mgr.compute_aoi_changes();
        assert!(
            entered_for(&next, player).is_empty(),
            "no double-introduction on the following tick"
        );
    }

    /// The AoI counters move with the `EnteredAoI` / `LeftAoI` events the
    /// same call returns: one `aoi_introductions_total` per introduction and
    /// one `aoi_leaves_total` per leave. A world name unique to this test
    /// keeps the process-wide counters it reads apart from the other tests.
    #[test]
    fn aoi_counters_match_compute_aoi_changes() {
        cimmeria_observability::testing::install();
        let world = "AoiCounterTest";
        let mut mgr = SpaceManager::new(1);
        let xml = format!(
            r#"<?xml version="1.0"?><Spaces><Space WorldName="{world}" Instanced="false" MinX="-100" MaxX="100" MinY="-100" MaxY="100" /></Spaces>"#
        );
        let cxml =
            format!(r#"<?xml version="1.0"?><Spaces><Space WorldName="{world}" /></Spaces>"#);
        mgr.parse_spaces_xml(&xml).unwrap();
        mgr.create_startup_spaces(&cxml).unwrap();

        let player = 1u32;
        mgr.create_entity(player, world, [0.0, 0.0, 0.0], [0.0; 3])
            .unwrap();
        let body = mgr.allocate_npc_id();
        mgr.spawn_npc(body, world, [5.0, 0.0, 5.0], [0.0; 3])
            .unwrap();
        mgr.connect_entity(player);

        let labels = [("world", world)];
        let intro_before =
            cimmeria_observability::testing::counter_total("aoi_introductions_total", &labels);
        let leave_before =
            cimmeria_observability::testing::counter_total("aoi_leaves_total", &labels);

        // Enter: the body comes into view of the connected player.
        let entered_events = mgr.compute_aoi_changes_for_player(player);
        let entered = entered_events
            .iter()
            .filter(|e| matches!(e, CellToBaseMsg::EnteredAoI { .. }))
            .count() as u64;
        assert_eq!(entered, 1, "the body must be introduced once");
        let intro_delta =
            cimmeria_observability::testing::counter_total("aoi_introductions_total", &labels)
                - intro_before;
        assert_eq!(intro_delta, entered, "one counter tick per introduction");

        // Leave: the body is gone, so the next tick takes it out of view.
        mgr.destroy_entity(body);
        let left_events = mgr.compute_aoi_changes();
        let left = left_events
            .iter()
            .filter(|e| matches!(e, CellToBaseMsg::LeftAoI { .. }))
            .count() as u64;
        assert_eq!(left, 1, "the vanished body must leave the player's view");
        let leave_delta =
            cimmeria_observability::testing::counter_total("aoi_leaves_total", &labels)
                - leave_before;
        assert_eq!(leave_delta, left, "one counter tick per leave");
    }

    /// Destroying a player with a witness set takes that set's size off the
    /// `aoi_witness_set_size` gauge, since no final AoI diff reports it. The
    /// world's gauge nets back to where it started.
    #[test]
    fn destroying_a_player_drops_its_witness_share_from_the_gauge() {
        cimmeria_observability::testing::install();
        let world = "AoiGaugeDestroyTest";
        let mut mgr = SpaceManager::new(1);
        let xml = format!(
            r#"<?xml version="1.0"?><Spaces><Space WorldName="{world}" Instanced="false" MinX="-100" MaxX="100" MinY="-100" MaxY="100" /></Spaces>"#
        );
        let cxml =
            format!(r#"<?xml version="1.0"?><Spaces><Space WorldName="{world}" /></Spaces>"#);
        mgr.parse_spaces_xml(&xml).unwrap();
        mgr.create_startup_spaces(&cxml).unwrap();

        let player = 1u32;
        mgr.create_entity(player, world, [0.0, 0.0, 0.0], [0.0; 3])
            .unwrap();
        for pos in [[5.0, 0.0, 5.0], [6.0, 0.0, 5.0], [5.0, 0.0, 6.0]] {
            let body = mgr.allocate_npc_id();
            mgr.spawn_npc(body, world, pos, [0.0; 3]).unwrap();
        }
        mgr.connect_entity(player);

        let labels = [("world", world)];
        let gauge_before =
            cimmeria_observability::testing::gauge_total("aoi_witness_set_size", &labels);
        mgr.compute_aoi_changes_for_player(player);
        let witnessed = mgr.get_entity(player).map_or(0, |e| e.witnesses.len()) as i64;
        assert_eq!(witnessed, 3, "all three bodies must be in the witness set");
        let gauge_tick =
            cimmeria_observability::testing::gauge_total("aoi_witness_set_size", &labels)
                - gauge_before;
        assert_eq!(gauge_tick, witnessed, "the tick adds the witness share");

        mgr.destroy_entity(player);
        let gauge_after =
            cimmeria_observability::testing::gauge_total("aoi_witness_set_size", &labels)
                - gauge_before;
        assert_eq!(
            gauge_after, 0,
            "destroy drops the share, netting the gauge to 0"
        );
    }

    /// Disconnecting a player clears its own witness set and the copy of it
    /// that each observer held, without an AoI diff. The gauge drops by both,
    /// so it ends at the sum of the surviving witness sets.
    #[tokio::test]
    async fn disconnecting_a_player_drops_its_share_and_its_observers_copies() {
        cimmeria_observability::testing::install();
        let world = "AoiGaugeDisconnectTest";
        let mut mgr = SpaceManager::new(1);
        let xml = format!(
            r#"<?xml version="1.0"?><Spaces><Space WorldName="{world}" Instanced="false" MinX="-100" MaxX="100" MinY="-100" MaxY="100" /></Spaces>"#
        );
        let cxml =
            format!(r#"<?xml version="1.0"?><Spaces><Space WorldName="{world}" /></Spaces>"#);
        mgr.parse_spaces_xml(&xml).unwrap();
        mgr.create_startup_spaces(&cxml).unwrap();

        let (observer, leaver) = (1u32, 2u32);
        mgr.create_entity(observer, world, [0.0, 0.0, 0.0], [0.0; 3])
            .unwrap();
        mgr.create_entity(leaver, world, [1.0, 0.0, 1.0], [0.0; 3])
            .unwrap();
        mgr.connect_entity(observer);
        mgr.connect_entity(leaver);

        let labels = [("world", world)];
        let gauge_before =
            cimmeria_observability::testing::gauge_total("aoi_witness_set_size", &labels);
        mgr.compute_aoi_changes();
        let sees_leaver = mgr
            .get_entity(observer)
            .is_some_and(|e| e.witnesses.contains(&EntityId(leaver as i32)));
        assert!(sees_leaver, "the observer must hold the leaver in its set");
        let gauge_tick =
            cimmeria_observability::testing::gauge_total("aoi_witness_set_size", &labels)
                - gauge_before;
        assert_eq!(gauge_tick, 2, "each player's set holds the other");

        let (tx, _rx) = tokio::sync::mpsc::channel(64);
        mgr.disconnect_entity(leaver, &tx).await;
        let observer_set = mgr.get_entity(observer).map_or(0, |e| e.witnesses.len());
        assert_eq!(
            observer_set, 0,
            "the leaver is gone from the observer's set"
        );
        let gauge_after =
            cimmeria_observability::testing::gauge_total("aoi_witness_set_size", &labels)
                - gauge_before;
        assert_eq!(
            gauge_after, observer_set as i64,
            "the gauge ends at the surviving witness sets"
        );
    }
}
