# NPC combat master: final directive packets (waves J0, J1, J2)

> The owner's final combat master directive (2026-12-01). Disposition of every section and the reasons each packet exists: [directive-final-disposition.md](directive-final-disposition.md). Dispatch rules and contracts C1-C17 stay as in [work-packets.md](work-packets.md) and [work-packets-ad4c.md](work-packets-ad4c.md); rule 11 (a later amendment wins) applies to this file. Rules blocks D and R: [work-packets-ad4a.md § Rules block D](work-packets-ad4a.md#rules-block-d-docs-and-re-packets) and [§ Rules block R](work-packets-ad4a.md#rules-block-r-rust-and-test-packets); the "Common to every packet" list under block R applies here too.

## Summary

13 new packets, all `Host: windows`. None uses the lab. None of the ten non-gated packets edits code, a seed, a wire constant or the client.

| Group | Packets | Count |
|---|---|---|
| Test readiness and checkpoints (its § 19-23) | NM-Q01, Q02, Q03 | 3 |
| Historical evidence (its § 3-5) | NM-H01 | 1 |
| Sound propagation (its § 7) | NM-H02 | 1 |
| Combat Engagement Music (its § 8) | NM-H03, H03b | 2 |
| Group tactics and directional cover (its § 6.1, 6.2) | NM-H04a, H04b, H04c | 3 |
| Focus (its § 6.3) | NM-H05 | 1 |
| Straegis and the mechanical unfold robot (its § 9) | NM-H06a, H06b | 2 |

Three are gated (H03b, H04c, Q03): the architect cuts or re-specs each at its gate (rule 11). The other ten are prescriptive now.

## Waves

