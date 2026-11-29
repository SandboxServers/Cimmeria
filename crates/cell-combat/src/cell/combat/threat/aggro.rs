//! NPC aggro: threat-table mutation and Idle→Fighting transition.
//!
//! [`generate_threat`] is the entry point combat takes when an attacker
//! lands damage on an NPC: it accumulates threat so the AI knows who to
//! hit back, preempts the NPC's current behavior into `Fighting`, and (for
//! player attackers) mirrors the addition into the player's combat state
//! via [`super::player_combat::enter_player_combat`].

use crate::cell::service::npc_ai;

/// What made an NPC engage, passed to [`generate_threat`] and reported as
/// `cause` on the `npc_ai.aggro event=acquired` row. Enumerated; the label
/// is a metric label.
///
/// Only [`Self::Proximity`] and [`Self::Damage`] recruit assisters
/// ([`Self::recruits_assist`]); an assisting NPC never recruits further.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum AggroCause {
    /// The Idle auto-aggro scan picked a witness.
    Proximity,
    /// Damage landed on the NPC.
    Damage,
    /// A content chain's `generate_threat` action.
    ContentThreat,
    /// A same-faction neighbour within the assist radius engaged this
    /// target, and this NPC joined (NA14, D-NA04). A deliberate deviation
    /// from legacy: the 2009 server had no assist.
    Assist,
    /// A pet's stance picked this target (pets PT-05, D-PT09): something
    /// attacking its owner, its owner's target, or a hostile NPC near an
    /// Aggressive pet. Seeded on the pet, never recruits.
    PetStance,
}

impl AggroCause {
    /// Whether an NPC entering Fighting for this cause pulls its
    /// same-faction neighbours in (NA14).
    ///
    /// Damage and proximity do. Assist does not, which is the whole
    /// no-chaining rule: an assister never recruits a further NPC, so a
    /// fight cannot ripple room to room. A content chain's
    /// `generate_threat` does not either: a scripted fight stays exactly as
    /// scripted (chain 1032 aims the PRU at one player, not the corridor).
    pub fn recruits_assist(self) -> bool {
        matches!(self, Self::Proximity | Self::Damage)
    }
}

impl AggroCause {
    /// Stable snake_case label. Treat as API.
    pub fn label(self) -> &'static str {
        match self {
            Self::Proximity => "proximity",
            Self::Damage => "damage",
            Self::ContentThreat => "content_threat",
            Self::Assist => "assist",
            Self::PetStance => "pet_stance",
        }
    }
}

// The default leash radius lives with the rest of the leash policy numbers,
// which sit lower in the crate split (cimmeria-cell-world).
pub use crate::cell::service::npc_ai::leash::policy::LEASH_DISTANCE;

/// Maximum attack range in world units for NPC ranged attacks.
/// NPCs won't fire until the target is within this distance.
///
/// Corroborated by the weapon table: `resources.items.max_ranged_range` is
/// `30` for 1,298 of the 1,299 items that bind a melee ability (the lone
/// exception is a ribbon device at 35). So the server-wide ranged default
/// already equals the reach the shipped weapons express.
pub const NPC_ATTACK_RANGE: f32 = 30.0;

/// Maximum attack range in world units for NPC **melee** attacks — an
/// ability whose def carries `is_ranged = false`.
///
/// # Why this is not [`NPC_ATTACK_RANGE`]
///
/// `resources.abilities.max_range` is the `0` sentinel ("use the server
/// default") on every auto-attack in the seed, and `is_ranged` is read only
/// by `calculate_qr` to pick the accuracy/defence branch — it has never
/// gated distance. Before this constant existed, a melee auto-attack
/// resolved to the full 30 m ranged default and the NPC played a swing
/// animation at a target it could not possibly reach. That is the class of
/// thing the 2026-09-18 Castle playtest testers reported as "broken AI": an
/// animation that contradicts what the NPC is doing.
///
/// # Where the number comes from
///
/// Melee reach is per-weapon data, not per-ability data.
/// `resources.items` carries `min_melee_range` / `max_melee_range`
/// alongside `min_ranged_range` / `max_ranged_range` (see
/// `docs/reverse-engineering/findings/combat-formulas-client-evidence.md`
/// E4, which recovers the same `MeleeRanges` / `RangeRanges` pair from the
/// client's cooked item schema). Across every item that binds an
/// `EVENT_ITEM_MELEE` (`event_id = 6`) ability, `max_melee_range` takes
/// exactly three values: `0` (5 items), `2` (1,116 items) and `3` (178
/// items). **3 is the largest melee reach any shipped weapon expresses**,
/// so a 3.0 gate can never truncate a real weapon, and it is also the value
/// 177 of the 204 Jaffa staff items carry — the family this gate was added
/// for.
///
/// # Why a constant rather than the item's own reach
///
/// An NPC has no resolvable weapon item: `entity_templates.weapon_item_id`
/// has zero consumers under `crates/`, and the Goa'uld templates carry no
/// `WP-*` component at all. Until an NPC can name its weapon, the ceiling
/// of the observed range is the honest approximation. Swapping this for a
/// per-weapon lookup is a strict refinement and needs no change at the call
/// sites, which all go through `ability_select::effective_max_range` (the per-template override is `npc_ai::melee_reach`, NX-32c).
pub const NPC_MELEE_RANGE: f32 = 3.0;

