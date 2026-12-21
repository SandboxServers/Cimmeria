# Ruling: W4-05 triage stop vs rate-limit deferral (D-FW59)

Architect, 2026-12-20. Brief: coder report `W4-05-coder-2.md` (blocked, conflict: N1, N4, AR3.6 fail).

## Ruling

Option (a), narrowed. A triage run whose issue read fails on a GitHub rate limit stops with exactly `deferred: API budget exhausted` (the reason `run-gate.mjs` already gives, so `stop-report.mjs` classes it `github_rate_limited` and `apply` treats it as a pre-model deferral). Any other unreadable issue still stops triage with `could not read issue #N to check its contract: ...`. Both paths stop before the model, so D-FW52 holds: triage never runs on unfiltered comments and fails closed. Implementers keep their current behaviour (out of scope). The three existing tests are not re-spec'd; they become the revert guard for the deferral branch.

Why not fall through to `runGate` on a rate limit (the old path): if the budget recovers between the read and the gate, triage would run with no context and read the issue itself, unfiltered. That is fail-open.

## Exact edits (worktree `w4-05`; same files as the packet, nothing else)

1. `factory/commands/run.mjs`, a fourth place (this ruling allows it): after the `triage-context.mjs` import add
   `import { isRateLimit } from '../cimmeria/pause.mjs';`
2. `factory/commands/run.mjs`, the `catch (e)` of the issue read (now lines 176-179). Insert one line directly above the existing `if (IMPLEMENTERS.includes(agent) || agent === 'triage') return stop(...)` line, which stays as written:
   `if (agent === 'triage' && isRateLimit(e)) return stop('deferred: API budget exhausted');`
   Do not call `setOutput('rejected', ...)`: a budget stop is not a rejection (N1 asserts this).
3. `factory/upstream/batches/FR-15.json`: run `git -C C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\w4-05 checkout HEAD -- factory/upstream/batches/FR-15.json`, then re-run packet step 3 after edits 1-2 with the why suffix `'; triage keeps only approver and factory comments, is project-only, and stops when its issue cannot be read; a rate-limited read defers (D-FW52, D-FW59)'`. Then `node factory/upstream/sync.mjs check`.
4. `factory/tests/cimmeria/triage-context.test.mjs`:
   - Static pin: also require the text `agent === 'triage' && isRateLimit(e)`.
   - New case `triage stops when its issue cannot be read (not a rate limit)`: import `{ freshState, session }` from `./review2-helpers.mjs`; `const s = await session(freshState())`; `await s.route()`; `delete s.fake.state.issues['12']`; `const r = await s.run()`; assert `r.models === 0` and `r.stop` matches `/^could not read issue #12 to check its contract: .*404/`; `await s.close()` in `finally`.

## Tests

- Unchanged and must pass: `review2-probes.test.mjs` N1 and N4, `review3-meter.test.mjs` AR3.6. Revert guard for edit 2: delete that line and all three fail (observed in coder-2's run).
- Revert guard for the fail-closed stop: drop `|| agent === 'triage'` and the new 404 case fails (the stop becomes a `deferred: claim unreadable` or later reason), and the static pin fails.
- Checks: the packet's three checks; `npm run test:factory` must end `# fail 0`. Commit with the packet's message.
