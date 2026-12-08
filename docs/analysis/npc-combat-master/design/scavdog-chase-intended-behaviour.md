# ScavDog chase: intended behaviour options (NM-D46b gate)

> Type: explanation (design note for an owner choice). Audience: owner, orchestrator, architect. Written 2026-12-07 at `ecb15108a` (NM-L06e). Status: **options only, NOT DECIDED.** Inputs: [NM-D46a worknote](../worknotes/nm-d46a-chase-mechanism.md) (#2282), [NM-B16b worknote](../worknotes/nm-b16b-collision.md) case 3 (#2292), [scavdog-remaining-work.md](scavdog-remaining-work.md). Every result below is TEST ONLY / NOT TESTED LIVE: server-side harness rows with the player position written directly, no client involved.

## What the tests show, in gameplay terms

- In the measured harness run (player position written directly, no client), a player who runs straight away from a ScavDog at full run speed (6 m/s) on flat ground was never bitten. The dog closes for about 5 s, then stays about 7 m behind (its bite reach is 4.07 m) although it is faster (8.125 m/s).
- After about 8 s the dog is 51 m from where it spawned, gives up and walks home. That moment, where the gap starts to open, is the leash: the 51 m stop is the `ChaseOutward` trigger (past 50 m from spawn, the player farther from spawn than the dog, and the dog still advancing), while `BeyondBand` ends the chase past 55 m whatever the direction: **CONFIRMED** by the coder's reading of the test rows (H-leash). With the leash moved out of reach the dog keeps the 7 m gap through 63 m from spawn.
- Why the dog stays 7 m behind instead of catching up is **UNRESOLVED** (H-cadence). The strongest explanation, STRONGLY INFERRED: the dog re-aims at the player once per second (the 1 Hz AI tick), so it always runs to where the player was up to a second earlier, stopping 1 m short (7 m = 1 m stop-short + 6 m of player travel in one second). Re-aiming ten times a second closed to bite range in 3.6 s; twice a second gained only about 1 m.
- Whether this stall is general to other melee NPCs is UNRESOLVED: a Jaffa at its seed speed (6 m/s) only keeps pace with a 6 m/s player at 16 m and never closes, so it cannot show the stall (NM-B16b case 3).
- The proof that the leash, not the test arena, ends the chase at 60 m needs a larger flat arena: the pit's flat floor runs out at about 41 to 91 m from its centre, and a 60 m circle left the mesh.

## Fixed, whatever is chosen

Speed (0.8125 m per 100 ms tick), reach (4.07 m) and leash (50 m, +5) do not change (D-NM73, OWNER DECISION). No client patch, wire or seed change is involved in any option.

## Options for the owner

| Option | What the player sees | Server work | Risk |
|---|---|---|---|
| (a) Keep as is | A fleeing player at full run speed is never bitten; the dog trails at about 7 m and breaks off after about 50 m. | NM-D46b becomes one regression test that pins "the dog gives up past 50 m from spawn (`ChaseOutward`, the player farther out) or past 55 m (`BeyondBand`), and the gap opening is that leash trigger", and documents the 7 m trail as current behaviour. No fix. | The trail may not match the original game; no original evidence either way (UNRESOLVED). |
| (b) Re-aim faster while chasing | The dog catches a fleeing player and bites; the leash still ends the chase (`ChaseOutward` past 50 m when the player is farther from spawn than the dog, `BeyondBand` past 55 m). | Refresh the chase goal on movement ticks (10 Hz) when the target has moved more than a set distance since the goal was set. NM-D46b cuts a test that fails on today's 7 m stall. Only after H-cadence is confirmed. | Applies to every chasing NPC unless scoped; more path queries per second; the 4 s stand-still seen after closing at 10 Hz (E4b) is UNRESOLVED and must be explained first. |
| (c) Larger-arena proof first | Nothing yet. | A test arena with 60 m+ of flat mesh (or an edge probe) confirms the leash at 60 m and the cause of the opening at 68 m before (a) or (b) is chosen. | Delay only; no behaviour change. |

Rejected by evidence (architect view, not an owner rule): a 2 Hz AI tick alone. It gained 1.06 m (E4), because the goal is held until the target moves 5 m (`REPATH_HORIZONTAL`).

## The question for the owner

Should a ScavDog catch and bite a player who runs straight away from it at full run speed, before its leash ends the chase?

- **No, or "do not know yet":** option (a), optionally after (c).
- **Yes:** option (b), after (c) and after the architect confirms H-cadence and explains the E4b stand-still.

The architect re-specs NM-D46b from the answer. Nothing here is decided, and nothing here is tested in the client.