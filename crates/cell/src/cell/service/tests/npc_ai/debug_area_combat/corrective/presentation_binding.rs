//! NY-24a (D-NY4): the `resources.npc_ability_presentation` table loads through
//! the startup loader. NY-31 adds the first row (ScavDog Mob Strike), and the
//! guard asserts exactly that row.

mod live_db {
    use crate::cell::spawner::load_npc_ability_presentation;
    use crate::test_support::require_db_or_skip;

    /// The seeded table binds exactly the ScavDog (76) Mob Strike (1433) to set
    /// 1600 (NY-31). The query runs against the real schema, so dropping the table
    /// (or its `\ir` line) fails here, and dropping the seed row empties the map.
    #[tokio::test]
    async fn live_db_npc_ability_presentation_loads() {
        let pool = require_db_or_skip!();
        let map = load_npc_ability_presentation(&pool)
            .await
            .expect("npc_ability_presentation loads");
        assert_eq!(map.len(), 1, "one NY-31 row: {map:?}");
        assert_eq!(map.get(&(76, 1433)), Some(&1600), "ScavDog Mob Strike");
    }
}
