# NPC combat master: addendum 6 disposition

> Type: reference (disposition table). Audience: orchestrator, packet-coder, reviewers. Last updated 2026-12-06 at `152707c15`. Source: Lomiada's 24-hour independent review, corrective addendum 6 (baseline `41ba304ee`, head `152707c15`), read as data. Companions: [README.md](README.md), [work-packets-ad6.md](work-packets-ad6.md), [owner-decisions.md](owner-decisions.md), [RESUME.md](RESUME.md), [checkpoints/2026-12-06.md](checkpoints/2026-12-06.md).

The addendum reopens no decision and grants no release, deploy, signing, publishing or blanket lab authority. Labels: OWNER DECISION, RECOMMENDED (Lomiada, not confirmed), ARCHITECT RULING, PROPOSAL, STRONGLY INFERRED, UNRESOLVED, TEST ONLY / NOT TESTED LIVE. The owner answered on 2026-12-06 (see the last column and [owner-decisions.md](owner-decisions.md#answers-of-2026-12-06-and-the-open-list)).

## Dispositions

| Section | Subject | Disposition | Status | Packets |
|---|---|---|---|---|
| 2 | Preserve existing decisions and work | D-NM58, D-NM59, D-NM60, D-NM63 stand; D-NM64..72 unchanged; D-NM66 (150 m) and D-NM71 (30 s expiry) are architect parameters, not owner rules. No restart of finished investigations; Luna stays on standby; Worldforge is no blocker. | DECIDED | none |
| 3 | ScavDog, priority corrective work | Find the chase mechanism first (D-NM73): leash, cadence, route termination, target updates, client movement. H-cadence and H-leash are STRONGLY INFERRED, not established. Keep 8.125 m/s provisionally; no change to reach 4.07 or leash. Investigate the KD_MOB hit and death payloads (D-NM88). Not complete until presentation and behaviour are validated. | ARCHITECT RULING | NM-D46a, D46b, D48, D49, D24b |
| 4 | Encounter ownership, corrective review | O1 and O2 accepted as development progress, not gameplay acceptance (D-NM82). Item 1 rotation D-NM74, item 2 no eligible looter D-NM75, item 3 empty window D-NM76, item 4 range D-NM77, items 5 and 6 tests, item 7 decouple D-NM78, item 8 mission-only loot D-NM80, item 9 XP D-NM79, item 10 two-client validation. No anti-tagging beyond D-NM63 (D-NM81). | D-NM74, D-NM75: RECOMMENDED (owner pending); D-NM76..79, D-NM82: ARCHITECT RULING | NM-O06a..h, V06 |
| 5 | AD5-2 ownership presentation | Option A then B; smallest reversible target-frame patch under OD-5; foreign ownership plus refusal feedback; trace C2 first; no grey tint; no aggression override; five colours kept; indicator observer-specific; visual proposal presented before publication. | OWNER DECISION (2026-12-06): AD5-2.1..2.6 CONFIRMED; the C2 key still needs the maintainer | NM-O07, O06c |
| 6 | D-NM62 Beacon | (d) passive-by-design, (a) relay or support after evidence and V10, (b) activation presentation after route and lifecycle, (c) no new offensive ability. Present trigger, range, buff, lifecycle and label before building A or B. Search map Kismet first. Beacon Pulse not restored; pillar and circles are not telegraphs. | OWNER DECISION (2026-12-06): (d) approved now; (a), (b) conditional; (c) declined | NM-D47, D28 part (d) |
| 7 | D-NM61 aggro presentation | Human and Jaffa rollout kept provisionally; validate male and female bodies; once on combat entry, then leash, re-engage, death, respawn. ScavDog shake not labelled aggro without evidence; Beacon follows D-NM62; no `xSignalRally` for Goa'uld; other creatures stance only; no invented vocalisations or blanket patch. | RECOMMENDED (owner pending); validation work starts now | NM-S04a, V14 |
| 8 | OD-8 individual dispositions | Ten templates recorded one by one: 105-110, 132-137, 1333, 260, 425, 10, 400, 1557, 1562, 1563. Missing evidence is not proof of historical absence. | OWNER DECISION (2026-12-06): all ten CONFIRMED; template 260 set 3 removal waits for NM-E25 and the owner's yes. *Note added 2026-12-07 (NM-L06e): NM-E25 merged (#2285), so only the owner's yes remains.* | NM-E25, then E08 |
| 9 | Sound, effects, patches | AD5-3: prepare a C1 against C2 listening comparison; no selection before listening. V13 continues; no propagation constant changes until the unit defect is measured (D-NM83). Original engagement music only; validate the server implementation first. Gates on patches 018, 019, 020 retained; nothing partial is promoted to Done. | ARCHITECT RULING; D-NM44 decided | NM-H12, V13, V15, V10, V11 |
| 10 | Movement, separation, collision | B04 and B12 are progress. Investigate cornered NPCs, cover-slot overlap, large bodies, pets and extra players, nav clearance, Titan radius against reach, moving-target pursuit, separation timing (D-NM84). Separation is not group tactics; tactics and cover stay open under D-NM45. | ARCHITECT RULING | NM-B16a, B16b |
| 11 | Technical validation | The existing lab batch stays within its recorded scope and lease. NM-V05-3 and NM-V06 are separate scopes, not authorized by being listed (D-NM85). Use the Debug Area; capture builds, patch state, logs, timestamps, entity ids, observers. A server send is not client playback. Validation stays apart from the final gameplay session. | OWNER DECISION (2026-12-06): V05-3 and V06 agreed as separate later runs, each needing its own prep, a lease check and an owner go | NM-V05, V06 |
| 12 | Ledger and checkpoint reconciliation | Mandatory. Reconcile README, RESUME, owner decisions, C17 matrix, test readiness, scenario matrix, crosswalk, checkpoint. No NPC is complete because a packet merged; no proven stage stays empty; every populated cell cites evidence and build (D-NM86). | ARCHITECT RULING | NM-L06a, L06b, L06c |
| 13 | Wiki and repository restructuring | Independent of the NPC combat critical path; files active campaigns need are not moved or deleted. Recommendations to the wiki maintainers only; no deployment permission (D-NM87). | ARCHITECT RULING | none |
| 14 | Operating instructions | Continue autonomously within existing permissions; five workstreams stay independent; no new production deployment, release, patch publication or signature authority; no final manual session until a coherent batch exists. | DECIDED | none |

## Section 15 checkpoint items (owned by NM-L06c)

The next checkpoint ([checkpoints/2026-12-06.md](checkpoints/2026-12-06.md)) reports each of these. Reading it for evidence: a lab claim without a results file is not made.

- Exact current main commit and release.
- Actual C17 stage counts (all 0 of 239; reasons in [registry/npc-completion.md](registry/npc-completion.md)).
- Reconciled packet counts (README count block).
- Implementations completed since this review, with automated and client-visible results separate.
- Every unresolved corrective item in this addendum, each with its packet.
- Specific owner decisions still required.
- Remaining blockers to the first complete reference NPC (ScavDog).
- Technical lab progress.
- Readiness for the next consolidated gameplay session.