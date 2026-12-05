# NM-O02: first-hit encounter ownership design

**DOCS ONLY / NOT TESTED IN GAME.** Design for the owner; no code, seed or wire change. Type: explanation and design. Audience: the owner (batch in section 9) and the NM-O03 implementer. Last updated 2026-12-05.

Companions: [re/encounter-ownership.md](../re/encounter-ownership.md) (NM-O01, the evidence; "O01" below), [work-packets-x6.md section 11](../work-packets-x6.md#11-nm-o02-encounter-ownership-design) (this spec), [addendum-5-disposition.md](../addendum-5-disposition.md#3-the-20-decisions) (D-NM36, D-NM37), [owner-decisions.md](../owner-decisions.md) (AD5-1), [docs/gameplay/npc-ai.md](../../../gameplay/npc-ai.md#tapping-system-kill-credit).

Labels: OWNER DECISION D-NM36/37 (2026-12-05) is the owner's answer. Everything else carries the O01 label (ORIGINAL CLIENT VERIFIED, STRONGLY INFERRED, UNRESOLVED, CURRENT CIMMERIA IMPLEMENTATION) or **PROPOSAL** (this packet's suggestion, RECONSTRUCTED at best, not evidence). The original server code is lost, so every original-server rule below is at most STRONGLY INFERRED. Nothing here was tried in the game or the lab.

## 1. The rule

The first successful eligible damaging hit on an NPC owns the encounter. Other players may keep attacking. Damage share and the last hit never steal ownership, kill credit or loot. OWNER DECISION D-NM36 (2026-12-05).

The original data fits this shape: one `tappedEntity` next to separate damage lists (O01 step 1, STRONGLY INFERRED). It does not prove first-hit over most-damage (O01 step 6, UNRESOLVED); the owner chose.

## 2. Eligibility

