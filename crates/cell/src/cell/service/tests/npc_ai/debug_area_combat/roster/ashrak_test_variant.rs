//! NM-D11 (D-NM14): template 1397 is a test-only copy of the Ashrak Assassin
//! (211) that the tester can kill, placed as spawn 14365 in the Debug Area.
//! Only its `level` differs (template 82's, the Bull Jaffa the tester killed);
//! a later fix to 211 that skips 1397 fails the parity test. TEST ONLY / NOT
//! TESTED LIVE.

mod live_db {
    use serde_json::Value;

    use crate::test_support::require_db_or_skip;

    const ORIGINAL: i32 = 211;
    const VARIANT: i32 = 1397;
    const BULL_JAFFA: i32 = 82;
    const VARIANT_SPAWN: i32 = 14365;
    const WORLD: i32 = 1300;
    /// The runtime default aggro radius where both radii are null (18 u).
    const DEFAULT_R: f64 = 18.0;

    async fn template_json(pool: &sqlx::PgPool, id: i32) -> Value {
        sqlx::query_scalar(
            "SELECT to_jsonb(t) FROM resources.entity_templates t WHERE template_id = $1",
        )
        .bind(id)
        .fetch_one(pool)
        .await
        .unwrap_or_else(|e| panic!("template {id} must exist: {e}"))
    }

    /// 1397 equals 211 in every column except `template_id` and `level`, and
    /// its level is 82's. Every other table keyed by `template_id` (the
    /// presentation bindings) carries the same rows for 1397 as for 211.
    /// Revert proof: dropping the 1397 template row and spawn row 14365 fails
    /// at the template load (dropping the template alone fails the seed load
    /// on spawnlist_template_id_fkey); dropping a binding row copied for 1397
    /// fails the binding loop.
    #[tokio::test]
    async fn live_db_ashrak_variant_parity() {
        let pool = require_db_or_skip!();
        let mut orig = template_json(&pool, ORIGINAL).await;
        let mut var = template_json(&pool, VARIANT).await;
        let lvl_82 = template_json(&pool, BULL_JAFFA).await["level"].clone();
        assert!(!lvl_82.is_null(), "template 82 has a level");
        assert_eq!(var["level"], lvl_82, "1397 level is template 82's");
        for o in [&mut orig, &mut var] {
            let m = o.as_object_mut().expect("row is an object");
            m.remove("template_id");
            m.remove("level");
            // `template_name` is UNIQUE, so the variant cannot share 211's.
            m.remove("template_name");
        }
        assert_eq!(
            var, orig,
            "1397 equals 211 in every column but level and the unique template_name"
        );

        // Dynamic SQL does not compile under sqlx 0.9, so the keyed tables are
        // listed: a new `template_id` table fails here until it is added.
        let tables: Vec<String> = sqlx::query_scalar(
            "SELECT DISTINCT c.table_name::text FROM information_schema.columns c \
             WHERE c.table_schema = 'resources' AND c.column_name = 'template_id' \
             AND c.table_name NOT IN ('entity_templates', 'spawnlist') ORDER BY 1",
        )
        .fetch_all(&pool)
        .await
        .expect("list template-keyed tables");
        assert_eq!(
            tables,
            [
                "deployables",
                "encounter_ownership_exception",
                "entity_interactions",
                "npc_ability_presentation",
                "npc_aggro_presentation",
                "npc_melee_reach",
                "pet_summons"
            ],
            "a new template-keyed table needs a 1397 mirror check here"
        );
        // One literal query per table (sqlx 0.9 rejects dynamic SQL). Today
        // only npc_ability_presentation could hold 211 rows; the rest (including
        // npc_aggro_presentation, seeded by NM-S03c with neither id) are empty for both ids,
        // so the check is a guard for later fixes to 211.
        macro_rules! mirror {
            ($table:literal) => {{
                let rows = |id: i32| {
                    let pool = pool.clone();
                    async move {
                        let mut v: Vec<String> = sqlx::query_scalar(concat!(
                            "SELECT (to_jsonb(t) - 'template_id')::text FROM resources.",
                            $table,
                            " t WHERE template_id = $1"
                        ))
                        .bind(id)
                        .fetch_all(&pool)
                        .await
                        .expect("read bindings");
                        v.sort();
                        v
                    }
                };
                assert_eq!(
                    rows(VARIANT).await,
                    rows(ORIGINAL).await,
                    concat!($table, ": 1397 mirrors 211")
                );
            }};
        }
        mirror!("deployables");
        mirror!("encounter_ownership_exception");
        mirror!("entity_interactions");
        mirror!("npc_ability_presentation");
        mirror!("npc_aggro_presentation");
        mirror!("npc_melee_reach");
        mirror!("pet_summons");
    }
    /// Spawn 14365 loads in world 1300 on template 1397 with 14362's respawn,
    /// and is at least max(40, R(1397) + R(n) + 2) m (horizontal) from every
    /// other world-1300 mob spawn, with R = max(aggro, assist; 18 where both
    /// are null) + wander. 14362 and 211 are untouched. Revert proof: moving
    /// 14365 to 6 m from 14362 breaks the distance rule.
    #[tokio::test]
    async fn live_db_ashrak_variant_spawn() {
        let pool = require_db_or_skip!();
        type Row = (
            i32,
            f32,
            f32,
            i32,
            Option<f32>,
            Option<f32>,
            Option<f32>,
            Option<i32>,
        );
        let rows: Vec<Row> = sqlx::query_as(
            "SELECT s.spawn_id, s.x, s.z, s.template_id, t.aggro_radius, t.assist_radius, \
             t.wander_radius, COALESCE(s.respawn_secs, t.respawn_secs) \
             FROM resources.spawnlist s JOIN resources.entity_templates t USING (template_id) \
             WHERE s.world_id = $1 AND t.class = 'mob'",
        )
        .bind(WORLD)
        .fetch_all(&pool)
        .await
        .expect("world-1300 mob spawns");
        let r = |a: Option<f32>, s: Option<f32>, w: Option<f32>| {
            let base = match (a, s) {
                (None, None) => DEFAULT_R,
                (a, s) => f64::from(a.unwrap_or(0.0)).max(f64::from(s.unwrap_or(0.0))),
            };
            base + f64::from(w.unwrap_or(0.0))
        };
        let me = rows
            .iter()
            .find(|x| x.0 == VARIANT_SPAWN)
            .expect("spawn 14365 loads in world 1300");
        assert_eq!(me.3, VARIANT, "14365 uses template 1397");
        let orig = rows.iter().find(|x| x.0 == 14362).expect("14362 stays");
        assert_eq!(orig.3, ORIGINAL, "14362 stays on 211");
        assert_eq!(me.7, orig.7, "14365 respawns as 14362 does");
        let r_me = r(me.4, me.5, me.6);
        assert!(
            (r_me - r(orig.4, orig.5, orig.6)).abs() < 1e-9,
            "R(1397) equals R(211)"
        );
        let mut bad = Vec::new();
        for n in rows.iter().filter(|x| x.0 != VARIANT_SPAWN) {
            let d = f64::from(me.1 - n.1).hypot(f64::from(me.2 - n.2));
            let need = 40.0_f64.max(r_me + r(n.4, n.5, n.6) + 2.0);
            if d < need {
                bad.push(format!("spawn {}: {d:.1} m, need {need:.1} m", n.0));
            }
        }
        assert!(bad.is_empty(), "14365 too close: {bad:#?}");
    }
}
