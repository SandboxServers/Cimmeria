//! Read-only accessors over the space/entity tables.
//!
//! Includes [`SpaceManager::find_online_player_by_name`], the CellApp-wide
//! exact-match name resolver that the GM travel commands (`.goto`,
//! `.summon`) resolve their target player through.

use cimmeria_common::EntityId;
use cimmeria_entity::cell_entity::{CellEntity, PlayerIdentity};

use super::{RegionData, SpaceManager};

/// Outcome of [`SpaceManager::find_online_player_by_name`].
///
/// The three non-success shapes are deliberately distinct variants rather
/// than a flat `Option`, because legacy produced two *different* GM error
/// strings for the two failure modes — `"Player is not available on this
/// CellApp"` (the name isn't in the roster at all) versus `"Player is not
/// on any reachable space"` (the name resolved, but the player isn't bound
/// to a space) — see `deprecated/python/cell/commands/Player.py:298-341`.
/// Collapsing them would force the command adapters to invent a single
/// message and lose that distinction.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum PlayerNameLookup {
    /// Exactly one online player carries this name and is currently bound
    /// to a loaded space. `space_id` is that player's *actual* instance —
    /// callers performing a transfer must use this id rather than
    /// re-resolving the world name, or they'll join the wrong instance of
    /// an instanced world.
    Found { entity_id: u32, space_id: u32 },
    /// Exactly one entity carries this name, but it is not registered in
    /// its space's player set — the cell-side analogue of legacy's
    /// `destination.space is None`. See the reachability note on
    /// [`SpaceManager::find_online_player_by_name`].
    InTransition { entity_id: u32 },
    /// No entity on this CellApp carries this name (case-sensitive).
    NotFound,
    /// More than one entity carries this name. Character names are unique
    /// in this system, so this is an invariant violation, not a normal
    /// path — the lookup refuses to pick one rather than resolving
    /// nondeterministically (the scan walks `HashMap`s, so "the first
    /// match" is not stable across runs). Ids are sorted ascending.
    Ambiguous { entity_ids: Vec<u32> },
}

impl SpaceManager {
    /// The stable `(account_id, player_id)` log correlator for an entity.
    ///
    /// This is the cell-side entry point for the identity-propagation
    /// convention (`docs/architecture/instrumentation-discipline.md` §Rule 5):
    /// every cell log that describes something a *player* did resolves the
    /// pair through here and passes both halves into `tracing` as `Option`s.
    ///
    /// Returns [`PlayerIdentity::UNKNOWN`] for an NPC and for an entity id
    /// that doesn't resolve — in both cases the caller emits no identity
    /// fields at all, which is the correct outcome: an unresolvable id has
    /// no identity to report, and inventing a `0` sentinel would be
    /// indistinguishable from a real account in a log query.
    ///
    /// Cheap enough for warn/debug-level call sites (one `HashMap` hop via
    /// `entity_space` plus one into the space's entity map), but it is still
    /// a lookup — don't call it unconditionally on a per-tick hot path;
    /// resolve it inside the branch that actually logs.
    pub fn player_identity(&self, entity_id: u32) -> PlayerIdentity {
        self.get_entity(entity_id)
            .map_or(PlayerIdentity::UNKNOWN, CellEntity::identity)
    }

    /// Return all active spaces as (space_id, world_name) pairs.
    pub fn all_spaces(&self) -> Vec<(u32, String)> {
        self.spaces
            .values()
            .map(|s| (s.space_id, s.world_name.clone()))
            .collect()
    }

    /// Number of loaded world definitions.
    pub fn world_count(&self) -> usize {
        self.worlds.len()
    }

    /// Number of active space instances.
    pub fn space_count(&self) -> usize {
        self.spaces.len()
    }

