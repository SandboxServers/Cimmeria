# Discord service campaign (Daniel Jackson as a hosted bot)

Campaign prefix `DS`, decisions `D-DS<n>`. Resume card: [RESUME.md](RESUME.md). Packets: [work-packets.md](work-packets.md) (dispatch rules, contract, wave index) and `packets-wave1.md` to `packets-wave5.md` (wave 1 continues in `packets-wave1-part2.md`).

## Purpose

The owner asked for this: "Can we turn this into a proper discord bot that we integrate Claude code with like we do geldar minds? That way it doesn't rely on my Claude session being open and can be run as a service. We also get increased functionality with the discord sdk." In an addendum: "The Claude session needs memory so it knows who's asked for what and can hold a decent conversation." In a second addendum: "It should be able to run our read only tooling from the tools directory, and read from the code base and game directory at ../sgw." (F16, DS-26, D-DS19, D-DS20.)

Today the bridge (`tools/discord-bridge/`, branch `tools/discord-bridge`) has three parts:

- a stdio MCP server;
- `watch.ps1`, which polls the REST API every 20 s and starts `claude --agent discord-daniel -p` once per batch;
- a request queue, an id allowlist and an event outbox, all in the main checkout's `.claude/state/`.

This campaign replaces the poll loop with a long-running Node service on discord.js:

- **Gateway:** pushed messages, replies, typing, threads, slash commands, buttons and embeds.
- **Claude turns:** one headless Claude Code child per turn, with the same tool fences and canary as today. It can read the whole repo and the game client folder, and run the reviewed read-only tools.
- **Memory:** per-user and per-conversation memory, plus a request ledger in SQLite.
- **Orchestrator link:** honest presence, so a request is acknowledged as "queued, nobody is listening" when that is the truth.
- **Hosting:** a supervisor that runs the service without an open Claude session.

The pure libraries stay: engagement, the state heuristic, the queue, outbox validation, the secret patterns and the repo root. So do the stdio MCP server (on-demand use from interactive sessions), `notify.mjs` and the tests.

## Findings

