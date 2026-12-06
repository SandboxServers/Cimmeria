# status-export

Per-system status for the repo-slimming S8 contract. Each system has six
independent states: `defined`, `implemented`, `tested`, `released`, `deployed`
and `observed`. A state with no mapping is `unknown`, never `no`, and states
never imply one another.

Status: RS-25 is in place. It covers the system list and the `defined` state.
`implemented`, `tested`, `released`, `deployed` and `observed` follow in later
packets (RS-26, RS-27).

## Files

- `status_export.py`: the library. It reads the system rows through
  `parse_gap_matrix` from `tools/docs-gen/regen.py` (imported, not copied) and
  the RS-22 `protocol.json`.
- `systems.toml`: one `[[system]]` per row of the Summary Completion Matrix in
  `docs/gap-analysis.md`. The `name` is the row text exactly.
- `test_status_export.py`: the suite. Run it with `python -m unittest` from this folder.

## systems.toml

```toml
[[system]]
name = "Mercury Protocol"
methods = ["logOn", "Alpha.greet"]
paths = []
tests = []
```

- `name`: the gap-matrix row. The suite fails when the list and the matrix differ.
- `methods`: protocol.json entries. Two forms are accepted:
  - `Class.method` joins only to that class's `client_methods`, `cell_methods`
    or `base_methods` (for example `Alpha.greet`).
  - A bare name joins to a message name (`logOn`) or to a method of any class
    with that name.
  The qualified form is preferred: a bare method name can match in more than
  one class. RS-26 greps Rust source for the method name, so it uses the part
  after the dot.
- `paths`, `tests`: empty until RS-26 reads them.

## defined

`defined` is read from the RS-22 `protocol.json`
(`crates/protocol-model/tests/golden/protocol.json` by default):

- `unknown` when `methods` is empty (or no protocol file is given).
- `yes` when every listed method is in protocol.json.
- `no` when one listed method is missing.
