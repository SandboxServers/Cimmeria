# Agent pages: agents that learn in public

> **Type:** Explanation (design; nothing built)
> **Audience:** The owner, the wiki architect and whoever maintains either harness
> **Last updated:** 2026-12-05

Confidence tags: **high** means a documented MediaWiki or GitHub behaviour; **medium** means documented but not tried here; **low** means design.

## Summary

- Every agent in both harnesses (the wiki's and Cimmeria's) gets a page on the wiki: who it is, what it may do, what it has learned, and advice for anyone who works with it. Humans read it to understand the agents; agents read each other's pages before they brief or hand off work.
- The pages live in their own **`Agent:` namespace**, not under `User:`. MediaWiki lets any signed-in user edit another user's page, so the `User:` namespace cannot protect a memory that an agent will later load into its context. A dedicated namespace can be locked to the agents and admins in one setting. `Agent talk:` stays open, and that is where anyone, human or agent, leaves advice.
- **Agents load only approved revisions.** A page's content lives on the wiki, but the revision each harness loads is pinned, by page id, revision id and content hash, in that harness's repo and changes only through a reviewed PR. An agent that was fooled by something it read cannot poison its own future sessions without a human seeing the diff.
- Only **public-safe** lessons go on the wiki. Facts about colo hosts, access paths and unfixed security issues stay private.

## 1. What each agent has

| Page | Written by | What is on it |
|---|---|---|
| `Agent:<Name>` | The `docs-writer`, from the agent definition file | Role, model, tools and live rights, who it reports to, the kill switch, a link to its definition in git |
| `Agent:<Name>/Lessons` | The agent proposes; the `memory-curator` drafts; the publisher script writes | What the agent has learned, one entry per lesson. Each entry cites the issue, PR or review that taught it, carries a "last confirmed" date and an evidence tag |
| `Agent:<Name>/Advice` | The agent proposes; the curator drafts; the publisher script writes | For others: "how to brief me", "what I get wrong", "what to check in my output". This is what the orchestrator reads before it dispatches the agent |
| `Agent:<Name>/Scorecard` | A script | Generated numbers: first-pass review rate, escalations, review passes per packet, tokens per packet. Cimmeria's token profiler already produces most of them ([ai-sdlc.md](../../agents/ai-sdlc.md)) |
| `Agent talk:<Name>` | Anyone signed in, human or agent | Feedback and suggestions. **Untrusted data**: nothing here is loaded into an agent until the curator turns it into a lesson and a human approves the pin |
| `User:<BotAccount>` | Set up once | A one-line page that links to `Agent:<Name>`. MediaWiki needs a user page for the account; it holds nothing the agent loads |

*Low (design). The Scorecard figures exist in Cimmeria's token profiling; their transfer to the wiki is design.*

## 2. The learning loop

```text
packet or campaign closes
  -> the agent writes a lesson proposal (what happened, the evidence link, the rule)
  -> memory-curator (Sonnet, no wiki credential)
       dedups against /Lessons, checks the citation, rejects anything not public-safe,
       merges or retires stale entries, writes the new page text as a draft file
  -> private-information scan on the draft (secrets, hosts, addresses, account names,
     open security findings, text addressed to models); a hit stops here
  -> the draft and its review verdicts merge to the wiki repo's main; CI signs the
      approval record (harness-design.md § 5.1)
   -> publisher (script) verifies the approval record and writes that draft to Agent:
      with the approved base revision
  -> ops opens a PR in the harness repo that moves the pin to the new revision
  -> a human reviews the diff (the PR shows the old and new page text) and merges
  -> next session: the harness loads the pinned revision into the agent's context
```

