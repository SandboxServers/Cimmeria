# NM-O03e worknote (coder)

Status: done, ready for review

## Done
- Owner credit in `owner_credit.rs` (11 unit tests); `death/mod.rs` gate to `owner_credit::pays_nobody`; `side_effects.rs` dispatch through `owner_credit::grant_if_owned`.
- Catalog entry: `docs/architecture/observability-target-catalog.md`, owned-kill paragraph under `pets.credit` (module target `abilities`).
- Review fix pass 1 (N1, N3, N4, N5 as commits; N2 squashed):
  - N1: pet test sets `transfer_xp = 0.4`, asserts owner 10, mate 25.
  - N4: owned-kill dispatch moved into `owner_credit.rs`.
  - N5: owned `xp_overflow` and `transfer_xp_invalid` log WARN; catalog lists the per-share reasons.

## Revert proofs
- N1 (kill_xp_payout bypassed, raw share paid): `a_pet_killing_blow_scales_only_its_owners_share` fails (`left: [(10, 25), (11, 25)]`). Restored.
- pays_nobody (NPC-held arm returns false): `an_npc_held_kill_pays_nobody_and_rolls_no_loot` fails. `an_owned_npc_killed_by_an_npc_pays_the_owner` still passes under this revert, so it does not prove the arm. Restored.
- Earlier, from the first session: kill_credit forced Legacy (6 owner tests fail); xp_shares unsplit (squad split, late-joiner and pet-scale tests fail). Restored.

## Deviations
- Line budgets waived by coordinator ruling: `owner_credit.rs` is over the packet's 250-line soft budget and `owner_credit_tests.rs` over its 300-line budget. Both are under the repo caps (500/700).
- Commit trailers: `Co-Authored-By: Claude Sonnet 5.5` and `Claude-Session`, as the brief asked.

## Decisions to keep
- Labels: OWNER DECISION D-NM63 / RECONSTRUCTED / NOT TESTED LIVE on owned-path doc comments.

## Last check status
- cell-combat 1126 passed; live-db package(cimmeria-cell) 989 passed; target_scan 8 passed (cimmeria-server); logging:: 113 passed (cimmeria-server); sentinel_lint 3 passed (cimmeria-test-support).
- Last lane status=ok exit=0 (live-db package(cimmeria-cell), after N5).
