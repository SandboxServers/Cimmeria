# Historical developer evidence registry (NM-H01)

Type: reference. Audience: engineers and campaign packet authors. Last updated: 2026-12-05. Companions: [work-packets-final.md, contract C18](../work-packets-final.md#contract-c18-historical-evidence-classes), [story-research.md](../../four-zone-planning/story-research.md), [README.md](../README.md).

This registry lists what developers said about Stargate Worlds combat, in 2006-2010 press and in the 2026 Dial the Gate interviews. Every finding row carries a C18 class. Its C2 label is STRONGLY INFERRED unless a cell says otherwise; no class used here can earn a higher label (contract C18). Rows classed `n/a` are `not relevant` rows and carry no label. Rows in the recollection and statement classes direct a search; they never set a number, formula, binding, timing or asset name. Findings are paraphrased; no transcript, quotation over ten words, audio, video or image is stored here.

## Method and limits

- The Dial the Gate episode pages for EP430, EP433, EP442 and EP459 were fetched on 2026-12-01. Their transcripts carry **no inline timestamps**, only a chapter list. Each chapter row is matched by chapter title to the nearest passage; speaker attribution within a chapter is inferred from the page's named guests and is marked `inferred`.
- The six YouTube pages (L01-L06) were fetched by NM-H01c on 2026-12-01 and read `ok`; the title cells are the pages' `og:title` metadata (the HTML `<title>` is only `YouTube`); no video was downloaded. EP398 and EP412 were fetched by NM-H01b on 2026-12-01 (L16, L17); their chapter rows are in the SGW-H01 and SGW-H02 tables.
- web.archive.org was blocked for the NM-H01 page fetcher. NM-H01d read archive.org captures with plain GETs (each row gives the capture timestamp). Every Wayback CDX query that failed is marked `not completed` with its status codes; no `none found` rests on a failed query.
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

Class for all rows: Contemporary developer statement. C2 ceiling: STRONGLY INFERRED. Rows SGW-C01g..C01q, SGW-C02a..d and SGW-C06a..b cite archive.org captures; the live-URL rows keep their own results (L13 refusal).

| Id | Source, date | Speaker and role | Topic | Finding (paraphrase) | Informs | What would confirm it |
|---|---|---|---|---|---|---|
| SGW-C01a | L12, 2008-09-12 (Leipzig GC) | Dan Elggren, studio head | cover-based combat | Combat is a cover-based RPG system with dice-style resolution, not a shooter; players use suppression, sustained fire, grenades and abilities. | A track, B | The client's ability and cover scripts and `docs/protocol/` combat opcodes |
| SGW-C01b | L12 | Dan Elggren | cover HUD | A circular HUD element shows cover type and angle and the direction of incoming damage, coloured by protection level. | H04a, H04b (directional cover) | HUD Lua and Scaleform assets; a client-side search for the incoming-damage indicator |
| SGW-C01c | L12 | Dan Elggren | enemy AI | Mobs take cover while being shot; mobs and players use the environment to take flanking positions; cover is a buff. Elggren says cover was chosen to make the AI smarter and force players to move and anticipate. | H04a, H04b, H04c | NPC AI scripts in the cooked packages; C15 search of every tree for flank or cover-seek logic |
| SGW-C01d | L12 | Dan Elggren | content | Post-launch content was to add new creatures; no types named. | none | not relevant to NPC combat: no detail |
| SGW-C01e | L12, 2008-09-12 | Dan Elggren, studio head | Health and Focus | The HUD shows health and Focus as two bars; Focus is described as battlefield focus, and losing it makes the player lose much more health; abilities restore it. | H05 (role of Focus) | ability and effect data for Focus changes; client HUD Lua; docs/protocol combat fields |
| SGW-C01f | L12, 2008-09-12 | Dan Elggren, studio head | cover feedback | Cover is described as a buff, not a snap-to-cover mechanic. The indicator shows cover type and angle (yellow medium, green high) and where damage lands, and a top-of-screen readout shows the target's cover and the player's cover to the target. | H04b (directional cover), directive 6.2 (no snap-to-cover) | as SGW-C01b |
| SGW-C02a | Wayback 20250114031205 of `https://www.gamespot.com/articles/stargate-worlds-developer-qanda/1100-6198034/` (L13), page date 2008-09-22 | Chris Klug, creative director | combat design | Combat was described as maneuver and tactics, not a hit-point battle; he also says the one-on-many paradigm changes the dynamic of the battlefield. | A track, H04a, H04c | formula and hit-resolution data (binary or `.def` search); this row only directs it |
| SGW-C02b | same capture | Chris Klug | cover placement | Cover was described as hand-placed, neither destructible nor mobile. | H02-f, H04b | cover-element placement in the cooked packages (C15 search) |
| SGW-C02c | same capture | Chris Klug | mini-games and guards | A mini-game could distract an enemy guard. | H04a, B | guard AI scripts in the cooked packages |
| SGW-C02d | same capture | Jay Ambrosini, combat specialist (answer relayed by Klug) | Goa'uld weapons | Staff weapons were described as slow-firing and heavy-hitting, with beam shots that pass through several enemies in a line and charged bursts that explode at a set distance; the zat was described as a short-range, fast-firing sidearm. | A track (staff projectile presentation), B | staff and zat ability data and projectile scripts (`re/staff-projectile.md`); this row only directs the search |
| SGW-C03a | L14, 2007-09-10 (AGDC 07) | Kevin Balentine, speaking for Cheyenne Mountain (title not stated) | combat style | Tactical third-person RPG combat that rewards planning and cover use. | A track, H04 | As SGW-C01a |
| SGW-C03b | L14 | Kevin Balentine | AI evaluation | Enemies assess the situation in real time rather than following scripted encounters; their response depends on where the player entered (one door versus another). | H04a, H04c, B (aggro) | Spawner and AI-state data in the original server scripts; decoded NPC behaviour tables |
| SGW-C03c | L14 | Kevin Balentine | factions | Names the Op-Core as a new group made with the show's writers. | roster context | not relevant to NPC combat beyond faction context |
| SGW-C04a | L15, 2008-03-25 | Demetrius Comes, technology director | cover maths | Cover calculations were moved from Python to C++ during core engine changes. | H04a, H04b (where the cover check ran) | Binary search for the cover routine; compare with the entity-script split |
| SGW-C04b | L15 | Demetrius Comes | latency | Client-side prediction against server authority plus latency-offset techniques keep combat from feeling sluggish. | A track (synchronization) | `re/client-combat-timing.md`, packet traces |
| SGW-C04c | L15 | Demetrius Comes | content tool | An internal tool, SpecSuite, set up spawns, event-driven AI data, mobs and loot tables. | D (data), roster | `tools/` and `docs/content/` searches for SpecSuite-shaped exports |
| SGW-C04d | L15 | Demetrius Comes | sound and music | none found: article carries no sound or music answer | O | n/a |
| SGW-C06a | Wayback 20120208175826 of `http://www.gamespot.com/stargate-worlds/previews/stargate-worlds-qanda-first-look-behind-the-stargate-6184182/` (step 3b hit), posted 2008-01-05 | Rod Nakamoto, Cheyenne Mountain | enemy AI | Enemy AI was described as really smart. | A track, H04a | As SGW-C01c; AI scripts in the cooked packages |
| SGW-C06b | same capture | Rod Nakamoto | cover system | The cover system was described as far beyond anything in the genre. Reader comments on the page are not used. | H04b | As SGW-C01b and SGW-C01f |
| SGW-C01g | Escapist dev journal, 2007-11-27 (Wayback 20211022164455) | Josh Kurtz, lead world builder | cover in combat | Cover was described as anything that looks like cover; every environment has some, and ranged combat is used mostly by sentient enemies who build hardpoints, so combat spaces are dense with cover. | H04b, H02-f | cover-element placement in the cooked packages (C15 search) |
| SGW-C01h | Escapist dev journal, 2008-02-05 (Wayback 20211027001800) | Sean Dugan, lead content designer | setting | The journal places the game after the show's canon and says players can move between planets without being overwhelmed by the enemies they face. | roster context | faction and enemy data in the client and seed packages |
| SGW-C01i | Escapist interview, 2007-01-09 (Wayback 20211022034226) | Dan Elggren | combat tactics | Players and mobs were to use cover, flanking and suppressing fire, with squad-based tactics rather than bunny-hopping. | A track, H04a, H04b | As SGW-C01c; AI scripts in the cooked packages |
| SGW-C01j | Escapist interview, 2007-10-30 (Wayback 20220117225146) | Kevin Balentine, PR manager | launch scope | Launch focuses on the early episodes, so the Ori are not part of the launch context; no combat statement. | roster context | not relevant to NPC combat beyond faction context |
| SGW-C01k | Escapist preview, 2008-04-09 (Wayback 20220122140810) | Chris Klug, creative director | enemy AI | The AI was said to set the game apart: enemies react to the player, which brings cover, flanking and teamwork. | H04a, H04b, H04c | As SGW-C01c; AI scripts in the cooked packages |
| SGW-C01l | TTH post-trailer interview, 2008-01-14 (Wayback 20220521030728) | Chris Klug | Asgard drones | Asgard drones do much of the Asgard heavy lifting, combat included. | roster context, H04 | drone and Asgard NPC data in the cooked packages |
| SGW-C01m | TTH Klug Q&A, 2008-09-24 (Wayback 20201019152757) | Chris Klug; Jay Ambrosini (relayed) | cover system and weapons | Klug showed a gameplay video of the cover system; Ambrosini walked through each weapon type, including the Goa'uld list. | H04b, A track | cover data; weapon data (C02d search) |
| SGW-C01n | Wayback 20070821192040 of `http://www.stargateworlds.com:80/interview/20/554/`, page date 2007-06-18 | Dan Elggren, studio head | combat design | Combat mechanics were still being fleshed out at production week 50; the combat dynamics were said to allow a new style of gameplay; non-combat play was described as mini-games and exploration. | A track | formula and hit-resolution data (as SGW-C02a); this row only directs the search |
| SGW-C01o | TTH post-trailer interview, 2008-01-14 (same capture) | Dan Elggren (named Dan in the Q&A) | combat style | Combat was described as not a shooter or twitch game: players click a target as in a typical MMORPG, enemies use cover, and managing group and targets matters. | A track, H04a, H04b | As SGW-C01a; AI scripts in the cooked packages |
| SGW-C01p | same capture | Chris Klug | range and cover | Combat was said to happen at range about nine times in ten; enemies shoot from range instead of rushing into melee, players should look for enemy cover and take their own, and standing in the open is more dangerous. | H04a, H04b, B | AI scripts and ability range data; as SGW-C01c |
| SGW-C01q | same capture | Chris Klug; Dan Elggren | drone control | The drone was described as under the player's direct control, unlike the classic pets that also exist; Elggren likened it to body armour. | roster context, pets | pet and drone entity data in the cooked packages |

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
| SGW-C06 | Wayback CDX, `gamespot.com/stargate-worlds*` | hit: the Q&A preview capture of 2012-02-08, read in NM-H01d as SGW-C06a and SGW-C06b; the same query also lists the video, news, image and listing pages (SGW-C76 to SGW-C79) |
| SGW-C07 | Wayback CDX, Escapist and Ten Ton Hammer Stargate Worlds pages | hit: Escapist prefix query `escapistmagazine.com/stargate*` completed (46 rows, 2026-12-01; the Stargate Worlds pages are SGW-C28 to SGW-C41 and SGW-C80). Ten Ton Hammer wildcard: `not completed` (500, 500, 503), superseded by the prefix query `tentonhammer.com/articles/stargate*` completed with 33 rows (the Stargate Worlds pages are SGW-C42 to SGW-C61; the Bernert interview is SGW-C23 and the Toole chat SGW-C24) |
| SGW-C08 | Wayback CDX, `stargateworlds.com/*` (developer diary and video pages) | hit: query refiltered (`original:.*(diary|video|trailer|interview|developer).*`, limit 200, not truncated: 15 rows) and completed; rows SGW-C62 to SGW-C75 (all 15 rows). Listing captures `?fromthedevelopers` (20060828084708) and `?interviews` (20060828115614) read; they name Anne Toole and Jake Simpson interviews (SGW-C25, SGW-C26) |
| SGW-C09 | Linked footage on the Dial the Gate and YouTube pages of SGW-H01..H06 | hit: the EP433 and EP442 chapter lists give footage and featurette chapters, rows SGW-C15 to SGW-C21 (class Unresolved: the page gives no source or date) |
| SGW-C10 | Archive chapter 37:33 on EP398 (L16, https://www.dialthegate.com/dtg/398-stargate-worlds-premiere-with-nick-lamartina-senior-sound-designer) | Unresolved: archive Q&A with Nick LaMartina, clip not read; the page gives no date for it. Provenance as stated on the page: an archive clip on the EP398 episode page. Class: Unresolved. |
| SGW-C11 | Archive chapter 2:07:45 on EP398 (L16, https://www.dialthegate.com/dtg/398-stargate-worlds-premiere-with-nick-lamartina-senior-sound-designer) | Unresolved: archive developer profile with Nick LaMartina, clip not read; the page gives no date for it. Provenance as stated on the page: an archive clip on the EP398 episode page. Class: Unresolved. |
| SGW-C12 | Archive chapter 0:27 on EP412 (L17, https://www.dialthegate.com/dtg/412-stargate-worlds-part-2-with-dan-elggren-studio-lead) | Unresolved: archive USS Midway footage, not watched; the page gives no source or date for the footage. Class: Unresolved. |
| SGW-C13 | Interview chapter 10:30 on EP412 (L17, https://www.dialthegate.com/dtg/412-stargate-worlds-part-2-with-dan-elggren-studio-lead) | Unresolved: TenTonHammer interview from Leipzig, clip not read; the page gives no date for it. Class: Unresolved. |
| SGW-C14 | Chapter 2:08:37 "Post-Interview Discussion" on EP412 (L17, https://www.dialthegate.com/dtg/412-stargate-worlds-part-2-with-dan-elggren-studio-lead) | Unresolved: a post-interview discussion, not footage; not read; the page gives no date for it. Class: Unresolved. |
| SGW-C15 | Footage chapter 1:06:57 "Teasers" on EP433 (L08, https://www.dialthegate.com/dtg/433-stargate-worlds-part-3-with-christopher-klug-creative-director) | Unresolved: chapter title only; not watched; no source or date on the page. |
| SGW-C16 | Event chapter (may carry footage) 1:54:05 "The Comic Con Panel" on EP433 (L08) | Unresolved: chapter title only; not watched; no source or date on the page. |
| SGW-C17 | Interview chapter 57:58 "IRS interview" on EP442 (L09, https://www.dialthegate.com/dtg/442-stargate-worlds-part-4-with-howard-lyon-art-director) | Unresolved: chapter title only; not watched; no source or date on the page. |
| SGW-C18 | Event chapter (may carry footage) 1:00:52 "Stargate Worlds at E3" on EP442 (L09) | Unresolved: chapter title only; not watched; no source or date on the page. |
| SGW-C19 | Event chapter (may carry footage) 1:02:50 "Stargate Worlds at San Diego Comic-Con" on EP442 (L09) | Unresolved: chapter title only; not watched; no source or date on the page. |
| SGW-C20 | Event chapter (may carry footage) 1:36:52 "USS Midway Screening" on EP442 (L09) | Unresolved: chapter title only; not watched; no source or date on the page. |
| SGW-C21 | Featurette chapter 1:43:10 "Howard Lyon Stargate Worlds Featurette" on EP442 (L09) | Unresolved: chapter title only; not watched; no source or date on the page. |
| SGW-C22 | Trailer page `https://www.dialthegate.com/dtg/watch-the-hd-stargate-worlds-trailer-and-hear-how-it-created-the-theme` | Unresolved: trailer clip dated 2026-02-08, 6:50 long; no transcript; not watched. Not relevant to NPC combat as far as the page shows. |
| SGW-C23 | Wayback 20160529020931 of `http://www.tentonhammer.com:80/articles/stargate-worlds-interview-with-chris-bernert`, page date 2006-09-13 | Unresolved: Chris Bernert, senior game designer. The capture text holds the article summary (it promises a look at combat) and no question-and-answer body; not read for combat statements. |
| SGW-C24 | Wayback 20160529110741 of `http://www.tentonhammer.com:80/articles/stargate-worlds-stargate-game-chats-with-anne-toole`, page date 2006-08-14 | Unresolved: Anne Toole, lead writer. The capture shows only the opening answers, about writing; no combat answer was reached. |
| SGW-C25 | Linked interview on the `?interviews` listing (Wayback 20060828115614 of `http://www.stargateworlds.com/?interviews`) | Unresolved: Anne Toole interview named on the listing; linked page not read. |
| SGW-C26 | Linked interview on the `?interviews` listing (same capture) | Unresolved: Jake Simpson interview named on the listing; linked page not read. |
| SGW-C27 | Wayback CDX prefix query for the VideoGamer Elggren interview, part two | none found: Wayback CDX queries completed on 2026-12-01 (videogamer.com/previews/stargate* returned only the part-one page of L12 and its Firefox variant; videogamer.com/previews/*elggren* and videogamer.com/features/stargate* returned no rows); the L12 page links no part two |
| SGW-C28 | Wayback 20211022164455 of https://www.escapistmagazine.com/stargate-worlds-dev-journal-cover-in-combat-an-interrogation/ (page date 2007-11-27) | Contemporary developer statement: row SGW-C01g |
| SGW-C29 | Wayback 20211027001800 of https://www.escapistmagazine.com/stargate-worlds-dev-journal-whose-stargate-is-it/ (2008-02-05) | Contemporary developer statement: row SGW-C01h |
| SGW-C30 | Wayback 20211022034226 of https://www.escapistmagazine.com/stargate-worlds-exclusive-interview-with-dan-elggren/ (2007-01-09) | Contemporary developer statement: row SGW-C01i |
| SGW-C31 | Wayback 20220117225146 of https://www.escapistmagazine.com/stargate-worlds-interview-with-kevin-balentine/ (2007-10-30) | Contemporary developer statement: row SGW-C01j |
| SGW-C32 | Wayback 20220122140810 of https://www.escapistmagazine.com/stargate-worlds-warcrys-preview/ (2008-04-09) | Contemporary developer statement: row SGW-C01k |
| SGW-C33 | Wayback 20221130014235 of https://www.escapistmagazine.com/stargate-producer-calls-stargate-worlds-a-waste/ (2009-04-06) | n/a: not relevant to NPC combat: the producer's comments on the stalled release |
| SGW-C34 | Wayback 20221128093238 of https://www.escapistmagazine.com/stargate-worlds-developer-running-out-of-money/ (2008-12-08) | n/a: not relevant to NPC combat: studio finances and beta schedule |
| SGW-C35 | Wayback 20221203064329 of https://www.escapistmagazine.com/stargate-worlds-studio-ceases-operations/ (2010-03-29) | n/a: not relevant to NPC combat: receivership and sale of the game |
| SGW-C36 | Wayback 20221126221446 of https://www.escapistmagazine.com/stargate-worlds-is-still-alive/ (2009-04-08) | n/a: not relevant to NPC combat: studio status after the downturn |
| SGW-C37 | Wayback 20230325145947 of https://www.escapistmagazine.com/stargate-worlds-now-taking-beta-applications/ (2008-04-30) | n/a: not relevant to NPC combat: beta applications |
| SGW-C38 | Wayback 20220121023903 of https://www.escapistmagazine.com/stargate-worlds-two-exclusive-screenshots/ (2007-10-03) | n/a: not relevant to NPC combat: two screenshots; no developer named |
| SGW-C39 | Wayback 20220120082555 of https://www.escapistmagazine.com/stargate-worlds-exclusive-screenshots-1/ (2007-10-30) | n/a: not relevant to NPC combat: two screenshots (Agos, Jaffa tent); no developer named |
| SGW-C40 | Wayback 20231107131401 of https://www.escapistmagazine.com/stargate-worlds-store-goes-live-game-still-uncertain/ (2008-12-18) | n/a: not relevant to NPC combat: store launch and studio status |
| SGW-C41 | Wayback 20231107035313 of https://www.escapistmagazine.com/stargate-worlds-studio-sued-for-unpaid-bills/ (2009-03-17) | n/a: not relevant to NPC combat: lawsuit over unpaid bills |
| SGW-C42 | Wayback 20220521030728 of https://www.tentonhammer.com/articles/stargate-worlds-a-post-trailer-interview-with-the-team | Contemporary developer statement: rows SGW-C01l, SGW-C01o to SGW-C01q |
| SGW-C43 | Wayback 20201019152757 of https://www.tentonhammer.com/articles/stargate-worlds-chris-klug-q-a | Contemporary developer statement: row SGW-C01m |
| SGW-C44 | Wayback 20220512001354 of https://www.tentonhammer.com/articles/stargate-worlds-exclusive-artwork-and-an-interview-with-kevin-balentine | n/a: not relevant to NPC combat: 2007-10-22 interview on concept art and market conditions; read in full (`https://web.archive.org/web/20220512001354/...` form; the Bernert teaser in the sidebar is not the interview) |
| SGW-C45 | Wayback 20160529020525 of http://www.tentonhammer.com:80/articles/stargate-worlds-developer-profile | Unresolved: capture returned navigation text only; not read. |
| SGW-C46 | Wayback 20160529110938 of http://www.tentonhammer.com:80/articles/stargate-worlds-an-exclusive-ion-interview-with-joe-ybarra | Unresolved: opening read only (publishing role); no combat answer reached. |
| SGW-C47 | Wayback 20190721092045 of http://www.tentonhammer.com/articles/stargate-worlds-q-a-first-look-behind-the-stargate | n/a: not relevant to NPC combat: link post summarising the GameSpot Nakamoto Q&A (rows SGW-C06a, SGW-C06b); the interview body is on GameSpot |
| SGW-C48 | Wayback 20190717193413 of http://www.tentonhammer.com/articles/stargate-worlds-closed-beta-combat-screenshots | Unresolved: screenshot announcement; no developer statement read; screenshots not examined. |
| SGW-C49 | Wayback 20250917145844 of https://www.tentonhammer.com/articles/stargate-worlds-occupying-comic-con | n/a: not relevant to NPC combat: convention news |
| SGW-C50 | Wayback 20160529020530 of http://www.tentonhammer.com:80/articles/stargate-worlds-preview | Unresolved: capture not read beyond navigation text. |
| SGW-C51 | Wayback 20250618092418 of https://www.tentonhammer.com/articles/stargate-worlds-warcry-s-preview | Unresolved: capture not read beyond the byline. |
| SGW-C52 | Wayback 20201019154517 of https://www.tentonhammer.com/articles/stargate-worlds-moving-ahead-atlantis-cancelled | n/a: not relevant to NPC combat: Atlantis cancellation news |
| SGW-C53 | Wayback 20210125024631 of https://www.tentonhammer.com/articles/stargate-worlds-set-to-release-fourth-quarter-2008 | n/a: not relevant to NPC combat: release-window news |
| SGW-C54 | Wayback 20201019155405 of https://www.tentonhammer.com/articles/stargate-worlds-sets-date-for-closed-beta | n/a: not relevant to NPC combat: closed-beta date news |
| SGW-C55 | Wayback 20201019161405 of https://www.tentonhammer.com/articles/stargate-worlds-open-beta-will-be-just-before-launch | Unresolved: opening read only. |
| SGW-C56 | Wayback 20201019154724 of https://www.tentonhammer.com/articles/stargate-worlds-adds-art-while-teal-c-stops-by | n/a: not relevant to NPC combat: concept-art news |
| SGW-C57 | Wayback 20201019152702 of https://www.tentonhammer.com/articles/stargate-worlds-beta-keys-available-for-premium-members | n/a: not relevant to NPC combat: beta key news |
| SGW-C58 | Wayback 20201019155427 of https://www.tentonhammer.com/articles/stargate-worlds-avatar-contest | n/a: not relevant to NPC combat: contest |
| SGW-C59 | Wayback 20190819034611 of http://www.tentonhammer.com/articles/stargate-worlds-more-new-images | Unresolved: capture not read (no body text). |
| SGW-C60 | Wayback 20160529110624 of http://www.tentonhammer.com:80/articles/stargate-worlds-new-screenshots-5e4c3069-5817-45c1-a15c-1d2cd83f897f | Unresolved: capture not read. |
| SGW-C61 | Wayback 20240601175801 of https://www.tentonhammer.com/articles/stargate-worlds-tollana-concept-art | n/a: not relevant to NPC combat: Tollan concept art and lore |
| SGW-C62 | Wayback 20060828084708 of http://www.stargateworlds.com:80/?fromthedevelopers (also `?id=fromthedevelopers`, 20060515160610) | n/a: not relevant to NPC combat: index page, no statement |
| SGW-C63 | Wayback 20070821192040 of http://www.stargateworlds.com:80/interview/20/554/ (page date 2007-06-18) | Contemporary developer statement: row SGW-C01n |
| SGW-C64 | Wayback 20071103054735 of http://www.stargateworlds.com:80/cmoc/interview/ | n/a: not relevant to NPC combat: listing page, no statement |
| SGW-C65 | Wayback 20070627043056 of http://www.stargateworlds.com:80/interview/ | n/a: not relevant to NPC combat: listing page, no statement |
| SGW-C66 | Wayback 20070702162842 of http://www.stargateworlds.com:80/rss/video/ | n/a: not relevant to NPC combat: video feed; footage not watched |
| SGW-C67 | Wayback 20060515160229 of http://stargateworlds.com:80/?id=interviews | n/a: not relevant to NPC combat: listing page, no statement |
| SGW-C68 | Wayback 20060828115614 of http://www.stargateworlds.com:80/?interviews | n/a: not relevant to NPC combat: index page; it names the Toole and Jake Simpson interviews (SGW-C25, SGW-C26) |
| SGW-C69 | Wayback 20071103180523 of http://www.stargateworlds.com:80/cmoc/interview/category/add/ | n/a: not relevant to NPC combat: CMS form, no statement |
| SGW-C70 | Wayback 20071103180528 of http://www.stargateworlds.com:80/cmoc/interview/category/modify/20/ | n/a: not relevant to NPC combat: CMS form, no statement |
| SGW-C71 | Wayback 20071103180533 of http://www.stargateworlds.com:80/cmoc/interview/item/add/ | n/a: not relevant to NPC combat: CMS form, no statement |
| SGW-C72 | Wayback 20071103180538 of http://www.stargateworlds.com:80/cmoc/interview/item/modify/554/ | n/a: not relevant to NPC combat: CMS form, no statement |
| SGW-C73 | Wayback 20070730061428 of http://www.stargateworlds.com/system/theme//sgw/label/248_podcasts_video.jpg | n/a: not relevant to NPC combat: site image |
| SGW-C74 | Wayback 20071021214458 of http://www.stargateworlds.com/system/theme//sgw/label/698_interview.jpg | n/a: not relevant to NPC combat: site image |
| SGW-C75 | Wayback 20070730060645 of http://www.stargateworlds.com/system/theme/sgw/rss_video.gif | n/a: not relevant to NPC combat: site image |
| SGW-C76 | Wayback 20120205132443 of http://www.gamespot.com:80/stargate-worlds/videos/stargate-worlds-gameplay-movie-1-6198029 | Unresolved: video page; footage not watched; no source or date beyond the capture |
| SGW-C77 | Wayback 20120331220418 of http://www.gamespot.com:80/stargate-worlds/videos/stargate-worlds-official-trailer-2-6196475 | Unresolved: video page; not watched; no source or date beyond the capture |
| SGW-C78 | Wayback 20170424034431 of https://www.gamespot.com/stargate-worlds/news | Unresolved: listing page, not read |
| SGW-C79 | Wayback captures under http://www.gamespot.com:80/stargate-worlds of: /images/ (20160505143248), /images/652686/ (20120821142155), /images/669548 (20120331183009), /images/669549/ (20120403002150), /images/669550 (20120208123231), /images/669551 (20120208123235), /videos/ (20160512215941), /videos/platform/pc/ (20120208175825), /reviews/ (20160505143253), the game page (20111127213754) | Unresolved: listing and image pages; not read |
| SGW-C80 | Wayback 20211020071520 of http://www.escapistmagazine.com/Stargate-Worlds-is-Gone-But-Lawsuits-Persist/ | Unresolved: page not read (title suggests lawsuit news) |

## Claim reconciliation (closing table)

| Claim | Sources that agree | Sources that conflict | Winner under C18 |
|---|---|---|---|
| NPCs take cover and flank | SGW-C01c, SGW-C03b, SGW-C06a (statements), SGW-C01i, SGW-C01k, SGW-C01o, SGW-H06-d, SGW-H01-h (recollection) | none | None yet decides it: a client script or asset finding would win; until then STRONGLY INFERRED as design intent |
| Cover is hand-placed, neither destructible nor mobile | SGW-C02b, SGW-H02-f (cover elements placed in the world) | none | Cover-element placement in the cooked packages decides; statements only direct |
| Combat is maneuver and tactics, not a hit-point battle | SGW-C02a, SGW-C01a, SGW-C03a | none | Hit-resolution formulas or binary data decide; statements only direct |
| Enemy AI is smart and reacts to the situation | SGW-C06a, SGW-C03b, SGW-C01c, SGW-C01k | none | AI scripts in the cooked packages decide; no class here sets a behaviour |
| A mini-game can distract an enemy guard | SGW-C02c | none | Guard AI scripts in the cooked packages decide |
| Cover direction is shown to the player | SGW-C01b, SGW-C01f | none | Needs an asset or Lua finding; lower classes only direct the search |
| Cover maths ran in C++ not Python | SGW-C04a | none | Binary finding wins; the search is open |
| The combat system was unfinished | SGW-H06-e | possibly a client or binary finding of working cover AI | An asset or binary finding beats the recollection; no `Known limitation` without the C15 search |
| Combat system was advanced versus unfinished | SGW-H04-g (Klug: the combat system itself worked; level building was the bottleneck). The L14 reporter's remark that it "survived the prototype phase" is not a developer statement and is not counted. | SGW-H06-e | An asset or binary finding wins; no `Known limitation` without the C15 search |
| Focus lowers survivability | SGW-C01e | none | Ability and effect data decides |
| Original sound arrived late by distance | SGW-H01-g (recollection: the delay grew with distance, a designed effect) | none | `re/sound-inventory.md` and A26b decide the value |
| Combat is mostly at range; enemies shoot instead of rushing into melee | SGW-C01p, SGW-C01g | none | AI scripts and ability range data in the cooked packages decide; statements only direct |
| Goa'uld staff weapons are slow and heavy with piercing beam shots; the zat is short-range and fast | SGW-C02d | none | Staff and zat ability data and projectile scripts decide; statements only direct |

## Open items

- SGW-H04-f and SGW-H04-g: the transcript is untimed; the level-building remark is placed in the 55:10 chapter by topic switch only.
- SGW-C15 to SGW-C22: footage, featurette and trailer chapters are Unresolved; not watched, no source or date.
- SGW-C10 to SGW-C14, SGW-H01-a and SGW-H01-i (EP398 and EP412 archive clips, the 10:30 Leipzig interview and the post-interview chapter): Unresolved; not watched or read, and the pages give no source or date.
- SGW-H02-g: Unresolved; only the host describes NPCs flanking, and no developer confirms it in that passage.
- SGW-C23 to SGW-C26: the Bernert and Toole interview bodies and the linked stargateworlds.com interviews are not read for combat; Unresolved.
- SGW-C45, SGW-C46, SGW-C48, SGW-C50, SGW-C51, SGW-C55, SGW-C59, SGW-C60 (Ten Ton Hammer pages) and SGW-C76 to SGW-C80 (GameSpot video, news and listing pages; one Escapist news page): Unresolved; not read or not watched.
- Wayback timestamps for L01-L10 and L12-L17 were rechecked on 2026-12-01 (rule 5); L07-L10 and L17 read `none`.

## 9. Addendum 5 revision folders (NM-H11a, 2026-12-05)

Type: registry rows (C18). Every folder is dated 2026-12-05 by its name prefix. Sources: `intake-add5.md` § 2..4 and each folder's own manifest or README, read as data; no script in any folder was run and nothing from a revision is copied into git. Layer for every row: Luna's reconstruction (a claim until a packet verifies it). The intake records no per-folder hash, so each hash is the SHA-256 of the file named in its row, computed for this registry on 2026-12-05. Two folders have no manifest and no hash, marked UNVERIFIED (rows 6, 13). C18 class for every row: Strongly inferred (reasoning across evidence). C2 ceiling: STRONGLY INFERRED; no row is ORIGINAL CLIENT VERIFIED, and none rests on a read of the client or its packages.

| Row | Folder | Hashed file and SHA-256 | Claims | Disposition |
|---|---|---|---|---|
| 1 | `20261205_ambrat_animation_bite_reconciliation` | `BACKUP_MANIFEST.csv`, 57407936E4C7F5CA5477C5A1E4D7A3B061CB3B491C6707A68DF99ED5C9933144 | AMBRat Bite has no matching client clip; 74 → 380 → 983 is reconstructed (intake § 4) | newly corroborated (NM-B15 reach, E22c) |
| 2 | `20261205_ancient_drone_case_delta` | `PUBLISH_MANIFEST.csv`, 86D3A2178531F81FFE78F6760D9EB446A00422A7B3FDE8A636C5FD80317E3847 | Ancient Drone attack clip `MAttack1` up to 60130 and `mAttack1` from 62429 (intake § 4, not checked) | targeted verification required (NM-D41) |
| 3 | `20261205_android_original_presentation_audit` | `REVISION_FILE_HASHES.csv`, CBADD7F6AA3E2AC82DE965F2C0834C1D7EB1EF038536C6EA17EA2E4D34B8D6C2 | Android presentation audit (no README) | deferred historical evidence (§ 12.3 Android) |
| 4 | `20261205_asgard_npc_research` | `PUBLICATION_VERIFICATION.csv`, 7A0FE25EE7284A76AD8C4FCAE54CA1674F7DF68FF2CC364D0C7940578F87BEBD | Asgard NPC research, 17 files (no README) | deferred historical evidence (§ 12.3 Asgard) |
| 5 | `20261205_goauld_drone_component_kismet_build_delta` | `PUBLISHED_ARTIFACT_HASHES.csv`, 04CD12B65ED470427BA3EAD734E3573A72E86ED6A821C4A987ED5D87883E9840 | Goa'uld drone component Kismet build delta (no README; not checked by the intake) | targeted verification required |
| 6 | `20261205_humanoid_bodyvisuals_reconciliation` | UNVERIFIED (no manifest or hash file in the folder) | humanoid body-visual reconciliation, 8 files (no README) | targeted verification required |
| 7 | `20261205_humanoid_weapon_audio` | `README.md`, 6E73642908541806F52C056EE9C57A67EFE212C9803C3A66089B5856162DE2F8 | humanoid weapon FEV audio crossbuild; WF-HUMANOID-AUDIO-001 proposed and unrun (README) | targeted verification required |
| 8 | `20261205_master_npc_research_consolidation` | zip `20261205_master_npc_research_consolidation.zip` (450,757 B), A3C826A175E915887168F7D048F2D991ACC3E44BE33AACD43A00F01C0FCA52A3 | consolidation package: inventory 58/58, 33 reference links resolve; no Worldforge case has a runtime pass (intake § 3) | newly corroborated (structure); contents per intake § 3 |
| 9 | `20261205_nid_559_reconciliation` | `PUBLISH_MANIFEST.csv`, FB8161E58B3B48B5E46E1D258335524760235F7E138F8AC7AAF7C5C7F5D7E358 | 559 → 5310 reconstructed from the tooltip (intake § 4) | already documented (NM-D18 scope) |
| 10 | `20261205_nid_621_current_caller_check` | `PUBLISH_MANIFEST.csv`, B5137D931F2103CB986EFD50804360A47F22BF575DEA3CA2512B37669A404A6E | 621 is -200 F / -20 H (intake § 4) | already documented (NM-D18 scope) |
| 11 | `20261205_npc_child_historical_presentation_audit` | `REVISION_FILE_HASHES.csv`, B43A32CF9E83A5E1BAC646F30414185B8996C2EEF0E1677161B99C0E7E012957 | child presentation audit (no README); intake § 4 Nox claim (three shoulder rows with empty meshes) is not attributed to a folder | deferred historical evidence (§ 12.3 child/Nox) |
| 12 | `20261205_npc_serrakin_visual_audit` | `REVISION_FILE_HASHES.csv`, 41A7A2654A1D047702115993319662FF43D92B5801856756B2316CCC20AC8658 | Serrakin visual audit; no staged copy, its new files exist only in the zat_item and consolidation folders (intake § 2) | deferred historical evidence (§ 12.3 Serrakin) |
| 13 | `20261205_pre_drone_ribbon_reconciliation` | UNVERIFIED (no manifest or hash file in the folder) | backup-only folder at the start of the chain (intake § 2), 8 files | deferred historical evidence (pre-update copy) |
| 14 | `20261205_ribbon_event_chain_followup` | `PUBLISHED_ARTIFACT_HASHES.csv`, C00B33723E749C09031C2CB2834152F59005AC52DB6CAE42CD04FBFF22F92694 | Ribbon event-chain continuation; runtime case WF-ASHRAK-001 remains UNTESTED (README) | targeted verification required |
| 15 | `20261205_ribbon_recoil_export_resolution` | `PUBLISHED_ARTIFACT_HASHES.csv`, 37ED23D917572D425AC2B919CF847242CEF07FF3280690C5F2CC0A3FF9A9F2A0 | Recoil exports referenced by four KD_WP-Goauld package snapshots, recorded without interpreting payload bytes (README) | targeted verification required |
| 16 | `20261205_ribbon_recoil_export_resolution_incomplete_layout` | `PUBLISHED_ARTIFACT_HASHES.csv`, 3FE0FCE4BF0DC03F4DFF59DD650CC105CCF3F0E38629F986033D4527CB205A26 | duplicates row 15 (intake § 2); findings counted once, at row 15 | deferred historical evidence (duplicate) |
| 17 | `20261205_scavdog_fev_fsb_chain_reconciliation` | `PUBLISHED_ARTIFACT_HASHES.csv`, 1078EF4215E738D229A2D10F9BD4E7467584C294967392DDC4F78612DA7B6D5F | ScavDog reactions, locomotion and bite (AUD-003..006, 010) (intake § 4) | targeted verification required (NM-D25, V00 rerun) |
| 18 | `20261205_source_consistency_reconciliation` | `REVISION_FILE_HASHES.csv`, C023C967387C52EB0FDB4EF0791EBBF7D0DE5A7A1928B9606BF371189BEF1DEA | source-revision reconciliation holding only pre-update copies; 3 of its 8 published hashes are found nowhere (intake § 2) | targeted verification required (incomplete folder) |
| 19 | `20261205_speaker_id_reconciliation` | `BACKUP_MANIFEST.csv`, 452F2A5F08A140F636879C5DFD16D68331A6A1263AC67E186F4DA6CE75E2C0FB | speaker identity reconciliation (no README; not in intake § 4) | targeted verification required |
| 20 | `20261205_twilla_sequence_crosswalk` | `BACKUP_MANIFEST.csv`, 4EEBD758A2F3AF4229C6B1BA55914AB2F7FA28002D19BC4F93F9B1E1DD9FCABF | Twilla sequence crosswalk (no README; not in intake § 4) | targeted verification required |
| 21 | `20261205_unas_varlen_compositemesh_resolution` | `REVISION_FILE_HASHES.csv`, 113673AB95A871CD5D32F84E77406185CB2F4965528044C40C3F2691C52FB2CA | Unas templates hostile with no ability set (intake § 4) | new actionable evidence (fallback-combat risk; NM-D43, NM-E22a) |
| 22 | `20261205_zat_fev_fsb_chain` | `PUBLISHED_ARTIFACT_HASHES.csv`, 71D35A9E8D35979EEED0C165077A5191B24710AF92FFDFF62DF9AA972731E0AB | Zat FEV/FSB item-ability chain; exact FEV event graph and Cimmeria runtime selection not established (README) | targeted verification required (deferred § 12.3 Zat) |
| 23 | `20261205_zat_item_cimmeria_reconciliation` | zip `20261205_zat_item_cimmeria_reconciliation.zip` (796,054 B), 3D07020D51F70274B064237C1A0E0B6FDF9982F7B84ACD4CB9F709C63FA9C158 | overlaps the consolidation almost entirely; Zat 1414 tooltip vs effect 1698 disagree (intake § 4) | targeted verification required (overlap counted once, at row 8) |

## Stealth and perception rows (NM-H10)

Scope: the stealth, disguise, reveal, perception, hearing, noise and NPC alert or investigation items of addendum 5 § 9. Paths are repo-root relative. Each row carries its C18 class and C2 label; nothing here is a player-stealth design or an implementation proposal. Only the repo and the campaign files were read. No client binary or package was searched in this packet, so every row stays at the label shown.

| Row | Item | Source (repo path, line) | C18 class | C2 label | What would confirm it |
|---|---|---|---|---|---|
| H10-01 | `stealthRating` | `entities/defs/alias.xml:214` (+1% additive per point while stealthed); `entities/defs/enumerations.xml:492` (value 46); `docs/reverse-engineering/findings/stat-scaling-formulas.md:179`; `docs/reverse-engineering/findings/combat-formulas-game-data-evidence.md:1522` (value 46, agrees; the stat ids 46, 70, 71, 78 and 79 agree between `enumerations.xml` and the game-data table) | Current Cimmeria implementation | CURRENT CIMMERIA IMPLEMENTATION for the name and comment; the +1% value STRONGLY INFERRED | a C15 search of the client stat table |
| H10-02 | `stealthMovement` | `entities/defs/alias.xml:238` (+1% movement speed while stealthed); `enumerations.xml:516` (value 70); `stat-scaling-formulas.md:180` | Current Cimmeria implementation | CURRENT CIMMERIA IMPLEMENTATION | as H10-01 |
| H10-03 | `revealRating` | `entities/defs/alias.xml:239`; `enumerations.xml:517` (value 71); `stat-scaling-formulas.md:181`; `docs/reverse-engineering/findings/combat-formulas-game-data-evidence.md:1510` | Current Cimmeria implementation | CURRENT CIMMERIA IMPLEMENTATION | as H10-01 |
| H10-04 | `disguiseRating` | `entities/defs/alias.xml:241` (the entity leaves disguise at zero); `enumerations.xml:524` (value 78); `combat-formulas-game-data-evidence.md:1517` | Current Cimmeria implementation | CURRENT CIMMERIA IMPLEMENTATION | as H10-01 |
| H10-05 | `disguiseDetection` | `entities/defs/alias.xml:242` (how much a viewer ticks down a disguise); `enumerations.xml:525` (value 79); `combat-formulas-game-data-evidence.md:1518` | Current Cimmeria implementation | CURRENT CIMMERIA IMPLEMENTATION | as H10-01 |
| H10-06 | perception | `entities/defs/alias.xml:197` (-0.05 defense QR per point; +0.5% to stealth, disguise and reveal checks per point); `enumerations.xml:475` (value 4); `combat-formulas-game-data-evidence.md:240` (`qr -= defender PERCEPTION * 0.05`); `combat-formulas-client-evidence.md:85` (value 197, same text) | Current Cimmeria implementation | CURRENT CIMMERIA IMPLEMENTATION; the QR term carries the label of the finding that states it and was not re-checked here | a C15 search for the check formula in the client |
| H10-07 | Commando abilities that touch stealth or reveal: Stealth I (646), Stealth II (1518), Stealth III (865), Stealth IV (866), Reveal I (649), Reveal II (874), Reveal III (875), Reveal IV (1244), Escape (1250), Stealthed Strike (1246) | `db/resources/Abilities/Seed/trainer_abilities.sql:204, 206, 212, 216, 226, 228, 230, 236, 242, 244` (all `ARCHETYPE_Commando`); `db/resources/Abilities/Seed/abilities.sql:322-323, 194-195, 330-331, 1962-1963, 1996-1997, 4939, 4942, 4953, 4956, 5357` | Current Cimmeria implementation (seed rows; the descriptions are seed text) | CURRENT CIMMERIA IMPLEMENTATION | original ability data from a client package or a C15 search |
| H10-08 | Other stealth, disguise and reveal abilities: Disguise Mark I-III (1081-1083, Archeologist), alien Disguise (1185-1188; 1187 and 1188 Archeologist), Reveal Distortion (3176, Asgard, Stealth Rating -500), Goauld: Stealth I to IV (646, 1518, 865, 866) and Cloak I (2853); Sholva: Reveal I and II (649, 874) | `trainer_abilities.sql:408-438, 650, 744, 746, 768, 770, 780, 790, 802`; `abilities.sql:1805-1812, 1880-1891, 1118-1120` | Current Cimmeria implementation | CURRENT CIMMERIA IMPLEMENTATION | as H10-07 |
| H10-09 | `BSF_InStealth` (state flag) and `EF_RemoveOnStealthZeroed` (effect flag) | `enumerations.xml:301` (value 5); `enumerations.xml:1118` (value 2097152); `entities/defs/interfaces/SGWAbilityManager.def:272` (`onStealthChanged`); `docs/reverse-engineering/findings/effect-execution-model.md:258` | Current Cimmeria implementation | CURRENT CIMMERIA IMPLEMENTATION | as H10-01 |
| H10-10 | hearing: `hearingRadius` (INT32, default 0, so deaf by default) | `entities/defs/SGWMob.def:126-130`; `re/group-tactics.md:31`; no mob caller in `crates/` (`re/group-tactics.md:148`); no per-template value in `db/resources` (`re/group-tactics.md:95`) | Current Cimmeria implementation | CURRENT CIMMERIA IMPLEMENTATION for the property; the radius of any NPC UNRESOLVED | a C15 search of the client for the hearing values |
| H10-11 | noise: `onNoise(MAILBOX, FLOAT propagation range, FLOAT distance, INT32 event, INT32 info)` | `entities/defs/SGWMob.def:743-749`; `re/group-tactics.md:49` | Current Cimmeria implementation | CURRENT CIMMERIA IMPLEMENTATION; no behaviour behind it in the repo | as H10-10 |
| H10-12 | NPC investigation: `investigateTimerID`; `AI_STATE_Investigating` (value 2) | `entities/defs/SGWMob.def:457-461`; `entities/defs/enumerations.xml:374` | Current Cimmeria implementation | CURRENT CIMMERIA IMPLEMENTATION; the behaviour UNRESOLVED | a C15 search of the client AI for the investigate state |
| H10-13 | NPC alert: `Entity_Alert` (event 5003) | `entities/defs/enumerations.xml:787` | Current Cimmeria implementation | CURRENT CIMMERIA IMPLEMENTATION; its meaning UNRESOLVED | as H10-12 |
| H10-14 | Suspicious and the orange colour | `docs/analysis/npc-combat-master/re/state-transitions-aggro.md:55` (SUSPICIOUS 2); `re/healthbar-colour.md:36-41` (Suspicious row, `FFFF8C00` orange); `re/encounter-ownership.md:66` (five-row `Colors` table, no stealth row) | Original client asset verified (`UnitFrames.lua` Colors table) | ORIGINAL CLIENT VERIFIED | none needed for the colour; orange is the Suspicious aggression colour, not a stealth warning |
| H10-15 | Stealth image `Y-C002` | `docs/analysis/npc-combat-master/intake-add5.md:55` (the package is received) and `:59` (the id list) | Original concept artwork (Y-C series; the intake classes the package as presentation evidence, not original client evidence) | STRONGLY INFERRED, for appearance only | the image read in the received package; it is never committed, so it is registered by id only |

Open items for this register:

- NM-H10-OI-1: the stealth, perception and hearing names have not been searched in the client binary or packages. That search belongs to a later C15 packet.
- NM-H10-OI-2: the QR basis of the perception formula (H10-06) was not re-read from its finding.

No packet proposed.

## 10. Addendum 5 Evidence Package members (NM-H11b, 2026-12-05)

Type: registry rows (C18). Source: [intake-add5.md § 5](../intake-add5.md#5-the-evidence-package--5-received-correction-nm-c16-2026-12-05) and the six members of `SGW_24h_Review_Evidence_Paket.zip`, read as data. The outer zip's SHA-256 (`2336CE307B3C5A8E6828B22F76F5180E3F0EE06A34C89C175540458E15E7DA94`, 26,471,468 bytes) is the intake's record; this packet did not find the outer zip on disk and did not re-hash it (UNVERIFIED here). The member rows below were hashed on 2026-12-05 from the NM-C16 extraction of that zip, so the link between the outer hash and the members rests on that extraction. Size is in bytes; the counts come from the zip and workbook directories (Python `zipfile`, run with `-I` from a directory outside the extraction; no member was opened in an application, and no script or macro in the package was run). Nothing from the package is copied into git: no image, workbook, brief text or transcript; images are registered by id only. Layer for every row: third-party research and presentation evidence (intake § 5), not original client evidence. No row satisfies a C17 gate on its own. C2 ceiling: STRONGLY INFERRED for every row (appearance only for the concept images); no row is ORIGINAL CLIENT VERIFIED.

| Row | Member | Size (bytes) | SHA-256 | What it holds (as read by this packet) | C18 class | Disposition |
|---|---|---|---|---|---|---|
| H11b-1 | `SGW_Historical_Visual_Evidence_Archive.zip` | 25,471,593 | 82ECB9B518637D15A7F01BDB0F67E11C0E9DFD76CFCEAA033B2E5A774AB843E0 | 769 entries, matching the intake: 734 `thumbs/` images whose names carry 342 distinct `Y-C###` ids and 392 distinct `Y-S###` ids, 29 contact sheets (`Kontaktboegen/`), an image register (`Bildregister.csv`, `Bildregister.json`), a quality-gap list (`Qualitaetsluecken.csv`), `Index.html`, `START_HERE.md` and `CLAUDE_EVIDENCE_BRIEF.md`. 763 of the entries are `.jpg`. No image was viewed. | `Y-C` images: Original concept artwork (the ids' series as the intake states it; not checked against an original source). `Y-S` images: Unresolved (source, build and date of each screenshot not verified, so not Original gameplay recording verified). | deferred historical evidence (consumers: NM-D44b (merged, #2239), the § 6 image ids; NM-H10 row H10-15) |
| H11b-2 | `SGW_Claude_Evidence_Brief.md` | 11,470 | C227BA7467471FF20DFB9AABF0BC836CA935153505C255A326CC54478615DA2E | the package's guide to the image ids; it names 25 distinct `Y-C` ids and 21 distinct `Y-S` ids in its text. Its claims are not checked here. | Strongly inferred (the compiler's reasoning across evidence) | deferred historical evidence |
| H11b-3 | `SGW_24h_Review_Evidence_Addendum.md` | 7,641 | 4A3F254CE5A382FDA86389A5F088A4732F0DCC60BE4361420BB535F0F7081349 | the package's addendum text; its claims are not checked here (UNVERIFIED). | Strongly inferred | deferred historical evidence |
| H11b-4 | `sgw_review_selected.jpg` | 232,202 | AC309C91C644DB97E076246D53EB0C4BF699C78DD1ED0478B807F5FEF2179149 | one image; not viewed by this packet, content UNVERIFIED. | Unresolved ; NM-D44b (merged, #2239) read it as a contact sheet of 20 previews: Original concept artwork for the Y-C010..012 tiles, see re/ashrak-appearance.md | deferred historical evidence |
| H11b-5 | `SGW_NPC_Appearances_Legacy_plus_Cimmeria_2026-11-15.xlsx` | 413,696 | EE919655034BAC28A120736DB6CEEDB3D455F0B56B5509F65A667AB525F11363 | a workbook with **18** sheets in `xl/workbook.xml` (18 worksheet parts). The intake records 21 sheets; see open item NM-H11b-OI-1. By this packet: Cell contents not read. | Strongly inferred (third-party research workbook; its Cimmeria columns, where they quote seeds, are Current Cimmeria implementation only after a packet checks them against `db/resources/`) ; NM-D44b (merged, #2239) read every sheet and found it transcribes repo seeds at 4b8dea9f2 and 21329df89: Current Cimmeria implementation, see re/ashrak-appearance.md § The workbooks | deferred historical evidence (consumers: NM-E21b, NM-D44b (merged, #2239)) |
| H11b-6 | `SGW_NPC_Combat_Abilities_Full_Reaudit_2026-11-24.xlsx` | 456,984 | 8A740DB9047D34BFB794510542D79F77A1B198FB209FC1F5A2F24A4831EFF2DD | a workbook with 22 sheets, matching the intake. The intake's `2026 Ability Catalog` (1,887 rows) and `2026 Straegis` sheets are not re-read here (UNVERIFIED). | Strongly inferred (third-party research workbook) ; NM-D44b (merged, #2239) read every sheet and found it transcribes repo seeds at 4b8dea9f2 and 21329df89: Current Cimmeria implementation, see re/ashrak-appearance.md § The workbooks | deferred historical evidence (consumers: NM-E21b; register row CIMM-002 calls an earlier copy superseded) |

Open items for this register:

- NM-H11b-OI-1: the appearances workbook has 18 sheets, not the 21 the intake records (`intake-add5.md` § 5). Either the intake miscounted or the extraction differs from the received zip. Re-hashing the outer zip, if it can be found, would settle which.
- NM-H11b-OI-2: the outer zip was not on disk for this packet; its SHA-256 and size are the intake's and are UNVERIFIED here.
- NM-H11b-OI-3: the `Y-S` screenshots have no verified source or date. A packet that relies on one for gameplay needs the screenshot's build and date before it can use the Original gameplay recording verified class.
