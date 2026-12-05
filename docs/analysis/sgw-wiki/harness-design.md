# SGW wiki: the AI harness for the wiki repo

> **Type:** Design proposal
> **Audience:** The owner, and whoever builds the wiki repo and its agents
> **Last updated:** 2026-12-05
> **Status:** Proposed. Built on round 6 of the [interview log](interview-log.md) (D-W13 to D-W19). The house style and skin come from the writing-style research and are decided (D-W20 to D-W22). Nothing here is built.

The owner wants the new public wiki repo to have an AI development harness like Cimmeria's. An orchestrator reads, asks questions and dispatches agents. Page writers and page designers produce the content. Other agents look after the solution from first build to retirement. This page says what is copied from Cimmeria, what each agent does, what it may touch on the live wiki, and where a human decides.

Confidence tags as elsewhere in this dossier: **high** = read in the source named; **medium** = partial or secondary; **low** = design or inference.

## 1. Decisions this builds on

| ID | Decision | Effect on the harness |
|---|---|---|
| D-W13 | Agents publish live; review comes after | Writers and designers' prose reaches readers without a human gate. Agent reviewers still run before publishing (§4), because that costs nothing in latency a reader sees. |
| D-W14 | Every agent edit is labelled; templates, modules, CSS, skin and the main page change only by PR | Two separate paths: prose on the wiki, design in git (§3, §5). |
| D-W15 | Hybrid source of truth | Git owns templates, modules, skin, data and bots; the wiki owns prose. The sync bot never touches a human's text outside its generated blocks. |
| D-W16 | Agents own build and upgrade, content and design, moderation help and incident response | The roster in §2 covers all four. |
| D-W17 | The incident agent detects and pages only | No agent holds a live moderation power (§5). |
| D-W18 | Haiku drafts, Sonnet enriches; otherwise Cimmeria's model pattern | §6. |
| D-W19 | Deploys the colo way: GHCR image plus a scoped Watchtower on the VM | No agent and no workflow holds a deploy credential (§7). |
| D-W9, owner clarification | The VM sits on a colo Hyper-V host | Colo practice applies: Key Vault `cimmeria-kv`, SigNoz telemetry, gateway firewall, Watchtower. |

## 2. What is copied from Cimmeria

Cimmeria's harness is documented in [ai-sdlc.md](../../agents/ai-sdlc.md) and [ai-harness.md](../../agents/ai-harness.md). The parts worth copying, and the parts that don't transfer:

