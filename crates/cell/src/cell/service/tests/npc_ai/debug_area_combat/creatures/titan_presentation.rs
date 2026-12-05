//! The Straegis Titan presentation (NX-12a, `docs/analysis/npc-combat-v1-1/kit-spec.md`
//! section 4): event sets 1550-1554 and Kismet sequences 3030-3034, seeded by
//! `db/resources/Events/Seed/straegis_titan_events.sql`. The sequences are not
//! cooked into the client's PAK, so the NX-12b overrides supply them.
//!
//! NM-D13 adds event set 1615 and sequence 3125 (`creature_v2_events.sql`): the
//! Ranged Attack (3501) of template 79 plays the target beam through
//! `KIS-SA_Beam_Source_Generic`, bound by the `npc_ability_presentation` row
//! (79, 3501, 1615).

/// The event sets: (event set id, name, sequence id).
const EVENT_SETS: [(i32, &str, i32); 5] = [
    (1550, "Straegis Titan Melee", 3030),
    (1551, "Straegis Titan Ranged Attack", 3031),
    (1552, "Straegis Titan Create Tasker", 3032),
    (1553, "Straegis Titan Detonate Tasker", 3033),
    (1554, "Straegis Titan Phase Transition", 3034),
];

/// The sequences: (sequence id, `pfx1`, `sAnimOneShot` = `cAnimOneShot`).
const SEQUENCES: [(i32, &str, &str); 5] = [
    (3030, "Straegis-VFX.Str-TitanMelee", "DMelee_FINAL"),
    (3031, "Straegis-VFX.Str-TitanRangedAttack", "DRAttack_FINAL"),
    (3032, "Straegis-VFX.Str-TitanCreateTasker", "CreateTasker"),
    (
        3033,
        "Straegis-VFX.Str-TitanDetonateTasker",
        "DentonateTasker_FINAL",
    ),
    (3034, "Straegis-VFX.Str-TitanTransition", "DTransition"),
];

/// The generic Kismet route every sequence uses (kit-spec.md section 4).
const KIS: &str = "KIS-abilities_human.KIS-SA_Effect_Source";

/// The NM-D13 target beam: (event set id, name, sequence id).
const BEAM: (i32, &str, i32) = (1615, "Straegis Titan Ranged Attack (target beam)", 3125);

/// The Kismet route of the NM-D13 beam (NY-54g section 2).
const BEAM_KIS: &str = "KIS-abilities_human.KIS-SA_Beam_Source_Generic";

/// The four NVPs of a sequence, in seed order: `pfx1`, `sAnimOneShot`,
/// `cAnimOneShot`, `useAnims`.
fn expected_nvps(pfx: &str, anim: &str) -> Vec<(String, String)> {
    vec![
        ("pfx1".to_owned(), pfx.to_owned()),
        ("sAnimOneShot".to_owned(), anim.to_owned()),
        ("cAnimOneShot".to_owned(), anim.to_owned()),
        ("useAnims".to_owned(), "1".to_owned()),
    ]
}

/// No Titan presentation sequence (3030-3034, and the NM-D13 beam 3125) is in
/// the client's cooked Kismet
/// PAK: a cooked entry would shadow the NX-12b override. Revert proof: a cooked
/// entry for any of the ids fails here by name. Skips when the PAK is absent.
#[test]
fn titan_sequence_ids_are_not_cooked() {
    let pak = concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/../../data/cache/CookedDataKismetSeqEvent.pak"
    );
    let Ok(file) = std::fs::File::open(pak) else {
        eprintln!("skipped: {pak} is absent");
        return;
    };
    let mut archive = zip::ZipArchive::new(file).expect("the Kismet sequence PAK is a ZIP");
    for i in 0..archive.len() {
        let entry = archive.by_index(i).expect("PAK entry");
        let name = entry.name().expect("PAK entry name").into_owned();
        let Some(id) = name.strip_prefix('_').and_then(|s| s.parse::<i32>().ok()) else {
            continue;
        };
        assert!(
            !SEQUENCES.iter().any(|(seq, _, _)| *seq == id) && id != BEAM.2,
            "sequence {id} is cooked in the client PAK"
        );
    }
}

mod live_db {
    use super::*;
    use crate::test_support::require_db_or_skip;

