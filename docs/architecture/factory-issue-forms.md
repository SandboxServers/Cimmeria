# Factory issue forms

> **Type:** Explanation · **Audience:** contributors who file issues, and engineers who change the forms or the factory · **Updated:** 2026-12-21

The issue forms in [`.github/ISSUE_TEMPLATE/`](../../.github/ISSUE_TEMPLATE/) produce bodies the [Node factory](factory.md) can parse. An incomplete packet, research, docs or chore issue is refused before any model runs. This page says how a form is recognised, what is checked, what the factory posts, and how wave and campaign parents follow their children. The design record is in the [campaign ledger](../analysis/factory-issue-templates/README.md).

## The forms

Blank issues are off on the web form. An issue created with `gh` or the API can still have any body.

| Form | Mode | Kind | First field | Labels it applies | Issue type |
|---|---|---|---|---|---|
| packet | strict | from `Work kind` | Packet ID | none | Packet |
| research | strict | chore | Question | `question` | none |
| docs | strict | chore | Docs to change | `kind:chore`, `documentation` | none |
| chore | strict | chore | Chore | `kind:chore` | none |
| bug | soft | bug | What happened | `kind:bug` | Bug |
| decision | human | - | Decision needed | `ready-for-human` | none |
| campaign | human | - | Campaign slug | none | Campaign |
| wave | human | - | Wave number | none | Wave |

- **Strict:** any missing or bad required field refuses the issue. No model runs.
- **Soft:** nothing is refused. The gaps are listed and force `needs_spec`. No spec-writer runs today, because the factory only triages, so a person fills them. `What happened` is the only field the web form requires.
- **Human:** the factory never works on these. Admission refuses them with `UNSUPPORTED_KIND`.
- **Freeform:** a body no form matches. It is treated as soft, with one `template` gap, and is never refused for its shape.

No form applies `intake:untrusted` or `status:writing`. A maintainer can still set `intake:untrusted` by hand.

## Files

| Path | What it does |
|---|---|
| `factory/cimmeria/issue-forms.json` | The map from field labels to keys, with each form's mode, kind and required fields |
| `factory/cimmeria/sections.mjs` | Splits a body into `###` sections |
| `factory/cimmeria/form-check.mjs` | Identifies the form, validates it, and builds the form facts line |
| `factory/cimmeria/notice.mjs`, `notice-run.mjs` | The needs-info comment and its runner |
| `factory/cimmeria/triage-context.mjs` | Adds the form facts to the triage prompt |
| `factory/cimmeria/form-overlay.mjs` | Applies the form's kind and gaps to the triage result |
| `factory/cimmeria/rollup.mjs`, `rollup-run.mjs` | The parent rollup: pure logic, and its runner |
| `factory/cimmeria/form-skeleton.mjs` | Prints an empty body for one form: `node factory/cimmeria/form-skeleton.mjs <form>` |

A field label lives in both the form and the map. A Node drift test and the Python tests `test_forms.py` and `test_forms_worked.py` in `tools/campaign-issues/` fail when they disagree.

## How a form is recognised and checked

The form is chosen by issue type, then by the body's first `###` heading, then by any `###` heading that is some form's first field. No match means freeform.

Only `###` lines are headings. `#`, `##`, `####` and fenced lines are content, so a body written with `##` headings has no fields at all. The first section with a given heading wins; a repeat is reported as `duplicate`.

A field is empty when it is blank, `_No response_`, only HTML comments, or one of `none`, `n/a`, `na`, `-` and `tbd`, unless the map says `none` is a valid answer there. The main text field (`Description`, `What happened` on a bug, `Question` on research) needs at least 20 non-space characters; a shorter one is `invalid`.

| Reason | Meaning |
|---|---|
| `absent` | The heading is missing |
| `empty` | The heading is there with no answer |
| `invalid` | The answer is not one of the options or has the wrong shape |
| `duplicate` | The heading appears twice |
| `questions-open` | `Open questions` still holds a question |
| `too-big` | The size is over what one packet may be |
| `needs-decision` | The issue needs a client patch or ticks an escalation trigger, and `Approving decision` does not point to a Decision issue closed as completed |

