# NPC combat master: Waves K2 and K3: Twilla, Ancient Drone, later client defects and publishing

> Second half of the client patch track (D-NM23 point 1). The track's rules (owners, ids, versions, the Cadacious coordination note, distribution): [work-packets-k1.md § The K track](work-packets-k1.md#the-k-track). Contract C12 and dispatch rules: [work-packets.md](work-packets.md).

## Wave K2

Integration branch `npc-combat-master/k2-integration`, worktree `nm-k2-int`. Cut after wave K1a has merged (NM-K05; K07 and K08 start from its output); NM-K07 also waits for NM-D12 (wave D2). Merge order: NM-K07, NM-K08. One PR for the wave (D-NM22). Wave K2 waits on no D3 packet, so NM-D17 (D3) may wait on NM-K08 without a cycle.

### NM-K07 Twilla Tree TopPlayback and multipart lifecycle (D-NM10)

- `Host: windows`. Agent: packet-coder. Wave: K2. Status: BlockedDependency. Depends: wave K1a merged (NM-K05); NM-D12, NM-C03 merged; `worknotes/k-plan-coordination.md` names the id; the NM-K18 gate closed ([D-NM33](README.md#decisions), [work-packets-k18.md § Gate closure](work-packets-k18.md#gate-closure)).
- Branch `npc-combat-master/k07-twilla-top-playback`, worktree `nm-k07` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/k07-twilla-top-playback nm-k07`), integration branch `npc-combat-master/k2-integration`.
- Commit subject: `feat(client-patch): Twilla Tree upper half stops with the body and on death (NM-K07)`.
- Test type: patchset unit + real-client `#[ignore]` test. Findings: NF-19. Docs rows: Client: `data/client-patches/README.md`.

**Goal.** The Twilla Tree's upper half keeps turning, also after death (NF-19, four FAIL rows). `worknotes/nm-d12-twilla.md` (NM-D12) names the part of the fix the client owns: the TopPlayback node and the multipart lifecycle (the upper part follows the body's combat, idle and death states). NM-D12 keeps the server rows; this packet builds the client half. If the package is one NM-K05 also edits, the deltas start from K05's output (`output_of`).

**Gate.** Spec at gate: the architect copies from NM-D12 and `registry/bindings-organic.md` the exports, the TopPlayback and part-lifecycle edits as `edits.json`, and whether `output_of` K05 applies.

**Files.**

- New `data/client-patches/<id>/patch.json`, `data/client-patches/<id>/edits/<package>.json` (NM-K01 format) and the built `data/client-patches/<id>.zip`.
- New `crates/patchset/src/twilla_top_playback_tests.rs` and its `#[cfg(test)] mod twilla_top_playback_tests;` line in `crates/patchset/src/lib.rs` (alphabetical); `real_client_twilla_top_playback` marked `#[ignore]`.
- The `builtin_description` arm in `crates/launcher-core/src/client_changes.rs`; a `PATCH_TARGETS` line in `crates/launcher-core/src/client_setup/stock_case.rs` only if the package is new there.
- `data/client-patches/README.md`: one table row and one section (starts from, alternatives, rebuilding, "Not yet seen in a client", manifest entry, what a stock client sees, reversal).

**Steps.**

1. Copy each stock (or K05-output) package to `target\nm-patch\`; apply: `pwsh tools/build-lane/lane.ps1 cargo run -p cimmeria-upk --bin upk_patch -- set-properties <in> <out> --edits data/client-patches/<id>/edits/<package>.json`; then `... upk_patch -- audit-names --strict <out>`.
2. Build: `... cargo run -p cimmeria-patchset -- build data/client-patches/<id>/patch.json --stock <stock> --patched <patched> --out data/client-patches/<id>.zip --blob-url https://raw.githubusercontent.com/SandboxServers/Cimmeria/main/data/client-patches/<id>.zip` (NM-K10 pins the commit). Try it: `... cargo run -p cimmeria-patchset -- apply data/client-patches/<id>.zip --install <copy of stock>`.

**Test.** Unit (the zip applies to the source sha256 and refuses another); the ignored real-client test reads back each edited value (`SGW_STOCK_CLIENT`, `SGW_PATCHED_CLIENT`). Revert proof: rebuild the patched tree from an empty edit list; the value checks fail; restore.

**Lane, in order.** `-p cimmeria-upk` and `-p cimmeria-patchset` fmt, clippy; `... cargo nextest run -p cimmeria-patchset twilla_top_playback`; `... cargo nextest run -p cimmeria-patchset real_client_twilla_top_playback --run-ignored only`; `... cargo nextest run -p cimmeria-launcher-core builtin_catalog_matches_every_patch_spec every_patch_target_is_listed`.

**Acceptance.**

- K07-1: every edit NM-D12 assigns to the client -> present in the patched export.
- K07-2: `audit-names --strict` clean; the zip refuses a file that is neither stock nor its `output_of` source.
- K07-3: the README section says what a stock client sees (the upper half keeps turning) and how to reverse it.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k07`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k07;`. First step: `git merge --ff-only npc-combat-master/k2-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane (that includes `cargo run`). Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. Published patches are append-only: never edit an existing `data/client-patches/<id>/` directory, its zip or its README section; a correction takes a new id.
4. No CME bytes. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` and the stock tree your brief names are read-only. Commit only `patch.json`, the built zip (its recipe and bsdiff deltas), files this project wrote, tests and docs. Never commit or rehost a client file, cooked package, extracted export or decompiled function body, and never download or mirror the client seed. Scratch trees live under `<worktree>\target\nm-patch\` (gitignored).
5. Use exactly the patch id `0NN-nm-<slug>` and the stock tree path your brief gives (the orchestrator assigns ids from 018 upward at dispatch and records them in `docs/analysis/npc-combat-master/worknotes/k-plan-coordination.md`). Without either, return `blocked`.
6. No signing, no manifest edit, no publish, no upload, and never read or use a signing key: that is NM-K10, owner only. No lab, no x64dbg, no live client: lab use needs the user's yes and packets never ask; the lab-load is NM-V03 or NM-V04.
7. No invented assets, names, abilities or behaviour; no borrowing another creature's animation, effect or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
8. A runtime or patch change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
9. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
10. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
11. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
12. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
13. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k07\.claude\reports\npc-combat-master\NM-K07-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-K07 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-K08 Ancient Drone 81 animation activation (D-NM10)

- `Host: windows`. Agent: packet-coder. Wave: K2. Status: BlockedDependency. Depends: wave K1a merged (NM-K05); NM-C02, NM-C10 merged; `worknotes/k-plan-coordination.md` names the id; the NM-K18 gate closed ([D-NM33](README.md#decisions), [work-packets-k18.md § Gate closure](work-packets-k18.md#gate-closure)).
- Branch `npc-combat-master/k08-ancient-drone`, worktree `nm-k08` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/k08-ancient-drone nm-k08`), integration branch `npc-combat-master/k2-integration`.
- Commit subject: `feat(client-patch): Ancient Drone 81 attack, hit and death animations play (NM-K08)`.
- Test type: patchset unit + real-client `#[ignore]` test. Findings: NF-07, NF-09. Docs rows: Client: `data/client-patches/README.md`.

