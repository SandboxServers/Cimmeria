# NM-V17 results: J3 Staff Jaffa checkpoint, session S1

> **Type:** reference (lab results, C19). **Audience:** engineers, the orchestrator, the architect slicing NM-J36. **Updated:** 2026-12-14 (packet NM-J35, S1 only).
> **Companions:** [lab-evidence-contract.md](lab-evidence-contract.md) (C19), [nm-v17-raw/s1-raw.md](nm-v17-raw/s1-raw.md) (the evidence), [../work-packets-ad8-j3.md § 5.3-5.6](../work-packets-ad8-j3.md), [../addendum-8-ledger.md](../addendum-8-ledger.md), [../RESUME.md](../RESUME.md).

**Result in one line.** Session S1 ran on 2026-12-14. **No row is PASS.** The server records for L04 and L05 are complete for both bodies; no row has a client receipt that counts, and no presentation frame was reviewed. Sessions S2 and S3 were not run (the owner ended the lab session). C17 stays 0 of 239 and no C17 cell is filled (D-NM114 stage 9 needs a PASS row).

## 1. C19 header

| Field | Value |
|---|---|
| Server | Built from main with J31-J33 (branch head `702d1ef8f`); the startup log does not print the commit, so the release binary SHA-256 `995238DEC248F2C758E497A3D2FA1B0848BF52F35EA427D769A146443B371ADB` is the identity proof. Database revision: seeds reloaded at that build; not recorded as a separate revision id |
| Database | `sgw_nm_j34` reloaded from seeds; six-row template check passed (1380, 1381, 1382, 1383, 34, 82) |
| Switches | `CIMMERIA_HYBRID_WALK_FIRE` unset; `CIMMERIA_ENGAGE_MUSIC` unset (engage music default on); `DEVELOPER_MODE=1`; DEBUG for the five lab targets. No `walk_fire_mode` row appeared, so no hybrid mode was decided |
| Client build | stock `SGW.exe`, 31228448 bytes, SHA-256 `109F3077...25783` (prefix of the § 5.2 value); audio manifest hash matched at prep |
| Patch state | stock, no patch |
| Host fix | Legacy PhysX 2.6.3 core installed before the client would start (see § 6) |
| Entities | 100432 template 1380 (spawn 14303); 100433 template 1381 (spawn 14304, despawned); 100434 template 1382 (spawn 14305); 100450 template 82 |
| Session window (UTC) | 2026-12-14 18:41 to 19:09; clean server start 18:41:14 |
| Clean-client state | fresh client start after the PhysX fix; no mods or overrides recorded other than the stock client; profile reset not recorded |
| Media | 10 screenshots for L04 male and 3 for the female fight, saved outside git, with no timeline window recorded; none reviewed. Three owner screenshots (male Guard, staff low, raised, across the body) are class D |
| Crash, hitch, package load | no crash recorded in the raw file; hitch not checked; package load not recorded |

Class key (C19 § 5): S server log row; D driver or owner claim with no server row; F frame read against its window; weak.

## 2. Grading rule applied

C19 § 4: PASS only when the server, client-receipt and presentation records all agree. A driver or owner claim (class D) cannot lift a row. Where the server record is complete and the other two are missing, the label is **PARTIAL** (one record present, none contradicting), written here as "PARTIAL (server-only)". Nothing in this file says the client played anything: a server send alone never grades (R8).

## 3. Rows, male Staff Jaffa 1380 (entity 100432)