| # | Finding | Evidence | Packets |
|---|---|---|---|
| F1 | The 20 s poll, the cursor file and `rewind.mjs` cause both the reply latency and the at-most-once drops: a failed batch is retried twice, then lost. A gateway client receives each message once, as it happens, with the mention list and `mentions.repliedUser` already attached. | `watch-lib.mjs` `poll`, `fetchAfter`; `watch.ps1` | DS-04, DS-20, DS-23 |
| F2 | The decision logic is already pure and tested, so the service can reuse it unchanged: `engagement()` (watch-lib), `isDevRequest`/`requestState` (turn-lib), `buildEntry`/`appendEntries`/`readAllowlist` (queue-lib), and `validateEvent`/`SECRET_PATTERNS` (outbox-lib). | 57 node:test tests in `tools/discord-bridge/test/` | DS-02, DS-08, DS-20 |
| F3 | Geldar kit Minds use the pinned CLI with no Agent SDK. See the table below the findings. | geldar-scriptorium `packages/supervisor/src/` (child.ts, supervisor.ts, deps.ts) on origin/main | DS-03, DS-21 |
| F4 | A probe on 2026-11-28 (CLI 2.1.332, `-p --output-format stream-json --verbose`, Haiku) pinned the output shape; details below the findings. | Probe run from a scratch dir, cost $0.00095 | DS-03, DS-06 |
| F5 | `watch.ps1` builds the claude command line through `Start-Process -ArgumentList`, which needs manual quoting. A deny rule whose path contains a space is silently lost unless quoted. `spawn` with an argument array removes this bug class. | `watch.ps1` lines 30-35 | DS-03 |
| F6 | The child runs in the checkout, so the project's SessionStart hooks run in it too: the mode banner, the board hook and the resume card. The hook payload carries `agent_type`, which `mode_banner.sh` already reads, so a new hook can skip non-orchestrator sessions. **Untested:** whether board-hook text reaches Daniel's context. | `.claude/settings.json`, `.claude/hooks/mode_banner.sh` | DS-12, DS-U6 |
| F7 | The orchestrator persona has no shell, so it cannot run `notify.mjs` or read the queue on a schedule. A queued request reaches an orchestrator only if something puts it in its context, so a SessionStart/UserPromptSubmit digest hook is needed. Acknowledgements go back through `notify.mjs`, run by ops or a worker. | `.claude/agents/orchestrator` tools; README § Daniel Jackson watcher | DS-08, DS-12 |
| F8 | Resuming one Claude session per channel would mix several users' turns in one context: a leakage risk across users, stale tool output, and a prompt that grows past 100k, where Haiku 5.5 bills 5x per request. Geldar rebuilds context on every run instead. | campaign-packet skill § Sessions; Geldar `supervisor.ts` | DS-10, D-DS10 |
| F9 | `test/mock-server.mjs` mocks REST only. A gateway client needs a seam, so all discord.js use goes in one file behind an adapter that a fake replaces in tests. CI never connects to Discord. | `test/` | DS-04 |
| F10 | Discord limits the design must respect: 2000-character content (the bridge keeps 1500), 10 embeds per message, embed title 256 and description 4096, thread name 100. MessageContent is a privileged intent, enabled by hand in the developer portal: an owner setup step, not a decision. | Discord API | DS-04, DS-15, DS-U1 |
| F11 | `node:sqlite` (`DatabaseSync`) is built in and unflagged from Node 22.13. `.nvmrc` pins 22.22.0, but the bridge README still says 22.9, so `engines` must say `>=22.13`. | `.nvmrc` | DS-01, DS-04 |
| F12 | Outbox follow-ups currently spend an LLM turn to phrase events. Deterministic embeds with a short in-character lead line from a fixed table cost nothing and cannot invent detail. | `discord-daniel.md` § Outbox turn | DS-15, DS-19 |
| F13 | The dev-request heuristic misclassifies some messages (README says so). `/request` makes intent explicit, and mention-based detection stays as a fallback. | `turn-lib.mjs` | DS-16 |
| F14 | The server's webhook pipeline (the `cimmeria_discord` crate) is separate and does not change. Doc-map row 61 changes `discord-notifications.md` only if the line between the two moves, and it does not. | `docs/architecture/discord-notifications.md` | DS-24 |
| F15 | Colo services run as compose containers updated by watchtower, with OTLP going to the collector by name. A colo-hosted bot would need a repo clone for docs, a network path back to the workstation's queue, outbox and presence files, and a stored Claude credential. | `docker/compose.yml` | D-DS1 |
| F16 | The owner wants turns to read the whole repo and the sibling game client folder (`..\SGW`, never committed or rehosted), and to run only reviewed read-only tools. The interim bridge already does this (uncommitted on the bridge branch at design time). `watch.ps1` adds `--add-dir <gameDir>` (`DISCORD_GAME_DIR` overrides the default), allows `Read(<game>/**)` and denies secret globs there. It turns each entry of `readonly-tools.json` (4 exact command lines, a reason each) into an exact `PowerShell(<command>)` rule under `dontAsk`. `test/readonly-tools.test.mjs` refuses metacharacters, bare interpreters and missing scripts. The service reuses the file and the rule shapes, and moves the rule building into one library. | `tools/discord-bridge/watch.ps1`, `readonly-tools.json`, `test/readonly-tools.test.mjs` | DS-26, DS-03, DS-13, DS-22, D-DS19, D-DS20 |

**F3 detail (Geldar kit Minds):**

| Area | What Geldar does |
|---|---|
| CLI and prompt | `claude -p ... --output-format stream-json --verbose`. The prompt goes in on a file descriptor, never as an argument. |
| Permissions | `dontAsk` plus an explicit allow list. |
| Continuity | No `--resume`; continuity is rebuilt from files every run. |
| Loop | A sequential loop. Backoff runs from 20 s to 900 s, and five failures in a row write an automatic STOP file. |
| Limits | `rate_limit_event` with status `rejected` means wait until `resetsAt`. A daily USD cap is summed from a costs file. |
| Child environment | Built from an allow list of variable names. |
| Health and stop | The health check is a heartbeat file at most 120 s old. On a signal it stops after the current run, never killing a running child. |

**F4 detail (stream-json shape):**

