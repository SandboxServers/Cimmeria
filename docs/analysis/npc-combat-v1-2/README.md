# NPC combat V1.2: corrective work from the manual Z12 UAT

Type: campaign ledger. Audience: the orchestrator, packet agents and the campaign owner. Last updated: 2026-11-28 (architect scoping; waves 1-2 dispatchable).
Companions: [work-packets.md](work-packets.md) (dispatch rules, rules, contract, waves 1-2), [work-packets-w3-w7.md](work-packets-w3-w7.md) (gate NY-20, waves 3-7), [RESUME.md](RESUME.md).
Follows: [npc-combat-reference](../npc-combat-reference/README.md) (V1). Ships with: [npc-combat-v1-1](../npc-combat-v1-1/README.md) (NX) and [npc-combat-v2](../npc-combat-v2/README.md) (NR), in one combined PR.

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
| D-NY1 | Send the effect's target-side hit sequence | Decided (architect) | On every hit, for each effect of the ability that has an event set, send the event for the result code (C7) to the target and its witnesses, with Source = attacker. This holds for players and NPCs alike. It is legacy parity (F1a), server-only and needs no client patch. NY-11 sends hit events 2002-2006; NY-21 adds 2000/2001/2007/2008. |
| D-NY2 | No generic substitution | Decided (architect) | A new NVP or sequence names only assets from the creature's own packages or its own weapon KD. If no such asset exists, the row stays UNRESOLVED; we do not borrow one. |
| D-NY3 | Tactical range for a ranged-capable NPC | **BlockedDecision (owner)** | Recommended: beyond melee reach, with a ranged ability that can reach the target, the NPC **holds position while that ability cools down** instead of falling back to melee. It closes only (a) with no line of sight, (b) when the target is beyond the ranged max (stop at ranged max minus 2 m), or (c) when the target is inside `NPC_MELEE_RANGE`, where the D-NC4 melee-first rule still applies. RECONSTRUCTED: the legacy server had no rule (F6). This reverses `melee_reach.rs:182`. The alternative, keep today's fallback, leaves defect §4 open. NY-26 implements it. |
| D-NY4 | Binding a creature-specific presentation to a shared ability (1433, and possibly 584/559) | **BlockedDecision (owner; new resources table)** | Recommended: a new seed table `resources.npc_ability_presentation (template_id, ability_id, event_set_id)` under `db/resources/`, read once at load. The sequence send uses that row's event set instead of the ability's when the caster's template matches. The combat log keeps "Mob Strike", and no other creature changes. The alternative is a cloned ability id per creature, which the client shows as "<Unknown Ability>" (NX-08) unless the #840 cooked resync adds entries. NY-24 implements it. |
| D-NY5 | Names where the client has no text (t76 ScavDog, and 70, 72, 207, 220, 1569 if NY-07 finds none) | **BlockedDecision (owner)** | Recommended: a literal RECONSTRUCTED `name` on the template (it reaches the client through `onBeingNameUpdate`), labelled in the seed comment. Use the nearest client noun NY-07 finds (for example a "Scav" text). The alternative, leave the name blank, keeps "'s Mob Strike". A template whose client text exists (t4 -> 6968, if NY-07 confirms it) is evidence-backed and needs no decision. |
| D-NY6 | Lieutenant differences | Decided (architect) | Only evidence-backed differences: the 159 torso, plus whatever NY-08 finds in client or legacy data. No invented rank perks. |
| D-NY7 | Release shape | Decided (architect; extends D-NX12) | NY ships in the combined NX+NR PR from `npc-combat-v1-1/integration-nx-nr` (worktree `npc-combat-all`). `ops` cuts every packet branch at the integration head ("branch at SHA"). The coder's first step merges the current integration head into its branch, and reviewers review only the packet's own commits. After `ship`, `ops` merges the packet back with `merge-noff.ps1`. |
| D-NY8 | Who signs off sound and on-screen sync | **BlockedDecision (owner)** | Recommended: the lab proves each presentation row with `image: true` screenshots plus client telemetry (`client.engine.spawn_actor` for emitters, `client.audio.event` for sounds). Then Lomiada or the owner repeats the manual Z12 test as the Definition-of-Done sign-off (NY-52), because the lab has no audio (G1). |
| D-NY9 | A fix needing a client patch | Decided (architect) | Out of scope here. Record it UNRESOLVED with its root cause and blocker; the orchestrator raises it with the maintainers (G3). |
| D-NY10 | Id blocks | Decided (architect) | Event sets 1600-1619 and sequences 3100-3129 (checked free 2026-11-28 in the seeds and both cooked paks; V2 C2 leaves 1560-1599 and 3050-3099 untouched). Details in C1. |
| D-NY11 | Lab use and evidence | Decided (inherits D-NC7) | No packet drives the lab. The orchestrator runs NY-10, NY-50 and NY-51 with a lab-driver after asking "may I use the lab now?" and getting a yes. A presentation row is Done only on live-client evidence (C8). |
| D-NY12 | Shared runtime first | Decided (architect) | The NPC-specific packets (wave 4) wait for the shared ones (NY-11, NY-21, NY-22) so a creature fix never masks a shared defect. |

