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
| D-W14 | Limits on the agent accounts (multi-select) | **Labelled AI edits; templates and skin via PR only** | Every agent edit carries the change tag `ai-agent`, and the page shows a small "written with AI assistance" note until a human reviews it. Templates, Lua modules, CSS, the skin and the main page change only through the git repo with review. Not chosen: an edit-rate cap with an agent kill switch, and "no deletes, no blocks". The plan still blocks agents from deleting pages and blocking users through MediaWiki group rights, because that needs no extra machinery (see harness-design). |
| D-W15 | Source of truth for agent-made pages, templates, skin, modules | **Hybrid** | Templates, modules, skin, data and the import bot live in the public repo with PR review, and a sync bot publishes them. Community members edit prose on the wiki. The bot never overwrites a human edit outside its own generated blocks. |
| D-W16 | Which parts of the lifecycle do agents own? (multi-select) | **All four:** build and upgrade the stack; content and design; moderation help; incident response | The roster covers infra, upgrades, backups and restore drills, writers, designers, the data bot, the patrol assistant and an incident agent. |
| D-W17 | What may the incident agent do on its own? | **Detect and page only** | It writes the incident summary and recommended actions and alerts the owner and moderators. Every action (Moderation queue on, read-only mode, reverts, blocks) is human. |
| D-W18 | Models | Owner's words: "We should do the first couple drafts of pages as haiku to get the lions share of the output on the cheaper model but then move up to sonnet for more flare and flourishing and enrichment of the content. Otherwise follow the pattern Cimmeria set." | Page drafts 1 and 2 on Haiku; an enrichment pass on Sonnet. Otherwise Cimmeria's pattern: a Sonnet orchestrator, Sonnet reviewers, Haiku for mechanical work, Opus only for design and security rulings. |
| D-W19 | How do infra changes reach the VM? | First answer: "Can we put an actions runner on there and deploy that way?" After a fenced-runner design was shown: "Why are we making this so difficult?" | **Use the colo's existing pattern** (owner clarification, relayed by the cimmeria-hands-on session: the Hyper-V host is in the colo, so the wiki VM follows colo practice). CI on GitHub's hosted runners builds the wiki image and pushes it to GHCR from `main`. A scoped Watchtower on the VM pulls the new image every five minutes, exactly as the game server deploys today ([colo-deploy.md](../../operations/colo-deploy.md)). No runner on the VM, no inbound path, no deploy credential anywhere; the VM's egress allowlist only needs `ghcr.io`. The merge to `main` is the approval. |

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

## Rounds still to come

- Round 3, remaining: confirm the namespace list, the structured-data store and the page-type list in [information-architecture.md](information-architecture.md).
- Round 4 leftovers, for round 5: the network segment on node3, who administers node3 and its other VMs (part of the wiki's trust boundary), who owns the edge-proxy site block, and a CDN later or never.
- Repo slimming and agent pages: D-S1 to D-S8, D-A1 to D-A4.
- Round 5: before the final plan. Phasing, launch content, what may be published on day one.
