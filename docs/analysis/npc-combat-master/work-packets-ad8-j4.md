# Work packets, Addendum 8: waves J4-J8 (group tactics, weapon profiles, faction configuration, verification, RC)

Owner priority order, 2026-12-12: P3 J4 cover and group tactics, P4 J5 weapon profiles and specials, P5 J6 faction configuration, P6 J7 and J8. Wave J3 (P2, the first runtime checkpoint) is in [work-packets-ad8-j3.md](work-packets-ad8-j3.md); its § 2 rules and work-packets-ad8.md R1-R13 apply to every packet here and are copied into every brief. Decisions: [README § Decisions](README.md#decisions). Ledger: [addendum-8-ledger.md](addendum-8-ledger.md).

**Gate for every code or seed packet here:** the J3 checkpoint (NM-J35 merged with no open FAIL row, or the owner accepts the remaining rows as known limitations). Owner rule P2: fix defects before expanding. Docs-only research packets marked "may run beside J3" are exempt; they change no runtime behaviour.

Packets marked "spec refresh" carry the scope, files and tests here, and the architect confirms line numbers and signatures against `main` at the J3 boundary before dispatch (the J3 fixes may move them).

## 1. Waves, PR mode, merge order

| Wave | Packets | Gate | PR mode | Merge order |
|---|---|---|---|---|
| J4a Group data and assist | NM-J41, J42, J43 | J3 checkpoint; D-NM104 answered (2026-12-12) | one PR per packet | J41, then J42 and J43 (both read J41's group map) |
| J4b Group roles and perception | NM-J44, J45, J46 | J4a merged | one PR per packet | J44, then J45, then J46 |
| J4c Group lab run | NM-J47 (V18) | J4b merged, J51 merged (the 189 trio needs its staff); owner's fresh yes and a lease (OD-9) | no PR; results via a J35-style docs packet | — |
| J5 Weapon profiles | NM-J51, J52, J53, J54, J55, J56 | J51, J53, J54: J3 checkpoint. J52, J55, J56: docs only, **may run beside J3** | one PR per packet | J52 before J53; J51 any time after the gate; J56 last (it feeds the owner batch) |
| J6 Faction configuration | NM-J61, J62, then J63-&lt;group&gt; seed cuts | J61, J62: docs, may run beside J5. J63: BlockedDecision (owner batch 4: D-NM105, D-NM106, D-NM107, D-NM108) | one PR per packet | J61 and J62, then the cuts in registry-group order |
| J7 Per-template verification | NM-J71-&lt;batch&gt; lab rows, NM-J72-&lt;batch&gt; results | J3-J6 merged; owner yes and a lease per session | lab: no PR; results: one docs PR per batch | batch by batch |
| J8 Release candidate | NM-J81 regression run, NM-J82 RC record, owner UAT | J7 complete; owner | one docs PR each | J81, J82, then the owner |

## 2. Wave J4a: group data and assist (D-NM104, OWNER DECISION 2026-12-12)

The owner's answer, to copy into every J4 brief: O-6, O-9, O-12, O-1 and O-2 yes; O-4 deferred. Staff Jaffa are mostly ranged and use positions and cover. No everyone-charges-one-position, no circular formations.

ARCHITECT RULING D-NM115: the group key is a new authored seed table `spawn_mob_group (spawn_id, group_id)`, RECONSTRUCTED from the Debug Area allow-list groups and the placed encounters. The original `mobGroup` data is not in the seeds (UNRESOLVED; the original interfaces `onGroupMateEnteredCombat` and `onGroupMateThreatTransfer` are named in [re/group-tactics-spec.md](re/group-tactics-spec.md) and [re/group-tactics.md](re/group-tactics.md)). A spawn with no row is ungrouped and keeps today's behaviour.

### 2.1 NM-J41 The `spawn_mob_group` table, seed and loader

- **Host:** windows. **Agent:** packet-coder (load the `seed-change` skill). **Status:** BlockedDependency (J3 checkpoint).
- **Worktree:** `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/j4-j41 nm-j41`. **Commit subject:** `feat(npc): authored mob groups for placed NPCs (NM-J41, D-NM104, D-NM115)`.
- **Pattern to copy:** the `npc_aggro_presentation` table of NM-S03b: `db/resources/Entities/Tables/npc_aggro_presentation.sql`, its two `\ir` lines in `db/database.sql` (lines 225 and 359), `crates/cell-catalog/src/cell/spawner/aggro_presentation.rs` (29 lines), `crates/cell/src/cell/service/aggro_presentation_load.rs` (33 lines), `crates/cell-catalog/src/cell/spawner/tests/live_db_aggro_presentation.rs`.
- **Write:** `db/resources/Worlds/Tables/spawn_mob_group.sql` (`spawn_id integer PRIMARY KEY, group_id integer NOT NULL`); `db/resources/Worlds/Seed/spawn_mob_group.sql`; the two `\ir` lines in `db/database.sql` next to the spawnlist ones; a loader `spawner/mob_group.rs` returning `HashMap<i32, i32>` (spawn to group); its load into `SpaceManager` (a field `mob_groups: HashMap<i32, i32>` beside the aggro presentation map) and a lookup `fn mob_group_of(&self, npc: &CellEntity) -> Option<i32>` through the NPC's spawn id.
- **Seed rows** (each comment: RECONSTRUCTED, NM-J41, D-NM115): group 1300001 = 13243-13245 (assist trio); 1300002 = 13210-13212 (yard); 1300003 = 13600-13605; 1300004 = 13610-13613 (arena squads); 1300005 = 13620-13622 (cover riflemen); 1300006 = 14303-14304 (Jaffa pair); 8001 = 209-211 (Castle standoff 189 trio, world 8).
- **Tests:** live-DB pin (the seven groups load with the right members); a unit test of `mob_group_of` with a fixture entity. Revert proof: drop the 14304 row; the pin fails.
- **Lane:** fmt, clippy, nextest for `-p cimmeria-cell-catalog` and `-p cimmeria-cell-world` (or the crate that holds `SpaceManager`), `live-db-test.ps1 mob_group`, then sentinel and target scan.
- **Docs:** `docs/gameplay/npc-ai.md` net 0 (replace the assist paragraph's "faction" sentence only if J42 ships together; otherwise none here); `db/` schema doc row per the doc-update map.

### 2.2 NM-J42 Assist and threat transfer by group (O-6)

- **Host:** windows. **Agent:** packet-coder. **Status:** BlockedDependency on J41. Spec refresh.
- **Worktree:** `nm-j42`, branch `npc-combat-master/j4-j42`. **Commit subject:** `feat(npc): group mates join a fight and inherit a fallen mate's threat (NM-J42, D-NM104 O-6)`.
- **Today (CURRENT CIMMERIA IMPLEMENTATION):** `crates/cell-combat/src/cell/service/npc_ai/assist.rs` (156 lines): `recruit_assisters` recruits hostile same-faction NPCs in the same room within `assist_radius` (default 10), seeding threat `ASSIST_THREAT_SEED` 1.0; `CONSIDER_RADIUS_FACTOR` 2.0.
- **Change:** when the victim has a group, recruit only its group mates (any distance up to 2 x `assist_radius` and the same-room gate, RECONSTRUCTED), and not other same-faction NPCs; an ungrouped victim keeps today's rule. Threat transfer: when a grouped NPC dies or leashes, each living group mate in combat gains threat `ASSIST_THREAT_SEED` on the dead mate's top threat target (RECONSTRUCTED, `onGroupMateThreatTransfer`). Logs: DEBUG `npc_ai` `event="group_assist"` and `event="group_threat_transfer"` with ids, names and `group_id`.
- **Tests:** `assist_tests.rs` or `detector_tests/` (integration via `ai_tick`): a grouped trio, a same-faction outsider at 5 m; pulling one recruits the two mates and not the outsider. Revert proof: remove the group branch; the outsider is recruited.
- **Rules:** § 2 of the J3 file, items 1-12.

### 2.3 NM-J43 Squad spread only within the own group (O-12)

- **Host:** windows. **Agent:** packet-coder. **Status:** BlockedDependency on J41. Spec refresh.
- **Worktree:** `nm-j43`. **Commit subject:** `fix(cover): cover spread counts only the NPC's own group (NM-J43, D-NM104 O-12)`.
- **Today:** `crates/cell-cover/src/cell/cover/scoring.rs` lines 285-287 subtract `squad_affinity_penalty_per_ally * allied_near` (weight 0.2, radius 2.0, any faction; RECONSTRUCTED). `ally_slots` is built by the caller from every other NPC's slot.
- **Change:** the caller passes only the slots held by NPCs of the same `mob_group_of`; an ungrouped NPC passes none. `scoring.rs` itself is unchanged.
- **Tests:** update `ai_integration_tests.rs` (about lines 231 and 261) and `scoring_tests.rs` (about line 137) where they assume any-faction spread; add one integration test: two NPCs of different groups pick adjacent slots without a penalty, two of one group spread. Revert proof: pass every slot again; the new test fails.

## 3. Wave J4b: roles and perception (spec refresh after J4a)

| Packet | Scope | Files (expected) | Test |
|---|---|---|---|
| NM-J44 Group perception sharing (O-9) | When a grouped NPC perceives a player (sight or hearing), group mates within 2 x `assist_radius` that are not in combat get that perception as a point of interest: they turn and move toward the last perceived position; they do not learn positions no member perceived (no omniscience). | `npc_ai/aggro_scan` or `perception` module, a new `group_perception.rs` (at most 200 lines) | integration: member A sees the player, B (behind a wall, no LOS) turns toward A's perceived point, not the player's live position after the player moves. Revert: B stays idle |
| NM-J45 Frontline and flanker roles (O-1, O-2) | For a group of 3 or more kit-qualified soldiers (ranged soldiers by J22 `EngageMode` Ranged or Hybrid, listed per template in J6 as PROPOSAL; until then the Castle trio 189 and the Debug Area Jaffa pair only): one frontline member takes the nearest valid cover in its band; flankers score cover with a lateral bonus at least 30 degrees off the frontline bearing to the target. No two members target one slot; no ring around the player. | `cell-cover` scoring weights by role, `npc_ai/group_roles.rs` (new) | integration: a trio picks three distinct slots, one frontline and two flankers on both sides; assert pairwise bearing spread and no slot within 2 m of another. Revert: all three pick the nearest slots |
| NM-J46 Group fixture tests | The Castle trio (spawns 209-211, world 8) in a live-DB scene: assist, spread and roles together, after J51 gives 189 its staff. | `crates/cell/src/cell/service/tests/npc_ai/` new `castle_group.rs` | live-DB scene test |

### 3.1 NM-J47 Lab run V18: group behaviour

BlockedDecision (owner yes and lease, OD-9) and BlockedDependency (J4b and J51 merged). Rows: G1 assist by group (pull one of the Debug Area trio; the outsider stays out); G2 spread and roles at the Castle trio (frames from above: three distinct positions, no ring, no shared slot); G3 perception sharing (one member sees, the other turns to the perceived point); G4 threat transfer on a member's death. Same C19 rules, sessions and gotchas as J3 § 5.2. Results via a docs packet like NM-J35.

## 4. Wave J5: weapon profiles and specials

| Packet | Agent | Status | Scope |
|---|---|---|---|
| NM-J51 Template 189 gets a Praxis Staff (D-NM110) | packet-coder, `seed-change` | BlockedDependency (J3 checkpoint) | `entity_templates.sql` row 189: add `WP-Jaffa.WP_Staff_Plasma_4A` to `components` (set 4 already). Label RECONSTRUCTED unless J14 found the original weapon. Live-DB pin in `live_db_npc_seed_pins.rs`. Registry row update in `registry/jaffa-roster-a.md`. |
| NM-J52 Classify 143 and 144 (D-NM110) | game-archaeology-specialist | **Ready; may run beside J3** (docs only) | For templates 143 (Ra Officer) and 144 (Ra Jaffa): production, visual reference or debug-only, with evidence (spawns, original data, client references). Output: a section in `npc/jaffa-family.md` V9 and the roster-b rows. Verdict per template: `trained combatant` (then J53 configures Staff and abilities), `genuine reference` (preserve as is) or `debug-only`. |
| NM-J53 Configure 143 and 144 as trained combatants | packet-coder, `seed-change` | BlockedDependency on J52 verdict `trained combatant`; J3 checkpoint | Staff component and ability set 4 per J52; pins; registry rows. Skipped for a template J52 calls a reference. |
| NM-J54 Unarmed Jaffa attack uses Hand2Hand (D-NM111) | packet-coder | BlockedDependency on L13 (J3) | If L13 shows the set-390 unarmed attack is not the Hand2Hand clip, bind the Hand2Hand presentation for set 390 attacks; the rally cue stays once at combat entry. Spec refresh from the L13 result. |
| NM-J55 Zat and Cannon evidence (D-NM106) | game-archaeology-specialist | **Ready; may run beside J3** (docs only) | For each WP-Jaffa Zat and Cannon component: whether any original Jaffa template or legacy data used it (historical evidence), whether the variant is complete (mesh, attacks, sounds). Output: `re/jaffa-zat-cannon.md` section "Historical use (NM-J55)". Feeds owner batch 4. |
| NM-J56 Role ladder and kit proposal (D-NM105) | documentation-writer | **Ready; may run beside J3** (docs only) | One table per role (soldier to boss) from the J17 candidates: ability, provenance label, effect, targeting, cooldown, presentation status, counterplay, proposed balance. No shotgun or pet abilities. Original Staff specials only after effects, targeting, cooldowns, presentation and counterplay are done (OWNER DECISION D-NM105). Output: `registry/jaffa-role-kits.md`; the consequential choices listed as one owner batch. |

## 5. Wave J6: faction configuration

| Packet | Agent | Status | Scope |
|---|---|---|---|
| NM-J61 Armour by client inspection (D-NM107) | game-archaeology-specialist | Ready after J16 (merged); may run beside J5 | Per Jaffa template with unknown armour: the client inspection of the AnimSet and mesh set that fits its body; debug clones are named so they cannot be mistaken for production. Output: `registry/jaffa-armour-catalogue.md` section per template. |
| NM-J62 Jaffa sound identity (D-NM108) | documentation-writer | Ready after J18 (merged) | From `registry/jaffa-audio-inventory.md`: whether an original shared voice exists; if not, the weapon, footstep, foley, hit and death sounds per presentation. No fabricated voices. Output: a section in the audio inventory and a list for J7's sound rows. |
| NM-J63-&lt;group&gt; Seed cuts per registry group | packet-coder, `seed-change` | **BlockedDecision** (owner batch 4 after J56, J55, J61, J62) | Kits, armour, roles and weapons per the owner's answers, one cut per registry group (JP-* profile), each with a live-DB pin and roster rows. The architect slices after the batch. |

## 6. Waves J7 and J8

- **NM-J71-&lt;batch&gt;:** one V-row per template in the batch, at least 10 eligible runs per presentation variant (Addendum 8 § 27), the J3 row set (L01-L11) as the template, plus sound rows from J62 as owner UAT items. BlockedDependency on J3-J6; owner yes and lease per session.
- **NM-J72-&lt;batch&gt;:** results and C17 cells under the C17 contract (stage 9 from the lab file only; stage 10 from the tester's words only).
- **NM-J81:** regression run of every merged Addendum 8 behaviour on the RC build. **NM-J82:** RC record with the C17 table as it stands. The owner UAT follows; nothing here is graded by an agent.
