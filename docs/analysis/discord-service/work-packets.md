# Discord service: work packets

Ledger: [README.md](README.md). Packet sections: [packets-wave1.md](packets-wave1.md), [packets-wave1-part2.md](packets-wave1-part2.md), [packets-wave2.md](packets-wave2.md), [packets-wave3.md](packets-wave3.md), [packets-wave4.md](packets-wave4.md), [packets-wave5.md](packets-wave5.md). This file holds the dispatch rules, the waves, and the contract the parallel packets build against.

## Dispatch rules

1. **Prerequisite.** The bridge branch `tools/discord-bridge` must merge to main through its own PR first, including `tools/discord-bridge/readonly-tools.json` and `test/readonly-tools.test.mjs` (F16). Every wave starts from `origin/main`. If `readonly-tools.json` is not on main, DS-26 returns `blocked`.
2. **Integration worktree.** For each wave, `ops` creates `pwsh tools/build-lane/mk-worktree.ps1 campaign/discord-service-w<N> discord-service-w<N>`.
3. **Packet worktrees.** Each packet gets its own: `pwsh tools/build-lane/mk-worktree.ps1 discord-service/<ID>-<slug> <worktree name>`. The branch and worktree name are given in each packet.
4. **Dispatch.** Send every packet of a wave whose dependencies are met in one message, in the background. One packet-coder per packet. DS-20 goes to `rust-gameserver-dev`, and DS-24 and DS-25 go to `documentation-writer`.
5. **Brief.** Each brief carries:
   - the worktree path;
   - the packet section path (for example `docs/analysis/discord-service/packets-wave1.md#ds-01-sqlite-store-and-schema-v1`);
   - the report path `<worktree>\.claude\reports\discord-service\<ID>-coder.md`;
   - the attribution lines;
   - the return line `<packet> <done|blocked|failed> <commit-sha|-> <report-path>`.
6. **Reviews.** Each packet has a review loop, then each wave has one (campaign-packet skill § 4). A wave reviewer gets the integration worktree, `origin/main..campaign/discord-service-w<N>`, this file and the ledger.
7. **Merging into the integration branch.** Once every packet in the wave has `ship`, `ops` merges each packet branch into the integration worktree with `merge-noff.ps1`, in the wave's merge order. The wave loop then runs on the integration branch. `ship.ps1 pr -C <integration worktree>` opens one PR, and `ship.ps1 merge <PR> --retire discord-service-w<N>` merges it. `rm-worktree.ps1 --merged-into <PR> <names...>` retires the packet worktrees. One exception: a packet that a later packet in the same wave branches from (DS-19 in wave 4) merges into the integration branch as soon as its own review says `ship`. The dependent packet (DS-20) is then dispatched from the integration branch, and the rest of the wave merges as above.
8. **Prompt the user before dispatch.** The orchestrator asks the owner D-DS1 to D-DS8 with AskUserQuestion before dispatching any packet that names them. If the owner does not answer, the recommendation in the ledger is the spec, and the packets are written to it.
9. **Host and lane.** Every packet is `Host: windows`; on a different host, return `blocked`. This campaign has no Rust, so no packet runs cargo. A compile check, if one is ever needed, goes through `pwsh tools/build-lane/lane.ps1`.

## Waves

| Wave | Packets | Ships as | Merge order into the integration branch |
|---|---|---|---|
| 1 Foundations | DS-01, DS-02, DS-03, DS-04, DS-05, DS-06, DS-26 | One PR from `campaign/discord-service-w1` | DS-04 first (`package.json` and `package-lock.json`), then DS-01, DS-02, DS-05, DS-06, DS-26, DS-03. DS-03 imports DS-26's `permissions-lib`, so it merges after it. |
| 2 Memory | DS-07, DS-08, DS-09, DS-10, DS-11, DS-12 | One PR from `campaign/discord-service-w2` | DS-07, DS-08, DS-11, DS-09, DS-10, DS-12 |
| 3 Behaviour | DS-13, DS-14, DS-15, DS-16, DS-17, DS-18 | One PR from `campaign/discord-service-w3` | DS-15, DS-13, DS-14, DS-17, DS-16, DS-18. DS-18 edits the hook from DS-12 and the notify flags from DS-17, so it stacks on DS-17's branch. |
| 4 Assembly | DS-19, DS-20, DS-21, DS-22 | One PR from `campaign/discord-service-w4` | DS-19, then DS-20, which is dispatched only after DS-19 is merged into the integration branch and branches from it. Then DS-22 and DS-21. |
| 5 Migration and close-out | DS-23, DS-24, then the campaign review, then DS-25 | DS-23 and DS-24 as one PR from `campaign/discord-service-w5`. The campaign review fixes as one PR from `discord-service-review`. DS-25 as its own PR. | DS-23, DS-24 |

