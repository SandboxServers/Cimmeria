# NM-D05-F1: hostile drone 1396, its cast ability and sequence

Follow-up to NM-D05 (`nm-d05.md`, ruling pass 3). Test only: no runtime code, seed, damage, cooldown or ability-set change. Findings NF-16, NF-21.

## Result

Hostile drone template 1396 (faction 10, set 373, spawn 14364), 10 u from a connected player, nothing else in range:

| Fact | Value | Evidence class | Status |
|---|---|---|---|
| Ability it launches on the player | 1216 (its only kit entry), 9 launches in 10 passes (none in pass 1, one per pass from pass 2) | Current Cimmeria runtime observed | TEST ONLY / NOT TESTED LIVE |
| `onSequence` the drone sends as source | 15, cast id 1 | Current Cimmeria runtime observed | TEST ONLY / NOT TESTED LIVE |
| `onSequence` sent onto the player (hit) | 314, cast id 0 | Current Cimmeria runtime observed | TEST ONLY / NOT TESTED LIVE |
| Player HP loss | 27 per cast (1,000,000 to 999,757 over 9 casts) | Current Cimmeria runtime observed | TEST ONLY / NOT TESTED LIVE |

This closes the NM-D05 gap: the kit inference `[1216]` is now observed as the launched ability. The sequence ids come from `load_event_set_sequences` (DB seed), so they are the CURRENT CIMMERIA IMPLEMENTATION, not client-confirmed. Whether the client plays sequence 15 and 314 as intended is UNRESOLVED (D-NY2).

## Method

`corrective/observed_pass.rs` runs the `pass()` steps and reads the launches (abilities on cooldown after the warmup tick) and every message before it resets the abilities. `corrective/drone_1396_cast.rs` runs ten passes and pins launch count >= 1, launches inside the kit, and the distinct sequence set `[15, 314]`.

## Revert proof

- Reset moved before the launch read: the test failed ("launched nothing in 10 passes"). Restored, green.
- `OBSERVED_SEQUENCES` changed to `[15, 315]`: failed (left `[15, 314]`). Restored, green.

## Checks

`cargo fmt --check -p cimmeria-cell`, `cargo clippy -p cimmeria-cell --all-targets -- -D warnings`, `live-db-test.ps1 drone_1396_cast` (DB ran, 1 passed).
