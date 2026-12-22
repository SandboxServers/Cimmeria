# Issue tracker: GitHub

> **Last updated**: 2026-12-21
> **Audience**: Agent skills that read or write issues and PRs
> **Type**: Reference

Issues and specs for this repo live as GitHub issues. Use the `gh` CLI for all operations.

## Conventions

- **Create an issue**: print the form's empty body with `node factory/cimmeria/form-skeleton.mjs <form>` (`packet`, `research`, `docs`, `chore`, `bug`, `decision`, `campaign` or `wave`), fill it in a file (in a dropdown section, replace the `<!-- ... -->` hint with one of the options it lists, because an answer typed under the hint is invalid), then `gh issue create --title "..." --body-file <path>`. The web page offers only the forms; blank issues are off there. `gh` adds none of the labels a web form applies, so pass `--label` for them: `bug` takes `kind:bug`; `docs` takes `kind:chore` and `documentation`; `chore` takes `kind:chore`; `research` takes `question`; `decision` takes `ready-for-human`.
- **Read an issue**: `gh issue view <number> --comments`, filtering comments by `jq` and also fetching labels.
- **List issues**: `gh issue list --state open --json number,title,body,labels,comments --jq '[.[] | {number, title, body, labels: [.labels[].name], comments: [.comments[].body]}]'` with appropriate `--label` and `--state` filters.
- **Comment on an issue**: `gh issue comment <number> --body "..."`
- **Apply / remove labels**: `gh issue edit <number> --add-label "..."` / `--remove-label "..."`
- **Close**: `gh issue close <number> --comment "..."`

Infer the repo from `git remote -v`; `gh` does this automatically when run inside a clone.

## Repo specifics

- **The maintainer's GitHub handle is `@Cadacious`.** Use it for @-mentions on issues and PRs. The git author name is not a GitHub handle.
- **Leading-slash arguments get mangled in Git Bash on Windows.** `gh pr comment <n> --body "/release"` posts `C:/Program Files/Git/release`, and the ChatOps workflow then skips silently. The same conversion breaks `git show <ref>:.github/...`. Use `--body-file`, run from PowerShell, or prefix the command with `MSYS_NO_PATHCONV=1`. Verify a posted body with `gh pr view <n> --json comments --jq '.comments[-1].body'`.
- **`/release` on a merged PR deploys `main` to the colo.** It is a maintainer action. Agents never post it.
- **GitHub starts no CI run on a PR that is `CONFLICTING`.** If checks never appear, merge `main` into the branch first.
- **CodeRabbit does not review automatically here** (the repo is under its star threshold, and it skips PRs over 100 files). A green CodeRabbit status means "skipped", not "reviewed". Copilot code review does run automatically.
- PRs are squash-merged. Title format and the body checklist are in [`CONTRIBUTING.md`](../../CONTRIBUTING.md), and the PR template pre-fills them.

## Ticket body contract

When a skill writes a ticket (`/to-tickets`, `/to-spec`, `/triage` rewriting a report), it uses the issue form that fits, so that whoever picks it up, human, agent or factory, finds the same sections:

| The ticket is | Form |
|---|---|
| A defect | `bug` |
| One prescriptive work packet of a campaign | `packet` |
| A question to answer from the binaries, the docs or the web | `research` |
| A docs-only change | `docs` |
| Upkeep: tooling, CI, dependencies, cleanup | `chore` |
| A choice only a person can make | `decision` |

**Keep the form's `###` headings exactly as printed.** The factory reads only `###` headings, so it finds no fields in a body with `##` headings. The required fields of each form are set in `factory/cimmeria/issue-forms.json`; what happens when one is missing is in [factory-issue-forms.md](../architecture/factory-issue-forms.md).

Fill these sections, where the form has them, with what this repo's reviewers will ask for:

