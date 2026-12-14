# NM-V17 S1 raw record (2026-12-14)

> **Type:** Raw lab evidence · **Audience:** NM-J35 writer · **Updated:** 2026-12-14
> **Status:** Raw, ungraded. Server rows come from the server log read by a read-only agent; driver and owner claims are labelled. Nothing here is a PASS.

## C19 header

| Field | Value |
|---|---|
| Server | Built from main with J31-J33 (branch head 702d1ef8f); release binary SHA-256 `995238DEC248F2C758E497A3D2FA1B0848BF52F35EA427D769A146443B371ADB`; the startup log does not print the commit, so the binary hash is the only identity proof |
| DB | `sgw_nm_j34` reloaded from seeds; six-row template check passed (1380, 1381, 1382, 1383, 34, 82) |
| Switches | `CIMMERIA_HYBRID_WALK_FIRE` unset; `CIMMERIA_ENGAGE_MUSIC` unset; `DEVELOPER_MODE=1`; DEBUG for the five lab targets. No `walk_fire_mode` row appeared (no hybrid decided) |
| Client | stock; `SGW.exe` 31228448 bytes, SHA-256 `109F3077...25783`; audio manifest hash matched at prep |
| Host fix | Legacy PhysX 2.6.3 core installed (NVIDIA 9.13.0604 legacy package) before the client would start; see Harness findings |
| UTC window | 18:41 to 19:09; clean server start 18:41:14 |
| Entities | 100432 template 1380 (spawn 14303), 100433 template 1381 (14304, despawned), 100434 template 1382 (14305), 100450 template 82 |

## Harness findings (not NPC results)

- The first client start failed: "Failed to initialize physics sub system" (`NxCreatePhysicsSDK` returned NULL). The machine had PhysX 9.26 but no v2.6.3 core. Fixed with the legacy package (owner approved).
- `client_move_to` failed ("pawn did not turn in 10 ticks"): the chat input kept keyboard focus after each typed command (owner finding). Walk steps need chat focus released first. The owner's own W key presses also went into chat.
- A driver's `.gotolocation` Enter is "posted only"; once the server never received it. Always read the position back.
- Driver event reads returned a stale backlog until the cursor was armed.
- `/gmsetgodmode 1` works (no target; restores health after each hit; the log has no absorbed-hit rows).
- A teleport to 15 m is a pull: the Guard and its partner auto-aggroed (the partner also from 28 m away, assist). `.despawn` needs a target selected from outside aggro range; probe 3's first try was rejected ("a target is required") because the player was dead.

## Server rows

### L04 male ranged at 15 m (entity 100432), 18:56:51 to 18:58:19

- 28 casts of ability 584, cast ids 17 to 44, about 3.04 s apart; aggro by proximity at 15.0 m, distance constant 15.0008.
- Every cast: one `ai_cast_link` (`ranged_engage`), cast phases warmup, source_sequence, ability_end, stat_update; exactly one onSequence 3154; one effect_hit (effect 646). Results: code 1 x11, 2 x3, 3 x6, 4 x1, 5 x7.
- No melee ability rows; no duplicate flash rows; no WARN or ERROR.
- Client receipt: one driver query saw sequence 3154 (cast 21) and a Staff Auto Attack hit; no per-shot client count exists. Presentation: 10 screenshots saved, not reviewed.

### L02 and L05 male melee and transitions (19:00:12 to 19:02:50)

- 58 casts: 27 of 584 and 31 of 710. All 31 melee swings have exactly one onSequence 346.
- Intent flips ranged_engage to melee_engage at about 1.3 m (19:00:30.76) and back at 13.5 m (19:00:42.8); later flips at 1.8 to 2.5 m (melee) and 3.1 to 3.2 m (ranged).
- **584 casts under 4.5 m: 7** (3.24, 4.31, 4.31, 3.11, 3.21, 4.20, 4.20 m); 0 under 3 m. Reach value to judge this against is NOT checked here (NM-J36 input).
- No sSRtoSM or sSMtoSR transition sequence was sent on any switch (the only other source sequence was the aggro cue 1845). Whether the client plays the transitions itself is NOT TESTED.
- Turning: "facing" decisions stepped about 11 degrees per tick; no `pre_turn_hold` rows.
- Phase C (walk out and the 12 s stand) was not done (move tool failed); the return to ranged was seen only in the log.

### Female 1382 (entity 100434), 19:04:58 to 19:08:37

- Aggro by proximity at 15.16 m; aggro cue 792 / sequence 1845 about 2.2 s later; `enter_combat`.
- 89 casts: 31 of 584 (ranged_engage, 15.16 m) and 58 of 710 (melee_engage, 2.0 to 2.5 m). Every 584 has one 3154; every 710 has one 346.
- 584 casts under 4.5 m: 0 (closest 4.76 m, a logged-decision distance that may lag).
- No WARN or ERROR. The player did not die during this fight.
- The driver did not report (50-turn limit). Its screenshots at 15 m, 2 m and 4 m exist but are not reviewed.

### Not run in S1

L03 (weapon open and close; not observable), L07 hit reactions, L08 damage sync (health/client compare), L10 Guard death and respawn, L11 leash and reset (the male Guard leashed to idle once when the player died), L06 sounds (driver cannot hear), the transition frames on the way out (L02 second half), `.despawn` outlasting the 20 s respawn.

## Owner-observed (spoken during the run; not driver- or log-graded)

- Staff fire sound heard; some music heard (engage music default on); a sound when a crit lands; a death sound on every player death, on top of the heartbeat while down (player deaths only; no Jaffa died).
- Walking in range, the Guard "starts beating me with his staff weapon". Three owner screenshots show the Guard with the staff low (ranged), raised upright (melee start) and across the body (in close).
- The owner heard no voices.
