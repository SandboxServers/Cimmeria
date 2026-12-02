# Wave H0 ruling (wave review pass 3, verdict fix)

Architect ruling, 2026-12-01. Reviewed head `de8f54afa` on `npc-combat-master/h0-integration` (merge base `24ac6b0a4`; origin/main at `763010efc`, `git merge-tree --write-tree HEAD origin/main` clean). Inputs: `.claude/reports/npc-combat-master/waveH0-review-3.md`, `waveH0-review-2.md`, `waveH0-fix-2.md`, `waveH0-review-1.md` (Not fixed list), `work-packets-ad4a.md`, `work-packets-ad4c.md` and `README.md` on origin/main.

## Verdict: apply

Pass 3 found every pass-2 note applied. One note is left (review-3 N1, the pass-2 N9 restated). It is not a nit: the three phrases say the ledger files are "on the ledger branch", which is false since #2139 put them on main, and the two `work-packets-ad4*.md` mentions are code spans where a link belongs. A doc that states a false location must be fixed before the PR. It could not be applied earlier because the files it links to are absent from the H0 branch until origin/main is merged in. So the fix order is: merge origin/main first, then edit.

No owner decision is raised (no BlockedDecision).

## Ruling per remaining item

| Item | Source | Ruling | Kind |
|---|---|---|---|
| N1 (a)-(c): stale "ledger branch" text, code spans for ledger files | review-3 N1 (= review-2 N9) | Apply after ops merges origin/main into the H0 branch. E1-E3 below, with anchors added. | accept as written (merge-time) |
| Docs outside the H0 file lists that disagree with NM-T01/T04 (`position-updates.md`, `client/limits/timing.md` rows 17-18, `re/client-combat-timing.md`, `client-entity-capacity.md`, `straegis-titan-animation-path.md`, `re/titan-restoration.md` U5, `horden-assets.md` H4), carried from passes 1-3 | review-3 Not fixed; T01 "Docs that disagree with this record" | New docs packet NM-T08, wave H1, own PR after H0 merges. NM-T06 depends on it, so the turning-fix gate never reads a doc that contradicts T01. Also carries the `addendum-4-disposition.md § 1` update from P01 that review-1 left with the orchestrator. E4-E7 register it. | accept with follow-up packet (NM-T08) |
| Titan, Horden and Android default-tree question (BodySet without `AnimationTreeName`) | review-2 N1, review-3 Not fixed | No edit. The docs now agree it is UNRESOLVED; the lab read of BodySet `+0x74` stays `re/titan-restoration.md` U2 and turning-humanoid.md § 8 item 5. Lab use for this campaign is asked per item by the orchestrator at NM-V07 or the NM-T06 gate; it is not a new owner decision. | accept (open question, already tracked) |
| Memory note `humanoid-turn-in-place.md` (raw-string `AnimTreeName`) against T03a's tagged-property walk; upk_parser re-run of the Jaffa/Asgard turn exports | review-2 Not fixed | No edit: neither claim is shown wrong, and both need the cooked packages, which this machine lacks. The next RE session with the packages (NM-T06 gate prep) re-runs the parser and settles both. | accept, no packet |
| `python tools/docs-gen/regen.py --check --skip-crate-graph` not run | review-3 Not fixed | The fix implementer runs it once (verify V6). No generated block is touched, so a pass is expected. | accept as written |

## Implementer

Step 0 is an ops op. Steps 1-8 go to one fresh Sonnet packet-coder (docs only).