| Section | What goes in it |
|---|---|
| `Description` or `What happened` | What is wrong or missing, in glossary terms ([glossary.md](../spec/glossary.md)) |
| `Evidence and sources` | Doc links, Ghidra addresses, log lines or capture offsets that support the premise. Say what `docs/protocol/` and the RE findings already say about it, including disagreement |
| `Game systems impacted` | The systems it touches. They decide which domain advisor to consult first ([development-workflow.md](development-workflow.md)) |
| `Acceptance criteria` | Observable outcomes: a byte string, a DB row, a log field, a client-visible behavior. Name the test type from [TESTING.md](../../TESTING.md) and the bug shape the guard must reproduce. Name the [doc-update map](doc-update-map.md) rows the change touches, unless the form has its own section for them |
| `Client impact` | Free (server-authoritative, reuses messages the client already speaks), or needs a client patch (new opcode, wire-crypto change, UI the client lacks) |
| `Escalation triggers`, `Approving decision` | Tick what applies. A ticked trigger or a client patch needs a Decision issue closed as completed |
| `Lab usage` | Whether the check needs the lab. It is a note for people: nothing gates on it. When to ask before lab use is the [`lab-uat` skill](../../.claude/skills/lab-uat/SKILL.md) § 0 |

A ticket with no evidence for its premise is `needs-triage`, not `ready-for-agent`. See [`triage-labels.md`](triage-labels.md).

## Pull requests as a triage surface

**PRs as a request surface: no.** _(Set to `yes` if this repo treats external PRs as feature requests; `/triage` reads this flag.)_

When set to `yes`, PRs run through the same labels and states as issues, using the `gh pr` equivalents:

- **Read a PR**: `gh pr view <number> --comments` and `gh pr diff <number>` for the diff.
- **List external PRs for triage**: `gh pr list --state open --json number,title,body,labels,author,authorAssociation,comments` then keep only `authorAssociation` of `CONTRIBUTOR`, `FIRST_TIME_CONTRIBUTOR`, or `NONE` (drop `OWNER`/`MEMBER`/`COLLABORATOR`).
- **Comment / label / close**: `gh pr comment`, `gh pr edit --add-label`/`--remove-label`, `gh pr close`.

GitHub shares one number space across issues and PRs, so a bare `#42` may be either: resolve with `gh pr view 42` and fall back to `gh issue view 42`.

## When a skill says "publish to the issue tracker"

Create a GitHub issue.

## When a skill says "fetch the relevant ticket"

Run `gh issue view <number> --comments`.

## Wayfinding operations

Used by `/wayfinder`. The **map** is a single issue with **child** issues as tickets.

- **Map**: a single issue labelled `wayfinder:map`, holding the Notes / Decisions-so-far / Fog body. `gh issue create --label wayfinder:map`.
- **Child ticket**: an issue linked to the map as a GitHub sub-issue (`gh api` on the sub-issues endpoint). Where sub-issues aren't enabled, add the child to a task list in the map body and put `Part of #<map>` at the top of the child body. Labels: `wayfinder:<type>` (`research`/`prototype`/`grilling`/`task`). Once claimed, the ticket is assigned to the driving dev. A wayfinder map is not a factory parent. Only wave and campaign issues are rolled up, and only from their native sub-issues (`python tools/campaign-issues/link.py sub --parent <n> --child <m>`). The form's `### Part of` field tells the rollup which parent to re-check when a child closes or reopens; it does not make the issue a child. That rollup is a dry run today ([factory-issue-forms.md](../architecture/factory-issue-forms.md#the-parent-rollup)).
- **Blocking**: GitHub's **native issue dependencies**, the canonical, UI-visible representation. Add an edge with `gh api --method POST repos/<owner>/<repo>/issues/<child>/dependencies/blocked_by -F issue_id=<blocker-db-id>`, where `<blocker-db-id>` is the blocker's numeric **database id** (`gh api repos/<owner>/<repo>/issues/<n> --jq .id`, _not_ the `#number` or `node_id`). GitHub reports `issue_dependencies_summary.blocked_by` (open blockers only, the live gate). Where dependencies aren't available, fall back to a `Blocked by: #<n>, #<n>` line at the top of the child body. A ticket is unblocked when every blocker is closed.
- **Frontier query**: list the map's open children (`gh issue list --state open`, scoped to the map's sub-issues / task list), drop any with an open blocker (`issue_dependencies_summary.blocked_by > 0`, or an open issue in the `Blocked by` line) or an assignee; first in map order wins.
- **Claim**: `gh issue edit <n> --add-assignee @me`, the session's first write.
- **Resolve**: `gh issue comment <n> --body "<answer>"`, then `gh issue close <n>`, then append a context pointer (gist + link) to the map's Decisions-so-far.
