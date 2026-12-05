# NM-E21: reconciliation of the 312-template roster

> Type: reference (count reconciliation). Audience: the owner and the orchestrator (the § 7 question), the NM-E21b and NM-E22a..c agents. Packet: NM-E21 (wave X5, addendum 5 § 7). Evidence: CURRENT CIMMERIA IMPLEMENTATION (the seeds and the register at each revision named below). Status: `TEST ONLY / NOT TESTED LIVE`. Docs only: this file edits no seed, register row, code or other doc.

## 1. Result

The roster is the set of **mob templates whose `event_set_id` is not null** (the grouping NM-E20 found equal to 312; see [worknotes/NM-E20-312-source.md](../worknotes/NM-E20-312-source.md) section 5). At origin/main it is **313**, not 312: the one extra template is 1397, added after `e1c514648` (2026-11-30). Every template in the roster has exactly one register row (149 `audit`, 163 `preserve-passive`, 1 `removed (D-NM12)`), so nothing is missing from the register.

Totals are not forced. The roster at origin/main partitions into 313 templates, and each snapshot partitions into its own size (section 3). The title's split "134 + 178" is not reproduced by any count here; 149 + 163 + 1 = 313 is the register's split.

## 2. Method

- **Templates per revision.** A throwaway parser (kept outside the repo) reads every `db/resources/Entities/Seed/entity_templates*.sql` at each revision with `git show <rev>:<path>` and collects the `INSERT INTO entity_templates` rows. The parser reproduces the NM-E20 counts at each revision (`4b8dea9f2` 153 templates, `21329df89` 566, `e1c514648`/`HEAD` 570 at that time) before the counts below were taken.
- **Revisions.** `4b8dea9f2` (2026-03-02, first per-object seed); `21329df89` (2026-11-09); `5e834d2e` (the older snapshot the packet names; 192 templates in all); `origin/main` (571 templates in all).
- **Register.** Rows of `roster-owners.md` and `roster-owners-excluded.md`, one per template id (571 rows; every roster id is among them).
- **Dossiers.** A template has a dossier when a heading `### <tid>` (or `## <tid>`, `#### <tid>`) exists in `audit/*.md` or `re/*.md`.

## 3. Categories

Each template gets the first category that applies, in this order: intentionally excluded; lineup copy; passive; pet or deployable; added (not in `21329df89`); no dossier or packet; present. Categories are assigned to the origin/main roster; a snapshot's members take the category their id has at origin/main.

### 3.1 origin/main (313)

| Category | Count | Rule | Template ids |
|---|---|---|---|
| present | 144 | audit row, dossier heading exists, in `21329df89` | see section 4.1 |
| passive | 157 | register disposition `preserve-passive`, not a lineup copy | see section 4.2 |
| lineup copy | 6 | seed file `entity_templates_debug_area_lineup.sql` (Lineup Attendant set) | 1590-1595 |
| intentionally excluded | 1 | disposition `removed (D-NM12)` | 72 (Horden, set-361) |
| pet or deployable | 0 | no roster row is a pet or deployable in the register's categories | none (see residue R4) |
| added | 5 | in origin/main, not in `21329df89` | 1380, 1381, 1395, 1396, 1397 |
| no dossier or packet | 0 | by precedence the one audit row without a heading is 1397, counted as added | none (see R3) |
| removed or replaced | 0 | none of the roster is absent from origin/main; see the snapshot rows and R2 | none |
| **Total** | **313** | 144 + 157 + 6 + 1 + 0 + 5 + 0 + 0 = 313 | |

### 3.2 Snapshots (each sums to its size)

Each snapshot row counts its members by the origin/main category above. `Added since` is origin/main minus the snapshot. `Removed` is snapshot minus origin/main.

| Snapshot | Size | present | passive | lineup copy | intentionally excluded | pet or deployable | removed or replaced | Sum | Added since | Removed |
|---|---|---|---|---|---|---|---|---|---|---|
| `4b8dea9f2` (2026-03-02) | 129 | 83 | 45 | 0 | 1 | 0 | 0 | 129 | 184 | 0 |
| `21329df89` (2026-11-09) | 308 | 144 | 157 | 6 | 1 | 0 | 0 | 308 | 5 | 0 |
| `5e834d2e` (older review snapshot) | 158 | 110 | 47 | 0 | 1 | 0 | 0 | 158 | 155 | 0 |
| origin/main | 313 | 144 | 157 | 6 | 1 | 0 | 0 | 313 | 0 | 0 |

Every roster template of every snapshot is still in origin/main (no removals). Template 4 is in all four with the same name (`Prisoner retrieval unit`) but a changed `name_id` (7599 at `21329df89`, 6968 at origin/main); it is counted in `present` and noted in R2. Templates 207 (NULL to 8404) and 220 (NULL to 8430) differ the same way against `21329df89` and `5e834d2e`.

## 4. The ids by category (origin/main)

### 4.1 present (144)

