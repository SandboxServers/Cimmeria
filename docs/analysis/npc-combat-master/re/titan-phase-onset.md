# Titan damaged-phase onset timing (NM-D39)

> **Not tested in the game.** Every reading here is static: server code, seeds, repo docs, and one headless Ghidra decompile of `SGW.exe` (read-only project). No client was launched, patched or attached. No x64dbg, no lab. Cooked packages were not re-read: the asset values are quoted from earlier packets that read copies.
> **Packet:** NM-D39 (`L/work-packets-add5a.md`). **Question:** lab session 1 measured 0.85 to 2.205 s between the 3034 transition send and the first 3035/3036 (HeartD, IdleD) send (`L/lab/nm-lab-s1-results.md`, owner question (c) and row L1). Explain it, and propose an acceptance window or mark it UNRESOLVED.
> **Labels (C2):** ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED. `L` = `docs/analysis/npc-combat-master`.

## 1. Sources and searches

| Source | Read for |
|---|---|
| `crates/cell-combat/src/cell/service/npc_ai/titan/phase.rs` 56-98 | When 3034 and the first D pair are sent |
| `crates/cell-combat/src/cell/service/npc_ai/titan/phase_effects.rs` | `due`, `RESEND_PERIOD` 5 s, `LIFESPAN` 8 s, the 26-byte args |
| `crates/cell-combat/src/cell/service/npc_ai/fight.rs` 71-76, 503, 549 | `tick_phase` runs on every fight pass; launch-failure retry 500 ms |
| `crates/cell-combat/src/cell/service/npc_ai/dispatch.rs` 103, 340, 399 | The natural pass and the 100 ms retry sweep |
| `crates/cell-combat/src/cell/service/npc_ai/cast_schedule.rs` 20; `facing_gate.rs` 26 | Retry wake times: 500 ms cast floor, 100 ms aim retry |
| `crates/cell/src/cell/service/message_loop.rs` 250-263 | Natural pass every 20 AoI ticks (2 s); retry sweep every AoI tick (100 ms) |
| `db/resources/Events/Seed/straegis_titan_events.sql` | 3034 (event 1001, `Str-TitanTransition`, `DTransition` one-shot); 3035/3036 (event 2000, `Str-TitanHeartD`/`Str-TitanIdleD`, `pfx1LifeSpan` 8.0) |
| [nm-lab-s1-results.md](../lab/nm-lab-s1-results.md) | The measured delays (c), L1, and the re-send gaps (a) |
| [titan-asset-reverify.md](titan-asset-reverify.md) § 2-3 | `DTransition` 2.700 s; `Str-TitanTransition` a 1.0 s one-shot; HeartD and IdleD cycle lengths |
| [titan-phase-effects.md](titan-phase-effects.md) § 2.2, § 4, § 7 | Loop end by lifespan only; a re-sent 2000 spawns a fresh emitter |
| [client-sequence-lifecycle.md](client-sequence-lifecycle.md) Q1, Q5 | One-shot priority; the per-Source instance map |
| [straegis-titan-assets.md](../../../reverse-engineering/findings/straegis-titan-assets.md); [straegis-titan-animation-path.md](../../../reverse-engineering/findings/straegis-titan-animation-path.md) | `DTransition` is not in the Titan's AnimTree |
| `SGW.exe`, headless Ghidra (`tools/re/ghidra-headless/Probe.java`) | `FUN_006a02c0`, `FUN_00d02a80`, `FUN_00d02d80`, `FUN_00d01820`, `FUN_00d067e0` (§ 4.4) |

**Searches (C15).**

