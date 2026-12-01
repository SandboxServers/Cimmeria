# NPC combat master: wave C4, exhaust original assets and alternative bindings (r3d)

> Part of the r3d amendment ([work-packets-r3d.md](work-packets-r3d.md)): Lomiada's point 3 (2026-12-01), "exhaust original assets and alternative bindings before calling something a known limitation". The 33 claims this wave answers are in [worknotes/known-limitation-audit.md](worknotes/known-limitation-audit.md). Rules blocks D and R, the common rules and the owner answers (BD-L1..L7) are in [work-packets-r3d.md](work-packets-r3d.md#rules-block-d-docs-and-re-packets). Ledger: [README.md](README.md).

## Wave C4

- Three docs packets on `npc-combat-master/c4-integration` (`nm-c4-int`), one PR (D-NM18). Merge order: NM-C15a, then NM-C09b and NM-C13c (parallel, in either order).
- Named C4 because C3 is the merged wave of NM-C13a and C13b (#2132); the scope report's "C3" means this wave.
- Offline only: no lab, no client launch, no patch. Outputs are gate input for NM-E13, E13b and D18, which already wait on other packets, so the wave stalls nothing.
- Why: the ledger never searched the Editor-download tree, which has 769 file names the QA tree lacks (552 `.umap`, 72 `.fsb`, 12 `.fev`, 6 `.upk`, a `Development\Src` tree and its own `Config\SGWEngine.ini`; three same-named files differ in size). The handoff requires that search (`evidence/lomiada-master-handoff-2026-11-29.txt` line 350: "continue searching available original builds before considering any reconstruction"). Most absent rows also never tried an alternative binding route.

Owner answers that bind this wave (2026-12-01):

- **BD-L2 YES.** The Editor-download tree counts as original evidence. A find there takes the same C2 evidence class as one in the QA tree (ORIGINAL CLIENT VERIFIED / Original asset verified), and every citation states the tree and the provenance "community 64-bit editor distribution, source stated per use". Assets found only there may be bound in seeds.
- **BD-L4 YES.** A same-function donor asset (another body's sound bank or AnimSet) may be bound and labelled RECONSTRUCTED, but only after the original sources are exhausted: route (i) (both trees, by name) found nothing. Each use goes in the packet's "Donor uses for review" table: row, donor asset path, the body or sequence it serves, and why no original exists.
- **Still open:** BD-L3 (the U5 school mapping for `abil_strae`, row M8), BD-L5 (server remap of `<Unknown Ability>` ids), BD-L7 (who owns the Lo'taur and Prime pet event sets). Rows that need them record their candidates and the outcome `owner decision (BD-L<n>)`; the orchestrator raises the item at the E13 or E13b gate.

Asset tree roots (read only; never write under them):

| Tree | Root | Role |
|---|---|---|
| QA build | `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame` | the campaign's reference client build (C14) |
| Launcher install | `C:\Users\Steve\source\projects\SGW\Client\game` | the build testers run |
| Editor-download | `C:\Users\Steve\source\projects\SGW\Editor-download\extracted\SGWGame` | community 64-bit editor distribution (BD-L2) |

### NM-C15a Census of the Editor-download asset tree

- `Host: windows`. Agent: packet-coder. Wave: C4. Status: Ready. Depends: none.
- Branch `npc-combat-master/c15a-editor-census`, worktree `nm-c15a` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/c15a-editor-census nm-c15a`), integration branch `npc-combat-master/c4-integration`. `<wt>` = `nm-c15a`, `<int>` = `c4-integration`, `<ID>` = `NM-C15a`.
- Commit subject: `docs(npc): census of the editor-download asset tree (NM-C15a)`.
- Test type: docs-only. Docs row: Analysis, new `re/asset-trees.md`.
- Rules: Rules block D and the common rules ([work-packets-r3d.md](work-packets-r3d.md#rules-block-d-docs-and-re-packets)).

**Files.** New `docs/analysis/npc-combat-master/re/asset-trees.md` (under 500 lines). No other file.

**Steps.**

1. § 1 Trees: the three trees in the table above, each with its root, role, file count per extension (`.upk`, `.umap`, `.fev`, `.fsb`, `.ini`, `.u`, other), and the sha256 of its `Config\SGWEngine.ini` (`(Get-FileHash -Algorithm SHA256 '<path>').Hash`). If a tree has no `SGWEngine.ini`, say so.
2. § 2 Name diff, QA against Editor-download, by path relative to the root, case-insensitive: editor-only, QA-only, and same name with a different size. Expected: 769 editor-only and 3 differing (`Agnos_MapData.upk`, `Ihpet_Crater_Light_MapData.upk`, `HT-Building.upk`); record what you find. Summarize editor-only `.fev`, `.fsb` and `.upk` by folder with their names; give the `.umap` as a count per folder only. Put the exact PowerShell commands in the section so the counts can be reproduced, e.g. `$qa = Get-ChildItem -Recurse -File '<QA root>' | ForEach-Object { $_.FullName.Substring(<len>).ToLowerInvariant() }` and `Compare-Object`.
3. § 3 FMOD: diff the FMOD project and event lines of the QA and editor `SGWEngine.ini` (the editor copy's FMOD lines start near line 691). List each project or event line present in one and not the other. Check whether the Ashrak blade event (sound row M3, `re/sound-inventory.md`) is declared in the editor ini.
4. § 4 Editor-tree column: one row per claim, with columns claim, source (file and line), search terms, editor tree `hit` (path), `miss` or `n/a`, and the new C15 status. Name search only (file names and ini lines; no package reads). Rows:
   - every row of [worknotes/known-limitation-audit.md](worknotes/known-limitation-audit.md) whose ED column says `no`, plus rows 29, 32 and 33
   - every line `git grep -n -E "absent-verified|not-found-by-search|not-searched-exhaustively" -- docs/analysis/npc-combat-master/re docs/analysis/npc-combat-master/registry docs/analysis/npc-combat-master/audit` returns (about 75 lines; one row per distinct claim)
   - If the rows pass 80, finish the audit rows first, list the rest as `not-searched (C15a overflow)` and name them under Open items; the architect cuts the follow-up.
5. § 5 Provenance: the facts known (source, date, and the `ChangeLog\README_Fix*.txt` names in the editor tree). Evidence class: as the QA tree, under BD-L2 (owner 2026-12-01), with the provenance string "community 64-bit editor distribution, source stated per use".
6. § 6 Leads: `Packages\Character\Wep-AG.upk` and the editor `Development\Src` tree against `owner-decisions.md` option (c) "wait for another original build" and `re/ashrak-weapon.md` "another client build is the next source" (audit row 33); `HT-Building_orig.upk` and the extra `.umap` against BabyLenny 1557, the G4 turret model and the D19 log names (row 32). Name hits only; C09b and C13c read them.

**Acceptance.**

- C15a-1: three trees listed with counts and ini hashes.
- C15a-2: the diff counts are reproducible from the stated commands.
- C15a-3: every listed absent row has an editor-tree column (or is named as overflow).

### NM-C09b Alternative sound sources for the absent rows

- `Host: windows`. Agent: packet-coder. Wave: C4. Status: BlockedDependency. Depends: NM-C15a merged into `c4-integration`.
- Branch `npc-combat-master/c09b-sound-alternatives`, worktree `nm-c09b` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/c09b-sound-alternatives nm-c09b`), integration branch `npc-combat-master/c4-integration`. `<wt>` = `nm-c09b`, `<int>` = `c4-integration`, `<ID>` = `NM-C09b`.
- Commit subject: `docs(npc): alternative sound sources for missing NPC sounds (NM-C09b)`.
- Test type: docs-only. Docs row: Analysis, new `re/sound-alternatives.md`.
- Rules: Rules block D and the common rules.

**Files.** New `docs/analysis/npc-combat-master/re/sound-alternatives.md` (under 500 lines). `docs/analysis/npc-combat-master/re/sound-inventory.md`: add only a link to the new file and one status word per M row (the outcome below). No other file.

**Steps.** For rows M1, M2, M7, M8, M10, M11 and the open items U2-U5 of `re/sound-inventory.md`, try each route in order and record the result (path found, or the search done and `miss`):

- (i) both trees by name (start from `re/asset-trees.md` § 4)
- (ii) a same-family donor body bank
- (iii) weapon or ability banks: `weapAsg drone_attack_*` for 70 and 81 (`sound-inventory.md` line 163 calls them present but not activated); the `weapTau` banks, including the editor-only `weapTau\heav` banks, for M1; `abil_strae` for M8
- (iv) a Seq-effect `sfx1` NVP binding that an existing sequence already uses
- (v) player-avatar vox banks for M2 (Jaffa and Goa'uld), and the 72 editor `.fsb` dialog banks
- (vi) the `KD_WP-Human` `HM-Hand2Hand_*` donor for M11

Outcome per row, exactly one:

- `recover`: found under its own name in either tree (ORIGINAL CLIENT VERIFIED; name the tree).
- `rebind`: route (i) failed and an original asset of the same function exists (BD-L4 YES): labelled RECONSTRUCTED, and listed in § "Donor uses for review".
- `owner decision (BD-L3)`: M8 only, when the outcome hangs on the U5 school mapping; list the candidates per school.
- `reconstruction-proposal`: no original or donor asset; feeds NM-G07's `reconstruction-proposals.md`.
- `Known limitation`: only if every route failed and D-NM27's condition holds; state which.

**Acceptance.**

- C09b-1: each row has six route results and one outcome.
- C09b-2: every `recover` and `rebind` names the asset path and the sequence or NVP row to change, so NM-E13 can take it without research.
- C09b-3: § "Donor uses for review" lists every `rebind` (row, donor path, body or sequence served, why no original exists).

### NM-C13c Animation donors, hit keys and ability-id candidates

- `Host: windows`. Agent: packet-coder. Wave: C4. Status: BlockedDependency. Depends: NM-C15a merged into `c4-integration`.
- Branch `npc-combat-master/c13c-animation-alternatives`, worktree `nm-c13c` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/c13c-animation-alternatives nm-c13c`), integration branch `npc-combat-master/c4-integration`. `<wt>` = `nm-c13c`, `<int>` = `c4-integration`, `<ID>` = `NM-C13c`.
- Commit subject: `docs(npc): animation donors and hit-key routes for the missing clips (NM-C13c)`.
- Test type: docs-only. Docs row: Analysis, new `re/animation-alternatives.md`.
- Rules: Rules block D and the common rules. Code reading only; no code change.

**Files.** New `docs/analysis/npc-combat-master/re/animation-alternatives.md` (under 500 lines). No other file.

**Rows.** Each searched in both trees (start from `re/asset-trees.md` § 4):

1. PRU `Flyer_Animset` (no attack clip; `audit/creatures-mechanicals.md` lines 22 and 33, `registry/bindings-mechanical.md` lines 132 and 141) against the donor `Tank_Animset` `sFire` of body 1563.
2. 74 AMBRat (no attack clip; `creatures-mechanicals.md` line 181): donor AnimSets of the same skeleton.
3. Female ribbon melee (no `sMAttack`; `audit/goauld.md` line 64) against the male ribbon AnimSet.
4. Body 1562 lineup bind pose (`creatures-mechanicals.md` line 239): mesh and AnimSet.
5. `sHitS` / `sHitC` (burst and crit hits; no organic body has them; `re/oneshot-route.md` line 66, `registry/bindings-organic.md` lines 47 and 57): the code site that picks the hit key (file:line under `crates/`), and the creature targets that would take the single-shot or melee hit key instead. A server-side route; it needs no client patch.
6. `<Unknown Ability>` 77, 3500-3503 and 3510 (`creatures-mechanicals.md` line 120, `registry/ability-evidence.md` line 285): client-known ability ids with a matching effect and event set, from the client ability tables in both trees. Candidates only; the remap is BD-L5.
7. Lo'taur and Prime pet event-set candidates (`ability-evidence.md` line 283; `audit/pets-dummies.md` lines 46 and 86). Ownership is BD-L7.
8. BabyLenny 1557 and the G4 turret model, in both trees (C15a § 6 leads).

**Outcome per row**, exactly one: `recover`, `rebind (donor)` (BD-L4 YES: RECONSTRUCTED, listed in § "Donor uses for review"), `server-route`, `owner decision (BD-L5)` or `owner decision (BD-L7)`, `reconstruction-proposal`, or `Known limitation` (only when every route failed and D-NM27 holds).

**Acceptance.**

- C13c-1: each row has both-tree results and an outcome.
- C13c-2: every `recover`, `rebind (donor)` or `server-route` names the seed row or code site, so the architect can spec NM-E13b at the E13 gate.
- C13c-3: § "Donor uses for review" lists every `rebind (donor)`.
