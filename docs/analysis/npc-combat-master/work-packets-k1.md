# NPC combat master: Waves K1a and K1b: client patch implementation track

> D-NM23 point 1: the approved client changes (D-NM8, D-NM10, D-NM11) become built, versioned patches, not only register rows. Contract (C3, C10, C12) and dispatch rules: [work-packets.md](work-packets.md). Ledger: [README.md](README.md). Wave K2 (Twilla, Ancient Drone, later defects, publishing): [work-packets-k2.md](work-packets-k2.md).

## The K track

- **What a K packet delivers.** One client patch under `data/client-patches/<id>/` with its built zip, its tests and its README section, ready for the owner to sign. A patch is "implemented" when its zip builds and its tests pass; it is "verified" only when NM-V03 or NM-V04 loads it in the lab, and "distributed" only when NM-K10 records the owner's signed manifest entry (contract C12). NM-C12 is the input register; each of its rows names the K packet that builds it.
- **Owners.** Code and patch packets: the agent named per packet. Ids, the stock client and the plan: the orchestrator with Cadacious (below). Lab-load: the orchestrator through NM-V03 or NM-V04. Signing and upload: the owner only (NM-K10).
- **Coordination with Cadacious (dispatch rule 8).** Before the first K patch packet (NM-K02 onwards) is dispatched, the orchestrator walks this plan with Cadacious (AskUserQuestion) and records the answers in `docs/analysis/npc-combat-master/worknotes/k-plan-coordination.md`: the patch ids it assigns (`0NN-nm-<slug>`, from 018 upward; 017 is taken), the absolute path of the stock client tree each packet builds against, the `after` chain, and anything Cadacious changes in this plan. NM-K01 needs none of this.
- **Versions.** The patch id is its version. A patch that ships and then needs a fix takes a new id with `"after"` on the old one; a published patch dir is never edited (append-only).
- **Distribution.** The signed content manifest, per `docs/client/launcher-distribution-setup.md` and the CT-58 precedent: `ops` builds and checks the zip, the orchestrator lab-loads it, the owner signs and uploads. No agent reads the signing key.

## Waves K1a and K1b

K1 is split in two so the client track has no cycle (D1 ruling of the amendment review, recorded in [RESUME.md](RESUME.md) and the wave table of [work-packets.md](work-packets.md)). **Wave K1a** (NM-K01, K06, K05): integration branch `npc-combat-master/k1a-integration`, worktree `nm-k1a-int`; NM-K01 starts once the campaign docs PR merges, K06 and K05 when their dependencies merge; merge order NM-K01, NM-K06, NM-K05; one PR. Wave C3 (NM-C14) and wave K2 wait on K1a, never on K1b. **Wave K1b** (NM-K04, K02, K03): integration branch `npc-combat-master/k1b-integration`, worktree `nm-k1b-int`, cut after wave K1a and wave D3 have merged (NM-K04 needs NM-D13); merge order NM-K04, NM-K02, NM-K03; one PR. D-NM24 approved NM-K02 and K03 (owner 2026-11-29), so K1b ships all three. Each wave joins any wave PR in flight with it (D-NM22).

### NM-K01 upk property writer and `upk_patch set-properties`

- `Host: windows`. Agent: rust-gameserver-dev. Wave: K1a. Status: Ready. Depends: none.
- Branch `npc-combat-master/k01-upk-property-writer`, worktree `nm-k01` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/k01-upk-property-writer nm-k01`), integration branch `npc-combat-master/k1a-integration`.
- Commit subject: `feat(upk): write tagged properties and a set-properties subcommand (NM-K01)`.
- Test type: unit (fixture packages). Findings: NF-07, NF-17, NF-19. Docs rows: Tools: the `//!` usage block of `upk_patch.rs` (the `tools/README.md` row sits inside `<!-- gen:tools-catalog -->`; never hand-edit it).

**Goal.** Every animation patch (NM-K02..K08) changes tagged properties on existing exports: an AnimTree node, `BodyStances`, `CachedNodeNames`, an effect reference. `cimmeria-upk` parses tagged properties (`crates/upk/src/properties.rs`: `parse_tagged_properties`, `parse_tagged_properties_with_end`) but cannot write one. This packet adds the writer and a CLI that applies a JSON edit list, so the patch packets write data, not code.