| Wave | Packets | PR shape | Merge order | Starts |
|---|---|---|---|---|
| J0 | NM-Q01, Q02, H01, H02, H04a, H04b | one PR per packet (disjoint new files) | Q01 before Q02 (Q02's first record reads the queue); the rest any order | now |
| J1 | NM-H03, H05, H06a, H06b | one PR per packet | any order | now, as slots free after J0 |
| J2 | NM-H03b, H04c, Q03 | each ships alone | gate order | H03b: H03 merged (and D-NM44 if a client patch). H04c: H04a, H04b, B14 merged and D-NM45. Q03: M02 merged |

Priority: the directive puts turning (T track) and synchronization (A track) first, and engagement music explicitly behind them. J0 and J1 are research and take only free worker slots: H0, H1 and the A6 packets keep theirs. Q01 and Q02 go first in J0 because the directive's reporting rules depend on them.

## Contract C18: historical evidence classes

Every claim drawn from a historical source records one class from this list in addition to its C2 label, never instead of it. The third column is the highest C2 label the class can earn on its own. A class in the first five rows never sets a number, formula, binding, timing or asset name; it directs a search, and the search result carries the C2 label.

| Class | Meaning | Highest C2 label alone |
|---|---|---|
| Original design intention | what the team planned | STRONGLY INFERRED |
| Contemporary developer statement | a developer statement made 2006-2010 | STRONGLY INFERRED |
| Retrospective developer recollection | a developer recalling later (the 2026 interviews) | STRONGLY INFERRED |
| Developer recollection of working functionality | a developer recalls it working in a build | STRONGLY INFERRED; requires a C15 search of every tree before any `Known limitation` |
| Original concept artwork | concept art | STRONGLY INFERRED, for appearance only |
| Original client asset verified | found in a client package or file | ORIGINAL CLIENT VERIFIED |
| Original server data verified | a capture or data proven to come from the original servers | EARLIEST LEGACY DATA (`db/resources/` is a later reconstruction and does not qualify) |
| Original executable behaviour statically verified | read from the client binary or scripts | ORIGINAL CLIENT VERIFIED |
| Original gameplay recording verified | a 2006-2010 recording, source and date known | ORIGINAL CLIENT VERIFIED for what is on screen; numbers read from it STRONGLY INFERRED |
| Current Cimmeria implementation | today's code or seeds | CURRENT CIMMERIA IMPLEMENTATION |
| Current Cimmeria runtime observed | a test, lab file or tester's note | CURRENT CIMMERIA IMPLEMENTATION, with the reference |
| Strongly inferred | reasoning across evidence | STRONGLY INFERRED |
| Reconstructed | designed by the campaign | RECONSTRUCTED |
| Unresolved | not known | UNRESOLVED |
| Not implemented in the inspected original build | searched and absent in a named build | ORIGINAL CLIENT VERIFIED (absence), with the build and the C15 search status |

## Conflict rules added

- **Y1** (`tools/npc-roster/coverage_check.py` and its test): NM-E18 has merged (#2128); the next owner is NM-Q03, alone.
- **Y4** (the serial seed and presentation chain C13b, D07, D10, D09b): no packet here edits those files. If H03b's cut needs `npc_master_events.sql` or `npc_ability_presentation.sql`, it joins the end of the chain.
- **Y7** (`client-patch-requirements.md`, owner NM-C12): H02, H03, H04b, H06a and H06b put any proposed row in their report's Open items; the orchestrator adds it.
- **Y9 (new)**: `registry/test-readiness.md` is written by NM-Q01 and then only by NM-Q02's rolling runs (state changes and new RQ blocks); `checkpoints/` only by NM-Q02. Other packets list queue candidates in their report's Open items.

## Wave J0

### NM-Q01 Test-readiness queue and the gameplay test-handoff template

- `Host: windows`. Agent: packet-coder. Wave: J0. Status: Ready. Depends: none.
- Branch `npc-combat-master/q01-test-readiness`, worktree `nm-q01` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/q01-test-readiness nm-q01`). `<wt>` = `nm-q01`, `<ID>` = `NM-Q01`, `<int>` = `main`.
- Commit subject: `docs(npc): test-readiness queue and gameplay test-handoff template (NM-Q01)`.
- Test type: docs-only. Docs rows: Analysis, new `registry/test-readiness.md` and `templates/test-handoff.md` (new folder).
- Rules: Rules block D. Also: `gh pr view` and `git` reads only; no colo access (deployment status comes from `provenance/` files or stays `unconfirmed`).

**Goal.** Its § 19-21: gameplay tests are asked for in meaningful batches, each with one practical handoff. Nothing in the campaign records which merged work is waiting for a tester.

**Steps.**

1. `templates/test-handoff.md` (under 250 lines), sections in this order:
   - **Batch header** fields: batch id `TB-<yyyymmdd>-<n>`, date, server release tag, confirmed running server commit, database revision (the release tag the colo rebuilt from), client build, required client patch ids, manifest version, included PRs and fixes, players needed, equipment, recording instructions.
   - **Release check**, 16 numbered checkboxes in this order: identify the batch; summarize the player-visible changes; list the exact PRs and commits; list remaining merge requirements; list database and client-package requirements; confirm the automated checks; confirm offline package validation; obtain the lab, client-patch and deployment approvals; complete the merges; build the test release; deploy to the designated test server by the established process; confirm the running server version; confirm the active database revision; confirm the client build and patch manifest; confirm availability and a basic smoke test; write the test instructions. Each box names its evidence (a PR link, a `gh run` id, an `ops` colo-check file, a lab file). Under the list: "Published is not deployed. Deployed is not tested. Never bypass an owner signature or the patch-manifest approval. Deploy only to the designated test server. Name the rollback (the previous release tag and the database rebuild from it) before step 11. Never deploy an incomplete or incompatible batch only because its PRs are merged."
   - **Test order**: a table of case ids in run order.
   - **Case block**, one per case: `TC-<subject>-<nnn>` (subject `T<template id>` for one NPC, or `TURN`, `AGGRO`, `SYNC`, `SOUND`, `COVER`, `OWN`, `MUSIC`, `REG`), NPC and template id, location and the verified teleport command (from `docs/`), what to do (numbered actions), what to observe (one bullet per expected result), what makes it differ from other roles (its § 6.4), dependencies (packet ids; a change to any of them invalidates an earlier PASS), the C17 stage a PASS fills (stage 10 only with the tester's acceptance), result, notes.
   - **Results**: PASS, FAIL, PARTIAL, NOT TESTED, NOT APPLICABLE, BLOCKED. "PARTIAL is not a pass. A PASS stands until a listed dependency changes. Ids are never reused." A FAIL or PARTIAL reopens the item (addendum-4 § 5 mechanism).
   - **Known incomplete features** and **Regression cases** (case ids from earlier batches).
   - One filled example case for ScavDog 76 built from `npc/scavdog-76.md` if it exists, else from `addendum-4-disposition.md`, marked `EXAMPLE, not a request`.
2. `registry/test-readiness.md` (under 450 lines):
   - Header: the meaningful-batch definition (several related NPC improvements; a complete NPC proof; a shared foundation change across attack types; a complete ownership or UI feature; a turning and locomotion reconstruction; an encounter reconstruction), "no minimum PR count", and the technical lab gates that are not batches (NM-V00, every patch lab-load such as A12b-4, the V07 turning baseline, a shared patch that could break others), each still needing the user's yes.
   - States: `candidate`, `waiting: <what>`, `batch-ready`, `handed-off: TB-...`, `graded`.
   - One `### RQ-<nnn>` block per candidate with these fields: packets, PR, server version (first tag containing the merge commit via `git tag --contains`, or `unreleased`), DB changes (seed files from `gh pr view <n> --json files`), client patch (id or `none`; `not lab-loaded` unless a `lab/` file proves it), dependency status, automated tests (names, `TEST ONLY / NOT TESTED LIVE`), offline package status, client-load status, known limitations, scenario, expected result, NPCs, location (world and command), players needed, retest triggers, state.
   - Candidates: every PR merged since #2100 whose packet changes something a player can see or hear (read each from the ledger README packet table and `gh pr view`; at least #2132, #2135, #2136, #2138 and #2141; #2137, #2140 and #2142 are docs-only and are not candidates). Docs-only packets are not candidates. A PR is docs-only when `gh pr view <n> --json files` lists no file under `crates/`, `db/resources/` or the client patch folders.
   - A **Proposed batches** section: at most three groupings by the definition above, each with its missing items. A grouping is `batch-ready` only when every field is known and the deployment is confirmed in a `provenance/` file; otherwise `waiting`.

**Acceptance.** Q01-1: the template has all 16 release-check steps and every handoff field above, and the four closing safeguards. Q01-2: every candidate row has all 17 fields (the 15 of directive § 19 plus retest triggers and state) (a value, `none`, `unknown` or `unconfirmed`). Q01-3: no row is `batch-ready` without confirmed deployment evidence. Q01-4: the result vocabulary and id rules are stated once, in the template.

### NM-Q02 The 24-hour checkpoint template and the first record

- `Host: windows`. Agent: packet-coder. Wave: J0. Status: BlockedDependency (NM-Q01 merged); afterwards Rolling (one run per checkpoint, about every 24 hours). Depends: NM-Q01.
- Branch `npc-combat-master/q02-checkpoint-<yyyymmdd>`, worktree `nm-q02` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/q02-checkpoint-<yyyymmdd> nm-q02`). `<wt>` = `nm-q02`, `<ID>` = `NM-Q02`, `<int>` = `main`.
- Commit subject: `docs(npc): combat checkpoint <yyyy-mm-dd> (NM-Q02)` (the first run: `docs(npc): checkpoint template and first combat checkpoint (NM-Q02)`).
- Test type: docs-only. Docs rows: Analysis, new `checkpoints/TEMPLATE.md` (first run only) and `checkpoints/<yyyy-mm-dd>.md`; may update state fields and add RQ blocks in `registry/test-readiness.md` (Y9).
- Rules: Rules block D. Also: `git` and `gh` reads only.

**Goal.** Its § 23: a reviewer must be able to see from the repository alone what changed in the last 24 hours.

**Steps.**

1. First run only: `checkpoints/TEMPLATE.md` (under 120 lines) with one section per item: changes in the window; merged commits (`git log --since=<window start> origin/main --oneline`); open PRs (`gh pr list --search "npc-combat-master in:head"`); packets that changed status (diff the ledger README packet table between the window's first and last commit); new original evidence (new or changed `re/`, `registry/`, `npc/` files, with their C2 labels); changed assumptions; regressions found (issues labelled or ledger rows reopened); implementations that passed automated tests (`TEST ONLY / NOT TESTED LIVE`); NPCs that advanced a C17 stage (from `registry/npc-completion.md`, or "the C17 matrix (NM-M02) is not merged yet; no completion figure is given"); unresolved issues; batches approaching readiness (from `registry/test-readiness.md`); owner decisions needed (from `owner-decisions.md` Summary rows still open); whether gameplay testing is worthwhile now.
2. Every run: copy the template to `checkpoints/<yyyy-mm-dd>.md` and fill it for the 24 hours ending at the run. The record opens with the C17 stage counts, then the sentence "Packets are ledger work; the C17 matrix is the gameplay measure." When no batch in the queue is `batch-ready`, the last section is exactly: "No meaningful new gameplay test batch is ready yet. Development is continuing."
3. Update the `state` field of queue rows whose evidence changed (a merge, a tag, a `provenance/` file). Add one new `### RQ-<nnn>` block (the 17 fields of Q01 step 2, unknown values written unknown) for each PR merged in the window that changes something a player can see or hear, and for each candidate in a report's Open items. Do not add test plans or new packets; the checkpoint is a record, not a plan.

**Acceptance.** Q02-1: every section filled or `none in window`. Q02-2: the no-batch sentence appears verbatim exactly when no row is `batch-ready`. Q02-3: no completion percentage derived from packet counts appears.

### NM-H01 Historical developer evidence registry

- `Host: windows`. Agent: documentation-writer (fetches public web pages). Wave: J0. Status: Ready. Depends: none.
- Branch `npc-combat-master/h01-historical-evidence`, worktree `nm-h01` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/h01-historical-evidence nm-h01`). `<wt>` = `nm-h01`, `<ID>` = `NM-H01`, `<int>` = `main`.
- Commit subject: `docs(npc): historical developer evidence registry (NM-H01)`.
- Test type: docs-only. Docs row: Analysis, new `registry/historical-evidence.md` (split to `-2` at 450 lines).
- Rules: Rules block D, plus: never commit a transcript, a transcript excerpt longer than ten words, audio, video or an image; paraphrase in the campaign's words. A page that refuses automated fetching is `not fetched: <reason>`, never worked around.

**Sources (public pages).** The six Dial the Gate episodes; each has a YouTube page and, from EP430 on, an episode page with a transcript (index: `https://www.dialthegate.com/transcripts/`). Read the transcript only to locate and paraphrase the chapter.

| Id | Episode, date | URLs | Chapters to register |
|---|---|---|---|
| SGW-H01 | EP398, 2026-02-12 | `https://www.youtube.com/watch?v=oO-l9_wbBGY` | 37:33, 38:29, 1:08:28, 1:28:10, 1:32:13 (combat engagement system), 1:37:59 (mechanical personality), 1:41:32 (speed of sound), 1:47:20 (flanking and cover), 2:07:45 |
| SGW-H02 | EP412, 2026-02-27 | `https://www.youtube.com/watch?v=EiIhQk3giUs` | 11:47, 18:29, 25:24, 43:03, 45:20, 1:08:07 (cover), 1:11:06 (flanking), 1:12:21 (UI), 1:17:34 |
| SGW-H03 | EP430, 2026-04-21 | `https://www.youtube.com/watch?v=NAAdmCbqU94`, `https://www.dialthegate.com/dtg/430-the-story-of-stargate-worlds-narrated-by-torri-higginson` | faction identity only (no post-Ra story work) |
| SGW-H04 | EP433, 2026-04-26 | `https://www.youtube.com/watch?v=c-TptxgqSlc`, `https://www.dialthegate.com/dtg/433-stargate-worlds-part-3-with-christopher-klug-creative-director` | 13:14, 22:55, 32:03, 36:29, 40:14, 49:32, 55:10, 1:00:02, 1:11:06, 1:16:55, 1:52:00 |
| SGW-H05 | EP442, 2026-05-16 | `https://www.youtube.com/watch?v=DOD1oMY6LaY`, `https://www.dialthegate.com/dtg/442-stargate-worlds-part-4-with-howard-lyon-art-director` | 17:38-36:59, 37:08, 42:01, 43:16 (Asgard drones), 45:04-54:28, 1:05:20, 1:09:00, 1:17:11 (Straegis), 1:21:51 (Straegis, Titan), 1:25:28, 1:29:32 (Jaffa) |
| SGW-H06 | EP459, 2026-08-08 | `https://www.youtube.com/watch?v=3uKha0QJo14`, `https://www.dialthegate.com/dtg/459-stargate-worlds-part-5-with-steve-garvin-and-sean-dugan-content-leads` | 11:32, 13:00, 16:34, 19:03 (combat system), 19:36 (unfinished development), 24:34, 25:52, 38:30, 40:59, 1:21:52, 1:23:06 |

Contemporary leads (SGW-C01..C04): `https://www.videogamer.com/previews/stargate-worlds-interview/`, `https://www.gamespot.com/articles/stargate-worlds-developer-qanda/1100-6198034/`, `https://www.escapistmagazine.com/agdc-07-stargate-worlds-interview-with-kevin-balentine/`, `https://www.tentonhammer.com/articles/stargate-worlds-exclusive-technical-interview`.

**Steps.**

1. Read `docs/analysis/four-zone-planning/story-research.md` and its README first; cite, do not repeat, what they already record.
2. One row per source chapter: source id, chapter time, speaker and role, topic, finding (at most 40 words, paraphrased), C18 class, the campaign packets or areas it informs (T, A, B, H02..H06, O, D ids), and "what would confirm it" (the search that turns it into C2 evidence).
3. Link check per URL: fetched date, result (`ok`, `moved: <new URL>`, `dead`, `not fetched: <reason>`), and the Wayback capture URL from `https://archive.org/wayback/available?url=<url>` (or `none`). For SGW-C01..C04, a row per relevant answer, class "Contemporary developer statement", and its date.
3b. Search: the Wayback Machine for the Stargate Worlds pages of the four sites of SGW-C01..C04; the developer diary and gameplay-video pages those articles link to; the linked footage on the Dial the Gate and YouTube pages of SGW-H01..H06. Each hit gets a row (id SGW-C05 onward, URL, date, provenance, C18 class); a search with no hit is a row "none found: <what was searched>". Do not download video.
4. A closing table: claim, sources that agree, sources that conflict, and which wins under C18 (an asset or binary finding beats any recollection).

**Acceptance.** H01-1: every chapter listed above has a row or `not relevant to NPC combat: <one line>`. H01-2: every URL has a link-check result. H01-3: no row carries a C2 label higher than its C18 class allows. H01-4: no quotation longer than ten words. H01-5: step 3b has a hit row or a "none found" row per search target.

#### NM-H01 follow-up packets: NM-H01b, NM-H01c, NM-H01d

The fetch work that NM-H01 left open (acceptance H01-1 for SGW-H01 and SGW-H02, H01-2 for L01-L06 and the Wayback cells of L07-L10, H01-5 for SGW-C07..C09) moves to three serial packets. Ruling: `.claude/reports/npc-combat-master/NM-H01-ruling-1.md`.

Shared header:

- `Host: windows`. Agent: packet-coder. Wave: J0 tail. Depends: NM-H01 merged.
- All three run serially on one branch, `npc-combat-master/h01b-historical-fetch`, in worktree `nm-h01b` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/h01b-historical-fetch nm-h01b`). `<int>` = `main`. Order: H01b, then H01c, then H01d. Each packet gets its own packet-reviewer loop and commits on the branch. The branch ships as one PR after H01d.
- Commit subjects: `docs(npc): EP398 and EP412 chapter rows (NM-H01b)`, `docs(npc): historical registry link-check retries (NM-H01c)`, `docs(npc): historical registry archive search (NM-H01d)`.
- Test type: docs-only. No lane and no cargo. Docs row: Analysis, `registry/historical-evidence.md` (split to `historical-evidence-2.md` at 450 lines).
- Wayback reading: a page that refuses automated fetching stays `not fetched: <reason>` and is never evaded (no changed user agent, proxy, headless browser, cookies or non-archive.org mirror). A capture that archive.org serves to a plain GET is a separate public source and may be read. The live URL's row keeps its refusal; the capture row names `Wayback <timestamp> of <original URL>`, and its class follows the content.

Rules every follow-up packet carries (inline these in the brief):

1. Use PowerShell only. Fetch with `Invoke-WebRequest -UseBasicParsing -Uri <url> -OutFile <scratchpad>\<name>.html` using the default user agent. Never save a fetched page inside the worktree.
2. Do not read a whole page into context. Use `Select-String` on the saved file for chapter titles and keywords (`speed of sound`, `cover`, `flank`, `engagement`, `music`, `Straegis`, `AI`, `Focus`), then read only a window of about 2,000 characters around each hit.
3. Never commit a transcript, an excerpt over ten words, audio, video or an image. Paraphrase in the campaign's words, at most 40 words per finding. Do not download video.
4. On a refusal, write `not fetched: <HTTP status or error text>, Invoke-WebRequest` and do not evade it: no user-agent change, proxy, headless browser or cookies. An archive.org capture served to a plain GET is allowed (see the Wayback reading bullet). Its provenance cell reads `Wayback <ts> of <url>`.
5. Wayback availability: `https://archive.org/wayback/available?url=<url>&timestamp=20260601`. Try up to 3 times, 10 s apart. Write the snapshot timestamp if one comes back. Write `none` only when `archived_snapshots` is empty and the response has no `error` key. Otherwise write `unknown: timeout after 3 tries`.
6. Use C18 classes only (§ Contract C18). The 2026 interviews are `Retrospective developer recollection`. 2006-2010 press is `Contemporary developer statement`. Footage is `Original gameplay recording verified` only when its source and date are both known, else `Unresolved`. No row claims a C2 label above STRONGLY INFERRED.
7. Chapter rows use the SGW-H04 table format: chapter time and title, speaker (`inferred` when it comes from the guest list), finding, class, informs, confirm. A chapter with no combat content is `not relevant to NPC combat: <one line>`, class `n/a`.
8. Files under `docs/` are CRLF. After editing, `git ls-files --eol <file>` must show `w/crlf`, with no bare LF.
9. Edit only `registry/historical-evidence.md` (plus `-2` if a split is needed). Do not touch README.md, work-packets or story-research.md.
10. Report: `.claude/reports/npc-combat-master/<ID>-coder.md`, listing what was fetched, what was refused and which rows changed.

##### NM-H01b EP398 and EP412 chapter rows (about 35k)

1. Fetch `https://www.dialthegate.com/dtg/398-stargate-worlds-premiere-with-nick-lamartina-senior-sound-designer` and `https://www.dialthegate.com/dtg/412-stargate-worlds-part-2-with-dan-elggren-studio-lead`. Add them to the link table as L16 and L17 (result, fetched date; leave the Wayback cell `pending NM-H01c`).
2. Replace the SGW-H01/H02 section (the intro paragraph and table at lines 61-76) with two SGW-H04-format tables: one row per spec chapter, with the chapter title from the page's chapter list. EP398: 37:33, 38:29, 1:08:28, 1:28:10, 1:32:13, 1:37:59, 1:41:32, 1:47:20, 2:07:45. EP412: 11:47, 18:29, 25:24, 43:03, 45:20, 1:08:07, 1:11:06, 1:12:21, 1:17:34. Split the lumped H01-a and H02-a rows. Row ids are SGW-H01-a.. and SGW-H02-a.. in time order.
3. Required informs: H01 1:32:13 informs H03 and H03b. 1:41:32 informs H02. 1:37:59 informs H06b. H01 1:47:20, H02 1:08:07 and H02 1:11:06 inform H04a and H04b. H02 1:12:21 informs H04b.
4. Archive-footage chapters on these two pages (EP398 37:33 and 2:07:45, EP412 0:27 and 10:30, and any other chapter titled Archive or Interview): one step 3b row each, SGW-C10 onward, with the DTG URL, provenance as stated on the page, and class per rule 6.
5. Update the Method bullet at line 10. Update the closing-table row "Original sound arrived late by distance" with the verified SGW-H01 row id, or `none verified` if the chapter does not say it. Drop the Open items line about EP398 and EP412.

**Acceptance.** Every time in the spec table rows SGW-H01 and SGW-H02 appears exactly once. No SGW-H01 or SGW-H02 row says `unverified`. L16 and L17 have results.

##### NM-H01c Link-check retries and confirmations (about 30k)

1. YouTube L01-L06: fetch each one and record `ok` with the page `<title>`, or a rule-4 reason. Do not download video.
2. Wayback per rule 5 for L01-L10 and L12-L17. Replace every `unknown: query timed out, not retried` cell and every `pending NM-H01c` cell.
3. L09 (EP442): read the last 2,648 characters. Add rows for any combat or Straegis passage, then drop "last 2,648 characters unread" from line 28 and from Open items.
4. Confirm SGW-H04-f against the EP433 transcript, with keyword windows for `combat systems first` and `cover`. Fix its band text, or move the finding to the chapter it actually falls in. Confirm SGW-C01c, C01e and C01f against L12. Each of these rows was entered from a reviewer's reading, so correct any finding the page does not support.

**Acceptance.** No link row lacks a result or a Wayback cell, and the file contains no `not retried` and no `unread`.

##### NM-H01d Step 3b archive search (about 35k)

1. Read the SGW-C02 capture (`http://web.archive.org/web/20250114031205/https://www.gamespot.com/articles/stargate-worlds-developer-qanda/1100-6198034/`) and the SGW-C06 capture (the URL in that row; its first read got HTTP 429, so apply the rule-5 retry spacing). Replace both rows with one row per relevant answer: class Contemporary developer statement, the article date, speaker (Klug or Ambrosini as the page states), and provenance `Wayback <ts> of <url>`.
2. Rerun SGW-C07 (CDX for the Escapist and Ten Ton Hammer Stargate Worlds pages) and SGW-C08 (CDX `stargateworlds.com/*`). Write `none found` only after a query that completed without an error.
3. SGW-C09: list the footage and featurette chapters from the EP433 and EP442 chapter lists, one row each as in H01b step 4.
4. Register as rows, and read where fetchable: `https://www.dialthegate.com/dtg/watch-the-hd-stargate-worlds-trailer-and-hear-how-it-created-the-theme`; part two of the Elggren VideoGamer interview (search videogamer.com and the Wayback CDX); the Ten Ton Hammer items "Interview with Chris Bernert (Combat, Space Travel and Unreal Engines)" and "Stargate Game Chats With Anne Toole". Give each read source finding rows in the SGW-C01 format.
5. Rebuild Open items and the closing table from what remains. Add any combat claims the new rows support or contradict.

**Acceptance.** H01-5 is met (every 3b target has a hit row or a `none found` row citing a completed query), and no row names a class for a source it says it did not read.

**Merge order.** NM-H01 merges first. Then H01b, H01c and H01d go serially on `npc-combat-master/h01b-historical-fetch` and ship as one PR once H01d's review passes. If H01b's review passes and H01c/d stall, the orchestrator may ship H01b alone. Retire `nm-h01` once NM-H01 merges.

### NM-H02 Sound propagation, observer timing and the double-delay audit (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: J0. Status: Ready. Depends: none (reads A26b's `re/client-combat-timing-2.md` if it has merged).
- Branch `npc-combat-master/h02-sound-propagation`, worktree `nm-h02` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/h02-sound-propagation nm-h02`). `<wt>` = `nm-h02`, `<ID>` = `NM-H02`, `<int>` = `main`.
- Commit subject: `docs(re): sound propagation, observer timing and double-delay audit (NM-H02)`.
- Test type: docs-only (RE). Docs row: Analysis, new `re/sound-propagation.md` (under 450 lines).
- Rules: Rules block D. Also: NM-A26b owns U1 (the SpeedSound value) and per-script `SpeedSoundDelay` reads; do not edit `re/sound-inventory.md` or re-derive U1. Packages are read offline from copies (D-NM33).

**Goal.** Its § 7: original sound may arrive after the visual by distance (SGW-H01 1:41:32, a recollection). The campaign has the formula start + distance / SpeedSound (`re/client-combat-timing.md` lines 57-61) but not the world parameters, the observer reference or a check that the server's merged impact delay (A15..A17, #2135) does not stack with a client delay.

**Read first.** `re/sound-inventory.md` (U1), `re/client-combat-timing.md`, `re/staff-projectile.md` (SpeedSoundDelay #2621, var #3423), `registry/ability-execution.md` (A29), `docs/architecture/npc-combat-presentation.md`, `docs/reverse-engineering/findings/npc-ranged-weapon-fx-kismet.md`, `db/resources/Abilities/Seed/npc_projectile_travel.sql`, `crates/cell-catalog/src/cell/spawner/npc_projectile_travel.rs`, `crates/cell-world/src/cell/space_manager/npc_combat_timing.rs`, `crates/cell-combat/src/cell/abilities/use_ability/fire.rs`.

**Questions.**

1. The seven timings, one row each, with where it is decided (server file:line or client address or Kismet node) and its C2 label: sound source time, propagation delay, projectile flight, impact, animation timing, network and render latency, and erroneous timing (a delay that is a bug).
2. Client propagation: which actor's distance is used (local pawn, camera, listener), when it is sampled, whether it is per observer; any world, map or planet parameter (WorldInfo properties, `.ini` keys, map package properties, names only), temperature or atmosphere values; attenuation and filtering (SoundCue attenuation and low-pass nodes, radii). Each found or UNRESOLVED with the trees searched (C15).
3. Replication: does any server message carry sound timing? Expected answer: no; confirm from the dispatch tables.
4. Double-delay audit: for every `npc_projectile_travel` row and every A29 row with a delay, the server's delay before damage and effect versus the client's own delays (Kismet `Delay`, `ImpactTime`, `SpeedSoundDelay`) for the same sequence. Verdict per row: `single`, `double: <which two>`, or `unknown`. Mark every `double` row for the orchestrator (it reopens the A16/A17 item).
5. A four-observer measurement plan: the attacking player, the target, a nearby bystander, a distant bystander. A fifth row, a bystander behind cover, is optional and marked as extra. Per observer: what to measure (sound onset, visual, impact, damage number), the expected relation from questions 1-2 (no invented constants: unknown values stay symbolic), the tolerance and the lab rows to add to NM-V01 and NM-D18.

**Acceptance.** H02-1: seven rows. H02-2: questions 2-3 answered or UNRESOLVED with the searches. H02-3: every travel row and every delayed A29 row has a verdict. H02-4: the plan has the four directive observers and no numeric constant without a source.

### NM-H04a Group tactics and encounter coordination (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: J0. Status: Ready. Depends: none (reads `re/tactical-roles.md` if NM-B14 has merged).
- Branch `npc-combat-master/h04a-group-tactics`, worktree `nm-h04a` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/h04a-group-tactics nm-h04a`). `<wt>` = `nm-h04a`, `<ID>` = `NM-H04a`, `<int>` = `main`.
- Commit subject: `docs(re): group tactics and encounter coordination evidence (NM-H04a)`.
- Test type: docs-only (RE). Docs row: Analysis, new `re/group-tactics.md` (under 450 lines).
- Rules: Rules block D. Also: NM-B14 owns per-role data (`minIdealRange`, `maxIdealRange`, `useCover`, `bCoverFromTarget`, `CombatStance`); do not redo it. This packet covers what NPCs do together.

**Goal.** Its § 6.1: developers recall flanking and cover play (SGW-H01 1:47:20, SGW-H02 1:11:06). An NPC that picks its own target or cover independently is not coordination; find out whether the original had any coordination.

**Questions.** For each behaviour: frontline attacker, ranged support, flanker, cover user, defensive NPC, pursuer, retreat, assist and group aggro, repositioning, suppression, cover denial, coordinated group behaviour, dynamic tactical roles, dynamic encounter development:

1. Original evidence: `.def` properties and methods (`entities/defs/`), `entities.xml`, AI or squad classes and properties in the client scripts (class and property names via the Ghidra MCP or the script package names), the legacy Python server under `deprecated/python/` (grep `squad`, `group`, `assist`, `flank`, `link`, `social`, `leader`), and seeds (spawn sets, group or squad tables and columns, counts). Each with its C2 label, C15 status and tree.
2. Current server: file:line in `crates/cell-combat/src/cell/service/npc_ai/` (threat, assist, `fight_cover.rs`, `ability_select.rs`) or `none`.
3. Gap and proposed disposition: existing packet (id), new packet, RECONSTRUCTED (needs D-NM45), excluded with evidence, or blocked.

A closing paragraph states which behaviours are independent and which, if any, are coordinated, with the evidence.

**Acceptance.** H04a-1: all fourteen behaviours have a row. H04a-2: every `coordinated` claim cites original data, not a recollection alone. H04a-3: every gap has a disposition.

### NM-H04b Directional cover, cover modifiers and the cover indicator (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: J0. Status: Ready. Depends: none.
- Branch `npc-combat-master/h04b-directional-cover`, worktree `nm-h04b` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/h04b-directional-cover nm-h04b`). `<wt>` = `nm-h04b`, `<ID>` = `NM-H04b`, `<int>` = `main`.
- Commit subject: `docs(re): directional cover, modifiers and the cover indicator (NM-H04b)`.
- Test type: docs-only (RE). Docs row: Analysis, new `re/directional-cover.md` (under 450 lines).
- Rules: Rules block D. Also: map packages are read offline from copies (D-NM33); cite actor class names and counts, never coordinates beyond the seeds.

**Goal.** Its § 6.2: cover in Stargate Worlds was recalled as directional and partial (SGW-H02 1:08:07), not a snap-to-cover shooter. The server's cover (`docs/architecture/cover-system.md`, `crates/cell-cover/`, `fight_cover.rs`, B07a/b) picks positions; nothing applies cover to hits.

**Questions.**

1. Cover data in the client: cover node or link actor classes in map packages (class names, counts for two maps), cover rays or traces in the client code (functions and addresses), posture (crouch or lean AnimSet sequence names). Also: partial versus stronger cover, line of sight, incoming attack direction, flank and rear attacks, firing while moving or movement between cover positions.
2. Cover in hit resolution: any cover, direction, flank or rear term in the combat formulas (`docs/reverse-engineering/findings/combat-formulas-*.md`, `stat-scaling-formulas.md`, effect and `.def` names), and whether it depends on weapon type.
3. The client cover indicator: any UI element, Lua, string or texture name for cover state; who sets it (server property, client trace).
4. NPC cover selection, entry and exit in the original (legacy Python, `.def`), against the current server.
5. A gap table (covering every item added to question 1): item, original, current (file:line), disposition as in NM-H04a.

**Acceptance.** H04b-1: each question answered or UNRESOLVED with the trees searched. H04b-2: no cover modifier value is proposed without original data (a reconstructed one is marked for D-NM45). H04b-3: the gap table covers every item of questions 1-4.

## Wave J1

### NM-H03 Combat Engagement Music system (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: J1. Status: Ready. Depends: none.
- Branch `npc-combat-master/h03-engage-music`, worktree `nm-h03` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/h03-engage-music nm-h03`). `<wt>` = `nm-h03`, `<ID>` = `NM-H03`, `<int>` = `main`.
- Commit subject: `docs(re): combat engagement music, states and triggers (NM-H03)`.
- Test type: docs-only (RE). Docs row: Analysis, new `re/engage-music.md` (under 400 lines).
- Rules: Rules block D. Also: no seed edits (Y4); no audio extraction; music cue names only.