**Goal.** Body 81 (Ancient Drone) plays no attack, hit or death animation. `registry/bindings-mechanical.md` (NM-C02) and `re/death-presentation.md` (NM-C10) name the nodes it lacks. This packet activates them; NM-D17 then adds the server rows that select them.

**Gate.** Spec at gate: the architect copies from NM-C02 and NM-C10 the exports and edits for body 81 as `edits.json`, and whether `output_of` K05 applies.

**Files.**

- As NM-K07, with `ancient_drone_tests.rs` and `real_client_ancient_drone`.

**Steps.**

1. As NM-K07 steps 1-2.

**Test.** As NM-K07. Revert proof: the empty edit list.

**Lane, in order.** As NM-K07, with the filters `ancient_drone` and `real_client_ancient_drone`.

**Acceptance.**

- K08-1: every edit NM-C02 and NM-C10 list for body 81 -> present in the patched export.
- K08-2: `audit-names --strict` clean; the README section names the stock-client view and the reversal.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k08`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k08;`. First step: `git merge --ff-only npc-combat-master/k2-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane (that includes `cargo run`). Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. Published patches are append-only: never edit an existing `data/client-patches/<id>/` directory, its zip or its README section; a correction takes a new id.
4. No CME bytes. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` and the stock tree your brief names are read-only. Commit only `patch.json`, the built zip (its recipe and bsdiff deltas), files this project wrote, tests and docs. Never commit or rehost a client file, cooked package, extracted export or decompiled function body, and never download or mirror the client seed. Scratch trees live under `<worktree>\target\nm-patch\` (gitignored).
5. Use exactly the patch id `0NN-nm-<slug>` and the stock tree path your brief gives (the orchestrator assigns ids from 018 upward at dispatch and records them in `docs/analysis/npc-combat-master/worknotes/k-plan-coordination.md`). Without either, return `blocked`.
6. No signing, no manifest edit, no publish, no upload, and never read or use a signing key: that is NM-K10, owner only. No lab, no x64dbg, no live client: lab use needs the user's yes and packets never ask; the lab-load is NM-V03 or NM-V04.
7. No invented assets, names, abilities or behaviour; no borrowing another creature's animation, effect or sound (handoff 13). A missing resource goes on the missing-resource list with where you looked.
8. A runtime or patch change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
9. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
10. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
11. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
12. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
13. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k08\.claude\reports\npc-combat-master\NM-K08-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-K08 <done|blocked|failed> <commit-sha|-> <report-path>`.

## Wave K3 (rolling)

