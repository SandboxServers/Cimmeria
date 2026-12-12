# Addendum 8 gate: decisions for the Jaffa faction campaign

Decisions raised by Addendum 8 ([disposition](addendum-8-disposition.md)), numbered from D-NM99. D-NM99, D-NM100 and D-NM101 are ARCHITECT RULINGS and unblock J2. D-NM102 to D-NM111 are owner decisions, marked BlockedDecision. They are batched so the owner answers each batch once, when its evidence is ready (§ 4). Each owner item uses the Addendum 8 § 30 fields: question, evidence, current state, recommendation, alternatives, consequences, templates, test evidence. The architect does not ask the owner; the orchestrator does.

Settled and not reopened: D-NM89 (melee only inside reach), D-NM91 (per-body turn values) and D-NM95 (engagement music on by default), all OWNER DECISIONS of 2026-12-08; D-NM45 direction (OWNER DECISION 2026-12-05, gradual per-NPC reconstruction, original mechanisms first).

## 1. Architect rulings

| Id | Ruling | Why | Packets |
|---|---|---|---|
| D-NM99 | An NPC's tactical intent depends on its kit and its distance, never on which ability is off cooldown. The cover step reads the intent's band. A hybrid beyond its melee reach engages at range and keeps the ranged band (NM-B07a); inside its melee reach it engages in melee, asks for no cover slot and gives up a held one. Pets keep today's inputs. The walking fire gate is unchanged (D-NM102). | Addendum 8 § 7A, § 8, § 15, § 28 ask for exactly this split, and it follows D-NM89. It changes no seed and no wire message. | NM-J22, J23, J27 |
| D-NM100 | For Jaffa templates, Addendum 8 packets supersede NM-U17 (by J24), absorb NM-U34 and U40 (by J22, J23, J26), U43 (J3), U44 (J4), U51 (J6, J7) and U70 (J02). The ad7 rows stay open for the other families. | One owner per concern; no competing Jaffa system (Addendum 8 § 21, § 24). | NM-J03 records it |
| D-NM101 | Sending `onMeleeRangeUpdate` (client method 22) for NPCs is in scope without an owner decision: it is an existing message with an existing handler, and legacy sent it only when `meleeRange != 0` (`SGWBeing.py:509-510`; the default is 0 at `:224`, so whether an NPC ever sent it is UNRESOLVED; EARLIEST LEGACY DATA; NX-07). The value and timing wait for NM-J11. | Server-authoritative, no client patch, no new opcode (project rule). | NM-J26 |

## 2. Carried owner questions (open at J0, answered 2026-12-12; restated with the § 30 fields)

### 2.1 D-NM98 (d) New engagement music events: on by default, or one at a time

- **Question:** when NM-U63 adds more of the original music events (a reset cue, others from the original list), should each (i) be on by default behind the same server switch as the existing music, or (ii) ship off and be enabled one at a time after approval? Parts (a)-(c) (which switch, which servers, the V15 precondition) are in [addendum-7-gate.md](addendum-7-gate.md).
- **Evidence:** D-NM95 (OWNER DECISION 2026-12-08) turned the built music on; the events exist in the original client (ORIGINAL CLIENT VERIFIED for the names, `re/` music notes).
- **Current:** ANSWERED 2026-12-12 (owner): ALL verified original music events default on, with an off switch; original assets only; no invented music. NM-U63 is unblocked once its spec is written.
- **Recommendation (architect):** (i), behind `CIMMERIA_ENGAGE_MUSIC`; the owner chose (i) for all verified events.
- **Alternatives:** (ii) one at a time (not chosen).
- **Consequences:** (i) one switch and one test per event; (ii) one approval per event.
- **Conflict to keep in view:** Lomiada asked for "default off"; D-NM95 supersedes that part of D-NM44 (disposition § 3 item 1).
- **Templates:** every engaging NPC, Jaffa included. **Test evidence:** NOT TESTED LIVE; V15 is the lab row.

### 2.2 NM-D46b ScavDog chase correction