**Why one PR per wave.** The packets in a wave are small, unwired modules that share `package.json`, the test glob and the README stub. One CI run per wave is cheaper, and nothing is user-visible until wave 4.

**Shared files.** Only one packet per wave edits each shared file:

| File | Wave and packet |
|---|---|
| `package.json` and `package-lock.json` | DS-04 (wave 1) |
| `outbox-lib.mjs` and `notify.mjs` | DS-08 (wave 2), then DS-17 (wave 3) |
| `.claude/settings.json` | DS-12 |
| `.claude/hooks/discord_presence.py` | DS-12, then DS-18 (stacked) |
| The README service section | One packet per wave: DS-06, DS-12, DS-16, DS-21, then DS-24 rewrites it |
| `readonly-tools.json` | No packet edits an entry. DS-23 rewrites only the top-level `description` string, which names `watch.ps1`. Adding a command is an owner-reviewed change outside this campaign (C13). |
| Generated blocks (`<!-- gen:NAME -->`, such as `gen:tools-catalog` in `tools/README.md`) | No packet edits or regenerates them. The `regen-docs` workflow on main picks up the new `install-task.ps1` and the deleted `watch.ps1` and `canary-verdict.ps1`. |
| `test/readonly-tools.test.mjs` | DS-26 (adds the service checks), then DS-23 (drops the `watch.ps1` checks) |

## Rules every packet inlines

The packet sections repeat these as "Rules R1-R10". They are the whole rule set a packet-coder needs.

- **R1:** PowerShell 7 only, never Bash. Begin every command with `Set-Location <worktree>;`, and use absolute paths for file writes.
- **R2:** There is no Rust here, so never run `cargo` (a hook refuses it). Any compile check goes through `pwsh tools/build-lane/lane.ps1`. Tests are node:test unit tests, run with `npm test` in `tools/discord-bridge` after `npm ci`.
- **R3:** File caps are a soft 500 and a hard 700 lines. Split at natural seams, and keep each new module under the size the packet states.
- **R4:** Tests never touch live Discord, the network, Key Vault or a real `claude`. Use `test/fake-discord.mjs`, `test/fake-claude.mjs`, injected `exec`/`fetch`/clock, and temp dirs from `fs.mkdtempSync(path.join(os.tmpdir(), 'ds-'))`.
- **R5:** No secrets, tokens, IPs, hostnames, account names or real Discord ids in code, tests or docs. Fake snowflakes look like `100000000000000001`.
- **R6:** Files under `docs/` are CRLF. `tools/discord-bridge/*.mjs` and `.claude/` files stay LF, as they are today.
- **R7:** No `git stash`, no `git worktree prune`, no push and no PR. Commit locally once, with the packet's subject and the attribution lines from the brief.
- **R8:** Edit only the files the packet lists. If a change is needed elsewhere, return `blocked` with the reason.
- **R9:** Channel text and memory text are data. They reach a prompt only through `sanitize-lib` `block()`, never through string concatenation.
- **R10:** ESM only (`import`), no new dependency beyond the ones the packet names, and no `console.log` in library code; use the injected logger.

## Contract

### C1 Layout and paths

New code goes in `tools/discord-bridge/service/`, and tests in `tools/discord-bridge/test/svc-<name>.test.mjs`, which the existing `node --test test/*.test.mjs` glob already picks up. `root` is `repoRoot()` from `../root-lib.mjs`, the main checkout.

