# Wave D3 fix 1: completion check for 1397

Result: not tested (docs and Python checker only; no game run).

## Cause
`test_completion_check.RepoCompletionTests.test_repo_completion_is_clean` returned four findings, all matrix/dossier drift from merging waves, none a checker bug:
1. completion-missing 1397: NM-D11 added the audit row for 1397 to registry/roster-owners.md, but registry/npc-completion.md had no row.
2. completion-dossier 79: the Titan dossier npc/straegis-titan-79.md (NM-D34-T1, #2191) was not linked from row 79.
3. completion-follow-up 79: row 79 follow-up was none while the dossier has a deficiency table.
4. completion-deficiency 79: dossier line 341 used `approved reconstruction D-NX3 ...`; the checker (and NM-D34) only accepts `approved reconstruction D-NM<n>`. D-NX3/D-NX5 are NPC v1.1 decisions, so the cell is now `excluded: approved reconstruction D-NX3 (...) and D-NX5`.

## Files
- docs/analysis/npc-combat-master/registry/npc-completion.md: added row 1397 (mirrors 211, owner NM-E04); row 79 links the dossier and lists follow-ups.
- docs/analysis/npc-combat-master/npc/straegis-titan-79.md: line 341 disposition form.
Both stay CRLF. Checker unchanged. The "239 rows" prose in npc-completion.md was not touched.

## Output
Before: FAILED (failures=1), 4 findings above (19 tests).
After: npc-roster 46 tests OK (CI step); docs-gen 29 OK; token-profile 601 OK; telemetry-coverage 12 OK.
Not completed locally: tools/build-lane tests (over 400 s, stopped); ability_mechanics unittest output ended in generator "wrote" lines, no failure shown; the --check scripts were not run.