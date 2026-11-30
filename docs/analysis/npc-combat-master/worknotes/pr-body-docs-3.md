## NPC combat master: respec of three packets

After PR #2102 merged, a spec re-check found three packets that were not dispatchable as written. This PR rewrites them so each is self-contained and testable.

- NM-C01, NM-C02 (wave C1) and NM-D06 (wave D1) rewritten in `work-packets-c1.md` and `work-packets-d1.md`.
- README status rows updated; new owner-visible decision D-NM27 recorded (pending).
- `RESUME.md` refreshed.

Docs only; no runtime change, no tests owed. `test_ledgers.py` passes.

The commit trailer names Claude Opus 5.5 because Opus wrote it; that is truthful attribution.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_015Wz3WhYcKj3JMefK5GHCXr
