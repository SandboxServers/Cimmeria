//! Brand-new `CookedDataAbilities` (category 2) entries: the Straegis Titan
//! abilities 3500-3503 (NX-11) and the Beacon pulse 3510 (NR-37).
//!
//! The shipped PAK has no `_3500`-`_3503` or `_3510`. The client's
//! `CombatQueue` holds a combat line whose ability is not in its category-2
//! cache and asks the server for it; when the server has no entry the line
//! stays at the head and blocks every later line (NX-32a finding
//! `combat-log-missing-ability.md`, STRONGLY INFERRED, static only). D-NX13
//! therefore has the server serve these five definitions, with no client
//! patch, through the #840 full-category resync.
//!
//! Attribute order is the cooked tool's (all 1,886 shipped entries use it,
//! `_1433` and `_221` checked), not alphabetical. Values mirror the seed rows
//! in `db/resources/Abilities/Seed/abilities_straegis_titan.sql` and
//! `abilities_npc_v2_beacon.sql`.

/// One ability Cimmeria adds to `CookedDataAbilities`.
#[derive(Debug)]
pub struct AbilityAddition {
    /// Cooked key (`_<ability_id>`) and `AbilityId`.
    pub ability_id: u32,
    /// `AbilityName`; non-empty, it is what the combat log prints.
    pub name: &'static str,
    /// `AbilityDesc`.
    pub description: &'static str,
    /// `CooldownSeconds`.
    pub cooldown: u32,
    /// `IsRanged`.
    pub is_ranged: bool,
    /// `MaxRange`, as the seed's `max_range`.
    pub max_range: u32,
    /// The single `<EffectIds>` child (seed `effect_ids`).
    pub effect_id: u32,
}

/// `ABILITY_TYPE_DD` in the cooked `AbilityTypeId` encoding (`_1433`, `_221`).
const ABILITY_TYPE_DD: u32 = 5;

const fn add(
    ability_id: u32,
    name: &'static str,
    description: &'static str,
    cooldown: u32,
    is_ranged: bool,
    max_range: u32,
    effect_id: u32,
) -> AbilityAddition {
    AbilityAddition {
        ability_id,
        name,
        description,
        cooldown,
        is_ranged,
        max_range,
        effect_id,
    }
}

/// The five served definitions. Seed rows: all `ABILITY_TYPE_DD`,
/// `TCM_Single`, target type 2, flags 0, placeholder icon.
pub const ABILITY_ADDITIONS: &[AbilityAddition] = &[
    add(
        3500,
        "Titan Melee",
        "Melee Attack -300F -30H",
        3,
        false,
        0,
        9170,
    ),
    add(
        3501,
        "Titan Ranged Attack",
        "Ranged Attack -250F -25H",
        4,
        true,
        3000,
        9171,
    ),
    add(
        3502,
        "Create Tasker",
        "Marks a tasker point under the target",
        20,
        true,
        3000,
        9172,
    ),
    add(
        3503,
        "Detonate Tasker",
        "Detonates the tasker point -400F -40H",
        8,
        true,
        3000,
        9173,
    ),
    add(
        3510,
        "Straegis Beacon Pulse",
        "Beacon relay discharge",
        3,
        true,
        0,
        9180,
    ),
];

const COOKED_ABILITY_PROLOGUE: &str = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n\
    <COOKED_ABILITY xmlns:SOAP-ENV=\"http://schemas.xmlsoap.org/soap/envelope/\" \
    xmlns:SOAP-ENC=\"http://schemas.xmlsoap.org/soap/encoding/\" \
    xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\" \
    xmlns:xsd=\"http://www.w3.org/2001/XMLSchema\" xmlns:CookedData1=\"SGW\"";

/// Render one addition as `COOKED_ABILITY` XML: all twenty root attributes in
/// the shipped order, then one `EffectIds`. No `Moniker` child: `_221`
/// ships without one and the seed rows carry no moniker ids (finding open
/// question 7 stays open).
pub fn generate_ability_xml(a: &AbilityAddition) -> Vec<u8> {
    let mut x = String::with_capacity(900);
    x.push_str(COOKED_ABILITY_PROLOGUE);
    x.push_str(&format!(" MaxRange=\"{}\" MinRange=\"0\"", a.max_range));
    x.push_str(" IconLocation=\"set:CoreWidgets image:IconMissing\" Flags=\"0\" Velocity=\"100\"");
    x.push_str(" TCM_Param2=\"\" TCM_Param1=\"\" Target_Collection_Method=\"1\"");
    x.push_str(" Taunt_Adjustment=\"0\" Threat_Level_id=\"0\" TrainingCost=\"0\"");
    x.push_str(&format!(
        " IsRanged=\"{}\" PassiveYN=\"false\"",
        a.is_ranged
    ));
    x.push_str(&format!(
        " CooldownSeconds=\"{}\" WarmupSeconds=\"0\"",
        a.cooldown
    ));
    x.push_str(&format!(
        " TargetTypeId=\"2\" AbilityTypeId=\"{ABILITY_TYPE_DD}\""
    ));
    x.push_str(&format!(" AbilityDesc=\"{}\"", escape_attr(a.description)));
    x.push_str(&format!(" AbilityName=\"{}\"", escape_attr(a.name)));
    x.push_str(&format!(" AbilityId=\"{}\">", a.ability_id));
    x.push_str(&format!(
        "<EffectIds>{}</EffectIds></COOKED_ABILITY>",
        a.effect_id
    ));
    x.into_bytes()
}

fn escape_attr(value: &str) -> String {
    value
        .replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
}