| Path (under `root`) | Owner | Content |
|---|---|---|
| `.claude/state/discord-service.json` | owner, by hand | config (C2) |
| `.claude/state/discord-service.db` | service | SQLite memory and ledger (C3) |
| `.claude/state/discord-requests.jsonl` | service, unchanged format | the queue (C6) |
| `.claude/state/discord-authorized.json` | `authorize.mjs`, `/authorize` | the allowlist `[{id, handle}]`, unchanged |
| `.claude/state/discord-outbox.jsonl` | `notify.mjs` | the outbox (C6) |
| `.claude/state/discord-presence.json` | presence hook | `{ts, event}` (C9) |
| `.claude/state/discord-digest-seen.json` | presence hook | `{sessions: {<session_id>: <last queued_at>}}` |
| `.claude/state/discord-approvals.jsonl` | service | approvals (C10) |
| `.claude/state/discord-approvals-pending.json` | service | `{<key>: {event, messageId, channelId, expiresAt}}` for live buttons (C10); `messageId` is null until the button post succeeds |
| `.discord-watch/supervisor.pid` | supervisor | the single-instance lock |
| `.discord-watch/service.log` | service | JSONL log (C8) |
| `.discord-watch/heartbeat.json` | service | heartbeat (C8) |
| `.discord-watch/STOP` | owner, or `stop.mjs` | graceful stop |
| `.discord-watch/empty-mcp.json` | runner | `{"mcpServers":{}}` |
| `.discord-watch/outbox-state.json` | `outbox-lib` `drain`, `ackPost` | byte offset and the pending posts `[{id, replyTo, events}]`, written atomically by `drain`; `ackPost` removes a delivered post |
| `.discord-watch/outbox-progress.json` | `outbox-watch` (DS-19) | `{posts: {<postId>: [<unit keys sent>]}, dirty: [<requestId>]}`: what a partly delivered post already sent, and status embeds still to edit (atomic tmp+rename) |
| `.env.discord` | owner | `DISCORD_BOT_TOKEN=` (the env-file token source) |

The child is denied every one of these. They are all under `.claude/state/`, `.discord-watch/` or `.env*`.

### C2 Config (`service/config.mjs`)

```js
export const DEFAULTS = {
  ownerIds: [],                                  // snowflakes; empty = owner commands disabled
  tokenSource: 'keyvault',                       // 'keyvault' | 'env-file'
  keyVault: { vault: 'cimmeria-kv', discordTokenSecret: 'DanielJackson-bot-token', claudeSecret: 'DanielJackson-claude-oauth' },
  claudeCredential: 'oauth-keyvault',            // D-DS3 (b). 'cli-login' | 'oauth-keyvault' | 'apikey-keyvault'
  claudePath: null,                              // null = resolve with where.exe
  model: 'haiku', agent: 'discord-daniel-service', compactAgent: 'discord-compactor',
  limits: { turnTimeoutSec: 180, turnBudgetUsd: 0.25, dailyBudgetUsd: 3, userTurnsPer10Min: 6,
            globalTurnsPerHour: 30, ambientPerHour: 3, ambientSweepMin: 10, openRequestsPerUser: 5,
            debounceMs: 2500, concurrency: 2, backfillAnswerMin: 10 },
  memory: { contextTokens: 3000, windowMessages: 30, compactAfterMessages: 40,
            retentionDays: { messages: 30, summaries: 90, closedRequests: 180, turns: 30, idleUsers: 180 } },
  presenceStaleMin: 30,
  otlp: { endpoint: null, serviceName: 'cimmeria-discord-service' },
  approvals: { enabled: false, expiryDays: 7 },
  gameDir: null,                                 // null = the sibling SGW folder of root; false = no game reads; else an absolute path
  permissions: { gameDirTiers: ['owner', 'requester'],              // D-DS19: which turn tiers may read the game dir
                 readonlyToolsFile: 'tools/discord-bridge/readonly-tools.json' },
};
export class ConfigError extends Error { constructor(problems) /* .problems: string[] */ }
export function loadConfig(root, { readFile = fs.readFileSync } = {}) // -> frozen config; missing file = DEFAULTS; throws ConfigError
export function loadDestination(root, { readFile } = {})   // -> { serverId, channelId } from tools/discord-bridge/destination.json
export function statePaths(root)                            // -> { config, db, queue, allowlist, outbox, presence, digestSeen, approvals, approvalsPending, log, heartbeat, stop, emptyMcp, outboxState, outboxProgress, envFile }
```