    /// Can a traveller be delivered to `world_name` on this cell?
    ///
    /// The same two cases [`Self::find_or_create_space`] accepts: a
    /// non-instanced world with a startup space (listed in
    /// `cell_spaces.xml`), or a world `spaces.xml` marks instanced while this
    /// cell still has a space id to give a new instance. Anything
    /// else — most of the 2009 gate list (Hebridan, Pen-Lai, Asgard High
    /// Council, ...), which has a `resources.worlds` row but no map this
    /// server loads — makes `find_or_create_space` fail *after* the
    /// traveller's cell entity is gone, so a caller choosing destinations
    /// asks first.
    pub fn world_is_enterable(&self, world_name: &str) -> bool {
        self.world_spaces.contains_key(world_name)
            || (self.is_world_instanced(world_name) && self.has_space_id_left())
    }

    /// Every world [`Self::world_is_enterable`] accepts, sorted. Sent to the
    /// base at startup (`CellToBaseMsg::EnterableWorlds`), where character
    /// creation checks a start profile's world against it.
    pub fn enterable_worlds(&self) -> Vec<String> {
        let mut out: Vec<String> = self
            .worlds
            .keys()
            .filter(|w| self.world_is_enterable(w))
            .cloned()
            .collect();
        out.sort_unstable();
        out
    }

    /// Look up the space_id for a world name.
    pub fn space_id_for_world(&self, world_name: &str) -> Option<u32> {
        self.world_spaces.get(world_name).copied()
    }

    /// Resolve a caller-supplied world name to its canonical `spaces.xml`
    /// spelling, ignoring case. Returns `None` when no world matches.
    ///
    /// Every keyed lookup in this module (`worlds`, `world_spaces`,
    /// `SpaceInstance::world_name`) is exact and case-sensitive, because
    /// the names come from `spaces.xml` and are compared against each
    /// other. A *typed* world name does not have that guarantee: a GM
    /// entering `.gotolocation harset 10 0 10` gets `"Unable to find
    /// world: harset"` even though `Harset` is right there in the table,
    /// with no hint that only the capital H was wrong. Command paths
    /// canonicalise through here first and use the returned spelling for
    /// everything downstream, so the exact-match invariant the rest of the
    /// module relies on is preserved.
    ///
    /// The scan is linear over the world table (~two dozen entries, once
    /// per travel command) — not worth a second index.
    pub fn canonical_world_name(&self, world_name: &str) -> Option<&str> {
        if let Some((name, _)) = self.worlds.get_key_value(world_name) {
            return Some(name.as_str());
        }
        self.worlds
            .keys()
            .find(|k| k.eq_ignore_ascii_case(world_name))
            .map(String::as_str)
    }

    /// World name of a currently-loaded space instance, or `None` if no such
    /// instance is loaded.
    pub fn world_name_for_space(&self, space_id: u32) -> Option<&str> {
        self.spaces.get(&space_id).map(|s| s.world_name.as_str())
    }

    /// Resolve the "first/default loaded instance" of `world_name` (D15).
    ///
    /// - Non-instanced world: its single startup space.
    /// - Instanced world: the lowest-numbered currently-loaded instance.
    ///   Space ids are allocated monotonically (`allocate_space_id`), so
    ///   "lowest id" == "oldest live instance" and is deterministic —
    ///   `self.spaces` is a `HashMap`, so picking "any" entry would make the
    ///   destination vary run to run.
    /// - `None` when the world has no loaded instance at all (an instanced
    ///   world with nobody in it). Callers treat that as "let the create path
    ///   allocate a fresh instance", not as an error.
    pub fn default_space_for_world(&self, world_name: &str) -> Option<u32> {
        if let Some(&space_id) = self.world_spaces.get(world_name) {
            return Some(space_id);
        }
        self.spaces
            .values()
            .filter(|s| s.world_name == world_name)
            .map(|s| s.space_id)
            .min()
    }

    /// Get a mutable reference to a cell entity by its entity ID.
    ///
    /// Searches across all spaces using the entity→space index.
    pub fn get_entity_mut(&mut self, entity_id: u32) -> Option<&mut CellEntity> {
        let &space_id = self.entity_space.get(&entity_id)?;
        let space = self.spaces.get_mut(&space_id)?;
        space.entities.get_mut(&entity_id)
    }

    /// Get an immutable reference to a cell entity by its entity ID.
    pub fn get_entity(&self, entity_id: u32) -> Option<&CellEntity> {
        let &space_id = self.entity_space.get(&entity_id)?;
        let space = self.spaces.get(&space_id)?;
        space.entities.get(&entity_id)
    }