    /// The five event sets (names and links), their sequences (event 1001, the
    /// KIS route) and their NVP lists in order load exactly as the seed writes
    /// them. Revert proof: dropping the seed file or its `\ir` line in
    /// db/database.sql leaves no rows and fails here.
    #[tokio::test]
    async fn live_db_titan_event_sets_load() {
        let pool = require_db_or_skip!();
        let sets: Vec<(i32, String, i32)> = sqlx::query_as(
            "SELECT s.event_set_id, s.name, ess.sequence_id \
             FROM resources.event_sets s \
             JOIN resources.event_sets_sequences ess ON ess.event_set_id = s.event_set_id \
             WHERE s.event_set_id BETWEEN 1550 AND 1554 ORDER BY s.event_set_id",
        )
        .fetch_all(&pool)
        .await
        .expect("event set query");
        let want_sets: Vec<(i32, String, i32)> = EVENT_SETS
            .iter()
            .map(|(id, name, seq)| (*id, name.to_string(), *seq))
            .collect();
        assert_eq!(sets, want_sets, "the five Titan event sets and their links");

        let seqs: Vec<(i32, i32, String)> = sqlx::query_as(
            "SELECT sequence_id, event_id, kismet_script_name FROM resources.sequences \
             WHERE sequence_id BETWEEN 3030 AND 3034 ORDER BY sequence_id",
        )
        .fetch_all(&pool)
        .await
        .expect("sequence query");
        let want_seqs: Vec<(i32, i32, String)> = SEQUENCES
            .iter()
            .map(|(id, _, _)| (*id, 1001, KIS.to_owned()))
            .collect();
        assert_eq!(
            seqs, want_seqs,
            "five sequences on event 1001 with the KIS route"
        );

        let nvps: Vec<(i32, String, String)> = sqlx::query_as(
            "SELECT sequence_id, name, value FROM resources.sequences_nvp \
             WHERE sequence_id BETWEEN 3030 AND 3034 ORDER BY sequence_id, ctid",
        )
        .fetch_all(&pool)
        .await
        .expect("sequence NVP query");
        for &(id, pfx, anim) in SEQUENCES.iter() {
            let got: Vec<(String, String)> = nvps
                .iter()
                .filter(|r| r.0 == id)
                .map(|r| (r.1.clone(), r.2.clone()))
                .collect();
            assert_eq!(got, expected_nvps(pfx, anim), "NVPs of sequence {id}");
        }
    }

    /// NM-D13: set 1615 links sequence 3125 on event 1001 through
    /// Beam_Source_Generic, with the NVPs pfxBeam and abilityDelay in seed order.
    /// Revert proof: dropping the NM-D13 rows from creature_v2_events.sql
    /// leaves no rows and fails here.
    #[tokio::test]
    async fn live_db_titan_beam_set_loads() {
        let pool = require_db_or_skip!();
        let sets: Vec<(i32, String, i32)> = sqlx::query_as(
            "SELECT s.event_set_id, s.name, ess.sequence_id \
             FROM resources.event_sets s \
             JOIN resources.event_sets_sequences ess ON ess.event_set_id = s.event_set_id \
             WHERE s.event_set_id = 1615",
        )
        .fetch_all(&pool)
        .await
        .expect("event set query");
        assert_eq!(
            sets,
            vec![(BEAM.0, BEAM.1.to_owned(), BEAM.2)],
            "set 1615 and its link"
        );
        let seqs: Vec<(i32, i32, String)> = sqlx::query_as(
            "SELECT sequence_id, event_id, kismet_script_name FROM resources.sequences \
             WHERE sequence_id = 3125",
        )
        .fetch_all(&pool)
        .await
        .expect("sequence query");
        assert_eq!(
            seqs,
            vec![(BEAM.2, 1001, BEAM_KIS.to_owned())],
            "sequence 3125"
        );
        let nvps: Vec<(String, String)> = sqlx::query_as(
            "SELECT name, value FROM resources.sequences_nvp \
             WHERE sequence_id = 3125 ORDER BY ctid",
        )
        .fetch_all(&pool)
        .await
        .expect("sequence NVP query");
        let want: Vec<(String, String)> = vec![
            (
                "pfxBeam".to_owned(),
                "Straegis-VFX.Str-TitanRangedAttack".to_owned(),
            ),
            ("abilityDelay".to_owned(), "0".to_owned()),
        ];
        assert_eq!(nvps, want, "NVPs of sequence 3125");
    }

    /// NM-D13: the Titan (79) Ranged Attack (3501) resolves through the
    /// presentation row to set 1615 and on to sequence 3125; the lineup copy
    /// (1570) has no row, and set 1551 still maps to 3031. Revert proof:
    /// dropping the (79, 3501, 1615) row fails the first assertion.
    #[tokio::test]
    async fn live_db_titan_ranged_resolves_to_beam_3125() {
        use crate::cell::spawner::{load_event_set_sequences, load_npc_ability_presentation};
        let pool = require_db_or_skip!();
        let presentation = load_npc_ability_presentation(&pool)
            .await
            .expect("npc_ability_presentation loads");
        let sequences = load_event_set_sequences(&pool)
            .await
            .expect("event set sequences load");
        assert_eq!(
            presentation.get(&(79, 3501)),
            Some(&1615),
            "Titan Ranged Attack plays set 1615"
        );
        assert_eq!(
            presentation.get(&(1570, 3501)),
            None,
            "the lineup Titan keeps set 1551"
        );
        assert_eq!(
            sequences.get(&(1615, 1001)),
            Some(&3125),
            "set 1615 Ability_End is 3125"
        );
        assert_eq!(
            sequences.get(&(1551, 1001)),
            Some(&3031),
            "set 1551 is unchanged"
        );
    }
}