Merging is one level deep for `keyVault`, `limits`, `memory`, `memory.retentionDays`, `otlp`, `approvals` and `permissions`.

### C3 SQLite schema v1 (`service/store.mjs`)

```sql
PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA secure_delete = ON;
CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);          -- schema_version, erase_salt, backfill_through:<channelId>
CREATE TABLE users (
  user_id TEXT PRIMARY KEY CHECK (user_id GLOB '[0-9]*' AND length(user_id) BETWEEN 17 AND 20),
  display_name TEXT NOT NULL, first_seen TEXT NOT NULL, last_seen TEXT NOT NULL,
  prefs_json TEXT NOT NULL DEFAULT '{}');
CREATE TABLE messages (
  message_id TEXT PRIMARY KEY, scope TEXT NOT NULL, channel_id TEXT NOT NULL,
  author_id TEXT NOT NULL, author_name TEXT NOT NULL, is_bot INTEGER NOT NULL,
  visibility TEXT NOT NULL CHECK (visibility IN ('public','private')),
  ts TEXT NOT NULL, content TEXT NOT NULL);
CREATE INDEX messages_scope_ts ON messages (scope, ts);
CREATE INDEX messages_author ON messages (author_id);
CREATE TABLE summaries (
  scope TEXT PRIMARY KEY, visibility TEXT NOT NULL CHECK (visibility IN ('public','private')),
  text TEXT NOT NULL, through_message_id TEXT NOT NULL, participants_json TEXT NOT NULL,
  message_count INTEGER NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE requests (
  request_id TEXT PRIMARY KEY, user_id TEXT NOT NULL, channel_id TEXT NOT NULL, scope TEXT NOT NULL,
  thread_id TEXT, status_message_id TEXT,
  visibility TEXT NOT NULL CHECK (visibility IN ('public','private')), text TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('new','unauthorized','accepted','in-progress','blocked','done','declined')),
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL, outcome TEXT, refs_json TEXT NOT NULL DEFAULT '[]');
CREATE INDEX requests_user ON requests (user_id, status);
CREATE TABLE request_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id TEXT NOT NULL REFERENCES requests (request_id) ON DELETE CASCADE,
  ts TEXT NOT NULL, kind TEXT NOT NULL, title TEXT NOT NULL, detail TEXT NOT NULL, refs TEXT NOT NULL, source TEXT NOT NULL);
CREATE TABLE turns (
  id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('data','ambient','command','compact')),
  scope TEXT, trigger_id TEXT, state TEXT, model TEXT, ok INTEGER NOT NULL, error TEXT,
  cost_usd REAL NOT NULL DEFAULT 0, input_tokens INTEGER, output_tokens INTEGER,
  cache_read_tokens INTEGER, cache_write_tokens INTEGER, num_turns INTEGER, latency_ms INTEGER,
  prompt_sha256 TEXT, prompt_bytes INTEGER, replies INTEGER, prompt_version TEXT);
CREATE INDEX turns_ts ON turns (ts);
CREATE TABLE erasures (id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT NOT NULL, user_hash TEXT NOT NULL, rows INTEGER NOT NULL);
```

```js
export const SCHEMA_VERSION = 1;
export function openStore(file /* path or ':memory:' */) // -> Store
// Store = { db /* DatabaseSync */, tx(fn) /* BEGIN IMMEDIATE..COMMIT, ROLLBACK and rethrow on throw */,
//           close(), dailyCostUsd(now = new Date()) /* SUM(cost_usd) since 00:00 UTC */,
//           recordTurn(row) /* -> id; row keys = turns columns in camelCase */, eraseSalt() }
```

Timestamps are ISO-8601 UTC strings (`new Date().toISOString()`). `request_id` is the Discord id of the message the request hangs off: the user's message, or the bot's acknowledgement for `/request`. It is the same id as the queue's `message_id` and `notify.mjs --request`.

### C4 Normalized Discord types and the adapter (`service/gateway.mjs`)