// The default NPC attack ability lives with the other NPC combat defaults,
// in cimmeria-cell-world, because spawning grants it.
pub use crate::cell::combat::aggression::NPC_DEFAULT_ABILITY;

/// `CellEntity::class_id` of an SGWBeing: props and non-combat story actors.
/// [`generate_threat`] refuses them.
pub(crate) const BEING_CLASS_ID: u8 = 0x01;

/// How long after leaving combat the weapon stays drawn before
/// auto-holstering. Tuned to absorb the gap between killing one mob and
/// aggroing the next so chaining fights doesn't flicker the model.
///
/// Read by `cimmeria_cell::cell::service::ticks::holster_timer_tick`; not a
/// wire-format constraint, just a UX choice. Bump it if players still
/// see flicker when running between encounters.
pub const OOC_HOLSTER_DELAY: std::time::Duration = std::time::Duration::from_secs(10);

/// The holster timer's Phase 2 delay (`ticks::holster_timer_tick`, and the
/// slot swap's deferred unequip) between firing the `Item_Unequip` animation and
/// broadcasting the mesh-removal `BeingAppearance`. The constant
/// is *intentionally shorter than the visible animation length* —
/// it sets when the cell sends `RefreshAppearance(holstered=true)`,
/// not when the client renders the mesh removal.
///
/// Timing target: the mesh-removal `BeingAppearance` should *arrive
/// on the client* at the instant the holster animation visually
/// completes. Without an early send the client renders the
/// animation's final frame (pistol at thigh), then the blend tree
/// returns to the idle-armed pose (weapon snaps back to the hand
/// socket) for a few frames before the mesh-removal packet lands —
/// a visible flicker.
///
/// 850ms was the first attempt; user playtest confirmed the flicker
/// remained, which means the underlying `Item_Unequip` animation is
/// shorter than ~850ms. 600ms is the next data point — the visible
/// pistol-to-thigh motion seems to be in the ~500-700ms range based
/// on the "few frames" of flicker description.
///
/// Trade-off at lower values: the mesh removes earlier in the
/// animation. At 600ms with a ~700ms animation, the pistol vanishes
/// during the last ~100ms of the holster motion — barely
/// perceptible because the pistol is already settled at the thigh
/// socket at that point. Strictly less visible than the flicker.
///
/// Empirically tuned against the `KIS-abilities_human.KIS-handling`
/// Unequip branch — adjust upward if the flicker returns, downward
/// if the pistol vanishes too early.
pub const HOLSTER_ANIMATION_DURATION: std::time::Duration = std::time::Duration::from_millis(600);

