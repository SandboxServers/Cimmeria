//! Live-DB pins for the addendum 5 § 12.2 seed facts (NM-E24): the effective
//! seed values the owner's corrections rest on (drones 69 and 1396, the
//! ribbon Goa'uld 210 and 211, the Ashrak set 4, the Staff Jaffa tracer, and
//! ability 559's effect). Each test reads what the seeded database holds and
//! pins that; a claim the seed contradicts is listed in the NM-E24 report,
//! and the seed is never edited here.
//!
//! The ribbon Goa'uld pin was proven to fail by changing its expected ability
//! set; the other pins are plain equality assertions on seeded values.
mod live_db {
    use std::collections::BTreeSet;

    use sqlx::PgPool;

    use crate::test_support::require_db_or_skip;

    /// The template's name, faction and ability set, or `None` when absent.
    async fn template(pool: &PgPool, id: i32) -> Option<(String, Option<i32>, Option<i32>)> {
        sqlx::query_as(
            "SELECT template_name, faction, ability_set_id \
             FROM resources.entity_templates WHERE template_id = $1",
        )
        .bind(id)
        .fetch_optional(pool)
        .await
        .expect("entity_templates query must succeed")
    }

    /// Every ability id the ability set holds.
    async fn set_members(pool: &PgPool, set_id: i32) -> BTreeSet<i32> {
        let rows: Vec<(i32,)> = sqlx::query_as(
            "SELECT ability_id FROM resources.ability_set_abilities \
             WHERE ability_set_id = $1",
        )
        .bind(set_id)
        .fetch_all(pool)
        .await
        .expect("ability_set_abilities query must succeed");
        rows.into_iter().map(|(a,)| a).collect()
    }

    /// The template a spawn places, or `None` when the spawn is absent.
    async fn spawn_template(pool: &PgPool, spawn_id: i32) -> Option<i32> {
        let row: Option<(i32,)> =
            sqlx::query_as("SELECT template_id FROM resources.spawnlist WHERE spawn_id = $1")
                .bind(spawn_id)
                .fetch_optional(pool)
                .await
                .expect("spawnlist query must succeed");
        row.map(|(t,)| t)
    }

    fn assert_set_holds(set: &BTreeSet<i32>, set_id: i32, must: &[i32]) {
        for ability in must {
            assert!(
                set.contains(ability),
                "ability set {set_id} lacks ability {ability}: {set:?}"
            );
        }
    }

    /// Fact 1: template 69 is faction 1 on ability set 373, which holds 1216.
    /// Template 1396 is a separate template (its own name) on set 373. Spawn
    /// 14347 places 69 and spawn 14364 places 1396.
    #[tokio::test]
    async fn npc_seed_pins_debug_area_drone_templates_69_and_1396() {
        let pool = require_db_or_skip!();
        let (name_69, faction_69, set_69) = template(&pool, 69).await.expect("template 69");
        assert_eq!(faction_69, Some(1), "template 69 faction");
        assert_eq!(set_69, Some(373), "template 69 ability set");
        assert_set_holds(&set_members(&pool, 373).await, 373, &[1216]);

        let (name_1396, _, set_1396) = template(&pool, 1396).await.expect("template 1396");
        assert_ne!(name_69, name_1396, "1396 is a separate template");
        assert_eq!(set_1396, Some(373), "template 1396 ability set");

        assert_eq!(spawn_template(&pool, 14347).await, Some(69), "spawn 14347");
        assert_eq!(
            spawn_template(&pool, 14364).await,
            Some(1396),
            "spawn 14364"
        );
    }

    /// Fact 2: template 70 is on ability set 375 (1186 and 1216); template 71
    /// is on set 381 (983).
    #[tokio::test]
    async fn npc_seed_pins_templates_70_and_71_ability_sets() {
        let pool = require_db_or_skip!();
        assert_eq!(template(&pool, 70).await.expect("template 70").2, Some(375));
        assert_set_holds(&set_members(&pool, 375).await, 375, &[1186, 1216]);
        assert_eq!(template(&pool, 71).await.expect("template 71").2, Some(381));
        assert_set_holds(&set_members(&pool, 381).await, 381, &[983]);
    }