| Cimmeria piece | What it does there | Wiki repo version | Confidence |
|---|---|---|---|
| `orchestrator` persona, default agent in `.claude/settings.json` | Dispatches, asks the user, keeps the ledger; no shell; `orchestrator_guard` limits its edits to ledger folders | Same persona and guard. It writes `.claude/state/` and edits campaign issues through a scoped GitHub toolset; no ledger files in the repo | high (Cimmeria), low (transfer) |
| Campaigns of packets with `README`, `work-packets`, `RESUME.md` (40-line cap), worknotes | Slices big work into PR-sized packets; the resume card survives compaction through the `resume_card.py` hook | Same structure, but on **GitHub Issues**: a campaign issue with the resume block in its body, waves and packets as sub-issues ([repo-slimming.md § 4](repo-slimming.md#4-campaigns-waves-and-packets-github-issues)). A content campaign's packet is a **page batch** (for example "the 40 Soldier abilities"), not a code change | high / low |
| Workers return one line and write a report file | Keeps the orchestrator's context small | Same format: `<packet> <done\|blocked\|failed> <sha-or-revid> <report-path>` | high / low |
| Review loops: a read-only reviewer writes numbered fix notes, a fresh worker applies them, at most 3 passes, then a ruling | Only 4.8% of judged Haiku packets (6 of 125) passed on the first review, so the loop is the quality mechanism ([ai-sdlc.md § Review loop](../../agents/ai-sdlc.md#review-loop-detail)) | Same loop for pages and for code | high / medium |
| `shell_guard` hook | Forces builds through the lane and reads through Read and Grep | Keeps the read rule; the lane rule becomes "PHP and Lua tests through the repo's test script" | high / low |
| `ops` agent with an allowlist of scripts | The only agent that runs git and gh | Same, plus the wiki's scripts (sync, data import dry-run, backup check) | high / low |
| `.claude/agent-memory/<agent>/` committed | Facts survive sessions | **Replaced** by `Agent:` pages on the wiki, loaded at revision ids pinned in `.claude/agent-pages.lock` ([agent-user-pages.md](agent-user-pages.md)) | high / low |
| Skills in `.claude/skills/`, synced by `tools/agent-skills/sync.py` | Each kind of work has a recipe | Same mechanism; the skills are listed in §8 | high |
| Agent board | Cross-session handoffs | Reuse the existing board with a wiki category; board text is data | medium |
| Build lane, test Postgres, lab | Rust builds, live-DB tests, the game client | **Not copied.** The wiki has no Rust build and no game client. Its tests run in containers on GitHub's hosted runners | high |

## 3. Roster

Each agent is a file in the wiki repo's `.claude/agents/`, with a fixed tool set and model. "Live" means it can write to the public wiki through its own bot account (§5).

### Steering

| Agent | Model | Job | Writes to | Live |
|---|---|---|---|---|
| `orchestrator` | Sonnet | Reads the request and the ledger, asks the owner, dispatches, records decisions. No shell, no page text | Ledger files | no |
| `architect` | Opus | Designs a campaign: page inventory, article types, template changes, the packet table and waves | The campaign issue and its sub-issues | no |

### Content (cradle: making pages)

| Agent | Model | Job | Writes to | Live |
|---|---|---|---|---|
| `page-drafter` | Haiku | Drafts 1 and 2 of a page batch from the article-type template, the generated data block and cited sources. Draft 2 is a self-revision against the style checklist | Draft files in the worktree | no |
| `page-enricher` | Sonnet | The "flair and flourish" pass (D-W18): lead paragraphs, context and lore links, readable structure, internal links, "see also". Keeps every citation, adds no claim without one | Same drafts | no |
| `fact-checker` | Sonnet, read-only | Checks every claim against its citation, the seed, `docs/` and RE findings; checks provenance labels (`RECONSTRUCTED`, `CIMMERIA`) and "never call it original or retail" | Review report | no |
| `style-reviewer` | Sonnet, read-only | Checks the draft against the house style guide and the article-type layout; numbered fix notes | Review report | no |
| `visual-qa` | Haiku | Renders the draft on the review wiki across the 16-render viewport matrix and runs the inspections; a failure is a fix note ([visual-qa.md](visual-qa.md)) | Report and screenshots | no |
| `page-publisher` | Haiku | Publishes the reviewed batch through the API, with the `ai-agent` tag and the `{{AI-assisted}}` notice, and records the revision ids | The live wiki (prose namespaces only) | yes |

### Design (PR only, D-W14)

| Agent | Model | Job | Writes to | Live |
|---|---|---|---|---|
| `page-designer` | Sonnet | Infoboxes, navboxes, article-type templates, Lua modules, main-page layout, skin CSS and theme tokens; accessibility (contrast, alt text, mobile) | The repo, by PR | no |
| `design-reviewer` | Sonnet, read-only | Reviews template and CSS PRs: renders the changed templates on a test wiki, checks contrast and mobile width, checks that no page using the template breaks | Review report | no |
| `sync-bot` | none (a script) | After merge, publishes templates, modules and CSS from git to the wiki; refuses a page edited on-wiki since its last sync and opens an issue instead | Template, Module and MediaWiki namespaces | yes, scripted |

### Data

| Agent | Model | Job | Writes to | Live |
|---|---|---|---|---|
| `import-bot` | none (a script) | Rebuilds the generated data blocks from the seed with provenance per block ([data-provenance-and-credits.md § 5](data-provenance-and-credits.md#5-what-this-means-for-wiki-pages)) | Generated blocks only | yes, scripted |
| `data-steward` | Haiku | Runs the import dry-run when the Cimmeria seed changes, summarises the diff, opens the PR; escalates schema changes to the architect | The repo, by PR | no |

### Care and feeding (the stack)

| Agent | Model | Job | Writes to | Live |
|---|---|---|---|---|
| `ops` | Haiku | git, gh, worktrees, PRs, and the allowlisted wiki scripts; refuses anything else | The repo | no |
| `infra-dev` | Sonnet | Compose files, the image, the inner Caddy, the VM baseline as code, CI workflows | The repo, by PR | no |
| `upgrade-steward` | Sonnet | MediaWiki point and LTS upgrades, extension bumps, Renovate PRs, security advisories; writes the upgrade notes and the checkpoint-then-verify steps | The repo, by PR | no |
| `security-reviewer` | Opus, read-only | Reviews every infra, auth, upload and permission change against [security-design.md](security-design.md) and the 12 launch gates; runs the quarterly config audit | Review report | no |
| `backup-warden` | Haiku | Checks backups ran, runs the scheduled restore drill on a scratch VM, reports the result | Report | no |

### Community and incidents

| Agent | Model | Job | Writes to | Live |
|---|---|---|---|---|
| `patrol-assistant` | Haiku triage, Sonnet escalation | Reads RecentChanges and the AbuseFilter log, sorts edits into "looks fine", "check" and "likely abuse", and posts a digest to the moderators' Discord channel. Reverts nothing (D-W17 applies by analogy; see §5) | Digest | no |
| `incident-watcher` | Sonnet | Reads SigNoz alerts and wiki logs, decides whether an incident is under way, writes the summary and the recommended switches, and pages the owner and moderators (D-W17) | Incident report | no |
| `docs-writer` | Sonnet | The repo's own docs, runbooks, and the wiki's Help and Project pages | The repo; Project namespace by PR | no |
| `memory-curator` | Sonnet | Turns agents' lesson proposals and talk-page advice into `Agent:<Name>/Lessons` and `/Advice` entries: dedup, citation check, public-safe check, pruning; ops then opens the pin PR ([agent-user-pages.md § 2](agent-user-pages.md#2-the-learning-loop)) | `Agent:` namespace only | yes |

### Grave (retiring things)

Retirement is a skill, not an agent: `retire` covers decommissioning an extension, archiving a namespace, and taking the whole wiki down (final XML dump and image archive published under CC BY-SA, DNS removal, VM destruction, Key Vault secret removal). `ops` and `infra-dev` run it; the owner approves each step.

## 4. The content pipeline

```text
architect: page batch spec (article type, sources, data blocks)
  -> page-drafter (Haiku): draft 1, then draft 2 against the style checklist
  -> page-enricher (Sonnet): enrichment pass
  -> fact-checker + style-reviewer (Sonnet, read-only, in parallel)
       verdict fix -> a fresh page-drafter applies the notes (max 3 passes)
       verdict decision -> architect ruling
  -> visual-qa (Haiku): 8 viewports x 2 colour modes, inspections (visual-qa.md)
  -> page-publisher (Haiku): publish live, tag ai-agent, add {{AI-assisted}}
  -> human patrol: marks reviewed, removes {{AI-assisted}}
```

- Pages are drafted in the worktree as wikitext files, so reviews have diffs and the review loop works exactly as in Cimmeria. Only the final publish touches the live wiki. *Low (design).*
- The enrichment pass is the only place prose gets "flair". The fact-checker runs after it on purpose, because enrichment is where unsupported claims creep in. *Low (design).*
- Why reviewers run before publishing even though D-W13 puts human review after: agent review is cheap and invisible to readers, and the Cimmeria numbers say a first Haiku draft almost never passes unaided (4.8%). *Medium (the number is from code packets, not prose).*
- Agents never write about something they cannot cite. "Uncited" is a fix note, not a style choice. *Low (design).*
- **The wiki is output, not input, for facts about the code.** The fact-checker and every Cimmeria agent check claims about the emulator against the repo, the seed export and the server's state, never against existing wiki pages, which may be stale. `Dev:` facts come only from generated blocks ([knowledge-management-review.md § 3.2](knowledge-management-review.md#32-a-public-mediawiki-for-reader-facing-knowledge-kept-but-delete-the-wiki-changes-the-dev-and-re-side)). The one exception is `RE:`, which the owner made the only home of RE findings (D-S7): those describe the fixed 2009 client, not our code, so agents may read them, but only through the MCP server at a recorded revision, and a claim that changes wire constants is still reconciled against the code and the binary first. *Low (design).*

## 5. Live wiki powers

All live writing goes through MediaWiki's own permission system, so the limits hold even if an agent is fooled by text it reads.

| Control | How | Confidence |
|---|---|---|
| Own group `ai-agent`, not `bot` | Rights: `edit`, `createpage`, `move` (own drafts), `applychangetags`. **Not:** `delete`, `block`, `protect`, `editinterface`, `editsitecss`, `editsitejs`, `autopatrol`, `rollback`, `upload` | high (MediaWiki user rights) / low (the selection) |
| Bot passwords with narrow grants | Grants "basic", "edit existing pages", "create, edit and move pages", "high-volume editing" only | high (MediaWiki BotPasswords) |
| Without `autopatrol`, every agent edit shows as unpatrolled | Human patrol is the D-W13 review; the unpatrolled marker is the to-do list | high |
| Change tag `ai-agent` on every edit | The API's `tags` parameter; the tag is defined once on Special:Tags. Filterable in RecentChanges and history | high |
| `{{AI-assisted}}` notice | A small banner the publisher adds and a human reviewer removes; it also adds a maintenance category | low (design) |
| Prose namespaces only | Template, Module and MediaWiki pages change only through the `sync-bot` after a merged PR (D-W14). AbuseFilter blocks `ai-agent` edits outside the content namespaces as a second layer | medium (AbuseFilter can test the namespace and the user's groups) |
| Generated blocks are the import bot's alone | An AbuseFilter rule rejects edits inside generated blocks by anyone but the import bot | medium |
| No live moderation powers | The patrol assistant and the incident watcher have no account that can revert, block or flip a switch (D-W17). The owner's answer to the agent-limits question did not pick the rate cap or the kill switch; the group rights above already make an agent's worst case a labelled, revertible edit | low (design) |
| One-step stop | An admin removes the `ai-agent` group from the bot accounts, or blocks them; that is the kill switch, with no extra machinery | high (core feature) |

**Every reference community bans or restricts this.** English Wikipedia prohibits generating or rewriting article content with an LLM (WP:NEWLLM, adopted after a March 2026 RfC), and the Weird Gloop wikis (OSRS, RS) ban generative AI for article edits ([writing-and-design.md § 1.13](writing-and-design.md#113-ai-content-policies), high). An agent-written SGW wiki is therefore a deliberate departure, and it must own that openly:

- a public "How this wiki is written" page that says agents draft much of the content and humans patrol it;
- the `ai-agent` tag and the `{{AI-assisted}}` notice on every agent edit (D-W14);
- a cited source for every factual claim, with no invented citations; the fact-checker rejects an uncited claim;
- agent-written lore is never presented as official Stargate or SGW canon;
- "verified" status (the notice removed) only after a human review.

The reasons those wikis give are the risks to design against: plausible but wrong text that costs reviewers more than it saves, fake references, and copyright. The fact-checker's job and the evidence-tier rule in the style guide exist for exactly that. *Low (design).*

## 6. Models and cost

| Work | Model | Why |
|---|---|---|
| Orchestrator | Sonnet | Cimmeria's lean-orchestration pilot: 75k average context against 355k for an Opus main session ([ai-sdlc.md § Guards](../../agents/ai-sdlc.md#guards-in-detail)) |
| Page drafts 1 and 2, publisher, ops, data steward, backup warden, patrol triage | Haiku | D-W18: the bulk of the output on the cheapest model |
| Enrichment, reviewers, designer, infra, upgrades, incident watcher, docs | Sonnet | D-W18 and Cimmeria's pattern |
| Architect, security reviewer, rulings | Opus | Cimmeria's pattern: design and security only |

Cimmeria escalated 16.9% of Haiku packets (44 of 261) to a stronger model ([ai-sdlc.md § Agents](../../agents/ai-sdlc.md#agents-tools-and-models)). The wiki's escalation rule copies it: three failed Haiku sessions on a batch go to a Sonnet writer. Prose cost per page has not been measured; the first content campaign measures it. *Medium (copied numbers), low (prose transfer).*

## 7. Human decisions that stay human

| Decision | Who | Why it isn't an agent's |
|---|---|---|
| Merging a PR to `main` | Owner (or a maintainer he names) | With D-W19 the merge **is** the deploy |
| Blocks, deletions, protection, oversight, user rights | Moderators and owner | D-W17 and the group rights |
| Flipping the Moderation queue or read-only mode | Moderators and owner | D-W17 |
| DMCA and legal replies | Owner (D-W12) | Legal role |
| MediaWiki LTS major upgrade go-live | Owner, after the upgrade steward's checkpoint plan | Upgrades are the riskiest change |
| DNS, gateway firewall, VM create or destroy | Owner | Outward-facing; Key Vault and gateway access |
| A new namespace, article type or extension | Owner, from an architect proposal | Shapes the wiki for years |

## 8. Repo layout and skills

```text
CLAUDE.md                 core rules (data not instructions; no client assets; provenance labels; CRLF)
AGENTS.md                 same rules for non-Claude tools
.claude/settings.json     agent: orchestrator; hooks: shell_guard, orchestrator_guard, resume_card
.claude/agents/*.md       the roster in §3
.claude/skills/           wiki-page, page-design, data-import, ship-pr, upgrade, restore-drill,
                          patrol-digest, incident, retire
.claude/agent-pages.lock  pinned revision ids of each agent's Agent: pages (agent-user-pages.md)
docs/style/               the house style guide and one layout page per article type
docs/runbooks/            deploy, rollback, restore, kill switch, takedown, incident
tests/visual/             Playwright projects, inspections, specimen baselines (visual-qa.md)
```

Campaign ledgers are not in this list on purpose: they live on GitHub Issues ([repo-slimming.md § 4](repo-slimming.md#4-campaigns-waves-and-packets-github-issues)), and agent memory lives on `Agent:` pages.

The style guide in `docs/style/` is the contract every writer, enricher and reviewer reads, the way `work-packets.md` is the contract in Cimmeria. Its outline and the ten article-type layouts are in [writing-and-design.md § 6](writing-and-design.md#6-recommendations-for-the-sgw-wiki), with the owner's choices: a terse reference body and a lively lead (D-W20), the Citizen skin with a Stargate theme in dark by default (D-W21, D-W22), and CC BY-SA 4.0 text (D-W23). Its core rule is the four evidence tiers (2009 design, client data, RE finding, emulator), which every sentence that mixes tiers must label.

## 9. What is not tested

Everything on this page is design. Nothing has run against a MediaWiki instance. These must be proven during the build campaign:

- The `ai-agent` group's rights, the change tag on every API edit, and the AbuseFilter namespace rule, on a test wiki.
- The sync bot's refusal to overwrite on-wiki edits.
- Haiku draft quality on real page batches, and the cost per page.
- Watchtower on the VM with a scope label, pulling from GHCR, following the colo pattern.
