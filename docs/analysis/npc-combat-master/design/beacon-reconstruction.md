# NM-D27b: Straegis Beacon evidenced functions and proposals

**DOCS ONLY / NOT TESTED IN GAME.** Design for the owner; no code, seed or wire change, and no decision taken. Type: explanation and design. Audience: the owner (decision batch in section 4) and the NM-D28 implementer. Last updated 2026-12-05.

Companions: [re/beacon-encounter.md](../re/beacon-encounter.md) (the evidence; section 4 and its questions for D-NM40), [re/beacon-circles.md](../re/beacon-circles.md) (why 3510's beam never ends), [re/beacon-emitter-end.md](../re/beacon-emitter-end.md) (section 5, the death burst), [re/beacon-effect-ownership.md](../re/beacon-effect-ownership.md), [re/death-presentation.md](../re/death-presentation.md), [registry/turning-creatures.md](../registry/turning-creatures.md) (section 3, the Beacon row), [work-packets-x6.md section 10](../work-packets-x6.md#10-nm-d27b-beacon-evidenced-function-design) (this spec) and [section 9](../work-packets-x6.md#9-nm-d27a-remove-the-unevidenced-beacon-attack) (D27a), [registry/npc-completion.md](../registry/npc-completion.md) rows 77 and 1568, [death-kismet-graph.md](../../../reverse-engineering/findings/death-kismet-graph.md).

Labels: ORIGINAL CLIENT VERIFIED (a shipped asset says it), STRONGLY INFERRED (names and structure say it), UNRESOLVED (no evidence), RECONSTRUCTED (a Cimmeria choice, not evidence), CURRENT CIMMERIA IMPLEMENTATION (what the repo does today), **PROPOSAL** (this packet's suggestion). The original server code is lost, so no server-side rule here is better than STRONGLY INFERRED.

## 1. Rule (D-NM40)

1. Evidenced functions first. The Beacon does what its client assets show, and nothing else, until the owner approves more.
2. The beam is not an attack. `Str-StraegisBeacon00` is the Beacon's sky pillar; the red circles are its rising ring sprites. They deal no damage and loop forever once spawned on a player, so they are residue, not a telegraph ([beacon-circles.md](../re/beacon-circles.md) section 1).
3. Every extra function is a proposal. It carries a label, says whether it needs a client patch, and waits for the owner (D-NM62). A damage number, telegraph or offensive ability never comes from a particle effect alone.

## 2. What is tested and what is not

| Claim | State |
|---|---|
| Client assets: the Beacon body has no beam, circles, sockets besides `Loot`, or attack; its one Kismet hook is the death burst | ORIGINAL CLIENT VERIFIED by static reads of cooked data (NR-41c, NM-A22). Not re-read here |
| D27a (set 386 unassigned from templates 77 and 1568) | Merged to main as #2250. **TEST ONLY / NOT TESTED LIVE.** It merged with unit and live-DB tests (CI result not re-checked here); nobody has watched a Beacon in the lab or the game since |
| The death burst reaches the client through the server's death send | STRONGLY INFERRED from the code path; no lab row has run (NM-V10 owns it) |
| Everything in section 3 | Proposal. Nothing was built, run or tried in the game or the lab |

## 3. Evidenced-function table

| Function | Evidence and label | Server state today | Action |
|---|---|---|---|
| Death burst `Str-BeaconDeath` at `Bone_Heart` (QA4046 hook) | [death-kismet-graph.md](../../../reverse-engineering/findings/death-kismet-graph.md) line 99: `Death_MOB_StraegisBeacon`, `MOB_StraegisBeacon.upk` component 25, key `Death`, `Str-BeaconDeath` / `Bone_Heart`. ORIGINAL CLIENT VERIFIED (asset). 19 one-shot emitters ([beacon-emitter-end.md](../re/beacon-emitter-end.md) section 5) | The server's death send (set 1025 event 5001, sequence 2140 with the Beacon as Source, `crates/cell-combat/src/cell/abilities/death/side_effects.rs:33` (`send_death_sequence`; event constant at line 26)) should reach it. Reachability STRONGLY INFERRED | Keep. Lab row in NM-V10. Do not also send set 1505 / sequence 2830: that plays a second burst |
| Stationary, killable | Template and spawn rows; no locomotion in the anim tree. ORIGINAL CLIENT VERIFIED ([turning-creatures § 3](../registry/turning-creatures.md)) | `is_stationary` on spawns 13304, 14346, 14028 | Keep |
| Attack | None evidenced ([beacon-encounter.md](../re/beacon-encounter.md) bottom line). Ability 3510 is a Cimmeria reconstruction (NR-34r option A) | Removed from 77 and 1568 by NM-D27a (merged #2250, NOT TESTED LIVE). Rows for 3510, effect 9180 and set 386 remain | Done; any replacement is proposal (c) |
| Beam and circles (`Str-StraegisBeacon00`) | The system exists (ORIGINAL CLIENT VERIFIED). What triggered it originally: UNRESOLVED. Sequence 2834 attaches at `Center`, which the Beacon mesh lacks | No Beacon sends it now. A re-armed caster still can; the patch 019 lifespan path stays | No server trigger. NM-V10 re-arms to see it |
| Wake, pillar, sky summon (`Str-BeaconCall`, `sSkySummon`), link to Fighters, deactivate | Sets 1502-1506 and 1519 exist (ORIGINAL CLIENT VERIFIED); no trigger evidence; relay and link STRONGLY INFERRED from names and Fighter dialogs; what the summon summons is UNRESOLVED | Nothing sends them | Proposals (a) and (b), D-NM62 |
| Rotation | UNRESOLVED ([turning-creatures § 3](../registry/turning-creatures.md)) | Turns at the engine cap like any NPC | Owner, D-NM60 (section 4) |
| `Center` and `Heart` sockets | Missing on the Beacon body (NR-41c). UNRESOLVED where they were | n/a | Recorded. Any proposal that needs them needs a client patch |

## 4. Proposals and owner decisions

None is built. Each lists evidence, label, what it changes, and whether it needs a client patch. NM-D28 builds only what the owner approves.

### D-NM62 (a): relay or link to Straegis Fighters

- **What.** While a Beacon is alive, nearby Straegis Fighters gain a server-only buff (stronger, or harder to kill); killing the Beacon ends it.
- **Evidence.** Fighter dialogs in classification 212 and the "relay" shape from [beacon-encounter.md](../re/beacon-encounter.md) section 4 (STRONGLY INFERRED from names; the dev recollection SGW-H05-h1 agrees but is a recollection). The buff's size and range are RECONSTRUCTED.
- **Changes.** A new seeded effect and a link rule in the spawner; no client change needed to play the buff, no visual unless one of the cooked wake effects is reused.
- **Client patch.** No.

### D-NM62 (b): wake on aggro

- **What.** When a player enters combat range, play the wake effect (set 1502, `Str-Beaconactivate`; set 1506 `Str-Beaconheart` only if the owner wants the heart effect) once, never set 1505 (the death burst) or 1504 (deactivate), so the Beacon visibly comes alive.
- **Evidence.** Sets 1502-1506 exist (ORIGINAL CLIENT VERIFIED); only 1502 is a wake effect. What starts them is UNRESOLVED (map Kismet read by NM-D47: no trigger, [beacon-map-kismet.md](../re/beacon-map-kismet.md)), so aggro as the trigger is RECONSTRUCTED.
- **Changes.** Needs the NM-S03b aggro-cue mechanism and an established route to the client (the same open question as D-NM61). One row in the aggro table.
- **Client patch.** No, if the route in D-NM61 is established; otherwise the row waits.

### D-NM62 (c): an attack

- **What.** Only if the owner wants one: a new ability with its own effect and a readable telegraph, not 3510 and not the looping pillar.
- **Evidence.** None. "Beacons occasionally show aggression" in dialogs supports no ability, effect or anim (UNRESOLVED). The only aimable Beacon effects are `Str-BeaconWake*Beam`. Per the addendum-4 default, any telegraph is RECONSTRUCTED and needs Lomiada's review.
- **Changes.** New ability, effect and set rows (seed), a telegraph effect, tests. Recommend against shipping before (a) and (b) show whether the Beacon needs one.
- **Client patch.** No, if it reuses cooked effects; yes for a new telegraph asset.

### D-NM62 (d): passive-by-design flag

- **What.** A template flag that says "this NPC holds fire on purpose", which silences the `combat_profile_unresolved` WARN that templates 77 and 1568 now log once each at spawn.
- **Evidence.** CURRENT CIMMERIA IMPLEMENTATION: D27a made the WARN appear; it is the documented signal for a template that holds fire (`combat_profile/report.rs`).
- **Changes.** One column or table plus a check in the report; log-only, no gameplay change. Other passive fixtures could use it.
- **Client patch.** No.

**Recommendation (PROPOSAL, not a decision).** Approve (d) now, since it is cheap and removes log noise. Approve (a) and (b) for NM-D28 in that order, after the NM-V10 lab run shows the death burst and the wake sets play as expected. Do not approve (c) until (a) and (b) have been seen in the game.

### D-NM60: Beacon rotation

- **Options.** (1) Leave it: the Beacon turns at the engine cap toward its target, as today. (2) Never turn: add the Beacon body set to `ROOTED_BODY_SETS` (RECONSTRUCTED; matches the Twilla Tree rule D-NM35).
- **Evidence.** The anim tree has no locomotion and no turn clips (ORIGINAL CLIENT VERIFIED); whether the original turned it is UNRESOLVED.
- **Recommendation (PROPOSAL).** Option 2. A pillar that spins to face a player looks wrong, and an unrooted stationary body has no evidence behind it. This is the owner's call; nothing changes until it is made.
- **Client patch.** No.

Both D-NM60 and D-NM62 stay BlockedDecision (owner) in [work-packets-x6.md section 12](../work-packets-x6.md#12-decisions-raised-at-the-x6-gates) and the [README](../README.md) decision table.

## 5. NM-D28 re-scope

NM-D28 (Beacon reconstruction) builds only the D-NM62 proposals the owner approves, plus D-NM60 if option 2 is chosen. Until then it is BlockedDecision (D-NM62). It must not touch the death burst or restore set 386.

## 6. NM-V10 note

NM-V10 re-arms a selected Beacon in memory with `/gmsetmobabilityset 386` (`crates/cell-console/src/cell/console/gm/mob_ability_set.rs`) to see the beam rows, and plays one Beacon death to confirm the burst. D27a did not block it. The lab run is the first live look at any of this; until it runs, D27a and the death-burst claim stay TEST ONLY / NOT TESTED LIVE.

## 7. Documentation debt

- Whether map Kismet places the pillar on Beacons, and what starts the wake cycle, is `not-searched-exhaustively` ([beacon-encounter.md](../re/beacon-encounter.md)). A search of the compressed maps would turn proposals (a) and (b) from RECONSTRUCTED into evidence or rule them out.
- Answers the bullet above: NM-D47 searched every cooked map: no map Kismet places a Beacon or sends a Beacon set, so the triggers were most likely server-driven, STRONGLY INFERRED, and stay RECONSTRUCTED ([beacon-map-kismet.md](../re/beacon-map-kismet.md)).