| Tree | Terms | C15 status |
|---|---|---|
| this worktree, `crates/` | `tick_phase`, `npc_ai_fight`, `npc_ai_retry_sweep`, `is_multiple_of`, `NPC_CAST_FLOOR`, `AIM_RETRY_DELAY`, `AI_LAUNCH_FAILURE_RETRY_DELAY` | searched for this question |
| this worktree, `docs/` | `Str-TitanTransition`, `DTransition`, `006a02c0`, `00d02d80`, `00d02a80` | searched for this question |
| this worktree, `.claude/agent-memory/` | Titan, sequence lifecycle | searched for this question |
| `SGW.exe` (QA `Working\binaries`, Ghidra project `SGW`, read-only) | decompile of the five functions above | searched for this question (headless; the Ghidra MCP had no running instance) |
| `Q\Packages\Character\Straegis-VFX.upk`, `MOB_StraegisTitan.upk` | not re-read; values quoted from NM-D34-79c and the reverify | not searched (earlier packets' reads cited) |
| this worktree, `docs/analysis/npc-combat-master` | 1.5 to 7, window origin | searched for this question; origin not found |

`Q` = `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC`.

## 2. Server range (D39-1)

**What the code does.** CURRENT CIMMERIA IMPLEMENTATION, read from code, not run.

1. `tick_phase` runs once per `npc_ai_fight` pass (`fight.rs` 76).
2. On the pass where health is at or below half, it sets phase `D`, inserts `TitanPhaseFx { sent_at: None }`, and sends 3034 (`phase.rs` 75-98). It does not send the D pair on that pass.
3. On the next pass, phase is `D` and `due(None, now)` is true, so the pair is sent with reason `phase_effects` (`phase.rs` 56-73).

So the 3034-to-first-D delay is exactly the gap between two consecutive fight passes for that NPC. It is not "one 2 s tick", which is what the comment at `phase.rs` 57-58 assumes.

**When a fight pass runs.**

| Trigger | Where | Next pass after |
|---|---|---|
| Natural pass | `message_loop.rs` 250-251: every 20th 100 ms AoI tick | up to 2.0 s |
| Retry sweep, cast fired | `cast_schedule.rs`: `ai_retry_at` = earliest cooldown expiry, floor `now + 500 ms` (`NPC_CAST_FLOOR`) | 0.5 s or more, rounded up to the next 100 ms tick |
| Retry sweep, aim retry | `facing_gate.rs` 26 `AIM_RETRY_DELAY` | 0.1 s |
| Retry sweep, launch failure | `fight.rs` 549 | 0.5 s |

The sweep (`dispatch.rs` 340, called every AoI tick at `message_loop.rs` 263) runs the fight pass for any Fighting NPC whose `ai_retry_at` is due (`dispatch.rs` 399). Whichever trigger comes first wins.

**Derived range.** The first D send lands 0.1 s to 2.0 s after 3034, quantised to the 100 ms AoI tick, plus loop lateness. The re-send gaps of the same session give the lateness: with a 5 s period, gaps reached 7.17 s (R3a) and 7.91 s (R4), so a single pass gap of at least about 2.9 s was seen in the lab (NM-A25 tick stalls). Practical range: **0.1 to about 3.0 s.** Label: CURRENT CIMMERIA IMPLEMENTATION (the code); the 3.0 s upper bound is STRONGLY INFERRED from the lab re-send gaps; the true maximum is not known, so 3.0 s is a floor for the upper bound, not a ceiling.

**Lab comparison.**

| Lab value | Reading | Inside the derived range |
|---|---|---|
| 0.85 s, 0.87 s | A retry-sweep wake: a cast fired on the 3034 pass and the next cast was scheduled at a cooldown expiry about 0.8 s later (the 500 ms floor alone would give 0.5 to 0.6 s) | yes |
| 2.205 s | The natural 2 s pass, about 0.2 s late; no retry wake was pending | yes |

So all three values match the code; none is a fault. The spec window of 1.5 to 7 s (owner question (c)) does not describe this code: the repo does not record where its 1.5 s lower bound comes from (only `L/lab/nm-lab-s1-results.md` line 41 states it); the code can send the first D pair as early as 0.1 s after 3034, below that bound, because a fighting NPC runs a pass on the 100 ms sweep as well as the 2 s pass. STRONGLY INFERRED (the exact wake that caused 0.85 s is not in the lab rows; the server log would show a cast at the 3034 pass).

**Also unmeasured.** 3034 itself is sent on a pass, not at the instant the damage crosses half health. The crossing-to-3034 delay has the same 0.1 to about 3 s range. The lab rows do not time it, and nothing in the client depends on it.

## 3. Client side: the 3034 transition

### 3.1 `DTransition` clip length (D39-2)

**2.700 s, 81 frames**, export 17 (0-based) in `MOB_StraegisTitan.upk` (4,283,273 bytes, first 8 bytes of SHA-256 `C453D28597A9B202`). Luna VFX-013's 2.7 s is confirmed. Label: ORIGINAL CLIENT VERIFIED (asset read, `titan-asset-reverify.md` § 2, `straegis-titan-assets.md` line 66, `mechanical-unfold.md` line 69). C15: searched for this question in those packets; not re-read here.

**Does it play on the stock client?** Probably not. `DTransition` is not reachable from the Titan's AnimTree (`titan-restoration.md` row 9, a client-patch item; `straegis-titan-animation-path.md` line 142), and the Titan has no slot node or `SequenceListPlayer` for a Kismet one-shot to drive. The 3034 NVPs `sAnimOneShot` and `cAnimOneShot` = `DTransition` with `useAnims=1` therefore have no play path. Label: STRONGLY INFERRED (static; never observed). C15: searched for this question (docs and agent memory).

### 3.2 `Str-TitanTransition` duration

A one-shot of about **1.0 s**: 11 emitters, every one `EmitterLoops` 1, durations 0.2-0.8 s or the 1.0 s default, delays up to 0.4 s (`titan-asset-reverify.md` § 3, row #35185). Label: ORIGINAL CLIENT VERIFIED (asset values). This corrects [straegis-titan-vfx-and-tasker.md](../../../reverse-engineering/findings/straegis-titan-vfx-and-tasker.md) § 2, which still lists the values as UNRESOLVED. C15: searched for this question (docs); the package was not re-read here.

So on the stock client the visible transition is a particle burst of about 1.0 s (up to about 1.4 s if a 1.0 s emitter carries the 0.4 s delay). STRONGLY INFERRED.

## 4. Client side: the D effects

### 4.1 HeartD and IdleD warm-up

Both loop forever (`EmitterLoops` 0). HeartD cycles in 3.0 s; IdleD in 4.0 s (`titan-asset-reverify.md` § 3). Several emitters start late: HeartD orbit chunks at 0.3 and 0.5 s, `ash` at 0.8 s; IdleD `smoketrail`, `flame00` and `electricalBuild` at 0.3 s (`titan-phase-effects.md` § 3). So each D system reaches its full look about 0.8 s after spawn. Label: ORIGINAL CLIENT VERIFIED (asset values); "full look at 0.8 s" is STRONGLY INFERRED.

### 4.2 Overlap at the transition

With the current code, HeartD and IdleD can start 0.1 s after 3034. Their late emitters then fill in from 0.3 to 0.8 s, while the transition burst still runs until about 1.0 s. If the first D send falls under 1.0 s (the 0.85 and 0.87 s cases), the damaged loops build up underneath the transition burst instead of after it. Label: STRONGLY INFERRED (timings from assets; no frame graded, lab L1 client half "frames not graded").

### 4.3 Stack or replace (D39-2, NM-D36 risk)

The question is what happens when a second `onSequence` with the same id reaches the same entity while the first one's loop still runs. Two layers matter: the sequence instance, and the emitter actor it spawned.

| Claim | Label | C15 |
|---|---|---|
| The client keeps one sequence instance per Source pawn in the map at `SequenceManager+0x30`. A new request for the same Source replaces the stored instance pointer and drops one reference on the old one (`LAB_00d06b40` in `FUN_00d067e0`: old `+0x20` count minus 1, new pointer stored, new count plus 1). There is no queue. | ORIGINAL CLIENT VERIFIED (decompile, NM-A26a Q5, re-read this packet) | searched for this question |
| When the stored name matches, the register path calls `FUN_006a02c0` on the existing entry first. That function is a read-only predicate: it returns 1 only if bit 0 of the byte at `+0x104` is set on the object and on each parent along `+0x44`. It stops nothing. | ORIGINAL CLIENT VERIFIED (decompile, this packet) | searched for this question; the decompile text is not stored in the repo |
| The instances are `ActionSequenceRef` (`FUN_00d02a80`) or `WorldSequenceRef` (`FUN_00d02d80`, which calls the former and swaps the vtable). The constructor fills four containers and registers a callback (`FUN_00d09560`); the destructor and the reference release were not decompiled. | ORIGINAL CLIENT VERIFIED (constructor); release UNRESOLVED | searched for this question |
| The emitter that `KIS-SA_Effect_Target` spawns for `pfx1` is its own actor with its own `LifeSpan` countdown (`AActor__vfunc_104 0x005e39e0`). A re-sent 2000 spawns a fresh emitter; the end branch does not destroy the old one. | STRONGLY INFERRED (`titan-phase-effects.md` § 2.2, § 4) | searched by NM-D34-79e-1 |
| Therefore a repeat send **stacks** emitters: the map entry is replaced, but the earlier emitter keeps drawing until its 8 s lifespan ends. With a 5 s period the two copies overlap for about 3 s per cycle; with NM-D36's 4 s period, for about 4 s. | STRONGLY INFERRED | n/a (inference) |
| Whether instance vfunc +4 (called before the map insert) or the old instance's release (count reaches zero) tears down emitters it spawned. | UNRESOLVED: needs the `ActionSequenceRef` destructor (vtable at `ActionSequenceRef::vftable`) and the release path decompiled, or the lab seam row L3 graded on frames | not searched (next step) |

**A consequence the packet did not ask about.** 3035 and 3036 both name the Titan as Source, and they are sent in the same pass, so 3036 replaces 3035's instance at once; 3035 in turn replaces the 3034 instance. If replacing an instance killed its emitters, HeartD and the transition burst would never be seen. The static reading says they survive (the row above), but no frame has been graded. This is the same unknown as the last row.

**NM-D36 overlap risk.** The risk is a doubled HeartD/IdleD for 3-4 s of each re-send cycle (brighter core, two out-of-phase cycles), not a lost effect. It cannot be judged without frames. Label: STRONGLY INFERRED; whether it is visible: UNRESOLVED.

## 5. Proposal (D39-3, proposal only, no code change)

### 5.1 Should the first D send wait for the clip end?

**Not on the stock client.** `DTransition` probably never plays there (§ 3.1), so waiting 2.7 s would delay the damaged look for a clip nobody sees. What the stock client does show is the 1.0 s transition burst (§ 3.2). The useful gate is "after the burst", not "after the clip".

**Yes, once a client patch makes `DTransition` play** (the AnimTree row in `titan-restoration.md` row 9, owner D-NY18 / NM-K04). Then the 2.7 s clip is the transition the player watches, and the damaged loops should start as it ends.

### 5.2 Proposed gate and window

The proposed change for a later packet: store the 3034 send time in `TitanPhaseFx` and send the first D pair on the first pass at least **G** after it, instead of on the next pass.

| Client | G | Reason | Acceptance window (3034 to first D) |
|---|---|---|---|
| Stock | 1.0 s | End of the `Str-TitanTransition` burst (§ 3.2) | 1.0 to 3.0 s |
| Patched (`DTransition` plays) | 2.7 s | End of the `DTransition` clip (§ 3.1) | 2.7 to 5.0 s |

Upper bounds: G plus the longest gap between fight passes, 2.0 s nominal plus the lateness seen in the lab (§ 2), rounded. Label: RECONSTRUCTED. The asset durations are ORIGINAL CLIENT VERIFIED, but the original server's timing is not known (no EARLIEST LEGACY DATA was found for the Titan's phase), so "start the damaged loops when the transition ends" is a design reconstruction.

### 5.3 Window for the code as it stands

If no gate is added, the window that matches the current code is **0.1 to 3.0 s** (§ 2), and lab values 0.85, 0.87 and 2.205 s all pass. The 1.5 to 7 s spec window should not be used: the repo does not record where its 1.5 s lower bound comes from (only `L/lab/nm-lab-s1-results.md` line 41 states it); the code can send the first D pair as early as 0.1 s after 3034, below that bound. Label: RECONSTRUCTED (derived from code plus observed lateness).

### 5.4 Recommendation to the owner (question (c))

1. Replace the 1.5 to 7 s window with 0.1 to 3.0 s now; it matches the code and the three lab values. The 3.0 s upper bound is a floor taken from lab lateness, so widen it if a later session shows a longer pass gap.
2. Optional, a later code packet: add the G = 1.0 s gate for the stock client, so the damaged loops never build up underneath the burst (§ 4.2), and tighten the window to 1.0 to 3.0 s. Its test would fail if the gate were removed (a first send on a pass under 1.0 s after 3034).
3. Raise G to 2.7 s only with the client patch that plays `DTransition`.
4. Correct the comment at `phase.rs` 57-58 in that packet: the next pass is not always a 2 s tick.

## 6. Lab rows proposed (for NM-V12, with the user's yes)

Never tested. Each row needs the server log and graded frames.

1. **Onset gap.** Server: the `phase_transition` to `phase_effects` time, with the fight-pass cause logged. Client: the frame where HeartD first draws, against the 3034 burst.
2. **Burst overlap.** With a first send under 1.0 s, does the transition burst still play in full, or does the 3035/3036 instance replacement cut it?
3. **Seam (L3).** Across one re-send: one HeartD or two drawn at once, for how long.
4. **Clip.** On the stock client, does the Titan play anything like `DTransition` at 3034? Expected: no.

## 7. Open items

1. UNRESOLVED: whether releasing a replaced sequence instance destroys emitters it spawned. Next step: decompile instance vfunc +4 on `ActionSequenceRef`/`WorldSequenceRef` and the `ActionSequenceRef` destructor and the release path (headless `VT:` on `ActionSequenceRef::vftable`, then `D:` on its slots), or grade lab row 2 and 3.
2. UNRESOLVED: the original server's transition-to-damaged timing. No legacy data names it.
3. Which wake produced the 0.85 and 0.87 s lab values. The server log of that session would show a cast or a retry at the 3034 pass; the lab rows do not record it.
4. [straegis-titan-vfx-and-tasker.md](../../../reverse-engineering/findings/straegis-titan-vfx-and-tasker.md) § 2 still lists `Str-TitanTransition` timing as UNRESOLVED; the reverify answered it (owner: that doc's next editor).
