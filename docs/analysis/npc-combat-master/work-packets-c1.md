# NPC combat master: Wave C1: presentation route and binding registry

> Handoff 14 Wave C: one-shot route and the binding registry. Contract and dispatch rules: [work-packets.md](work-packets.md). Ledger: [README.md](README.md).

## Wave C1

### NM-C01 Server-only one-shot route for bodies without CachedNodeNames (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: C1. Status: Ready (respecified 2026-11-29 after the rule-11 review). Depends: none. About 35k working tokens: the evidence is already written; the new work is one sweep and five verdicts.
- Branch `npc-combat-master/NM-C01`, worktree `nm-c01` (both exist at 4ab549d29 with no commit; if the worktree is gone, `ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/NM-C01 nm-c01`), integration branch `npc-combat-master/c1-integration`.
- Commit subject: `docs(re): is there a server-only one-shot route for creature bodies (NM-C01)`.
- Test type: none (docs). Findings: NF-07, NF-08, NF-09. Docs rows: Analysis: `docs/analysis/npc-combat-master/re/oneshot-route.md` (new). No row in `docs/reverse-engineering/findings/README.md` (NM-C12 adds the campaign's RE rows at once, so parallel packets do not conflict on that table).
- Feeds: NM-C03 (organic registry), NM-C14 (server rows, ids 1624-1631 and 3134-3141), NM-K05 (the D-NM10 patch: its gate copies section 5 of your doc into `edits.json`).
- Spec source: this section as it stands on `origin/main` (read it with `git show origin/main:docs/analysis/npc-combat-master/work-packets-c1.md`). The copy in your worktree after the fast-forward is the older text; where they differ, `origin/main` wins.

**Goal.** Settle open item O5 of `docs/reverse-engineering/findings/creature-oneshot-activation.md` (NY-54c) for templates 71 Carnosaur, 73 Lenny, 74 AMBRat, 75 Rhinolion and 76 ScavDog: is there a server-only route that plays their own attack and hit animations, or does each need the approved D-NM10 client patch (built by NM-K05)? Where the answer is a patch, write the exact edits.

**Out of scope** (each has its own owner; write no verdict row for them): 70 BattleWalker and 81 Ancient Drone (NM-C02, C10, K08), 79 Straegis Titan (NM-D06), 80 Twilla Tree (NM-D12, K07). The findings doc says Twilla plays the one-shot from server rows for its lower half (its BodySet caches `Playback`; `TopPlayback` is not cached), so do not mark 80 as client-patch.

**Baseline (do not redo; cite section numbers).** `creature-oneshot-activation.md` (281 lines) already shows:

- § 1.2-1.3: the op finds its node through the pawn+0x3fc cache, which `FUN_00e7b7c0` fills from the BodySet's `CachedNodeNames`; with no cached node and `bSearchAnimTree` False the op plays nothing.
- § 4: all four `KIS-SA_Effect_Source` one-shots (#1389-#1392, `KIS-abilities_human`) have `bSearchAnimTree` False; 28 ops in the KIS packages have it True (table at L164-170).
- § 5: the five BodySets (`BS_MOB_Carnosaur` #44, `BS_MOB_Lenny` #77 and `BS_MOB_LennyBaby` #78, `BS_MOB_Rat` #19, `BS_MOB_Rhinolion00` #30, `BS_MOB_ScavDog` #26) have no `CachedNodeNames`; each tree has a `Playback` sequence-list player (export numbers in that table). § 5 also lists the seeded one-shots 3100, 3120-3122.
- § 4 L172: creature deaths already play, through the `bSearchAnimTree` True ops of the `Death` sequence (#1359-#1370; [death-kismet-graph.md](../../reverse-engineering/findings/death-kismet-graph.md)). Record death as "existing route, cite"; do not re-derive it.
- Body assets: `.claude/agent-memory/game-archaeology-specialist/organic-creature-assets-nr05.md`, `docs/reverse-engineering/findings/scavdog-attack-binding.md`, `scavdog-combat-assets.md`, `pru-scavdog-attack-anims.md`; hit names for 74 in `docs/analysis/npc-combat-master/re/hit-sequence-names.md` (NM-C05, in `c1-integration`: AMBRat has no hit sequence).

**Files.**

- New `docs/analysis/npc-combat-master/re/oneshot-route.md` (under 400 lines). Sections, in order: 1 Baseline (citations only); 2 Tree-search sweep; 3 Verdicts; 4 Server route spec (only if one exists); 5 Client-patch edits (NM-K05 gate); 6 Missing resources; 7 Open items.
- Optional: one fact file under `.claude/agent-memory/game-archaeology-specialist/` and its line in that folder's `MEMORY.md`.

**Steps.**

1. Read the baseline above. Read packages with `python -I tools/upk_parser.py <pkg> --exports N --imports N` and `tools/kismet_extractor.py <pkg> --graph` (run with `python -I`; it prints 1-based export indices), and, for tagged properties, `PackageReader(path).parse()` then `read_export_properties(pkg.exports[i])` from `tools/upk_parser.py` (0-based `i`), as in `docs/reverse-engineering/findings/straegis-titan-assets.md` § Reproduce. Build no Rust tool (`upk_info`, `inspect-export`): that is a compile, and this packet has no lane. State the index base of every export number you write.
2. Section 2, the sweep. The 28 tree-searching ops sit in 12 (package, sequence) pairs (L168-170). One row per pair (the `Death` group is one row, cited): package; sequence; op exports; `SequencePlayerNode` and mask node names; where the op's animation name comes from (a literal on the op, or an NVP through a `SeqVar_String`, `SetString` or Union link: this is the O5 question); whether a server `sequences` row can name it (`sequences.kismet_script_name` is `<package>.<sequence>`, for example `db/resources/Events/Seed/creature_v2_events.sql:28`; the server keys a sequence by (event set, event), `crates/cell-catalog/src/cell/spawner/abilities.rs`); whether each of the five trees has the node it searches for; whether it plays the body's own animation (no borrowing, rule 6); what else it does on that actor (a `*_Target` script runs on the target, a beam or burst spawns its own effect). Verdict per sequence: `usable route`, `not usable (<reason>)` or `UNRESOLVED (<where you looked>)`.
3. Section 3, one row per template: template id, creature, BodySet name and export, attack verdict, hit verdict, death verdict, evidence class, status label. Verdict words: `server route exists (<package>.<sequence>)`, `client patch required (D-NM10)`, `no animation in the body (missing-resource list)` or `UNRESOLVED` (neither proven nor excluded; list the places inspected; the body stays gated and NM-C14 writes no rows for it).
4. Section 4, if a route exists: per template, the `sequences` row (`event_id`, `kismet_script_name`) and every `sequences_nvp` (name, value) NM-C14 needs, with the animation name read from that body's AnimSet. Assign no ids (NM-C14 uses 1624-1631 and 3134-3141, contract C3).
5. Section 5, for every `client patch required` verdict, the edits in the per-edit form below. Two edit kinds are possible; prefer (a):
   - (a) per body: `CachedNodeNames` on the BodySet export, value the body's own sequence-list player node name (for example `Playback`), variant `NameArray`. Say whether (a) alone lets #1389-#1392 reach the node (§ 1.3), and whether the attack sequence the server row names is in that body's AnimSets.
   - (b) shared: `bSearchAnimTree` on a `KIS-SA_Effect_Source` op export. It changes every body that plays that op, humanoids included: list the templates that share the op (from `db/resources/Events/Seed/sequences.sql` and the seeds that use `KIS-abilities_human.KIS-SA_Effect_Source`) as its blast radius. Write (b) only when (a) is not enough.

**Per-edit form (one table row per edit; NM-C02 and NM-D06 use the same form).** `| # | package (file name only) | export path (Package.Group.Object) | export index and base | property | array index | value read (or absent) | value wanted | K01 PropertyEdit variant | K packet | evidence class |`. The variant is one of `Int`, `Float`, `Bool`, `Byte`, `Name`, `Object`, `NameArray`, `CopyFrom` (contract of NM-K01, `work-packets-k1.md`: it replaces or inserts a tagged property on an existing export; `absent` means the edit inserts it). Write `none fits: <why>` when no variant does, and `none fits: needs a new export` when the node or object does not exist (name the class and where it would attach; never invent one). A `CopyFrom` donor must be the same body's own shipped export (no borrowing). The K packet here is NM-K05.

**Test.** None (docs-only). No code, no seed.

**Lane, in order.** None (docs-only). CRLF check (rule 8); line count with `[IO.File]::ReadAllLines('<abs path>').Count` (`Get-Content` is blocked).

**Acceptance.**

- C01-1: section 2 has one row per (package, sequence) pair of L168-170 (12 rows), each with an animation-name source and a verdict; O5 is answered `yes`, `no` or `UNRESOLVED` with the places inspected.
- C01-2: section 3 has exactly five rows (71, 73, 74, 75, 76), each keyed by template id and BodySet name (Lenny names both BodySets), with attack, hit and death verdicts and evidence classes; no row for 70, 79, 80 or 81.
- C01-3: every `server route exists` verdict has its section 4 rows complete enough for NM-C14 to author them without further RE.
- C01-4: every `client patch required` verdict has its section 5 edits in the per-edit form, with variant and blast radius; a `none fits` is stated, not worked around.
- C01-5: an input that only a live read can settle is listed in section 7 as a probe line for NM-V03 (lab checkpoint), not guessed (D-NM25: lab only at checkpoints).
- C01-6: every claim carries an evidence class and a status label; the doc says `TEST ONLY / NOT TESTED LIVE`; the file is under 400 lines and `w/crlf`.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c01`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c01;`. First step: `git merge --ff-only npc-combat-master/c1-integration`; if it is not a fast-forward, return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-v1-1/` and `.claude/agent-memory/game-archaeology-specialist/`. Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only. Never copy, rehost or commit client files, cooked packages or decompiled function bodies; quote only names, package paths, export names, offsets, addresses and short property values.
4. Ghidra: the MCP first; headless only by the recipe in `.claude/agent-memory/` (reference_ghidra_headless); never delete a lock file you did not create. No lab, no x64dbg, no live client: lab use needs the user's yes, and packets never ask.
5. Output is documentation only: no code, no seed. Commit project-memory facts you learn in `.claude/agent-memory/game-archaeology-specialist/` with this change (no IPs, credentials or account names).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c01\.claude\reports\npc-combat-master\NM-C01-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-C01 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-C02 Binding registry: mechanical bodies, and the id-block check (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: C1. Status: Ready (respecified 2026-11-29 after the rule-11 review). Depends: none. About 40k working tokens: 18 matrix rows, but 9 of them are one-line pointers (same body, no binding, or the Titan).
- Branch `npc-combat-master/NM-C02`, worktree `nm-c02` (both exist at 4ab549d29 with no commit; if the worktree is gone, `ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/NM-C02 nm-c02`), integration branch `npc-combat-master/c1-integration`.
- Commit subject: `docs(re): binding registry for the mechanical combat bodies (NM-C02)`.
- Test type: none (docs). Findings: NF-07, NF-10, NF-11, NF-08. Docs rows: Analysis: `docs/analysis/npc-combat-master/registry/bindings-mechanical.md` and `registry/id-block-check.md` (both new). No row in `docs/reverse-engineering/findings/README.md` (NM-C12 adds them).
- Feeds: NM-C13 (its gate copies your `server-row-possible` rows: sequence names and NVPs), NM-K08 (its gate copies your body-81 edits with NM-C10's), NM-C12 (client-patch register), and every packet in contract C3 (they trust `id-block-check.md`).
- Spec source: this section as it stands on `origin/main` (`git show origin/main:docs/analysis/npc-combat-master/work-packets-c1.md`). The copy in your worktree after the fast-forward is the older text; where they differ, `origin/main` wins.

**Goal.** Deliverable 17.3 (the binding registry) for the Mechanical family, and a re-runnable check that the contract C3 id blocks are free.

**Roster: the 18 Mechanical rows of the completion matrix** (`completion-matrix-world.md` L138-145 and `completion-matrix-debug-area.md` L112-121; the column after the body is `<ability set>: <abilities>`).

| Rows to write in full | Body | Abilities |
|---|---|---|
| 4 Prisoner Retrieval Unit | `MOB_CA_DroneTank` | 2: 221 |
| 69 Malfunctioning Drone (friendly), 1396 hostile drone | `MOB_Goauld_Drone` | 373: 1216 |
| 70 BattleWalker | `MOB_BattleWalker` | 375: 1216, 1186 |
| 77 Straegis Beacon | `MOB_StraegisBeacon` | 386: 3510 |
| 78 Straegis Fighter | `MOB_StraegisFighter` | 385: 221 |
| 81 Ancient Drone | `MOB_AncientDrone` | 374: 1216, 1209 |

Pointer rows (one line each, verdict text as given): 145 and 1564 `same body as 4`; 1565 `same body as 69`; 1566 `same body as 81`; 1567 `same body as 78`; 1568 `same body as 77`; 1569 `same body as 70`; 1563 (`MOB_CA_DroneTank`, no set) `same body as 4, no combat binding`; 1562 (`MOB_AN_Android`, no set) `no combat binding, no template (matrix row 1562)` unless you find a real binding. Titan 79 and 1570: one row per behaviour (attack 3500-3503, hit, death) whose verdict is `see re/titan-restoration.md (NM-D06)`; NM-D06 is the only source for Titan edits, so NM-K02, K03, K04 and K08 never read two documents that disagree. 69 and 1396 share a body and a set: write the body rows once under 69 and give 1396 a `same body and set as 69` row. NM-E05 owns the family audit, not this packet.

**Already settled (cite, do not redo).**

- `docs/reverse-engineering/findings/creature-oneshot-activation.md` (NY-54c): the one-shot cache rule (§ 1.3) and that the Ancient Drone tree has no sequence-list player at all.
- `docs/analysis/npc-combat-master/re/hit-sequence-names.md` (NM-C05, in `c1-integration`): the hit sequence names for 78 and 81.
- PRU: `git show npc-combat-master/d1-integration:docs/analysis/npc-combat-master/worknotes/nm-d03-pru.md` (NM-D03; not in your branch, read it with `git show`), and `docs/reverse-engineering/findings/pru-scavdog-attack-anims.md`.
- Beacon 3510: `git show npc-combat-master/a1-integration:docs/analysis/npc-combat-master/worknotes/nm-a05-effect-lifecycle.md` (NM-A05).
- Ancient Drone death: NM-C10 owns it (`work-packets-c2.md`); write the 81 death row as `see NM-C10` with what you already know.
- Seeds: `db/resources/Events/Seed/creature_v2_events.sql` (NR-27a/b), `event_sets.sql`, `sequences.sql`, `event_sets_sequences.sql`, `sequences_nvp.sql`.

**Files.**

- New `docs/analysis/npc-combat-master/registry/bindings-mechanical.md` (under 450 lines). Sections: 1 Sources; 2 Registry table; 3 Client-patch edits (per-edit form); 4 Missing resources; 5 Open items.
- New `docs/analysis/npc-combat-master/registry/id-block-check.md` (under 150 lines).
- Optional: one fact file under `.claude/agent-memory/game-archaeology-specialist/` and its `MEMORY.md` line.

**Contract C5 (copied from `work-packets.md`).** One table row per (template, attack or reaction). Columns, in order: template, body, attack or reaction, then the ten fields of handoff 10 (1 package and export; 2 skeleton or body type; 3 animation name; 4 AnimTree node; 5 original event or ability; 6 server sequence and parameters; 7 expected timing; 8 actual client playback; 9 missing links; 10 proposed correction), then `verdict` (`server-row-possible`, `client-patch`, `unresolved`) and one evidence class per field as a final `classes` column (ten letters O/L/C/S/R/U in field order: ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED). Only `server-row-possible` rows become seed rows.

**Steps.**

1. Sources in this order: the client packages (O), the legacy data (L), then the seeds (C). Read packages with `python -I tools/upk_parser.py <pkg> --exports N --imports N`, and tagged properties with `PackageReader(path).parse()` then `read_export_properties(pkg.exports[i])` (0-based), as in `docs/reverse-engineering/findings/straegis-titan-assets.md` § Reproduce; Kismet with `python -I tools/kismet_extractor.py <pkg> --graph` (1-based). Build no Rust tool (no lane in this packet). State the index base of every export number.
2. Registry rows for the six full bodies: attack per ability, hit, death. For each `server-row-possible` row, field 6 gives the `sequences` row (`event_id`, `kismet_script_name` as `<package>.<sequence>`) and each `sequences_nvp` (name, value), so NM-C13 can copy them; assign no ids (contract C3 gives NM-C13 1618-1623 and 3128-3133).
3. Field 7 (expected timing): the animation's `SequenceLength` and `NumFrames` from its package export, and the impact-notify offset when the export carries one; otherwise `UNRESOLVED (NM-C08)`. Write no universal delay (D-NM5, D-NM6: no universal-delay rule; timing comes from each animation).
4. Section 3, for every `client-patch` row, the edits in this form, one table row per edit: `| # | package (file name only) | export path (Package.Group.Object) | export index and base | property | array index | value read (or absent) | value wanted | K01 PropertyEdit variant | K packet | evidence class |`. Variants are `Int`, `Float`, `Bool`, `Byte`, `Name`, `Object`, `NameArray`, `CopyFrom` (NM-K01 contract, `work-packets-k1.md`: it replaces or inserts a tagged property on an existing export; `absent` means the edit inserts it). A `CopyFrom` donor must be that body's own shipped export (rule 6). `none fits: <why>` when no variant does. The Ancient Drone tree has no sequence-list player: if 81 needs a node created, write `none fits: needs a new export` (name the node class and the parent it would attach to; invent nothing). The architect rules on that (D-NM27: extend K01 through `crates/upk/src/patcher/object_clone.rs`, or record a limitation). The K packet for 81 is NM-K08; for other bodies, the D-NM10 patch NM-K05.
5. `id-block-check.md`: parse ids, never grep numbers (a grep for `1615` hits coordinates in `cover_nodes.sql`). Every seed row is one line of the shape `INSERT INTO <table> (<columns>) VALUES (<id>, ...);`. Collect, for each ref in (`HEAD`, `origin/main`, and every branch from `git for-each-ref --format='%(refname:short)' 'refs/heads/npc-combat-master/*-integration'`):
   - (a) `event_set_id` from `INSERT INTO event_sets`; (b) `sequence_id` from `INSERT INTO sequences`; (c) `event_set_id` and `sequence_id` from `INSERT INTO event_sets_sequences`; (d) `sequence_id` from `INSERT INTO sequences_nvp` (that table has no event-set column);
   - in every tracked `.sql` under `db/resources/` and `db/sgw/` (`git ls-tree -r --name-only <ref> -- db/resources db/sgw`, read each with `git show <ref>:<path>`, never the working tree);
   - (e) every `sequence_id:` in `crates/resources/src/base/sequence_overrides.rs` on that ref (its line 91 computes ids from 10189 upward: read the loop and record the range).
   - Shape of the command (PowerShell; adjust, then paste the exact text you ran into the doc so NM-C13 can re-run it):
     ```powershell
     $rx = '^INSERT INTO (?:public\.)?(event_sets|sequences|event_sets_sequences|sequences_nvp) \(([^)]*)\) VALUES \((\d+)(?:,\s*(\d+))?'
     foreach ($r in $refs) { foreach ($f in (git ls-tree -r --name-only $r -- db/resources db/sgw | Where-Object { $_ -like '*.sql' })) {
       git show "${r}:$f" | ForEach-Object { if ($_ -match $rx) { [pscustomobject]@{ ref=$r; file=$f; table=$Matches[1]; cols=$Matches[2]; a=[int]$Matches[3]; b=$Matches[4] } } } } }
     ```
   - Event-set ids and sequence ids are separate namespaces: event set 1615 and sequence 1615 do not collide. Compare event sets against 1615-1699 and sequences against 3125-3299 (C3, NM-D18 from 3200 included).
   - Output: one row per C3 block (packet, event sets, sequences) with `free` or `collides: <ref> <file> <id>`, the `git rev-parse` SHA of every ref checked, and the line "NM-C13 re-runs this command at its own start". Template 1397 and spawn 14365 (NM-D11) are not event-set or sequence ids; do not widen the check.
6. If `bindings-mechanical.md` would pass 450 lines, stop at 450, list the unwritten rows under section 5 and return `done`; the architect re-slices. Do not split the packet yourself.

**Test.** None (docs-only). No code, no seed; the id-check command is run, not committed as a script.

**Lane, in order.** None (docs-only). CRLF check (rule 8) on both docs; line counts with `[IO.File]::ReadAllLines('<abs path>').Count` (`Get-Content` and `Select-String` on files are blocked by a hook; use the Read and Grep tools or `git show`).

**Acceptance.**

- C02-1: the registry has every one of the 18 matrix rows: full rows for 4, 69, 70, 77, 78, 81 (attack per ability, hit, death), the pointer rows above, and Titan rows that only point at `re/titan-restoration.md`.
- C02-2: columns in the order of contract C5 (template, body, attack or reaction, the ten fields, `verdict`, `classes`), with ten class letters per row.
- C02-3: every `server-row-possible` row has a sequence row and NVPs complete enough for NM-C13 to copy; every `client-patch` row has its edits in section 3 in the per-edit form, with a K01 variant or `none fits`.
- C02-4: field 7 holds a measured length or `UNRESOLVED (NM-C08)`; no universal delay appears.
- C02-5: `id-block-check.md` names every C3 block as free or colliding, records the exact command, the refs and their SHAs, and says NM-C13 re-runs it; a collision is reported in the return's report under Open items (the architect re-assigns the block).
- C02-6: an input only a live read can settle is a probe line for NM-V03 in section 5 (D-NM25), not a guess; the docs say `TEST ONLY / NOT TESTED LIVE`, are under their line caps and `w/crlf`.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c02`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c02;`. First step: `git merge --ff-only npc-combat-master/c1-integration`; if it is not a fast-forward, return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-v1-1/` and `.claude/agent-memory/game-archaeology-specialist/`. Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only. Never copy, rehost or commit client files, cooked packages or decompiled function bodies; quote only names, package paths, export names, offsets, addresses and short property values.
4. Ghidra: the MCP first; headless only by the recipe in `.claude/agent-memory/` (reference_ghidra_headless); never delete a lock file you did not create. No lab, no x64dbg, no live client: lab use needs the user's yes, and packets never ask.
5. Output is documentation only: no code, no seed. Commit project-memory facts you learn in `.claude/agent-memory/game-archaeology-specialist/` with this change (no IPs, credentials or account names).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c02\.claude\reports\npc-combat-master\NM-C02-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-C02 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-C03 Binding registry: organic creatures (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: C1. Status: BlockedDependency. Depends: NM-C01 merged (step 2 reads its route result).
- Branch `npc-combat-master/c03-registry-organic`, worktree `nm-c03` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/c03-registry-organic nm-c03`), integration branch `npc-combat-master/c1-integration`.
- Commit subject: `docs(re): binding registry for the organic combat creatures (NM-C03)`.
- Test type: none (docs). Findings: NF-07, NF-08, NF-09. Docs rows: Analysis: `docs/analysis/npc-combat-master/registry/bindings-organic.md` (new).

**Goal.** Deliverable 17.3 for the organics: Carnosaur 71, Lenny 73, AMBRat 74, Rhinolion 75, ScavDog 76, Twilla Tree 80, and the Lenny pets and children that share their bodies.

**Files.**

- New `docs/analysis/npc-combat-master/registry/bindings-organic.md` (under 450 lines).

**Steps.**

1. Use the binding-registry format of contract C5 exactly: one row per (template, attack or reaction), the ten fields of handoff 10 plus `verdict` (`server-row-possible`, `client-patch`, `unresolved`) and the evidence class per field.
2. Record per body whether CachedNodeNames exist (NY-54c) and whether NM-C01 finds a server route. Do not repeat NR-05: link it for the absent VFX and audio.

**Test.** None (docs-only).

**Lane, in order.** None (docs-only). CRLF check.

**Acceptance.**

- Every organic attack, hit and death has a row or an UNRESOLVED.
- Twilla upper and lower halves have separate rows (NY-54f).

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c03`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c03;`. First step: `git merge --ff-only npc-combat-master/c1-integration`; if it is not a fast-forward, return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-v1-1/` and `.claude/agent-memory/game-archaeology-specialist/`. Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only. Never copy, rehost or commit client files, cooked packages or decompiled function bodies; quote only names, package paths, export names, offsets, addresses and short property values.
4. Ghidra: the MCP first; headless only by the recipe in `.claude/agent-memory/` (reference_ghidra_headless); never delete a lock file you did not create. No lab, no x64dbg, no live client: lab use needs the user's yes, and packets never ask.
5. Output is documentation only: no code, no seed. Commit project-memory facts you learn in `.claude/agent-memory/game-archaeology-specialist/` with this change (no IPs, credentials or account names).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c03\.claude\reports\npc-combat-master\NM-C03-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-C03 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-C04 Binding registry: humanoids by weapon class (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: C1. Status: Ready. Depends: none.
- Branch `npc-combat-master/c04-registry-humanoid`, worktree `nm-c04` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/c04-registry-humanoid nm-c04`), integration branch `npc-combat-master/c1-integration`.
- Commit subject: `docs(re): binding registry for humanoid combat by weapon class (NM-C04)`.
- Test type: none (docs). Findings: NF-07, NF-11, NF-13. Docs rows: Analysis: `docs/analysis/npc-combat-master/registry/bindings-humanoid.md` (new).

**Goal.** Deliverable 17.3 for humanoids: staff Jaffa (34, 1380, 1381), SMG human (1395), unarmed Bull Jaffa (82), ribbon (211, 210, 1404), NID (24), and the summoned Straegis Fighter pet template 350 (body `MOB_StraegisFighter`; the matrix binds it here) with the other four pet templates the families table binds to this packet.

**Files.**

- New `docs/analysis/npc-combat-master/registry/bindings-humanoid.md` (under 450 lines).

**Steps.**

1. Use the binding-registry format of contract C5 exactly: one row per (template, attack or reaction), the ten fields of handoff 10 plus `verdict` (`server-row-possible`, `client-patch`, `unresolved`) and the evidence class per field.
2. Key by weapon class (staff, SMG, pistol, unarmed, ribbon) and body set (`BS_HumanMale`, Jaffa, Goa'uld). Name the AnimSet that holds the staff melee and the ribbon cast animations.

**Test.** None (docs-only).

**Lane, in order.** None (docs-only). CRLF check.

**Acceptance.**

- Every weapon class has attack, hit and death rows.
- The ribbon rows say whether a cast animation exists for `BS_` bodies (input for NM-D15).

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c04`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c04;`. First step: `git merge --ff-only npc-combat-master/c1-integration`; if it is not a fast-forward, return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-v1-1/` and `.claude/agent-memory/game-archaeology-specialist/`. Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only. Never copy, rehost or commit client files, cooked packages or decompiled function bodies; quote only names, package paths, export names, offsets, addresses and short property values.
4. Ghidra: the MCP first; headless only by the recipe in `.claude/agent-memory/` (reference_ghidra_headless); never delete a lock file you did not create. No lab, no x64dbg, no live client: lab use needs the user's yes, and packets never ask.
5. Output is documentation only: no code, no seed. Commit project-memory facts you learn in `.claude/agent-memory/game-archaeology-specialist/` with this change (no IPs, credentials or account names).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c04\.claude\reports\npc-combat-master\NM-C04-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-C04 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-C05 Hit SequenceNames for bodies 74, 78, 81 (carried NY-53l)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: C1. Status: Reviewed-ship. Depends: none.
- Branch `npc-combat-master/c05-hit-sequence-names`, worktree `nm-c05` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/c05-hit-sequence-names nm-c05`), integration branch `npc-combat-master/c1-integration`.
- Commit subject: `docs(re): hit sequence names for bodies 74, 78 and 81 (NM-C05, NY-53l)`.
- Test type: none (docs). Findings: NF-08. Docs rows: Analysis: `docs/analysis/npc-combat-master/re/hit-sequence-names.md` (new).

**Goal.** Carried NY-53l (ny-53a-ruling F4): find the hit SequenceNames and SequenceListPlayer node names for bodies 74, 78 and 81.

**Files.**

- New `docs/analysis/npc-combat-master/re/hit-sequence-names.md` (under 400 lines).

**Steps.**

1. Read finding F4 in `docs/analysis/npc-combat-v1-2/worknotes/ny-53a-ruling.md` and answer it exactly. This packet's rules replace the original's.

**Test.** None (docs-only).

**Lane, in order.** None (docs-only). CRLF check.

**Acceptance.**

- Each body has its hit SequenceNames and node names, or UNRESOLVED with where you looked.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c05`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c05;`. First step: `git merge --ff-only npc-combat-master/c1-integration`; if it is not a fast-forward, return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-v1-1/` and `.claude/agent-memory/game-archaeology-specialist/`. Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only. Never copy, rehost or commit client files, cooked packages or decompiled function bodies; quote only names, package paths, export names, offsets, addresses and short property values.
4. Ghidra: the MCP first; headless only by the recipe in `.claude/agent-memory/` (reference_ghidra_headless); never delete a lock file you did not create. No lab, no x64dbg, no live client: lab use needs the user's yes, and packets never ask.
5. Output is documentation only: no code, no seed. Commit project-memory facts you learn in `.claude/agent-memory/game-archaeology-specialist/` with this change (no IPs, credentials or account names).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c05\.claude\reports\npc-combat-master\NM-C05-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-C05 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-C06 Sing_Target PlayOneShot 2368 and the player Hit slot (carried NY-53m)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: C1. Status: Reviewed-ship. Depends: none.
- Branch `npc-combat-master/c06-player-hit-slot`, worktree `nm-c06` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/c06-player-hit-slot nm-c06`), integration branch `npc-combat-master/c1-integration`.
- Commit subject: `docs(re): Sing_Target one-shot 2368 and the player Hit slot (NM-C06, NY-53m)`.
- Test type: none (docs). Findings: NF-08. Docs rows: Analysis: `docs/analysis/npc-combat-master/re/player-hit-slot.md` (new).

**Goal.** Carried NY-53m (ny-53a-ruling F5).

**Files.**

- New `docs/analysis/npc-combat-master/re/player-hit-slot.md` (under 300 lines).

**Steps.**

1. Read finding F5 in `docs/analysis/npc-combat-v1-2/worknotes/ny-53a-ruling.md` and answer it exactly. This packet's rules replace the original's.

**Test.** None (docs-only).

**Lane, in order.** None (docs-only). CRLF check.

**Acceptance.**

- F5 answered or UNRESOLVED with where you looked.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c06`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c06;`. First step: `git merge --ff-only npc-combat-master/c1-integration`; if it is not a fast-forward, return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-v1-1/` and `.claude/agent-memory/game-archaeology-specialist/`. Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only. Never copy, rehost or commit client files, cooked packages or decompiled function bodies; quote only names, package paths, export names, offsets, addresses and short property values.
4. Ghidra: the MCP first; headless only by the recipe in `.claude/agent-memory/` (reference_ghidra_headless); never delete a lock file you did not create. No lab, no x64dbg, no live client: lab use needs the user's yes, and packets never ask.
5. Output is documentation only: no code, no seed. Commit project-memory facts you learn in `.claude/agent-memory/game-archaeology-specialist/` with this change (no IPs, credentials or account names).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c06\.claude\reports\npc-combat-master\NM-C06-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-C06 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-C06a Hit-reaction pipeline rows 53 and 272 in 1-based numbering

- `Host: windows`. Agent: game-archaeology-specialist. Wave: C1. Status: BlockedDependency. Depends: NM-C06 merged into `npc-combat-master/c1-integration` (this packet cites its `re/player-hit-slot.md`).
- Branch `npc-combat-master/c06a-hit-pipeline-rows`, worktree `nm-c06a` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/c06a-hit-pipeline-rows nm-c06a`), integration branch `npc-combat-master/c1-integration`.
- Commit subject: `docs(re): correct the Sing_Target rows of the hit-reaction pipeline (NM-C06a)`.
- Test type: none (docs). Findings: NF-08. Docs rows: RE: `docs/reverse-engineering/findings/hit-reaction-pipeline.md` (rows 53 and 272). About 15k working tokens.

