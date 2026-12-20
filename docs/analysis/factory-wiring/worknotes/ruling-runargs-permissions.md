# Ruling: `runArgs` still skips permission checks (wave 2 review pass 1, Not fixed)

> **Type:** Decision · **Audience:** The orchestrator, packet-coders, packet-reviewers · **Updated:** 2026-12-20
> **Companions:** [packets](../packets.md), [ledger](../README.md), [activation matrix](../../factory-replacement/worknotes/activation-matrix.md)

**Overridden by the owner, 2026-12-20: the flag stays; FW-14 is not built. Kept as the recorded hardening option; reconsider before R2.** The ruling below is an unapplied alternative; the ledger records the owner's call as D-FW27. Its risk statement stands unchanged: the model job holds `CLAUDE_CODE_OAUTH_TOKEN` and reads untrusted issue text, so a prompt injection could read and send out the token; turn limits and job separation do not stop that. It is harmless in R1.5 because the fake model ignores arguments and the real-model job cannot run until `FACTORY_MODEL=claude`.

## Finding

The wave 2 reviewer is right, and the fault is in the ledger, not in a packet.

- `runArgs` (`factory/commands/run.mjs:354-368`, donor port, batch FR-15) passes `--dangerously-skip-permissions` on every model run. The stale donor comment above `compactWindow` (`run.mjs:339-344`) says the owner chose this. That was the donor repository's owner (`_donor/skid-patrol-2219/.claude/rules/ci.md:10`, `docs/factory.md:630`). Cimmeria never adopted it.
- The donor test `factory/tests/factory-1.test.mjs:303-309` pins the flag and forbids `--allowedTools` and `--permission-mode`.
- D-FW17 moved "the CLI isolation flags" to R2. FW-13 then amended matrix row R15-7 to say the flag "is gone" at R1.5, so the two now disagree. No wave 2 packet owns the change.
- Cimmeria's own reviews already ask for an allowlist instead of the flag: [astra-review-4](../../factory-replacement/worknotes/astra-review-4.md) E-R2-1, [astra-review-6](../../factory-replacement/worknotes/astra-review-6.md) F09, [owner answers 2026-12-19](../../factory-replacement/worknotes/owner-answers-2026-12-19.md) and matrix R2-4 (no Bash, WebFetch, WebSearch or MCP for triage).

## Is the flag acceptable?

**In R1.5, yes, it is inert.** The `fake` job spawns node on `factory/cimmeria/fake-model.mjs`, which ignores argv. No CLI is installed in that job, and no model credential is present (`modelCommand` refuses the fake model if one is). The `claude` job is unreachable until the owner sets `FACTORY_MODEL=claude`, and `effects` needs `claude` too (D-FW23).

**In R2, no.** The mitigations the brief lists do not cover the risk:

- The allowlisted environment (FW-10) must keep `CLAUDE_CODE_OAUTH_TOKEN`, so the secret is in the model's own process.
- The input is untrusted public issue text. Prompt injection can drive the model to read `/proc/self/environ` or run `env` through Bash, then send the token out with WebFetch or a shell call, or write it into the structured result, which `effects` publishes in pilot.
- `--max-turns` does not stop this: it takes one or two turns.
- Job separation protects only the GitHub write tokens, which never reach inference. It does not protect the model credential.

With the flag, the only lock between this exposure and a paid run on untrusted input is one owner variable flip. That is too thin for a change this cheap.

## Ruling (D-FW27, architect)

1. **Replace the flag now, in wave 2, before the FW-12 UAT, with a new packet FW-14.** This amends D-FW17. The isolation arguments and the permission allowlist move to R1.5. The pinned plugin, the confirmation against CLI `2.1.353`, the path calibration of R2-4 (deny the runner home outside the checkout) and an isolated `HOME` stay in R2.
2. **The arguments.** `runArgs` passes these in place of `--dangerously-skip-permissions`, as one contiguous run:

   ```text
   --permission-mode default --setting-sources user --settings <abs path of factory/cimmeria/model-settings.json> --strict-mcp-config
   ```

   - `--permission-mode default`: in print mode a tool outside the allowlist is denied, never prompted. This matches the live `senpai-review.yml` precedent on CLI `2.1.302`.
   - `--setting-sources user`: the checkout's project and local settings (and their hooks) do not load. On a fresh runner the user settings are empty. R2's isolated `HOME` makes that a guarantee.
   - `--settings`: one committed, read-only file holds the allowlist (below). It is not passed as `--allowedTools` because path rules such as `Read(//proc/**)` belong in a file that a test can read.
   - `--strict-mcp-config`, with no `--mcp-config`: no MCP server from any config loads.