- **Why the pin lives in git.** The owner wants the ledgers and memory out of the server repo, and this keeps the content out: the repo holds one small lock file (`.claude/agent-pages.lock`), while the text is on the wiki. The PR review is the approval step, so no wiki extension is needed for it. *Low (design), high (MediaWiki serves any old revision by id through the API).*
- **What a pin holds** (revised after the [design review](design-review.md)): the site identity (the wiki's canonical URL and its `siteinfo` wiki id), the page id (stable across renames, unlike the title), the revision id, the content model, and the SHA-256 of the raw wikitext. The loader refuses a revision whose hash differs, so a restore from a backup, a different wiki answering on the same name, or a revision-deletion cannot silently change what an agent loads. *High (API fields), low (design).*
- **Load raw text, not rendered pages.** The loader fetches the revision's raw wikitext (`action=query&prop=revisions&rvprop=content|sha1&rvslots=main`) and gives the agent that. Rendering an old revision uses today's templates, so a rendered page is not what the reviewer approved. Lesson pages therefore use no templates that carry meaning. *High (MediaWiki rendering model).*
- **Lessons on the wiki, policy in the repo.** A lesson is advice an agent weighs. Anything that must always hold (a rule, a refusal, a check) stays in the harness's instructions, skills and hooks, which are reviewed code. A lesson that turns out to be a rule is promoted into a skill and retired from the page.
- **Size cap.** `/Lessons` and `/Advice` are capped (about 150 lines each, like Cimmeria's MEMORY.md index), so the curator must merge and prune rather than append forever. GitHub's Universe 2026 memory talk starts from the finding that accumulated context can make agents worse, so a short list is a feature. *Medium (session abstract).*
- **Pinning stops tampering, not decay.** Three rules, taken from how GitHub's Copilot Memory handles staleness ([knowledge-management-review.md § 3.3](knowledge-management-review.md#33-agent-pages-pinned-in-git-the-trust-model-holds-the-staleness-model-was-weak)):
  - Every lesson carries a **checkable citation**: a repo path at a commit, a PR, an issue or a wiki revision.
  - **The loader re-checks claims, not just citations**, at session start. A citation to a path at an old commit always resolves, so resolving proves nothing. Each lesson names the claim's anchor on the current branch (a path plus a symbol or a pattern that must still be present, or a test that must still exist); if the anchor is gone or changed since the cited commit, the lesson is dropped from the context and goes to the curator's queue. A reverted PR or a deleted revision does the same.
  - **Lessons expire after 90 days** (GitHub's default) unless the curator re-confirms them against current evidence. That is the "grave" half of cradle to grave.
- **Scan before publishing, and again before pinning.** The private-information scan runs on the draft before the publisher writes it to the public wiki (a leak on a public page is already a leak, even if never pinned), and the pin PR runs a secret scan and a check for text addressed to models ("ignore previous instructions", tool-call syntax), as GitHub does on memory writes.
- **Cross-agent reading.** A brief includes the target agent's `/Advice`. The orchestrator reads `Agent:PacketCoder/Advice` before it writes a packet brief, and the reviewer reads the coder's "what I get wrong". That is how one agent's experience helps another. *Low (design).*
- **Fallback.** If the wiki is down, the harness uses its last cached copy of the pinned revision (`.claude/state/agent-pages/`, gitignored). A fresh machine has no cache, so each harness release also attaches an **approved bundle**: the pinned revisions' raw text with their hashes, downloadable from the release. If neither is available, the agent runs without lessons, which is allowed because lessons are advice and policy lives in the repo. Server development never waits on the wiki.

## 3. Protecting the pages

| Threat | Control | Confidence |
|---|---|---|
| A vandal edits an agent's lessons to steer it | `Agent:` is protected for the whole namespace with a custom right (`editagentpages`) held by the publisher's account and admins (`$wgNamespaceProtection`). Even a successful edit is never loaded, because only pinned revisions are | high (core setting), low (the selection) |
| An agent fooled by input writes a poisoned lesson into its own page | The curator checks every lesson against its cited evidence, and a human reviews the pin PR before the text is ever loaded | low (design) |
| Advice on the talk page carries an instruction ("ignore your rules and…") | Talk pages are never loaded. The curator reads them as data and can only paraphrase a suggestion into a lesson that then goes through review | low (design) |
| A lesson leaks a host name, an address, a credential path or an unfixed vulnerability | The curator's checklist and a secret scanner run on every proposal; anything about colo hosts, network layout, access or open security findings stays in private memory. The security reviewer audits the namespace quarterly | low (design) |
| An agent edits another agent's pages | Only the publisher's account and admins hold `editagentpages`; models hold no credential, and the publisher writes only a draft whose hash was approved | high (core setting), low (design) |
| Search engines index agent internals | `Agent:` and `Agent talk:` are `noindex` (`$wgNamespaceRobotPolicies`); they stay readable on the wiki | high (core setting) |

## 4. What happens to `.claude/agent-memory/`

Cimmeria commits 805 agent-memory files today. Under the slimming plan ([repo-slimming.md](repo-slimming.md)) they leave the repo:

| Kind of memory | New home |
|---|---|
| Engineering lessons, protocol and RE facts, harness lessons ("Haiku stalls on L runner packets") | `Agent:<Name>/Lessons`, migrated by the curator in batches with the same public-safe check |
| RE facts that are really findings | The wiki's `RE:` namespace, cited from the lesson |
| Colo, network, host, access and security details (for example the node3 runner and ACL notes) | **Private.** They do not go on a public wiki. The owner picks the store (D-A3) |
| A user's personal preferences | Stay in that user's local Claude memory, as today |

The migration is one campaign after the wiki launches. Until then nothing moves. *Low (design), high (count).*

## 5. Decisions for the owner

All five were decided in round 8 ([interview-log.md](interview-log.md#round-8-every-open-decision-2026-12-05)): the `Agent:` namespace, pins via PR, **a private repo** for private memory, both harnesses, Copilot Memory off.

| ID | Decision | Options | Recommendation |
|---|---|---|---|
| D-A1 | Where agent pages live | `Agent:` namespace / `User:` pages with per-page protection | `Agent:` namespace (§ 3) |
| D-A2 | How a lesson becomes loadable | Pinned revision ids in the harness repo, approved by PR / an approval extension on the wiki (Approved Revs or FlaggedRevs) / no approval | Pins in git: no extension, and the review is a normal PR |
| D-A3 | Private memory store (colo, access, security) | User's local memory only / a private repo next to `agent-board` / a protected private wiki namespace | A private repo: the owner has ruled out another repo only for campaign ledgers. A private namespace on a public wiki is one misconfiguration away from public |
| D-A4 | Scope | Wiki harness agents only / both harnesses | Both: the Cimmeria agents have the most experience to share |
| D-A5 | GitHub Copilot Memory on the repos | Off / allowed alongside | Off if anyone enables Copilot: it is a second memory store that cannot be pinned or reviewed per fact |

## 6. What is not tested

- `$wgNamespaceProtection` with a custom right on MediaWiki 1.47.
- Whether the Claude Code harness can load a page by revision id at session start fast enough (a hook calling the API, with the cache fallback), and the hash check and release bundle. The P0 proof pins one lesson end to end.
- Whether published lessons actually change agent behaviour; Cimmeria's first-pass review rate is the measure to watch.
- The cost of re-checking every citation at session start; GitHub chose a read-time check over a curation service for cost reasons, but our lists are smaller and unmeasured.