A strict form with any of these is refused with `PACKET_FORM_INCOMPLETE`, `RESEARCH_FORM_INCOMPLETE`, `DOCS_FORM_INCOMPLETE` or `CHORE_FORM_INCOMPLETE` ([rejection codes](factory.md#rejection-codes)).

## The needs-info comment

When admission refuses a strict form, the `notice` job posts one comment that names the fields to fix. It never quotes the body.

- It runs only in `triage` mode and only when the factory is not paused.
- The comment carries the marker `<!-- cimmeria-factory:needs-info v=1 form=<form> input=<hash> -->`. A later run with a changed body edits the same comment.
- **Editing the issue does not update the comment.** Fix the body, then ask an approver to re-apply `factory:opt-in`.

## What the form changes in triage

**Form facts.** The triage prompt gets one extra line, built from the form's option values. It carries no body text and is never posted:

```text
Form facts (deterministic): form=…; kind=…; systems=…; advisors=…; lab=…; host=…; gaps=…
```

`server-authority-enforcer` joins `advisors` when a selected system needs it. `lab` repeats the author's answer and nothing more.

**The overlay.** `overlayResult` corrects the triage result before it is used. It changes two fields only:

- `needs_spec` becomes true when the form has any gap other than `template`.
- `kind` becomes the form's kind on a strict form. The log says `factory form: kind <model> -> <form>`.

The kind override applies only when the body starts with the form's own fields, down to the field that decides the kind (`headShowsKind`). Otherwise the model's kind stands and the log says `factory form: kind <kind> kept, the <form> form does not start the body`. This stops text placed above the form from choosing the kind unseen.

## The parent rollup

`factory-rollup.yml` keeps wave and campaign issues in step with their children. It holds no model token.

**It is a dry run today.** It writes only when the repository variable `FACTORY_ROLLUP` is `1`, and only the owner sets that. In a dry run each planned write is a line starting `dry run:` in the log and the job summary.

| Event | Parent it works on |
|---|---|
| An issue closes or reopens | That issue's parent: the native sub-issue link, else a single `#N` under `### Part of`. If they differ, the native link wins |
| A comment with a `wave-review:` line | The wave issue it was posted on |
| `workflow_dispatch` with an issue number | That issue |

It does nothing in mode `off`, while paused, or with no bot login. The comment trigger needs an `OWNER`, `MEMBER` or `COLLABORATOR`, and ignores bots, pull requests and comments with a factory marker.

**When a parent closes.** A child is *done* when it closed as completed, and *blocking* when it closed any other way. A child closed as completed by its own author, who has no write access, is *unverified* (D-IT21): its box stays unticked and its parent stays open. So is a child whose author GitHub does not name, a child whose author has no write access and whose closer GitHub does not name, and a child in another repo whose author has no write access here. The progress comment lists each one as `Not counted:`. To count it, a maintainer reopens the child and closes it as completed. On a wave this voids an earlier `ship`, so the wave needs a new verdict. For a child in another repo, remove it from the sub-issues or close the parent by hand.

- A wave closes when it has a child, every child is done, and the latest verdict is `ship`.
- A campaign closes when it has a child and every child is done.
- A parent with more than 100 children never closes.

**The wave verdict** is a comment line by an approver on the wave issue:

```text
wave-review: ship docs/analysis/<campaign>/worknotes/<report>.md
```

The word is `ship`, `fix` or `decision`, and the report path is optional. `wave-review:` must start its line, outside code fences and HTML comments. A `ship` followed by anything but a report path does not count, and it cancels any earlier verdict. The latest verdict wins. A `ship` no longer counts once a child reopens after it, when a child's reopen time cannot be read, or when a child belongs to another repository.

**What it writes, when it may write.** It ticks boxes under `### Packets` (wave) or `### Waves` (campaign) and refuses any other body change. It keeps one progress comment marked `<!-- cimmeria-factory:rollup v=1 parent=N -->`. If a child reopens, it reopens the parent only when the factory closed it, then checks the campaign once. A parent that a person closed is never reopened.

A failed read of a parent stops its rollup before anything is written to that parent.

## What does not work yet

- **There is no lab gate.** `Lab usage` reaches the triage prompt, but nothing gates on it. Nothing adds the `needs-lab-slot` label (the label filter drops it from a triage result), and no code reads it. There is no `lab-approval:` comment: the gate that would have read it was dropped. A person adds `needs-lab-slot` by hand if they want it. When an agent asks before lab use is set by the [`lab-uat` skill](../../.claude/skills/lab-uat/SKILL.md) § 0.
- **The rollup has never written to GitHub.** It is tested offline only.
