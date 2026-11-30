//! Cast trace (NM-A01): one `abilities.lifecycle` row per cast phase.
//!
//! Every phase of one cast writes its row with the same `cast_trace` value,
//! the cast's `effect_seq`, so a cast reads from warmup to stat update in one
//! query. The key is never `caster_id + ability_id`: two casts by the same
//! caster with the same ability would share it. A phase that cannot see the
//! `effect_seq` writes `none`. Logs only: no behaviour or wire change.

use tracing::debug;

use crate::cell::space_manager::SpaceManager;

/// The cast's `effect_seq`, minted at launch (`InstanceId` in the packets).
pub(crate) type InstanceId = i32;
/// An entity id as the cell keys it.
pub(crate) type EntityId = u32;

/// The phases of one cast, in the order a cast reaches them.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum CastPhase {
    /// The cast's `InstanceId` is minted and the warmup starts.
    Warmup,
    /// The main fire animation (`Ability_End`) goes out.
    AbilityEnd,
    /// The source's sequence for the fire phase goes out.
    SourceSequence,
    /// The target's `onStatUpdate` goes out after the hit.
    StatUpdate,
}

impl CastPhase {
    /// The `phase` field value of the row.
    pub(crate) fn as_str(self) -> &'static str {
        match self {
            Self::Warmup => "warmup",
            Self::AbilityEnd => "ability_end",
            Self::SourceSequence => "source_sequence",
            Self::StatUpdate => "stat_update",
        }
    }
}

/// The `cast_trace` field: the cast's `effect_seq`, or `none`.
fn cast_key(cast: Option<InstanceId>) -> String {
    cast.map_or_else(|| "none".to_string(), |c| c.to_string())
}

/// Writes the `abilities.lifecycle` row for one cast phase. Each id is
/// logged with its name; `target_id` is `None` for a cast with no target.
#[allow(clippy::too_many_arguments)] // the C4 signature: one row, every field it logs
pub(crate) fn trace(
    phase: CastPhase,
    cast: Option<InstanceId>,
    caster_id: EntityId,
    caster_name: &str,
    ability_id: u32,
    ability_name: &str,
    target_id: Option<EntityId>,
    target_name: &str,
) {
    debug!(
        target: "abilities.lifecycle",
        event = "cast_phase",
        phase = phase.as_str(),
        cast_trace = %cast_key(cast),
        cast_id = %cast_key(cast), // nt:id-only per-cast sequence number, no name exists
        caster_id,
        caster_name,
        ability_id,
        ability_name,
        target_id = target_id.unwrap_or(0),
        target_name,
        "cast phase"
    );
}

/// Logs the warmup row of a cast, names read from `space_mgr`, and records
/// the cast's `cast_id` on the current span (the caller's cast span).
pub(crate) fn warmup(
    space_mgr: &SpaceManager,
    cast: InstanceId,
    caster_id: EntityId,
    ability_id: i32,
    target_id: i32,
) {
    tracing::Span::current().record("cast_id", cast);
    let target = u32::try_from(target_id).ok().filter(|&t| t != 0);
    trace(
        CastPhase::Warmup,
        Some(cast),
        caster_id,
        space_mgr.entity_label(caster_id).unwrap_or("unknown"),
        ability_id as u32,
        cimmeria_names::book()
            .ability(ability_id)
            .unwrap_or("unknown"),
        target,
        target
            .and_then(|t| space_mgr.entity_label(t))
            .unwrap_or("none"),
    );
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::test_support::LogCapture;

    /// Every phase writes one `abilities.lifecycle` row carrying its phase
    /// string and the cast key.
    #[test]
    fn trace_row_carries_phase_and_key() {
        let guard = LogCapture::install();
        let phases = [
            CastPhase::Warmup,
            CastPhase::AbilityEnd,
            CastPhase::SourceSequence,
            CastPhase::StatUpdate,
        ];
        for phase in phases {
            trace(
                phase,
                Some(77),
                5001,
                "Test Caster",
                42,
                "Test Ability",
                Some(5002),
                "Test Target",
            );
        }
        let rows: Vec<_> = guard
            .all()
            .into_iter()
            .filter(|c| c.target == "abilities.lifecycle")
            .collect();
        assert_eq!(rows.len(), 4, "one row per phase");
        for (row, phase) in rows.iter().zip(phases) {
            assert!(row.has_field("phase", phase.as_str()));
            assert!(row.has_field("cast_trace", "77"));
        }
    }

    /// A phase that cannot see the `effect_seq` writes `none`, and a cast
    /// with no target logs target id 0.
    #[test]
    fn untargeted_row_without_key_writes_none() {
        let guard = LogCapture::install();
        trace(
            CastPhase::Warmup,
            None,
            5001,
            "Test Caster",
            42,
            "Test Ability",
            None,
            "unknown",
        );
        let rows = guard.all();
        let row = rows
            .iter()
            .find(|c| c.target == "abilities.lifecycle")
            .expect("one lifecycle row");
        assert!(row.has_field("cast_trace", "none"));
        assert!(row.has_field("target_id", "0"));
    }
}
