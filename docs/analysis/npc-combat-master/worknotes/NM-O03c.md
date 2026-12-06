# NM-O03c worknote (coder session 3 of 3)

## Done
- Part 1 (`385379a3f`): `note_damaging_hit` and `pools` in `cell-world` ownership, hooks in `damage_apply/mod.rs` and `pulse.rs`, clippy fix, original tests.
- Part 2 (`78593ef3b`): `ownership_tap_tests.rs` rewritten to drive `apply_damage_to_target` and `effect_pulse_tick` (13 tests). Revert proofs: seam hook revert fails 5 tests, pulse hook revert fails `a_dot_tick_taps_for_its_caster`.
- Part 3: `npc.ownership` row added to `docs/architecture/observability-target-catalog.md` (CRLF kept).
- Part 4 (`b51c49235`): `attacker_name` on the three rows (the unpaired-id test), `npc.ownership=debug` in `OTEL_FILTER` (target_scan).
- Review fix pass 1 (`34fbe9ac2`): N1 `ownership/tap_tests.rs` (3 tests, revert proofs done), N2 `tap_after_hit` and call sites, N3 stale allow removed.
- Review fix pass 1 (docs): N4 catalog `npc.ownership` Fields sentence, N5 this worknote.

## Left
- Nothing in O03c. Next packet is NM-O03d.

## Deviations
- R-OA-5 and R-OA-9 are referenced by the packet but undefined in `work-packets-o03.md`; no rule text was applied for them.
- `note_damaging_hit` does not read `OwnershipSettings`.
- The heal test (`a_heal_does_not_tap`) pins the `loss <= 0.0` guard: review 1 removed the guard and it failed.
- The threat test calls the tap directly, not through the seam.
- The player-target test is direct because the duel gate refuses player-on-player hits before the seam.

## Last check
- Review fix pass 1 checks (on `34fbe9ac2`): fmt ok; clippy -D warnings ok; ownership_tap 13 passed; kill_credit 17 passed; npc_only_kill 6 passed; cell-combat crate 1114 passed; cimmeria-cell live-DB 984 passed.
- Docs pass checks: sentinel_lint 3 passed (status=ok); target_scan 8 passed (status=ok); logging:: 113 passed (status=ok); fmt --check status=ok.
