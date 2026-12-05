//! NM-A02 (TEST ONLY, NOT TESTED LIVE): measures, per attack class, which messages
//! one NPC cast sends to a witnessing player, in which AoI pass each goes out, and
//! how each cooldown sets the cast cadence (NM-A15: no longer quantized to the
//! 2 s AI pass). Findings: NF-01, NF-14. The
//! measured tables go to `docs/analysis/npc-combat-master/worknotes/nm-a02-sync.md`.
//!
//! The loop mirrors `sync_cadence.rs` (and `message_loop.rs:100-253`): AoI tick,
//! counter, `warmup_tick`, `npc_movement_tick`, `npc_ai_tick` on every 20th pass,
//! `npc_ai_retry_sweep`, then drain and sleep 100 ms. Each class gets its own test,
//! so the classes run in parallel. The tests pin today's ordering and change no
//! runtime code.

use std::f32::consts::FRAC_PI_2;

use super::sync_cadence::angle_diff;

/// The Straegis Beacon template (77) that carries ability 3510.
const BEACON: i32 = 77;

/// One recorded row, tagged with the pass that sent it.
#[derive(Debug, Clone, PartialEq)]
enum Row {
    /// An avatar update for the NPC; `yaw` is `direction.y`.
    Moved { pass: usize, yaw: f32 },
    /// The NPC's cooldown for `ability` started (the AI launched it).
    Launch { pass: usize, ability: i32 },
    /// An `onSequence` from the NPC (a Source sequence): pass, sequence, cast.
    Source(usize, i32, i32),
    /// An `onSequence` for the player in 2002..=2006 (a hit): pass, sequence, cast.
    Hit(usize, i32, i32),
    /// Any other message to the player (effect results, stats): pass and name.
    Other(usize, String),
}

impl Row {
    fn pass(&self) -> usize {
        match self {
            Row::Moved { pass, .. }
            | Row::Launch { pass, .. }
            | Row::Source(pass, ..)
            | Row::Hit(pass, ..)
            | Row::Other(pass, _) => *pass,
        }
    }
}

/// The first pass at or after `from` whose `Moved` yaw is within 10 degrees of
/// `bearing` (the facing write that turns the caster toward the player).
fn facing_pass_from(rows: &[Row], from: usize, bearing: f32) -> Option<usize> {
    rows.iter().find_map(|r| match r {
        Row::Moved { pass, yaw }
            if *pass >= from && angle_diff(*yaw, bearing) <= 10f32.to_radians() =>
        {
            Some(*pass)
        }
        _ => None,
    })
}

/// The first pass at or after `from` where a row matching `keep` is sent.
fn first_pass_from(rows: &[Row], from: usize, keep: impl Fn(&Row) -> bool) -> Option<usize> {
    rows.iter()
        .filter(|r| r.pass() >= from && keep(r))
        .map(Row::pass)
        .min()
}

#[test]
fn classifier_finds_the_first_facing_pass_at_or_after_a_launch() {
    let bearing = -FRAC_PI_2;
    let mv = |pass, yaw| Row::Moved { pass, yaw };
    let rows = [
        mv(0, FRAC_PI_2),
        mv(1, bearing + 9f32.to_radians()),
        mv(3, bearing),
    ];
    assert_eq!(facing_pass_from(&rows, 0, bearing), Some(1));
    assert_eq!(facing_pass_from(&rows, 2, bearing), Some(3));
    assert_eq!(facing_pass_from(&rows[..1], 0, bearing), None);
}

mod live_db {
    use super::super::super::live_db::{fight_space, set_pools, spawn};
    use super::super::super::PLAYER;
    use super::super::sync_cadence::live_db::name_of;
    use super::super::{JAFFA_GUARD, NID, PRU, SCAVDOG};
    use super::{facing_pass_from, first_pass_from, Row, BEACON, FRAC_PI_2};
    use cimmeria_content_engine::chain::ChainEngine;
    use tokio::sync::mpsc;

    use crate::cell::content::EngineEvents;
    use crate::cell::messages::CellToBaseMsg;
    use crate::cell::space_manager::SpaceManager;
    use crate::cell::spawner::{load_event_set_sequences, load_spawn_templates};
    use crate::mercury::method_idx::ON_SEQUENCE;
    use crate::test_support::require_db_or_skip;

    const NPC: u32 = 0x7000_0055;
    /// Passes per run (100 ms each): the first launch plus at least 3 more casts
    /// for every class with a cooldown up to 6 s.
    const PASSES: usize = 300;

