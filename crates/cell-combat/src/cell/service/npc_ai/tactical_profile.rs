//! The NPC's tactical profile: which kit it fights with and how far it
//! engages, read from its known abilities and its melee reach (D-NM99,
//! Addendum 8 § 7A). An NPC's intent depends on its kit and its distance,
//! never on which ability is off cooldown this tick, so the cover step reads
//! the band from here and not from the chosen ability's range.
//!
//! A hybrid NPC (a ranged and a melee ability) beyond its melee reach keeps
//! the ranged band (NM-B07a). Inside its melee reach it engages in melee
//! and asks for no cover slot (releasing a held one is NM-J27). Pets keep
//! today's cover inputs.
//!
//! A support (beneficial) or passive ability is not a fighting ability, so it
//! does not make an NPC a ranged fighter (NM-J23, Addendum 8 § 7C).

use cimmeria_entity::abilities::{ability_is_beneficial, AbilityDef};

use crate::cell::space_manager::SpaceManager;

use super::ability_select::effective_max_range;
use super::melee_reach::melee_reach_m;

/// How an ability bears on the NPC's kit (NM-J23). `Unknown` is an ability with
/// no def; it counts as ranged, as it always has.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(super) enum AbilityRole {
    AttackRanged,
    AttackMelee,
    Support,
    Passive,
    Unknown,
}

/// The role of one known ability. A passive is `Passive`; a beneficial
/// ability is `Support`, whatever its type or range; any other attack is
/// `AttackRanged` when `is_ranged`, else `AttackMelee`.
pub(super) fn ability_role(def: Option<&AbilityDef>, space_mgr: &SpaceManager) -> AbilityRole {
    let Some(d) = def else {
        return AbilityRole::Unknown;
    };
    if d.passive {
        return AbilityRole::Passive;
    }
    if ability_is_beneficial(d, &space_mgr.effect_defs) {
        return AbilityRole::Support;
    }
    if d.is_ranged {
        AbilityRole::AttackRanged
    } else {
        AbilityRole::AttackMelee
    }
}

/// Which kit an NPC fights with. `None` (no known ability) and `Ranged` match
/// `npc_is_ranged_only`; `Melee` matches `npc_is_melee_only`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(super) enum EngageMode {
    None,
    Ranged,
    Melee,
    Hybrid,
}

/// The band an NPC is trying to hold this tick.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(super) enum TacticalIntent {
    RangedEngage,
    MeleeEngage,
}

impl TacticalIntent {
    /// The wire name logged as `tactical_intent`. The first caller is the
    /// `ai_cast_link` row (NM-J25).
    #[allow(dead_code)]
    pub(super) fn as_str(self) -> &'static str {
        match self {
            Self::RangedEngage => "ranged_engage",
            Self::MeleeEngage => "melee_engage",
        }
    }
}

/// The NPC's kit-derived engagement: its mode, the ranged engage distance
/// (`engage_range`) and its melee reach.
#[derive(Debug, Clone, Copy, PartialEq)]
pub(super) struct TacticalProfile {
    pub mode: EngageMode,
    pub engage_range: f32,
    pub melee_reach: f32,
}

/// The cover step's inputs for one tick, read from the intent's band.
#[derive(Debug, Clone, Copy, PartialEq)]
pub(super) struct CoverBand {
    pub intent: TacticalIntent,
    pub attack_range: f32, // CoverStep.attack_range
    pub in_range: bool,    // CoverStep.in_range
    pub skip_cover: bool,  // CoverStep.melee_only
    pub keeps_band: bool,  // CoverStep.ranged_only
}

/// The NPC's profile from its known abilities. An ability with a known def
/// and no ranged flag is a melee swing; any other (no def, or `is_ranged`)
/// is ranged, and its effective range raises `engage_range`. An NPC with no
/// known ability has `None` mode and engages at `npc_attack_range`.
pub(super) fn tactical_profile(
    npc_id: u32,
    space_mgr: &SpaceManager,
    npc_attack_range: f32,
) -> TacticalProfile {
    let melee_reach = melee_reach_m(space_mgr, npc_id);
    let ids = space_mgr
        .get_entity(npc_id)
        .map(|npc| npc.abilities.known_ability_ids())
        .unwrap_or_default();
    let mut melee = false;
    let mut ranged = false;
    let mut ranged_engage = 0.0_f32;
    for id in &ids {
        let def = space_mgr.ability_defs.get(id);
        match ability_role(def, space_mgr) {
            AbilityRole::Support | AbilityRole::Passive => {}
            AbilityRole::AttackMelee => melee = true,
            AbilityRole::AttackRanged | AbilityRole::Unknown => {
                ranged = true;
                ranged_engage =
                    ranged_engage.max(effective_max_range(def, npc_attack_range, melee_reach));
            }
        }
    }
    let (mode, engage_range) = match (melee, ranged) {
        (false, false) => (EngageMode::None, npc_attack_range),
        (false, true) => (EngageMode::Ranged, ranged_engage),
        (true, false) => (EngageMode::Melee, melee_reach),
        (true, true) => (EngageMode::Hybrid, ranged_engage),
    };
    TacticalProfile {
        mode,
        engage_range,
        melee_reach,
    }
}

/// The cover step's band for this tick. A pet returns the inputs it gets
/// today: the chosen ability's `chosen_max_range`, `melee_only` and
/// `ranged_only`. Any other NPC is in melee when it is a `Melee` NPC, or a
/// `Hybrid` inside its melee reach; otherwise it engages at range.
pub(super) fn cover_band(
    p: &TacticalProfile,
    dist: f32,
    is_pet: bool,
    chosen_max_range: f32,
    melee_only: bool,
    ranged_only: bool,
) -> CoverBand {
    if is_pet {
        return CoverBand {
            intent: if melee_only {
                TacticalIntent::MeleeEngage
            } else {
                TacticalIntent::RangedEngage
            },
            attack_range: chosen_max_range,
            in_range: dist <= chosen_max_range,
            skip_cover: melee_only,
            keeps_band: ranged_only,
        };
    }
    let melee_intent =
        p.mode == EngageMode::Melee || (p.mode == EngageMode::Hybrid && dist <= p.melee_reach);
    if melee_intent {
        CoverBand {
            intent: TacticalIntent::MeleeEngage,
            attack_range: p.melee_reach,
            in_range: dist <= p.melee_reach,
            skip_cover: true,
            keeps_band: false,
        }
    } else {
        CoverBand {
            intent: TacticalIntent::RangedEngage,
            attack_range: p.engage_range,
            in_range: dist <= p.engage_range,
            skip_cover: false,
            keeps_band: true,
        }
    }
}