| Row | Server record | Client receipt | Presentation | Label |
|---|---|---|---|---|
| L00 | Six-row template check passed; entity 100432 on spawn 14303 (S) | enter record not read | idle frame not taken | PARTIAL (server-only) |
| L01 | not read (method 22 send not checked) | method 22 value not read; no J38 pawn read | none | NOT TESTED |
| L02 first half (ranged to melee and back, log only) | Intent flips `ranged_engage` to `melee_engage` at about 1.3 m (19:00:30.76) and back at 13.5 m (19:00:42.8); later flips at 1.8-2.5 m (melee) and 3.1-3.2 m (ranged) (S). 31 melee swings each have one onSequence 346 | none | none; Phase C (walk out, 12 s stand) not done | PARTIAL (server-only); see defect candidate 1 |
| L02 second half (transition frames) | no transition sequence sent (see candidate 2) | none | none | NOT TESTED |
| L03 | not observable | none | none | NOT TESTED |
| L04 ranged chain at 15 m (18:56:51 to 18:58:19) | 28 casts of ability 584, cast ids 17-44, about 3.04 s apart; aggro by proximity at 15.0 m. Each cast: one `ai_cast_link` (`ranged_engage`), phases warmup / source_sequence / ability_end / stat_update, exactly one onSequence 3154, one effect_hit (effect 646). Results: code 1 x11, 2 x3, 3 x6, 4 x1, 5 x7. No melee rows, no duplicate flash rows, no WARN or ERROR (S) | one driver query saw sequence 3154 (cast 21) and a Staff Auto Attack hit (D); no per-shot count | 10 screenshots saved, not reviewed | PARTIAL (server-only); 28 of 28 server-side complete |
| L05 melee (19:00:12 to 19:02:50) | 31 swings of ability 710, each one `ai_cast_link` and exactly one onSequence 346 (S). Zero 584 casts under 3 m. Seven 584 casts at 3.1-4.3 m (candidate 1) | none | none (owner heard and described the staff swings; class D) | PARTIAL (server-only) |
| L06 sounds | not queried | none | owner heard staff fire, some music, a crit sound (class D); no voices | NOT TESTED in the lab (owner-heard only; goes to the owner UAT list) |
| L07 hit reactions | effect_hit rows exist but no reaction frames or sequence ids taken | none | none | NOT TESTED |
| L08 damage sync | not run (player was in god mode, which restores health after each hit) | none | none | NOT TESTED |
| L10 death and respawn | not run (no Jaffa died) | none | none | NOT TESTED |
| L11 leash and reset | the raw file notes the male Guard went back to idle once when the player died (no log row quoted, so class D; not the 50 + 5 m leash); no full-health, re-engage or frame check | none | none | NOT TESTED |
| L15 appearance | n/a for the male body | n/a | n/a | n/a |

## 4. Rows, female Staff Jaffa 1382 (entity 100434, 19:04:58 to 19:08:37)

| Row | Server record | Client receipt | Presentation | Label |
|---|---|---|---|---|
| L00 | 100434 on spawn 14305 after the six-row check (S) | not read | not taken | PARTIAL (server-only) |
| L01 | not read | not read | none | NOT TESTED |
| L02 | `ranged_engage` at 15.16 m and `melee_engage` at 2.0-2.5 m (S); zero 584 casts under 4.5 m (closest 4.76 m, a logged-decision distance that may lag) | none | none | PARTIAL (server-only) |
| L03 | not observable | none | none | NOT TESTED |
| L04 | 31 casts of 584 at 15.16 m, each with one onSequence 3154 (S). Aggro by proximity at 15.16 m; aggro cue 792 / sequence 1845 about 2.2 s later; `enter_combat` | none | the driver did not report (50-turn limit); screenshots at 15 m, 2 m and 4 m exist, not reviewed | PARTIAL (server-only) |
| L05 | 58 casts of 710 at 2.0-2.5 m, each with one onSequence 346 (S); no WARN or ERROR; the player did not die | none | not reviewed | PARTIAL (server-only) |
| L06 | not queried | none | owner heard no voices; sounds not attributed per body | NOT TESTED |
| L07, L08, L10, L11 | not run | none | none | NOT TESTED |
| L15 appearance | n/a | n/a | frames at 4 m not taken (the 4 m screenshot is unreviewed) | NOT TESTED |

## 5. NOT TESTED in S1