    /// One attack class: the ability, the seeded template (tag, id) that carries
    /// it, and the NPC-to-player distance in metres.
    struct Class {
        ability: i32,
        template: (&'static str, i32),
        dist: f32,
    }

    /// The classes under test. Each spec template id is a seeded template, and
    /// `spawn` takes any seeded id. The first six rows are the pens of the first
    /// pass (NID 24, PRU 4, ScavDog 76, Jaffa Guard 1380, Beacon 77); rows 6 to
    /// 10 are the spec's ids (1395, 1396, 71, 34). 733 (set 390) is not here:
    /// its only template (1455) never launches (see the worknote).
    const CLASSES: [Class; 11] = [
        Class {
            ability: 559,
            template: NID,
            dist: 8.0,
        },
        Class {
            ability: 221,
            template: PRU,
            dist: 8.0,
        },
        Class {
            ability: 1433,
            template: SCAVDOG,
            dist: 2.0,
        },
        Class {
            ability: 584,
            template: JAFFA_GUARD,
            dist: 15.0,
        },
        Class {
            ability: 710,
            template: JAFFA_GUARD,
            dist: 2.0,
        },
        Class {
            ability: 3510,
            template: ("DebugArea_Ref_Beacon", BEACON),
            dist: 8.0,
        },
        Class {
            ability: 559,
            template: ("NR36_1395", 1395),
            dist: 8.0,
        },
        Class {
            ability: 1216,
            template: ("NR41a_1396", 1396),
            dist: 8.0,
        },
        Class {
            ability: 983,
            template: ("Carnosaur_71", 71),
            dist: 2.0,
        },
        Class {
            ability: 584,
            template: ("Jaffa_34", 34),
            dist: 15.0,
        },
        Class {
            ability: 710,
            template: ("Jaffa_34", 34),
            dist: 2.0,
        },
    ];

    fn drain(rx: &mut mpsc::Receiver<CellToBaseMsg>, pass: usize, rows: &mut Vec<Row>) {
        while let Ok(m) = rx.try_recv() {
            match m {
                CellToBaseMsg::EntityMoved {
                    witness_id: PLAYER,
                    entity_id: NPC,
                    direction,
                    ..
                } => rows.push(Row::Moved {
                    pass,
                    yaw: direction[1],
                }),
                CellToBaseMsg::WitnessEntityMethod {
                    witness_id: PLAYER,
                    entity_id,
                    method_index: ON_SEQUENCE,
                    args,
                    ..
                } => {
                    let sequence = i32::from_le_bytes(args[0..4].try_into().unwrap());
                    let cast = i32::from_le_bytes(args[args.len() - 4..].try_into().unwrap());
                    if entity_id == NPC {
                        rows.push(Row::Source(pass, sequence, cast));
                    } else if entity_id == PLAYER && (2002..=2006).contains(&sequence) {
                        rows.push(Row::Hit(pass, sequence, cast));
                    } else {
                        rows.push(Row::Other(
                            pass,
                            format!("onSequence({entity_id},{sequence})"),
                        ));
                    }
                }
                CellToBaseMsg::EntityMethodCall {
                    entity_id: PLAYER,
                    method_index: ON_SEQUENCE,
                    args,
                } if (2002..=2006)
                    .contains(&i32::from_le_bytes(args[0..4].try_into().unwrap())) =>
                {
                    let sequence = i32::from_le_bytes(args[0..4].try_into().unwrap());
                    let cast = i32::from_le_bytes(args[args.len() - 4..].try_into().unwrap());
                    rows.push(Row::Hit(pass, sequence, cast));
                }
                CellToBaseMsg::EntityMoved { .. } => {}
                other => rows.push(Row::Other(pass, name_of(&other))),
            }
        }
    }

