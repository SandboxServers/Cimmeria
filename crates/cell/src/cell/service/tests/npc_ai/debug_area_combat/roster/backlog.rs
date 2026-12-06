//! NR-35: the V2 backlog recount. Every seeded template resolves under the
//! production policy with no placeholder (D-NR5), and the count that resolves
//! `Unresolved` is the one backlog.md § After reports. Revert proof: putting
//! any batch row back to NULL raises the count and fails the test below.
//! TEST ONLY / NOT TESTED LIVE.

mod live_db {
    use cimmeria_cell_world::cell::combat::combat_profile::{
        resolve_npc_combat_profile, CombatProfileSource, PLACEHOLDER_POLICY,
    };

    use crate::cell::spawner::load_spawn_templates;
    use crate::test_support::require_db_or_skip;

    /// The `Unresolved` count after the V2 batches, from the run that set it:
    /// 53 hold-fire pins (batch-spec § 4) and 296 other rows (backlog.md § After).
    /// NM-D27a moved it from 347 to 349: the Beacon (77) and its lineup twin
    /// (1568) lost set 386 (D-NM40).
    const V2_UNRESOLVED_AFTER: usize = 349;

    /// No seeded template resolves to the 592 placeholder, and exactly
    /// `V2_UNRESOLVED_AFTER` resolve `Unresolved`. Revert proof: a batch row
    /// back at NULL adds one `Unresolved` and fails the count.
    #[tokio::test]
    async fn live_db_v2_backlog_matches_the_ledger() {
        let pool = require_db_or_skip!();
        let templates = load_spawn_templates(&pool)
            .await
            .expect("load_spawn_templates must succeed");
        let mut placeholder = 0;
        let mut unresolved = 0;
        for record in templates.values() {
            let profile = resolve_npc_combat_profile(
                &record.ability_ids,
                record.components.as_deref(),
                PLACEHOLDER_POLICY,
            );
            match profile.source {
                CombatProfileSource::LegacyPlaceholder => placeholder += 1,
                CombatProfileSource::Unresolved => unresolved += 1,
                CombatProfileSource::ExplicitSet => {}
            }
        }
        assert_eq!(placeholder, 0, "D-NR5: no template may resolve to 592");
        assert_eq!(
            unresolved,
            V2_UNRESOLVED_AFTER,
            "Unresolved count of {} templates (backlog.md § After)",
            templates.len()
        );
    }
}
