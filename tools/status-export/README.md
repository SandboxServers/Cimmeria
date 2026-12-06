# status-export

Per-system status for the repo-slimming S8 contract. Each system has six
independent states: `defined`, `implemented`, `tested`, `released`, `deployed`
and `observed`. A state with no mapping is `unknown`, never `no`, and states
never imply one another.

Status: All six states are implemented: `defined`, `implemented`, `tested` and
`released` are read; `deployed` and `observed` are always `unknown` (evidence
`D-RS32` / `D-RS33`).

## CLI

```
python status_export.py --protocol <protocol.json> --out <status.json>
```

- `--protocol`: the RS-22 `protocol.json` export, read for `defined`.
- `--out`: the output file; its parent folder is created when missing.
- Before writing, the system names in `systems.toml` are compared with the
  gap-matrix rows. Any difference prints a warning on stderr, returns exit
  code 1 and writes nothing.

## Output

A JSON list sorted by `system`, indented, LF endings. Each item is:

```json
{
  "system": "Mercury Protocol",
  "states": {"defined": "unknown", "implemented": "unknown", "tested": "unknown",
             "released": "unknown", "deployed": "unknown", "observed": "unknown"},
  "evidence": {"defined": [], "implemented": [], "tested": [], "released": [],
               "deployed": ["D-RS32"], "observed": ["D-RS33"]}
}
```

`evidence` holds, per state, the files, tags or method entries behind the state.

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
- `paths`: crate or directory prefixes that hold the system's code. `implemented`
  needs a tracked `.rs` file under each prefix; `released` follows the newest
  commit that touches them.
- `tests`: test function names. `tested` is `yes` when a `fn <name>` match is a
  test (inside a `tests/` folder or under `#[test]` / `#[tokio::test]`).

## defined

`defined` is read from the RS-22 `protocol.json`
(`crates/protocol-model/tests/golden/protocol.json` by default):

- `unknown` when `methods` is empty (or no protocol file is given).
- `yes` when every listed method is in protocol.json.
- `no` when one listed method is missing.

## CI

Two steps in `.github/workflows/test.yml` run this tool:

- The `discover` step is a stock `python3 -m unittest discover -s tools/status-export`
  run in the `contracts` job, like the other tools' discover steps, so this suite
  gates every PR.
- The `status-export` step in `build-and-test` runs
  `status_export.py --protocol target/protocol-export/protocol.json --out target/status.json`
  after `protocol-export`, and uploads `target/status.json` as the `status-export` artifact.

## Filling a system row

A campaign fills the `systems.toml` row for its system:

1. Keep `name` equal to the Summary Completion Matrix row text in `docs/gap-analysis.md`.
2. Set `methods` to the protocol entries the system owns, `Class.method` form preferred.
3. Set `paths` to the crate or directory prefixes that hold its code (RS-26 reads them).
4. Set `tests` to the test function names it relies on (RS-26 reads them).
5. Run `python -m unittest` in this folder. A name that does not match a gap row fails
   `test_systems_match_gap_rows`; leave a list empty to keep its state `unknown`.
