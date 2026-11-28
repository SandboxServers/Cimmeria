# V2 wave 4a ruling (NR-31, NR-32a, NR-33a, NR-34, NR-36, with NR-26a and NR-33b on top)

Date: 2026-11-28. Author: architect. Trigger: `wave4a-review-3.md` returned `fix` on pass 3 of 3 (campaign-packet skill, § Sessions, passes and escalation, step 3). Integrated tree: worktree `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\npc-pr2`, branch `npc-combat-all/pr2-integration`, wave 4a pinned at `830974ed1` (head was still `830974ed1` when this note was written). History: `.claude/reports/npc-combat-v2/wave4a-review-1..3.md`, `wave4a-fix-1..2.md`.

## Verdict

Re-spec the cite form, apply it now, and add one follow-up packet (NR-38). No owner decision is needed and no BlockedDecision is raised. Pass 3 found no code, seed or test defect, and its cross-packet checks are clean. What is left is in one doc, `docs/analysis/npc-combat-v2/evidence-registry.md`.

**Real defects (fix now):**

- **Pass-3 N1, N2 and N3 (the cites).** Each named cite lands on a different template or on a comment line. I re-checked the reviewer's `template_id -> line` map at `830974ed1` and it is right: for example 1562 is at lineup `:411`, and `:384` holds 1552. Template 92 is at `entity_templates.sql:204`, so the line-107 cite `:183` is wrong too, which pass 3 missed.
- **Line 308, the Runtime results sentence.** It is stale. Pass-3 N3's own replacement is also wrong. `firearms.rs`, `mechanical.rs`, `ambrat.rs`, `jaffa.rs`, `carnosaur.rs`, `rhinolion.rs`, `lenny.rs` and `twilla.rs` already hold tests, so NR-12, NR-13, NR-14 and NR-21 to NR-25 are not stubs. Only `backlog.rs` (1 line, NR-35) is a stub.

**Why the loop did not close.** The registry cites seed rows by line number, and every packet adds C5 comment lines above its rows. Header line 6 says "Line numbers are as of the NR-02 base (`8fbb9ed9e`)", but fix-1 and fix-2 re-cited some rows to later trees, so the file now mixes three bases. Three unmerged branches will move the lines again:

- NR-32b adds 2 lineup lines near 1535 and 1536, and 3 lines near `entity_templates.sql:860`.
- NR-37 adds 1 line after `entity_templates.sql:165` (template 77) and 1 lineup line near 1568.
- NR-26b edits lineup rows 225-346.

Pass 3's exact line numbers would go stale on the next merge. That is why each pass found new drift.

**Ruling:** the rows these notes name cite the file and the template id, not a line number. The edits touch the same lines and are no bigger, and the new cites do not drift. The header sentence states the rule. The other seed line cites in the registry (30 lines after this fix) go to NR-38, which runs after the last wave 4 seed edit.

**Acceptable leftovers (not defects of wave 4a):**

- Pass-3 "Not fixed" 1, the ledger close-out. It is real, but it is the coordinator's and is applied after acceptance (C1 below). It is not part of this fix.
- Pass-3 "Not fixed" 2 (line cites drift) and 3 (the loose generic cites `entity_templates.sql:35`, `:560`, `entity_templates_union_omega.sql:137`, `entity_templates_tollana.sql:16`). The cites on lines 29 and 48 are converted below. The rest go to NR-38. Accept.
- Pass-3 "Not fixed" 4: `docs/content/debug-area.md` rows 14341-14344 and 14347-14349 still say "Holds fire until its NR batch lands". They have been stale since base, and NR-27b's spec already owns the rewrite ("Z14 roster table, Behaviour today column, for spawns 14341-14349"). Accept, and leave the file to NR-27b.
- Pass-3 "Not fixed" 5: no cargo or lane run. The fix is doc-only and touches no code or seed, so no lane is needed. The ruling check verifies it by script.

## Merge conflicts to expect

This fix edits registry lines 6, 29, 31, 48, 58, 68, 69, 70, 88, 89, 107, 127, 128, 231, 232, 238 and 308. The other open branches edit the registry here:

- NR-32b (`npc-combat-v2/NR-32b-harset`, tip `02b2517c8`): line 88.
- NR-37 (`npc-combat-v2/NR-37-beacon`, tip `1c59d416f`): lines 282-287 and 291.
- NR-27a (`npc-combat-v2/NR-27a-presentation`, tip `a3fa5f2fa`): lines 167-194.
- NR-26b: does not edit the registry.

