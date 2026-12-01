# NM-E10 ruling 1 applied

All 8 items applied. Lane: 19 npc-roster tests OK; coverage_check exit 0; help shows 'also check audit headings'; ci-runners 11 OK; pattern check [True, True, False, False, False].

Revert proofs: (1) faction-10 branch -> 'if False:' fails only test_not_npc_world_object_hostile_faction_is_reported; coverage_check.py restored, hash matches pre-change (CB206697...ADB47). (2) npc-roster step deleted from test.yml fails test_contracts_run_in_parallel_and_remain_gating; test.yml restored, hash matches (DC7EE0B0...48F5).

TEST ONLY / NOT TESTED LIVE: the test.yml filter change is verified by the pattern check only, not a real CI run. tools/README.md untouched; regen.py --check not run.