**Files.**

- New `crates/upk/src/patcher/property_write.rs` (under 450 lines).
- `crates/upk/src/patcher/mod.rs`: one `pub mod property_write;` line next to the other `pub mod` lines.
- `crates/upk/src/bin/upk_patch.rs`: a `set-properties` arm in the subcommand `match` (about line 220) and one usage line (about line 41); at most 60 added lines.
- New `crates/upk/src/patcher/tests/property_write.rs` (under 400 lines) and its `mod property_write;` line in `crates/upk/src/patcher/tests/mod.rs`.

**Contract (code shapes).**

```rust
// property_write.rs
pub enum PropertyEdit {
    Int(i32), Float(f32), Bool(bool),
    Byte { enum_name: String, value: String },
    Name(String),
    Object(i32),                 // package object reference (export > 0, import < 0)
    NameArray(Vec<String>),      // e.g. CachedNodeNames
    CopyFrom { export: i32 },    // raw value bytes of the same-named property on another export
}
pub struct PropertyTarget { pub export: i32, pub name: String, pub array_index: i32 }
/// Replaces the property (name + array_index) on the export, or inserts it
/// before the terminating `None` when it is absent. New names go through
/// `PatchSession::ensure_name_with_flags`; the export is written back with
/// `replace_export_data`. Errors: unknown export, a type that differs from the
/// existing property's type, a CopyFrom donor without the property.
pub fn set_property(session: &mut PatchSession, target: &PropertyTarget, edit: &PropertyEdit) -> anyhow::Result<()>;
```

- CLI: `upk_patch set-properties <in.upk> <out.upk> --edits <edits.json>`. `edits.json` is `[{"export": <path or index>, "name": "...", "array_index": 0, "value": {"Int": 3}}]`; an export given as a path (`Package.Group.Object`) is resolved through the export table. It prints one line per edit and exits non-zero on the first error, writing nothing.

**Steps.**

1. Read `properties.rs` for the tag layout the parser accepts and write the inverse for the listed types only.
2. Write `set_property`, the CLI arm and the JSON reader (serde, already a dependency of the crate; if not, return `blocked`).
3. Write the tests below, then add a `upk-patch set-properties <in> <out> --edits <edits.json>` line to the `//!` usage block at the top of `upk_patch.rs`.

**Test.**

- Unit, with the fixture builders: `replaces_an_int_and_reparses`; `inserts_a_missing_property_before_none`; `name_array_adds_new_names_once`; `copy_from_takes_the_donor_bytes`; `type_mismatch_is_an_error_and_writes_nothing`; `unknown_export_is_an_error`; `audit_names_stays_clean_after_edits` (run `name_audit` on the output). Every test reparses the export with `parse_tagged_properties` and compares values.
- Revert proof: make `set_property` return `Ok(())` without writing; the replace and insert tests fail.

**Lane, in order.** `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p cimmeria-upk`; `... cargo clippy -p cimmeria-upk --all-targets -- -D warnings`; `... cargo nextest run -p cimmeria-upk property_write`.

**Acceptance.**

- K01-1: an edit list that changes an Int, inserts a NameArray and copies a struct property -> the reparsed export shows all three and `audit-names <pkg> --strict` passes.
- K01-2: a type-mismatched edit -> non-zero exit, no output file.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k01`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k01;`. First step: `git merge --ff-only npc-combat-master/k1a-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane (that includes `cargo run`). Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/upk/src/patcher/mod.rs` (510 lines) takes only the line named; `crates/upk/src/patcher/tests/mod.rs` (840) takes only its `mod` line.
4. The patcher stays append-only: an edit replaces one export's data through `PatchSession::replace_export_data` and adds names through `ensure_name_with_flags`; it never rewrites or reorders existing table rows.
5. Tests build their packages with the builders in `crates/upk/src/patcher/tests/fixtures.rs`. No test reads a client file; nothing from the client tree is committed (`C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA` is read-only and never copied).
6. A runtime or patch change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k01\.claude\reports\npc-combat-master\NM-K01-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-K01 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-K06 Target-frame pcall Lua patch (D-NM11)