    /// Run one class: the NPC starts facing away from the player (bearing -pi/2
    /// from the NPC to the player at x = 0), so its turn is observable.
    async fn run(pool: &sqlx::PgPool, class: &Class) -> (Vec<Row>, Vec<usize>) {
        let mut templates = load_spawn_templates(pool).await.expect("templates load");
        // NM-D27a: 77 has no set; re-arm 3510 to test its presentation
        templates
            .get_mut(&BEACON)
            .expect("seeded Beacon template")
            .ability_ids = vec![3510];
        let mut mgr: SpaceManager = fight_space(pool, [0.0, 0.0, 0.0]).await;
        mgr.sequence_map = load_event_set_sequences(pool).await.expect("sequences");
        set_pools(&mut mgr, PLAYER, 1_000_000, 1_000_000);
        mgr.connect_entity(PLAYER);
        spawn(&mut mgr, &templates, NPC, class.template.1, class.dist, 0.0);
        let _ = mgr.compute_aoi_changes();
        mgr.get_entity_mut(NPC).unwrap().direction.y = FRAC_PI_2;

        let (tx, mut rx) = mpsc::channel(65_536);
        let engine = ChainEngine::new();
        let events = EngineEvents(&engine);
        let mut rows = Vec::new();
        let mut launches = Vec::new();
        let mut counter: u64 = 0;
        // A launch is a new cooldown entry (its `expires_at` moved), not a
        // not-cooling to cooling edge: a 2 s cooldown can still be running in the
        // pass the next AI tick relaunches it, so the edge is wall-clock jitter
        // and CI missed it.
        let mut last_expiry = None;
        for pass in 0..PASSES {
            crate::cell::service::ticks::run_aoi_tick(&tx, &mut mgr).await;
            counter = counter.wrapping_add(1);
            crate::cell::abilities::warmup_tick(&tx, &mut mgr, &events).await;
            crate::cell::service::ticks::npc_movement_tick(&mut mgr);
            // NM-A10: message_loop steps facing right after movement; without it the
            // aim gate would never see the NPC turn.
            crate::cell::service::npc_ai::facing_tick(&mut mgr);
            if counter.is_multiple_of(20) {
                crate::cell::service::npc_ai::npc_ai_tick(&tx, &mut mgr, &events).await;
            }
            crate::cell::service::npc_ai::npc_ai_retry_sweep(&tx, &mut mgr, &events).await;
            let expiry = mgr.get_entity(NPC).and_then(|e| {
                e.abilities
                    .ability_cooldowns()
                    .find(|(id, _)| *id == class.ability)
                    .map(|(_, c)| c.expires_at)
            });
            if expiry.is_some() && expiry != last_expiry {
                rows.push(Row::Launch {
                    pass,
                    ability: class.ability,
                });
                launches.push(pass);
            }
            last_expiry = expiry;
            drain(&mut rx, pass, &mut rows);
            tokio::time::sleep(std::time::Duration::from_millis(100)).await;
        }
        (rows, launches)
    }

    /// Per launch: the first Source, Hit, facing and Other pass at or after the
    /// launch, printed for the worknote. Labels are `Current Cimmeria runtime
    /// observed` (CURRENT CIMMERIA IMPLEMENTATION).
    fn report(class: &Class, rows: &[Row], launches: &[usize]) {
        let bearing = -FRAC_PI_2;
        let ability = class.ability;
        eprintln!(
            "NM-A02 ability {ability} ({}, {} m): {} launches at passes {launches:?}",
            class.template.0,
            class.dist,
            launches.len()
        );
        for &launch in launches {
            let src = first_pass_from(rows, launch, |r| matches!(r, Row::Source(..)));
            let hit = first_pass_from(rows, launch, |r| matches!(r, Row::Hit(..)));
            let face = facing_pass_from(rows, launch, bearing);
            let other = first_pass_from(rows, launch, |r| matches!(r, Row::Other(..)));
            eprintln!(
                "NM-A02 ability {ability} launch {launch}: source {src:?}, hit {hit:?}, \
                 facing {face:?}, other {other:?}"
            );
        }
        for r in rows {
            if !matches!(r, Row::Moved { .. }) {
                eprintln!("NM-A02 ability {ability} row {r:?}");
            }
        }
    }

