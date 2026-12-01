# NM-A12b gate spec: Straegis Beacon beam end (client patch, OD-10)

> Ledger copy (2026-12-01) of the architect's NM-A12b gate spec; it supersedes [work-packets-gate1.md § NM-A12b](work-packets-gate1.md#nm-a12b-beacon-beam-end-blockeddecision-od-10). Status on `origin/main` a659e5295: `ops` has cut `npc-combat-master/a12b-integration` (worktree `a12b-integration`), `npc-combat-master/a12b1-beacon-patch-recon` (`nm-a12b1`) and `npc-combat-master/a12b3-beacon-beam-guard` (`nm-a12b3`), all at a659e5295 with no packet commit yet. NM-A12b-1 and A12b-3 are Ready; A12b-2 waits on A12b-1 and on BD-1, BD-2 and BD-5 (§ 9); A12b-4 on BD-3 (lab yes); A12b-5 on A12b-4. NM-D08 reads its A12b dependency as "NM-A12b-2 merged". Section 10 lists the ledger edits; this update applied the README, RESUME and work-packets rows; `client-patch-requirements.md` CP-10 is still owed.

Campaign npc-combat-master. Architect gate spec, 2026-12-01. Report only: no ledger file was edited. The orchestrator copies the packet sections into the ledger (`work-packets-a2.md` or a new `work-packets-a12b.md`) and the status rows into `README.md`, `RESUME.md` and `client-patch-requirements.md` (CP-10).