3. **The settings file** `factory/cimmeria/model-settings.json`, the same for every roster agent:

   ```json
   {
     "permissions": {
       "defaultMode": "default",
       "disableBypassPermissionsMode": "disable",
       "allow": ["Read", "Grep", "Glob", "StructuredOutput"],
       "deny": ["Bash", "Edit", "Write", "NotebookEdit", "WebFetch", "WebSearch", "Agent", "Task", "Read(//proc/**)", "Read(./.git/**)"]
     },
     "disableAllHooks": true,
     "enableAllProjectMcpServers": false
   }
   ```

   The writing roles (implementers, reviewers that edit) fail closed with this file. That is intended: they run at R4, and R4 adds per-role settings. `StructuredOutput` is the tool behind `--json-schema`.
4. **The executor refuses the bypass.** `launch` in `factory/cimmeria/executor.mjs` refuses, before any spawn, an argv that holds `--dangerously-skip-permissions`, `--allow-dangerously-skip-permissions`, any argument matching `/bypassPermissions/i`, a `--permission-mode` whose value is not `default`, or `--mcp-config` (or `--mcp-config=...`). It refuses forbidden arguments only and does not require the isolation arguments, so `AR6.10` and `AR6.8b` (empty argv) keep passing. This is the second lock: a later edit to `runArgs` cannot reach the CLI with the bypass.
5. **Test pins** (in FW-14): every roster agent's `runArgs` has no forbidden argument and holds the isolation run contiguously; the settings file exists and denies Bash, WebFetch, WebSearch and `Read(//proc/**)`, and allows nothing that writes, fetches or runs a shell; the executor refuses the bypass with `MODE_OFF` and spawns nothing. FW-12 then shows the arguments in a real GitHub run, because `fake-model.mjs` logs its argv. That meets R15-7's "shown with the fake binary".
6. **Not an owner decision.** The change narrows what the model may do; it reverses no owner decision. The owner already asked for it (E-R2-8 kept by D-FR50, matrix R2-4). The donor's "owner's choice" was never a Cimmeria decision. No new BlockedDecision.

## Residual risk (stays R2, recorded in the ledger)

- The flags are static-tested only. Nothing has run them against the real CLI. R2 confirms each one against `2.1.353` (does `--strict-mcp-config` also drop plugin MCP servers; do `Grep` and `Glob` honour `Read(//proc/**)`; is `StructuredOutput` the tool name).
- The runner home is not yet denied. Denying `~/**` would deny the checkout under `/home/runner/work`, so R2-4 calibrates it with the isolated `HOME`.

## Fix order