    /// Get the world name for an entity's current space.
    pub fn get_entity_world_name(&self, entity_id: u32) -> Option<String> {
        let &space_id = self.entity_space.get(&entity_id)?;
        let space = self.spaces.get(&space_id)?;
        Some(space.world_name.clone())
    }

    /// Numeric `resources.worlds.world_id` for a world name, or `None` if
    /// the world is unknown or was never stamped (see
    /// [`SpaceManager::stamp_world_ids`]).
    pub fn world_id_for_world(&self, world_name: &str) -> Option<i32> {
        self.worlds.get(world_name)?.world_id
    }

    /// Numeric `resources.worlds.world_id` of the world an entity is
    /// currently in.
    ///
    /// Deliberately *not* `space_id`: a space id is a runtime instance
    /// handle (`(cell_id << 16) | local_index`) and several live instances
    /// of one world share a single world id. Read by the content engine's
    /// `world` condition via `populate_world_context`, and the value the
    /// client's `getWorldInfo` index space uses.
    pub fn get_entity_world_id(&self, entity_id: u32) -> Option<i32> {
        let &space_id = self.entity_space.get(&entity_id)?;
        let space = self.spaces.get(&space_id)?;
        self.world_id_for_world(&space.world_name)
    }

    /// Get the `space_id` for an entity's current space.
    ///
    /// Use this when constructing a `CellToBaseMsg` (or other space-keyed
    /// payload) for an entity outside the normal AoI tick path.
    pub fn get_entity_space_id(&self, entity_id: u32) -> Option<u32> {
        self.entity_space.get(&entity_id).copied()
    }

    /// Get the objectives for a given step from the step_objectives cache.
    ///
    /// Returns an empty vec if the step has no objectives in the cache.
    pub fn get_step_objectives(
        &self,
        step_id: i32,
    ) -> Vec<super::super::spawner::MissionObjectiveDef> {
        self.step_objectives
            .get(&step_id)
            .cloned()
            .unwrap_or_default()
    }

    /// Look up a registered region by its runtime ID.
    pub fn get_region(&self, runtime_id: u32) -> Option<&RegionData> {
        self.regions.get(&runtime_id)
    }

    /// Return all registered regions for a given world name.
    pub fn regions_for_world(&self, world_name: &str) -> Vec<&RegionData> {
        self.regions
            .values()
            .filter(|r| r.world_name == world_name)
            .collect()
    }

    /// Collect all NPC entity IDs (class_id=0x04, not players) across all spaces.
    ///
    /// Pets (SGWPet, 0x05) are deliberately **not** here (A-22). The callers
    /// are the player AoE and cone target sweeps, the respawn tick, cover
    /// stance, the detectors sweep and GM queries: an owner's AoE must never
    /// hit its own pet, and the respawn tick must never resurrect one. Code
    /// that needs pets asks `SpaceManager::pets`.
    pub fn all_npc_entity_ids(&self) -> Vec<u32> {
        let mut ids = Vec::new();
        for space in self.spaces.values() {
            for entity in space.entities.values() {
                if !entity.is_player && entity.class_id == crate::mercury::SGWMOB_CLASS_ID {
                    ids.push(entity.entity_id.0 as u32);
                }
            }
        }
        ids
    }

