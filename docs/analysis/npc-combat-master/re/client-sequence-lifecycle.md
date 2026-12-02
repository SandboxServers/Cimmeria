# Client sequence lifecycle: replay, cancel and drop rules (NM-A26a)

> **TEST ONLY / NOT TESTED LIVE.** Every finding here comes from a static decompile of the QA `SGW.exe` in a private, read-only headless Ghidra 12.0.4 copy. No client was launched, patched or attached.
> **Packet:** NM-A26a, wave A6. **Follows:** [client-combat-timing.md](client-combat-timing.md) (NM-A07), which left Q1 and Q5 UNRESOLVED. That doc's reads are cited, not repeated.
> **Label cap:** the brief caps every C2 label at STRONGLY INFERRED. Contract C18 would allow ORIGINAL CLIENT VERIFIED for "Original executable behaviour statically verified", but no row here has been confirmed in a running client, so every row stays at STRONGLY INFERRED or below.

## Answers (acceptance A26a-1)

| # | Question | Answer | Address | C2 | C18 class | Server consequence |
|---|---|---|---|---|---|---|
| Q1 | Does the one-shot priority gate replay a refused one-shot from the `+0x128` queue? | **No: dropped.** A refused one-shot fires its `Out` link and ends its latent state. It is never pushed onto the node's list, and nothing retries it. | `0x00dcc570` (PlayOneShot latent update, vtable `0x019ccfe4` slot 84); `FUN_0062fd80`; `FUN_00dced00` | STRONGLY INFERRED | Original executable behaviour statically verified | Server must not rely on a one-shot of lower priority than the running one replaying after it. Space NPC phase sequences on one Source, or give the one that must show a priority at least equal to the running one. |
| Q5 | Does a new sequence on the same Source cancel, queue behind or layer over the running one? | **Partly answered; layering UNRESOLVED.** There is no queue: the request plays at once or is dropped. The instance map entry for the Source pawn is **replaced**, not appended. On the animation node, a one-shot of equal or higher priority starts and a lower one is dropped (Q1). Whether the old Kismet instance keeps running alongside the new one is not settled. | `FUN_00d067e0` (map at `SequenceManager+0x30`, `LAB_00d06b40`); `FUN_006a02c0` (not decompiled) | STRONGLY INFERRED (no queue, entry replaced); UNRESOLVED (layering) | Original executable behaviour statically verified | Nothing for the queue question: the server must not expect a later sequence to wait. Layering waits on the next step below. |
| Q3 | No-pawn drop in `FUN_00d06f30`: lost, or kept until the pawn exists? | **Depends on the sequence.** Any sequence other than 5001 whose `ViewType` is not 1 or 2 (Witness 0, and 3 as used by ring frames) is **lost**. Event 5001 and `ViewType` 1 or 2 are **kept**, one per Source, and replayed when the Source's appearance job completes. A second deferred request for the same Source while one is waiting is lost. If the Source entity itself does not exist, every sequence is lost. | `FUN_00d06f30`; `FUN_00d05520` (insert only if key absent); `FUN_00d055f0` (replay); `FUN_00d05790` (entity check) | STRONGLY INFERRED | Original executable behaviour statically verified | Server must not send such a sequence for a Source until that witness has the Source's entity and pawn (after entity create and the `BeingAppearance` that builds the pawn). A shot fired in the first moments after AoI entry is otherwise silently lost. |
| Q4 | View-distance cull in `FUN_00d06dd0`: threshold value and source? | **Source found, value UNRESOLVED.** The threshold is a float read from a settings object (`SequenceManager+0x68`) at `+0xb4`, `+0xb8` or `+0xbc`, picked by a `SystemOptionManager` flag and a byte at `+0x61`. It is data, not a constant in the code. The ini key and the default values were not reached. Event 5001 and `ViewType` 1 or 2 are never culled. | `FUN_00d06dd0`; `BW__unknown_00d00c10`; `FUN_005757f0`, `FUN_00574430` | STRONGLY INFERRED (source and tiering); UNRESOLVED (value, ini key) | Original executable behaviour statically verified | Nothing. The cull is local to each viewer. The server may keep sending; a far witness simply draws nothing, so this alone does not explain a near "damage without animation" report. |

## Vocabulary and caps