| Step | Who | What |
|---|---|---|
| 1 | orchestrator (or a packet-coder given this section) | Ledger and spec edits in [Ledger edits](#ledger-edits), committed on `factory-wiring/fw-w2` after the current coder finishes |
| 2 | packet-coder | FW-14 below, in worktree `fw-14` branched from the fw-w2 tip that holds step 1 |
| 3 | ops | `merge --no-ff` of `factory-wiring/FW-14-model-isolation` into `factory-wiring/fw-w2`; retire `fw-14` |
| 4 | packet-reviewer | Wave 2 review pass 2 over fw-w2, with FW-14 in scope |

## Ledger edits

Apply exactly; every file is CRLF.

**`docs/analysis/factory-wiring/README.md`**

- Findings table, after finding 16, add:

  ```text
  | 17 | `runArgs` passes `--dangerously-skip-permissions` on every model run, and the donor test pins it. With the OAuth token in the model's environment and public issue text as input, that lets an injected prompt read and send the token. | `factory/commands/run.mjs:354-368`; `factory/tests/factory-1.test.mjs:303-309`; [ruling](worknotes/ruling-runargs-permissions.md) | FW-14 (D-FW27) |
  ```

- Finding 8, Fixed-by cell: `R2 (D-FW17)` becomes `R2 (D-FW17, amended by D-FW27)`.
- D-FW17, Decision cell, append after its last sentence (one space before): `Amended by D-FW27: the isolation arguments and the permission allowlist ship in R1.5 (FW-14); the plugin and the confirmation against 2.1.353 stay in R2.`
- Decisions table, after D-FW26, add:

  ```text
  | D-FW27 | `runArgs` drops `--dangerously-skip-permissions` for `--permission-mode default --setting-sources user --settings factory/cimmeria/model-settings.json --strict-mcp-config`. The settings file allows Read, Grep, Glob and StructuredOutput and denies Bash, edits, web tools, subagents, `/proc` and `.git`. The executor refuses a bypass argument before any spawn. Ships in wave 2 (FW-14), before FW-12. | Decided (architect, 2026-12-20) | Finding 17; R15-7; E-R2-1 | - | [ruling-runargs-permissions.md](worknotes/ruling-runargs-permissions.md) |
  ```

- Packets table, after the FW-11 row, add:

  ```text
  | FW-14 | 2 | Model isolation arguments and permission allowlist | packet-coder | Ready | wave 2 review pass 1 fixes on fw-w2 |
  ```

- FW-12 row, Depends-on cell: `D-FW18; FW-08..FW-11 merged on main` becomes `D-FW18; FW-08..FW-11 and FW-14 merged on main`.
- The paragraph under the packets table: `Wave 2 has 5 (FW-08..FW-10 in parallel, then FW-11, then the UAT FW-12).` becomes `Wave 2 has 6 (FW-08..FW-10 in parallel, then FW-11, then FW-14 (added by D-FW27), then the UAT FW-12).`

**`docs/analysis/factory-wiring/packets.md`**

- The wave 2 merge order becomes `FW-08, FW-09, FW-10, FW-11, FW-14`.
- § Code contract, add: `factory/cimmeria/model-args.mjs` exports `MODEL_SETTINGS` (absolute path string), `MODEL_ISOLATION_ARGS` (frozen string array) and `isolationRefusal(args)` (string or `null`).
- FW-12 Pass list, after the `fake-model:` env bullet, add:

  ```text
  - the `fake-model:` argv holds `--permission-mode default`, `--setting-sources user`, `--settings` and `--strict-mcp-config`, and no `--dangerously-skip-permissions`;
  ```

- Add the FW-14 section from [FW-14 packet](#fw-14-packet) after FW-11, as `### FW-14: model isolation arguments and permission allowlist`.

**`docs/analysis/factory-replacement/worknotes/activation-matrix.md`**, row R15-7, Requirement cell becomes:

```text
Model-process isolation, shown with the fake binary before any real model call: `runArgs` passes `--permission-mode default --setting-sources user --settings factory/cimmeria/model-settings.json --strict-mcp-config` instead of `--dangerously-skip-permissions`; the settings file allows Read, Grep, Glob and StructuredOutput only and disables hooks; the executor refuses a bypass argument; the environment is the allowlist (FW-10, FW-14). The pinned plugin as the only plugin and the confirmation of each flag against CLI 2.1.353 wait for R2 (amended 2026-12-20, factory-wiring D-FW17 and D-FW27).
```

## FW-14 packet

### FW-14: model isolation arguments and permission allowlist

- **Host:** windows. **Agent:** packet-coder. **Wave:** 2. **Branch:** `factory-wiring/FW-14-model-isolation`. **Worktree:** `fw-14`, branched from the `factory-wiring/fw-w2` tip that holds the ledger edits. Run every command as `Set-Location <worktree>; <command>` in PowerShell 7, never Bash.
- **Why:** the model gets the OAuth token in its environment and untrusted issue text as input. `--dangerously-skip-permissions` lets an injected prompt read and send the token. D-FW27 replaces it ([ruling](ruling-runargs-permissions.md)).
- **Files:**
  - new `factory/cimmeria/model-args.mjs`
  - new `factory/cimmeria/model-settings.json`
  - edit `factory/commands/run.mjs` (the import, `runArgs` and the comment above `compactWindow` only)
  - edit `factory/cimmeria/executor.mjs` (`launch` only)
  - edit `factory/tests/factory-1.test.mjs` (the one donor case at lines 303-309 only)
  - edit `factory/upstream/manifest.json` (add `localChanges.L14` only; this waives rule 7 for this one key)
  - the batch files that `record-local` rewrites (`factory/upstream/batches/FR-15.json`, `FR-19.json`); never hand-edit them
  - new `factory/tests/cimmeria/run-args-isolation.test.mjs`
  - edit `docs/architecture/factory.md` (three lines named in step 7)
- **Contract:**
  - `MODEL_SETTINGS = fileURLToPath(new URL('./model-settings.json', import.meta.url))`.
  - `MODEL_ISOLATION_ARGS = Object.freeze(['--permission-mode', 'default', '--setting-sources', 'user', '--settings', MODEL_SETTINGS, '--strict-mcp-config'])`.
  - `isolationRefusal(args)` returns `null` or a string naming the first forbidden argument. Forbidden: `--dangerously-skip-permissions`, `--allow-dangerously-skip-permissions`, any argument matching `/bypassPermissions/i`, `--permission-mode` followed by anything but `default` (or `--permission-mode=` with another value), `--mcp-config` and `--mcp-config=...`. An empty argv returns `null`.
- **Steps:**
  1. Write `model-settings.json` exactly as in [Ruling](#ruling-d-fw27-architect) item 3 (LF, two-space indent, final newline).
  2. Write `model-args.mjs` per the Contract, with a three-line header comment naming D-FW27.
  3. `run.mjs`: import `MODEL_ISOLATION_ARGS` from `'../cimmeria/model-args.mjs'`. In `runArgs`, replace the line `'--dangerously-skip-permissions',` with `...MODEL_ISOLATION_ARGS,`; change nothing else in the array. Replace the comment at lines 339-344 ("Runs skip permission checks: the owner chose this ...") with: `// Model runs take the isolation arguments of cimmeria/model-args.mjs: a read-only allowlist,` / `// no project settings, hooks or MCP servers (D-FW27). Compaction window per model follows.` Keep any sentence of the old comment that describes `compactWindow` itself.
  4. `executor.mjs` `launch`: import `isolationRefusal` from `'./model-args.mjs'`. After the `command.refused` block, add the block below, the same shape as the one above it. The file stays under 120 lines.

     ```js
     const isolation = isolationRefusal(args);
     if (isolation) {
       const refused = { code: 'MODE_OFF', reason: `model isolation: ${isolation}` };
       return { error: new PolicyRejection(refused), refused };
     }
     ```

  5. `factory-1.test.mjs`, the case at line 303: rename it to `'factory runs pass the isolation arguments, model, effort and schema'`; change line 305 to `assert.ok(!args.includes('--dangerously-skip-permissions'));`; change line 307 to `assert.ok(!args.includes('--allowedTools') && args[args.indexOf('--permission-mode') + 1] === 'default');`. Leave lines 306 and 308 as they are.
  6. Parity. Add to `factory/upstream/manifest.json` `localChanges`, after `L13`: `"L14": "commands/run.mjs: runArgs passes the model-isolation arguments of cimmeria/model-args.mjs instead of --dangerously-skip-permissions, and tests/factory-1.test.mjs asserts them in the donor case that pinned that flag (FW-14, D-FW27)"`. Then run, one at a time:
     - `node factory/upstream/sync.mjs record-local --dest factory/commands/run.mjs --id L14 --why "FW-14 (D-FW27): runArgs passes the model-isolation arguments instead of --dangerously-skip-permissions"`
     - `node factory/upstream/sync.mjs record-local --dest factory/tests/factory-1.test.mjs --id L14 --why "FW-14 (D-FW27): the donor runArgs case asserts the isolation arguments instead of the skip flag"`
     - `node factory/upstream/sync.mjs check`, which must pass.
  7. `docs/architecture/factory.md` (CRLF; keep it CRLF):
     - The module table row for `executor.mjs` (line 43): before its closing pipe, append `; refuses a permission-bypass argument (D-FW27)`. Add this row after it:

       ```text
       | `model-args.mjs`, `model-settings.json` | The model isolation arguments and the read-only permission allowlist every model run takes (FW-14, D-FW27) |
       ```

     - Line 337: `L6 to L13` becomes `L6 to L14`, and append this sentence at the end of the line:

       ```text
       L14 is the model isolation in `commands/run.mjs` (FW-14): `runArgs` passes the arguments of `cimmeria/model-args.mjs` instead of `--dangerously-skip-permissions`, and the donor case in `tests/factory-1.test.mjs` asserts them.
       ```

     - § Gaps, after the `agentEnv` bullet (line 371), add:

       ```text
       - `runArgs` passes `--permission-mode default`, `--setting-sources user`, `--settings` with `cimmeria/model-settings.json` and `--strict-mcp-config` instead of `--dangerously-skip-permissions`, and the executor refuses a bypass argument (FW-14, D-FW27). Static-tested and shown in argv by the fake model; never run against the real CLI. R2 confirms each flag against 2.1.353 and denies the runner home.
       ```

     - Line 384: `E-R2-1 (plugin and pinned triage role), E-R2-2 (allowlisted model environment)` becomes `E-R2-1 (plugin and pinned triage role; the isolation arguments are built in FW-14), E-R2-2 (allowlisted model environment: built in FW-10; the isolated home is left)`.
- **Test (unit), `factory/tests/cimmeria/run-args-isolation.test.mjs`**, test names prefixed `FW14.`:
  - `FW14.1` For each `[agent, entry]` of `ROSTER` (`../../lib/routes.mjs`), skipping `entry.lane === 'cloud'`: `runArgs(agent, {}, {}, '{}')` gives `isolationRefusal(args) === null`, no `--dangerously-skip-permissions`, and `MODEL_ISOLATION_ARGS` as a contiguous slice (find the index of `--permission-mode` and compare the slice).
  - `FW14.2` `existsSync(MODEL_SETTINGS)`; the parsed file's `permissions.deny` includes `Bash`, `WebFetch`, `WebSearch`, `Agent` and `Read(//proc/**)`; `permissions.allow` is exactly `['Read', 'Grep', 'Glob', 'StructuredOutput']`; `disableAllHooks === true`; `permissions.disableBypassPermissionsMode === 'disable'`.
  - `FW14.3` `isolationRefusal` table: `[]` and `MODEL_ISOLATION_ARGS` give `null`; `['--dangerously-skip-permissions']`, `['--allow-dangerously-skip-permissions']`, `['--permission-mode', 'bypassPermissions']`, `['--permission-mode', 'acceptEdits']`, `['--permission-mode=plan']`, `['--mcp-config', 'x.json']` and `['--mcp-config=x.json']` each give a string.
  - `FW14.4` The executor refuses the bypass and spawns nothing. Copy the pattern of `AR6.8b` in `review6-boundary.test.mjs` (its `TRIAGE`, `SUBJECT` and `BOT` helpers too): `setModelExecutor(null)`, `CLAUDE_BIN` pointed at a stub that writes a marker file, `grantModelRun(key)`, then `spawnModel(key, ['-p', '--dangerously-skip-permissions'], {}, TRIAGE())`. Assert `refused.code === 'MODE_OFF'`, a reason starting `model isolation:`, and no marker file. On Windows the shell stub cannot run, so the code and reason assertions carry the revert proof there. Restore `CLAUDE_BIN` and the previous executor in `finally`.
  - **Revert proof:** put `'--dangerously-skip-permissions',` back in `runArgs` and `FW14.1` fails; remove the `isolationRefusal` call from `launch` and `FW14.4` fails. Name both failing assertions in the commit body.
- **Checks:** `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/run-args-isolation.test.mjs`; `node --test --import ./factory/tests/setup.mjs factory/tests/factory-1.test.mjs`; `npm run test:factory` (0 fail; paste tests, pass and skip totals: the skip count must stay what it was at your base); `node factory/upstream/sync.mjs check`; `npx markdownlint-cli2 --no-globs docs/architecture/factory.md`; `git diff --stat` (a docs file showing every line changed means it lost CRLF).
- **Rules this packet carries:**
  1. Edit only the files under **Files**; anything else is `blocked reason=scope`.
  2. `node:test` files go under `factory/tests/cimmeria/`.
  3. The new test fails when the change is reverted; name the failing assertions in the commit body.
  4. Soft cap 500 lines, hard cap 700 (`run.mjs` is 452 today). `factory/**` is LF; `docs/**/*.md` is CRLF.
  5. Never touch `policy.json`, `CODES`, the trace goldens, `factory/tests/fixtures/**` or any manifest key except `L14`. Never touch `_donor`.
  6. Never change GitHub settings or run a `gh` write command. Never push, stash or run `git worktree prune`.
  7. A failing test you did not write is `blocked reason=conflict`. A failing check of yours after two fix attempts is `failed`.
  8. Never run `cargo`. Nothing here compiles Rust.
  9. Commit with explicit paths only, in the foreground, with the trailers from [packets.md](../packets.md) § Dispatch rules.
- **Commit:** `fix(factory): run the model with an allowlist instead of skipping permission checks (FW-14)`.
- **Return:** `FW-14 <done|blocked|failed> <sha|-> -`.
