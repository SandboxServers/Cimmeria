# NPC roster tools

`coverage_check.py` checks that every `entity_templates` id has exactly one roster owner, a matrix row and an audit entry. It implements contract C13 in [work-packets.md](../../docs/analysis/npc-combat-master/work-packets.md), amended by [NM-E10.md](../../docs/analysis/npc-combat-master/worknotes/NM-E10.md). CI runs the tests in the `contracts` job; a PR that edits `registry/` or a `completion-matrix-*.md` under `docs/analysis/npc-combat-master/` counts as code, so the check runs on it.

| File | Entry point |
|---|---|
| `coverage_check.py` | `python -I tools/npc-roster/coverage_check.py [--root <repo>] [--require-audits] [--json]`; exit 0 clean, 1 findings, 2 usage or read error |
| `test_coverage_check.py` | `python -m unittest discover -s tools/npc-roster -p "test_*.py"` |
