# factory-replacement: ledger

> **Type:** Reference · **Audience:** The orchestrator and reviewers of this campaign · **Updated:** 2026-12-19
> **Companions:** [work packets](work-packets.md) (rules, contract, wave 1), [packets, waves 2-4, 5c and 5d, close-out](packets-w2-w5.md), [wave 5a](packets-w5a.md), [wave 5b and review-2 passes](packets-w5b.md), [review reconciliation](worknotes/astra-review.md), [second review ruling](worknotes/astra-review-2.md), [third review ruling](worknotes/astra-review-3.md), [fourth review ruling](worknotes/astra-review-4.md), [fifth review ruling](worknotes/astra-review-5.md), [wave 6](packets-w6.md), [wave 7](packets-w7.md), [wave 7 extension](packets-w7-borrow.md), [gh-aw borrow ruling](worknotes/gh-aw-borrow-ruling.md), [owner answers 2026-12-19](worknotes/owner-answers-2026-12-19.md), [resume card](RESUME.md), [recon](worknotes/recon.md)

## Purpose

Replace Cimmeria's Python event factory (`tools/factory/`, `.github/factory/`, `factory-checks.yml`) with a port of the Skid Patrol Node factory. This campaign covers the first slice only:

- **R0:** retire the event factory.
- **#2351 safeguards:** extract them on their own.
- **R1:** port the offline engine with its tests, a fake-GitHub dry-run trace, typed rejections, and review.

R2 (roles and plugin), R3 (Actions wiring and the App), R4 (pilot) and R5 (expand) are later campaigns.

**Authority:** local commits only. No push, no PR, no GitHub settings, no secrets, no live workflows, no closing #2351. Activation stays owner-only.

## Facts (2026-12-19)

