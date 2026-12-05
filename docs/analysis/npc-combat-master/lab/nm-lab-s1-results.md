# NM lab session 1 results: 79e-2, K04 (patch 020) and A12b (patch 019)

**Status:** session record, not a sign-off. Patch 019 is client-only and reached `pass-with-gaps`. Patch 020 is `unresolved`, and its NM-K10 gate is not met. Neither patch is signed by this document.

## C12 header

- **Server:** S-MAIN, origin/main `6fb4f5db0`, run on a local lab host (no address recorded here). The V00 server (S-V0) is in `nm-v00-results.md`, not here.
- **Client build:** not recorded in the session inputs.
- **Patch state by row group:**
  - 79e-2, R2a and R2b (D13 beam), D14 read: stock client, no campaign patch.
  - K04 rows (R5a, R5b, R5c): patch 020 alone. Zip sha256 `B144E04F9FC3180E6446B0AA6D09D3C8452E0C6E1B419C3BAB9593F4AE9905AB`.
  - A12b rows: patch 019. Zip 1,279 bytes, sha256 `BF4D16AF…A01E59` (abbreviated, as recorded in the A12b plan F-c).
- **Patch order:** stock, then 020 alone, then 020 plus 019. Each swap was done with every client stopped.
- **Evidence classes:** S = server log row (`server.log`, `wire_sent`, `onEffectResults`, `npc.creature` events); D = driver claim with no server row; F = frame (screenshot read against its timeline window); weak = few frames or a still that cannot show the motion.
- **Status labels:** Pass; Pass (server half); Pass with gap; Unresolved; Fail (literal); Partial; Not tested.
- **TEST ONLY:** none. Every graded row was run live.

## Verdict lines (read by NM-K10)

```
lab-load 019-nm-beacon-beam-end pass-with-gaps
lab-load 020-nm-titan-heart unresolved
```

## Tested vs not tested

| Item | Tested | Not tested |
|---|---|---|
| 79e-2 server halves (L1, L3 to L9) | Yes, against `server.log` | Client rendering of each phase |
| 79e-2 L2 | Server sends seen (R3a) | Client frames, so L2 is unresolved |
| 79e-2 L7, second witness (p2) | Server: p2 in witness list for sends while in range | Client frames for p2 |
| D13 beam (R2b) | Server: 115 of 115 3501 casts logged 3125; no 3031 | Client shows 3125; beam in any frame |
| K04 L1 to L8 (patch 020) | Server: Straegis-VFX has 0 load errors; D stop on death; no `wire_sent` after kill | Client glow, ground effect, sparks, corpse, Fighter sparkle (all frames) |
| A12b L1 to L7 (patch 019) | Server kill and respawn rows, no package error or crash | L5 and L7 frame coverage is partial |
| Stock L0 comparison | No | Not run |

## Owner questions

- **(a) L3 resend gap.** Observed gaps between phase-D resends reached 7.91 s (R4; R3a max 7.17 s). The effect life is 8 s. Choose one: relax the spec gap bound to under 8 s, or change `RESEND_PERIOD` from 5 s to 4 s. Resolved 2026-12-05 (D-NM51): RESEND_PERIOD is 4 s, provisional (NM-D36); lab check NM-V12.
- **(b) Should phase-D effects stop when the leash starts?** Today they run until death or reset. The leash-reset rows (R3c) show the stop at `cause=leash_reset`, after the walk home began at 13:58:49.343. Owner to decide whether the stop should be at leash start. Resolved 2026-12-05 (D-NM52): the effects now last through the walk home and stop at the leash arrival, death or despawn (NM-D37); lab check NM-V12.
- **(c) L1 first 3035/3036 delay.** Observed 2.205 s, 0.85 s and 0.87 s after the 3034 send. The spec window is 1.5 to 7 s. The 0.85 and 0.87 s cases are below the window. Owner to confirm the window or accept the observed values.
- **(d) L6 wording.** The spec says the respawned Titan has a new id. The log shows the same id, 100434, re-created in place (`npc_respawn_recreate`, `recreated=1`). Owner to fix the spec text. Resolved 2026-12-05 (D-NM54): the same id re-created in place is the correct behaviour; NM-D38 pins that it carries no encounter state.

## Recommendation to the owner

- **Patch 019:** `pass-with-gaps`. The D-NM29 report is owed before signing, and it should state the L5 and L7 gaps. Owner to answer (a) to (d) first.
- **Patch 020:** `unresolved`. The NM-K10 gate needs L1, L2, L3 and L6 to pass, and they do not. Do not sign. The Beacon column fills every frame, so the next run should use a fresh client and a clean beam check first.
- The PR #2201 body must say "unsigned, lab-load done or failed" (K04 cut rule).

## Rows: 79e-2 (stock client, phase D)