- **The `result` line** carries `result` (text), `total_cost_usd`, `is_error`, `num_turns`, `stop_reason`, `usage.input_tokens`, `output_tokens`, `cache_read_input_tokens`, `cache_creation_input_tokens`, and `credential_expires_at`.
- **The `rate_limit_event` line** carries `rate_limit_info.status` (`allowed`/`rejected`) and `resetsAt` (epoch seconds).
- **`system/init`** reports `apiKeySource: none`, so the turn used the logged-in CLI credential.
- **Caching:** the CLI's own prefix of about 8k tokens was cached with a 1 h TTL. `--tools ""` disables the built-in tools.

## Design in one page

- **Process:** `supervisor.mjs` starts `app.mjs` and restarts it with backoff. It watches the heartbeat and honours STOP. See D-DS1 and D-DS2.
- **Gateway:** discord.js v14 with intents Guilds, GuildMessages and MessageContent. Scope is the one guild and channel in `destination.json` plus that channel's threads, with no DMs (D-DS18). `gateway.mjs` is the only file that imports discord.js.
- **Every turn:**
  1. The message is normalized, stored in memory, and checked for engagement and its honest state, with no LLM.
  2. Dev requests go to the JSONL queue and the SQLite ledger, and a queued request gets a thread with a status embed.
  3. The scheduler runs the job: serial per scope, rate-limited, within budget.
  4. `context-lib` builds the memory blocks within a token budget and `prompt-lib` builds the prompt.
  5. `permissions-lib` builds the turn's policy from its tier: the whole repo is readable, the game folder only for the tiers D-DS19 names, and only the exact `readonly-tools.json` commands may run, with secret and state paths denied everywhere (C13). `runner.mjs` runs a single `claude --agent discord-daniel-service -p --output-format stream-json --permission-mode dontAsk` child with that policy.
  6. `output-lib` parses the `@@reply` and `@@remember` blocks.
  7. The service redacts local paths from the reply, posts it (D-DS12), applies validated memory writes (D-DS13) and records a turn row.
- **Orchestrator link:**
  - A hook digest shows new requests to orchestrator sessions as data and writes a presence heartbeat (D-DS15).
  - Orchestrators accept, decline or finish a request with `notify.mjs --kind accepted|declined|done --request <id>`.
  - `outbox-watch` moves each event into the ledger and edits the request's thread and embed.
  - When no orchestrator was active in the last 30 min, the acknowledgement says so: queued, nobody is listening right now, no ETA.
- **Memory:** SQLite at `.claude/state/discord-service.db`, a path the child cannot read (D-DS9). Context is rebuilt per turn (D-DS10). Isolation rules I1 to I5 are in the contract. `/forget` erases a user, and retention is per D-DS6.

## Decisions

