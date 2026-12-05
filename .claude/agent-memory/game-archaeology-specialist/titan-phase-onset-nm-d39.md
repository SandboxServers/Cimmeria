---
name: titan-phase-onset-nm-d39
description: NPC fight-pass cadence (2 s natural + 100 ms retry sweep) sets every "next tick" server delay; client sequence map keyed per Source replaces, FUN_006a02c0 is a predicate
metadata:
  type: project
---

NM-D39 (2026-12-05) explained the Titan 3034-to-first-D gap (lab 0.85-2.205 s).

- Any server action that waits "one tick" inside `npc_ai_fight` really waits for the next fight pass: the natural pass every 2 s (AoI counter % 20) OR the 100 ms retry sweep when `ai_retry_at` is due (cast floor 500 ms, aim retry 100 ms, launch failure 500 ms). Range 0.1 to ~2.0 s, ~3.0 s with lab-observed lateness.
- **Why:** the comment at phase.rs 57-58 assumes a fixed 2 s tick, but a fighting NPC also runs on the 100 ms retry sweep. The repo does not record where the 1.5-7 s spec window came from; it does not fit this cadence.
- **How to apply:** for any NPC timing spec, derive the window from the pass cadence, not "one tick".
- Client: `FUN_006a02c0` is a read-only recursive flag predicate (+0x104 bit 0, parent +0x44), not a stop. Instances are `ActionSequenceRef` (`FUN_00d02a80`) / `WorldSequenceRef` (`FUN_00d02d80`); refcount at +0x20. Instance vfunc +4 and the release/destructor are still undecompiled, so whether replacing an instance kills its emitters is open. 3035 and 3036 share a Source, so 3036 replaces 3035's map entry in the same pass.
- `Str-TitanTransition` is a ~1.0 s one-shot; `DTransition` (2.7 s) has no stock AnimTree path.

See `docs/analysis/npc-combat-master/re/titan-phase-onset.md`; related [[straegis-titan-assets-nx04]], [[spawned-emitter-end-paths]], [[headless-ghidra-decompile-workaround]].