**Goal.** Its § 8: developers recall engagement music that escalates from Engage Grey to Engage Blue as more opponents join (SGW-H01 1:32:13). The seeds already hold the lead: the 28 sequences 2694-2716 and 2718-2722 (there is no 2717; 2723 is a different script) run `KIS-abilities_human.EngageMusicSystem_Default` on event ids 5005-5018, in event sets 570 (2694-2707) and 1025 "Mob event set" (2708-2716 and 2718-2722) (`db/resources/Events/Seed/sequences.sql` lines 2451-2505). No server code names them.

**Questions.**

1. The Kismet sequence `EngageMusicSystem_Default`: its nodes, variables and the music cues it plays (read offline from a package copy; names only).
2. Events 5005-5018: their names (client data, `.def`, Kismet event names), and who raises them in the original (client-side, a server event, an ability).
3. The states (Grey, Blue, any other), their inputs (player health, level, opponent levels and count, odds of winning) and transitions; where each input is computed.
3b. Per transition, the original input and result, or UNRESOLVED with the trees searched: combat start, escalation (an opponent joins), de-escalation (an opponent dies or leaves), combat end, player death, NPC death, leash, reset, zone transition, several opponents entering or leaving, and any state beyond Grey and Blue. Also the music package and cue names (names only) and how the difficulty estimate (health, levels, count, odds) is computed.
4. Is it present but undriven today? Which templates carry sets 570 and 1025; does the server ever fire 5005-5018 (grep the crates and the event dispatch).
5. Restoration paths: server fires the existing events (no client patch); a client patch (D-NM44); not recoverable. For each, how it avoids restarting per attack, target switch or AI tick, and how it behaves for several players.