- `Host: windows`. Agent: packet-coder. Wave: K1a. Status: BlockedDependency. Depends: NM-A08 merged (its pcall proposal); NM-A13 closed by the wave-R1 ruling (no server half; K06 and NM-A20 carry the fix); `worknotes/k-plan-coordination.md` names the id.
- Branch `npc-combat-master/k06-target-frame-pcall`, worktree `nm-k06` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/k06-target-frame-pcall nm-k06`), integration branch `npc-combat-master/k1a-integration`.
- Commit subject: `feat(client-patch): target frame survives a failing portrait call (NM-K06)`.
- Test type: Lua logic UAT (lupa, CI overlay-lua job) + patchset unit. Findings: NF-02. Docs rows: Client: `data/client-patches/README.md` (table row and section).

**Goal.** D-NM11 (approved): the target frame's portrait call is wrapped in `pcall`, so an error there no longer leaves Health and Focus blank (UAT rows of NF-02). The fix follows the 015 pattern: a project-written Lua block appended to the stock target-frame script by a delta.

**Gate.** Spec at gate: the architect copies from `re/target-frame-portrait.md` (NM-A08) the Lua file (stock path, exact case), the function to wrap and the fallback the frame shows on failure into this section before dispatch.

**Files.**

- New `data/client-patches/<id>/patch.json`, `data/client-patches/<id>/TargetFramePcall.lua` (project-written, under 120 lines), `data/client-patches/<id>/test/run.lua` and `test/run_lupa.py` (the 015 pattern), and the built `data/client-patches/<id>.zip`.
- `.github/workflows/test.yml`: one step in the overlay-lua job after the 016 step (about line 437) that runs `python data/client-patches/<id>/test/run_lupa.py`.
- New `crates/patchset/src/target_frame_pcall_tests.rs` and its `#[cfg(test)] mod target_frame_pcall_tests;` line in `crates/patchset/src/lib.rs` (alphabetical, lines 122-143); a `real_client_target_frame_pcall` test marked `#[ignore]`.
- `crates/launcher-core/src/client_changes.rs`: one `builtin_description` arm (arms about lines 395-418); `crates/launcher-core/src/client_setup/stock_case.rs`: a `PATCH_TARGETS` line only if the target file is new there.
- `data/client-patches/README.md`: one table row and one section (starts from, alternatives, rebuilding, logic UAT, "Not yet seen in a client", manifest entry).

**Steps.**

1. Build the patched tree under `target\nm-patch\` from the stock tree in the brief; append the block; build: `pwsh tools/build-lane/lane.ps1 cargo run -p cimmeria-patchset -- build data/client-patches/<id>/patch.json --stock <stock> --patched <patched> --out data/client-patches/<id>.zip --blob-url https://raw.githubusercontent.com/SandboxServers/Cimmeria/<commit>/data/client-patches/<id>.zip` (the commit is filled by NM-K10; use `main` until then and say so in the README section).
2. Try it on a copy: `... cargo run -p cimmeria-patchset -- apply data/client-patches/<id>.zip --install <copy of stock>`.
3. Lua UAT: the wrapped call raises -> Health and Focus still update and the fallback portrait shows; the call succeeds -> behaviour equals stock; the block runs twice -> wraps once.

