# factory-replacement: independent review reconciliation

> **Type:** Worknote · **Audience:** orchestrator, packet-reviewer, campaign reviewer, owner · **Updated:** 2026-12-16
> **Companions:** [ledger](../README.md), [wave 5a packets](../packets-w5a.md), [wave 5b packets](../packets-w5b.md), [waves 2-5c](../packets-w2-w5.md)

## Scope

The independent review ("Cimmeria factory: independent review and Claude handoff", 2026-12-16) read tip `b30552860` and ran `npm run test:factory` on Linux, Node 24.24.0: 1,446 tests, 1,390 pass, 56 skip (48 R3, 4 Skid-only, 4 L1), 0 fail. It did not see FR-22. This note reconciles every finding against FR-22 at `fafa8adc1` (worktree `fr-22`, under a ruling check) and its rulings [FR-22.md](FR-22.md) and [FR-22-r2.md](FR-22-r2.md). The review's companion probe script was not supplied to this session; FR-28's harness reproduces each probe observation the review quotes, as a failing test first.

**Verdict on the review:** every blocker stands against FR-22, except the parts listed as covered. None asks for a design reversal. All of it lands as wave 5 hardening (W5a, W5b, W5c) before the campaign review, which keeps the no-live-writes boundary: nothing is pushed, no workflow runs, no setting changes.

**Status legend:** *covered* (cite the test), *amend* (an existing packet changes), *new* (a new packet), *owner* (a BlockedDecision).

## Blockers 1-8

| # | Finding | FR-22 state (fafa8adc1) | Status | Where |
|---|---|---|---|---|
| 1 | Real opt-in wakes nothing: `routes.mjs:363-367` returns no wake for `issues.labeled factory:opt-in`; coalesce by issue and approval generation; define edit, remove/re-add, reopen; a delayed delivery must not revive a revoked approval | Not covered. `admit` accepts the label event and the donor router ignores it. The goldens use the pre-labelled `opened` shortcut. | new, owner | FR-28 (event sequences), FR-29 (lifecycle, generation, normalisation), FR-31 (live re-check at publication), FR-33 (effect key per generation); D-FR25 semantics |
| 2 | One policy pipeline for trace and CLI; admission before route side effects; off or paused refused before credentials, clients, subprocesses, downloads or writes; local pure ops allowed; every COMMANDS key and alias; Git, gh, Claude, PowerShell and transport stubbed separately; typed denials; no inherited credential fallback | Partial. Covered: `route` in mode off prints `wake=[]` and reads nothing; `push` and `republish` give `rejected=UNSUPPORTED_COMMAND`; `ghClient()` throws MODE_OFF before `client()` (all in `factory/tests/cimmeria/trace.test.mjs`); the route decision is gated before route writes (r2). Gaps: `run --offline` still spawns `claude` in mode off; paused is checked only by `admit`; `closeHooks`, `settleSweep`, the carry statuses and `routeComment` run before the gate (`commands/route.mjs:24-80`); `cmdApply` executes without `gateEffects`, so trace and CLI differ; `github.mjs:27` falls back to `gh auth token`; `setClientFactory` returns an unguarded client. | new | FR-30 (entry pipeline, command classes, transport seam), FR-31 (one publication pipeline), FR-41 (route pre-gate writes, CLI equals trace), FR-42 (COMMANDS matrix with separate stubs), FR-32 (no token fallback) |
| 3 | Pause effective at publication; on every write incl. replay and recovery; approval or pause changing after route; fail closed on lookup failure; test injection behind the same guard | Not covered. The guard never reads `paused`. r2 D3 accepted pause as a soft stop. | new, owner | FR-31 (live hook before every forwarded write), FR-30 (transport seam under the guard), FR-28 (`variables`, `failWrites`). D3 is superseded (D-FR26 picks the pause source). |
| 4 | Exact trusted HTTPS origin before credentials; reject other origins, ports, userinfo, overrides; refuse redirects; every page and GraphQL; uploads disabled; mocked transport | Not covered. `github.mjs:37-41` takes any absolute URL and `GITHUB_API_URL`, attaches the token, and follows redirects; the guard passes every GET. This was the open owner call from the FR-18 review. | new, owner | FR-32 (origin.mjs, L6 on github.mjs); D-FR22 origin policy |
| 5 | Converge labels: keep the donor 6-effect parity test; fresh bug 2 requests, conflicting owned kind 3, converged replay 0; remove only factory-owned labels; re-read after partial failure; effect key on subject, generation, result and effect with bot-authored evidence | Not covered. FR-22 ruling 2 accepted 6 writes as donor parity. The probe's DUPLICATE_EFFECT drops only the comment. | new | FR-33. The donor 6-effect plan test stays as the parity test. Deviation, recorded in FR-33: the key omits the result hash on purpose, so two model runs for one generation cannot both publish. |
| 6 | Reject invalid output before the first effect: schema allows story and content, `^kind:` lets them through; check input kinds, output kinds, additions, removals; conflicting input kinds; atomic prevalidation; duplicate result must not claim a closure; a late invalid effect gives zero earlier writes | Not covered. `gateEffects` drops single effects, so a plan half-publishes. `triage.labels` admits any `^kind:`, `^area:`, `^priority:`, `^severity:` label, and `addLabels` creates missing labels. | new, owner | FR-34 (vocabulary, atomic gate); D-FR25 vocabulary |
| 7 | Keep behaviour coverage across defaults: full review without flags, no implicit autofix; unconditional L4 skips stay skipped on Linux; split public CLI rejection from internal fake tests; prompt changes need an approved text diff and assertions; skip counts by reason, owner, release | Partial. Covered: FR-08 `config-profile.test.mjs` and `autofix-profile.test.mjs` assert the L1 defaults; FR-22 counts the 8 L4 skips; FR-27 re-enabled the CLI-skipped cases. Gaps: no behavioural full-review test; the 8 L4 cases have no internal replacement; no skip registry; no prompt golden. | new | FR-35 |
| 8 | Provenance and CI: rights-holder permission for CLI, libs, tests, schemas, fixtures and third-party notices; replace the pending notice; run the pinned Linux suite and donor-backed parity; update the stale ledger; show which checks gate the PR; no writer or schedule | D-FR17 pending; `NOTICE.md` carries the default marked pending. The ledger status table was stale (fixed in this update). No writer or schedule exists (R3 deferred). | owner, new, amend | D-FR24 replaces the D-FR17 default and blocks shipping; FR-39 (pinned Node 22.22.0 run, `sync.mjs check --donor`, gating checks); FR-38 (the gating job); FR-26 (PR body) |

