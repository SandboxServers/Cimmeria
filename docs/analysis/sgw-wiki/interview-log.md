# SGW wiki: owner interview log

> **Type:** Reference (decision record)
> **Audience:** The owner and whoever designs or builds the wiki
> **Last updated:** 2026-12-05

Each round is an AskUserQuestion interview with the owner. The answers are recorded verbatim (the option the owner picked), followed by what they change in the plan. Decision IDs (D-W*n*) are cited from the plan.

## Round 1: scope, before any research (2026-12-05)

Context given with the questions: Azure DNS holds a zone for `cimmeria.app` and none for `cimmeri.app`. There is no prior wiki draft in `docs/` or `.claude/`. On the colo host, ports 80/443 already belong to the agent board's host-network Caddy, whose deploy code lives in the private `agent-board` repo.

| ID | Question | Owner's answer | Consequence |
|---|---|---|---|
| D-W1 | Hostname: `cimmeri.app` (as typed in the brief) or the zone we own? | **wiki.cimmeria.app** (the brief's spelling was a typo) | The record goes in the `cimmeria.app` zone (resource group `cimmeria`), next to `board` and `play`. No new domain. |
| D-W2 | One wiki for game content and RE/dev, or split? | **One wiki, namespaces** | The main namespace holds game content; RE and dev progress get their own namespaces with their own editing rules. One account system. |
| D-W3 | Who can edit at launch? | **Discord/GitHub login only** | No local passwords. Sign-in only through Discord or GitHub OAuth. Anyone who signs in may edit, under the anti-abuse controls. The OAuth extension choice becomes a key technical decision, and email confirmation is no longer the gate. |
| D-W4 | Where does the deploy and infra code live? | **New public repo** | Skins, templates, compose files, Caddy config and bots go in a new public repository. Not the private `agent-board` pattern. Secrets stay in Key Vault `cimmeria-kv`, never in the repo. This needs a plan for the shared edge proxy, which the private board repo owns today. |

## Round 2: audience, uploads, assets, stack (2026-12-05)

| ID | Question | Owner's answer | Consequence |
|---|---|---|---|
| D-W5 | Who is the wiki for at launch? (multi-select) | **All four:** players on our server; an archive of the original SGW; contributors and RE folk; Stargate fans in general | Every page has to say clearly whether it describes Cimmeria's behaviour, the original 2009 design, or RE evidence (provenance labels; see the plan). SEO and a public face matter, so the main page and game pages are written for readers who are not developers. |
| D-W6 | Upload model? | **Trusted roles + queue** | Uploads are limited to autoconfirmed/trusted users. Images only (PNG/JPEG/WebP), re-encoded with EXIF stripped and size caps. A new uploader's files wait in a review queue before they show. |
| D-W7 | How far may game assets go? | **Screenshots + icons** | In-game screenshots and small item/ability icons are allowed under a fan-wiki fair-use policy with a takedown process. No bulk-extracted textures, models, audio or client files. This matches the standing rule never to rehost the client. |
| D-W8 | Tech stack lean? | **MediaWiki like GW wiki** | MediaWiki plus a structured-data extension (Cargo, SMW or Bucket, chosen from the research). |

## Round 4: security posture (2026-12-05)

Context given with the questions: the threat model in [security-design.md](security-design.md) (a patient attacker with cheap automation and bought accounts), the shared colo host (game server, board, SigNoz, CI runners), and the WSOAuth finding that accounts are linked by provider display name.

| ID | Question | Owner's answer | Consequence |
|---|---|---|---|
| D-W9 | Where should the wiki run? | **Own VM** (owner's words: "Put a VM on hyper-v for this and secure the living daylights out of that VMs surface. I want fort Knox.") | A dedicated Hyper-V VM with the baseline in [security-design.md § 3.5](security-design.md#35-the-vm-baseline-fort-knox-d-w9): Secure Boot, guest services off, own switch or VLAN, default-deny both ways, VPN-only admin, encrypted disks, off-VM audit logs, disposable rebuild. Which Hyper-V host runs it is asked in round 5. |
| D-W10 | How strict is editing for new accounts? | **Edits live, patrol after** | No pre-publish queue for edits. Compensating controls: bot-owned locked game data, patrol flags and alerts, tight new-account limits, AbuseFilter throttles, and the Moderation queue kept as a circuit breaker that can be switched on during an attack. Uploads stay queued (D-W6). |
| D-W11 | Provider sign-in checks? | **90 days + verified email** | Discord or GitHub account ≥ 90 days old with a verified email; banned provider IDs refused. No Discord-server membership requirement. Privileged roles also need provider MFA. |
| D-W12 | Who moderates and handles takedowns? | **Owner + a few Discord regulars** | The owner holds admin and legal roles, including the DMCA agent registration. 2 to 4 trusted community members get moderator rights, MFA required. Alerts go to a moderators' Discord channel. |
## Round 6: the AI harness for the wiki repo (2026-12-05)

The owner asked for a harness like Cimmeria's in the wiki repo: an orchestrator that reads, asks questions and dispatches; page writers and page designers; and agents that look after the whole solution from build to retirement. The questions came in two passes; the second followed up on the first.

| ID | Question | Owner's answer | Consequence |
|---|---|---|---|
| D-W13 | How much may agents do on the live wiki without a human first? | **Agents publish, review after** | Agent accounts edit the live wiki. A reviewer agent and the human moderators patrol afterwards. This overrides the "prose reviewed first" default; D-W14 and D-W17 are the guard rails. |
| D-W14 | Limits on the agent accounts (multi-select) | **Labelled AI edits; templates and skin via PR only** | Every agent edit carries the change tag `ai-agent`, and the page shows a small "written with AI assistance" note until a human reviews it. Templates, Lua modules, CSS, the skin and the main page change only through the git repo with review. Not chosen: an edit-rate cap with an agent kill switch, and "no deletes, no blocks". The plan still blocks agents from deleting pages and blocking users through MediaWiki group rights, because that needs no extra machinery (see harness-design). *Refined 2026-12-05, see [design-review.md](design-review.md); owner confirmation pending.* |
| D-W15 | Source of truth for agent-made pages, templates, skin, modules | **Hybrid** | Templates, modules, skin, data and the import bot live in the public repo with PR review, and a sync bot publishes them. Community members edit prose on the wiki. The bot never overwrites a human edit outside its own generated blocks. |
| D-W16 | Which parts of the lifecycle do agents own? (multi-select) | **All four:** build and upgrade the stack; content and design; moderation help; incident response | The roster covers infra, upgrades, backups and restore drills, writers, designers, the data bot, the patrol assistant and an incident agent. |
| D-W17 | What may the incident agent do on its own? | **Detect and page only** | It writes the incident summary and recommended actions and alerts the owner and moderators. Every action (Moderation queue on, read-only mode, reverts, blocks) is human. |
| D-W18 | Models | Owner's words: "We should do the first couple drafts of pages as haiku to get the lions share of the output on the cheaper model but then move up to sonnet for more flare and flourishing and enrichment of the content. Otherwise follow the pattern Cimmeria set." | Page drafts 1 and 2 on Haiku; an enrichment pass on Sonnet. Otherwise Cimmeria's pattern: a Sonnet orchestrator, Sonnet reviewers, Haiku for mechanical work, Opus only for design and security rulings. |
| D-W19 | How do infra changes reach the VM? | First answer: "Can we put an actions runner on there and deploy that way?" After a fenced-runner design was shown: "Why are we making this so difficult?" | **Use the colo's existing pattern** (owner clarification, relayed by the cimmeria-hands-on session: the Hyper-V host is in the colo, so the wiki VM follows colo practice). CI on GitHub's hosted runners builds the wiki image and pushes it to GHCR from `main`. A scoped Watchtower on the VM pulls the new image every five minutes, exactly as the game server deploys today ([colo-deploy.md](../../operations/colo-deploy.md)). No runner on the VM, no inbound path, no deploy credential anywhere; the VM's egress allowlist only needs `ghcr.io`. The merge to `main` is the approval. *Refined 2026-12-05, see [design-review.md](design-review.md); owner confirmation pending.* |

### Round 6, second part: house style and look (2026-12-05)

Context given: [writing-and-design.md](writing-and-design.md). Guild Wars, OSRS and Terraria write terse third-person reference, every reference wiki bans or restricts AI-written prose, and the research recommends the Citizen skin.

| ID | Question | Owner's answer | Consequence |
|---|---|---|---|
| D-W20 | House voice | **Reference body, lively lead** | Infoboxes, data tables and mechanics sections stay terse and exact, Guild Wars style. The lead paragraph and the lore, world and NPC biography sections get the Sonnet enrichment pass (D-W18): readable and vivid, but never beyond the citations. (The example shown in the question was illustrative, not a real ability page.) |
| D-W21 | Skin | **Citizen + Stargate theme** | Citizen (needs MW 1.43+; check the 1.47 tag at install) with a theme of colour tokens: deep blue-black, gate-blue accent, chevron-orange highlights, every pair at WCAG AA or better in both modes. Infobox family colours become tokens, never hard-coded in templates. No custom skin. |
| D-W22 | Default colour mode | **Dark by default** | `$wgCitizenThemeDefault` is dark; the light/auto toggle stays visible. Contrast checks run on both modes, because many readers will switch. |
| D-W23 | Content licence | **CC BY-SA 4.0** | Wiki text is CC BY-SA 4.0. The archived SGW Fandom wiki text may be imported with attribution. Text from the GFDL or CC BY-NC-SA reference wikis is never copied, only paraphrased as process ideas. Game assets stay under the fair-use file policy (D-W7), outside the licence. |

## Round 7: owner direction, given unprompted (2026-12-05)

Not an AskUserQuestion round: the owner widened the scope in one message. The statements are recorded as decisions; the open choices they raise are listed in the documents named.

| ID | Owner's words | Consequence |
|---|---|---|
| D-W24 | "Node3 or earth or whatever it's named these days, the only windows box in the Colo. Thats where the VM goes." | The VM runs on node3, the Windows Server 2022 Hyper-V host. node3 also runs other people's VMs and the Windows CI runners, so [security-design.md § 3.6](security-design.md#36-what-node3-changes-d-w24) adds runner-ACL and host-admin rules and launch gate 11. |
| D-W25 | "I want to include playwright and actual visual views and inspections of the pages as tests required when authoring any content. It must be properly viewable on both desktop and mobile. We should also check wide vs narrow views. And landscape vs portrait." | [visual-qa.md](visual-qa.md): 8 viewports in 2 colour modes, deterministic inspections, a new `visual-qa` agent in the content pipeline, pixel baselines for template and skin PRs, launch gate 9. |
| D-W26 | "I am OK with using any extensions to mediawiki that enrich the experience for both human and agent readers and writers. I also want to take advantage of all features and functionality of media wiki." | Replaces the "smallest extension set" stance. Every extension still passes a security screen ([information-architecture.md](information-architecture.md)). |
| D-W27 | "What about namespaces and structured data? Only 10 page types?" | Round 3 answered in [information-architecture.md](information-architecture.md): custom namespaces, a structured-data store, and a wider set of page types. |
| D-W28 | "Can we move campaigns, waves, and packets there or would they be better served as GitHub issues? Those must also come out of this repo and I dont think putting them into another one is the answer." | Recommendation: GitHub Issues with sub-issues and a Project, not the wiki ([repo-slimming.md § 4](repo-slimming.md#4-campaigns-waves-and-packets-github-issues)). Open as D-S1. |
| D-W29 | "I also want included the rest of the split of the launcher, our tooling, scrubbing of dead code, and everything else that slims this repo down to just the Cimmeria server code itself." | [repo-slimming.md](repo-slimming.md): the target layout, the clean-up and the order of work; decisions D-S1 to D-S8. |
| D-W30 | "Wikis support user pages, can we incorporate that concept into the agents so they can grow and learn and improve themselves and others can read their pages to get their own advise?" | [agent-user-pages.md](agent-user-pages.md): an `Agent:` namespace, a curated learning loop, revisions pinned in git; decisions D-A1 to D-A4. |

## Round 8: every open decision (2026-12-05)

The owner asked to be interviewed on all open and pending decisions. This round closes round 3, round 5, the round 4 leftovers, D-S1 to D-S8, D-A1 to D-A5 and D-IA1 to D-IA6. Where the answer differs from the recommendation, the consequence column says what changes.

| ID | Question | Owner's answer | Consequence |
|---|---|---|---|
| D-S1 | Campaign tracking | **GitHub Issues** (recommended) | [repo-slimming.md § 4](repo-slimming.md#4-campaigns-waves-and-packets-github-issues) as written. |
| D-S2 | Old ledgers | **Convert to closed issues** (not the recommendation) | Each finished campaign becomes one closed issue with an `archive` label and the `archive/ledger` type, its README as the body and the packet table as a checklist; no sub-issues, so the tracker stays light. The git tag is still made before deletion, so citations to file paths keep working. |
| D-S3 | What leaves with the launcher | **Launcher plus DLLs, client telemetry and patch content** (recommended) | As written. |
| D-S4 | The lab | **Split** (not the recommendation) | The client-side daemon and CLI move with the launcher; `lab-mcp` stays with the server. Precondition: the 29 repo-path reads are cut first, as their own packet. |
| D-S5 | Number of repos | **Three** | `cimmeria-launcher`, `cimmeria-tools`, `cimmeria-workflow`. |
| D-S6 | Colo, runner and SigNoz deploy code | **Public** (not the recommendation), **scrubbed, secrets from Key Vault** | It lives in the public workflow repo. No host names, addresses, ports or network layout in git; everything host-specific comes from `cimmeria-kv` or an untracked env file at deploy time; a CI secret and host scan blocks merges. Existing history is scanned before the move, and anything found is rewritten out with `git filter-repo`. |
| D-S7 | RE findings | **Wiki only** (not the recommendation) | `RE:` is the only home of narrative findings. The `re-lookup` skill reads them through the wiki's MCP server, with a local cache for offline work. |
| D-S7a | Does that include `docs/protocol/`? | **Yes, by inverting it: the code is the source** (recommended) | The dispatch tables are a build input today (a conformance test, `wire_decoder_codegen.py`, CI path filters, about 60 citing source files). The Rust name tables and the `.def` files become the single source; the wiki's protocol pages are bot-generated from them; the repo `.md` tables are deleted and the conformance test becomes a generation check. Nothing in CI reads the wiki. |
| D-S8 | `data/spaces/` | **Keep as is** | Stays in plain git. |
| D-A1 | Where agent pages live | **`Agent:` namespace** (recommended) | As written. |
| D-A2 | How lessons become loadable | **Pinned revisions via PR** (recommended) | As written. |
| D-A3 | Private agent memory | First "a private wiki namespace", then, told that MediaWiki read restriction leaks, **a private repo** | A private repo next to `agent-board`. Nothing private goes on the wiki. |
| D-A4, D-A5 | Scope; Copilot Memory | **Both harnesses; Copilot Memory off** (recommended) | As written. |
| D-IA1 | Namespaces | "Give it some big brain think and see if you missed anything" | Audit in [information-architecture.md § 1.1](information-architecture.md#11-namespace-audit). Owner then chose to add **`Calculator:`** and **`Feedback:`**; `Guild:`, `Draft:` and `Event:` were offered and not chosen. |
| D-IA1a | Where non-GitHub players report bugs | **`Feedback:` namespace, with a bot that files accepted reports as GitHub issues** (recommended) | Reports are untrusted text: the bot files an issue only after a moderator marks the report accepted, quotes it as data, and the issue body is written by the bot ([security-design.md § 5](security-design.md#12-launch-gates)). |
| D-IA1b | Languages | **English only** (recommended) | No Translate extension. |
| D-IA2 | Dialog and mission text | **Full transcripts** | `Transcript:` holds full generated transcripts, indexed, with the takedown process from launch gate 8 ready to remove them per rights-holder request. |
| D-IA3, D-IA5 | Data store and database | **Bucket; test it on MariaDB first** (recommended) | As written. *Refined 2026-12-05, see [design-review.md](design-review.md); owner confirmation pending.* |
| D-IA4, D-IA6 | Page types and extensions | **All 55 types; the full extension set, CirrusSearch and Chart in phase 2** (recommended) | As written. |
| R5-1 | Who administers node3 | **The owner only** | The trust boundary is the owner plus the CI runner accounts; launch gate 11 stays. |
| R5-2 | Network and edge | **Own VLAN, the existing colo Caddy, no CDN** (recommended) | The VM sits on its own segment; only the edge proxy may reach it. The site block goes into the existing Caddy. |
| R5-3 | Creating the VM | **Approved, after the plan PR merges**, commands shown first | The VM is created after merge; the exact commands are shown before they run, and nothing else on node3 is touched. |
| R5-4 | Phasing | **Open from day one** (not the recommendation) | Public sign-up and editing at launch. Every launch gate must pass before the DNS record goes live, and the moderation stack (Moderation, AbuseFilter, rate limits) is active from the first minute. |
| R5-5 | Day-one content | **Game reference, lore and archive, Dev and RE** | Player guides follow after launch. |
| R5-6 | Game assets | **Fair-use subset** (recommended) | Icons and reduced screenshots with attribution; no music, models or full textures. |
| [D-WB3](../sgw-wiki-batch1/README.md) | How are campaign packet approvals authenticated? | **A named maintainer's comment carrying the body hash, checked by dispatch and the worker; no signing** (owner decision 2026-12-05) | Anyone with elevated repo access is trusted. The publisher approval record and release manifests stay CI-signed on main. |

## Round 9: the wiki repo (2026-12-05)

The wiki repo decisions taken while the work packets were approved. D-WB3 has its row in round 8 and is not repeated here.

| ID | Question | Owner's answer | Consequence |
|---|---|---|---|
| [D-WB1](../sgw-wiki-batch1/README.md) | Where does the wiki's code live, and how is it set up? | **A separate public repo, `SandboxServers/cimmeria-wiki`, with no incubator folder and no export. GHCR through the workflow `GITHUB_TOKEN`. Hooks stay PowerShell. Campaigns run on GitHub Issues, with no ledger files. The commit identity is a GitHub noreply address** | The wiki's CI and tooling run in that repo ([README.md](README.md), the one-line pointer). Campaign tracking follows [repo-slimming.md § 4](repo-slimming.md#4-campaigns-waves-and-packets-github-issues), and no ledger file is written to either repo. The noreply identity keeps personal addresses out of commit history |

## Rounds still to come

None. Remaining work: the dossier README and final plan, the prepared DNS and Caddy commands, and the PR.
