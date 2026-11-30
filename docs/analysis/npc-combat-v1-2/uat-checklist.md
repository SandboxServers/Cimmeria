# NPC combat V1.2: Z12 Debug Area UAT checklist (NY-40)

Status: written 2026-11-28 by NY-40, before any lab run. Every row is open
until its lab row (NY-50 and NY-51) or owner retest (NY-52) records a result.
Nothing here is verified in the client.

- Range: Debug Area zone Z12, world 1300, spawns 14300 to 14304, tags
  `DebugArea_Ref_NID`, `_PRU`, `_ScavDog`, `_JaffaGuard`, `_JaffaLieutenant`.
  Reference: [Combat reference range](../../content/debug-area.md#combat-reference-range).
- V1 baseline: [NPC combat reference Z12 checklist](../npc-combat-reference/uat-checklist.md)
  (NC-33). Its rows are not edited here (R9); this checklist is the V1.2 set.
- Definition of Done: the NY-40 packet in [work-packets-w3-w7.md](work-packets-w3-w7.md#ny-40-debug-area-uat-checklist-and-re-index-rows)
  lists the items for each Z12 creature (ranged and melee attack animation,
  projectile and particles, attack sound, hit reaction, attacker name, combat
  state, tactical range, aggro, disengage, leash and return, death, loot and
  respawn). G1 and G4 are gates and D-NY3, D-NY4, D-NY5, D-NY8 are decisions in
  [README.md](README.md); C8 and R9 are in [work-packets.md](work-packets.md).
- Evidence (C8): a screenshot (`image: true`), the client row
  (`client.engine.spawn_actor` for emitters, `client.audio.event` for sounds,
  `entity_method` msg_id) and the server row (`abilities.sequence`,
  `npc_ai.*`), each with a timestamp. Sound sign-off is the owner retest (D-NY8, G1).
- Evidence class: a row seen in the client is ORIGINAL CLIENT VERIFIED only for
  the fact seen. A value that rests on a reconstructed number, or a pairing of
  asset and ability, keeps its weaker class.

## Lab gotchas (read before every block)

- Clear dialogs and open windows (Escape twice) before the first target. A dialog
  left open swallows the Z12 targeting press.
- Stand 4 to 6 m off the target: inside the 5 u interact range and inside the NPC's aggro radius.
- `.gotolocation DebugArea <x> <y> <z>` moves the tester, never the selection.
  Target after the move.
- Setup: the Z1 arrival (251 8 -962), the Z2 granter (spawn 13020) for the ability
  set, the Basic Equipment Quartermaster (spawn 13001) for the weapon and the
  munitions vendor (spawn 13006) for ammo. Then walk to Z12 (about 280 to 370 m west).
- Health refills in the lab only by dying and releasing (G4): `/gmsethealth`
  fails. Each death row budgets one extra death and release.
- Teardown returns to the Z1 arrival.

## Creature rows

Columns: row, creature (template, spawn), Definition-of-Done item, setup,
expected result, evidence, class target, the NY packet that changes it, the lab
column (NY-50/51) and the owner column (NY-52). The NID Guard (set 3) and the
PRU (set 2) have no melee ability, so their melee item does not apply.

### NID Guard (template 24, spawn 14300, set 3 = ability 559)

| Row | Item | Setup | Expected result | Evidence (C8) | Class target | NY packet | Lab (NY-50/51) | Owner (NY-52) |
|---|---|---|---|---|---|---|---|---|
| N1 | Ranged attack animation | Stand 5 m off at 95 5.8 -860; draw its fire | The guard raises its SMG and fires short bursts | screenshot; `abilities.sequence` 559 | ORIGINAL CLIENT VERIFIED | NY-22a | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| N2 | Projectile and particles | As N1 | Muzzle flash at the SMG and a tracer toward you | screenshot; `spawn_actor` for the muzzle and tracer emitters | ORIGINAL CLIENT VERIFIED (Kismet chain); STRONGLY INFERRED (cause) | NY-22a | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| N3 | Attack sound | As N1 | The SMG fire sound | `audio.event` for the 559 sound | ORIGINAL CLIENT VERIFIED (asset); STRONGLY INFERRED (pairing) | NY-22a | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| N4 | Hit reaction, normal | Hit it once with your Pistol Shot | It reacts to the hit | screenshot; `abilities.sequence` hit event 2002 to the guard | STRONGLY INFERRED (reaction asset; NY-03) | NY-11 (integrated) | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| N5 | Hit reaction, crit, glancing, miss | Repeat N4 until each result shows | Each result plays its own event (2003, 2005, 2006) | `abilities.sequence` per result code | STRONGLY INFERRED | NY-11 | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| N6 | Attacker name | Read the combat log after N1 | The log names the attacker, not a blank | combat-log line | CURRENT CIMMERIA IMPLEMENTATION | none (check only) | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| N7 | Combat state | Stand in aggro range, then out of reach | Stance changes to Fighting, then back | `npc_ai.stance`; screenshot | STRONGLY INFERRED | NY-09 (check) | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| N8 | Death, loot and respawn | Kill it; then wait 20 s | It falls; loot from table 2; it stands again at 14300 | `respawn_scheduled` 20 s; loot roll for table 2 | ORIGINAL CLIENT VERIFIED (death); CURRENT CIMMERIA IMPLEMENTATION (loot, respawn) | NY-41 | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| N9 | Tactical range | Stand 5 m off, then 15 m off | It holds cover at range and does not walk into melee | `npc_ai` decision rows; screenshot | CURRENT CIMMERIA IMPLEMENTATION | NY-26 (check) | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |

### PRU (template 4, spawn 14301, drone ability 221)

| Row | Item | Setup | Expected result | Evidence (C8) | Class target | NY packet | Lab (NY-50/51) | Owner (NY-52) |
|---|---|---|---|---|---|---|---|---|
| P1 | Ranged attack animation | Stand 5 m off at 150 -0.1 -845; target it | The drone moves to its firing position and back | screenshot; ability state in the server log | ORIGINAL CLIENT VERIFIED | none (reference) | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| P2 | Projectile and particles | As P1 | The energy beam leaves its emitter toward you | screenshot; `spawn_actor` for the beam | ORIGINAL CLIENT VERIFIED (renders; findings §2) | none (reference) | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| P3 | Attack sound | As P1 | The beam's sound | `audio.event` | UNRESOLVED (not observed in V1) | none | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| P4 | Hit reaction, normal, crit, glancing, miss | Hit it; repeat until each result shows | It reacts; each result plays its own event | screenshot; `abilities.sequence` per result code | STRONGLY INFERRED (shared fix, NY-11) | NY-11 | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| P5 | Attacker name | Read the combat log after P2 | "Prisoner Retrieval Unit's Energy Shock", not "'s Energy Shock" | combat-log line | STRONGLY INFERRED (text 6968 pairing) | NY-25 | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| P6 | Death, loot and respawn | Kill it; wait 20 s | It falls; it stands again at 14301; no loot (loot_table_id is NULL) | `respawn_scheduled` 20 s | CURRENT CIMMERIA IMPLEMENTATION | NY-41 | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| P7 | Combat state | Stand in aggro range, then out of reach | Stance changes to Fighting, then back | `npc_ai.stance`; screenshot | STRONGLY INFERRED | NY-09 (check) | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| P8 | Tactical range | Stand 5 m off, then 15 m off | It holds its firing band and does not close to melee | `npc_ai` decision rows; screenshot | CURRENT CIMMERIA IMPLEMENTATION | NY-26 (check) | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |

### ScavDog (template 76, spawn 14302, set 6 = ability 1433 Mob Strike)

The ScavDog has no ranged ability. Its melee event pairing is NY-31's
(set 1600, sequence 3100); NY-31 is integrated, so rows S1 to S3 test set 1600,
sequence 3100 (`npc_ability_presentation` row 76/1433).

| Row | Item | Setup | Expected result | Evidence (C8) | Class target | NY packet | Lab (NY-50/51) | Owner (NY-52) |
|---|---|---|---|---|---|---|---|---|
| S1 | Melee attack animation | Stand 5 m off at 95 5.6 -905 for 5 s, then walk into reach (91.5 5.6 -905) | A bite: the dog plays `sAttack1` | screenshot; `abilities.sequence` 1433 | ORIGINAL CLIENT VERIFIED (asset); RECONSTRUCTED (pairing) | NY-31 | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| S2 | Attack sound | As S1 | The `mob_scav/s/attack` sound | `audio.event` for the scav bank path | ORIGINAL CLIENT VERIFIED (bank path); STRONGLY INFERRED (who plays it) | NY-31 | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| S3 | Projectile and particles | As S1 | The VFX-ScavDog attack emitter at the top socket; no projectile | `spawn_actor` for the emitter | ORIGINAL CLIENT VERIFIED (asset); RECONSTRUCTED (pairing) | NY-31 | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| S4 | Hit reaction, normal, crit, glancing, miss | Hit it; repeat until each result shows | It reacts; each result uses its `KD_MOBs` entry | screenshot; `abilities.sequence` per result code | STRONGLY INFERRED (KD_MOBs keys ORIGINAL CLIENT VERIFIED) | NY-11, NY-31 | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| S5 | Attacker name | Read the combat log after S1 | The log line for the dog's attack (UNRESOLVED name, see U3) | combat-log line | UNRESOLVED (D-NY5) | none (D-NY5) | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| S6 | Death, loot and respawn | Kill it; wait 20 s | Death reaction; it stands again at 14302; no loot (loot_table_id is NULL) | `respawn_scheduled` 20 s | ORIGINAL CLIENT VERIFIED (death, KD_MOBs); CURRENT CIMMERIA IMPLEMENTATION (respawn) | NY-41 | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| S7 | Combat state | Stand in aggro range, then out of reach | Stance changes to Fighting, then back | `npc_ai.stance`; screenshot | STRONGLY INFERRED | NY-09 (check) | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| S8 | Tactical range | Hold at 5 m, then stand in reach | It stays in melee reach and never fires at range | `npc_ai` decision rows | CURRENT CIMMERIA IMPLEMENTATION (no ranged ability) | NY-26 (check) | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |

### Praxis Jaffa Guard (template 1380, spawn 14303) and Lieutenant (1381, spawn 14304)

Both use set 4: 584 (ranged staff bolt) and 710 (staff melee). The staff is
`WP-Jaffa.WP_Staff_Plasma_4A` (D-NC3, RECONSTRUCTED).

The Guard and the Lieutenant stand 10 m apart and both aggro at 28 m, so they
fight together. Tell them apart in every evidence row by `npc_name` or the
entity id from `entity_query`, and record which one cast.

| Row | Item | Setup | Expected result | Evidence (C8) | Class target | NY packet | Lab (NY-50/51) | Owner (NY-52) |
|---|---|---|---|---|---|---|---|---|
| J1 | Ranged attack animation | Stand 15 m off the guard at 55 5.8 -890; target it | It raises the staff and fires 584 | screenshot; `abilities.sequence` 584 | ORIGINAL CLIENT VERIFIED (asset); STRONGLY INFERRED (cause, NY-22a) | NY-22a | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| J2 | Projectile and particles | As J1 | A ranged bolt from the staff toward you | screenshot; `spawn_actor` | STRONGLY INFERRED; native behaviour for a missing `Muzzle` socket UNRESOLVED (U4) | NY-22a | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| J3 | Attack sound | As J1 | The staff bolt sound | `audio.event` | STRONGLY INFERRED | NY-22a | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| J4 | Melee attack animation | Walk to 2 m (42 5.8 -890) and wait | The staff swing (710) with its arc and sound | screenshot; `abilities.sequence` 710 | ORIGINAL CLIENT VERIFIED (melee renders, Lomiada) | none (already renders) | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| J5 | Tactical range | Walk in from 15 m; note where it stops | It holds at the ranged band and does not close to melee early | `npc_ai` decision rows; screenshot | CURRENT CIMMERIA IMPLEMENTATION (D-NY3) | NY-26 | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| J6 | Hit reaction, normal, crit, glancing, miss | Hit it; repeat until each result shows | It reacts; each result plays its own event | screenshot; `abilities.sequence` per result code | STRONGLY INFERRED | NY-11 | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| J7 | Attacker name | Read the combat log after J1 | "Praxis Jaffa Guard" or "Praxis Jaffa Lieutenant" | combat-log line | ORIGINAL CLIENT VERIFIED (texts 8917, 8918) | none (check only) | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| J8 | Lieutenant identity | Compare 1381 beside 1380 | The Lieutenant shows the shoulders-and-cape torso (`AR_JM_PT1_PT100PT101PC100PS100`); the Guard shows the plain torso (`AR_JM_PT1_PT100`); nothing else differs | screenshot of both side by side | ORIGINAL CLIENT VERIFIED (part, `AR_J_Praxis.upk` export 21); CURRENT CIMMERIA IMPLEMENTATION (seed, NY-34); UNRESOLVED (original intent, U6) | NY-34 | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| J9 | Death, loot and respawn | Kill it; wait 20 s | Death; it stands again at its spawn; no loot (loot_table_id is NULL) | `respawn_scheduled` 20 s | CURRENT CIMMERIA IMPLEMENTATION | NY-41 | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| J10 | Combat state | As J1; then walk out of reach | Stance changes to Fighting, then back | `npc_ai.stance`; screenshot | STRONGLY INFERRED | NY-09 (check) | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |

### Shared AI rows (all five creatures)

| Row | Item | Setup | Expected result | Evidence (C8) | Class target | NY packet | Lab (NY-50/51) | Owner (NY-52) |
|---|---|---|---|---|---|---|---|---|
| A1 | Aggro | Walk into the aggro radius (18 m default for 24, 4 and 76; 28 m for 1380 and 1381; 4 m vertical band) | It acquires you and `npc_ai.aggro` is logged | `npc_ai.aggro` row | CURRENT CIMMERIA IMPLEMENTATION (NY-09 audit: no defect) | NY-09 | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| A2 | Target shown to witnesses | A second tester watches while it aggroes | Its target appears to witnesses on aggro and switch | client `onTargetUpdate` row | ORIGINAL CLIENT VERIFIED (handler); CURRENT CIMMERIA IMPLEMENTATION (send) | NY-35 | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| A3 | Disengage | Leave its reach and wait 5 s | It drops the target after the 5 s grace | `npc_ai` target-lost row | CURRENT CIMMERIA IMPLEMENTATION | NY-09 | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |
| A4 | Leash and return | Pull it past 50 m from its spawn | It walks home (20 s walk timeout) and does not re-aggro for 5 s | `npc_ai` leash rows | CURRENT CIMMERIA IMPLEMENTATION | NY-09 | open | BlockedDependency (NY-52: Lomiada after L3 and the fixes) |

## UNRESOLVED rows and their blockers

Each row stays UNRESOLVED until its blocker is cleared. None is a check that can
pass today.

| ID | Row | Blocker |
|---|---|---|
| U1 | SCT shows a crit as a glance or as a crit (F11; NY-23 cancelled) | No client run yet. It is an NY-50 check row (N5, J6, S4). |
| U2 | Legacy phase events 2000, 2001, 2007 and 2008 (F10; NY-21 cancelled) | No Z12 effect has a 2000, 2001 or 2007 row, and 2008 on sets 262 and 289 re-fires the Source weapon script. Sending them would double the FX. Parity row only. |
| U3 | Names of templates 70 (BattleWalker), 72 (Horden) and 76 (ScavDog) (D-NY5) | No client text backs a name. Owner decision: record UNRESOLVED and invent no name. The "'s Mob Strike" log line stays. Row S5. |
| U4 | Native behaviour for a missing `Muzzle` socket on the staff (NY-05) | Static RE only; needs a lab probe (NY-50). Row J2. |
| U5 | Who plays `mob_scav/s/attack` (F3b; NY-06) | No cooked row names a `mob_scav/` path. Row S2. |
| U6 | Original intent of the Guard and Lieutenant torso difference (F5) | No evidence beyond the torso parts and the seed rows (NY-34 applied the torso only, D-NY6). Row J8. |
| U7 | Sound and on-screen sync sign-off (D-NY8, G1) | Owner decision; the lab has no audio. Every sound row needs the NY-52 retest. |
| U8 | Effect-id lookup in the combat queue (NY-03) | Native `CombatQueue` path not traced. No row depends on it. |

## Owner decisions that touch this checklist

- D-NY3 (hold the ranged band): row J5. NY-26 changes the server, and the lab
  row checks the result. No balancing.
- D-NY4 (per-template presentation binding): rows S1 to S3 only (the one row,
  76/1433 to set 1600). N1 to N3 and J1 to J3 use the abilities' own event
  sets; a FAIL there is an NY-53 candidate.
- D-NY5 (names where the client has no text): row S5 and U3. Templates 70, 72 and 76 stay nameless.
- D-NY8 (sound and sync sign-off): every row's owner column. NY-52 stays BlockedDependency (Lomiada after L3 and the fixes; lab-gated, unrun, NOT TESTED LIVE).
