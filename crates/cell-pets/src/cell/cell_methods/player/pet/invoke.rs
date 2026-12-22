//! CM 88 `petInvokeAbility(INT32 petId, INT32 abilityId, INT32 targetId)`.
//!
//! Every pet-bar click lands here (A-06). After the ownership guard the
//! ability must be on the pet's bar, not toggled off and implemented (it
//! deals damage, runs an effect script or plays an event set), the pet must
//! be alive and ready, and an explicit target must be something the pet may
//! fight (PT-05's `npc_ai::pet::fight_refusal`: a combatant SGWMob its owner
//! could attack) in the pet's space, engageable, within reach and in sight.
//! Then the pet casts through `handle_use_ability_with_kill_credit` and
//! engages the target through the pet AI's `engage_pet_target`
//! (`PetEngagement::OwnerOrder`, both sides of the fight): at once for an
//! instant cast, or, for a cast with a warmup, when the warmup tick fires it
//! (`warmup::pet_order`). An interrupted warmup engages nothing.
//!
//! # Why the target gate lives here
//!
//! `handle_use_ability` gates targets for **player** attackers only (#444):
//! NPC AI calls it to attack players, which is legitimate. A pet is an NPC,
//! so without this gate an owner could aim their pet at a vendor, a quest
//! NPC, another player or another player's pet. The owner may not direct the
//! pet at anything the owner could not attack themselves.
//!
//! The pre-checks also keep refusals visible: `handle_use_ability` refuses a
//! cooldown or a busy caster silently, and answers out-of-range with an
//! `onErrorCode` addressed to the caster, which for a pet reaches no client.

use cimmeria_content_engine::chain::ChainEngine;
use cimmeria_entity::abilities::{ability_is_unimplemented, caster_range_bounds};
use cimmeria_entity::cell_entity::{CellEntity, PetState};
use cimmeria_entity::stats::HEALTH;
use tokio::sync::mpsc;

use super::pet_order_kernel::{order_target, pet_ready, OrderTarget, PetReady};
use super::{
    owned_pet_or_refuse, pet_template_id, refuse, Caller, Refusal, FEEDBACK_INVALID_ENTITY,
    FEEDBACK_NOT_LIVING, FEEDBACK_NOT_READY, FEEDBACK_NO_LINE_OF_SIGHT,
    FEEDBACK_NO_SUCH_PET_ABILITY, FEEDBACK_OUTSIDE_WEAPON_RANGE, FEEDBACK_RELATIONSHIP_FRIEND,
};
use crate::cell::combat::is_dead_state;
use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::SpaceManager;
use cimmeria_cell_combat::cell::service::npc_ai::pet::{
    engage_pet_target, fight_refusal, target_state_refusal, PetEngagement,
};
use cimmeria_cell_world::cell::pets::order_refusal_code;

/// Parsed CM 88 args (12 bytes, three LE INT32).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(super) struct InvokeArgs {
    pub(super) pet_id: i32,
    pub(super) ability_id: i32,
    pub(super) target_id: i32,
}

impl InvokeArgs {
    pub(super) fn parse(args: &[u8]) -> Option<Self> {
        let word = |i: usize| -> Option<i32> {
            Some(i32::from_le_bytes(args.get(i..i + 4)?.try_into().ok()?))
        };
        Some(Self {
            pet_id: word(0)?,
            ability_id: word(4)?,
            target_id: word(8)?,
        })
    }
}