| Row | Server half | Client half | Status |
|---|---|---|---|
| L1 | Pass. 3034 `phase_transition` at 13:51:36 (R3a row 1); first 3035/3036 at +2.205 s. | Frames not graded | Server pass; client unresolved |
| L2 | Sequences sent with the Titan as source and target (R3a) | Placement at origin not graded | Unresolved |
| L3 | Pass with gap (a). 31 gaps in R3a, 5 over 7 s, max 7.173 s. R4 max 7.91 s. All under the 8 s life. | No pop, no doubled stack: frames not graded | Pass with gap (a); client unresolved |
| L4 | Pass (R3b, from the session record) | Frames not graded | Server pass; client unresolved |
| L5 | Pass. `titan_phase_effects_stopped cause=death` at 14:09:27.780 (R3c); no 3034/3035/3036 after the kill; stance D to S. | +9 s and +12 s frames not graded | Server pass; client unresolved |
| L6 | Pass. Respawn `npc_respawn_recreate` for 100434 at 14:09:58.721; no phase rows after. | Frames not graded | Server pass; client unresolved |
| L7 | Pass (server). p2 (witness 2) gets sends with `witness_count=2` while in range. Arrival delays 2.71 s and 3.03 s, bound 7 s (R4). | p2 frames not graded | Server pass; client unresolved |
| L8 | Pass. 3035 (HeartD) and 3036 (IdleD) in every pair (R3a). | `ability.shown` for both is a client row; not in server logs | Server pass; client unresolved |
| L9 | Pass (server half, R3b, from the session record) | Frames not graded | Server pass; client unresolved |

## Rows: stock D13 beam and fighter baseline (R2a, R2b)

| Row | Evidence | Status |
|---|---|---|
| Each 3501 cast logs `wire_sent` onSequence 3125 | S: 115 of 115 casts, `failed_count=0`, `witness_count=1` | Pass |
| No 3501 cast sends 3031 | S: zero 3031 rows | Pass |
| 3125 reaches the client | S (weak): `delivery="queued_to_base"`; no `client_sent` row for any onSequence | Unresolved |
| Client shows 3125 | D: client Logs are 0 bytes; needs the driver's `ability.recv` and `ability.shown` | Unresolved |
| Beam visible in a post-3125 frame | F: no frame graded | Unresolved |
| Fighter corpse baseline (for K04 L7) | R5c stock frames at +2.43 s and +8.39 s: Beacon-type column on the player, no Fighter corpse sparkle | Baseline recorded; no sparkle on stock |

## Rows: K04 patch 020 (R5a, R5b, R5c)

| Row | Evidence | Status |
|---|---|---|
| L1 glow at the chest | F: glow present 0.7 to 2.4 s after each cast, same as stock at those delays | Unresolved (fail-leaning) |
| L2 ground-level effect, not about 6 m up | F: ground effects exist, same streak as stock | Unresolved |
| L3 sparks around the heart | F: sparks only within about 2 s of a cast, same as stock | Unresolved |
| L4 Heart, Base and Idle visible in combat and with D | S: D ran 14:27:48.5 to 14:28:23.5 with 3034, 3035, 3036 sent. F: one D frame at +3.35 s; no separation of the three effects | Unresolved (fail-leaning) |
| L5 corpse keeps glow to despawn; nothing after | S: stop on death proven (`cause=death`, no sends after). F: corpse frames show no glow | Unresolved (server pass) |
| L6 no error, crash or hitch over 2 s | S: 0 matches for `Failed to load`, `Straegis-VFX` and `MOB_StraegisTitan` in the log. `lab_crash_report` and the detector read were not in the sources. | Unresolved |
| L7 Fighter corpse sparkle matches R2a | F: no sparkle on stock (R2a). The R5 frames are post-respawn and do not grade L7. | Unresolved (no sparkle on stock) |
| L8 all three present | F: no frame separates heart, base and idle from the beam burst | Unresolved (cannot grade) |

**Gate status (NM-K10):** L1, L2, L3 and L6 must pass. None is confirmed. Gate not met. The Beacon column fills every frame in the 020 runs, so L1 to L3 cannot be read on those frames.

## Rows: A12b patch 019 (beam and end of the beacon beam)

| Row | Evidence | Status |
|---|---|---|
| L1 package loads, no crash | No package error in `server.log`; `lab_crash_report` clean | Pass |
| L2 beam visible before the kill | Frame of the beam before the kill | Pass |
| L3 beam ends at the kill | Kill 14:46:16Z; last 2834 at 14:46:13.89Z; frames at about 8.7 s and 14.6 s show no beam or circles | Pass |
| L4 no beam about 9 s after death | Frame about 9 s after death: none | Pass |
| L5 no beam on the walk, then respawn | No 2834 after 14:54:12.565Z. No beam in the BX frames. No frame during the walk, so t of about 6 and 10 s is only loosely covered. | Partial |
| L6 respawn at tent, no beam | Respawn at the tent; no beam | Pass |
| L7 second player (p2) sees no beam after kill | p2 baseline frame shows the beam. Frame about 4.5 s after the kill shows none. 6 s and 10 s not covered. No 2834 targeted at p2 was checked separately. | Partial pass |

**Patch 019 verdict:** `pass-with-gaps`. The gaps are L5 (walk not framed) and L7 (6 s and 10 s not covered).

## Lab gotchas learned

- Use god mode (`gmSetGodMode`), not `/gmsethealth`.
- Near the Beacon, with god mode off, the player dies after about 4 to 5 minutes. Keep god mode on for long holds.
- Kill with `/gmkilltarget <id>`; set the target with `/gmsettarget <id>`.
- Movement: use the dot command `.gotolocation`.
- `wire_sent` rows: grep `combat.log` as well as `server.log`.
- Go via E0 before T12.
- W20 is a void: do not use it as a stand point or witness point.
- Alternate witness point: (210, -9.95, -800), then `client_move_to` x 226.
- The client events reader misses events. Read client rows through `lab_timeline`.
- Clear the chat box before reading client text.
- Swap scripts need every client stopped first.