- **Question:** which ScavDog chase correction to apply ([addendum-7-gate.md](addendum-7-gate.md) owner-ask item 6; § 6.3 and § 27 of Addendum 7; [owner-decisions.md](owner-decisions.md) item 10).
- **Evidence:** NM-U16a (#2313) measured ScavDog 76 chasing (first step tick 15, launch tick 31/41); the tick-11 corner is UNRESOLVED ([nm-u16-rotation.md](worknotes/nm-u16-rotation.md) § (d)).
- **Current:** ANSWERED 2026-12-12 (owner): raise the ScavDog server speed to the run reference and fix the stale route goal; no global AI frequency change. Not Jaffa scope.
- **Recommendation:** unchanged from the earlier gate. **Templates:** 76. **Test evidence:** TEST ONLY rows (U16a).

### 2.3 D-NM92 and D-NM93 Ashrak look and Health

- **Question:** D-NM92: replace the base-part look with the documented `AR_G_Ashrak` reconstruction. D-NM93: Ashrak Health and encounter balance.
- **Evidence and current:** NM-U10 paper. ANSWERED 2026-12-12 (owner): investigate all four Ashrak items (underwear template, hit reaction, Health, leash) and fix what the data proves. Not Jaffa scope; carried. **Packets:** NM-U11, U12.

## 3. New owner decisions

### D-NM102 Hybrid fire while walking to cover (Addendum 8 § 7B)

- **Question:** may a hybrid NPC (Staff Jaffa: 584 and 710) fire its ranged attack while walking to a cover slot, as a ranged-only NPC does (NM-B07b), or only from standing?
- **Evidence:** the gate allows it only for `ranged_only` NPCs that face the target with line of sight (CURRENT CIMMERIA IMPLEMENTATION, `fight.rs`). Whether the original Jaffa fired while moving is UNRESOLVED: the StaffRanged set has walk and run clips and BlendByAim/AimOffset nodes (ORIGINAL CLIENT VERIFIED for the nodes), which allows but does not prove it. Addendum 8: "do not enable movement firing blindly".
- **Current:** hybrids never fire while walking to cover.
- **Recommendation:** decide after NM-J11 and J13 and one J3 lab row: allow it only when the client plays a StaffRanged aim while moving, otherwise keep today's rule.
- **Alternatives:** (a) keep today's rule; (b) allow for every hybrid that faces its target.
- **Consequences:** (b) without evidence risks "fires in melee posture" from a moving pose.
- **Templates:** V1, V2, V4 (staff Jaffa). **Test evidence:** none yet.

### D-NM103 Scope of D-NM89: body set or weapon profile (§ 7D)

- **Question:** D-NM89 applies to non-pet NPCs with a Jaffa body set (`melee_wait.rs`). Should it instead apply to NPCs whose weapon or combat profile is a staff (any body), keeping the pet exception?
- **Evidence:** NM-U03 scoped by body set (ARCHITECT RULING in ad7 § 4.14). Goa'uld bodies on the same sets 4 and 5 keep D-NC4.
- **Current:** body set scope, merged (#2317).
- **Recommendation:** keep the body-set scope until a staff inventory of the non-Jaffa templates says which carry a staff; then move to a weapon-profile scope. No packet produces that inventory yet (J14 and J15 cover the Jaffa variants, Zat and Cannon), so this decision is not ready to ask.
- **Alternatives:** (a) body set forever; (b) weapon profile now.
- **Consequences:** (b) changes Goa'uld behaviour on sets 4 and 5.
- **Templates:** Jaffa V1-V4, Goa'uld on sets 4 and 5. **Test evidence:** U03 unit tests (TEST ONLY).

### D-NM104 Jaffa group rules from D-NM45 (§ 16)

- **Question:** which group rules apply to Jaffa squads. Items from [re/group-tactics-spec.md](re/group-tactics-spec.md) § 6 (marked "Not decided" there):
  - O-6 assist: by `mobGroup` plus threat transfer (the original interfaces `onGroupMateEnteredCombat`, `onGroupMateThreatTransfer`), instead of today's same-room faction-radius assist (`npc_ai/assist.rs`)?
  - O-9 share POI and hearing inside the group, limited to what a member perceived (no omniscience)?
  - O-12 squad-affinity spread: limit the RECONSTRUCTED spread (weight 0.2, radius 2.0, any faction, `scoring.rs:285-287`) to the NPC's own group?
  - O-1 frontline and O-2 flanker roles (ranged soldiers in groups of three or more), only for templates whose current kit makes them soldiers (B14 found no named roles; spec § 6)?
  - O-4 defensive stance by group state.
- **Evidence:** the interfaces are named in the original entity definitions (ORIGINAL CLIENT VERIFIED for the names); their server logic is RECONSTRUCTED.
- **Current:** faction-radius assist; spread for any faction; no roles.
- **Recommendation:** O-6 yes; O-9 yes, limited; O-12 own group only; O-1 and O-2 only for kit-qualified templates, listed per template in J6 as PROPOSAL; O-4 later.
- **Alternatives:** keep today's assist; adopt all.
- **Consequences:** O-6 changes who joins a fight; J4 is sliced from the answer. No ring formation, and no NPCs all sent to one player position (Addendum 8 § 16).
- **Templates:** every placed Jaffa squad (J04 rows). **Test evidence:** none yet.

### D-NM105 Jaffa role ladder and ability kits (§ 18)

- **Question:** which candidate abilities (1482, 1652, 1654, 1676, 1679, 1691, 1695, 1724, 1833, 1859, 2327, 2329, 2330, 2332, 2333, 2445, 2449) go to which Jaffa role (soldier, guard, ranged specialist, melee specialist, heavy, lieutenant, captain, royal guard, officer, elite, boss)?
- **Evidence:** NM-J17 note (pending). Today the faction uses 584, 710 and 733 only (CURRENT CIMMERIA IMPLEMENTATION).
- **Recommendation:** answer per role from the J17 table; original assignments first, RECONSTRUCTED ones flagged.
- **Consequences:** seed changes in J6; each new ability needs a presentation check in J7.
- **Templates:** J04 rows by role. **Test evidence:** none yet.

### D-NM106 Alternative weapons: Zat and Cannon (§ 13)

- **Question:** do any Jaffa templates get a Zat or Cannon weapon component, and which variants?
- **Evidence:** WP-Jaffa has 35 Zat and 5 Cannon components; Cannon 2A-5A have null meshes (ORIGINAL CLIENT VERIFIED per the addendum; NM-J15 confirms).
- **Recommendation:** only complete variants, only where an original template used them.
- **Templates:** J15 table. **Test evidence:** none yet.

### D-NM107 Reconstructed armour configurations (§ 17)

- **Question:** approve the RECONSTRUCTED armour combinations NM-J16 lists for templates whose original look is unknown.
- **Evidence:** NM-J16 catalogue (pending). Armour complexity is not a level indicator (Addendum 8).
- **Recommendation:** approve per template from the catalogue; original combinations need no approval.
- **Templates:** J16 table. **Test evidence:** visual lab check in J7.

### D-NM108 No Jaffa voice bank (§ 19)

- **Question:** the client ships no Jaffa voice bank. Should Jaffa stay voiceless in combat, or reuse an existing generic human vocal set?
- **Evidence:** NM-J18 (pending); Addendum 8 says "do not fabricate one".
- **Recommendation:** voiceless; no reuse unless the original data assigned one.
- **Consequences:** reuse would be RECONSTRUCTED audio identity. **Templates:** all Jaffa. **Test evidence:** none yet.

### D-NM109 Cover posture client correction (§ 15)

- **Question:** if NM-J11 or a J3 lab row shows the client has no route to a cover posture for NPC bodies (there is no BlendByCover node), may the campaign build a minimal, reversible client correction?
- **Evidence:** no BlendByCover node in JaffaAnimTree (ORIGINAL CLIENT VERIFIED per the addendum); OD-5 and OD-6 are open on related client work.
- **Recommendation:** decide after evidence; until then no cover benefit from a cosmetic crouch and no client patch.
- **Consequences:** any patch follows R7b (hashes, generator, offline check, rollback, load proof, signing gate).
- **Templates:** cover-using Jaffa. **Test evidence:** none yet.

### D-NM110 Template 189 weapon and Ra unarmed officers 143 and 144 (§ 13)

- **Question:** give 189 (staff set, no staff) a staff component; keep 143 (Ra Officer) and 144 (Ra Jaffa) on fists or give them weapons?
- **Evidence:** NM-J14 (pending); `npc/jaffa-family.md` V3 and V9.
- **Recommendation:** follow the original data J14 finds; where none exists, keep today's look and label it.
- **Templates:** 189, 143, 144. **Test evidence:** none yet.

### D-NM111 Bull Jaffa rally gesture (§ 13, § 22)

- **Question:** the Bull Jaffa (82) plays a one-time aggro cue `xSignalRally` (set 792) at the start of each fight. Keep the cue, drop it for 82, or drop it for set 390?
- **Evidence:** the server sends sequence 1845 once per fight (CURRENT CIMMERIA IMPLEMENTATION, [nm-u14-bull-jaffa.md](worknotes/nm-u14-bull-jaffa.md)); the player reports a rally gesture "when attacking"; whether it shows on every swing is UNRESOLVED (U14 question 2).
- **Recommendation:** decide after NM-J14 Q2 and a player re-test; if the gesture is the cue, keep it at fight start only (it is a cue, not the standard attack).
- **Templates:** 82 and the other set-390 Jaffa. **Test evidence:** server send trace only.

## 4. Batches (orchestrator asks each batch once)

| Batch | Items | Ask when |
|---|---|---|
| 1 | none: D-NM98 (d), NM-D46b, D-NM92, D-NM93 answered 2026-12-12 (§ 2) | — |
| 2 | D-NM104 | now: the evidence is the existing spec; J4 waits on it |
| 3 | D-NM102, D-NM103, D-NM110, D-NM111 | after J11, J13, J14 merge (J1a); D-NM102 also needs one J3 lab row, D-NM111 a player re-test, and D-NM103 waits until a packet inventories the non-Jaffa staff templates (none is assigned) |
| 4 | D-NM105, D-NM106, D-NM107, D-NM108 | after J15-J18 merge (J1b, J17) |
| 5 | D-NM109 | only if a J3 lab row shows the need |
