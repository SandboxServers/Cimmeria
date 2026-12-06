# NM-O03 PR #2272 CodeRabbit fixes

Status: all five CodeRabbit comments are applied. The fixes are committed as
`PR #2272 CodeRabbit fixes`, `(part 2)`, `(part 3)`, `(part 4)` and a final
squash commit on `npc-combat-master/o03-packet`. Nothing is pushed.

## Comments and dispositions

1. After-script damage tap (Suppression chip and other after-hit scripts): applied.
   The NPC is tapped after the god-mode restore, measured from the pools after the
   direct damage, so nothing is counted twice.
2. DoT tick ownership tap: applied. The tap is gated on the caster still carrying the
   identity that registered the effect, so a recycled entity id does not credit
   another player.
3. Ownership sweep player scan: applied. The online player_id map is built once per
   sweep tick, not rescanned for each holder and squad member.
4. Ownership load test coverage: applied. A live-DB test sets non-default settings
   (45 s, 20 m) and one exception per mode, restores the seeded baseline before
   asserting, and checks both `ExceptionMode` values.
5. Non-finite range_m: applied. The seed CHECK now rejects NaN and Infinity
   (`range_m > 0 AND range_m < 'Infinity'::real`). A loader guard, `range_from_m`,
   mirrors `expiry_from_secs`: a NaN, infinite or non-positive range logs
   `ownership_settings_invalid` and uses the 150 m default. Tests:
   `range_from_m_rejects_non_finite_and_non_positive` (pure) and
   `live_db_encounter_ownership_range_check_rejects_nan_and_infinity`.
   Revert proof: with the guard short-circuited to pass-through, the pure test fails.

## Left

Nothing from the CodeRabbit list. The seed change needs no migration; a developer DB
that was not reloaded stays on the old CHECK until `reload-db.ps1` runs.

## Next step

None for the coder. Review, then push when the owner asks.

## Last check

`cargo nextest run -p cimmeria-server logging::`: status=ok exit=0 (113 passed, 20 skipped).
