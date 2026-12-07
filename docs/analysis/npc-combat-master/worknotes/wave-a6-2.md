# Wave A6-2 ruling, after review pass 1

Ruling by the architect on `wave-a6-2-review-1.md` (verdict `decision`). Fix notes N1-N10 stand as written. This note decides D1, D2 and D3 only. It edits no reviewed file.

Path note: `docs/analysis/npc-combat-master/worknotes/wave-a6-2.md` was not used. It does not exist, it is not git-ignored, and nm-d47 is a packet worktree whose fix pass (N5, N7, N8) commits there, so an untracked docs file could be swept into D47's PR. This file is under the ignored `.claude/reports/`. Whoever writes the wave worknote at close-out copies this ruling into it (CRLF).

## D1: widen NM-D24b (chosen)

Choice: **widen NM-D24b's scope.** Do not accept stale refs.

Why: D24b's renumbering is what breaks the refs, and `design/scavdog-remaining-work.md` is the work list that the D48, D49 and D46a rows are driven from. Stale section numbers there point readers at the wrong section (old § 4 is now Abilities, not Animation). The edit is mechanical, about 25 cells in one 119-line file, and fits the same fix pass. No other A6-2 packet edits this file (review § Checks: 0 merge-tree conflicts; D48 reads it only), so the one-PR-per-packet merge order is unchanged.

Where: worktree `nm-d24b`, branch `npc-combat-master/a6-d24b`, in the same pass-2 fix commit as N10 (fresh packet-coder, per campaign-packet § Sessions). Commit subject: `NM-D24b review fixes, pass 2`.

Fix note N11 [nm-d24b] (add to the pass-2 brief):

- File added to D24b's file list: `docs/analysis/npc-combat-master/design/scavdog-remaining-work.md`. Net line change at most +2. CRLF; check the last byte is 0x0A.
- Rule: every ref into `npc/scavdog-76.md` names a **heading**, never a section number or a line number, so a later renumber cannot break it. Use the headings as they stand on the nm-d24b head:

  | Old ref (base `d19440fda`) | Write instead |
  |---|---|
  | § 1 Identity, § 2 Role | Identity and original role section |
  | § 3 | Appearance and equipment section |
  | § 4 | Animation inventory section |
  | § 5 | Abilities section |
  | § 6 | Sound section |
  | § 7 | Effects section |
  | § 8 | Stats section |
  | § 9 | Turning and locomotion section |
  | § 10 | Aggro presentation section |
  | § 11 | Issues section |
  | § 12 | Contract C17 stages section |
  | § 13 (Gaps for NM-M01) | the gaps list (§ 13 at base `d19440fda`, removed by NM-D24b) |
  | § 14 | Completion disposition section |

