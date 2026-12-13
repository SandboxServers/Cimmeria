# NPC combat master: Jaffa role ladder and kit proposal (NM-J56)

- **Type:** reference (proposal register). **Audience:** engineers and the owner (the owner batch in section 5).
- **Packet:** NM-J56, Addendum 8, decision D-NM105. Docs only. **Last updated:** 2026-12-12.
- **Companions:** [jaffa-ability-candidates.md](jaffa-ability-candidates.md) (the NM-J17 inputs; every Id, number and label here comes from it), [jaffa-master-registry.md](jaffa-master-registry.md) (rank field F6), [ability-evidence.md](ability-evidence.md), [../npc/jaffa-family.md](../npc/jaffa-family.md), [../addendum-8-gate.md](../addendum-8-gate.md), [../work-packets-ad8-j4.md](../work-packets-ad8-j4.md) (J5 and J63).

**This file assigns nothing.** Every kit below is a PROPOSAL. Nothing was tested live, in the lab, in x64dbg or in Ghidra, and no client file was opened for this packet: the client facts are copied from NM-J17 (which hashed its four `.upk` copies, see its Sources table) and are only as good as that note. What this packet did not check is listed in section 6.

## 1. Rules that shape the tables (OWNER DECISION D-NM105, 2026-12-12)

1. Progression is by role: soldier up to boss. A rank differs by role and kit, not only by bigger numbers.
2. **No shotgun abilities** (1833 is excluded) and **no pet abilities** (1652 and 1654 are excluded).
3. **Original Staff specials come last.** An original special (1482, 1676, 1691, 1695, 1724, 2327, 2329, 2330, 2332, 2333, 2445, 2449) enters a kit only after five things are done for it: effects, targeting, cooldowns, presentation and counterplay. Section 3 shows where each stands; none is done today.
4. Provenance and the proposed balance are recorded per row; consequential kit choices go to the owner as one batch (section 5).

Labels follow the packet rules: ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED, TEST ONLY / NOT TESTED LIVE, PROPOSAL, OWNER DECISION. Every proposed number is a PROPOSAL (RECONSTRUCTED where it extends a legacy value) and is TEST ONLY / NOT TESTED LIVE.

## 2. The ladder and the baseline kit

Rank names follow the registry field F6: soldier, guard, lieutenant, officer, captain, elite, boss (`jaffa-master-registry.md:25`). The J17 role words map as follows (PROPOSAL): heavy to elite, ranged specialist to lieutenant, royal guard to guard (the shipped template 209 "Anat's Royal Guard" is a guard-rank staff Jaffa, `jaffa-family.md:71`), the rest by name.

**Baseline kit (exists today).** Set 4 = {584 Staff Auto Attack, 710 Staff Melee AA}: 584 ranged, cooldown 3 s, effect 646, event set 3; 710 melee, cooldown 2 s, effect 736, event set 300 (EARLIEST LEGACY DATA, `ability-evidence.md:108,110`). Set 390 = {733 Fists Melee AA} for the unarmed variants (STRONGLY INFERRED binding). A staff Jaffa uses the lowest-id off-cooldown ability in its set (CURRENT CIMMERIA IMPLEMENTATION). Absolute damage of effects 646 and 736 was not re-read for this packet (UNRESOLVED here); balance below is therefore given as a multiple of the baseline hit, written "xB", not as numbers.

Because the base kit is the only presentation-ready kit, a rank can differ today without any special: by AI role, stats and positioning (J4 group tactics, D-NM104: staff Jaffa are mostly ranged and use positions and cover). Section 4 proposes that.

## 3. Readiness of each original special (the D-NM105 gate)

"Done" needs all five columns. Source for every cell: NM-J17 Tables A and B.

