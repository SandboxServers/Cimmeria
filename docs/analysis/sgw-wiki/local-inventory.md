# SGW wiki: local and colo inventory

> **Type:** Reference (facts gathered for the plan)
> **Audience:** Whoever designs, builds or reviews the wiki
> **Last updated:** 2026-12-05 (main at `2019922fe`)
> **Method:** Repository reads and read-only checks: `az network dns` list calls, and one `ssh` session that ran `nproc`, `free`, `df`, `docker ps` and `ls`. Nothing was changed on any host or in DNS.

Confidence tags: **high** means read directly from the source named; **medium** means a count or reading that could be off at the edges; **low** means inference.

## 1. Prior art in the repository

| # | Fact | Evidence | Confidence |
|---|---|---|---|
| L1 | No wiki plan or draft exists. `wiki` appears in 5 files under `docs/`, each in passing (evidence standards, a combat status note, a design note, a handoff, an audit). The only file in `.claude/` that mentions it is the kickoff brief. | `Grep "\bwiki\b"` over `docs/` and `.claude/`, 2026-12-05 | high |
| L2 | The RE evidence standards already define HIGH/MEDIUM/LOW confidence tiers and citation tags such as `[COMMUNITY: <source>]`. Community wikis are LOW on their own. The wiki's research namespace can reuse these tiers as templates instead of inventing new ones. | [evidence-standards.md](../../reverse-engineering/evidence-standards.md), § Confidence Tiers and the `[COMMUNITY]` tag | high |
| L3 | The seed under `db/resources/` is Project Giza's reconstruction from the client's cooked packages, not the 2009 developer database. Wiki pages generated from it must not call it "original" or "retail" data. | Project memory `reference_db_is_giza_reconstruction`; [combat-formulas-status.md](../../reverse-engineering/findings/combat-formulas-status.md) source table | high |
| L4 | A generator for doc blocks exists (`tools/docs-gen/regen.py`, which owns `<!-- gen:NAME -->` blocks). A wiki import bot can follow the same pattern: generated regions are owned by the bot, and the rest of the page is hand-written. | `tools/docs-gen/` | high |
| L5 | `docs/` holds about 1,700 Markdown files: `analysis` 1,326, `reverse-engineering` 117, `architecture` 51, `gameplay` 30, `content` 21, `engine` 19, `client` 15, `protocol` 15, among others. Most of `analysis/` is campaign working material, not reader-facing. | `Get-ChildItem docs -Recurse -Filter *.md` counts | high (counts), medium (the "not reader-facing" reading) |

## 2. Game data available to import

All counts are `INSERT`/data-line counts in the seed SQL. They estimate rows: a multi-line string can split a row, and some files hold several tables.

| Area | Seed path | Approximate rows | Wiki use | Confidence |
|---|---|---|---|---|
| Abilities | `db/resources/Abilities/Seed/abilities.sql` (1.2 MB) | ~2,100 | Ability pages and infoboxes (name, description, cooldown, range, target type, icon reference) | medium |
| Items | `db/resources/Items/Seed/items.sql` | ~6,000 | Item pages, vendor and loot cross-links | medium |
| Missions | `db/resources/Missions/Seed/missions.sql` | ~1,000 | Mission pages, steps, rewards | medium |
| Texts | `db/resources/Texts/` | ~29,000 | Localised names and descriptions that the pages above quote | medium |
| Others | `Archetypes`, `Dialogs`, `Entities`, `Worlds`, `Loot`, `Effects`, `AI`, `Content` and others (18 areas, 478 `.sql` files) | not counted | NPC, world, archetype and loot pages | high (file counts) |

Ability icons are stored as CEGUI imageset references (`set:CoreWidgets image:IconMissing`). Showing an icon means taking it from the client's UI imagesets, which only someone with their own client copy can do. The owner allows small icons (D-W7). Extraction tooling and per-icon review are plan items. *Inference, medium.*

## 3. Existing Stargate Worlds wikis and archives (web, accessed 2026-12-05)