#[tracing::instrument(
    name = "pets.command",
    target = "pets.command",
    level = "info",
    skip_all,
    fields(
        command = caller.command.label(),
        entity_id = caller.owner_id,
        pet_id = args.pet_id,
        ability_id = args.ability_id,
        target_id = args.target_id,
    )
)]
pub(super) async fn handle(
    caller: Caller,
    args: InvokeArgs,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
    engine: &ChainEngine,
) {
    let InvokeArgs {
        pet_id,
        ability_id,
        target_id,
    } = args;
    let Some(pet) = owned_pet_or_refuse(caller, pet_id, ability_id, tx, space_mgr).await else {
        return;
    };
    if let Err(refusal) = check_invoke(space_mgr, caller.owner_id, pet, ability_id, target_id) {
        let pet_name = space_mgr.entity_names(pet).entity_name;
        refuse(caller, pet_id, pet_name, refusal, tx).await;
        return;
    }
    let template_id = pet_template_id(space_mgr, pet);
    // Snapshotted before the cast: it can kill the target, or the pet.
    let pet_names = space_mgr.entity_names(pet);

    // PT-06 routes this wrapper's kill credit to the owner through
    // `credit_recipient`; the call is the same either way.
    let committed = crate::cell::abilities::handle_use_ability_with_kill_credit(
        pet,
        ability_id,
        target_id,
        &crate::cell::content::EngineEvents(engine),
        tx,
        space_mgr,
    )
    .await;
    if !committed {
        // Every refusal `handle_use_ability` makes for an NPC caster is
        // pre-checked above, so this is a race or a new gate: say so.
        refuse(
            caller,
            pet_id,
            pet_names.entity_name,
            Refusal::warn("cast_refused", FEEDBACK_NOT_READY, ability_id),
            tx,
        )
        .await;
        return;
    }

    // A cast with a warmup has only started: engaging now would leave the
    // pet fighting a target the warmup tick then refuses (it turned
    // friendly, went behind a wall). Record the order instead; the tick
    // engages it when the cast fires (`warmup::pet_order`) and an
    // interrupted cast engages nothing. An instant cast has fired already.
    let warming = space_mgr
        .get_entity(pet)
        .is_some_and(|e| e.pending_cast.is_some());
    let deferred = warming && target_id > 0;
    if let Some(state) = space_mgr
        .get_entity_mut(pet)
        .and_then(|e| e.extensions.get_mut::<PetState>())
    {
        // A new order replaces an older one still waiting on its warmup.
        state.deferred_order = deferred.then_some(target_id as u32);
    }
    // The pet AI's engagement (PT-05): both sides of the fight, the pet's
    // rule and the target's state, as an owner order (a surrendered NPC is
    // still a target, as for a player's own attack).
    let mut engaged = false;
    if !warming && target_id > 0 {
        match engage_pet_target(space_mgr, pet, target_id as u32, PetEngagement::OwnerOrder) {
            Ok(()) => engaged = true,
            // The cast just killed it: nothing to engage, nothing to report.
            Err("target_dead") => {}
            Err(reason) => {
                let refusal = Refusal::debug(reason, order_refusal_code(reason), ability_id);
                refuse(caller, pet_id, pet_names.entity_name, refusal, tx).await;
            }
        }
    }
    tracing::debug!(
        target: "pets.command",
        event = "invoked",
        decision_outcome = "invoked",
        command = caller.command.label(),
        owner_id = caller.owner_id,
        account_id = caller.account_id,
        player_id = caller.player_id,
        owner_name = caller.player_name,
        account_name = caller.account_name,
        player_name = caller.player_name,
        pet_id = pet,
        pet_name = pet_names.entity_name,
        template_id,
        template_name = pet_names.template_name,
        ability_id,
        ability_name = cimmeria_names::book().ability(ability_id),
        target_id,
        target_name = u32::try_from(target_id).ok().and_then(|t| space_mgr.entity_label(t)),
        engaged,
        engage_deferred = deferred,
        "pet command: the pet cast the owner's ability"
    );
}

/// Everything that must hold before the pet casts `ability_id` at
/// `target_id`. `pet` has already passed the ownership guard.
pub(crate) fn check_invoke(
    space_mgr: &SpaceManager,
    owner_id: u32,
    pet: u32,
    ability_id: i32,
    target_id: i32,
) -> Result<(), Refusal> {
    let entity = space_mgr.get_entity(pet).ok_or(Refusal::warn(
        "pet_gone",
        FEEDBACK_INVALID_ENTITY,
        ability_id,
    ))?;
    let state = entity.extensions.get::<PetState>().ok_or(Refusal::warn(
        "pet_gone",
        FEEDBACK_INVALID_ENTITY,
        ability_id,
    ))?;

    let ready = pet_ready(
        state.ability_list.contains(&ability_id),
        state.toggled_off.contains(&ability_id),
        // An ability with no damage, no effect script and no event set
        // resolves as an empty, silent hit: the owner's click would show
        // nothing at all. Refuse it before casting so the press gets feedback
        // (pets PT-11; 1654 and the Lo'taur kit).
        space_mgr
            .ability_defs
            .get(&ability_id)
            .is_some_and(|d| ability_is_unimplemented(d, &space_mgr.effect_defs)),
        is_dead(entity),
        entity.pending_cast.is_some(),
        entity.abilities.is_on_cooldown(ability_id),
    );
    // DEBUG throughout: the pet bar offers the ability, so any owner can click
    // it at will.
    let (reason, code) = match ready {
        PetReady::CanCast => return check_target(space_mgr, owner_id, pet, ability_id, target_id),
        PetReady::NotInList => return Err(not_in_list(space_mgr, ability_id)),
        PetReady::ToggledOff => ("ability_toggled_off", FEEDBACK_NO_SUCH_PET_ABILITY),
        PetReady::NotImplemented => ("ability_not_implemented", FEEDBACK_NO_SUCH_PET_ABILITY),
        PetReady::PetIsDead => ("pet_dead", FEEDBACK_NOT_LIVING),
        PetReady::StillCasting => ("pet_casting", FEEDBACK_NOT_READY),
        PetReady::OnCooldown => ("ability_on_cooldown", FEEDBACK_NOT_READY),
    };
    Err(Refusal::debug(reason, code, ability_id))
}

