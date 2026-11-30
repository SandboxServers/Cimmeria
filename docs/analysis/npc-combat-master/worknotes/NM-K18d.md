# NM-K18d worknote (coder session 3, continuation of 3)

## Done
- `crates/upk/src/patcher/subtree_verified.rs` (130 lines): `SubtreeRequest` and `clone_subtree_verified`, five-check verified subtree clone that installs output only when verify passes.
- `crates/upk/src/patcher/tests/subtree_verified.rs` (117 lines): five spec tests (`clone_subtree_cli_writes_verified_output`, `subtree_order_matches_clone_refs`, `bad_depends_parent_writes_nothing`, `output_equal_to_input_is_refused`, `tail_len_matches_source_tail`).
- `pub mod subtree_verified;` in `patcher/mod.rs`; `mod subtree_verified;` in `patcher/tests/mod.rs`.
- `clone-subtree` arm and `//!` usage lines in `crates/upk/src/bin/upk_patch.rs` (484 lines, 33 added).
- `docs/engine/upk-patcher-capabilities.md`: CLI paragraph, file-table rows for the new files, `mod.rs` 514, `tests/mod.rs` 837, soft-cap sentence. U12 row untouched. Verification cell stays unverified (NM-K18g owns real-client verification).

## Fixes this session
- Stray vertical-tab byte in the `clone-subtree` usage line of `upk_patch.rs` ("for \x0Berify") replaced with `v`.
- Line endings: `upk_patch.rs`, `subtree_verified.rs` and `tests/subtree_verified.rs` normalized to CRLF to match sibling Rust files (`mod.rs` files and `export_create.rs` are CRLF).
- Trailing blank lines: none present after `cargo fmt`.

## Caps
- `tests/mod.rs` is 837 lines, over the 700 hard cap. It was already 836 at HEAD (5c6af71c9); this packet adds one `mod` line. Recorded exception: not restructured, per the brief.
- `patcher/mod.rs` 514 lines (soft cap 500, already over before this packet; +1 line).
- `upk_patch.rs` 484 < 500, `subtree_verified.rs` 130 < 160, `tests/subtree_verified.rs` 117 < 250.

## Revert proof
- Mutation `tail_bytes: Some(tail_len(&src, old)?)` -> `None` in `subtree_verified.rs`: `clone_subtree_cli_writes_verified_output` failed at check 4 ("new export 4 native tail is 8 bytes, expected 0"). File restored byte-identical; re-run green.

## Checks (final)
- `cargo fmt -p cimmeria-upk -- --check`: status=ok exit=0
- `cargo clippy -p cimmeria-upk --all-targets -- -D warnings`: status=ok exit=0
- `cargo nextest run -p cimmeria-upk patcher`: status=ok exit=0, 122 passed, 14 skipped
- `cargo nextest run -p cimmeria-upk subtree`: status=ok exit=0, 10 passed

## Open items (not blocking)
- Engine doc CLI paragraph still says "Both writing commands refuse to overwrite..."; there are now three writing commands (`clone-subtree` included). Left as written; wording fix is a doc follow-up.

## Next step
- None for NM-K18d. NM-K18e is unblocked once this merges into `kv-integration`.
