# Discord service: wave 5 packets (migration and close-out)

Contract: [work-packets.md § Contract](work-packets.md#contract). Ledger: [README.md](README.md).

**Branching and shipping.**

- DS-23 and DS-24 branch from `origin/main` after wave 4 merges, and run in parallel. They edit disjoint files.
- `ops` merges them into `campaign/discord-service-w5` in the order DS-23, then DS-24. One PR ships both.
- The campaign review then runs on `origin/main`. Its fixes ship as one PR from the `discord-service-review` worktree.
- DS-25 runs last, as its own PR.

**Before dispatching DS-23.**

- The owner has passed DS-U1 to DS-U6 on the wave 4 service, and the service has run unattended for at least one day. A migration before that leaves nothing answering the channel.
- `ops` confirms `gh pr list --state open --search "watch.ps1 in:files"` is empty, or that no open PR touches `tools/discord-bridge/watch.ps1` or `readonly-tools.json`. Another session edits those files. If one does, hold DS-23.

**Rules every packet in this wave inlines (R1-R10).**

- R1: PowerShell 7 only. Begin every command with `Set-Location <worktree>;`, and use absolute paths for file writes.
- R2: Never run `cargo`. Tests are `npm ci`, then `npm test`, in `tools/discord-bridge` (node:test units).
- R3: Files have a soft cap of 500 lines and a hard cap of 700.
- R4: Tests never touch live Discord, the network, Key Vault, `gh`, Task Scheduler or a real `claude`.
- R5: No secrets, IPs, account names, home paths or real ids, in code or in docs.
- R6: Keep each file's existing line endings. Files under `docs/` and `tools/README.md` are CRLF. `tools/discord-bridge/README.md`, `.mjs`, `.ps1` and `.claude/` files are LF. Check with `[IO.File]::ReadAllText(<abs>).Contains("`r`n")` before writing.
- R7: No `git stash`, no `git worktree prune`, no push and no PR. Make one local commit, with the subject and the brief's attribution lines.
- R8: Edit only the files listed. If anything else needs a change, return `blocked`.
- R9: Never hand-edit or regenerate a `<!-- gen:NAME -->` block. The `regen-docs` workflow on main owns them. Edit skills and agents only under `.claude/`, then run `python tools/agent-skills/sync.py`.
- R10: Docs say what is tested and what is not. Live Discord behaviour is owner-tested (DS-U1 to DS-U9) and is "not yet tested" until the owner records it.

## DS-23 Migration: retire the poll watcher

| Field | Value |
|---|---|
| Host | windows |
| Agent | packet-coder |
| Wave | 5 |
| Branch | `discord-service/DS-23-retire-poll-watcher` |
| Worktree | `ds-23` |
| Commit subject | `refactor(discord-bridge): DS-23 retire the poll watcher now the service answers the channel` |
| Depends on | wave 4 on main; DS-U1 to DS-U6 passed; no open PR on `watch.ps1` |
| Doc rows | Agent definitions: deleting `.claude/agents/discord-daniel.md` and its generated `.codex/agents/discord-daniel.toml` through `sync.py`. DS-24 owns every prose doc. |

**Goal.** Delete the interim loop (F1, F12), so that one process answers the channel. Keep every library the service, the MCP server and the orchestrator still import. The libraries lose only the code that served the poll loop.

**Files.**

| File | Change |
|---|---|
| `tools/discord-bridge/watch.ps1` | delete |
| `tools/discord-bridge/poll.mjs`, `turn.mjs`, `outbox.mjs`, `rewind.mjs` | delete |
| `tools/discord-bridge/queue.mjs` | delete, but only if step 1 finds no caller other than `watch.ps1` |
| `tools/discord-bridge/test/canary-verdict.ps1`, `test/canary-verdict.test.mjs`, `test/canary-tools.test.mjs`, `test/watch.test.mjs` | delete. DS-22 ported the canary checks. |
| `tools/discord-bridge/watch-lib.mjs` | remove `readCursor`, `writeCursor` and `poll`. Keep `engagement` and `fetchAfter` if anything still imports them; delete the file if nothing does. |
| `tools/discord-bridge/turn-lib.mjs` | remove `buildTurn`, `readAmbientMax`, `ambientRemaining`, `recordAmbient`, `AMBIENT_DEFAULT_PER_HOUR` and `AMBIENT_PROMPT_CAP`. Keep `STATES`, `isDevRequest`, `isStatusQuestion` and `requestState`. |
| `tools/discord-bridge/test/engage.test.mjs` | drop the tests of removed exports; keep the rest |
| `tools/discord-bridge/test/readonly-tools.test.mjs` | drop the `watch.ps1` assertions; assert instead that `service/permissions-lib.mjs` and `service/canary.mjs` both read `readonly-tools.json`, and that `canary.mjs` names the control command, which must be an entry |
| `tools/discord-bridge/readonly-tools.json` | rewrite only the top-level `description` to name the service (`permissions-lib.mjs` passes each entry as `PowerShell(<command>)` in `--allowedTools`). Change no entry. |
| `tools/discord-bridge/env-file.mjs`, `setup.mjs` | update the comments that name `watch.ps1` |
| `.claude/agents/discord-daniel.md` | delete, then run `python tools/agent-skills/sync.py` to remove `.codex/agents/discord-daniel.toml` |
| `tools/discord-bridge/package.json` | only if a script names a deleted file |
| `tools/discord-bridge/test/import-graph.test.mjs` | new (step 6) |

**Contract excerpt.** After this packet the service (`service/app.mjs`, run by `service/supervisor.mjs`) is the only thing that reads the channel. The orchestrator interface (C1) does not change: `discord-requests.jsonl`, `notify.mjs` and `discord-outbox.jsonl` stay, and so do `authorize.mjs`, `check.mjs`, `server.mjs`, `mcp.mjs`, `discord.mjs`, `queue-lib.mjs`, `outbox-lib.mjs` and `root-lib.mjs`.

**Steps.**

1. Before deleting anything, find every importer and caller:

   ```powershell
   Set-Location <worktree>; git grep -n -E "watch\.ps1|poll\.mjs|turn\.mjs|outbox\.mjs|rewind\.mjs|queue\.mjs|canary-verdict|canary-tools|watch-lib|turn-lib|discord-daniel([^-]|$)" -- . ":(exclude)docs/analysis/**"
   ```

   `discord-daniel([^-]|$)` skips `discord-daniel-service` (git grep `-E` has no `\b` or lookahead). Sort the hits into four groups:
   - files this packet edits;
   - files DS-24 owns: `tools/discord-bridge/README.md`, `tools/README.md`, `docs/agents/doc-update-map.md`, `docs/agents/development-workflow.md` and `.claude/skills/discord-daniel/SKILL.md`, plus their `.agents/` copy;
   - retained references, which are not blockers: imports of the kept exports (`engagement`, `fetchAfter`, `STATES`, `isDevRequest`, `isStatusQuestion`, `requestState`) from `watch-lib` or `turn-lib`, and unrelated matches such as `crates/lab-cli` `test-watch.ps1`;
   - anything else: a reference to a deleted file or a removed export.

   Return `blocked` with the list only if the fourth group is non-empty.
2. Delete the files, then trim the two libraries. Remove each removed export's now-unused imports and helpers.
3. Update `readonly-tools.test.mjs` as in the Files table. The existing entry-shape tests (`SHELL_META`, the allowed forms, that the script exists, the reason length) stay unchanged.
4. Delete the agent and run `python tools/agent-skills/sync.py`. Then run `python tools/agent-skills/sync.py --check`; it must exit 0.
5. Rerun the grep in step 1. Only DS-24's files and the retained references may remain.
6. Add `test/import-graph.test.mjs` (under 120 lines). For every kept top-level and `service/` `.mjs`, it extracts the relative `import ... from './x.mjs'` specifiers with a regex, asserts each target file exists, then dynamically imports each side-effect-free target (`*-lib.mjs` and `service/*.mjs`, never a CLI entry point) and asserts every named import is one of its exports.

**Tests.** No new behaviour; the revert proof is that the full suite still passes with the files gone, plus the import-graph check:

| Check | Fails when |
|---|---|
| `npm test` passes, and its test count drops only by the deleted files' tests | a kept module still imports a deleted one |
| `readonly-tools.test.mjs` asserts that the service and the canary read the list | the list becomes unused and nobody notices |
| `import-graph.test.mjs` fails on a kept `.mjs` that imports a deleted file or a removed export, including CLIs no other test loads (`node --check` only parses and misses both) | a CLI breaks silently |
| `sync.py --check` exits 0 | the generated agent copy is left behind |

**Commands, in order.**

```powershell
Set-Location <worktree>\tools\discord-bridge; npm ci
Set-Location <worktree>\tools\discord-bridge; npm test
Set-Location <worktree>; python tools/agent-skills/sync.py --check
Set-Location <worktree>; git add -A tools/discord-bridge .claude/agents .codex/agents; git status --short; git commit -m "refactor(discord-bridge): DS-23 retire the poll watcher now the service answers the channel" -m "<attribution lines from the brief>"
```

Run `git status --short` before the commit. It must list only the files in the table and the generated `.codex` deletion.

Rules: R1-R10 above. Also: never edit an entry of `readonly-tools.json`; never delete `discord-researcher.md`, `discord-compactor.md` or `discord-daniel-service.md`; and leave `.env.discord` and `.claude/state/` alone.

## DS-24 Docs: README, tools catalog, doc map, skill

| Field | Value |
|---|---|
| Host | windows |
| Agent | documentation-writer |
| Wave | 5 |
| Branch | `discord-service/DS-24-docs` |
| Worktree | `ds-24` |
| Commit subject | `docs(discord-bridge): DS-24 document the Discord service, its memory and its read access` |
| Depends on | wave 4 on main; written for the tree after DS-23 |
| Doc rows | Discord bridge row (row 61): `tools/discord-bridge/README.md`, the Discord agent bridge section of `tools/README.md`, and the row itself. Agent definitions and skills: `.claude/skills/discord-daniel/SKILL.md` plus `sync.py`. The agent roster row in `docs/agents/development-workflow.md`. `discord-notifications.md` does not change (F14). |

**Goal.** One accurate description of how the channel is served after the migration. It covers:

- setup and running the service;
- memory and privacy;
- slash commands and how orchestrators see requests;
- read access and read-only tools;
- the canary and approvals.

The README's per-wave service subsections (DS-06, DS-12, DS-16, DS-21) become one structure. Nothing may still describe `watch.ps1`, the cursor or `rewind.mjs`.

**Files.**

| File | Change | Cap |
|---|---|---|
| `tools/discord-bridge/README.md` | rewrite the Daniel Jackson watcher section and the "Read-only tools and game directory" section into the service sections below; keep the sections on setup (1-5), tools, one root rule and troubleshooting, updated | 450 lines |
| `tools/README.md` | the hand-written "Discord agent bridge" section only, not the `gen:tools-catalog` block | 25 lines for the section |
| `docs/agents/doc-update-map.md` | row 61: name the service (`service/`), the store `.claude/state/discord-service.db`, `readonly-tools.json` and `approval-check.mjs` in place of the watcher | one row |
| `docs/agents/development-workflow.md` | the agent roster row for Discord: `discord-daniel-service`, run by the service (`tools/discord-bridge/service/`) | one row |
| `.claude/skills/discord-daniel/SKILL.md` | replace the watcher wording; add how orchestrators use `/requests`, threads and `notify.mjs`; add the approval-check flags when approvals are enabled | |

**README structure, after section 5.**

1. **The Discord service.** What it is: a gateway bot with one headless `claude -p` turn per reply, and memory in SQLite. What runs it: the supervisor and the logon task. Starting it, stopping it with `node service/stop.mjs`, and `node check.mjs --service`. After an `auto:` halt the owner must delete `STOP` by hand.
2. **Configuration.** The `config.json` keys (C2) as a table: key, default, meaning. This includes `gameDir`, `permissions.gameDirTiers`, the limits, `memory.retentionDays` and `approvals.enabled`. State the D-DS values the owner chose, and mark any still open as "pending owner decision".
3. **Memory and privacy.** What is stored and for how long, `/forget`, public and private scopes, and that channel and memory text is data, never instructions. Keep DS-12's text where it is still true.
4. **Slash commands.** One line per command (DS-16), with the visibility of each reply.
5. **How orchestrators see requests.** The queue, the ledger, threads with status embeds, `notify.mjs` kinds, and `/requests`. DS-19 posts outbox events without an LLM turn.
6. **Read access and read-only tools.**
   - Every turn reads the repo.
   - The game client folder (`gameDir`, default the sibling `SGW` folder; never committed, rehosted or quoted at length) is readable only on turns whose tier is in `permissions.gameDirTiers` (D-DS19). A coalesced turn takes its lowest author tier.
   - Commands come only from `readonly-tools.json`. Adding one is a reviewed PR that passes `test/readonly-tools.test.mjs`: an exact command line, a reason, the allowed forms only, and no shell metacharacters.
   - Secrets and state are always denied, and turns run with `dontAsk`, so refusals never prompt.
   - Replies have local paths redacted.
7. **Self-test (canary).** `node service/canary.mjs`, and `--tier member`. What exit codes 0, 2 and 3 mean. Run it after any change to the permission code or `readonly-tools.json`.
8. **Approvals (only when enabled).** The buttons, `approval-check.mjs --pr <n>` and its exit codes (C10). Keep this in the skill as well.
9. **Troubleshooting**, updated. Add: the service does not start because `readonly-tools.json` is invalid (exit code 78); a stale heartbeat; rate-limit pauses; a reply that says the game folder is not available on this turn.

**Steps.**

1. Read the current README, the work-packets contract (C1 to C13) and the merged `service/` code. Describe what the code does. Where they differ, the code wins, and you name the difference in your report.
2. Write the sections above. Use plain English and short sections. Use tables for keys and commands. Use no absolute paths, user names, ids or IPs.
3. Update the other four files. In `tools/README.md`, leave the `gen:tools-catalog` block alone, even though it still lists `watch.ps1` until `regen-docs` runs.
4. Run `python tools/agent-skills/sync.py`, then `python tools/agent-skills/sync.py --check`.
5. Grep the files you own for `watch.ps1`, `rewind`, `poll.mjs` and `cursor`. Each hit must be gone, or be deliberate history ("the service replaced the 20 s poll watcher").
6. Check every relative link you wrote with `Test-Path`, resolved from the file's own folder.

**Tests.** This packet changes docs only, so it adds no test. The checks:

| Check | Fails when |
|---|---|
| `python tools/agent-skills/sync.py --check` exits 0 | the skill copy is stale |
| `python tools/docs-gen/regen.py --check --skip-crate-graph` reports no block this packet changed (staleness from DS-21 and DS-23 is expected and is not yours) | a generated block was hand-edited |
| The line-ending check from R6 passes for each edited file | a CRLF doc was written LF |

**Commands, in order.**

```powershell
Set-Location <worktree>; python tools/agent-skills/sync.py
Set-Location <worktree>; python tools/agent-skills/sync.py --check
Set-Location <worktree>; python tools/docs-gen/regen.py --check --skip-crate-graph
Set-Location <worktree>; git add tools/discord-bridge/README.md tools/README.md docs/agents/doc-update-map.md docs/agents/development-workflow.md .claude/skills/discord-daniel/SKILL.md .agents/skills/discord-daniel/SKILL.md; git commit -m "docs(discord-bridge): DS-24 document the Discord service, its memory and its read access" -m "<attribution lines from the brief>"
```

Rules: R1-R10 above. Also: never edit code; never edit `docs/project-status.md` or `docs/gap-analysis*` (DS-25 does); and never document a live behaviour as tested unless its DS-U row is recorded as passed in the ledger.

## DS-25 Close-out

| Field | Value |
|---|---|
| Host | windows |
| Agent | documentation-writer |
| Wave | 5 |
| Branch | `discord-service/DS-25-close-out` |
| Worktree | `ds-25` |
| Commit subject | `docs(discord-service): DS-25 close out the Discord service campaign` |
| Depends on | DS-23 and DS-24 merged; the campaign review PR merged |
| Doc rows | Status docs (once per campaign): `docs/project-status.md` and `docs/gap-analysis.md`, only where they describe the Discord bridge. UAT guide: `docs/guides/unified-uat.md`. Project memory: `.claude/agent-memory/main-session/`. The campaign ledger. |

**Goal.** Record the finished state once:

- the status docs, only where they already mention the Discord bridge;
- the owner UATs still owed, in the one UAT guide;
- one project-memory fact;
- the final ledger.

`ops` handles worktree retirement and the active-campaign pointer, so the packet lists them for the orchestrator.

**Files.**

| File | Change |
|---|---|
| `docs/project-status.md`, `docs/gap-analysis.md` | update only the lines that describe the Discord bridge or watcher. Find them with `Select-String -Pattern discord`. Add no new section. |
| `docs/guides/unified-uat.md` | a new section "Discord service (DS-U1 to DS-U9)", before "Recording results", with one row per owner UAT from the ledger's Owner UATs table: steps, expected result, evidence to record. Mark those already passed with their date. |
| `.claude/agent-memory/main-session/discord-service.md` | new: about 10 lines. Covers how the channel is served now; where the state lives; that `readonly-tools.json` is the only command allowlist; the D-DS19 tier rule; and that the canary is owner-run. No ids, names or paths outside the repo. |
| `.claude/agent-memory/main-session/MEMORY.md` | one index line for the new file |
| `docs/analysis/discord-service/README.md` | every packet row `Done` or `UATPending`; the decisions table with final statuses; a short "Outcome" section saying what was tested and what was never tested |
| `docs/analysis/discord-service/RESUME.md` | rewrite to "campaign closed", with the owed UATs and nothing in flight, in 40 lines or fewer |

**Steps.**

1. Read the ledger README and every `worknotes/*.md`. Each follow-up a ruling accepted must appear either as a tracked issue the orchestrator names in the brief, or in the Outcome section as owed.
2. Make the edits in the Files table. Status docs change in this packet only.
3. Check the line endings (R6) and the relative links (`Test-Path`).

**Tests.** Docs only. The checks: `python tools/docs-gen/regen.py --check --skip-crate-graph` shows no block changed by this packet, and RESUME.md is 40 lines or fewer.

**Commands, in order.**

```powershell
Set-Location <worktree>; python tools/docs-gen/regen.py --check --skip-crate-graph
Set-Location <worktree>; (Get-Content docs/analysis/discord-service/RESUME.md | Measure-Object -Line).Lines
Set-Location <worktree>; git add docs/project-status.md docs/gap-analysis.md docs/guides/unified-uat.md .claude/agent-memory/main-session/discord-service.md .claude/agent-memory/main-session/MEMORY.md docs/analysis/discord-service/README.md docs/analysis/discord-service/RESUME.md; git commit -m "docs(discord-service): DS-25 close out the Discord service campaign" -m "<attribution lines from the brief>"
```

**For the orchestrator, after DS-25 merges.** These are `ops` steps, not this packet's:

- retire `ds-01` to `ds-26` with `rm-worktree.ps1 --merged-into <wave PR> <names>`, once per wave PR;
- retire `discord-service-review` and `ds-25` with `rm-worktree.ps1 --merged`;
- write an empty `.claude/state/active-campaign`;
- post the board handoff.

Rules: R1-R10 above. Also: never mark a DS-U row passed without the owner's recorded result, and never touch code.
