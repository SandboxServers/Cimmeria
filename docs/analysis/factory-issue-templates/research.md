# Issue templates and task specs for AI agents: research

Date: 2026-12-21. Web content was treated as data. Items marked (unverified) came from a search snippet or a secondary source. Claims about GitHub behaviour come from docs pages fetched in this pass.

## Per-source takeaways

### 1. GitHub Copilot coding agent
Source: GitHub Docs, "Get the best results" (https://docs.github.com/en/copilot/tutorials/coding-agent/get-the-best-results).
- A good issue has three parts: a clear description (treat the issue as the prompt), acceptance criteria (for example whether unit tests are required), and the files to change.
- Avoid assigning broad or cross-cutting refactors, work that needs deep domain knowledge, security, auth or production-critical work, and ambiguous or open-ended work.
- Source: "About coding agent" (https://docs.github.com/en/copilot/concepts/agents/coding-agent/about-coding-agent). One session produces one branch and one PR, so an issue should describe one coherent change. Sessions stop after 59 minutes, so size the task to fit.
- The same page says that in Actions-based sessions the agent's GitHub tooling sees only the repo it works in. Put needed details in the issue body itself.

Empirical study: "What Makes a GitHub Issue Ready for Copilot?" (https://arxiv.org/html/2512.21426v1). It covers 3,180 Copilot PRs and the result is correlational.
- The criteria most associated with merged PRs, as merge-rate difference: self-containment +16.7 points, narrow scope +16.4, familiar task type +13.1, expected and edge behaviours +10.7, ambiguity avoidance +8.4, concrete steps +7.6, component localization +7.2, relevant files named +6.4, solution direction +6.1, grep-able names and test pointers +3.7.
- Issues that were high on all of the positive criteria merged at 77% against 46% for low-scoring ones.
- Shorter bodies and fewer comments predicted merging. Long descriptions hurt.
- Environment and setup detail, external dependency mentions, and "reproduction steps" were negatively associated (reproduction steps by 11.5 points). The authors call this counterintuitive. It probably marks hard bug-fix tasks, not harmful fields. Do not conclude that repro steps should be dropped.

Study of failed agent PRs: "Where Do AI Coding Agents Fail?" (https://arxiv.org/html/2601.15195v1). It covers 33.6k PRs across five agents.
- Only 1% of rejections were attributed to a wrong task description.
- The big failure classes were reviewer abandonment (38%), duplicate PRs (23%) and CI or test failures (17%). Each extra failed check cut the odds of a merge by about 15%.
- Fix and performance tasks merged less often than docs, CI and build tasks. Not-merged PRs touched more lines and files.
- Implication (my inference): check for duplicates before assigning, require CI green, and keep changes small.

### 2. Anthropic: Claude Code best practices
Source: https://code.claude.com/docs/en/best-practices. The fetch was truncated by the tool, so these points come from the page's opening and my reading of its stated themes.
- The page's thesis is to tell Claude what it cannot see, give it a check to run, and enforce non-negotiable rules mechanically with hooks and settings.
- A concrete verification step (a test, command or expected output) is the highest-leverage field in a prompt.
- Project rules belong in CLAUDE.md. The issue should hold only what is task-specific.

### 3. Spec Kit and agent-instruction conventions
Source: GitHub Spec Kit methodology (https://github.com/github/spec-kit/blob/main/spec-driven.md).
- It separates WHAT (spec, with no stack or implementation) from HOW (plan) and from the ordered, parallelizable tasks list.
- Every ambiguity is marked `[NEEDS CLARIFICATION: specific question]`. The agent must not guess. A spec is not done while any marker remains.
- Requirements must be testable, with measurable success criteria. Completeness checklists act as a self-review before code is generated.
- A constitution holds immutable project rules. Plan gates require justification for complexity.

Source: GitHub blog on AGENTS.md across 2,500 repos (https://blog.github.com/ai-and-ml/github-copilot/how-to-write-a-great-agents-md-lessons-from-over-2500-repositories/).
- Put runnable commands first. Use three boundary tiers: always, ask first, never.
- One real example beats paragraphs of description. Name the stack with versions. Start minimal and grow the file from mistakes.

Not fetched. OpenHands, SWE-agent, Sweep, Devin playbooks and Cline or Aider task guidance were not read in this pass. Do not treat them as covered.

### 4. GitHub issue forms, sub-issues and issue types
Source: form schema (https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/syntax-for-githubs-form-schema).
- Element types are `markdown` (display only, not submitted), `textarea`, `input`, `dropdown`, `checkboxes` and `upload`. Each element takes an optional `id`, which must be unique and use only alphanumerics, `-` and `_`.
- Validations are `required`, plus `min_length` on text elements. `required` applies only in public repos. Each checkbox option can also be `required`.
- A dropdown needs distinct, non-empty options. `multiple` and `default` (an index) are available. Setting a default forbids a "None" option.
- `id` is the key for URL prefill. Quote `#` headers in YAML and use `|` for multi-line text.
- The docs give no limit on elements. The schema is labelled public preview.
- Sub-issues (https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/adding-sub-issues): up to 100 per parent and up to 8 nesting levels. Existing issues from other repos can be added. The page does not say whether new ones can be created cross-repo.
- Issue types (https://docs.github.com/en/issues/tracking-your-work-with-issues/configuring-issues/managing-issue-types-in-an-organization): up to 25 per org. The defaults are Task, Bug and Feature, and they are editable. The API availability is not documented there.
- Not fetched: the config.yml docs and the parsing details. From general knowledge (unverified in this pass), a submitted form body renders each field as `### <label>` followed by the value, and an empty optional field renders as `_No response_`. A bot should key off these headings and treat `_No response_` as empty. The label text is the contract, so renaming a label breaks the parser.

### 5. Large-project conventions
Source: Kubernetes KEP template (https://github.com/kubernetes/enhancements/blob/master/keps/NNNN-kep-template/README.md).
- Sections: Summary, Motivation with explicit Goals and Non-Goals, Proposal (user stories, risks), Test Plan, Graduation Criteria, Production Readiness, Drawbacks, Alternatives. A release signoff checklist gates milestones.
- Non-Goals and graduation criteria (exit criteria per stage) are first-class fields.

Source: Rust RFC template (https://raw.githubusercontent.com/rust-lang/rfcs/master/0000-template.md).
- Sections: Summary, Motivation, Guide-level and Reference-level explanation, Drawbacks, Rationale and alternatives, Prior art, Unresolved questions, Future possibilities.
- "Unresolved questions" is the human-readable twin of Spec Kit's clarification markers. "Future possibilities" gives scope creep somewhere to go.

Evidence on non-goals: a search found no study that directly tests non-goals or escalation conditions as a success factor. Their value is practitioner convention (KEP, RFC, Spec Kit), not measured. The nearest measured proxy is "scope of the task" (+16.4 points). A secondary blog post cited a May 2026 paper on acceptance-criteria coverage and verification evidence (unverified).

Source: "Interactive Agents to Overcome Ambiguity in Software Engineering" (https://arxiv.org/html/2502.13069v1).
- Underspecified issues degrade agents. Agents that ask clarifying questions do better, so a field that permits "ask rather than guess" is supported.

### 6. Game-server and emulator projects
Sources: TrinityCore `issue.yml` and AzerothCore `aa_game_issues.yml`, read through the GitHub API. MaNGOS and Rasa.NET were not checked. The mangoszero path returned 404.
- TrinityCore requires: Description, Expected behaviour, Steps to reproduce, Branch (dropdown), core revision hash, OS and Custom changes. It also has a separate `sql_fix.yml` form for database fixes.
- AzerothCore requires: Current behaviour, Expected behaviour, Steps to reproduce, revision hash and OS. Its optional fields are Source (evidence such as sniffs or references), Extra notes and Custom changes or modules. It splits forms by kind: game issues, crashes and so on.
- The shared pattern is to pin the exact build (commit hash), declare local modifications, and separate current from expected behaviour. Database or content fixes get their own form. A Source/evidence field is how they ground "expected" in retail behaviour. Cimmeria's analogue is client evidence or a doc citation.

## Consolidated field checklist (ranked by evidence of value)

1. Problem and expected behaviour, stated as current vs expected, in one or two paragraphs. This is the top item in every source (Copilot docs, AzerothCore, TrinityCore, the +10.7 edge-behaviours result).
2. Narrow scope: one change, one PR, plus a size note. This has the strongest measured effect (+16.4) and matches one-PR-per-session.
3. Acceptance criteria, as a testable checklist: observable outcomes, with tests required or not. This appears in Copilot guidance, Spec Kit and the KEP test plan.
4. How to verify: the exact command, test or lab step. Claude's best practices put this first.
5. Where to look: component, files, modules or greppable symbols, plus test pointers (+7.2, +6.4, +3.7). Make it a hint, not a mandate.
6. Self-contained context: inline the facts and doc links the agent needs. Copilot's agent sees only the repo, and self-containment scored +16.7.
7. Evidence and source: client RE, a doc path, a seed row or a packet capture. TrinityCore and AzerothCore ground bugs this way, and Cimmeria already says that a ticket is a claim and not evidence.
8. Non-goals: explicit exclusions (KEP and Spec Kit convention, unmeasured but cheap).
9. Open questions marked explicitly (`[NEEDS CLARIFICATION]` or "Unresolved questions"), with a rule that the agent stops and asks while any remain.
10. Escalation and boundary conditions: things needing a maintainer decision, such as new opcodes, wire crypto or client patches. This is the Always, Ask first, Never tiering from the AGENTS.md study.
11. Build or version pin for bugs: commit hash and whether local changes exist (TrinityCore and AzerothCore).
12. Hierarchy links: parent epic, blocked-by, and the milestone or campaign.
13. Suggested direction, kept short (+6.1). Optional.

## Pitfalls

- Long issue bodies and long comment threads correlate with lower merge rates. Keep templates short, and link to docs instead of pasting them.
- Do not make every field required. GitHub's `required` is enforced only in public repos, and a wall of mandatory fields invites filler. Use `min_length` sparingly.
- Parsing: the heading text is the contract. Renaming a label breaks any bot that keys on `### Label`. Keep a label-to-key map in one place, and handle `_No response_`.
- Checkbox acceptance criteria submitted through a form arrive as `- [ ]` or `- [x]` lines under the heading. Authors can edit them freely, so a bot should not assume the option text is unchanged.
- A `markdown` element is not submitted, so put no machine-needed content there.
- Ambiguity and broad scope, not misread descriptions, drive most failures. Reject or split oversized issues before coding. Duplicates and abandoned PRs were the top rejection causes, so run a duplicate check before assigning.
- "Reproduction steps" and "environment" correlated negatively with merge in the Copilot study. This is a confound, since those tasks are harder. Still, do not expect these fields to fix a bad task.
- Do not guess. If open questions remain, the agent should stop and ask, as in Spec Kit.
- Specs that prescribe HOW up front go stale or mislead. Keep WHAT in the issue and HOW in the plan.
- Sub-issue limits are 100 children and 8 levels, which is ample. The risk is a deep tree that no agent reads. Keep the hierarchy to epic, then task, and carry the parent link in the body as well.
- Issue types (Task, Bug, Feature, up to 25) are org-level. Confirm API access before a bot depends on them (not documented on the fetched page).

## Sources

- https://docs.github.com/en/copilot/tutorials/coding-agent/get-the-best-results
- https://docs.github.com/en/copilot/concepts/agents/coding-agent/about-coding-agent
- https://arxiv.org/html/2512.21426v1
- https://arxiv.org/html/2601.15195v1
- https://arxiv.org/html/2502.13069v1
- https://code.claude.com/docs/en/best-practices
- https://github.com/github/spec-kit/blob/main/spec-driven.md
- https://blog.github.com/ai-and-ml/github-copilot/how-to-write-a-great-agents-md-lessons-from-over-2500-repositories/
- https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/syntax-for-githubs-form-schema
- https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/adding-sub-issues
- https://docs.github.com/en/issues/tracking-your-work-with-issues/configuring-issues/managing-issue-types-in-an-organization
- https://github.com/kubernetes/enhancements/blob/master/keps/NNNN-kep-template/README.md
- https://raw.githubusercontent.com/rust-lang/rfcs/master/0000-template.md
- https://github.com/TrinityCore/TrinityCore/tree/master/.github/ISSUE_TEMPLATE
- https://github.com/azerothcore/azerothcore-wotlk/tree/master/.github/ISSUE_TEMPLATE
