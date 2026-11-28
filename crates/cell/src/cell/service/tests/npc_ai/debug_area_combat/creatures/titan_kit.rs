//! The Straegis Titan's kit (NX-11, `docs/analysis/npc-combat-v1-1/kit-spec.md`
//! sections 2 and 3): abilities 3500-3503, effects 9170-9174 and their damage
//! NVPs 480-485. Every value is RECONSTRUCTED (README F7); the client names
//! the ids "<Unknown Ability>" (D-NX4).

mod live_db {
    use crate::cell::spawner::{load_ability_defs, load_effect_defs};
    use crate::test_support::require_db_or_skip;

    /// `(ability, cooldown, is_ranged, max_range, effect_ids, event_set_id)`.
    const ABILITIES: [(i32, f32, bool, f32, &[i32], i32); 4] = [
        (3500, 3.0, false, 0.0, &[9170], 1550),
        (3501, 4.0, true, 30.0, &[9171], 1551),
        (3502, 20.0, true, 30.0, &[9172], 1552),
        (3503, 8.0, true, 30.0, &[9173], 1553),
    ];

    /// `(effect, script_name, [(NVP name, value)])`. Effect 9174 is applied
    /// only by the tasker code, so no ability lists it.
    const EFFECTS: [(i32, Option<&str>, &[(&str, &str)]); 5] = [
        (
            9170,
            Some("MeleePhysicalDamage"),
            &[("HealthDamage", "30"), ("FocusDamage", "300")],
        ),
        (
            9171,
            Some("RangedPhysicalDamage"),
            &[("HealthDamage", "25"), ("FocusDamage", "250")],
        ),
        (9172, None, &[]),
        (9173, None, &[]),
        (
            9174,
            Some("RangedPhysicalDamage"),
            &[("HealthDamage", "40"), ("FocusDamage", "400")],
        ),
    ];

    /// Every Titan ability, cooldown, range, effect link and event set load
    /// as the seed writes them, and every effect carries its script and NVPs.
    /// Revert proof: dropping any one of `abilities_straegis_titan.sql`,
    /// `effects_straegis_titan.sql` or `effect_nvps_straegis_titan.sql` (or its
    /// `\ir` line in db/database.sql) fails here.
    #[tokio::test]
    async fn live_db_titan_abilities_resolve() {
        let pool = require_db_or_skip!();
        let abilities = load_ability_defs(&pool).await.expect("ability defs load");
        let effects = load_effect_defs(&pool).await.expect("effect defs load");

        for (id, cooldown, is_ranged, max_range, effect_ids, event_set) in ABILITIES {
            let def = abilities
                .get(&id)
                .unwrap_or_else(|| panic!("ability {id} is seeded"));
            assert_eq!(def.cooldown, cooldown, "ability {id} cooldown");
            assert_eq!(def.is_ranged, is_ranged, "ability {id} is_ranged");
            assert_eq!(def.max_range, max_range, "ability {id} max_range");
            assert_eq!(def.effect_ids, effect_ids, "ability {id} effect_ids");
            assert_eq!(
                def.event_set_id,
                Some(event_set),
                "ability {id} event_set_id"
            );
            assert!(
                !def.effect_ids.contains(&5310),
                "ability {id} must not list effect 5310"
            );
        }

        for (id, script, nvps) in EFFECTS {
            let def = effects
                .get(&id)
                .unwrap_or_else(|| panic!("effect {id} is seeded"));
            assert_eq!(
                def.script_name.as_deref(),
                script,
                "effect {id} script_name"
            );
            for (name, value) in nvps {
                assert_eq!(
                    def.params.get(*name).map(String::as_str),
                    Some(*value),
                    "effect {id} {name}"
                );
            }
        }

        assert!(
            abilities.values().all(|a| !a.effect_ids.contains(&9174)),
            "effect 9174 is in no ability's effect_ids"
        );
    }
}