| Id | Effects (damage values) | Targeting | Cooldown | Presentation | Counterplay | Gate |
|---|---|---|---|---|---|---|
| 1482 Ground Blast | partly: 2140 has NVP values, primary -500/-50 is text only | ground, radius short | 3 s (EARLIEST LEGACY DATA) | event set 3 only: flash and sound, no bolt, no VFX (STRONGLY INFERRED) | 2 s warmup, leave radius | **closest**; open: primary values, VFX, NPC warmup |
| 1691 Radiated Blasts | no NVP rows | single | 0 s | set 3, no bolt | channel 5 x 0.8 s | open |
| 1695 Reign Of Chaos | no NVP rows | single | 0 s | set 3, no bolt | as 1691 | open |
| 1676 Leadership | no NVP rows | self, radius short | 0 s | none (set 308 unwired) | kill the buffer | open |
| 1724 Intimidation | no NVP rows | single | 45 s | none (set 623 unwired) | Mental Resist 2726 unclear | open |
| 2327 ChargedBlast | no NVP rows | cone | 0 s | none | step out of cone | open |
| 2329 Starburst | no NVP rows | ground, radius medium | 0 s | none | leave radius | open |
| 2330 Stormburst | no NVP rows | ground, radius medium | 0 s | none | leave radius | open |
| 2332 MaximumBlast | no NVP rows | ground, radius medium | 0 s | none | leave radius | open |
| 2333 Weapon of Terror | no NVP rows | cone, fear | 0 s | none | step out of cone | open |
| 2445 MultiPump | no NVP rows | single plus cone, knockback | 0 s | none | keep distance | open |
| 2449 IncinerateArea | no NVP rows | ground, radius short, 30 s DOT | 0 s | none | leave area | open |

