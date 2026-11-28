//! NY-11 (D-NY1): the Z12 attack abilities resolve their target hit sequences
//! (event 2002, `Effect_Hit_*`) from the seeded DB. The rows are pinned, so a
//! deleted set row or a changed effect fails the test.

mod live_db {
    use crate::cell::spawner::{load_ability_defs, load_effect_defs, load_event_set_sequences};
    use crate::test_support::require_db_or_skip;

    /// The event a target hit sends (the C7 result table: `RC_HIT` -> 2002).
    const HIT_EVENT: i32 = 2002;

    /// Each Z12 attack with its `(effect_id, event_set_id, sequence_id)` rows
    /// for 2002, as `plan_effect_sequences` resolves them. An ability with no
    /// rows is an NY-03 asset gap.
    const PINNED: [(i32, &[(i32, i32, i32)]); 5] = [
        (559, &[(5310, 289, 313)]),
        (221, &[(264, 803, 1867)]),
        (1433, &[(1717, 301, 348)]),
        (584, &[(646, 262, 263)]),
        (710, &[(736, 301, 348)]),
    ];

    /// Resolves the 2002 rows of every Z12 attack the way `plan_effect_sequences`
    /// does: the effect's event set, then the set's row for 2002, one row per
    /// sequence id.
    #[tokio::test]
    async fn live_db_z12_abilities_resolve_their_hit_sequences() {
        let pool = require_db_or_skip!();
        let abilities = load_ability_defs(&pool).await.expect("abilities load");
        let effects = load_effect_defs(&pool).await.expect("effects load");
        let sequences = load_event_set_sequences(&pool)
            .await
            .expect("event set sequences load");
        let actual: Vec<(i32, Vec<(i32, i32, i32)>)> = super::super::Z12_ABILITIES
            .iter()
            .map(|&ability_id| {
                let effect_ids = abilities
                    .get(&ability_id)
                    .map_or(&[][..], |d| d.effect_ids.as_slice());
                let mut rows: Vec<(i32, i32, i32)> = Vec::new();
                for &effect_id in effect_ids {
                    let Some(set) = effects.get(&effect_id).and_then(|e| e.event_set_id) else {
                        continue;
                    };
                    let Some(&seq) = sequences.get(&(set, HIT_EVENT)) else {
                        continue;
                    };
                    if !rows.iter().any(|r| r.2 == seq) {
                        rows.push((effect_id, set, seq));
                    }
                }
                (ability_id, rows)
            })
            .collect();
        let want: Vec<(i32, Vec<(i32, i32, i32)>)> = PINNED
            .iter()
            .map(|(ability_id, rows)| (*ability_id, rows.to_vec()))
            .collect();
        assert_eq!(
            actual, want,
            "Z12 hit sequences differ from the pinned table"
        );
    }
}
