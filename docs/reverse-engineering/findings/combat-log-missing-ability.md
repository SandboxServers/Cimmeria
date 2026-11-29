# Combat-log lines for an ability the client has no definition for (NX-32a)

> **Campaign**: [npc-combat-v1-1](../../analysis/npc-combat-v1-1/README.md), packet NX-32a (V1.1)
> **Date**: 2026-11-28
> **Spec**: [lomiada-uat-2026-11-28-reconcile.md](../../analysis/npc-combat-v1-2/worknotes/lomiada-uat-2026-11-28-reconcile.md) § 2 and § 3
> **Sources**: `SGW.exe` (static only: headless Ghidra 12.0.4, `-noanalysis -readOnly`, `tools/re/ghidra-headless/Probe.java`); the worktree's `data/cache/CookedDataAbilities.pak`, read with Python `zipfile`; the Cimmeria server source under `crates/`. No client file and no decompiled body was copied into the repo. x64dbg was not attached and the lab was not used.
> **Related**: [npc-unknown-ability-id.md](npc-unknown-ability-id.md) (NX-08, superseded in part by this file), [cooked-data-pipeline.md](cooked-data-pipeline.md) Finding 4a (the #840 resync and the per-category miss requests), [../address-map.md](../address-map.md) (Damage Pipeline and CacheLibrary tables).

## Summary

Every `onEffectResults` the client receives with an ability id above zero goes through one object, the `CombatQueue` (`Src\CombatQueue.cpp`). It turns each result into one `Event_UI_UnitCombat` emit, which is what the combat log and the floating combat text draw. The queue is first-in, first-out and **head-of-line blocking**: it emits the head only once the head's ability definition (CacheLibrary category 2, `CookedDataAbilities`) is in the client's cache, and it stops at the first head that is not.

When the id is missing, the queue posts one category-2 miss request (`elementDataRequest`, `CategoryId=2`, `Key=<id>`) and waits for one of two cache events: `Event_Cache_ElementReady<long,Ability>` re-drains the queue, and `Event_Cache_ElementError<long,Ability>` throws away every queued line for that ability **without emitting it**, then re-drains.

Cimmeria refuses the miss (`cooked_data.miss_refused`, reason `unknown_key`) and sends nothing back, neither the entry nor `onCookedDataError`. So, by inference from the subscriptions (STRONGLY INFERRED, static only), neither event fires, the line for the missing ability stays at the head, and **every later combat line behind it, for any ability and any attacker, is held too**, until the queue is destroyed (when that happens in play is open question 1). The client never reaches `getAbilityInfo` for these lines, so it does not print `<Unknown Ability>` as NX-08 predicted.

**Verdict: the § 2 hypothesis is CONFIRMED by the static trace (ORIGINAL CLIENT VERIFIED for the head-of-line block; STRONGLY INFERRED for "neither ElementReady nor ElementError fires after a refusal" and for "the line then appears once the definition is served"), pending lab rows L3-T and L3-B, and the effect is stronger than § 2 says.** The client does not drop or rename the line; it holds it, and the lines after it. The only way to get the combat line drawn is for the server to serve the category-2 definitions for 3500, 3501, 3502, 3503 and 3510 (preloaded through the #840 resync, or as the answer to the miss request). Sending `onCookedDataError` instead would unblock the queue but silently drop every line for that ability. A definition already in the client's cache (pushed by the #840 resync, see [cooked-data-pipeline.md](cooked-data-pipeline.md) Finding 4a) is found by the lookup at 0x00eb11a0 through the archive load (address table row 0x00eb11a0) and needs no ElementReady (STRONGLY INFERRED: the load path is verified, the write-then-find sequence at run time is not); only an in-world miss reply depends on open question 2.

## Evidence classes

Every row carries one of the classes from the campaign spec: ORIGINAL CLIENT VERIFIED (`SGW.exe` address or client file cited), CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED and UNRESOLVED. All client evidence is static; no row here was observed on a running client.

## Address table

| Address | Role | Evidence |
| --- | --- | --- |
| `0x00eb2160` | `CombatQueue` constructor. Subscribes three handlers (rows below) and reads the `playerOnlySCT` option from the `internal` section. | ORIGINAL CLIENT VERIFIED |
| `0x00eb0730` / `0x00eb0580` | Subscribe / callback ctor for `Event_NetIn_onEffectResults` → `0x00eb1630` (RTTI name in the callback ctor). | ORIGINAL CLIENT VERIFIED |
| `0x00eb07c0` / `0x00eb0600` | Subscribe / callback ctor for `Event_Cache_ElementReady<long,Ability>` → `0x00eb1590`, a two-instruction stub that calls the drain `0x00eb14d0` and returns. | ORIGINAL CLIENT VERIFIED |
| `0x00eb0850` / `0x00eb0680` | Subscribe / callback ctor for `Event_Cache_ElementError<long,Ability>` → `0x00eb15a0`. | ORIGINAL CLIENT VERIFIED |
| `0x00eb2360` | `CombatQueue` destructor: unsubscribes the three handlers (`0x00eb08e0`, `0x00eb0950`, `0x00eb09c0`), frees the queued entries (`0x00eb1390`). | ORIGINAL CLIENT VERIFIED |
| `0x00eb1630` | `onEffectResults` handler. Reads SourceID, TargetID, AbilityID, EffectID, ResultCode and ClientEffectResultList (asserts at `CombatQueue.cpp` lines 0x2b, 0x2c, 0x3a-0x3d) and per stat StatID, Delta, DamageCode, StatResultCode (lines 0x51-0x54). | ORIGINAL CLIENT VERIFIED |
| `0x00eb0ef0` | Queue entry ctor: `+0` source, `+4` target, `+8` ability id, `+0xc` result code, `+0x10` stat list. | ORIGINAL CLIENT VERIFIED |
| `0x00eb20ef` | Call site in `0x00eb1630`: after appending the entry, calls `0x00d2ced0` for the entry's ability id, then the drain at `0x00eb20f6`. | ORIGINAL CLIENT VERIFIED |
| `0x00d2ced0` | "Ensure ability loaded" (CacheLibrary, ability id). Finds the category-2 cache (`0x00ae00a0`), looks the id up (`0x00ae6610`). On a hit calls `0x00d2c200`; on a miss calls `0x00d2cd00`. | ORIGINAL CLIENT VERIFIED |
| `0x00d2cd00` | Posts the miss request: a property list `CategoryId`=2, `Key`=id, sent through `0x00cfa190`. Gated on `this+0x48 == 0`, which is `RequiredUpdates` ([cooked-data-pipeline.md](cooked-data-pipeline.md) Finding 4a). No retry, no timer. | ORIGINAL CLIENT VERIFIED |
| `0x00d2c200` | Hit path: when `DAT_01ea56d4` is set, posts a 0xc-byte `{2, id, ref}` record through `0x004365b0`. That this is the `ElementReady` delivery is STRONGLY INFERRED. | ORIGINAL CLIENT VERIFIED (code) / STRONGLY INFERRED (meaning) |
| `0x00eb14d0` | Drain loop. While the queue is non-empty: test the head with `0x00eb11a0`; on false **break with the head kept**; on true erase the head (`0x00eb1410`) and emit it (`0x00eb1230`). Callers: `0x00eb1630`, `0x00eb1590`, `0x00eb15a0`. | ORIGINAL CLIENT VERIFIED |
| `0x00eb11a0` | Head test: a category-2 cache lookup (`0x00ae6b50` on entry `+8`) that goes `0x00ae6610` -> `0x00ae53a0`: the in-memory map first, then the archive load `0x00ae3f40` on a miss ([npc-unknown-ability-id.md](npc-unknown-ability-id.md) lines 46-48). Returns true if cached. Posts no request and drops nothing. | ORIGINAL CLIENT VERIFIED |
| `0x00eb15a0` | `ElementError` handler: erases every queued entry whose ability id (`entry+8`) equals the event's id (`event+4`), with no emit, then drains. | ORIGINAL CLIENT VERIFIED |
| `0x00eb1230` | Emit: copies the entry (0x14 bytes) and posts it through `0x00eb0a70` as a no-subject emit. Only caller is the drain (`0x00eb153d`). | ORIGINAL CLIENT VERIFIED |
| `0x00eb0a70` → `0x00eb0470` | `0x00eb0a70` builds its emit info with `0x00eb0470`, which is `CME::EventSignal::TypedEmitInfo<Event_UI_UnitCombat>` (RTTI type descriptor set in the ctor). | ORIGINAL CLIENT VERIFIED |
| `0x00de90d0` | Creates the `CombatQueue` (`0x00de98db`), stores it at owner `+0x78`, destroying any previous queue there first (`0x00de98f3`). Callers `0x00df4a68` (in `0x00df4810`) and `0x00df3e9b`. | ORIGINAL CLIENT VERIFIED |
| `0x00df4aa0` / `0x00df5ee0` | Owner teardown: both destroy the queue at `+0x78` through `0x00eb2360`. `0x00df4aa0` is called from `0x00c67fb0`, `0x00c69820` and `0x00c69ab0`. | ORIGINAL CLIENT VERIFIED (calls) / UNRESOLVED (when the owner is torn down) |
| `0x00d2b020` | Other caller of `0x00d2ced0` (`0x00d2b072`): the generic "add ability id" path, which checks `0x00d2a000`, inserts into the sets at `+0x40` and `+0x34`, then ensures the ability is loaded. Its callers (`0x00c68110`, `0x00c68460`, `0x00d211c0`, `0x00d39eb0`, `0x00dec500`, `0x00e19a30`) are not on the combat-text path and were not traced. | ORIGINAL CLIENT VERIFIED |

Server side:

| Location | Role | Evidence |
| --- | --- | --- |
| `crates/base-session/src/base/cooked_sync/mod.rs` `serve_miss` | Refuses a miss for a key not in the server's cooked catalogue (`MissRefusal::UnknownKey`), logs WARN `cooked_data.miss_refused` with reason `unknown_key`, and sends nothing to the client. | CURRENT CIMMERIA IMPLEMENTATION |
| `crates/wire/src/cell/client_methods/client_cache.rs` `ON_COOKED_DATA_ERROR = 97` | Defined, but no server code sends it. | CURRENT CIMMERIA IMPLEMENTATION |
| `data/cache/CookedDataAbilities.pak` | 1,886 entries, ids 34 to 3498, plus `MetaData`. `_3500`, `_3501`, `_3502`, `_3503` and `_3510` are absent; `_1433` is present. | ORIGINAL CLIENT VERIFIED (shipped client data) |

## What happens on a refusal, step by step

For a Titan hit carrying ability 3501:

1. The client receives `onEffectResults` and runs `0x00eb1630`. The visibility filter (`0x005757f0` / `0x00574430`, flags at `+0xb1` / `+0xb2` / `+0xb3`) passes when the local player or its tracked target is the source or the target. ORIGINAL CLIENT VERIFIED.
2. The ability id is above zero, so the handler builds an entry (`0x00eb0ef0`), appends it to the queue list (queue `+4`, count `+8`) and calls `0x00d2ced0` with 3501. ORIGINAL CLIENT VERIFIED.
3. `0x00d2ced0` finds no category-2 entry `_3501` and calls `0x00d2cd00`, which sends `elementDataRequest` `CategoryId=2`, `Key=3501`, once. ORIGINAL CLIENT VERIFIED. This matches the L1 server log, which shows `miss_refused` for key 3501 about 0.1 s after each Titan cast (spec § 2).
4. The handler drains (`0x00eb14d0`). The head's lookup (`0x00eb11a0`) fails, so the loop stops with the entry still at the head. Nothing is emitted. ORIGINAL CLIENT VERIFIED.
5. Cimmeria refuses the miss and sends nothing. CURRENT CIMMERIA IMPLEMENTATION. So neither `ElementReady<long,Ability>` nor `ElementError<long,Ability>` fires for 3501, and the queue is never re-drained on its account. STRONGLY INFERRED (it follows from the subscriptions; no runtime trace).
6. Every later `onEffectResults` appends behind the 3501 entry. Each one re-drains, and each drain stops at the same head. A later line for a cached ability, such as the player's own attack, stays queued as well. ORIGINAL CLIENT VERIFIED (loop structure).
7. A later `ElementReady` for some other ability also re-drains, and also stops at the 3501 head. ORIGINAL CLIENT VERIFIED.
8. The queue stays blocked until `0x00eb2360` destroys it. When that happens in play (world change, logout) is UNRESOLVED; see the open questions.

`getAbilityInfo` (`0x00aa2790`), and with it the `<Unknown Ability>` fallback NX-08 described, is only reached by the Lua after an `Event_UI_UnitCombat` emit, which never happens for these lines. STRONGLY INFERRED: that the combat log (`CHAT_onUnitCombat`) and the floating combat text both consume `Event_UI_UnitCombat` is inferred from the event name and NX-08's Lua reading; the binding from the CME event to the Lua `UnitCombat` event was not traced.

## If the server sent `onCookedDataError` instead

The client's category-6 error handler (`0x00441aa0`, `ServerSource_onCookedDataError_Handler_cat6` in the address map) fires `Event_Cache_ElementError`. If the server sent it for category 2 and the id, `0x00eb15a0` would erase every queued 3501 line without emitting it and then drain the rest. The queue would unblock, but the player would see no line at all for the missing ability. STRONGLY INFERRED: that the error for category 2 reaches `Event_Cache_ElementError<long,Ability>` with the id at `event+4` follows the category-6 pattern and was not traced for category 2.

So `onCookedDataError` is a fallback that stops one bad ability from hiding every other line, not a fix for the missing line.

## Check 2: the Beacon's ability 3510

Ability 3510 takes the same path. The `CombatQueue` does not look at which entity or which ability sent the result; it queues any ability id above zero (`0x00eb1630`) and gates on the category-2 cache only (`0x00eb11a0`). `_3510` is absent from the shipped pak, and the server's catalogue ends at 3498, so a 3510 hit is refused and blocks the queue exactly as 3501 does. ORIGINAL CLIENT VERIFIED (client path and pak contents); CURRENT CIMMERIA IMPLEMENTATION (the refusal); STRONGLY INFERRED (that it blocks the queue, as for 3501, step 5). Lab confirmation is row L3-B of the spec.

## Category-2 XML shape

What NX-32b needs to author category-2 entries for 3500-3503 and 3510. Names and order only, read from shipped entry `_1433` and checked against all 1,886 entries. ORIGINAL CLIENT VERIFIED (shipped client data). No values are recorded here.

- The entry is an XML document with declaration `<?xml version="1.0" encoding="UTF-8"?>`, no trailing newline. `_1433` is 805 bytes.
- The root element is `COOKED_ABILITY`. It declares five namespaces first, in this order: `xmlns:SOAP-ENV`, `xmlns:SOAP-ENC`, `xmlns:xsi`, `xmlns:xsd`, `xmlns:CookedData1`.
- The root's attributes follow, in this order. Every entry has all twenty, and all 1,886 entries use exactly this order:
  1. `MaxRange`
  2. `MinRange`
  3. `IconLocation`
  4. `Flags`
  5. `Velocity`
  6. `TCM_Param2`
  7. `TCM_Param1`
  8. `Target_Collection_Method`
  9. `Taunt_Adjustment`
  10. `Threat_Level_id`
  11. `TrainingCost`
  12. `IsRanged`
  13. `PassiveYN`
  14. `CooldownSeconds`
  15. `WarmupSeconds`
  16. `TargetTypeId`
  17. `AbilityTypeId`
  18. `AbilityDesc`
  19. `AbilityName`
  20. `AbilityId`
- `TCM_Param2` and `TCM_Param1` are present but empty-valued in most entries (1,689 and 1,427 of 1,886).
- Children, in this order: zero or more `<EffectIds>` elements with text content and no attributes, then zero or more `<Moniker MonikerID="...">` elements with no content. In every entry all `EffectIds` come before all `Moniker` elements. `EffectIds` is never self-closing; 183 entries have none. `_1433` has one `EffectIds` and one `Moniker`. Whether a Moniker is required, and what MonikerID must hold, is open question 7.
- No other element names occur. The document ends with `</COOKED_ABILITY>`.

What the combat line needs: the CombatQueue gate (0x00eb11a0) needs only that the entry exists in the category-2 cache. The text the log prints is `getAbilityInfo(id).name` ([npc-unknown-ability-id.md](npc-unknown-ability-id.md) lines 63-64 and 72), so `AbilityName` should be non-empty; which XML attribute the client copies into `.name`, and whether the cache accepts an entry missing any of the twenty, is UNRESOLVED (open question 4). NX-32b should write all twenty attributes in the order above.

## Corrections to other sources

- **NX-08** ([npc-unknown-ability-id.md](npc-unknown-ability-id.md)) said a hit with an uncached ability id reads "X's `<Unknown Ability>` hits you for N". That holds only where `getAbilityInfo` is reached. For the combat log and floating text, the `CombatQueue` holds the line before the Lua sees it, so no line appears. NX-08 also left the trigger of `0x00d2ced0` UNRESOLVED; it is the `CombatQueue` (`0x00eb20ef`) and the generic ability-id add path (`0x00d2b072`). A "Superseded in part by" note was added to the top of that file.
- **Address map** ([../address-map.md](../address-map.md), Damage Pipeline table): the row for `0x00eb11a0` says it "drops entry if not cached". It does not. It returns false, and the drain `0x00eb14d0` stops with the entry kept at the head. Only `0x00eb15a0` (the `ElementError` handler) drops entries. The address map is outside this packet's file list, so the row is not edited here.
- **Address map, same table:** `0x00eb0a70` is listed as inserting into a list at `CombatQueue+0x14` and `0x00eb14d0` as draining a "ring buffer". This trace read `0x00eb0a70` as building the `Event_UI_UnitCombat` emit info through `0x00eb0470` and `0x00eb14d0` as the drain over the queue list at `+4`/`+8`. The `+0x14` list was not examined, so these rows are unreconciled, not refuted. The architect should merge them when the address map is next edited.

## Open questions

| # | Question | What would settle it |
| --- | --- | --- |
| 1 | When is the `CombatQueue` destroyed in play? It lives at owner `+0x78`, is torn down by `0x00df4aa0` / `0x00df5ee0` and replaced by `0x00de90d0`. If that owner survives a world change, a blocked queue stays blocked for the whole session. | Identify the owner class (`0x00de90d0`, `0x00df4810`, `0x00c67fb0`, `0x00c69820`, `0x00c69ab0`), or a lab run that logs out and back in after a block. |
| 2 | Does a served miss reply (`resourceFragment` for category 2) fire `Event_Cache_ElementReady<long,Ability>` for that id, re-draining the queue? | Finding 4a says the write path `0x0043bdb0` emits an element event (N, key, data) after writing the entry, "presumably the element-available notification". Trace the category-2 receive path into `0x00d2c200` / `0x004365b0`, or the NX-32b A/B lab run. A served entry is written to the cache PAK, and the next drain (any later onEffectResults) would find it through 0x00ae3f40 even without ElementReady; whether the archive reader sees an entry written at run time is unresolved. |
| 3 | (Resolved) `this+0x48` is `RequiredUpdates`; see cooked-data-pipeline.md Finding 4a. The L1 log shows it was 0 when the Titan miss was sent. | - |
| 4 | Does the cache accept an entry missing some of the twenty attributes, or is the full set required? | Trace the category-2 element parser, or serve a minimal entry in the lab. |
| 5 | Is `Event_UI_UnitCombat` the event the Lua `CHAT_onUnitCombat` and the floating text receive? | Trace the Lua event binding for `UnitCombat`. |
| 6 | Lab confirmation: L3-T (Titan, 3500-3503) and L3-B (Beacon, 3510) before NX-32b, then the A/B after it. | Spec § 3 lab rows. |
| 7 | What is `MonikerID` in `<Moniker>`, and does the client need one for the ability to resolve? | Trace the ability element parser and the MonikerID readers, or serve entries with and without a Moniker in the lab. |
