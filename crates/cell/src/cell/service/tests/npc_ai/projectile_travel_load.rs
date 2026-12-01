//! Live-DB: the seeded `npc_projectile_travel` rows load into the space
//! manager's `NpcCombatTiming` (D-NM6, NM-A16).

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
    let timing = NpcCombatTiming::from_rows(rows);
    // 584 Staff Auto Attack: 10000 UU/s = 100 m/s (ORIGINAL CLIENT VERIFIED).
    assert_eq!(
        timing.projectile_travel.get(&584),
        Some(&ProjectileTravel::Speed(100.0))
    );
    assert_eq!(
        timing.projectile_travel[&584].delay(20.0),
        Duration::from_millis(200)
    );
    // An ability without a row is absent: it keeps immediate damage.
    assert!(!timing.projectile_travel.contains_key(&985));
    assert_eq!(timing.projectile_travel.len(), 1);
}