No integration branch of its own. Each NM-K09 cut is cut at gate and merges into the integration branch of the wave in flight when it is Ready; NM-K10 runs once per patch after that patch's lab-load in NM-V03, NM-V04 or NM-G03. A K09 patch found after V04 has loaded its merged patches gets its lab-load from a later approved lab-load (the user's yes first) or from a qualifying NM-G03 or NM-G04 retest; K10 accepts either. K3 has no start or end of its own: it closes when NM-G07 records every campaign patch as distributed or as a known limitation. This keeps the K track free of a cycle with wave V4 (V4 waits on K2; a K10 record waits on a V4 lab-load).

### NM-K09 Later client defects (reserved, cut per patch)

- `Host: windows`. Agent: at gate (packet-coder for a patch). Wave: K3 (rolling). Status: BlockedDependency. Depends: an NM-C12 row added after this plan, or a client finding from NM-V01..V04 or NM-G03, or a `client only` row of `registry/roster-defects*.md` (NM-E07b..f, contract C13a in [work-packets-e2.md](work-packets-e2.md#contract-c13a-defect-registers-amends-c13)). A cut that edits a `.upk` or `.umap` also waits on the NM-K18 gate ([D-NM33](README.md#decisions)).
- Branch, worktree and commit subject per cut: `npc-combat-master/k09<x>-<slug>`, `nm-k09<x>`; the integration branch is named at gate: the integration branch of the next wave in flight (D-NM22), so a cut never holds a wave open.
- Test type: per cut (as NM-K07). Findings: per cut. Docs rows: Client: `data/client-patches/README.md`.

**Goal.** Client defects found during the campaign (handoff: "additional client defects") get a patch packet each, instead of a register row only. Server rows a cut needs use ids 1678-1679 and 3178-3179 (contract C3); more needs a new block from the architect.

**Gate.** The architect cuts NM-K09a, b, ... with the NM-K07 shape. A cut covered by D-NM8, D-NM10 or D-NM11 (or by D-NM24, approved 2026-11-29) is dispatchable when its inputs merge. A cut outside them is BlockedDecision until the owner approves that patch (new opcodes, wire crypto and client UI beyond those decisions need a maintainer decision). For each `client only` row whose Evidence says Known limitation, whose `Original asset (C15)` is not `absent-verified`, or whose `Alternative binding` is `owed`, the gate spec's first step is the C15 original-asset search and the alternative-binding search (C13a). Record both results in the row before any patch. A row reaches limitations.md only as `absent-verified` + `none-found`, or by owner decision.

**Files.**

- Per cut.

**Steps.**

1. Spec at gate.

**Test.** Per cut.

**Lane, in order.** Per cut.

**Acceptance.**

- K09-1: every client row in NM-C12 -> links a built patch, a K09 cut, or a recorded limitation.

### NM-K10 Publish a campaign patch (owner signs; per patch)

- `Host: windows`. Agent: `ops` (build, hash, manifest draft), then the owner (sign, upload). Wave: K3 (rolling). Status: BlockedDecision (owner signs). Depends: the patch's packet merged and its lab-load in NM-V03, NM-V04 or NM-G03 passed.
- Worktree `nm-k10` from `main` after the wave PR merges; no branch of its own until the record is committed.
- Commit subject: `docs(analysis): publish record for <id> (NM-K10)`.
- Test type: none (release step). Findings: per patch. Docs rows: Analysis: `docs/analysis/npc-combat-master/worknotes/publish-<id>.md` (new, one per patch).

**Goal.** Distribution, the last step between "implemented" and "a player has it". Follows the CT-58 precedent: `ops` rebuilds the zip on the merged commit with the pinned `--blob-url`, checks its SHA-256 against the committed zip, and drafts the manifest entry (`after` chain from `worknotes/k-plan-coordination.md`, `min_launcher` per `docs/client/launcher-distribution-setup.md`). The owner alone signs the manifest and uploads.

**Gate.** Owner action. The orchestrator asks the owner when the record is ready; no agent reads or uses a signing key.

**Files.**

- New `docs/analysis/npc-combat-master/worknotes/publish-<id>.md`: patch id, merged commit, zip SHA-256, the manifest entry, the `after` chain checked against the published manifest (no broken `after` link, per the manifest-swap rule), the lab-load result (NM-V03, V04 or G03 run file and row), and the owner's signing date when it happens.

**Steps.**

1. `ops`: rebuild, hash, draft the entry; write the record.
2. Owner: sign and upload; the orchestrator adds the date.

**Test.** None; the lab-load is the verification.

**Lane, in order.** `pwsh tools/build-lane/lane.ps1 cargo run -p cimmeria-patchset -- build ...` (as the patch packet) for the rebuild only.

**Acceptance.**

- K10-1: the record's SHA-256 equals the committed zip's -> stated in the record.
- K10-2: the manifest entry's `after` link names a patch that is in the published manifest -> checked and stated.
- K10-3: no signing key was read by an agent -> the record names the owner as signer.