    /// Fact 3: templates 210 and 211 are on ability set 4 (584 and 710) and
    /// both carry `WP-Goauld.WP_Ribbon_Elec_1A`; 210 is faction 1 and 211
    /// faction 10. Spawn 14362 places 211, and template 1397 exists.
    #[tokio::test]
    async fn npc_seed_pins_ribbon_goauld_templates_210_and_211() {
        let pool = require_db_or_skip!();
        assert_eq!(template(&pool, 210).await.expect("template 210").1, Some(1));
        assert_eq!(template(&pool, 210).await.expect("template 210").2, Some(4));
        assert_eq!(
            template(&pool, 211).await.expect("template 211").1,
            Some(10)
        );
        assert_eq!(template(&pool, 211).await.expect("template 211").2, Some(4));
        assert_set_holds(&set_members(&pool, 4).await, 4, &[584, 710]);

        for id in [210, 211] {
            let weapon: (bool,) = sqlx::query_as(
                "SELECT 'WP-Goauld.WP_Ribbon_Elec_1A' = ANY(components) \
                 FROM resources.entity_templates WHERE template_id = $1",
            )
            .bind(id)
            .fetch_one(&pool)
            .await
            .expect("components query must succeed");
            assert!(weapon.0, "template {id} carries the ribbon weapon");
        }

        assert_eq!(spawn_template(&pool, 14362).await, Some(211), "spawn 14362");
        assert!(
            template(&pool, 1397).await.is_some(),
            "template 1397 exists"
        );
    }

    /// Fact 4: the Staff Jaffa tracer. Sequence 3154 (event 1001) carries
    /// `pfxDart = VFX-Weapons.Jaffa.WFX-SerpentStaffTracer`, event set 1644
    /// takes it, and templates 34, 1380 and 1381 select set 1644 for ability
    /// 584. Templates 1380 and 1381 are defined in
    /// `entity_templates_debug_area_reference.sql`, not in
    /// `entity_templates.sql`. Templates 1382 and 1383 (NM-J31) carry the same
    /// ability 584 row, so the Staff projectile stays visible on the new Jaffa.
    #[tokio::test]
    async fn npc_seed_pins_staff_jaffa_tracer_selection() {
        let pool = require_db_or_skip!();
        let nvp: Option<(String,)> = sqlx::query_as(
            "SELECT value FROM resources.sequences_nvp \
             WHERE sequence_id = 3154 AND name = 'pfxDart'",
        )
        .fetch_optional(&pool)
        .await
        .expect("sequences_nvp query must succeed");
        assert_eq!(
            nvp.map(|(v,)| v).as_deref(),
            Some("VFX-Weapons.Jaffa.WFX-SerpentStaffTracer"),
            "sequence 3154 pfxDart"
        );

        let seq: (i32,) =
            sqlx::query_as("SELECT event_id FROM resources.sequences WHERE sequence_id = 3154")
                .fetch_one(&pool)
                .await
                .expect("sequences query must succeed");
        assert_eq!(seq.0, 1001, "sequence 3154 is on Ability_End");

        let (in_set,): (i64,) = sqlx::query_as(
            "SELECT COUNT(*) FROM resources.event_sets_sequences \
             WHERE event_set_id = 1644 AND sequence_id = 3154",
        )
        .fetch_one(&pool)
        .await
        .expect("event_sets_sequences query must succeed");
        assert_eq!(in_set, 1, "event set 1644 takes sequence 3154");

        for template_id in [34, 1380, 1381, 1382, 1383] {
            assert!(
                template(&pool, template_id).await.is_some(),
                "template {template_id} exists"
            );
            let (n,): (i64,) = sqlx::query_as(
                "SELECT COUNT(*) FROM resources.npc_ability_presentation \
                 WHERE template_id = $1 AND ability_id = 584 AND event_set_id = 1644",
            )
            .bind(template_id)
            .fetch_one(&pool)
            .await
            .expect("npc_ability_presentation query must succeed");
            assert_eq!(n, 1, "template {template_id} selects set 1644 for 584");
        }
    }

