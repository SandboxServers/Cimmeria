# NPC combat master: wave KV, the patcher on real client copies (NM-K18)

> Lomiada's request of 2026-11-30: before the Titan, Ancient Drone or Twilla client patches (or any other large package modification) are built, check the corrected UPK patcher against real original client packages. Decision: [D-NM33](README.md#decisions). This file holds the gate NM-K18, split into seven packets NM-K18a..g, the wave KV contract and the fix-packet rule. Dispatch rules and contracts C1-C16: [work-packets.md](work-packets.md), [work-packets-r3a.md](work-packets-r3a.md). Patcher reference: [docs/engine/upk-patcher-capabilities.md](../../engine/upk-patcher-capabilities.md). Ledger: [README.md](README.md).

## What the gate proves, and what it does not

- **Proves (offline):** every operation row that claims `yes` or `partial` in the capability table (U1-U17, U23) was run once on a **copy** of a real 2009 client package. For each run, `upk_patch verify` against the untouched copy passes (checks 1-7), `audit-names --strict` adds no finding to the stock baseline, and the edit reads back. Evidence class: the input is ORIGINAL CLIENT VERIFIED (export read); the output is TEST ONLY / NOT TESTED LIVE.
- **Does not prove:** that the client loads a patched package. That is still ladder step 5 (U22, a lab-load after the user's yes), per patch. No packet here uses the lab, edits the client install or writes under `C:\Users\Steve\source\projects\SGW`.
- **Rows not run:** U18 (no), U19-U21 (never) and U22 (process) claim nothing, so they get `n/a`.

## Wave KV

Seven packets. Integration branch `npc-combat-master/kv-integration`, worktree `nm-kv-int`, cut from `origin/main` once **PR #2114 (wave K0 review fixes) has merged**. Until then every KV packet is BlockedDependency. **One PR** from the integration branch (D-NM18).

| Packet | Agent | Rows | Starts after | Writes |
|---|---|---|---|---|
| NM-K18a | packet-coder | U1, U14 (self and round-trip), U17 baseline; index card | #2114 merged | `re/upk-real-validation/k18a-roundtrip.md` |
| NM-K18d | packet-coder | U12 tooling: `upk_patch clone-subtree` (code) | #2114 merged | `crates/upk/` (new file, CLI arm, tests) |
| NM-K18b | packet-coder | U2, U3, U4 (and U16 on a tail-less export) | K18a merged into KV, and K18a records U1 verified on MOB_TwillaTree | `re/upk-real-validation/k18b-scalar-writes.md` |
| NM-K18c | packet-coder | U5, U6, U7, U8, U16 | as K18b | `re/upk-real-validation/k18c-struct-writes.md` |
| NM-K18f | packet-coder | U9, U10 | K18a merged, and K18a records U1 verified on Castle_CellBlock | `re/upk-real-validation/k18f-level.md` |
| NM-K18e | rust-gameserver-dev | U11, U12, U13, U15, U23 | K18a and K18d merged into KV | `re/upk-real-validation/k18e-export-create.md` |
| NM-K18g | packet-coder | the table cells | K18a-f merged into KV | engine doc column; `re/upk-real-validation/README.md` |

- Merge order into `kv-integration`: NM-K18a, K18d, K18b, K18c, K18f, K18e, K18g.
- K18a and K18d dispatch together. K18b, K18c and K18f dispatch together after K18a merges into KV. K18e follows after K18d merges. K18g is last. Each packet's worktree is cut from `kv-integration` once its "starts after" condition holds.
- If K18a records U1 **failed** on a package, the slices that use that package are not dispatched. The orchestrator sends the K18a report to the architect, who writes a ruling. Until that ruling is merged, the slices that use the package stay BlockedDependency. If the KV PR must ship first, it ships the slices that do not use that package; the blocked slices then move to `kvf-integration`, each row recorded `not run: blocked by U1 failure (<pkg>)` and rerun there once U1 is fixed or ruled a Known limitation.
- **Run slices return `done` when every planned run has been executed and recorded, pass or fail.** A failed row is a finding, not a failed packet. The first line of the report's Summary lists each row and its verdict, e.g. `U2 verified; U3 verified; U4 failed (check 5)`.
- Packet loop: one packet-reviewer pass per packet as usual. The reviewer of a run slice checks the record against the contract: hashes, commands, verdict rules and the no-client-bytes rule. It does not rerun the commands. Wave loop: one wave review over `kv-integration` before the PR.

### Fix packets (wave KVF)

A row recorded `failed` is not fixed in its run slice. At the wave boundary the orchestrator sends the failed rows to the architect. The architect writes the ruling `worknotes/waveKV.md` and cuts one fix packet per failing operation, named **`NM-K18-F<op>`** (e.g. `NM-K18-FU7`, `NM-K18-FU15`). Each fix packet carries:

- a synthetic fixture test that fails without the fix (rule 5 below; no client file in tests);
- a rerun of the failing real-copy command from the record, with its new result written into the slice's record file;
- the update of that row's `Real client copy (NM-K18)` cell.

A row recorded `not run` is neither verified nor failed, and the gate does not count it. The architect's ruling in `worknotes/waveKV.md` gives each such row one closure path. (a) **Rerun:** when the reason is a fixture gap (no such property, no Sockets array, no Sequence, every candidate class imported) or an index mismatch, the ruling names another package or export that can carry the run, and the rerun is cut into wave KVF as a `NM-K18-F<op>` packet that writes its own record line. (b) **Unrunnable:** when no stock package can carry the operation, the ruling records the row as a Known limitation (see below), and the cell stays `not run: <reason>`. Until one path is ruled, the row stays open and the gate stays closed.

Fix packets form **wave KVF** (integration branch `npc-combat-master/kvf-integration`, cut from `origin/main` once the KV PR has merged; one PR). The architect may instead rule a row a **Known limitation**: the cell says so, and the consumers (NM-K02, K03, K04, K05, K07, K08) are re-specced around it. Any owner call in that ruling is BlockedDecision.

### Gate closure

**The NM-K18 gate is closed** when the KV PR has merged (NM-K18g included) and every row that claims `yes` or `partial` is either `verified on copies`, re-verified by its merged KVF fix packet, or ruled a Known limitation with its consumers re-specced. The orchestrator records the closure in RESUME.md and in this file. NM-K02, K03, K04, K05, K07 and K08, and every K09 cut that edits a `.upk` or `.umap`, stay BlockedDependency until then.

**Per-consumer refinement (architect ruling, `worknotes/waveKV.md` § Consumer unblocking).** A consumer packet is clear of the NM-K18 gate when the KV PR has merged and every U row its spec-at-gate edit list uses is `verified on copies`, re-verified by its merged KVF packet, or a ruled Known limitation the spec avoids. The architect writing the spec-at-gate lists those rows in the packet. U15 Sockets is a Known limitation: a consumer must not clone a SkeletalMesh or anything outered to one.

**State after NM-K18h (offline, on copies only).** The six KVF fixes are merged into `kvf-integration` (FU14, FU2, FU6, FU10, FU15, FU12). NM-K18h re-ran the three rows that failed first (k18f f-actor, k18f f-seq-leaf, k18e e-branch) with the merged patcher on fresh copies, with the originals hashed before and after: f-actor and f-seq-leaf are `verified on copies`; e-branch fails by design without `--map` and is `verified on copies` as e-leaf then e-branch-map (`--map 21:200`). U2 Byte and U6 are `verified on copies`. Caveat on f-actor: `verify --touched 60` passes only with `--expect` for the cloned component's 16-byte tail. Never tested: any client or lab load of a patched package (U22), rendering or collision of a spliced actor, a SkeletalMesh clone, and Sockets inside a clone. This block is evidence, not the closure: the gate stays open until the KVF PR has merged and the orchestrator records it.

**Closure record (2026-12-01).** The NM-K18 gate is **closed**. The KV PR #2119 (NM-K18a..g, `kv2-integration`) and the KVF PR #2122 (NM-K18-FU2, FU6, FU10, FU12, FU14, FU15 and NM-K18h) are both on `main`. Every row that claims `yes` or `partial` is `verified on copies`, re-verified by its merged KVF packet, or a ruled Known limitation (U15 Sockets: never clone a SkeletalMesh or anything outered to one). NM-K02, K03, K04, K05, K07, K08 and `.upk`/`.umap` K09 cuts leave the gate; each still waits on its other dependencies and lists its U rows at its own spec-at-gate. Caveats kept: f-actor `verify --touched` needs `--expect` for the 16-byte component tail; a client or lab load of a patched package (U22) has never been tested and stays each patch's ladder step 5. Recorded by the architect at the orchestrator's request (ledger update 2026-12-01).

## Wave KV contract

### KV-1 Stock packages and copies

The three originals. They are the user's 2009 client copy (file dates 2009-06-30); the hashes were taken read-only on 2026-11-30 and are not checked against the archive.org release.

| Key | Original (under `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC\`) | Bytes | sha256 | Why |
|---|---|---|---|---|
| `twilla` | `Packages\Character\MOB_TwillaTree.upk` | 2,704,312 | `30b5840eb7307bf86947d5700d16559f31266f1e5da70e4806bcc946e4015ead` | the NM-K07 package; real depends lists; mesh tails |
| `rat` | `Packages\Character\MOB_AMBRat.upk` | 279,652 | `8bb32687abdb9de6aa2c4fca262af32287a2d6af7cf4f26c947f184c08af63ea` | a second, small creature package |
| `cell` | `Maps\Castle_CellBlock\Castle_CellBlock-fffffffd.umap` | 261,870 | `bde1c54509e4c456eaf757356d55afb0650b379f02bfe2013d76ade04bf790db` | a level: Brush 16, PointLight 14, PrefabInstance 7, StaticMeshActor 65, Terrain 25, Trigger 7, WorldInfo 1 (matches `docs/analysis/cellblock-asset-audit/parser-coverage-followup.json`) |

Never use the 2026-dated files in that tree (`Debug*`, `Cimmeria_Lab1*`, `Ihpet_Crater_Light*`, `Castle_CellBlock-fffefffd`, `-fffdfffc`, `-fffeffff` and any `.wall_splice*`, `.recompressed` or `.minimal_with_bulkfix` file). They are earlier patch outputs, not stock files.

Setup, the first shell call of every run slice. `<x>` is the slice letter.

```powershell
$s='C:\Users\Steve\AppData\Local\Temp\nm-k18\k18<x>'; $src='C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC'
New-Item -ItemType Directory -Force "$s\stock","$s\out","$s\bin","$s\log","$s\json" | Out-Null
Copy-Item "$src\Packages\Character\MOB_TwillaTree.upk","$src\Packages\Character\MOB_AMBRat.upk","$src\Maps\Castle_CellBlock\Castle_CellBlock-fffffffd.umap" "$s\stock\"
Get-ChildItem "$s\stock\*" | ForEach-Object { $_.IsReadOnly = $true }
Get-FileHash -Algorithm SHA256 "$s\stock\*" | ForEach-Object { "$($_.Hash.ToLower()) $((Get-Item $_.Path).Length) $(Split-Path $_.Path -Leaf)" }
```

If a hash or size differs from the table, stop and return `blocked` with the reason `stock hash mismatch <file>`. The same `Get-FileHash` line runs again as the last shell call, on `$s\stock\*` and on the three originals, and both results go into the record. The scratch folder is outside the worktree, so no client byte can be staged. Never pass an original path to a tool; tools only see `$s\stock\...` and `$s\out\...`.

### KV-2 Tools

Build once per slice, in the slice worktree, through the lane:

`pwsh tools/build-lane/lane.ps1 cargo build -p cimmeria-upk --release --bin upk_patch --bin upk_info`

Then copy the two executables to `$s\bin`. The lane puts the target dir at `<CIMMERIA_TARGET_ROOT>\<worktree name>` when that user variable is set and the folder exists, else `<worktree>\target`:

```powershell
$wt='<worktree path>'; $n=Split-Path $wt -Leaf; $tr=[Environment]::GetEnvironmentVariable('CIMMERIA_TARGET_ROOT','User')
$dirs=@("$wt\target\release"); if ($tr) { $dirs=@("$tr\$n\release")+$dirs }
$d=$dirs | Where-Object { Test-Path "$_\upk_patch.exe" } | Sort-Object { (Get-Item "$_\upk_patch.exe").LastWriteTime } -Descending | Select-Object -First 1
Copy-Item "$d\upk_patch.exe","$d\upk_info.exe" "$s\bin\" -Force; git -C $wt rev-parse HEAD; Get-FileHash -Algorithm SHA256 "$s\bin\*.exe" | ForEach-Object { "$($_.Hash.ToLower()) $(Split-Path $_.Path -Leaf)" }
```

Record the HEAD and both executable hashes. Never call `cargo` without the lane, and never `cargo run` a tool once per command.

### KV-3 The CLI (as merged by #2114; `clone-subtree` from NM-K18d)

```
upk_patch roundtrip <in> <out>
upk_patch audit-names <package> [--from FIRST_EXPORT_INDEX] [--strict]
upk_patch set-properties <in> <out> --edits <edits.json>
upk_patch clone-objects <target_in> <source> <out> --roots A,B,C            (0-based export indexes)
          [--map SRC:DST,...] [--first-at X,Y,Z | --offset DX,DY,DZ | --anchor SRC:DST] [--strip-lightmaps]
upk_patch verify <stock> <patched> [--touched 12,40] [--expect <expect.json>]   (one line per check; exit 1 at the first failure)
upk_patch create-exports <in> <out> --spec <exports.json> [--edits <edits.json>]
upk_patch clone-subtree <target_in> <source> <out> --root N --outer N [--rename NAME] [--depends-parent N]   (NM-K18d)
upk_info <file> [--classes] [--exports N] [--imports] [--names] [--properties INDEX] [--tail INDEX]   (INDEX 0-based)
```

- Export refs in edits, specs, `--touched`, `--expect`, `--root`, `--outer` and `--depends-parent` are **1-based** (ref = 0-based index + 1; a negative ref is an import). `clone-objects --roots` and `upk_info --properties/--tail` are **0-based**. Every record writes both, as `#i [r]`.
- `--touched` lists **stock** exports that were edited. New exports are checked without being listed, and listing one is a structural error.
- `upk_info --exports 100000` prints one line per export: `[i] (ref r) class path (size b @ 0xOFF) archetype=A outer=O`. `--properties i` prints `name = <value>`, one line per property. An Object prints as a path and a ref, and a struct as `Struct { struct_type: "...", data: [...] }`.
- Edit JSON: `[{"export": <ref>, "name": "...", "array_index": 0, "value": V}]`. V is one of `{"Int":3}`, `{"Float":1.5}`, `{"Bool":true}`, `{"Byte":{"enum_name":"E","value":"N"}}`, `{"Name":"X"}`, `{"Object":R}`, `{"Str":"ascii"}`, `{"NameArray":["A","B"]}`, `{"CopyFrom":{"export":R}}`, `{"ObjectArray":[R..]}`, `{"ObjectArrayAppend":[R..]}`, `{"Struct":{"struct_name":"S","fields":[{"name":"F","array_index":0,"value":V}]}}` (Vector = Float X/Y/Z, raw) or `{"StructArrayAppend":{"struct_name":"S","base":{"export":R,"name":"P","index":0},"elements":[[...field edits...]]}}`.
- Spec JSON entry: `{"name":"N","class":"C","class_package":"Engine","outer":R,"body":{"Properties":[...field edits...]} | {"CloneOf":{"export":R}},"depends_parent":R}`. `"@N"` in a later entry or in the edits stands for the new export's ref.
- `verify` check names: `1 open`, `2 tables`, `3 untouched data`, `4 tails`, `5 refs`, `6 names`, `7 depends`.

### KV-4 Running and reading

- Each run writes its output to `$s\out\<run-id>.<ext>` (`.upk` or `.umap`, the input's extension) and its console text to `$s\log\<run-id>.txt`: `& "$s\bin\upk_patch.exe" <args> *> "$s\log\<run-id>.txt"; "exit $LASTEXITCODE"`. JSON inputs go in `$s\json\<run-id>.json`, written with `[IO.File]::WriteAllText` and an absolute path.
- Read logs and dumps with the Grep tool (a pattern, `output_mode: content`) or the Read tool with a `limit`. Never print a whole dump to the shell, and never `Get-Content` a dump.
- A run is **verified on copies** when all four hold:
  1. the write command exits 0;
  2. `verify $s\stock\<pkg> $s\out\<run-id>.<ext> --touched <edited stock refs>` exits 0 and prints 7 ok lines;
  3. `audit-names $s\out\<run-id>.<ext> --strict` prints the same findings as the stock baseline recorded by NM-K18a, and nothing more;
  4. the readback the packet names holds (usually `upk_info --properties` on the edited export shows the new value).
- A run is **failed** when any of these does not hold. Record the first failing command and its exact error or `FAILED` line. Do not change the arguments and retry, except where the packet names a fallback.
- A run is **not run** only for the reasons the packet lists, e.g. "no such property in this package".

### KV-5 The record file

Each run slice writes one file under `docs/analysis/npc-combat-master/re/upk-real-validation/`, CRLF, under 300 lines. The file has four parts.

1. **Header.** The title and one evidence line: `Input: ORIGINAL CLIENT VERIFIED (export read) on copies of the user's 2009 client files. Output: TEST ONLY / NOT TESTED LIVE; no client loaded any patched file.`
2. **Setup table.** The worktree HEAD, both executable hashes, the scratch folder, the stock hashes before and after the runs, and the originals' hashes after the runs.
3. **Results table.** `| Run | Row | Package | Command (paths as stock/ and out/) | Exit | verify | audit-names --strict | Readback | Verdict |`. The verdict is `verified on copies`, `failed: <check or error>` or `not run: <reason>`.
4. **JSON and failures.** Every JSON input, verbatim in a fenced block. For each failure, the exact failing line, quoted.

**No client bytes, ever.** Names, export refs, classes, sizes, offsets, counts and hashes may be recorded. Do not copy hex, `data: [...]`, `Array([...])`, `Raw` or `Byte([...])` contents, mesh data or any other byte content into the record, the report or a commit.

### KV-6 Cell values for NM-K18g

Each operation row of the capability table gets one cell, `Real client copy (NM-K18)`, built from the records:

- `verified on copies (<keys>; <op>; verify 7/7; audit-names --strict = stock)`
- `failed: <check or error> (<key>, <run-id>); fix NM-K18-F<op>`
- `partial: <what was verified>; not run: <what was not, and why>`
- `not run: <reason>`
- `n/a (<status>)`, for U18-U22

### KV-7 Expected index card (from the RE notes; NM-K18a confirms each line)

`twilla`, from `re/twilla-slot-links.md` and `re/upk-patcher-capability-audit.md`. Each entry is the 0-based index [1-based ref]:

- #38 [39] AnimSet (bottom);
- #39 [40] AnimSet (top);
- #42 [43] `BC_MOB_TwillaTreeBottom` BodyComponent;
- #43 [44] `BC_MOB_TwillaTreeTop` BodyComponent;
- #44 [45] `BS_MOB_TwillaTree` BodySet, with `CachedNodeNames` [PlaybackChooser, Playback], `BodyStances` 1 element, `AnimationTreeName` Str, `RefSkelMesh` [191] and `AimSocket` `Aim`;
- #48 [49] and #49 [50] the physics exports;
- #190 [191] and #191 [192] SkeletalMesh (bottom and top; each carries its whole mesh as a native tail);
- #192 [193] `TopSocket`, #193 [194] `Aim`, #194 [195] `Loot` and #195 [196] `Aim`, all SkeletalMeshSocket.

There are 199 exports. A slice that uses a ref first checks its `upk_info --exports` line against the index card in `k18a-roundtrip.md`. If the class or name differs, it records `not run: index mismatch` for that run.

## NM-K18a Real copies round-trip through the patcher

- `Host: windows`. Agent: packet-coder. Wave: KV. Status: BlockedDependency. Depends: PR #2114 merged; `kv-integration` cut. Added by [D-NM33](README.md#decisions).
- Branch `npc-combat-master/k18a-real-roundtrip`, worktree `nm-k18a` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/k18a-real-roundtrip nm-k18a`), integration branch `npc-combat-master/kv-integration`.
- Commit subject: `docs(npc-combat-master): real client copies round-trip through the patcher (NM-K18a)`.
- Test type: offline real-client-copy run, recorded. This is a docs-only record with no runtime change, so there is no unit test and no revert proof. Findings: NF-07, NF-17, NF-19. Docs rows: campaign folder only.
- Spec: this section plus § Wave KV contract (KV-1..KV-7) above; read both.

**Goal.** The unpatched baseline: parse each stock copy, verify it against itself, round-trip it and verify the result against the stock copy, and record the `audit-names --strict` baseline every later slice compares against. This slice also writes the index card that slices b, c, e and f use.

**Files.** New `docs/analysis/npc-combat-master/re/upk-real-validation/k18a-roundtrip.md`. Nothing else.

**Runs**, for each key `twilla`, `rat` and `cell` (`<p>` is the stock file name):

| Run | Command | Records |
|---|---|---|
| `a-<key>-info` | `upk_info stock\<p> --classes` and `upk_info stock\<p> --exports 100000`, each to its own log | export count, import count, class counts (top 10 by count) |
| `a-<key>-self` | `upk_patch verify stock\<p> stock\<p>` | 7 lines and exit code (U14 self) |
| `a-<key>-rt` | `upk_patch roundtrip stock\<p> out\a-<key>-rt.<ext>` | exit code; output size (U1) |
| `a-<key>-rt-verify` | `upk_patch verify stock\<p> out\a-<key>-rt.<ext>` | 7 lines and exit code (U1 and U14) |
| `a-<key>-audit` | `upk_patch audit-names stock\<p> --strict` and `audit-names out\a-<key>-rt.<ext> --strict` | the stock finding count and each finding's export and property name (this is the U17 baseline); the round-trip must equal it |

**Index card** (section `## Index card` of the record). For `twilla`, write the `--exports` line for every ref in KV-7, plus every export of class `AnimTree` and the count of each `AnimNode*` and `SGWAnim*` class. For `cell`, write the `Level` export, the first three `StaticMeshActor` exports, every `Sequence` export (or `none`) and the export count. For `rat`, write the export count and its `AnimTree` exports. Each entry uses the `#i [r] class path` form. A KV-7 line that does not match goes into `## Index mismatches`; it is a finding, not a stop.

**Acceptance.**

- K18a-1: all 15 runs (5 per package) are in the Results table with exit codes. U1 and U14 each get a verdict per package, and U17 records the baseline.
- K18a-2: the setup hashes match KV-1 before and after, and the originals are unchanged.
- K18a-3: the index card is complete; the record has no byte content (KV-5).
- K18a-4: the report Summary's first line has the form `U1 <verdict per key>; U14 <verdict per key>; U17 baseline <n findings per key>`.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k18a` and in the scratch folder `C:\Users\Steve\AppData\Local\Temp\nm-k18\k18a`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k18a;`. First step: `git merge --ff-only npc-combat-master/kv-integration`; if it is not a fast-forward, return `blocked`.
2. Offline only. Never use the lab or any `cimmeria-lab` or `lab-server` tool. Never start SGW.exe. Never write, rename or delete anything under `C:\Users\Steve\source\projects\SGW`; copy the originals out (KV-1) and run tools on the copies only.
3. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo build -p cimmeria-upk --release --bin upk_patch --bin upk_info`. Read the lane summary; never rerun only to see output. At most 5 reruns, then `blocked`.
4. Edit only the file under **Files**. Do not touch `crates/`, the engine doc or any ledger file.
5. No client bytes in the repo, the record or the report (KV-5). Before committing, `git status --porcelain` must list only the record file.
6. Docs are CRLF: `$p='<absolute path of the record>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`, then `git ls-files --eol <file>` shows `w/crlf` after `git add`. Never touch a `<!-- gen:NAME -->` block.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add the file by explicit path.
8. A failed run is a result. Record it and go on; never patch the code or retry with other arguments. Results are `TEST ONLY / NOT TESTED LIVE`.
9. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k18a\.claude\reports\npc-combat-master\NM-K18a-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof (`n/a: docs-only record`), Open items). Return exactly one line: `NM-K18a <done|blocked|failed> <commit-sha|-> <report-path>`.

## NM-K18d `upk_patch clone-subtree`: a verified subtree clone from the command line

- `Host: windows`. Agent: packet-coder. Wave: KV. Status: BlockedDependency. Depends: PR #2114 merged; `kv-integration` cut. Added by [D-NM33](README.md#decisions).
- Branch `npc-combat-master/k18d-clone-subtree-cli`, worktree `nm-k18d` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/k18d-clone-subtree-cli nm-k18d`), integration branch `npc-combat-master/kv-integration`.
- Commit subject: `feat(upk): upk_patch clone-subtree writes a verified subtree clone (NM-K18d)`.
- Test type: unit (fixture packages). Findings: NF-07, NF-17, NF-19. Docs rows: Tools: the `//!` usage block of `upk_patch.rs` (the `tools/README.md` row sits inside `<!-- gen:tools-catalog -->`; never hand-edit it); Engine: `docs/engine/upk-patcher-capabilities.md` (the CLI paragraph and the Baseline rows only).

**Goal.** U12 (`clone_subtree`, NM-K13) has no command-line entry, so it cannot be run on a real copy, and its caller must pass `Expect.tail_bytes` by hand. Add `clone-subtree`, which clones, wires the parent's depends list, verifies against the input with the right tail lengths, and writes nothing on any failure. It has the same shape as `create-exports`.

**Files.**

- New `crates/upk/src/patcher/subtree_verified.rs` (under 160 lines), and one `pub mod subtree_verified;` line in `crates/upk/src/patcher/mod.rs`.
- `crates/upk/src/bin/upk_patch.rs`: one `clone-subtree` arm in the subcommand `match` and three usage lines in the `//!` block. At most 40 added lines; the file stays under 500.
- New `crates/upk/src/patcher/tests/subtree_verified.rs` (under 250 lines), and its `mod subtree_verified;` line in `crates/upk/src/patcher/tests/mod.rs`.
- `docs/engine/upk-patcher-capabilities.md`: in the CLI paragraph (the line that starts `CLI \`upk_patch\``) add `` `clone-subtree <target_in> <source> <out> --root N --outer N [--rename NAME] [--depends-parent N]` (1-based refs; verified like `create-exports`) ``; add a Baseline row for `subtree_verified.rs`; update the `mod.rs` and `tests/mod.rs` counts and the soft-cap sentence (`(Get-Content <file>).Count` after your edit). Do not edit the U12 row; NM-K18g owns the operation rows.

**Contract.**

```rust
// subtree_verified.rs
pub struct SubtreeRequest<'a> {
    pub root: i32,                 // 1-based ref in `source`
    pub outer: i32,                // 1-based ref in the target
    pub rename: Option<&'a str>,
    pub depends_parent: Option<i32>, // 1-based stock ref in the target; gets the new root in its depends list
}
/// Clones `req.root`'s subtree from `source` into `target_in` and writes `output`.
/// Order: refuse `{output}.partial` equal to `target_in` (the canonicalize rule of
/// `export_create::create_verified`); `PatchSession::open` both; `clone_subtree`;
/// `add_depends(parent, new_root)` when `depends_parent` is set; `finish`; call `report(format!("cloned {n} exports: {first}..{last}"))` once after `clone_subtree` succeeds; write
/// `{output}.partial`; `verify(stock = target_in, patched = partial, touched = [],
/// expect = one Expect { export: new_ref, class: None, tail_bytes: Some(t) } per clone,
/// t = tail_len(source, source_ref)})`; rename to `output` only when the report is ok,
/// else remove the partial and return the report (or the error).
pub fn clone_subtree_verified(target_in: &str, source: &str, output: &str,
    req: &SubtreeRequest, report: impl FnMut(String)) -> Result<(Vec<i32>, VerifyReport)>;
/// The source refs `clone_subtree` will clone, in its order (root first, then depth-first
/// through `object_clone::children_of`, children reversed onto a stack); 1-based.
pub fn subtree_order(source: &PatchSession, root: i32) -> Result<Vec<i32>>;
/// Bytes after the `None` tag that ends the export's property list: `export_data(index).len() - (none_at + 8)`,
/// where `none_at` is the offset `property_write::walk` returns (as `export_create::donor_bytes` computes `end`).
/// Uses `export_index`, `list_start` and `walk`; it skips `donor_bytes`' self-ref and tail refusals.
pub fn tail_len(source: &PatchSession, r: i32) -> Result<u32>;
```

- `depends_parent` must be a stock export of the target (`1..=stock export count`), else `Err("depends parent <p> is not a stock export")` before anything is written. It is **not** added to `touched`: the depends table is checked by check 7, and the parent's data does not change.
- `subtree_order` and `clone_subtree` must agree. If `subtree_order(...).len()` differs from the refs `clone_subtree` returns, the result is `Err("subtree order mismatch")`.
- CLI arm: parse `--root`, `--outer` (required), `--rename` and `--depends-parent` (optional). Print each line `report` gets, then each verify line. Exit 1 on an error or a failed check, as `create-exports` does.

**Test** (`tests/subtree_verified.rs`, built from `tests/fixtures.rs` `Builder` and `write_temp`, as `tests/export_create.rs` builds its clone fixtures):

- `clone_subtree_cli_writes_verified_output`: a parent export, a root under it with one child, and a donor with an 8-byte tail; clone into the same package under the parent with `depends_parent` set. The report is ok with 7 lines, the `report` closure recorded exactly one line, starting `cloned 2 exports: `, the output exists, no `.partial` remains, and the parent's depends list ends with the new root.
- `subtree_order_matches_clone_refs`: the order length equals the clone count, and the first entry is the root.
- `bad_depends_parent_writes_nothing`: `depends_parent` 0 or past the stock count gives an Err, with no output and no partial.
- `output_equal_to_input_is_refused`: `output` set so the partial path equals the input; an Err, and the input is byte-unchanged.
- `tail_len_matches_source_tail`: an export with a 12-byte tail gives 12; one without a tail gives 0.

Revert proof (revert, run the filter, restore; name the failing test): pass `tail_bytes: None` instead of `Some(t)`. `clone_subtree_cli_writes_verified_output` then fails at check 4.

**Lane, in order.** `pwsh tools/build-lane/lane.ps1 cargo fmt -p cimmeria-upk -- --check`; `pwsh tools/build-lane/lane.ps1 cargo clippy -p cimmeria-upk --all-targets -- -D warnings`; `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-upk patcher`.

**Acceptance.** K18d-1: the five tests pass, and the revert proof fails as named. K18d-2: every other `patcher` test passes unchanged. K18d-3: `upk_patch.rs` is under 500 lines and `subtree_verified.rs` is under 160. The usage block and the engine-doc CLI paragraph name the command, and the Baseline counts match.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k18d`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k18d;`. First step: `git merge --ff-only npc-combat-master/kv-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground, with the three commands above. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files under **Files**. `mod.rs` and `tests/mod.rs` are over the soft cap (patcher/mod.rs, 513 lines) and the hard cap (tests/mod.rs, 836 lines, a known breach this packet does not fix); each takes only its one `mod` line. If you need another file, return `blocked` naming it. Do not change `export_create.rs` or `object_clone.rs`. `children_of` is `pub(super)` and already visible from a sibling module.
4. The patcher stays generic: no body, package or export index in `crates/upk/src/`.
5. Tests build packages with `crates/upk/src/patcher/tests/fixtures.rs` (`Builder`, `write_temp`). No test reads a client file; nothing from `C:\Users\Steve\source\projects\SGW` is copied or committed.
6. Docs are CRLF. After editing the engine doc, run `$p='C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k18d\docs\engine\upk-patcher-capabilities.md'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol docs/engine/upk-patcher-capabilities.md` must show `w/crlf`. Never touch a `<!-- gen:NAME -->` block.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. File caps: soft 500 lines, hard 700. Results are `TEST ONLY / NOT TESTED LIVE`; the doc text says the command is unit-tested on synthetic packages.
9. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k18d\.claude\reports\npc-combat-master\NM-K18d-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-K18d <done|blocked|failed> <commit-sha|-> <report-path>`.

## NM-K18b Scalar, name and string writes on a real Twilla copy

- `Host: windows`. Agent: packet-coder. Wave: KV. Status: BlockedDependency. Depends: NM-K18a merged into `kv-integration` with U1 verified on `twilla`.
- Branch `npc-combat-master/k18b-real-scalar-writes`, worktree `nm-k18b` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/k18b-real-scalar-writes nm-k18b`), integration branch `npc-combat-master/kv-integration`.
- Commit subject: `docs(npc-combat-master): scalar and string writes on a real Twilla copy (NM-K18b)`.
- Test type: offline real-client-copy run, recorded (as NM-K18a). Findings: NF-07, NF-17, NF-19. Docs rows: campaign folder only.
- Spec: this section plus § Wave KV contract; read both, and read `re/upk-real-validation/k18a-roundtrip.md` (index card, U17 baseline).

**Goal.** Run U2, U3 and U4 once each on the Twilla copy. Every run starts from `stock\MOB_TwillaTree.upk`, never from another run's output, and has its own `verify` and `audit-names` (KV-4). Touched = the edited ref.

**Files.** New `docs/analysis/npc-combat-master/re/upk-real-validation/k18b-scalar-writes.md`. Nothing else.

**Runs** (all on `twilla`; check each ref against the index card first):

| Run | Row | Edits JSON | Readback (`upk_info --properties <ref-1>`) |
|---|---|---|---|
| `b-name` | U2 Name | `[{"export":195,"name":"BoneName","array_index":0,"value":{"Name":"SOCKET"}}]` | #194 `BoneName` reads `SOCKET` |
| `b-object` | U2 Object | `[{"export":45,"name":"RefSkelMesh","array_index":0,"value":{"Object":192}}]` | #44 `RefSkelMesh` names ref 192 |
| `b-int`, `b-float`, `b-bool` | U2 numeric | see below | the new value |
| `b-byte` | U2 Byte | see below | the new value |
| `b-namearray` | U3 NameArray | `[{"export":45,"name":"CachedNodeNames","array_index":0,"value":{"NameArray":["Playback","PlaybackChooser"]}}]` | #44 `CachedNodeNames` in the new order |
| `b-copyfrom` | U3 CopyFrom | `[{"export":194,"name":"BoneName","array_index":0,"value":{"CopyFrom":{"export":195}}}]` | #193 `BoneName` equals #194's and differs from the stock value in the stock dump. If stock #193 and #194 have the same BoneName, try source ref 193 (#192 TopSocket) once; if it is equal too, record `partial: value unchanged, write path only` |
| `b-str` | U4 Str | `[{"export":45,"name":"AnimationTreeName","array_index":0,"value":{"Str":"<current value>_K18"}}]`, the current value read from the #44 dump | #44 `AnimationTreeName` ends `_K18` |

- **Numeric targets.** Dump `--properties` for every `twilla` export whose class starts `AnimNode` or `SGWAnim` (from the index card), and for #44, #48 and #49, into one file under `$s\log`. For each of `= Int(`, `= Float(` and `= Bool(`, take the first top-level line in that dump order. Write Int as the value + 1, Float as the value + 1.5, and Bool negated. If a type has no line, the run is `not run: no top-level <type> property in twilla`, and you repeat the search on `rat` (its `AnimNode*` exports) before giving up.
- **Byte.** Only if a dumped line or `inspect_export` shows the enum name of a top-level byte property. Otherwise the run is `not run: enum name not readable`. Do not guess an enum name.
- **U16 note.** #44 has no native tail, so these runs only show that check 4 holds on an export without a tail. Record that in the U16 line; NM-K18c covers a tail.

**Acceptance.**

- K18b-1: every run in the table is recorded with a verdict.
- K18b-2: hashes hold (KV-1), and there are no client bytes (KV-5).
- K18b-3: the Summary's first line is `U2 <verdict per value type>; U3 <...>; U4 <...>`.

**Rules (inlined; they replace CLAUDE.md for this packet).** Rules 1-9 of NM-K18a, word for word, with every `nm-k18a`, `k18a` and `NM-K18a` replaced by `nm-k18b`, `k18b` and `NM-K18b`. The record file is the one under **Files**. Rule 3's build command is unchanged. Rule 1's `Set-Location` path is `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k18b`. The report goes to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k18b\.claude\reports\npc-combat-master\NM-K18b-coder.md`.

## NM-K18c Array, struct and tail writes on real copies

- `Host: windows`. Agent: packet-coder. Wave: KV. Status: BlockedDependency. Depends: NM-K18a merged into `kv-integration` with U1 verified on `twilla` (and on `cell` for run `c-struct`).
- Branch `npc-combat-master/k18c-real-struct-writes`, worktree `nm-k18c` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/k18c-real-struct-writes nm-k18c`), integration branch `npc-combat-master/kv-integration`.
- Commit subject: `docs(npc-combat-master): array, struct and tail writes on real copies (NM-K18c)`.
- Test type: offline real-client-copy run, recorded (as NM-K18a). Findings: NF-07, NF-17, NF-19. Docs rows: campaign folder only.
- Spec: this section plus § Wave KV contract; read both, and `re/upk-real-validation/k18a-roundtrip.md`.

**Goal.** Run U5, U6, U7, U8 and U16 once each. Each run starts from the stock copy and has its own `verify` and `audit-names` (KV-4).

**Files.** New `docs/analysis/npc-combat-master/re/upk-real-validation/k18c-struct-writes.md`. Nothing else.

**Runs:**

| Run | Row | Package | Edits JSON | Readback |
|---|---|---|---|---|
| `c-sockets` | U5 and U16 | `twilla` | `[{"export":192,"name":"Sockets","array_index":0,"value":{"ObjectArrayAppend":[R]}}]`, R the first of 196, 193, 194, 195 **not** already in #191's `Sockets` | #191 `Sockets` holds the old refs then R; `verify` check 4 holds on the mesh tail |
| `c-stances` | U7 | `twilla` | `[{"export":45,"name":"BodyStances","array_index":0,"value":{"StructArrayAppend":{"struct_name":"BodyStance","base":{"export":45,"name":"BodyStances","index":0},"elements":[[]]}}}]` | #44 `BodyStances` array is longer by one element (size from the dump) |
| `c-vector` | U8 | `twilla` | `[{"export":193,"name":"RelativeLocation","array_index":0,"value":{"Struct":{"struct_name":"Vector","fields":[{"name":"X","array_index":0,"value":{"Float":0.0}},{"name":"Y","array_index":0,"value":{"Float":0.0}},{"name":"Z","array_index":0,"value":{"Float":-200.0}}]}}}]` | #192 `RelativeLocation` reads z -200 |
| `c-struct` | U6 | `cell` | `[{"export":R,"name":"LightingChannels","array_index":0,"value":{"Struct":{"struct_name":"<struct_type>","fields":[{"name":"bInitialized","array_index":0,"value":{"Bool":true}},{"name":"Dynamic","array_index":0,"value":{"Bool":true}}]}}}]` | the property is still a `Struct` of the same `struct_type`, with `bInitialized` and `Dynamic` both reading `true`; `verify` ok |

- `c-sockets`: if #191 has no `Sockets` property, try #190 (ref 191) and record which one you used. If neither has one, the run is `not run: no Sockets array`. A refusal by the writer is `failed`.
- `c-stances`: if the writer refuses `struct_name` `BodyStance`, read the `struct_type` the #44 dump gives for `BodyStances` elements and run once more with that name. Record both attempts. No other retries.
- `c-struct`: loop `upk_info --properties i` over every `cell` export into one log file, with a marker line `### i` before each. Take the first export whose dump has a line starting `LightingChannels = Struct` and whose `struct_type` is not one of the 12 atomic structs (Vector, Rotator, Color, LinearColor, Guid, Box, Plane, Matrix, Quat, Vector2D, IntPoint, TwoVectors). R = that index + 1. If there is none, take the first top-level non-atomic `Struct` line in the `cell` dump, then in `twilla`. Without known field names that run is `not run: field names not readable`. Do not guess field names.

**Acceptance.**

- K18c-1: the four runs are recorded with verdicts, and each fallback used is named.
- K18c-2: hashes hold, and there are no client bytes.
- K18c-3: the Summary's first line is `U5 ...; U6 ...; U7 ...; U8 ...; U16 ...`.

**Rules (inlined; they replace CLAUDE.md for this packet).** Rules 1-9 of NM-K18a, word for word, with every `nm-k18a`, `k18a` and `NM-K18a` replaced by `nm-k18c`, `k18c` and `NM-K18c`. Rule 1's `Set-Location` path is `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k18c`. The report goes to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k18c\.claude\reports\npc-combat-master\NM-K18c-coder.md`.

## NM-K18f Actor clone and host splice on a real level copy

- `Host: windows`. Agent: packet-coder. Wave: KV. Status: BlockedDependency. Depends: NM-K18a merged into `kv-integration` with U1 verified on `cell`.
- Branch `npc-combat-master/k18f-real-level-clone`, worktree `nm-k18f` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/k18f-real-level-clone nm-k18f`), integration branch `npc-combat-master/kv-integration`.
- Commit subject: `docs(npc-combat-master): actor clone and host splice on a real CellBlock copy (NM-K18f)`.
- Test type: offline real-client-copy run, recorded (as NM-K18a). Findings: NF-22. Docs rows: campaign folder only.
- Spec: this section plus § Wave KV contract; read both, and `re/upk-real-validation/k18a-roundtrip.md`.

**Goal.** U9 and U10 are the rows that client patches 010, 011 and 014 already used, but `verify` (U14) did not exist when those patches were made. Run one actor clone and, if the level has a Kismet sequence, one sequence-object clone, and verify each against the stock level.

**Files.** New `docs/analysis/npc-combat-master/re/upk-real-validation/k18f-level.md`. Nothing else.

**Runs** (`cell`; target and source are both `stock\Castle_CellBlock-fffffffd.umap`):

| Run | Row | Command | Touched for `verify` |
|---|---|---|---|
| `f-actor` | U9 and U10 (Actors) | `clone-objects stock\<p> stock\<p> out\f-actor.umap --roots <first StaticMeshActor index> --offset 100,0,0` | the `Level` ref |
| `f-seq` | U10 (SequenceObjects) | `clone-objects stock\<p> stock\<p> out\f-seq.umap --roots <first SequenceObject index under the first Sequence>` | the parent `Sequence` ref |

- The new refs are `stock count + 1 .. output count` (`upk_info --exports` on both). Record them and their classes.
- Readback: `f-actor`: the `Level` export's dump shows one more `Actors` entry, and the new actor's `Location` is the source's plus 100 on x. `f-seq`: the parent's `SequenceObjects` holds the new ref.
- Fallbacks, each at most once and recorded: if `clone-objects` refuses on lightmaps, rerun with `--strip-lightmaps`. If `verify` fails only at check 4 for a new export, read its tail length with `upk_info out\... --tail <i>`, write `--expect` `[{"export":<ref>,"tail_bytes":<n>}]` and rerun `verify` (at most 3 reruns in total). Record the result with the expect file as `verified with expect` and the first result as found. A check-4 failure that needs an expect is a U14 usability finding for the architect, not a U9 failure.
- If the index card lists no `Sequence`, `f-seq` is `not run: no Kismet sequence in this level`, and U10 is covered by Actors only.
- `clone-objects` runs its own audit of new objects. Record its result next to `audit-names --strict`.

**Acceptance.**

- K18f-1: both runs are recorded with verdicts, new refs and fallbacks.
- K18f-2: hashes hold, and there are no client bytes.
- K18f-3: the Summary's first line is `U9 ...; U10 ...`.

**Rules (inlined; they replace CLAUDE.md for this packet).** Rules 1-9 of NM-K18a, word for word, with every `nm-k18a`, `k18a` and `NM-K18a` replaced by `nm-k18f`, `k18f` and `NM-K18f`. Rule 1's `Set-Location` path is `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k18f`. The report goes to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k18f\.claude\reports\npc-combat-master\NM-K18f-coder.md`.

## NM-K18e Export creation and subtree clone on a real Twilla copy

- `Host: windows`. Agent: rust-gameserver-dev (Sonnet: chained runs and node choice, though no code). Wave: KV. Status: BlockedDependency. Depends: NM-K18a and NM-K18d merged into `kv-integration`, with U1 verified on `twilla`.
- Branch `npc-combat-master/k18e-real-export-create`, worktree `nm-k18e` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/k18e-real-export-create nm-k18e`), integration branch `npc-combat-master/kv-integration`.
- Commit subject: `docs(npc-combat-master): export creation and subtree clone on a real Twilla copy (NM-K18e)`.
- Test type: offline real-client-copy run, recorded (as NM-K18a). Findings: NF-07, NF-17, NF-19. Docs rows: campaign folder only.
- Spec: this section plus § Wave KV contract; read both, and `re/upk-real-validation/k18a-roundtrip.md`.

**Goal.** This slice runs the operations the Titan, Drone and Twilla patches depend on most, on the package NM-K07 will patch. The runs are new exports in a package with real depends lists (U11, U13, U23), a subtree clone inside an AnimTree (U12), and its object refs (U15).

**Files.** New `docs/analysis/npc-combat-master/re/upk-real-validation/k18e-export-create.md`. Nothing else.

If the standalone verify fails only at check 4 on a new export, read its tail length with `upk_info <out> --tail <i>`, write `--expect` `[{"export":<ref>,"tail_bytes":<n>}]` for each such new export, rerun verify (at most 3 reruns), and record `verified with expect` beside the first result; that case is a verify-usability finding for the architect, not a U11 or U12 failure, as in K18f.

**Runs** (`twilla`; `create-exports` and `clone-subtree` verify on their own, so record their printed verify lines, and also run a standalone `verify` and `audit-names --strict` on each final output):

| Run | Row | Input | Spec / command | Readback |
|---|---|---|---|---|
| `e-socket` | U11 Properties, U23 | stock | spec `[{"name":"K18Socket","class":"SkeletalMeshSocket","class_package":"Engine","outer":192,"body":{"Properties":[{"name":"SocketName","array_index":0,"value":{"Name":"K18Socket"}},{"name":"BoneName","array_index":0,"value":{"Name":"SOCKET"}}]},"depends_parent":192}]`; edits `[{"export":192,"name":"Sockets","array_index":0,"value":{"ObjectArrayAppend":["@K18Socket"]}}]` | the new export's line in `--exports`, outer 192; #191 `Sockets` ends with its ref; check 7 line |
| `e-clone-of` | U11 CloneOf | stock | spec `[{"name":"K18SocketClone","class":"SkeletalMeshSocket","class_package":"Engine","outer":192,"body":{"CloneOf":{"export":196}},"depends_parent":192}]` | the new export's properties equal #195's (names and values only) |
| `e-new-class` | U13 | stock | spec with one entry: class = the first of `AnimNodeBlendPerBone`, `AnimNodeMirror`, `AnimNodeBlend`, `AnimNodeAdditiveBlending` that is **not** in `upk_info --imports`; `class_package` `Engine`, `outer` = the bottom AnimTree ref, `body` `{"Properties":[]}`, `depends_parent` = the AnimTree ref | the import table grows by the class (and, if needed, its package); the export's class is that import |
| `e-leaf` | U12 | stock | `clone-subtree stock\<p> stock\<p> out\e-leaf.upk --root <first AnimNodeSequence ref under the bottom AnimTree> --outer <bottom AnimTree ref> --rename K18Seq --depends-parent <bottom AnimTree ref>` | the `cloned <n>` line; the new export's class and outer |
| `e-wire` | U7 on `Children`, after U12 | `out\e-leaf.upk` | edits `[{"export":P,"name":"Children","array_index":0,"value":{"StructArrayAppend":{"struct_name":"AnimBlendChild","base":{"export":P,"name":"Children","index":0},"elements":[[{"name":"Anim","array_index":0,"value":{"Object":<e-leaf root ref>}}]]}}}]`. P is the node whose `Children` holds the sequence cloned in `e-leaf` (find it in the dumps). `verify stock out\e-wire.upk --touched P` | P's `Children` has one more element whose `Anim` is the clone |
| `e-branch` | U12, U15 | stock | `clone-subtree` as `e-leaf`, with `--root` = the first node under the bottom AnimTree that has a `Children` property, and `--rename K18Branch` | the clone's `Children` refs: each one points at a cloned export or at the same stock export as the source's (record which) |

- **Node choice.** From the index card and a `--properties` dump of each `AnimNode*` and `SGWAnim*` export under the bottom AnimTree, written to one log with `### i` markers. Record the chosen refs and classes.
- **Expected risk, recorded and not fixed.** Cooked AnimTree nodes are usually all outered to the AnimTree itself. If so, a node's subtree is only that node, and `clone_subtree` refuses a ref to a sibling node ("a ref to anything else in source is an error"). In that case `e-branch` is `failed: <the exact error>`, which is the U15 finding for the architect (likely `NM-K18-FU15`). Record the outer of every node you dumped, so the ruling can see the tree's shape.
- If `e-new-class` finds all four classes already imported, try `AnimNodeScalePrePostProcess`, then record `not run: every candidate class is imported`.
- U23: copy the `check 7 depends` line of `e-socket`, `e-new-class` and `e-leaf`. Each must show the AnimTree's or mesh's list extended by 1 ref and 1 new list.

**Acceptance.**

- K18e-1: the six runs are recorded with verdicts, chosen refs and the node outer list.
- K18e-2: hashes hold, and there are no client bytes.
- K18e-3: the Summary's first line is `U11 ...; U12 ...; U13 ...; U15 ...; U23 ...`.

**Rules (inlined; they replace CLAUDE.md for this packet).** Rules 1-9 of NM-K18a, word for word, with every `nm-k18a`, `k18a` and `NM-K18a` replaced by `nm-k18e`, `k18e` and `NM-K18e`. Rule 1's `Set-Location` path is `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k18e`. The report goes to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k18e\.claude\reports\npc-combat-master\NM-K18e-coder.md`. Also: do not write code. If a run needs a tool change, record the failure; the fix is a KVF packet.

## NM-K18g Record each row's real-copy result in the capability table

- `Host: windows`. Agent: packet-coder. Wave: KV. Status: BlockedDependency. Depends: NM-K18a, b, c, d, e and f merged into `kv-integration`.
- Branch `npc-combat-master/k18g-capability-cells`, worktree `nm-k18g` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/k18g-capability-cells nm-k18g`), integration branch `npc-combat-master/kv-integration`.
- Commit subject: `docs(engine): patcher rows record their real-client-copy result (NM-K18g)`.
- Test type: docs only (CRLF and link checks). Findings: NF-07, NF-17, NF-19. Docs rows: Engine: `docs/engine/upk-patcher-capabilities.md`.
- Spec: this section plus § Wave KV contract (KV-6); read both, and the five records in `re/upk-real-validation/`.

**Goal.** Each operation row records honestly what the real-copy runs showed.

**Files.**

- `docs/engine/upk-patcher-capabilities.md`:
  - **Operation table.** Add a last column `Real client copy (NM-K18)` (header and separator row too), and fill every row U1-U23 with a KV-6 value taken from the records. A row run in more than one slice combines them, e.g. U7 from `c-stances` and `e-wire`, and U16 from `b-*` and `c-sockets`.
  - **"Not applied to a real client file" text.** In each row whose new cell is `verified on copies`, change `not applied to a real client file` to `applied to a real client copy (NM-K18)`. In U23, change `a real-file reopen and a U14 run on a real package pair are still owed to the first K patch` to `run on a real package copy (NM-K18e)`. Do both only where verified, and leave every other row's text as it is.
  - **Line 3.** Change `No row is proven by a client load (U22).` to `No row is proven by a client load (U22). The Real client copy column records offline runs on copies of stock client packages (NM-K18, wave KV): ORIGINAL CLIENT VERIFIED (export read) input, TEST ONLY output; a pass there is structure, never a client load.` Change `Last verified against` to the `kv-integration` HEAD before your commit, short SHA, dated today.
  - **Ladder.** Add to step 4: `On a new package family, run the NM-K18 recipe ([re/upk-real-validation/](../analysis/npc-combat-master/re/upk-real-validation/README.md)) on a copy first.`
- New `docs/analysis/npc-combat-master/re/upk-real-validation/README.md`, under 80 lines. It holds:
  - the recipe in five steps: KV-1 copy and hash, KV-2 build, KV-4 run and verify, KV-5 record, KV-6 cell;
  - an index of the five records;
  - the list of failed rows, each with the run id, its failing line and the proposed fix packet name `NM-K18-F<op>`;
  - the list of `not run` rows with their reasons.

**Acceptance.**

- K18g-1: 23 rows each have the new cell. Each run-backed cell (any cell except `n/a`) cites a run ID in a record. U18-U22 may instead be `n/a (<status>)` with the reason stated in the cell.
- K18g-2: no row says `verified on copies` without a record line that says so.
- K18g-3: the doc stays under 140 lines (`(Get-Content <file>).Count`), and both files show `w/crlf`.
- K18g-4: the report's Open items lists every failed row, as it is listed in the README.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k18g`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k18g;`. First step: `git merge --ff-only npc-combat-master/kv-integration`; if it is not a fast-forward, return `blocked`.
2. No cargo, no lane, no tool runs. You read the records; you do not rerun anything.
3. Edit only the two files under **Files**.
4. A cell says only what a record says. If a record is ambiguous, write `see <record>#<run-id>` and list it in Open items. Never round up to `verified`.
5. Docs are CRLF: run `$nl=[string][char]13+[char]10; foreach ($p in 'C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k18g\docs\engine\upk-patcher-capabilities.md','C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k18g\docs\analysis\npc-combat-master\re\upk-real-validation\README.md') { [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl)) }`, then `git ls-files --eol` must show `w/crlf` for both. Never touch a `<!-- gen:NAME -->` block.
6. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
7. No client bytes (KV-5). Results are `TEST ONLY / NOT TESTED LIVE`.
8. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k18g\.claude\reports\npc-combat-master\NM-K18g-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof (`n/a: docs only`), Open items). Return exactly one line: `NM-K18g <done|blocked|failed> <commit-sha|-> <report-path>`.