| Fact | Value |
|---|---|
| Planning base and rollback SHA | `origin/main` 9a02a3691335915716bf019af0dd923fab144376 (the local `main` is stale; never base on it) |
| Integration branch | `factory-replacement/fr-main` (worktree `fr-main`), at `be6833442` (W1 to W5d, FR-39, the campaign-review fixes, the close-out, all of wave 6 with its fix passes, wave 7a, wave 7b with both fix passes, and FR-57, FR-63, FR-65 and FR-66; no PR, nothing on `main`). `ops` pushes the branch after each merge (the remote tip was `23e4d0e92` when FR-52 was reviewed); coders never push. |
| Independent review | Read `b30552860` on Linux, Node 24.24.0: 1,446 tests, 1,390 pass, 56 skip, 0 fail. Every finding is reconciled in [worknotes/astra-review.md](worknotes/astra-review.md); waves 5a and 5b and the amended 5c carry them. |
| Second independent review | Read `358ba01cd` (after FR-31). Its source file and offline probes were not supplied to the architect; the findings N1 to N6 come from the orchestrator's summary and are ruled in [worknotes/astra-review-2.md](worknotes/astra-review-2.md). At `cc07d392d` on Node 22.23.2: 1,593 tests, 1,501 pass, 92 skip, 0 fail, 0 todo (P7 closed by FR-36). Measured: 32 GitHub requests per triage at `358ba01cd`. |
| Third independent review (merge review) | Read `59eead4c9`. Linux, Node 24.24.0: 1,739 tests, 1,660 pass, 74 skip, 5 fail (the checkpoint tests). Verdict: keep the replacement, hold the merge, one focused correctness pass. Six items and the pause-404 gate are all confirmed, plus one defect found while verifying (A1, offline runs); ruled in [worknotes/astra-review-3.md](worknotes/astra-review-3.md); wave 6 ([packets-w6.md](packets-w6.md)) carries them. Its probe script was not supplied: named native tests replace the 9 failed probes. |
| Fourth independent review (pre-live checklist) | Read `c30f59dae` after wave 6b. Decision: keep the factory off; finish R1, then meet entry conditions before shadow spends a model turn (R2), before live writes (R3) and before a pilot (R4). 33 items: 15 absorbed into FR-51 and FR-52, 17 deferred as entry conditions or backlog, 1 rejected (the reviewer's Linux audit as evidence). No code defect in the offline scope and no new packet. Ruled in [worknotes/astra-review-4.md](worknotes/astra-review-4.md). |
| Fifth independent review (readiness) | Read `28f255592` (1,721 pass, 92 skip). One defect, confirmed with the reviewer's test run read-only: the claim lease is checked before the 3 approval reads and the pause read, not after them, so a lease can expire and still complete (a C28 spec ordering). Wave 7a FR-53 fixes it with 0 extra requests, and the R1 PR waits for it (D-FR44). One hazard found while verifying: a deferred publication finalizes `outcome=completed`. The gh-aw P0 items become offline packets FR-54 to FR-57; the live parts become entry conditions. Ruled in [worknotes/astra-review-5.md](worknotes/astra-review-5.md); wave 7 is in [packets-w7.md](packets-w7.md). |
| gh-aw borrow analysis (owner-requested) | A second, independent read of the owner's gh-aw-factory repository. It confirms that the port already halts on exhausted rounds, so FR-60 pins that, plus three paths FR-55 missed: an unavailable review, a failed review and a failed repair. It adds: no automatic retry after a possible write; Claude limits that hold until a person acts; an audit that every halt label says how to resume; remedies and a status block; an empty credential variable counts as bound; a Gaps section. FR-54 to FR-59 are amended and FR-60 to FR-66 added; FR-53 is unchanged. Ruled in [worknotes/gh-aw-borrow-ruling.md](worknotes/gh-aw-borrow-ruling.md). |
| Donor | `SandboxServers/skid-patrol-2219` at pin 7979a4e6c2a24cd5428da8cf5432efb86d8fa724. The local clone is `_donor\skid-patrol-2219`, a sibling of the Cimmeria checkout; donor `main` is 4 commits ahead. Never modify it. The pinned donor has no API or rate-limit telemetry, so the request meter is Cimmeria-owned (FR-33.2). |
| Donor licence | No LICENSE, NOTICE or COPYING at the root; `plugins/skid-factory/.claude-plugin/plugin.json` says `"license": "MIT"` (D-FR17) |
| Required checks on `main` | Ruleset 24891672: only `ci gate` (test.yml), merge queue squash. `factory checks` is **not** required, so retiring it breaks no gate. |
| #2351 | Open, head `ef-w1l`, +2991/-69. Its safeguards are FR-03; its loop guard (loop-graph, loop-limits, the regen-docs generation counter, `tools/factory/loopguard*`) belongs to the retired design and is not carried (D-FR11). |
| Old event factory references on `main` | `.gitattributes:21`, `tools/docs-gen/tools_catalog.toml:115` (it generates the `tools/README.md:216` row), `.github/workflows/factory-checks.yml`. Nothing else outside `tools/factory/` and `docs/analysis/event-factory/` (16 tracked files). |
| Self-hosted `runs-on` lines | 32 in 15 workflows. 30 carry the fork and Dependabot clause. 2 run only on `main` or on a schedule (`pr-container.yml` `report`, `test.yml` `nightly-report`) and are exempt. |
| `issue_comment` workflows | `release-on-comment.yml`, `launcher-release-on-comment.yml` |
| Node | `.nvmrc` 22.22.0. Root `package.json` is the markdown tooling with no `"type"`, and it stays that way. The suite has run on the dev host's Node 22.23.2 and the first review's Node 24; FR-39 runs it on 22.22.0, with the request counts before and after. |

## Donor import map (read at the pin)

| Donor piece | Size | R1 disposition | Packet |
|---|---|---|---|
| `factory/lib/*.mjs` | 53 files | 51 imported (50 in batches plus the hand-split effects.mjs). `capture.mjs` and `png.mjs` (Unreal capture) are dropped. `effects.mjs` (726 lines) is split. | FR-07..14 |
| `factory/cli.mjs` | 2157 lines, 25 commands | Split into `factory/commands/*.mjs`. The 4 `capture-*` commands are dropped. | FR-15, FR-16 |
| `factory/schemas/*.json` | 18 | All imported, as data. Unsupported agents are rejected before validation. | FR-08 |
| `factory/setup-app.mjs`, `check-subcommands.mjs`, `reconcile-watchdog.mjs`, `tasks/docs-keeper.md` | | Deferred to R3 (App creation is owner-only) and R2 | - |
| `factory/milestone.json`, `perf-budget.json`, `capture/` | | Dropped (Skid content) | - |
| `plugins/skid-factory/` | plugin.json, 18 agents, hooks.json (SessionStart, PreToolUse guard-edits, PostToolUse post-edit-source, TaskCompleted and SubagentStop require-tests, Stop emit-session), 6 scripts, 7 skills | Agents, hooks and scripts deferred to R2. The 7 skills are Skid-only and dropped. Cimmeria's shared roles and skills are untouched. | - |
| `.github/workflows/factory.yml` (752 lines), `factory-ci.yml`, `factory-reconcile.yml` | secrets `FACTORY_APP_PRIVATE_KEY`, `CLAUDE_CODE_OAUTH_TOKEN`; vars `FACTORY_APP_ID`, `FACTORY_BOT_LOGIN` (defaults to `skid-factory[bot]`), `FACTORY_REVIEWERS`, `FACTORY_AUTOFIX_USERS`, `FACTORY_RECONCILE_ISSUE`, `FACTORY_CAN_WRITE_WORKFLOWS` | Deferred to R3. None are imported. | - |
| `tests/*.test.mjs` | 90 files; 3 are over 700 lines | 66 ported (3 split). 12 Skid-only tests are dropped and 12 workflow- or doc-reading tests are deferred to R3 (lists in FR-06). | FR-07..14, FR-19..21 |
| Markers | `<!-- skid-factory:hop=N agent=X round=R -->`, plus 28 more kinds (`amend-`, `checkpoint`, `contract`, `nits`, `reconcile*`, `review-round`, ...) | One transform: `skid-factory` becomes `cimmeria-factory` everywhere | FR-06 |
| Bot identity | `factoryBotLogin()` falls back to `skid-factory[bot]`; the user-agent is `skid-factory`; the signature reads `<sub>skid-factory · agent · hop` | No fallback, so it fails closed (D-FR5). The rest follows the transform. | FR-08 |
| Default autofix | `autofixUsers` falls back to `FACTORY_REVIEWERS` | That fallback is removed (D-FR6) | FR-08 |
| Env | `SKID_FACTORY_HOP`, `SKID_LORE_*`, `SKID_RUNNER_*`, `SKID_MCP_PORT`, `SKID_ENSURE_MCP` | `SKID_` becomes `CIM_`. The Lore, runner and MCP ones are inert in R1. | FR-06 |

## Decisions

| ID | Decision | Status | Reason |
|---|---|---|---|
| D-FR1 | The scope is R0, the #2351 safeguards and R1. R2-R5 get their own campaigns. | Decided | Per the brief |
| D-FR2 | The engine goes in a top-level `factory/`, with tests in `factory/tests/`, Cimmeria code in `factory/cimmeria/` and upstream tooling in `factory/upstream/`. It uses `.mjs` only, `factory/** text eol=lf`, and no root `"type"`. | Decided | Donor paths keep syncs cheap, and module semantics stay unchanged repo-wide |
| D-FR3 | Import the whole donor lib except capture and png, so the full CLI loads. Unreal and Lore code paths stay, unreachable behind the policy deny lists (agents, dispatch types, commands), and are allowlisted in the scan with a reason. The config fork (L1) is minimal: bot login, autofix fallback and incremental review only; path constants wait for R2/R3. | Decided | It is a working port, not a fork of a subset. R2 and R3 need the rest. |
| D-FR4 | Donor files arrive verbatim or through recorded transforms. Files are split only above 700 lines (`cli.mjs`, `effects.mjs`, 3 tests). Donor files of 500-700 lines stay whole, with a manifest note. Every local edit is recorded and hash-pinned. | Decided | Upgrades stay mechanical, and parity is testable |
| D-FR5 | `FACTORY_BOT_LOGIN` has no default: unset means no factory actor, and bot events never wake. | Decided | No donor bot fallback |
| D-FR6 | No default autofix of human PRs: the `FACTORY_REVIEWERS` fallback goes, and triage mode wakes only the triage agent. | Decided | Kickoff |
| D-FR7 | `INCREMENTAL_REVIEW_ENABLED = false` | Decided | Start with full review |
| D-FR8 | The policy acts at two choke points: `admit()` before `route()`, and a write guard around every non-GET GitHub call. Anything unclassified is refused. | Decided | No donor code path can bypass it |
| D-FR9 | The marker prefix is `cimmeria-factory:`. The safeguards match that prefix. | Decided | Follows from D-FR4 |
| D-FR10 | Runner routing uses `startsWith(github.head_ref \|\| github.ref_name, 'factory/')`, so `factory/*` heads go to hosted runners and the merge queue stays on the colo | Decided | Same as D-EF39 |
| D-FR11 | #2351's loop guard, loop graph, generation counter and regen-docs timeout are not carried | Decided | They belong to the retired Python design |
| D-FR12 | `factory-tests.yml` (hosted, `contents: read`, no secrets) replaces `factory-checks.yml`. It is not required. | Amended by D-FR23 | It runs real tests, never a dummy check. It is inert until pushed. FR-38 moves it into `ci` as the `factory` job and deletes `factory-tests.yml`. |
| D-FR13 | Every packet merges no-ff into `fr-main` in the listed order. Packet worktrees branch from `fr-main` at dispatch. The campaign ships as one PR from `fr-main`. | Decided | Packets build on each other, and nothing is pushed this session |
| D-FR14 | R1 keeps the donor agent ids (`cpp-implementer`, ...). R2 renames them. | Decided | Avoids schema churn in R1 |
| D-FR15 | **Push `fr-main` and open the campaign PR** | Decided (owner, 2026-12-19) | `ops` opens the campaign PR only after the wave 7 campaign review ships; the owner merges. Supersedes D-FR44's early path. [Owner answers](worknotes/owner-answers-2026-12-19.md). |
| D-FR16 | **Close #2351 as superseded by FR-03 and FR-04** (FR-26 drafts the note) | Decided (owner, 2026-12-19, round 2): close it now | Owner action: the orchestrator may not close PRs. The owner closes it with the [drafted note](worknotes/issue-2351-note.md), which points at `factory-replacement/fr-main`. Blocks nothing. |
| D-FR17 | **The provenance and licence text in `factory/upstream/NOTICE.md`**. The default is "same org; MIT per the donor plugin.json". | Replaced by D-FR24 | There is no donor LICENSE. FR-06 wrote the default, marked pending; the review asks for written permission, so D-FR24's default replaces this one. |
| D-FR18 | **The factory App and bot login**. Tests use the placeholder `cimmeria-factory[bot]`, and production reads the variable with no default. | Decided (owner, 2026-12-19) | A dedicated GitHub App that the owner creates and installs; repository files hold placeholders only. R3 (E-R3-3). |
| D-FR19 | **The opt-in label** (default `factory:opt-in`), **the approver roles** (default admin and maintain), and **the first live mode** (default `triage`) | Decided (owner, 2026-12-19) | Opt-in label; the first live mode posts triage comments only; the owner is the sole approver. Narrowing approval to the owner changes `policy.json`, so it is an R3 packet (E-R3-13), not wave 7. [Owner answers](worknotes/owner-answers-2026-12-19.md#d-fr19-the-owner-as-sole-approver). |
| D-FR20 | **Should `factory tests` join `ci gate` or become required?** The default is no. | Superseded by D-FR23 | The review showed a path-filtered, non-queue workflow cannot gate safely. |
| D-FR21 | **Is merge-queue admission a trust act?** Default: yes for human-authored PRs; the factory App gets no merge or enqueue permission (R3); the `factory` job always runs hosted; `factory-replacement/*` is a human branch that may use the colo. | Decided (owner, 2026-12-19, round 2): hosted runners for every factory job not involving the lab; lab work on a self-hosted Windows runner with the game installed. **D-FR21a and D-FR21b open** | E-R3-4 amended (inference and lab rows), E-R4-6 new (the lab runner runs `main` code or an owner-approved same-repository head, holds no secret, runs no model). D-FR21a (factory PRs in the colo merge queue) blocks R4; D-FR21b (inference hosted, the architect default, or the owner's runner) blocks the R2 inference workflow. [Ruling](worknotes/owner-answers-2026-12-19.md#d-fr21-hosted-runners-and-a-lab-runner). |
| D-FR22 | **Trusted API origins.** Default: exactly `https://api.github.com`, no GHES, `trustedOrigins: []`. | Decided (owner, 2026-12-19, round 2): the default | FR-32 codes it; R3 confirms it. |
| D-FR23 | **Required-check design** (supersedes D-FR20, amends D-FR12). Default, option B: a `factory` job inside `ci` that `ci gate` needs; no new required check. | Decided (owner, 2026-12-19, round 2): the default | FR-38. Owner action: check that the `main` ruleset still requires only `ci gate` when the campaign PR opens. |
| D-FR24 | **Licence basis** (replaces the D-FR17 default). Default: written rights-holder permission covering the imported CLI, libraries, tests, schemas and fixtures, plus third-party notices; `NOTICE.md` stays pending until then. | Decided (owner, 2026-12-19) | An attribution-only NOTICE; no written permission needed. No longer blocks shipping. FR-59's brief adds the `NOTICE.md` status line ([addendum](worknotes/owner-answers-2026-12-19.md#fr-59-brief-addendum)). |
| D-FR25 | **Label vocabulary and lifecycle semantics.** Default: triage may add `kind:bug`, `kind:systems`, `kind:chore`, `needs-spec`; factory-owned are the five `kind:` labels and `needs-spec`; title edit and reopen wake nothing; body edit is STALE_APPROVAL; remove then re-add is a new generation. | Decided (owner, 2026-12-19, round 2): the default | FR-29, FR-34; E-R3-5 is a decided gate. With D-FR28, a title edit makes the approval stale (it still wakes nothing). |
| D-FR26 | **Pause source and handoff identity** (extends D-FR18). Default: repo variable `FACTORY_PAUSED`, read live before every write and failing closed (the App needs Variables: read), with the env var as a second source; bot-to-agent handoffs stay refused until R3 names an App identity and a transition table. | Decided (owner, 2026-12-19, round 2): allow handoffs from the App now (not the default) | Not buildable before R3 (a `policy.json` change; D-FR43). E-R3-14 new: transition table, App identity check, data not prose, depth 3, 6 per issue per generation, pause kill switch, no paid handoff while D-FR35 is unset, refusals write nothing. Safe with those bounds; no re-ask. FR-31 (pause) stands. [Ruling](worknotes/owner-answers-2026-12-19.md#d-fr26-handoffs-from-the-app). |
| D-FR27 | **Path policy for factory changes.** Default: positive allowlists per kind, factory-control files and owner-gated crates refused, evidence per path class ([astra-review.md](worknotes/astra-review.md)). | Decided (owner, 2026-12-19, round 2): a denylist only (not the default). **D-FR27a open** | E-R4-7 new: a mandatory deny set (repository and agent control, `factory/`, what runs on trusted machines, secret paths, owner-gated crates), both sides of a rename, normalized matching, a classification test for new top-level paths. D-FR27a (docs-only first pilot under a denylist) blocks R4. [Ruling](worknotes/owner-answers-2026-12-19.md#d-fr27-a-denylist-only). |
| D-FR28 | **Reapproval policy.** Default: an approval covers `inputHash` (issue body only, CRLF as LF, trailing whitespace and trailing blank lines ignored; the title is not covered), `policyVersion` (policy.json and paths.json) and the approved scope; a closed issue, a changed body or policy, or a demoted approver makes it stale; reapproval is removing and re-adding the opt-in label (a new generation). | Decided (owner, 2026-12-19, round 2): body, title, policy, scope and role | The title joins `inputHash`: E-R2-11 new, an early R2 offline packet (FR-34.2 hashes the body only; the goldens with `subject.approval` change there, not in wave 7). |
| D-FR29 | **API budgets and claim lifetime.** Default: fresh triage at most 15 requests, a completed replay 0 writes, a conflicting kind at most 20, an unrelated label 0 requests, a paused publication 0 writes, an exhausted budget 0 model calls; approval read once per operation, pause read before every write; claim TTL 60 minutes (`policy.json` `claim.ttlMinutes`). | Claim lifetime decided (owner, 2026-12-19, round 2): 60 minutes; budget numbers stay with D-FR35 (deferred) | No change: `claim.ttlMinutes` is 60. FR-33.2, FR-33.3. |
| D-FR30 | **Approval evidence.** The approval-time input comes from the earliest bot claim's `input=`, else a labeled opt-in payload's body, else an opened payload carrying the opt-in label. None: `UNAUTHORIZED_APPROVAL`; a mismatch with the live body: `STALE_APPROVAL`. | Decided (architect; the owner may ask for claim-only) | Review 3 item 3. 0 extra requests. FR-48. |
| D-FR31 | **Ownership.** One verdict gates connected triage `run` (claim-less included) and every triage publication write; a completed generation writes nothing; serialisation is an R3 entry condition. | Decided (architect) | Review 3 item 2. FR-46, FR-47. |
| D-FR32 | **Consistency boundary.** A fresh approval read (+3 reads) and a local lease check before the completing PATCH and the ambiguous retry; a refusal leaves the claim uncompleted and records `publication { sent, stoppedAt, reason }`; no atomicity claimed. | Decided (architect) | Review 3 item 4. FR-50. |
| D-FR33 | **Deferred stops and notices.** A `deferred:` stop publishes nothing; a stop notice is keyed op `notice`, never `comment`. | Decided (architect) | Review 3 item 5. FR-49. |
| D-FR34 | **Physical metering.** The meter pages itself (100 per page, 50 pages), counts each request, refuses incomplete history, and reports `core`, `graphql` and the token variable's name. | Decided (architect) | Review 3 item 6. FR-45. |
| D-FR35 | **Request budgets.** Route plus apply at most 20 fresh and 22 conflicting; full flow at most 30 and 32; values in `factory/tests/cimmeria/budgets.mjs`, never in `policy.json`. | Deferred (owner, 2026-12-19; coded defaults stay) | The owner decides budgets later. No paid model turn in R2 or R3 until then. FR-44, FR-50. |
| D-FR36 | **Test capability profile.** `withCapabilities(list, fn)` in `policy.mjs`, test-only (reference-scan rule `n`); no env var or flag; `policy.json` unchanged. | Decided (architect) | Review 3 item 1. FR-43. |
| D-FR37 | **The pause variable must exist** (amends D-FR26): at activation a missing or unreadable `FACTORY_PAUSED` is PAUSED. | Decided (owner, 2026-12-19): a repository variable; missing, unreadable or malformed means paused | R3 entry condition; not the 1-line fix the brief allowed ([ruling](worknotes/astra-review-3.md#ruling-on-the-pause-404-exception)). The owner accepted the extension: a malformed value is also PAUSED, and the environment variable can never unpause (E-R3-1). |
| D-FR38 | **Finalize publishes nothing outside pilot.** "Deferred" is a disposition, not an outcome: `apply` and `finalize` set `disposition=deferred`, and consumers read it before `outcome`. Pilot finalize is an R4 entry condition. | Decided (architect) | [Wave 6b ruling](worknotes/wave6b-ruling.md). FR-49, the 6b fixes; FR-52 documents it. |
| D-FR39 | **The model runtime for R2.** Default: subscription only with no paid-API fallback and no API key in the model environment; the owner authorizes the first shadow turns (the canary); an isolated home and a fixed CLI location. | Decided (owner, 2026-12-19): an Actions workflow on a runner the owner registers, with an API key as a repository secret | Replaces the default. E-R2-2 amended, E-R2-8 (key confinement) and E-R4-5 added; the key goes in an Environment secret limited to `main` (architect). Unsafe on today's `run.mjs`; no paid turn before E-R2-1, E-R2-2, E-R2-8 and E-R2-9 ([flags](worknotes/owner-answers-2026-12-19.md#safety-flags)). |
| D-FR40 | **Approved context** (amends D-FR28). Default: the title is added to `inputHash`; comments reach the model only from approver roles. | Decided (owner, 2026-12-19): the issue or PR text, the approved docs and the source tree. D-FR40a decided (round 2): comments only from the approver, PR text only from write-access authors, never PR code | Wider than the default. E-R2-5 amended (twice: round 2 adds the approver predicate of E-R3-13, brought forward, and comment digests in the receipt), E-R2-9 added (a pinned default-branch checkout, read-only tools, no credentials, `.git` and ignored files denied). [Round 2](worknotes/owner-answers-2026-12-19.md#round-2-what-the-model-reads). |
| D-FR41 | **Upstream contributions to the donor.** Default: none until D-FR24 is settled. | Decided (owner, 2026-12-19) | None; changes stay local. |
| D-FR42 | **Lease recheck.** The lease is checked locally after every read and once more in the live hook immediately before the completing PATCH, with no margin. No ownership re-read. Only fencing closes the window left (E-R3-2). | Decided (architect) | Fifth review item 2. FR-53. |
| D-FR43 | **No new CLI command in wave 7.** A command needs a class in `policy.json`, which changes `policyVersion` and both goldens. `/factory reassess` is E-R3-9. | Decided (architect) | Fifth review item 3c. Wave 7. |
| D-FR44 | **Wave 7a gates the R1 PR; 7b and 7c do not.** If D-FR15 lands first, ship from the first tip with FR-53, and continue wave 7 on a new branch. | Superseded by D-FR15 (owner, 2026-12-19): the PR opens only after the wave 7 campaign review | Fifth review item 1c. [packets-w7.md](packets-w7.md#waves-merge-order-and-review-gates). |
| D-FR45 | **Transient policy.** Deterministic, no model call. Outage and runner classes get 3 attempts (60 s, then 300 s), then hold or a human. Rate limits and subscription exhaustion hold. Unknown goes to a human. The Claude signatures are provisional until R2. | Decided (architect; the owner may change the counts) | Fifth review item 3d. FR-54; E-R2-7. |
| D-FR46 | **Stop report.** Seven fields plus `success`, which is true only for a completed run that was not deferred, not stopped mid-publication and not halted. `finalize` writes it. `outcome` is unchanged (D-FR38 stands). | Decided (architect) | Fifth review items 3a and 4b. FR-55, FR-57; E-R3-10. |
| D-FR47 | **Status-page fetch.** May a runner fetch a public status page to set or clear a hold? Default: no; holds use local signals only (CLI result envelope, HTTP status). | Decided (owner, 2026-12-19): yes, one fixed URL; amended by D-FR47a (round 2): both the Claude and the GitHub status page | Two pinned constants in a closed map, each fetched on its own under every E-R3-11 constraint, one shared closed-set parser, and each page acts only on its own hold family ([ruling](worknotes/owner-answers-2026-12-19.md#d-fr47a-two-status-pages)). Allow-list design and E-R3-11: token-less GET, size and time caps, a closed result set; it may set a hold and clear only its own, never a `human` hold. gh-aw borrow rec. 4. [Ruling](worknotes/gh-aw-borrow-ruling.md#decisions). |
| D-FR48 | **Diagnose budget.** A bounded read-only Diagnose stage, and its subscription turn budget per stop (D-FR39 family). Default: no Diagnose stage. | Decided (owner, 2026-12-19): yes, with a small turn budget | E-R2-10 and E-R3-12: read-only role, 3 turns, once per stop digest, advisory only (never changes a D-FR45 decision). Live use waits on D-FR35. gh-aw borrow rec. 16. [Ruling](worknotes/gh-aw-borrow-ruling.md#decisions). |
| D-FR49 | **Refile and branch-maintenance scope.** May the factory create follow-up issues or merge base into a factory PR? Default: neither. | Decided (owner, 2026-12-19): neither | Current behaviour. gh-aw borrow rec. 17 and "do not borrow". [Ruling](worknotes/gh-aw-borrow-ruling.md#decisions). |

Round 2 of the owner answers (2026-12-19) leaves three re-asks, briefed in [§ Round 3 brief](worknotes/owner-answers-2026-12-19.md#round-3-brief-the-questions-to-re-ask). None blocks wave 7.

| ID | Decision | Status | Reason |
|---|---|---|---|
| D-FR21a | **Factory-written PRs in the merge queue.** Default: a person's queueing is the trust act, so the PR's code runs on the colo pool in `merge_group`; the App can never queue. | BlockedDecision (owner) | The D-FR21 answer is silent on the queue, which routes by event, not author. Blocks R4. |
| D-FR21b | **Where inference runs.** Default (architect): GitHub-hosted, per D-FR21; an owner-registered runner only under E-R2-8. | BlockedDecision (owner confirms) | D-FR39 said "a runner the owner registers"; D-FR21 says hosted. Both meet E-R2-8. Blocks the R2 inference workflow only. |
| D-FR27a | **The first pilot kind under a denylist.** Default: the first pilot runs change only `docs/**` minus the deny set; then the denylist alone. | BlockedDecision (owner) | E-R4-2's "docs-only chore first" needs one positive scope that a denylist cannot express. Blocks R4. |

D-FR45 is amended by the [gh-aw borrow ruling](worknotes/gh-aw-borrow-ruling.md#corrections-to-wave-7) (architect): a ninth class `claude_auth_expired` holds; every hold has a `release` (`time` for a GitHub rate limit, `human` otherwise); a retry needs `written === false`.

## Packet status

Waves: W1 (6) → W2 (6) → W3 (6) → W4 (5) → W5a (6) → W5b (6) → W5c (6) → W5d (6) → sign-off (1) → close-out (1) → W6a (6) → W6b (2) → W6c (2) → W7a (1) → W7b (6) → W7c (7). 73 packets in all: FR-60 to FR-66 were added by the [gh-aw borrow ruling](worknotes/gh-aw-borrow-ruling.md), FR-53 to FR-59 by the [fifth review](worknotes/astra-review-5.md), FR-43 to FR-52 by the [third review](worknotes/astra-review-3.md); FR-27 was added by the [FR-11 ruling](worknotes/FR-11.md), FR-28 to FR-42 by the [first review](worknotes/astra-review.md), and the passes FR-33.2 to FR-33.5, FR-34.2, FR-38.2 and FR-41.2 by the [second review](worknotes/astra-review-2.md), which added no new packet. Packets merge no-ff into `fr-main`; the specs are in [work-packets.md](work-packets.md) (rules, contract, W1), [packets-w2-w5.md](packets-w2-w5.md) (W2-W4, W5c, close-out), [packets-w5a.md](packets-w5a.md) (W5 rules, contract amendments, W5a) and [packets-w5b.md](packets-w5b.md) (W5b, the FR-40, FR-35 and FR-39 specs, and the review-2 passes with contracts C18 to C20).

| Packet | Wave | Title | Agent | Status |
|---|---|---|---|---|
| FR-01 | 1 | Retire the Python event factory | packet-coder | Integrated |
| FR-02 | 1 | Mark event-factory historical | documentation-writer | Integrated |
| FR-03 | 1 | Workflow safeguards from #2351 | packet-coder | Integrated |
| FR-04 | 1 | Workflow guard tests | rust-gameserver-dev | Integrated |
| FR-05 | 1 | Node scaffold and the factory-tests workflow | packet-coder | Integrated |
| FR-06 | 1 | Upstream manifest and sync tool | rust-gameserver-dev | Integrated |
| FR-07 | 2 | Import batch A1: leaf libs | packet-coder | Integrated |
| FR-08 | 2 | Import batch A2: Cimmeria config and config leaves | packet-coder | Integrated |
| FR-09 | 2 | Import batch B1: core libs and the effects split | rust-gameserver-dev | Integrated |
| FR-10 | 2 | Import batch B2: decompose and core tests | packet-coder | Integrated |
| FR-11 | 2 | Import batch C1: GitHub-side libs | packet-coder | Integrated |
| FR-12 | 2 | Import batch C2: scorecard, finalize, review wiring | packet-coder | Integrated |
| FR-13 | 3 | Import batch D1: reconcile | packet-coder | Integrated |
| FR-14 | 3 | Import batch D2: checkpoint | packet-coder | Integrated |
| FR-15 | 3 | CLI import and split, part 1 | rust-gameserver-dev | Integrated |
| FR-16 | 3 | CLI split, part 2 and the entry | rust-gameserver-dev | Integrated |
| FR-17 | 3 | Cimmeria policy module | rust-gameserver-dev | Integrated |
| FR-18 | 3 | GitHub write guard and fake GitHub | rust-gameserver-dev | Integrated |
| FR-19 | 4 | CLI-dependent donor tests, part 1 | packet-coder | Integrated |
| FR-20 | 4 | CLI-dependent donor tests, part 2 | packet-coder | Integrated |
| FR-21 | 4 | CLI-dependent donor tests, part 3 | packet-coder | Integrated |
| FR-27 | 4 | Re-enable the CLI-skipped donor cases | packet-coder | Integrated |
| FR-22 | 4 | Policy wiring, the `trace` command and golden traces | rust-gameserver-dev | Integrated |
| FR-28 | 5a | Harness: lifecycle fake state, event sequences, review probes | rust-gameserver-dev | Integrated |
| FR-32 | 5a | Trusted-origin transport (L6) | packet-coder | Integrated |
| FR-38 | 5a | `factory` job inside `ci gate`; trigger matrix | packet-coder | Integrated |
| FR-29 | 5a | Approval lifecycle and a real opt-in | rust-gameserver-dev | Integrated |
| FR-30 | 5a | One entry pipeline and command classes | rust-gameserver-dev | Integrated |
| FR-31 | 5a | Publication pipeline with live pause and approval checks | rust-gameserver-dev | Integrated |
| FR-37 | 5b | Bind readiness to `ci` and the review boundary (L1) | packet-coder | Integrated |
| FR-33 | 5b | Converge labels; effect key per generation | rust-gameserver-dev | Integrated |
| FR-41 | 5b | No route side effects before the gate; CLI equals trace | rust-gameserver-dev | Integrated |
| FR-42 | 5b | COMMANDS matrix with separate stubs; tokenless agent env | rust-gameserver-dev | Integrated |
| FR-34 | 5b | Label vocabulary and the atomic gate | packet-coder | Integrated |
| FR-36 | 5b | Path policy and readiness evidence (L7), plus the `scopeFor` addendum | rust-gameserver-dev | Integrated at `cc07d392d` ([addendum](worknotes/FR-36.md) applied); W5b wave review pass 1 fix N1 and N2 |
| FR-38.2 | 5c | Gate refuses a required-but-skipped `factory` job; renames classified by both names (N6) | packet-coder | Integrated (merge 6283bfd22) |
| FR-40 | 5c | Capabilities and failure kinds | packet-coder | Integrated (merge 5a9eb095b) |
| FR-33.2 | 5c | Request budget, meter, one live check per operation (N1) | rust-gameserver-dev | Integrated (merge a9d86448a) |
| FR-34.2 | 5c | Approval validity: closed, edited, demoted, policy changed (N5) | rust-gameserver-dev | Integrated (merge 55d114bb5) |
| FR-41.2 | 5c | Pause and approval rechecked before the model; rate-limit stop (N2) | rust-gameserver-dev | Integrated (merge c06c8e43e) |
| FR-33.3 | 5c | Execution claim per approval generation (N3) | rust-gameserver-dev | Integrated (merge 094046633) |
| FR-33.4 | 5d | Labels first, completion marker last (N4) | rust-gameserver-dev | Integrated (merge a08d5ec90) |
| FR-33.5 | 5d | Recovery from an interrupted publication; failure injection (N4) | rust-gameserver-dev | Integrated (merge 483d4dc89) |
| FR-24 | 5d | Reference scan (amended: origin, auth, seam, trigger, clock-seam rules) | packet-coder | Integrated (merge 3bb4ae3e3) |
| FR-23 | 5d | Rejection fixtures for every policy code (amended: 18 codes, 22 rows) | packet-coder | Integrated (merge c71caf92b) |
| FR-35 | 5d | Skip registry, internal L4 tests, prompt golden, todo 0, review-2 index | packet-coder | Integrated (merge 2ef0bae73) |
| FR-25 | 5d | Factory docs (amended: claim, order, recovery, budgets, approval record) | documentation-writer | Integrated (merge 43c35aef3) |
| FR-39 | sign-off | Pinned-Node sign-off run, with request counts and failure injection | packet-coder | Integrated (merge 6f5aec90d) |
| FR-26 | close | Close-out, #2351 note and PR body drafts (amended) | documentation-writer | Done in this slice |
| FR-43 | 6a | Test capability profile; checkpoint tests reach the spawn (L10) | packet-coder | Integrated (merge `979897455`) |
| FR-44 | 6a | Full-flow request counters and budget constants | packet-coder | Integrated (merge `5364e9849`) |
| FR-45 | 6a | Physical metering and complete history (L4) | packet-coder | Integrated (merge `48f967537`) |
| FR-48 | 6a | Approval evidence | packet-coder | Integrated (merge `0b07b605d`) |
| FR-46 | 6a | Ownership verdict and the run gate; offline refusal (L4) | rust-gameserver-dev | Integrated (merge `835dfbc03`) |
| FR-47 | 6a | Ownership at publication (L4) | rust-gameserver-dev | Integrated (merge `0b7a8503b`); the wave 6a fixes merged as `1adf5af09`, and wave 6a review pass 2 returned ship |
| FR-49 | 6b | Deferred stops write nothing; notice key (L4) | packet-coder | Integrated (merge `9bf8ce5c9`) |
| FR-50 | 6b | Terminal check before completion; partial-progress record (L4) | rust-gameserver-dev | Integrated (merge `3aa28a422`); the wave 6b fixes merged as `c30f59dae`, and wave 6b review pass 3 returned ship |
| FR-51 | 6c | Two-host sign-off and the review-3 index | packet-coder | Integrated (merge `23e4d0e92`; tested SHA `266a4cb01`; evidence in [worknotes/signoff.md](worknotes/signoff.md)) |
| FR-52 | 6c | PR body, architecture doc, factory README and ledger | documentation-writer | Integrated (merge `8ff39faff`; review fix `e32413a8c`); scope amended by the fourth review. The wave 6c and campaign review fixes (`FR-w6c-fix`, pass 3 ship) merged as `adbc88180` |
| FR-53 | 7a | Recheck the lease after the last read before the completing PATCH | packet-coder | Integrated (merge `396e5575c`) |
| FR-54 | 7b | Deterministic transient classification | packet-coder | Integrated (merge `0df284d3b`); wave 7b pass 1: ship |
| FR-56 | 7b | Reassessment decision and its read-only facts | packet-coder | Integrated (merge `9161ac4d0`); wave 7b pass 1: ship |
| FR-55 | 7b | The stop report and the success guard | packet-coder | Integrated (merge `91752ee5e`); wave 7b pass 1: decision, ruled in [wave7b-ruling.md](worknotes/wave7b-ruling.md) |
| FR-w7b-fix | 7b | Wave 7b fixes: failed-read lookups first, a recorded write blocks a retry, field meanings (FR-55) | packet-coder | Integrated (merge `865493d6d`; pass 2 fixes `FR-w7b-fix2`, merge `027bbea36`) |
| FR-60 | 7b | The review loop never ends as success (pin tests) | packet-coder | Integrated (merge `1dac0c3c0`) |
| FR-64 | 7b | A forbidden credential variable counts even when empty | packet-coder | Integrated (merge `0721bcc21`) |
| FR-62 | 7b | Upstream holds that only a person releases | packet-coder | Integrated (merge `4fdfbffe7`) |
| FR-57 | 7c | Finalize writes the stop report and the success output (L4) | packet-coder | Integrated (merge `e17b4cf3f`) |
| FR-63 | 7c | CI Doctor invariants (pin tests) | packet-coder | Integrated (merge `7d1668338`) |
| FR-65 | 7c | A remedy for every rejection code | packet-coder | Integrated (merge `938d0ac39`) |
| FR-66 | 7c | A status block with a digest and a next step | packet-coder | Integrated (merge `be6833442`) |
| FR-61 | 7c | Every halt or blocker label says how to resume (audit test, L11) | packet-coder | Coding (alone, from `be6833442`) |
| FR-58 | 7c | The review-5 index and the Windows run at the wave 7 tip | packet-coder | BlockedDependency (FR-61) |
| FR-59 | 7c | Docs: lease recheck, stop report, reassessment, transient classes | documentation-writer | BlockedDependency (FR-58) |

**Wave delivery:** every wave integrates on `fr-main` (no per-packet PRs); the campaign ships as one PR (D-FR13, D-FR15). Wave reviews ran after FR-31 (W5a), FR-36 (W5b), FR-33.3 (W5c) and FR-25 (W5d); FR-39 then ran on the reviewed tip, and the campaign review (pass 3: ship) used the [amended brief](packets-w2-w5.md#wave-5c-and-5d-review-2-passes-rejection-cases-reference-scan-capabilities-skips-docs-12-packets); FR-26 closed the campaign. Merge orders are in that section. Wave 6 (10 packets, from the [third review](worknotes/astra-review-3.md)) also merges no-ff into `fr-main` with no PR; its order and review gates are in [packets-w6.md](packets-w6.md#waves-merge-order-and-review-gates). Wave 7 (14 packets, from the [fifth review](worknotes/astra-review-5.md) and the [gh-aw borrow ruling](worknotes/gh-aw-borrow-ruling.md)) does the same. The order is FR-53; then FR-54, FR-56 and FR-55; then FR-w7b-fix, FR-60, FR-64 and FR-62 (all merged, with the pass 2 fixes as `027bbea36`); then FR-57 (merged at `e17b4cf3f`), FR-63, FR-65 and FR-66 (merged in that order; tip `be6833442`), then FR-61 alone (coding), then FR-58, then FR-59. FR-53 has a packet loop only. 7b and 7c each get a wave review, and a campaign review of wave 7 follows ([packets-w7.md](packets-w7.md#waves-merge-order-and-review-gates)).

## Final state (2026-12-18): wave 6 end state

The merge review of `59eead4c9` reopened R1 for one offline correctness pass (wave 6). The rows below describe the end of wave 6: FR-51 replaced the sign-off row and FR-52 refreshes the PR body.

| Item | Value |
|---|---|
| `fr-main` tip | `28f255592` at the wave 6 close-out (the review fixes merged as `adbc88180`). Pushed as a branch only; no PR, no merge to `main` |
| Rollback SHA | `9a02a3691335915716bf019af0dd923fab144376` |
| Campaign review | Pass 3: ship. Its fixes merged as `8a1b7aaa3` (`campaign-fix`) |
| Sign-off run | Tested SHA `266a4cb01`, Node 22.22.0, on two hosts. Windows: 1813 tests, 1721 pass, 0 fail, 92 skip, 0 todo. Linux (WSL ext4 clone): 1813 tests, 1739 pass, 0 fail, 74 skip, 0 todo. CI Python tests: 20 and 10 pass. No skip added or removed against `7634c7849`. Evidence in [worknotes/signoff.md](worknotes/signoff.md) |
| Not run | The hosted Linux `factory` job in `ci` (the Linux run above is WSL), any live GitHub or model call, the live ruleset, Actions wiring, the GitHub App. The pilot is disabled (`pilot.enabled` false). Activation is owner-only |

**Skips by reason** (`factory/upstream/skip-registry.json`, win32; names in [worknotes/signoff-skips.md](worknotes/signoff-skips.md)). Linux has `HOST` 0: 74 skips and 1739 passes at the tested SHA.

| Prefix | Count | Owner | Release condition |
|---|---|---|---|
| R3 | 48 | campaign | writer and schedule packets |
| HOST | 18 | campaign | Linux CI job green |
| L4 | 13 | R4 campaign | R4 entry condition: pilot profile decided (D-FR19, D-FR25) and in-process pilot tests of apply, route and checkpoint-pointer (worknotes/FR-35.md); the denied-command skips lift only when a packet removes them from commands.denied |
| Skid-only | 9 | campaign | never (donor features Cimmeria does not run) |
| L1 | 4 | campaign | D-FR19 picks the live profile |

**Second review (astra-review-2.md) rows, all resolved on `fr-main`:**

| Row | Resolved by | Merge |
|---|---|---|
| N1 request budget | FR-33.2 | `a9d86448a` |
| N2 emergency stop reaches the model | FR-41.2 (with FR-40 capabilities) | `c06c8e43e`, `5a9eb095b` |
| N3 duplicate in-flight work | FR-33.3 | `094046633` |
| N4 interrupted publication | FR-33.4, FR-33.5 | `a08d5ec90`, `483d4dc89` |
| N5 approval validity | FR-34.2 | `55d114bb5` |
| N6 CI gate and renames | FR-38.2 | `6283bfd22` |

**FR-22 errata, folded in.** The first trace wrote 6 donor plan writes for a fresh triage; FR-33 cut it to 2, and FR-33.3 made it 3 with the route claim POST. The 8 L4 skips (denied commands such as `republish`) have their FR-35 internal tests. The route-decision gate lives in `commands/route.mjs`. The D2 line: `route --offline` in shadow or triage always rejects `UNAUTHORIZED_APPROVAL`; use `trace --fixture` to run a route offline. The `reads=12 writes=3` guard for FR-33.4 and FR-33.5 is the W5c ruling 1 D2, a separate line. D3 ("pause stops new routes only") is superseded by FR-31.

**Wave 6 progress (2026-12-18):** FR-43 to FR-52 are integrated. The wave 6a and 6b reviews returned ship. The wave 6c review and the wave 6 campaign review both returned ship at pass 3, on the `FR-w6c-fix` pass (`69c75372f`, merged as `adbc88180`).

**Remaining work:** the rest of wave 7c ([packets-w7.md](packets-w7.md)) and the campaign review of wave 7; then `ops` opens the campaign PR and the owner merges it (D-FR15, which supersedes D-FR44's early path). The owner answers of 2026-12-19 (two rounds), their R2, R3 and R4 entry conditions (E-R2-8 to E-R2-11, E-R3-11 to E-R3-14, E-R4-5 to E-R4-7, and the round 2 amendments to E-R2-5, E-R3-4 and E-R3-11), the round 2 FR-59 brief addendum and the round 3 re-asks are in [owner-answers-2026-12-19.md](worknotes/owner-answers-2026-12-19.md). The live gates from the third review are entry conditions of R2 (accepted-result-only recovery with artifact identity, digest and policy identity; an allowlisted model environment; the `readThreads` cap), R3 (the pause variable must exist, D-FR37; runner trust, D-FR21; per repository, issue and generation serialisation) and R4 (pilot ownership); the list is in [astra-review-3.md](worknotes/astra-review-3.md#live-activation-gates). The fourth review adds entry conditions E-R2-1 to E-R2-6, E-R3-1 to E-R3-7 and E-R4-1 to E-R4-3 ([astra-review-4.md § Entry conditions](worknotes/astra-review-4.md#entry-conditions)). The fifth review adds E-R2-7, E-R3-8 (the failure-injection table), E-R3-9, E-R3-10 and E-R4-4, and extends E-R3-2 and E-R4-2 ([astra-review-5.md § Entry conditions](worknotes/astra-review-5.md#entry-conditions)). The gh-aw borrow ruling extends E-R2-2, E-R2-4, E-R3-1 to E-R3-4, E-R3-9, E-R4-3 and E-R4-4 ([§ Entry-condition amendments](worknotes/gh-aw-borrow-ruling.md#entry-condition-amendments)) and adds the owner questions D-FR47 to D-FR49, which block no offline packet.

## Findings and hazards

- **Licence gap.** The donor has no licence file. The owner settled D-FR24 on 2026-12-19: an attribution-only NOTICE. (FR-06, FR-59)
- **The guard pattern must change.** #2351's guards match `<!-- factory:`, which never matches the new `<!-- cimmeria-factory:` prefix. FR-03 uses `cimmeria-factory:`. (FR-03)
- **The merge queue stays on the colo.** The routing tests must show that `merge_group` reaches the colo while a `factory/*` PR and a `factory/*` push do not. (FR-04)
- **Size caps.** Donor `effects.mjs` is 726 lines and `cli.mjs` 2157, both over the 700 hard cap; `routes` (613), `review-round` (604) and `metrics` (654) are under it and stay whole. (FR-09, FR-15, FR-16)
- **Commands reach GitHub directly.** Donor commands call `client()` themselves, so the split routes every such call through `ghClient()`, and FR-22 installs the guarded client there. Mode off throws before any token is read. (FR-15, FR-22)
- **Shadow writes.** Under the guard, shadow mode returns synthetic `{ id: 0, shadow: true }` responses, so donor code that reads a created id keeps working. (FR-18)
- **Real logins in donor tests.** A maintainer login appears about 119 times in donor tests. Transform T7 replaces any word whose lowercase sha256 is in `loginHashes` with `fixture-maintainer`, so the login itself is never written; FR-24 scans for it. (FR-06, FR-24)
- **Merge order.** Run the parity test (`upstream.test.mjs`) after every import packet. An edit to a ported file that is not recorded fails it.
- **Line endings.** `factory/**` and `.github/**` are LF; `docs/**` is CRLF.
- **`.gitignore` hides `factory/lib/`.** The root rule `lib/` ignores it; FR-07 and FR-08 add `!factory/lib/` and `!factory/lib/**`. (FR-07, FR-08)
- **The `republish` test needs the CLI.** It moved from FR-07 to FR-21; FR-22 skips its 7 spawn cases as L4 because `republish` is a denied command. ([ruling](worknotes/FR-07.md))
- **Not covered here.** The local untracked copy of `docs/analysis/event-factory/` in the main checkout is not this campaign's to touch.
- **Independent review (2026-12-16).** Eight blockers and five activation conditions, all reconciled in [astra-review.md](worknotes/astra-review.md). The opt-in label wakes nothing before FR-29; pause is not enforced at publication before FR-31; any absolute URL gets the token before FR-32. Nothing has run live, so none of these is exposed, but no activation discussion starts before W5d and FR-39.
- **Pause changed meaning.** FR-22 r2's D3 ("stops new routes only") is superseded: from FR-31 the guard checks `FACTORY_PAUSED` live before every write, failing closed. (FR-31, D-FR26)
- **Goldens change only where a packet names it.** FR-28 (summary counters), FR-29 (`subject.generation`), FR-33 (converged writes, effect marker), FR-33.2 (`summary.reads`), FR-34.2 (`subject.approval`), FR-33.3 (the claim write) and FR-33.4 (publication order) are the only W5 golden diffs. Any other diff returns `blocked`.
- **Probe todos.** `review-probes.test.mjs` holds the first review's probes; P1 to P7 pass at `cc07d392d` and no probe carries a `todo` (FR-36 removed P7's). `review2-probes.test.mjs` (FR-33.2 creates it) holds the second review's regression tests with no `todo`. FR-35 asserts the count is 0 across both.
- **Second independent review (2026-12-16).** The meter counted 32 requests for one triage; the emergency stop did not stop the model; duplicate deliveries could both run; an interrupted publication stranded the issue; an approval outlived a closed issue, an edited body or a demoted approver; the CI gate accepted a skipped `factory` job. Ruled in [astra-review-2.md](worknotes/astra-review-2.md) as reopened passes of the owning packets (W5c, W5d). The review's probes were not supplied: our own named regression tests against the fake server replace them and the review's probes are only a cross-check if they arrive.
- **Gate rejections now write twice.** From FR-33.4 a gate rejection forwards the claim comment and its `withheld` PATCH, never a plan effect; the triage golden forwards 3 (claim, labels, completion PATCH). P4 and P5 record this as a deviation from "forwarded 0". (FR-33.3, FR-33.4, FR-23)
- **Shared files across parallel packets.** `factory/upstream/batches/FR-15.json` (L4 hash records) and `policy.json` change in several W5 packets; the merge orders above serialise them. If `ops` reports a conflict, dispatch a packet-coder on the later packet to merge the current `fr-main` into its branch, re-run `record-local` and `sync.mjs check`, and commit; never hand-merge hashes.
- **Pilot coverage is an R4 entry condition.** Pilot cannot run in R1 (`pilot.enabled` false, `pilot.ops` `[]`). The 5 `L4: ... is pilot-only` skips (FR-20 x3, FR-21 x2) and F-41a stay skipped. Before `pilot.enabled` flips, R4 decides the pilot profile (D-FR19, D-FR25, F-31a), chooses how tests reach pilot, adds in-process pilot tests of `cmdApply`, `cmdRoute` and `cmdCheckpointPointer`, lifts the 5 skips and updates the map in `internal-commands.test.mjs`. ([ruling](worknotes/FR-35.md))
- **Third independent review (2026-12-17).** The checkpoint tests could never pass on Linux (the capability stop was swallowed); a triage run or apply without its own live claim still ran or published; a delayed opt-in delivery minted an approval for a changed body; the completing PATCH did not re-check approval; a deferred stop's notice hid the later summary; paged reads were counted once and truncated silently. Also `run --offline` skipped every pre-model check in any mode (A1). Ruled in [astra-review-3.md](worknotes/astra-review-3.md); wave 6 fixes them offline. The pause-404 gate stays an R3 entry condition.
- **Fourth independent review (2026-12-18).** The pre-live checklist found no code defect in the offline scope. Its findings are on paths R1 cannot reach: the model environment is a copy with 5 names deleted, not an allowlist; the result envelope is not checked for subtype or error before the schema; recovery trusts any `--result` file; triage continues without issue context; the pause treats a malformed value as not paused; and the path policy checks only the destination and drops `previous_filename`. All of these are entry conditions now. FR-51's index was short by 5 `AR3` names. Ruled in [astra-review-4.md](worknotes/astra-review-4.md).
- **Wave 6 shared files.** `manifest.json` and the L4 hashes change in FR-43, FR-45, FR-46, FR-47, FR-49 and FR-50; `pipeline.mjs`, `converge.mjs` and `apply.mjs` in FR-47, FR-49 and FR-50; so those packets run one at a time. Only FR-50 changes the measured request counts (+3 apply reads).
- **Fifth independent review (2026-12-18).** The completing write could follow an expired lease, because C28 placed the lease check before 4 network reads. The architect wrote that ordering; FR-50 implemented it faithfully. FR-53 adds a check after the reads and an armed check in the live hook. Separately, `outcome=completed` alone does not mean a run finished: a deferred publication reads completed too (D-FR38). FR-55 and FR-57 add `success`, and consumers gate on it (E-R3-10). gh-aw is a design reference only: nothing is copied, and its "exhausted repair rounds are final" rule is not adopted. Ruled in [astra-review-5.md](worknotes/astra-review-5.md).
- **Wave 7 shared files.** `pipeline.mjs` changes only in FR-53. `commands/record.mjs` and the L4 hashes change only in FR-57. `commands/route.mjs`, `lib/effects.mjs`, `manifest.json` (the new L11) and the `FR-15.json` and `FR-09.json` batches change only in FR-61, which runs alone after FR-57. `agent-env.mjs` changes only in FR-64. The other packets add new Cimmeria-owned files, so they run in parallel. No wave 7 packet changes `MEASURED`, the goldens, `policy.json` or `CODES`.
- **gh-aw borrow (2026-12-19).** The owner's own gh-aw-factory was read for what to borrow. The port already halts where gh-aw lets an unresolved review close the loop, so that is pinned (FR-60), not rebuilt. Two safety rules were missing and are now in the pure decisions: no automatic retry after a possible write, and Claude limits or an expired login hold until a person acts (FR-54, FR-55, FR-62). gh-aw silently lost its own needs-human audit test, so FR-61's audit asserts a minimum hit count. Nothing is copied. Ruled in [gh-aw-borrow-ruling.md](worknotes/gh-aw-borrow-ruling.md).
- **Follow-up (post-R1 test packet).** The index exactly-once checks (`review2-index`, `review3-index`) count substrings, so a name kept in a comment also counts; tighten them in a post-R1 test packet (FR-51 review 3, not FR-51's scope).
- **Owner answers (2026-12-19).** Twelve decisions answered. D-FR39 (an API key in the model environment) and D-FR40 (the model reads the source tree) are safe only together with key confinement and a pinned, credential-free, read-only checkout; no paid turn runs before those gates. D-FR47 and D-FR48 add a status-page fetch and an advisory Diagnose stage as R3 and R2 gates. Nothing is added to wave 7. Ruled in [owner-answers-2026-12-19.md](worknotes/owner-answers-2026-12-19.md).
- **Owner answers, round 2 (2026-12-19).** All eleven briefed questions answered. Three leave the recommended path: D-FR26 (handoffs from the App now) is safe only with E-R3-14's bounds and cannot run before R3; D-FR27 (a denylist) lets new paths through, so the pilot needs E-R4-7's mandatory deny set; D-FR21 adds a lab runner, the one place PR code could reach a trusted machine, confined by E-R4-6. D-FR47a picks both status pages, so E-R3-11 pins two constants. Three re-asks (D-FR21a, D-FR21b, D-FR27a); none blocks wave 7. FR-59's brief gets the [round 2 addendum](worknotes/owner-answers-2026-12-19.md#fr-59-brief-addendum-round-2).