L01 both bodies (method 22 and posture not read); L03 (open and close not observable); L06 (the driver cannot hear; owner-heard only); L07 hit reactions; L08 damage sync; L10 death and respawn (no Jaffa died; `.despawn` outlasting the 20 s respawn also NOT TESTED LIVE); L11 leash and reset (no leash record; the male Guard went back to idle once when the player died, class D); L02 second half (transition frames); L09 turning (the raw file notes "facing" steps of about 11 degrees per tick and no `pre_turn_hold` rows, but no M2, M7 or M8 records were taken, so L09 is NOT TESTED; it is not in S1's row list); L12-L14 (S3, switch on, not run); S2 (templates 34 and 1381) not run; L15 not reviewed.

## 6. Defect candidates (inputs for NM-J36; none is a confirmed FAIL)

**1. Seven ranged casts at 3.1-4.3 m by the male Guard against D-NM89.**
- Rule: D-NM89 (OWNER DECISION, 2026-12-08): melee only inside reach for Jaffa; L05's pass rule is "zero 584 launches inside reach".
- Reach value: CURRENT CIMMERIA IMPLEMENTATION. `melee_reach_m` (`crates/cell-combat/src/cell/service/npc_ai/melee_reach.rs`) returns the template's `npc_melee_reach` row, floored at 1.0 m, else `NPC_MELEE_RANGE` = 3.0 m (`threat/aggro.rs`). `db/resources/Entities/Seed/npc_melee_reach.sql` has no row for 1380, 1381 or 1382, so their reach is **3.0 m**.
- Judgement: the seven casts (3.24, 4.31, 4.31, 3.11, 3.21, 4.20, 4.20 m) are all outside 3.0 m, and none is under 3 m. By the logged distances this is **not a D-NM89 violation**. Caveat: the logged distance is the decision distance and may lag the true distance by a tick or more; the closest is 0.11 m outside, so a lag could hide a violation. A second reading remains open: whether a Staff Jaffa should hold melee out to a wider band than 3.0 m is a design question, not a D-NM89 defect. Label: UNRESOLVED. NM-J36 cut: none unless the owner wants a wider reach band (then a seed row in `npc_melee_reach.sql` for 1380-1383, a seed change, with a live-DB test); otherwise record in the next run the position at the cast.
- Related, not a defect: the intent flips to melee at 1.3-2.5 m, inside the 3.0 m reach, and back to ranged at 3.1-3.2 m. The flips sit inside and just outside the 3.0 m reach, so a 584 cast just outside 3.0 m (3.11 to 3.24 m) is the ranged side of that band. STRONGLY INFERRED (from the logged intent flips only; the cast position was not recorded).

**2. No sSRtoSM or sSMtoSR transition sequence was sent.**
- ORIGINAL CLIENT VERIFIED (code and data; not seen live), [../re/jaffa-weapon-mode.md](../re/jaffa-weapon-mode.md) § Answers Q4 and its Q5 answer: the client's own frame poll picks StaffMelee or StaffRanged from the distance against the NPC's method 22 range (`pawn+0x3D1`), and `TransitionByStance` (585/586) plays `sSMtoSR` and `sSRtoSM` itself, 0.367 s each, on each flip. The server does not send a transition sequence. (The packet named `re/jaffa-staff-melee-presentation.md`; that file has no transition text, and the weapon-mode finding is where the answer lives.)
- So the absence of a server transition send is expected, not a defect. Whether the client plays them for a Cimmeria NPC is NOT TESTED LIVE: it needs method 22 = the J26 value, a target pointer, and a frame burst across a flip. NM-J36 cut: none. The L02 pass rule's "transitions visible" is a presentation record only; the next run reads method 22 and takes a burst.

**3. Lab-harness items (tooling notes, not NPC defects).**
- Chat input keeps keyboard focus after each typed command, so `client_move_to` failed ("pawn did not turn in 10 ticks") and the owner's own W presses went into chat. Release chat focus before walk steps.
- A driver `.gotolocation` Enter is "posted only"; once the server never received it. Read the position back after every teleport.
- The driver event reads returned a stale backlog until the cursor was armed. Arm the cursor first.
- PhysX: the first client start failed ("Failed to initialize physics sub system", `NxCreatePhysicsSDK` returned NULL) because the machine had PhysX 9.26 and no v2.6.3 core. The legacy core fixed it (owner approved). Add it to the § 5.2 prerequisites.
- A teleport to 15 m is a pull: the Guard and its partner auto-aggroed (the partner also from 28 m, by assist). `.despawn` needs a target selected from outside aggro range; probe 3's first try was rejected because the player was dead. `/gmsetgodmode 1` works but leaves no absorbed-hit rows, so L08 needs a run without it.
- The female driver hit its 50-turn limit without a report; use shorter step lists.

## 7. Registry and C17

No C17 cell is filled. D-NM114 stage 9 needs a PASS row from this file with the original client; there is none. `registry/npc-completion.md` is untouched (no note is warranted: C17 stays 0 of 239).

## 8. Next run

Rerun S1 with: chat focus released, event cursor armed, position read-back after each teleport, the screenshots reviewed in the same session, method 22 read from the tap, a client-receipt count per shot (not one query), a burst across a flip, and L08 to L11 without god mode. Then S2 and S3, each on the owner's fresh yes (OD-9).
