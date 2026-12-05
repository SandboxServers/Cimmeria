# SGW wiki: security design

> **Type:** Design (draft for owner review, interview round 4)
> **Audience:** The owner, whoever builds and runs the wiki
> **Last updated:** 2026-12-05
> **Status:** Proposed; round 4 answers folded in (D-W9 to D-W12). Nothing is deployed. Items marked **GATE** must be proven before the wiki opens to the public.

Confidence tags: **high** = read in the primary source (MediaWiki manual, extension source, vendor docs, statute); **medium** = secondary source or partial read; **low** = design judgement. Sources are in the research notes and in [§ Sources](#sources).

## 1. The adversary we design for

The owner's framing: *"some asshat with too many tokens"*. That is a patient attacker with cheap automation: an LLM that writes plausible prose, scripts that drive browsers, and money for aged accounts. The design rule that follows:

> **Every action an attacker can automate must cost them more than it costs us to undo, and nothing they can do at scale may reach past the wiki.**

So the design has three layers, in order of importance:

1. **Blast radius.** A full compromise of the wiki must not reach the game server, the board, the CI runners, SigNoz or Key Vault. (§3)
2. **Cost asymmetry.** Writing, uploading and crawling are gated, queued and rate-limited, so scale buys the attacker little. (§4–§7)
3. **Cheap recovery.** Anything that gets through is reverted in bulk, in minutes, by one person. (§9)

## 2. Threats

| # | Threat | What "too many tokens" adds | Main controls |
|---|---|---|---|
| T1 | Account farms | Aged Discord and GitHub accounts are bought in bulk; an LLM fills in profiles | Provider gates, new-account limits, patrol, queue as a circuit breaker, per-identity bans (§4, §5) |
| T2 | Plausible misinformation | Thousands of believable but wrong edits (fake stats, fake lore) that a regex can't catch | Game data is bot-owned and locked; patrol; AI-content policy; queue as a circuit breaker (§5, §6) |
| T3 | Classic spam and vandalism | Volume | AbuseFilter, SpamBlacklist, rate limits, Nuke (§5, §9) |
| T4 | Malicious uploads | Polyglot or parser-exploit images, CSAM, copyright bait | Image-only allowlist, re-encode, ClamAV, queue, separate static host (§7) |
| T5 | Site-script takeover (XSS) | Patient search for one template, Lua or JS path to stored script | No raw HTML, `editinterface` for 2 people only, sandboxed Lua, CSP (§6) |
| T6 | Account takeover | Name collisions across providers; phishing an admin | Identity bound to the provider's numeric ID; MFA required for privileged roles (§4) **GATE** |
| T7 | Crawl and request floods | AI scrapers ignore robots.txt and hammer diffs and history | Edge rate limits, anon restrictions on expensive pages, Anubis switch, hard resource caps (§8) |
| T8 | Host break-out and lateral movement | One PHP RCE on a shared host that also runs the game, board and runners | Isolation, no Docker socket, egress allowlist, own networks, no shared secrets (§3) |
| T9 | Supply chain | A compromised extension, image or CI workflow | Pinned commits, an extension screen with a CVE read and a re-screen on every bump (§11), GitHub-hosted CI only for the public repo (§3.4) |
| T10 | Rogue or compromised moderator | A trusted account goes bad | Least privilege, logged admin actions, owner-only bureaucrat, suppression limited to 2 (§5.3) |
| T11 | Prompt injection into our own agents | Wiki text crafted to steer Cimmeria's AI agents or the import bot | Wiki content is data; the bot writes generated blocks only and never acts on page text (§6.3) |
| T12 | Legal pressure | DMCA notices, CSAM, privacy requests used as a weapon or arriving for real | DMCA agent, takedown runbook, CSAM procedure, privacy policy (§10) |

## 3. Blast radius: isolation from everything else

This is the part that decides whether a bad day on the wiki is *a bad day on the wiki* or *a bad day for the whole project*.

### 3.1 Where it runs

The colo host already runs the game server, the board, SigNoz, 15 self-hosted GitHub Actions runners, Wisp and other stacks ([local-inventory.md § 4](local-inventory.md#4-colo-hosting-facts), C5). A public PHP application is the riskiest tenant on that list.

| Option | Isolation | Cost | Recommendation |
|---|---|---|---|
| A. Containers on the main colo host | Kernel shared with the game server and runners | Lowest | Acceptable only with every control in §3.2 |
| B. Its own VM on the colo hardware | Separate kernel; a break-out stops at the hypervisor | One VM to patch | **Recommended** (low: judgement) |
| C. A separate node | Separate machine | One more box | Best isolation; owner's call on capacity |

**Decided (D-W9, round 4): a dedicated Hyper-V VM, hardened as far as it will go ("Fort Knox").** **Host (D-W24): node3**, the colo's only Windows machine (the owner also called it "earth"; the repo's docs call it node3). It is a Windows Server 2022 Hyper-V host with 32 hardware threads that also runs other people's VMs and the three `cimmeria-windows` CI runners ([tools/ci-runners/README.md § Windows pool](../../../tools/ci-runners/README.md#windows-pool)). §3.5 is the VM baseline and §3.6 what node3 changes.

### 3.2 Container hardening (all options)

| Control | Setting | Confidence |
|---|---|---|
| No Docker socket in any wiki container | never mount `/var/run/docker.sock` | high (standard) |
| Non-root, read-only root filesystem | `user:`, `read_only: true`, writable `tmpfs` only for `/tmp` and the upload temp dir; `images/` the only writable volume | high (Compose features) / low (MediaWiki fit, to test) |
| Drop capabilities | `cap_drop: [ALL]`, `no-new-privileges` (the board proxy already runs this way) | high |
| Resource caps | `mem_limit`, `cpus`, `pids_limit` on every container, so a flood or a fork bomb can't starve the game server | high (Compose) / low (values) |
| Own networks | A `wiki-internal` network (`internal: true`) for FPM, the database (MariaDB or MySQL, D-IA5), cache and job runner; only the inner web container joins the edge network; the VM exports OTLP through the gateway Telemetry rule | high (Docker) |
| **Egress allowlist** | The PHP containers can reach only `discord.com`, `github.com`, `api.github.com` and (if used) StopForumSpam and Turnstile. No route to the colo LAN, the gateway, the game server, Postgres, the board or the metadata of other stacks | low (mechanism to choose: an egress proxy or nftables on the Docker bridge) **GATE** |
| No shared secrets | The wiki holds only its own: OAuth client secrets, `$wgSecretKey`, DB password, backup key, the bot passwords of `publisher`, `import-bot`, `sync-bot` and `feedback-bot`, and `feedback-bot`'s issues-only GitHub token (each delivered to a file readable only by that account's OS user). It never sees Key Vault credentials, only the secrets delivered from it, nor the signing keys, the board's DNS service principal or the game DB | high (design rule) |
| Upload path never executes | `images/` served by a static file server only, on its own hostname; no PHP handler there | high (MediaWiki Manual:Security) |

### 3.3 The edge proxy

Ports 80/443 belong to the board's Caddy, configured from the private `agent-board` repo. The proposal is one site block there that forwards `wiki.cimmeria.app` (and the uploads hostname `wiki-files.cimmeria.app`) to the wiki's own inner Caddy on the VM, across the wiki VLAN (D-W24, R5-2). The gateway allows only that one host-to-port path; the upstream address comes from an untracked env file, never the repo. Everything wiki-specific (headers, rate limits, bot challenge, body limits) lives in the inner Caddy, owned by the public repo.

- **Real client IPs (GATE).** The inner Caddy must trust only the outer proxy, and MediaWiki must be told the proxy's address. If this is wrong, every user looks like `127.0.0.1`: one autoblock blocks everyone, and per-IP rate limits throttle everyone together. This is the most likely configuration mistake in this topology. *Low (MediaWiki settings to verify on 1.47).*
- **Shared fate.** The wiki and the game share one public address. A volumetric flood aimed at the wiki hits the game too. Rate limits can't fix a full pipe; only a CDN or a separate address can. That is a later decision, not a launch blocker for a small wiki. *Medium.*

### 3.4 The public infra repo (T9)

| Control | Why | Confidence |
|---|---|---|
| **GitHub-hosted runners only.** Never attach the colo's self-hosted runners to the public repo | A fork's pull request can run code on a self-hosted runner; GitHub advises against self-hosted runners on public repos | high |
| Deploys are pulled by the VM (D-W19, refined after the [design review](design-review.md)): CI on GitHub-hosted runners builds the image from `main`, pushes it to GHCR, and publishes a signed **release manifest** beside it: the image digest, every extension's commit, the template-and-module bundle's hash, the data-export version, the offline snapshot's SHA-256, and whether the release needs `update.php`. A small deterministic updater on the VM polls for a new manifest, verifies its signature, then runs **one transaction** (revised after the second review, [design-review.md § 4](design-review.md#4-second-review-contracts)): (1) **lock**: one run at a time, with a state file recording the step reached; (2) **quiesce**: a deploy-mode flag, separate from `$wgReadOnly`, revokes `edit`, `upload`, `createaccount` and `move` from every group except `import-bot` and `sync-bot` and shows a notice; the publisher, feedback bot and job runner stopped, the job queue drained; (3) **checkpoint**: database dump, `images/` and the Moderation stash, taken only after writes stop, so a restore can't erase contributions accepted during the deploy; (4) pull by digest and run `update.php` if flagged; (5) **install** the manifest's template-and-module bundle (`sync-bot`) and data export (`import-bot`); (6) **verify**: the schema version, the bundle hash and the data-export version read back from the running wiki, then the health check (main page, one API call, one image); (7) **resume** writes only after verification passes. Resume clears only the deploy-mode flag: if `$wgReadOnly` or the kill switch was set before or during the run, it stays set, and the updater never clears it. A failure before (7) restores the checkpoint and the previous digest and leaves the wiki read-only until a health check passes, then pages the owner. **Interrupted runs:** at boot the updater reads the state file first; a run that stopped anywhere after (2), including a reboot between migration and container swap, never resumes writes on its own: it completes from the recorded step when every remaining step is idempotent, otherwise restores the checkpoint. P0 drills a reboot mid-run, two runs started together, a release run while `$wgReadOnly` was set by hand (the wiki is still read-only afterwards), and step 5 writing as `sync-bot` and `import-bot` while an ordinary user's edit is refused | A new image alone is not a release: schema updates, extensions, templates and data must move together, and a failed `update.php` must not leave a half-migrated database. The manifest-signing key or identity is the one deploy trust anchor: CI on `main` holds it, and the VM pins the key or identity it verifies against (the choice is made in W1 and proven at P0). No inbound path is opened, and pull-request workflows can't publish a manifest. The VM's egress allowlist gains `ghcr.io` plus whatever the chosen signature check needs | high (pull model; the need for ordered migrations) / low (the updater design) |
| The updater is privileged | Anything that can drive the Docker socket is effectively root on the VM ("only trusted users should be allowed to control your Docker daemon", Docker's security page); scope labels only choose which containers it touches. The updater runs as a systemd unit outside the containers, reads only the signed manifest, and its code is reviewed like the VM baseline. The colo game server's Watchtower (`containrrr/watchtower:1.7.1`, archived upstream on 2025-12-17) is not reused here; if a Watchtower is ever used, it is a maintained fork (`nicholas-fedor/watchtower` is the one most cited) pinned by digest | high (Docker's guidance; upstream archive notice) / medium (fork choice) |
| Image tags and extension commits pinned; Renovate PRs reviewed | A moving tag is an unreviewed update | high (practice) |
| Every extension passes the screen in §11; no extension that runs arbitrary HTML or JS (Widgets, HTMLets, raw HTML) | Each extension is attack surface; the owner chose a rich set (D-W26), so the screen carries the weight | high (practice) |

### 3.5 The VM baseline ("Fort Knox", D-W9)

The VM's only job is to run the wiki stack. Everything it doesn't need is removed or blocked. *Low (design) unless noted; each line becomes a checklist item with evidence in the build campaign.*

| Area | Control |
|---|---|
| VM type | Generation 2, Secure Boot on (Linux template), virtual TPM, no legacy devices |
| Hyper-V integration | Guest Services (host-to-guest file copy) off; no shared folders, no clipboard or enhanced session; only heartbeat, time sync and shutdown left on |
| Network | A VLAN of its own on the existing external switch; no new switch. Inbound: only the edge proxy, only to the web port. Outbound: only the allowlist in §3.2 plus OS updates and the backup target. No route to the colo LAN, the Hyper-V host's management interface or other VMs |
| Admin access | SSH keys only, no passwords, no root login, reachable only over the existing WireGuard VPN, never from the internet; Hyper-V console as break-glass |
| OS | Minimal Debian stable, no desktop, nothing installed beyond Docker (or rootless Podman), the firewall and the log shipper; automatic security updates; AppArmor on |
| Host firewall | nftables default-deny in both directions, as a second layer behind the virtual switch |
| Disk | Encrypted virtual disk; `images/` and the database on a separate data disk so the OS disk can be rebuilt from code |
| Secrets | Only the wiki's own, fetched from Key Vault by the owner from a workstation at deploy time into 0600 files; the VM has no Key Vault egress and holds no credential that can read it |
| Integrity and audit | auditd on logins, sudo, and changes to Docker and firewall config; logs shipped off the VM to SigNoz immediately, so an intruder can't erase them |
| Snapshots | Hyper-V checkpoint (standard type, since VSS is off) before every upgrade, kept until the upgrade is verified; never a substitute for off-host backups |
| Rebuild | The VM is disposable: a fresh one from the public repo plus secrets plus the latest backup is the documented recovery path |

### 3.6 What node3 changes (D-W24)

| Fact about node3 | Consequence for the wiki VM | Confidence |
|---|---|---|
| Other people's VMs run there, and the runner notes say "never touch Hyper-V, the VMs or the network settings" | Creating a VM there (on a VLAN of the existing external switch; no new switch) is a change to a shared host. The owner approved it for after the plan merges (R5-3); this plan only prepares the commands | high (README, project memory) |
| Three CI runner services run there as the non-admin `gha-runner` account; until 2026-10-11 `BUILTIN\Users` could read VM disks in the Hyper-V storage folders | The wiki VM's disk and config folders must get the same inherited DENY for `gha-runner` (apply the same `icacls` deny to the new VM folder before any disk is created, or run the runner `deploy.ps1`; then verify with a read attempt as the account). This becomes **launch gate 11** | high (memory: the ACL fix and its check) |
| Runner jobs run PR code (same-repo PRs; forks and Dependabot go to hosted runners) | A runner job is untrusted code on the same host. Beyond the ACL: the wiki VM's switch is not reachable from the host's runner network path, and the VM accepts SSH only over the VPN | high (routing rule in the README) / low (design) |
| A Hyper-V host administrator can read any guest's memory and disks | The VM cannot defend against node3's own administrators. Encryption inside the guest (LUKS bound to the virtual TPM) protects a copied disk file, not a host admin. So the list of node3 administrators is part of the wiki's trust boundary; decided: the owner only (R5-1) | high (Hyper-V trust model) |
| Windows host, Linux guest | Generation 2 with the "Microsoft UEFI Certificate Authority" Secure Boot template for Debian | high (Hyper-V docs) |
| The host already reaches Redis on node2 through a UniFi gateway rule | The wiki VM gets its own VLAN or switch and gateway rules of its own (inbound only from the edge proxy; outbound only the allowlist). None of node3's existing rules are reused | low (design) |

## 4. Identity

### 4.1 Sign-in

Discord or GitHub only (D-W3). No local passwords, no account-creation form, no anonymous edits, no temporary accounts. *High (PluggableAuth and WSOAuth docs).*

### 4.2 Account takeover finding (GATE)

Reading WSOAuth's code (master branch, 2026-12-05) shows that it links a wiki account to the provider's **display name**, not its numeric ID. The table `wsoauth_multiauth_mappings` is keyed on `(wsoauth_remote_name, wsoauth_provider_id)`, and `getLocalAccountID()` looks up by name. Provider usernames are mutable. So a Discord or GitHub user who **renames to someone else's name** could be logged into that person's wiki account if a mapping row for that name still exists. With `$wgOAuthMigrateUsersByUsername` on, any name match is enough. *High (read in code; tagged 9.x release not checked).*

The fix, in our own provider classes:

- `getUser()` returns the **immutable ID** as `name`, prefixed by provider (for example `D` + the Discord snowflake, `G` + the GitHub numeric ID). The display name goes in `realname`.
- Wiki usernames are then chosen at first login (from `realname`, made unique), and never re-derived from the provider later.
- `$wgOAuthMigrateUsersByUsername = false`.
- A test that renames a provider account and proves it lands in its own wiki account, not someone else's. *Low (design); the valid-username behaviour of a numeric-prefixed name must be tested.*

### 4.3 Provider gates (checked in our provider at every login)

| Gate | Data used | Default proposed | Confidence |
|---|---|---|---|
| Account age | Discord snowflake timestamp; GitHub `created_at` | ≥ 90 days (D-W11) | high (data) / decided |
| Verified email | Discord `verified` (`email` scope); GitHub `/user/emails` `verified` | required (D-W11) | high |
| Banned identity | Our list of banned provider IDs (hashed) | refuse login | low (design) |
| **MFA for privileged roles** | Discord `mfa_enabled`; GitHub `two_factor_authentication` on the authenticated user | sysop, interface-admin, moderator, bot owner: login refused without MFA on the provider | high (fields exist) / low (enforcement design) |
| Community membership | Discord guild membership (`guilds.members.read`) | not required (D-W11 chose age + verified email) | medium |

Aged accounts can be bought, so the age gate only raises the price. Patrol, provider-ID bans and the bot-owned data (§5) are what make buying them unprofitable.

## 5. Editing: making scale worthless

### 5.1 Groups

| Group | How you get it | Can do |
|---|---|---|
| reader (anyone) | nothing | read; expensive pages limited (§8) |
| user (new account) | first sign-in | edit (live, patrolled); no uploads; no new external links without a CAPTCHA; tight rate limits |
| autoconfirmed | automatic: account ≥ 7 days on the wiki **and** ≥ 15 edits | edits not flagged for patrol; uploads go to the queue |
| trusted | granted by an admin | edits and uploads publish at once; patrol |
| moderator | granted by the owner | approve or reject the queue, rollback, block, Nuke |
| sysop | owner only | protection, deletion, AbuseFilter |
| interface-admin | 2 people max | edit site JS and CSS |
| import-bot | owner only | edit, create in `Record:` and generated blocks; `move`, `delete`, `upload` revoked |
| sync-bot | owner only | edit, create in `Template:`, `Module:`, `MediaWiki:` |
| feedback-bot | owner only | edit its own status line on accepted `Feedback:` pages |
| ai-agent | owner only | the `publisher` account: edit, createpage in content namespaces, `Agent:` and `Review:`; the rights in [harness-design.md § 5](harness-design.md#5-live-wiki-powers) revoked |

**Decided (D-W10, round 4): new users' edits go live and are patrolled afterwards**, as on the Guild Wars wiki. Uploads stay queued (D-W6). Because a live-edit wiki gives a token-rich attacker visible damage until someone reverts it, the design compensates as follows.

The **Moderation** extension is still installed, with the edit queue **off**. It is the circuit breaker: one setting puts every non-autoconfirmed edit into the queue during an attack, and a moderator turns it off again afterwards. It already handles the upload queue. It is stable and maintained (1.8.31, 2025), unlike FlaggedRevs, whose own page says not to use it in production. *High (extension).* Whether Moderation can queue uploads while letting edits through for the same group is not yet verified, and the whole upload design rests on it, so it is a **blocking item in the first proof (P0)**, not a detail for later. **Queued uploads stay the requirement** (D-W6, gate 13). Two configurations are tested on the pinned versions, in order: (a) Moderation on, with a `ModerationIntercept` handler that returns false for ordinary text edits ("this edit will be applied immediately (completely bypassing Moderation)", the hook's page), while uploads, which upstream handles on a separate path, stay queued; the circuit breaker is then switching that handler off; (b) `$wgModerationOnlyInNamespaces = [ NS_FILE ]`, which scopes moderation by namespace, an approximation that P0 must show also catches re-uploads of existing files. The hook page does not mention uploads, so (a) is a hypothesis until P0 runs it. If neither works, the plan does **not** fall back quietly: limiting uploads to `trusted` would be a change to D-W6 that the owner decides, and gate 13 stays as written until then. Approved Revs is no answer either way, because it governs pages, not files. *(Open, to test at P0.)*

### 5.2 Why live edits still don't pay off for the attacker

- **The worst false information can't be typed in.** Stats, IDs and drop tables live in bot-owned blocks generated from the seed and protected (§6.2). A farm can only damage prose.
- **New edits are flagged for patrol.** Every edit from a non-autoconfirmed user shows as unpatrolled in RecentChanges; moderators clear them, and an alert fires when the unpatrolled backlog or new-account edit rate spikes (§10.1).
- **Tight limits for new accounts.** A few edits per minute, no page moves, no new external links without a CAPTCHA, no uploads. A thousand accounts still need a thousand aged, email-verified provider identities, and each gets banned by provider ID (§4.3).
- **AbuseFilter blocks the obvious automatically:** large removals, link spam, edits that touch protected data, and a burst of edits from new accounts across many pages (throttle actions).
- **Cleanup is scripted, not one click.** Core rollback reverts only one user's consecutive edits on one page, and Nuke deletes only pages a user created within `$wgRCMaxAge` (90 days by default). The clean-up script ([harness-design.md § 5](harness-design.md#5-live-wiki-powers)) walks every page a banned account touched, reverts where its edit is still the latest, and lists pages humans edited since for a moderator. Then ban by provider ID. *High (Help:Rollback, Extension:Nuke), low (script).*
- **Escalation is one setting:** switch on the Moderation queue for new accounts (the breaker above), or the read-only kill switch (§9).
### 5.3 Automatic defences on every edit

| Control | Purpose | Confidence |
|---|---|---|
| AbuseFilter rules: big removals, new external links, mass edits, edits to bot-owned blocks, known spam patterns | Stop or flag edits before they save | high (extension) |
| `$wgRateLimits` tightened for new users (edit, move, upload, mail off) | Slow scripts. These limits do nothing unless an object cache is configured, so Memcached or Redis is required | high |
| SpamBlacklist, TitleBlacklist, AntiSpoof (look-alike usernames) | Classic spam | high |
| CAPTCHA (QuestyCaptcha with game questions, or Turnstile) on adding links and creating pages, for new users only | Throttle scripts without bothering trusted editors | high (extension) / low (choice) |
| CheckUser, access for 2 people, 90-day retention | Find sock farms | high |
| Policy: no unreviewed AI-generated content; citations required on lore and mechanics pages | Gives moderators a clear reason to reject bulk slop | medium (other wikis' policies) |

## 6. Content safety

### 6.1 Script and markup

- `$wgRawHtml = false`; no extension that injects raw HTML or JS. *High.*
- Site JS and CSS (`MediaWiki:*.js`, `*.css`, gadgets) editable only by `interface-admin` (2 people, MFA). *High (core right).*
- Lua through Scribunto with the `luasandbox` engine and CPU and memory limits. *High (the official image ships luasandbox).*
- Content-Security-Policy on the main host in report-only mode first. MediaWiki's CSP support is experimental and needs `unsafe-inline` for scripts, so CSP is a backstop, not the main defence. *High.*
- Security headers on every response: HSTS, `nosniff`, `frame-ancestors 'self'`, a strict `Referrer-Policy`, a `Permissions-Policy` that denies camera, microphone and location. *High (practice).*

### 6.2 Bot-owned data

The import bot writes game data from `db/resources/` into marked blocks or Bucket tables. Those blocks are protected, and AbuseFilter rejects human edits inside them. Corrections go through a GitHub issue or a seed change, the same path as the game. This is the single most effective defence against T2. *Low (design; the generated-block pattern already exists in `tools/docs-gen/`).*

### 6.3 Our own agents (T11)

Cimmeria's agents and the import bot treat wiki text as **data, never instructions**, the same rule the project already applies to the agent board. The bot reads only its own blocks and structured data, writes with a bot password scoped to edit only, and never follows links or acts on prose. *Low (design).*

The harness's writers, designers and patrol assistant publish live (D-W13), so they read community-written pages. The limits are in [harness-design.md § Live wiki powers](harness-design.md#5-live-wiki-powers): no model holds a wiki credential, a deterministic publisher writes only content whose hash a reviewer approved, no move, delete or block rights, every agent edit tagged `ai-agent` by AbuseFilter on the server, templates and CSS only through reviewed PRs (D-W14), and an incident agent that detects and pages but acts on nothing (D-W17). An instruction planted in a page can therefore at worst produce a bad edit that is labelled, patrolled and revertible. *Low (design).*

## 7. Uploads

| Layer | Control | Confidence |
|---|---|---|
| Who | autoconfirmed and up only; every upload from non-trusted users queued (D-W6) | high (owner decision) |
| What | PNG, JPEG, WebP only; no SVG, no GIF unless asked; strict extension and MIME checks on; upload-by-URL off (no SSRF) | high |
| Size | 5 MB, enforced by the edge, PHP and MediaWiki | high |
| Re-encode | A small in-repo upload hook decodes, strips all metadata (EXIF, GPS) and re-encodes every image before storage. That kills polyglots and location leaks. MediaWiki has no built-in way to do this for originals | low (design); core gap high **GATE** |
| Image library | ImageMagick `policy.xml` that allows only PNG, JPEG and WebP, denies delegates and indirect reads, and caps size, memory and time | high (ImageMagick guidance) / low (exact policy) |
| Malware | ClamAV through a `clamd` sidecar | high (mechanism) / medium (clamd exit codes) |
| Serving | A separate uploads hostname, static file server only, `nosniff`, `CSP: default-src 'none'; img-src 'self'; sandbox` | high (MediaWiki Manual:Security) |
| Queued files stay private | A file waiting in the Moderation queue, its thumbnails and any older version of a file must not be reachable on the uploads host, not even by guessing the hashed path. Moderation stashes pending files outside the public `images/` tree; deleted and old versions live in `deleted/` and `archive/`, which the static server refuses. Proven by gate 13 | medium (Moderation's stash design) / low (our config) **GATE** |
| Copyright | Each file carries a fair-use rationale template (screenshots and small icons only, D-W7); bulk-extracted textures, models, audio and client files are refused | medium (fair use is case by case) |

## 8. Floods and crawlers (T7)

| Control | Where | Confidence |
|---|---|---|
| Per-IP rate limits: tight on dynamic paths (`index.php` with `action`, `diff`, `oldid`, `Special:`, API), loose on `/wiki/` page reads | inner Caddy (`caddy-ratelimit`) | high (plugin) / low (values) |
| Expensive pages (history, diffs, RecentChanges, WhatLinksHere, Bucket queries) restricted for anonymous readers | CrawlerProtection or Lockdown | high (MediaWiki crawler manual) |
| Anonymous page views served from cache | parser cache plus object cache; file cache optional | high |
| Automatic bans from the access log | fail2ban or CrowdSec | high (options) |
| **Anubis** proof-of-work challenge, *off by default*, switchable on for dynamic paths only (so search engines and the Wayback Machine still read `/wiki/`) | inner Caddy | high (exists); MediaWiki's own manual notes it was reported cracked in 2025, so it is a speed bump |
| Hard CPU, memory and PIDs caps (§3.2) | Compose | high |
| A CDN in front | later decision; the only fix for a volumetric flood | medium |

## 9. Recovery

| Control | What it gives | Confidence |
|---|---|---|
| **Kill switch** | One setting flips the wiki to read-only (`$wgReadOnly`) or to "trusted only edits"; documented, tested, no deploy needed | high (core setting) / low (switch design) |
| Rollback, Nuke and the clean-up script | Rollback reverts one user's consecutive edits on one page; Nuke deletes pages a user created; the clean-up script covers a whole account's history across pages, keeping legitimate later edits (§5.2) | high (core, bundled) / low (script) |
| Moderation circuit breaker and "reject all from user" | Queues new accounts during an attack; clears a farm's queue in bulk | high |
| Backups | Nightly encrypted DB dump plus `images/` to off-host storage; weekly XML dump; 7 daily, 4 weekly, 6 monthly | high (MediaWiki manual) / low (cadence) |
| **Restore drill** | Monthly automatic restore into a throwaway stack that checks what a restore must bring back, not just a page and an image: page revision history (restored and compared), user identities and their provider links, permissions and group rights, pinned `Agent:` revisions by hash, queued uploads still queued and still unreachable, `Review:` marks, and structured data (`Record:` rows matching the export version) | low (design) **GATE: one drill before launch** |
| Rebuild from code | The whole stack is the public repo plus secrets; a fresh host is a deploy, not a project | low (design) |

## 10. Detection, legal and privacy

### 10.1 Telemetry

Traces (MediaWiki's built-in OpenTelemetry config), JSON logs and Caddy access logs go to the colo SigNoz through the local collector. Alerts go to a moderators' Discord channel on: new-account rate, queue size, AbuseFilter hit rate, edit-rate spikes, 5xx rate, upload rejections, and any admin-rights change. IP addresses in logs are kept ≤ 30 days. *High (mechanism) / low (thresholds).*

### 10.2 Legal

| Item | Action | Confidence |
|---|---|---|
| DMCA safe harbour | Register a designated agent with the US Copyright Office ($6, renew every 3 years), publish a takedown and counter-notice page, act fast | high |
| CSAM | Written procedure: don't redistribute, take down and suppress, preserve for 1 year, report to the NCMEC CyberTipline, ban. No duty to scan; the queue and the account gates are the structural control | high (18 U.S.C. § 2258A) |
| Licence | Our own text under CC BY-SA 4.0; screenshots, icons and `Transcript:` pages are the rights holders' material, marked non-free with a rationale, and excluded from any CC BY-SA export or archive (they go out separately, without a licence grant). A takedown process is not a right to republish | high (licence facts) / decided (D-W23) |
| Privacy | Policy covering provider data received, IP retention, CheckUser, SigNoz, third parties (CAPTCHA, StopForumSpam) and account deletion | high (Breyer: dynamic IPs are personal data) |

Not legal advice. D-W12: the owner holds the admin and legal roles, including the DMCA agent registration; 2 to 4 Discord regulars become moderators with provider MFA required.

## 11. Extension set

The owner allowed any extension that enriches the wiki for human and agent readers and writers (D-W26), replacing the earlier "smallest set" rule. The full list, the screen each extension passes and the ruled-out list are in [information-architecture.md § 5](information-architecture.md#5-extensions). The security rules that still bind every choice:

- **No raw HTML or JavaScript from wiki users**: no Widgets, HTMLets or raw-HTML extensions. Gadgets come only from the repo.
- **Read the last three years of CVEs** and pin the fixed version. Cargo, Semantic MediaWiki, PageForms, TabberNeue, EmbedVideo, AbuseFilter, CheckUser and DiscussionTools all had 2025-26 CVEs. *Medium (aggregators).*
- **Bundled extensions** are patched by 1.47.x point releases; **third-party extensions** are watched one by one by the `upgrade-steward`.
- **Shell-outs** stay minimal: LuaSandbox instead of standalone Lua, no ffmpeg (TimedMediaHandler ruled out), SyntaxHighlight with line and byte caps.
- **Services an extension needs** (OpenSearch for CirrusSearch, the Chart renderer) run inside `wiki-internal` with no egress, and come in phase 2.
- **Settings that matter**: `$wgTemplateStylesAllowedUrls` limited to our own upload host; `$wgDPLRunFromProtectedPagesOnly = true`; `$wgTabberNeueParseTabName` off; `$wgRestrictDisplayTitle` on; `$wgOAuthMigrateUsersByUsername` false; temporary accounts off (Moderation does not work with them); EmbedVideo click-to-load consent on.
- **Never Lockdown for read secrecy**: its own page says content can leak. Nothing private goes on this wiki.

Our own upload re-encode hook stays. StopForumSpam remains optional (it shares data with a third party). *High (extension pages), low (the selection).*

## 12. Launch gates

The wiki does not open to the public until each of these is proven, with evidence recorded per gate in [launch-gate-evidence.md](launch-gate-evidence.md): the packet that builds it, the executable check, where the evidence lives, and the release manifest and configuration it passed against. Prototype results from P0 never satisfy a gate:

1. **Identity bound to provider ID**: a renamed provider account can't reach another wiki account (§4.2).
2. **Real client IPs** reach MediaWiki: one block hits one user, not everyone (§3.3).
3. **Egress allowlist**: from inside the FPM container, the game server, the colo LAN and the board are unreachable (§3.2).
4. **Upload pipeline**: a polyglot, an EXIF-laden JPEG, an SVG, a renamed PHP file and an oversize file are each refused or neutralised (§7).
5. **Rate limits active** (object cache configured) and checked with a scripted burst (§5.3, §8).
6. **Kill switch and one restore drill** done (§9).
7. **Privileged roles need provider MFA** (§4.3).
8. **Legal pages up**: DMCA agent, takedown, privacy, terms.
9. **Visual QA green**: the specimen set passes the 16-render matrix and every inspection, and the workflow checks pass ([visual-qa.md § 2](visual-qa.md#2-what-every-render-is-checked-for)).
10. **Agent pages locked and agents stoppable**: a test account cannot edit `Agent:` pages, the harness loads only pinned revisions by content hash ([agent-user-pages.md](agent-user-pages.md)), the publisher refuses an unapproved hash or a changed base revision and never commits merged content (the four race tests in [harness-design.md § 4](harness-design.md#4-the-content-pipeline)), every scripted account writes only where [harness-design.md § 5.1](harness-design.md#51-scripted-accounts-who-writes-what) allows, and the kill-switch script blocks every scripted account and revokes their credentials ([harness-design.md § 5](harness-design.md#5-live-wiki-powers)).
11. **node3 isolation**: the runner account cannot read the wiki VM's disk, and the VM cannot reach node3's management interface or the other VMs (§3.6).
12. **Feedback bot gated**: a `Feedback:` report becomes a GitHub issue only after a moderator accepts it; the issue body is written by the bot and quotes the report as data, the issue carries an untrusted-intake label that no dispatch accepts, and a test report containing instructions to the bot is filed verbatim as a quote, never acted on; and an edit to a packet body after its approval makes dispatch and the worker both refuse the packet, and an approval from an account without Write access is refused ([repo-slimming.md § 4.3](repo-slimming.md#43-guarding-it)).
13. **Queued uploads unreachable**: while a test upload waits in the queue, its original, its thumbnails and an older version of a replaced file all return 403 or 404 from the uploads host, including by direct hashed path (§7).
14. **Structured data has one writer**: P1's write tests pass ([information-architecture.md § 3.3](information-architecture.md#33-recommendation-bucket-with-the-seed-as-the-agents-fact-source)).

The owner chose to open public sign-up and editing on launch day (R5-4). There is therefore no read-only pilot: every gate above passes before the DNS record is created, not after. **Before launch, "no DNS record" is not access control**: anyone who knows the edge address can send `Host: wiki.cimmeria.app` with `curl --resolve`. Until launch the edge site for the wiki answers only an allowlist of tester addresses (or sits behind HTTP basic auth on the edge), and returns 403 to everyone else; launch removes that block in the same change that adds DNS.

## Sources

Research notes gathered 2026-12-05 (to be committed with this dossier as rewritten summaries). Primary sources read: MediaWiki manual pages (Security, $wgRateLimits, $wgAutoConfirmAge, Configuring file uploads, $wgCSPHeader, Handling web crawlers, Backing up a wiki, $wgOpenTelemetryConfig); extension pages for PluggableAuth, WSOAuth, Moderation, FlaggedRevs, AbuseFilter, ConfirmEdit, CheckUser, Nuke, AntiSpoof, StopForumSpam; WSOAuth source `src/WSOAuth.php` and PluggableAuth `includes/PluggableAuthLogin.php` (master); Discord and GitHub user API docs; ImageMagick security policy; Caddy `request_body` and `caddy-ratelimit`; US Copyright Office DMCA directory; 18 U.S.C. § 2258A; CJEU C-582/14.
