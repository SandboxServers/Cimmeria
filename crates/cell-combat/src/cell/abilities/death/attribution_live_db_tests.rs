//! Reward attribution, live-DB half (NM-O06e; OWNER DECISION D-NM63 items
//! 10-15; TEST ONLY, NOT TESTED LIVE). The seeded DoT (1879/2394) and Frag
//! Grenade (2419/3511) from the damage seeds run through the fixtures of
//! `attribution_tests`.

use crate::cell::spawner::{load_ability_defs, load_effect_defs};
use crate::test_support::require_db_or_skip;

use super::attribution_tests::{assert_held_by, due_dot, spawn_mob, strike, world, OWNER};

/// Live-DB: the seeded Frag Grenade (ability 2419, effect 3511) taps its
/// caster as a direct hit (the ground-radius path is covered by
/// `dispatch/tests.rs`, not here), and the seeded DoT (ability 1879, effect
/// 2394) taps its caster on a pulse. Reverting either tap fails its assertion.
#[tokio::test]
async fn live_db_seeded_dot_and_direct_grenade_tap_their_caster() {
    let pool = require_db_or_skip!();
    let effects = load_effect_defs(&pool).await.expect("effect defs load");
    let abilities = load_ability_defs(&pool).await.expect("ability defs load");
    let (mut mgr, _pet, mob) = world();
    mgr.effect_defs.extend(effects);
    mgr.ability_defs.extend(abilities);

    let grenade = mgr.ability_defs[&2419].clone();
    let _ = strike(&mut mgr, OWNER, mob, &grenade).await;
    assert_held_by(&mgr, mob, OWNER);

    let other = spawn_mob(&mut mgr);
    let identity = mgr.player_identity(OWNER);
    due_dot(&mut mgr, other, OWNER, identity, 2394, 1879).await;
    assert_held_by(&mgr, other, OWNER);
}