Inputs read: `worknotes/nm-a12a-cleanup-rows.md` and the A12a tests (7acb715ec, #2127); `client-patch-requirements.md` (NM-C12, #2129, origin/main); `docs/engine/upk-patcher-capabilities.md`; `re/upk-real-validation/README.md`, `k18b-scalar-writes.md`, `work-packets-k18.md` § Gate closure; `re/beacon-emitter-end.md` (A23); `re/beacon-circles.md` (A22); `owner-decisions.md`; `work-packets-k1.md` (patch packet shape); `data/client-patches/README.md`, patches 011 and 014; the OD-10 text in the A17 gate specs.

## Labels used here

- **V-arch**: verified by the architect on 2026-12-01 by a read-only parse of the stock file (`python -I tools/upk_parser.py ... --names 0 --exports 0` plus a property-tag dump of the named exports). Nothing was written to the client tree. Evidence class ORIGINAL CLIENT VERIFIED, status Original asset verified.
- **V-doc**: verified in a merged repo document (named), not re-run here.
- **I**: inferred. Evidence class STRONGLY INFERRED or RECONSTRUCTED as marked. Every I claim names the packet that closes it or says it stays open.
- Every runtime result is `TEST ONLY / NOT TESTED LIVE` until A12b-4 runs.

## 1. Ruling: which patch

OD-10 approved a client patch. Its option text (c) said "add a stop node to the 2834 graph" in the shared `KIS-abilities_human.upk`. That mechanism is **not buildable from verified UPK rows, and it is not needed**:

- A stop node needs a trigger. No server message or client event fires in the 2834 graph at Beacon death, player death, Release or AoI leave (A22 § 4, A23 § 7; I, STRONGLY INFERRED). Adding a trigger means a new server-to-client signal, which needs a maintainer decision (no new opcodes without one).
- A timed stop (Delay, then Toggle off) means new Kismet nodes plus link and variable wiring in a graph every human ability shares. Node wiring is the U18 class of work (`no`, not built) or a U7/U11 chain never run on a Kismet graph's links (V-doc, upk-patcher-capabilities.md). Its blast radius is every ability that uses `KIS-SA_Effect_Target`.

**Chosen patch (architect's ruling within OD-10's approval):** give the Beacon's particle system a finite run. Write `EmitterLoops = K` (Int) on each of the eight `ParticleModuleRequired` exports of `Str-StraegisBeacon00` in `Packages\Character\Straegis-VFX.upk`. With finite loops every emitter completes, the system finishes, and the `EmitterSpawnable` that `SeqAct_SpawnEmitter` spawned destroys itself (`bDestroyOnSystemFinish` True on its default object; V-doc, A23). This ends the beam and the circles in all eleven A12a rows, because the end no longer depends on any trigger: it is time since the last 2834 spawn.

- Only one operation class is used: **U2 Int write, insert before `None`**. No names are appended (section 2, F4). No node, no link, no new export.
- The patch touches only the Beacon's own system, not the shared Kismet package.
- This departs from the literal text of OD-10 (c). It is listed as **BD-1** for owner confirmation, and the owner report (A12b-5) states it.
- OD-10 option (a) (a server-only `pfx1LifeSpan` seed) is not reopened here: the owner chose a client patch.

**K = 3** (RECONSTRUCTED, BD-2). Reason: ability 3510's seeded cooldown is 3.0 s (V-doc, `roster/beacon.rs` `live_db_beacon_pulse_resolves`), so one beam lives about one pulse. Each pulse plays set 1509's Ability_End, sequence 2834 (V-doc, same test and `presentation.rs` `live_db_beacon_pulse_sends_sequence_2834`), so a Beacon that keeps pulsing keeps a beam up. Rule for A12b-1: if it records a pulse interval longer than 3.0 s, K = the interval rounded up to a whole second; else K = 3. `EmitterDuration` stays at its default 1.0 s (V-doc, A23: Default__ParticleModuleRequired, Engine.u #9410; the eight modules do not override it, F3 below). The beam is then gone at most K x 1.0 s plus the longest particle lifetime (2.0 s, F7) after the last pulse: about 5 s for K = 3 (I, STRONGLY INFERRED until A12b-4).

## 2. The exact patch (facts)

| # | Fact | Label |
|---|---|---|
| F1 | Package `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC\Packages\Character\Straegis-VFX.upk`: 13,317,884 bytes, sha256 `85e7757208961163d9bfa9e7c9eba7683b50196258c34ab9c580bc44b2e0fd0e`, file version 486, licensee 8, engine 3004, compression 0 (0 chunks), package flags 0x00000001, 855 names, 35,241 exports, 190 imports. | V-arch |
| F2 | `Str-StraegisBeacon00`: ParticleSystem export index 35164 (ref 35165); four ParticleSpriteEmitter, index 34888 to 34891 (refs 34889 to 34892); eight ParticleLODLevel, index 20632 to 20639 (two per emitter); eight ParticleModuleRequired, index 27364 to 27371 (**refs 27365 to 27372**). Each LOD level's `RequiredModule` names exactly one of refs 27365 to 27372. Refs are 1-based (index + 1), the numbering of A22/A23 and of `upk_patch --edits`; `upk_info --properties` takes the 0-based index (k18b: edit export 17, readback 16). | V-arch |
| F3 | None of the eight modules serializes `EmitterLoops`, `EmitterDuration` or `EmitterDelay` (class defaults apply: loops 0 = forever, duration 1.0). Each module's tag list ends in `None` at the end of the export: **no native tail**. Tags present: Material, SpawnRate, RandomImageTime, EmitterEditorColor, ModuleEditorColor, and on some bEnabled or bEditable. Bool values are 4 bytes in this file version. | V-arch |
| F4 | Name table already holds `EmitterLoops` (index 235) and `IntProperty` (index 390), with the same flags as their neighbours (0x0007001000000000). The insert needs no new name. Str-BeaconDeath in the same package already serializes `EmitterLoops` 1 (V-doc, A23), so the tag shape exists in this package. | V-arch (names), V-doc (BeaconDeath) |
| F5 | LOD levels 20636 and 20637 (one emitter, both LODs) carry `bEnabled = 0`: the disabled `widebeam`. Its two modules are written too: in UE3 an emitter with `EmitterLoops == 0` never reports completion, and whether this build skips disabled LODs in that check is not known. | V-arch (bEnabled), I (completion rule, UE3 source pattern) |
| F6 | Two emitters use `ParticleModuleTypeDataBeam2` (MaxBeamCount 1, Speed 0.0). | V-arch |
| F7 | The eight `ParticleModuleLifetime` modules (index 24704 to 24711) use uniform distributions whose raw floats read 1.5 to 2.0 s and 1.0 to 1.0 s. Every particle has a finite life. | I (raw floats, not decoded through the struct; A12b-1 reads them with `upk_info`) |
| F8 | Seeds: `sequences_nvp` sequence 2834 `pfx1 = Straegis-VFX.Str-StraegisBeacon00` is the only seed row naming that system (`db/resources/Events/Seed/sequences_nvp.sql`). 2834 has no `pfx1LifeSpan`. | V-doc (grep of the seed) |
| F9 | `Straegis-VFX.upk` is in no published patch and not in `PATCH_TARGETS` (`crates/launcher-core/src/client_setup/stock_case.rs`). Latest patch dir on main is `017-launcher-sign-in`; `worknotes/k-plan-coordination.md` does not exist on main yet. | V-arch (git ls-tree, git grep on origin/main) |
| F10 | Other client content that places `Str-StraegisBeacon00` (a map, a prefab) would also stop looping after the patch. Not yet scanned. | I, UNRESOLVED until A12b-1 step 6 |

Edit list (`edits/Straegis-VFX.json`, the NM-K01 format), with K = 3:

```json
[
  {"export":27365,"name":"EmitterLoops","array_index":0,"value":{"Int":3}},
  {"export":27366,"name":"EmitterLoops","array_index":0,"value":{"Int":3}},
  {"export":27367,"name":"EmitterLoops","array_index":0,"value":{"Int":3}},
  {"export":27368,"name":"EmitterLoops","array_index":0,"value":{"Int":3}},
  {"export":27369,"name":"EmitterLoops","array_index":0,"value":{"Int":3}},
  {"export":27370,"name":"EmitterLoops","array_index":0,"value":{"Int":3}},
  {"export":27371,"name":"EmitterLoops","array_index":0,"value":{"Int":3}},
  {"export":27372,"name":"EmitterLoops","array_index":0,"value":{"Int":3}}
]
```

## 3. Verified-row analysis

| Row | Use here | Row status (V-doc) | Gap |
|---|---|---|---|
| U2 Int write | eight inserts before `None` | verified on copies (twilla, b-int; verify 7/7; audit-names --strict = stock; k18b) | Every k18b readback names a stock value ("was 132", "was 1.0", "was true"), so each recorded real-copy run **replaced** an existing tag. The insert branch is unit-tested; no real-copy insert is in the k18b record (I). A12b-1 runs it on a Straegis-VFX copy. |
| U14 verify | eight touched exports | verified on copies | Multiple `--touched` refs on one run: A12b-1 reads `upk_patch verify --help` for the form. |
| U16 native tail | none to keep | verified | F3: the eight modules have no tail, so check 4 is the plain case. |
| U17 names | reuse 235, 390 | verified | F4: no append expected; A12b-1 confirms the name count stays 855. |
| U21 output | uncompressed | by design | F1: stock is already uncompressed, so the source likely needs no `upk_normalize` (I; A12b-2 confirms with the build). |
| U22 lab-load | A12b-4 | process | Required before the signed manifest. |

Conclusion: the patch uses only U2 (plus U14, U17 as checks). K18 per-consumer rule: a consumer is clear when every U row it uses is verified on copies (V-doc, work-packets-k18.md § Gate closure). U2 is. Straegis-VFX is a new package family (a particle package, not a creature, rat or map package), so the KV recipe runs once on a copy first: that is A12b-1. **Gate: clear for A12b-1 now; A12b-2 dispatches only if A12b-1 reports verify 7/7, audit-names --strict equal to the stock baseline, and the readback of all eight values.**

## 4. Offline, copy-only validation (A12b-1, then A12b-2)

1. Hash the stock package (F1 value expected). Copy it to `<worktree>\target\nm-patch\a12b\stock\Straegis-VFX.upk`. Never open the CookedPC file for writing.
2. Build the tools through the lane (KV recipe): `pwsh tools/build-lane/lane.ps1 cargo build -p cimmeria-upk --release --bin upk_patch --bin upk_info`.
3. Baselines on the stock copy: `upk_patch audit-names <stock> --strict`; `upk_info <stock> --properties 27364` (and each of the eight indices) to record the stock tags; `upk_info --properties 24704..24711` for the lifetimes (closes F7).
4. `upk_patch set-properties <stock> <out>\a12b.upk --edits <scratch>\Straegis-VFX.json`.
5. `upk_patch verify <stock> <out>\a12b.upk --touched 27365 ... 27372` must report all 7 checks ok; `audit-names <out> --strict` must equal the stock baseline; `upk_info <out> --properties <index>` must show `EmitterLoops = Int(3)` on all eight and every other tag unchanged; name count 855.
6. Reference scan (F10): a read-only scan of every file under `...\Working\SGWGame\` for the ASCII bytes `Str-StraegisBeacon00`, listing each hit, and listing packages with compressed chunks as "not scanned".
7. Hash the CookedPC original again: unchanged.
8. A12b-2 then builds the zip from the same edits, applies it to a second stock copy with `cimmeria-patchset apply`, checks the result hash equals the recipe's, applies again (already current), and runs the ignored real-client test.

## 5. Lab-load, before the signed manifest (A12b-4)

Order is fixed: A12b-2 zip built and reviewed, then A12b-4 lab-load, then A12b-5 owner report, then the PR merges, then signing (NM-K10, owner only). The zip never enters a signed manifest before A12b-4 passes.

- The orchestrator asks the user first (OD-9, per run) and waits until the lab is free. No packet asks.
- The runner holds the lab lease (`lab_lease_acquire`) for the whole run and releases it at the end.
- Game driving is done only by Haiku `lab-driver` subagents, from an exact step list. The runner checks every driver claim against the server log and packet tap (`lab_timeline`) before grading.
- The patch is applied to the lab client's own install, never to the reference tree under `C:\Users\Steve\source\projects\SGW\`.
- Rows are in section 8, A12b-4.

## 6. Owner report before shipping (D-NM29; A12b-5)

D-NM29: client patches are separate, versioned, reversible, and reported to the owner before shipping. The report is `docs/analysis/npc-combat-master/worknotes/nm-a12b-owner-report.md` and carries: what changes (one package, eight exports, one property each, K); the mechanism departure from OD-10 (c) and why (BD-1); K and its RECONSTRUCTED basis (BD-2); the A12b-1 reference scan (what else changes for every player); what a client without the patch sees (beam persists until level teardown, the Known limitation stays); how to reverse it (remove the manifest entry, the launcher restores the stock file); the A12b-4 lab rows with their grades; what was never tested; the delta size and the statement that no client bytes are committed. Signing and upload stay with the owner (OD-6, NM-K10).

## 7. Server-side half

None is needed for the end itself: the client ends the beam by time, and the server already re-sends 2834 on each pulse. The server half is one guard test (A12b-3) that pins the coupling the patch relies on: sequence 2834's `pfx1` names exactly `Straegis-VFX.Str-StraegisBeacon00`, it has no `pfx1LifeSpan`, and no other seeded sequence names that system. If a later seed change points the Beacon at another system, the patch silently stops covering it; this test fails first. 3510 to 1509 to 2834 is already pinned by `live_db_beacon_pulse_resolves` (V-doc).

## 8. Packets

### Wave A12b (5 packets; one PR from an integration branch)

| Packet | Agent | Host | Depends | Size | Status to write |
|---|---|---|---|---|---|
| NM-A12b-1 Recon and dry run on a copy | packet-coder | windows | none | about 30k | Ready |
| NM-A12b-2 Build patch `0NN-nm-beacon-beam-end` | packet-coder | windows | A12b-1 merged into the integration branch with the gate result in section 3; BD-1 and BD-2 answered; patch id (BD-5) | about 40k | BlockedDecision (BD-1, BD-2, BD-5) |
| NM-A12b-3 Seed guard test | packet-coder | windows | none | about 15k | Ready |
| NM-A12b-4 Lab-load | lab-uat runner (Sonnet) with Haiku `lab-driver` | windows | A12b-2 and A12b-3 reviewed (`ship`); BD-3 | n/a (lab run) | BlockedDecision (BD-3) |
| NM-A12b-5 Owner report | packet-coder | windows | A12b-4 graded | about 20k | BlockedDependency |

- Integration branch `npc-combat-master/a12b-integration` from `origin/main`, worktree `a12b-integration` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a12b-integration a12b-integration`).
- Merge order into the integration branch: A12b-1, A12b-3, A12b-2, A12b-5. A12b-1 and A12b-3 run in parallel; A12b-2 starts after A12b-1 is merged and its gate holds.
- The wave review runs over A12b-1, -2 and -3 on the integration branch before A12b-4. One PR ships after A12b-4 passes and A12b-5 is merged into the integration branch. The PR merging does not publish the patch; publishing is NM-K10.
- NM-D08 (Beacon) keeps its dependency, read as A12b-2 merged.

### Rules every packet inlines (they replace CLAUDE.md for the packet)

1. Work only in your worktree `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\<wt>`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\<wt>;`. First step: `git merge --ff-only npc-combat-master/a12b-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`; live-DB tests with `pwsh tools/build-lane/live-db-test.ps1 <filter>`. Never type `cargo` without the lane (that includes `cargo run` and `cargo build`). Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. Another file needed: stop and return `blocked` naming it. Never edit an existing `data/client-patches/<id>/` directory, its zip or its README section.
4. No client bytes. `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only: copy from it, never write, rename or open it for writing. Commit only project-written files, `patch.json`, the edit list, the built zip (recipe and bsdiff delta), tests and docs. Never commit a client file, an extracted export or its bytes. Scratch lives under `<worktree>\target\nm-patch\a12b\` (gitignored).
5. No signing, no manifest edit, no publish, no upload, never read a signing key (NM-K10, owner only). No lab, no x64dbg, no live client (A12b-4 only, after the user's yes).
6. A change needs a test that fails when it is reverted: revert, run the filter, restore, and name the failing test in the report.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject given and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a `docs/**/*.md` file run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; `git ls-files --eol <file>` must show `w/crlf` after `git add`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, the campaign `README.md`, `RESUME.md`, `work-packets*.md`, `client-patch-requirements.md`, `owner-decisions.md`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Every claim carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label; results are `TEST ONLY / NOT TESTED LIVE`.
10. Report to `<worktree>\.claude\reports\npc-combat-master\<packet>-coder.md` (sections: Summary, Changes, Checks run with results, Mutation proof, Open items). Return exactly one line: `<packet> <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-A12b-1 Recon and dry run on a Straegis-VFX copy

- `Host: windows`. Agent: packet-coder. Worktree `nm-a12b1`, branch `npc-combat-master/a12b1-beacon-patch-recon` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a12b1-beacon-patch-recon nm-a12b1`).
- Commit subject: `docs(re): Straegis Beacon beam patch dry run on a copy (NM-A12b-1)`. Test type: none (offline tool run, recorded). Docs rows: none outside the campaign folder.

**Goal.** Prove on a copy that the eight U2 Int inserts of section 2 produce a package that verifies 7/7, audits like stock and reads back `EmitterLoops = 3`; record the lifetimes and the reference scan. This is the KV recipe for a new package family.

**Files.** New `docs/analysis/npc-combat-master/re/beacon-beam-patch.md` (under 150 lines). Nothing else.

**Steps.** Run section 4 steps 1 to 7 exactly, with `<wt>` = `nm-a12b1`. Details:

1. Before and after the whole run: `(Get-FileHash '<CookedPC>\Packages\Character\Straegis-VFX.upk' -Algorithm SHA256).Hash`; both must equal F1's sha256. Different before: return `blocked` (the stock tree is not the one this spec read).
2. Tools: the lane build in section 4 step 2; take the exe paths from the lane summary.
3. Write the section 2 JSON to `target\nm-patch\a12b\json\Straegis-VFX.json`.
4. `verify`: if `--touched` takes one ref per flag, repeat it eight times; follow `upk_patch verify --help`.
5. Readback with `upk_info <file> --properties <index>` for indices 27364 to 27371 (stock and out) and 24704 to 24711 (stock): record tag names and the EmitterLoops value, and the lifetime Min and Max. Do not paste raw bytes.
6. Reference scan, read-only, run with `python -I -c` from the worktree: walk `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame`, open each file `rb`, count occurrences of `b"Str-StraegisBeacon00"`; for each `.upk`/`.umap` also read the 4-byte package flags at the offset the header gives (or reuse `tools/upk_parser.py` output's `Compression` line) and list compressed packages separately as "not scanned". Record the file list (paths only).
7. Pulse interval: from `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/beacon.rs` and the seed, record the 3510 cooldown (3.0). If any merged doc or test states a longer pulse interval, record it and the K rule of section 1; else write "K = 3".

**Acceptance.**

- A12b1-1: verify 7/7 ok with eight touched refs; audit-names --strict output equals the stock baseline; names 855 before and after.
- A12b1-2: readback shows `EmitterLoops = 3` on all eight; every other tag unchanged.
- A12b1-3: the CookedPC hash is unchanged after the run.
- A12b1-4: the doc has a table of commands, exits and verdicts (the k18b layout), the lifetime values, the reference scan, and the K line; each claim labelled.
- Any check failing: commit the doc with the failure recorded and return `blocked` (A12b-2 does not dispatch; the architect rules).

### NM-A12b-2 Build client patch `0NN-nm-beacon-beam-end`

- `Host: windows`. Agent: packet-coder. Worktree `nm-a12b2`, branch `npc-combat-master/a12b2-beacon-beam-patch`.
- Commit subject: `feat(client-patch): Straegis Beacon beam ends after its pulses (NM-A12b-2)`. Test type: patchset unit + real-client `#[ignore]`. Docs rows: Client: `data/client-patches/README.md` (table row and section).
- The brief gives the patch id (`0NN-nm-beacon-beam-end`; ids from 018 upward, recorded in `worknotes/k-plan-coordination.md`) and K (3 unless A12b-1 says otherwise). Without either: `blocked`.

**Files.**

- New `data/client-patches/<id>/patch.json`: one op, `"target": "Working/SGWGame/CookedPC/Packages/Character/Straegis-VFX.upk"`, one source `{"path": <same>}` (no transform; add `"transform": "upk_normalize"` only if `build` refuses the plain source, and say so in the report). Title "Straegis Beacon beam end"; description in plain English: the Beacon's beam and red circles now stop a few seconds after it stops pulsing; changes one effects package.
- New `data/client-patches/<id>/edits/Straegis-VFX.json`: section 2's list with the brief's K.
- New `data/client-patches/<id>.zip` (built, not hand-made).
- New `crates/patchset/src/beacon_beam_end_tests.rs` (under 200 lines) and `#[cfg(test)] mod beacon_beam_end_tests;` in `crates/patchset/src/lib.rs`, first in the alphabetical test-mod list (before `mod debug_area_lineup_ring_tests;`, after `mod alternatives_tests;`).
- `crates/launcher-core/src/client_changes.rs`: one `builtin_description` arm (function at line 313) for the id.
- `crates/launcher-core/src/client_setup/stock_case.rs`: one `PATCH_TARGETS` line with a `// <id>` comment, spelled `Working/SGWGame/CookedPC/Packages/Character/Straegis-VFX.upk`.
- `data/client-patches/README.md`: one table row and one section (starts from stock, the eight exports and the one property, what a client without it sees, how to reverse it, rebuilding, "Not yet seen in a client" until A12b-4, the zip sha256 and size and the result sha256). The file is already 964 lines: add at most 45 lines and list the cap in Open items.

**Steps.**

1. Patched tree: copy the stock package to `target\nm-patch\a12b\stock\Working\SGWGame\CookedPC\Packages\Character\Straegis-VFX.upk`; make `...\patched\` the same path; run `pwsh tools/build-lane/lane.ps1 cargo run -p cimmeria-upk --release --bin upk_patch -- set-properties <stock file> <patched file> --edits data/client-patches/<id>/edits/Straegis-VFX.json`, then `verify` (eight touched refs) and `audit-names --strict` as A12b-1 did.
2. Build: `pwsh tools/build-lane/lane.ps1 cargo run -p cimmeria-patchset -- build data/client-patches/<id>/patch.json --stock <stock tree root> --patched <patched tree root> --out data/client-patches/<id>.zip --blob-url https://raw.githubusercontent.com/SandboxServers/Cimmeria/main/data/client-patches/<id>.zip` (`main` until NM-K10 pins a commit; the README section says so).
3. Try it on a fresh stock copy: `... cargo run -p cimmeria-patchset -- apply data/client-patches/<id>.zip --install <copy root>`: one target rebuilt; a second apply reports it current.
4. Tests in `beacon_beam_end_tests.rs`, reusing `crate::debug_area_rings_tests::{recipe, entry, bsdiff_blocks}`:
   - `committed_beacon_beam_end_starts_from_stock_straegis_vfx`: one op; target as above; one source, `Transform::None` (or `UpkNormalize` if step 2 needed it), `sha256` equal to F1's value, no `output_of`, no alternatives; zip holds 2 entries; `result_sha256` differs from the source.
   - `committed_beacon_beam_end_edits_set_emitter_loops`: parse `edits/Straegis-VFX.json` with `serde_json`; exactly eight entries; exports are exactly 27365 to 27372; each `name == "EmitterLoops"`, `array_index == 0`, value `Int` K with K >= 1.
   - `committed_beacon_beam_end_delta_ships_no_verbatim_package_bytes`: `extra <= 1024` compressed bytes and the delta under 16 KiB (record the measured values; tighten the bounds to about twice the measurement).
   - `the_readme_states_the_committed_beacon_beam_end_zip_and_result_hashes`: the 014 test shape.
   - `real_client_beacon_beam_end`, `#[ignore]`: reads `SGW_STOCK_CLIENT` (a stock install root), copies the package into a tempdir tree at the target path, `crate::apply`, asserts the result sha256 equals the recipe's and a second apply is `already_current`; opens it with `cimmeria_upk::Package::open`, reads each of the eight exports' tags with `cimmeria_upk::properties::parse_tagged_properties_with_end` (or the reader `upk_info --properties` uses) and asserts `EmitterLoops == K`; runs `cimmeria_upk::patcher::name_audit::audit_client_names` over all exports and asserts no unloadable names (the 014 shape).

**Test and revert proof.** Set the edit list to `[]`, rebuild the patched tree, run `real_client_beacon_beam_end` and `committed_beacon_beam_end_edits_set_emitter_loops`: both fail. Restore the list and the committed zip (`git diff --exit-code data/client-patches/<id>.zip`), rerun: pass.

**Lane, in order.**

1. `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p cimmeria-patchset`, then `-p cimmeria-launcher-core`.
2. `pwsh tools/build-lane/lane.ps1 cargo clippy -p cimmeria-patchset --all-targets -- -D warnings`, then `-p cimmeria-launcher-core`.
3. `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-patchset beacon_beam_end`.
4. `$env:SGW_STOCK_CLIENT='<stock tree root from the brief>'; pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-patchset real_client_beacon_beam_end --run-ignored only`.
5. `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-launcher-core builtin_catalog_matches_every_patch_spec every_patch_target_is_listed`.

**Acceptance.** A12b2-1: the five patchset tests pass (the ignored one with `SGW_STOCK_CLIENT`). A12b2-2: verify 7/7 and audit-names --strict clean on the patched package. A12b2-3: the two launcher-core tests pass. A12b2-4: the README section names what a stock client sees and how to reverse it. A12b2-5: no client bytes committed (`git show --stat` lists only the files above).

### NM-A12b-3 Seed guard: the Beacon beam is the patched system

- `Host: windows`. Agent: packet-coder. Worktree `nm-a12b3`, branch `npc-combat-master/a12b3-beacon-beam-guard`.
- Commit subject: `test(cell): pin the Beacon beam to the patched particle system (NM-A12b-3)`. Test type: live-DB guard. Docs rows: none.

**Files.** `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/beacon.rs` (115 lines): one new test after `live_db_beacon_pulse_resolves`. Nothing else.

**Steps.** Add `live_db_beacon_beam_is_the_patched_particle_system`, a `#[tokio::test] async fn` starting `let pool = require_db_or_skip!();`. Use `sqlx::query_scalar` as `roster/straegis.rs:72` does:

1. `SELECT value FROM sequences_nvp WHERE sequence_id = 2834 AND name = 'pfx1'` equals `"Straegis-VFX.Str-StraegisBeacon00"`.
2. `SELECT count(*) FROM sequences_nvp WHERE sequence_id = 2834 AND name ILIKE 'pfx1LifeSpan'` equals 0.
3. `SELECT count(*) FROM sequences_nvp WHERE value = 'Straegis-VFX.Str-StraegisBeacon00'` equals 1.
4. Doc comment: client patch `<id>` (NM-A12b-2) ends this system after K loops; if the seed moves the Beacon to another system, the patch no longer covers it. `TEST ONLY / NOT TESTED LIVE`. Messages pair each id with its name (sequence 2834 "Beacon beam", ability 3510 "Beacon Pulse").

**Test and revert proof.** Temporarily change the 2834 `pfx1` value in `db/resources/Events/Seed/sequences_nvp.sql` to another system name, run the filter (the lane reloads this worktree's database): the test fails. Restore the line; `git diff --exit-code db/resources` must be clean before commit.

**Lane, in order.** `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p cimmeria-cell`; `... cargo clippy -p cimmeria-cell --all-targets -- -D warnings`; `pwsh tools/build-lane/live-db-test.ps1 beacon_` (the A05, A12a and roster Beacon tests must still pass).

**Acceptance.** A12b3-1: the new test passes on the seed and fails on the mutation. A12b3-2: no seed file changed in the commit.

### NM-A12b-4 Lab-load (orchestrator-run; lab-uat skill)

- `Host: windows`. Runner: the lab-uat runner (Sonnet) the orchestrator names; driving only by Haiku `lab-driver` subagents. Status: BlockedDecision BD-3 (the user's yes, OD-9).
- Setup: server built from the integration branch; the patch zip applied with `cimmeria-patchset apply` to the lab client's install (not the reference tree); `lab_lease_acquire`; `lab_ensure_in_world` with a GM character in the Debug Area at the Beacon (template 77). Stand 4 to 6 m off the Beacon; clear dialogs first.
- Evidence: the server log or packet tap time of each 2834 send (`lab_timeline`), and `lab_screenshot` at the times below. Grade the beam and the circles separately. The runner verifies every driver claim against the timeline before grading.

| Row | Step | Pass |
|---|---|---|
| L0 (control, optional, stock client) | kill the Beacon after one pulse | beam still visible 10 s later (the bug reproduces) |
| L1 | log in, enter the Debug Area | client reaches the world; no package load error for Straegis-VFX in the client log; no freeze |
| L2 | let the Beacon pulse 3 times | beam visible 1.5 s after each 2834 send |
| L3 (A12a row 1) | kill the Beacon | beam gone within 6 s of the last 2834 send; circles gone within 6 s |
| L4 (row 2) | player dies to the Beacon | as L3 |
| L5 (row 3) | player walks out of range | as L3 |
| L6 (row 7b) | player dies, then Releases | as L3; no beam on the respawned player |
| L7 (witness) | a second lab client watches L3 | as L3 on the witness |

- Rows 4, 5, 6, 7a, 8, 9 and 10 of A12a are not driven: the end is time-based, independent of the trigger (STRONGLY INFERRED); they stay `Not tested` with that reason.
- Any L1 failure: stop, restore the stock package on the lab client (`apply` reversal or a fresh stock copy), and report; the patch does not ship.
- Output: `worknotes/nm-a12b-lab-load.md` (the orchestrator writes it from the runner's report): rows, grades, timeline excerpts (times only), screenshots by path, `TEST ONLY` lifted only for passed rows.

### NM-A12b-5 Owner report (D-NM29)

- `Host: windows`. Agent: packet-coder. Worktree `nm-a12b5`, branch `npc-combat-master/a12b5-owner-report`. Depends: A12b-4 graded.
- Commit subject: `docs(npc-combat-master): Beacon beam patch owner report (NM-A12b-5)`. Test type: none (docs).
- Files: new `docs/analysis/npc-combat-master/worknotes/nm-a12b-owner-report.md` (under 120 lines, plain English, no packet or wave ids in its first section). Inputs: this spec's sections 1 to 3, the A12b-1 doc, the A12b-2 README section, `worknotes/nm-a12b-lab-load.md`.
- Content: section 6's list, in that order, each line labelled tested or not tested. Ends with the two owner asks: confirm BD-1 and BD-2 if not already answered, and sign and publish (OD-6).
- Acceptance: every section 6 item present; CRLF; links resolve.

## 9. Decisions

| Id | Who | Question | Blocks | Recommendation |
|---|---|---|---|---|
| BD-1 | owner (OD-10 confirm) | Patch the Beacon's own particle system (`EmitterLoops` in Straegis-VFX.upk) instead of OD-10 (c)'s stop node in the shared KIS-abilities_human.upk? | A12b-2 | Yes: buildable from U2 alone, no trigger needed, smaller blast radius. |
| BD-2 | owner (OD-7 item) | K = 3 loops of 1.0 s, RECONSTRUCTED from the 3.0 s cooldown (beam ends about 5 s after the last pulse)? | A12b-2 | Yes; adjust only if A12b-1 records a longer pulse interval. |
| BD-3 | user (OD-9) | Lab use for A12b-4 | A12b-4 | Ask when A12b-2 and -3 have `ship`. |
| BD-4 | owner (OD-6, NM-K10) | Sign and publish the patch | publication | After A12b-5. |
| BD-5 | user (dispatch rule 8, `k-plan-coordination.md`) | Patch id (likely 018, the first free id; 017 is taken), the stock tree path, the manifest `after` chain | A12b-2 | Record in `worknotes/k-plan-coordination.md` before dispatch. |

## 10. Ledger edits owed by the orchestrator (not done here)

- Packet rows A12b-1 to A12b-5 in the README status table; NM-A12b superseded by them; OD-10 recorded as answered (client patch) with BD-1 and BD-2 open.
- `client-patch-requirements.md` CP-10: from BlockedDecision to "patch `<id>` (NM-A12b-2)"; the "judged in a lab row" condition maps to A12b-4.
- After A12b-4: the A12a worknote rows' beam and circle end paths read "client patch `<id>`, time-based, about K + 2 s after the last pulse", with the lab grade per row.
- RESUME.md: wave A12b, worktrees, next action (dispatch A12b-1 and A12b-3; ask BD-1, BD-2, BD-5).
