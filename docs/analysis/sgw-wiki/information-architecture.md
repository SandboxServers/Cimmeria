# SGW wiki: namespaces, page types, structured data and extensions

> **Type:** Explanation and proposal (interview round 3; nothing built)
> **Audience:** The owner, the wiki architect, `page-designer` and `data-steward`
> **Last updated:** 2026-12-05

The owner asked "What about namespaces and structured data? Only 10 page types?" (D-W27) and allowed "any extensions to mediawiki that enrich the experience for both human and agent readers and writers" (D-W26). This page answers all three.

Confidence tags: **high** means a documented MediaWiki behaviour or a count from the seed; **medium** means documented but not tried here, or a secondary source; **low** means design.

## 1. Namespaces

A namespace is a prefix with its own rules: who may edit, whether search shows it by default, whether pages count as articles, whether search engines index it. One wiki with namespaces was decided in round 1 (D-W2).

| Namespace (talk) | ID | Holds | Edit rule | Counts as content | Indexed |
|---|---|---|---|---|---|
| (Main) | 0 | Game reference pages: worlds, NPCs, items, abilities, missions, mechanics | Signed-in users; generated blocks bot-only | yes | yes |
| `Lore:` | 3000 | The SGW story and setting, labelled by source (SGW design, franchise, community) the way RS:LORE does | Signed-in users | yes | yes |
| `Guide:` | 3002 | Player guides for Cimmeria: getting started, levelling, walkthroughs. Opinion is allowed here and nowhere else | Signed-in users | yes | yes |
| `Transcript:` | 3004 | Dialog and mission text, generated from the seed (OSRS keeps transcripts in their own namespace) | Bot-only; humans comment on the talk page | no | yes (D-IA2) |
| `Data:` | 3006 | Bot-owned generated data pages (JSON or the structured-data store's own pages) | Bot-only (`editdata`) | no | no |
| `RE:` | 3008 | Reverse-engineering findings with evidence tiers and citations | Signed-in users; contributors patrol | yes | yes |
| `Dev:` | 3010 | Emulator development: per-system status, contributor guides, design-intent chapters (the bible drafts). **Facts about the live code are bot-generated from the repo** ([knowledge-management-review.md § 3.2](knowledge-management-review.md)) | Signed-in users around the bot-owned blocks | yes | yes |
| `Archive:` | 3012 | Summaries of 2006–2009 sources (dev blogs, FAQs, interviews, beta notes), each cited by Wayback URL, never copied | Signed-in users | yes | yes |
| `Update:` | 3014 | One page per Cimmeria server release, generated from the release notes | Bot-only plus human annotations below the generated block | yes | yes |
| `Agent:` | 3016 | Agent profiles, lessons and advice ([agent-user-pages.md](agent-user-pages.md)) | The publisher account and admins only (`editagentpages`); talk open | no | no |
| `Calculator:` | 3018 | Interactive calculators (damage, crafting, experience, Black Market fees) built from Lua modules and repo-owned gadgets over the structured data, the OSRS pattern (D-IA1, round 8) | Through the repo, like templates | no | yes |
| `Feedback:` | 3020 | Bug reports and suggestions from players without GitHub accounts; a moderator accepts a report and a bot files it as a GitHub issue and links back (D-IA1a) | Signed-in users; moderators triage | no | no |
| `Map:` | per extension | Interactive maps, if DataMaps is adopted (§ 5) | Through the repo (D-W14) | no | yes |
| `Project:` (built in) | 4 | Policies, the style guide's public copy, "How this wiki is written", the campaign archive | Admins and moderators; talk open | no | yes |
| `Template:`, `Module:`, `MediaWiki:` (built in) | 10, 828, 8 | Templates, Lua modules, interface and CSS | Only the sync bot and admins (D-W14, D-W15) | no | no |
| `Help:`, `Category:`, `File:`, `User:` (built in) | 12, 14, 6, 2 | As usual | As usual | no | yes |

Settings that carry the table: `$wgExtraNamespaces`, `$wgContentNamespaces`, `$wgNamespacesWithSubpages` (Guide, RE, Dev, Agent, Feedback, Project), `$wgNamespaceProtection` with custom rights for Data, Transcript, Update, Agent, Calculator, Template and Module, `$wgNamespacesToBeSearchedDefault` (Main, Lore, Guide) and `$wgNamespaceRobotPolicies` (`noindex` for Data, Agent and Feedback). Custom IDs start at 3000 by MediaWiki convention, even for the subject and odd for its talk namespace. *High (core settings), low (the list).*

**Why these and not more.** Every namespace exists because its pages have a different audience or a different edit rule from main-namespace reference pages. A topic that only needs grouping (for example "Goa'uld" or "Crafting") is a category, not a namespace.

### 1.1 Namespace audit

The owner asked for a second, wider look (D-IA1). The test for a namespace stays the same: a different audience, edit rule, index rule or lifecycle from the pages around it. Each audience was walked through in turn.

| Audience or angle | Candidate | Verdict |
|---|---|---|
| Players who want numbers | `Calculator:` | **Added** (owner). OSRS keeps calculators apart because they are tools, not articles, and are edited only through the repo |
| Players without GitHub | `Feedback:` | **Added** (owner). The Guild Wars wiki had one; ours feeds GitHub Issues through a moderator-gated bot |
| Player guilds | `Guild:` | Offered, not chosen. Guild pages go in `User:` subpages of a guild officer if wanted |
| New contributors and agents | `Draft:` | Offered, not chosen. The Moderation queue is off by default (D-W10), and agents draft in git |
| Community events | `Event:` | Offered, not chosen. Events are `Update:` pages or main-namespace pages in an events category |
| Translators | Translate extension's language subpages | Not needed: English only (D-IA1b) |
| Server hosts running their own Cimmeria | `Hosting:` | Folded into `Dev:` as a `Dev:Hosting/` subtree; same writers, too few pages for a namespace |
| Lore readers wanting franchise context | `Franchise:` | Folded into `Lore:` with the source label (SGW design / franchise / community) |
| Source records cited by many pages | `Source:` | Folded into `Archive:` (one page per source) plus a Bucket table of citations, so every page can cite by key |
| Black Market prices over time | `Exchange:` (OSRS) | Not needed: OSRS needs one page per price series; Bucket rows do that job, and live prices would be generated per the "Delete the Wiki" rule |
| Navigation hubs | `Portal:` | Not needed: Citizen's main page and main-namespace hub pages do it |
| Protocol reference | `Protocol:` | Folded into `RE:` as a generated `RE:Protocol/` subtree, since `docs/protocol/` now generates from code (D-S7a) |
| Live player profiles (armoury) | `Character:` | Not now: it would publish player data from the live server; a privacy decision first |
| Extensions' own namespaces | `Bucket:` (9592), `Module:`, `Gadget:`, `Gadget definition:`, `TimedText:` (not installed) | Created by their extensions; protected to admins and the sync bot |

The final list has eleven custom namespaces plus `Map:`. *Low (judgement); high for the OSRS and Guild Wars precedents.*

**The evidence tiers cross namespaces.** A main-namespace ability page states what the client's data says (CME's cooked data, or `RECONSTRUCTED` where it comes from the Giza seed), what Cimmeria does today (`CIMMERIA`, "as of <date>"), and links to the `RE:` page that proves a mechanic. The style guide's four tiers apply everywhere ([writing-and-design.md](writing-and-design.md)).