| Question | Rule | Label |
|---|---|---|
| Who can own | A player, or the player who owns a pet, summon or deployable (the owner is recorded, not the pet) | OWNER DECISION D-NM36 (first eligible hit); the pet-owner mapping follows today's credit: CURRENT CIMMERIA IMPLEMENTATION (`pets/registry.rs` 267) |
| What counts as a hit | An ability or effect that applied a health or focus change greater than zero to the NPC | STRONGLY INFERRED (`addToDamageTracking` carries health and focus amounts) |
| What does not own | Misses, full resists, heals, buffs, zero-damage abilities | PROPOSAL; O01 marks these UNRESOLVED; batch items 11 and 12 |
| NPC attackers | Never own (NPC-only kills already pay nothing, #1009) | CURRENT CIMMERIA IMPLEMENTATION for today; PROPOSAL for the rule; batch item 15 |

## 3. State

| Field | Meaning | Source |
|---|---|---|
| `tappedEntity` | The owner. `INT32`, `CELL_PUBLIC`, default 0 | ORIGINAL CLIENT VERIFIED (`SGWMob.def` 228-245) |
| `tappedSquad` | The owner's squad id at the tap, or 0 | same; meaning STRONGLY INFERRED |
| `tappedSquadMembers` | The squad's members, refreshed by the squad (`onTappedSquadUpdate`) | same; STRONGLY INFERRED |

These stay on the server and never reach a client: `CELL_PUBLIC` is not a client flag, and the client reads no tap property (O01 step 2; STRONGLY INFERRED, strings only). Id kind: entity id at the tap, character DBID for loot eligibility, because legacy loot lists held DBIDs (O01 step 3, EARLIEST LEGACY DATA). PROPOSAL; the original is UNRESOLVED; batch item 17.

## 4. Four separate things

| Thing | Answers | Where it lives | Writes the others? |
|---|---|---|---|
| Threat | Who the NPC attacks | `crates/cell-combat/src/cell/combat/threat/aggro.rs` (`generate_threat`) | No |
| Current target | Who the NPC is hitting now | the NPC's AI state | No |
| Damage contribution | Who did how much (a record; it does not drive credit, PROPOSAL; the original use is UNRESOLVED) | new, mirrors `addToDamageTracking` (`entityDamageList`, `squadDamageList`, `totalDamageTaken`) | No |
| Ownership | Who gets credit, XP and loot | `tappedEntity`, `tappedSquad` | No |

Each is declared separately in the original (ORIGINAL CLIENT VERIFIED, declared; STRONGLY INFERRED, used separately). Threat flipping to a second player never moves ownership, and ownership never changes who the NPC attacks. This is the owner's request (addendum 4 section 10, OWNER DECISION D-NM36).

## 5. What ownership gates

Today ownership is the final blow (O01 step 5, CURRENT CIMMERIA IMPLEMENTATION). One row per change for NM-O03:

| Gate | Today | Target | Label for the target |
|---|---|---|---|
| Kill credit | `credited_player` is the killer or the killer's pet owner (`kill_credit.rs` 62, 104-114, 209) | the owner, or a member of the owner's squad (who counts after a join or leave: batch items 1 and 2) | OWNER DECISION D-NM36; squad part STRONGLY INFERRED |
| XP | The killer alone, scaled for pets (`death/side_effects.rs` 95, 302-340) | the owner, or the squad through a per-member award (`awardSquadXP` shape) | STRONGLY INFERRED; the split is batch item 4 |
| Loot | One shared corpse list, first come first served (`loot_lists.rs` 1-11, 19-46; take at `interactions/loot/mod.rs` 118-148) | per-player eligibility: the owner, or the squad per squad loot mode (Round Robin or Free For All) | STRONGLY INFERRED (`spawnLoot` player and squad lists, `onSquadLooterResponse`) |
| Quest credit | `EntityDeath` raised for the credited player only (`kill_credit.rs`; `event_dispatch/lifecycle/mod.rs` 189) | the owner and the owner's squad (batch items 1 and 2); others per batch item 3 | STRONGLY INFERRED (feedback 136/137 test the tapped players) |
| Tapper's aggression override | none | a timed per-player override for the tapped squad (`onOverrideAggressionToTappedEntities`); needs NM-O04's answer on whether the client colours by it | ORIGINAL CLIENT VERIFIED (the calls); link UNRESOLVED |
| Squad loot mode | stored and broadcast, never read by loot (`squad/registry.rs` 14-40) | read by the loot gate above | CURRENT CIMMERIA IMPLEMENTATION; target PROPOSAL |

The health-bar colour for "owned by someone else" is NM-O05 (D-NM38), not this packet.

## 6. Exceptions (D-NM37)

Exceptions are explicit per encounter, with evidence and a test. Power never makes an exception: a boss is not exempt because it is a boss. Ordinary enemies keep first-hit. OWNER DECISION D-NM37 (2026-12-05). No flag in the original defs exempts an NPC (O01 step 6, UNRESOLVED), so the mechanism is a reconstruction.

Shape (PROPOSAL, RECONSTRUCTED): a seed table `resources.encounter_ownership_exception`.

| Column | Meaning |
|---|---|
| `template_id` (PK) | the NPC template |
| `mode` | `shared`: every eligible attacker is credited; `scripted`: the encounter script names the credit |
| `evidence` | citation for why this encounter is an exception |

Each row needs its evidence citation and a test. **No row exists until the owner approves one.** NM-O03 ships the table empty (the seed lives under `db/resources/`, no `db/scripts` migration). Candidate exceptions that surface later enter through the batch, one at a time.

## 7. Edge cases (addendum 4 section 10.3)

One row per O01 step 6 row. "Owner?" is yes where the owner must answer (section 9 item in brackets).

### Answered by the original data

| Case | Proposed rule | Label | Owner? |
|---|---|---|---|
| Ownership separate from threat | Separate state, section 4 | ORIGINAL CLIENT VERIFIED (declared); STRONGLY INFERRED (used) | No |
| Group and party membership | Tap records one entity, one squad and its members | STRONGLY INFERRED | Join and leave: yes [1, 2] |
| Group changes | The squad pushes its member list to the mob | STRONGLY INFERRED | yes [1, 2] |
| Loot access | Per-item player and squad lists; Round Robin or Free For All | STRONGLY INFERRED | No for the shape; yes for non-owners [3] |
| Loot visibility | Per-player loot display, filtered on the server | ORIGINAL CLIENT VERIFIED (per-player call); EARLIEST LEGACY DATA (filtering) | No |
| Mission (quest) credit | Tapped players on a step | STRONGLY INFERRED | yes [3] |
| Mission-only loot | Mission loot (`INT_MissionLoot`) to the tapped players | ORIGINAL CLIENT VERIFIED (flags, methods); STRONGLY INFERRED (who) | yes [3] |
| Experience | Per-member squad XP | STRONGLY INFERRED | yes [4] |
| Focus damage | Counts as a hit | STRONGLY INFERRED | No |
| What the tapper's client sees | Timed aggression override only; no tap property | ORIGINAL CLIENT VERIFIED (calls, flags); link STRONGLY INFERRED | No (NM-O04/O05) |
| Encounter reset | Reset clears ownership and damage tracking (`clearDamageTracking`) | STRONGLY INFERRED (exists); trigger open | yes [8] |

### Open: the original is silent

| Case | Proposed rule | Label | Owner? |
|---|---|---|---|
| First hit versus most damage | First hit | OWNER DECISION D-NM36 | Done |
| Simultaneous first hits | The hit the cell processes first (no tiebreak rule; batch item 10, recommendation b) | PROPOSAL; UNRESOLVED | yes [10] |
| Misses, resists, zero damage | Do not own | PROPOSAL; UNRESOLVED | yes [11] |
| Debuffs, healing, support | Do not own | PROPOSAL; UNRESOLVED | yes [12] |
| Damage over time, area attacks | A tick that deals damage owns; the DoT's caster is the attacker | PROPOSAL; UNRESOLVED | yes [13] |
| Pets, summons, deployables | The player owner | CURRENT CIMMERIA IMPLEMENTATION; original UNRESOLVED | yes [14] |
| NPC versus NPC | NPCs never own | PROPOSAL; UNRESOLVED | yes [15] |
| Owner death, disconnect, out of range, leash, expiry | Section 9 items 5 to 9 | UNRESOLVED | yes |
| Respawn | Same entity, ownership cleared with threat and loot (today `npc_respawn/mod.rs` 210-219) | CURRENT CIMMERIA IMPLEMENTATION; original UNRESOLVED | No |
| Id kind | Entity id at tap, DBID for loot | PROPOSAL; UNRESOLVED | yes [17] |
| Bosses and special encounters | Section 6 | OWNER DECISION D-NM37 | Done; rows later |
| Abuse (tag-and-run, tagging for a friend) | none proposed beyond item 16 | UNRESOLVED | yes [16] |
| Condition handler 1301 | Not searched (cooked paks) | UNRESOLVED | No |

## 8. Docs drift

`docs/gameplay/npc-ai.md` line 738 said "Tapping (kill credit) DONE". The code has no tap state (O01 step 5, CURRENT CIMMERIA IMPLEMENTATION). This packet corrects that row to "Not implemented; design in `docs/analysis/npc-combat-master/design/encounter-ownership.md` (NM-O02), implementation NM-O03". The sentence at line 424 ("loot runs without any tap check") stays; it is true.

## 9. Owner sub-decision batch (D-NM63, AD5-1)

BlockedDecision (owner). NM-O03 does not start until these are answered. No rule the original does not support is implemented before then (addendum 5 section 2.7). Each item: options, then a recommendation (PROPOSAL, not a decision).

1. **Group join after the tap.** A player joins the owner's squad after the tap. (a) Joins the credit set. (b) Never; the squad at the tap is frozen. (c) Joins if they also dealt damage. Recommend (a): the original pushes member updates to the mob (`onTappedSquadUpdate`, STRONGLY INFERRED).
2. **Group leave after the tap.** A member leaves. (a) Loses credit at once. (b) Keeps credit for this kill. (c) Keeps it only if they dealt damage. Recommend (a), matching item 1.
3. **Quest credit for non-owners.** Players attacking but not in the owner's squad. (a) No credit. (b) Credit if they dealt damage. (c) Credit if on the step and in range. Recommend (c), because mission kill steps are the player complaint most likely here.
4. **XP split.** (a) Owner only. (b) Squad members split, per member as `awardSquadXP` suggests. (c) Owner and squad full XP each. Recommend (b).
5. **Owner death.** (a) Ownership stays. (b) Passes to the squad. (c) Releases. Recommend (a) while the NPC is still engaged, to stop a death-and-steal.
6. **Owner out of range.** (a) No effect. (b) Releases after a timeout. (c) Releases at a distance. Recommend (b); give the number in item 9.
7. **Disconnect.** (a) Treat as death. (b) Release after the same timeout as item 6. (c) Hold for a short grace period. Recommend (b).
8. **Leash and reset.** When the NPC resets to its spawn, ownership (a) always clears, (b) clears only when the whole threat table is empty. Recommend (a).
9. **Ownership expiry time.** (a) No expiry (release only by items 5 to 8). (b) One timeout in seconds with no owner damage or presence, from a seed. No original value is known. Recommend (b) with a 30 second starting value (PROPOSAL, tunable from a seed).
10. **Simultaneous first hits.** (a) Lowest entity id. (b) The hit processed first by the cell. (c) Random. Recommend (b); it needs no extra rule.
11. **Misses and zero damage.** (a) Do not own. (b) A miss owns once it aggros the NPC. Recommend (a).
12. **Heals and buffs.** (a) Do not own. (b) Own if the support target is in combat with the NPC. Recommend (a), since the first hit rule says damaging.
13. **Damage over time and area attacks.** (a) The caster owns from the first damaging tick. (b) DoTs do not tap. Recommend (a).
14. **Pets, summons, deployables.** (a) Player owner. (b) Never. Recommend (a), as today.
15. **NPC versus NPC.** (a) NPCs never own. (b) An NPC attacker holds ownership until a player hits. Recommend (a).
16. **Tag-and-run abuse.** (a) None beyond items 6 and 7. (b) Require a minimum damage share to keep credit. Recommend (a) until live play shows abuse.
17. **Id kind.** Entity id at the tap and DBID for loot (the recommendation, section 3), or DBID throughout. Recommend the first.

Doing nothing on items 1 to 9 keeps the section 5 gates unwired; NM-O03 cannot be specified without them.

## Not tested

Nothing here was tried in the game or the lab. Every PROPOSAL is a suggestion for the owner, not a verified or decided rule.
