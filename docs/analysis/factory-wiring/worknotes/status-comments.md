# Status comments: gh-aw-factory parity

> **Type:** Gap analysis · **Audience:** The orchestrator, the factory-wiring architect, the owner · **Updated:** 2026-12-20
> **Reference:** gh-aw-factory at `C:\Users\Steve\source\projects\gh-aw-factory` (HEAD `f27c101`), the "central factory" controller (`central/controller/*.cjs`, `central/stages/report.cjs`) and the classic dispatcher docs (`docs/factory/dispatcher.md`, `labels.md`). Read only; nothing was changed there. The Skid Patrol donor fallback was not needed. **Ours:** `fw-main` at `37b21caae`. **Companions:** [ledger](../README.md), [packets](../packets.md), [gh-aw-borrow-ruling.md](../../factory-replacement/worknotes/gh-aw-borrow-ruling.md)

## Summary

- **The reference keeps one status comment per issue** and edits it in place. It holds a stage table, the linked pull requests, every automated review round, the remedy for a stop, a steering section with exact commands, and the result of the last command. A digest stops it rewriting an unchanged state.
- **Ours is a port of Skid Patrol, not of gh-aw-factory.** gh-aw stays a design reference only (borrow ruling). The user sees one comment per agent step (a start comment that the result replaces), result comments with a **Next steps** list, halt and stop notices, GitHub reviews with commit statuses, and the ready-for-review ping.
- **The gh-aw operator surface was borrowed as pure functions and is unwired.** These are `status-render.mjs` (FR-66, a 5-line block with a digest), `remedies.mjs` (FR-65, all 18 codes), `stop-report.mjs` (C31) and `hold.mjs` (FR-62). `docs/architecture/factory.md` § Gaps says that no workflow writes the status block, a hold or a retry (E-R3-9).
- **Nothing is written to an issue before R3.** In `off` and `shadow` the effects job does not run, and a deferred stop (pause, rate limit, approval) writes nothing by design. So in the R1.5 UAT (FW-12) the run summary is the only feedback.
- **Ours is ahead in four places:** the ready ping, the evidence comment, the warning when a change touches the factory itself, and the "Model call to resume" line.

## Gap table

