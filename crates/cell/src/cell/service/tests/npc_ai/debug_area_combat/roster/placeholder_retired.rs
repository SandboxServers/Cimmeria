//! NR-15 (D-NR5): the 592 Pistol Shot placeholder is retired. Under the
//! production policy no seeded template resolves to it; a template with no
//! explicit set is `Unresolved` and holds fire.

mod live_db {
    use cimmeria_cell_world::cell::combat::combat_profile::{
        resolve_npc_combat_profile, CombatProfileSource, PLACEHOLDER_POLICY,
    };

    use crate::cell::spawner::load_spawn_templates;
    use crate::test_support::require_db_or_skip;

    /// Every seeded template resolves without the placeholder. The test prints
    /// how many resolve `Unresolved` (NR-35 reads that count). Revert proof:
    /// restoring `RequireWeaponEvidence` gives each set-less firearm human 592,
    /// so the list below is not empty and the test fails.
    #[tokio::test]
    async fn live_db_no_template_resolves_to_the_placeholder() {
        let pool = require_db_or_skip!();
        let templates = load_spawn_templates(&pool)
            .await
            .expect("load_spawn_templates must succeed");
        let mut placeholder = Vec::new();
        let mut unresolved = 0;
        for (id, record) in &templates {
            let profile = resolve_npc_combat_profile(
                &record.ability_ids,
                record.components.as_deref(),
                PLACEHOLDER_POLICY,
            );
            match profile.source {
                CombatProfileSource::LegacyPlaceholder => placeholder.push(*id),
                CombatProfileSource::Unresolved => unresolved += 1,
                CombatProfileSource::ExplicitSet => {}
            }
        }
        placeholder.sort_unstable();
        assert!(
            placeholder.is_empty(),
            "no template may resolve to 592: {placeholder:?}"
        );
        println!(
            "placeholder_retired: {unresolved} of {} templates resolve Unresolved",
            templates.len()
        );
    }
}
