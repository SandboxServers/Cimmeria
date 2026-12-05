# Crate dependency graph

`crate_graph.py` draws the workspace's crate dependency graph as Mermaid from
`cargo metadata` and writes it between the `<!-- crate-graph:begin -->` and
`<!-- crate-graph:end -->` markers in [README.md](../../README.md) and
[crates/README.md](../../crates/README.md).

```bash
python tools/crate-graph/crate_graph.py           # regenerate both READMEs
python tools/crate-graph/crate_graph.py --check   # exit 1 if stale
python tools/crate-graph/crate_graph.py --print   # print the block
python tools/crate-graph/crate_graph.py --full    # every edge, no transitive reduction
```

- **Nodes** are workspace members.
- **Edges** are normal and build dependencies between members. Dev-dependencies are left out, and a crate used only as a dev-dependency is labelled `(dev-only)`.
- **Transitive reduction:** an edge implied by a longer path is omitted, so the picture shows the layering rather than every direct dependency. The caption records how many edges exist and how many are drawn.
- **Groups:** layer groups come from [groups.toml](groups.toml). A crate that isn't listed falls back to a name-prefix rule (`cimmeria-cell-*`, `cimmeria-base-*`) and then to "Other". When you add a crate that belongs to an existing layer, add it there.

You don't need to run it in a PR: [`tools/docs-gen/regen.py`](../docs-gen/README.md) calls it, and the `regen-docs` workflow reruns that on `main` every six hours and commits the new graph. Run it locally to preview a `Cargo.toml` change. It needs Python 3.11+ (for `tomllib`) and cargo.

The planned target graph for the `cimmeria-services` split is drawn by hand in
[docs/architecture/services-crate-split.md](../../docs/architecture/services-crate-split.md#1-target-crate-map).

## Dependency-direction guard

`direction.py` checks the workspace crate graph against the repo split. A server crate may not depend on a launcher crate, and a launcher crate may depend only on launcher crates and on the shared crates listed in [repos.toml](repos.toml). Each crate's repo is its longest matching path prefix in `repos.toml`.

```bash
python tools/crate-graph/direction.py            # print every violation
python tools/crate-graph/direction.py --check    # exit 1 on a violation not in the baseline
python tools/crate-graph/direction.py --write-baseline   # rewrite direction-baseline.txt
python -m unittest discover -s tools/crate-graph -p "test_*.py"
```

- **Baseline ratchet:** [direction-baseline.txt](direction-baseline.txt) holds today's violations, one `from -> to` per line. `--check` fails only on a violation that is not in it. A baseline line that no longer occurs prints a `stale baseline` warning and does not fail the check, so removing one is a cleanup, not a required step.
- CI runs the tests and `--check` in the `test.yml` workflow.

## Dependency-direction guard

`direction.py` checks the workspace crate graph against the repo split. A server crate may not depend on a launcher crate, and a launcher crate may depend only on launcher crates and on the shared crates listed in [repos.toml](repos.toml). Each crate's repo is its longest matching path prefix in `repos.toml`.

```bash
python tools/crate-graph/direction.py                    # print every violation
python tools/crate-graph/direction.py --check            # exit 1 on a violation not in the baseline
python tools/crate-graph/direction.py --write-baseline   # rewrite direction-baseline.txt
python -m unittest discover -s tools/crate-graph -p "test_*.py"
```

- **Baseline ratchet:** [direction-baseline.txt](direction-baseline.txt) holds today's violations, one `from -> to` per line. `--check` fails only on a violation that is not in it. A baseline line that no longer occurs prints a `stale baseline` warning and does not fail the check.
- CI runs the tests and `--check` in the `test.yml` workflow.
