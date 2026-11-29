# NY-54e report

TEST ONLY / NOT TESTED LIVE.

Three live-DB tests in `roster/spacing_investigation.rs` pass. Findings and
cause classes are in `docs/analysis/npc-combat-v1-2/worknotes/ny-54e-spacing.md`.

- Templates 71, 73, 75 stop at 3.0 m (the melee reach) and strike from there;
  the 1.0 m COMBINED_RADII expectation does not hold.
- Titan 79 launches the ranged 3501 from 15 m; 3500 is not chosen.
- Twilla 80: 1433 at 2 and 3 m, 1216 at 5 and 8 m.