**Goal.** The NM-C06 ruling (`worknotes/NM-C06.md`, follow-up NM-C06a): the findings doc calls Kismet object 2368 a `PlayOneShot`, but it is a `SeqCond_CompareObject` (the local-player compare), and its line-53 `Sing_Target` row looks off by one in places (`hitDamage` 4124 where NM-C06 reads `Key Name <- 4125`; `hitSocket` = `Center` on 3338, which NM-C06 reads as the `Name2` variable of 802). Fix both rows from the extractor, not by relabelling.

**Files.**

- `docs/reverse-engineering/findings/hit-reaction-pipeline.md` only (437 lines, CRLF, no gen block): the line-53 `Sing_Target` row and the line-272 sentence. Nothing else in the file.

**Steps.**

1. Read `docs/analysis/npc-combat-master/re/player-hit-slot.md` (NM-C06) for the package and the export numbers it uses.
2. Run `python -I tools/kismet_extractor.py <that package> --graph` (its `extract_kismet_node` output; export indices are 1-based) and re-derive every export number in the line-53 row from that output: each Kismet object, each variable link and its value.
3. Line 53: replace each number that does not match with the extractor's number; a number the output cannot settle becomes `UNRESOLVED (NM-C06a: <where you looked>)`. Add one sentence after the table naming the convention: export numbers are 1-based as `tools/kismet_extractor.py` prints them, and variable-link direction is inferred (as `re/player-hit-slot.md` states).
4. Line 272: replace "`PlayOneShot` 2368" with "`SeqCond_CompareObject` 2368 (the local-player compare)" and cite `docs/analysis/npc-combat-master/re/player-hit-slot.md`.

