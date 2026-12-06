//! Startup load of the NPC aggro presentation table (NM-S03b, D-NM57).
//!
//! Reads `resources.npc_aggro_presentation` into the
//! [`NpcAggroPresentation`] resource. A failed read leaves the resource
//! empty, so no NPC gets a cue, and the failure is named in the boot summary.

use sqlx::PgPool;

use super::super::space_manager::SpaceManager;
use super::super::spawner;
use super::npc_ai::NpcAggroPresentation;
use super::startup_report::cache_failed;

/// Load the aggro presentation rows into `space_mgr.resources`, or name the
/// cache in `failed_caches` when the read fails.
pub(super) async fn load(
    pool: &PgPool,
    space_mgr: &mut SpaceManager,
    failed_caches: &mut Vec<&'static str>,
) {
    match spawner::load_npc_aggro_presentation(pool).await {
        Ok(map) => {
            space_mgr.resources.insert(NpcAggroPresentation(map));
        }
        Err(e) => {
            failed_caches.push(cache_failed(
                "npc_aggro_presentation",
                e,
                "NPC aggro cues are not loaded",
            ));
        }
    }
}