/// The target half of [`check_invoke`]. `targetId <= 0` is an untargeted cast:
/// `fire_cast` resolves no damage for it, so there is nothing to gate.
fn check_target(
    space_mgr: &SpaceManager,
    owner_id: u32,
    pet: u32,
    ability_id: i32,
    target_id: i32,
) -> Result<(), Refusal> {
    // A target of 0 or less names nobody, so the lookups below all miss.
    let target_u = u32::try_from(target_id).unwrap_or(0);
    // `get_entity` searches every space; a target elsewhere is not "here".
    let target = space_mgr.get_entity(target_u);
    let same_space = space_mgr.get_entity_space_id(target_u).is_some()
        && space_mgr.get_entity_space_id(target_u) == space_mgr.get_entity_space_id(pet);
    // The pet rule (PT-05's `fight_refusal`): a combatant SGWMob its owner
    // could attack itself, so never a player, a pet (whatever its faction)
    // or a being (`target_not_combatant`), and never what the #444 rule
    // spares (`target_not_hostile`). DEBUG, not WARN: the pet bar sends the
    // owner's current target (`Unit.Target`), so either is an ordinary
    // misclick. The guard already proved the owner is live.
    let fight = target.and_then(|t| {
        space_mgr
            .get_entity(owner_id)
            .map_or(Some("target_not_hostile"), |owner| fight_refusal(owner, t))
    });
    // The engagement's state rule, checked before the cast so a refused
    // order casts nothing: dead, or walking home / leaving the world.
    let state = target.and_then(|t| target_state_refusal(t, PetEngagement::OwnerOrder));
    let reachable = target.is_some_and(|t| in_range(space_mgr, pet, ability_id, t));
    let check = order_target(
        target_id,
        target.is_some(),
        same_space,
        fight.is_none(),
        state.is_none(),
        reachable,
        // Fire-time line of sight: `fire_los` skips every NPC shooter (the NPC
        // fight tick checks sight before it attacks), and this order does not
        // come from the fight tick. Without it the owner could have the pet
        // hit through walls. Same test the fight tick uses, mobile shooter.
        // Traced only when nothing before it refuses the order: a trace costs
        // time and can report a blocked shot.
        same_space
            && fight.is_none()
            && state.is_none()
            && reachable
            && space_mgr.attack_line_of_sight(pet, target_u, false),
    );
    let (reason, code) = match check {
        OrderTarget::MayHit => return Ok(()),
        // DEBUG: the id is real but elsewhere (another instance); only a
        // forged packet names one, and a WARN would let it flood the log.
        OrderTarget::OtherSpace => ("target_other_space", FEEDBACK_INVALID_ENTITY),
        OrderTarget::TargetGone => ("target_gone", FEEDBACK_INVALID_ENTITY),
        OrderTarget::MayNotFight => (
            fight.unwrap_or("target_not_hostile"),
            FEEDBACK_RELATIONSHIP_FRIEND,
        ),
        OrderTarget::WrongState => match state {
            None | Some("target_dead") => ("target_dead", FEEDBACK_NOT_LIVING),
            Some(reason) => (reason, FEEDBACK_INVALID_ENTITY),
        },
        OrderTarget::OutOfRange => ("out_of_range", FEEDBACK_OUTSIDE_WEAPON_RANGE),
        OrderTarget::NoLineOfSight => ("no_line_of_sight", FEEDBACK_NO_LINE_OF_SIGHT),
    };
    Err(Refusal::debug(reason, code, ability_id))
}

/// Whether the pet reaches `target` with the ability: the same resolution
/// `handle_use_ability` makes, so this pre-check never passes a cast the
/// launch then refuses. Metres (#919). The pet carries no weapon item, so a
/// `UseWeaponRange` ability falls back to its own range (#1017).
fn in_range(space_mgr: &SpaceManager, pet: u32, ability_id: i32, target: &CellEntity) -> bool {
    let Some(entity) = space_mgr.get_entity(pet) else {
        return false;
    };
    let max_range = caster_range_bounds(
        space_mgr.ability_defs.get(&ability_id),
        entity,
        &space_mgr.weapon_ranges,
    )
    .max;
    // Refused only beyond the range, so a distance with no answer passes.
    let beyond = entity.position.distance_to(&target.position) > max_range;
    !beyond
}

/// `ability_not_in_list`: WARN for an ability the server knows (a stale bar
/// or a bug worth seeing), DEBUG for an id with no ability definition, which
/// only a forged packet sends. Same split as `useAbility`'s not-known path,
/// so a client cannot fill the log index with bogus ids.
pub(crate) fn not_in_list(space_mgr: &SpaceManager, ability_id: i32) -> Refusal {
    if space_mgr.ability_defs.contains_key(&ability_id) {
        Refusal::warn(
            "ability_not_in_list",
            FEEDBACK_NO_SUCH_PET_ABILITY,
            ability_id,
        )
    } else {
        Refusal::debug(
            "ability_not_in_list",
            FEEDBACK_NO_SUCH_PET_ABILITY,
            ability_id,
        )
    }
}

/// `BSF_DEAD` or no health left: the same two tests the fight tick uses.
fn is_dead(entity: &CellEntity) -> bool {
    is_dead_state(entity.state_field) || entity.stats.get(HEALTH).is_none_or(|s| s.cur <= 0)
}