/// Generate threat on an NPC target from an attacker.
///
/// Transitions the NPC from Idle to Fighting on first hit, accumulates
/// threat so the NPC knows who to attack back, and (if the attacker is a
/// player) mirrors the addition into the player's `threatened_mobs` set
/// so multi-mob aggro tracking stays consistent.
///
/// Returns `Some(new_state_field)` when the attacker just entered combat
/// (i.e., their `threatened_mobs` was empty before this call) — the
/// caller is responsible for sending `onStateFieldUpdate` to the player
/// (via `send_entity_method`, which routes player methods to the player's
/// own client) so their in-combat HUD/cursor flips. Returns `None` when
/// no send is needed.
#[must_use]
#[tracing::instrument(
    name = "threat.generate",
    level = "trace",
    skip_all,
    fields(attacker_id, target_id, threat_amount)
)]
pub fn generate_threat(
    space_mgr: &mut crate::cell::space_manager::SpaceManager,
    attacker_id: u32,
    target_id: u32,
    threat_amount: f32,
    cause: AggroCause,
) -> Option<u32> {
    use cimmeria_entity::cell_entity::AiState;

    // Threat preemption: any non-Dead, non-already-fighting state
    // transitions to Fighting. Patrol/Wander/Investigating/Follow NPCs
    // that get attacked drop their current behavior and engage.
    // Per-state scratch (patrol index, wander deadline, POI, follow
    // target) persists on the entity so the post-Leashing return-to-Idle
    // path can resume the pre-fight behavior from where it left off.
    //
    // Leashing is deliberately absent, and more than that: an NPC walking
    // home **evades** (NA12, D-NA03). It takes no threat and does not put
    // the attacker into combat, so a player cannot pull it back out of the
    // reset, and cannot pin themselves in combat by shooting a mob that has
    // already given up. Before NA12 the threat accrued here and the leash
    // then discarded it, while the player kept `BSF_InCombat` (audit S12).
    let preemptable = match space_mgr.get_entity(target_id) {
        None => return None,
        Some(target) if target.is_player => return None,
        // A being (SGWBeing, class 0x01) never enters combat (NA42). Most
        // beings are props, the rest are story actors such as Col Marsh, and
        // none has an ability set to fight back with. Before this a hit
        // preempted a following Marsh into Fighting, a state the AI tick
        // never admits for a being, so he froze there for good. No threat,
        // no preemption and no player combat: he stays in Follow.
        Some(target) if target.class_id == BEING_CLASS_ID => {
            tracing::debug!(
                target: "npc_ai.aggro",
                event = "being_refused",
                npc_id = target_id,
                npc_name = space_mgr.entity_label(target_id),
                attacker_id,
                attacker_name = space_mgr.entity_label(attacker_id),
                ai_state = target.ai_state().label(),
                cause = cause.label(),
                "threat refused: a being never enters combat"
            );
            return None;
        }
        // A pet takes threat only from what its owner could attack, and a
        // Passive pet from nothing, even when hit (pets PT-05, D-PT09): no
        // threat and no preemption, so it keeps following its owner.
        Some(target) if npc_ai::pet::threat_refusal(space_mgr, target, attacker_id).is_some() => {
            let reason = npc_ai::pet::threat_refusal(space_mgr, target, attacker_id)
                .unwrap_or("passive_stance");
            npc_ai::pet::log_threat_refusal(space_mgr, target, attacker_id, reason, cause.label());
            return None;
        }
        Some(target) if target.ai_state() == AiState::Leashing => {
            // NA02's `damage_ignored` row is the one trace of the evade.
            npc_ai::detectors::leash::on_damage_while_leashing(
                space_mgr,
                target_id,
                attacker_id,
                threat_amount,
            );
            return None;
        }
        Some(target) => matches!(
            target.ai_state(),
            AiState::Idle
                | AiState::Patrol
                | AiState::Wander
                | AiState::Investigating
                | AiState::Follow
        ),
    };
    // Resolved before the `&mut` borrow below; only needed on entry.
    let world = preemptable.then(|| npc_ai::world_label(space_mgr, target_id));

    let mut entered_from = None;
    if let Some(target) = space_mgr.get_entity_mut(target_id) {
        if let Some(world) = &world {
            entered_from = Some(npc_ai::set_ai_state_on(
                target,
                world,
                AiState::Fighting,
                cause.transition_reason(),
            ));
            // The transition above has already stopped the NPC: it clears
            // the in-flight patrol/wander route and zeroes velocity, so the
            // fight handler paths toward the target from a standstill
            // (NA10).
        }
        *target.threat_list.entry(attacker_id).or_insert(0.0) += threat_amount;
    }

    // Every entry into Fighting says why (`npc_ai.aggro event=acquired`).
    // This replaces the old unstructured "preempt -> Fighting" line.
    if let Some(from) = entered_from {
        npc_ai::log_aggro_acquired(space_mgr, target_id, attacker_id, from, cause);
        // A pet's stance engagement logs its own `engaged` row.
        if cause != AggroCause::PetStance {
            npc_ai::pet::log_fight_entered(space_mgr, target_id, attacker_id, from, cause.label());
        }
    }

    let entered_combat =
        super::player_combat::enter_player_combat(space_mgr, attacker_id, target_id);

    // Same-room assist (NA14, D-NA04): a fresh engagement from damage or
    // proximity pulls hostile same-faction neighbours onto the same target.
    // Runs after the victim's own `enter_player_combat`, so the player is
    // already in combat and the assisters' own calls return `None`: the
    // caller's one `onStateFieldUpdate` stays the victim's.
    if entered_from.is_some() && cause.recruits_assist() {
        npc_ai::recruit_assisters(space_mgr, target_id, attacker_id);
    }

    entered_combat
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::cell::combat::state::BSF_IN_COMBAT;
    use crate::cell::combat::threat::player_combat::clear_dead_npc_from_all_player_threat;
    use crate::cell::space_manager::SpaceManager;

    fn make_test_space_mgr_with_npc() -> SpaceManager {
        let mut mgr = SpaceManager::new(1);
        let xml = r#"<?xml version="1.0"?><Spaces><Space WorldName="Agnos" Instanced="false" MinX="0" MaxX="100" MinY="0" MaxY="100" /></Spaces>"#;
        let cxml = r#"<?xml version="1.0"?><Spaces><Space WorldName="Agnos" /></Spaces>"#;
        mgr.parse_spaces_xml(xml).unwrap();
        mgr.create_startup_spaces(cxml).unwrap();

        // Create a player entity (mark is_player so the new threat helpers
        // recognize it; create_entity defaults to is_player=false).
        mgr.create_entity(1, "Agnos", [10.0, 0.0, 10.0], [0.0; 3])
            .unwrap();
        mgr.get_entity_mut(1).unwrap().is_player = true;

        // Create an NPC entity
        mgr.spawn_npc(100, "Agnos", [15.0, 0.0, 15.0], [0.0; 3])
            .unwrap();

        mgr
    }

    fn add_player(mgr: &mut SpaceManager, id: u32, x: f32) {
        mgr.create_entity(id, "Agnos", [x, 0.0, 10.0], [0.0; 3])
            .unwrap();
        mgr.get_entity_mut(id).unwrap().is_player = true;
    }

    fn add_npc(mgr: &mut SpaceManager, id: u32, x: f32) {
        mgr.spawn_npc(id, "Agnos", [x, 0.0, 15.0], [0.0; 3])
            .unwrap();
    }

    #[test]
    fn npc_default_ability_is_pistol_shot() {
        // 592 = Pistol Shot (ranged DD). Was previously 597 (Heal Focus, self-heal).
        assert_eq!(NPC_DEFAULT_ABILITY, 592);
    }

    #[test]
    fn leash_distance_is_50() {
        assert_eq!(LEASH_DISTANCE, 50.0);
    }

    // ── generate_threat: NPC-side state preserved from pre-#92 behavior ────

    #[test]
    fn generate_threat_transitions_idle_to_fighting() {
        use cimmeria_entity::cell_entity::AiState;
        let mut mgr = make_test_space_mgr_with_npc();

        assert_eq!(mgr.get_entity(100).unwrap().ai_state(), AiState::Idle);

        let _ = generate_threat(&mut mgr, 1, 100, 50.0, AggroCause::Damage);

        let npc = mgr.get_entity(100).unwrap();
        assert_eq!(npc.ai_state(), AiState::Fighting);
        assert_eq!(npc.threat_list[&1], 50.0);
    }

    #[test]
    fn generate_threat_accumulates() {
        let mut mgr = make_test_space_mgr_with_npc();

        let _ = generate_threat(&mut mgr, 1, 100, 50.0, AggroCause::Damage);
        let _ = generate_threat(&mut mgr, 1, 100, 30.0, AggroCause::Damage);

        assert_eq!(mgr.get_entity(100).unwrap().threat_list[&1], 80.0);
    }

    #[test]
    fn generate_threat_multiple_attackers() {
        let mut mgr = make_test_space_mgr_with_npc();
        add_player(&mut mgr, 2, 20.0);

        let _ = generate_threat(&mut mgr, 1, 100, 50.0, AggroCause::Damage);
        let _ = generate_threat(&mut mgr, 2, 100, 100.0, AggroCause::Damage);

        let npc = mgr.get_entity(100).unwrap();
        assert_eq!(npc.threat_list.len(), 2);
        assert_eq!(npc.threat_list[&1], 50.0);
        assert_eq!(npc.threat_list[&2], 100.0);

        let top = npc
            .threat_list
            .iter()
            .max_by(|a, b| a.1.partial_cmp(b.1).unwrap())
            .map(|(&id, _)| id);
        assert_eq!(top, Some(2));
    }

    #[test]
    fn generate_threat_ignores_player_targets() {
        use cimmeria_entity::cell_entity::AiState;
        let mut mgr = make_test_space_mgr_with_npc();

        // NPC entity 100 attacking player entity 1 — should be a no-op on
        // the player side and return None (no combat-enter broadcast).
        let result = generate_threat(&mut mgr, 100, 1, 50.0, AggroCause::Damage);
        assert_eq!(result, None);

        let player = mgr.get_entity(1).unwrap();
        assert_eq!(player.ai_state(), AiState::Idle);
        assert!(player.threat_list.is_empty());
    }

    #[test]
    fn generate_threat_stays_fighting_on_second_hit() {
        use cimmeria_entity::cell_entity::AiState;
        let mut mgr = make_test_space_mgr_with_npc();

        let _ = generate_threat(&mut mgr, 1, 100, 50.0, AggroCause::Damage);
        assert_eq!(mgr.get_entity(100).unwrap().ai_state(), AiState::Fighting);

        let _ = generate_threat(&mut mgr, 1, 100, 25.0, AggroCause::Damage);
        assert_eq!(mgr.get_entity(100).unwrap().ai_state(), AiState::Fighting);
    }

    // ── generate_threat: returns combat-enter state on first add ──────────

    #[test]
    fn generate_threat_returns_state_on_player_first_aggro() {
        let mut mgr = make_test_space_mgr_with_npc();

        let result = generate_threat(&mut mgr, 1, 100, 50.0, AggroCause::Damage);
        assert!(
            result.is_some(),
            "first aggro must return new state for broadcast"
        );

        let player = mgr.get_entity(1).unwrap();
        assert!(player.threatened_mobs.contains(&100));
        assert_ne!(player.state_field & BSF_IN_COMBAT, 0);
    }

    #[test]
    fn generate_threat_returns_none_on_subsequent_hits() {
        let mut mgr = make_test_space_mgr_with_npc();

        let _ = generate_threat(&mut mgr, 1, 100, 50.0, AggroCause::Damage);
        // Second hit on same mob — already in set, no transition.
        let result = generate_threat(&mut mgr, 1, 100, 30.0, AggroCause::Damage);
        assert_eq!(result, None);
    }

    #[test]
    fn generate_threat_returns_none_when_attacker_is_npc() {
        let mut mgr = make_test_space_mgr_with_npc();
        add_npc(&mut mgr, 101, 25.0);

        // NPC 101 attacking NPC 100 (e.g., pet) — NPC 100 enters Fighting,
        // but no player is involved so no combat-enter broadcast.
        let result = generate_threat(&mut mgr, 101, 100, 50.0, AggroCause::Damage);
        assert_eq!(result, None);

        // NPC 100's threat_list still got the NPC attacker so AI works.
        assert!(mgr.get_entity(100).unwrap().threat_list.contains_key(&101));
    }

    // ── End-to-end lifecycle ───────────────────────────────────────────────

    #[test]
    fn lifecycle_one_mob_aggro_kill_clears_combat() {
        let mut mgr = make_test_space_mgr_with_npc();

        // Aggro
        let entered = generate_threat(&mut mgr, 1, 100, 50.0, AggroCause::Damage);
        assert!(entered.is_some(), "first aggro should signal combat enter");
        assert_ne!(mgr.get_entity(1).unwrap().state_field & BSF_IN_COMBAT, 0);

        // Kill
        let to_broadcast = clear_dead_npc_from_all_player_threat(&mut mgr, 100);
        assert_eq!(to_broadcast.len(), 1);
        assert_eq!(mgr.get_entity(1).unwrap().state_field & BSF_IN_COMBAT, 0);
        assert!(mgr.get_entity(1).unwrap().threatened_mobs.is_empty());
    }

    #[test]
    fn lifecycle_two_mobs_kill_one_then_other() {
        let mut mgr = make_test_space_mgr_with_npc();
        add_npc(&mut mgr, 101, 25.0);

        // First aggro: combat enters.
        let entered = generate_threat(&mut mgr, 1, 100, 50.0, AggroCause::Damage);
        assert!(entered.is_some());

        // Second aggro on different mob: no transition, no broadcast.
        let second = generate_threat(&mut mgr, 1, 101, 30.0, AggroCause::Damage);
        assert_eq!(second, None);
        assert_eq!(mgr.get_entity(1).unwrap().threatened_mobs.len(), 2);

        // Kill mob 100: still in combat (mob 101 is alive).
        let after_first_kill = clear_dead_npc_from_all_player_threat(&mut mgr, 100);
        assert!(after_first_kill.is_empty());
        let player = mgr.get_entity(1).unwrap();
        assert_eq!(player.threatened_mobs.len(), 1);
        assert_ne!(player.state_field & BSF_IN_COMBAT, 0);

        // Kill mob 101: combat clears now.
        let after_second_kill = clear_dead_npc_from_all_player_threat(&mut mgr, 101);
        assert_eq!(after_second_kill.len(), 1);
        assert_eq!(mgr.get_entity(1).unwrap().state_field & BSF_IN_COMBAT, 0);
        assert!(mgr.get_entity(1).unwrap().threatened_mobs.is_empty());
    }
}
