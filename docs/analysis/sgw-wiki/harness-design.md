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
| D-W19 (refined after the [design review](design-review.md)) | Deploys by pull: the VM pulls a signed **release manifest** from GHCR and a deterministic updater applies it ([security-design.md § 3.4](security-design.md#34-the-public-infra-repo-t9)) | No agent holds a deploy credential (§7). The only signing identity on the wiki side is CI's on `main`, which signs release manifests and publishing approvals (§ 5.1); packet approvals are not signed: a maintainer's comment carrying the body's hash, from an account with Write or above ([repo-slimming.md § 4.3](repo-slimming.md#43-guarding-it)). |
| D-W9, owner clarification | The VM sits on a colo Hyper-V host | Colo practice applies: Key Vault `cimmeria-kv`, SigNoz telemetry, gateway firewall, pull-based deploys. |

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

Each agent is a file in the wiki repo's `.claude/agents/`, with a fixed tool set and model. "Live" means its output reaches the public wiki through the publisher or another scripted bot (§5); no model holds a wiki credential.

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
| `visual-qa` | none (a script; the design glance stays with the reviewer model) | Renders the draft on the review wiki across the 16-render viewport matrix, runs the inspections and workflow checks, and writes the report; a failure is a fix note ([visual-qa.md](visual-qa.md)) | Report and screenshots | no |
| `publisher` | none (a script) | The only holder of the agents' wiki credential. Publishes an approved artifact: it accepts a content hash a reviewer approved, a destination page and a `baserevid`, and refuses anything else (§5). Records the new revision ids | The live wiki (prose namespaces, `Agent:`, and reviewed marks in `Review:`; never `Record:`) | yes, scripted |

### Design (PR only, D-W14)

| Agent | Model | Job | Writes to | Live |
|---|---|---|---|---|
| `page-designer` | Sonnet | Infoboxes, navboxes, article-type templates, Lua modules, main-page layout, skin CSS and theme tokens; accessibility (contrast, alt text, mobile) | The repo, by PR | no |
| `design-reviewer` | Sonnet, read-only | Reviews template and CSS PRs: renders the changed templates on a test wiki, checks contrast and mobile width, checks that no page using the template breaks | Review report | no |
| `sync-bot` | none (a script) | At step 5 of a release, installs the template-and-module bundle named by the signed manifest; a page edited on-wiki since the last install makes step 6 (verify) fail, and the transaction rolls back and pages the owner | Template, Module and MediaWiki namespaces | yes, scripted |

### Data

| Agent | Model | Job | Writes to | Live |
|---|---|---|---|---|
| `import-bot` | none (a script) | At step 5 of a release, imports the data export named by the signed manifest (built from the seed), with provenance per block ([data-provenance-and-credits.md § 5](data-provenance-and-credits.md#5-what-this-means-for-wiki-pages)) | `Record:` and generated blocks | yes, scripted |
| `data-steward` | Haiku | Runs the import dry-run when the Cimmeria seed changes, summarises the diff, opens the PR; escalates schema changes to the architect | The repo, by PR | no |

### Care and feeding (the stack)

| Agent | Model | Job | Writes to | Live |
|---|---|---|---|---|
| `ops` | Haiku | git, gh, worktrees, PRs, and the allowlisted wiki scripts; refuses anything else | The repo | no |
| `infra-dev` | Sonnet | Compose files, the image, the inner Caddy, the VM baseline as code, CI workflows | The repo, by PR | no |
| `upgrade-steward` | Sonnet | MediaWiki point and LTS upgrades, extension bumps, Renovate PRs, security advisories; writes the upgrade notes and the checkpoint-then-verify steps | The repo, by PR | no |
| `security-reviewer` | Opus, read-only | Reviews every infra, auth, upload and permission change against [security-design.md](security-design.md) and the 14 launch gates; runs the quarterly config audit | Review report | no |
| `backup-warden` | Haiku | Checks backups ran, runs the scheduled restore drill on a scratch VM, reports the result | Report | no |

### Community and incidents

| Agent | Model | Job | Writes to | Live |
|---|---|---|---|---|
| `patrol-assistant` | Haiku triage, Sonnet escalation | Reads RecentChanges and the AbuseFilter log, sorts edits into "looks fine", "check" and "likely abuse", and posts a digest to the moderators' Discord channel. Reverts nothing (D-W17 applies by analogy; see §5) | Digest | no |
| `incident-watcher` | Sonnet | Reads SigNoz alerts and wiki logs, decides whether an incident is under way, writes the summary and the recommended switches, and pages the owner and moderators (D-W17) | Incident report | no |
| `docs-writer` | Sonnet | The repo's own docs, runbooks, and the wiki's Help and Project pages | The repo; Project namespace by PR | no |
| `memory-curator` | Sonnet | Turns agents' lesson proposals and talk-page advice into `Agent:<Name>/Lessons` and `/Advice` entries: dedup, citation check, public-safe check, pruning. The `publisher` script writes them after the private-information scan passes; ops then opens the pin PR ([agent-user-pages.md § 2](agent-user-pages.md#2-the-learning-loop)) | Draft files; the `Agent:` namespace through the publisher | no |

### Grave (retiring things)

Retirement is a skill, not an agent: `retire` covers decommissioning an extension, archiving a namespace, and taking the whole wiki down (final XML dump of our own text published under CC BY-SA 4.0; images we made ourselves, such as diagrams, under their own licences; game screenshots, icons and `Transcript:` pages, which are the rights holders' material, kept out of the public archive or exported separately with no licence grant, because a takedown process is not a right to republish; DNS removal, VM destruction, Key Vault secret removal). `ops` and `infra-dev` run it; the owner approves each step.

## 4. The content pipeline

```text
architect: page batch spec (article type, sources, data blocks)
  -> page-drafter (Haiku): draft 1, then draft 2 against the style checklist
  -> page-enricher (Sonnet): enrichment pass
  -> fact-checker + style-reviewer (Sonnet, read-only, in parallel)
       verdict fix -> a fresh page-drafter applies the notes (max 3 passes)
       verdict decision -> architect ruling
  -> visual-qa (script): 8 viewports x 2 colour modes, inspections (visual-qa.md)
  -> reviewers approve: the approval names the artifact's SHA-256, the page and its base revision
  -> publisher (script): publish exactly that content with baserevid; AbuseFilter tags it ai-agent
  -> human patrol: marks the live revision patrolled; the publisher mirrors that patrol into a reviewed mark
```

- **Models produce artifacts; a script publishes them.** No model holds a wiki credential. The publisher refuses content whose hash differs from the approved one, a destination the approval does not name, or a page whose current revision is not the approved base. *High (design intent).*
- **`baserevid` alone does not give that guarantee.** MediaWiki merges concurrent edits that touch different parts of a page and raises a conflict only when they overlap ("MediaWiki will automatically merge edits that touch unrelated parts of a page", Help:Edit conflict). A human edit landing between the publisher's check and its save could therefore produce a merged revision nobody approved. The requirement is: **publishing atomically rejects a changed base revision and never commits content different from the approved artifact.** The proposed mechanism is a small server-side guard, an `EditFilterMergedContent` hook ("Return false to abort the edit") that, for the publisher account only, aborts unless the page's latest revision is the approved base and the content about to be saved hashes to the approved hash. Neither the hook page nor API:Edit says whether the API path runs the hook on the post-merge text, so P0 proves it on the pinned version; if it doesn't, the guard becomes a narrow API module. P0 tests: a non-overlapping human edit between the check and the save (publication stops and goes back to review, with no merged agent revision); two publishers saving at once; two creations of the same new page (`createonly`); and a retry after a timeout (the publisher first looks for a revision with the approved hash, so a retry never publishes twice). *High (merge behaviour, Help:Edit conflict), low (the guard).*

- Pages are drafted in the worktree as wikitext files, so reviews have diffs and the review loop works exactly as in Cimmeria. Only the final publish touches the live wiki. *Low (design).*
- The enrichment pass is the only place prose gets "flair". The fact-checker runs after it on purpose, because enrichment is where unsupported claims creep in. *Low (design).*
- Why reviewers run before publishing even though D-W13 puts human review after: agent review is cheap and invisible to readers, and the Cimmeria numbers say a first Haiku draft almost never passes unaided (4.8%). *Medium (the number is from code packets, not prose).*
- Agents never write about something they cannot cite. "Uncited" is a fix note, not a style choice. *Low (design).*
- **The wiki is output, not input, for facts about the code.** The fact-checker and every Cimmeria agent check claims about the emulator against the repo, the seed export and the server's state, never against existing wiki pages, which may be stale. `Dev:` facts come only from generated blocks ([knowledge-management-review.md § 3.2](knowledge-management-review.md#32-a-public-mediawiki-for-reader-facing-knowledge-kept-but-delete-the-wiki-changes-the-dev-and-re-side)). The one exception is `RE:`, which the owner made the only home of RE findings (D-S7): those describe the fixed 2009 client, not our code, so agents may read them, but only through the MCP server at a recorded revision, and a claim that changes wire constants is still reconciled against the code and the binary first. *Low (design).*

## 5. Live wiki powers

All live writing goes through MediaWiki's own permission system and one deterministic publisher, so the limits hold even if an agent is fooled by text it reads. *Revised 2026-12-05 after the [design review](design-review.md): group rights are additive and carry no "own pages only" scope, and anything a client supplies (a tag, a banner) enforces nothing.*

| Control | How | Confidence |
|---|---|---|
| Own group `ai-agent`, not `bot` | Rights: `edit`, `createpage`. Rights are cumulative across groups, so leaving a right out of `ai-agent` removes nothing that `user`, `autoconfirmed` or automatic promotion grants. The rights below are therefore **revoked** with `$wgRevokePermissions['ai-agent']`, which "takes precedence over granting it with `$wgGroupPermissions`" in any of the user's groups, and P0 reads each agent account's effective rights from the API (`meta=userinfo&uiprop=rights`) after it is old enough to be autoconfirmed. **Revoked:** `move` (MediaWiki cannot limit it to one's own drafts), `delete`, `block`, `protect`, `editinterface`, `editsitecss`, `editsitejs`, `autopatrol`, `rollback`, `upload`, `applychangetags` (the tag is applied by the server, below). Removing `rollback` only removes the one-click button: restoring old text by an ordinary edit stays possible, so the patrol digest flags agent edits that restore an earlier revision's text | high (MediaWiki user rights) / low (the selection) |
| Bot passwords with narrow grants, held only by the publisher | Grants "basic", "edit existing pages", "create, edit and move pages" (core bundles creation with move; the revocation above still removes `move`), "high-volume editing" only. Stored in Key Vault; no model sees them | high (MediaWiki BotPasswords) |
| Without `autopatrol`, every agent edit shows as unpatrolled | Human patrol is the D-W13 review; the unpatrolled marker is the to-do list | high |
| Change tag `ai-agent` enforced server-side | An AbuseFilter rule with the "tag" action tags every edit by a member of `ai-agent`, whatever the client sends. Filterable in RecentChanges and history | medium (AbuseFilter's tag action; proven at P0) |
| Review bound to a revision | The reviewed mark ([information-architecture.md § 4](information-architecture.md#4-mediawiki-features-to-use)) records the page id, revision id, hash and reviewer, and shows only while that revision is current. The `{{AI-assisted}}` notice stays as a reader courtesy, but removing it proves nothing | low (design) |
| Prose namespaces only | Template, Module and MediaWiki pages change only through the `sync-bot` inside a signed release built from a merged PR (D-W14). AbuseFilter blocks `ai-agent` edits outside the content namespaces, `Agent:` and `Review:` as a second layer | medium (AbuseFilter can test the namespace and the user's groups) |
| Generated blocks are the import bot's alone | An AbuseFilter rule rejects edits inside generated blocks by anyone but the import bot | medium |
| No live moderation powers | The patrol assistant and the incident watcher have no account that can revert, block or flip a switch (D-W17). The owner's answer to the agent-limits question did not pick the rate cap or the kill switch; the group rights above already make an agent's worst case a labelled, revertible edit | low (design) |
| One-step stop | An admin **blocks** every scripted account in § 5.1 and **revokes their bot passwords and OAuth consumers**, and their Key Vault secrets and `feedback-bot`'s GitHub token are disabled. Removing the `ai-agent` group is not a stop, because the accounts keep the rights every signed-in user has. The runbook `kill-switch` does all three in one script and is drilled at P0 | high (core blocks and BotPasswords), low (the script) |
| Mass clean-up | Core rollback reverts one user's consecutive edits on one page, and Nuke deletes only pages a user created, within `$wgRCMaxAge`. A clean-up script lists every agent revision since a cut-off, reverts pages where the agent edit is still current, and reports pages where humans edited later instead of overwriting them | high (Help:Rollback, Extension:Nuke), low (the script) |

**Every reference community bans or restricts this.** English Wikipedia prohibits generating or rewriting article content with an LLM (WP:NEWLLM, adopted after a March 2026 RfC), and the Weird Gloop wikis (OSRS, RS) ban generative AI for article edits ([writing-and-design.md § 1.13](writing-and-design.md#113-ai-content-policies), high). An agent-written SGW wiki is therefore a deliberate departure, and it must own that openly:

- a public "How this wiki is written" page that says agents draft much of the content and humans patrol it;
- the `ai-agent` tag, added by AbuseFilter, on every agent edit, and the `{{AI-assisted}}` notice as a reader courtesy (D-W14);
- a cited source for every factual claim, with no invented citations; the fact-checker rejects an uncited claim;
- agent-written lore is never presented as official Stargate or SGW canon;
- "verified" status (the revision-bound reviewed mark) only after a human review.

The reasons those wikis give are the risks to design against: plausible but wrong text that costs reviewers more than it saves, fake references, and copyright. The fact-checker's job and the evidence-tier rule in the style guide exist for exactly that. *Low (design).*

### 5.1 Scripted accounts: who writes what

*Added 2026-12-05 after the second review ([design-review.md § 4](design-review.md#4-second-review-contracts)).* Each scripted account has its own group, because rights are cumulative within a group and a shared `bot` group would give each account the others' rights. Each writes only where this table says, enforced by namespace protection with its own right (`$wgNamespaceProtection`), the revocations above and AbuseFilter as a second layer. Every row is a P0 test: the account's effective rights read from the API, then an attempted write as every **other** account (and as an ordinary user) into that row's namespaces, which must fail.

| Account (group) | Writes | Operations | Runs where; invoked by | Accepts |
|---|---|---|---|---|
| `import-bot` (own group `import-bot`) | `Record:` (the only writer, `editrecord`) and the generated blocks in content pages | edit, create; `move`, `delete` and `upload` revoked | The updater on the wiki VM, as step 5 of a release (security-design § 3.4) | The data export named by the signed release manifest, checked by hash |
| `sync-bot` (own group `sync-bot`) | `Template:`, `Module:`, `MediaWiki:` (the interface rights) | edit, create | The updater on the wiki VM, step 5 | The template-and-module bundle named by the signed release manifest, checked by hash |
| `publisher` (`ai-agent`) | Content namespaces, `Agent:` (`editagentpages`, shared with admins), `Review:` (the only writer, `editreview`) | edit, create (with the merge guard in § 4); everything else revoked | Its own OS user and systemd unit on the wiki VM; it polls the wiki repo, nothing calls it | For content: a signed approval record (below) whose artifact it fetches itself, by hash, from the wiki repo's protected `main`. For reviewed marks: MediaWiki's own patrol log, read through the API; only a `patrol` entry by a member of `moderator` or `sysop` for the page's current revision produces a mark (proposed, see below) |
| `feedback-bot` (own group `feedback-bot`) | Only its own status line on accepted `Feedback:` pages; on GitHub, new issues labelled `intake:untrusted` | edit; on GitHub an issues-only token | Its own unit on the wiki VM | A moderator's acceptance of the report (gate 12) |

**Review records live outside `Record:`.** The reviewed mark is a JSON page in its own bot-only `Review:` namespace, read by a Lua module (`mw.loadJsonData`); `Review:` is not a Bucket write namespace. So the credential that marks pages reviewed cannot change game records, and the import bot cannot mark anything reviewed.

**The publisher's execution boundary.** A credential a model's shell can read is a model's credential. So no agent session runs on the wiki VM, where the publisher's and bots' secrets are delivered from `cimmeria-kv` into files readable only by each account's OS user. The publisher takes no input from a worktree, a PR branch or a chat. Its only input is an **approval record**: `{repository, commit, artifact SHA-256, destination page id or title, base revision, reviewer verdicts, policy version}`, produced by a CI job on the wiki repo's `main` after the artifact and its review verdicts merge, and signed with the same CI identity as release manifests (the one deploy trust anchor, [security-design.md § 3.4](security-design.md#34-the-public-infra-repo-t9)). The publisher verifies the signature against the pinned identity, fetches the artifact from that commit and checks its hash. **Reviewed marks are proposed to come from the patrol log**, because a human review happens on the wiki, not in git: MediaWiki authenticates the patroller and records the revision, so the publisher only mirrors an entry it can verify and never accepts a review claim from any other input. The alternatives were a patroller-signed record or a human-held account for `Review:`; the architect confirms the choice at P0, and it sets who holds `editreview`. Publishing from approval records makes publishing traceable to reviewed history; it does not make agent review into human review, which stays the patrol after publication (D-W13). *Low (design), proven at P0 with the prototype and again against A0's real publisher.*

### 5.2 Edit and token budgets, and the ai-agent write switch

*Added 2026-12-05 after the third review.* Each agent has a daily edit budget and a daily token budget. The numbers are P0's proposal and come from the P0 findings report, not from this page:

| Budget | Per agent, per day | Source |
|---|---|---|
| Edits | **TBD from P0** | P0 findings report |
| Tokens | **TBD from P0** | P0 findings report |

Until P0 reports, the budgets are not set and no agent runs with a live write budget.

**Global emergency write-disable, limited to `ai-agent`.** One switch blocks edits by members of `ai-agent` and by no other account. Human and bot writes stay open, and so do reads. It uses `$wgRevokePermissions['ai-agent']` as § 5 does, so it adds no second permission path. A full stop of the wiki stays `$wgReadOnly` (security-design.md § 9, the kill switch), and the one-step stop in § 5 still blocks the accounts themselves. P0 tests the switch: with it set, an edit by an `ai-agent` account is refused while a human edit made at the same moment is saved. *High (the mechanism in § 5), low (the switch's exact setting until P0).*

### 5.3 Release snapshot for offline development

Each release manifest publishes a versioned offline research snapshot, a tarball whose SHA-256 the signed manifest records ([security-design.md § 3.4](security-design.md#34-the-public-infra-repo-t9)). Development reads the snapshot for its release and never the live wiki, so an outage of the wiki does not stop server work. This is the wiki-side form of the local cache D-S7 allows ([repo-slimming.md § 2](repo-slimming.md#2-the-target-layout)). The snapshot is gate-adjacent: it is checked by the release build, not counted as one of the 14 launch gates ([launch-gate-evidence.md](launch-gate-evidence.md)). *Medium (the manifest exists in the plan), low (the snapshot's contents).*

## 6. Models and cost

| Work | Model | Why |
|---|---|---|
| Orchestrator | Sonnet | Cimmeria's lean-orchestration pilot: 75k average context against 355k for an Opus main session ([ai-sdlc.md § Guards](../../agents/ai-sdlc.md#guards-in-detail)) |
| Page drafts 1 and 2, ops, data steward, backup warden, patrol triage | Haiku | D-W18: the bulk of the output on the cheapest model |
| Publishing, imports, provenance labels, screenshots, report aggregation | No model (scripts) | Deterministic steps stay deterministic; models do synthesis and judgement only |
| Enrichment, reviewers, designer, infra, upgrades, incident watcher, docs | Sonnet | D-W18 and Cimmeria's pattern |
| Architect, security reviewer, rulings | Opus | Cimmeria's pattern: design and security only |

Cimmeria escalated 16.9% of Haiku packets (44 of 261) to a stronger model ([ai-sdlc.md § Agents](../../agents/ai-sdlc.md#agents-tools-and-models)). The wiki's escalation rule copies it: three failed Haiku sessions on a batch go to a Sonnet writer. Prose cost per page has not been measured, and the 4.8% and 16.9% figures come from code packets. The P0 proof benchmarks Haiku and Sonnet drafts on a handful of representative pages (an ability, an NPC, a lore article) for first-pass review success, factual errors and cost before D-W18's split is relied on. *Medium (copied numbers), low (prose transfer).*

## 7. Human decisions that stay human

| Decision | Who | Why it isn't an agent's |
|---|---|---|
| Merging a PR to `main` | Owner (or a maintainer he names) | With D-W19 the merge **is** the deploy |
| Blocks, deletions, protection, oversight, user rights | Moderators and owner | D-W17 and the group rights |
| Flipping the Moderation queue or read-only mode | Moderators and owner. The updater's deploy-mode flag is not this switch and never clears it | D-W17 |
| DMCA and legal replies | Owner (D-W12) | Legal role |
| MediaWiki LTS major upgrade go-live | Owner, after the upgrade steward's checkpoint plan | Upgrades are the riskiest change |
| DNS, gateway firewall, VM create or destroy | Owner | Outward-facing; Key Vault and gateway access |
| A new namespace, article type or extension | Owner, from an architect proposal | Shapes the wiki for years |
| A consequential historical claim: a change to what a dated page or record says happened | A human approver (a moderator or the owner), before the edit is saved, through the approval record's maintainer merge (§ 5.1) | A wrong history, once quoted, outlives any revert; the patrol reads after publication and cannot undo it |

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

- The `ai-agent` group's rights, the server-side tag on every agent edit, and the AbuseFilter namespace rule, on a test wiki.
- The publisher's refusals (wrong hash, wrong page, changed base), the merge guard under the four race tests in § 4, the effective rights of every account in § 5.1, and the kill-switch script.
- The sync bot's refusal to overwrite on-wiki edits.
- Haiku and Sonnet draft quality on real page batches, and the cost per page (the P0 benchmark).
- The release-manifest updater as one transaction ([security-design.md § 3.4](security-design.md#34-the-public-infra-repo-t9)): lock, quiesce, checkpoint, migrate, install, verify, resume, and recovery after a reboot mid-run, drilled at P0.
