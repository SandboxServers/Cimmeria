# Wave K0 worknote

## Architect ruling, wave review pass 1 (2026-11-30)

Ruling: **accept-with-followup**. Input: `.claude/reports/npc-combat-master/waveK0-review-1.md` (verdict `decision`, head `242a0763a`). The wave's code is accepted as merged. D1 is closed by a new packet, NM-K17, in wave K0 before the K0 PR. N1-N4 go to a Sonnet implementer (N1 and N3 amended below). Nothing here is an owner call: D1 is a gap in the K0 contract the architect wrote (the K11 audit asked for a depends check in rows O13 and O14, and the K14 spec did not carry it). D-NM27 stays the architect's rule, not an owner approval. NM-K17 adds no new client-file edit kind, so OD-5 is not touched. No BlockedDecision.

### D1: option (b), follow-up packet NM-K17

`verify` gets a seventh check, `7 depends`, in a new file `patcher/verify_depends.rs`. Full spec: [work-packets-r3a.md § NM-K17](../work-packets-r3a.md#nm-k17-verify-check-7-the-depends-table). It reuses `DependsTable::parse` and checks four things:

- the patched table holds exactly one list per patched export;
- every stock list is a prefix of its patched list (an equal list is a prefix too);
- every added ref is in range and appears only once in its list;
- when the stock span is not in list form, the patched span is byte-equal to it.

`create-exports` calls `verify`, so it gets the check with no other change.

Why not (a), amend K14. K14 is merged and its ruling capped `verify.rs` at 450 lines; it is at 449. A seventh check written into K14 would push the file toward the soft cap and leave the work with no packet name or worktree. That is a new packet in all but name, so it is cut as one.

Why not (c), accept and say so in U14:

- Every creature package the K patches touch has real depends lists: Titan, Ancient Drone, ScavDog and TwillaTree (audit § the depends gate). NM-K07 (Twilla) and the Titan and Drone patches all write the table, through K16 `finish` and K13 `add_depends`.
- The linker precaches the depends table with the header. A wrong list count or a dropped stock ref is a load-time fault. The only tool left to catch it would be the lab-load, which costs a user-approved lab session and gives a freeze or crash instead of a line number.
- The D-NM27 ruling rule ([work-packets-r3a.md § D-NM27 ruling rule](../work-packets-r3a.md#d-nm27-ruling-rule-architect)) allows one failed lab-load, one fix attempt, then a Known limitation. A lab-load spent on a table fault that a unit check would have caught uses up that budget for an op row. The lab-load stays the final gate (ladder step 5). Step 4 has to prove the table first.
- K16's own tests prove the writer on fixtures. `verify` is the independent check on the real output, which a K patch runs against the real stock package. Without check 7, U14's "one command that checks it all" (O13) is false for exactly the packages K0 was built for.
- The cost is small: about 120 lines of code, 8 fixture tests and three doc cells. It fits one packet-coder packet (~40k working tokens).

Not in NM-K17, and why. Check 7 does not prove that a given parent's list holds a given new child (audit O15 "parent list contains the new ref"). `verify` has no spec of intent for depends, and adding an `Expect` field for it would widen the contract for one caller. K13 `new_export_depends_and_parent_list_are_written` and K16 `add_depends_writes_parent_and_new_lists` cover that wiring on fixtures. On a real package, the K patch's lab-load covers it. Check 7's summary line shows how many stock lists were extended, so the reader can compare it with the spec's `depends_parent` count. If a K patch shows a missing parent ref in the lab, that is an NM-K09 cut, not a reason to reopen this ruling.

### N1-N4: who applies what

One Sonnet implementer applies N1-N4 on `k0-integration`, in one commit `waveK0 review fixes, pass 1`, before NM-K17 is cut. All four touch only `docs/engine/upk-patcher-capabilities.md`. Keep CRLF: after the edit run `[IO.File]` normalization with the absolute path `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\k0-integration\docs\engine\upk-patcher-capabilities.md`, then `git ls-files --eol` must show `w/crlf`.

- **N1: apply, amended.** Apply every count and the soft-cap sentence exactly as the review states (I re-counted at `242a0763a`: `mod.rs` 510, `object_clone.rs` 597, `property_remap.rs` 315, `OBJECT_ARRAYS` 9 names, `tests/mod.rs` 833; all match). Also change the heading `## Baseline (main 0c2a641ec)` to `## Baseline (main 0c2a641ec plus wave K0)`, because the counts are no longer main's. No link targets that anchor (grep `baseline-main`: none). NM-K17 will bump `mod.rs` and `tests/mod.rs` by one line each and updates those two counts itself.
- **N2: apply verbatim.**
- **N3: apply the edits verbatim. The verify step is amended.** U23 (not edited by N3) already says "not yet applied to a real client file", so the verify step accepts "applied to a real client file" or "run on a real client package pair" in each `yes` row of U4-U8, U14 and U23, and the 23-row count.
- **N4: apply verbatim.**

### D2-D5

- D2 and D3: accepted as the review states. Nothing to do.
- D4: no edit. The audit is a dated snapshot.
- D5: the orchestrator updates statuses at wave close.

### Sequence

1. The Sonnet implementer applies N1-N4 on `k0-integration` (one commit).
2. `ops` cuts `nm-k17` from that commit. A packet-coder runs NM-K17 and merges it `--no-ff` into `k0-integration`.
3. Wave review pass 2 covers the fix commit and NM-K17. Then the one K0 PR.

### Ledger edits in this commit

- `work-packets-r3a.md`: the wave K0 intro now says seven packets and gives the new merge order; the NM-K17 section is added.
- `README.md`: the NM-K17 packet row is added, and the tooling row now reads "NM-K11..K17".
- `work-packets.md`: the NM-K17 row is added, plus the NM-K16 row that was missing from that table (an architect omission when r3a was written; same status and depends as in README).

## PR 2111 review ruling (2026-11-30)

Input: `.claude/reports/npc-combat-master/pr2111-review-1.md` (verdict `decision`, range `d07661074..0fa94f2c8`) and `pr2111-fix-1.md`. Items 1-14 are the CodeRabbit comments on PR #2111.

Ruling: **fix inside this PR.** Three bounded slices (S1-S3) close every open item on `k0-integration` before review pass 2. There is no follow-up packet and no NM-K18. The packet count stays at 132, and there is no BlockedDecision. PR #2111 had already merged (81de4087b) when this ruling was applied, so S1-S3 ship in a follow-up PR once pass 2 is clean. The downstream gates therefore stay as written: NM-K05 waits on "NM-K14 merged", and NM-K02, K03, K04, K07 and K08 wait on "wave K0 merged". Both gates now mean a verifier that reads real export layouts.

### Per item

- **Items 1 and 8: fix in this PR (S1).** This is a defect in the contract the architect wrote. The NM-K14 contract (r3a § NM-K14) says "reparses with `parse_tagged_properties_with_end`" and never says where the list starts. As a result, `verify` parses every touched and new export from offset 0 (`tails`, `stock_tail`, both parses in `object_refs`). A real export carries a serialization prefix before its first tag: the 4-byte NetIndex, 8 bytes for a `*Component` class (TemplateOwnerClass, NetIndex), 32 with RF_HasStack. `property_write::list_start`, `Kind::layout` and `name_audit` already use that rule, so `verify` disagrees with its own check 6. The gap is wider than U11-U13. On a real package pair, check 4 fails or misreads every *touched stock* export, so U14's `yes` overclaims too. If the PR merged as it is, NM-K05 would be dispatched against a verifier that cannot pass a real patch, and step 4 of the validation ladder would never pass. The fix is about 110 lines, less than a packet costs.
- **Item 10: fix in this PR (S2).** The refs that NM-K02, K07 and K08 write are mostly `Children[].Anim` (audit § `AnimBlendChild`) and `BodyStances[].AnimationSet`. Both are refs inside struct-array elements, which is exactly what check 5 skips. The D1 ruling applies here as well: a lab-load must not be spent on a ref fault that a unit check could name. The walk is unambiguous. With count n > 0, a ref list is exactly 4n bytes after the count, and a struct array needs at least 8n (one `None` FName per element), so no array matches both rules.
- **Item 2: refuse, do not remap (S3).** `CloneOf` copies one object. If the donor's properties point at the donor itself or at an export outered under it, the copy keeps pointing at the donor. No K patch needs such a donor: the new-export classes in the audit (§ Native tails per new-export class: `AnimNode*`, `SGWAnim_*`, `SkeletalMeshSocket`, `ComponentKismetData`) refer to siblings in their AnimTree or to imports. A guard of about 25 lines that names `clone_subtree` replaces the remap of about 120 lines. The remap is not built. A K patch that hits the refusal uses `clone_subtree`, or the architect cuts an NM-K09 packet for it.
- **Item 4: refuse the one lossy case (S3). It does not gate NM-K07 or K02.** The fix report and N4 both overstate this item. `element_bytes` copies the donor element's whole tags, values included; `donor_element_fields_are_copied_then_overridden` proves it. Only one case loses data. When a field edit *inside* an element is itself `ObjectArrayAppend` or `StructArrayAppend`, `field_bytes` encodes it with no existing value, so it replaces the donor's array with only the new items. None of the element layouts the K patches write has an array field: `AnimBlendChild`, `BodyStances` and `KismetData` have none, and `BodyParticles.InstanceParameters` is only ever written at count 0 (audit § `BodyParticles` element). Rule: refuse that edit when the donor element carries the field. This takes about 10 lines and needs no donor-value plumbing. If a later edit list needs the case, the refusal names it and it becomes an NM-K09 cut.
- **Item 9 (partial)**: accepted as the review states.
- **Observation** (the capability doc's Baseline table lists no wave K0 files): fixed in S3's doc step.

### N1-N5

- **N1: apply as written.**
- **N2: apply as written.** S1 later adds the NetIndex prefix to N2's fixture; the assertions do not change.
- **N3: apply as written.**
- **N4: re-spec. Do not apply it.** Its U7 sentence is wrong, because donor values are copied. Its U11 sentence describes behaviour that S3 replaces with a refusal. S3 writes both cells.
- **N5: apply as written.**

### Sequence

Each step goes to one Sonnet implementer (`packet-coder`) and commits directly on `npc-combat-master/k0-integration`. The steps run in order, never in parallel, because `tests/verify.rs` (N2, S1, S2) and `export_create.rs` (N3, S1, S3) are shared.

| Step | Scope | Commit subject | Report (`.claude/reports/npc-combat-master/`) |
|---|---|---|---|
| 1 | N1, N2, N3, N5 (review notes, as written) | `PR 2111 review fixes, pass 1b (N1-N3, N5)` | `pr2111-fix-1b.md` |
| 2 | S1 | `fix(upk): verify and create_export use the serialization prefix (PR 2111 S1)` | `pr2111-s1.md` |
| 3 | S2 | `fix(upk): verify check 5 walks struct-array elements (PR 2111 S2)` | `pr2111-s2.md` |
| 4 | S3 | `fix(upk): refuse self-referencing CloneOf donors and appends inside donor elements (PR 2111 S3)` | `pr2111-s3.md` |
| 5 | PR 2111 review pass 2 over steps 1-4 (`packet-reviewer`), then `ops` pushes | -- | `pr2111-review-2.md` |

If a step returns `blocked` or `failed`, it comes back to the architect. The PR does not merge while a capability cell claims more than the code does.

### Rules for steps 1-4 (inlined; they replace CLAUDE.md)

1. `Host: windows`. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\k0-integration`, on branch `npc-combat-master/k0-integration`. Use PowerShell only, never Bash. Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\k0-integration;`. First step: `git log -1 --format=%H` must equal the head your brief gives; otherwise return `blocked`.
2. Run compiling cargo only through the lane, in the foreground, in this order: `pwsh tools/build-lane/lane.ps1 cargo fmt -p cimmeria-upk -- --check`, then `... cargo clippy -p cimmeria-upk --all-targets -- -D warnings`, then `... cargo nextest run -p cimmeria-upk`. Never type `cargo` without the lane. Read the lane summary instead of rerunning to see output. Rerun a check at most 5 times, then return `blocked`.
3. Edit only the files your step lists. If another file is needed, return `blocked` and name it. `patcher/mod.rs` (511 lines) and `tests/mod.rs` (834, over the hard cap) take only a `mod` line.
4. File caps are given per step. The repo caps are soft 500 and hard 700.
5. The patcher stays generic: no body, package or export index in `crates/upk/src/`. Tests build their packages in code (`tests/fixtures.rs` or by hand). No test reads a client file, and nothing from the client tree is copied or committed.
6. Revert proof, as each step names it: revert the guard, run the named filter through the lane and expect FAIL, restore it, run again and expect PASS. Put both lane log paths in the report.
7. Docs are CRLF. After editing `docs/engine/upk-patcher-capabilities.md`, normalise it with `[IO.File]` and the absolute path `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\k0-integration\docs\engine\upk-patcher-capabilities.md`. `git ls-files --eol` must then show `w/crlf`, and `git diff` must show only the named rows.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. Make one commit per step, add files by explicit path, and end the message with the trailers from your brief, with no blank line between them.
9. Never claim real-client verification. Every edited cell keeps "unit-tested on synthetic packages; not applied to a real client file", or the row's existing equivalent. Results are TEST ONLY / NOT TESTED LIVE.
10. The report has the sections Summary, Changes, Checks (with lane log paths), Revert proof and Open items. Return exactly one line: `<step> <done|blocked|failed> <commit-sha|-> <report-path>`.

### S1: serialization prefix (items 1 and 8), about 110 lines

Files: new `crates/upk/src/patcher/layout.rs` (at most 40 lines) and `mod layout;` in `patcher/mod.rs`; `patcher/verify.rs` (stays at most 450); `patcher/name_audit.rs`; `patcher/export_create.rs` (at most 470); `patcher/tests/verify.rs` (at most 450); `patcher/tests/export_create.rs` (at most 480); `docs/engine/upk-patcher-capabilities.md` rows U11 and U14.

```rust
// layout.rs
/// Offset of the first property tag in an export's serial data: 32 with
/// RF_HasStack (FStateFrame, NetIndex), 8 for a class whose object name ends in
/// `Component` (TemplateOwnerClass, NetIndex), else 4 (NetIndex). The same rule
/// as `Kind::layout` and `property_write::list_start`.
pub(super) fn props_start(package: &Package, export: &ExportEntry) -> usize;
```

- `verify.rs`: `tails`, `stock_tail` and both parses in `object_refs` start at `props_start`, using the stock entry for stock data and the patched entry for patched data. If the data is shorter than `start + 8`, the check fails with `export N is shorter than its serialization prefix`. In the module doc and on check 4 in `verify`'s doc, say "after its serialization prefix".
- `name_audit.rs`: replace the inline 32/8/4 block with `props_start`. Behaviour does not change.
- `export_create.rs`, `create_export`, `ExportBody::Properties`: refuse when `spec.object_flags` has RF_HasStack (`a new actor needs a level`), and when `spec.class` ends in `Component` (`a new component needs its template prefix; use CloneOf of a donor component`). Otherwise the body is NetIndex `-1i32`, then the tags, then `None`. Rewrite the "Known limits" module doc (lines 11-17) to say this. `CloneOf` does not change: it keeps the donor's prefix and sets NetIndex to -1.
- Tests:
  - Every existing verify test's hand-built export data gets the prefix its class needs (4 bytes for a plain object). If a test passed only because NetIndex 0 was read as name 0, fix its fixture; never add a special case. List those tests in the report.
  - `verify_reads_a_touched_object_after_its_netindex`: a stock Object export with NetIndex 1000 (larger than the fixture's name count) and one tag edited through `apply_edits`. Verify is ok.
  - `verify_reads_a_touched_component_after_its_prefix`: a `*Component` export with TemplateOwnerClass 0 and NetIndex 1000, one tag edited. Verify is ok.
  - `created_properties_export_starts_with_netindex`: `create_verified` with a `Properties` body and `object_flags` 0x0001_0000_0000_0000 (load for client), so check 6 walks it. `data[0..4]` is -1 LE and the report is ok.
  - `created_properties_component_or_actor_is_refused`: two cases, each an `Err` with the message above.
- Revert proof: make `props_start` return 0, and both `verify_reads_*` tests fail. Drop the NetIndex from the `Properties` body, and `created_properties_export_starts_with_netindex` fails.
- Docs: in U11 Supported, replace `a Properties body has no NetIndex prefix, see the K14 check 4 gap; a CloneOf export of a real donor (NetIndex prefix) fails verify check 4 until K14 is fixed, and verify check 5 does not look inside struct-array elements` with `a Properties body is an Object: NetIndex -1, then its tags; a new component or actor is refused (CloneOf a donor component instead); verify check 5 does not look inside struct-array elements`. In U14 Missing, append `; checks 4 and 5 read each list after the serialization prefix (4 bytes, 8 for a Component class, 32 with RF_HasStack, the rule of name_audit and Kind::layout); any other component prefix is not modelled`.

### S2: check 5 walks struct-array elements (item 10), about 100 lines

Files: new `crates/upk/src/patcher/verify_refs.rs` (at most 160 lines) and `mod verify_refs;` in `patcher/mod.rs`; `patcher/verify.rs` (it shrinks: `collect_refs`, `ref_list` and `object_class` move out); new `patcher/tests/verify_refs.rs` (at most 250) and `mod verify_refs;` in `tests/mod.rs`; capability doc rows U11 and U14.

```rust
// verify_refs.rs
/// Object refs in the tagged list at `start`, recursing into structs,
/// ref-list arrays and struct arrays.
pub(super) fn refs_in(data: &[u8], start: usize, names: &[NameEntry]) -> Vec<i32>;
pub(super) fn collect_refs(props: &[TaggedProperty], names: &[NameEntry], refs: &mut Vec<i32>);
pub(super) fn object_class(package: &Package, r: i32) -> Option<String>;
```

- Array rule in `collect_refs`:
  - Size `4 + 4n`: read it as n refs (unchanged).
  - Otherwise, when the count n is at least 0 and the bytes after it are exactly n tagged lists, each closed by its own `None`: collect the refs of each element, recursively. Use `parse_tagged_properties_strict` per element; each element starts where the last one ended, and the last one ends at `bytes.len()`.
  - Anything else: no refs (unchanged).
  - Explain in a comment why the two rules never both match (4n bytes against at least 8n). Update the `verify.rs` module doc (lines 6-11) to match.
- Tests:
  - `struct_array_element_ref_out_of_range_fails`: a new export holds a struct array whose element `ObjectProperty` is 9999. Check 5 fails with "out of range".
  - `struct_array_element_ref_of_the_wrong_class_fails`: the element ref does not match `Expect.class`.
  - `struct_array_element_refs_resolve`: the report is ok, and the check 5 count includes the element refs.
  - `ref_list_array_is_still_read_as_refs`.
  - Build the bytes with a `StructArrayAppend` field or by hand, with S1's prefix.
- Revert proof: make the struct-array branch return no refs, and the first two tests fail.
- Docs: in U11 Supported, delete `; verify check 5 does not look inside struct-array elements`. In U14 Missing, append `; check 5 reads an array as refs when its size is 4 + 4n, as a struct array when it is a count and that many None-closed tagged lists, else skips it`.

### S3: refusals (items 2 and 4) and the Baseline table, about 100 lines plus docs

Files: `patcher/export_create.rs` (at most 470), `patcher/struct_write.rs` (at most 340), `patcher/tests/export_create.rs` (at most 500), `patcher/tests/struct_write.rs` (at most 470); capability doc rows U7 and U11, and the Baseline table.

- `export_create.rs`, `CloneOf` (in `donor_bytes` or a helper it calls): collect the donor's refs with `verify_refs::refs_in(data, list_start(s, index)?, &s.package.names)`. The donor set is the donor plus every export whose outer chain reaches it (`object_clone::children_of`, iterated). Any ref `r > 0` with `r - 1` in that set fails with `export {export} refers to export {r} inside itself; CloneOf copies one object, use clone_subtree`.
- `struct_write.rs`, `element_bytes`: when `f.value` is `ObjectArrayAppend` or `StructArrayAppend` and the donor tags (base `Some`) hold a field with that name and array index, fail with `{name}: an append inside a donor element would drop the donor's items; not supported`. With no donor, or a donor without that field, behaviour does not change.
- Tests: `clone_of_a_donor_that_refers_to_itself_is_refused`; `clone_of_a_donor_that_refers_to_its_subobject_is_refused`; `append_inside_a_donor_element_with_that_field_is_refused`; `append_inside_an_element_without_that_donor_field_writes_the_items`. The existing `CloneOf` and donor tests stay green.
- Revert proof: delete each guard in turn, and the matching refusal test fails.
- Docs:
  - In U11 Supported, append `; CloneOf refuses a donor whose properties refer to itself or to an export under it (use clone_subtree; no remap)`.
  - In U7 Missing, append `; an ObjectArrayAppend or StructArrayAppend field inside a donor-seeded element is refused when the donor element has that field (the donor's other field values are copied)`.
  - Baseline table: add rows for `depends.rs`, `export_create.rs`, `layout.rs`, `property_values.rs`, `verify.rs`, `verify_depends.rs` and `verify_refs.rs`, plus one test row (`tests/depends.rs`, `tests/export_create.rs`, `tests/property_values.rs`, `tests/struct_write.rs`, `tests/verify.rs`, `tests/verify_depends.rs`, `tests/verify_refs.rs`, with counts in order, like the existing tests row). Re-count every row of the table at the S3 head.

### Ledger edits in this commit

- `work-packets.md`: the K0 wave row now matches README: 7 packets, the depends-table rewrite, `NM-K11, K14, K12, K15, K16, K13, K17`.
- `work-packets-r3a.md`: the wave K0 merge order adds the four PR 2111 commits and review pass 2.
- `RESUME.md`: one State line for the K0 PR.
- `README.md`: not edited. The packet count does not change, and N5 fixes line 11.
