# Event factory

The event factory is a set of GitHub Actions workflows that pick up labelled issues, run one agent stage on each
(Triage first), and record the result as labels and a comment. A Dispatcher workflow owns admission, the concurrency
limit and the daily cap. Its state is kept in labels, so the factory needs no database.

Entry point: `python tools/factory/factory.py <command>`. Every command prints a last stdout line
`status=<ok|skip|error> key=value ...`.

| Command | Purpose |
|---|---|
| `route` | Route an issue event to the right stage |
| `admit` | Start queued issues while slots are free |
| `release` | Free the slot of a finished run |
| `sweep` | Free slots whose runs have already ended |
| `close` | Close the issue of a merged pull request |
| `sync-labels` | Compare the repository labels with `labels.json` |
| `prepare` | Write the stage context for an issue |
| `stub` | Write the dry-run stage output |
| `apply` | Apply a stage's proposals to the issue |
| `finish` | Turn gh aw agent output into proposals and outcome |
| `lockguard` | Check a compiled gh aw lock |
| `research` | Run a research probe on the workstation |
| `loop-lint` | Check the workflow loop graph |
| `breaker-check` | Check and trip the circuit breaker |
| `watchdog` | Check that the factory is still alive |

Run the tests from the repository root (no network, no `gh`):

```text
python -m unittest discover -s tools/factory -p "test_*.py" -v
```

Design and decisions: [design note](../../docs/analysis/event-factory/design.md)
