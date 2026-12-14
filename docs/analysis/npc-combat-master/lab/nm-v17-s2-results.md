# NM-V17 results: S2 interim (template 34 Jaffa)

> **Type:** reference (lab results, C19, interim). **Audience:** engineers, the orchestrator, the architect slicing NM-J36. **Updated:** 2026-12-14 (packet NM-J40).
> **Companions:** [lab-evidence-contract.md](lab-evidence-contract.md) (C19), [nm-v17-raw/s2-raw.md](nm-v17-raw/s2-raw.md) (the evidence), [nm-v17-results.md](nm-v17-results.md) (S1), [../work-packets-ad8-j36.md § 5](../work-packets-ad8-j36.md), [../addendum-8-ledger.md](../addendum-8-ledger.md), [../RESUME.md](../RESUME.md).

**Result in one line.** Part of S2 ran on 2026-12-14 against template 34 only, then the owner put the lab on hold. **No row is PASS.** The server records for the pull and the 2.912 m melee stand are complete and consistent (the 3.0-3.23 m band was not entered); no presentation frame was reviewed, and no packet tap existed (the lab-server MCP was down). C17 stays 0 of 239; no C17 cell is filled.

## 1. Header

Server binary SHA-256 `100A4578...EABB` (branch `s2-run` at `6906ffd06`), database `sgw_nm_s2`, walk-fire off, engage music default, stock client, player Celltest, entity 100448 (template 34, melee reach 3.23 m). Full header: [nm-v17-raw/s2-raw.md](nm-v17-raw/s2-raw.md).

## 2. Grading rule

Same as S1: PASS needs the server, client-receipt and presentation records to agree (C19 § 4). Server-only rows are PARTIAL (server-only). The client posture reads below are driver state reads (class D) and do not lift a row. Posture reads: cs = pawn+0x3D0 (combat state), md = pawn+0x3D1 (1 StaffMelee, 2 StaffRanged), ws = pawn+0x3D2 (weapon state), per [re/jaffa-weapon-mode.md](../re/jaffa-weapon-mode.md).

## 3. Rows, template 34

| Row | Server record | Client receipt | Presentation | Label |
|---|---|---|---|---|
| A1 pull at 15.6 m (ranged) | 15 casts of 584 `ranged_engage`, about 3.05 s apart; 15 effect_hit; onSequence 3154 x15, 346 x0; no ERROR (S) | posture cs1 md2 ws3 after the pull (D); method 22 NOT CONFIRMED | none reviewed | PARTIAL (server-only) |
| A2 stand at 3.12 m (planned; logged 2.912 m, under the 3.0 m client line) | 37 casts of 710 `melee_engage`, about 2.07 s apart, logged 2.912 m (reach 3.23 m); 37 effect_hit; onSequence 346 x37, 3154 x0 (S) | posture cs1 md1 ws3 twice (D); md1 is what a 2.912 m stand predicts, so this does not test the 3.0-3.23 m band | none reviewed | PARTIAL (server-only), melee swing at 2.912 m only |
| A2 stand at 3.5 m (ranged line) | the Jaffa took cover and fired 12 shots of 584 from 21.3 m; the 3.5 m line was not isolated | none | none | NOT TESTED |
| A3 stand at 2 m | no separate server read | posture cs1 md1 ws3 twice (D) | frames: staff held diagonally in both hands (D, not graded) | NOT TESTED (no server window; frames not reviewed) |
| A4 teleports 15/2/3.5/2/15 m | 37 casts, all 584, the Jaffa stayed in cover; real distances 16.08, 5.04-5.06, 4.36, 5.06, 16.08 m; no 710; no 584 at 3.23 m or less (S) | posture cs1 md2 ws3 at all five stops (D); consistent with ranged | most frames missed the Jaffa | PARTIAL (server-only) for the cover-ranged behaviour; the weapon switch on crossing the melee line NOT TESTED |
| A5 leash, god mode off (L11) | not run (one leash after the 75 m reset seen in A1 and A4: log only) | none | none | NOT TESTED |
| A6 hit reactions and damage sync (L07, L08) | not run | none | none | NOT TESTED |
| A7 death and respawn (L10) | not completed: attempt 1 reached the server but had no selected target (`gmKillTarget: no selected target`); attempt 2 never reached the server; attempt 3 stopped by the hold, outcome unknown | none | none | NOT TESTED |
| B1-B10 (1381, L09 turn ring) | not run | none | none | NOT TESTED |
| C1 (1382, L15) | not run | none | none | NOT TESTED |
| D1 (1383) | not run | none | none | NOT TESTED |
| 1380 rerun | not run (needs a server restart) | none | none | NOT TESTED |
| Method 22 tap confirm; walk-fire; S3 | not run | none | none | NOT TESTED |

## 4. Conditional cuts (work-packets-ad8-j36 § 5)

| Cut | Finding | Effect |
|---|---|---|
| CB-1 (3.0 m versus the 3.12 m band) | Not exercised. The 3.12 m stand logged 2.912 m, under the client's 3.0 m line, so the 3.0-3.23 m band was never entered; posture md1 is a driver read (D) and no swing frame was reviewed | Open; no cut yet |
| CB-2 (transitions) | Not exercised: the weapon switch on crossing the melee line was not driven | Open; no cut yet |
| CB-3 (method 22) | Not confirmed: the message is not logged and the tap was unavailable | Open |
| CB-4 (584 at or inside reach) | No 584 at a logged distance of 3.23 m or less in A1 to A4 | No trigger seen; the 3.5 m ranged line is still unisolated |

## 5. Observations that are not defects

- The Jaffa took cover and kept firing at 21.3 m, so a planned "close" stop can be 4.4 to 5.1 m away. Plan stops from the NPC's real position, not its spawn.
- One `stuck` WARN after each long reset (A1, A4). Not judged here; a rerun should read the log row.

## 6. Harness items

Chat Enter is posted-only (verify the box emptied); `/gmkilltarget` needs a selected target and ignores a typed id; re-aim the camera after each teleport; the lab-server MCP must answer before the run, or no tap rows exist.

## 7. Registry and C17

No C17 cell is filled; no row is PASS, so D-NM114 stage 9 is not met. `registry/npc-completion.md` is untouched.

## 8. Next run

''s fresh yes: A5, A6, A7 (select the target first, confirm the message at the server), B1-B10, C1, D1, an isolated 3.5 m stand, a stand with a logged distance between 3.0 and 3.23 m on 34 (take the distance from the server log, not the planned stop; at 3.12 m the Jaffa logged 2.912 m) with a frame per swing for CB-1, a crossing burst for CB-2, and a tap read for method 22. Then the 1380 rerun and S3.