Reading: no special passes the gate (EARLIEST LEGACY DATA for the cells; the gate status is this packet's inference from them). Twelve of seventeen candidates would play nothing today (no event set, CURRENT CIMMERIA IMPLEMENTATION per NM-J17). Cooldown 0 on most rows is a hazard, not a design: the selector would pick a cooldown-0 ability every time if its id sits below the auto-attack, so any admitted special needs a proposed cooldown below (section 4, PROPOSAL).

## 4. One table per role

Columns: ability; provenance; effect; targeting; cooldown; presentation status; counterplay; proposed balance. "Today" rows use only 584, 710 and 733 and are the proposal for the first release of the ladder. "Gated" rows are admitted only when section 3 is all done for that ability. Presentation status "ready (partial)" means flash and sound without the bolt on templates other than 34, 1380 and 1381 (NM-J13, STRONGLY INFERRED).

### 4.1 Soldier

| Ability | Provenance | Effect | Targeting | Cooldown | Presentation | Counterplay | Proposed balance |
|---|---|---|---|---|---|---|---|
| 584 Staff Auto Attack | EARLIEST LEGACY DATA | ranged bolt | single, weapon range | 3 s | ready (partial); chain ORIGINAL CLIENT VERIFIED per sound-inventory.md:69 (not re-read here), NOT TESTED LIVE | break line of sight | 1.0 xB (PROPOSAL baseline) |
| 710 Staff Melee AA | EARLIEST LEGACY DATA; payload RECONSTRUCTED | melee | single, melee | 2 s | chain not traced | keep range | 1.0 xB |
| 733 Fists Melee AA (unarmed variants only) | EARLIEST LEGACY DATA; set binding STRONGLY INFERRED | melee | single | 2 s | no Jaffa-body unarmed Kismet found | keep range | 1.0 xB |

No gated slot. Role: stays at range, takes cover, closes only when cornered (PROPOSAL, J4).

### 4.2 Guard

| Ability | Provenance | Effect | Targeting | Cooldown | Presentation | Counterplay | Proposed balance |
|---|---|---|---|---|---|---|---|
| 584, 710 | as soldier | as soldier | as soldier | 3 s, 2 s | as soldier | as soldier | 1.0 xB; more health (stat, PROPOSAL) |
| 2445 MultiPump (gated) | EARLIEST LEGACY DATA row; no authored mapping to a Jaffa (UNRESOLVED) | single hit plus short cone, knockback | single plus cone | proposed 12 s (RECONSTRUCTED, legacy 0 s) | none | keep distance | 1.2 xB single, cone 0.6 xB |

Role: holds a position beside the group, protects its lieutenant (PROPOSAL, J4).

### 4.3 Lieutenant

| Ability | Provenance | Effect | Targeting | Cooldown | Presentation | Counterplay | Proposed balance |
|---|---|---|---|---|---|---|---|
| 584, 710 | as soldier | as soldier | as soldier | 3 s, 2 s | as soldier | as soldier | 1.1 xB |
| 1691 Radiated Blasts (gated) | EARLIEST LEGACY DATA; mission-batch name `MS018_062008`, no tree | 5 channelled pulses, 0.8 s apart, -200/-20 text | single | proposed 15 s | ready (partial) | channel breaks on movement (CURRENT CIMMERIA IMPLEMENTATION); break line of sight | pulse 0.5 xB, total 2.5 xB |

Role: ranged specialist; the first rank where a special is the closest to ready (the presentation half only).

### 4.4 Officer

| Ability | Provenance | Effect | Targeting | Cooldown | Presentation | Counterplay | Proposed balance |
|---|---|---|---|---|---|---|---|
| 584, 710 | as soldier | as soldier | as soldier | 3 s, 2 s | as soldier | as soldier | 1.2 xB |
| 1724 Intimidation (gated) | EARLIEST LEGACY DATA; Sholva tree ability, so a player skill first (UNRESOLVED whether any Jaffa used it) | 10 s Fear, taunt 100 | single, range 2000 | 45 s (legacy) | none; set 623 unwired (RECONSTRUCTED choice) | Mental Resist 2726: UNRESOLVED | fear 10 s, shortened on players to 4 s (PROPOSAL, owner call) |

Template 143 "Ra's Officer" is listed among the set 390 (unarmed) templates (`jaffa-family.md:127-128`); whether it is a production combatant at all is open under NM-J52 (trained combatant, genuine reference or debug-only), so this kit applies only if J52 returns trained combatant: 733 plus the same special.

### 4.5 Captain

| Ability | Provenance | Effect | Targeting | Cooldown | Presentation | Counterplay | Proposed balance |
|---|---|---|---|---|---|---|---|
| 584, 710 | as soldier | as soldier | as soldier | 3 s, 2 s | as soldier | as soldier | 1.3 xB |
| 1676 Leadership (gated) | EARLIEST LEGACY DATA; effects 2061 and 2062 | +50% Focus regen, 20 s, group buff, High threat | self, radius short | proposed 45 s | none; set 308 unwired, PFX-leadership exists (ORIGINAL CLIENT VERIFIED asset, per NM-J17 Table B, not re-read here) | kill or interrupt the captain (2 s warmup) | Focus regen buff only, no damage buff (PROPOSAL; a damage buff changes group balance) |

### 4.6 Elite

| Ability | Provenance | Effect | Targeting | Cooldown | Presentation | Counterplay | Proposed balance |
|---|---|---|---|---|---|---|---|
| 584, 710 | as soldier | as soldier | as soldier | 3 s, 2 s | as soldier | as soldier | 1.4 xB |
| 1482 Ground Blast (gated) | EARLIEST LEGACY DATA; only candidate with NVP values (effect 2140) | AE blast, -500/-50 text, secondary -300/-30 | ground, radius short | 3 s legacy; proposed 10 s | set 3 only; VFX 1778 sends none | 2 s warmup, leave radius | 2.0 xB |
| 1695 Reign Of Chaos or 2449 IncinerateArea (choice, gated) | EARLIEST LEGACY DATA | 1695: 5 pulses; 2449: -500/-50 plus 30 s fire DOT | single, or ground radius short | proposed 20 s | 1695 ready (partial); 2449 none | break LOS; leave burning area | 1695 as 1691 x 1.2; 2449 hit 2.0 xB, DOT 0.15 xB per tick (RECONSTRUCTED) |

### 4.7 Boss

| Ability | Provenance | Effect | Targeting | Cooldown | Presentation | Counterplay | Proposed balance |
|---|---|---|---|---|---|---|---|
| 584, 710 | as soldier | as soldier | as soldier | 3 s, 2 s | as soldier | as soldier | 1.6 xB |
| 1482 Ground Blast (gated) | as elite | as elite | as elite | proposed 8 s | as elite | as elite | 2.0 xB |
| 2332 MaximumBlast (gated) | EARLIEST LEGACY DATA; -1000/-100, the largest number in the list | AE blast | ground, radius medium | proposed 30 s | none; 3331 has no event set | 2 s warmup (PROPOSAL: lengthen to 3 s for a boss), leave radius | 4.0 xB, telegraphed |
| 2333 Weapon of Terror (gated, optional) | EARLIEST LEGACY DATA; J17 role was royal guard (guard); moved to boss here (PROPOSAL, owner call) | cone fear plus damage | cone, weapon | proposed 40 s | none | step out of cone | cone 1.5 xB, fear 4 s |

Not on any ladder row: 1652, 1654 (pet), 1833 (shotgun), 1679, 1859 (no presentation or data), 2327, 2329 and 2330 (surplus alternates to 1482 and 2332; kept as spare candidates).

## 5. Owner batch (one decision set, D-NM105)

Each item has a recommendation; none is made.

1. **Admit specials at all this release?** Recommend no: none passes the gate (section 3). Ship the base-kit ladder (section 4, "today" rows) with AI role and stat differences, and add specials one at a time as each clears the gate.
2. **Order of admission.** Recommend 1482 first (the only one with NVP values and a presentation), then 1691 and 1695, then 2449; hold 1676 and 1724 until their event sets are chosen (308 and 623 are the candidates).
3. **Event sets for the unwired specials.** For 1676 (308), 1724 (623) and the MS020 batch (none obvious): RECONSTRUCTED choices need their own decision id.
4. **Damage values.** Sixteen effects have text-only damage. Accept "xB" multiples above as the PROPOSAL, or require a measured baseline first (recommend: read effects 646 and 736 and set absolute numbers in the implementing packet).
5. **Fear against players** (1724, 2333): keep the legacy 10 s, or shorten to 4 s (recommend shorten; PROPOSAL).
6. **Special cooldowns.** Legacy 0 s is unusable (section 3); accept the proposed values in section 4, or set others.
7. **Unarmed ranks** (Ra variants, set 390): same specials as staff Jaffa, or none (recommend none until a Jaffa-body unarmed animation exists, `jaffa-family.md:56`).
8. **Prefix batch.** The `MS018` to `MS020` abilities have no trainer and an unknown origin (UNRESOLVED): accept them as authored-for-NPC candidates, or treat them as unused.
9. **Role moves away from J17.** 2333 (J17: royal guard) is proposed for boss, 2330 (J17: elite) is held as a spare. Accept, or put 2333 on the guard table.

## 6. What was not checked

- No client file read for this packet, no hash (no `$env:TEMP\nm-j56\` copy was needed or made). All client statements are NM-J17's.
- Effects 646 and 736 damage values, and the Rust AI selection code, were not re-read here.
- Whether NPC casts honour warmup interrupts (NM-J17 O4), the 2009 server's assignment of these abilities to Jaffa (O1) and the meaning of the `MS0xx` prefixes (O7): UNRESOLVED.
- Proposed cooldowns and balance are untested and have no tuning basis other than the legacy text values.

## 7. Documentation debt

`ability_sets.sql:29-30` still carries the stale comment recorded as NM-J17 O6; a later packet owns it.