0. **ops:** in worktree `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-h0-int`, fetch, record the origin/main SHA, run `git merge-tree --write-tree HEAD <sha>`; if clean, `git merge --no-ff <sha>` with subject `Merge origin/main into npc-combat-master/h0-integration (wave H0 ruling)`. If merge-tree reports a conflict, stop and return blocked; do not resolve. Return the merge SHA.
1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-h0-int`, branch `npc-combat-master/h0-integration`, on top of the ops merge. PowerShell only, never Bash. Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-h0-int;`. No stash, prune, push, amend or rebase. No lane run: no crate is touched. Never run cargo.
2. Apply E1 to E7 below. Line numbers are at `de8f54afa` (E1-E3) and `763010efc` (E4-E7); match on the quoted text, not the number.
3. Files under `docs/` are CRLF. After editing each file run `$p='<abs path>'; $t=[IO.File]::ReadAllText($p) -replace "(?<!\r)\n","`r`n"; [IO.File]::WriteAllText($p,$t)` with the absolute path.
4. Edit no file other than the five named in E1-E7 (`re/humanoid-turn-in-place.md`, `provenance/uat-2026-12-01.md`, `registry/turning-humanoid.md`, `README.md`, `work-packets-ad4a.md`, under `docs/analysis/npc-combat-master/`) plus committing this note. Do not touch generated blocks (`<!-- gen:NAME -->`).
5. Run V1-V6 and paste the output into the report.
6. One commit, files added by explicit path, including `docs/analysis/npc-combat-master/worknotes/waveH0.md`. Subject: `docs(npc-combat-master): wave H0 ledger links and the NM-T08 follow-up`. End with the attribution lines from your brief.
7. Report: `.claude/reports/npc-combat-master/waveH0-fix-3.md` (sections: Summary, Changes, Checks run with results, Open items).
8. Return one line: `waveH0-fix-3 <done|blocked|failed> <sha|-> <report-path>`.

### Edits

**E1. `re/humanoid-turn-in-place.md` line 4.** Replace `(`addendum-4-disposition.md`, on the ledger branch)` with `([addendum-4-disposition.md](../addendum-4-disposition.md))`.

**E2. `provenance/uat-2026-12-01.md` line 3.** Replace `` `addendum-4-disposition.md § 1` (on the ledger branch until it merges); the orchestrator updates that section from here. `` with `[addendum-4-disposition.md § 1](../addendum-4-disposition.md#1-deployment-provenance-of-the-2026-12-01-uat-her--3-preliminary); [NM-T08](../work-packets-ad4a.md#nm-t08-older-yaw-path-docs-agree-with-nm-t01-and-nm-t04-docs) updates that section from here.` Keep the rest of the line.

**E3. `registry/turning-humanoid.md`.** Line 3: replace `` Spec: `work-packets-ad4a.md`, section `NM-T03a`. `` with `Spec: [work-packets-ad4a.md § NM-T03a](../work-packets-ad4a.md#nm-t03a-turning-capabilities-per-humanoid-species-registry).` Line 11: replace `` as amended in `work-packets-ad4c.md` § "Contract C15 amendment". `` with `as amended in [work-packets-ad4c.md § Contract C15 amendment](../work-packets-ad4c.md#contract-c15-amendment-ten-asset-search-classes-her--6).`

**E4. `README.md`, packet table.** After the row that starts `| [NM-D29](work-packets-ad4a.md#`, insert:

`| [NM-T08](work-packets-ad4a.md#nm-t08-older-yaw-path-docs-agree-with-nm-t01-and-nm-t04-docs) | Older yaw-path docs agree with NM-T01 and NM-T04 (docs) (ad4) | H1 | BlockedDependency | wave H0 merged | addendum 4 § 7 (wave-H0 ruling) |`

**E5. `README.md`, row NM-T06** (starts `| [NM-T06](`). Depends cell: replace `NM-P01, T01..T04 merged; D-NM34` with `NM-P01, T01..T04, T08 merged; D-NM34`.

**E6. `README.md`, waves row H1** (starts `| H1 | 3 |`). Set the cells to: Packets `4`; Starts after `T05, D29 now; A28 after #2135; T08 after H0 merges`; Integration branch `` `npc-combat-master/h1-integration` (T05, D29); A28 and T08 each their own PR ``; Merge order `NM-T05, D29; A28; T08`; State: append `; T08 BlockedDependency` to the existing text. Leave Scope unchanged.