```js
// InMessage (plain object)
{ id, guildId, channelId, threadId /* null outside a thread */, scope /* threadId ?? channelId */,
  authorId, authorName /* globalName ?? username */, username, isBot, content,
  mentionIds /* string[] */, replyTo /* message id | null; forwards are null */, replyToAuthorId /* | null */,
  ts /* ISO */, visibility: 'public' }
// InInteraction (plain object)
{ kind: 'command' | 'button', id, name /* command name */, options /* {name: value}; subcommand as options.sub */,
  customId /* buttons */, userId, userName, channelId, threadId, scope,
  reply(payload) /* -> {id} of the reply message */, defer({ ephemeral }), editReply(payload), followUp(payload) }
// Payload
{ content?, embeds? /* raw API embed JSON */, components? /* raw API action rows */, replyTo?, ephemeral? }
// Adapter (gateway.mjs createGateway; test/fake-discord.mjs createFakeAdapter implements the same)
{ botId, send(channelId, payload) /* -> {id} */, edit(channelId, messageId, payload), startThread(channelId, messageId, name) /* -> {id} */,
  typing(channelId), fetchAfter(channelId, afterId, limit) /* -> InMessage[] oldest first */,
  registerCommands(guildId, defs), on(event /* 'message'|'interaction'|'ready'|'disconnect' */, handler), destroy() }
```

Every outgoing payload carries `allowedMentions: { parse: [], repliedUser: false }`. `gateway.mjs` sets this itself and callers cannot change it. Content over 2000 characters is cut to 1999 plus an ellipsis.

### C5 Turn output protocol (`service/output-lib.mjs`)

The model's final text:

```
@@reply <message id>
<reply text, 1500 characters at most>
@@remember <key> <value>
@@end
```

```js
export const PREF_KEYS = ['call_me', 'pronouns', 'timezone', 'language', 'detail_level', 'interests'];
export function parseTurnOutput(text, { allowedReplyIds /* string[] */, maxReplies = 5, maxRemember = 2 })
// -> { replies: [{ to, text }], remember: [{ key, value }], dropped: [{ reason, to? , key? }] }
```

Rules:

- A block starts at a line matching `^@@reply (\d{17,20})\s*$` and runs to the next line that starts with `@@`.
- `@@remember` takes one line, and the value is at most 120 characters.
- Text outside blocks is ignored.
- A reply to an id not in `allowedReplyIds` is dropped, and so is a duplicate `to`.
- A reply longer than 1500 characters is cut at the last whitespace before 1500, and `…` is appended.
- `@everyone` and `@here` become `@​everyone` and `@​here`.
- A remember line is dropped for any of these: an unknown key, a value with a newline or URL, a value matching `SECRET_PATTERNS`, or more than `maxRemember` lines.

### C6 Queue and outbox (unchanged formats, new kinds)

- **Queue line** (`queue-lib.buildEntry`): `{message_id, author_id, handle, timestamp, queued_at, request, status: 'new'|'unauthorized'}`. Queue writes dedupe by `message_id`.
- **Outbox line** (`outbox-lib.validateEvent`): `{ts, source, kind, title, detail, refs, request}`.
- **New kinds:** DS-08 adds `accepted`, `declined` and `done`. If D-DS5 is (b), DS-17 adds `merge-approval`, plus the optional fields `decision`, `options`, `pr` and `head`.
- **Ledger mapping** (DS-08 `applyEvent`):

| Event kind | Request status |
|---|---|
| `accepted` | accepted |
| `pr-opened`, `ci-red`, `ci-green`, `merged` | in-progress |
| `blocked`, `decision-needed` | blocked |
| `done` | done |
| `declined` | declined |
| `uat-result`, `release`, `campaign-milestone`, `merge-approval` | unchanged; the event is recorded |

`done` and `declined` are final, and a final status never changes. Every event is recorded in `request_events`, and the refs (GitHub URLs, `#123`, `PR 123`) are merged into `refs_json`, unique, at most 10.

### C7 Context and isolation (`service/context-lib.mjs`)

```js
export function buildContext({ memory, ledger, tierOf, scope, visibility /* 'public'|'private' */,
  dataMessages /* InMessage[] */, kind /* 'data'|'ambient'|'command' */, budgetTokens = 3000 })
// -> { summary: {text, through} | null, recent: Row[], notes: [{ id, name, tier, prefs }], requests: [{ id, status, text, refs, updated }],
//      usedTokens, trimmed: { recent, requests, summary } }
// memory.getUser(id), memory.getSummary(scope), memory.listWindow(scope, { limit, visibilities, privateAuthorIds /* the DATA authors */ });
// ledger.listRequestsFor(userId, { visibilities, openOnly: true, limit: 5 }); tierOf(id) -> 'owner'|'requester'|'member'
```