**Test.** `run_lupa.py` (the three cases above) and the patchset unit test (the zip applies to the stock file's sha256 and refuses another). Revert proof: drop the `pcall` from the block; the raising case fails.

**Lane, in order.** `-p cimmeria-patchset` fmt, clippy, `... cargo nextest run -p cimmeria-patchset target_frame_pcall`; `... cargo nextest run -p cimmeria-launcher-core builtin_catalog_matches_every_patch_spec every_patch_target_is_listed`; `python data/client-patches/<id>/test/run_lupa.py`.

**Acceptance.**

- K06-1: the portrait call raises in the Lua UAT -> Health and Focus still update.
- K06-2: the zip applied to a stock copy -> `apply` reports the one target changed; a second apply is refused or a no-op.
- K06-3: what a stock client without the patch sees is written in the README section (the NF-02 symptom stays).

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k06`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k06;`. First step: `git merge --ff-only npc-combat-master/k1a-integration`; if it is not a fast-forward, return `blocked`.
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
13. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k06\.claude\reports\npc-combat-master\NM-K06-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-K06 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-K04 Titan Heart and base effects patch (D-NM8)

- `Host: windows`. Agent: packet-coder. Wave: K1c (moved out of K1b). Status: Done (#2201; patch `020-nm-titan-heart`, not lab-loaded, not signed, not published). Depends: NM-K01 merged; NM-D06, NM-D13 merged; `worknotes/k-plan-coordination.md` names the id; the NM-K18 gate closed ([D-NM33](README.md#decisions), [work-packets-k18.md § Gate closure](work-packets-k18.md#gate-closure)).
- Branch `npc-combat-master/k04-titan-heart`, worktree `nm-k04` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/k04-titan-heart nm-k04`), integration branch `npc-combat-master/k04-integration` (wave K1c).
- Commit subject: `feat(client-patch): Straegis Titan Heart and base effects (NM-K04)`.
- Test type: patchset unit + real-client `#[ignore]` test. Findings: NF-17. Docs rows: Client: `data/client-patches/README.md`.

**Goal.** D-NM8 (approved) as decided: the Titan Heart presentation and the effects of the Titan's base, from the edits `re/titan-restoration.md` (NM-D06) names. The Titan's body animation is NM-K02 and K03 (D-NM24). Server rows the patch needs, if any, are cut as NM-K04a (ids 1676-1677, 3176-3177, contract C3).

**Re-cut 2026-12-02 (`.claude/reports-scratch/NM-K04-cut-2.md`), merged in #2201.**
- Mini-wave K1c on `npc-combat-master/k04-integration`; merge order T1, T2, T3, K04; one PR. T1 adds `PropertyEdit::Import`, T2 `PropertyEdit::StructArrayElement`, T3 the SGW `BodyComponent` 4-byte header rule (Step 0 had failed on that patcher layout bug; no owner decision).
- The patch is `020-nm-titan-heart` on `MOB_StraegisTitan.upk`: sockets `Heart` on `Bone_Heart` and `Base` on `Origin` (RECONSTRUCTED), three `BodyParticles` entries in `BodyVisuals[0]`. Zip sha256 B144E04F9FC3180E6446B0AA6D09D3C8452E0C6E1B419C3BAB9593F4AE9905AB.
- NM-K04a is not cut; C3 ids 1676-1677 and 3176-3177 stay reserved (3176-3177 is a candidate for the DRAttack carrier at the NM-K02 gate, not 3126). E10 is dropped.
- Not lab-loaded and not signed or published; lab rows L1-L8 (NM-V04, after the user's yes); the owner signs through NM-K10 after the lab-load.

**Gate.** Spec at gate: the architect copies from NM-D06 into this section the package, the exports and the property edits as an `edits.json`, and states whether the Heart needs a server row (then NM-K04a is cut).

**Files.**

- New `data/client-patches/<id>/patch.json`, `data/client-patches/<id>/edits/<package>.json` (one per package, the NM-K01 format) and the built `data/client-patches/<id>.zip`.
- New `crates/patchset/src/titan_heart_tests.rs` and its `mod` line in `crates/patchset/src/lib.rs`; `real_client_titan_heart` marked `#[ignore]` reparses the patched exports and checks each edited value.
- The `builtin_description` arm in `crates/launcher-core/src/client_changes.rs`; a `PATCH_TARGETS` line in `client_setup/stock_case.rs` if the package is new there.
- `data/client-patches/README.md`: table row and section.

**Steps.**

1. Copy each stock package to `target\nm-patch\` and apply its edit list: `pwsh tools/build-lane/lane.ps1 cargo run -p cimmeria-upk --bin upk_patch -- set-properties <stock pkg> <patched pkg> --edits data/client-patches/<id>/edits/<package>.json`.
2. `... upk_patch -- audit-names <patched pkg> --strict` must pass.
3. Build the zip as NM-K06 step 1, try it on a copy as step 2.

**Test.** Patchset unit test (applies to the stock sha256, refuses another); the ignored real-client test. Revert proof: rebuild the patched tree from an empty edit list; the real-client value checks fail; then restore.

**Lane, in order.** `-p cimmeria-upk` and `-p cimmeria-patchset` fmt and clippy; `... cargo nextest run -p cimmeria-patchset titan_heart`; `... cargo nextest run -p cimmeria-patchset real_client_titan_heart --run-ignored only` with `SGW_STOCK_CLIENT` set to the brief's stock tree and `SGW_PATCHED_CLIENT` to the patched tree under `target\nm-patch\` (the variables `crates/patchset/src/tests.rs` already reads); the two launcher-core tests as NM-K06.

**Acceptance.**

- K04-1: every edit NM-D06 lists -> present in the patched export (real-client test).
- K04-2: `audit-names <pkg> --strict` on every patched package -> clean.
- K04-3: the README section names what a stock client sees and how to reverse it (remove the manifest entry; the launcher restores the stock file).

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k04`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k04;`. First step: `git merge --ff-only npc-combat-master/k1b-integration`; if it is not a fast-forward, return `blocked`.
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
13. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k04\.claude\reports\npc-combat-master\NM-K04-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-K04 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-K05 Creature CachedNodeNames and one-shot activation (D-NM10)

- `Host: windows`. Agent: packet-coder. Wave: K1a. Status: BlockedDependency. Depends: NM-K01, NM-C01, NM-C03, NM-C12 merged; `worknotes/k-plan-coordination.md` names the id; the NM-K18 gate closed ([D-NM33](README.md#decisions), [work-packets-k18.md § Gate closure](work-packets-k18.md#gate-closure)).
- Branch `npc-combat-master/k05-creature-cached-nodes`, worktree `nm-k05` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/k05-creature-cached-nodes nm-k05`), integration branch `npc-combat-master/k1a-integration`.
- Commit subject: `feat(client-patch): one-shot nodes for creature bodies 71, 73-76 (NM-K05)`.
- Test type: patchset unit + real-client `#[ignore]` test. Findings: NF-07, NF-08, NF-09. Docs rows: Client: `data/client-patches/README.md`.

**Goal.** D-NM10 (approved): the creature bodies that `re/oneshot-route.md` (NM-C01) marks `client-patch` get the `CachedNodeNames` entries (and the one-shot node activation) their attack, hit and death sequences need, so NM-C14's rows reach a node. Only the bodies NM-C01 marks; a body with a server route stays with NM-C14.

**Gate.** Spec at gate: from NM-C01 and `registry/bindings-organic.md` (NM-C03) the architect copies, per body, the AnimTree export, the node names to add and the activation edit, as one `edits.json` per package.

**Files.**

- As NM-K04, with `creature_cached_nodes_tests.rs` and `real_client_creature_cached_nodes`.

**Steps.**

1. As NM-K04 steps 1-3, one edit list per package.
2. Record per body in the README section: the nodes added and the C14 rows that use them.

**Test.** As NM-K04: the unit test, the ignored real-client test reading each body's `CachedNodeNames` and its one-shot activation values back (acceptance fails if either is missing), and the empty-edit-list revert proof, which must fail on both the names and the activation values.

**Lane, in order.** As NM-K04, with the filters `creature_cached_nodes` and `real_client_creature_cached_nodes`.

**Acceptance.**

- K05-1: for every body NM-C01 marks client-patch -> its added node names are in the patched export.
- K05-2: no body that NM-C01 gives a server route is in the patch.
- K05-3: `audit-names <pkg> --strict` clean; README names the stock-client view and the reversal.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k05`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k05;`. First step: `git merge --ff-only npc-combat-master/k1a-integration`; if it is not a fast-forward, return `blocked`.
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
13. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k05\.claude\reports\npc-combat-master\NM-K05-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-K05 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-K02 Titan AnimTree, BodyStances, idle, movement and attack playback (D-NM24)

- `Host: windows`. Agent: packet-coder. Wave: K1b. Status: BlockedDependency (D-NM24 approved 2026-11-29). Depends: wave K1a merged (NM-K01); NM-D06, NM-C12 merged; `worknotes/k-plan-coordination.md` names the id; the NM-K18 gate closed ([D-NM33](README.md#decisions), [work-packets-k18.md § Gate closure](work-packets-k18.md#gate-closure)).
- Branch `npc-combat-master/k02-titan-animtree`, worktree `nm-k02` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/k02-titan-animtree nm-k02`), integration branch `npc-combat-master/k1b-integration`.
- Commit subject: `feat(client-patch): Straegis Titan animation tree, stances, movement and attacks (NM-K02)`.
- Test type: patchset unit + real-client `#[ignore]` test. Findings: NF-17, NF-07. Docs rows: Client: `data/client-patches/README.md`.

**Goal.** The Titan's body presentation: its AnimTree, `BodyStances`, idle, movement and attack playback, from `re/titan-restoration.md` (NM-D06). D-NM8 covers the Heart (NM-K04); the owner widened it to the whole Titan animation patch on 2026-11-29 (D-NM24), which covers this packet and NM-K03. Server rows that select the attack sequences are cut as NM-K02a (ids 1670-1673, 3170-3173).

**Gate.** D-NM24 is approved (owner 2026-11-29); spec at gate: the architect copies from NM-D06 the AnimTree export, the node edits, the `BodyStances` values and the attack sequences into `edits.json` lists, and decides whether NM-K02a is needed.

**Files.**

- As NM-K04, with `titan_animtree_tests.rs` and `real_client_titan_animtree`.

**Steps.**

1. As NM-K04 steps 1-3.
2. In the README section, list each sequence the patch makes reachable (idle, walk, run, each attack) and the NM-D06 evidence for it.

**Test.** As NM-K04, reading back every edited node and stance. Revert proof: the empty edit list.

**Lane, in order.** As NM-K04, with the filters `titan_animtree` and `real_client_titan_animtree`.

**Acceptance.**

- K02-1: every edit NM-D06 lists for the body -> present in the patched export.
- K02-2: no animation, sequence or asset is added that NM-D06 does not name (no borrowing).
- K02-3: `audit-names <pkg> --strict` clean; README names the stock-client view and the reversal.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k02`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k02;`. First step: `git merge --ff-only npc-combat-master/k1b-integration`; if it is not a fast-forward, return `blocked`.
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
13. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k02\.claude\reports\npc-combat-master\NM-K02-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-K02 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-K03 Titan hit reactions, death and phase presentation (D-NM24)

- `Host: windows`. Agent: packet-coder. Wave: K1b. Status: BlockedDependency (D-NM24 approved 2026-11-29). Depends: NM-K02 merged (this patch starts from its output); NM-D06 merged; the NM-K18 gate closed ([D-NM33](README.md#decisions), [work-packets-k18.md § Gate closure](work-packets-k18.md#gate-closure)).
- Branch `npc-combat-master/k03-titan-hit-death-phases`, worktree `nm-k03` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/k03-titan-hit-death-phases nm-k03`), integration branch `npc-combat-master/k1b-integration`.
- Commit subject: `feat(client-patch): Straegis Titan hit, death and phase presentation (NM-K03)`.
- Test type: patchset unit + real-client `#[ignore]` test. Findings: NF-17, NF-08, NF-09. Docs rows: Client: `data/client-patches/README.md`.

**Goal.** The rest of the Titan body: hit reactions, the death sequence and the phase changes NM-D06 names. Its deltas start from NM-K02's output (`"output_of": "<K02 id>"`, `"after": "<K02 id>"`), so a client without K02 is refused. Server rows for phases or death, if any, are cut as NM-K03a (ids 1674-1675, 3174-3175).

**Gate.** As NM-K02, for the hit, death and phase edits.

**Files.**

- As NM-K04, with `titan_hit_death_tests.rs` and `real_client_titan_hit_death`; `patch.json` sources carry `output_of`.

**Steps.**

1. Start from a tree with K02 applied (`apply` K02's zip to a copy of the stock tree under `target\nm-patch\`), then as NM-K04 steps 1-3 with one change: in step 1 pass the K02-patched package (not the stock one) as `set-properties` input and build the delta from that same source, so K03 extends K02's output.

**Test.** As NM-K04; plus the unit test that the zip refuses a stock (non-K02) file. Revert proof: the empty edit list.

**Lane, in order.** As NM-K04, with the filters `titan_hit_death` and `real_client_titan_hit_death`.

**Acceptance.**

- K03-1: every hit, death and phase edit NM-D06 lists -> present in the patched export.
- K03-2: applied to a stock file -> refused (the `output_of` check).
- K03-3: `audit-names <pkg> --strict` clean; README names the stock-client view and the reversal.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k03`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k03;`. First step: `git merge --ff-only npc-combat-master/k1b-integration`; if it is not a fast-forward, return `blocked`.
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
13. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k03\.claude\reports\npc-combat-master\NM-K03-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-K03 <done|blocked|failed> <commit-sha|-> <report-path>`.
