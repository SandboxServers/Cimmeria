# SGW wiki: what GitHub Universe 2026 says about the plan

> **Type:** Explanation (a check of the plan against outside practice)
> **Audience:** The owner and whoever builds the wiki, the repo split or the issue-based campaigns
> **Last updated:** 2026-12-05

The owner asked: "Look up any of the GitHub Universe sessions from this year that were about knowledge management and how people are solving this issue and see if it helps or changes our opinion." The owner also shared the slides of one session, "Delete the Wiki: An MCP Platform That Closes Its Own Loop" (Equifax, Universe 2026). This page tests four plan choices against both.

Confidence tags: **high** means read on GitHub's own changelog, docs or blog; **medium** means a session abstract or a secondary source; **low** means our judgement.

## 1. Limits of the evidence

- Universe 2026 ran on 28 and 29 October 2026 in San Francisco. The session catalogue renders only with JavaScript, no recordings were reachable, and no attendee write-ups were found. Most session descriptions below are therefore **abstracts**, not what was said on stage. *High (that the limits exist).*
- Two sources say more than an abstract: the slides the owner shared, and GitHub's follow-up blog post on the agent-skills talk. *High.*
- The Equifax figures (provisioning time from 2.5 hours to 15 minutes, about 30% of chat questions already answered by existing docs) are the speakers' own claims about an internal platform. Nothing here verifies them. *Medium.*
- No 2026 session about wikis, Spec Kit or Copilot Spaces was found.

The slides and the research notes are summarised here, not copied. The PDF is the speakers' work and is not committed.

## 2. The sessions that matter

| Session | Speakers | What it says, in one line | Source quality |
|---|---|---|---|
| **Delete the Wiki: An MCP Platform That Closes Its Own Loop** | Hrushikesh Pokala, Sumanth Mothkuri (Equifax) | Hand-maintained runbooks go stale the moment the platform changes, and the reader who needs them most can least tell. Instead, agents query **typed live state** through MCP servers, and the docs (diagrams, audit trails, change records) come out **as a by-product of the work**. Their first steps: expose live inventory as JSON, point agents at the repos, commit the agents' rules to git | Slides (high for what they say; medium for their figures) |
| **How GitHub taught Copilot to remember and when to forget** | Cooper Nederhood, Alejandro Carderera (GitHub) | Accumulated context can make agents worse. GitHub's memory stores a citation with each fact and checks it against the current code before use | Abstract, plus GitHub's engineering post on the same system |
| **Treat your AI context as infrastructure** | Christopher Harrison (GitHub) | Instructions files, skills, custom agents and MCP servers are versioned team configuration | Abstract |
| **Build once, run on any agent** | Andrea Griffiths (GitHub), Shishir Tewari (Procore) | One versioned `SKILL.md` per skill, a CI check against drift, permissions stay with the host; "self-verification is not verification" | Follow-up blog post |
| **From writing code to managing agents** | Anjuan Simmons (GitHub) | Over 50 services: the issue is the unit of work; agents go issue → plan → draft pull request | Abstract |
| **Code is the easy part: building Home Assistant in the open** | Franck Nijhof (Open Home Foundation) | A large open-source project runs its roadmap and design work in Issues, Projects and Discussions | Abstract |
| **Open pull requests, don't merge them** | Nick Taylor (Pomerium) | Authorization for agents belongs in a proxy in front of the MCP server, not in the prompt | Abstract |

Announcements at and after the event that bear on the plan, all read on GitHub's changelog or docs (high):

- **Issue artifacts** (preview, 2026-10-28): versioned Markdown plans and research attached to an issue, managed with `gh issue artifact`. Their permission model is not stated.
- **Moderate role** (generally available 2026-11-12): can edit other people's issue bodies and comments **without code access**.
- **Issue statuses** (preview, 2026-11-23): native statuses that sync with Project boards.
- **Issue types and fields** on personal accounts (2026-11-11), 25 of each; sub-issues allow 100 per parent and eight levels.
- **Copilot Memory** (generally available) with **Dreaming** (preview): memories cite code, are checked before use, expire after 90 days by default, and changes to checked-in instructions and skills are proposed as pull requests.
- **MCP lockdown mode**: filters content from users without push access on public repositories; described by a GitHub docs site as best-effort, not an authorization boundary (medium).

## 3. Verdict on each plan choice

### 3.1 Campaigns, waves and packets on GitHub Issues: kept, with three changes

Two talks use the issue as the unit of planning, and GitHub keeps adding planning features to Issues. The choice stands. *Medium.*