    /// The NPCs the AI and movement ticks drive: every SGWMob (class 0x04),
    /// plus any SGWBeing (class 0x01) that content has put in a
    /// non-combat behaviour state (NA24, UAT-1 C).
    ///
    /// Col Marsh (template 10) is a `being`, so `set_follow` put him in
    /// `Follow` and nothing ever ticked him: the mob-only
    /// [`Self::all_npc_entity_ids`] left him out of both the AI tick and the
    /// movement tick. Most `being` templates are props (crates, consoles,
    /// corpses, elevator buttons) that sit in `Idle` with no route, and stay
    /// excluded. `Fighting` and `Leashing` are deliberately not admitted for
    /// a being: a prop must never get a fight pass (it would fire the default
    /// ability). Nothing puts a being there anyway: `generate_threat` refuses
    /// a being (NA42), so a following being that is hit stays in `Follow`.
    pub fn ai_driven_npc_entity_ids(&self) -> Vec<u32> {
        use cimmeria_entity::cell_entity::AiState;
        let mut ids = Vec::new();
        for space in self.spaces.values() {
            for e in space.entities.values() {
                if e.is_player {
                    continue;
                }
                // A training dummy (a seeded one, D-DA7, or a `.dummy`,
                // AB-L2 / D-AU6) never gets an AI turn: no attack, no
                // chase, no leash, however much threat it takes.
                if e.extensions.contains::<super::TrainingDummy>() {
                    continue;
                }
                let admitted = match e.class_id {
                    crate::mercury::SGWMOB_CLASS_ID => true,
                    // Pets think and move like mobs (A-22): without this they
                    // would never follow, fight or leash. PT-05 layers the
                    // owner-relative behaviour on top.
                    crate::mercury::SGWPET_CLASS_ID => true,
                    0x01 => matches!(
                        e.ai_state(),
                        AiState::Follow
                            | AiState::Patrol
                            | AiState::Wander
                            | AiState::Investigating
                            | AiState::Despawning
                            | AiState::Submit
                            | AiState::Error
                    ),
                    _ => false,
                };
                if admitted {
                    ids.push(e.entity_id.0 as u32);
                }
            }
        }
        ids
    }

    /// NPC entity IDs (class_id=0x04, not players) in the same space as
    /// `entity_id`, excluding `entity_id` itself. Restricted to one space so
    /// instanced copies of a world never see each other. The NA14 assist
    /// fan-out's candidate set.
    ///
    /// Pets (0x05) are excluded on purpose (A-22): a hostile mob calling for
    /// help must not recruit a player's pet.
    pub fn npc_ids_in_space_of(&self, entity_id: u32) -> Vec<u32> {
        let Some(space) = self
            .entity_space
            .get(&entity_id)
            .and_then(|sid| self.spaces.get(sid))
        else {
            return Vec::new();
        };
        space
            .entities
            .iter()
            .filter(|(&eid, e)| {
                eid != entity_id && !e.is_player && e.class_id == crate::mercury::SGWMOB_CLASS_ID
            })
            .map(|(&eid, _)| eid)
            .collect()
    }

    /// SGWMob NPCs (class 0x04, not players, not pets) within `radius`
    /// world units of `entity_id`, horizontally, in its own space, excluding
    /// itself. The NPC-vs-NPC target scan's candidate set (#1009).
    ///
    /// Spatially bounded: the space's `WorldGrid` (50 u cells) hands back
    /// only the entities in the cells the query circle overlaps, and the
    /// exact XZ distance is checked on those. The cost is the population of
    /// at most a few cells around the NPC, never the whole space, so a
    /// crowded world does not turn every NPC's scan into an O(n) sweep (and
    /// the whole tick into O(n^2)). Pets are left out as in
    /// [`Self::npc_ids_in_space_of`].
    pub fn npc_ids_near(&self, entity_id: u32, radius: f32) -> Vec<u32> {
        let Some(space) = self
            .entity_space
            .get(&entity_id)
            .and_then(|sid| self.spaces.get(sid))
        else {
            return Vec::new();
        };
        let Some(origin) = space.entities.get(&entity_id).map(|e| e.position) else {
            return Vec::new();
        };
        let r2 = radius * radius;
        space
            .space
            .get_entities_in_range(&origin, radius)
            .into_iter()
            .filter_map(|eid| {
                let id = eid.0 as u32;
                let e = space.entities.get(&id)?;
                let (dx, dz) = (e.position.x - origin.x, e.position.z - origin.z);
                (id != entity_id
                    && !e.is_player
                    && e.class_id == crate::mercury::SGWMOB_CLASS_ID
                    && dx * dx + dz * dz <= r2)
                    .then_some(id)
            })
            .collect()
    }

    /// Collect all player entity IDs (entries in each space's `players` set)
    /// across all spaces. Returned as a `Vec` so callers can iterate without
    /// holding a borrow on `SpaceManager`.
    pub fn all_player_entity_ids(&self) -> Vec<u32> {
        let mut ids = Vec::new();
        for space in self.spaces.values() {
            ids.extend(space.players.iter().copied());
        }
        ids
    }