| Term | Meaning here |
|---|---|
| SequenceManager | The client object that receives `onSequence` (client method 1) and plays Kismet event sequences ([npc-attack-presentation.md](../../../reverse-engineering/findings/npc-attack-presentation.md) § client path). |
| Request | One parsed `onSequence`: `KismetEventSetSeqID`, `SourceID` (`+0xc`), `TargetID`, `PrimaryTarget`, `ImpactTime` (`+4`), `InstanceId`, `ViewType` (`+0x1c`), NVPs (`FUN_00d13780`). |
| ViewType | 0 is Witness; 1 and 2 are the other views (not named here). Every ViewType other than 1 and 2 (0 and 3 are the ones seen in seeds and docs) is dropped without a pawn and culled by distance, unless the sequence is 5001. |
| 5001 | Cooked sequence id `0x1389`. Treated like ViewType 1/2: deferred and never culled. Its seed meaning is not traced here. |
| Deferral map | `SequenceManager+0xc`, keyed by `SourceID`, one entry per key. |
| Pending map | `SequenceManager+0x48`, multimap of requests waiting for the cooked element. |
| Instance map | `SequenceManager+0x30`, running Kismet instances keyed by a Source pawn field. |
| C2 cap | STRONGLY INFERRED on every row (brief). |
| C18 class | "Original executable behaviour statically verified" on every row. |

## Trees searched (C15)

| Tree | What was read | C15 status |
|---|---|---|
| QA `SGW.exe`, static, headless Ghidra 12.0.4 (`tools/re/ghidra-headless/Probe.java`) | Decompiles of every function in the evidence index except the last row (not decompiled, host disk full) | not searched exhaustively (no ini or string sweep for the cull key; constructor `FUN_00d05a50` not decompiled) |
| `docs/reverse-engineering/findings/` | `npc-attack-presentation.md`, `creature-oneshot-activation.md` § 1 to § 1.5 | searched for this question |
| `docs/analysis/npc-combat-master/re/` | `client-combat-timing.md` (NM-A07) | searched for this question |
| Client ini files, `SystemOptions` data | not read | not searched |
| Live client (x64dbg, lab) | not used | not searched |

## Q1 detail: the PlayOneShot priority gate

Context from [creature-oneshot-activation.md](../../../reverse-engineering/findings/creature-oneshot-activation.md) § 1: the op's fields are `+0xf0` NodeName, `+0xf8` flags (bit 0 search, bit 1 override priority), `+0xfc` PriorityOverride, `+0x100` AnimationName. The output-link array is at `+0x98`.

The latent update at `0x00dcc570` runs as follows (`op` is `this`):

1. On the Play impulse (input link 0, `+0xc`) it zeroes the op timer at `op+0x118` and tries to start.
2. The gate refuses when the target node is busy (it is playing, or its `+0x128` field is above 0) and the op's priority is below the playing sequence's priority (`AnimSeq+100`).
3. A refused start jumps to `LAB_00dcc750`. If finished bit 4 at `op+0x114` is clear, it calls `FUN_0062fd80(op+0x98)`. That sets the impulse bit (bit 1 at `+0x18`) on the first output link unless the link is disabled, so Kismet carries on through `Out`. The update then returns 1: the latent action is complete and the timer is 0.
4. Only a successful start calls `FUN_00dced00`, which pushes the op onto the node's list (`+0x11c` data, `+0x120` count). It clears the count first, so the list is replaced, not appended to.
5. On later ticks a running op follows its own animation (`node+0xb4/0xb8` against `op+0x100/0x104`). When the animation is replaced or done it blends out through `FUN_00dcc400` (node vfunc `+0x110`).

The refused op is never stored, the node has nothing to replay, and the op has no retry path. Slot 81 (`0x00dcd0b0`) restarts an op only when `op+0x88` bit 0 is set **and** the node already plays this op's own animation (`FUN_00dcc470`); it is not a replay of a refused op.

What `+0x128` holds is still not named. NM-A07 called it a queue; this read shows it acts only as a "busy" count in the gate and is never drained into a replay.

## Q5 detail: same Source, new sequence

`FUN_00d067e0` gets or creates the instance for a request:

1. **Enable gate.** The settings object at `SequenceManager+0x64`, tiered like the cull (bytes `+0xb1`, `+0xb2`, `+0xb3`). If the selected byte is 0 the function returns null and the sequence does not play.
2. **Lookup.** It searches the instance map at `+0x30` with a key read from the Source pawn (`param_3+0x6d`).
3. **Pool.** By sequence name it checks `+0x24` and `+0x18` (`FUN_00d03a00`) and reuses the head of a non-empty pool.
4. **Cap.** Otherwise, if the live count (`FUN_00d01820`) is at or above a cap read from the settings object at `+0x5c` (tiered `+0xb4/+0xb8/+0xbc`), it returns null and the sequence is dropped.
5. **Create.** Otherwise it loads the Kismet sequence object (`FUN_00be53b0`) and wraps it in a 0x6c-byte instance (`FUN_00d02d80` or `FUN_00d02a80`).
6. **Register** (`LAB_00d06b40`). It calls instance vfunc `+4`, then inserts into `+0x30`. If the key exists it **replaces** the stored instance pointer and drops one reference on the old one. When the stored name matches (`FUN_00424590` against the wide name at `+0x50`) it first calls `FUN_006a02c0` on the existing entry.

