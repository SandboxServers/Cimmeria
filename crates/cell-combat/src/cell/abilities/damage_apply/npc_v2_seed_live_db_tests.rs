//! Live-DB guards on the V2 NPC seed (NR-11, batch-spec.md §§ 2-3): the
//! ability sets 366-399 that the NPC rows use, and the damage NVPs of the
//! five auto-attack effects that had none (S2, `NvpPlanner::add`).
//!
//! Drop `ability_sets_npc_v2.sql` or `effect_nvps_npc_v2.sql`, or drop its
//! `\ir` line in `db/database.sql`, and the set or NVP assertions fail.

use crate::cell::spawner::load_effect_defs;
use crate::test_support::require_db_or_skip;

/// `(ability set, ability)` rows of the V2 sets, sorted. Set 365 and the
/// reserved sets stay empty; set 385 is NR-31's Straegis Fighter set (RECONSTRUCTED),
/// and set 386 is NR-37's Straegis Beacon set, 3510 alone (D-NR13, RECONSTRUCTED).
const SET_ROWS: [(i32, i32); 16] = [
    (366, 559),
    (366, 595),
    (373, 1216),
    (374, 1209),
    (374, 1216),
    (375, 1186),
    (375, 1216),
    (380, 983),
    (381, 983),
    (382, 1433),
    (383, 1433),
    (384, 1216),
    (384, 1433),
    (385, 221),
    (386, 3510),
    (390, 733),
];

/// `(effect, HealthDamage, FocusDamage)` for the auto-attack effects of
/// abilities 733, 595, 1216, 1209 and 1186 (`effect_desc`, STRONGLY INFERRED).
const DAMAGE_NVPS: [(i32, &str, &str); 5] = [
    (774, "10", "100"),
    (657, "10", "100"),
    (1381, "15", "150"),
    (1378, "10", "100"),
    (1350, "15", "125"),
];

#[tokio::test]
async fn live_db_npc_v2_seed_sets_and_damage() {
    let pool = require_db_or_skip!();

    let rows: Vec<(i32, i32)> = sqlx::query_as(
        "SELECT ability_set_id, ability_id FROM resources.ability_set_abilities \
         WHERE ability_set_id BETWEEN 366 AND 399 \
         ORDER BY ability_set_id, ability_id",
    )
    .fetch_all(&pool)
    .await
    .expect("ability set rows load");
    assert_eq!(rows, SET_ROWS, "V2 ability sets 366-399 (batch-spec § 2)");

    let (ability_592,): (i64,) = sqlx::query_as(
        "SELECT count(*) FROM resources.ability_set_abilities WHERE ability_id = 592",
    )
    .fetch_one(&pool)
    .await
    .expect("592 count loads");
    assert_eq!(ability_592, 0, "no ability set holds 592");

    let effects = load_effect_defs(&pool).await.expect("effect defs load");
    for (effect_id, health, focus) in DAMAGE_NVPS {
        let def = &effects[&effect_id];
        assert_eq!(
            def.params.get("HealthDamage").map(String::as_str),
            Some(health),
            "effect {effect_id} HealthDamage"
        );
        assert_eq!(
            def.params.get("FocusDamage").map(String::as_str),
            Some(focus),
            "effect {effect_id} FocusDamage"
        );
    }
}
