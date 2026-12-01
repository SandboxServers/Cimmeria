# Historical developer evidence registry (NM-H01)

Type: reference. Audience: engineers and campaign packet authors. Last updated: 2026-12-01. Companions: [work-packets-final.md, contract C18](../work-packets-final.md#contract-c18-historical-evidence-classes), [story-research.md](../../four-zone-planning/story-research.md), [README.md](../README.md).

This registry lists what developers said about Stargate Worlds combat, in 2006-2010 press and in the 2026 Dial the Gate interviews. Every finding row carries a C18 class. Its C2 label is STRONGLY INFERRED unless a cell says otherwise; no class used here can earn a higher label (contract C18). Rows classed `n/a` are `not relevant` rows and carry no label. Rows in the recollection and statement classes direct a search; they never set a number, formula, binding, timing or asset name. Findings are paraphrased; no transcript, quotation over ten words, audio, video or image is stored here.

## Method and limits

- The Dial the Gate episode pages for EP430, EP433, EP442 and EP459 were fetched on 2026-12-01. Their transcripts carry **no inline timestamps**, only a chapter list. Each chapter row is matched by chapter title to the nearest passage; speaker attribution within a chapter is inferred from the page's named guests and is marked `inferred`.
- Not fetched in this pass: the six YouTube pages (L01-L06), which failed with a parser error on the page headers. EP398 and EP412 were not fetched in this pass, so their chapter rows say `unverified` and lean on [story-research.md](../../four-zone-planning/story-research.md) where it already records the topic. NM-H01b fetches their episode pages.
- web.archive.org is blocked for the page fetcher, and the Wayback service timed out or reported "Temporarily Offline" during the search sweep, so step 3b is incomplete and says so.
- Nothing here was checked against the client binary or packages. Every row stays at or below STRONGLY INFERRED.

## Link check (H01-2)

Fetched 2026-12-01. The Wayback column is the closest capture from `archive.org/wayback/available` (timestamp).

| URL id | URL | Result | Wayback capture |
|---|---|---|---|
| L01 | `https://www.youtube.com/watch?v=oO-l9_wbBGY` (EP398) | not fetched: parser error on the page headers | 20260212174028 |
| L02 | `https://www.youtube.com/watch?v=EiIhQk3giUs` (EP412) | not fetched: parser error on the page headers | 20260228071815 |
| L03 | `https://www.youtube.com/watch?v=NAAdmCbqU94` (EP430) | not fetched: parser error on the page headers | 20260422150915 |
| L04 | `https://www.youtube.com/watch?v=c-TptxgqSlc` (EP433) | not fetched: parser error on the page headers | 20260427221755 |
| L05 | `https://www.youtube.com/watch?v=DOD1oMY6LaY` (EP442) | not fetched: parser error on the page headers | 20260627233903 |
| L06 | `https://www.youtube.com/watch?v=3uKha0QJo14` (EP459) | not fetched: parser error on the page headers | 20260809175951 |
| L07 | `https://www.dialthegate.com/dtg/430-the-story-of-stargate-worlds-narrated-by-torri-higginson` | ok (transcript present, about 1,100 words) | unknown: query timed out, not retried |
| L08 | `https://www.dialthegate.com/dtg/433-stargate-worlds-part-3-with-christopher-klug-creative-director` | ok (transcript untimed, chapter list) | unknown: query timed out, not retried |
| L09 | `https://www.dialthegate.com/dtg/442-stargate-worlds-part-4-with-howard-lyon-art-director` | ok (transcript untimed, chapter list; last 2,648 characters unread) | unknown: query timed out, not retried |
| L10 | `https://www.dialthegate.com/dtg/459-stargate-worlds-part-5-with-steve-garvin-and-sean-dugan-content-leads` | ok (transcript untimed, chapter list) | unknown: query timed out, not retried |
| L11 | `https://www.dialthegate.com/transcripts/` | ok, but the first page lists only EP431-480; EP398 and EP412 are not on it | 20260510000114 |
| L12 | `https://www.videogamer.com/previews/stargate-worlds-interview/` | ok | 20260306044630 |
| L13 | `https://www.gamespot.com/articles/stargate-worlds-developer-qanda/1100-6198034/` | not fetched: HTTP 403 from the site; not worked around | 20250114031205 |
| L14 | `https://www.escapistmagazine.com/agdc-07-stargate-worlds-interview-with-kevin-balentine/` | ok (full article read) | 20260318051740 |
| L15 | `https://www.tentonhammer.com/articles/stargate-worlds-exclusive-technical-interview` | ok (images and some markup broken) | 20210126013022 |

## Contemporary press rows (SGW-C01..C04)

Class for all rows: Contemporary developer statement. C2 ceiling: STRONGLY INFERRED. SGW-C02 carries no class: nothing was read.

| Id | Source, date | Speaker and role | Topic | Finding (paraphrase) | Informs | What would confirm it |
|---|---|---|---|---|---|---|
| SGW-C01a | L12, 2008-09-12 (Leipzig GC) | Dan Elggren, studio head | cover-based combat | Combat is a cover-based RPG system with dice-style resolution, not a shooter; players use suppression, sustained fire, grenades and abilities. | A track, B | The client's ability and cover scripts and `docs/protocol/` combat opcodes |
| SGW-C01b | L12 | Dan Elggren | cover HUD | A circular HUD element shows cover type and angle and the direction of incoming damage, coloured by protection level. | H04a, H04b (directional cover) | HUD Lua and Scaleform assets; a client-side search for the incoming-damage indicator |
| SGW-C01c | L12 | Dan Elggren | enemy AI | Enemies take cover when shot at and try to flank; mobs take cover while being shot; cover lets the AI move through the environment, and players must anticipate it. | H04a, H04b, H04c | NPC AI scripts in the cooked packages; C15 search of every tree for flank or cover-seek logic |
| SGW-C01d | L12 | Dan Elggren | content | Post-launch content was to add new creatures; no types named. | none | not relevant to NPC combat: no detail |
| SGW-C01e | L12, 2008-09-12 | Dan Elggren, studio head | Health and Focus | The HUD shows health and Focus as two bars; Focus is described as battlefield focus, and losing it makes the player lose much more health; abilities restore it. | H05 (role of Focus) | ability and effect data for Focus changes; client HUD Lua; docs/protocol combat fields |
| SGW-C01f | L12, 2008-09-12 | Dan Elggren, studio head | cover feedback | Cover is described as a buff, not a snap-to-cover mechanic. The indicator shows cover type and angle (yellow medium, green high) and where damage lands, and a top-of-screen readout shows the target's cover and the player's cover to the target. | H04b (directional cover), directive 6.2 (no snap-to-cover) | as SGW-C01b |
| SGW-C02 | L13 | unknown | not fetched | `not fetched: HTTP 403`; a capture exists (L13); not read, per the rule that a refusing page is not worked around. | open | Read the capture by hand or via another route |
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

Both YouTube pages failed to fetch and neither has a transcript page read here, so no chapter below could be verified. The only prior record is [story-research.md](../../four-zone-planning/story-research.md): EP398 is Nick LaMartina on sound, music and presentation (a trailer captured in-engine); EP412 is Dan Elggren, with a milestone clip listing mission icons, vendors, pets, gates and rings, a discussion of environmental cover and NPC encounters between about 1:08:00 and 1:20:59, and a recollection that minigames became core.

| Id | Chapter time | Topic named in the packet | Status | Informs | What would confirm it |
|---|---|---|---|---|---|
| SGW-H01-a | 37:33, 38:29, 1:08:28, 2:07:45 | unlabelled in the spec | unverified: page not fetched | none yet | Open the video and read the chapter titles by hand |
| SGW-H01-b | 1:28:10 | unlabelled | unverified: page not fetched | none yet | as above |
| SGW-H01-c | 1:32:13 | combat engagement system | unverified: finding not read; class would be Retrospective developer recollection | H03, H03b (engagement music) | find the engagement-music state in client sound scripts (O) |
| SGW-H01-d | 1:37:59 | mechanical personality | unverified; class would be Retrospective developer recollection | H06a, H06b | search the cooked packages for the trigger-time script |
| SGW-H01-e | 1:41:32 | speed of sound | unverified; the spec itself calls it a recollection | H02 (sound propagation) | the SpeedSound read in `re/sound-inventory.md` (A26b owns U1) |
| SGW-H01-f | 1:47:20 | flanking and cover | unverified; consistent in topic with SGW-C01c | H04a, H04b | as SGW-C01c |
| SGW-H02-a | 11:47, 18:29, 25:24, 43:03, 45:20, 1:17:34 | unlabelled | unverified: page not fetched | none yet | Open the video |
| SGW-H02-b | 1:08:07 | cover | unverified; Dan Elggren per story-research.md (inferred) | H04a, H04b | as SGW-C01b |
| SGW-H02-c | 1:11:06 | flanking | unverified | H04a, H04c | as SGW-C01c |
| SGW-H02-d | 1:12:21 | UI | unverified | H04b (directional cover indicator) | as SGW-C01b |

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
| SGW-H04-f | 49:32 MMOs Should Be Fun | Klug says combat had to be built and balanced first, that the cover system debate took long, and that the combat system itself worked but level building was too slow (band not yet matched to the chapter by timestamp; the transcript has no timestamps). | Retrospective developer recollection | known-limitation wording, H04a/H04b, A track | C15 search before any Known limitation |
| SGW-H04-g | 55:10 Storytelling in MMOs | not relevant to NPC combat: storytelling remark | n/a | none | n/a |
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
| SGW-H05-k | 1:29:32 Different Jaffa Concepts | Jaffa were designed at about three times human size, with opening headdresses and several armour sets. Appearance only. | Retrospective developer recollection | roster look, Jaffa NPC scale (scale is a search lead only; no number is set here) | Jaffa model scale in the cooked packages; compare with seeds |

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
| SGW-C06 | Wayback CDX, `gamespot.com/stargate-worlds*` | hit: `http://www.gamespot.com/stargate-worlds/previews/stargate-worlds-qanda-first-look-behind-the-stargate-6184182/`, capture 2012-02-08; a Q&A preview; not read, so no class or date is assigned. Capture URL recorded as a lead only |
| SGW-C07 | Wayback CDX, Escapist and Ten Ton Hammer Stargate Worlds pages | none found: the CDX wildcard query returned no rows (may be an outage artefact; retry) |
| SGW-C08 | Wayback CDX, `stargateworlds.com/*` (developer diary and video pages) | not searched: archive.org returned "Temporarily Offline" |
| SGW-C09 | Linked footage on the Dial the Gate and YouTube pages of SGW-H01..H06 | none found: pages not fetchable (L01-L06); episode pages L07-L10 were read for chapter content only, not for footage links |

## Claim reconciliation (closing table)

| Claim | Sources that agree | Sources that conflict | Winner under C18 |
|---|---|---|---|
| NPCs take cover and flank | SGW-C01c, SGW-C03b (statements), SGW-H06-d (recollection) | none | None yet decides it: a client script or asset finding would win; until then STRONGLY INFERRED as design intent |
| Cover direction is shown to the player | SGW-C01b | none | Needs an asset or Lua finding; lower classes only direct the search |
| Cover maths ran in C++ not Python | SGW-C04a | none | Binary finding wins; the search is open |
| The combat system was unfinished | SGW-H06-e | possibly a client or binary finding of working cover AI | An asset or binary finding beats the recollection; no `Known limitation` without the C15 search |
| Combat system was advanced versus unfinished | SGW-H04-f (Klug: the combat system itself worked; level building was the bottleneck). The L14 reporter's remark that it "survived the prototype phase" is not a developer statement and is not counted. | SGW-H06-e | An asset or binary finding wins; no `Known limitation` without the C15 search |
| Focus lowers survivability | SGW-C01e | none | Ability and effect data decides |
| Original sound arrived late by distance | none verified (SGW-H01-e not yet verified) | none | `re/sound-inventory.md` and A26b decide the value |

## Open items

- Fetch L01-L06 (YouTube) again and record each result; the first attempt failed on the page headers. Retry packet NM-H01b.
- Verify every SGW-H01 and SGW-H02 chapter row, including the EP398 and EP412 transcript pages; those rows carry no finding yet.
- Re-check the SGW-H04-f time band (49:32 onward) against the EP433 transcript before the row is used.
- Read L13's capture (GameSpot Q&A, SGW-C02) and the SGW-C06 capture; L09's last 2,648 characters are still unread and may hold combat or Straegis passages.
- Repeat SGW-C07 to SGW-C09 and the Wayback timestamp checks for L01-L06 and L12-L15 when Wayback is back; L07-L10 are marked `none` without a retry.