| ID | Question | Status | Options | Recommendation and reason | Blocks |
|---|---|---|---|---|---|
| D-DS1 | Where the service runs | Decided | (a) Workstation Scheduled Task "at log on" of the owner's Windows user, restart on failure, plus our supervisor. (b) Workstation task "at startup, whether logged on or not": stored password or S4U; untested whether the CLI and `az` logins work there. (c) A Windows service through a wrapper (NSSM or WinSW): a third-party binary and a service account without the user's logins. (d) A colo container: always on, but needs F15's queue transport, a repo clone and a stored Claude credential. | Decided 2026-11-28: owner chose (b), a workstation task "at startup, whether logged on or not", not the recommended (a). Consequences for DS-21: the task needs a stored password or the S4U logon type. It is untested whether the Claude CLI login, the `az` login and the repo path and permissions work in that session. DS-21 must first prove it with a probe task run as that logon type (one CLI turn, one `az keyvault` read, one git/repo read) and fail loud, with a documented fallback to option (a), if the probe fails. The Claude sign-in is per Windows user and is covered by D-DS3 (b). | DS-21 |
| D-DS2 | How Claude runs per turn | Decided | (a) A headless CLI child per turn (`-p --output-format stream-json`). (b) The Agent SDK (`@anthropic-ai/claude-agent-sdk`) in-process: typed messages and hooks, but a new dependency, and the canary must be re-proven against SDK permission semantics. (c) The Messages API with our own tool loop: loses Claude Code's tools and agents, and needs an API key. | Decided 2026-11-28: (a), a headless CLI child per turn. `runner.mjs` keeps the choice behind one interface. | DS-03, DS-09, DS-22 |
| D-DS3 | Claude credential and billing for the service | Decided | (a) The Windows user's existing CLI login: no new secret, and the probe shows `apiKeySource: none`. (b) An OAuth token from `claude setup-token`, stored in `cimmeria-kv` (proposed secret name `DanielJackson-claude-oauth`) and passed as `CLAUDE_CODE_OAUTH_TOKEN`. (c) An Anthropic API key in `cimmeria-kv` (`DanielJackson-anthropic-key`), billed per token, with a workspace spend cap. | Decided 2026-11-28: owner chose (b), an OAuth token from `claude setup-token` stored in `cimmeria-kv` (proposed secret name `DanielJackson-claude-oauth`) and passed as `CLAUDE_CODE_OAUTH_TOKEN`. Reason: it survives the interactive sign-in expiring 2026-12-04 to 2026-12-07 and suits the startup-without-logon task of D-DS1 (b). DS-05's default mode becomes (b). The service's daily cap (D-DS14) still applies. Never print or commit the token. | DS-05 default |
| D-DS4 | May the service start development work by itself? | Decided | (a) Queue only, as today: the service never starts work. (b) Auto-dispatch authorized requests to a headless orchestrator (`claude -p` with the orchestrator persona). (c) Queue, plus an owner "approve" button on each request, shown in the digest. | Decided 2026-11-28: (a), queue only. The service never starts work. | none (DS-16 builds (a)) |
| D-DS5 | Owner approval buttons for merges and decisions | Decided | (a) None in v1. (b) Buttons that only an owner id can press. Each press is recorded in `.claude/state/discord-approvals.jsonl`, bound to the decision id, or to the PR number and head SHA. `approval-check.mjs` re-checks GitHub (head unchanged, PR open) with Geldar 0445's exit codes. The bot never merges. (c) Reactions against a roster, as in Geldar 0445. | Decided 2026-11-28: (b), id-verified owner buttons. The owner's answer to the second question: an id-verified press for the exact decision counts as the owner's answer, and so does one for a merge, but only after `approval-check` returns 0 and CI is green. The bot never merges. | DS-17, DS-18 |
| D-DS6 | Memory retention | Decided | Per table, in days: raw messages; channel and thread summaries; closed requests and their events; turn records; profiles of users who have gone idle. The JSONL queue and outbox are never pruned or rewritten. | Decided by recommendation 2026-11-28 (owner may revise): messages 30, summaries 90, closed requests 180, turn records 30, idle users 180 days. `/forget` erases the user's SQLite rows (messages, summaries, requests and their events, the user record) at any time. The JSONL queue and outbox are the orchestrator's record and are never rewritten, so they keep the request text; `/forget` says so, and its `erasures` row stops the start-up queue import from re-adding those requests (clarified 2026-11-28 after the CodeRabbit review; no change to the decision). Prune runs daily. | DS-11 |
| D-DS7 | What is public in the channel | Decided | (a) The rule below. (b) Requests and their status are public to everyone ("what did X ask for" works). (c) Everything about requests is private: status is shown only ephemerally. | Decided by recommendation 2026-11-28 (owner may revise): (a), public requests with threaded follow-ups; `/requests`, `/forget` and `/status` reply ephemerally. | DS-10, DS-16 |
| D-DS8 | Role-based authorization | Decided | (a) The numeric-id allowlist only, managed in Discord by the owner's `/authorize` command. (b) A Discord role grants the requester tier; the owner tier stays id-only. | Decided by recommendation 2026-11-28 (owner may revise): (a), the numeric-id allowlist managed with `/authorize`. The owner's names for the allowlist are `lomiada1` and `Cadacious` (owner); ids are resolved at setup and never recorded in docs. | none (DS-16 builds (a)) |
| D-DS9 | Where queue, ledger and memory live | Decided | | The JSONL queue, outbox and allowlist stay unchanged as the orchestrator interface. Memory and the ledger go in SQLite (`node:sqlite`) at `.claude/state/discord-service.db`. One writer process gives transactions and per-user SQL queries, with no native module and no server. Revisit if D-DS1 picks (d). | |
| D-DS10 | Session continuity | Decided | | Rebuild context per turn from memory. Keep `--no-session-persistence` and never use `--resume` (F8). | |
| D-DS11 | Package layout | Decided | | One npm package, `tools/discord-bridge/`, with the service in `service/` and tests in `test/svc-*.test.mjs`. Only `gateway.mjs` imports discord.js, and every lib takes its collaborators as arguments. | |
| D-DS12 | Who posts | Decided | | The service posts every message. The model returns `@@reply` blocks; service turns have no send tool and no MCP. Outbox follow-ups are deterministic embeds without an LLM (F12). | |
| D-DS13 | Who writes memory | Decided | | Service code writes all memory. The model can only propose `@@remember <key> <value>` for the DATA author, with keys from a fixed set and the value validated. The authorization tier is computed from the allowlist and config and is never stored. | |
| D-DS14 | Model and limits | Decided | | Haiku at effort low (agent file); per turn $0.25 and 180 s; $3 a day; 6 turns per user per 10 min; 30 turns an hour overall; 3 ambient replies an hour; 5 open requests per user. All of these are config values. | |
| D-DS15 | How orchestrators hear about requests | Decided | | A presence and digest hook on SessionStart and UserPromptSubmit, for orchestrator-persona sessions only (F6, F7). New `notify.mjs` kinds: `accepted`, `declined` and `done`. | |
| D-DS16 | Telemetry | Decided | | A JSONL log plus an optional OTLP/HTTP-JSON log exporter that uses `fetch` and adds no dependency; it is off unless an endpoint is set. Turn records in SQLite hold sizes and hashes, never prompt text. | |
| D-DS17 | How the campaign ships | Decided | | One PR per wave, from an integration branch. Wave 1 starts after the existing bridge branch `tools/discord-bridge` merges to main. | |
| D-DS18 | Gateway scope | Decided | | Guild-scoped slash commands, one channel and its threads, no DirectMessages intent. After a reconnect the service backfills from its last checkpoint (the newest message whose processing finished; the first start has none and uses the newest stored message): engaged messages less than 10 min old are answered, and older ones are stored as context only. | |
| D-DS19 | Who may have the game client folder read in their turn | Decided | (a) Owner and allowlisted requesters only: a turn whose DATA authors include a plain member gets no game-folder access, and the reply says it is not available. (b) Everyone in the channel. (c) Owner only. | Decided by recommendation 2026-11-28 (owner may revise): (a), the game folder is readable only in turns whose data authors are the owner or allowlisted. Config value `permissions.gameDirTiers`. | DS-26 default |
| D-DS20 | Read scope and commands for service turns | Decided | | The whole checkout (`Read(./**)`) minus the secret and state denies in C13; the game folder per D-DS19. Commands: only the exact lines in `readonly-tools.json`, which is reviewed by PR and validated at start (fail closed). No bare `PowerShell`, no `Bash`, no wildcard. `dontAsk`, so a turn never waits on a prompt. Replies are redacted of local paths. | |

