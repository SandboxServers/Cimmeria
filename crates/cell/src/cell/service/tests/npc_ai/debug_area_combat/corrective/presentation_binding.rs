//! NY-24a (D-NY4): the `resources.npc_ability_presentation` table loads through
//! the startup loader. The table is empty until NY-31 adds the first row, so
//! the guard asserts an empty map; NY-31 changes that assertion on purpose.

mod live_db {
    use crate::cell::spawner::load_npc_ability_presentation;
    use crate::test_support::require_db_or_skip;

    /// The seeded table has no rows yet. The query runs against the real
    /// schema, so dropping the table (or its `\ir` line) fails here.
    #[tokio::test]
    async fn live_db_npc_ability_presentation_loads() {
        let pool = require_db_or_skip!();
        let map = load_npc_ability_presentation(&pool)
            .await
            .expect("npc_ability_presentation loads");
        assert!(map.is_empty(), "NY-31 adds the first row: {map:?}");
    }
}