Owner decisions open: **D-NY3, D-NY4, D-NY5, D-NY8**.

## Coordination with V1.1 (NX) and V2 (NR)

Integration head at scoping: `86b00107b` (NX-20 merged).

| Packet | State | Overlap with NY | Rule |
|---|---|---|---|
| NX-12a/12b, NX-13 | Integrated | The Titan sets 1550-1554 and sequences 3030-3034 are the binding reference (`straegis_titan_events.sql`, `sequence_overrides.rs:137-181`). The Titan's hits get NY-11's target sequences as well. | NY-02 only moves the tests; NY-31 copies the Titan shape |
| NX-17 | Integrated | Horden effect 1092 (983 Bite). Horden has no name (F4) and no animation (G1 of V1.1). | NY-25 lists template 72 under D-NY5. NY-11 sends 1092's hit set only if it has one. |
| NR-12 | Integrated | Firearm humans use 559 on set 366, so they share F2. | Fixed by NY-22; re-checked in NY-41 |
| NR-14 | Integrated | AMBRat uses 983 on set 300, so it shares F3a. | Re-checked in NY-41. A creature binding needs D-NY4 (NY-24). |
| NX-16 | In flight (`titan.rs`, the V1.1 registry, `docs/content/debug-area.md`) | `docs/content/debug-area.md` | NY-40 waits for NX-16 to merge |
| NX-20 | Integrated at `86b00107b` | `creatures/v1_regression.rs` pins the V1 ability set ids | NY must not change a V1 ability set id; NY-41 runs that suite |
| NR-15 | In flight (`combat_profile/`, `reference/placeholder_policy.rs`, `docs/gameplay/npc-combat-references.md`) | none in code. `npc-combat-references.md` is shared docs. | NY does not touch `combat_profile/` or `placeholder_policy.rs`; NY-40 edits `npc-combat-references.md` only after NR-15 merges |
| NR-21, NR-32a/b | Not started | Ability set 4 with 584 (Jaffa ranged) | **Wait for** NY-22 and NY-32 |
| NR-22..25 | Not started | Creature melee 983/1433 on set 300 | **Wait for** NY-11 and NY-24. Each creature gets its own presentation row via the NY-24 mechanism, or stays invisible and labelled. |
| NR-31, NR-33, NR-26 (733 Fists), NR-36 | Not started | Hit reaction | **Wait for** NY-11; nothing else to reuse |
| NR-35 | Not started | Roster checks | **Reuse** the NY-25 name checks and the NY-41 presentation checks |
| NR-34 | Not started | Hold fire | Unaffected |
| NR-40, NR-41 (lab) | Not started | Lab | Run after NY-50, in the same lab session if possible |
| NR-50, NR-51, NX-40, NX-41 | Not started | Campaign review and close-out | NY-60 and NY-61 run with them: one campaign review over the combined PR, one close-out |

