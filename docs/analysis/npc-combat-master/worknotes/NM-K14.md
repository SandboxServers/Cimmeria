# NM-K14 worknote

## Architect ruling, review pass 1 (2026-11-30)

Ruling: **re-spec**. Inputs: `.claude/reports/npc-combat-master/NM-K14-review-1.md` (verdict `decision`) and `NM-K14-coder-3.md`, commit `6992a6120`. Neither D1 nor D2 is an owner call: both are internal contradictions in the K0 contract the architect wrote, and the append-only design (capability table U13, U17, U19) settles them. No BlockedDecision.

### D1: check 2 becomes a prefix rule (spec amended)

The amended wording "the name and import tables of `patched` equal `stock`'s exactly" was an architect error. It contradicts O12 and U13 ("import table append-only"), U17 (`ensure_name_with_flags` appends a name when the stock flags differ), K12 (a `Str` edit may add a property name) and K13 (a new export's name and class import are appended, then K13 runs `verify`). Under the exact rule no K12 or K13 patch can pass. The coder followed the spec as written; not a coder defect.

New check 2 (replaces the spec text and the `verify` doc comment item 2):

- The stock name table is an unchanged prefix of the patched one (same `name` and `flags`, entry for entry); patched may append. Same for imports (`same_import`). A reorder, rename or flag change of a stock entry still fails, so `reordered_name_table_fails` stays as written.
- Every appended import's `package_index` and every appended export's `class_index`, `super_index`, `package_index` and `archetype` resolve: 0, a negative import ref within `patched.imports.len()`, or a positive export ref within `patched.exports.len()`. Message: `import <n> outer <r> out of range` or `export <n> <field> <r> out of range`.
- Stock export entries: unchanged rule (touched may change only `serial_size` and `serial_offset`).
- Success line reports the appended counts, e.g. `120 names (+2), 14 imports (+1), 40 export entries kept (+3 new)`.

`untouched_patch_verifies` goes back to appending a new name (`Mat2`), proving appends pass. Add `appended_import_with_dangling_outer_fails` (an appended import whose outer is export 99; assert `check 2` fails).

### D2: `Expect` gains `tail_bytes` (contract amended)

K13 `CloneOf` may copy a class whose tail K11 marked copyable, so a new export can legitimately carry a tail, and `Expect` had no way to say so. Amend the contract:

```rust
pub struct Expect {
    pub export: i32,
    pub class: Option<String>,
    #[serde(default)] pub tail_bytes: Option<u32>, // new export only: exact length of its bytes after `None`
}
```

Check 4 for a new export: its tail length must equal `tail_bytes` of the `Expect` whose `export` is that export, or 0 when there is none. `tail_bytes` on a stock export is an error from N3's guard: `expect gives tail_bytes for stock export <n>; a stock export keeps its stock tail`. Tests: `new_export_with_expected_tail_verifies` and `new_export_with_unexpected_tail_fails`. K13 follow-on (spec note, not this packet): `create-exports` passes, for each `CloneOf` export whose donor has a tail, `Expect { export: <new>, class: Some(<class>), tail_bytes: Some(<donor tail len>) }`.

### Fix notes N1-N4: accepted as written

Apply review-1 N1 (touched bound is `patched.exports.len()`), N2 (skip top-level arrays byte-equal to the stock array; update the module doc sentence), N3 (reject an `Expect.export` outside `1..=patched.exports.len()`) and N4 (doc comments on `lines` and `ok`) exactly as the review states, with their tests.

### Acceptance K14-2 becomes a test

Add `set_properties_output_verifies`: build the stock fixture, apply one K01 `PropertyEdit` through the real `set-properties` path (the `property_write.rs` public function the K01 tests call) to export 2, write and reopen, `verify(.., &[2], &[])`, assert all six lines `ok`.

### Docs row added to this packet

`docs/engine/upk-patcher-capabilities.md` (CRLF; keep CRLF): U14 row status `yes`, and its text says "stock name and import tables an unchanged prefix of the patched ones, appended entries resolve" instead of "equal stock"; validation ladder step 4 drops "(U14, once NM-K14 has merged)" for "(U14)". The table's own rule says a packet that changes a row updates it in the same commit.

### Amended file limits

`verify.rs` under 450 lines (was 400); `tests/verify.rs` under 400 (was 300). Both stay under the 500 soft cap. `upk_patch.rs` unchanged except a `tail_bytes` example in the `//!` expect line if one exists.

### Lane and evidence

`pwsh tools/build-lane/lane.ps1 cargo fmt --check -p cimmeria-upk` (the check form, not `fmt`), then clippy `-D warnings`, then `cargo nextest run -p cimmeria-upk verify`. Revert proof unchanged (check 3 forced Ok; `changed_untouched_export_fails` fails), plus one for D1: restore the exact-length comparison; `untouched_patch_verifies` fails. Amend nothing: one new fix commit on this branch, `fix(upk): verify prefix tables, expected tails, review-1 notes (NM-K14)`.

### Not in this packet

- K13 spec note above (`tail_bytes` from donor) goes into the K13 brief when K13 is dispatched.
- `work-packets-r3a.md` NM-K14 contract text is superseded by this note; the K0 wave review checks the code against this note, not the old wording.