- Steps:
  1. Header (line 3 area): "issues I1..I16 (§ 11) and its gaps are § 13" becomes "issues I1..I16 (Issues section) and its gaps (§ 13 at base `d19440fda`, removed by NM-D24b)".
  2. Rows W01-W17 and R01-R07: replace every `dossier § N` / `Dossier § N` per the table.
  3. Every `npc/scavdog-76.md:NNN` or `scavdog-76.md:NNN, NNN` (including the Sources line, about line 72, and W13's `:120-121`): replace with the section heading plus the row name the old line held (read the old line with `git show d19440fda:docs/analysis/npc-combat-master/npc/scavdog-76.md`). If an old line has no row name (a prose line), write the section heading alone.
  4. Crosswalk table (§ 4, the `§ 13 ...` cells): keep the cells; add one line under the table: "`§ 13` cells name the gaps list of `npc/scavdog-76.md` at base `d19440fda`; NM-D24b removed that section and its items live in the Issues and Open items sections." (+1 line).
  5. § 6 "Stale cells in `npc/scavdog-76.md` (line numbers at base `d19440fda`)": leave the list as a pinned historical record; append to that lead-in line " Applied by NM-D24b." (0 lines).
  6. Do not touch row IDs (W01.., R01..), labels or any other cell.
- Verify: `Select-String -Path <file> -Pattern '[Dd]ossier § \d|scavdog-76\.md`?:\d'` returns only lines inside § 6 (below the "line numbers at base `d19440fda`" lead-in); `Select-String -Pattern '§ 1[0-4]'` hits only the header and crosswalk lines that carry `d19440fda` or the new note; `git diff --numstat b3d711a56..HEAD -- <file>` shows added minus removed at most 2; every relative link and anchor in the file still resolves.

D24b's acceptance gains D24b-3: no ref into the dossier in `design/scavdog-remaining-work.md` carries a section or line number except the pinned § 6 list.

## D2 and D3: one follow-up records packet after A6-2 merges

Choice: **follow-up packet**, not a fix now. Both are corrections to docs that no A6-2 packet owns (merged H09, O02, the Beacon RE), and their new pointers only resolve once D47, D48, D49, O07 and H12 are on main. Widening four packets for one-line edits would break the one-PR-per-packet scope for no gain. D3's wrong fact is already flagged in H12 § 4, so nothing is unrecorded in the meantime.

The orchestrator adds this row to `work-packets-ad6.md` and the README packet table at the next ledger touch (the architect does not edit the ledger from a ruling):

**NM-L06d A6-2 record sweep** (Wave A6-2 tail; runs after all six A6-2 PRs merge; one docs PR; worktree `nm-l06d`, branch `npc-combat-master/a6-l06d`; agent packet-coder; about 15k working tokens).

- `Host: windows`. Commit subject: `docs(npc): point answered questions at the A6-2 records (NM-L06d)`. Test type: none (docs). Rules: R1, R8, R9, R10, R12, R13 (copy from `work-packets-ad6.md` § 2.1).
- Files and edits (each edit is a pointer or a one-line fact; no new research, no label upgraded beyond what the target RE doc states):
  1. `re/beacon-encounter.md` rows at about :160, :256-258 and :292 (S9, map Kismet, `sSkySummon` "not re-read"): append "Answered by `[beacon-map-kismet.md](beacon-map-kismet.md)` (NM-D47)" with D47's C15 class for that item.
  2. `re/ownership-channels.md`:86 and `design/ownership-presentation.md`:44 ("whether the client stores an unnamed key is UNRESOLVED"): replace UNRESOLVED with O07's verdict and a link to `re/c2-property-channel.md`.
  3. `npc/scavdog-76.md` rows Hit effect, Death presentation, Idle effects, Original statistics, Other abilities ("Not researched: NM-D48 / NM-D25"): replace with the D48 or D49 C15 class and a link to `re/scavdog-kd-mob-payloads.md` or `re/scavdog-abilities-stats.md`. No C17 stage cell is filled.
  4. `re/smg-impact-candidates.md`:5 (D3): "templates 15 and 24, `WP-Human.WP_SMG_1A`" becomes "template 24 (`WP-Human.WP_SMG_1A`); template 15 (Cellblock Guard) carries `WP_Pistol_1A` (seed; see `design/ad5-3-listening-sheet.md` § 4)". Confirm against the seed under `db/resources/` before editing.
- Net at most +3 lines per file; CRLF; links and anchors resolve.
- Acceptance: L06d-1 every item listed in review D2 and D3 is either edited or listed in the commit body as already current on main, with the line; L06d-2 no C17 stage cell changes (`python tools/npc-roster/coverage_check.py --completion` passes before and after).

## Merge order after this ruling

Unchanged: any order, one PR per packet. D24b's PR now also carries N11; since no other A6-2 packet edits `design/scavdog-remaining-work.md`, it adds no order constraint. NM-L06d starts only when all six are merged.

No BlockedDecision raised.

---

Copied verbatim on 2026-12-07 from the architect's ruling note `.claude/reports/npc-combat-master/wave-a6-2-ruling-1.md` (written in the nm-d47 worktree, since retired), as its path note asks. One change: the beacon-map-kismet.md link in D2 item 1 is shown as code, because it is written for `re/` and does not resolve from `worknotes/`. Outcome: D1 shipped in #2275 (NM-D24b with N11); D2 and D3 are packet NM-L06d ([work-packets-ad6.md](../work-packets-ad6.md#nm-l06d-a6-2-record-sweep)).