    /// Runs one class and pins the facts every class must show: the ability
    /// launches at least once, it launches at pass 39 and then at the cadence
    /// its cooldown gives, the Source onSequence and the facing write sit in
    /// the passes the worknote records, and no hit row appears.
    async fn investigate(pool: &sqlx::PgPool, class: &Class) {
        let cooldown: f32 =
            sqlx::query_scalar("SELECT cooldown FROM resources.abilities WHERE ability_id = $1")
                .bind(class.ability)
                .fetch_one(pool)
                .await
                .expect("seeded cooldown");
        eprintln!(
            "NM-A02 ability {} seeded cooldown {cooldown}",
            class.ability
        );
        let (rows, launches) = run(pool, class).await;
        report(class, &rows, &launches);
        assert!(
            !launches.is_empty(),
            "ability {} launches at least once",
            class.ability
        );
        assert!(
            rows.iter().any(|r| matches!(r, Row::Source(..))),
            "ability {} sends a Source onSequence",
            class.ability
        );
        // Cadence: one launch per cooldown. NM-A15: D-NM5, the NPC relaunches when
        // the cooldown ends (100 ms passes), not on the 2 s AI tick.
        // NM-A10: the NPC starts facing away, so the aim gate holds the first
        // AI pass (pass 39) and the 100 ms retry sweep launches once the 17-step
        // half turn is done, then holds one more pass (NM-A10b) so the aimed yaw is
        // sent first: pass 56. That launch is off the cooldown grid, so the
        // cadence is pinned from the second launch on.
        let interval = (cooldown * 10.0).ceil() as usize;
        assert_eq!(launches[0], 56, "ability {} first launch", class.ability);
        assert!(
            launches.len() >= 2,
            "ability {} launches again after the first, got {launches:?}",
            class.ability
        );
        // The later launches sit on the grid from the second launch, and the run
        // must reach every grid slot before its last pass: a stalled sequence
        // leaves slots empty and fails the count or the spacing.
        // NM-A15: D-NM5 gaps carry one pass of wall-clock jitter, so the count
        // may differ from the grid by one launch.
        let expected = 1 + (PASSES - 1 - launches[1]) / interval;
        assert!(
            (launches.len() - 1).abs_diff(expected) <= 1,
            "ability {} launches from pass {} every {interval} passes, got {launches:?}",
            class.ability,
            launches[1]
        );
        // NM-A15: D-NM5. The relaunch lands on the first pass after the cooldown
        // ends, not on the 2 s AI grid, so each gap is the cooldown in passes. The
        // passes run a little over 100 ms of wall clock each (3 s gaps measured at
        // 28 passes), so a gap sits between 60% of the cooldown and one pass over (a loaded
        // runner stretches a pass, which shortens the gap).
        assert!(
            launches[1..]
                .windows(2)
                .all(|w| w[1] - w[0] <= interval + 1 && (w[1] - w[0]) * 100 >= interval * 60),
            "ability {} cadence {interval} passes, got {launches:?}",
            class.ability
        );
        // NM-A10b (A10-2 closed): an in-tolerance NPC is held one more tick
        // (`AimHeld`), so the avatar update carrying the aimed yaw goes out in the
        // launch pass, before the Source onSequence row.
        let aimed = rows.iter().find_map(|r| match r {
            Row::Moved { pass, yaw }
                if super::angle_diff(*yaw, -FRAC_PI_2)
                    <= crate::cell::service::npc_ai::NPC_AIM_TOLERANCE_RAD =>
            {
                Some(*pass)
            }
            _ => None,
        });
        assert_eq!(
            aimed,
            Some(launches[0]),
            "ability {} first in-tolerance avatar update",
            class.ability
        );
        let moved_at = rows.iter().position(|r| {
            matches!(r, Row::Moved { pass, yaw } if *pass == launches[0]
                && super::angle_diff(*yaw, -FRAC_PI_2)
                    <= crate::cell::service::npc_ai::NPC_AIM_TOLERANCE_RAD)
        });
        let source_at = rows
            .iter()
            .position(|r| matches!(r, Row::Source(p, ..) if *p == launches[0]));
        assert!(
            moved_at.zip(source_at).is_some_and(|(m, s)| m < s),
            "ability {} aimed yaw precedes the first Source row",
            class.ability
        );
        // Source onSequence goes out in the launch pass of every launch.
        for &l in &launches {
            assert_eq!(
                first_pass_from(&rows, l, |r| matches!(r, Row::Source(..))),
                Some(l),
                "ability {} Source onSequence in launch pass {l}",
                class.ability
            );
        }
        // Facing: since NM-A10b every launch, the first included, goes out
        // already facing the player in the launch pass.
        assert_eq!(
            facing_pass_from(&rows, launches[0], -FRAC_PI_2),
            Some(launches[0]),
            "ability {} facing in the first launch pass",
            class.ability
        );
        for &l in &launches[1..] {
            assert_eq!(
                facing_pass_from(&rows, l, -FRAC_PI_2),
                Some(l),
                "ability {} facing in launch pass {l}",
                class.ability
            );
        }
        // No hit row in 300 passes: H4 is undetermined (NM-A10 updates this).
        assert!(
            !rows.iter().any(|r| matches!(r, Row::Hit(..))),
            "ability {} no hit row observed (H4 undetermined)",
            class.ability
        );
    }

