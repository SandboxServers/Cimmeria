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
## Rounds still to come

- Round 3: after the competitor inventory. Which patterns to adopt, namespace list, structured-data choice.
- Round 4 leftovers, for round 5: which Hyper-V host runs the VM; who owns the edge-proxy site block; a CDN later or never.
- Round 5: before the final plan. Phasing, launch content, what may be published on day one.
