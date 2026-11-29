# NPC combat V1.2: corrective work from the manual Z12 UAT

Type: campaign ledger. Audience: the orchestrator, packet agents and the campaign owner. Last updated: 2026-11-29 (PR 2 close-out: NY-53n/o and NY-54a-j integrated, TEST ONLY / NOT TESTED LIVE; the lab run was SKIPPED for PR 2 by owner decision and goes to a follow-up PR after L3; owner decision D-NY15 = A recorded, NY-53j cancelled); 2026-11-28 (R3/F1 integrated at `068f2c7fb`; owner decisions D-NY8 and D-NY13 recorded; earlier the same day, gate NY-20 re-sliced waves 3-4, ruling in [worknotes/NY-20.md](worknotes/NY-20.md)). PR 1 of 2 is #2098 (SandboxServers/Cimmeria); everything merged to date ships there; PR 2 carries the remainder listed here.
Companions: [work-packets.md](work-packets.md) (dispatch rules, rules, contract, waves 1-2), [work-packets-w3-w7.md](work-packets-w3-w7.md) (gate NY-20, waves 3-7), [RESUME.md](RESUME.md).
Follows: [npc-combat-reference](../npc-combat-reference/README.md) (V1). Ships with: [npc-combat-v1-1](../npc-combat-v1-1/README.md) (NX) and [npc-combat-v2](../npc-combat-v2/README.md) (NR), across PR 1 of 2 (#2098) and PR 2.

## Purpose

Lomiada's manual V1 retest on Debug Area world 1300, Z12, on 2026-11-28 found presentation and behaviour defects that the automated V1 campaign could not see. The findings file has six areas:

- NID Guard t24 (ability 559): no SMG fire animation, muzzle flash, tracer or sound, and no hit reaction.
- PRU t4 (221 Energy Shock): no hit reaction, and the combat log shows "'s Energy Shock" with no attacker name.
- ScavDog t76 (1433 Mob Strike): no bite animation or sound, no hit reaction, and a blank attacker name.
- Praxis Jaffa Guard (584 ranged vs 710 melee): no ranged projectile, muzzle or sound, no hit reaction, and it closes to melee too eagerly.
- Praxis Jaffa Lieutenant: a near-identical copy of the Guard.
- General AI: transitions, aggro and disengage, leash and return, weapon-dependent ranges.

This campaign finds the root cause of every defect, fixes the shared runtime first and the NPC-specific bindings second, and verifies the result in the live client. Rules:

- No damage balancing.
- Never substitute an unrelated generic effect or animation (D-NY2).
- Keep every validated V1 behaviour (D-NC1 to D-NC13) unless a decision here changes it by name.
- A defect left open has a documented root cause, an evidence class and a genuine blocker.

Packet prefix `NY`, worktrees `ny-<id>`, branch prefix `npc-combat-v1-2/`, decisions `D-NY<n>`.

## Evidence classes

These are the six V1 classes, unchanged: ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED and UNRESOLVED.

- A seed row alone is never ORIGINAL. `db/resources` is Project Giza's reconstruction, not the original server DB.
- `deprecated/python/` is EARLIEST LEGACY DATA for server behaviour.
- An export read from a client package is ORIGINAL CLIENT VERIFIED for that asset's existence and content only. Pairing the asset with an ability is at best STRONGLY INFERRED.
- A presentation defect is fixed only on live-client evidence (D-NY11). A green server test is CURRENT CIMMERIA IMPLEMENTATION, not proof that the client draws anything.

## Findings (architect research, 2026-11-28)

| # | Finding | Class | Source | Packet |
|---|---|---|---|---|
| F1 | **Shared hit reaction: root cause.** The server never sends the target-side effect sequence. `send_hit_results` sends only `onEffectResults` and `onStatUpdate`. Nothing reads `EffectDef.event_set_id`, yet the loader fills it and `sequence_map` already holds the target sets 262, 289, 301 and 803. | CURRENT CIMMERIA IMPLEMENTATION | `crates/cell-combat/src/cell/abilities/damage_apply/hit_wire.rs`; `crates/entity/src/abilities/defs.rs:278`; `crates/cell-catalog/src/cell/spawner/abilities.rs:339,358` | NY-11 |
| F1a | The legacy server played the effect's own event set on every hit, by result code: Hit 2002, Crit 2003, DoubleCrit 2004, Glancing 2005, Miss 2006. It also played Init 2000, Removed 2001 and the pulse events 2007/2008. Each went to the target and its witnesses, with SourceID = attacker, TargetID = target, InstanceId 0 and the Witness view. | EARLIEST LEGACY DATA | `deprecated/python/cell/AbilityManager.py:255-262,304-308,330-332,445-474,879-893` | NY-11, NY-21 |
| F1b | No hit reaction has ever been observed in a Cimmeria client: V1 NC-U4, and open item §13 of the 2026-09-26 validation. Where the reaction asset lives (the `_Target` KIS script, or BodyComponent KismetData such as `KD_MOBs` `MOB-Hit`) is not yet decoded. Also open: how events 2002-2006 map to KD keys, whether `onEffectResults` `ResultCode` is RC_* or a client table index (B-62/Q4), and the handler at `0x00d07d40`. | UNRESOLVED | `docs/analysis/npc-combat-reference/uat-checklist.md:77`; `docs/analysis/npc-ai-restoration/evidence/handoff-2026-09-26-validation.md:71,170` | NY-03 |
| F1c | `onEffectResults` sends EffectID = the cast's `effect_seq` ("using sequence as stub"). The legacy sent `effect.id`. | CURRENT CIMMERIA IMPLEMENTATION vs EARLIEST LEGACY DATA | `hit_wire.rs:49`; `AbilityManager.py:445-474` | NY-03, NY-23 |
| F2 | **Ranged weapon FX (559, 584).** `KIS-SA_Burst_Source` (seq 15) and `KIS-SA_Sing_Source` (seq 3) read the Source pawn's weapon slot (`SeqAct_ComponentSlotData` -> `SeqAct_ComponentSlotAttachment`) before they spawn the muzzle flash and tracer and play recoil. The chain advances on the slot node's `Loaded` pin. | ORIGINAL CLIENT VERIFIED | `docs/reverse-engineering/findings/npc-attack-presentation.md:38-44` | NY-04 |
| F2a | An NPC's weapon reaches the client only as the `WP-*` component string in BeingAppearance. There is no inventory, weapon item or ammo field: `weapon_item_id` (21 for t24) and `ammo_type` (`Bullet_Default`) are never sent. A player's weapon comes from the item's `visual_component`. | CURRENT CIMMERIA IMPLEMENTATION | `crates/wire/src/mercury/aoi/create.rs:426-451`; `player_data.rs:143-181` | NY-05 |
| F2b | The server sends a 26-byte `onSequence` with no NVPs: Begin 1000 only with a warmup, End 1001 always, and no charge events 1003+. So the 559 charge loop (2606/2616/2607) never plays. | CURRENT CIMMERIA IMPLEMENTATION | `crates/cell-combat/src/cell/abilities/use_ability/sequence.rs` | NY-04, NY-22 |
| F2c | The NPC `BSF_InCombat` stance fix shipped but was never checked in a client. Its acceptance test names the next suspects if it fails: the slot data and `entity+0x3d0..0x3d2`. Three other gaps: the server never sends `onMeleeRangeUpdate` (the legacy didn't either, since `meleeRange` stayed 0), so MeleeDistance is always 2; it never sends `onTargetUpdate` on aggro; and the legacy sent it on create. | CURRENT CIMMERIA IMPLEMENTATION; STRONGLY INFERRED (cause); EARLIEST LEGACY DATA (`SGWBeing.py:500-512`) | `npc-attack-presentation.md:58-64`; `creature-animation-path.md` (NX-07) | NY-05, NY-10 |
| F2d | Jaffa melee (`Melee_Source`, keys `Melee1`/`Melee2` from the same staff KD) renders, so an NPC can reach its weapon KD. Sing (584) does not. Neither the staff nor the SMG has a `Muzzle` socket, only a bone. All four Jaffa templates (160, 159, 1380, 1381) wear `WP-Jaffa.WP_Staff_Plasma_4A`, so `reference-npc-presentation.md:236-237` is stale. | ORIGINAL CLIENT VERIFIED (melee renders, Lomiada); CURRENT CIMMERIA IMPLEMENTATION (seeds) | findings file §4; `db/resources/Entities/Seed/entity_templates.sql:324,335` | NY-04, NY-05 |
| F2e | The PRU works because its FX live in its own body KD (`Mul_CA-DroneFlyerEnergyShock`, key `EnergyShock`) and seq 1866 carries `beamWeapon=EnergyShock`. It needs no weapon slot. This is the reference pipeline. | ORIGINAL CLIENT VERIFIED (renders); CURRENT CIMMERIA IMPLEMENTATION | findings file §2; `db/resources/Events/Seed/sequences.sql:1269` | NY-04 |
| F3 | **ScavDog.** `MOB_ScavDog.upk` has one attack sequence, `sAttack1` (1.133 s), and `sHit` (0.9 s). The BodyComponent KD is `KD_MOBs` with `MOB-Hit`, `HitCrit`, `HitCrit2x`, `HitGlance`, `HitMiss` and `Death`, and no attack entry. `VFX-ScavDog.upk` has `VFX-Attack`, unreferenced. `mob_scav.fev` has `characters/attack` (5 variants) and `characters/hit`. There is no mouth socket. | ORIGINAL CLIENT VERIFIED | `docs/reverse-engineering/findings/scavdog-combat-assets.md` | NY-06 |
| F3a | 1433 Mob Strike carries no event set in the cooked data. Seed set 300 (`Melee_Source` seq 346 plus `Effect_Source` seq 2959, `sfx1=abil_hum/statecast/interupt`) is RECONSTRUCTED (PR #822 Tier 3). It plays a humanoid weapon swing, which a dog cannot draw. 1433 is shared by many creatures, so a ScavDog binding needs a per-caster mechanism (D-NY4). | RECONSTRUCTED | `db/resources/Events/Seed/event_sets_sequences.sql`; `scavdog-combat-assets.md` | NY-06, NY-24, NY-31 |
| F3b | The FMOD path form `mob_scav/characters/attack` is inferred from the seed's `abil_hum/statecast/interupt` form. No cooked literal points at the scav events, so who plays them is unknown. | STRONGLY INFERRED | `GameplayEngine.ini` (`mob_scav=mobs\mob_scav.fev`) | NY-06 |
| F4 | **Attacker names.** The combat log builds `makePossesive(unitName(EffectSource))`. The server sends `name_id` only when it is non-zero and the template has no literal name. t4 `name_id` 7599 has empty text, and text 6968 'Prisoner Retrieval Unit' is a candidate. t76 has neither a name nor a name_id. The same holds for templates 70, 72, 207, 220 and 1569. | ORIGINAL CLIENT VERIFIED (Lua); CURRENT CIMMERIA IMPLEMENTATION | `docs/reverse-engineering/findings/npc-unknown-ability-id.md`; `create.rs:224-260`; `db/resources/Texts/Seed/texts.sql:52984,54266`; `entity_templates.sql:109,119,159,757,926`; `entity_templates_debug_area_lineup.sql:390` | NY-07, NY-25 |
| F5 | **Guard vs Lieutenant.** World templates 160 ('Praxis Jaffa Guard', text 8917) and 159 ('Praxis Jaffa Lieutenant', 8918) are both level 50, faction 1, ability set 4. Their torsos differ: `AR_JM_PT1_PT100` vs `AR_JM_PT1_PT100PT101PC100PS100`. The Debug Area copies 1380 and 1381 are both cut from 1371, and 1381 wears the Guard's torso, so it looks identical. No other difference is evidenced yet. | CURRENT CIMMERIA IMPLEMENTATION (seed); UNRESOLVED (original intent) | `entity_templates.sql:324,335`; `entity_templates_debug_area_reference.sql:7-13` | NY-08, NY-34 |
| F6 | **Jaffa closes to melee: root cause.** With 584 cooling down at 15 m, `choose_npc_ability_within_reach` falls back to 710, whose reach is `NPC_MELEE_RANGE` 3.0. The chase then closes to 1 m. The Jaffa is not ranged-only, so it never steps back. The test `out_of_reach_falls_back_to_the_melee_pick_rather_than_holding_fire` pins this today. The legacy `SGWMob.py` had no range logic, so any tactical rule is RECONSTRUCTED. | CURRENT CIMMERIA IMPLEMENTATION; EARLIEST LEGACY DATA (no rule) | `crates/cell-combat/src/cell/service/npc_ai/ability_select.rs:157-194`; `crates/cell/src/cell/service/tests/npc_ai/melee_reach.rs:182`; `deprecated/python/cell/SGWMob.py:199-294` | NY-09, NY-26 |
| F6a | The aggro, leash and return constants are known: aggro radius 18 m with a 4 m vertical band; target-lost grace 5 s; leash 50 m with 5 m hysteresis, a 20 m vertical cap, 1.5 m arrive radius, a 20 s walk timeout and 5 s re-aggro suppression. The findings file reports no concrete defect in them, so NY-09 audits them against the findings before any change. | CURRENT CIMMERIA IMPLEMENTATION | `crates/cell-world/src/cell/combat/aggression.rs:24`; `crates/cell-world/src/cell/service/npc_ai/leash/policy.rs`; `docs/gameplay/npc-ai.md:440-479` | NY-09, NY-35, NY-36 |
| F8 | **The ammo-type gate (NY-22a).** Sing (584) and Burst (559) reach the tracer and impact only through `SeqAct_GetAmmoType`, which reads entity property 3. The server sends property 3 to player ghosts only, so an NPC Source stalls there. With the Kismet var `getAmmoType` false, both scripts skip the node; an `onSequence` NVP sets it. | ORIGINAL CLIENT VERIFIED (scripts); STRONGLY INFERRED (cause, until NY-50) | NY-04 §2; `crates/wire/src/mercury/aoi/player_ghost.rs` | NY-22a, NY-50 |
| F9 | The client reads `onTargetUpdate` for any being, not only the player. The server sends an NPC's target only as 0 at creation (`create.rs:316`) and on death, never on aggro, switch or leash. | ORIGINAL CLIENT VERIFIED (handler); CURRENT CIMMERIA IMPLEMENTATION | NY-05, NY-09 `ai-audit.md` | NY-35 |
| F10 | No Z12 effect has a 2000, 2001 or 2007 row, and 2008 on sets 262 and 289 re-fires the Source weapon script, so sending NY-21's phase events would double the FX. | CURRENT CIMMERIA IMPLEMENTATION (seeds) | NY-03; `db/resources/Events/Seed/event_sets_sequences.sql` | NY-21 cancelled, NY-40 |
| F11 | `onEffectResults` ResultCode is the RC_* enum the server already sends; EffectID = `effect_seq` carries the AB-T1 correlation and no client read needs `effect.id`. Open: whether the SCT shows a crit as a glance. | STRONGLY INFERRED; UNRESOLVED (SCT) | NY-03 | NY-23 cancelled, NY-50 |
| F12 | Corrections from the research: F3b's path is `mob_scav/s/attack`, not `characters/attack`; set 300's `sfx1` `abil_hum/statecast/interupt` is a typo, so set 300 plays no sound; `display_name` is the literal-name column (`create.rs:235`); `max_range` 0 on a ranged def means 30 m; templates 207 and 220 have no spawns; 1569's name is a lineup label. | ORIGINAL CLIENT VERIFIED (FMOD); CURRENT CIMMERIA IMPLEMENTATION | NY-06, NY-07, NY-09 | NY-25, NY-31 |
| F13 | Follow-up only: the GM test comment in `crates/cell-console/src/cell/console/gm/tests/world.rs` calls `onTargetUpdate` method 30; the dispatch table and `being.rs:14` say 16. | CURRENT CIMMERIA IMPLEMENTATION | NY-20 | none (comment fix for any later packet in that file) |
| F7 | `fight.rs` (619 lines), `dispatch.rs` (561), `follow.rs` (507), `damage_apply/mod.rs` (672) and `use_ability/summon.rs` (568) are already over the 500-line soft cap. NY packets add new logic in new files and grow those files by at most 3 lines (`mod` lines and one field). | CURRENT CIMMERIA IMPLEMENTATION | line counts 2026-11-28 | all |

## External gates

| Gate | What blocks | Why it is external | Effect on "done" |
|---|---|---|---|
| G1 | Hearing sound in the lab | The lab has no audio device (V1 W4) | Lab evidence for sound is the client `client.audio.event` row. The human-ear sign-off is the D-NY8 retest. |
| G2 | Every research packet | The client tree is not in git; packets read the owner's local copy (`..\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC`) | A packet without the tree returns `blocked - no client tree` |
| G3 | A fix that only a client patch can make | Client patches need a maintainer decision (CLAUDE.md) | Recorded UNRESOLVED with the blocker (D-NY9); the orchestrator raises it |
| G4 | Health refills in the lab | `/gmsethealth` fails (V1 W4), so the player refills by dying and releasing | Lab packets budget the extra deaths |

## Decisions

| ID | Decision | Status | Recommendation and reason |
|---|---|---|---|
| D-NY1 | Send the effect's target-side hit sequence | Decided (architect) | On every hit, for each effect of the ability that has an event set, send the event for the result code (C7) to the target and its witnesses, with Source = attacker. This holds for players and NPCs alike. It is legacy parity (F1a), server-only and needs no client patch. NY-11 sends hit events 2002-2006 (integrated). NY-21 (2000/2001/2007/2008) was cancelled by NY-20 (F10). |
| D-NY2 | No generic substitution | Decided (architect) | A new NVP or sequence names only assets from the creature's own packages or its own weapon KD. If no such asset exists, the row stays UNRESOLVED; we do not borrow one. |
| D-NY3 | Tactical range for a ranged-capable NPC | **Decided (owner, 2026-11-28)** | Hold the ranged band: stay in the ranged ability's range band while it cools; go melee only inside `NPC_MELEE_RANGE` (D-NC4 melee-first unchanged) or when the ranged ability is unusable (not known, filtered, or out of range). A cooldown is not unusable. No line-of-sight clause is needed: the `None` path keeps `fight.rs` on `NPC_ATTACK_RANGE` (30 m), which paths without line of sight (NY-20). RECONSTRUCTED: the legacy server had no rule (F6). Reverses `melee_reach.rs:176-196` and two Harset set rows. NY-26 implements it; V2 NR-32 inherits it. |
| D-NY4 | Binding a creature-specific presentation to a shared ability (1433, and possibly 584/559) | **Decided (owner, 2026-11-28)** | Yes: a new seed table `resources.npc_ability_presentation (template_id, ability_id, event_set_id)` under `db/resources/`, keyed by template and ability, read once at load. The sequence send uses that row's event set instead of the ability's when the caster's template matches, and emits the C6 `presentation_override` row. The combat log keeps "Mob Strike", and no other creature changes. NY-24a (table and loader) and NY-24b (lookup) implement it; NY-31 adds the first row; V2 NR-27a/b add the NR-22..25 creatures' rows in 1610-1619 (sequences 3120-3129). |
| D-NY5 | Names where the client has no text (t70 BattleWalker, t72 Horden, t76 ScavDog) | **Decided (owner, 2026-11-28)** | Record UNRESOLVED; invent no names. NY-25 sets only names a client text backs (t4 -> 6968, t207 -> 8404, t220 -> 8430, STRONGLY INFERRED pairings) and pins 70, 72 and 76 as nameless. The NY-40 checklist carries them as UNRESOLVED rows; the "'s Mob Strike" log line stays for the ScavDog. |
| D-NY6 | Lieutenant differences | Decided (architect) | Only evidence-backed differences: the 159 torso, plus whatever NY-08 finds in client or legacy data. No invented rank perks. |
| D-NY7 | Release shape | Decided (architect; extends D-NX12) | NY ships in the combined NX+NR PR from `npc-combat-v1-1/integration-nx-nr` (worktree `npc-combat-all`). `ops` cuts every packet branch at the integration head ("branch at SHA"). The coder's first step merges the current integration head into its branch, and reviewers review only the packet's own commits. After `ship`, `ops` merges the packet back with `merge-noff.ps1`. Amended 2026-11-29: PR 1 merged as #2098 (`066e4b913`); packets now branch from and merge into `npc-combat-all/pr2-integration` (worktree `npc-pr2`); the Status sha is the `merge-noff` commit. |
| D-NY8 | Who signs off sound and on-screen sync | **Decided (owner, 2026-11-28): adopt Lomiada's split** | The lab verifies the technical side: launches, sends and sequence ids on the packet tap, result codes in the debug log, and the client telemetry rows (`client.engine.spawn_actor` for emitters, `client.audio.event` for sounds), with `image: true` screenshots as supporting evidence (L3, including L3-S timing). The lab never grades a sound or sync row PASS (G1). **Lomiada signs off audio and on-screen sync at NY-52, after the fixes.** His earlier UAT on the PR #2098 build is not a sync sign-off. NY-52 is no longer BlockedDecision; it waits for L3 (NY-53b) and the fix packets. Detail: [worknotes/lomiada-uat-2026-11-28-reconcile.md](worknotes/lomiada-uat-2026-11-28-reconcile.md) § 4 and § 5. |
| D-NY9 | A fix needing a client patch | Decided (architect) | Out of scope here. Record it UNRESOLVED with its root cause and blocker; the orchestrator raises it with the maintainers (G3). |
| D-NY10 | Id blocks | Decided (architect) | Event sets 1600-1619 and sequences 3100-3129 (checked free 2026-11-28 in the seeds and both cooked paks; V2 C2 leaves 1560-1599 and 3050-3099 untouched). Details in C1. |
| D-NY11 | Lab use and evidence | Decided (inherits D-NC7) | No packet drives the lab. The orchestrator runs NY-10, NY-50 and NY-51 with a lab-driver after asking "may I use the lab now?" and getting a yes. A presentation row is Done only on live-client evidence (C8). |
| D-NY12 | Shared runtime first | Decided (architect; amended by NY-20) | The NPC-specific packets wait for the shared ones so a creature fix never masks a shared defect. After NY-20 the shared set is NY-11 (integrated), NY-22a and NY-24a: wave 4 starts when NY-22a and NY-24a are integrated. NY-21 and NY-23 are cancelled. |
| D-NY13 | Does the Straegis Titan (set 360) hold its ranged band? | **Decided (owner, 2026-11-28): keep the band plus a creature-specific melee reach** | NY-26's `holds_for_ranged` stays as it is: the Titan (3501-3503, `is_ranged`) holds its ranged band while they cool, and no Titan exclusion is added. **Plus** a creature-specific melee reach replaces the 3 m center-based `NPC_MELEE_RANGE` for the Titan (V1.1 NX-32c, Titan first; V2 NR-41d adds the other large creatures). This is Lomiada's position. NX-32c is now Ready; its docs step adds the Titan and the per-creature reach to the D-NY3 paragraph in `docs/gameplay/npc-ai.md`. Spec: [worknotes/lomiada-uat-2026-11-28-reconcile.md](worknotes/lomiada-uat-2026-11-28-reconcile.md) § 3. |
| D-NY14 | Name for the Rhinolion (template 75) | **Decided (owner, 2026-11-28)** | `display_name = 'Rhinolion'`, RECONSTRUCTED: no client display text exists; the noun is the client's (text 21662, interactions 1292/1294, dialog 580). `name_id` stays NULL. D-NY5 (70, 72, 76 nameless) is unchanged. NY-53g implements it. Spec: [worknotes/followup-packets-2026-11-28.md](worknotes/followup-packets-2026-11-28.md) § 4. |
| D-NY15 | May the Jaffa fire 584 inside melee reach while 710 cools? | **Decided (owner, 2026-11-29): A** | Keep current behaviour: the AI launches 584 inside `NPC_MELEE_RANGE` while 710 cools, as D-NC4 and D-NY3 allow. NY-53c pins class (a) and it stays as built. No shared wait-for-melee rule (B and C are not taken). Effect: NY-53j is cancelled (Dropped/Superseded by D-NY15; not built). L3-J stays a lab observation row only (observe, do not grade a fix). |
| D-NY16 | If H4 is confirmed, should the server delay a ranged NPC's target hit sequence and damage by projectile travel time? | **BlockedDecision** (does not block S1 or NY-53p) | It changes when damage lands, which is close to balancing. The original behaviour is EARLIEST LEGACY DATA "same pass". Raised only if NY-53n O4 and NY-53p M6 confirm H4. NY-53n O4 is pinned server-side ([worknotes/sync-hiccup-packets-2026-11-29.md](worknotes/sync-hiccup-packets-2026-11-29.md) § 11); only NY-53p M6 (lab, unrun) remains. Spec: the same worknote. |
| D-NY17 | Which server did Lomiada's 2026-11-28 UAT run on (local PR build or the colo), and in what time window? | Open question for the owner relay (a fact, not a decision) | It decides whether NY-53p step 0 runs. No account name is recorded. |
| D-NY18 | Commission a signed client patch that gives `BS_MOB_StraegisTitan` an `AnimationTreeName` and `BodyStances`, using only the shipped `StraegisTitan_Anim` and AnimTree (G3, D-NY9)? Fold in the beam and Heart if NY-54g finds them client-only | **BlockedDecision** (owner) | Default if undecided: known limitation; the Titan ships in PR 2 without animation. Blocks the Titan animation, hit and death rows (handoff § 7.1). Spec: [worknotes/lomiada-handoff-2026-11-29-reconcile.md](worknotes/lomiada-handoff-2026-11-29-reconcile.md). |
| D-NY19 | Commission a client-side Horden animation reconstruction later (new authored assets, RECONSTRUCTED)? | **BlockedDecision** (owner; does not block PR 2) | Default if undecided: tracked incomplete; NY-54i records the requirements. Spec: [worknotes/lomiada-handoff-2026-11-29-reconcile.md](worknotes/lomiada-handoff-2026-11-29-reconcile.md). |

**Id split (reconcile 2026-11-28, under D-NY10).** NY-53 keeps event sets 1601-1609 and sequences 3101-3119. V2 NR-27a/b take event sets 1610-1619 and sequences **3120-3129**. Before the reconcile the two ranges overlapped (3101-3119 against 3101-3129). **Sub-ranges inside 1615-1619 and 3125-3129 (wave H1+H2 review D2, for the NY-54k gate; V1.2 owns them, so V2 no longer lists them as free):** NY-54n takes 1615 and 3125 (Titan beam, per `straegis-titan-beam-heart.md`), NY-54o takes 1616-1617 and 3126-3127 (Twilla), NY-54p takes 1618-1619 and 3128-3129 (shared one-shot). No row in `db/resources/Events` or `db/resources/Abilities` uses them today.

D-NY9a to D-NY9g are not decisions. They label the seven hit-reaction gaps in NY-53a's spec ([worknotes/lomiada-uat-2026-11-28-reconcile.md](worknotes/lomiada-uat-2026-11-28-reconcile.md)) and are answered in [hit-reaction-pipeline.md](../../reverse-engineering/findings/hit-reaction-pipeline.md). D-NY9 is the only decision with that number.

Owner decisions open (still open at the PR 2 close-out, none decided): D-NY16, D-NY18 and D-NY19 (BlockedDecision, rows above), NR-34r Q2 (V2), and D-NY17 (a fact for the owner relay, not a decision). The owner decided D-NY3, D-NY4, D-NY5, D-NY8, D-NY13 and D-NY14 on 2026-11-28, and D-NY15 on 2026-11-29 (A), together with V1.1 D-NX13 (serve category-2 definitions for 3500-3503 and 3510, NX-32b) and V2 D-NR13 (the Straegis Beacon attacks). All three UAT follow-up decisions are recorded in [worknotes/lomiada-uat-2026-11-28-reconcile.md](worknotes/lomiada-uat-2026-11-28-reconcile.md) § 5.

## Coordination with V1.1 (NX) and V2 (NR)

Integration head at NY-20: `3977808df` (NY-01..NY-11 merged). Head at the reconcile (2026-11-28): `c0fd5fc00`, with every NX, NR and NY packet so far merged and nothing in review.

| Packet | State | Overlap with NY | Rule |
|---|---|---|---|
| V1.1 NX-12a/12b, NX-13 | Integrated | The Titan sets 1550-1554 and sequences 3030-3034 are the binding reference (`straegis_titan_events.sql`, `sequence_overrides.rs:134-190`). | NY-31 copies the Titan shape |
| V1.1 NX-17 | Integrated | Horden effect 1092 (983 Bite). Horden has no name (F4) and no animation (G1 of V1.1). | NY-25 pins template 72 nameless (D-NY5) |
| V2 NR-12 | Integrated | Firearm humans use 559 on set 366, so they share F2. | Fixed by NY-22a (every NPC cast); re-checked in NY-41 |
| V2 NR-14 | Integrated | AMBRat uses 983 on set 300, so it shares F3a. | Re-checked in NY-41. A creature binding is an `npc_ability_presentation` row (NY-24b) |
| V1.1 NX-16 | Integrated at `c96b7a005` | `docs/content/debug-area.md` | NY-40 may now edit it |
| V1.1 NX-20 | Integrated at `86b00107b` | `creatures/v1_regression.rs` pins the V1 ability set ids | NY must not change a V1 ability set id; NY-41 runs that suite |
| V2 NR-15 | Integrated at `b6c137edf` | none in code | NY does not touch `combat_profile/` or `placeholder_policy.rs`; NY-40 may now edit `npc-combat-references.md` |

**V2 dependency map (NY-20).** The same map is in the V2 ledger as an architect note under D-NR13.

| NR packet | Waits for | Reuses | Note |
|---|---|---|---|
| V2 NR-21, NR-32a/b (Jaffa set 4: 584/710) | NY-22a and NY-26 integrated | the D-NY3 hold rule; the `getAmmoType` NVP | NY-32 is cancelled; nothing else to wait for |
| V2 NR-22..25 (creature melee 983/1433 on set 300) | NY-24b integrated; NY-31 as the pattern | `npc_ability_presentation`; event sets 1610-1619, sequences 3120-3129; the bindings are V2 NR-27a/b, specified by NR-20 | Each creature gets its own row, or stays unbound and labelled UNRESOLVED (D-NY2) |
| V2 NR-31, NR-33a/b, NR-26a/b (733 Fists), NR-36 | none | NY-11 hit sequences (integrated) | |
| V2 NR-35 (roster checks) | NY-25, NY-41 | the NY-25 name checks, the NY-41 presentation checks | |
| V2 NR-34 (Straegis Beacon, t77, lineup 1568) | none from NY | the NY-22a NVP if its ability is a `WP-*` Source | D-NR13: the Beacon **attacks**. NR-34r researches its ability, NR-20 specifies NR-37 (set 386), and NR-34 no longer pins it |
| V2 NR-40, NR-41 (lab) | NY-50 | the same lab lease if possible | |
| V2 NR-50, NR-51 (review, close-out) | NY-60, NY-61 | one campaign review and one close-out for the combined PR | |

## Packets

Statuses: Ready / BlockedDependency / BlockedDecision / Writing / Review / Integrated / UATPending / Done. "Merged" in a Depends cell means merged into the integration branch.

**Reconciled 2026-11-28 against git** (integration head `c0fd5fc00`, 202 commits ahead of `origin/main`, **not pushed**: no remote ref, no PR). Waves 1-4 are integrated; the sha is the `merge-noff` commit. The wave 3-4 review returned `ship` at pass 3 (`wave3-4-review-3`, fixes `adb9e4be0` and `c0fd5fc00`). Wave reviews since (reports in `.claude/reports/npc-combat-all/`, git-ignored): R1/R2 (`wave-review-3`, ruling in worknotes/waves-r1-r2-ruling.md), R3/F1 (`wave-r3-review-3`, ship), H1+H2 (`wave-h1h2-review-3`, ship). Current dispatch state: [RESUME.md](RESUME.md); [worknotes/next-dispatch-2026-11-28.md](worknotes/next-dispatch-2026-11-28.md) is history.

| Packet | Title | Wave | Agent | Depends | Status |
|---|---|---|---|---|---|
| NY-01 | Evidence registry and `corrective/` test stubs | 1 | packet-coder | none | Integrated `91c622197` |
| NY-02 | Move the `sequence_overrides` tests out of the file | 1 | packet-coder | none | Integrated `b7795945d` |
| NY-03 | Client hit-reaction pipeline (RE) | 1 | game-archaeology-specialist | G2 | Integrated `488439105` |
| NY-04 | Weapon-source Kismet decode: Sing, Burst, Melee, Beam (RE) | 1 | game-archaeology-specialist | G2 | Integrated `b70af2d8b` (re-merged `667aacaca`) |
| NY-05 | Native weapon-slot and stance inputs for an NPC Source (Ghidra) | 1 | game-archaeology-specialist | none | Integrated `33dde2fdb` |
| NY-11 | Send the effect's target hit sequence (D-NY1) | 1 | packet-coder | NY-01 merged | Integrated `922c793b7` |
| NY-06 | ScavDog attack binding and FMOD path (RE) | 2 | game-archaeology-specialist | G2 | Integrated `706514ac9` |
| NY-07 | Client name texts for the nameless templates (RE) | 2 | game-archaeology-specialist | G2 | Integrated `85d01ec61` |
| NY-08 | Guard vs Lieutenant original data (RE) | 2 | game-archaeology-specialist | G2 | Integrated `9af9c72b0` |
| NY-09 | AI behaviour audit against the findings | 2 | npc-ai-spawn-advisor | none | Integrated `417f0e309` |
| NY-10 | Lab: diagnostic probe of the ranged FX and the hit baseline | 2 | orchestrator with a lab-driver | ask first (D-NY11) | Done `3977808df` (partial; every presentation row NOT VERIFIED, redo at NY-50) |
| NY-20 | Gate: re-slice waves 3-4 from the research | gate | architect | NY-03..10 | Done `47d1c74c1` |
| NY-21 | Effect phase sequences 2000/2001/2007/2008 | 3 | packet-coder | - | Cancelled (F10: no Z12 rows; 2008 double-fires the Source FX) |
| NY-22 | Ranged weapon FX: the shared fix | 3 | - | - | Cancelled (re-sliced as NY-22a) |
| NY-22a | NPC phase sequences carry `getAmmoType=false` | 3 | packet-coder | NY-04, NY-05 | Integrated `a6797cb77` |
| NY-23 | `onEffectResults` EffectID and ResultCode | 3 | packet-coder | - | Cancelled (F11; SCT check moves to NY-50) |
| NY-24 | Per-template presentation binding (D-NY4) | 3 | - | - | Cancelled (re-sliced as NY-24a, NY-24b) |
| NY-24a | `npc_ability_presentation` table and loader (D-NY4) | 3 | packet-coder | D-NY4 | Integrated `3b724e960` |
| NY-25 | Attacker-name seeds (D-NY5) | 3 | packet-coder | NY-07, D-NY5 | Integrated `782c5f5aa` |
| NY-26 | Hold the ranged band (D-NY3) | 3 | packet-coder | D-NY3, NY-09 | Integrated `94b93cbf5` |
| NY-34 | Lieutenant torso | 3 | packet-coder | NY-08 | Integrated `593070f8a` |
| NY-24b | Use the presentation binding at the sequence send | 4 | packet-coder | NY-24a merged | Integrated `d5564ef90` |
| NY-35 | NPCs show their target to witnesses (`onTargetUpdate`) | 4 | packet-coder | NY-22a, NY-24a, NY-26 merged | Integrated `4e2b9c12c` |
| NY-31 | ScavDog attack sequence (set 1600, seq 3100) | 4 | packet-coder | NY-24b merged | Integrated `ba007f479` |
| NY-32 | Jaffa ranged residue | 4 | - | - | Cancelled (NY-22a covers 584; a Jaffa-only FAIL row becomes NY-53) |
| NY-33 | NID SMG residue | 4 | - | - | Cancelled (NY-22a covers 559; a NID-only FAIL row becomes NY-53) |
| NY-36 | AI fix 2 from the NY-09 audit | 4 | - | - | Cancelled (the audit found one fix) |
| NY-40 | Debug Area UAT checklist and RE index rows | 5 | packet-coder | waves 3-4, NX-16, NR-15 (all in) | Integrated `73b3abe29` |
| NY-41 | Regression sweep and registry results | 5 | packet-coder | waves 3-4 (in) | Integrated `318cc4452` |
| NY-50 | Lab: Z12 presentation run | 6 | orchestrator with a lab-driver | NY-40, NY-41, wave 5 review (ship at pass 3, wave5-review-3.md), ask first | BlockedDependency (lab-gated, unrun: the lab run was SKIPPED for PR 2 by owner decision; follow-up PR after L3) |
| NY-51 | Lab: Z12 behaviour run (same lease as NY-50) | 6 | orchestrator with a lab-driver | NY-40, NY-41, wave 5 review (ship at pass 3, wave5-review-3.md), ask first | BlockedDependency (lab-gated, unrun: SKIPPED for PR 2 by owner decision; follow-up PR after L3) |
| NY-52 | Lomiada's manual Z12 retest: audio and sync sign-off (D-NY8) | 6 | Lomiada (manual, live client with audio) | L3 (NY-53b, runs NY-50/51); the NY-53, NX-32 and NR-41 fix packets merged; D-NY8 (decided; NY-52 waits for L3 and the fixes) | BlockedDependency (NY-52: Lomiada after L3 and the fixes; lab-gated, unrun; sound and sync stay Lomiada's per D-NY8) |
| NY-53 | Lab fix packets (reserved, cut from NY-50/51 FAIL rows; ids 1601-1609, 3101-3119; must update the `map.len()` pin in `live_db_npc_ability_presentation_loads`) | 6 | packet-coder | NY-50, NY-51 | BlockedDependency |
| NY-53a | Shared hit-reaction pipeline: D-NY9a-g and the per-creature matrix (RE) | R1 | game-archaeology-specialist | none | Integrated `b612746bf` |
| NY-53f | Z14 creature name texts (RE; not 70, 72, 76) | R1 | game-archaeology-specialist | none | Integrated `3705168c6` (accepted with subject deviation, ny-53f-ruling.md) |
| NY-53c | Jaffa ranged effects during melee (investigation test) | R2 | npc-ai-spawn-advisor | none (merges after R1) | Integrated `29e7a00c8` |
| NY-53e | Death sequence audit (investigation) | R2 | npc-ai-spawn-advisor | none (merges after R1) | Integrated `94356af75` |
| NY-53b | Lab L3 (replaces the L2 plan; adds Z14 and the Titan debug run; adds the handoff § 3 rows T-PH, T-TK, T-RE, T-BM, H-NID-CD, H-J-MZ, H-SD-AB, Z-ID, Z-TW, Z-SP, X1-X4, see worknotes/lomiada-handoff-2026-11-29-reconcile.md § 3) | R3 | orchestrator with a lab-driver | R2 merged, ask first | BlockedDependency (lab-gated, unrun: the L3 lab run was SKIPPED for PR 2 by owner decision; follow-up PR after L3) |
| NY-53d-a | NPC turn rate: core and 100 ms facing tick (20000 units/s, NR-41b ruling) | F2 | packet-coder | L3-R shows the client snaps to server facing | BlockedDependency (lab-gated, unrun: the L3 lab run was SKIPPED for PR 2 by owner decision; follow-up PR after L3) |
| NY-53d-b | NPC turn rate: route `face_target` and the movement facing writes | F2 | packet-coder | NY-53d-a merged | BlockedDependency (lab-gated, unrun: the L3 lab run was SKIPPED for PR 2 by owner decision; follow-up PR after L3) |
| NY-53g | Rhinolion display name (D-NY14) | F1 | packet-coder | NY-53f merged; D-NY14 (decided) | Integrated `16a3eb8ac` (packet `07b5dccb9`, review fixes `9581567f2`) |
| NY-53h | Report hit sequences that send nothing (`no_hit_sequence`, `no_event_for_result_code`; spec in worknotes/ny-53a-ruling.md) | R3 | packet-coder | NY-53a merged | Ready (not in PR 2) |
| NY-53i-a | Death audit corrections (row 7d, hostile drone 1396 row, C8) | F1 | packet-coder | NY-53e and NR-41a merged (R2) | Integrated `51d723408` (packet `91e006b90`, review fixes `8c2375225`) |
| NY-53i-b | Death Kismet graph and humanoid death anims (RE; C3, C4, C9) | F1 | game-archaeology-specialist | none | Integrated `5fdd40e7c` (packet `7a4114a03`, review fixes `acd30cb97`, `85bd78ddf`) |
| NY-53i-c | Lab death beat per creature (inside L3-Z) | lab | orchestrator with a lab-driver | R2 merged; NY-53b; ask first | BlockedDependency (lab-gated, unrun: the L3 lab run was SKIPPED for PR 2 by owner decision; follow-up PR after L3) |
| NY-53i-d | Corpse InCombat clear before the DEAD delta (variant V1) | F2 | packet-coder | NY-53i-c confirms C5 (else cancelled) | BlockedDependency (lab-gated, unrun: the L3 lab run was SKIPPED for PR 2 by owner decision; follow-up PR after L3) |
| NY-53j | NPCs wait for melee inside reach | F2 | packet-coder | D-NY15 = B (not taken) | **Cancelled** (Dropped/Superseded by D-NY15 = A; not built) |
| NY-53l | Z14 bodies 74, 78, 81: hit SequenceNames and SequenceListPlayer node names (RE; NY-53a ruling F4) | R3 | game-archaeology-specialist | NY-53a merged | Ready (not in PR 2) |
| NY-53m | Sing_Target PlayOneShot 2368 and what the player body's Abilities slot holds for key Hit (RE; NY-53a ruling F5) | R3 | game-archaeology-specialist | NY-53a merged | Ready (not in PR 2) |
| NY-53n | Pin the NPC attack send order against the AoI and AI ticks (TEST ONLY; worknotes/sync-hiccup-packets-2026-11-29.md) | S1 | npc-ai-spawn-advisor | none | Integrated `569ee6120` |
| NY-53o | Cell tick timing telemetry: `cell_tick_slow`, `cell_tick_window` (measurement, no behaviour change) | S1 | packet-coder | none | Integrated `27f5643a9` |
| NY-53p | Lab L3-Q: sync measurement M1-M9 (inside the NY-53b lease) | lab | orchestrator with a lab-driver | NY-53n merged; NY-53o preferred; ask first | BlockedDependency (lab-gated, unrun: the L3 lab run was SKIPPED for PR 2 by owner decision; follow-up PR after L3) |
| NY-54a | Client target-frame inputs: fields, the property or method each reads, timing (RE) | H1 | game-archaeology-specialist | none | Integrated `009a81219` |
| NY-54b | What the server sends a target frame, template 79 against 24 (investigation test) | H1 | aoi-witness-broadcast | none | Integrated `96950b5d4` |
| NY-54c | Creature one-shot activation: how an AnimTree plays an Effect_Source one-shot (Ghidra; NR-41b U1, U2, U4) | H1 | game-archaeology-specialist | none (Q9 lock shared with NY-54a) | Integrated `fd59f1dac` |
| NY-54d | Forward body extents of the Z14 roster from mesh bounds and scale (RE) | H1 | game-archaeology-specialist | none | Integrated `463ad1c88` |
| NY-54e | Stop distance, melee reach and Twilla 1433 selection per creature (investigation test) | H1 | npc-ai-spawn-advisor | none | Integrated `59691f4f9` |
| NY-54f | Twilla two-part presentation: top and bottom halves on attack, hit and death (RE) | H1 | game-archaeology-specialist | none | Integrated `e73a0085e` |
| NY-54g | Titan beam aim and Heart presentation (RE) | H2 | game-archaeology-specialist | none | Integrated `e1a3d5064` |
| NY-54h | Straegis and Titan sound evidence (RE; audio stays Lomiada's, D-NY8) | H2 | game-archaeology-specialist | none | Integrated `3746281cb` |
| NY-54i | Requirements for a client-side Horden reconstruction (docs) | H2 | game-archaeology-specialist | none | Integrated `de1bb81c7` |
| NY-54j | NID cover cadence (investigation test; the general AI cadence is NY-53n's) | H2 | npc-ai-spawn-advisor | none | Integrated `5c0de736d` |
| NY-54k | Gate: cut the fixes NY-54l-p from H1, H2 and L3 evidence (architect) | gate | architect | NY-54a-j merged (done); NY-53b (L3) run | BlockedDependency (on L3; the L3 run was SKIPPED for PR 2 by owner decision). Owes the review items D1-D4: [wave-h1h2-review-1.md](#nys-open-items) |
| NY-54l | Per-template chase stop distance and reach; replaces NR-41d (reserved) | reserved | at gate | NY-54d and NY-54e confirm H1 (NY-54k) | BlockedDependency |
| NY-54m | Target-frame delivery fix (reserved) | reserved | at gate | NY-54a and NY-54b show a server-side gap (NY-54k) | BlockedDependency |
| NY-54n | Titan beam aim and Heart (reserved) | reserved | at gate | NY-54g finds a server-only path (NY-54k) | BlockedDependency |
| NY-54o | Twilla second-half rows (reserved) | reserved | at gate | NY-54f finds a server-only path (NY-54k) | BlockedDependency |
| NY-54p | Creature one-shot NVP fix, shared by every creature tree (reserved) | reserved | at gate | NY-54c names a variant and H-SD-AB shows the bite (NY-54k) | BlockedDependency |
| NY-60 | Campaign review loop (with NX-40, NR-50) | 7 | packet-reviewer | wave 6 | BlockedDependency |
| NY-61 | Close-out (with NX-41, NR-51) | 7 | documentation-writer | NY-60 | BlockedDependency |

51 rows (history; superseded by the PR 2 counts paragraph below): 29 done or integrated, 8 cancelled, 14 left. NY-53a-g come from Lomiada's UAT follow-up ([worknotes/lomiada-uat-2026-11-28-reconcile.md](worknotes/lomiada-uat-2026-11-28-reconcile.md)); packet specs are in its § 3. NY-53d-a/b, NY-53g, NY-53i-a..d and NY-53j are specced in [worknotes/followup-packets-2026-11-28.md](worknotes/followup-packets-2026-11-28.md) (waves F1 and F2). NY-53i-e is not a packet: Horden's missing death animation is a known limitation row in the NY-52 checklist. NY-53h (hit-sequence telemetry) is cut in worknotes/ny-53a-ruling.md; NY-53l and NY-53m are the two RE follow-ups from the same ruling. NY-50 and NY-51 run as part of L3 (NY-53b).

NY-53n, NY-53o and NY-53p (2026-11-29, three more rows: 54 in all, 17 left) come from Lomiada's "hiccups or quick reactions" relay. They are investigation only; the fixes are cut from their evidence. Spec, hypotheses H1-H7, thresholds M1-M9 and D-NY16 (BlockedDecision, raised only if H4 is confirmed): [worknotes/sync-hiccup-packets-2026-11-29.md](worknotes/sync-hiccup-packets-2026-11-29.md).

NY-54a-p (2026-11-29, sixteen more rows: 70 in all, 33 left) come from Lomiada's handoff relay. NY-54a-j (waves H1 and H2) are Ready, RE or investigation only, with no lab. NY-54k gates the reserved fixes NY-54l-p, which are cut only on their conditions. The § 3 L3 rows are in NY-53b's scope. Spec, and decisions D-NY18 and D-NY19: [worknotes/lomiada-handoff-2026-11-29-reconcile.md](worknotes/lomiada-handoff-2026-11-29-reconcile.md). NR-41d is held (not merged; superseded by NY-54l), so it has no row here.

**PR 2 close-out counts (2026-11-29).** Of the 70 rows: NY-53n, NY-53o and NY-54a-j are Integrated (twelve rows) into `npc-combat-all/pr2-integration`; NY-53h, NY-53l and NY-53m are Ready but not in PR 2; NY-54k is the gate (BlockedDependency on L3); NY-54l-p are reserved; NY-50, NY-51, NY-52, NY-53b, NY-53d-a/b, NY-53i-c/d and NY-53p are lab-gated and unrun. TEST ONLY / NOT TESTED LIVE: every integrated NY-54 packet is RE or a live-DB investigation test, none is a live client pass. **Owed to the NY-54k gate (wave H1+H2 review pass 1, `.claude/reports/npc-combat-all/wave-h1h2-review-1.md`):** D1, the NY-54l contract conflict (`stop = COMBINED_RADII + h` against NY-54e's `reach + radius`; NY-54e refuted H1, so the NY-54l condition is not met as worded; also what `h` is for the Titan and for radial bodies 77, 80, 81); D2, the sub-range assignment above; D3, whether NY-54j finding 3 (a dropped launch during a cover walk) is a defect, to be raised with the L3 cast-to-cast measurement; D4, only the NY-54e report is tracked in git under `.claude/reports/`, which is ignored (`.gitignore`), so the other ten NY-54 reports are not committed (documentation debt unless the owner wants them kept).

Follow-ups carried from the wave 3-4 review (no packet yet): `fight.rs` is 590 lines (soft cap 500), so a later packet splits it; the generated blocks are stale (`regen.py --check --skip-crate-graph`), and the close-out regenerates them.

## ETA (remaining, estimate)

| Phase | Packets | Working sessions | Gated by | Basis |
|---|---|---|---|---|
| Waves 1-5, R1-R3, F1, S1, H1, H2 | integrated (NY-53n/o and NY-54a-j included) | done 2026-11-29 (PR 2, TEST ONLY / NOT TESTED LIVE) | none | evidence (git) |
| NY-53h, NY-53l, NY-53m, NX-32e | 4 packets | 0.5 | none (Ready, not in PR 2) | estimate |
| Wave 6 lab (NY-50 + NY-51, one lease) | 1 lab session | 0.5-1, plus lab waits | a yes, the lab being free; SKIPPED for PR 2 by owner decision, runs in the follow-up PR after L3 | estimate |
| NY-53d-a/b, NY-53i-d, NY-54k and NY-54l-p | up to 8 packets | 1 | L3 evidence (follow-up PR) | estimate |
| NY-52 Lomiada's retest | 1 session | Lomiada's time | L3 and the fixes (D-NY8 decided) | estimate |
| Wave 7 (NY-60, NY-61), run with NX-40/41 and NR-50/51 | 2 | shared with the combined close | every campaign's last wave | estimate |

## Cost-aware note

- The cost drivers were the six RE packets and the lab sessions; NY-50 and NY-51 remain.
- NY-20 split the two domain-agent packets (NY-22, NY-24) into Haiku `packet-coder` packets of about 40k working tokens each: NY-22a, NY-24a and NY-24b. Every wave 3-4 packet is a packet-coder packet.
- To save money: run NY-50 and NY-51 in one lease and one login. NY-21, NY-23, NY-32, NY-33 and NY-36 are cancelled; NY-53 is reserved and cut only from FAIL rows.
- Opus rules only (NY-20 and review rulings). It never writes a fix.

## Status docs

`docs/gap-analysis*`, `docs/project-status.md` and `docs/guides/unified-uat.md` change once, in NY-61, together with NX-41 and NR-51. Per-packet progress lives in this folder.
