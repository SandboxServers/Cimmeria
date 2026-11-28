# NY-10 lab probe results (partial)

Type: reference (lab evidence, contract C8). Audience: the orchestrator and NY-50 authors. Last updated: 2026-11-28.
Companions: [work-packets.md](../work-packets.md) (C8, NY-10), [README.md](../README.md), [RESUME.md](../RESUME.md).

## Scope and status

This is a PARTIAL probe. The local server was built from integration head `27c6c9eb5`, which is BEFORE NY-11. The driver ran on character Celltest in world 1300 (`.gotolocation DebugArea`). The driver had no `lab_timeline` or `client_mem_read`, and no server rows were pulled. No `spawn_actor`, `client.audio.event` or `entity_method` rows were read. So every presentation row below is NOT VERIFIED (C8: a server row alone, or no row, is not proof). The combat-log rows are driver-reported and stay below presentation evidence. Redo at NY-50 on a rebuilt post-NY-11 server.

Setup: hotbar empty, no known abilities; the driver used `AutoAttack_AutoAttackButton` as the player attack. Screenshots are cited by saved path only; the orchestrator did not view them. No images are committed (R12).

## Rows

| Step | Creature (template id, name) | Ability (id, name) | Expected | Screenshot (saved path) | Client rows (spawn_actor, audio.event, entity_method msg_id; ts) | Server rows (abilities.sequence, npc_ai.stance; ts) | Verdict | Class |
|---|---|---|---|---|---|---|---|---|
| 1 | t24 NID Guard (entity 100430, 1.74 m) | "Automatic Weapon Auto Attack" (ability id not captured; 559 is the V1 finding id, unconfirmed) | SMG fire animation, muzzle flash, tracer, sound, hit reaction | `C:\Users\Steve\AppData\Local\cimmeria-lab\screenshots\lab_screenshot-20261128-061434.540.png` | None read. Combat-log rows only: 12:14:33.959 UTC hits 20, 20, 43, 43; 12:14:41.215 hits 43 x3, glances 43 x2; 12:15:12.783 hits 43 x2, glances 43 x2 | None pulled | NOT VERIFIED | CURRENT CIMMERIA IMPLEMENTATION (damage rows exist; presentation unseen) |
| 2 | t1380 Praxis Jaffa Guard (entity 100433, tested at 15 m) | "Staff Auto Attack" (ability id not captured) | Ranged staff FX; attacker name in the combat-log row | `C:\Users\Steve\AppData\Local\cimmeria-lab\screenshots\lab_screenshot-20261128-061522.246.png` | None read. Combat-log rows at 12:15:12.783 UTC: "Praxis Jaffa Guard's Staff Auto Attack hits you for 108" x2; "Praxis Jaffa Lieutenant's Staff Auto Attack" glances 108 / hits 94 x2 (the Lieutenant also engaged). The first-584-shots window was not captured separately | None pulled | NOT VERIFIED | CURRENT CIMMERIA IMPLEMENTATION |
| 2a | Same, attacker name | "Staff Auto Attack" | Attacker name present (Lomiada reported a missing name) | (as step 2) | Combat-log rows above carry the name | None pulled | NOT VERIFIED | UNRESOLVED (conflicts with Lomiada's missing-name finding for "Staff Auto Attack"; ability ids not captured, so the two may be different abilities) |
| 3 | Jaffa / NID pawns | n/a | Pawn pointers for stance and animation reads | none | None. The pawns had left the client entity map. Player entity ptr `0xdedb2240`; `+0x3d0` (`0xdedb2610`) len 3 = `5caf71`; `+0x3d2` = `0x71` | None pulled | NOT VERIFIED | UNRESOLVED (not a confirmed pawn pointer) |
| 4 | t76 ScavDog (entity 100432, 1 m) | Player auto attack (hit baseline) | Hit reaction on the target | `C:\Users\Steve\AppData\Local\cimmeria-lab\screenshots\lab_screenshot-20261128-061633.135.png` | None. Auto attack clicked; no combat rows in 3 s | None pulled | NOT VERIFIED | UNRESOLVED (no reaction check possible) |
| 4a | t4 PRU | n/a | Hit reaction baseline | none | None | None | NOT VERIFIED | UNRESOLVED (not attempted) |

## Gaps to redo at NY-50

- Rebuild the server after NY-11, so the probe runs on the code under test.
- Give the player a real ranged ability and a hotbar.
- Log each ability id next to its combat-log row.
- Capture `client_events` (`entity_method` msg 1, `spawn_actor`, `audio.event`) and the server `abilities.sequence` and `npc_ai.stance` rows with `lab_timeline` in the same window. The driver agent lacks `lab_timeline` and `client_mem_read`, so the orchestrator reads them.
- Stand 4-6 m off the target.
- Keep the entities in the client map for pawn reads.
- Take screenshots with `image: true` and view them.