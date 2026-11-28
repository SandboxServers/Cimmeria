//! NY-24a (D-NY4): the `resources.npc_ability_presentation` table loads through
//! the startup loader. NY-31 adds the first row (ScavDog Mob Strike), NR-27a adds
//! the Carnosaur Bite and the Rhinolion Mob Strike, and the guard asserts exactly
//! those rows.

mod live_db {
    use crate::cell::spawner::load_npc_ability_presentation;
    use crate::test_support::require_db_or_skip;

    /// The seeded table binds the ScavDog (76) Mob Strike (1433) to set 1600
    /// (NY-31), the Carnosaur (71) Bite (983) to set 1610 and the Rhinolion (75)
    /// Mob Strike (1433) to set 1611 (NR-27a). The query runs against the real
    /// schema, so dropping the table (or its `\ir` line) fails here, and dropping
    /// a seed row shrinks the map.
    #[tokio::test]
    async fn live_db_npc_ability_presentation_loads() {
        let pool = require_db_or_skip!();
        let map = load_npc_ability_presentation(&pool)
            .await
            .expect("npc_ability_presentation loads");
        assert_eq!(map.len(), 3, "one NY-31 row and two NR-27a rows: {map:?}");
        assert_eq!(map.get(&(76, 1433)), Some(&1600), "ScavDog Mob Strike");
        assert_eq!(map.get(&(71, 983)), Some(&1610), "Carnosaur Bite");
        assert_eq!(map.get(&(75, 1433)), Some(&1611), "Rhinolion Mob Strike");
    }
}
