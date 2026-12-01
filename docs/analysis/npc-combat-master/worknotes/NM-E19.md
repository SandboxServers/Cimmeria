# NM-E19 ruling 1: tid 1410 (lineup clone of Col Marsh)

> Ledger copy (2026-12-01) of the architect's ruling on the first NM-E19 return (`blocked` on tid 1410). The ruling amends [work-packets-gate2.md § NM-E19](../work-packets-gate2.md#nm-e19-generated-headings-for-passive-and-lineup-rows-new); the packet re-runs in worktree `nm-e19` (branch `npc-combat-master/e19-lineup-passive-headings`).

Ruling by the architect, 2026-12-01. Applies to NM-E19 in `gate-specs-2.md` § NM-E19. This note amends that packet. Nothing else in the spec changes.

## Ruling

**Change the match rule. Do not change the owner, and do not add a hand-written exception.** Rule (b) keeps its same-owner match. When that finds nothing, it falls back to a unique match against any owner and writes a fixed cross-owner entry. The heading still goes into the row owner's lineup file, so 1410 lands in `audit/humanoid-ranged-lineup.md`.

## Why

1. **The owner NM-E02 is right and was set on purpose.** The register (NM-E09, contract C13) assigns lineup clones by the clone's own family, not the source's. NM-E09 was written to take 1429 and 1430 out of NM-E06's old lineup range (`work-packets-e3.md` line 16). In `roster-owners.md` line 269, 1410 is "armed and unarmed humans", the same as 1411, 1412 and 1426. In the seed, 1410 is `class = 'mob'` with faction 1, in the "Humans, male" walk group. Template 10 is `class = 'being'` with faction 3. Its SMG and set-366 presentation belongs to `bindings-humanoid.md` (rows at lines 22 and 69), which is human-family work.
2. **Neither audit is meant to cover 1410.** `audit/humanoid-ranged.md` line 11 hands 1410 to NM-E19 by name. `audit/pets-dummies.md` covers only 10. Moving 1410 to NM-E06 would need a register edit, which NM-E19's rule 3 forbids, and it would go against the register's family rule.
3. **The source match is correct, only the owner filter is too strict.** The seed comment above 1410 reads `-- source 10 Col Marsh (pet)`, and 10 is the only non-lineup row with that name. The spec's own count of 82 name matches only adds up when the match ignores owner.
4. **The plain lineup entry would be false for 1410.** It says "the attack presentation that 10's criteria name", but 10's criteria (10-1, 10-2 in `pets-dummies.md`) say he is `being_refused` and uses no ability. 1410 is a mob with set 366. So a cross-owner match must point only at the source's body and weapon, never at the source's combat criteria.
5. **A documented exception cannot pass acceptance.** `coverage_check.py` looks for the heading only in the row owner's `humanoid-ranged*.md` files, and the packet may not edit the checker. A rule also covers any later clone of the same kind without another ruling.

## Rule wording (replaces rule (b) in § NM-E19 Rows)

> (b) every `audit` row whose seed file is `entity_templates_debug_area_lineup.sql`, matched on its name after the prefix `DebugArea Visual Lineup - `, into `audit/<stem>-lineup.md` of **the row's own owner**:
>   - (b1) if the name equals the name of exactly one non-lineup register row of the same owner, write the lineup entry;
>   - (b2) otherwise, if no same-owner row matches and the name equals the name of exactly one non-lineup register row of any other owner, write the cross-owner lineup entry. The source file is the source owner's hand-written audit (`OWNER_FILES[<src owner>]`), and the generator must confirm that `### <src tid> ` appears in it before writing.
>
> More than one match at either step, no match at all, or a (b2) source heading that is missing: do not generate. Stop and return `blocked` with those tids.

Rule (b1) produces the same 81 rows as before. Today rule (b2) matches 1410 only.

## Cross-owner entry format (add under § Entry formats)

```
### <tid> <name>

- Lineup clone of <src tid> <src name> (name match across owners: <src tid> is <src owner>'s, this row is <owner>'s; RECONSTRUCTED). Body and weapon: see the <src tid> heading in <src file>. Its class, faction and ability set are its own seed row in <seed file>, not <src tid>'s, so <src tid>'s acceptance criteria do not apply to it.
- <tid>-1: in the Debug Area lineup, target it -> the same body and weapon as <src tid>.
- <tid>-2: read the loaded template <tid> -> class, faction and ability set as seeded in <seed file> (register tags: <tags cell>), not <src tid>'s.
- <tid>-3: target it -> its nameplate reads the seeded display name.

```

For 1410 these resolve to: `<src tid>` 10, `<src name>` `Col Marsh (pet)`, `<src owner>` NM-E06, `<owner>` NM-E02, `<src file>` `pets-dummies.md`, `<seed file>` `entity_templates_debug_area_lineup.sql`, `<tags cell>` `set-366`.

## What the implementer does

1. In `C:\Users\Steve\AppData\Local\Temp\nm-e19\gen.py`, implement (b1) and (b2) as worded above, plus the cross-owner format. The fallback must run only when (b1) finds zero matches.
2. Dry run (`python -I`, without `--write`). It must classify 241 rows under (a), 81 under (b1), 1 under (b2) (tid 1410) and 0 under (c), and block on nothing. If the counts differ, stop and return `blocked` with the difference.
3. Run with `--write`. In `audit/humanoid-ranged-lineup.md`, the 1410 entry is the first (tid order) and uses the cross-owner format. In that file's header paragraph, add `(b2)` to the rules named: "rule (b1) and, for 1410, (b2)".
4. Acceptance is unchanged. `coverage_check.py --require-audits` exits 0, the unit tests pass, every file is CRLF and under 450 lines. Put the new `gen.py` line count and SHA-256 in the report, and name 1410 as the one (b2) row.
5. Rules 1-8 of the packet stand as written. No register edit and no `coverage_check.py` edit.

## Audit files

**No hand-written audit gets a heading.** `audit/humanoid-ranged.md` already defers 1410 to NM-E19 (line 11), and `audit/pets-dummies.md` already has `### 10 Col Marsh (pet)` (line 24). The only new heading is the generated `### 1410 DebugArea Visual Lineup - Col Marsh (pet)` in the new file `audit/humanoid-ranged-lineup.md`.

## Not ruled (for the orchestrator)

The seed header of `entity_templates_debug_area_lineup.sql` says every lineup clone has faction 1 ("players cannot attack it ... it never looks for NPC targets"). If that is still true, criteria `-2` ("let it attack you") and `-3` ("kill it") in the standard lineup format cannot be reached for the 81 (b1) rows. This ruling does not change that format. The NM-E19 packet reviewer should check it against the seed.
