//! NY-34 (D-NY6, torso only): the Debug Area Jaffa Lieutenant (template 1381)
//! differs from the Jaffa Guard (template 1380) only by its torso entry
//! `AR_JM_PT1_PT100PT101PC100PS100` (ORIGINAL CLIENT VERIFIED, AR_J_Praxis
//! export 21) and its name. Every other column is equal.

mod live_db {
    use crate::test_support::require_db_or_skip;

    /// The Jaffa Guard reference template (NY-01 pen).
    const GUARD: i32 = 1380;
    /// The Jaffa Lieutenant reference template (NY-34).
    const LIEUTENANT: i32 = 1381;
    /// The torso entry the guard wears.
    const GUARD_TORSO: &str = "AR_J_Praxis.AR_JM_PT1_PT100";
    /// The torso entry the lieutenant wears (shoulders and cape added).
    const LIEUTENANT_TORSO: &str = "AR_J_Praxis.AR_JM_PT1_PT100PT101PC100PS100";

    /// Loads one template row as a JSON object keyed by column name.
    async fn template_columns(
        pool: &sqlx::PgPool,
        id: i32,
    ) -> serde_json::Map<String, serde_json::Value> {
        let row: serde_json::Value = sqlx::query_scalar(
            "SELECT to_jsonb(t) FROM resources.entity_templates t WHERE template_id = $1",
        )
        .bind(id)
        .fetch_one(pool)
        .await
        .expect("template row loads");
        row.as_object().cloned().expect("template row is an object")
    }

    /// The `components` array of a template row as its entry strings.
    fn components_of(row: &serde_json::Map<String, serde_json::Value>) -> Vec<String> {
        row["components"]
            .as_array()
            .expect("components is an array")
            .iter()
            .map(|v| v.as_str().expect("component is text").to_owned())
            .collect()
    }

    /// The lieutenant differs from the guard only by the torso entry and the
    /// name. The revert proof is restoring `GUARD_TORSO` on 1381.
    #[tokio::test]
    async fn live_db_lieutenant_differs_from_the_guard_only_by_evidence() {
        let pool = require_db_or_skip!();
        let guard = template_columns(&pool, GUARD).await;
        let lieutenant = template_columns(&pool, LIEUTENANT).await;

        let guard_parts = components_of(&guard);
        let lt_parts = components_of(&lieutenant);
        assert!(
            lt_parts.iter().any(|p| p == LIEUTENANT_TORSO),
            "1381 must wear {LIEUTENANT_TORSO}, got {lt_parts:?}"
        );
        assert!(
            guard_parts.iter().any(|p| p == GUARD_TORSO)
                && !guard_parts.iter().any(|p| p == LIEUTENANT_TORSO),
            "1380 must wear {GUARD_TORSO} without the NY-34 suffix, got {guard_parts:?}"
        );
        let swapped: Vec<String> = lt_parts
            .iter()
            .map(|p| {
                if p == LIEUTENANT_TORSO {
                    GUARD_TORSO.to_owned()
                } else {
                    p.clone()
                }
            })
            .collect();
        assert_eq!(
            swapped, guard_parts,
            "with the torso swapped back, 1381 components equal 1380"
        );

        let mut lt_rest = lieutenant.clone();
        let mut guard_rest = guard.clone();
        for column in ["template_id", "template_name", "name_id", "components"] {
            lt_rest.remove(column);
            guard_rest.remove(column);
        }
        assert_eq!(
            lt_rest, guard_rest,
            "every other column of 1381 equals 1380"
        );
    }
}