## 2. Page types: 55 in 8 families, not 10

The ten layouts in [writing-and-design.md § 6](writing-and-design.md#6-recommendations-for-the-sgw-wiki) were the high-traffic core. The seed supports many more. Every type below gets an article-type template (infobox plus section skeleton), a TemplateData schema, a structured-data table when it has data, and a one-page layout guide in `docs/style/`. The source column names the seed tables that feed the generated block.

### 2.0 Page status labels

*Added 2026-12-05 after the third review.* Every page shows exactly one of four states, and the state is a required parameter of every article-type template, so a page without one fails the W4 workflow checks ([visual-qa.md](visual-qa.md)). The four are kept apart on purpose, because the same fact can be true in one and not another:

| State | Label on the page | What it says |
|---|---|---|
| **Historical SGW evidence** | "Historical SGW evidence" | What the 2006–2009 game, design or archive recorded, with its source and date. Not a claim about today's server |
| **Cimmeria reconstruction** | "Cimmeria reconstruction" | What Cimmeria's emulator rebuilds from the seed, client data or RE, with its evidence tier and provenance fields ([data-provenance-and-credits.md](data-provenance-and-credits.md)) |
| **Current development** | "Current development" | Work in progress on the default branch, not in a tagged release. Says so beside the commit it reflects |
| **Released and validated** | "Released and validated" | In a tagged release, with the release tag and the validation evidence named (a test, a lab run or a colo observation, each with its date) |

Versioning follows the rules already in the dossier, not a second scheme. A generated block is stamped with its exact source commit ([§ 2.8](#28-emulator-research-and-project), and the versioned export in W4 of [README.md](README.md#order-of-work)). A status value carries its six S8 states as separate fields, and each deployed or observed value carries the time it was read ([repo-slimming.md § 5](repo-slimming.md#5-order-of-work), S8). "Released and validated" needs both a release tag and the evidence; a page that has only one of them is "Current development" or "Cimmeria reconstruction". Colour is never the only signal of the state ("Don't convey information by colour alone", [writing-and-design.md](writing-and-design.md)). *High (the dossier's existing rules, cited), low (the four-way split).*

### 2.1 World

| Type | Namespace | Source in `db/resources/` | Notes |
|---|---|---|---|
| World (planet) | Main | `Worlds`, world list | Gate address, zones, level range, factions present |
| Zone or area | Main | `Worlds` regions, `Events` point sets | Sub-location of a world |
| Instance | Main | `Worlds`, `Missions` | Instanced spaces |
| Stargate address | Main | World gate data | One page per address, with the glyphs as images drawn by us (no client art) |
| Ring transport | Main | `ring_transport_regions` | Where each ring set connects |
| Point of interest | Main | `Events` paths and point sets | Landmarks, camps |
| Interactive map | `Map:` | Spawn points, regions | If DataMaps is adopted (§ 5) |

### 2.2 People and factions

| Type | Namespace | Source | Notes |
|---|---|---|---|
| Faction | Main | `EFaction`, content | SGU, Praxis, and the NPC factions |
| Race | Main | `racial_paradigm`, archetypes | Playable and NPC races |
| Archetype (class) | Main | `archetypes`, `archetype_ability_tree` | Soldier, Commando and the rest |
| Discipline | Main | `disciplines` | Archetype specialisations |
| NPC | Main | `entity_templates_*`, `speakers`, `dialogs` | Named non-player characters |
| Vendor | Main | `item_lists`, `item_list_prices` | NPC subtype with a stock table |
| Trainer | Main | `trainer_abilities`, `trainer_ability_lists` | NPC subtype with a training table |
| Creature family | Main | entity templates, `EMobRank` | Groups mob variants; one page per family, not per spawn |
| Boss | Main | entity templates, loot | Named elite enemies |
| Franchise character | `Lore:` | Archive and franchise sources | Characters from the shows who appear or are referenced |

### 2.3 Abilities and combat

| Type | Namespace | Source | Notes |
|---|---|---|---|
| Ability | Main | `abilities`, `ability_sets` | About 2,100 rows |
| Ability tree | Main | `archetype_ability_tree` | Per archetype |
| Effect (buff, debuff, state) | Main | `effects`, `effect_nvps` | Linked from abilities and items |
| Damage type | Main | `EDamageType`, `EMitigationType` | Short reference pages |
| Stat | Main | `EStats` | What each stat does, with formula status |
| Ammunition type | Main | `ammo_*` tables | Ammo and its modifiers |
| Combat mechanic | Main | `RE:` findings, server code | Cover, threat, hit and crit, duels; explainer pages with the evidence tiers |

### 2.4 Items and economy

| Type | Namespace | Source | Notes |
|---|---|---|---|
| Item | Main | `items` | About 6,000 rows; one infobox with subtypes (weapon, armour, consumable, component) |
| Container | Main | `containers` | Bags and banks |
| Blueprint | Main | `blueprints`, `blueprints_components` | Crafting recipes |
| Applied science | Main | `applied_science` | The crafting skills |
| Deployable | Main | `deployables` | Turrets and placed objects |
| Loot table | Main | `loot_tables`, `loot` | Usually shown as a section on the NPC and item pages; a page only for shared tables |
| Currency and economy | Main | `EGiveCashTag`, Black Market enums | Naquadah, the Black Market, mail costs |

### 2.5 Missions and story

| Type | Namespace | Source | Notes |
|---|---|---|---|
| Mission | Main | `missions`, `mission_steps`, `mission_objectives`, `mission_rewards` | About 1,000 rows |
| Storyline | Main | `Content` chains | Ordered mission chains and arcs |
| Dialog transcript | `Transcript:` | `dialogs`, `dialog_screens` | Generated; D-IA2 |
| Minigame | Main | minigame data, `Dev:` status | The hacking and science minigames |
| Lore article | `Lore:` | Archive sources, dialog | Setting and backstory with source labels |

### 2.6 Interface and social

| Type | Namespace | Source | Notes |
|---|---|---|---|
| Game system | Main | `Social` enums, server docs | Groups, organisations (guilds), mail, contacts, trade, duels, Black Market |
| Slash command | Main | the client's slash-command registry | 256 command classes in the client; one list page plus pages for the important ones |
| Interface window | Main | client UI research | What each window does; screenshots under the fair-use policy (D-W7) |
| Glossary term | Main | style guide | Short definitions, also used by the Popups preview |

### 2.7 History and sources

| Type | Namespace | Source | Notes |
|---|---|---|---|
| Archive source | `Archive:` | Wayback captures of the official site and forums | Summary and citation, never a copy |
| Development timeline | `Archive:` | Secondary history (E3, E4 in the inventory) | CME, the 2009 beta, receivership |
| Person | `Archive:` | Public credits only | Developers in their public roles; nothing about private lives |
| Media gallery | Main | Our own screenshots | Under the fair-use file policy |

### 2.8 Emulator, research and project

| Type | Namespace | Source | Notes |
|---|---|---|---|
| Server release | `Update:` | Release notes | Generated |
| System status | `Dev:` | `project-status.md`, gap analysis | One page per game system: works, partial, missing, with the date |
| RE finding | `RE:` | `docs/reverse-engineering/findings/` | Evidence tier and citation per claim |
| Protocol message | `RE:` | The Rust name tables and `.def` files | Generated from code (D-S7a); the repo tables are removed in S9b |
| Entity type | `RE:` | `entities/defs/` | Generated from the `.def` files |
| Design-intent chapter | `Dev:` | `docs/drafts/spec/` | The bible chapters |
| Contributor tool | `Dev:` | The tools catalogue | How to use each public tool |
| Player guide | `Guide:` | Hand-written | Opinion allowed |
| Policy and help | `Project:`, `Help:` | Hand-written | Including "How this wiki is written" |
| Agent page | `Agent:` | [agent-user-pages.md](agent-user-pages.md) | |
| Disambiguation, list, index | Any | Generated or hand-written | Lists are generated from the data store wherever possible |

**Rule for family 2.8.** A page that describes Cimmeria as it is today (system status, protocol, entity types, releases) gets its facts only from a generated block stamped with the source commit. Hand-written text explains; it never states what the code does. Hand-maintained descriptions of a live system go stale the moment the code changes (the "Delete the Wiki" talk at GitHub Universe 2026), and agents query the repo, not the wiki, for that truth. *Low (judgement).*

Status banners and lifecycle templates (the GW2W pattern) apply to every type: `{{Unimplemented}}` for content that exists in the data but not in Cimmeria, `{{Cut content}}` for content the 2009 game never shipped, `{{Cimmeria behaviour}}` for behaviour that differs from the design. *High (seed tables listed; the counts from local-inventory), low (the type list).*

**What decides whether a type gets pages at launch** is decided: R5-5. Defining a type costs one template and one layout page; filling it is a content campaign.

### 2.9 Source registration

Every source the wiki may draw on (the research library and its 23 revisions (23 is the third review's count, not verified in this repo; correct at import), the recovered NPC workbooks, interview logs, recordings, screenshots, concept art and dialogue transcripts) has one row in [source-register.md](source-register.md): where it is kept, whether it is public or private, its rights tier, its import status and whether it is hosted at all. Transcripts and historical assets get a rights review before any public import, and no client files are rehosted.

## 3. Structured data

### 3.1 What it must do

| Need | Who needs it |
|---|---|
| Store one row per ability, item, NPC, mission and so on, written only by the import bot | Every generated page |
| Query rows from templates: "every item this vendor sells", "every ability in the Soldier tree", "every mission in Agnos" | Lists, navboxes, infobox cross-links |
| A query API that agents can call to answer questions and check facts without scraping pages | The fact-checker, the drafters, outside tools |
| Survive humans editing the prose around it | The hybrid model (D-W15) |
| Work on MediaWiki 1.47 and be maintained | Upgrades |

### 3.2 The options (web research, 2026-12-05)

| | Bucket | Cargo | Semantic MediaWiki |
|---|---|---|---|
| Version | 2.1.1, **beta**; MW 1.45+ | 3.9.5 (November 2026); MW 1.42+ | 7.4.1 (November 2026); MW 1.43+ |
| Proof it runs on 1.47 | **Running on MW 1.47.0 with Citizen 3.25.1** at starcitizen.tools, Citizen's home wiki | Master is kept backward-compatible; no 1.47 site found | Not confirmed (its site refused automated reads) |
| Model | One SQL table per bucket, schema as a JSON page in the `Bucket:` namespace, written and read only from Lua | Templates declare tables; `#cargo_store` and `#cargo_query`, with joins | Properties, subobjects and concepts; `#ask` with inference |
| Query API for agents | Lua; `action=bucket` exists but its authors say third-party use is "not yet recommended" | `action=cargoquery`, documented for outside scripts, 5,000-row cap | `action=ask` and `action=askargs` |
| Security, last 3 years | None found (young code) | Two SQL injections (CVE-2025-62655, CVE-2026-58521) and a stored XSS (CVE-2025-62671) | Two XSS (CVE-2025-61682, CVE-2025-10354) |
| Database | **Tested only on MySQL**; MariaDB "may work" | Any MediaWiki database | Any; optional Elasticsearch store |
| Big game wikis using it | RuneScape and OSRS (migrated from SMW), Star Citizen | Terraria (a wiki.gg fork), most wiki.gg wikis | Guild Wars 2 |
| Write cost | Skips unchanged rows | Plain SQL | Weird Gloop measured SMW's repeated writes at about 75% of their database writes, which is why they left it |

*High for versions and who runs what (official pages, `Special:Version` and siteinfo reads); medium for the CVE list (aggregators); the pages were read through a summarising fetcher, so every version is re-checked before pinning.*

### 3.3 Recommendation: Bucket, with the seed as the agents' fact source

**Bucket, conditionally** (D-IA3, revised after the [design review](design-review.md)). It is the only one seen running on 1.47 with our skin, the two biggest game-wiki operators moved to it from SMW for performance, and its data model (one flat table per page type) matches the import bot's output. *Low (judgement).*

**What `editbucket` does not do.** The right protects only the schema pages in `Bucket:`. Rows are written by `bucket.put()` from Lua while a page is parsed, in every namespace listed in `$wgBucketWriteEnabledNamespaces`, which by default is Main, User, Project, File, Help and Category. Any editor of a page in those namespaces can call a writing module with arguments they choose, so the import bot is **not** the only writer by default. Its README also says "We strongly recommend not using Bucket in production yet". *High (`extension.json` and README).*

Bucket is adopted only if the build's first proof (P1 in the [README](README.md#order-of-work)) shows this architecture holds:

1. `$wgBucketWriteEnabledNamespaces` enables one namespace only: a bot-owned source namespace (working name `Record:`, kept separate from `Data:`'s JSON pages) whose pages hold the canonical records, protected so that only the import bot can edit, move or restore them (the `editrecord` right; the account matrix is in [harness-design.md § 5.1](harness-design.md#51-scripted-accounts-who-writes-what)). No human, model or other scripted account writes there; reviewed marks live in a separate bot-only `Review:` namespace that is not a Bucket write namespace. `Record:` and `Review:` are working namespaces beside the 11 in § 1, `noindex` and not counted as content.
2. Article templates and modules only read. No module reachable from an editable namespace calls `bucket.put()`.
3. No template argument chooses which record is written (no identity substitution).
4. Tests show a non-bot user cannot change a row by any of: editing a page, calling a module, moving a page, restoring a deleted revision, or forcing a reparse (null edit, purge, template change).
5. Write isolation is not enough to qualify a store for production. P1 also runs, on the chosen database: a full import, a rebuild of every row from the `Record:` pages, a schema upgrade between two Bucket commits, and a backup and restore that gives back identical rows.

If any test fails, the store is not Bucket. *High (requirement), low (whether Bucket meets it).*

Its other weak points, and the answers:

| Weakness | Answer |
|---|---|
| Beta | Pin the commit; P1 runs the specimen set and the write tests before any content is imported. Cargo is the fallback, and it is **a migration, not a module swap**: `Module:Data` hides the read side, but Cargo's tables are declared and filled by templates (`#cargo_declare`, `#cargo_store`) with their own protection model, so the write path, the schema pages, the write tests and the agents' query tools all change |
| The external query API is not stable | Agents do not need the wiki's store to check facts. The seed in `db/resources/` is the source of truth; the import bot also publishes its export as versioned JSON (one file per page type) beside each release. Fact-checkers query that export; the wiki store only renders it. The MediaWiki MCP server's Bucket pack is used read-only for "what does the wiki currently say" |
| Tested only on MySQL | D-IA5: run the wiki database on MySQL 8.4 LTS instead of MariaDB, or test Bucket on MariaDB 11.4 in P1 and switch only if it fails |

Bucket's namespace is `Bucket:` (ID 9592, JSON content model). It replaces the `Data:` row in § 1 for schemas; `Data:` stays for `.tab` and `.map` JSON pages used by Chart and DataMaps.

### 3.4 Agent-facing data, beyond the store

| Surface | What it gives an agent | Source |
|---|---|---|
| **TemplateData** (`action=templatedata`) | The parameters of every template, so an agent writes a valid call instead of guessing | Bundled |
| **ShortDescription** (`{{SHORTDESC:}}`, in the Action and REST APIs) | A one-line summary of every page | Citizen's author maintains it |
| **TextExtracts** (`prop=extracts`) and **PageImages** | A cheap plain-text lead and image for any page, without parsing HTML | Bundled |
| **Disambiguator** (`__DISAMBIG__`) | Agents skip disambiguation pages | WMF |
| **Linter** (`Special:LintErrors`) | A ready-made clean-up queue from Parsoid | Bundled |
| **Extension:OAuth**, owner-only OAuth 2 consumers | One consumer per agent: its own grants, its own revocation, its own change tag | WMF; self-service, no approval needed |
| **MediaWiki MCP server** (ProfessionalWiki, MIT) | About 63 tools, a per-wiki read-only mode, an SSRF guard, a Bucket pack | Pinned commit; read-only for every agent except the writer accounts |
| **The seed export** | Ground-truth rows with stable IDs | Our import bot (§ 3.3) |

*High (extension pages), low (the export design).*

## 4. MediaWiki features to use

The owner asked to use everything MediaWiki offers that helps carry the information (D-W26). Core features, most of which cost nothing to turn on:

| Feature | Use on this wiki |
|---|---|
| **Subpages** | `Guide:Leveling/Soldier`, `Agent:Writer/Lessons`, `RE:Combat/Hit roll` |
| **Categories and CategoryTree** | Every page type adds its categories through its infobox; humans never add type categories by hand |
| **Templates, Lua modules, TemplateStyles** | Infoboxes and navboxes in Lua (agents write testable Lua, not nested ParserFunctions); per-template CSS without granting site-CSS rights |
| **Transclusion and `<onlyinclude>`** | Shared sections such as "How evidence tiers work" written once and shown on many pages |
| **Cite** (`<ref>`, named references, reference groups) | Separate groups for `[archive]`, `[re]` and `[seed]` sources, so readers see where each claim comes from |
| **Redirects** | Every alternative name, internal ID and common misspelling redirects to the page; the import bot creates the ID redirects (`Item:12345`-style search hits) |
| **Display titles and short descriptions** | Proper casing and a one-line summary on every page |
| **Interwiki prefixes** | Short links to Wayback captures, the GitHub repo and issues, and the Stargate fandom wiki |
| **Special pages** | Wanted pages, dead-end pages, Linter errors and unused files as standing clean-up queues for the maintenance agents |
| **Watchlists, Echo, Thanks** | Moderators watch high-risk pages; contributors get mentions and thanks |
| **DiscussionTools** | Reply and topic tools on talk pages, including `Agent talk:` |
| **Change tags** | `ai-agent`, `import-bot`, `sync-bot` and per-filter tags, so every edit's source is filterable |
| **Page protection and namespace protection** | Bot-owned namespaces and the main page locked; everything else open |
| **Gadgets** | Opt-in reader tools (a gate-address dialler, a stat calculator) written as reviewed JavaScript from the repo, never by wiki users |
| **Reviewed mark** (built, not an extension) | A "reviewed" badge for a revision a human checked. When a moderator marks the revision patrolled, the publisher mirrors that patrol-log entry, recording the page id, revision id, content hash and reviewer in the bot-only `Review:` namespace (JSON pages, not a Bucket write namespace; [harness-design.md § 5.1](harness-design.md#51-scripted-accounts-who-writes-what)); a read-only template shows the badge only while the page's current revision is that revision, so any later edit removes it. It means **"this revision's text was reviewed"**, not "the page as rendered was reviewed": templates and data can change what a page shows without a new revision, and the badge's tooltip says so. ApprovedRevs is not used: it serves the approved revision at the page's main URL instead of badging the latest (see § 5) |
| **Main page as a portal** | Gate-address-style navigation tiles per family in § 2 |

## 5. Extensions

### 5.1 The policy

D-W26 replaces the earlier "smallest set" rule. Any extension that helps readers or writers may be added, if it passes the screen:

1. It runs on the pinned MediaWiki version (proof from a live wiki or the extension's own tested-versions line).
2. It adds **no way for wiki users to inject raw HTML or JavaScript**. That rule from [security-design.md § 3.4](security-design.md) stays; Widgets, HTMLets and raw-HTML extensions remain out.
3. Its last three years of CVEs are read and the fixed version is pinned.
4. It has a maintainer, or we accept forking it.
5. Its infrastructure (a service, a binary it shells out to) fits on the VM and inside the egress allowlist.
6. It survives the visual-QA matrix ([visual-qa.md](visual-qa.md)) on the specimen set.

Every extension is pinned to a commit in the wiki repo, and the `upgrade-steward` agent re-runs the screen on each bump.

### 5.2 The proposed set

Bundled with MediaWiki (patched with core point releases):

| Extension | Why |
|---|---|
| Scribunto with **LuaSandbox** | Lua modules; LuaSandbox runs in-process instead of shelling out |
| TemplateData, TemplateStyles, ParserFunctions | Template schemas, scoped CSS, logic. `$wgTemplateStylesAllowedUrls` set to our own upload host only |
| Cite, CiteThisPage | Sourcing |
| VisualEditor, DiscussionTools, CodeMirror, WikiEditor | Editing for humans; CodeMirror 6 lints wikitext, Lua and JSON |
| Echo, Thanks, CategoryTree, Gadgets, InputBox | Community and navigation |
| TextExtracts, PageImages, MultimediaViewer, PdfHandler | Summaries, lead images, a lightbox |
| SyntaxHighlight | Packet dumps and Lua on `RE:` and `Dev:` pages; line and byte caps set |
| Linter, ReplaceText, Nuke | Clean-up queues, site-wide renames (sysop-only), mass removal of a spammer's pages |
| AbuseFilter, CheckUser, ConfirmEdit, SpamBlacklist, TitleBlacklist, OATHAuth, LoginNotify | Anti-abuse ([security-design.md § 5](security-design.md)) |

Added:

| Extension | Why | Notes |
|---|---|---|
| **Citizen** (skin) | D-W21 | 3.25.1 runs on 1.47 |
| **Bucket** | Structured data (§ 3) | Beta, and conditional on the P1 write tests (§ 3.3); D-IA3, D-IA5 |
| **ShortDescription** | One-line summaries for readers, search and agents | Maintained by Citizen's author |
| **Popups** | Hover previews of pages and references | Runs with Citizen on 1.47 |
| **RelatedArticles** | "Related pages" footer | Needs CirrusSearch for good results |
| **TabberNeue** | Tabs for variants (an item's ranks, an ability's levels) | Two 2025 XSS CVEs, fixed; pin the latest; `$wgTabberNeueParseTabName` off |
| **DataMaps** | Interactive zone maps with marker layers, built on bundled Leaflet; used by other game wikis | Beta. Map images must be our own renders or screenshots under the file policy (D-W7) |
| **DynamicPageList4** | Lists generated from categories where Bucket does not apply | `$wgDPLRunFromProtectedPagesOnly = true`; DPL3 does not run on 1.44+ |
| **Disambiguator** | Marks disambiguation pages for readers and agents | |
| **WikiSEO** | OpenGraph and schema.org metadata so shared links show a card | Needs the job queue; avoid its duplicate `og:image` with PageImages |
| **CirrusSearch**, Elastica, AdvancedSearch | Real search, "more like this", regex search for maintenance | Needs OpenSearch 2.x or 3.x: a Java service with 1 to 2 GB of memory on the VM. Phase 2 if the VM is tight; core search works until then |
| **EmbedVideo** (StarCitizenWiki fork, 4.2.0 or later) | Archived trailers and dev diaries from YouTube or archive.org, click-to-load so nothing third-party loads until the reader asks | Stored XSS in 4.0.0 and earlier |
| **UrlShortener** | Short links and QR codes for Discord and in-game chat | Own domain only |
| **Extension:OAuth** | Per-agent credentials (§ 3.4) | Owner-only OAuth 2 consumers |
| **PluggableAuth, WSOAuth** | Discord and GitHub sign-in (D-W3) | Already in [security-design.md § 4](security-design.md); `$wgOAuthMigrateUsersByUsername` stays false |
| **Moderation**, AntiSpoof, CrawlerProtection | Anti-abuse | Moderation does not work with temporary accounts, which stay off |
| **Chart** with JsonConfig | Charts from `Data:*.tab` pages (XP curves, drop rates) | Needs MW 1.47 and a Node renderer service; phase 2 |

### 5.3 Ruled out

| Extension | Why not |
|---|---|
| Widgets, HTMLets, any raw-HTML extension | Lets wiki users run JavaScript ([security-design.md § 3.4](security-design.md)) |
| Graph | Archived; WMF switched it off on 2023-04-19 over XSS in its Vega libraries. Chart replaces it |
| DynamicPageList3 | Does not run on 1.44 or later |
| Variables, Arrays | Keep state across a parse, which breaks under Parsoid (the 1.47 default) and parallel parsing. Use Lua instead |
| FlaggedRevs | Its own page advises against production use. The reviewed mark in § 4 instead |
| ApprovedRevs | "The approved revision is the one displayed when users view the page at its main URL" (its own page); no setting shows the latest revision with a badge. Readers must see live edits, so the reviewed mark in § 4 is built instead |
| Kartographer | Needs our own OpenStreetMap tile server; game maps are not world maps. DataMaps instead |
| MobileFrontend | Citizen is responsive; MobileFrontend assumes the Minerva skin, and starcitizen.tools runs without it |
| Semantic MediaWiki, Cargo, PageForms | Second structured-data stores; one store only (§ 3). Cargo is the fallback |
| Lockdown for read restriction | Its own page says it may leak content; nothing private goes on a public wiki at all |
| CookieWarning in GeoIP mode | Sends visitor IPs to a third party. The wiki sets no non-essential cookies, so it needs no banner |
| TimedMediaHandler | Needs ffmpeg and transcoding job runners on the VM, and conflicts with EmbedVideo. Video stays on archive.org and YouTube |
| Math with Mathoid | The hosted endpoint closed in November 2026; native mode if formulas are ever needed |

*High (each extension's own page or a live wiki's `Special:Version`), medium (CVE details from aggregators), low (the selection).*

### 5.4 Upgrade risks specific to 1.47

- **Parsoid is the default parser for page views.** Every template and module is tested under Parsoid in the specimen set; `$wgUseParsoidParser = false` is the emergency fallback. *High (release notes).*
- **PHP 8.3 and MariaDB 10.11 or later** (or MySQL, D-IA5) are the floor. *Medium for PHP (not tied to 1.47 by name), high for the database.*
- Third-party extensions do not get fixes from core point releases. The `upgrade-steward` agent watches each one's repository and security advisories. *High.*

## 6. Decisions for the owner

| ID | Decision | Options | Recommendation |
|---|---|---|---|
| D-IA1 | Namespace list | As § 1 / fewer (fold `Transcript`, `Update`, `Archive` into Main) / more | **Decided (round 8):** § 1 plus `Calculator:` and `Feedback:`, after the audit in § 1.1 |
| D-IA2 | Dialog transcripts | Full generated transcripts / summaries only | **Decided (round 8): full transcripts**, indexed, with the takedown process ready. Dialog text belongs to the rights holders; OSRS's practice is a precedent, not a licence |
| D-IA1a, D-IA1b | Player feedback; languages | See [interview-log.md](interview-log.md#round-8-every-open-decision-2026-12-05) | **Decided:** `Feedback:` with a moderator-gated bot to Issues; English only |
| D-IA3 | Structured-data store | Bucket / Cargo / Semantic MediaWiki | Bucket, behind a `Module:Data` wrapper, **only if P1's write tests pass** (§ 3.3). Cargo otherwise, as a planned migration. *Revised 2026-12-05 after the [design review](design-review.md); the owner confirms* |
| D-IA5 | Wiki database engine | MySQL 8.4 LTS / MariaDB 11.4 (test Bucket first) | Test Bucket on MariaDB in P1; MySQL if it fails |
| D-IA6 | Extension set | As § 5.2 / smaller / larger | As § 5.2, with CirrusSearch and Chart in phase 2 |
| D-IA4 | Page types | All 55 defined, filled by campaign / only the launch set defined | All defined; launch content decides what gets filled first |
