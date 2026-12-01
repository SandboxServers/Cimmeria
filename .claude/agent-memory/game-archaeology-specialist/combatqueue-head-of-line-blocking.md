---
name: combatqueue-head-of-line-blocking
description: NX-32a/NM-C07 (2026-12-01) - the client CombatQueue blocks every later combat-log line behind one ability id the client has no category-2 definition for; the address-map "+0x14 list" was the CME system's emit list, not the queue
metadata:
  type: project
---

Findings doc: `docs/reverse-engineering/findings/combat-log-missing-ability.md` (read it first). Address-map rows reconciled in NM-C07 (Damage Pipeline table).

- **Head-of-line blocking (ORIGINAL CLIENT VERIFIED, static).** Drain `0x00eb14d0` tests only the head with `0x00eb11a0` (category-2 cache lookup) and breaks with the head kept on false. One uncached ability id holds every later `Event_UI_UnitCombat` line, any ability, any attacker. Only the `ElementError<long,Ability>` handler `0x00eb15a0` drops lines, and only for that id.
- **Server consequence (STRONGLY INFERRED, not tested live).** Refusing a category-2 miss and sending nothing leaves the queue stuck; serving the definition (or `onCookedDataError`, which drops that ability's lines) is what unblocks it. Lab rows L3-T / L3-B never ran. How long a block lasts (queue owner lifetime) is open question 1 in the finding.
- **Trap: whose `+0x14`.** `0x00eb0a70` is a `thiscall` on the CME system singleton (`thunk_FUN_0054c900`, passed by `0x00eb1230`), so its `this+0x14` / `+0x10` are the system's emit list and size (that it is a deferred list is INFERRED; `0x00a37710`, name `CME_System_Ctor` inferred in the address map, inits `+0x14` with `FUN_00570310`). The CombatQueue ctor `0x00eb2160` writes only `+4`, `+8` (its own `std::list` sentinel and size) and `+0xc` (`playerOnlySCT` option). Before attributing a field offset to a class, check who `this` is at the call site.
- **Not a ring buffer.** Same allocator `FUN_00570310` makes the sentinel for both lists; nodes are 0xc bytes `{next, prev, payload}` (`FUN_00e6beb0`) (headless decompile, not in the findings doc).
- **Still stale elsewhere.** `findings/combat-damage-analysis.md` lines 249-253 and 342-343 still call the emit `Event_CombatText (or equivalent)`; the event is `Event_UI_UnitCombat` (RTTI in `0x00eb0470`). Not edited in NM-C07.
- Headless run worked first try 2026-12-01 (no MCP Ghidra instance up; tokens `D:` / `X:`, ~2 min).