**Acceptance.** H03-1: questions 1-4 and 3b answered or UNRESOLVED with the trees searched. H03-2: the recommended path is classed `server-only`, `client-patch` or `not recoverable`. H03-3: any client-patch row is in the report's Open items (Y7).

### NM-H05 The role of Focus in combat (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: J1. Status: Ready. Depends: none.
- Branch `npc-combat-master/h05-focus`, worktree `nm-h05` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/h05-focus nm-h05`). `<wt>` = `nm-h05`, `<ID>` = `NM-H05`, `<int>` = `main`.
- Commit subject: `docs(re): what Focus does in combat (NM-H05)`.
- Test type: docs-only (RE). Docs row: Analysis, new `re/health-focus.md` (under 350 lines).
- Rules: Rules block D. Also: no formula is proposed; Focus is never treated as a second health bar without evidence.

**Goal.** Its § 6.3. The campaign displays Focus (A13, K06) but has not asked what it does.

**Steps.** Read `docs/reverse-engineering/findings/combat-formulas-status.md`, `combat-formulas-client-evidence.md`, `combat-formulas-game-data-evidence.md` and `stat-scaling-formulas.md` first. Then one row each for: vulnerability, mitigation, ability effectiveness, suppression, recovery and regeneration, ability execution (costs, interrupts), defence, cover, crowd control, NPC Focus (do NPCs have and use it). Per row: original evidence (`.def`, effect and ability seeds by name and count, client code), C2 label, current server (file:line or `none`), gap and disposition as in NM-H04a.

**Acceptance.** H05-1: ten rows, each answered or UNRESOLVED with the searches. H05-2: no proposed number or formula.

### NM-H06a Straegis articulation per NPC (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: J1. Status: Ready. Depends: none.
- Branch `npc-combat-master/h06a-straegis-articulation`, worktree `nm-h06a` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/h06a-straegis-articulation nm-h06a`). `<wt>` = `nm-h06a`, `<ID>` = `NM-H06a`, `<int>` = `main`.
- Commit subject: `docs(re): Straegis bodies, components and motion (NM-H06a)`.
- Test type: docs-only (RE). Docs row: Analysis, new `re/straegis-articulation.md` (under 450 lines).
- Rules: Rules block D. Also: packages offline from copies (D-NM33); no immunity, armour-penetration or damage claim without data.

