# factory-wiring: R3 UAT results (live triage writes)

> **Type:** Reference · **Audience:** The owner, the orchestrator resuming this campaign, reviewers · **Updated:** 2026-12-21
> **Companions:** [ledger](../README.md), [R3 UAT script](r3-uat.md), [resume card](../RESUME.md), [owner steps](owner-steps.md), [follow-up packets](../packets-r3-followups.md), [factory architecture](../../../architecture/factory.md)

**R3 status: closed by the owner on 2026-12-21. New issues may be opted in (D-FW65).** All cases and the five-issue soak passed.

C11 (withheld plan) never triggered. It counts only if a refusal happens, so it is neither passed nor failed, and the "withheld" path has no live evidence.

Times are UTC. The code under test for the rerun and the soak is `be1dd3ee8` (#2408, the C12 fix). Earlier cases ran on older code and were not rerun: C1 and C2 on `3543e022a`, C7 to C10 on `0e06858d7` (#2385, the Variables permission fix), C3 on `646b35c85`. #2388 (claim approval bound to the actor, 45-minute triage timeout) merged after C10.

## Cases

| Case | Result | Issue | Runs or evidence |
|---|---|---|---|
| Pre-flight 1, 2 | Pass | - | 50855113091 |
| Pre-flight 3 (App permissions) | Pass, deviation 2 | - | Public App record |
| Pre-flight 4 to 6 | Pass | #2360, #2363, #2364, #2373 to #2377 | R2 test issues unlabelled and closed; nothing queued at the flip; C2 passed with the token absent |
| C1 approver-only context | Pass | - | 50855113091 |
| C2 shadow commands | Pass, deviation 3 | - | 50856096445, 50856272227, 50856468750 |
| C3 pull-request comment | Pass | PR #603 | 50896869697 skipped; no reply, no variable change |
| C4 canary | Pass, deviations 1 and 4 | #2410 | 50905569053, 50905646750, 50906054563 |
| C5 envelope | Pass | #2410 | No `result envelope` refusal in 50905646750 |
| C6 re-run and fencing | Pass | #2410 | 50905646750 attempt 2: `REJECTED: DUPLICATE_EVENT`, `writes=0`, comment unchanged |
| C7 pause | Pass | - | 50866276129 |
| C8 paused | Pass | #2387 | 50866530230, 50866545710 |
| C9 resume and already | Pass | - | 50866882962, 50867125508 |
| C10 unknown verb | Pass | - | 50867324503 |
| C11 withheld | Never triggered | - | - |
| C12 rollback to shadow | Pass on the second run | #2409 | 50905114905, 50905125819: `claim` and `effects` skipped, `writes=0` |
| C13 labels | Pass | #2411 | 50906673818, 50906756903: labels `kind:chore` and `needs-spec` |
| Soak (five real issues) | Pass, 5 of 5 | #2402 to #2406 | One triage comment each, no duplicate |

Soak runs: #2402 50916065327, #2403 50913443730, #2404 50914006033, #2405 50914579484, #2406 50915084495. The first attempt on #2402 is 50909608771.

No `permission denied:` line, `result envelope` refusal or credential-pattern match appears in the runs after the C12 fix.

## Deviations

1. **C12 failed first** (run 50897609401, issue #2401). The paid job loaded the repository's shell guard, which refused a plain-read Bash command, and the envelope check turned the refusal into a red run with `writes=0`. That C12 took this path is inferred from the signature: the denied command isn't recorded. #2408 fixed it (D-FW63, D-FW64), then C12, C4, C5, C6 and C13 ran on new code. C4's first pass (#2384, #2386) had no issue titled "canary".
2. **Pre-flight 3 read the App's public record**, not the installation's settings page. The record shows what the App requests.
3. **C2 ran without the variables token.** Its dry runs (50856272227, 50856468750) printed `variables token absent`, because the workflow asked for `permission-variables`. #2385 changed it to `permission-actions-variables`. C7 and C9 then set `FACTORY_PAUSED` with the token (50866276129, 50866882962). C2 was not rerun.
4. **The C4 rerun added a label** (`kind:bug` on #2410, bot label event at 21:42:39Z) because `FACTORY_TRIAGE_LABELS` was already `1`. The C4 row says no label change, and no held-label line appeared in the rerun. The hold was seen live in C4's first pass: 50863858198 and 50865510987 each logged `5 label change(s) held`.
5. **C13 labels were judged from the comment.** The logs don't print the result's label list.
6. **The soak's first attempt was blocked** by two GitHub `503` responses. #2402 got a claim comment and no triage comment. Removing and re-adding `factory:opt-in` produced the triage comment. The stale claim comment (7928084538) is still on #2402. The owner closed R3 with this known.
7. **Triage comment accuracy:** one minor slip on #2402 (it says a move brings `mod.rs` back under the 700-line cap; the file is already under it).
8. **Triage footer:** all five soak comments offer `needs-spec`, which does nothing in `triage` mode. The C13 comment used the other footer text, which promises a spec-writer brief that never comes.
9. **Agents ran owner steps.** The script reserves flips, test issues and cases for the owner. On the owner's authorisation, an agent flipped the variables and ran most cases and the soak.
10. **Two § 5 stop conditions fired** (an unexpected red job): 50897609401 and 50909608771. After the first, the owner decided to stay in `triage` until the fix merged, with no new opt-in. After the second, the mode stayed `triage` and `FACTORY_PAUSED` stayed `0`.

## Owner decisions (2026-12-21)

- **D-FW21:** the factory may change any part of Cimmeria except itself: `factory/`, `plugins/`, `.github/`, `.claude/`, `CLAUDE.md` and `AGENTS.md`. R4 pushes use a second GitHub App, used only by the push job. R4 is built on the GitHub Actions design; the colo controller stays post-v1.
- **D-FW49:** `FACTORY_TRIAGE_LABELS=1`.
- **D-FW56:** the App has Variables write.
- **D-FW61:** only a repository admin may `/factory resume`. The packet that builds it, W5-04 ([template campaign](../../factory-issue-templates/work-packets.md)), is **not built**, so today any approver can still resume.
- **D-FW65:** R3 is closed and new issues may be opted in. The two known flaws (GitHub 5xx, triage footer) are fixed as follow-ups.

Not decided: the R4 go or no-go.

## Open follow-ups

| Follow-up | Detail |
|---|---|
| GitHub 5xx | A transient 5xx leaves a claimed issue with no retry and no note on the issue. `inference-triage` stays green; only `effects` goes red. Packets R3F-02 to R3F-04 ([follow-up packets](../packets-r3-followups.md)), not built. |
| Triage footer | It offers `needs-spec`, which `triage` mode refuses with `UNSUPPORTED_ROUTE` (`factory/lib/effects.mjs`, the `triage` case; `factory/cimmeria/policy.mjs`). Packet R3F-01, not built. |
| Label re-add | Removing and re-adding the opt-in label bypasses a live claim, so a second model run can start while the first still works. Assessed and kept as it is (D-FW69, [why](../packets-r3-followups.md#label-re-add-left-out)). |
| Duplicate verdict | A triage result with `duplicate_of` plans a `close` and a `duplicate` label, which `triage` mode refuses, so the whole plan would be withheld. Read from the code, not seen live. No packet. |
| D-FW58 items | Status writer and start-comment reconcile, resume sweep and other verbs, budget re-measure, failure-injection table, R3-9 to R3-12, failure signatures under subscription auth, colo pool. |
| Denial probe | Repeat the offline denial probe on every CLI pin change. The probe script was temporary and isn't committed. |
| Triage task text | It still tells the model to use `gh issue view` and `gh search issues`, which have no token (`factory/lib/prompts.mjs`). |
| `--model` precedence | Still unproven (finding 37): the plugin frontmatter and `--model` both said Haiku at high effort, so no run tells them apart. The script's other two unverified facts are now proven: the App commented on a locked issue (C4) and the inference token read permissions (C1). |

## State at the end of the run

`FACTORY_MODE=triage`, `FACTORY_PAUSED=0`, `FACTORY_TRIAGE_LABELS=1`, `FACTORY_MODEL=claude`. The soak issues #2402 to #2406 are open and locked. The UAT test issues are closed and locked. The `factory-handoff` artifacts from the original runs expire 2026-12-28.