**E7. `work-packets-ad4a.md`.** (a) In the `## Wave H1` intro paragraph, after `NM-A28 ships its own PR after #2135 merges.` add ` NM-T08 (wave-H0 ruling, [worknotes/waveH0.md](worknotes/waveH0.md)) ships its own PR after the H0 PR merges.` (b) Append the block in "NM-T08 text" below at the end of the file, after NM-A28's acceptance list, with one blank line before it. The file stays under 300 lines.

### NM-T08 text (E7 b, insert verbatim, without the fence)

```markdown
### NM-T08 Older yaw-path docs agree with NM-T01 and NM-T04 (docs)

- `Host: windows`. Agent: documentation-writer. Wave: H1. Status: BlockedDependency until the wave-H0 PR merges, then Ready. Depends: wave H0 merged.
- Branch `npc-combat-master/t08-yaw-doc-sync`, worktree `nm-t08` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/t08-yaw-doc-sync nm-t08`), its own PR to `main`. `<wt>` = `nm-t08`, `<int>` = `main`, `<ID>` = `NM-T08`.
- Commit subject: `docs: older yaw-path docs follow NM-T01 and NM-T04 (NM-T08)`.
- Test type: docs-only. Docs row: Analysis and Protocol (`docs/protocol/position-updates.md`); list the doc-update-map rows touched in the PR body.
- Rules: Rules block D, with rule 2 widened to exactly the eight files of steps 1-8 (five of them outside this folder; in `addendum-4-disposition.md` only the § 1 body) and the one line of T08-4 in `re/remote-yaw-filter.md`.

**Goal.** Wave H0 recorded the client's remote yaw path (NM-T01, `re/remote-yaw-filter.md`) and the remote locomotion path (NM-T04, `re/movement-rotation-integration.md`). Older docs still contradict them; T01 lists them under "Docs that disagree with this record". NM-T06 must not read a contradicting doc. New RE is out of scope: every edit copies a finding, its evidence class and its status label from the H0 record it cites, and links it.

**Steps.** In each file, change only the named claim, add the link, and keep CRLF.

1. `docs/protocol/position-updates.md`: the frame-layout yaw offset `+0x28` (is `+0x24`); "damping factor < 1.0" at `DAT_01816a84` (is 2.0; `DAT_01903cd4` = 0.33333); the yaw "clamp" (is a single fold by 0x4001, no clamp); replace the formula at about line 427 with the one in `re/remote-yaw-filter.md` Q2. Check the summary table row "Direction smoothing" against Q2 and Q3. Cite remote-yaw-filter.md Q2 (and § Frame layout for the offset).
2. `docs/client/limits/timing.md` rows 17-18, and `docs/analysis/npc-combat-master/re/client-combat-timing.md` line 14: the 0.1 to 1.0 s render delay belongs to the unused BW filter, not to remote NPCs (remote-yaw-filter.md Q3). Rows 22-23 already agree; leave them.
3. `docs/reverse-engineering/findings/client-entity-capacity.md`: answer its open question on the filter class: `USGWAvatarFilter` for mobs and players (remote-yaw-filter.md § The classes and who builds them).
4. `docs/reverse-engineering/findings/straegis-titan-animation-path.md`: `RotationRate` occurs in `SGWGame.u` only inside the `PawnRotationRate` AnimNode variable; no `SGWGame.u` class overrides `RotationRate` (remote-yaw-filter.md Q5).
5. `docs/analysis/npc-combat-master/re/titan-restoration.md`: at the NX-32d bullet (line 14), answer (a) (line 100) and U5 (line 127), add: narrowed by NM-T01 Q5, STRONGLY INFERRED that the client does not turn a remote pawn at `RotationRate`; the turn it draws is `SGWAvatarFilter`'s extrapolation of the yaw rows (remote-yaw-filter.md Q3), neither a snap nor a RotationRate turn. U5 stays open until the NM-V07 lab grid confirms it. At U2, link the default-tree conflict: [turning-creatures.md § 2.15](../registry/turning-creatures.md#215-templates-79-and-1570-straegis-titan-walker-multi-legged).
6. `docs/reverse-engineering/findings/horden-assets.md`: H4 is closed for the filter path: `SGWAvatarFilter::Output` writes `Actor.Velocity` every frame, so BlendBySpeed sees the moving speed (movement-rotation-integration.md § 1.1; ORIGINAL CLIENT VERIFIED for Output, the Input side per remote-yaw-filter.md Q2). At H1, add the same § 2.15 default-tree link as step 5.
7. Each of steps 1-6 that names a line number: match on the text; line numbers are from origin/main at `763010efc`.
8. `docs/analysis/npc-combat-master/addendum-4-disposition.md` § 1 body only: replace the preliminary inference with a two- or three-sentence summary of `provenance/uat-2026-12-01.md` and a link to it. Keep the § 1 heading text unchanged: `provenance/uat-2026-12-01.md` links to its anchor.