**Goal.** Its § 9: the art director recalls Straegis as articulated machines (SGW-H05 1:17:11, 1:21:51), not humanoids.

**Steps.** Read `re/titan-restoration.md`, `re/beacon-*.md`, `re/body-dimensions.md`, the T03b registry and `registry/bindings-mechanical.md` first. For every Straegis template in `registry/roster-owners.md` (Fighter, Beacon 77, Titan and any other): skeletal mesh, AnimTree, AnimSets and sequence names, PhysicsAsset or BodySetup, attached components and sockets, hover, rotation and separation or reassembly sequences, sound cues by name, particle effects on the body, attack-specific component movement, and hit and death presentation; what the server must drive (an event or sequence) versus what the client animates itself; and a row for T06 (body class, turning). Name the tree for each fact.

**Acceptance.** H06a-1: every Straegis template has a section. H06a-2: each fact has a C2 label and tree. H06a-3: the T06 row per body is filled or UNRESOLVED.

### NM-H06b Identify the mechanical unfolding robot (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: J1. Status: Ready. Depends: none.
- Branch `npc-combat-master/h06b-mechanical-unfold`, worktree `nm-h06b` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/h06b-mechanical-unfold nm-h06b`). `<wt>` = `nm-h06b`, `<ID>` = `NM-H06b`, `<int>` = `main`.
- Commit subject: `docs(re): which robot unfolds, and how (NM-H06b)`.
- Test type: docs-only (RE). Docs row: Analysis, new `re/mechanical-unfold.md` (under 300 lines).
- Rules: Rules block D. Also: do not assign the unfold to BattleWalker or a drone without asset evidence.

**Goal.** Its § 9: a developer recalls a robot with a mechanical unfold. Which NPC it is has not been established.

**Steps.**

1. Search every tree (QA, Editor download, launcher install) for sequence names containing `unfold`, `fold`, `deploy`, `transform`, `activate`, `deactivate`, `open`, `close` on mechanical meshes; list each mesh, package and sequence.
2. Map each mesh to templates (seeds, `registry/bindings-mechanical.md`).
3. For the best candidate: folded idle, activation trigger, unfold, deactivation, sounds by name, defensive posture, mechanical locomotion, vocalisations and threat sounds, and whether the server must send an event to start it.
4. If nothing matches, UNRESOLVED with the full search list.

**Acceptance.** H06b-1: the candidate list with evidence, or UNRESOLVED with the searches. H06b-2: no assignment without a mesh-to-template link.

## Wave J2: gated

Each is a placeholder with a fixed scope, gate and decision. When its gate opens, the orchestrator dispatches the architect, who rewrites the section in place (rule 11); then the packet ships alone.

| Id | Title | Agent at run | Gate | Decision | Acceptance outline |
|---|---|---|---|---|---|
| NM-H03b | Engagement music restoration | rust-gameserver-dev (server-only) or the K-track patch flow | NM-H03 merged | D-NM44 only if a client patch or non-original music | a per-player music state with hysteresis; tests: starts once on entering combat, escalates once when the opponent count crosses the H03 threshold, never restarts per attack, target switch or AI tick, ends when combat ends; seeds via the Y4 chain if needed; lower priority than the T and A tracks; one test per row of H03 question 3b |
| NM-H04c | Group tactics and directional cover specification | architect | NM-H04a, H04b, B14 merged | D-NM45 for any reconstructed rule | one packet per supported behaviour, each with its evidence row; no snap-to-cover; no change to hit resolution without original data; tests that two NPCs of one group take different positions only where the data supports it |
| NM-Q03 | Mechanical completion-mapping check | packet-coder | NM-M02 merged | none | `coverage_check.py` mode `--completion` (Y1 owner) that fails when a combat-capable template has no `registry/npc-completion.md` row, no dossier link or reason, or no disposition for an open stage; Python unittest lane `python -m unittest discover -s tools/npc-roster -p "test_*.py"` then `python -I tools/npc-roster/coverage_check.py`; a test that fails when a row is removed; fails when a combat-capable template of `registry/roster-owners.md` (and its split files) is absent from the matrix (no silent removal); fails when a deficiency row has neither a packet id nor an exclusion or blocker reason (the M02 follow-up column); passive, friendly, pet, summon and deployable templates are checked for a disposition but not for combat stages |

## Amendments to existing packets

Rule 11: each row below replaces the named part of the earlier text.

| Packet | Section | Change |
|---|---|---|
| NM-D34 | gated row, acceptance outline | Each dossier ends with a **deficiency table**: one row per gap, each with one disposition: `existing packet <id>`, `new packet (proposed: <title>)`, `approved reconstruction <decision id>`, `excluded: <evidence>`, `blocked: <blocker>`. On return the architect cuts the proposed packets; the NPC's M02 row stays open until every row is closed. D34 is not docs-only in effect: its output is work |
| NM-M02 | Steps | Two more columns: `historical` (NM-H01 row ids or `none`) and `follow-up` (the D34 dispositions or packet ids). The header paragraph is the block that leads every status report and checkpoint |
| NM-C15b | Steps 1 | Add sources: any local build matching the historical version leads 0.8293/8294.0.43485, 0.8299.0.47977, 0.8315.0.62429, 0.8317.0.63682, 0.8348.1.4046 (record the identity read from the files; `not present locally` otherwise); the public betaarchive thread `https://www.betaarchive.com/forum/viewtopic.php?t=25622` and the Naquadah project's public notes as leads only (read pages, download nothing, commit nothing from them); any local original packet logs (names, sizes, dates) |
| NM-V01 | Steps | If NM-H02 has merged before the run, add its four-observer rows as V01-15a..d; otherwise unchanged |
| NM-D18 | gate spec | The architect's cut uses the NM-H02 timing taxonomy and double-delay verdicts |
| NM-A30 | per-batch rows | Each ability row records which of the seven H02 timings it sets, once H02 has merged |
| NM-T06 | acceptance outline | The row shape covers hovering, flying, stationary and rooted bodies explicitly; Straegis rows come from NM-H06a when merged |
| NM-B14 | Step 3 | "group behaviour" records per-role data only; group-level coordination is NM-H04a's, and B14 cites it |