The instance is then started by `FUN_00d01bd0`, which dispatches through the global map `DAT_01ef22fc` keyed by sequence id (vfunc `+0x10`).

Settled: there is no queue. A second request on the same Source plays at once, or is dropped by the enable gate, the cap or the cull. Not settled: whether replacing the map entry stops the old Kismet instance. That depends on `FUN_006a02c0`, on vfunc `+4`, and on whether the last reference release ends the instance. The decompiles of `FUN_006a02c0`, `FUN_00d01820`, `FUN_00d02d80` and `FUN_00d05a50` were attempted and did not run (disk full on the host). At the animation layer the answer is known from Q1: a one-shot of equal or higher priority starts, a lower one is dropped.

**Next step (Q5).** Decompile `FUN_006a02c0`, the instance vtable behind `FUN_00d02d80`/`FUN_00d02a80` (slot `+4` and the destructor) and the reference release. Then, with the lab, send two different sequences for one NPC 100 ms apart and look for two `EmitterSpawnable` sets.

## Q3 detail: the no-pawn drop

Path, in order:

1. `FUN_00d05790` (`onSequence`) looks up `SourceID` with `FUN_00dd0de0`. **No entity: dropped**, silently. Otherwise it parses the request, inserts it into the pending map at `+0x48` (`FUN_00d14190`) with a time64 stamp, and asks the cache for the cooked element (`FUN_00d15600`).
2. `FUN_00d06f30` (`Event_Cache_ElementReady`) runs only on success (`*param_1 == 1`). For each pending request with that key it fetches the Source again (request `+0xc`):
   - **No entity:** dropped.
   - **Entity but no pawn** (`entity+8 == 0`): if the cooked id is 5001 or `ViewType` is 1 or 2, it is copied (`FUN_00d12db0`) and handed to `FUN_00d05520`, which inserts into the deferral map at `+0xc` keyed by `SourceID` **only if that key is absent**. Otherwise (any other ViewType, for example 0 or 3) it is dropped.
   - **Pawn present:** it goes to `FUN_00d06dd0` (cull, then play).
   - After the loop `FUN_00d153f0` erases the whole pending range for that key.
3. `FUN_00d05450(5, +0x48)`, run from the ready handler, erases entries filed 31 s or more ago only while more than 5 requests remain (an entry is kept while its age is under `0x1f`; the meaning of the argument 5 follows client-telemetry.md:393). It runs only when some cooked element becomes ready, so a request whose own element never arrives can wait past 31 s. On a cache failure (`*param_1 != 1`) the entries are not erased here; only this sweep removes them.
4. `FUN_00d055f0` (one of the handlers `FUN_00d07120` unregisters, through `FUN_00d097f0`; that it is the `Event_AppearanceJob_Completed` handler is inferred from its pairing and from [npc-attack-presentation.md](../../../reverse-engineering/findings/npc-attack-presentation.md), not from an event-name string; [client-telemetry.md](../../../architecture/client-telemetry.md) line 397 also names `0x00d055f0` as the `Event_AppearanceJob_Completed` path) finds the deferral entry for the entity, calls `FUN_00d06dd0` with the stored cooked data and request, and erases the entry (`FUN_00d14d30`).

So a deferred 5001 or ViewType 1/2 sequence plays once, when the Source pawn's appearance completes. Any other sequence (ViewType 0 or 3, for example) that arrives before the pawn is gone for good. One deferral slot per Source means a burst of deferred requests keeps only the first.

## Q4 detail: the view-distance cull

`FUN_00d06dd0(this, cooked, request, entity)`:

1. The cull is skipped when the cooked id is 5001 or `ViewType` is 1 or 2.
2. Settings object `S = *(this+0x68)`. The threshold is:
   - `S+0xb4` when the `SystemOptionManager` flag is set (`FUN_005757f0` singleton `DAT_01ee2a88`, source `.\Src\SystemOptionManager.cpp`; `FUN_00574430` reads its byte at `+0x28`); address-map.md:1747-1748 labels these two functions a spectator or debug mode flag; the two names are not reconciled, so what the flag means is UNRESOLVED.
   - else `S+0xb8` when byte `S+0x61` is set;
   - else `S+0xbc`.
