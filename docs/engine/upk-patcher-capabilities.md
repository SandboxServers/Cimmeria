# UPK patcher capabilities: what a client restoration can edit today

> **Last verified against**: main `0c2a641ec` (2026-11-30). Campaign-neutral reference for any client restoration campaign that edits cooked `.upk` or `.umap` packages through [`crates/upk/src/patcher/`](../../crates/upk/src/patcher/). The binary format and the append-only layout are in [ue3-package-format.md § Writing packages](ue3-package-format.md#writing-packages--the-append-only-patcher). Evidence class of every row: CURRENT CIMMERIA IMPLEMENTATION (code read), TEST ONLY / NOT TESTED LIVE unless the row says a client loaded it. Facts read from client packages (donor layouts, depends spans, tail sizes) are ORIGINAL CLIENT VERIFIED (export read) and say so in the audit; `yes` means tested on code fixtures only. No row is proven by a client load (U22).

## Why this file exists

A client restoration campaign (an animation tree, a socket, a map prop, a UI asset) first needs to know which package edits the patcher can make, which it cannot, and how a patched package is proven safe before a client loads it. The NPC combat campaign found that "clone exports" covers only part of what its Titan, Drone and Twilla patches need (Lomiada review 3 § 3, 2026-11-30). This table is the shared answer. A campaign looks up each edit it needs here before it designs a packet, and adds a row for an operation the table does not list.

## Baseline (main 0c2a641ec plus wave K0)

| File | Lines | What it does |
|---|---|---|
| `mod.rs` | 514 | `PatchSession`: open, append-only write, name and import helpers (`ensure_name_with_flags`), `level_export_index` |
| `property_write.rs` | 480 | Tagged-property edits on existing exports (`set-properties`) |
| `object_clone.rs` | 597 | Clones export subtrees between packages or within one; needs a `Level` export in both |
| `property_remap.rs` | 315 | Remaps names and refs inside cloned data; `BINARY_STRUCTS` (12 atomic structs) and `OBJECT_ARRAYS` (9 names) |
| `struct_write.rs` | 330 | `Struct` and `StructArrayAppend` values: tagged elements (donor-seeded, then overridden) and raw `Vector`/`Rotator` |
| `host_splice.rs` | 169 | Registers a clone: level `Actors` array, parent `SequenceObjects` |
| `name_audit.rs` | 194 | Finds property names the client would read as `None` (name load bits) |
| `raw_tables.rs` | 299 | Byte-exact name, import and export table entries |
| `depends.rs` | 120 | The depends table: one list per export (depends_list, add_depends) |
| `export_create.rs` | 469 | New exports in a package with no Level, and CloneOf subtree clones (a donor that refers to itself or to its subobjects is refused) |
| `subtree_verified.rs` | 130 | `clone-subtree`: a CloneOf-style subtree clone from the command line, with the parent's depends wiring and check 4 tail lengths; installs only when verify passes (unit-tested on synthetic packages) |
| `layout.rs` | 21 | Where an export's serialized properties start |
| `property_values.rs` | 61 | Value encoders for string and object-array tagged edits; read-modify-write of an object-ref array |
| `verify.rs` | 424 | verify: reopen, append-only prefix, touched-export and object-ref checks |
| `verify_depends.rs` | 112 | verify check 7: the depends table |
| `verify_refs.rs` | 95 | Object refs inside a tagged property list, for verify check 5 |
| `tests/` (new files: depends, export_create, property_values, struct_write, verify, verify_depends, verify_refs, verify_prefix) | 131, 495, 179, 456, 444, 182, 125, 51 | Fixture packages built in code; no test reads a client file |
| `tests/subtree_verified.rs` | 117 | `clone-subtree`: verified run, depends wiring, refusals that write nothing, native tail length |
| `tests/mod.rs`, `tests/fixtures.rs`, `tests/property_write.rs` | 837, 389, 414 | Fixture packages built in code; no test reads a client file |

CLI `upk_patch` (`crates/upk/src/bin/upk_patch.rs`): `roundtrip`, `audit-names [--from N] [--strict]`, `set-properties <in> <out> --edits <json>` (1-based export refs or `Group.Object` paths), `clone-objects <target_in> <source> <out> --roots ...` (0-based export indexes; `--map`, `--first-at`, `--offset`, `--anchor`, `--yaw-degrees`, `--strip-lightmaps`), `clone-subtree <target_in> <source> <out> --root N --outer N [--rename NAME] [--depends-parent N]` (1-based refs; verified like `create-exports`). Both writing commands refuse to overwrite their input and reopen the output.

`mod.rs` (514), `object_clone.rs` (597) and `tests/mod.rs` (837) are over the soft cap: new work goes in new files, and these take only `mod` lines or the minimum visibility edit.

## Operation table

Status: **yes** (supported and tested on fixtures), **partial**, **no**, **never** (outside the append-only design). Owner packet: the packet that builds or extends it. A campaign that changes a row updates it in the same commit.

| Op | Operation | Supported | Reuse | Missing | Validation | Owner packet |
|---|---|---|---|---|---|---|
| U1 | Rewrite a package uncompressed, no content change | yes (`roundtrip`) | `mod.rs` writer | -- | reopen; untouched exports byte-identical | -- |
| U2 | Write Int, Float, Bool, Byte, Name or Object on an existing export (insert before `None` or replace) | yes (`set-properties`) | `property_write.rs` | -- | reparse with `parse_tagged_properties_with_end`; `audit-names --strict` | NM-K01 (done) |
| U3 | Write a `NameArray`, or copy a property from another export (`CopyFrom`) | yes | `property_write.rs` | -- | as U2 | NM-K01 (done) |
| U4 | Write a `StrProperty` | yes (`set-properties`) | U2 tag writer | -- (unit-tested on synthetic packages; not applied to a real client file) | as U2 | NM-K12 (done) |
| U5 | Replace or append an object-ref array (e.g. a mesh's `Sockets`) | yes (`set-properties`) | U2 tag writer | -- (unit-tested on synthetic packages; not applied to a real client file) | existing elements kept (`object_array_append_keeps_existing`); refs in range (U14) | NM-K12 (done) |
| U6 | Write a non-atomic struct (tagged fields, then `None`) | yes (`set-properties`, `Struct`) | `struct_write.rs` | -- (unit-tested on synthetic packages; not applied to a real client file) | reparse; U14 | NM-K15 (done) |
| U7 | Append elements to a struct array (e.g. `BodyStances`, `Children`) | yes (`set-properties`, `StructArrayAppend`) | `struct_write.rs` | -- (donor element must be in the same package; unit-tested on synthetic packages with K11 byte counts; not applied to a real client file); an ObjectArrayAppend or StructArrayAppend field inside a donor-seeded element is refused when the donor element has that field (the donor's other field values are copied) | array size tag matches bytes; refs resolve | NM-K15 (done) |
| U8 | Write an atomic struct (`Vector`, `Rotator`) as raw fields | yes (`set-properties`, `Struct`) | `struct_write.rs` | -- (the other ten atomic structs are refused by name; unit-tested only; not applied to a real client file) | reparse | NM-K15 (done) |
| U9 | Clone an actor or Kismet subtree into a map package, with placement | yes (`clone-objects`) | `object_clone.rs`, `property_remap.rs` | -- | reopen; `audit-names` on new objects; lab-load | client patches 010, 011, 014 (done) |
| U10 | Register a clone with its host (level `Actors`, parent `SequenceObjects`) | yes | `host_splice.rs` | other host arrays | reopen; lab-load | -- |
| U11 | Create a new export (class, outer, archetype, flags) in a package with no Level (creature, UI, AnimTree packages) | unit-tested on synthetic packages; not applied to a real client file (create_export, CLI create-exports; actors refused; a Properties body is an Object: NetIndex -1, then its tags; a new component or actor is refused (CloneOf a donor component instead)); CloneOf refuses a donor whose properties refer to itself or to an export under it (use clone_subtree; no remap) | `object_clone.rs` remap helpers | `export_create.rs`; `Level` requirement lifted for non-map packages; a real-file run on a package with real depends lists (MOB_StraegisTitan, MOB_AncientDrone, MOB_ScavDog and MOB_TwillaTree all have them) | new export reparses; class ref is the expected class; U14 | NM-K13 (done) |
| U12 | Clone a subtree within or between packages that have no Level | unit-tested on synthetic packages; not applied to a real client file (clone_subtree; actors refused) | U9 | `clone_subtree` without a `Level`; the caller of clone_subtree must pass Expect.tail_bytes for every cloned export that has a native tail (verify check 4 expects 0 when unset) | as U11 | NM-K13 (done) |
| U13 | Add a missing class or object import | partial: class and Package imports are appended once by create_export, unit-tested on synthetic packages; not applied to a real client file | `ensure_import_from` | standalone import append | import table append-only; U14 | NM-K13 |
| U14 | Verify a patched package against its stock source: stock name and import tables an unchanged prefix of the patched ones, appended entries resolve, untouched export entries and bytes identical, touched entries change only `serial_size` and `serial_offset`, touched exports reparse with their native tail, refs in range and of the expected class, names load, depends table one list per export with every stock list a prefix of its patched list and added refs in range and not repeated (check 7) | yes | reopen in `object_clone.rs`; `name_audit.rs` | one `verify` command for every edit kind; unit-tested on synthetic packages; not run on a real client package pair; checks 4 and 5 read each list after the serialization prefix (4 bytes, 8 for a Component class, 32 with RF_HasStack, the rule of name_audit and Kind::layout); any other component prefix is not modelled; check 5 reads an array as refs when its size is 4 + 4n, as a struct array when it is a count and that many None-closed tagged lists, else skips it | fixture tests in `patcher/tests/verify.rs` and `patcher/tests/verify_depends.rs` | NM-K14 (done), NM-K17 (done) |
| U15 | Remap refs inside object arrays beyond the 7 in OBJECT_ARRAYS (Sockets, Children) and inside struct fields | partial: Sockets and Children added (Children as a struct array when not 4 bytes per element), unit-tested on synthetic packages; not applied to a real client file | `property_remap.rs` | list entries; struct-field walk | U14 check 5 | NM-K13 |
| U16 | Keep an export's native tail (bytes after `None`) through an edit | yes (`native_tail_survives_an_edit`); U9 copies a tail only if it is at most 8 zero bytes or an empty-LOD SMC tail (`object_clone.rs:333-344`) | `property_write.rs` | -- (client reads: AnimTree node classes, `SkeletalMeshSocket`, `ComponentKismetData`, `AnimTree` and `BodySet` have no tail; `BodyComponent` has 8 bytes, not all zero (edit in place only); `SkeletalMesh` has its whole mesh as tail, about 1 MB on the Titan) | U14 check 4 | NM-K12 (done) |
| U17 | Name load bits: reuse a name only when its client load bits match | yes (`ensure_name_with_flags`, `audit-names`) | `mod.rs`, `name_audit.rs` | -- | `audit-names --strict` empty on client-loaded exports | -- (patch 010 froze clients; 011 fixed it) |
| U18 | Activate an AnimTree node, or wire a new node into its parent | no | U7 + U11 | the node's parent and class come from RE per body | U14; lab-load | campaign-specific (NPC combat: NM-K07, K02, K08) |
| U19 | Delete, rename or reorder an existing export, name or import | never | -- | the format needs every existing byte in place | -- | none (by design) |
| U20 | Edit bulk data (textures, mesh geometry, sound data) | never in this patcher | -- | a re-layout writer with a bulk-offset fix pass | -- | none; a campaign that needs it raises an owner decision |
| U21 | Write compressed output | never | -- | output is always uncompressed (`PKG_StoreCompressed` cleared) | -- | none (by design) |
| U22 | Prove the original client loads the patch | process, not a tool | the lab (`lab-uat` skill) | -- | lab-load before the patch enters a signed manifest | each campaign's lab checkpoint |
| U23 | Add exports to a package whose depends table holds real lists (every creature package read: one list per export, a node's list holds its children, an AnimTree's holds its mesh, AnimSet and root node) | **yes**, unit-tested on fixture packages only; not yet applied to a real client file (`PatchSession::add_depends` / `depends_list`, `patcher/depends.rs`; `finish` keeps every stock list, appends one empty list per new export and applies the queued refs) | `raw_tables.rs` | real-file reopen and a U14 run on a real package pair (see Validation) | tests `stock_lists_parse_and_write_byte_equal`, `malformed_depends_table_is_refused`, `new_export_with_real_depends_gets_an_empty_list`, `add_depends_writes_parent_and_new_lists`, `add_depends_duplicate_is_a_no_op_and_out_of_range_is_refused`, `all_empty_table_appends_empty_lists` (`patcher/tests/depends.rs`); U14 check 7 checks the written table (NM-K17); a real-file reopen and a U14 run on a real package pair are still owed to the first K patch | NM-K16 (done) |

## Validation ladder for every patched package

Each step is a separate milestone. A later one never stands in for an earlier one.

1. The edit file names its op rows from the table above. A missing op means a packet, not a workaround.
2. The output reopens and every touched export reparses (U2, U14).
3. `upk_patch audit-names <package> --strict` is empty on client-loaded exports (U17).
4. `upk_patch verify` passes against the stock package (U14).
5. The original client loads it in the lab with no freeze or crash, before it goes into the signed manifest (U22). A swapped manifest entry keeps its `after` links valid.
6. The behaviour the patch is for is graded in the lab or by a tester, as its own milestone.

## Using this table in a new restoration campaign

1. List each package edit the campaign needs. For each one, record the package, the export (1-based for `set-properties`, 0-based for `clone-objects --roots`) and the op row.
2. For a row marked **no** or **partial**, check its owner packet. If that packet has merged, the row should already say **yes**; if not, wait for it or cut a packet in the same shape (one op family per packet, fixture tests only, the patcher stays generic).
3. For a struct or node layout nobody has read yet, find a donor: an export of the same class that already carries the property, in the client's cooked packages (read-only). Use `upk_info --classes` and the `cimmeria-upk-objects` `inspect-export` and `query-index` tools. Record the donor package, the export and the field layout. A donor supplies structure only, never another body's clips, AnimSets or particles.
4. Rules that hold for every campaign:
   - No body, package or export index in `crates/upk/src/`. Per-patch edits live in `data/client-patches/<id>/`.
   - No client bytes are committed; only names, indexes, sizes and layouts.
   - Every compile goes through the build lane.
   - A row stays **no** until its tests have merged.

## Consumers

| Campaign | Use | Body-specific detail |
|---|---|---|
| npc-combat-master (wave K0) | Titan, Ancient Drone and Twilla animation patches; target-frame Lua patches | [re/upk-patcher-capability-audit.md](../analysis/npc-combat-master/re/upk-patcher-capability-audit.md) (written by NM-K11; its ops O1-O17 map to U3-U23, and it holds the donor layouts for `Children`, `BodyStances`, `BodyParticles`, `KismetData` and sockets); ledger [npc-combat-master](../analysis/npc-combat-master/README.md) |
| Debug Area ring patches (client patches 010, 011, 014) | U9, U10, U17 | `data/client-patches/README.md` |

## Related documents

- [ue3-package-format.md](ue3-package-format.md): package layout, property tags, name load bits.
- [crash-dumps.md](../client/crash-dumps.md): what to do when the client rejects a written package.
