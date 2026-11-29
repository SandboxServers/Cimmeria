//! NR-34 (B8): the V2 hold-fire roster. These templates have no explicit set
//! (NULL `ability_set_id`) by design, so `PLACEHOLDER_POLICY` resolves each to
//! `Unresolved` and it holds fire. Revert proof: giving any pinned row a set
//! fails both tests below.
//!
//! The rows and reasons come from batch-spec § 4 and `evidence-registry.md` § B8.
//! TEST ONLY / NOT TESTED LIVE.

use super::{opt, seed_rows};

/// Every pinned template id with the reason it holds fire.
const HOLD_FIRE: &[(i32, &str)] = &[
    (105, "D-NR1 hold fire (Unas)"),
    (106, "D-NR1 hold fire (Unas)"),
    (107, "D-NR1 hold fire (Unas)"),
    (108, "D-NR1 hold fire (Unas)"),
    (109, "D-NR1 hold fire (Unas)"),
    (110, "D-NR1 hold fire (Unas)"),
    (132, "D-NR1 hold fire (Unas)"),
    (133, "D-NR1 hold fire (Unas)"),
    (134, "D-NR1 hold fire (Unas)"),
    (135, "D-NR1 hold fire (Unas)"),
    (136, "D-NR1 hold fire (Unas)"),
    (137, "D-NR1 hold fire (Unas)"),
    (1562, "A1, no weapon evidence (Android lineup)"),
    (22, "no weapon evidence (other family)"),
    (36, "no weapon evidence (other family)"),
    (147, "no weapon evidence (other family)"),
    (173, "no weapon evidence (other family)"),
    (412, "no weapon evidence (other family)"),
    (17, "no weapon evidence (other family)"),
    (42, "no weapon evidence (other family)"),
    (43, "no weapon evidence (other family)"),
    (44, "no weapon evidence (other family)"),
    (1400, "no weapon evidence (other family)"),
    (1401, "no weapon evidence (other family)"),
    (1402, "no weapon evidence (other family)"),
    (1403, "no weapon evidence (other family)"),
    (1526, "no weapon evidence (other lineup)"),
    (1527, "no weapon evidence (other lineup)"),
    (1528, "no weapon evidence (other lineup)"),
    (1529, "no weapon evidence (other lineup)"),
    (1530, "no weapon evidence (other lineup)"),
    (1531, "no weapon evidence (other lineup)"),
    (1532, "no weapon evidence (other lineup)"),
    (1533, "no weapon evidence (other lineup)"),
    (1534, "no weapon evidence (other lineup)"),
    (1538, "no weapon evidence (other lineup)"),
    (1539, "no weapon evidence (other lineup)"),
    (1540, "no weapon evidence (other lineup)"),
    (1541, "no weapon evidence (other lineup)"),
    (1542, "no weapon evidence (other lineup)"),
    (1543, "no weapon evidence (other lineup)"),
    (1544, "no weapon evidence (other lineup)"),
    (1310, "dummies never fight (training dummy)"),
    (1311, "dummies never fight (training dummy)"),
    (1312, "dummies never fight (training dummy)"),
    (1313, "dummies never fight (training dummy)"),
    (1314, "dummies never fight (training dummy)"),
    (1332, "neutral NPC"),
    (1333, "neutral NPC"),
    (1537, "display only (pet look)"),
    (1415, "display only"),
    (1557, "display only (Lenny baby, D-NR3)"),
    (1558, "display only (V1.1 NX-17 leaves it NULL)"),
];

/// Each pinned template is in the seed with a NULL `ability_set_id`. Revert
/// proof: giving any pinned row a set names its id and reason here.
#[test]
fn hold_fire_rows_have_no_set() {
    let templates = seed_rows(
        "db/resources/Entities/Seed",
        "entity_templates",
        "entity_templates",
    );
    for &(template_id, reason) in HOLD_FIRE {
        let row = templates
            .iter()
            .find(|t| opt::<i32>(t, "template_id") == Some(template_id))
            .unwrap_or_else(|| panic!("template {template_id} ({reason}) is not in the seed"));
        let set: Option<i32> = opt(row, "ability_set_id");
        assert!(
            set.is_none(),
            "template {template_id} ({reason}) must hold fire with no set, has {set:?}"
        );
    }
}

mod live_db {
    use super::HOLD_FIRE;
    use cimmeria_cell_world::cell::combat::combat_profile::{
        resolve_npc_combat_profile, CombatProfileSource, PLACEHOLDER_POLICY,
    };

    use crate::cell::spawner::load_spawn_templates;
    use crate::test_support::require_db_or_skip;

    /// Each pinned template loads, has no ability ids, and resolves
    /// `Unresolved` under the production policy. Revert proof: giving any
    /// pinned row a set makes it `ExplicitSet` and fails here by id and reason.
    #[tokio::test]
    async fn live_db_hold_fire_rows_resolve_unresolved() {
        let pool = require_db_or_skip!();
        let templates = load_spawn_templates(&pool)
            .await
            .expect("load_spawn_templates must succeed");
        let mut bad = Vec::new();
        for &(template_id, reason) in HOLD_FIRE {
            let Some(record) = templates.get(&template_id) else {
                bad.push(format!("{template_id} ({reason}): not loaded"));
                continue;
            };
            if !record.ability_ids.is_empty() {
                bad.push(format!("{template_id} ({reason}): has abilities"));
            }
            let profile = resolve_npc_combat_profile(
                &record.ability_ids,
                record.components.as_deref(),
                PLACEHOLDER_POLICY,
            );
            if profile.source != CombatProfileSource::Unresolved {
                bad.push(format!(
                    "{template_id} ({reason}): resolves {:?}, not Unresolved",
                    profile.source
                ));
            }
        }
        assert!(bad.is_empty(), "hold-fire rows must hold fire: {bad:#?}");
    }
}
