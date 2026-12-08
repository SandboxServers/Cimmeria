# NPC combat master: addendum 7 decisions, owner batch and UAT gate

> Type: reference (decisions and gate status). Audience: orchestrator, owner, reviewers. Last updated 2026-12-08 (owner answers D-NM89, D-NM91, D-NM95 recorded; D-NM98 raised); gate status as at `ecb15108a` (release v2026-12-07.1). Source: Lomiada's final consolidated addendum 7, §§ 27 and 30, read as data. Companions: [addendum-7-disposition.md](addendum-7-disposition.md), [work-packets-ad7.md](work-packets-ad7.md), [owner-decisions.md](owner-decisions.md).

Nothing here grants lab, lease, signing, publication, release or deployment authority. The orchestrator asks the owner; the architect does not. NM-L07a copies the decisions below into [README.md](README.md) and [owner-decisions.md](owner-decisions.md) after PR #2297 merges; until then this file is their record.

## Decisions raised by addendum 7

| Id | Question | Status | Reason | Unblocks |
|---|---|---|---|---|
| D-NM89 | Jaffa hybrid policy inside melee reach. D-NC4 (OWNER DECISION 2026-11-27) lets an NPC fall through to a ranged ability while its melee ability cools. Options: (a) keep the fall-through; (b) a non-pet NPC inside reach that knows a melee ability waits for it, no ranged fallback; (c) ranged only after the melee ability has been unavailable longer than X s. | **OWNER DECISION (D-NM89, 2026-12-08): melee only inside reach.** Inside its melee reach a Jaffa uses melee even while the melee ability cools, and it does not fire ranged. This amends D-NC4 for Jaffa bodies. The new Jaffa projectile (584, presentation 1644 / 3154) is kept at range. ARCHITECT RULING (D-NM89 scope, 2026-12-08): "Jaffa" means a non-pet NPC whose body set is `BS_JaffaMale.BS_JaffaMale` or `BS_JaffaFemale.BS_JaffaFemale`. "Uses melee while it cools" is read as "stays on melee and swings again when the cooldown ends". Cooldowns are not bypassed. Goa'uld set-4 and set-5 bodies and pets keep D-NC4. | D-NC4 is an owner decision, so the change is the owner's. The U01/U02 rows show 584 launched six times inside reach at 2 m (CURRENT CIMMERIA IMPLEMENTATION); U02's 710 count of one is a harness undercount (review a7-owner-1) | NM-U03 (Ready, [spec § 4.14](work-packets-ad7.md#414-nm-u03-a-jaffa-in-melee-reach-waits-for-its-melee-swing-d-nm89)) |
| D-NM90 | Rotation method. | ARCHITECT RULING (2026-12-07) | No global constant raise (§ 6.2). Measure the row shape per body; per-body turn profiles; yaw coupled to travel heading per NM-T01 and NM-T04; navigation and aim yaw apart only where the humanoid tree supports it. | NM-U16, U17 |
| D-NM91 | Per-body turn and movement profile values (turn rate, hold, ramp per body class). | **OWNER DECISION (D-NM91, 2026-12-08): per-body values.** Turn values are set per body from the NM-U16 and U16a turn-row measurements ([nm-u16-rotation.md](worknotes/nm-u16-rotation.md)). `NPC_TURN_RATE_UNITS_PER_SEC` is not changed globally (R12, D-NM90). Values without a client source stay labelled RECONSTRUCTED. | Values without a client source are RECONSTRUCTED and consequential, so the owner chose the method | NM-U17 (now BlockedDependency on NM-U03 only) |
| D-NM92 | Ashrak appearance: replace the base-part look with a documented `AR_G_Ashrak` reconstruction, for the template(s) named. Revisits OD-2 (2026-12-05, "research first, keep the look") now that the research exists. | BlockedDecision (owner), asked with the NM-U10 paper | Appearance is a consequential reconstructed choice (§ 4.15) | NM-U11 |
| D-NM93 | Ashrak Health and encounter balance. | BlockedDecision (owner), asked with the NM-U10 paper | Balance values are consequential (§ 17.1) | NM-U12 |
| D-NM94 | ScavDog drool trigger. The proposal and its provenance: ARCHITECT RULING after NM-U05. A client-side route also needs OD-5 (package edit) and OD-6 (publication). | BlockedDependency (NM-U05), then per route | Drool emitters exist unbound (NM-D49) | NM-U20 |
| D-NM95 | Engagement music on (`CIMMERIA_ENGAGE_MUSIC=1`) for the next prepared consolidated UAT and for V15. | **OWNER DECISION (D-NM95, 2026-12-08): yes, default ON.** The next test build includes the original engagement music (#2156, #2182, #2222), on by default. Original assets only, no invented music, and a setting turns it off. **Conflict, flagged:** D-NM44 (2026-12-05) and Lomiada's addendum 7 text both say "default off", and the addendum asks for an approved configuration first. This owner answer is the decision and supersedes the "default off" part of D-NM44; its other parts (original music only, #2182 validated) stand. How it is configured is open: D-NM98. | § 19 requires it for the next UAT; enabling it on a deployed server is an owner call | NM-U63 (BlockedDecision, D-NM98 (d); re-spec § 4.15 not written); V15 still needs OD-9; U74 still needs the § 30 gate; the default flip waits on D-NM98 (NM-U63a) |
| D-NM96 | Implementation matrix (`registry/implementation-matrix.md`, the § 26 fields) sits beside C17, not in place of it. C17 stays 0 of 239 until each cell's contract is met with client evidence and build identity (D-NM86). | ARCHITECT RULING (2026-12-07) | § 26 asks for both; C17's contract is unchanged | NM-L07b |
| D-NM97 | The § 30 gate is adopted: no consolidated owner UAT is requested until every item below is met or has an explicit owner disposition. | ARCHITECT RULING (2026-12-07) | § 30 | NM-U73, U74 |
| D-NM98 | Engagement music configuration under D-NM95. (a) Which setting turns it off: the existing server switch `CIMMERIA_ENGAGE_MUSIC` (read once at cell start, so it applies to the whole server), the client's own music volume (`Event_Option_MusicVolume`, a player setting that needs no patch), or a new per-player server toggle. (b) Where "default on" applies: every deployed server (colo), the next test build only, local developer servers, the lab. (c) Whether the NM-H03c precondition, "off until a lab probe proves the client handles the sends" (the `crates/server/src/main.rs` env table), is waived by D-NM95 or still met first by a V15 run. (d) Your D-NM95 answer turns on the engagement music that is already built (#2156, #2182, #2222). NM-U63 would later add more of the original music events (for example a reset cue, or other cues from the original list), using only the original client music. When each of these new events lands, should it (i) be on by default and follow the same off setting as the existing music, or (ii) ship switched off and be turned on one at a time after you approve each? RECOMMENDED by the architect, not decided: (a) keep `CIMMERIA_ENGAGE_MUSIC=0` as the server's off switch and point players at their music volume; (b) every server; (c) V15 runs before the next test build ships; (d) (i), on as each one lands, behind the same server switch `CIMMERIA_ENGAGE_MUSIC`, with no new switch. | BlockedDecision (owner) | The owner answered "default on" and "a setting to turn it off" but not which setting or where. Lomiada asks for an approved configuration. The brief does not let the architect choose it. | NM-U63a; NM-U63 (part (d)) |

Existing decisions this addendum leans on (unchanged): D-NC4, D-NY3, D-NM44, D-NM45, D-NM61, D-NM62, D-NM66, D-NM71, D-NM73, D-NM74, D-NM75, D-NM80, D-NM83, D-NM84, D-NM86, D-NM87, OD-5, OD-6, OD-9. Not reopened: D-NM58, D-NM59, D-NM60, D-NM63, OD-8.

## Owner decision batch

One batch, in the order the owner can answer it. Items marked "after X" are asked only when packet X has reported; the rest can be asked now.

| # | Decision | Ask now or after | Short question | Unblocks |
|---|---|---|---|---|
| 1 | D-NM95 | **answered 2026-12-08** (yes, default on; see Decisions) | Turn engagement music on for the next prepared UAT and the V15 run? | NM-U63, V15 |
| 2 | D-NM74 | after NM-O06l | Adopt persistent squad-level Round Robin as the paper describes (eight cases)? RECOMMENDED by Lomiada and the architect. | NM-O06a |
| 3 | D-NM75, D-NM80 | now (unchanged) | No eligible looter; mission-only loot. | NM-O06b, O06g |
| 4 | D-NM61 | now (final dispositions); Bull Jaffa part after NM-U14 | Keep the Human and Jaffa `xSignalRally` rollout; what to do for template 82 if the gesture is the cue. | NM-U15, V14 |
| 5 | OD-9 per run | when a run is prepared | A fresh yes and a lease for each of NM-V16, V05, V06, V14, V15. | those runs |
| 6 | Chase option (NM-D46b) | now (unchanged) | Which ScavDog chase correction (§ 6.3, § 27). | NM-D46b |
| 7 | Template 260 set 3 (NM-E08) | now (NM-E25 merged) | Remove ability set 3 from template 260? | NM-E08 |
| 8 | AD5-3 | now (NM-H12 sheet merged) | Sound selection after listening to C1 and C2. | NM-U36 |
| 9 | C2 property key | now, to the maintainer | Approve the C2 key for the ownership and name-colour channel. | NM-U61 |
| 10 | D-NM89 | **answered 2026-12-08** (melee only inside reach) | Jaffa inside melee reach: (a), (b) or (c)? | NM-U03 |
| 11 | D-NM91 | **answered 2026-12-08** (per-body values from the U16/U16a rows) | Per-body turn profile values. | NM-U17 |
| 12 | D-NM92, D-NM93 | after NM-U10 | Ashrak appearance; Ashrak Health. | NM-U11, U12 |
| 13 | D-NM94 (client part), OD-5 | after NM-U05 | Drool trigger route, if it needs a package edit. | NM-U20 |
| 14 | OD-6 per patch | after its lab validation | Sign and publish patches 018, 019, 020 and K05, K07, K08 one by one. | gate items 15-17 |
| 15 | Drone 81 limitation | after NM-U07 | Resolution, or an explicit evidence-based exception for the next UAT (§ 27: the accepted limitation is temporary). | gate item 3 |
| 16 | Unsupported abilities, missing assets | after each wave D family packet | Per item, with its evidence. | NM-U50..U58 |
| 17 | D-NM98 | now | Engagement music configuration: which setting turns it off, where default on applies, whether V15 runs first, later events on by default? (four parts, see Decisions) | NM-U63a, NM-U63 (part (d)) |

## Addendum 30 gate checklist

Status at `ecb15108a`, 2026-12-07. "Not met" means the item has not been demonstrated; it does not mean nothing was built. C17 is 0 of 239 in every stage.

| # | Gate item (§ 30) | Status | What stands today | Next packet |
|---|---|---|---|---|
| 1 | Correct the reported critical failures | Not met | Jaffa melee, Titan motionless, Drone and Fighter death, Ashrak appearance and leash: investigations Ready, no fix | NM-U01, U06, U07, U09, U10 |
| 2 | Resolve the identified regressions | Not met | Jaffa staff melee and ScavDog drool reported; no regression register yet | NM-U01..U03, U05; L07b |
| 3 | Animation inventory and integration for every active combat NPC | Not met | Research exists per body; no implementation matrix; several bodies wait on client patches (K02, K03, K05, K07, K08) | NM-L07b, U50..U58 |
| 4 | Available original sound integration | Not met | AD5-3 listening owed; V13 measurement Ready; December 7 heard few creature sounds | NM-U36, V13 |
| 5 | Available original VFX integration | Not met | Drool unbound; several projectiles and effects not seen | NM-U05, U37 |
| 6 | Individually suitable NPC abilities | Not met | Per-family work not started | NM-U50..U58 |
| 7 | NPC tactical profiles implemented and validated | Not met | Numeric-id selection; D-NM45 holds | NM-U40 |
| 8 | Smooth, responsive movement and rotation | Not met | 109.9 deg/s fixed-step yaw; V07 baseline Ready; D-NM91 answered (per-body values) | NM-U17 (after U03), V07 |
| 9 | Melee, ranged and hybrid combat validated | Not met | Jaffa hybrid reported broken; D-NM89 answered (melee only inside reach) | NM-U03 (Ready), U43 |
| 10 | Independent aim and locomotion where supported | Not met | Not built | NM-U35 |
| 11 | Directional cover and group behaviour | Not met | Generic cover routing; separation only | NM-U40, U42, U44; V02 |
| 12 | Pursuit, attack distances, leash and reset | Not met | Ashrak leash reported; ScavDog chase waits for the owner's option | NM-U09, D46b, U45, U46 |
| 13 | Portrait, targeting and unit-frame defects | Not met | Patch 018 built, not lab-loaded or published; C2 key with the maintainer | NM-U60, U61, A20 |
| 14 | Original combat music in the approved configuration | Not met | Built, default off; D-NM95 answered (default on); configuration open (D-NM98); V15 needs OD-9 | NM-U63a (D-NM98), NM-U63, V15 |
| 15 | Necessary client patches complete | Not met | K02, K03, K05, K08 BlockedDependency; K07 BlockedDecision | per K packet |
| 16 | Patches validated on the supported client | Not met | 018 not lab-loaded; 019 rows Ready (V10); 020 reported failing, isolation rerun Ready (V11) | NM-V10, V11 |
| 17 | Patch publication and distribution approvals | Not met | No OD-6 approval for any of 018, 019, 020 | owner batch 14 |
| 18 | Actual client-visible gameplay demonstrated | Not met | December 7 verdict FAIL | NM-V16, V17.. |
| 19 | Exact, coherent, validated build | Not met | Deployed image, DB and patch hashes not corroborated | NM-U00, U70 |
| 20 | Completion report for the whole applicable roster | Not met | C17 0 of 239; implementation matrix not built | NM-L07b, L07z |

A blocker caused by missing historical evidence or an unavailable original asset is documented and goes to the owner for an explicit disposition (owner batch 15, 16); the gate is never downgraded silently.
