# SGW wiki: writing style, page formats, skins and process

> **Type:** Research reference (input to the house style guide and the page designer's brief)
> **Audience:** The owner, the page writers and designers (human or agent), and their reviewers
> **Last updated:** 2026-12-05
> **Method:** Raw wikitext of each policy page was pulled through the wikis' `api.php?action=parse` endpoint (or the rendered page read) and paraphrased; raw copies are kept outside the repo. Two claims were re-checked by hand against the raw text: Wikipedia's WP:NEWLLM policy (March 2026 RfC) and Skin:Citizen's `mediawiki = 1.43.0+` requirement. Nothing here is copied prose: the source wikis are GFDL or CC BY-NC-SA, which a CC BY-SA wiki cannot take text from.

Tags: **[H]** read in the primary page; **[M]** secondary, partial or not re-read; **[L]** inference or recommendation.
## 0. Licences of the reference wikis

You cannot copy prose from any of these wikis into a wiki under a different licence. The SGW wiki should pick its own licence; decided: CC BY-SA 4.0 (D-W23).

| Wiki | Text licence | Platform | Source |
|---|---|---|---|
| Guild Wars Wiki (GWW) | GFDL 1.3 (the copyright page also says "1.2 or later"); ArenaNet game content is *not* GFDL | MW 1.44.6, default skin MonoBook | https://wiki.guildwars.com/wiki/Guild_Wars_Wiki:Copyrights [H] |
| Guild Wars 2 Wiki (GW2W) | GFDL 1.3 | MW 1.44.6, MonoBook, SMW + PageForms + SemanticScribunto | https://wiki.guildwars2.com/wiki/Guild_Wars_2_Wiki:Copyrights [H] |
| OSRS / RS Wiki (Weird Gloop) | CC BY-NC-SA 3.0 | MW 1.45.8, default skin legacy Vector; Vector 2022 and Minerva available; Bucket, Scribunto, TemplateStyles, Tabber, DPL4, MobileFrontend | siteinfo API on oldschool.runescape.wiki [H] |
| Minecraft Wiki (Weird Gloop) | CC BY-NC-SA 3.0 | MW 1.45.8, default legacy Vector; Vector 2022 and Minerva available | https://minecraft.wiki/api.php siteinfo [H] |
| Terraria Wiki (wiki.gg) | CC BY-NC-SA 4.0; pages from before 2022-03-14 adapted from Fandom | wiki.gg platform with themes | https://terraria.wiki.gg/wiki/Terraria_Wiki:Style_guide (footer) [H] |
| English Wikipedia | CC BY-SA 4.0 | MW (WMF) | known licence, not re-read today [M] |

---

## 1. Writing style guides

### 1.1 Voice, person and tense

- **OSRS:**
  - In-universe and mechanical text refers to "the player" and never "you"; guides may use "you"; editors never write "I" or "we".
  - Present tense is the default. Past tense is for removed content; future tense only for officially confirmed content.
  - Source: https://oldschool.runescape.wiki/w/RuneScape:Style_guide [H]
- **Terraria:**
  - Neutral, encyclopedic tone; no first or second person. Use "the player" or a sparing passive.
  - Avoid "it is recommended" and "most players"; no contractions; no opinions unless backed by mechanics.
  - Notes to editors go in HTML comments or on the talk page, never visible on the page.
  - Source: https://terraria.wiki.gg/wiki/Terraria_Wiki:Style_guide [H]
- **Minecraft:** neutral third person, except tutorials. Source: https://minecraft.wiki/w/Minecraft_Wiki:Style_guide [H]
- **RS:** avoid time-relative words such as "currently" and "recently"; give a date instead. Source: https://runescape.wiki/w/RuneScape:Style_guide [H]
- **GWW content retention:** do not state predictions as fact; attribute a prediction to its source. Source: https://wiki.guildwars.com/wiki/Guild_Wars_Wiki:Content_retention [H]
- **Wikipedia MOS:VGTENSE:**
  - A cancelled game, or an online game that has shut down, is described in the **past tense** at the top level ("X was a … in development, but was cancelled").
  - Gameplay and plot are otherwise described in the present.
  - Source: https://en.wikipedia.org/wiki/Wikipedia:Manual_of_Style/Video_games [H]
- **Wikipedia MOS:WAF:**
  - The real world is always the primary frame of reference.
  - Plot uses the narrative present; backstory is the exception.
  - Describe characters and places as objects of the narrative ("X is a character in…", not "X was a wizard").
  - Don't paper over contradictions; report them.
  - Don't label characters "deceased" or "formerly".
  - Order works by real-world release, not in-story chronology.
  - Source: https://en.wikipedia.org/wiki/Wikipedia:Manual_of_Style/Writing_about_fiction [H]

### 1.2 In-universe vs real-world framing

- Wikipedia forbids an in-universe perspective and notes that fan wikis commonly use one. https://en.wikipedia.org/wiki/Wikipedia:Manual_of_Style/Writing_about_fiction [H]
- Game wikis (OSRS, GWW, GW2W) write mechanics and lore largely in-universe-present ("The NPC sells…"). They separate the real world into sections: Trivia, History, Version history, and Development. [H, from the style guides cited in this section]
- **RS:LORE:**
  - Content from a parallel game version may be mentioned only for context.
  - It must be explicitly labelled ("In RuneScape 3, …") and never implied to be canon.
  - Source: https://oldschool.runescape.wiki/w/RuneScape:Lore [H]
  - This is the closest analogue to SGW's layering of 2009 design, client data, emulator behaviour and RE evidence.

### 1.3 Lead section

- **Wikipedia:**
  - The lead has no heading.
  - The first sentence tells a non-specialist what or who the subject is, and often when and where, in plain English.
  - If possible, the title is the subject of the first sentence.
  - Avoid redundancy with the title.
  - Keep detail for the body.
  - Source: https://en.wikipedia.org/wiki/Wikipedia:Manual_of_Style/Lead_section [H]
- **OSRS:** name the subject first and bold it once. https://oldschool.runescape.wiki/w/RuneScape:Style_guide [H]
- **RS:** describe what the subject is rather than opening with a bare entity-type label. https://runescape.wiki/w/RuneScape:Style_guide [H]
- **Terraria:**
  - Order: banners and infobox, then hatnotes, then any decorative quote.
  - First paragraph: the bolded name plus any alternative names.
  - Sentences 1-2 classify the subject: progression stage, type, exclusivity.
  - Then how it is obtained or encountered, then its basic function. Obscure behaviour and maths stay out of the lead.
  - Source: https://terraria.wiki.gg/wiki/Terraria_Wiki:Style_guide [H]
- **GWW:** the article name at the start is *linked* to its parent concept rather than bolded. This is an outlier. https://wiki.guildwars.com/wiki/Guild_Wars_Wiki:Formatting/General [H]
- **Minecraft:** a descriptive intro with the subject bolded. https://minecraft.wiki/w/Minecraft_Wiki:Style_guide [H]

### 1.4 Naming and titles

- **GWW:**
  - Proper nouns (skills, specific locations, quests, unique items, specific NPCs) use the exact in-game label, with its punctuation and capitalization, in the singular.
  - Common nouns (skill types, professions, location types, NPC services) are lowercase.
  - Disambiguation suffixes are lowercase defining types, e.g. "(explorable area)" or "(boss)".
  - With two pages, use an otheruses hatnote and suffix only one. With three or more, create a disambiguation page.
  - The broader topic keeps the bare name. Priorities: skill over item, location or creature; mission or quest over outpost; outpost over explorable area; event content lowest.
  - List pages follow "<type> of <subject> [by <method>]"; type categories are plural.
  - Source: https://wiki.guildwars.com/wiki/Guild_Wars_Wiki:Formatting/Article_names [H]
- **GW2W:**
  - Sentence-case titles.
  - Duplicates take a typed suffix: "(trait)", "(effect)", "(object)", "(map name)", "(variant 1)".
  - Whatever existed first keeps the plain name.
  - Source: https://wiki.guildwars2.com/wiki/Guild_Wars_2_Wiki:General_formatting [H]
- **Terraria:** singular titles for one entity; plural when one page covers differently named entities. Source: https://terraria.wiki.gg/wiki/Terraria_Wiki:Style_guide [H]
- **OSRS and Minecraft:** match the in-game name; sentence case; singular. Sources: https://oldschool.runescape.wiki/w/RuneScape:Style_guide [H] and https://minecraft.wiki/w/Minecraft_Wiki:Style_guide [H]

### 1.5 Capitalization and headings

- **GWW:** normal English capitalization; capitalize proper nouns only; sentence-case headers. https://wiki.guildwars.com/wiki/Guild_Wars_Wiki:Formatting/General [H]
- **GW2W:** races and professions lowercase; skill names keep the developer's capitalization. https://wiki.guildwars2.com/wiki/Guild_Wars_2_Wiki:General_formatting [H]
- **Minecraft:**
  - Items and mobs lowercase; enchantments, effects and game modes capitalized.
  - Headings contain no links or templates; no empty sections.
  - Source: https://minecraft.wiki/w/Minecraft_Wiki:Style_guide [H]
- **Terraria:**
  - Entity names as capitalized in game; groups lowercase.
  - No ALL CAPS, underline, coloured text or small caps.
  - Source: https://terraria.wiki.gg/wiki/Terraria_Wiki:Style_guide [H]
- **GWW:** emphasis uses italics, never caps. https://wiki.guildwars.com/wiki/Guild_Wars_Wiki:Formatting/General [H]

### 1.6 Spelling, numbers, dates and units

| Wiki | Spelling | Dates | Other |
|---|---|---|---|
| OSRS | British | "1 May 2008", UTC | Oxford comma; drop-rarity bands — https://oldschool.runescape.wiki/w/RuneScape:Style_guide [H] |
| RS | British | release date = the date the content became obtainable in game | numbers under ten as words; straight quotes; only "NPC" and "XP" as abbreviations — https://runescape.wiki/w/RuneScape:Style_guide [H] |
| GW2W | American | — | hyphen, en dash and em dash rules; alphabetical sorting — https://wiki.guildwars2.com/wiki/Guild_Wars_2_Wiki:General_formatting [H] |
| Minecraft | American | "Month D, YYYY" in prose, YYYY-MM-DD in tables, UTC 24h | Oxford comma — https://minecraft.wiki/w/Minecraft_Wiki:Style_guide [H] |
| Terraria | American (matches the game) | 12-hour time through a template | × for dimensions; straight quotes — https://terraria.wiki.gg/wiki/Terraria_Wiki:Style_guide [H] |
| GWW | — | — | no dynamic prices — https://wiki.guildwars.com/wiki/Guild_Wars_Wiki:Content_retention [H] |

### 1.7 Quotations and dialogue

- **GWW:**
  - Dialogue is double-quoted and italic, with spelling copied exactly.
  - Text highlighted in game is bold.
  - `{{sic}}` goes *after* the error.
  - Source: https://wiki.guildwars.com/wiki/Guild_Wars_Wiki:Formatting/General [H]
- **GW2W:**
  - Player responses are italic.
  - A `<Character name>` placeholder stands in for the player's name.
  - `{{sic|correction}}` marks errors.
  - Prose is preferred over long quote dumps.
  - Source: https://wiki.guildwars2.com/wiki/Guild_Wars_2_Wiki:General_formatting [H]
- **Minecraft:** quotes are verbatim, with [bracketed] insertions and `{{sic}}`. https://minecraft.wiki/w/Minecraft_Wiki:Style_guide [H]

### 1.8 Links

- Link the first mention only, though a repeat link per section is fine on GW2W.
- Red links are acceptable (GW2W).
- Prefer direct links over redirects (GWW).
- Sources:
  - https://wiki.guildwars.com/wiki/Guild_Wars_Wiki:Formatting/General [H]
  - https://wiki.guildwars2.com/wiki/Guild_Wars_2_Wiki:General_formatting [H]
  - https://terraria.wiki.gg/wiki/Terraria_Wiki:Style_guide [H]

### 1.9 Citations

- **GW2W:**
  - Game data verifiable in game needs no reference; lore and other claims do.
  - Cite anything likely to be challenged; use `{{citation needed}}`.
  - Place refs after punctuation; no bare URLs.
  - Official patch notes are copied to wiki pages so they can be linked.
  - Sources: https://wiki.guildwars2.com/wiki/Help:References and https://wiki.guildwars2.com/wiki/Guild_Wars_2_Wiki:Manual_of_Style (title resolves to "Practices and processes") [H]
- **Minecraft:**
  - Confirmed information only.
  - In-game or official facts need no source; everything else is referenced; `{{citation needed}}`.
  - Source: https://minecraft.wiki/w/Minecraft_Wiki:Style_guide [H]
- **OSRS:** has its own references-and-citations style sub-guide (fetched). https://oldschool.runescape.wiki/w/RuneScape:Style_guide/References_and_citations [H]
- **GW2W:** leaked and datamined information is **not** added. https://wiki.guildwars2.com/wiki/Guild_Wars_2_Wiki:Manual_of_Style [H]
  - SGW cannot follow this rule. Most SGW knowledge *is* client data and RE, so the SGW wiki needs an explicit, sourced evidence model instead (section 6).

### 1.10 Trivia and speculation

- **OSRS Trivia policy:**
  - "If in doubt, leave it out."
  - Facts that belong in the body go in the body; no repeats.
  - Trivia must relate to the subject.
  - Only notable bugs, and none that are exploitable.
  - No "first to…" ordinality claims.
  - Only clear-cut references to other works. The policy's own example is a Stargate one: an NPC name that references Jack O'Neill.
  - Baseless speculation is removed or cut back to its factual part.
  - Source: https://oldschool.runescape.wiki/w/RuneScape:Trivia_policy [H]
- **Terraria:**
  - Trivia is for gameplay-irrelevant facts: name origins, developer quotes, why content was added.
  - No unconfirmed references.
  - Tips must be non-obvious.
  - Source: https://terraria.wiki.gg/wiki/Terraria_Wiki:Style_guide [H]
- **GWW:** Trivia also holds lore links and functionality changes for skills. https://wiki.guildwars.com/wiki/Guild_Wars_Wiki:Formatting/Skills [H]
- **Wikipedia GAMECRUFT:** excludes walkthroughs, exhaustive item lists, prices, rumours and speculation, and exhaustive version histories. https://en.wikipedia.org/wiki/Wikipedia:Manual_of_Style/Video_games [H]
  - This is an encyclopedia rule. A game wiki deliberately keeps lists and walkthroughs but keeps the bans on rumour and speculation.

### 1.11 Removed, changed and unreleased content, and version history

- **GW2W** lifecycle templates, each set through the infobox `status=` field and each adding a category:
  - `{{historical content}}`: removed; optional date that links the update page.
  - `{{future content}}`: announced.
  - `{{unimplemented content}}`: present in the game files but not accessible in play.
  - `{{discontinued content}}`.
  - Sources:
    - https://wiki.guildwars2.com/wiki/Template:Historical_content [H]
    - https://wiki.guildwars2.com/wiki/Template:Future_content [H]
    - https://wiki.guildwars2.com/wiki/Template:Unimplemented_content [H]
    - https://wiki.guildwars2.com/wiki/Template:Discontinued_content [H]
- **RS** `{{Deleted content}}` (reached via Template:Removed): a banner reading "X was removed after [update]", plus a Removed content category. https://runescape.wiki/w/Template:Removed [H]
- **Minecraft:**
  - In-development, Upcoming and Until templates.
  - Articles describe the latest release only; changes go into a chronological History section (HistoryTable).
  - Source: https://minecraft.wiki/w/Minecraft_Wiki:Style_guide [H]
- **Terraria:**
  - A History section is always present, reverse chronological, through a template.
  - It is the only place updates are mentioned.
  - It follows the official changelog, supplemented by testing and source code.
  - Source: https://terraria.wiki.gg/wiki/Terraria_Wiki:Style_guide [H]
- **GW2W:** skill pages carry a Version history section. https://wiki.guildwars2.com/wiki/Guild_Wars_2_Wiki:Skill_formatting [H]
- **Wikipedia:** cancelled games use past tense; stalled games go in the vaporware category. https://en.wikipedia.org/wiki/Wikipedia:Manual_of_Style/Video_games [H]

### 1.12 Accessibility

- **Wikipedia MOS:ACCESS:**
  - Headings must not skip levels.
  - Data tables need `scope="col"` and `scope="row"` and a caption.
  - Text contrast at least WCAG 2.0 AA 4.5:1; aim for AAA where feasible.
  - Don't convey information by colour alone.
  - Don't use Unicode characters (such as arrows) as icons; use an icon with alt text.
  - Mark foreign-language text with a language tag.
  - Use list templates (plainlist, hlist) instead of `<br>` lists.
  - Source: https://en.wikipedia.org/wiki/Wikipedia:Manual_of_Style/Accessibility [H]
- **Minecraft:** thumbnails need a caption **and** alt text. https://minecraft.wiki/w/Minecraft_Wiki:Style_guide [H]
- **Terraria:** prefer SVG or on-page text over text baked into raster images (also good for translation); demo GIFs are short and focused. https://terraria.wiki.gg/wiki/Terraria_Wiki:Style_guide [H]
- OSRS, GWW and GW2W image guides give no alt-text guidance in the parts I read.
  - https://oldschool.runescape.wiki/w/RuneScape:Images_and_media_policy [H]
  - https://wiki.guildwars2.com/wiki/Guild_Wars_2_Wiki:Image_formatting [H]

### 1.13 AI-content policies

| Wiki | Position | Source |
|---|---|---|
| Weird Gloop network (OSRS, RS, and likely Minecraft) | No generative AI for article edits, proposals or talk posts; exception: translating your own words. Reasons: plausible but wrong output burdens reviewers; copyright risk. Recommends against training on wiki content. Leaves room for future exceptions for narrow tasks run by competent operators (e.g. image captioning, transparency, machine translation). | https://meta.runescape.wiki/w/Meta:Generative_AI_policy [H]; the OSRS discussion that led to it is Forum:Policy on the use of generative AI on oldschool.runescape.wiki [H] |
| English Wikipedia | WP:NEWLLM (adopted after a March 2026 RfC): generating or rewriting article content with an LLM is prohibited. Exceptions: spelling and grammar copyedit suggestions on your own text, and LLM-assisted translation. Persistent misuse leads to blocks; presumptive removal is allowed. The WP:LLM information page asks for disclosure in the edit summary and warns of hallucination, fake references and copyright problems. | https://en.wikipedia.org/wiki/Wikipedia:Writing_articles_with_large_language_models [H]; https://en.wikipedia.org/wiki/Wikipedia:Large_language_models [H] |
| Minecraft Wiki | No standalone page found (`Minecraft_Wiki:AI_policy` returns 404). Probably covered by the Weird Gloop meta policy. | [L] |
| Terraria Wiki | The style guide has no AI policy; none found on wiki.gg. | https://terraria.wiki.gg/wiki/Terraria_Wiki:Style_guide [H] for its absence |
| GWW / GW2W | None found in the policy portals I read. | https://wiki.guildwars.com/wiki/Guild_Wars_Wiki:Policy [H] (not listed) |
| Other wikis (from search only) | Deadlock Wiki and Mario Wiki ban AI-written content; Warframe Wiki has a draft that requires disclosure and human verification. | search results only [M] |

**Implication [L].** Every reference community either bans or tightly restricts LLM-written prose. An AI-written SGW wiki is therefore a deliberate departure. It should:

- say so publicly;
- disclose authorship on each page;
- require a cited primary source for every factual claim;
- add a human review gate before content counts as "verified";
- avoid ever presenting AI-written lore as official.

---

## 2. Page formats: per-type section orders found

### Guild Wars Wiki

- Source pages: https://wiki.guildwars.com/wiki/Guild_Wars_Wiki:Formatting/Skills [H], https://wiki.guildwars.com/wiki/Guild_Wars_Wiki:Formatting/Missions [H], and the sibling /NPCs, /Quests, /Items and /Locations pages [H].
- **Skill:**
  - `{{skill-stub}}`; then a PvE/PvP version note; the infobox (id, name, campaign, profession, attribute, type, costs, description, concise description); a progression table.
  - Then Acquisition, Related skills, Notes, Trivia, See also.
  - Related skills has explicit include and exclude rules: lore-only relations go to Trivia, synergies go to Notes.
  - Optional sections are omitted if empty.
- **NPC:** Locations, Missions, Quests, Recruitment, Skills, Armor, Evaluation, Dialogue, Quotes (Battle quotes), Items dropped, Notes, Trivia.
- **Quest:** Quest information (Requirements, Objectives, Early benefits, Reward, Environmental changes), Walkthrough, Interactive objects, NPCs (Allies, Foes), Dialogue (Initial, Intermediate, Reward), Notes, Trivia.
- **Item:** Acquisition (Farming, Quests), Collectors, Crafting, Notes, Trivia.
- **Location:** Description, Getting there, Shrines, Quests available, NPCs (Allies, Charmable animals, Foes), Points of interest, Dialogue.
- **Stubs:**
  - One stub template, the most specific available, at the *top* of the page.
  - `{{section-stub}}` for short sections.
  - Stub means incomplete or unreliable.
  - Source: https://wiki.guildwars.com/wiki/Guild_Wars_Wiki:Formatting/General [H]
- **Infobox colours:**
  - One colour family per type: items orange, places purple, tasks blue, skills green, actors red.
  - Colours are not reused across families.
  - Source: https://wiki.guildwars.com/wiki/Guild_Wars_Wiki:Formatting/Infoboxes [H]

### Guild Wars 2 Wiki

- Source pages: https://wiki.guildwars2.com/wiki/Guild_Wars_2_Wiki:General_formatting [H] and the per-type pages under it [H].
- **Skill:** infobox, skill facts, Related traits, Notes, Version history, Trivia.
- **Item:** Acquisition (Dropped by, Sold by, Contained in, Salvaged from…), Used in, Notes, Trivia, See also.
- **NPC:**
  - Biography, Story involvement, Event involvement, Combat abilities, Dialogue, Quotes, Drops, Gallery, Related achievements, Notes, Trivia.
  - Ally, foe and vendor variants exist.
- **Location:** Zone structure, Getting there, Map completion, Locations, History, Events, Gallery, Notes, Trivia.
- **Story:** Objectives, Rewards, Walkthrough, NPCs, Objects, Dialogue, Notes, Trivia.
- **Stubs:** a stub means missing information, not a short page, and the stub tag states what is missing.
- **Hatnotes and navboxes:** the otheruses hatnote goes at the top; navboxes go at the end.

### Minecraft Wiki

- Source: https://minecraft.wiki/w/Minecraft_Wiki:Style_guide [H]
- **Global page order:** hatnotes, message boxes, infobox, intro, body, See also, Notes and references, External links, navboxes, DEFAULTSORT, categories, interlanguage links.

### Terraria Wiki

- Source: https://terraria.wiki.gg/wiki/Terraria_Wiki:Style_guide [H]
- **Global tail order:** Notes, Tips, Trivia, Gallery, See also, External links, History (always present), References, then navboxes, categories and language info.
- Separate format pages exist for Enemy, NPC, Item, Biome and Disambiguation.

### RuneScape Wiki

- Separate style sub-guides exist for NPCs, Quests, Monsters, Layout and Navboxes, at:
  - https://runescape.wiki/w/RuneScape:Style_guide/NPCs [H]
  - https://runescape.wiki/w/RuneScape:Style_guide/Quests [H]
  - https://runescape.wiki/w/RuneScape:Style_guide/Layout [H]
  - https://runescape.wiki/w/RuneScape:Style_guide/Navboxes [H]
  - https://runescape.wiki/w/RuneScape:Style_guide/Monsters [H]
- Their main sections are in the raw copies. I read them for layout but do not reproduce the details here.

---

## 3. Data templates, infobox mechanics and maintenance

- **OSRS Module:Infobox:**
  - A Lua (Scribunto) infobox builder.
  - **Switch infoboxes:** one infobox carries several versions (`version1=`, `version2=`…) and the reader toggles between them with buttons. Each version's parameters fall back to defaults.
  - Values are stored for querying (Bucket on Weird Gloop; formerly SMW).
  - Source: https://oldschool.runescape.wiki/w/Module:Infobox/doc [H for the switch pattern; M for the storage detail]
  - Directly useful for SGW abilities and items that differ between client data, 2009 design and emulator.
- **OSRS Template:Infobox Item:** fields cover release date, update link, members, quest, tradeability, examine text, value and so on; `removal=` and `removalupdate=` mark removed items. https://oldschool.runescape.wiki/w/Template:Infobox_Item [H fields seen; M exact removal parameter names]
- **GW2W:**
  - Semantic MediaWiki with PageForms stores infobox data.
  - The infobox `status=` field drives the lifecycle banners and categories.
  - Sources: siteinfo [H]; lifecycle templates above [H].
- **Storage backends** [M/L]:
  - **Bucket** is Weird Gloop's own Lua-first replacement for SMW and Cargo. It runs in production on OSRS and RS but has little third-party packaging. [M]
  - **Cargo** gives SQL-table semantics and is easy for agents to target. [M]
  - **SMW** is the most capable and the heaviest, and it lags behind MediaWiki core releases. [M]
  - Whether Cargo and SMW support MW 1.47 must be checked at install time. [L]
- **Citation templates:** `{{citation needed}}` and `<ref>` placed after punctuation (GW2W Help:References [H]); `{{sic}}` (GWW [H]). Wikipedia-style `{{cite web}}` is the common model. [M]
- **Maintenance categories:**
  - Stubs by type (GWW [H]).
  - Articles with stub sections (GWW [H]).
  - Historical, Future, Unimplemented and Discontinued content per type (GW2W [H]).
  - Removed content (RS [H]).

---

## 4. Skins and visual design

- **Citizen** (https://www.mediawiki.org/wiki/Skin:Citizen) [H]:
  - Responsive.
  - Light/dark toggle with a configurable default theme (`$wgCitizenThemeDefault`, `$wgCitizenThemeColor`).
  - A reader preferences panel for page width, font size and line height.
  - Extension integration.
  - Version 3.23.0; requires MW 1.43+; follows the master compatibility policy.
  - Can act as the MobileFrontend mobile skin (`$wgDefaultMobileSkin = 'citizen'`).
  - Originally built for the Star Citizen Wiki, so it has a proven sci-fi game-wiki pedigree.
- **Vector 2022** (https://www.mediawiki.org/wiki/Skin:Vector/2022) [H]:
  - Night (dark) mode since MW 1.43, with day, night and automatic states.
  - Night mode is behind the `$wgVectorNightMode` feature flag; the default is set through `$wgDefaultUserOptions['vector-theme']`.
  - Content must be made night-mode compatible: no hard-coded backgrounds; see WMF's "Recommendations for night mode compatibility".
  - Has a responsive option (`$wgVectorResponsive`).
  - The most familiar layout for Wikipedia readers.
- **Minerva Neue** (https://www.mediawiki.org/wiki/Skin:Minerva_Neue) [H]:
  - WMF's mobile skin; simpler and performance-focused.
  - Works without MobileFrontend since 1.35; MobileFrontend adds reference and red-link drawers, mobile search and a mobile editor.
  - Navbars and sidebars are hidden in mobile view.
  - Loads MediaWiki:Mobile.css instead of Common.css in mobile mode.
- **MobileFrontend** (https://www.mediawiki.org/wiki/Extension:MobileFrontend) [H, page fetched]: optional when a responsive skin is used. [L]
- **Reference wikis in practice** (from siteinfo [H]):
  - Weird Gloop wikis default to legacy Vector with Vector 2022 and Minerva available.
  - Guild Wars wikis default to MonoBook.
  - Weird Gloop sites have their own dark/light theme toggle, and wiki.gg offers per-wiki themes (Terraria links a Themes help page). I did not inspect the implementation. [M]
- **Contrast:** WCAG 2.0 AA requires 4.5:1 for body text; aim for AAA. https://en.wikipedia.org/wiki/Wikipedia:Manual_of_Style/Accessibility [H]
- **Main-page patterns** [M, from general familiarity; not re-read today]:
  - A portal grid of type tiles (abilities, items, missions, worlds).
  - A news or progress panel.
  - A search box first.
  - "Getting started" links.

---

## 5. Community process (brief)

- **GWW:**
  - Policy changes are proposed on the policy's talk page, with a draft subpage if needed, and listed (signed and dated) on the Policy portal.
  - Adoption needs consensus, and the policy says outright that a majority is *not* consensus.
  - A failed proposal waits a month or two before it is raised again.
  - One-revert rule.
  - Style guidelines live under the Formatting/* pages.
  - Source: https://wiki.guildwars.com/wiki/Guild_Wars_Wiki:Policy [H]
- **GW2W:**
  - Be bold; discuss disputes on the Community portal to reach consensus.
  - Deletion needs a tag and three days of discussion.
  - Source: https://wiki.guildwars2.com/wiki/Guild_Wars_2_Wiki:Manual_of_Style and the Community portal [H]
- **RS (Yew Grove forum):**
  - Covers policy proposals, changes to high-traffic pages and theme redesigns.
  - Keeps a list of previously rejected proposals.
  - Formal closures, then archives.
  - Source: https://runescape.wiki/w/Forum:Yew_Grove [H]
  - OSRS has the equivalent Forum:Redwood Grove. [H]
- **Terraria:** the style guide is protected; changes are proposed on an `/editcopy` subpage. https://terraria.wiki.gg/wiki/Terraria_Wiki:Style_guide [H]

---

## 6. Recommendations for the SGW wiki

### (a) Proposed SGW style guide outline, with defaults

Every default below is a recommendation [L], derived from the sources cited.

1. **Scope and evidence model.** This is the central rule.
   - Every factual statement carries one of four evidence tiers, shown in the infobox `evidence=` field and in the banners:
     1. **Design (2009):** design documents, press, developer interviews, beta reports.
     2. **Client data:** strings, `.def` files, entity data, assets in the shipped client.
     3. **RE finding:** behaviour inferred from disassembly or wire traces.
     4. **Emulator:** how Cimmeria currently behaves.
   - Modelled on GW2W's unimplemented/historical status and RS:LORE's labelling rule.
   - Never merge tiers in one sentence without a label ("In the client data, … ; Cimmeria currently …").
2. **Framing and tense.**
   - Top-level and real-world statements are in the **past tense**, because SGW is a cancelled game (MOS:VGTENSE).
   - Mechanics, data and lore are in the **present tense**, as content descriptions ("The ability deals…", "The client defines…").
   - Emulator behaviour is present tense, always with an "as of <date/version>" stamp. Never write "currently" (RS rule).
   - Plans use no future tense (GWW content retention). Write "Planned per <ticket>" instead.
3. **Person.** Third person; "the player" in mechanics prose (OSRS, Terraria); "you" only in Guide: pages; never "I" or "we".
4. **Lead.**
   - Title bolded once in the first sentence.
   - Sentence 1 states what the subject is and where it sits: type, archetype, world.
   - Sentence 2 gives its evidence status: "is defined in the client data but was never playable".
   - No detail and no maths (Wikipedia lead rules, Terraria lead order).
5. **Titles.**
   - Exact in-game label, singular, sentence case otherwise (GWW, OSRS).
   - Lowercase type suffixes: "(ability)", "(item)", "(NPC)", "(world)", "(opcode)".
   - Broader topic keeps the bare name; otheruses for two pages, disambiguation for three or more (GWW).
   - Internal-only names (script IDs) are redirects, not titles.
6. **Capitalization.** Proper nouns as in game; common nouns (archetypes as a class of thing, item types, NPC services) lowercase (GWW, GW2W). Sentence-case headings with no links in them (Minecraft).
7. **Spelling and numbers.**
   - **American English**, which matches the SGW client and the Stargate franchise.
   - Numerals for game values; words for numbers under ten in prose (RS).
   - Dates: ISO `YYYY-MM-DD` in tables, "5 December 2026" in prose, UTC.
   - Hex as `0x07` with a lowercase `x` and uppercase digits, always in `<code>`.
   - Units: metres for world distances; state when a value is engine units.
8. **Quotes.** Dialogue verbatim, italic and double-quoted; `{{sic}}` after the error; `<Player>` placeholder (GWW, GW2W).
9. **Citations.**
   - Every claim at the RE or Emulator tier cites a reference: commit, PR, doc path or RE note.
   - Design-tier claims cite the archived source.
   - Client-data claims cite file and key.
   - Use `{{citation needed}}`; refs go after punctuation; no bare URLs (GW2W).
10. **Trivia and speculation.**
    - The OSRS Trivia policy is adopted wholesale: "if in doubt, leave it out"; only clear-cut Stargate franchise references; no speculation.
    - Hypotheses go only on RE pages, in a section titled "Open questions" and labelled as such.
11. **History.** Every content page gets a "Development history" section: design changes from the beta era, then emulator support milestones (Terraria, Minecraft). Reverse chronological; one line per change.
12. **Accessibility.**
    - Alt text and caption on every image.
    - `scope=` on table headers.
    - No colour-only meaning: every status colour is paired with a label or icon.
    - AA contrast in both themes.
    - No Unicode arrows as icons.
    - Headings never skip levels (WP MOS:ACCESS).
13. **AI authorship and review.** See the AI policy summary above. Required:
    - a `{{AI-assisted}}` notice on agent-written pages (a reader courtesy; review is recorded by the revision-bound reviewed mark);
    - an edit summary that names the agent;
    - no invented citations;
    - a review step that checks every cited claim against its source.
14. **Process.**
    - Style changes are proposed on the style guide's talk page or an `/editcopy` subpage (Terraria).
    - Adopted by consensus, not majority (GWW).
    - A list of rejected proposals is kept (RS Yew Grove).

### (b) Section templates by article type

Every type uses the same frame:

- Top: hatnote, status banner, infobox, lead.
- Body sections as listed below.
- Tail: See also, References, navbox, categories.

Empty optional sections are omitted (GWW).

| Type | Infobox key fields | Body sections, in order |
|---|---|---|
| **Ability** | name, id, archetype, type, tree/tier, cost, cooldown, range, evidence, emulator status | Description (verbatim client text) · Effects and ranks (progression table) · Acquisition (trainer, level, archetype) · Related abilities (GWW rules) · Notes · Development history · Trivia |
| **Item** | name, id, type/slot, tier, level, value, stack, evidence, status | Description (verbatim) · Acquisition (Dropped by / Sold by / Mission reward / Crafted) · Used in · Notes · Development history · Trivia · Gallery |
| **Mission** | name, id, world, level, giver, prerequisites, rewards, repeatable, evidence, status | Overview · Objectives (step list) · Walkthrough · Rewards · NPCs (Allies, Foes) · Dialogue (Offer / In progress / Complete) · Notes · Development history |
| **NPC** | name, world, faction, level, role/services, evidence | Biography (narrative present; MOS:WAF) · Locations · Missions · Services/Vendor inventory · Combat abilities · Dialogue · Drops · Notes · Development history · Trivia |
| **World/zone** | name, gate address, region, level range, map, evidence, emulator playability | Description · Getting there (gate address, ring transport) · Sub-areas · Missions available · NPCs · Points of interest · History (lore) · Development history · Gallery |
| **Archetype** | name, faction, role, primary stats, weapons, evidence | Overview · Playstyle · Ability trees · Starting experience · Lore · Development history |
| **Lore** | subject, franchise canon source, SGW source | Overview · In Stargate Worlds (labelled; RS:LORE rule) · In the Stargate franchise (labelled) · Differences · References. Real-world framing (MOS:WAF). |
| **RE finding** | subject, binary/version, address(es), method, confidence, verified-by | Summary (one paragraph) · Evidence (addresses, traces, `.def` refs) · Interpretation · Effect on the emulator · Open questions · Related findings · References |
| **Protocol/opcode** | name, direction, entity/method index, wire layout version, status | Purpose · Wire layout (table with scope headers) · Semantics · Client handling · Server handling (emulator) · Examples (hex) · History · References. Cross-links the dispatch tables. |
| **Dev-progress/status page** | system, owner area, status, last-verified date | Status summary (dated) · What works (tested) · What is untested · Known gaps · Linked issues/PRs · Changelog (reverse chronological) |

**Status banners and categories** (GW2W/RS pattern):

- `{{cut content}}`: designed or in data, never shipped.
- `{{client-only}}`: in client data but no known design intent.
- `{{emulator-unsupported}}`, `{{emulator-partial}}` and `{{emulator-supported|as of=}}`.
- `{{speculative}}`: RE pages only.
- `{{AI-assisted}}`.

Each banner adds a tracking category, and the infobox `status=` field sets the banner automatically.

**Data backend:**

- Use Scribunto infoboxes with TemplateStyles and the switch-infobox pattern (OSRS) for multi-version subjects such as design vs emulator.
- Store data with Bucket (D-IA3), Cargo as the fallback.
- Bucket is less proven outside Weird Gloop, so it is tested on MariaDB first (D-IA5). [L]

### (c) Skin recommendation

**Citizen as the default skin, with a custom sci-fi theme delivered through MediaWiki:Citizen.css and site-wide TemplateStyles tokens.** Confidence: **medium-high**.

**Why Citizen:**

- It is responsive, so separate mobile CSS is not needed; MobileFrontend becomes optional.
- It has a built-in light/dark toggle with a configurable default (set it to dark or auto), and a reader preferences panel for width, font size and line height, which is itself an accessibility win.
- It supports MW 1.43+ under a master compatibility policy, which should cover 1.47. Verify the release tag at install time.
- It was originally made for a sci-fi game wiki (Star Citizen).

Source: https://www.mediawiki.org/wiki/Skin:Citizen [H]

**Theme guidance [L]:**

- Deep blue-black backgrounds with a "gate blue" accent. Optional chevron-orange highlights must meet 4.5:1 against both themes.
- A restrained display font (e.g. Orbitron or Exo 2) for headings and the logo only. Body text stays in a high-legibility sans at 16 px or larger.
- Define every colour as a CSS variable with light and dark values. Infobox family colours (GWW pattern) map to variables, never hard-coded hex inside templates, so dark mode works.

**Fallback:** Vector 2022 with night mode enabled. It is the most familiar to readers and core-maintained. It costs more template hygiene, because the flag must be on and content must avoid hard-coded backgrounds. Source: https://www.mediawiki.org/wiki/Skin:Vector/2022 [H]

**Avoid** a fully custom skin. It would have to be maintained on every MW upgrade.

### (d) What could not be verified

1. The current Minecraft Wiki AI policy. `Minecraft_Wiki:AI_policy` returns 404. Coverage by the Weird Gloop meta policy is assumed, not confirmed.
2. The rest of the Weird Gloop GenAI policy: the fetched text was truncated in the future-exceptions part.
3. GWW and GW2W AI policies: none found; I did not search their full namespace.
4. The wiki.gg network AI policy and how the wiki.gg theme system is implemented.
5. How Weird Gloop's dark/light toggle is implemented: whether it is skin-level or gadget-level.
6. Path of Exile and Warframe style guides: not read; Terraria was used as the extra wiki.
7. Whether Citizen 3.x, Cargo, SMW and Bucket are compatible with **MW 1.47** specifically. Only 1.43+ is confirmed for Citizen.
8. The exact OSRS infobox removal parameter names and the Bucket storage details.
9. Wikipedia's licence and main-page design patterns: from memory, not re-read.
10. Whether alt text is mandated on OSRS, GWW or GW2W beyond the image pages I read.
