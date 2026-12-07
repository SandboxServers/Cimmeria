# Ownership parameter review (NM-O06f)

Status: review record. Changes no code and no parameter. Covers the six values
the NM-O06f packet names. Source of the rules: D-NM63 (OWNER DECISION,
2026-12-06) and the architect rulings in `docs/analysis/npc-combat-master/README.md`
(D-NM66, D-NM67, D-NM71, D-NM78; ARCHITECT RULING, addendum 6).

Labels: an "owner rule" is a D-NM63 item; an "architect parameter" is a value
the architect set and the owner may tune. Every "PROPOSAL: change" line is an
owner decision needed and changes no code. This review proposes keeping all six.

Test paths are relative to the crates: `cell-world` = `crates/cell-world/src/cell/ownership/`,
`cell-combat` = `crates/cell-combat/src/cell/abilities/death/`.

## Table

| # | Value | Kind | Code line | Test | Proposal |
|---|-------|------|-----------|------|----------|
| 1 | XP remainder: floor(base / n), the remainder is dropped | Architect ruling D-NM79 (reads D-NM63 item 4) | `cell-world` `policy.rs:217` (`base_xp / n`) | `xp_split_floors_and_drops_the_remainder`, `xp_shares_split_floor_per_recipient` (`tests.rs`) | PROPOSAL: keep. Floor keeps the total paid at or below the base; the loss is under n XP per kill. |
| 2 | Pet scale (`transfer_xp`) on the killing-blow share only | Architect reading D-NM68, D-NM77 (reads D-NM63 item 14) | `cell-combat` `side_effects.rs` `kill_xp_payout` (scale and round, about lines 312-340); `owner_credit.rs` `is_killer` branch (about line 171) | `pet_scale_applies_only_to_the_killing_blow_share`, `a_pet_killing_blow_scales_only_its_owners_share`, `pet_owner_who_is_not_killer_gets_an_unscaled_share` (`owner_credit_tests.rs`) | PROPOSAL: keep. The scale touches only the killer's share, which is what item 14 states. The shipped `transfer_xp` value is 1.0 (no scale); the tests use 0.4 so a scaled share can be told apart. |
| 3 | Range 150 m (owner-independent for squad members and contributors) | Architect parameter, D-NM66 (items 3 and 6 of D-NM63 give the range rule) | `cell-world` `mod.rs:99` (default `range_m: 150.0`); `owner_credit.rs:77` and `:87` (`in_range_of`); `sweep.rs:102` (`holder_present`) | `a_squad_member_out_of_range_gets_no_xp` (`owner_credit_tests.rs`), `an_owner_out_of_range_releases_after_expiry` (`cell-world` `sweep_tests.rs`) | PROPOSAL: keep 150 m. It equals `PLAYER_AOI_RADIUS` (D-NM66) and is read from `resources.encounter_ownership_settings`, so it can be tuned without code. |
| 4 | Owner credited anywhere in the NPC's space (no range check) | Architect ruling D-NM67, on owner rule D-NM63 item 5 | `owner_credit.rs:65` (`owner_in_space`); `cell-world` `policy.rs:153` and `:179` | `owner_presence_in_space_keeps_credit_out_of_range` (`owner_credit_edge_tests.rs`), `an_absent_owner_pays_the_members_in_range` (`owner_credit_tests.rs`) | PROPOSAL: keep. Matches D-NM67 (alive or dead, while in the space). |
| 5 | Expiry 30 s (idle encounter released) | Architect parameter, D-NM71 | `cell-world` `mod.rs:98` (default); `sweep.rs:95` and `:104` (`is_expired`); `policy.rs:141` | `expiry_releases_an_idle_encounter_at_the_setting` (`edge_tests.rs`), `player_hold_expires_after_expiry_without_damage_or_presence` (`tests.rs`) | PROPOSAL: keep 30 s. The addendum 6 disposition records it as an architect parameter, not an owner rule. |
| 6 | Loot reservation 30 s (separate from the expiry) | Architect parameter, D-NM78 | `cell-world` `mod.rs:100` (default); `loot_rights.rs:78` (`loot_reservation`) | `reservation_is_independent_of_expiry` (`loot_rights_tests.rs`) | PROPOSAL: keep 30 s. D-NM78 decoupled it from the expiry with no behaviour change; the seed is 30. |

## Notes

- Rows 1 and 2 are owner rules (D-NM63). Changing either would change what the
  owner decided, so neither is changed here.
- Rows 3 to 6 are architect parameters. Each is read from settings where a row
  exists (`resources.encounter_ownership_settings`), so an owner change is a
  seed edit, not a code change. Any change to them is still an owner decision.
- The tests in this table pin today's values. Reverting the code named in row 1
  (rounding the share up) makes `xp_split_floors_and_drops_the_remainder` fail.
- No value above is changed by NM-O06f. The change column stays empty: no
  "owner decision needed" line is raised.

## Open points

- UNRESOLVED: the D-NM63 item number for the 150 m range is given in the
  decision list as items 3 and 6; this table cites D-NM66 for the value.
- RECONSTRUCTED, NOT TESTED LIVE: every row is a server-side unit test. No row
  has a live client check.