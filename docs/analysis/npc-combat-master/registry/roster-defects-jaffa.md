# NPC combat master: roster defects, Jaffa and Unas

Type: registry (analysis). Packet NM-E07b. Source audit: [jaffa.md](../audit/jaffa.md). Contract [C13a (defect registers, amends C13)](../work-packets-e2.md#contract-c13a-defect-registers-amends-c13). Evidence classes and status labels are copied from the cited audit lines; TEST ONLY / NOT TESTED LIVE.

## Defects

| Tid | Family | Category | Defect | Evidence | Original asset (C15) | Alternative binding | Fix packet |
|---|---|---|---|---|---|---|---|
| 132 | BS_JaffaFemale / set none | appearance | Male parts on a female body; may be a defect | `audit/jaffa.md:377`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E11 |
| 133 | BS_JaffaFemale / set none | appearance | Male parts on a female body; may be a defect | `audit/jaffa.md:377`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E11 |
| 134 | BS_JaffaFemale / set none | appearance | Male parts on a female body; may be a defect | `audit/jaffa.md:377`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E11 |
| 135 | BS_JaffaFemale / set none | appearance | Male parts on a female body; may be a defect | `audit/jaffa.md:377`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E11 |
| 136 | BS_JaffaFemale / set none | appearance | Male parts on a female body; may be a defect | `audit/jaffa.md:377`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E11 |
| 137 | BS_JaffaFemale / set none | appearance | Male parts on a female body; may be a defect | `audit/jaffa.md:377`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E11 |
| 34 | BS_JaffaMale / set 4 | ability | Ranged shot draws no projectile; UAT sync FAIL (category by default) | `audit/jaffa.md:83`; UNRESOLVED; Known limitation; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E08 |
| 34 | BS_JaffaMale / set 4 | lifecycle | Death sequence not traced; death behaviour unresolved | `audit/jaffa.md:89`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E15 |
| 189 | BS_JaffaMale / set 4 | equipment | Set 4 with no staff component; audit calls it an equipment defect | `audit/jaffa.md:184`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E11 |
| 189 | BS_JaffaMale / set 4 | targeting | Faction 3 response toward a player not resolved | `audit/jaffa.md:68`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E14 |
| 1371 | BS_JaffaMale / set 4 | targeting | Faction 3 response toward a player not resolved | `audit/jaffa.md:68`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E14 |
| 1380 | BS_JaffaMale / set 4 | ability | Row 6 ranged and damage sync FAILed; 1381 passed | `audit/jaffa.md:237`; UNRESOLVED; Known limitation; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E08 |
| 1381 | BS_JaffaMale / set 4 | ability | Row 6 needs retest after PASS (category by default) | `audit/jaffa.md:247`; UNRESOLVED; Known limitation; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E08 |
| 34 | section: Staff Jaffa, the three set-4 sections | ability | Section-wide, 23 templates (lines 71-301): `StaffRanged` sequence names not traced; category by default | `audit/jaffa.md:52`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E08 (audit names NM-D10) |
| 34 | section: Staff Jaffa, the three set-4 sections | lifecycle | Section-wide, 23 templates (lines 71-301): death set not traced | `audit/jaffa.md:53`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E15 (audit names NM-E12) |
| 34 | section: Staff Jaffa, the three set-4 sections | effect | Section-wide, 23 templates (lines 71-301): muzzle bone (H4) unresolved | `audit/jaffa.md:54`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E13 (audit names NM-D10) |
| 34 | section: Staff Jaffa, the three set-4 sections | effect | Section-wide, 23 templates (lines 71-301): ammo rewrite on the target side (H1) unresolved | `audit/jaffa.md:55`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E13 (audit names NM-D10) |
| 34 | section: Staff Jaffa, the three set-4 sections | effect | Section-wide, 23 templates (lines 71-301): shot effects of melee 710 not traced | `audit/jaffa.md:56`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E13 (audit names NM-D10) |

## Flagged lines that are not defects

| Audit line | Kind | Note |
|---|---|---|
| `audit/jaffa.md:18` | narrative | Format legend for the Fields line. |
| `audit/jaffa.md:19` | narrative | Format legend for the Assignment line. A missing assignment goes to the proposals file. |
| `audit/jaffa.md:23` | narrative | Evidence class and status label legend. |
| `audit/jaffa.md:69` | evidence-only | Who provides a hostile-override spawn is open. |
| `audit/jaffa.md:77` | evidence-only | Assignment source for 206-208 is Harset H11, defect H-B8; evidence origin, not a template state. |
| `audit/jaffa.md:102` | evidence-only | Non-combat role of 206 not proved. |
| `audit/jaffa.md:110` | evidence-only | Ally role of 207 not proved. |
| `audit/jaffa.md:153` | evidence-only | Assignment source for 159, 160, 200, 201, 209, 221 is Harset H11, defect H-B8; evidence origin only. |
| `audit/jaffa.md:183` | duplicate of audit/jaffa.md:184 | What 189 holds in its hands is not resolved (NM-E11). |
| `audit/jaffa.md:187` | duplicate of audit/jaffa.md:68 | Faction 3 response of 189 not resolved (NM-E14). |
| `audit/jaffa.md:190` | duplicate of audit/jaffa.md:184 | Visible-staff check for 189; the same defect as line 184. |
| `audit/jaffa.md:227` | narrative | Register lead-in for 1371, 1380 and 1381 is ambiguous; the audit says NM-E07 may reword it. |
| `audit/jaffa.md:230` | duplicate of audit/jaffa.md:68 | Faction 3 response of 1371 not resolved. |
| `audit/jaffa.md:321` | proposal | Unas: keep hold fire; blocked decision. Cited again in assignment-proposals-jaffa.md. |
