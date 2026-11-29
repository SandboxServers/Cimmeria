//! NY-25: the Z12 combat templates carry their client name text (D-NY5).
//! Templates 4, 207 and 220 take the client texts 6968, 8404 and 8430
//! (`name_id`); templates 70, 72 and 76 stay nameless because the owner's
//! literal is UNRESOLVED (no invented name). Evidence: `npc-name-ids.md`
//! § Seed for NY-25, and the seed comments in `Seed/entity_templates.sql`.
//! Template 75 (Rhinolion) carries the owner's literal `display_name`
//! 'Rhinolion' (D-NY14, RECONSTRUCTED; its `name_id` stays NULL).

mod live_db {
    use crate::test_support::require_db_or_skip;

    /// The pinned `(template_id, name_id)` pairs, in template id order. Template
    /// 24 and the two Jaffa references keep their V1 texts.
    const NAME_IDS: [(i32, i32); 6] = [
        (4, 6968),
        (24, 7417),
        (207, 8404),
        (220, 8430),
        (1380, 8917),
        (1381, 8918),
    ];

    /// Each pinned template has a `name_id`, and each `name_id` has a non-empty
    /// client text in `resources.texts`. Revert proof: restoring 7599 on
    /// template 4 (its empty `_SCRIPTED` text) fails the first assertion.
    #[tokio::test]
    async fn live_db_z12_templates_have_a_combat_log_name() {
        let pool = require_db_or_skip!();
        let template_ids: Vec<i32> = NAME_IDS.iter().map(|(t, _)| *t).collect();
        let rows: Vec<(i32, Option<i32>)> = sqlx::query_as(
            "SELECT template_id, name_id FROM resources.entity_templates \
             WHERE template_id = ANY($1) ORDER BY template_id",
        )
        .bind(template_ids)
        .fetch_all(&pool)
        .await
        .expect("name_id query");
        let want: Vec<(i32, Option<i32>)> = NAME_IDS.iter().map(|(t, n)| (*t, Some(*n))).collect();
        assert_eq!(rows, want, "each Z12 combat template pins its name_id");

        let name_ids: Vec<i32> = NAME_IDS.iter().map(|(_, n)| *n).collect();
        let with_text: Vec<(i32,)> = sqlx::query_as(
            "SELECT DISTINCT moniker_id FROM resources.texts \
             WHERE moniker_id = ANY($1) AND text <> '' ORDER BY moniker_id",
        )
        .bind(name_ids.clone())
        .fetch_all(&pool)
        .await
        .expect("client text query");
        let mut sorted = name_ids;
        sorted.sort_unstable();
        let with_text: Vec<i32> = with_text.into_iter().map(|(id,)| id).collect();
        assert_eq!(
            with_text, sorted,
            "each name_id has a non-empty client text"
        );
    }

    /// Templates 70 (BattleWalker), 72 (Horden) and 76 (ScavDog) have no
    /// `name_id` and no literal `display_name` (D-NY5: UNRESOLVED). A later
    /// owner literal changes this test on purpose.
    #[tokio::test]
    async fn live_db_nameless_combatants_follow_d_ny5() {
        let pool = require_db_or_skip!();
        let rows: Vec<(i32, Option<i32>, Option<String>)> = sqlx::query_as(
            "SELECT template_id, name_id, display_name FROM resources.entity_templates \
             WHERE template_id = ANY($1) ORDER BY template_id",
        )
        .bind(vec![70_i32, 72, 76])
        .fetch_all(&pool)
        .await
        .expect("nameless template query");
        assert_eq!(rows.len(), 3, "templates 70, 72 and 76 exist");
        for (template, name_id, display_name) in rows {
            assert_eq!(
                name_id, None,
                "template {template} keeps name_id NULL (D-NY5)"
            );
            assert!(
                display_name.as_deref().unwrap_or("").is_empty(),
                "template {template} has no literal name (D-NY5)"
            );
        }
    }

    /// Template 75 (Rhinolion) has `display_name` 'Rhinolion' and no `name_id`.
    /// The literal is the client's own noun (text 21662, interactions 1292 and
    /// 1294, dialog 580), so it is RECONSTRUCTED, not a client display text
    /// (D-NY14). Revert proof: dropping the `display_name` column from the
    /// template 75 INSERT fails the assertion below.
    #[tokio::test]
    async fn live_db_rhinolion_carries_its_d_ny14_literal() {
        let pool = require_db_or_skip!();
        let row: (Option<i32>, Option<String>) = sqlx::query_as(
            "SELECT name_id, display_name FROM resources.entity_templates \
             WHERE template_id = $1",
        )
        .bind(75_i32)
        .fetch_one(&pool)
        .await
        .expect("template 75 query");
        assert_eq!(
            row,
            (None, Some("Rhinolion".to_string())),
            "template 75 keeps name_id NULL and display_name 'Rhinolion' (D-NY14)"
        );
    }
}