    /// Fact 5: ability 559's `effect_ids` is exactly [5310]; effect 621 is a
    /// separate `effects` row whose `ability_id` is 559 (the Giza effect id of
    /// the same ability). Both effects are on event set 289, `AW Auto Attack
    /// Damage`, script `RangedPhysicalDamage`. No ability row has id 621: 621
    /// is an effect id.
    #[tokio::test]
    async fn npc_seed_pins_ability_559_effects() {
        let pool = require_db_or_skip!();
        let (effects,): (Vec<i32>,) =
            sqlx::query_as("SELECT effect_ids FROM resources.abilities WHERE ability_id = 559")
                .fetch_one(&pool)
                .await
                .expect("abilities query must succeed");
        assert_eq!(effects, vec![5310], "ability 559 effect_ids");

        for effect_id in [621, 5310] {
            let row: (i32, Option<i32>, String, Option<String>) = sqlx::query_as(
                "SELECT ability_id, event_set_id, name, script_name \
                 FROM resources.effects WHERE effect_id = $1",
            )
            .bind(effect_id)
            .fetch_one(&pool)
            .await
            .expect("effects query must succeed");
            assert_eq!(row.0, 559, "effect {effect_id} ability");
            assert_eq!(row.1, Some(289), "effect {effect_id} event set");
            assert_eq!(row.2, "AW Auto Attack Damage", "effect {effect_id} name");
            assert_eq!(
                row.3.as_deref(),
                Some("RangedPhysicalDamage"),
                "effect {effect_id} script"
            );
        }

        let (rows,): (i64,) =
            sqlx::query_as("SELECT COUNT(*) FROM resources.abilities WHERE ability_id = 621")
                .fetch_one(&pool)
                .await
                .expect("abilities query must succeed");
        assert_eq!(rows, 0, "no ability row 621");
    }

    /// The body set, whether the Staff Plasma weapon is in the components, and
    /// `use_cover` of a template, read from the seed.
    async fn j3_template_shape(pool: &PgPool, id: i32) -> (Option<String>, bool, bool) {
        sqlx::query_as(
            "SELECT body_set, 'WP-Jaffa.WP_Staff_Plasma_4A' = ANY(components), use_cover \
             FROM resources.entity_templates WHERE template_id = $1",
        )
        .bind(id)
        .fetch_one(pool)
        .await
        .expect("entity_templates shape query must succeed")
    }

    /// NM-J31 (D-NM112, D-NM113): template 1382 is the female Staff Jaffa (the
    /// Standard Jaffa Female body, the Staff Plasma weapon, `use_cover` false) and
    /// template 1383 is the cover fixture (the 1380 Praxis male body, `use_cover`
    /// true). Spawn 14305 places 1382 and spawn 14306 places 1383, and both
    /// templates carry the aggro presentation row (792, 1001) and the Staff
    /// projectile row (ability 584 on event set 1644). Reverting the seed rows
    /// makes the lookups fail; a missing spawn row fails the spawn check.
    #[tokio::test]
    async fn npc_seed_pins_j3_staff_jaffa_fixtures() {
        let pool = require_db_or_skip!();
        let (body, has_staff, cover) = j3_template_shape(&pool, 1382).await;
        assert_eq!(
            body.as_deref(),
            Some("BS_JaffaFemale.BS_JaffaFemale"),
            "1382 body"
        );
        assert!(has_staff, "1382 carries WP-Jaffa.WP_Staff_Plasma_4A");
        assert!(!cover, "1382 use_cover is false");
        assert_eq!(
            template(&pool, 1382).await.expect("template 1382").2,
            Some(4)
        );

        let (body, _, cover) = j3_template_shape(&pool, 1383).await;
        assert_eq!(
            body.as_deref(),
            Some("BS_JaffaMale.BS_JaffaMale"),
            "1383 body"
        );
        assert!(cover, "1383 use_cover is true");
        assert_eq!(
            template(&pool, 1383).await.expect("template 1383").2,
            Some(4)
        );

        assert_eq!(
            spawn_template(&pool, 14305).await,
            Some(1382),
            "spawn 14305"
        );
        assert_eq!(
            spawn_template(&pool, 14306).await,
            Some(1383),
            "spawn 14306"
        );

        for id in [1382, 1383] {
            let (n,): (i64,) = sqlx::query_as(
                "SELECT COUNT(*) FROM resources.npc_aggro_presentation \
                 WHERE template_id = $1 AND event_set_id = 792 AND event_id = 1001",
            )
            .bind(id)
            .fetch_one(&pool)
            .await
            .expect("npc_aggro_presentation query must succeed");
            assert_eq!(n, 1, "template {id} aggro presentation (792, 1001)");

            let (n,): (i64,) = sqlx::query_as(
                "SELECT COUNT(*) FROM resources.npc_ability_presentation \
                 WHERE template_id = $1 AND ability_id = 584 AND event_set_id = 1644",
            )
            .bind(id)
            .fetch_one(&pool)
            .await
            .expect("npc_ability_presentation query must succeed");
            assert_eq!(n, 1, "template {id} Staff projectile row (584, 1644)");
        }
    }
}