NY-20 writes these rules into the V2 ledger as an architect note (the only edit NY makes to another campaign's folder).

## Packets

Statuses: Ready / BlockedDependency / BlockedDecision / Writing / Review / Integrated / UATPending / Done. "Merged" in a Depends cell means merged into the integration branch.

| Packet | Title | Wave | Agent | Depends | Status |
|---|---|---|---|---|---|
| NY-01 | Evidence registry and `corrective/` test stubs | 1 | packet-coder | none | Ready |
| NY-02 | Move the `sequence_overrides` tests out of the file | 1 | packet-coder | none | Ready |
| NY-03 | Client hit-reaction pipeline (RE) | 1 | game-archaeology-specialist | G2 | Ready |
| NY-04 | Weapon-source Kismet decode: Sing, Burst, Melee, Beam (RE) | 1 | game-archaeology-specialist | G2 | Ready |
| NY-05 | Native weapon-slot and stance inputs for an NPC Source (Ghidra) | 1 | game-archaeology-specialist | none | Ready |
| NY-11 | Send the effect's target hit sequence (D-NY1) | 1 | packet-coder | NY-01 merged | BlockedDependency (NY-01) |
| NY-06 | ScavDog attack binding and FMOD path (RE) | 2 | game-archaeology-specialist | G2 | Ready |
| NY-07 | Client name texts for the nameless templates (RE) | 2 | game-archaeology-specialist | G2 | Ready |
| NY-08 | Guard vs Lieutenant original data (RE) | 2 | game-archaeology-specialist | G2 | Ready |
| NY-09 | AI behaviour audit against the findings | 2 | npc-ai-spawn-advisor | none | Ready |
| NY-10 | Lab: diagnostic probe of the ranged FX and the hit baseline | 2 | orchestrator with a lab-driver | ask first (D-NY11) | Done (partial; redo at NY-50) |
| NY-20 | Gate: re-slice waves 3-4 from the research | gate | architect | NY-03..10 | BlockedDependency |
| NY-21 | Effect phase sequences 2000/2001/2007/2008 | 3 | packet-coder | NY-11, NY-20 | BlockedDependency |
| NY-22 | Ranged weapon FX: the shared fix | 3 | rust-gameserver-dev | NY-20 | BlockedDependency |
| NY-23 | `onEffectResults` EffectID and ResultCode (conditional) | 3 | packet-coder | NY-03, NY-20 | BlockedDependency |
| NY-24 | Per-template presentation binding (D-NY4) | 3 | rust-gameserver-dev | D-NY4, NY-20 | BlockedDecision |
| NY-25 | Attacker-name seeds (D-NY5 for no-text templates) | 3 | packet-coder | NY-07; D-NY5 for t76 and the rest | BlockedDependency |
| NY-26 | Tactical range for ranged-capable NPCs (D-NY3) | 3 | packet-coder | D-NY3, NY-09 | BlockedDecision |
| NY-31 | ScavDog attack sequence (set 1600, seq 3100) | 4 | packet-coder | NY-02, NY-06, NY-24 | BlockedDependency |
| NY-32 | Jaffa ranged residue (reserved) | 4 | packet-coder | NY-22, NY-50 if needed | BlockedDependency |
| NY-33 | NID SMG residue (reserved) | 4 | packet-coder | NY-22, NY-50 if needed | BlockedDependency |
| NY-34 | Lieutenant: evidence-backed differences | 4 | packet-coder | NY-08 | BlockedDependency |
| NY-35 | AI fix 1 from the NY-09 audit (reserved) | 4 | packet-coder | NY-09, NY-20, NY-26 | BlockedDependency |
| NY-36 | AI fix 2 from the NY-09 audit (reserved) | 4 | packet-coder | NY-09, NY-20, NY-35 | BlockedDependency |
| NY-40 | Debug Area UAT checklist and RE index rows | 5 | packet-coder | waves 3-4, NX-16, NR-15 | BlockedDependency |
| NY-41 | Regression sweep and registry results | 5 | packet-coder | waves 3-4 | BlockedDependency |
| NY-50 | Lab: Z12 presentation run | 6 | orchestrator with a lab-driver | NY-40, NY-41, ask first | BlockedDependency |
| NY-51 | Lab: Z12 behaviour run | 6 | orchestrator with a lab-driver | NY-40, NY-41, ask first | BlockedDependency |
| NY-52 | Owner or Lomiada manual Z12 retest (D-NY8) | 6 | owner | NY-50, NY-51, D-NY8 | BlockedDecision |
| NY-53 | Lab fix packets (reserved, cut from NY-50/51) | 6 | packet-coder | NY-50, NY-51 | BlockedDependency |
| NY-60 | Campaign review loop (with NX-40, NR-50) | 7 | packet-reviewer | wave 6 | BlockedDependency |
| NY-61 | Close-out (with NX-41, NR-51) | 7 | documentation-writer | NY-60 | BlockedDependency |

32 packets in 7 waves, plus the NY-20 gate (an architect step, counted among the 32).

## ETA (wall clock, wide fan-out)

| Phase | Parallel width | Wall clock | Gated by |
|---|---|---|---|
| Waves 1 and 2 together | 10 agents (NY-11 after NY-01) plus NY-10 in the lab | 3-4 h with packet reviews | G2, the lab and a yes for NY-10 |
| NY-20 gate | 1 architect | 0.5 h | NY-03..10 |
| Wave 3 | up to 6 | 3-4 h | D-NY3, D-NY4, D-NY5 |
| Wave 4 | up to 6 | 2-3 h | wave 3 |
| Wave 5 | 2 | 1 h | waves 3-4, NX-16, NR-15 |
| Wave 6 lab | 1 lab session, plus the owner retest | 2-3 h, plus the owner's time | a yes, D-NY8 |
| Wave 7 | 2 | 1.5 h | the combined NX/NR close |
| **Total** | | **13-18 h**, plus owner and lab waits | |

## Cost-aware note

- The cost drivers are the six RE packets (NY-05 is the heaviest Ghidra session) and the three lab sessions.
- Implementation runs on Haiku `packet-coder` at about 40k working tokens per packet; NY-22 goes to `rust-gameserver-dev` because its shape depends on NY-04/05/10.
- To save money: run NY-10 inside one lease that also baselines the hit reaction, and run NY-50 and NY-51 in one lease and one login. NY-32, NY-33, NY-35, NY-36 and NY-53 are reserved: the gate or the lab cancels any it does not need.
- Opus rules only (NY-20 and review rulings). It never writes a fix.

## Status docs

`docs/gap-analysis*`, `docs/project-status.md` and `docs/guides/unified-uat.md` change once, in NY-61, together with NX-41 and NR-51. Per-packet progress lives in this folder.
