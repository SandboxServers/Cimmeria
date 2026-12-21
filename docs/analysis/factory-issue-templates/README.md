# Factory issue templates: campaign ledger

**Goal:** issue forms whose headings the factory can parse, so strict work (packets, research, docs, chores) is refused with a needs-info comment before any model runs. Bugs go to the spec-writer with their gaps listed. Campaign and wave parents tick and close themselves as their children finish.

- **Design:** [design.md](design.md).
- **Research:** [research.md](research.md).
- **Packets:** [work-packets.md](work-packets.md), built against [contract.md](contract.md).
- **Resume card:** [RESUME.md](RESUME.md).

**Status (2026-12-21):** the owner decided D-IT1..D-IT18. Wave 1 is Ready. Nothing is built.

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
| D-IT7 | `needs-info` and `needs-lab-slot` go in `policy.json` in one edit, landed in shadow | Decided |
| D-IT8 | Creating the eight listed labels is authorised; one agent does it (IT-00). No other GitHub setting | Decided |
| D-IT9 | Reopen a parent the factory closed when a child reopens | Decided |
| D-IT10 | The wave verdict is an approver comment, `wave-review: ship` | Decided |
| D-IT11 | Children closed `not_planned` or `duplicate` block auto-close until a human resolves them | Decided |
| D-IT12 | The lab approval is a `lab-approval: <level> [until <date>]` comment, posted by the owner only | Decided |
| D-IT13 | The form map is not part of `policyVersion` | Decided |
| D-IT14 | Rollup writes are gated by `FACTORY_ROLLUP=1`, and unset is a dry run. Setting it needs the owner's word | Decided |
| D-IT15 | Blank issues off | Decided |
| D-IT16 | Issue types only where the org has them: Bug yes; research, docs, chore and decision none | Decided |
| D-IT17 | A strict form's kind overrides the model's | Decided |
| D-IT18 | `Approving decision` must point to a closed, completed Decision issue | Decided |
| D-IT19 | The machine check for "owner only" (D-IT12): repository `admin` (recommended), or a configured login | BlockedDecision (IT-14 only) |

## Packets

Wave 1 ships as one integration PR, `factory-issue-templates/wave1`. Merge order: IT-01, IT-02, IT-04, IT-05, IT-03, IT-06. IT-00 must be done before that PR merges.

| Packet | Wave | Size (tokens) | Depends | Status |
|---|---|---|---|---|
| IT-00 labels (agent task) | 1 | ~5k | - | Ready |
| IT-01 section parser | 1 | ~25k | - | Ready |
| IT-02 label-to-key map | 1 | ~30k | - | Ready |
| IT-04 parent forms + labels.toml | 1 | ~30k | - (merge after IT-00) | Ready |
| IT-05 worked forms + config | 1 | ~35k | - | Ready |
| IT-03 validator + gate | 1 | ~40k | IT-01, IT-02 | BlockedDependency |
| IT-06 drift test + skeleton | 1 | ~35k | IT-02..IT-05 | BlockedDependency |
| IT-07 refusal codes | 2 | - | W1 | BlockedDependency |
| IT-08 admission hook | 2 | - | IT-07 | BlockedDependency |
| IT-09 notice library | 2 | - | W1 | BlockedDependency |
| IT-10 notice workflow | 2 | - | IT-08, IT-09 | BlockedDependency |
| IT-11 status preview | 2 | - | IT-07, IT-09 | BlockedDependency |
| IT-12 policy labels (shadow) | 2 | - | W1 | BlockedDependency |
| IT-13 form facts + overlay | 3 | - | W2 | BlockedDependency |
| IT-14 lab gate | 3 | - | W2, D-IT19 | BlockedDecision |
| IT-15 rollup logic | 3 | - | W2 | BlockedDependency |
| IT-16 rollup runner | 3 | - | IT-15 | BlockedDependency |
| IT-17 rollup workflow | 3 | - | IT-16 | BlockedDependency |
| IT-18 architecture docs | 4 | - | W3 | BlockedDependency |
| IT-19 agent docs | 4 | - | W3 | BlockedDependency |
| IT-20 skill + ops | 4 | - | W3 | BlockedDependency |
| IT-21 close-out | - | - | W4 | BlockedDependency |