| # | Source | What it is | Confidence |
|---|---|---|---|
| E1 | [Stargate Wiki on Fandom: Stargate Worlds](https://stargate.fandom.com/wiki/Stargate_Worlds) | One article in the general Stargate fandom wiki. The API reports the licence as CC-BY-SA (`api.php?meta=siteinfo&siprop=rightsinfo` returned `"text":"CC-BY-SA"`). | high (licence: API read), medium (content: from search snippets) |
| E2 | `sgwofficial.fandom.com` ("SGWOfficial Wiki", earlier `sgwofficial.wikia.com`) | A fan wiki on Fandom, now **deleted**: a headless Chromium (Playwright 1.49.1 container) got HTTP 404 with the page "This wiki does not exist". It was small. The 2020-08-04 Wayback capture of its main page shows "18 Pages", with articles on the archetypes, the story, a weapons item list (`ItemDB_Weapons`) and an "Original Storyline" page. The Wayback CDX index holds 220 captured URLs (67 distinct titles) from 2019 to 2022 and 47 URLs (25 titles) on the Wikia host from 2015. Its text was fan-written and presumably CC BY-SA, like all Fandom wikis, so it is low-value but importable with attribution. | high (deleted; page count from the capture), medium (licence: Fandom's default, not read on the wiki itself) |
| E5 | `beta.stargateworlds.com/wiki` (also served as `beta.cheyenneme.com/wiki`), "Sgwbetawiki" | CME's **official closed-beta MediaWiki** (2008). Wayback holds 12 captures (Main Page, Archetypes, Asgard, Raids, Installing, `MODFILES_LUA:SGW_API_Functions`, `Sgwbetawiki:About`, others). **Every capture is the "Login Required: You must log in to view other pages" wall**, so no content survives in the archive. Its navigation shows CME ran it as a standard MediaWiki (Event Calendar, Editing Rules) under MGM/CME trademark notices. If beta testers kept copies, they are the best "design intent" source, but they would be CME/MGM copyright: link or summarise them, never rehost them. | high (capture content read 2026-12-05) |
| E6 | `stargateworlds.com` | The official site. Wayback holds about 20,000 distinct URLs (16,786 returned 200), mostly from 2006 to 2008, including FAQ pages and the `community.stargateworlds.com` forums. This is the main source for **design intent** (archetype descriptions, dev blogs, FAQs). Cite it by Wayback URL and never copy it. | high (CDX counts), medium (content value: not sampled) |
| E3 | [Unseen64 Stargate tag](https://www.unseen64.net/tag/stargate/) | A cancelled-games archive. It says its archetype material was saved from "the Wiki Fandom dedicated to the game". | medium (search snippet) |
| E4 | [Wikipedia: Stargate Worlds](https://en.wikipedia.org/wiki/Stargate_Worlds), [Giant Bomb](https://www.giantbomb.com/games/3030-21343/), [GateWorld](https://www.gateworld.net/video-games/stargate-worlds/), [Massively OP retrospective](https://massivelyop.com/2016/03/12/the-game-archaeologist-the-sad-saga-of-stargate-worlds/) | Secondary history: CME's development, the 2009 closed beta, receivership in 2010, and the end of the MGM licence. | medium |

Two search results (Wikiwand mirrors) contained text addressed to AI assistants. That text was ignored as untrusted page content.

## 4. Colo hosting facts

| # | Fact | Evidence | Confidence |
|---|---|---|---|
| C1 | Azure DNS has a `cimmeria.app` zone (resource group `cimmeria`) holding record sets `@` (two types), `board` and `play`. There is no `wiki` record and no `cimmeri.app` zone. | `az network dns zone list`; `az network dns record-set list -g cimmeria -z cimmeria.app`, 2026-12-05 | high |
| C2 | Ports 80 and 443 on the colo host belong to the agent board's Caddy (`board-proxy`, `network_mode: host`, image `local/board-caddy`). A second proxy cannot bind 443 on that host. | [colo-https-check.md](../client-tls-oidc/worknotes/colo-https-check.md) (2026-10-25); `docker ps` 2026-12-05 still lists `board-proxy` | high |
| C3 | The board Caddy gets certificates with the **Azure DNS-01** challenge (a `caddy-dns/azure` build, service-principal credentials from an env file). It runs `admin off`, `cap_drop: [ALL]`, `read_only`, `no-new-privileges`, 256 MB, with Watchtower disabled. It sends HSTS, strips `Server` and sets a 100 MB body limit. Its config lives in the **private** `SandboxServers/agent-board` repo (`deploy/board-proxy/`), and `deploy/deploy.sh diff|apply proxy` installs it. | `agent-board/deploy/board-proxy/{Caddyfile,compose.yml}`, `deploy/deploy.sh` | high |
| C4 | Host capacity on 2026-12-05: 16 CPUs, 125 GB RAM (about 91 GB available), root 23 GB (20 GB free), `/mnt/nvme` 1.8 TB (1.1 TB free), Debian 12. | `nproc`, `free -g`, `df -h`, `/etc/debian_version` | high |
| C5 | The host already runs many stacks: the game server, SigNoz, the board (Discourse, broker, mailer, proxy), GitHub Actions runners, Wisp, AgentCraft and two Geldar stacks (each with its own Postgres and SigNoz). A wiki adds one more tenant on a shared box. | `docker ps` names | high |
| C6 | Docker-published ports bypass the host `INPUT` chain, so the network edge keeps services private. Only explicit forwards reach the internet. The owner opened 80/443 to the host for the board. | [colo-deploy.md § Ports](../../operations/colo-deploy.md); project memory `project_agent_board_rollout` | high |
| C7 | The colo's public address range was on a Spamhaus SBL advisory (2026-08-01). Mail sent from the host is unreliable. The board sends mail through Microsoft Graph with a mailer bridge. A wiki that signs in only through OAuth (D-W3) needs no email to register, which avoids this. | Project memory `project_agent_board_rollout` | medium (listing status may have changed since) |
| C8 | Telemetry: SigNoz runs on the host (`signoz-net` network; the OTLP collector is only reachable inside Docker or on loopback). A wiki container can join `signoz-net` and export OTLP to `otel-collector:4317` without exposing any port. | [colo-deploy.md § What runs](../../operations/colo-deploy.md) | high |
| C9 | Secrets live in Azure Key Vault `cimmeria-kv`. Host secrets are 0600 `.env` files that are never committed. | CLAUDE.md; colo-deploy.md | high |
| C10 | **node3**, the wiki VM's host (D-W24), is the colo's only Windows machine: Windows Server 2022 with Hyper-V, 32 hardware threads. It runs other people's VMs and three GitHub Actions runner services (`node3-win-1..3`, non-admin `gha-runner` account, label `cimmeria-windows`). Hyper-V storage folders sit on D:, E:, F: and G:; since 2026-10-11 the runner account has an inherited DENY on each of them. The owner also called the host "earth"; no repo doc uses that name. | [tools/ci-runners/README.md § Windows pool](../../../tools/ci-runners/README.md#windows-pool); main-session memory `reference_windows_runners_node3_2026_10_11` | high (docs), low ("earth") |

## 5. What follows for the plan (inference)

- **Edge proxy.** The board's Caddy owns 443 and is configured from a private repo. A public wiki repo cannot own that file. The cleanest split is a **small site block** in the board Caddy that reverse-proxies `wiki.cimmeria.app` to a loopback port served by the wiki stack's own web container, while all wiki-specific hardening (headers, rate limits, bot challenge) sits in that container, which the public repo owns. Moving the edge Caddy to a shared colo-edge repo is the alternative. This is an owner decision (round 4). *Medium.*
- **Certificates** can reuse the existing Azure DNS-01 setup in the board Caddy. The wiki needs no ACME setup of its own. *High (same mechanism as `board`).*
- **Capacity** is not a constraint for a MediaWiki stack (a few GB of RAM). The shared tenancy (C5) argues for strict per-container memory and CPU limits and its own database container. *Medium.*
- **Email** is optional under OAuth-only sign-in. Notifications, if wanted later, can use the board's Graph mailer pattern. *Medium.*
