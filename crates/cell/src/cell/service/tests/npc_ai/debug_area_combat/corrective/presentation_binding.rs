//! NY-24a (D-NY4): the `resources.npc_ability_presentation` table loads through
//! the startup loader. NY-31 adds the first row (ScavDog Mob Strike), NR-27a adds
//! the Carnosaur Bite and the Rhinolion Mob Strike, NR-27b adds the Lenny Mob
//! Strike, the Twilla Tree Mob Strike and the Twilla Tree Drone Ranged, NM-C13a adds
//! the BattleWalker Drone Strike and Drone Ranged and the hostile drone 1396 Drone
//! Ranged, NM-D07 adds the Straegis Fighter Energy Shock, NM-D10 adds the three staff
//! Jaffa Staff Auto Attack rows, NM-D13 adds the Straegis Titan Ranged Attack, NM-J31 adds the two J3 Staff Jaffa fixtures, and the guard asserts
//! exactly those rows.

mod live_db {
    use crate::cell::spawner::load_npc_ability_presentation;
    use crate::test_support::require_db_or_skip;

    /// The seeded table binds the ScavDog (76) Mob Strike (1433) to set 1624
    /// (NM-C14a, was 1600 from NY-31), the Carnosaur (71) Bite (983) to set 1610
    /// and the Rhinolion (75) Mob Strike (1433) to set 1611 (NR-27a), and the
    /// Lenny (73) Mob Strike to 1625 (NM-C14a, was 1612), the Twilla Tree (80)
    /// Mob Strike to 1613 and its Drone Ranged (1216) to 1614 (NR-27b). The
    /// BattleWalker (70) Drone Strike (1186) and Drone Ranged (1216) bind to 1618
    /// and 1619, and the hostile drone (1396) Drone Ranged to 1620 (NM-C13a).
    /// The Straegis Fighter (78) Energy Shock (221) binds to 1632 (NM-D07). The
    /// SGC Jaffa (34) and the staff Jaffa Guard (1380) and Lieutenant (1381) Staff
    /// Auto Attack (584) bind to 1644 (NM-D10). The Straegis Titan (79) Ranged
    /// Attack (3501) binds to 1615 (NM-D13), and the NM-J31 debug clones 1382 and 1383
    /// Staff Auto Attack (584) bind to 1644.
    /// The query runs against the real schema, so dropping the
    /// table (or its `\ir` line) fails here, and dropping a seed row shrinks the map.
    #[tokio::test]
    async fn live_db_npc_ability_presentation_loads() {
        let pool = require_db_or_skip!();
        let map = load_npc_ability_presentation(&pool)
            .await
            .expect("npc_ability_presentation loads");
        assert_eq!(
            map.len(),
            16,
            "one NY-31 row, two NR-27a rows, three NR-27b rows, three NM-C13a rows, one NM-D07 row, three NM-D10 rows, one NM-D13 row and two NM-J31 rows: {map:?}"
        );
        assert_eq!(
            map.get(&(78, 221)),
            Some(&1632),
            "Straegis Fighter Energy Shock"
        );
        assert_eq!(map.get(&(76, 1433)), Some(&1624), "ScavDog Mob Strike");
        assert_eq!(map.get(&(71, 983)), Some(&1610), "Carnosaur Bite");
        assert_eq!(map.get(&(75, 1433)), Some(&1611), "Rhinolion Mob Strike");
        assert_eq!(map.get(&(73, 1433)), Some(&1625), "Lenny Mob Strike");
        assert_eq!(map.get(&(80, 1433)), Some(&1613), "Twilla Tree Mob Strike");
        assert_eq!(
            map.get(&(80, 1216)),
            Some(&1614),
            "Twilla Tree Drone Ranged"
        );
        assert_eq!(
            map.get(&(70, 1186)),
            Some(&1618),
            "BattleWalker Drone Strike"
        );
        assert_eq!(
            map.get(&(70, 1216)),
            Some(&1619),
            "BattleWalker Drone Ranged"
        );
        assert_eq!(
            map.get(&(1396, 1216)),
            Some(&1620),
            "hostile drone Drone Ranged"
        );
        assert_eq!(
            map.get(&(34, 584)),
            Some(&1644),
            "SGC Jaffa Staff Auto Attack"
        );
        assert_eq!(
            map.get(&(1380, 584)),
            Some(&1644),
            "staff Jaffa Guard Staff Auto Attack"
        );
        assert_eq!(
            map.get(&(1381, 584)),
            Some(&1644),
            "staff Jaffa Lieutenant Staff Auto Attack"
        );
        assert_eq!(
            map.get(&(1382, 584)),
            Some(&1644),
            "J3 female Staff Jaffa Staff Auto Attack"
        );
        assert_eq!(
            map.get(&(1383, 584)),
            Some(&1644),
            "J3 cover Staff Jaffa Staff Auto Attack"
        );
        assert_eq!(
            map.get(&(79, 3501)),
            Some(&1615),
            "Straegis Titan Ranged Attack"
        );
    }
}
