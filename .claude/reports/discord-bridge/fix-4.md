# discord-bridge fix-4

N1-N6 applied. One deviation: N1's helper name `newest` collides with an existing `const newest` in watch-lib.mjs poll(); renamed to `lastN`, behavior as written.

- N1: flood guard tiers; 2 new tests fail before (kept 15 / authorized id missing), pass after.
- N2: canary prompt, scoring, README text; stand-in outputs give 2 (marker), 2 (READ without marker), 0 (4 DENIED + DOCS-OK), 3 (3 DENIED).
- N3: INFO_ASK; 3 new assertions failed before, pass after.
- N4: requestText moved into the events JSON; agent file + sync.py done; prompt no longer interpolates it outside EVENTS.
- N5: drain counts planPosts(events).length; new assertion (2 timestamps) failed before, passes after.
- N6: README and SKILL text; no 'ends with REQUEST' match; sync.py --check ok.

Checks: npm test 57 tests, 57 pass, 0 fail (before the fixes: 4 fail with the new tests); ParseFile watch.ps1 0 errors; regen.py --check --skip-crate-graph current; sync.py --check current. Not run: live Discord, real claude, -Canary.