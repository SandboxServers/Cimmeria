# NM-C02 worknote (binding registry, docs only)

Status: done in session 2 (continuation 2 of 3). Branch `npc-combat-master/NM-C02`, worktree `nm-c02`, base `db93bfe41` (equal to `origin/main`).

## Done

- `docs/analysis/npc-combat-master/registry/bindings-mechanical.md` (148 lines, sections 1 to 5). Written in session 1, CRLF.
- `docs/analysis/npc-combat-master/registry/id-block-check.md` (session 2). Result: every C3 block (NM-D13 to NM-E15, event sets 1615-1699, sequences 3125-3299) is free on HEAD, `origin/main` and all seven `npc-combat-master/*-integration` refs. Nearest used ids: event sets 1614 and sequences 3124 (`creature_v2_events.sql`), outside the blocks. The command, the refs and their SHAs are recorded in the file; NM-C13 re-runs the command at its own start.

## Left

Nothing in the packet. The commit and the report are the last steps of session 2.

## Next step

None for NM-C02. Feeds NM-C13, NM-K08, NM-C12 and the contract C3 packets, which trust `id-block-check.md`.

## Last check

Docs-only packet: no lane check. CRLF checked with `git ls-files --eol` on both registry docs and this worknote.

## Notes

- Schema verified before the id scan: `event_sets_sequences` holds `event_set_id` and `sequence_id`; `sequences_nvp` has no event-set column.
- The first scan's column use is superseded by the schema-checked scan in `id-block-check.md`.
- TEST ONLY / NOT TESTED LIVE. Nothing here is live-verified.

## Ruling

Architect ruling on review 1 (`.claude/reports/npc-combat-master/NM-C02-review-1.md`, verdict `decision`, commit b5548ec25). Ruling: **re-spec**. The packet was built on a wrong premise ("decode the sequence list" of [132], [240], [34], [1753]). The list holds only `NodeName` = `Playback`. What decides one-shot playback is the BodySet `CachedNodeNames` (NY-54c § 1.3 and § 5, `creature-oneshot-activation.md` rows 189-203). The registry is re-specified by the fix notes below. A Sonnet `documentation-writer` applies them in this worktree as one new commit. Then a fresh packet-reviewer runs a ruling check against this section.

