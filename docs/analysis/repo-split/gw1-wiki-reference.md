# Guild Wars 1 wiki: design reference for the Cimmeria wiki

> **Source:** pages fetched 2026-12-05 from wiki.guildwars.com in headless Chromium; all 9 returned 200. These findings replace any "unverified, from memory" claims about the GW1 wiki in [README.md](README.md).
> **Pages read:** Main_Page (rendered and `action=raw`), Guild_Wars_Wiki:Formatting, Formatting/Skills, Formatting/NPCs, Formatting/Quests, Healing_Breeze, Template:Skill_infobox (`action=raw`), Category:Notice_templates.
> **Not read:** the stub and notice categories themselves. Only "Quest stubs" is named.

## A. Main Page

The page is built entirely from templates: `{{latest update}}`, `{{Special events calendar}}`, `{{Main page header}}`, then seven `{{Main page box}}` blocks and a calendar.

1. **Featured article** (double-width): transcludes `Main Page/featured article`, and links to the Featured pages project and Previously featured.
2. **Latest in-game activities**: transcludes `Main Page/activities`. It shows today (Nicholas Sandford, Vanguard, Wanted, Zaishen Mission/Bounty/Combat/Vanquish), this week (Nicholas the Traveler, weekly bonuses) and this month (Flux).
3. **Game basics**: FAQ, ask a game or wiki question, Abbreviations/Index/Glossary; Characters (creation, Professions, Attributes, Skills, Elites, Builds); Running the game (Controls, UI, Mechanics, Emotes, Special commands); Guilds.
4. **Gear and equipment**: the Weapons, Armor, Items and Inventory hubs.
5. **News, events, and more**: Game updates (latest date from a `#dpl` query), What's new, `{{Upcoming Events}}`, fansites and community events, `{{NUMBEROFARTICLES}}`, Policies, Recent changes, GW2/GW3 interwiki.
6. **PvE**: Overview, Locations, Lore, NPCs (services, heroes, henchmen, pets, foes, bosses), Hard mode.
7. **PvP**: Overview, Arenas, Tournaments, Alliance Battles, Competitive and Challenge missions, Great Temple of Balthazar.
8. A month calendar, and a footer saying changes are proposed at `Main Page/editcopy`.

Each box's icon changes with the seasonal `#var:Special event`.

**Why it works as an entry point**
- The boxes follow the reader's questions in order: what's new, how to play, gear, where to play.
- Each box is one level of `;hub : links`, so every topic is one click away.
- The changing parts are transcluded subpages and automatic queries, so the layout never needs editing.
- Help and editor links sit next to the content.
- Front-page changes go through a proposal page.

## B. Template families

- **Main page:** Main page header, Main page box, latest update, Special events calendar, Upcoming Events, Special events month/main page month.
- **Infoboxes:** Skill, NPC, Quest. Documentation lives on `/Documentation` subpages, in Category:Infobox templates.
- **Stubs:** skill-stub, npc-stub, quest-stub. Each says when it can be removed.
- **Skill helpers:** Skill progression, `gr` (value at 0 and 15 points, shown as 4...8...9), skill icon, monster skill icon, pvpversion/pveversion, AI behavior, Skill history, Unchanged skill history.
- **NPC helpers:** NPC location (also categorizes), NPC statistics, battle quotes, Artisan materials offered, STDT, spoiler.
- **Quest helpers:** Offer dialog, Standard prerequisites, profession icons.
- **Notice templates** (73, plus 8 license templates):
  - Content state: Anomaly, Bug, Cleanup, Constantly evolving, Disputed, Draft, Future feature, Historical content, Prerelease historical content, Incomplete list, Outdated info, Rewrite, Stale, Unimplemented content, Under Construction, WorkInProgress, Quest placeholder, Obsolete build, Sic, Source, Spoiler, Warning.
  - Navigation: Dablink, Disambig, Otheruses, Redirect, Mergesource, Moved.
  - Meta: Policy, Guideline, Formatting guideline, Shortcut box, Temp protected, Sandbox, Notice.
  - Provenance: ArenaNet article, Anet artist/employee, Attribution, Unofficial, ULore, Bot.
  - Guild: Guild, Guild cleanup, Historical guild, Inactive guild, Guild translation needed.
  - Talk-page state: Resolved, Unresolved, Old suggestion page, Do not feed.
- **Formatting guides** are grouped as:
  - General: formatting, abbreviations, article names, categories, images, infoboxes, redirects, templates.
  - Environment: cinematics, locations, dungeons, interactive objects, missions, NPCs, quests, regions.
  - Character: builds, guilds, professions, skills, effects, bounties, titles.
  - Item: items, armor art, weapons, unique weapons.