## Cimmeria conditions before activation

| Condition | State | Status | Where |
|---|---|---|---|
| **Trust boundary.** `fr-main`'s prefix is not `factory/`; `gh-readonly-queue/...` reaches the colo; decide whether queue admission is trust; test PR, synchronize, queue, push, dispatch, follow-on jobs and both release-comment triggers; loops tested before automated writes | Partly covered: FR-03 and FR-04 route `factory/*` heads to hosted runners and exclude the marker and bot type from both release-comment workflows (`factory/tests/cimmeria/workflow-guards.test.mjs`). `factory-replacement/*` is a human integration branch, not a factory head. No event matrix and no loop replay test. | new, owner | FR-38 (event matrix incl. `workflow_run` and `pull_request_target` absence), FR-29 fixture `bot-own-events` (the run's own events replayed wake nothing); D-FR21 queue trust |
| **Preserve Cimmeria authority.** Positive per-packet allowlists; real tree incl. renames, deletes, modes; factory-control files vs owner-gated game domains; docs-first, no migrations, seeds, separate worktree and DB, build lane, independent review, REPL UAT; missing evidence blocks readiness | Not covered. `checkPaths` is a short deny list and accepted `CLAUDE.md`, `AGENTS.md`, `.claude/hooks`, `package.json`, docs generation and auth code. | new, owner | FR-36 (paths.mjs, paths.json, readiness evidence, bot-authored markers only, L7 on `lib/ready.mjs`); D-FR27 path policy. The prompt-level rules (docs-first, seeds) are R2 role work; FR-25 lists them as R2 entry conditions. |
| **Replace donor assumptions.** `config.mjs` names Factory CI, Lore, Unreal and donor review boundaries; bind to `ci` and `ci gate` on the right SHA; no Rust change ready on donor checks; map roles, build and lab prerequisites; unsupported outcome for a missing capability; no game subprocess reachable; dependency failure vs model failure | Not covered (L1 kept the donor paths on purpose, D-FR3). | new | FR-37 (CI binding, review boundary), FR-40 (capabilities, UNSUPPORTED_CAPABILITY, spawn proof, failure kinds), FR-36 (evidence per path class) |
| **Required checks.** Path-filtered, no `merge_group`, `.nvmrc` missing; prefer an always-reporting gate; verify live rulesets independently; a pending workflow can block unrelated PRs | Partly covered: `.nvmrc` exists (22.22.0, an earlier frontend pin) and `factory-tests.yml` reads it. Not covered: no `merge_group`, path filter, and a separate workflow that a ruleset would have to require. | new, owner | FR-38 (a `factory` job inside `ci` that `ci gate` needs; `factory-tests.yml` deleted); D-FR23 supersedes D-FR20. Live ruleset verification is an owner step at D-FR15 (FR-39 records the read-only planning read). |
| **Future bot events.** Narrow App identity, expected transition, bounded retries, dedup, trusted state before handoffs; human approval separate; a missing login enables nothing | Partly covered: D-FR5 (no bot default); BOT_LOOP rejects every bot and marker (FR-17); `MAX_HOPS = 5` and `MAX_FIX_ROUNDS = 7` bound the donor loops. Gap: a missing login does not force mode off. | new, owner | FR-30 (no bot login means mode off); D-FR26 (handoff identity, extends D-FR18); FR-25 records the R3 entry conditions |

