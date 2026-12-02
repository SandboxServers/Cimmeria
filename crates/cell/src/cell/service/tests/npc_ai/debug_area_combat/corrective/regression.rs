//! NY-41 regression sweep, the Z12 contract after NY-20. The five reference rows
//! keep their V1 templates, tags, respawn 20 s, aggression and loot tables. The NY
//! changes to the names (NY-25), the Lieutenant torso (NY-34) and the ScavDog
//! presentation row (NY-31) are pinned here as values. The ability set ids stay
//! pinned by `creatures/v1_regression.rs` (NX-20). Evidence:
//! `docs/analysis/npc-combat-v1-2/evidence-registry.md`.

use super::super::reference::ref_row;
use super::super::world_records;
use super::{JAFFA_GUARD, JAFFA_LIEUTENANT, NID, PRU, SCAVDOG};

/// Each Z12 pen: its tag and template, and the loot table its spawn carries
/// (the NID Guard keeps table 2; the other four carry none).
const PENS: [((&str, i32), Option<i32>); 5] = [
    (NID, Some(2)),
    (PRU, None),
    (SCAVDOG, None),
    (JAFFA_GUARD, None),
    (JAFFA_LIEUTENANT, None),
];

/// The five pens keep their tags, templates, 20 s respawn, aggression (no
/// override) and loot tables in the seeded spawnlist and templates. Revert
/// proof: changing any tag, template, respawn, override or loot table fails.
#[test]
fn v1_z12_spawns_hold() {
    let records = world_records();
    for ((tag, template), loot) in PENS {
        let row = ref_row(&records, tag);
        assert_eq!(row.template_id, template, "{tag} template");
        assert_eq!(row.respawn_secs, Some(20), "{tag} respawns in 20 s");
        assert_eq!(row.aggression_override, None, "{tag} is aggressive");
        assert_eq!(row.loot_table_id, loot, "{tag} loot table");
    }
}

mod live_db {
    use crate::cell::spawner::load_npc_ability_presentation;
    use crate::test_support::require_db_or_skip;

    /// The Z12 name ids by template, in id order. NY-25 gives template 4 the
    /// client text 6968; 7599 is the empty scripted text.
    const NAMES: [(i32, Option<i32>); 4] = [
        (4, Some(6968)),
        (24, Some(7417)),
        (1380, Some(8917)),
        (1381, Some(8918)),
    ];

    /// The torso entry the Jaffa Lieutenant (1381) wears (NY-34, D-NY6).
    const LIEUTENANT_TORSO: &str = "AR_J_Praxis.AR_JM_PT1_PT100PT101PC100PS100";

    /// The Z12 templates keep their V1 pens and their NY name ids, the Lieutenant
    /// keeps the NY-34 torso, and NY-31 binds ScavDog Mob Strike (1433) to set
    /// 1624 (NM-C14a, was 1600) (the exact table is pinned in `presentation_binding.rs`). Revert
    /// proof: restoring the 7599 name on template 4, the old torso on 1381 or
    /// dropping the presentation row fails.
    #[tokio::test]
    async fn live_db_v1_z12_contract_holds() {
        let pool = require_db_or_skip!();

        let ids: Vec<i32> = NAMES.iter().map(|(t, _)| *t).collect();
        let names: Vec<(i32, Option<i32>)> = sqlx::query_as(
            "SELECT template_id, name_id FROM resources.entity_templates \
             WHERE template_id = ANY($1) ORDER BY template_id",
        )
        .bind(ids)
        .fetch_all(&pool)
        .await
        .expect("Z12 name query");
        assert_eq!(names, NAMES.to_vec(), "Z12 name ids (NY-25)");

        let torso: Vec<String> = sqlx::query_scalar(
            "SELECT components FROM resources.entity_templates WHERE template_id = 1381",
        )
        .fetch_one(&pool)
        .await
        .expect("Lieutenant components query");
        assert!(
            torso.iter().any(|c| c == LIEUTENANT_TORSO),
            "1381 wears the NY-34 torso: {torso:?}"
        );

        let presentation = load_npc_ability_presentation(&pool)
            .await
            .expect("npc_ability_presentation loads");
        assert_eq!(
            presentation.get(&(76, 1433)),
            Some(&1624),
            "NY-31 binds ScavDog Mob Strike to set 1624 (NM-C14a, was 1600)"
        );
    }
}