## C. Section order per article type

**Skill**
1. skill-stub, then pvp/pve version.
2. Skill infobox: id, name, campaign, profession, attribute, type, elite, costs, description, concise description.
3. Skill progression.
4. Acquisition, in a fixed method order: Skill quests, Skill trainers, Hero skill trainer, Profession changer, Signet of Capture. Each method is grouped by campaign, and skill tomes are never listed.
5. Related skills, with explicit include and exclude rules.
6. Notes, Trivia and See also, all optional.

The Healing Breeze page matches this order.

**NPC**
- Header: npc-stub, then `__NOTOC__` on the same line as `{{NPC infobox}}`, then the intro.
- Body, in order:
  1. Locations
  2. Missions
  3. Quests (given / involved in)
  4. Recruitment (heroes)
  5. Skills
  6. Armor ratings (foes; hard-mode values in parentheses)
  7. Armor (heroes)
  8. Evaluation (henchmen)
  9. Dialogue
  10. Quotes > Battle quotes
  11. Special sections (Armor sets, Collector items subpage, and so on)
  12. Items dropped
- Footer: Notes, Trivia, categories.

**Quest**
1. quest-stub.
2. Quest infobox: id, flags, given by/at, region, campaign, part of, preceded/followed by, type, map.
3. Overview.
4. Quest information: Requirements, Objectives (verbatim), Early benefits, Reward, Environmental changes.
5. Walkthrough > Skill recommendations.
6. Interactive objects.
7. NPCs > Allies / Charmable animals / Foes > Bosses. Levels are written as `## (##hm)`.
8. Dialogue > Initial (Offer dialog) / Intermediate / Reward.
9. Notes, Trivia, categories.

## D. Unverified, outdated and maintenance markers

- Stubs carry their own removal criteria. For example, the skill stub goes once description, progression and acquisition are done.
- Notices cover the content's state: Disputed, Outdated info, Stale, Cleanup, Rewrite, Incomplete list, Draft, WorkInProgress, Future feature, Unimplemented content, Historical content, Source, Sic, Unofficial.
- Rules about unknowns:
  - "Avoid adding unconfirmed skills."
  - An unknown infobox field is **left out**, never filled with "Unknown" or "?".
  - A boss skill list confirmed with a Signet of Capture gets a dated "Skills SoC confirmed" note on the talk page.
- The Skill infobox assigns every category from its parameters. That includes maintenance categories such as "Skills missing concise description", and fallbacks such as Untyped, Common and No Attribute.
- Guideline pages carry an "accepted guideline, seek consensus" banner, and the index marks guides still under review.

## E. Style rules

- Guides are recommendations, and the general guide wins on conflict.
- Leave out empty sections, and strip template comments.
- Transcribe in-game text verbatim, with exact punctuation. Bold what the game highlights; put dialogue in italics and double quotes.
- Don't bold the page's own subject. Link only the first interesting term. Use `{{gr}}` for variables.
- No first person and no opinions.
- Use fixed sort orders: storyline, then alphabetical, then by profession.
- Mark spoilers with `{{spoiler}}`.
- Images are about 150 px for NPCs and 250 px for quests.
- Put `__NOTOC__` on short pages.
- Write infobox parameters in the documented order.
- Use `GWW:XXX` shortcut aliases.

## F. Patterns to reuse for the Cimmeria wiki

1. **A front page built from boxes.** Generated or transcluded subpages (latest build or status, featured page, active campaign and blockers) sit above stable hub boxes, and front-page changes go through a proposal page.
2. **One formatting guide per article type** (opcode or message, entity type, ability, mission, NPC or spawn set, subsystem, ADR, RE finding, lab evidence). Each comes with a commented copy-paste skeleton, a fixed section order, the rule "omit empty sections", and a shortcut alias.
3. **Infoboxes whose parameters also assign categories**, including "missing X" maintenance categories. Never write "Unknown". With Cargo, the same parameters become queryable fields: status, superseded_by, last_verified.
4. **A verification vocabulary:** stubs with removal criteria; notices (Disputed, Outdated, Stale, Unverified, Unimplemented, Historical); dated "confirmed against client or lab" notes, which are our counterpart of "SoC confirmed".
5. **A per-entity history template** (like Skill history) recording when a wire constant or a behavior changed, with links to the PRs.
6. **Verbatim transcription and fixed sort rules**, so diffs stay small and reviewable.
7. **A guideline lifecycle:** under review, then an accepted banner, with discussion on the talk page first.