The changes, now folded into [repo-slimming.md § 4](repo-slimming.md#4-campaigns-waves-and-packets-github-issues):

1. **An issue body is only as trusted as its last editor.** The Moderate role can edit a body without code access. The `author_association` check therefore also reads the body's edit history (GraphQL `userContentEdits`), and the dispatcher records a hash of the body when a packet starts. *High (role), low (the check).* **Superseded 2026-12-05** by the [design review](design-review.md): the last editor still doesn't prove the text was approved, so approval is now a content hash approved by a named maintainer, checked at dispatch and by the worker, and any edit voids it ([repo-slimming.md § 4.3](repo-slimming.md#43-guarding-it)).
2. **Use native issue statuses** instead of a custom status field, once they leave preview. *Medium.*
3. **Issue artifacts** fit long packet specs and worknotes, but stay unused until their permissions are documented and they leave preview. *Low.*

Lockdown mode is turned on in the GitHub MCP server configuration, but as a second layer, not the trust boundary. *Medium.*

### 3.2 A public MediaWiki for reader-facing knowledge: kept, but "Delete the Wiki" changes the `Dev:` and `RE:` side

The Equifax talk argues against a wiki **that describes a live system by hand**. Its three failures (the doc lags the system, you need expertise to find the right page, the information is in the wrong tool) are exactly what a hand-written "what works in the emulator" page would suffer. It does not argue against a reference wiki for readers: the game pages describe a fixed 2009 design and the archive, which do not drift, and their readers are players and fans, not engineers about to act.

So the opinion changes for the parts of the wiki that describe Cimmeria itself. *Low (judgement), resting on the slides.*

| Change | Where |
|---|---|
| **Live-state pages are generated, never hand-written.** `Dev:` system status, protocol mirrors, entity types and `Update:` pages are bot-owned blocks built from repo state (a status export, the dispatch tables, the `.def` files, release notes), each stamped with the commit it came from. Humans add explanation around them, never facts inside them | [information-architecture.md § 1 and § 2.8](information-architecture.md) |
| **Agents never treat the wiki as the truth about the code.** They query the repo, the seed export and the server's state through MCP. The wiki is what agents **write**, as the output of finished work, not what they read before acting | [harness-design.md](harness-design.md) |
| **Close-out writes the wiki page from the work.** At campaign close, the architect generates the `RE:` or `Dev:` page from the campaign issue, the merged PRs and the tests, in the talk's "docs as execution output" sense, instead of writing prose from memory afterwards | [repo-slimming.md § 4.2](repo-slimming.md) |
| **A `get_current_state` for Cimmeria.** The talk's first step (expose live inventory as JSON) maps to a status export: per game system, the handlers, tests and seed tables that exist, generated in CI. It feeds the `Dev:` status pages and answers agents' "what works?" questions without a wiki | New item in [repo-slimming.md § 5](repo-slimming.md) |

GitHub's own direction keeps agent knowledge inside GitHub objects (repo files, artifacts, Memory). That supports keeping every contract that tests or agents depend on in the repo, which the plan already does; the wiki gets an MCP server for agents that write it ([information-architecture.md § 3.4](information-architecture.md)). *Medium.*

### 3.3 Agent pages pinned in git: the trust model holds, the staleness model was weak

GitHub gates memory writes on write access and sends instruction changes through pull requests, the same idea as pinning `Agent:` revisions through a reviewed PR. *High (GitHub's design).*

But pinning stops tampering, not decay. GitHub's answer to stale memory, and the memory talk's premise that more context can hurt, lead to four changes in [agent-user-pages.md](agent-user-pages.md):

1. **Every lesson carries a checkable citation**: a repo path at a commit, a PR, an issue, or a wiki revision.
2. **Citations are re-checked when the page is loaded.** A lesson whose citation no longer resolves (the file is gone, the PR was reverted) is not loaded and goes to the curator's queue.
3. **Lessons expire after 90 days** unless re-confirmed (it was six months), matching GitHub's default.
4. **The curator's pin PR runs a secret and prompt-control scan**, as GitHub does on memory writes.

The size cap stays: a short, cited lesson list beats a long one. Copilot Memory is a second, unpinnable store; if anyone enables Copilot on the repos, it is turned off there (D-A5). *Low.*

### 3.4 Instructions, agents and skills stay in the repo: confirmed

Every relevant talk and announcement keeps instructions in the repository: AGENTS.md, CLAUDE.md, custom agents in `.github/agents/`, skills as versioned `SKILL.md` files. Cimmeria already does what the skills talk recommends: `.claude/skills/` is the source and CI runs `tools/agent-skills/sync.py --check` against drift. *High.*

One refinement for later: package the skills so they could also ship as a plugin, because some organisations now accept customisations only from plugins. *Low priority.*

## 4. Summary

| Plan choice | Before | After |
|---|---|---|
| Campaigns on Issues | Recommended | **Kept**; body trust checks edit history, native statuses, artifacts later |
| Public wiki | Game reference plus RE and dev progress | **Kept for game content and the archive. Narrowed for Cimmeria itself**: live-state pages generated from the repo, wiki written by agents as output, never read by them as truth |
| Agent pages | Pinned revisions | **Kept, plus** read-time citation checks, 90-day expiry, a scan on the pin PR |
| Instructions in the repo | Kept | **Confirmed** |

## Sources

Session descriptions: GitHub's schedule post (2026-08-13), "10 technical talks I'm excited about at GitHub Universe 2026" (2026-10-01), Cloudsmith's session list (2026-10-19), GitHub's "Building an agentic memory system for GitHub Copilot" (2026-01-15) and "Build once, run on any agent" (2026-11-12). Announcements: GitHub changelog entries dated 2025-12-10, 2026-10-28 (issue artifacts, Moderate role, Copilot Memory and Dreaming), 2026-11-11, 2026-11-16 and 2026-11-23; GitHub Docs on Copilot Memory and sub-issues. The Equifax slides were shared by the owner and are summarised, not reproduced. All read 2026-12-05.
