# NM-U14 Bull Jaffa 82 attack presentation trace

Status: TEST ONLY / NOT TESTED LIVE. Packet NM-U14 (addendum 7 section 4.9). No runtime or seed change. The harness is `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/bull_jaffa_sends.rs` (`live_db_bull_jaffa_attack_send_trace`). It prints rows and asserts only harness facts: the NPC spawned, the aggro row and cue sequence loaded, the leash phase ran, at least one launch happened.

## 1. Observation under test

Player-reported 2026-12-07 (addendum 4.4, quoted): the Bull Jaffa "raises its right hand in a gesture resembling a rally or gathering signal when attacking". This note does not conclude from that description. It records what the server sent.

## 2. Static facts

| Fact | Value | Label |
|---|---|---|
| Template 82 ability set | 390 = {733 Fists Melee AA} (`ability_sets_npc_v2.sql`) | CURRENT CIMMERIA IMPLEMENTATION |
| Ability 733 | `ABILITY_TYPE_DD`, cooldown 2, melee (range 0), effect 774, event set 300 (`abilities.sql`) | CURRENT CIMMERIA IMPLEMENTATION |
| Event set 300 `Generic melee weapon source` | sequences 2959 (event 1002) and 346 (event 1001, script `KIS-abilities_human.KIS-SA_Melee_Source`) | CURRENT CIMMERIA IMPLEMENTATION |
| Sequence 346 name-value rows | none in `sequences_nvp.sql`; the server names no clip for it, the Kismet script and the body's AnimSet pick it | CURRENT CIMMERIA IMPLEMENTATION; clip chosen UNRESOLVED |
| Aggro row for template 82 | `npc_aggro_presentation (82, 792, 1001)`; set 792 `Signal rally source` -> sequence 1845, script `KIS-SA_Effect_Source`, `cAnimOneShot`/`sAnimOneShot` = `xSignalRally` (`npc_aggro_presentation.sql:46`, `sequences_nvp.sql`) | CURRENT CIMMERIA IMPLEMENTATION |
| Template 82 event set | 570 "Players default event set", 15 sequences (2694-2707, 1104); none of them appeared in the sends | CURRENT CIMMERIA IMPLEMENTATION; TEST ONLY / NOT TESTED LIVE |
| Cue trigger | `sync_combat_stance` calls `send_aggro_presentation` on the stance edge to in-combat, once per edge, with NPC as source and target and InstanceId 0 (`combat_stance.rs:134`) | CURRENT CIMMERIA IMPLEMENTATION |
| Client clip for 733 | `JM_Animation` / `Hand2Hand` `sMAttack1`..`sMAttack4`, male Jaffa body | STRONGLY INFERRED (`registry/bindings-humanoid.md:24`, `npc/jaffa-family.md:56`) |
| Jaffa-body unarmed Kismet | none found; the only unarmed melee Kismet is `KD_WP-Human` `HM-Hand2Hand_Melee_*` | UNRESOLVED (searches performed, `jaffa-family.md:56`) |
| `xSignalRally` in the Jaffa male package | present in `JM_` `Generic` AnimSet; NPC-body AnimSet load UNRESOLVED | ORIGINAL CLIENT VERIFIED for presence, UNRESOLVED for load (`registry/aggro-donors.md` section 5) |
| Humanoid fist attack in the client tree | `Hand2Hand` exists in `JM_Animation` with `sMAttack1`..`4`; whether stance routing selects it for an unarmed Jaffa NPC is UNRESOLVED | STRONGLY INFERRED |

## 3. Harness and rows

The harness spawns template 82 at 2 m from a connected player, loads the aggro table as production does (`load_npc_aggro_presentation`; `fight_space` does not), and runs 100 ms passes: 20 s engaged, then moves the NPC 60 m from its spawn (past the 50 + 5 leash radius) so it leashes (the leash phase ended by pass 202; the walk home was not traced), then places the player 2 m from it for 10 s. Every `onSequence` and state-field update to the player is logged with the pass number, the sequence id and the InstanceId. Run: `live-db-test.ps1 live_db_bull_jaffa_attack_send_trace --no-capture`, 1 passed. TEST ONLY / NOT TESTED LIVE: this is what the server sent, never what the client played.

The player never attacks the NPC in this run, so hit-reaction and death sends are not covered; 'No other sequence id was sent' applies to this idle-player fight only. The harness logs a Launch row only on the cooldown's rising edge; the Launch row prints once per engagement; the 346 sends show the cooldown is re-launched without the harness seeing it drop (STRONGLY INFERRED, cooldown not sampled per pass), so the later launches appear as 346 sends.

Rows below are condensed from the printed output; casts 2..11 are one per 19 passes. The Send rows' "after" field is the last Launch row of the same phase (-1 before the first one); casts 2..11 carry the same value.