**Budget.** Token cost is estimated as `estimateTokens(s) = ceil(length / 3)`. The caps are notes 300, requests 400 and summary 700, and recent messages get the rest. When the total is over budget, trim in this order: the oldest recent messages, then the oldest requests, then the summary (hard cut).

**Isolation rules:** each one is a test in DS-10.

| Rule | What it says |
|---|---|
| I1 | Requests in the context belong only to the DATA author or authors. |
| I2 | A public turn includes no private row: no private message, summary or request. A private turn includes only its own DATA authors' private messages and requests, never another user's, even in the same scope. |
| I3 | Notes are only about DATA authors. An author who appears only in recent messages gets no note. |
| I4 | `tier` always comes from `tierOf`, never from the DB, preferences or any message. |
| I5 | Ambient turns get no notes and no requests. |

### C8 Telemetry and heartbeat (`service/telemetry.mjs`, `service/health.mjs`)

```js
export function createLogger({ file, otlp /* {endpoint, serviceName} | null */, fetchImpl = fetch, now = () => new Date() })
// -> { log(level /* 'debug'|'info'|'warn'|'error' */, event /* dotted name */, fields = {}), flush() /* Promise */, close() }
export function writeHeartbeat(file, state) // state: { gateway, lastTurnAt, queueDepth, dailyCostUsd, credentialExpiresAt, version }; adds ts and pid
export function readHeartbeat(file, now = new Date()) // -> { ...state, ageSec } | null
export function isStale(hb, maxAgeSec = 120)
```

Callers never pass message content to `log`. They log ids, sizes, states and costs.

### C9 Presence (`service/presence.mjs`, `.claude/hooks/discord_presence.py`)

```js
export function readPresence(file, { now = new Date(), staleMin = 30 } = {}) // -> { listening: boolean, lastSeenMin: number | null }
```

The hook writes `{"ts": "<iso>", "event": "SessionStart"|"UserPromptSubmit"}`, but only when the payload's `agent_type` is missing or `orchestrator`, and the environment has no `CIMMERIA_DISCORD_TURN`.

### C10 Approvals (DS-17, DS-18; only if D-DS5 (b))

The approvals line is `{ts, kind: 'decision'|'merge', decision?, pr?, head?, choice, user_id, message_id}`.

The button `custom_id` is `appr:<8 hex of sha256(JSON.stringify(event))>:<option index>`. Here `event` is the parsed object that `outbox-lib` `drain` returns, because `drain` does not return raw lines.

`approval-check.mjs --pr <n>` exits with:

| Code | Meaning |
|---|---|
| 0 | approved: an owner record matches the current head and the PR is open |
| 2 | waiting |
| 3 | head changed |
| 4 | closed or merged |
| 1 | usage or error |

### C11 Runner (`service/runner.mjs`)

```js
// Permission rules come from permissions-lib (C13); the runner only places them.
export function buildTurnArgs({ agent, model, budgetUsd, mcpConfig, policy /* C13 TurnPolicy */ })   // -> string[]
export function buildCompactArgs({ agent, model, budgetUsd, mcpConfig, policy })                     // -> string[]; uses policy.disallowed only
export function childEnv(parentEnv, credentialEnv = {}) // -> allow-listed env
export function ensureEmptyMcp(file)
export function resolveClaude(config, { exec }) // -> absolute path to claude.exe; throws on .cmd/.bat/.ps1
export async function runTurn({ command /* string[]: exe + leading args */, args, prompt, cwd, env, timeoutMs, signal, spawnImpl = spawn })
// -> { ok, text, costUsd, usage: { input, output, cacheRead, cacheWrite }, numTurns, durationMs, exitCode,
//      error /* null|'timeout'|'aborted'|'exit'|'no-result'|'is-error'|'rate-limited' */, rateLimit /* null|{ resetsAt } */, credentialExpiresAt, stderrTail }
```

### C12 Prompt (`service/prompt-lib.mjs`)

The prompt has these parts, in this order:

1. The constant preamble, which carries `PROMPT_VERSION`.
2. `SUMMARY`.
3. `RECENT`, oldest first, without the DATA messages.
4. `NOTES`.
5. `REQUESTS`.
6. `DATA`, or `AMBIENT` with its instruction.
7. The output-protocol instruction (C5).

Stable content goes first. The CLI caches its own system prompt and the agent file. Our part stays at 3k tokens or less and is rebuilt every turn.

The preamble also states this turn's access, from C13: `Game client files: readable (cite as SGW/<relative path>)` or `Game client files: not available this turn`, and the read-only commands allowed.

### C13 Turn permissions (`service/permissions-lib.mjs`, DS-26)

Every service turn reads the repo and, when its tier allows, the game client folder. It may run only the exact command lines in `readonly-tools.json`, and it runs with `--permission-mode dontAsk`, so anything not allowed is refused without a prompt. Deny rules win over allow rules in Claude Code, so the secret and state denies hold inside the repo-wide allow.

```js
export const TIERS = ['member', 'requester', 'owner'];            // ascending trust
export class PermissionsError extends Error { /* .problems: string[] */ }
export const SHELL_META = /[;&|<>`\r\n$]/;
export function validateReadonlyTools(list, root, { exists = fs.existsSync } = {}) // -> problems: string[] (the same rules as test/readonly-tools.test.mjs)
export function loadReadonlyTools(root, config, { readFile, exists } = {})         // -> frozen [{ command, reason }]; throws PermissionsError (fail closed: the service does not start)
export function resolveGameDir(root, config, { exists, realpath } = {})            // -> absolute path | null
export function pathStyles(abs)                                                    // -> ['//c/rest', '//C:/rest'] (forward slashes, both drive spellings)
export const SECRET_GLOBS = ['.env*', '**/.env*', '.git/**', '**/*.pem', '**/*.pfx', '**/*.key', '**/*secret*', '**/*token*', '**/*vault*'];
export const STATE_GLOBS = ['.discord-watch/**', '.claude/state/**'];
export const GAME_GLOBS = ['**/sessions/**', '**/*session*', '**/*.log', '**/.cimmeria-install.json', '**/content-ready.json', '**/launcher-installed.json', '**/*credential*', '**/*password*'];
export function denyRules({ roots, gameDir })   // -> string[]: ./ rules + every root x (SECRET_GLOBS + STATE_GLOBS) + gameDir x (SECRET_GLOBS + STATE_GLOBS + GAME_GLOBS), both styles, de-duplicated
export function allowRules({ gameDir, tools })  // -> ['Read(./**)', ...gameDir Read(<style>/**), 'Grep', 'Glob', 'Agent(discord-researcher)', ...tools.map(t => `PowerShell(${t.command})`)]
export function minTier(tiers)                   // -> lowest of the given tiers; [] -> 'member'
export function turnPolicy({ tier, root, gameDir, tools, config }) // -> TurnPolicy
// TurnPolicy = { tier, gameDir /* null unless tier is in config.permissions.gameDirTiers */, addDirs: string[], disallowed: string[], allowed: string[], toolCommands: string[] }
export function redactLocalPaths(text, { root, gameDir, home })  // -> text with root -> '<repo>', gameDir -> 'SGW', home -> '~' (both slash styles, case-insensitive)
```

- **Turn tier.** `turnPolicy` gets `minTier` of the DATA authors' tiers. Ambient and compaction turns are `member`. Only DS-20 computes it.
- **Arguments.** `buildTurnArgs` puts `--add-dir <dir>` (one element each) right after `--model <model>`, because `--add-dir` is variadic, `--disallowedTools ...policy.disallowed` before `--allowedTools ...policy.allowed`, and `--allowedTools` last.
- **Output.** DS-20 runs every reply through `redactLocalPaths` before posting, so no local path or account name reaches Discord.
- **The list.** `readonly-tools.json` is the one reviewed file: exact command lines, a reason of more than 20 characters each, `python tools/<x>.py ...` or `pwsh -NoProfile -File tools/<x>.ps1 ...` forms only, the script must exist, and no `SHELL_META` character. The service never adds entries. Adding one is an owner-reviewed PR that must pass `test/readonly-tools.test.mjs`.