    /// Resolve an **exact, case-sensitive** online player name to its entity
    /// id, across every space loaded on this CellApp.
    ///
    /// Port of legacy's `PlayersByName` dict lookup
    /// (`deprecated/python/cell/Global.py:5`, populated in
    /// `cell/SGWPlayer.py:264` and torn down in `:268`), which `.goto` /
    /// `.summon` probe with a raw Python `name in PlayersByName` — a plain
    /// dict-key hit, so case-sensitive with no fuzzy, partial, or
    /// ambiguity handling. This matches D05's "online players across loaded
    /// spaces on this service" scope: no offline lookup, no cluster routing.
    ///
    /// Matching is keyed on [`CellEntity::character_name`], which is
    /// player-exclusive (NPCs use `npc_name`) and is cached from the base's
    /// `ConnectedClientState.player_name` by `BaseToCellMsg::InitPlayerState`.
    /// We deliberately don't *also* gate on `is_player`: presence in the
    /// space's `players` set is the authoritative "is this player reachable"
    /// signal, and it's what separates [`PlayerNameLookup::Found`] from
    /// [`PlayerNameLookup::InTransition`].
    ///
    /// **Reachability of `InTransition` today.** The data model produces the
    /// state — `disconnect_entity` removes the id from `space.players`
    /// before `destroy_entity` drops the named entity — but the cell loop is
    /// a single task that holds `&mut SpaceManager` across that teardown, so
    /// no other handler currently observes the window. The other real-world
    /// case, a player mid-gate-travel, does *not* land here: the cell
    /// destroys the old entity and `create_entity` builds a fresh one with
    /// `character_name: None`, so the name is absent until `InitPlayerState`
    /// re-caches it, and this lookup reports `NotFound` where legacy (whose
    /// dict key survives until `disconnected()`) would have reported the
    /// not-on-a-reachable-space error. Closing that gap needs a name roster
    /// that outlives the entity, which is out of scope here — the variant is
    /// the splice point for it.
    pub fn find_online_player_by_name(&self, name: &str) -> PlayerNameLookup {
        // Collect every match before deciding, so a duplicated name is
        // reported rather than silently resolved to whichever space the
        // HashMap iterator happened to visit first.
        let mut matches: Vec<(u32, u32, bool)> = Vec::new();
        for space in self.spaces.values() {
            for (&entity_id, entity) in &space.entities {
                if entity.character_name.as_deref() == Some(name) {
                    matches.push((
                        entity_id,
                        space.space_id,
                        space.players.contains(&entity_id),
                    ));
                }
            }
        }

        match matches.len() {
            0 => PlayerNameLookup::NotFound,
            1 => {
                let (entity_id, space_id, in_space) = matches[0];
                if in_space {
                    PlayerNameLookup::Found {
                        entity_id,
                        space_id,
                    }
                } else {
                    PlayerNameLookup::InTransition { entity_id }
                }
            }
            _ => {
                let mut entity_ids: Vec<u32> = matches.iter().map(|&(eid, _, _)| eid).collect();
                entity_ids.sort_unstable();
                tracing::error!(
                    target: "player.name_lookup",
                    player_name = name,
                    ?entity_ids,
                    match_count = entity_ids.len(),
                    "player.name_lookup_ambiguous: character-name uniqueness invariant \
                     violated -- refusing to resolve; the caller will report a failure \
                     instead of picking an arbitrary entity"
                );
                PlayerNameLookup::Ambiguous { entity_ids }
            }
        }
    }

    /// The live entity of the character `player_id`, if they are online and
    /// bound to a space.
    ///
    /// Scans only each space's `players` set, so it is O(online players).
    /// A player in gate transit (entity torn down, or re-created but not yet
    /// connected) is `None`. The squad fanout resolves member entities
    /// through here on every event rather than caching an id, because
    /// entity ids are recycled and gate travel re-creates the entity.
    pub fn player_entity_by_player_id(&self, player_id: i32) -> Option<u32> {
        self.spaces.values().find_map(|space| {
            space.players.iter().copied().find(|eid| {
                space
                    .entities
                    .get(eid)
                    .is_some_and(|e| e.is_player && e.player_id == Some(player_id))
            })
        })
    }

