//! Live-DB: the seeded `npc_projectile_travel` rows load into the space
//! manager's `NpcCombatTiming` and resolve per weapon component (D-NM6, D-A16-1, NM-A16).

use std::time::Duration;

use crate::cell::space_manager::{NpcCombatTiming, ProjectileTravel};
use crate::cell::spawner::load_npc_projectile_travel;
use crate::test_support::require_db_or_skip;

#[tokio::test]
async fn live_db_projectile_travel_rows_load() {
    let pool = require_db_or_skip!();
    let rows = load_npc_projectile_travel(&pool)
        .await
        .expect("npc_projectile_travel must load");
    let n = rows.len();
    let timing = NpcCombatTiming::from_rows(rows);
    let comps = |id: i32| {
        let pool = pool.clone();
        async move {
            sqlx::query_scalar::<_, Vec<String>>(
                "SELECT components FROM resources.entity_templates WHERE template_id = $1",
            )
            .bind(id)
            .fetch_one(&pool)
            .await
            .expect("template components")
        }
    };
    let staff = comps(34).await;
    let ashrak = comps(211).await;
    // 584 Staff Auto Attack: 10000 UU/s = 100 m/s (ORIGINAL CLIENT VERIFIED).
    assert_eq!(
        timing.travel_for(584, &staff),
        Some(ProjectileTravel::Speed(100.0))
    );
    assert_eq!(
        timing.travel_for(584, &staff).unwrap().delay(20.0),
        Duration::from_millis(200)
    );
    assert_eq!(
        timing.travel_for(584, &ashrak),
        None,
        "D-A16-1: the Ashrak ribbon beam (template 211) gets no staff delay"
    );
    // An ability without a row keeps immediate damage.
    assert_eq!(timing.travel_for(985, &staff), None);
    let sources: Vec<(i32, String, String)> = sqlx::query_as(
        "SELECT ability_id, weapon_component, source FROM resources.npc_projectile_travel",
    )
    .fetch_all(&pool)
    .await
    .expect("source rows");
    assert_eq!(sources.len(), n);
    for (id, weapon, src) in &sources {
        assert!(
            src.contains("ORIGINAL CLIENT VERIFIED") || src.contains("EARLIEST LEGACY DATA"),
            "ability {id} ({weapon}) source lacks an allowed evidence class: {src}"
        );
    }
}