4, 15, 24, 34, 35, 69, 70, 71, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 142, 143, 144, 145, 146, 148, 151, 152, 159, 160, 169, 170, 171, 174, 175, 178, 181, 182, 183, 184, 185, 186, 187, 188, 189, 200, 201, 202, 203, 204, 205, 206, 207, 208, 209, 210, 211, 212, 213, 214, 215, 216, 217, 218, 219, 220, 221, 222, 223, 260, 419, 425, 440, 442, 444, 1331, 1333, 1340, 1341, 1342, 1343, 1370, 1371, 1372, 1373, 1374, 1375, 1376, 1377, 1404, 1406

### 4.2 passive (157)

25, 29, 30, 31, 33, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 140, 141, 149, 150, 153, 154, 155, 156, 157, 158, 166, 167, 168, 172, 176, 177, 179, 300, 301, 302, 305, 314, 330, 331, 360, 370, 371, 372, 390, 415, 417, 420, 424, 441, 443, 1300, 1301, 1302, 1310, 1311, 1312, 1313, 1314, 1330, 1332, 1400, 1401, 1402, 1403, 1405, 1610, 1611, 1612, 1613, 1614, 1615, 1616, 2300, 2301, 2302, 2304, 2305, 2306, 2307, 2308, 2309, 63800, 63801, 63802, 63803, 63804, 63805, 63806, 63807, 63808, 63809, 63810, 63811, 63812, 63813, 63814, 63815, 63816, 63817, 63818, 63819, 63820, 63821, 63822, 63823, 63824, 63825, 63826, 63827, 63828, 63829, 63830, 63831, 63832, 63833, 63834, 63835, 63836, 63837, 63838, 63839, 63840, 63841, 63842, 63843, 63844, 63845, 63846, 63847, 63848, 63849, 63850, 63851, 63852, 63853, 63854, 63855, 63860, 63861

### 4.3 lineup copy (6), intentionally excluded (1), added (5)

- Lineup copy: 1590, 1591, 1592, 1593, 1594, 1595 (`DebugArea Lineup Attendant` set; all `preserve-passive`).
- Intentionally excluded: 72 (Horden; register disposition `removed (D-NM12)`; it is in every snapshot's roster and in origin/main's roster, and is excluded from the audit by its disposition).
- Added since `21329df89`: 1380 (`DebugArea Ref Praxis Jaffa Guard`), 1381 (`DebugArea Ref Praxis Jaffa Lieutenant`), 1395 (`Debug Area - NR Firearm Human`), 1396 (`Debug Area - NR Hostile Drone`), 1397 (register name `Ashrak test variant of 211`, seed template_name `Ashrak Assassin Test Variant`).

## 5. Residue

- **R1. 313 against 312.** The 312 quoted by NM-E20 is the roster at `e1c514648` (2026-11-30). Template 1397 is the only roster template added after it; 1380, 1381, 1395 and 1396 were already in that roster. This residue is stated, not forced: the roster at origin/main is 313.
- **R2. Template 4.** The name id changed (7599 to 6968) with the same name. Templates 207 (NULL to 8404) and 220 (NULL to 8430) also gained a name id since `21329df89` with the same template name. All three are data edits, not a replacement, so it stays in `present`. No template id was replaced by a different template in the roster (the check compared class, template name and name id).
- **R3. Dossier.** 1397 has no `###` heading in `audit/` or `re/`. It is counted as `added` (the precedence), and it is the only audit row without a heading. One passive row also has no heading; passive rows need no dossier, so it is not counted. 1397 is the Ashrak test variant of 211 (NM-D11, D-NM14): it has a completion row (`npc-completion.md`, row 1397) and `audit/goauld.md` line 11 records that it has no heading of its own and takes the 211 dossier; no dossier is owed.
- **R4. Pet or deployable: 0.** The register has no roster row in a pet or deployable category. The drones (69 Malfunctioning Drone, 81 Ancient Drone, 1396 NR Hostile Drone) and the Straegis Beacon (77) are `mechanical` in the register and are not reclassified here; whether any of them is a deployable is a question for the dossiers, not for this count.
- **R5. Names.** Names are taken from the register, except in 4.3 where 1397 also shows its seed template_name; the seed `name` column is empty for most rows, so the name check was not used for categories.
- **R6. Universe.** The roster is defined by the event-set rule above. Templates outside it (the 165 mob templates without an event set at origin/main, and the other classes) are not in any category here.

## 6. Acceptance

- E21-1: each category partition sums to the list size at origin/main (313) and at each snapshot (129, 308, 158): section 3.
- E21-2: residue R1 to R6 are listed.
- E21-3: the npc-roster unit tests are run on this branch (section 7).

## 7. Checks

Run from the worktree root (PowerShell): `python -m unittest discover -s tools/npc-roster -p "test_*.py"`, `python tools/npc-roster/completion_check.py`, `python tools/npc-roster/coverage_check.py --completion`. The results are in the coder's report.

## 8. Workbook columns (NM-E21b)

The body-set, ordered-component and weapon columns of the appearances workbook are compared with this roster in [roster-312-workbook-columns.md](roster-312-workbook-columns.md). The workbook's 312 is a different grouping (134 + 178), and it overlaps this roster in 302 templates.