Checked by the architect before ruling: NY-54c § 5 lists BattleWalker 70 as "Server-only possible" and says the Fighter, Beacon, BattleWalker, drone tank (#48) and Goa'uld drone BodySets carry `CachedNodeNames = (Playback)`. Template 4 and 145 use `MOB_CA_DroneTank.BS_MOB_DroneFlyer` (`entity_templates.sql`). Event set 570 links sequence 1104 (`5001`, `KIS-abilities_human.Death`). Event set 802 links 1866 (`1001`, `KIS-abilities_human.KIS-SA_Beam_Source`, NVP `beamWeapon` = `EnergyShock`) and 2894 (`1002`, `KIS-abilities_human.KIS-SA_Effect_Source`, NVP `sfx1` = `abil_hum/statecast/interupt`). Sequences 3120-3124 use `event_id` 1001 with `KIS-SA_Effect_Source` and the NVPs `sAnimOneShot` and `useAnims` = 1. `hit-reaction-pipeline.md` § 1-2: the target templates read the hit KD key from the **attacker's** `Weapon` slot.

### Fix notes from review 1

| Note | Ruling | Change to the note |
|---|---|---|
| N1 | Accept, amended | (d) The f9 text the reviewer gives cites the wrong source and the wrong mechanism. Write instead: `hit reaction comes from the attacker's Weapon-slot KD key (Hit, HitMelee, HitBurst), whose entry names cHit/sHit; the Playback player does not select it (hit-reaction-pipeline.md § 1-2)`. Steps (a), (b) and (c) apply as written. In (b), pair the 70 ranged row with ability 1216 only. 1174 is not in set 375: move it to f9 as `1174 candidate (NR-06 §5-6), not in set 375`. The f8 class stays U on every row. |
| N2 | Accept | Write `existing seed rows, no new row:` at the start of each f6 and keep the rest. NM-C13 copies nothing from these rows. |
| N3 | Accept, extended | Apply as written. Also rewrite the f6 of the PRU attack row as `existing seed rows, no new row: event set 802 -> sequence 1866 (event_id 1001, KIS-abilities_human.KIS-SA_Beam_Source, beamWeapon = EnergyShock) and 2894 (event_id 1002, KIS-abilities_human.KIS-SA_Effect_Source, sfx1 = abil_hum/statecast/interupt)`. Set its f10 to `none: no one-shot row (BS_MOB_DroneFlyer has no CachedNodeNames and Flyer_Animset has no attack sequence); no client patch (a cached Playback would have no clip to play)`. The verdict stays `server-row-possible`. Add to section 4: `Flyer_Animset (MOB_CA_DroneTank.upk, export 40): no attack sequence; sFire belongs to Tank_Animset (template 1563 body). Known limitation.` |
| N4 | Accept | Apply as written. The Beacon attack row stays `unresolved` (no attack sequence; NM-D08 owns the 3510 presentation). Invent no attack clip from `Activate` or `Wakeup_*` (rule 6). |
| N5 | Accept | Apply as written. |
| N6 | Accept | Apply as written. |
| N7 | Accept | Apply as written. |
| N8 | Accept | Apply as written. |
| N9 | Accept | Apply as written, and run the added line once on HEAD to confirm that it prints nothing. |
| N10 | Accept | Apply as written. The 5-column Titan table may stay. The spec makes those rows pointer-only, so their f1-f10 are absent by design; the ten `U` letters satisfy C02-2. |

### Added fix notes (architect)

- A1. `bindings-mechanical.md` § 2.1, the PRU hit row (line 37). Its f6 cites event set 803, but 803 is the PRU beam's effect on its *target*, not the PRU's own hit reaction. Set f6 to `none: the attacker's Weapon-slot KD key names the hit clip (hit-reaction-pipeline.md § 1-2); event set 803 is the PRU beam on its target, not this row`. Set f10 to `none` and the verdict to `unresolved`, which matches Not fixed 2. Set the f6 class to U. Verify: no § 2.1 hit row contains `803` outside that sentence.
- A2. `bindings-mechanical.md` § 5, item 4 (probe lines for NM-V03, D-NM25). Every new `server-row-possible` attack row rests on the STRONGLY INFERRED cache rule. Add one `TEST ONLY / NOT TESTED LIVE` probe line for each: 70 `MAttack` (1186), 70 `RAttack1` (1216) and 78 `sBeamShoot` (221). Keep the existing Goa'uld drone `Attack2`, Ancient Drone and turret lines. Verify: section 5 has a probe line naming each of `MAttack`, `RAttack1`, `sBeamShoot` and `Attack2`.
- A3. Update the § 3 note on line 126 so that it still holds after N1 and N3: `No other body needs an edit: the Goauld drone, BattleWalker, Beacon and Fighter BodySets cache Playback; the PRU flyer has no attack clip to cache (Known limitation, section 4).`

### Not fixed items

1. **PRU 4 in NM-C13 (re-spec of NM-C13, at its gate; no owner call).** NM-C13's goal (`work-packets-c2.md` L305) puts PRU 4 among "bodies with CachedNodeNames". That is wrong: `BS_MOB_DroneFlyer` has no cache, and the flyer has no attack sequence. A K05 BodySet edit would therefore add nothing, and borrowing the tank's `sFire` breaks rule 6. The PRU attack stays on the existing beam seed rows (802 -> 1866, 2894). When the architect fills NM-C13's gate, the roster becomes BattleWalker 70 (`MAttack` with 1186, `RAttack1` with 1216) and hostile drone 1396 (`Attack2` with 1216, copied from the 69 rows; D-NM13 still keeps template 69 itself untouched). The commit subject becomes `feat(seeds): attack presentation rows for BattleWalker and drone (NM-C13)`. The NM-C02 implementer does not edit `work-packets-c2.md`.
2. **Hit rows stay `unresolved`.** Accepted as the reviewer states it. Whether a hit presentation row is wanted at all belongs to NM-C05 and NM-C06. A1 brings the PRU hit row into line.
3. to 5. No action (the review's own conclusions stand).

### Brief for the implementer (Sonnet `documentation-writer`)

- Worktree `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c02`, branch `npc-combat-master/NM-C02`, on top of b5548ec25 plus this ruling commit. PowerShell only. No stash, prune, push, amend or rebase.
- Edit only `docs/analysis/npc-combat-master/registry/bindings-mechanical.md` (stay under 450 lines) and `registry/id-block-check.md` (under 150). Apply N1-N10 as ruled above, then A1-A3. Use package reads only where a note gives the number. Invent no name, clip or ability.
- Docs are CRLF: normalize with `[IO.File]::WriteAllText` and `-replace '\r?\n',"`r`n"`, then check that `git ls-files --eol` shows `w/crlf`. Do not use Get-Content or Select-String on files (a hook blocks them). Every claim keeps its evidence class, and the docs keep `TEST ONLY / NOT TESTED LIVE`.
- Make one commit with the subject `docs(re): apply NM-C02 ruling to the mechanical binding registry` and add files by explicit path. Write the report to `.claude/reports/npc-combat-master/NM-C02-ruling-1.md`.
- Ruling check: one fresh packet-reviewer checks the commit against this section and writes `NM-C02-ruling-check.md`. A result other than `ship` is BlockedDecision.
