//! Investigation (NM-D02): the combat-log attacker name of each roster NPC.
//! The server telemetry `attacker_name` is `entity_names().entity_name`: the
//! NPC's own `name_id` text, else its template's `name_id` text (`npc_display_name`).
//! The client combat log shows the name the server sends: `display_name` when
//! non-empty (`onBeingNameUpdate`), else the `name_id` text (`create.rs` 5 and 5b).
//! Findings and the original-name research:
//! `docs/analysis/npc-combat-master/worknotes/nm-d02-log-names.md`.
//! Evidence: ORIGINAL CLIENT VERIFIED for the texts (`npc-name-ids.md`);
//! CURRENT CIMMERIA IMPLEMENTATION for the log path. TEST ONLY / NOT TESTED LIVE.

use super::super::live_db::{fight_space, spawn};
use crate::cell::spawner::load_spawn_templates;
use crate::test_support::require_db_or_skip;

/// The roster NPCs: the Z14 roster (`roster/mod.rs`, 15 templates) plus the Ashrak
/// test variant 1397 (NM-D11), and the Z12 reference pens (`corrective/mod.rs`:
/// NID 24, PRU 4, ScavDog 76, Jaffa 1380 and 1381). Horden (72) is in neither
/// list and is not pinned here.
const ROSTER_TEMPLATES: [i32; 21] = [
    74, 71, 75, 73, 80, 78, 77, 69, 70, 81, 1395, 34, 211, 1397, 82, 1396, 24, 4, 76, 1380, 1381,
];

/// Pinned `(template_id, name_id, display_name, server attacker_name, client_name)`
/// per roster template, in `ROSTER_TEMPLATES` order. `None` in the last two
/// columns is an empty name (the server field or the client log line carries none).
/// The two name columns are equal except for template 75.
const PINNED: &[(i32, Option<i32>, Option<&str>, Option<&str>, Option<&str>)] = &[
    (74, Some(7940), None, Some("Rat"), Some("Rat")),
    (71, Some(26846), None, Some("Carnosaur"), Some("Carnosaur")),
    (75, None, Some("Rhinolion"), None, Some("Rhinolion")),
    (73, Some(7485), None, Some("Lenny"), Some("Lenny")),
    (
        80,
        Some(26844),
        None,
        Some("Twilla Vines"),
        Some("Twilla Vines"),
    ),
    (
        78,
        Some(8090),
        None,
        Some("Straegis Fighter"),
        Some("Straegis Fighter"),
    ),
    (
        77,
        Some(6979),
        None,
        Some("Straegis Beacon"),
        Some("Straegis Beacon"),
    ),
    (
        69,
        Some(7438),
        None,
        Some("Malfunctioning Drone"),
        Some("Malfunctioning Drone"),
    ),
    (70, None, None, None, None),
    (
        81,
        Some(8128),
        None,
        Some("Agnos Drone"),
        Some("Agnos Drone"),
    ),
    (
        1395,
        Some(7552),
        None,
        Some("Op-CORE Soldier"),
        Some("Op-CORE Soldier"),
    ),
    (34, Some(8168), None, Some("Jaffa"), Some("Jaffa")),
    (
        211,
        Some(7751),
        None,
        Some("Ashrak Assassin"),
        Some("Ashrak Assassin"),
    ),
    (
        1397,
        Some(7751),
        None,
        Some("Ashrak Assassin"),
        Some("Ashrak Assassin"),
    ),
    (82, None, None, None, None),
    (
        1396,
        Some(7438),
        None,
        Some("Malfunctioning Drone"),
        Some("Malfunctioning Drone"),
    ),
    (24, Some(7417), None, Some("NID Guard"), Some("NID Guard")),
    (
        4,
        Some(6968),
        None,
        Some("Prisoner Retrieval Unit"),
        Some("Prisoner Retrieval Unit"),
    ),
    (76, None, None, None, None),
    (
        1380,
        Some(8917),
        None,
        Some("Praxis Jaffa Guard"),
        Some("Praxis Jaffa Guard"),
    ),
    (
        1381,
        Some(8918),
        None,
        Some("Praxis Jaffa Lieutenant"),
        Some("Praxis Jaffa Lieutenant"),
    ),
];

/// Investigation (NM-D02): pins current behaviour; TEST ONLY, not a fix.
/// Each roster template spawns an NPC whose server telemetry `attacker_name` is
/// the `name_id` text of the template (the DB join agrees with the live name for
/// every row), and the table is pinned. A template with no `name_id` has no server
/// name whatever its `display_name` says (templates 70, 76 and 82 here; 75 for the
/// server field only). The client combat-log name is pinned in the last column.
#[tokio::test]
async fn live_db_investigation_roster_combat_log_names() {
    let pool = require_db_or_skip!();
    cimmeria_names::reload(&pool).await;
    let templates = load_spawn_templates(&pool).await.expect("templates");
    let mut mgr = fight_space(&pool, [0.0, 0.0, 0.0]).await;
    let mut owned: Vec<(
        i32,
        Option<i32>,
        Option<String>,
        Option<String>,
        Option<String>,
    )> = Vec::new();
    for (i, &template) in ROSTER_TEMPLATES.iter().enumerate() {
        let id = 9000 + i as u32;
        spawn(&mut mgr, &templates, id, template, 10.0 * i as f32, 0.0);
        let (name_id, display_name): (Option<i32>, Option<String>) = sqlx::query_as(
            "SELECT name_id, display_name FROM resources.entity_templates \
             WHERE template_id = $1",
        )
        .bind(template)
        .fetch_one(&pool)
        .await
        .expect("template row");
        let text: Option<String> = match name_id {
            Some(n) => sqlx::query_scalar(
                "SELECT text FROM resources.texts WHERE moniker_id = $1 AND language = 1033",
            )
            .bind(n)
            .fetch_optional(&pool)
            .await
            .expect("client text row"),
            None => None,
        };
        let live = mgr.entity_names(id).entity_name.map(str::to_string);
        assert_eq!(
            live, text,
            "template {template}: the server names the name_id text, or nothing"
        );
        // The client shows `display_name` when it is non-empty (`onBeingNameUpdate`),
        // else the `name_id` text (`create.rs` sections 5 and 5b).
        let client = display_name.clone().filter(|n| !n.is_empty()).or(text);
        owned.push((template, name_id, display_name, live, client));
    }
    let view: Vec<(i32, Option<i32>, Option<&str>, Option<&str>, Option<&str>)> = owned
        .iter()
        .map(|(t, n, d, l, c)| (*t, *n, d.as_deref(), l.as_deref(), c.as_deref()))
        .collect();
    assert_eq!(
        view, PINNED,
        "roster combat-log names, as pinned in nm-d02-log-names.md"
    );
}