## Packets

Status values: Ready, BlockedDependency, BlockedDecision, Writing, Review, Integrated, UATPending, Done.

| Packet | Wave | Title | Agent | Depends on | Status |
|---|---|---|---|---|---|
| DS-01 | 1 | SQLite store and schema v1 | packet-coder | bridge PR merged | BlockedDependency |
| DS-02 | 1 | Sanitizer and turn-output parser | packet-coder | bridge PR merged | BlockedDependency |
| DS-03 | 1 | Claude runner (CLI child, stream-json) | packet-coder | bridge PR, DS-26 contract, D-DS2 | Ready (after bridge PR merges) |
| DS-04 | 1 | Gateway adapter and fake Discord | packet-coder | bridge PR merged | BlockedDependency |
| DS-05 | 1 | Config and secrets (Key Vault) | packet-coder | bridge PR, D-DS3 default | Ready (after bridge PR merges; default mode is D-DS3 (b)) |
| DS-06 | 1 | Telemetry log, OTLP exporter, heartbeat | packet-coder | bridge PR merged | BlockedDependency |
| DS-26 | 1 | Turn permissions: repo, game folder, read-only tools | packet-coder | bridge PR merged (with `readonly-tools.json`), D-DS19 default | Ready (after bridge PR merges; D-DS19 (a)) |
| DS-07 | 2 | Memory: users, messages, preferences, summaries | packet-coder | wave 1 | BlockedDependency |
| DS-08 | 2 | Request ledger and new outbox kinds | packet-coder | wave 1 | BlockedDependency |
| DS-09 | 2 | Compaction (summaries) | packet-coder | wave 1 | BlockedDependency |
| DS-10 | 2 | Context builder, budget and isolation | packet-coder | wave 1, D-DS7 | Ready (after wave 1) |
| DS-11 | 2 | Forget and retention | packet-coder | wave 1, D-DS6 | Ready (after wave 1) |
| DS-12 | 2 | Orchestrator presence and digest hook | packet-coder | wave 1 | BlockedDependency |
| DS-13 | 3 | Service agent definition and prompt builder | packet-coder | wave 2 | BlockedDependency |
| DS-14 | 3 | Turn scheduler, rate limits, budget | packet-coder | wave 2 | BlockedDependency |
| DS-15 | 3 | Request threads and embeds | packet-coder | wave 2 | BlockedDependency |
| DS-16 | 3 | Slash commands | packet-coder | wave 2, D-DS7 | Ready (after wave 2) |
| DS-17 | 3 | Approval buttons | packet-coder | wave 2, D-DS5 | Ready (after wave 2) |
| DS-18 | 3 | Approval check CLI and digest | packet-coder | wave 2, D-DS5 | Ready (after wave 2) |
| DS-19 | 4 | Outbox watcher | packet-coder | wave 3 | BlockedDependency |
| DS-20 | 4 | App wiring and end-to-end test | rust-gameserver-dev | DS-19 | BlockedDependency |
| DS-21 | 4 | Supervisor, STOP, Scheduled Task | packet-coder | wave 3, D-DS1 | Ready (after wave 3; first a D-DS1 (b) probe task, fallback to (a)) |
| DS-22 | 4 | Service canary | packet-coder | wave 3 | BlockedDependency |
| DS-23 | 5 | Migration: retire the poll watcher | packet-coder | wave 4 | BlockedDependency |
| DS-24 | 5 | Docs: README, tools catalog, doc map, skill | documentation-writer | wave 4 | BlockedDependency |
| DS-25 | 5 | Close-out: status docs, UAT guide, memory | documentation-writer | DS-23, DS-24, campaign review | BlockedDependency |