Only line 88 overlaps, and that conflict already exists because fix-1 changed line 88. NR-37's line 282 conflicts with fix-2 for the same reason. Items M1 and M2 give the exact resolution, so the cite form survives the merges.

## Who applies it

- **One Sonnet `packet-coder`** applies items 1-17 in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\npc-pr2`. It writes its report to `.claude/reports/npc-combat-v2/wave4a-ruling-1.md` and commits `wave 4a ruling applied` with only `docs/analysis/npc-combat-v2/evidence-registry.md` named.
- Then **one fresh `packet-reviewer`** runs the ruling check, outside the 3-pass count, against this note and the verify block. It writes `.claude/reports/npc-combat-v2/wave4a-ruling-check.md`. If it does not return `ship`, the wave is BlockedDecision (skill step 3).
- On `ship`, wave 4a is accepted. The coordinator then applies C1 and adds NR-38 to the ledger.
- Items M1 and M2 are for whoever resolves the NR-32b and NR-37 merges into `pr2-integration`, a packet-coder briefed with that item.
- Wave 4a ships in the PR 2 integration branch, as one PR with the rest of PR 2. The merge order is unchanged.

### Rules the implementer follows

1. **Host: windows.** Use PowerShell only, never Bash.
2. Edit only `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\npc-pr2\docs\analysis\npc-combat-v2\evidence-registry.md`, and only the lines named. Touch no seed, code, README, RESUME or `debug-area.md`.
3. Each item is an exact substring replacement on the line named; the line number is 1-based and is as of `830974ed1`. If the old text does not occur exactly once on that line, stop: return `blocked` with the line's content. Do not search the rest of the file for it.
4. The file is CRLF: 337 lines, 336 CRLF, 0 bare LF. Read it with `[IO.File]::ReadAllText` and write it with `[IO.File]::WriteAllText`, both with the absolute path. Split and join on "`r`n". After the edit the line count, the CRLF count and the bare-LF count are unchanged.
5. The fix is doc-only. Run no cargo and no lane, and no `git stash`, push or lab.
6. Commit by explicit path, and leave the tree clean.

## Rulings per note

- **W4a-1, pass-3 N1 [NR-34, NR-33a].** Real defect. Re-spec to the id form. Items 6-8 (lines 68-70) and 12-16 (lines 127, 128, 231, 232, 238).
- **W4a-2, pass-3 N2 [NR-32a, NR-21].** Real defect: merge-order drift into rows that wave 4a packets own. Re-spec to the id form. Items 4 and 5 (lines 48, 58) and 9 and 10 (lines 88, 89).
- **W4a-3, pass-3 N3 [NR-31, NR-33b].** Real defect, low severity. Re-spec to the id form: items 2 and 3 (lines 29, 31) and 11 (line 107). The line-308 text is replaced by this ruling's own sentence (item 17), not the reviewer's, which kept non-stub packets in the stub list.
- **W4a-4, the header.** Item 1 states the cite rule on line 6, so that later packets do not reintroduce line cites.
- **W4a-5, "Not fixed".** As ruled under Verdict: C1 is the coordinator's, NR-38 is the follow-up, NR-27b owns `debug-area.md`, and no run is needed.

## Implementation list (packet-coder)

All items touch one file: `docs/analysis/npc-combat-v2/evidence-registry.md`. The packet-owned table each item sits in is named in brackets. On each line, replace the Old text with the New text. The text inside each block is literal and includes the backticks.

1. Line 6 [header, NR-02].
   Old:
   ```text
   Line numbers are as of the NR-02 base (`8fbb9ed9e`).
   ```
   New:
   ```text
   A seed cite names the file and the template ids in brackets, with no line number, because each packet's C5 comment lines move the rows below them; find a row with `Select-String <file> -Pattern 'VALUES \(<id>,'`. A seed cite that still has a line number is a hint only, until NR-38 converts it. Code line numbers are as of the NR-02 base (`8fbb9ed9e`).
   ```
2. Line 29 [B1, NR-12 table; pass-3 N3].
   Old:
   ```text
   `db/resources/Entities/Seed/entity_templates.sql:35`, `:560`; `entity_templates_debug_area_lineup.sql:50`, `:52`
   ```
   New:
   ```text
   `db/resources/Entities/Seed/entity_templates.sql` (10, 174); `entity_templates_debug_area_lineup.sql` (1411, 1412)
   ```
3. Line 31 [B1].
   Old:
   ```text
   `entity_templates_debug_area_lineup.sql:50`;
   ```
   New:
   ```text
   `entity_templates_debug_area_lineup.sql` (1411);
   ```
4. Line 48 [B2, NR-21 table; pass-3 N2].
   Old:
   ```text
   `entity_templates.sql:81`, `:46`; `entity_templates_debug_area_lords.sql:32`; `entity_templates_debug_area_lineup.sql:147`, `:218-235`; `entity_templates_union_omega.sql:137`
   ```
   New:
   ```text
   `entity_templates.sql` (34, 35); `entity_templates_debug_area_lords.sql` (1406); `entity_templates_debug_area_lineup.sql` (1453, 1488, 1489, 1490, 1491, 1492, 1494); `entity_templates_union_omega.sql` (63861)
   ```
5. Line 58 [B2]. Old:
   ```text
   `entity_templates.sql:46` (35), `:81` (34); `entity_templates_debug_area_lords.sql:32`; `entity_templates_debug_area_lineup.sql:147`, `:218`, `:221`, `:224`, `:227`, `:230`, `:235`;
   ```
   New (`roster/jaffa.rs` after it stays):
   ```text
   `entity_templates.sql` (34, 35); `entity_templates_debug_area_lords.sql` (1406); `entity_templates_debug_area_lineup.sql` (1453, 1488, 1489, 1490, 1491, 1492, 1494);
   ```
6. Line 68 [B3 Mechanical, NR-13/NR-34; pass-3 N1].
   Old:
   ```text
   `db/resources/Entities/Seed/entity_templates.sql:118` (69), `:112` (70), `:180` (81); `entity_templates_debug_area_lineup.sql:363`, `:365`, `:367`, `:369`, `:375`
   ```
   New:
   ```text
   `db/resources/Entities/Seed/entity_templates.sql` (69, 70, 81); `entity_templates_debug_area_lineup.sql` (1563, 1564, 1565, 1566, 1569)
   ```
7. Line 69 [B3].
   Old:
   ```text
   `entity_templates.sql:112`; lineup `:363`, `:375`
   ```
   New:
   ```text
   `entity_templates.sql` (70); `entity_templates_debug_area_lineup.sql` (1563, 1569)
   ```
8. Line 70 [B3].
   Old:
   ```text
   `entity_templates.sql:118`, `:112`, `:180`; lineup `:363`, `:365`
   ```
   New:
   ```text
   `entity_templates.sql` (69, 70, 81); `entity_templates_debug_area_lineup.sql` (1563, 1564, 1565, 1566, 1569)
   ```
9. Line 88 [B6, NR-32a/NR-32b; pass-3 N2].
   Old:
   ```text
   `entity_templates_debug_area_lords.sql:29`; `entity_templates_debug_area_lineup.sql:319`, `:321`, `:341`
   ```
   New:
   ```text
   `entity_templates_debug_area_lords.sql` (1404); `entity_templates_debug_area_lineup.sql` (1535, 1536, 1545)
   ```
10. Line 89 [B6].
    Old:
    ```text
    `entity_templates_debug_area_lineup.sql:319`
    ```
    New:
    ```text
    `entity_templates_debug_area_lineup.sql` (1535)
    ```
11. Line 107 [B7, NR-33a/NR-33b; pass-3 N3; `:183` is not 92, which is at `:204`].
    Old:
    ```text
    `entity_templates.sql:183`; `entity_templates_debug_area_lineup.sql:160`
    ```
    New:
    ```text
    `entity_templates.sql` (92); `entity_templates_debug_area_lineup.sql` (1465)
    ```
12. Line 127 [B8, NR-34; pass-3 N1].
    Old:
    ```text
    Unas: 105-110 (`entity_templates.sql:218` (105), `:220` (106), `:222` (107), `:318` (108), `:269` (109), `:271` (110)) and 132-137 (`:284` (132), `:282` (133), `:280` (134), `:278` (135), `:276` (136), `:304` (137)). Android: lineup 1562 (`entity_templates_debug_area_lineup.sql:384`).
    ```
    New:
    ```text
    Unas: 105-110 and 132-137 (`entity_templates.sql` (105, 106, 107, 108, 109, 110, 132, 133, 134, 135, 136, 137)). Android: lineup 1562 (`entity_templates_debug_area_lineup.sql` (1562)).
    ```
13. Line 128 [B8].
    Old:
    ```text
    `entity_templates.sql:218`; lineup `:361`
    ```
    New:
    ```text
    `entity_templates.sql` (105); `entity_templates_debug_area_lineup.sql` (1562)
    ```
14. Line 231 [Android table, NR-34].
    Old:
    ```text
    `entity_templates_debug_area_lineup.sql:384`
    ```
    New:
    ```text
    `entity_templates_debug_area_lineup.sql` (1562)
    ```
15. Line 232 [Android]: the same Old and New as item 14.
16. Line 238 [Android]: the same Old and New as item 14.
17. Line 308 [Runtime results, wave; pass-3 N3, superseded].
    Old:
    ```text
    The `roster/` tests for NR-31, NR-32a, NR-33a, NR-34 and NR-36 are written (hold_fire.rs, straegis.rs, goauld.rs, unarmed.rs, mod.rs); none has been run live. The remaining stubs (NR-12, NR-13, NR-14, NR-21 to NR-25, NR-32b, NR-33b) fill in their own packets.
    ```
    New:
    ```text
    The `roster/` tests are written in ambrat.rs, carnosaur.rs, firearms.rs, goauld.rs, hold_fire.rs, jaffa.rs, lenny.rs, lineup.rs, mechanical.rs, mod.rs, placeholder_retired.rs, rhinolion.rs, straegis.rs, twilla.rs and unarmed.rs (TEST ONLY / NOT TESTED LIVE). `backlog.rs` is still a stub that NR-35 fills, and NR-26b, NR-32b, NR-27a, NR-27b and NR-37 add their tests in their own packets.
    ```

### Verify (the implementer runs it, and the ruling check runs it again)

Run in PowerShell, with `$wt = 'C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\npc-pr2'`:

```powershell
$reg = "$wt\docs\analysis\npc-combat-v2\evidence-registry.md"; $raw = [IO.File]::ReadAllText($reg); $l = $raw -split "`r`n"
"lines=$($l.Count) crlf=$(([regex]::Matches($raw, "`r`n")).Count) bareLF=$(([regex]::Matches($raw, '(?<!\r)\n')).Count)"   # expect 337, 336, 0
"seedLineCites=$(@($l | Where-Object { $_ -match '\.sql:\d+' }).Count)"   # expect 30 (was 45)
foreach ($n in 29,31,48,58,68,69,70,88,89,107,127,128,231,232,238) { if ($l[$n-1] -match '\.sql:\d+|lineup `:\d+') { "STILL LINE-CITED: $n" } }   # expect no output
$seed = "$wt\db\resources\Entities\Seed"
$ids = @{ 'entity_templates.sql' = @(10,174,34,35,69,70,81,92,105,106,107,108,109,110,132,133,134,135,136,137); 'entity_templates_debug_area_lords.sql' = @(1404,1406); 'entity_templates_debug_area_lineup.sql' = @(1411,1412,1453,1465,1488,1489,1490,1491,1492,1494,1535,1536,1545,1562,1563,1564,1565,1566,1569); 'entity_templates_union_omega.sql' = @(63861) }
foreach ($f in $ids.Keys) { foreach ($id in $ids[$f]) { $c = @(Select-String -Path "$seed\$f" -Pattern "VALUES \($id,").Count; if ($c -ne 1) { "ID $id in $f found $c times" } } }   # expect no output
if ($l[307] -notmatch 'backlog\.rs' -or $l[307] -match 'NR-21 to NR-25') { 'LINE 308 WRONG' }   # expect no output
git -C $wt diff --numstat -- docs/analysis/npc-combat-v2/evidence-registry.md   # before commit: 17 17
```

## Merge resolutions (for the NR-32b and NR-37 merges)

**M1 [NR-32b → pr2-integration].** When the merge conflicts on registry line 88, replace the whole conflicted line with this one line. It keeps NR-32b's Value cell and this ruling's id-form Source cell, adds 210 and 211 (which NR-32b's text now names), and adds NR-32b to the Packet cell:

```text
| Templates (world and lineup) | NULL-set spawned Goa'uld bodies: 17 male and 9 female, raw, without a WP component. Ribbon-armed: 1404 `Morrigan` (world), 1535 `Haughty Goa'uld`, 1536 `Ashrak Assassin`, 1545 `Morrigan` (lineup). NR-32a sets 1404 and 1545 to set 4; NR-32b sets 1535 and 1536 to set 4, and 210 and 211 move from set 5 to set 4 (set 5 stays seeded, unused; the Harset reach guard now probes it with a synthetic clone) | EARLIEST LEGACY DATA | `entity_templates.sql` (210, 211); `entity_templates_debug_area_lords.sql` (1404); `entity_templates_debug_area_lineup.sql` (1535, 1536, 1545) | NR-02 (count NR-07), NR-32a, NR-32b |
```

**M2 [NR-37 → pr2-integration].** When the merge conflicts on registry line 282 (fix-2 set `:165`, and NR-37 writes `:166`), take NR-37's line, with its Source cell written as follows:

```text
`entity_templates.sql` (77); `entity_templates_debug_area_lineup.sql` (1568, mirrors 77, STRONGLY INFERRED)
```

For both: keep the file CRLF with 0 bare LF, and give every id you write one `VALUES \(<id>,` match in its seed file.

## C1: ledger close-out (coordinator, only after the ruling check returns `ship`)

- `docs/analysis/npc-combat-v2/README.md`:
  - Rows 121-125 (NR-31, NR-32a, NR-33a, NR-34, NR-36) and 127-128 (NR-33b, NR-26a): set the status to ``Integrated `<sha of the 'wave 4a ruling applied' commit>` ``, which is the form the earlier rows use.
  - Line 3: change `wave 4a in flight` to `wave 4a integrated, accepted by ruling (worknotes/wave4a.md)`.
  - Add a packet-table row: `| NR-38 | Registry seed cites by template id | 4c | packet-coder | NR-27b, NR-37, NR-35 | Ready (waits for wave 4c); spec in worknotes/wave4a.md § NR-38 |`.
  - Touch no `<!-- gen: -->` block.
- `docs/analysis/npc-combat-v2/RESUME.md`:
  - Line 8: wave 4a integrated and accepted.
  - Line 14: drop the wave 4a bullet.
  - Line 16: append `, then NR-38`.
  - Lines 24-25: the next action is wave 4b (NR-32b with M1, then NR-26b).
  - Keep the file at 40 lines or fewer.
- Verify: `Select-String README.md -Pattern 'Writing \(worktree'` finds no wave 4a row. `python tools/docs-gen/regen.py --check --skip-crate-graph` passes.

## NR-38 Registry seed cites by template id (follow-up packet, wave 4c tail)

- **Agent:** packet-coder (Sonnet). **Host:** windows. **Size:** about 30 table lines, doc-only, well under 40k working tokens.
- **Depends:** NR-27b, NR-37 and NR-35 merged into `pr2-integration`; after them, no wave 4 packet edits a seed. Runs before NR-50.
- **Ships in:** the PR 2 integration branch (one PR); merge it last in wave 4c.
- **Branch:** `npc-combat-v2/NR-38-registry-cites`. **Worktree:** `nr-38`, cut at the integration head.
- **Commit:** `docs(npc-combat): registry seed cites by template id (NR-38)`
- **Files:** `docs/analysis/npc-combat-v2/evidence-registry.md` only.
- **Do:**
  1. List every line that matches `\.sql:\d+`. There were 30 after this ruling; NR-27a, NR-32b and NR-37 may add more.
  2. Rewrite each seed cite `` `<file>.sql:<n>` `` (and each shorthand ``lineup `:<n>` ``) as `` `<file>.sql` (<id>, ...) ``, naming the template ids the row's Value cell gives for that file.
  3. If the row names no id for that cite, read line `n` at the NR-02 base (`git show 8fbb9ed9e:db/resources/Entities/Seed/<file>`). If that line is an `INSERT` row whose id fits the row's claim (same body, component or set), use that id. Otherwise drop the line number, keep `` `<file>.sql` ``, and list the cite under Findings.
  4. A span cite (`:a-b`) becomes the id list or id range the row names; if the row names none, list it under Findings.
  5. Leave every code cite (`crates/...`, `.rs:<n>`) and every non-seed cite unchanged.
  6. On line 6, delete the sentence `A seed cite that still has a line number is a hint only, until NR-38 converts it.`
- **Rules:**
  - Edit only the registry.
  - CRLF through `[IO.File]` with absolute paths; the line count stays unchanged and there are 0 bare LF.
  - No cargo, no lane, no `git stash`, no push, no lab.
  - Commit by explicit path. PowerShell only.
- **Verify:**
  - `Select-String evidence-registry.md -Pattern '\.sql:\d+'` returns nothing.
  - Every id written after a `.sql` file has exactly one `VALUES \(<id>,` match in that file under `db/resources/` (Entities/Seed for templates).
  - `python tools/docs-gen/regen.py --check --skip-crate-graph` passes.
- **Review:** the NR-50 campaign loop covers it; no separate wave review.