**Test.** None (docs-only).

**Lane, in order.** None (docs-only). CRLF check; `(Get-Content` is blocked, so count lines with `[IO.File]::ReadAllLines(<abs path>).Count`: still 437 plus at most 2.

**Acceptance.**

- Every number in rows 53 and 272 matches the 1-based extractor output, or is marked UNRESOLVED with where you looked.
- No line of the file outside rows 53 and 272 (and the one convention sentence) changes: `git diff --stat` shows one file.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c06a`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c06a;`. First step: `git merge --ff-only npc-combat-master/c1-integration`; if it is not a fast-forward, return `blocked`.
2. Look before you reverse-engineer: `docs/protocol/*-dispatch-table.md`, `docs/reverse-engineering/findings/`, `docs/analysis/npc-combat-v1-2/worknotes/`, `docs/analysis/npc-combat-v1-1/` and `.claude/agent-memory/game-archaeology-specialist/`. Cite what you reuse.
3. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only. Never copy, rehost or commit client files, cooked packages or decompiled function bodies; quote only names, package paths, export names, offsets, addresses and short property values.
4. Ghidra: the MCP first; headless only by the recipe in `.claude/agent-memory/` (reference_ghidra_headless); never delete a lock file you did not create. No lab, no x64dbg, no live client: lab use needs the user's yes, and packets never ask.
5. Output is documentation only: no code, no seed; edit only the two rows named under **Files**. Commit project-memory facts you learn in `.claude/agent-memory/game-archaeology-specialist/` with this change (no IPs, credentials or account names).
6. No invented assets, names, abilities or behaviour; no borrowing another creature's animation or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c06a\.claude\reports\npc-combat-master\NM-C06a-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-C06a <done|blocked|failed> <commit-sha|-> <report-path>`.