```
engage 1
 pass   2  State field=8 (in combat)
 pass   2  Send seq 1845 cast 0     <- aggro cue (xSignalRally), once
 pass   2  Send seq 346  cast 1     <- 733 launch
          Launch 733 at 2.0 m (first Launch row of the engagement)
 pass  21..192  Send seq 346 casts 2..11, one per 19 passes (1.9 s)
leash: NPC moved 60 m from spawn
 pass 202  State field=0 (out of combat), twice
engage 2 (passes 203..302, player 2 m from NPC)
 pass 250  State field=8
 pass 250  Send seq 1845 cast 0     <- aggro cue again, once
 pass 250  Send seq 346  cast 12    <- 733 launch
          Launch 733 at 2.0 m
 pass 269, 288  Send seq 346 casts 13, 14
```

Totals: per engagement one 1845 and one 346 per 733 launch. Engage 1 (20 s) holds 11 launches (casts 1..11). Engage 2 is 100 passes (203..302), but the NPC re-entered combat only at pass 250, so its 53 engaged passes hold 3 launches (casts 12..14, passes 250, 269, 288). Why combat resumed at pass 250 and not at pass 203 was not investigated (UNRESOLVED). No other sequence id was sent in this idle-player run. Sequence 1845 is never carried by a cast InstanceId (always 0) and, on the first pass of each engagement, is sent before the first 733 launch of that pass (row order); it is never sent after a later launch.

## 4. Class decision

| Class (addendum 4.4) | Server sends support it? | Evidence | Label |
|---|---|---|---|
| One-time aggro cue | Yes. Exactly one 1845 per entry into combat, on the same pass as the first swing | rows above | CURRENT CIMMERIA IMPLEMENTATION; TEST ONLY / NOT TESTED LIVE |
| Repeated aggro cue | Not inside one engagement: 1845 is sent once in 200 passes. It repeats once per re-engagement (after a leash, a stance clear and re-entry) | rows above | CURRENT CIMMERIA IMPLEMENTATION; TEST ONLY / NOT TESTED LIVE |
| Incorrectly bound attack | Not on the server: the 733 launches send 346 (event set 300, melee source), never 1845 or 792 | rows above | CURRENT CIMMERIA IMPLEMENTATION; TEST ONLY / NOT TESTED LIVE |
| Unrelated animation replacing the attack | Not by a server send: no sequence other than 346 and 1845 is sent | rows above | CURRENT CIMMERIA IMPLEMENTATION; TEST ONLY / NOT TESTED LIVE |

The server evidence supports the one-time cue as a possible source of one rally gesture at the start of each fight, and is silent on the swing itself: sequence 346 names no clip, so what the client plays for it on the Bull Jaffa body (a Hand2Hand `sMAttack`, the human Hand2Hand Kismet, a clip from the wrong AnimSet, or the `Generic` fallback holding `xSignalRally`) is UNRESOLVED and needs the client. The report says "when attacking", which a once-per-fight cue does not explain by itself if the gesture repeats on every swing. That distinction is the one a client check can settle. A candidate cause is not the cause.

Open questions:
1. Does the client map 346 on the Jaffa body to a Hand2Hand `sMAttack` or to something else? (client check, wave A client check section 4.13)
2. Does the player see the gesture only at the start of a fight, or on every swing? (player re-test; this answers class one against class four)
3. Other set-390 Jaffa share the same rows, so the finding applies to the unarmed Jaffa family, not only 82 (NOT TESTED).

## Hand-off

| Finding id | Observation (quoted, section row id) | Candidate cause | Label | Evidence (file:line, commit, test row) | Fix route: seed / server code / client patch / owner decision / none | Proposed packet |
|---|---|---|---|---|---|---|
| U14-F1 | "raises its right hand in a gesture resembling a rally or gathering signal when attacking" (4.4) | The once-per-engagement aggro cue 1845 `xSignalRally` on entering combat | UNRESOLVED (candidate; server send TEST ONLY / NOT TESTED LIVE) | `npc_aggro_presentation.sql:46`; test row `NM-U14 Send seq 1845 cast 0` at passes 2 and 250 | owner decision (whether unarmed Jaffa keep the rally cue; D-NM57, D-NM64 already seeded it) | none until U14-F3 is answered |
| U14-F2 | same | A 733 swing bound to 1845 | CURRENT CIMMERIA IMPLEMENTATION; TEST ONLY / NOT TESTED LIVE (ruled out for server sends only) | test rows pass 2, 21, 40 ... seq 346 | none | none |
| U14-F3 | same | Client plays the wrong clip for 346 on the Jaffa body (no named clip, no Jaffa-body unarmed Kismet) | UNRESOLVED | `sequences_nvp.sql` has no rows for 346; `jaffa-family.md:56` | client patch or client check (stance routing and AnimSet), no existing K packet named | wave A client check (4.13) |
| U14-F4 | same | Gesture repeats each swing | UNRESOLVED | server sends 346 only per swing; cannot see client playback | owner decision / player re-test | none |