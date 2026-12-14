# NM-V17 S2 raw record (2026-12-14)

> **Type:** Raw lab evidence · **Audience:** NM-J40 writer, the S2 rerun planner · **Updated:** 2026-12-14
> **Status:** Raw, ungraded, interim. The session was stopped by an owner lab hold. Server rows come from the server log; driver claims are labelled. Nothing here is a PASS.

## C19 header

| Field | Value |
|---|---|
| Server | worktree `nm-s2`, branch `s2-run` at `6906ffd06` (NM-J39 stops); release binary SHA-256 `100A457881116424CA73DAD5D401DC858755229C1C2AB026EB9C294F7CF8EABB` |
| DB | `sgw_nm_s2` |
| Switches | `CIMMERIA_HYBRID_WALK_FIRE` unset (walk-fire off); `CIMMERIA_ENGAGE_MUSIC` unset; `DEVELOPER_MODE=1` |
| Client | stock `SGW.exe`, 31228448 bytes, SHA-256 `109F3077...25783` |
| Character | Celltest (lab test character) |
| Entity | template 34 Jaffa, entity 100448; melee reach 3.23 m |
| Packet tap | unavailable: the lab-server MCP was down (connection refused), so every row below comes from the server log or the client state reads |

## Harness findings (not NPC results)

- Chat Enter is posted-only. Verify that the chat box emptied after each command.
- `/gmkilltarget` needs a selected target and ignores a typed entity id (the client sent -1).
- The camera must be re-aimed after every teleport, or the frames miss the NPC.
- After a teleport the NPC may not be at its spawn if it has taken cover, so a stop's real distance can differ from the planned one.

## A1 pull at 15.6 m

- Server: 15 casts, all ability 584 `ranged_engage`, about 3.05 s apart; 15 effect_hit (effect 646); onSequence 3154 x15, 346 x0.
- Leashed after the teleport to 75 m; 1 `stuck` WARN; no ERROR.
- Client posture (driver state read): out of combat cs2 md2 ws3; after the pull cs1 md2 ws3.
- Method 22 (onMeleeRangeUpdate): not found in the log, because the message is not logged and the packet tap was unavailable. NOT CONFIRMED.

## A2 stands at 3.12 m and 3.5 m

- 3.12 m stand: 37 casts, all 710 `melee_engage`, about 2.07 s apart; logged distance 2.912 m (max_range 3.23); 37 effect_hit (736); onSequence 346 x37, 3154 x0. Client posture cs1 md1 ws3, read twice. The logged 2.912 m is under the client's 3.0 m melee line, so this stand did not enter the 3.0-3.23 m band.
- 3.5 m stand: the Jaffa went to cover and fired 12 ranged 584 shots from 21.3 m. The 3.5 m ranged line was not isolated.
- No 584 at a logged distance of 3.23 m or less anywhere in A1 to A4.

## A3 stand at 2 m

- Client posture cs1 md1 ws3, read twice.
- Frames show the Jaffa holding the staff diagonally in both hands (driver frames, not graded).

## A4 teleports 15 / 2 / 3.5 / 2 / 15 m

- The Jaffa stayed in cover for the whole window: 37 casts, all 584 `ranged_engage`.
- Logged distances 16.08, 5.04 to 5.06, 4.36, 5.06 and 16.08 m. The Jaffa stood at its cover slot, not at spawn, so the "close" stops were really 4.4 to 5.1 m.
- No 710, no melee. Client posture cs1 md2 ws3 at all five stops. No 584 at 3.23 m or less.
- Leashed once after the 75 m reset; 1 `stuck` WARN; `pre_turn_hold` 7; `walk_fire` 0.
- The weapon switch on crossing the melee line was not exercised. Frames mostly missed the Jaffa (camera not re-aimed).

## A7 death and respawn

- Attempt 1: `/gmkilltarget 100448` sent -1; server WARN "gmKillTarget: no selected target".
- Attempt 2: Tab selected 100448 (server `setTargetID 100448` confirmed), but the `/gmkilltarget` message never reached the server (Enter dropped; `client_world_click` select timed out twice).
- Attempt 3 (A7c): stopped by the owner's lab hold at or before Enter. Outcome unknown. Check the server log before trusting the NPC state.

## Not run

A5 (L11 leash, god mode off); A6 (L07, L08); B1 to B10 (1381, L09 turn ring); C1 (1382, L15); D1 (1383); the 1380 rerun (needs a server restart); method 22 tap confirmation; walk-fire; S3.