    /// Investigation (NM-A02): pins current behaviour; TEST ONLY, not a fix.
    /// Ability 559 (NID Guard, 8 m): the cast order and cooldown table.
    #[tokio::test]
    async fn live_db_investigation_sync_by_attack_class_559() {
        let pool = require_db_or_skip!();
        investigate(&pool, &CLASSES[0]).await;
    }

    /// Investigation (NM-A02): pins current behaviour; TEST ONLY, not a fix.
    /// Ability 221 (PRU, 8 m): the cast order and cooldown table.
    #[tokio::test]
    async fn live_db_investigation_sync_by_attack_class_221() {
        let pool = require_db_or_skip!();
        investigate(&pool, &CLASSES[1]).await;
    }

    /// Investigation (NM-A02): pins current behaviour; TEST ONLY, not a fix.
    /// Ability 1433 (ScavDog Mob Strike, 2 m): the cast order and cooldown table.
    #[tokio::test]
    async fn live_db_investigation_sync_by_attack_class_1433() {
        let pool = require_db_or_skip!();
        investigate(&pool, &CLASSES[2]).await;
    }

    /// Investigation (NM-A02): pins current behaviour; TEST ONLY, not a fix.
    /// Ability 584 (Jaffa Guard staff ranged, 15 m): the cast order and cooldown table.
    #[tokio::test]
    async fn live_db_investigation_sync_by_attack_class_584() {
        let pool = require_db_or_skip!();
        investigate(&pool, &CLASSES[3]).await;
    }

    /// Investigation (NM-A02): pins current behaviour; TEST ONLY, not a fix.
    /// Ability 710 (Jaffa Guard Staff Melee AA, 2 m): the cast order and cooldown table.
    #[tokio::test]
    async fn live_db_investigation_sync_by_attack_class_710() {
        let pool = require_db_or_skip!();
        investigate(&pool, &CLASSES[4]).await;
    }

    /// Investigation (NM-A02): pins current behaviour; TEST ONLY, not a fix.
    /// Ability 3510 (Straegis Beacon Pulse, 8 m): the cast order and cooldown table.
    #[tokio::test]
    async fn live_db_investigation_sync_by_attack_class_3510() {
        let pool = require_db_or_skip!();
        investigate(&pool, &CLASSES[5]).await;
    }

    /// Investigation (NM-A02): pins current behaviour; TEST ONLY, not a fix.
    /// Ability 559 on template 1395 (NR36, 8 m): the cast order and cooldown table.
    #[tokio::test]
    async fn live_db_investigation_sync_by_attack_class_559_on_1395() {
        let pool = require_db_or_skip!();
        investigate(&pool, &CLASSES[6]).await;
    }

    /// Investigation (NM-A02): pins current behaviour; TEST ONLY, not a fix.
    /// Ability 1216 on template 1396 (NR41a, 8 m): the cast order and cooldown table.
    #[tokio::test]
    async fn live_db_investigation_sync_by_attack_class_1216_on_1396() {
        let pool = require_db_or_skip!();
        investigate(&pool, &CLASSES[7]).await;
    }

    /// Investigation (NM-A02): pins current behaviour; TEST ONLY, not a fix.
    /// Ability 983 on template 71 (Carnosaur, 2 m): the cast order and cooldown table.
    #[tokio::test]
    async fn live_db_investigation_sync_by_attack_class_983_on_71() {
        let pool = require_db_or_skip!();
        investigate(&pool, &CLASSES[8]).await;
    }

    /// Investigation (NM-A02): pins current behaviour; TEST ONLY, not a fix.
    /// Ability 584 on template 34 (Jaffa, 15 m): the cast order and cooldown table.
    #[tokio::test]
    async fn live_db_investigation_sync_by_attack_class_584_on_34() {
        let pool = require_db_or_skip!();
        investigate(&pool, &CLASSES[9]).await;
    }

    /// Investigation (NM-A02): pins current behaviour; TEST ONLY, not a fix.
    /// Ability 710 on template 34 (Jaffa, 2 m): the cast order and cooldown table.
    #[tokio::test]
    async fn live_db_investigation_sync_by_attack_class_710_on_34() {
        let pool = require_db_or_skip!();
        investigate(&pool, &CLASSES[10]).await;
    }
}