DS-20 goes to `rust-gameserver-dev`, the Sonnet implementer for tools, because it wires about twelve modules and owns the only end-to-end test. That is more cross-file context than a Haiku packet holds well. A wave ships as one PR from `campaign/discord-service-w<N>`. Merge orders are in [work-packets.md § Waves](work-packets.md#waves).

## Owner UAT (live, never in CI)

These are not packets. Close-out puts them in `docs/guides/unified-uat.md`.

| Step | What |
|---|---|
| DS-U1 | Turn on the MessageContent intent in the developer portal. Give the bot role View Channel, Send Messages, Send Messages in Threads, Create Public Threads, Embed Links, Read Message History and Use Application Commands in the one channel. |
| DS-U2 | Start the service (`install-task.ps1` or `node service/supervisor.mjs`). Check that `/status` answers and `check.mjs --service` reports the heartbeat fresh. |
| DS-U3 | Mention Daniel with a docs question. Typing shows, the answer cites paths, and a `turns` row records the cost. |
| DS-U4 | As an allowlisted user, send a dev request. Check, in order: the request is queued, a thread opens, and the acknowledgement names whether an orchestrator is listening. Start an orchestrator session and check it sees the digest. Then run `notify.mjs --kind accepted --request <id>` and check the thread's status embed is edited. |
| DS-U5 | `/requests`, then `/forget` with the confirm button. Ask again, and check that Daniel no longer recalls the preference you set. |
| DS-U6 | `node service/canary.mjs`. Check it prints `canary ok`, and that no board-hook text appears in the turn transcript (F6). |
| DS-U7 | Write `.discord-watch/STOP` during a running turn. Check the turn finishes, the service exits, and it does not restart until STOP is removed. |
| DS-U8 | (If D-DS5 (b)) Post a `decision-needed` event with options and press a button. Check that a non-owner press is refused and that the approvals file records the owner's choice. |
| DS-U9 | As the owner, ask about a file in the game client folder. Check that the answer cites `SGW/<path>`, quotes little and shows no local path. As a non-authorized member, ask the same question, and check the reply says the client files are not available (per D-DS19). Ask whether generated docs are stale, and check that `regen.py --check` ran (it is in the turn's tool record) and a non-listed command was refused. |