## Provenance verification

The review's checks match ours: no `tools/factory`, `.github/factory` or `factory-checks` in the tree (FR-01, FR-24 rule (e)); both release-comment workflows exclude the marker and bot type (FR-03, FR-04); `checkParity()` clean (FR-06 `upstream.test.mjs`); source hashes match the pin (`sync.mjs check --donor`, run at every import packet). **Accepted as stated:** neither a matching hash nor an L-id proves behavioural equivalence. Two changes follow:

- **amend, campaign review brief:** review every policy, skip and override change together with the manifest or batch edit that records it, and check each L-id's diff against the behaviour test that names it.
- **new, FR-35:** the skip registry ties each skip reason to an owner, a release condition and an expected count per host, so a skip cannot grow silently.

## Return for independent sign-off

| Ask | Packet |
|---|---|
| Remote SHA | FR-39 records the local `fr-main` SHA; the remote SHA exists only after D-FR15 (owner). FR-26 puts both in the PR body. |
| Exact Node version | FR-39 runs Node 22.22.0 (`.nvmrc`) from the official zip, hash-checked against `SHASUMS256.txt` |
| Totals and named skips | FR-39, from FR-35's registry |
| CLI traces for the event sequence | FR-39 runs FR-29's lifecycle fixtures through the real CLI (FR-41's loopback server) |
| Attempted vs forwarded vs effective | FR-28 adds the three counters; FR-39 tabulates them |
| Zero-write replay and pause cases | FR-31 and FR-33 fixtures; FR-39 tabulates them |
| Donor parity | FR-39 runs `sync.mjs check --donor` |
| Final notice basis | D-FR24 (owner); FR-39 quotes the current `NOTICE.md` status |
| Runner matrix | FR-38's event matrix test; FR-39 prints it |
| Live activation separate | Unchanged: owner-only, outside R1 |

## Decisions raised (BlockedDecision; none blocks coding)

| ID | Decision | Default the packets code to | Blocks |
|---|---|---|---|
| D-FR21 | Is merge-queue admission a trust act? | Yes for human-authored PRs: the factory App gets no merge or enqueue permission (R3), the `factory` CI job always runs hosted, and `factory-replacement/*` is a human branch that may use the colo | Nothing in R1; R3 activation |
| D-FR22 | Trusted API origins | Exactly `https://api.github.com`; no GHES; `policy.json` `trustedOrigins: []` | Nothing |
| D-FR23 | Required-check design (supersedes D-FR20) | Option B: a `factory` job inside `ci` (test.yml) that `ci gate` needs, so `merge_group` and `.nvmrc` are covered and nothing new is required; `factory-tests.yml` is deleted | Nothing; owner verifies the live ruleset at D-FR15 |
| D-FR24 | Licence basis (replaces the D-FR17 default) | Written rights-holder permission covering the imported CLI, libraries, tests, schemas and fixtures, plus third-party notices; `NOTICE.md` stays "pending" until then | **Shipping** (with D-FR15) |
| D-FR25 | Label vocabulary and lifecycle semantics | Triage may add `kind:bug`, `kind:systems`, `kind:chore`, `needs-spec`; factory-owned: the five `kind:` labels and `needs-spec`; title edit and reopen wake nothing; body edit is STALE_APPROVAL; remove then re-add is a new generation and one re-triage | Nothing |
| D-FR26 | Pause source and handoff identity (extends D-FR18) | Pause = repo variable `FACTORY_PAUSED` read live before every write (App needs Variables: read), with `FACTORY_PAUSED` env as a second source; bot-to-agent handoffs stay refused until a named App identity and transition table exist (R3) | Nothing in R1 |
| D-FR27 | Path policy for factory changes | Positive allowlists per triage kind (`bug`, `systems`: `crates/**`, `db/resources/**`, `docs/**`; `chore`: `docs/**`, `tools/**`); factory-control files and owner-gated crates (auth, mercury, wire, protocol, defs, identity, admin API, client, launcher, lab, supervisor) refused; evidence per path class (lane check and test, live-DB test, REPL UAT, independent review) | Nothing in R1 (pilot is off) |

**Superseded:** D-FR20 (by D-FR23); the FR-22 r2 D3 soft-pause ruling (by blocker 3: pause now stops every write, and `FACTORY_MODE=off` stays the hard stop); the D-FR17 default text (by D-FR24's default).

## FR-22: merge as-is

FR-22 should merge to `fr-main` as-is once its ruling check returns `ship`. Nothing above contradicts it; every gap is additive, and W5a builds on its entry, trace and goldens. Its errata (6 writes, 8 L4 skips, the route-decision gate, the D2 line) stay authoritative until FR-26 folds them in. The D3 line is replaced by the pause text in FR-25.
