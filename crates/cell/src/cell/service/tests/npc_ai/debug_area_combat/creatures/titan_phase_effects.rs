//! The Straegis Titan damaged-phase sequences (NM-D34-79e-2a, route R2,
//! `docs/analysis/npc-combat-master/re/titan-phase-effects.md`): event sets
//! 1555 and 1556 and Kismet sequences 3035 (HeartD) and 3036 (IdleD), seeded by
//! `db/resources/Events/Seed/straegis_titan_events.sql`. The server re-sends
//! both sequences while the Titan is in phase D (NM-D34-79e-2b); the client
//! resolves them through the `SequenceOverride` entries for the same ids.

/// The Kismet route both damaged-phase sequences use (`event_id` 2000, the
/// target-side variant of the 3030-3034 source route).
const KIS: &str = "KIS-abilities_human.KIS-SA_Effect_Target";

/// The event sets: (event set id, sequence id).
const EVENT_SETS: [(i32, i32); 2] = [(1555, 3035), (1556, 3036)];

/// The sequences: (sequence id, `pfx1`).
const SEQUENCES: [(i32, &str); 2] = [
    (3035, "Straegis-VFX.Str-TitanHeartD"),
    (3036, "Straegis-VFX.Str-TitanIdleD"),
];

/// The three NVPs of a damaged-phase sequence, in seed order: `pfx1`,
/// `pfx1Socket` (`Origin`, not the graph's `Center`) and `pfx1LifeSpan` (8 s).
fn expected_nvps(pfx: &str) -> Vec<(String, String)> {
    vec![
        ("pfx1".to_owned(), pfx.to_owned()),
        ("pfx1Socket".to_owned(), "Origin".to_owned()),
        ("pfx1LifeSpan".to_owned(), "8.0".to_owned()),
    ]
}

mod live_db {
    use super::*;
    use crate::test_support::require_db_or_skip;

    /// The two damaged-phase event sets link to their sequences, the sequences
    /// use event 2000 and the target-side KIS route, and their NVPs are exactly
    /// the seeded three in order. Revert proof: dropping either seed group (or
    /// its `\ir` line in db/database.sql) leaves no rows and fails here.
    #[tokio::test]
    async fn live_db_titan_phase_effect_sequences_resolve() {
        let pool = require_db_or_skip!();
        let links: Vec<(i32, i32)> = sqlx::query_as(
            "SELECT event_set_id, sequence_id FROM resources.event_sets_sequences \
             WHERE event_set_id BETWEEN 1555 AND 1556 ORDER BY event_set_id",
        )
        .fetch_all(&pool)
        .await
        .expect("event set link query");
        assert_eq!(links, EVENT_SETS.to_vec(), "event sets 1555-1556 link");

        let seqs: Vec<(i32, i32, String)> = sqlx::query_as(
            "SELECT sequence_id, event_id, kismet_script_name FROM resources.sequences \
             WHERE sequence_id BETWEEN 3035 AND 3036 ORDER BY sequence_id",
        )
        .fetch_all(&pool)
        .await
        .expect("sequence query");
        let want_seqs: Vec<(i32, i32, String)> = SEQUENCES
            .iter()
            .map(|(id, _)| (*id, 2000, KIS.to_owned()))
            .collect();
        assert_eq!(
            seqs, want_seqs,
            "sequences 3035-3036 on event 2000 with the target KIS route"
        );

        let nvps: Vec<(i32, String, String)> = sqlx::query_as(
            "SELECT sequence_id, name, value FROM resources.sequences_nvp \
             WHERE sequence_id BETWEEN 3035 AND 3036 ORDER BY sequence_id, ctid",
        )
        .fetch_all(&pool)
        .await
        .expect("sequence NVP query");
        for &(id, pfx) in SEQUENCES.iter() {
            let got: Vec<(String, String)> = nvps
                .iter()
                .filter(|r| r.0 == id)
                .map(|r| (r.1.clone(), r.2.clone()))
                .collect();
            assert_eq!(got, expected_nvps(pfx), "NVPs of sequence {id}");
        }
    }
}
