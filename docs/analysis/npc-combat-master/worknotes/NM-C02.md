# NM-C02 worknote (binding registry, docs only)

Status: done in session 2 (continuation 2 of 3). Branch `npc-combat-master/NM-C02`, worktree `nm-c02`, base `db93bfe41` (equal to `origin/main`).

## Done

- `docs/analysis/npc-combat-master/registry/bindings-mechanical.md` (148 lines, sections 1 to 5). Written in session 1, CRLF.
- `docs/analysis/npc-combat-master/registry/id-block-check.md` (session 2). Result: every C3 block (NM-D13 to NM-E15, event sets 1615-1699, sequences 3125-3299) is free on HEAD, `origin/main` and all seven `npc-combat-master/*-integration` refs. Nearest used ids: event sets 1614 and sequences 3124 (`creature_v2_events.sql`), outside the blocks. The command, the refs and their SHAs are recorded in the file; NM-C13 re-runs the command at its own start.

## Left

Nothing in the packet. The commit and the report are the last steps of session 2.

## Next step

None for NM-C02. Feeds NM-C13, NM-K08, NM-C12 and the contract C3 packets, which trust `id-block-check.md`.

## Last check

Docs-only packet: no lane check. CRLF checked with `git ls-files --eol` on both registry docs and this worknote.

## Notes

- Schema verified before the id scan: `event_sets_sequences` holds `event_set_id` and `sequence_id`; `sequences_nvp` has no event-set column.
- The first scan's column use is superseded by the schema-checked scan in `id-block-check.md`.
- TEST ONLY / NOT TESTED LIVE. Nothing here is live-verified.