Status values: **have** (same behaviour, maybe different words), **partial**, **missing**, and **deferred-by-design** (a ruling or owner decision keeps it out). The packets are proposals (`SC-nn`, see [Proposed packets](#proposed-packets)).

| # | Reference behaviour | Ours | Status | Stage | Proposed packet |
|---|---|---|---|---|---|
| 1 | One status comment per issue. Its first line is the marker `central-factory:status/v1 repo= issue=`. Only the bot's own comment counts, and when there are two the oldest wins | `status-render.mjs` renders a block with the marker `cimmeria-factory:status v=1 digest=`. Nothing finds, writes or de-duplicates it | partial (render only) | R3 | SC-03 |
| 2 | The digest of the body is kept, so an unchanged state makes no write. The body has no timestamp | `sameStatus` compares the digests. There is no timestamp in the block | have (pure) | R3 | SC-03 wires it |
| 3 | A stage table (Research to Diagnose) with Status, Detail, Agent, Model, Reasoning, Inference credits and Billable minutes, plus a Total row | Each step's start comment shows Model, Reasoning, Lane, Triggered by and Hop for that step only. There is no table across the chain | missing | R3 (render in wave 2) | SC-01 |
| 4 | Stage cell vocabulary: ⬜ Not started, ⏭️ Skipped, ⏳ Queued, 🔄 Running, ✅ Done, ❓ Needs clarification, ❌ Failed, ⛔ Stopped, ⏸️ Waiting for an operator, ⚠️ Invalidated, ⚠️ Needs a person | `outcome.mjs` `describe` has an icon and words per outcome (pilot only). The status block has finished or stopped only | partial | R3 | SC-01 |
| 5 | A usage cost per stage (credits, minutes); `?` or Partial when the figure is unknown | `run.json` has `model_calls` and `cost_usd`; `meter.mjs` counts requests. The accounting rules are backlog (R2 metering) | deferred-by-design | R2 | none until D-FW15 |
| 6 | The header line gives the work item, the attempt number, an "Earlier attempts" line, and **Next:** with one sentence per state | `NEXT_TEXT` has 8 fixed sentences, rendered only after a stop. It shows no attempt or generation number and no running state | partial | R3 | SC-01 |
| 7 | A pull request table: Task, Pull request, Head, Review rounds, Fixes proposed, Fixes pushed, Status (🔄 Implementing, 🔧 Repairing, ⏸️ Waiting for a reviewer, ✅ Merged, 🔀 Behind its base...) | There is no pull request summary on the issue. The implementer's result comment names its pull request | missing | R4 (no factory PR exists before the pilot) | SC-06 |
| 8 | An automated review rounds table: Round, Head, Review run, Verdict, Blocking, Major, Minor, Nit, Fix, Fix run | Each round posts a GitHub review (summary, thread note, nits line, Next steps) and a `factory/code-review` status. The round sits only in the hidden markers (`hop round=`, `review-round v=1`). There is no visible "round n of max" and no severity count | partial | R4 | SC-06 |
| 9 | A loop-status comment on each pull request, edited in place: Review in progress, Repair round N of max, Verify running, Ready for merge, Needs a human. It has a semantic fingerprint | Commit statuses and review comments carry the state. There is no single loop comment on the pull request | partial | R4 | SC-06 |
| 10 | A Docs passes table and the Docs or Docs Review loop on each pull request | `docs-keeper` is a batch pull request with a watermark (a different design). The per-PR docs pass is backlog #109 | deferred-by-design | R4 | none |
| 11 | A remedy block: **What / Where / Why**, numbered **To clear it** steps and a *Last resort* line, with a fixed catalogue of wording for each stop and refusal | `remedies.mjs` has a why, a toClear and `LAST_RESORT` for the 18 codes, and `stopReport` gives what, where and resume. Neither reaches a comment. The status block leaves out `why` on purpose (it is free text) | partial (unwired) | R3 (render in wave 2) | SC-01, SC-03 |
| 12 | A steering section for each state, with the exact command: `/factory approve`, `pause`, `resume`, `replan`, `cancel`, `retry`, `verify`, `refresh`, `diagnose` | Steering is by label, inside each comment's **Next steps** (add `factory:spec-approved`, remove `factory:blocker`, remove `factory:halted`, add `needs-spec`), plus `/amend` comments for the brief. There is no `/factory` verb. E-R3-9 proposes only `/factory retry` | partial | R3 | SC-05 (D-SC1, decided) |
| 13 | A **Last command** line: "`/factory <verb>` by login: ✅ accepted / ❌ refused (`code`). message". The result shows only in the status comment, never as a separate reply | A rejection is a typed code in `run.json` and the run summary. Nothing reaches the issue | missing | R3 | SC-01, SC-04 |
| 14 | A refusal explains itself: "label was not applied by an approved person with write access", "issue too old", "issue closed". The labels are removed, a comment explains, and the refusal is listed | `UNAUTHORIZED_APPROVAL` and `STALE_APPROVAL` have remedy text. Admission is read-only, so a person who applies the opt-in label and is refused sees nothing | missing (feedback) | R3 | SC-04 (D-SC3) |
| 15 | A 👀 reaction on the issue when the factory picks it up | none | missing | R3 | SC-03 |
| 16 | Paused or held: "⏸️ Paused by an operator" or "⏸️ GitHub outage", with the command that releases it | In R1 and R1.5 a pause, a rate limit or an approval stop writes nothing (factory.md § Recovery; budget "Paused publication: 0 writes"); from R3 a pause posts a notice (D-SC2). `hold.mjs` has a marker and release rules but no writer | partial (pause notice decided for R3, D-SC2), partial (hold) | R3 | SC-03 (hold line), D-SC2 |
| 17 | A GitHub outage hold read from githubstatus.com | Holds use local signals only | deferred-by-design (D-FR47) | none | none |
| 18 | A Diagnose stage and a **Diagnosis** line ("an agent's reading of the records, not proof", n of max left) | none | deferred-by-design (D-FR48) | none | none |
| 19 | Retry and restart counts: "infra retry n/MAX", "n of max operator restarts left", "retry limit reached" | The footer shows the hop (`hop n/5`) and warns at the cap. Transient retries (60 s, then 300 s) are not shown. Restarts are bounded under E-R3-9 | partial | R3 | SC-01 |
| 20 | Halt wording: "retry limit reached, `/factory resume` retries" | Hop cap: "Factory halted: this chain has run 5 agent steps without a human. Remove `factory:halted` and act to restart it." A gate halt says how to resume too (L11, FR-61) | have | R1 (texts) | none |
| 21 | A per-stage result comment: a `### Central factory: <stage>: <VERDICT>` header, details folded, a JSON trailer, an advisory footer. A re-run edits its own comment | The start comment is replaced by the result (`useStartComment`) or by "done (ops)". It is signed `cimmeria-factory · agent · hop n/5` with a hidden hop marker | have (different layout) | R3 | none |
| 22 | Agent text is neutralized: markers, `@` mentions, `& < >` and control characters | `startBody` breaks `@` in the reviewer's reason, and `outcome.mjs` `sanitize` cleans reasons. This read did not confirm that agent markdown bodies (`summary_markdown`, `body_markdown`) are neutralized | partial (unconfirmed) | R3 | SC-04 adds a pinning test |
| 23 | A verified-review notice on the pull request, idempotent per head: it @mentions the issue creator and requests their review | `ready.mjs`: one ping per head (marker, lowest id wins), @mentions `FACTORY_REVIEWERS`, requests their review, links the evidence, lists ⚠️ lines, warns about factory paths, and says "the factory never merges" | have (richer; mentions the configured reviewers, not the issue author) | R4 | none |
| 24 | The source issue closes once, after a full merge | The pull request body's `Closes #N` (`closingUpdate`); GitHub closes the issue | have (different mechanism) | R4 | none |
| 25 | Lifecycle labels that only move forward: `implemented`, `in-review`, `verified`, `done` | Labels by stage (`spec-ready`, `needs-plan`, `ready`, `halted`, `blocker`), with no forward-only rule | partial | R4 | SC-06 (optional) |
| 26 | Admission notes: "🏭 Factory: dispatcher", "Resuming at **implement**; ... already done.", queue position, list of blockers | No slots or queue. The `awaiting:` dependency record covers external blockers | deferred-by-design | none | none |
| 27 | An overlap table: "Other work in the same repositories" | The overlap token is E-R4-4 | deferred-by-design | R4 | none |
| 28 | A body room cap (48000 characters), "Additional agent reports omitted for space", and a write cap per pass | The 5-line block is small. Record and nit caps exist, and `meter.mjs` budgets the requests. The richer body needs a cap | partial | R3 | SC-01 (cap), SC-03 (write cap) |
| 29 | A failed status write raises the attention code `status-comment-failed` and is retried on the next pass | none | missing | R3 | SC-03 |
| 30 | Footer: "The central factory updates this comment at every stage; edits to it are overwritten." | Start comments: "cimmeria-factory · this comment is replaced with the result" | partial | R3 | SC-01 |

## Message states, word for word

"Match" says whether ours has the state, and whether its words and content match the reference.

| Reference state | Reference wording (short) | Ours | Match |
|---|---|---|---|
| Working | **Next:** nothing, the factory is working | Start comment: "⏳ **agent** started · watch the run" | Content yes (one step), wording no |
| Nothing yet | **Next:** nothing yet | none (no comment before the first step) | Missing |
| Needs clarification | ❓ "answer in the issue body; only the first 30 comments are read" | spec-writer: "answer the open questions above (edit the issue or reply), then re-request a brief" | Content close, wording differs |
| Awaiting approval | ⏸️ Waiting for an operator, "`/factory approve graph-…`" | spec-writer: "review the brief, then add `factory:spec-approved` to start the implementer. Editing it after approval stops the run." | Content yes, steering by label |
| Plan is wrong | "`/factory replan`" | "re-request a brief if the answers change the design" | Partial, no verb |
| Running review | 🔄 Automated review, "N rounds, M fixes proposed, K pushed" | Review body plus `factory/code-review` status "Blocking review comments open" | Partial, no counts |
| Repair round | "Repair round N of max" | Hidden marker `round=`; nit-sweeper: "## Review addressed" | Partial, the round is not visible |
| Round limit | Fix column "round limit, to the reviewer" | "fix rounds exhausted (`factory:halted`)" (stop report, unwired) | Content yes, not shown |
| Ready | ⏸️ "Waiting for a reviewer, x of y approved" | "@reviewer **Ready for your review.** The factory has finished with this pull request at `sha`" | Have, richer |
| Merged or done | ✅ "nothing, this issue is done" | `Closes #N` closes the issue; no final status | Partial |
| Failed | ❌ with the run link and code, "retry limit reached, `/factory resume` retries" | `describe`: "❌ **agent** `agent_failed`: reason **Next step:** …" (pilot only) | Content yes, pilot only |
| Stopped before the model | ⛔ Stopped with the remedy block | "**Stopped before starting:** reason", the blocker label, "fix what stopped the run; `factory:blocker` is set. Remove it when resolved, then act on the thread again to retry." | Have; no What/Where/Why layout |
| Halted at the cap | "retry limit reached" | "Factory halted: this chain has run 5 agent steps without a human. Remove `factory:halted` and act to restart it." | Have |
| Refused (wrong person) | ❌ refused (`labeler-mismatch`), "label was not applied by an approved person with write access" | `UNAUTHORIZED_APPROVAL` remedy "A person with an approver role re-applies the opt-in label." (unwired) | Wording close, never shown |
| Refused (no work) | "This issue has no work item yet, so there is nothing to (verb)" | none (no verbs) | Missing |
| Paused by an operator | ⏸️ Paused, "`/factory resume`" | `NEXT_TEXT.unpause`: "A maintainer clears the factory pause." A paused factory writes nothing in R1 and R1.5; from R3 it posts a notice (D-SC2) | Wording yes, never shown |
| Outage | ⏸️ GitHub outage, "It is unsafe to proceed", "`/factory retry` releases it" | none (D-FR47) | Deferred |
| Rate limited | Waiting, with the reason | `NEXT_TEXT.wait`: "Wait. The factory may act again once the limit or the running claim ends." | Wording yes, never shown |
| Result saved, not published | Result missing or dispatch lost: "`/factory refresh`" | `NEXT_TEXT.recover`: "A later event can publish the saved result." Republish note: "republished by X as run N" | Have (pure), partial wiring |
| Diagnosis | "It is an agent's reading of the records, not proof", n of max left | none (D-FR48) | Deferred |
| Invalidated | ⚠️ head changed, closed, review lost, checks failed | `factory:ready` comes off on a new head or a red signal; `clearIfMoved` | Content yes, no notice |
| Behind its base | 🔀 "update the PR branch", with `gh pr update-branch N` | none (branch maintenance is D-FR49) | Deferred |
| Last command | "`/factory <verb>` by login: ✅ accepted" | none | Missing |

## Top gaps by user impact

1. **A refused opt-in says nothing (rows 13, 14).** A writer who applies the opt-in label gets `UNAUTHORIZED_APPROVAL` (D-FW20), and in R3 that leaves no trace on the issue. This breaks the project rule that every button press gets visible feedback on the first press.
2. **There is no single status comment (rows 1, 3, 6).** A user must piece the state together from one comment per step. The renderer exists, but it is unwired and shows only stops.
3. **Steering is spread across comments (rows 12, 13).** The label to add or remove is named inside each comment's Next steps, and there is no consolidated "how to steer this now" section and no echo of what the factory did with the last action. A human hold has no defined release command.
4. **Stops show no remedy (row 11).** The remedy catalogue and the stop report are written and tested but reach only `run.json` and the run summary.
5. **Review rounds are not visible (rows 8, 9).** Round numbers and severity counts sit in hidden markers. This only matters once the pilot opens pull requests (R4).

## Wave placement

- **Wave 1: nothing.** Wave 1 is integrated and in its review loop. Adding comment work there would widen a reviewed scope.
- **Wave 2 (R1.5, no GitHub writes): SC-01 and SC-02.** Both are offline and in scope: shadow already writes the run summary. They let the FW-12 owner UAT show the exact status the factory would post in R3. They do not depend on FW-08 to FW-11, so they can run beside them.
- **R3 (live triage writes): SC-03, SC-04 and SC-05.** The writer runs in the effects job only, skipped when `sameStatus` is true (E-R3-9). SC-05 and the pause notices follow the owner's D-SC1 and D-SC2 rulings (see Decisions).
- **R4 (pilot): SC-06.** The pull request table, the review rounds table and the loop-status comment exist only once the factory opens pull requests.
- **Deferred-by-design, no packet:** usage columns until R2 metering (D-FW15), the outage status page (D-FR47), Diagnose (D-FR48), branch maintenance and refiling (D-FR49), the per-PR docs pass (#109), the overlap table (E-R4-4) and queue or slot notes.

## Proposed packets

Adopted 2026-12-20: SC-01 and SC-02 became SC-01a, SC-01b, SC-02a and SC-02b in [packets.md](../packets.md#sc-packets-shared-rules-sc-01a-sc-01b-sc-02a-sc-02b). D-SC6 and D-SC7 in the [ledger](../README.md) replace their Files column below: v1 and every donor file stay unchanged, and the `finalize` caller moves to SC-03.

The orchestrator renumbers these into the ledger (FW-14 onward) when it adopts them. Each is about 40k working tokens, `Host: windows`, packet-coder unless stated. Every packet carries these rules: tests run with `pwsh tools/build-lane/lane.ps1 npm run test:factory` (node tests; no direct cargo); files have a soft cap of 500 and a hard cap of 700 lines; `docs/**/*.md` is CRLF; the renderer stays pure (no file, clock or network); free text is never rendered unescaped; no donor-derived file changes without `factory/upstream/sync.mjs record-local`.

| Packet | Wave | Scope | Files (new or changed) | Test type |
|---|---|---|---|---|
| SC-01 | 2 | Status renderer v2, pure. A stage table over the roster steps (state icon, detail, agent, model, reasoning, model calls with `?` when unknown), the attempt or generation, a Next sentence per state including running, a remedy block from `stopReport` plus `remedyFor` (What, Where, To clear, Last resort; `why` only from the fixed catalogue), a steering section by state (labels today), a Last event line (actor, accepted or refused, code), a footer that says edits are overwritten, and a body cap. It keeps the v=1 digest rule and bumps the marker to v=2 | `factory/cimmeria/status-render.mjs` (split out `status-steering.mjs` if it passes 500 lines), `factory/tests/cimmeria/status-render-v2.test.mjs` | Unit and golden tests; a revert test on the digest |
| SC-02 | 2 | `finalize` renders the SC-01 status into `GITHUB_STEP_SUMMARY` and `run.json` (`status_preview`), in every mode, with no GitHub write (see Scope notes) | `factory/commands/record.mjs`, a test under `factory/tests/cimmeria/`, `docs/architecture/factory.md` § Stopped work (CRLF) | Unit test on the summary text; a guard test that no write happens |
| SC-03 | R3 | Status writer in the effects job. It finds the bot's comment whose first line is the marker (oldest wins, others ignored), skips the write when `sameStatus` is true, creates or edits the comment, adds 👀 once, writes the hold line from `hold.mjs`, keeps a write cap per run, and on a failed write records an attention code and retries on the next pass | `factory/lib/effects.mjs` or a new `factory/cimmeria/status-write.mjs`, the effects workflow, tests with the fake GitHub transport | Fake-GitHub request-count tests and a budget update |
| SC-04 | R3 | Refusal notices: one notice per generation for a refusal of a human opt-in label (`UNAUTHORIZED_APPROVAL`, `STALE_APPROVAL`, `INCOMPLETE_PACKET`, `UNSUPPORTED_KIND`), shown in the status comment's Last event line. Never for `BOT_LOOP`, `UNTRUSTED_ACTOR` or `UNSUPPORTED_ROUTE`. Adds a pinning test that agent markdown is neutralized (`@`, markers, `< > &`) (see Scope notes) | `factory/cimmeria/status-render.mjs`, the effects job, a test | Unit tests and a revert test |
| SC-05 | R3 | `/factory` comment verbs (scope set by D-SC1; the minimum is `/factory retry` for a human hold), parsed from human comments only, with the result echoed in the status comment and never as a reply. A new command class, so `policyVersion` and both goldens change (see Scope notes) | `factory/lib/routes.mjs`, `factory/cimmeria/policy.mjs`, the goldens, tests | Route and golden tests |
| SC-06 | R4 | Pull request side: one loop-status comment per factory pull request (Review in progress, Repair round N of max, Verify running, Ready for merge, Needs a human) with a semantic fingerprint, a review rounds table (round, head, verdict, blocking count, nit count, fix pushed), and the pull request table in the issue status | `factory/lib/` (new `loop-status.mjs`), `factory/cimmeria/status-render.mjs`, tests | Unit tests; fake-GitHub tests |

SC-01 and SC-02 can ship as one wave 2 pull request after SC-01 merges into the campaign branch (SC-02 imports SC-01). SC-03 to SC-05 join the R3 campaign, and SC-06 the R4 campaign.

## Scope notes for adoption

- SC-02: no workflow calls `finalize` today; the inference jobs run `run`, and `record` runs only the handoff check. SC-02 adds the caller: one step in each inference job after `run` and before the handoff check, because `finalize` can rewrite `run.json` and the check must see the final files (D-FW26). The step's env holds no credential, it makes no GitHub write, and a static wiring test pins the order. The SC-02 spec decides whether it also runs after a failed `run`. Not a wave 1 change: wave 1 adds no status work.
- SC-04: a refusal leaves admission with `count=0`, so `inference` is skipped, and `effects` needs a successful inference, so it never runs. SC-04 adds a rejection path: a job gated on admission's `rejected` output that holds the issues-write App token and no model credential, with a test that it runs with no inference artifact.
- SC-05: the dispatcher triggers on `issues` only, so a `/factory retry` comment never reaches the parser. SC-05 adds the `issue_comment` trigger (type `created`, issues only, not pull requests) and its admission path. That changes D-FW7 and the trigger test in `wiring-dispatcher.test.mjs`, so it needs an architect ruling when R3 adopts it. Per D-SC1 the command path obeys the same approver and refusal rules as the label path, and a command that stands in for a label adds the label without starting what the label addition would trigger.

## Decisions

- **D-SC1 Steering vocabulary. Decided (owner, 2026-12-20); stage R3.** `/factory <verb>` comment commands and labels both work. When a command would normally require a label, processing the command adds that label but must not start whatever the label addition would normally trigger: the handler performs the action once itself. The same approver and refusal rules apply to the command path, so a commenter who could not apply the label gets a visible refusal. Nothing writes in R1 or R1.5.
- **D-SC2 A visible pause. Decided (owner, 2026-12-20); stage R3; detection mechanism open.** Pausing the factory posts a comment on every issue the factory is handling that is before human merge approval, saying it is paused. A human may still give merge approval and merge while paused. Issues get updated with their new status and closed once the factory resumes; a resume sweep catches PRs merged by hand during the pause. This supersedes "a pause writes nothing" for R3 only: nothing writes in R1 or R1.5, and the factory stays off and paused until R3.
  - **Open design point (not decided).** GitHub fires no event on a repository-variable change, so the factory cannot see a pause on its own. Detection needs either `/factory pause` and `/factory resume` commands run by an approver (recommended: they set the variable and post the notices; fits D-SC1) or a scheduled sweep. The owner picks at R3.
- **D-SC3 Refusal notices. Decided (architect, 2026-12-20); the owner may veto.** A refused human opt-in gets one notice per generation, under the project rule that every button press gets visible feedback. Bot and untrusted-actor refusals stay silent so that they cannot loop.
- **D-SC4 Usage columns. Decided (architect).** The stage table shows model calls and turns, not credits or dollars, and `?` when a figure is unknown. A billing column waits for D-FW15.
- **D-SC5 Ready ping target. Decided (architect).** Keep `FACTORY_REVIEWERS` as the people mentioned. The reference mentions the issue author; ours deliberately asks maintainers.
- D-FR47 (status-page fetch) and D-FR48 (Diagnose) stay open as before.

## What this note did not check

- It did not check whether agent markdown bodies are neutralized before posting (row 22); SC-04 pins it.
- It did not read the claim comment's visible text (`claim.mjs`). If the claim is visible, SC-03 should decide whether the status comment replaces it as the acknowledgement.
- It used no GitHub calls and ran nothing live. Every statement about ours comes from the source at `37b21caae` plus the uncommitted edits in the coder's worktree, which this note did not read.
