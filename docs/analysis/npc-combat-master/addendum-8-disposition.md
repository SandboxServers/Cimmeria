# Addendum 8 disposition: Jaffa faction master completion

Addendum 8 (received 2026-12-12; kept outside git and summarised here, never copied) asks for every Jaffa template to be finished as a faction, from the registry down to accepted manual UAT. This note maps each of its sections to the packets and decisions that already exist, says what is new, and lists the conflicts. The packets are in [work-packets-ad8.md](work-packets-ad8.md) (J0, J1) and [work-packets-ad8-j2.md](work-packets-ad8-j2.md) (J2). The decisions are in [addendum-8-gate.md](addendum-8-gate.md). The registry is [registry/jaffa-master-registry.md](registry/jaffa-master-registry.md).

Baseline: main at `bba7606c0` (2026-12-12). NM-U03 (#2317, `6cc67a6e6`) and NM-U16a (#2313) are merged. Ledger: 322 rows, 258 Done ([RESUME.md](RESUME.md) of 2026-12-08). The lab, lab-server and SigNoz MCPs answer ECONNREFUSED on the planning day. Labels follow [work-packets-ad7.md § 2 R8](work-packets-ad7.md#2-rules-block-r-copy-above-every-packet-brief-packet-coder-skips-claudemd).

## 1. Authority

- The addendum authorises the strategic direction: a faction-complete, original-first Jaffa. It authorises no lab run, no signing, no publishing and no deploy. Each still needs the owner's fresh yes (OD-9, then a lease) as before.
- D-NM89, D-NM91 and D-NM95 are OWNER DECISIONS (2026-12-08). Addendum 8 asks that they be kept. They are kept.
- D-NM45 (OWNER DECISION 2026-12-05, "gradual per-NPC reconstruction, original mechanisms first") settles the direction only. The group-tactics rules it leaves open are batched as D-NM104 ([gate § 3](addendum-8-gate.md)).

## 2. Section map

| Add. 8 § | Topic | Existing coverage | New in Addendum 8 | Disposition |
|---|---|---|---|---|
| 1-5 | Purpose, authority, evidence labels, non-goals | ad7 rules R1-R12; label set R8 | The faction scope (every Jaffa template, not one slice) | Adopted. The rules are in [work-packets-ad8.md § 2](work-packets-ad8.md). Section 3 goes to NM-J01/J01b; section 5 goes to NM-J02. |
| 6 | Registry: 30 fields, 11 categories | `npc/jaffa-family.md` (NM-D32, variants V1-V15), `audit/jaffa.md` (36 templates), `registry/roster-312-reconciliation.md`, C17 `registry/npc-completion.md` (239 rows, all stage 0) | One record per Jaffa template with all 30 fields; the category split; no assumption that an armour-display template fights | New [registry/jaffa-master-registry.md](registry/jaffa-master-registry.md) indexes the existing sources and links each template's C17 row. It is not a second completion table. Filled by NM-J04a/b and J1 |
| 7A | Cover routing uses the selected ability's range | `fight.rs` passes `ability_ranges(chosen)` to `route_via_cover` (CURRENT CIMMERIA IMPLEMENTATION) | The finding | NM-J22, under ARCHITECT RULING D-NM99 |
| 7B | `ranged_only` keeps hybrids out of the walk-to-cover fire gate | NM-B07b gate (D-NM7) | The finding. The addendum itself says "do not enable movement firing blindly" | The gate is unchanged in J2. Research in NM-J11 and NM-J13; owner call D-NM102 |
| 7C | Buffs, heals and deployables are misclassified as attacks | `npc_is_ranged_only` treats a def-less or `is_ranged` id as an attack | Role classification | NM-J23 (tactical profile only; the walking gate and step-back keep today's helpers until D-NM102) |
| 7D | Keep D-NM89; review its scope (body set) against a weapon or combat profile | NM-U03 `melee_wait.rs` scopes by `JAFFA_BODY_SETS` | The scope question | D-NM103 (owner). D-NM89 stays as merged until it is answered |
| 7E | `BSF_IN_COMBAT` is not a StaffRanged or StaffMelee choice | `re/player-melee-path.md` 3c and Cause 4; `worknotes/nm-d09a-smg-stance.md` | The weapon-mode lead: the client picks StaffMelee or StaffRanged from `pawn+0x3D1` (MeleeDistance), and Cimmeria never sends `onMeleeRangeUpdate` (method 22) | NM-J11 (RE), then NM-J26 (server send, ARCHITECT RULING D-NM101) |
| 7F | Cover scoring needs role, threat and reservation awareness | `cell-cover` scoring and reservations; NM-B07a band | Role weights | Wave J4, after D-NM104 |
| 7G | Same-room assist is not squad coordination | `npc_ai/assist.rs` (faction radius); `re/group-tactics-spec.md` O-6 | The finding | D-NM104 (O-6), wave J4 |
| 7H | Per-body turning, not one constant | D-NM91; NM-U16/U16a rows; NM-U17 Ready after U03 | The finding | NM-J24 re-specs NM-U17. NM-J19 researches the stepped turn |
| 7I | Dispatch is not presentation | NM-A01 `cast_trace.rs` phases; U30 (wave B) | The finding | NM-J25 links the AI decision to the cast id. Presentation phases in J3 |
| 7J | Assignments concentrate on three attacks (584, 710, 733) | `npc/jaffa-family.md` sets 4 and 390; `registry/assignment-proposals-jaffa.md` | The candidate list (§ 18) | NM-J17 inventory, then D-NM105 |
| 7K | Packet counts are not C17 | C17 rule: only a per-template dossier takes stage 1 (D-NM86) | The finding | Adopted: every report gives Jaffa C17 counts from the registry ids, never packet counts |
| 8 | Separate tactical profile, intent, movement, aim, weapon mode, action, presentation; bounded HSM plus utility plus a light coordinator; no runtime LLM | U34 and U40 (wave B, not started); `tactical_range.rs`; `melee_wait.rs` | The layer split | NM-J22 starts it (`tactical_profile.rs`). U34 and U40 are absorbed for Jaffa (§ 4) |
| 9 | Weapon modes: 9 AnimSets, JaffaAnimTree, StaffMelee {0,1,3}, StaffRanged {0,2,3}, transition clips | `nm-d09a-smg-stance.md` (rows and filter `FUN_00e7b4c0`); `re/humanoid-turn-in-place.md` | Never fire ranged from melee posture; never use clip lengths as network delays | NM-J11, then NM-J26. No clip duration enters server timing (rule in J26) |
| 10 | Staff weapon AnimTrees, attachment sockets | Not covered | Weapon placement in every state | NM-J13 (ranged) and NM-J12 (melee) record the sockets; lab check in J3 |
| 11 | Staff ranged presentation: charge, fire, projectile, impact, sounds, Muzzle socket, 1644 / 3154 | `npc/jaffa-family.md` H2 (`pfxDart`); NM-U01 | Exact KD export rows; "a missing socket is not proof of absence"; no duplicate projectile | NM-J13 |
| 12 | Staff melee (710): MeleeInfo, Melee1/Melee2, random selectors 3793-3796 | NM-U01 (Jaffa melee), NM-U02 (mix at 2 m) | Hypothesis: `randMelee` picks Melee3/4, which do not exist | NM-J12 |
| 13 | Hand2Hand, Bull 82, Hyena 92, 189, Officer 143, 144; 76 BodyComponents (35 Staff, 35 Zat, 5 Cannon, 1 extra) | NM-U14 (`worknotes/nm-u14-bull-jaffa.md`: aggro cue `xSignalRally` once per fight, swing sequence 346 names no clip) | The weapon-component inventory | NM-J14 (unarmed), NM-J15 (Zat, Cannon); D-NM106, D-NM110, D-NM111 |
| 14 | Locomotion, aim, turning, AnimTree rates | D-NM91; NM-T01 client filter; `registry/turning-humanoid.md` | "DirDegreesPerSecond is not a server turn rate"; trace the remote yaw filter | NM-J19 (root cause), NM-J24 (mechanism, values unchanged) |
| 15 | Cover: scoring terms, no cosmetic-crouch benefit, no trapped cover posture in melee | NM-B07a/b; `cover_cadence.rs`; OD-5/OD-6 | No cover pick while engaging in melee; a minimal reversible client correction if the posture route needs one | NM-J22 (no pick in melee intent), NM-J27 (release a held slot); D-NM109 (client correction) |
| 16 | Group: mobGroup, threat transfer, POI, roles, stances | `re/group-tactics-spec.md` § 6 (O-1..O-17); packets H04c-R1..R5, S1, T1 | A light encounter coordinator; no ring formation; no omniscience | D-NM104 batch, wave J4 |
| 17 | 27 armour packages; Apophis, Horus and Morgan are materials only | `registry/bindings-humanoid.md`; NM-D32 variants | A labelled visual catalogue; armour is not a level | NM-J16; D-NM107 |
| 18 | 17 ability candidates; role ladder | `registry/ability-evidence.md`; set 4, set 390 | The candidate list and per-ability fields | NM-J17; D-NM105 |
| 19 | Audio: 70 FEV, 140 FSB4; no Jaffa voice bank | NM-U36 (wave B) | "Do not fabricate a voice" | NM-J18; D-NM108 |
| 20 | 17-step attack contract; one cast id; no double damage; three viewpoints | NM-A01 cast id (`effect_seq`, `cast_scope.rs`) | Link the AI decision to the cast; the contract | NM-J25; full contract in J3 |
| 21 | Lifecycle (spawn to respawn); keep D-NM95; resolve D-NM98 | U32 death lifecycle; D-NM95; D-NM98 (d) answered 2026-12-12 | "No Jaffa-only subsystem where a shared one fits" | Adopted. D-NM98 carried in [gate § 2](addendum-8-gate.md) |
| 22 | Twelve December 7 observations | `worknotes/nm-u00*`, U01, U02, U14 | None new; all twelve are already player-reported evidence | Each maps to a packet in [work-packets-ad8.md § 1](work-packets-ad8.md) |
| 23 | Client modification rules: hashes, reproducible patch, offline check, rollback, load proof, signing gates | `feedback` rules; lab manifest rules | None beyond the existing gates | Rule R7b in the packets. Any client patch is D-NM109 or later |
| 24 | Reuse Luna's research; batch decisions; do not block foundations | Campaign registry and RE notes | A request format for more research | Research packets cite the existing note first; J2 runs without waiting for J1 except J26 |
| 25 | Phases J0-J8 | Waves A7 and B-F | The phase names | Adopted as waves J0-J8 (§ 4 below) |
| 26 | Test encounters and per-attack instrumentation fields | `detector_tests/`, `cast_trace.rs`, decision rows | The field list | NM-J25 adds the cast link; the rest in J3 |
| 27 | 42-item matrix; at least 10 runs per presentation variant | `registry/scenario-matrix.md`; V-rows | The 10-run rule | J7 V-rows (LabRequired) |
| 28 | No oscillation, path spam, reselection, target thrash; bounded scoring | `cover_cadence.rs`, `SEEK_RETRY`, `COVER_REPICK_COOLDOWN` | Oscillation by ability availability | NM-J22: intent depends on distance and kit, never on which ability is off cooldown |
| 29 | 16-point completion contract; C17 | C17; D-NM86; D-NM96 implementation matrix | None beyond C17 | Adopted. Only J7 fills C17 cells |
| 30 | Report fields; decision fields; "begin with J0" | ad7 report format | The report and decision field lists | Used in the gate and in every packet's report rule |
| 30 end | Closing lines (the source has no section 31) | — | — | — |

## 3. Conflicts and stale facts

1. **D-NM95 versus D-NM44 and Lomiada's "default off".** D-NM95 (OWNER DECISION 2026-12-08) turns engagement music on by default and supersedes the "default off" part of D-NM44. Lomiada asked for "default off". The owner's answer stands; the new events are answered (D-NM98 (d), 2026-12-12: all verified original events default on, with an off switch); the remaining configuration (which switch, which servers) is D-NM98 (a)-(c). Nothing is reverted.
2. **Moved path.** The addendum cites `crates/cell-combat/src/cell/combat/abilities/use_ability/fire.rs`. The file is `crates/cell-combat/src/cell/abilities/use_ability/fire.rs`.
3. **`fight.rs` is at the 700-line hard cap.** Any edit needs the split first: NM-J21 moves the not-fired warning and its tests out (about 105 lines).
4. **The cast id already exists.** NM-A01 mints it as the caster's `effect_seq` (`use_ability/handle.rs:529`) and logs it on four phases. What is missing is the link from the AI decision row, which NM-J25 adds. No new id is minted.
5. **`registry/assignment-proposals-jaffa-set390.md` is effectively empty** (571 bytes). NM-J14 fills set 390 evidence.
6. **`re/group-tactics-spec.md` § 6 says D-NM45 is "Not decided".** `owner-decisions.md` records D-NM45 as answered on 2026-12-05, for the direction only. Both are right about different things. D-NM104 asks the open rules.
7. **The wireclient failure matches a known flake.** Run 47985323336 on `6cc67a6e6` failed `script_session_live_db_sees_the_arrival_dialog`. Its one-second ACK pump "failed once on CI and passed on rerun" before (`docs/analysis/union-beta-e1-continuation/README.md:19`). The panic text was not read. NM-J01 reads it and decides. NM-J01b is the conditional fix.
8. **NM-U70 (deployment identity record) is still Ready.** NM-J02 adopts and re-specs it.
9. **D-NM91's measured values are the same for every body.** NM-U16 measured 20000 units/s (ORIGINAL CLIENT VERIFIED, NR-41b) and a 35° hold (RECONSTRUCTED, D-NM55) for 1380, 76, 79 and 81. "Per-body values" therefore changes no number today. NM-J24 adds the per-body mechanism with today's values. The stepped humanoid turn is more likely the AI cadence or the client's remote yaw filter than the rate (STRONGLY INFERRED, `worknotes/nm-u16-rotation.md` § implication). NM-J19 researches it.
10. **The seeded Staff Auto Attack 584 has `max_range` 0** (`abilities.sql:1452`), so its range is `NPC_ATTACK_RANGE` 30 m. NM-J22's band change is therefore tested with fixture defs, and it changes what the seeded Jaffa does only in two places: a band pick when it is nearer than 15 m, and no cover pick inside melee reach.
11. **README row for NM-U17** still says "BlockedDependency on NM-U03". U03 is merged; NM-J03 corrects the row.

## 4. Absorbed and superseded packets

ARCHITECT RULING D-NM100 ([gate § 1](addendum-8-gate.md)). For Jaffa templates only:

| ad7 packet | Status before | Now |
|---|---|---|
| NM-U17 per-body turn | Ready (U03 merged) | Superseded by NM-J24 (same goal, re-specced with today's values) |
| NM-U34 tactical versus presentation stance | wave B, not started | Absorbed by NM-J22 (tactical layer) and NM-J26 (weapon mode) |
| NM-U40 tactical profile schema | wave B, not started | Absorbed by NM-J22 and NM-J23 |
| NM-U43 hybrid combat, Jaffa first | wave C, not started | Absorbed by J3 |
| NM-U44 group plan | wave C, not started | Absorbed by J4, after D-NM104 |
| NM-U51 Jaffa family pass | wave E | Absorbed by J6 and J7 |
| NM-U70 deployment identity record | Ready | Absorbed by NM-J02 |

U34, U40 and U44 stay open for the other families; their specs should reuse `tactical_profile.rs` when they are written.

## 5. December 7 observations

| Observation (player-reported, 2026-12-07) | Packets |
|---|---|
| Staff ranged sometimes has no animation | J11, J13, J26, J3 |
| Attack sounds intermittent | J13, J18, J3 |
| Animation, sound and damage out of sync | J25, J3 |
| Projectile visible, attack inconsistent | J13, J25 |
| Jaffa do not reliably use cover | J22, J27, J4 |
| Jaffa fire while in melee posture | J11, J26 |
| Staff melee animation missing or unreliable | J11, J12, J26 |
| Damage with no visible melee | J12, J25 |
| Player hit reactions inconsistent | U31 (wave B), J3 |
| Bull Jaffa uses a rally gesture | J14, D-NM111 |
| Turning slow and stepped | J19, J24 |
| Combat not polished or tactical | J4, J7 |
