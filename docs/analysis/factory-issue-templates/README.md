# Factory issue templates: campaign ledger

**Goal:** issue forms whose headings the factory can parse, so strict work (packets, research, docs, chores) is refused with a needs-info comment before any model runs. Bugs go to the spec-writer with their gaps listed. Campaign and wave parents tick and close themselves as their children finish.

- **Design:** [design.md](design.md).
- **Research:** [research.md](research.md).
- **Packets:** [work-packets-it25.md](work-packets-it25.md) (IT-25, D-IT21), [work-packets.md](work-packets.md) (dispatch rules, W5-04, wave 2), [work-packets-wave4.md](work-packets-wave4.md) (wave 4 and the close-out), and the merged [work-packets-wave3.md](work-packets-wave3.md) and [work-packets-wave1.md](work-packets-wave1.md). Contract: [contract.md](contract.md).
- **Resume card:** [RESUME.md](RESUME.md).

**Status (2026-12-22):** campaign closed. IT-14, the lab gate, is dropped and never merged (D-IT24). A follow-up packet, IT-25, built D-IT21 in its own PR. Waves 1 (#2400), 2 (#2412), 3 (#2417) and 4 (#2419) are merged. The campaign review (three passes, ship at pass 3) and its fixes ship in the IT-21 PR, which is the last. No lab gate and no `lab-approval:` comment exist; when an agent asks before lab use is the [`lab-uat` skill](../../../.claude/skills/lab-uat/SKILL.md) § 0. `factory-rollup.yml` is active on `main` with no job ever run (its two runs, from issue comments at 2026-12-22T02:10Z and 02:19Z, were both skipped); its sub-issue and parent routes have never run live; `FACTORY_ROLLUP` is unset, so its first run is a dry run. Live repo variables: `FACTORY_MODE=triage`, `FACTORY_TRIAGE_LABELS=1` (D-FW49), so each merge acts live. Still open: FU-1, FU-3, IT-U1, IT-U2, IT-U4, IT-U5, IT-U6, IT-U7 and IT-U8 (UAT in [unified-uat.md](../../guides/unified-uat.md#event-factory-live-run-owed)); owner UAT U1 and U2 owed.

## Findings

| # | Finding | Packet |
|---|---|---|
| F1 | Nothing in `factory/` parses body sections. The validator must be new code beside `policy.mjs` | IT-01, IT-03 |
| F2 | `admit()` already has the right spot: right after the `INCOMPLETE_PACKET` length check, before inference. `gh.req('GET', '/repos/{repo}/...')` is available there | IT-08 |
| F3 | A new rejection code must be registered in five places: `CODES` (length test 18), `REMEDIES` plus the `C36_TO_CLEAR` copy, the `factory.md` § Rejection codes table, and `rejections.test.mjs` (`ELSEWHERE` or a fixture). `REFUSAL_NOTICE_CODES` controls the status preview | IT-07, IT-11 |
| F4 | Admission's token is read-only, so the needs-info comment needs its own `permission-issues: write` job, with no model secret | IT-10 |
| F5 | Only `tools/campaign-issues/approval.py` reads `intake:untrusted`, and only when the label is present. Nothing reads `status:writing` from a form. `test_forms.py` requires `status:writing` to stay in `labels.toml` | IT-04 |
| F6 | No code reads the current form headings: `link.py` and `resume.py` use only the `<!-- resume -->` markers. Headings and ids can be renamed safely, provided the resume default stays byte-equal | IT-04 |
| F7 | The org has the issue types Task, Bug, Feature, Campaign, Wave and Packet. There are no Research, Docs, Chore or Decision types | IT-04, IT-05 |
| F8 | Eight factory labels are missing live (`kind:*`, `needs-spec`, `needs-plan`, `spec:*`, `needs-lab-slot`). GitHub silently drops a form label that does not exist | IT-00 |
| F9 | `factory/**` and `.github/**` are control paths. The factory never edits its own forms or map | design § 1.4 |
| F10 | The reference scan hashes logins and forbids literal-URL `req(`, `authorization`, and spawning `gh`/`pwsh`/`claude` in `factory/`. Tests use `fixture/cimmeria` | all Node packets |
| F11 | The donor label filter (`AGENT_LABEL_ALLOW` in `lib/config.mjs`, applied by `planEffects`) keeps only `kind:`, `area:`, `priority:`, `severity:`, `blocker` and `playtest`. A model can never propose `needs-info` or `needs-lab-slot`. `needs-lab-slot` could only come from an owned effect, which was never built (D-IT24), so a person adds it by hand; `needs-info` is not proposed at all (the notice comment does that job; follow-up FU-1) | IT-12 |
| F12 | `approvedComments` gets the context, not the wake subject (donor `run.mjs` calls it), so the form facts are recomputed from the body. Strict forms show `gaps=none` (admission already refused gaps) and the lab shows the level only | IT-13a |
| F13 | `planEffects` runs in donor `commands/apply.mjs` and in the owned `cimmeria/trace.mjs`; `pipeline.mjs` only publishes. The overlay goes straight after `acceptResult` in both: one donor edit, recorded as local change L16 | IT-13b |
| F14 | The guard evaluator (`workflow-guards.mjs`) has no `fromJSON`, and the `config` job is skipped in every known mode, so a job that needs it never runs. The notice `if:` uses `==` ORs and `needs: admission` | IT-10b |
| F15 | `FACTORY_MODE=triage` and `FACTORY_TRIAGE_LABELS=1` are live. Wave 2 refuses forms, posts notices and bumps `policyVersion` the moment it merges; design § 6.2's shadow landing no longer holds | D-IT20 |

## Decisions

All owner rulings date from 2026-12-21. The full text is in design § 7.

| ID | Decision | Status |
|---|---|---|
| D-IT1 | Identify the form by issue type, then the first heading. No new label family | Decided |
| D-IT2 | Drop `intake:untrusted` from every form. Impact: design § 6.1 | Decided |
| D-IT3 | Drop `status:writing` from every form | Decided |
| D-IT4 | Packet, research, docs and chore strict. Bug soft. Campaign, wave and decision human-only | Decided |
| D-IT5 | A new refusal code per strict form (`PACKET_FORM_INCOMPLETE`, `RESEARCH_`, `DOCS_`, `CHORE_`) | Decided |
| D-IT6 | Post the needs-info comment now, through a narrow comment-only job, in triage mode only | Decided |
| D-IT7 | `needs-info` and `needs-lab-slot` go in `policy.json` in one edit (IT-12). The "land in shadow" part no longer holds: D-IT20 | Decided |
| D-IT8 | Creating the eight listed labels is authorised; one agent does it (IT-00). No other GitHub setting | Decided |
| D-IT9 | Reopen a parent the factory closed when a child reopens | Decided |
| D-IT10 | The wave verdict is an approver comment, `wave-review: ship` | Decided |
| D-IT11 | Children closed `not_planned` or `duplicate` block auto-close until a human resolves them | Decided |
| D-IT12 | The lab approval is a `lab-approval: <level> [until <date>]` comment, posted by the owner only | Superseded by D-IT24; never built |
| D-IT13 | The form map is not part of `policyVersion` | Decided |
| D-IT14 | Rollup writes are gated by `FACTORY_ROLLUP=1`, and unset is a dry run. Setting it needs the owner's word | Decided |
| D-IT15 | Blank issues off | Decided |
| D-IT16 | Issue types only where the org has them: Bug yes; research, docs, chore and decision none | Decided |
| D-IT17 | A strict form's kind overrides the model's | Decided |
| D-IT18 | `Approving decision` must point to a closed, completed Decision issue | Decided |
| D-IT19 | The machine check for "owner only" (D-IT12): a `lab-approval:` line counts only if its author holds repository permission `admin` (owner, 2026-12-21) | Superseded by D-IT24; never built |
| D-IT20 | How the wave-2 PR merges while `FACTORY_MODE=triage`: IT-12 bumps `policyVersion`, which stales every outstanding approval, and the notice and form refusals act at once. (a) The owner sets `FACTORY_MODE=shadow` for the merge and back to `triage` after; (b) merge in triage and re-apply `factory:opt-in` on any issue in flight. Recommendation: (b) when no opted-in issue is in flight at merge time, else (a). Blocks only the wave-2 merge, not dispatch | Decided: (b), merge in triage (owner, 2026-12-21). Then re-apply `factory:opt-in` on #2402, the one issue in flight |
| D-IT21 | Does a child closed by its own author, who has no write access, count as done? No: its box is not ticked, and it does not let a wave or a campaign close (design § 4.2 step 4 and § 4.4). Built by IT-25 | Decided (owner, 2026-12-21) |
| D-IT22 | Whether an edited admin comment counts as a `lab-approval:`. Raised on the unmerged IT-14 branch | Superseded by D-IT24 |
| D-IT23 | Whether a standing approval replaces asking before each lab use. Raised on the unmerged IT-14 branch | Superseded by D-IT24 |
| D-IT24 | The ask-before-lab rule exists so that agents don't take over the owner's desktop while they use it. The owner is setting up a dedicated laptop lab runner, which is not set up yet. On a machine declared a dedicated lab runner, agents use the lab without asking, including server switches, calibration and recording; everywhere else they ask. The lab lease and one driver at a time still apply. Nothing detects a runner: the declaration is the line `This machine is a dedicated lab runner.` in that machine's untracked `CLAUDE.local.md`; absent or in doubt means ask. IT-14 is dropped, `needs-lab-slot` stays a manual label, and FU-4 is not built | Decided (owner, 2026-12-22) |

**Related factory-wiring rulings (owner, 2026-12-21):** D-FW61, only a repository admin may `/factory resume` (pause stays open to approvers), is built by packet W5-04 in this campaign. D-FW49, `FACTORY_TRIAGE_LABELS=1` is set, so triage label effects apply.

**Architect rulings (2026-12-21):**

- W5-04 ships as its own PR first, and adds `factory/cimmeria/admin.mjs` (`adminOk`), which IT-14a was to reuse (dropped, D-IT24).
- Re-sliced for the 40k cap: IT-10 into IT-10a (runner) and IT-10b (workflow); IT-13 into IT-13a (facts) and IT-13b (overlay); IT-14 into IT-14a (gate module) and IT-14b (admission and label wiring).
- The rollup's sub-issue and parent REST routes are documented but unproven here. Packets do not call them live. A dispatched dry run on a wave (UAT IT-U2) proves only the sub-issue route; the run from a closed sub-issue with no `Part of` section (UAT IT-U4) proves the parent route.
- IT-15 review D1: the REST issue object has no `reopened_at`, so IT-16 reads each child's `/events` when the verdict is `ship` and takes the latest `reopened`. A failed read writes nothing. `verdictOf` keeps its arguments, voids `ship` on an unknown time, and returns the winning comment's `url` for the closing text. `lastReopenedAt` and `closingText` join IT-15, which keeps IT-16 at one packet.
- IT-15 review O1: IT-23 replaces the slow `HEADING` regex in the merged `sections.mjs` with one shared `headingText`, used by `rollup.mjs` too. It merges after IT-15 and before IT-16.
- Wave 3 shipped without IT-14a and IT-14b. The follow-up that would have built them is dropped (D-IT24): there is no lab gate and nothing adds `needs-lab-slot`.

**Follow-ups:** FU-1, let triage propose `needs-info` through an owned effect (F11), only if the notice comment proves not enough. FU-2, `notice-run.mjs` checks only the pause snapshot and ignores `policy.json` `paused: true` (IT-17 ruling), still true at 088a6c7d5; it was packet IT-24, merged in #2419. FU-3, the Decision-issue check (D-IT18, `checkDecision` in `form-check.mjs`) does not look at who closed the issue. D-IT18 assumed that closing needs triage or higher, but an author can close their own issue, so an outsider can file a Decision issue, close it as completed and cite it. An approver still has to add `factory:opt-in`. The owner decides whether it needs the D-IT21 rule too. FU-4, the proposed checker, is not built (D-IT24).

**Owner UAT owed after merges:** U1, an incomplete test packet gets one needs-info comment; after an edit that still leaves a gap, re-applying `factory:opt-in` updates that comment in place (the edit alone does not) (wave 2). U2, `workflow_dispatch` of `factory rollup` on a test wave prints a dry run that names its parent and children (wave 3). U3 tested the lab gate and is dropped with it (D-IT24).

## Packets

Waves 1 (#2400), 2 (#2412), 3 (#2417) and 4 (#2419) each merged as one integration PR. Wave 4 merge order was IT-24, IT-18a, IT-18b, IT-19a, IT-19b, IT-20. The campaign review fixes and IT-21 ship as one PR, last. W5-04 shipped alone, from the factory-wiring session (#2433). IT-14 is dropped (D-IT24). A server-authority-enforcer pass runs beside the review of IT-24 and IT-20.

| Packet | Wave | Size (tokens) | Depends | Status |
|---|---|---|---|---|
| IT-00 labels (agent task) | 1 | ~5k | - | Done |
| IT-01 section parser | 1 | ~25k | - | Done |
| IT-02 label-to-key map | 1 | ~30k | - | Done |
| IT-03 validator + gate | 1 | ~40k | IT-01, IT-02 | Done |
| IT-04 parent forms + labels.toml | 1 | ~30k | - | Done |
| IT-05 worked forms + config | 1 | ~35k | - | Done |
| IT-06 drift test + skeleton | 1 | ~35k | IT-02..IT-05 | Done |
| W5-04 admin-only resume (D-FW61) | own PR | ~25k | - | Done (#2433) |
| IT-07 refusal codes | 2 | ~25k | W1 | Done |
| IT-09 notice library | 2 | ~30k | W1 | Done |
| IT-12 policy labels + goldens | 2 | ~25k | W1 | Done |
| IT-08 admission hook (+ bounded list split in `form-check.mjs`) | 2 | ~35k | IT-07 | Done |
| IT-11 status preview | 2 | ~30k | IT-07, IT-09 | Done |
| IT-10a notice runner (+ one reference-allowlist row) | 2 | ~35k | IT-09 | Done |
| IT-10b notice workflow | 2 | ~35k | IT-10a | Done |
| IT-22 drift test tolerates CRLF checkouts | 2 | ~5k | W1 | Done |
| IT-13a form facts | 3 | ~30k | W2 | Done |
| IT-13b form overlay | 3 | ~35k | IT-13a | Done |
| IT-14a lab gate module | none | ~35k | W3, W5-04 | Dropped, never merged (D-IT24) |
| IT-14b lab wiring + needs-lab-slot | none | ~35k | IT-14a | Dropped, never merged (D-IT24) |
| IT-15 rollup logic | 3 | ~40k | W2 | Done |
| IT-23 one linear heading reader | 3 | ~15k | IT-15 | Done |
| IT-16 rollup runner | 3 | ~40k | IT-15, IT-23 | Done |
| IT-17 rollup workflow | 3 | ~30k | IT-16 | Done |
| IT-24 notice honours a policy pause (was FU-2) | 4 | ~12k | - | Done |
| IT-18a issue-forms architecture doc | 4 | ~30k | - | Done |
| IT-18b factory.md update | 4 | ~30k | IT-24, IT-18a | Done |
| IT-19a issue tracker + label docs | 4 | ~25k | - | Done |
| IT-19b doc-update map + contributor docs | 4 | ~20k | - | Done |
| IT-20 skill + ops | 4 | ~30k | - | Done |
| IT-21 close-out | own PR | ~25k | W4, the campaign review loop | Done |
| IT-25 a self-closed child is not done (D-IT21) | own PR | ~30k | - | Done |