    /// Collect every entity id across all spaces, regardless of
    /// class_id or is_player. Used by passes that must visit every
    /// entity (e.g. active-effect pulsing — DoTs apply to NPCs,
    /// players, and any future entity type like turrets or destructibles).
    pub fn all_entity_ids(&self) -> Vec<u32> {
        let mut ids = Vec::new();
        for space in self.spaces.values() {
            for entity in space.entities.values() {
                ids.push(entity.entity_id.0 as u32);
            }
        }
        ids
    }

    /// Find an NPC entity by its spawn tag within the same space as `source_entity_id`.
    ///
    /// Used by content chain actions (SetInteractionType, DestroyTaggedEntity, etc.)
    /// to locate entities by their `spawnlist.tag` value. Restricting the search
    /// to the source's space prevents instanced worlds from leaking entity
    /// resolution across instance boundaries.
    pub fn find_entity_by_tag(&self, source_entity_id: u32, tag: &str) -> Option<u32> {
        let &space_id = self.entity_space.get(&source_entity_id)?;
        let space = self.spaces.get(&space_id)?;
        space
            .entities
            .iter()
            .find_map(|(&eid, entity)| (entity.tag.as_deref() == Some(tag)).then_some(eid))
    }

    /// Find all entities with a given `template_id` in the same space as
    /// `source_entity_id`.
    ///
    /// Used by `add_dialog_set` to locate NPC entities that match the slot
    /// (template_id) so per-player InteractionType updates can be sent.
    /// Restricted to a single space so instanced worlds don't cross-pollinate.
    pub fn find_entities_by_template(&self, source_entity_id: u32, template_id: i32) -> Vec<u32> {
        let Some(&space_id) = self.entity_space.get(&source_entity_id) else {
            return Vec::new();
        };
        let Some(space) = self.spaces.get(&space_id) else {
            return Vec::new();
        };
        space
            .entities
            .iter()
            .filter(|(_, e)| e.template_id == Some(template_id))
            .map(|(&eid, _)| eid)
            .collect()
    }

    /// Return all player entity IDs that currently have `target_entity_id` in their AoI.
    ///
    /// Used for broadcasting property updates (InteractionType, SetVisible, etc.)
    /// to players who can see the entity.
    ///
    /// In this codebase `entity.witnesses` is populated only for players (see
    /// [`super::aoi::SpaceManager::compute_aoi_changes`]), and stores the set
    /// of entities the player currently sees. The reverse mapping (observers
    /// of a target) isn't materialized, so we have to scan player witness
    /// sets. Restricted to the target's own space, so the scan is bounded by
    /// players in that space rather than the whole world.
    pub fn get_witnesses_of(&self, target_entity_id: u32) -> Vec<u32> {
        let Some(&space_id) = self.entity_space.get(&target_entity_id) else {
            return vec![];
        };
        let Some(space) = self.spaces.get(&space_id) else {
            return vec![];
        };
        let target_eid = EntityId(target_entity_id as i32);
        space
            .players
            .iter()
            .filter(|&&pid| {
                space
                    .entities
                    .get(&pid)
                    .is_some_and(|p| p.witnesses.contains(&target_eid))
            })
            .copied()
            .collect()
    }

    /// Whether any player currently has `target_entity_id` in their AoI.
    ///
    /// The yes-or-no form of [`Self::get_witnesses_of`] for per-tick checks:
    /// it allocates nothing and stops at the first witness found.
    pub fn has_witness(&self, target_entity_id: u32) -> bool {
        let Some(&space_id) = self.entity_space.get(&target_entity_id) else {
            return false;
        };
        let Some(space) = self.spaces.get(&space_id) else {
            return false;
        };
        let target_eid = EntityId(target_entity_id as i32);
        space.players.iter().any(|pid| {
            space
                .entities
                .get(pid)
                .is_some_and(|p| p.witnesses.contains(&target_eid))
        })
    }
}