**Acceptance.**

- T08-1: each of the eight files carries the corrected claim with a link to the H0 record and that record's evidence class and status label. No new evidence and no changed status label beyond what the cited H0 record states.
- T08-2: `git grep -n "damping factor < 1.0\|+0x28  int      yaw" -- docs/protocol/position-updates.md` returns nothing; every `U5` hit in `re/titan-restoration.md` cites NM-T01.
- T08-3: every relative link and anchor in the eight files resolves; the anchor `#1-deployment-provenance-of-the-2026-12-01-uat-her--3-preliminary` still exists; zero bare LF in each file.
- T08-4: the "Docs that disagree with this record" section of `re/remote-yaw-filter.md` gets one line: "Reconciled by NM-T08 (link)." (the ninth file edit, that line only).
```

### Verify (run from the worktree root; paste the output)

- V1: `git grep -n "ledger branch" -- docs/analysis/npc-combat-master/re docs/analysis/npc-combat-master/provenance docs/analysis/npc-combat-master/registry` returns nothing.
- V2: a relative-link and anchor loop over the six H0 docs (`re/remote-yaw-filter.md`, `re/humanoid-turn-in-place.md`, `re/movement-rotation-integration.md`, `registry/turning-humanoid.md`, `registry/turning-creatures.md`, `provenance/uat-2026-12-01.md`) and over `work-packets-ad4a.md` reports no BROKEN and no ANCHOR MISSING. Slugs: GitHub rules (lowercase; drop characters other than letters, digits, spaces and hyphens; spaces to hyphens). The NM-T08 anchor must resolve to the E7 heading.
- V3: `git grep -n "^| \[NM-T08\]\|^| H1 | 4 " -- docs/analysis/npc-combat-master/README.md` returns 2 lines; `git grep -n "T01..T04, T08 merged" -- docs/analysis/npc-combat-master/README.md` returns 1; `git grep -n "^### NM-T08 " -- docs/analysis/npc-combat-master/work-packets-ad4a.md` returns 1.
- V4: zero bare LF in each edited file and in this note: `([regex]::Matches([IO.File]::ReadAllText('<abs path>'), '(?<!\r)\n')).Count` is 0.
- V5: `git diff --stat HEAD~1` lists only the five edited docs and `worknotes/waveH0.md` (6 files).
- V6: `python tools/docs-gen/regen.py --check --skip-crate-graph` passes.

## Ruling check

A light one. One fresh packet-reviewer checks only the fix commit and the ops merge against this note (E1-E7, the NM-T08 text verbatim, V1-V6). It writes `.claude/reports/npc-combat-master/waveH0-ruling-check.md` and returns `ship` or `fix`; no new findings are accepted. On `ship`, ops opens the wave-H0 PR from `npc-combat-master/h0-integration` (one PR; packet merge order already in: P01, T01, T02, T03a, T03b, T04). The PR body lists the doc-update-map Analysis rows and says the docs are RE and registry records, no runtime change, nothing tested in the lab. On `fix`, the note returns to the architect, not to a pass 4.