3. `BW__unknown_00d00c10(target, source)` returns the smaller squared distance from the local viewer (`c66ad0()+0x8c`, at `+8`, falling back to `+4`) to the Target (if any) or the Source. client-telemetry.md:394 describes this as the nearer of the two endpoints; whether the Source is also tested when a Target exists was not re-checked and is UNRESOLVED.
4. If `threshold * threshold` is less than that distance the function returns: the sequence is **dropped**, with no deferral.
5. Otherwise it gets an instance (`FUN_00d067e0`, Q5) and sets it up: target pawn (`FUN_00d01c50`), ImpactTime (`FUN_00d00cf0`), sequence id (`FUN_00d00a50`), NVPs (`FUN_00d02140`), start (`FUN_00d01bd0`).

The same three-tier pattern drives the enable byte (`+0x64` object, `+0xb1..0xb3`) and the instance cap (`+0x5c` object, `+0xb4..0xbc`). Three tiers chosen by a system option plus one more flag may be a detail or quality setting (or a spectator-mode switch, see line 94). That is STRONGLY INFERRED from the shape only. The class of `S`, its ini section and keys, and its default values are UNRESOLVED.

**Next step (Q4).** Decompile the constructor `FUN_00d05a50` to see what fills `+0x5c/+0x60/+0x64/+0x68`, and `FUN_00575730` for the meaning of `SystemOptionManager+0x28`. Then either a string sweep of the client ini files for the matching key, or a lab `client_mem_read` of `*(SequenceManager+0x68)+0xb4..0xbf` (ask first; the lab needs the user's OK).

## Other drop paths found on the way

These are not among the four questions, but each one can also produce "damage without animation". All are STRONGLY INFERRED with the same C18 class.

| Path | Where | Effect |
|---|---|---|
| Enable byte 0 | `FUN_00d067e0`, object `+0x64`, `+0xb1..0xb3` | No sequence plays at that tier |
| Instance cap reached | `FUN_00d067e0`, `FUN_00d01820`, object `+0x5c` | New sequence dropped while the cap is full |
| Cache element never ready | `FUN_00d06f30` early out, `FUN_00d05450` | Request is erased only by the sweep (more than 5 pending, age 31 s or more, run when another element becomes ready). |
| Lower-priority one-shot | `0x00dcc570` | Animation not played; Kismet continues past it (Q1) |

## Open items

Docs that still call Q1 or Q5 UNRESOLVED (re/client-combat-timing.md lines 11, 33, 118; architecture/npc-combat-presentation.md line 76) are for the orchestrator to update; this packet may not edit them.

1. Q5 layering: `FUN_006a02c0`, instance vtable slot `+4`, reference release. Next step above.
2. Q4 value and ini key: constructor `FUN_00d05a50`, `FUN_00575730`, ini sweep or lab memory read. Next step above.
3. The meaning of node field `+0x128` (a busy count in the gate; not a replay queue).
4. What sequence 5001 is in the seeds, and why it shares the deferral and cull exemption with `ViewType` 1/2.
5. All rows are static only. A lab run with two NPC shots fired within 100 ms of AoI entry would confirm Q3 directly.

## Evidence index

| Address | Role | Used for |
|---|---|---|
| `0x00dcc570` | PlayOneShot latent update (slot 84) | Q1 |
| `0x00dcd0b0` | PlayOneShot restart (slot 81) | Q1 |
| `FUN_0062fd80` | Fire first output link | Q1 |
| `FUN_00dced00` | Push op onto node list | Q1 |
| `FUN_00dcc400`, `FUN_00dcc470` | Blend out, restart own anim | Q1 |
| `FUN_00d05790` | `onSequence` handler | Q3 |
| `FUN_00d06f30` | `Event_Cache_ElementReady` | Q3 |
| `FUN_00d05520` | Deferral insert, key must be absent | Q3 |
| `FUN_00d055f0` | Deferral replay on appearance completion | Q3 |
| `FUN_00d05450` | 31 s pending sweep | Q3 |
| `FUN_00d07120` | Unregister list (handler set) | Q3 |
| `FUN_00d06dd0` | Cull, then instantiate | Q4 |
| `BW__unknown_00d00c10` | Nearer squared distance to the viewer | Q4 |
| `FUN_005757f0`, `FUN_00574430` | `SystemOptionManager` singleton and flag `+0x28` (address-map.md calls them a spectator-mode check; unreconciled) | Q4 |
| `FUN_00d067e0` | Get or create instance, map at `+0x30` | Q5 |
| `FUN_00d01bd0` | Start through `DAT_01ef22fc` | Q5 |
| `FUN_006a02c0`, `FUN_00d01820`, `FUN_00d02d80`, `FUN_00d02a80`, `FUN_00d05a50`, `FUN_00575730` | Not decompiled (host disk full) | Q4, Q5 next steps |
