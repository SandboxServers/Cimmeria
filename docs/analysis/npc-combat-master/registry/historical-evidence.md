# Historical developer evidence registry (NM-H01)

Type: reference. Audience: engineers and campaign packet authors. Last updated: 2026-12-01. Companions: [work-packets-final.md, contract C18](../work-packets-final.md#contract-c18-historical-evidence-classes), [story-research.md](../../four-zone-planning/story-research.md), [README.md](../README.md).

This registry lists what developers said about Stargate Worlds combat, in 2006-2010 press and in the 2026 Dial the Gate interviews. Every finding row carries a C18 class. Its C2 label is STRONGLY INFERRED unless a cell says otherwise; no class used here can earn a higher label (contract C18). Rows classed `n/a` are `not relevant` rows and carry no label. Rows in the recollection and statement classes direct a search; they never set a number, formula, binding, timing or asset name. Findings are paraphrased; no transcript, quotation over ten words, audio, video or image is stored here.

## Method and limits

- The Dial the Gate episode pages for EP430, EP433, EP442 and EP459 were fetched on 2026-12-01. Their transcripts carry **no inline timestamps**, only a chapter list. Each chapter row is matched by chapter title to the nearest passage; speaker attribution within a chapter is inferred from the page's named guests and is marked `inferred`.
- The six YouTube pages (L01-L06) were fetched by NM-H01c on 2026-12-01 and read `ok`; the title cells are the pages' `og:title` metadata (the HTML `<title>` is only `YouTube`); no video was downloaded. EP398 and EP412 were fetched by NM-H01b on 2026-12-01 (L16, L17); their chapter rows are in the SGW-H01 and SGW-H02 tables.
- web.archive.org is blocked for the page fetcher, and the Wayback service timed out or reported "Temporarily Offline" during the search sweep, so step 3b is incomplete and says so.
- Nothing here was checked against the client binary or packages. Every row stays at or below STRONGLY INFERRED.

## Link check (H01-2)

Fetched 2026-12-01. The Wayback column is the closest capture from `archive.org/wayback/available` (timestamp).

| URL id | URL | Result | Wayback capture |
|---|---|---|---|
| L01 | `https://www.youtube.com/watch?v=oO-l9_wbBGY` (EP398) | ok, fetched 2026-12-01 (og:title: 398: Stargate Worlds Premiere with Nick LaMartina, Senior Sound Designer (Special)) | 20260212174028 |
| L02 | `https://www.youtube.com/watch?v=EiIhQk3giUs` (EP412) | ok, fetched 2026-12-01 (og:title: 412: Stargate Worlds Part 2 with Dan Elggren, Studio Lead (Special)) | 20260228071815 |
| L03 | `https://www.youtube.com/watch?v=NAAdmCbqU94` (EP430) | ok, fetched 2026-12-01 (og:title: 430: The Story of Stargate Worlds, Narrated by Torri Higginson (Special)) | 20260422150915 |
| L04 | `https://www.youtube.com/watch?v=c-TptxgqSlc` (EP433) | ok, fetched 2026-12-01 (og:title: 433: Stargate Worlds Part 3 with Christopher Klug, Creative Director (Special)) | 20260427221755 |
| L05 | `https://www.youtube.com/watch?v=DOD1oMY6LaY` (EP442) | ok, fetched 2026-12-01 (og:title: 442: Stargate Worlds Part 4 with Howard Lyon, Art Director (Special)) | 20260627233903 |
| L06 | `https://www.youtube.com/watch?v=3uKha0QJo14` (EP459) | ok, fetched 2026-12-01 (og:title: 459: Stargate Worlds Part 5 with Steve Garvin and Sean Dugan, Content Leads (Special)) | 20260809175951 |
| L07 | `https://www.dialthegate.com/dtg/430-the-story-of-stargate-worlds-narrated-by-torri-higginson` | ok (transcript present, about 1,100 words) | none |
| L08 | `https://www.dialthegate.com/dtg/433-stargate-worlds-part-3-with-christopher-klug-creative-director` | ok (transcript untimed, chapter list) | none |
| L09 | `https://www.dialthegate.com/dtg/442-stargate-worlds-part-4-with-howard-lyon-art-director` | ok (transcript untimed, chapter list; last 2,648 characters read 2026-12-01: art-direction talk, no combat or Straegis passage) | none |
| L10 | `https://www.dialthegate.com/dtg/459-stargate-worlds-part-5-with-steve-garvin-and-sean-dugan-content-leads` | ok (transcript untimed, chapter list) | none |
| L11 | `https://www.dialthegate.com/transcripts/` | ok, but the first page lists only EP431-480; EP398 and EP412 are not on it | 20260510000114 |
| L12 | `https://www.videogamer.com/previews/stargate-worlds-interview/` | ok | 20260306044630 |
| L13 | `https://www.gamespot.com/articles/stargate-worlds-developer-qanda/1100-6198034/` | not fetched: HTTP 403 from the site; not worked around | 20250114031205 |
| L14 | `https://www.escapistmagazine.com/agdc-07-stargate-worlds-interview-with-kevin-balentine/` | ok (full article read) | 20260318051740 |
| L15 | `https://www.tentonhammer.com/articles/stargate-worlds-exclusive-technical-interview` | ok (images and some markup broken) | 20210126013022 |
| L16 | `https://www.dialthegate.com/dtg/398-stargate-worlds-premiere-with-nick-lamartina-senior-sound-designer` (EP398) | ok, fetched 2026-12-01 (transcript present, 19,513 words; chapter list) | 20261026054142 |
| L17 | `https://www.dialthegate.com/dtg/412-stargate-worlds-part-2-with-dan-elggren-studio-lead` (EP412) | ok, fetched 2026-12-01 (transcript present, 22,036 words; chapter list) | none |

## Contemporary press rows (SGW-C01..C04)

Class for all rows: Contemporary developer statement. C2 ceiling: STRONGLY INFERRED. SGW-C02 carries no class: nothing was read.

| Id | Source, date | Speaker and role | Topic | Finding (paraphrase) | Informs | What would confirm it |
|---|---|---|---|---|---|---|
| SGW-C01a | L12, 2008-09-12 (Leipzig GC) | Dan Elggren, studio head | cover-based combat | Combat is a cover-based RPG system with dice-style resolution, not a shooter; players use suppression, sustained fire, grenades and abilities. | A track, B | The client's ability and cover scripts and `docs/protocol/` combat opcodes |
| SGW-C01b | L12 | Dan Elggren | cover HUD | A circular HUD element shows cover type and angle and the direction of incoming damage, coloured by protection level. | H04a, H04b (directional cover) | HUD Lua and Scaleform assets; a client-side search for the incoming-damage indicator |
| SGW-C01c | L12 | Dan Elggren | enemy AI | Mobs take cover while being shot; mobs and players use the environment to take flanking positions; cover is a buff. Elggren says cover was chosen to make the AI smarter and force players to move and anticipate. | H04a, H04b, H04c | NPC AI scripts in the cooked packages; C15 search of every tree for flank or cover-seek logic |
| SGW-C01d | L12 | Dan Elggren | content | Post-launch content was to add new creatures; no types named. | none | not relevant to NPC combat: no detail |
| SGW-C01e | L12, 2008-09-12 | Dan Elggren, studio head | Health and Focus | The HUD shows health and Focus as two bars; Focus is described as battlefield focus, and losing it makes the player lose much more health; abilities restore it. | H05 (role of Focus) | ability and effect data for Focus changes; client HUD Lua; docs/protocol combat fields |
| SGW-C01f | L12, 2008-09-12 | Dan Elggren, studio head | cover feedback | Cover is described as a buff, not a snap-to-cover mechanic. The indicator shows cover type and angle (yellow medium, green high) and where damage lands, and a top-of-screen readout shows the target's cover and the player's cover to the target. | H04b (directional cover), directive 6.2 (no snap-to-cover) | as SGW-C01b |
| SGW-C02 | L13 | unknown | not fetched | `not fetched: HTTP 403`; a capture exists (L13); not read yet. NM-H01d reads the archive.org capture (ruling NM-H01-ruling-1). | open | NM-H01d |
| SGW-C03a | L14, 2007-09-10 (AGDC 07) | Kevin Balentine, speaking for Cheyenne Mountain (title not stated) | combat style | Tactical third-person RPG combat that rewards planning and cover use. | A track, H04 | As SGW-C01a |
| SGW-C03b | L14 | Kevin Balentine | AI evaluation | Enemies assess the situation in real time rather than following scripted encounters; their response depends on where the player entered (one door versus another). | H04a, H04c, B (aggro) | Spawner and AI-state data in the original server scripts; decoded NPC behaviour tables |
| SGW-C03c | L14 | Kevin Balentine | factions | Names the Op-Core as a new group made with the show's writers. | roster context | not relevant to NPC combat beyond faction context |
| SGW-C04a | L15, 2008-03-25 | Demetrius Comes, technology director | cover maths | Cover calculations were moved from Python to C++ during core engine changes. | H04a, H04b (where the cover check ran) | Binary search for the cover routine; compare with the entity-script split |
| SGW-C04b | L15 | Demetrius Comes | latency | Client-side prediction against server authority plus latency-offset techniques keep combat from feeling sluggish. | A track (synchronization) | `re/client-combat-timing.md`, packet traces |
| SGW-C04c | L15 | Demetrius Comes | content tool | An internal tool, SpecSuite, set up spawns, event-driven AI data, mobs and loot tables. | D (data), roster | `tools/` and `docs/content/` searches for SpecSuite-shaped exports |
| SGW-C04d | L15 | Demetrius Comes | sound and music | none found: article carries no sound or music answer | O | n/a |

## Dial the Gate chapter rows

Class for all rows unless stated: Retrospective developer recollection (2026 interviews). C2 ceiling: STRONGLY INFERRED. Speaker "inferred" means named from the guest list because the transcript is untimed.

### SGW-H01 (EP398, 2026-02-12) and SGW-H02 (EP412, 2026-02-27)

Fetched 2026-12-01 from the Dial the Gate episode pages (L16, L17). The transcripts are untimed, so each chapter row is matched by its chapter title to the nearest passage. Speakers are the transcript's own labels. Archive chapters are not read here; each has a step 3b row (SGW-C10 to SGW-C13).

| Id | Chapter time and title | Speaker | Finding (paraphrase) | Class | Informs | Confirm |
|---|---|---|---|---|---|---|
| SGW-H01-a | 37:33 Archive Stargate Worlds Q&A with Nick LaMartina | archive clip | Archive clip of an earlier Q&A, not read here. | Unresolved | none yet | SGW-C10 |
| SGW-H01-b | 38:29 Finding the Tone for Stargate Worlds | Nick LaMartina; David Read | not relevant to NPC combat: title theme and series tone | n/a | none | n/a |
| SGW-H01-c | 1:08:28 Chris Klug's Stargate Worlds Bible | David Read | not relevant to NPC combat: Klug's outline of the game's ultimate goal, earning ascension | n/a | none | n/a |
| SGW-H01-d | 1:28:10 Collaborating with the Designers | Nick LaMartina | not relevant to NPC combat: music feedback from the design lead; the "AI" in the passage is a character, not game AI | n/a | none | n/a |
| SGW-H01-e | 1:32:13 Combat Engagement System | Nick LaMartina; David Read | The engage music scaled with the number and level of enemies against the player, rising as health fell, and predicted the outcome from levels; David Read recalled proximity-triggered sounds that played as a player approached an object that stayed still. | Retrospective developer recollection | H03, H03b (engagement music) | engagement-music state in client sound scripts (O) |
| SGW-H01-f | 1:37:59 Bringing Life to Inanimate Things | Nick LaMartina; David Read | Sound gave a box-like device a grumpy, mechanical personality as it unfolded in about a second and a half. | Retrospective developer recollection | H06b (mechanical personality) | trigger-time script search in the cooked packages |
| SGW-H01-g | 1:41:32 "Speed-of-Sound Propagation" | Nick LaMartina | A grenade test made sound arrive after the visuals, with muffling and a delay that grew with distance; the effect was built into the ability system and tied to planet temperature and humidity. | Retrospective developer recollection | H02 (sound propagation) | SpeedSound read in `re/sound-inventory.md` (A26b owns U1) |
| SGW-H01-h | 1:47:20 Flanking and Cover | Katie Postma; David Read | Katie Postma recalled that when her team fired on enemies, two flanked; David Read said the enemies coordinated instead of charging straight, and called the cover design a first for MMOs. | Retrospective developer recollection | H04a, H04b | as SGW-C01c |
| SGW-H01-i | 2:07:45 Archive Stargate Worlds Developer Profile: Nick LaMartina | archive clip | Archive clip, not read here; the page gives no date for it. | Unresolved | none yet | SGW-C11 |

| Id | Chapter time and title | Speaker | Finding (paraphrase) | Class | Informs | Confirm |
|---|---|---|---|---|---|---|
| SGW-H02-a | 11:47 Stargate Worlds Was 20% From Completion | Dan Elggren; Katie Postma | not relevant to NPC combat: the last 20 percent of production and its schedule | n/a | none | n/a |
| SGW-H02-b | 18:29 BigWorld (Backend) and Unreal (Front End) | Dan Elggren | not relevant to NPC combat: engine pipeline; artists could not get assets through the BigWorld front end | n/a | none | n/a |
| SGW-H02-c | 25:24 A Complicated Piece of Software | David Read; Dan Elggren | not relevant to NPC combat: development cost and software complexity | n/a | none | n/a |
| SGW-H02-d | 43:03 Demetrius Comes, Technical Director | Dan Elggren; David Read | not relevant to NPC combat: technical leadership and the colour-blind UI test case | n/a | none | n/a |
| SGW-H02-e | 45:20 BigWorld and Unreal Part 2 | Dan Elggren | not relevant to NPC combat: merging the BigWorld back end with the Unreal front end | n/a | none | n/a |
| SGW-H02-f | 1:08:07 Cover System | Dan Elggren | NPCs cannot see cover as players do, so the team placed cover elements in the world; the aim was NPC encounters that changed each time, not the standard MMO fight. | Retrospective developer recollection | H04a, H04b | cover-element placement and NPC cover-use scripts in the cooked packages (C15 search) |
| SGW-H02-g | 1:11:06 Flanking | David Read (host) | The host says NPCs spotted the player and then flanked from the sides, which he calls new for games; no developer confirms the detail in this passage. | Unresolved | H04a, H04b | AI scripts in the cooked packages; SGW-C01c |
| SGW-H02-h | 1:12:21 Cluttered User Interface VS Immersion | Dan Elggren; Katie Postma | The cover indicator showed cover state and shifted with position in the object; reviewers called the UI busy, and the team iterated on feel to balance MMO UI with shooter play. | Retrospective developer recollection | H04b (directional cover indicator) | as SGW-C01b |
| SGW-H02-i | 1:17:34 Minigames | David Read; Dan Elggren | not relevant to NPC combat: anecdote about mini-games first working | n/a | none | n/a |

### SGW-H03 (EP430, 2026-04-21)

| Id | Chapter | Speaker | Finding | Class | Informs | Confirm |
|---|---|---|---|---|---|---|
| SGW-H03-a | whole episode (L07) | Torri Higginson, narrator | The pitch names two player factions: Stargate Union (SGC, Free Jaffa, Asgard) and the Praxis (New Mind Goa'uld, Fundamentalist Jaffa, renegade Op-CORE). Faction identity only. | Original design intention | roster faction labels | The faction fields in client and seed data |

### SGW-H04 (EP433, 2026-04-26; guest Christopher Klug, creative director)

Chapter titles come from L08. Speaker is Klug unless stated.

| Id | Chapter time and title | Finding (paraphrase) | Class | Informs | Confirm |
|---|---|---|---|---|---|
| SGW-H04-a | 13:14 Stargate Inside a Game Space | not relevant to NPC combat: game-framing anecdote | n/a | none | n/a |
| SGW-H04-b | 22:55 The Show is About Friendship | not relevant to NPC combat: judged the show by relationships | n/a | none | n/a |
| SGW-H04-c | 32:03 Stargate Worlds Story | Story is serial, picking up after season eight; no lore required. | Retrospective developer recollection | none (story) | n/a |
| SGW-H04-d | 36:29 Ra's Rebirth | Ra as central villain was proposed by the team and accepted by the show's writer. | Retrospective developer recollection | roster (Ra encounters) | Ra data in seeds and client |
| SGW-H04-e | 40:14 Six Playable Races | Six factions: three Union races plus Goa'uld, Fundamentalist Jaffa and OP-CORE. | Retrospective developer recollection | faction labels | as SGW-H03-a |
| SGW-H04-f | 49:32 MMO's Should Be Fun | Klug says combat systems must be built and tested first, because unbalanced combat undermines world-building, and that the cover-system debate took a long time; this displaced time for the mini-game path. Transcript is untimed; band matched by content. | Retrospective developer recollection | known-limitation wording, H04a/H04b, A track | C15 search before any Known limitation |
| SGW-H04-g | 55:10 Storytelling in MMOs | Klug recalls the design staff could deliver an interesting combat system; the problem was not whether combat worked but how long it took to build levels. Placed here by the topic switch to story; transcript untimed. | Retrospective developer recollection | known-limitation wording, A track | C15 search before any Known limitation |
| SGW-H04-h | 1:00:02 Whimsy in the Game | not relevant to NPC combat: voice-cost trade-off | n/a | none | n/a |
| SGW-H04-i | 1:11:06 A Series of Missions | not relevant to NPC combat: missions written as player verbs | n/a | none | n/a |
| SGW-H04-j | 1:16:55 The New Goa'uld | Art proposed the fashion-house Goa'uld look; design followed. Appearance only. | Retrospective developer recollection | roster look | Goa'uld models in client |
| SGW-H04-k | 1:52:00 Onboarding of Players | not relevant to NPC combat: onboarding | n/a | none | n/a |

### SGW-H05 (EP442, 2026-05-16; Howard Lyon, art director; David Read and Katie Postma as co-speakers, inferred)

| Id | Chapter time and title | Finding (paraphrase) | Class | Informs | Confirm |
|---|---|---|---|---|---|
| SGW-H05-a | 17:38-36:59 world paintings | not relevant to NPC combat: establishing paintings and ruins | n/a | none | n/a |
| SGW-H05-b | 37:08 Asgard Designs | Asgard were planned to fly with player-accompanying drones, moving unlike Jaffa; cut before much content existed. | Retrospective developer recollection | roster, pets (drone idea) | search client packages for Asgard drone assets |
| SGW-H05-c | 42:01 Asgard Armor | not relevant to NPC combat: armour concepts | n/a | none | n/a |
| SGW-H05-d | 43:16 Asgard Drones | Drone concepts had offensive, science and defensive variants with colour schemes, upgraded by player level, orbiting the owner. | Retrospective developer recollection | pets, ability presentation | as SGW-H05-b |
| SGW-H05-e | 45:04-54:28 Armor Sets | not relevant to NPC combat: player armour tiers | n/a | none | n/a |
| SGW-H05-f | 1:05:20 Art Can Drive the Story | not relevant to NPC combat: art-story interplay | n/a | none | n/a |
| SGW-H05-g | 1:09:00 Designing Ra | Ra's silhouette was designed first for recognition; visual remark only. | Retrospective developer recollection | none | n/a |
| SGW-H05-h1 | 1:17:11 Developing the Straegis | Straegis were meant not to animate like humans: they could turn 180 degrees by flipping their parts, separate and reassemble, with parts orbiting a central torso and head and levitating; smoke emitted. | Retrospective developer recollection | H06a, T02 (non-humanoid turning), D26..D28 (Beacon, Titan, Fighter dossiers) | Straegis AnimTree, BodySet and component-attachment data in the client packages |
| SGW-H05-h2 | 1:17:11 Developing the Straegis | Lyon imagined bullets passing through the gaps between parts; the hosts joked that hits would not hurt it. Not a stated rule. | Retrospective developer recollection | none (does not establish hit or immunity rules; directive 9) | seed and effect data for Straegis |
| SGW-H05-i | 1:21:51 Straegis Could Have Been the Titans | The show's writers suggested the name Titans for them; Lyon says a Titan name would have pushed the look elsewhere. Naming only. | Retrospective developer recollection | none | n/a |
| SGW-H05-j | 1:25:28 An Android Artwork | not relevant to NPC combat: single concept piece | n/a | none | n/a |
| SGW-H05-k | 1:29:32 Different Jaffa Concepts | Jaffa were designed at about three times human size, with opening headdresses and several armour sets. Appearance only. | Retrospective developer recollection | roster look, Jaffa NPC scale (scale is only a search hint; no number is set here) | Jaffa model scale in the cooked packages; compare with seeds |

### SGW-H06 (EP459, 2026-08-08; Steve Garvin and Sean Dugan, content leads)

| Id | Chapter time and title | Speaker | Finding (paraphrase) | Class | Informs | Confirm |
|---|---|---|---|---|---|---|
| SGW-H06-a | 11:32 Directorial Vision | Garvin (inferred) | not relevant to NPC combat: management style | n/a | none | n/a |
| SGW-H06-b | 13:00 Extremely Ambitious | Dugan (inferred) | not relevant to NPC combat: scope and schedule | n/a | none | n/a |
| SGW-H06-c | 16:34 Big Risks | Garvin (inferred) | not relevant to NPC combat: changing planets | n/a | none | n/a |
| SGW-H06-d | 19:03 Combat System | Garvin (inferred) | Cover-based combat departed from level-based MMO norms and needed line-of-sight, blocking and packet-transmission work, plus NPC AI that found cover. | Retrospective developer recollection | H04a-c, A track, B | Cover and line-of-sight code in the client and any server-side equivalent (C15 search) |
| SGW-H06-e | 19:36 Never Fully Materialized | Garvin (inferred) | The game never reached its intended form; playable parts showed promise, but content and polish remained. | Retrospective developer recollection | Known-limitation wording (no tree may be marked absent on this alone) | C15 search of every tree before any `Known limitation` |
| SGW-H06-f | 24:34 Era and Setting | Garvin (inferred) | not relevant to NPC combat: setting period | n/a | none | n/a |
| SGW-H06-g | 25:52 Conceiving the Story | Garvin or Dugan (inferred) | not relevant to NPC combat: story conception | n/a | none | n/a |
| SGW-H06-h | 38:30 Pitching the Furlings | Dugan (inferred) | not relevant to NPC combat: story pitch | n/a | none | n/a |
| SGW-H06-i | 40:59 Furlings Tied the Game Together | Garvin (inferred) | not relevant to NPC combat: plot role | n/a | none | n/a |
| SGW-H06-j | 1:21:52 Dream Voice Casting | Dugan (inferred) | not relevant to NPC combat: casting wishes | n/a | none | n/a |
| SGW-H06-k | 1:23:06 Voice-over Work | Garvin (inferred) | not relevant to NPC combat: voice-over scope | n/a | none | n/a |

## Step 3b: search results (H01-5)

| Id | Search target | Result |
|---|---|---|
| SGW-C05 | Wayback CDX, `videogamer.com/previews/stargate-worlds*` | hit: only the interview already in L12 (capture 2026-03-02); nothing further |
| SGW-C06 | Wayback CDX, `gamespot.com/stargate-worlds*` | hit: `http://www.gamespot.com/stargate-worlds/previews/stargate-worlds-qanda-first-look-behind-the-stargate-6184182/`, capture 2012-02-08; a Q&A preview; not read, so no class or date is assigned. NM-H01d reads the capture |
| SGW-C07 | Wayback CDX, Escapist and Ten Ton Hammer Stargate Worlds pages | none found: the CDX wildcard query returned no rows (may be an outage artefact; retry) |
| SGW-C08 | Wayback CDX, `stargateworlds.com/*` (developer diary and video pages) | not searched: archive.org returned "Temporarily Offline" |
| SGW-C09 | Linked footage on the Dial the Gate and YouTube pages of SGW-H01..H06 | none found: L01-L06 were fetched for their og:title metadata only and not searched for footage links; L07-L10 were read for chapter content only, not for footage links. NM-H01d lists the footage chapters. |
| SGW-C10 | Archive chapter 37:33 on EP398 (L16, https://www.dialthegate.com/dtg/398-stargate-worlds-premiere-with-nick-lamartina-senior-sound-designer) | Unresolved: archive Q&A with Nick LaMartina, clip not read; the page gives no date for it. Provenance as stated on the page: an archive clip on the EP398 episode page. Class: Unresolved. |
| SGW-C11 | Archive chapter 2:07:45 on EP398 (L16, https://www.dialthegate.com/dtg/398-stargate-worlds-premiere-with-nick-lamartina-senior-sound-designer) | Unresolved: archive developer profile with Nick LaMartina, clip not read; the page gives no date for it. Provenance as stated on the page: an archive clip on the EP398 episode page. Class: Unresolved. |
| SGW-C12 | Archive chapter 0:27 on EP412 (L17, https://www.dialthegate.com/dtg/412-stargate-worlds-part-2-with-dan-elggren-studio-lead) | Unresolved: archive USS Midway footage, not watched; the page gives no source or date for the footage. Class: Unresolved. |
| SGW-C13 | Interview chapter 10:30 on EP412 (L17, https://www.dialthegate.com/dtg/412-stargate-worlds-part-2-with-dan-elggren-studio-lead) | Unresolved: TenTonHammer interview from Leipzig, clip not read; the page gives no date for it. Class: Unresolved. |
| SGW-C14 | Chapter 2:08:37 "Post-Interview Discussion" on EP412 (L17, https://www.dialthegate.com/dtg/412-stargate-worlds-part-2-with-dan-elggren-studio-lead) | Unresolved: a post-interview discussion, not footage; not read; the page gives no date for it. Class: Unresolved. |

## Claim reconciliation (closing table)

| Claim | Sources that agree | Sources that conflict | Winner under C18 |
|---|---|---|---|
| NPCs take cover and flank | SGW-C01c, SGW-C03b (statements), SGW-H06-d (recollection) | none | None yet decides it: a client script or asset finding would win; until then STRONGLY INFERRED as design intent |
| Cover direction is shown to the player | SGW-C01b | none | Needs an asset or Lua finding; lower classes only direct the search |
| Cover maths ran in C++ not Python | SGW-C04a | none | Binary finding wins; the search is open |
| The combat system was unfinished | SGW-H06-e | possibly a client or binary finding of working cover AI | An asset or binary finding beats the recollection; no `Known limitation` without the C15 search |
| Combat system was advanced versus unfinished | SGW-H04-g (Klug: the combat system itself worked; level building was the bottleneck). The L14 reporter's remark that it "survived the prototype phase" is not a developer statement and is not counted. | SGW-H06-e | An asset or binary finding wins; no `Known limitation` without the C15 search |
| Focus lowers survivability | SGW-C01e | none | Ability and effect data decides |
| Original sound arrived late by distance | SGW-H01-g (recollection: the delay grew with distance, a designed effect) | none | `re/sound-inventory.md` and A26b decide the value |

## Open items

- SGW-H04-f and SGW-H04-g: the transcript is untimed; the level-building remark is placed in the 55:10 chapter by topic switch only.
- SGW-C02 and SGW-C06: NM-H01d reads their archive.org captures.
- SGW-C07 to SGW-C09: NM-H01d reruns the CDX queries and the footage listing (step 3b).
- Wayback timestamps for L01-L10 and L12-L17 were rechecked on 2026-12-01 (rule 5); L07-L10 and L17 read `none`.
