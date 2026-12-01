# NM-H05: what Focus does in combat

**DOCS ONLY / NOT TESTED IN GAME.** Static reading only: the cooked ability and effect paks, `SGW.exe`, `Engine.u` and the stock UI Lua (all read from offline scratchpad copies), the `.def` files, the legacy Python under `deprecated/python/`, the seeds, the current crates and the repo's RE findings. No lab, no x64dbg, no client launch. No client bytes are copied here; quoted names are ten words or fewer. No code, seed or wire change. **No number or formula is proposed** (H05-2); every number below is a count or a value already authored in a shipped file or the current code.

Spec: [NM-H05](../work-packets-final.md#nm-h05-the-role-of-focus-in-combat-re). Displays that already show Focus: A13, K06, V01, V03 (target frame). This packet asks what Focus *does*.

## Vocabulary and caps

C2 labels: ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED. Each claim also carries its C18 class, and **no label is higher than its C18 class allows**:

| C18 class | Highest C2 label |
|---|---|
| Contemporary developer statement (recollection) | STRONGLY INFERRED |
| Original client asset verified | ORIGINAL CLIENT VERIFIED |
| Original executable behaviour statically verified | ORIGINAL CLIENT VERIFIED |
| Original server data verified | EARLIEST LEGACY DATA (`db/resources` does not qualify: it is a reconstruction) |
| Current Cimmeria implementation (read from code) | CURRENT CIMMERIA IMPLEMENTATION |

Each search carries one of the ten C15 statuses of [work-packets-ad4c.md](../work-packets-ad4c.md) and names its tree. "Original client verified" here always means read from a shipped file, never seen running.

**Excluded with evidence** means the searches named in the row found no link, at the C15 status shown; it is not proof of absence. A row whose question depends on an unread source says "no gap shown" instead and lists the source under Open items.

**Legacy Python caveat.** The campaign labels `deprecated/python/` EARLIEST LEGACY DATA. Its *names and argument lists* mirror the original `.def`s, but several *values* are the emulator authors' own. The Focus-to-Health spillover divisor (`/300`) is one: [combat-formulas-status.md](../../../reverse-engineering/findings/combat-formulas-status.md) line 74 classes it FAN-GUESS. Rows below separate legacy names (EARLIEST LEGACY DATA) from legacy values (RECONSTRUCTED where marked so).

## Trees searched

| Tree | What was read | Identity | C15 note |
|---|---|---|---|
| QA client, `Working\SGWGame\CookedData\` | `CookedDataEffects.pak` (3216 effects), `CookedDataAbilities.pak` (1886 abilities): name and description text, ids, ability links | SHA-256 `F76CAA90…2431` and `9B67E8FD…1DF7` | `confirmed original asset` |
| QA client, `Working\binaries\SGW.exe` | ASCII and UTF-16 string scan (keyword `focus`, `suppress`, `interrupt`) with section-mapped VAs | SHA-256 `109F3077…5783` | `not searched exhaustively`: strings only; the Ghidra MCP had no running instance and headless Ghidra was not run |
| QA client, `Working\SGWGame\Content\FRScript\` | `Engine.u`, `SGWGame.u` embedded script text | `Engine.u` 5 246 729 bytes | `not searched exhaustively` (keyword scan) |
| QA client, `Working\SGWGame\Content\UI\` | Lua, layouts, imagesets | | `confirmed original asset` for the files cited |
| Launcher and Editor trees | not read for this packet | | `not searched exhaustively` |
| Repo | `entities/defs/`, `deprecated/python/`, `db/resources/`, `crates/`, `docs/` | `main` at `1f9608ecd` | current |

## Prior findings (read first)

- [combat-formulas-client-evidence.md](../../../reverse-engineering/findings/combat-formulas-client-evidence.md) Q5: the authored Focus-to-Health damage pairing in ability text (about 10:1, written `-100F / -10H`) is HIGH confidence; any "shield pool" meaning of Focus is UNKNOWN.
- [combat-formulas-status.md](../../../reverse-engineering/findings/combat-formulas-status.md) section 5 and line 74: the overflow-then-spillover rule is the legacy emulator's.
- [combat-formulas-game-data-evidence.md](../../../reverse-engineering/findings/combat-formulas-game-data-evidence.md) section 5: Focus appears in ability text as a damage column beside Health.
- [stat-scaling-formulas.md](../../../reverse-engineering/findings/stat-scaling-formulas.md) lines 93-104 and 201-202: Focus and focus regeneration scale from the morale stat (legacy values).
- [npc-target-frame-inputs.md](../../../reverse-engineering/findings/npc-target-frame-inputs.md) line 49: the NPC target frame reads a Focus triple.

Identifiers (EARLIEST LEGACY DATA, C18 original server data: the `.def` set in `entities/defs/`): stat `Focus` = 8 and `focusRegen` = 10 (`entities/defs/enumerations.xml:479,481`); event `Entity_FocusMonitor` = 5016 (`:799`); member info `EMEMBER_INFO_Focus` = 4 (`:1884`); combat state flag `PLAYER_STATE_Suppression` = 2048 (`:569`).

## Developer recollection

SGW-C01e ([historical-evidence.md](../registry/historical-evidence.md) lines 46 and 154), 2008-09-12: Focus described as "battlefield focus", whose loss makes the player lose much more health (paraphrase of SGW-C01e). C18 contemporary developer statement, so **STRONGLY INFERRED** at most. It supports the authored F/H pairs; it does not give a rule, and no row below relies on it alone.

## The ten rows

### 1. Vulnerability (does low Focus make a target easier to hurt?)

- **Original evidence.** Five effects gate on the target's Focus: E1410 "Focus Check" (target under 25 %), E1602 "Low Focus Check", E1608 "Focus % Check" (under 25 %), E2577 and E2579 "Executioner's Fire" (under 50 %, the latter authored as bonus F and H damage). Eight abilities describe bonus damage against low Focus: A1247 and A2160 Execution, A1357 Execution (melee), A1359 and A2144 Red Mist, A2165 Wounding Shot, A1978 and A2309 Executioner's Fire. The thresholds (25 %, 50 %) and bonus amounts are authored in the description text; the comparison itself is not in the pak schema. C15 `confirmed original asset` (QA paks).
- **C2.** ORIGINAL CLIENT VERIFIED (C18 original client asset) that low-Focus vulnerability exists as authored content. How the check is evaluated: UNRESOLVED (server-side; no `SGW.exe` string names it; `not searched exhaustively`).
- **Current server.** `none`: no effect script reads a Focus percentage; the gate effects above are unscripted (grep of `crates/` for the five effect ids and for a Focus-percent check found no handler).
- **Gap and disposition.** The Focus-gated bonus never fires. **New packet** (script the five gate effects, using only the authored thresholds and amounts in the paks). How the bonus composes with the base hit is not in the data: that part is **RECONSTRUCTED (owner call needed; no decision exists for Focus yet)**.

### 2. Mitigation (does Focus reduce incoming damage?)

- **Original evidence.** Pak scan for Focus near mitigate, resist, absorb or armour: no effect or ability ties Focus to mitigation (C15 `not found by the searches performed`, QA paks). `alias.xml` carries `mentalRes` (lines 211-213) and `intelligence` (198) as stats; nothing links them to Focus by name. The legacy Python resists Focus damage with intelligence and mental resistance (`deprecated/python/cell/AbilityManager.py:131-138`): names EARLIEST LEGACY DATA, the weights RECONSTRUCTED.
- **C2.** UNRESOLVED for the original rule. A "Focus absorbs Health damage first" reading is the legacy emulator's overflow model, not original data (see row 4 note and the Legacy caveat). The developer statement SGW-C01e (Focus loss costs more Health) is STRONGLY INFERRED support for a Focus-to-Health link, not a rule.
- **Current server.** `crates/cell-combat/src/cell/combat/damage/pipeline.rs:215-227` (`calculate_stat_resistance`, Focus resistance from intelligence and mental resistance, ported from the legacy server); `:170` applies absorption to Health or Focus; `crates/cell-combat/src/cell/combat/damage/absorb.rs:94-118` (a shield consumes Focus damage first). Focus gates Health damage for the two physical damage scripts: `crates/cell-effect-scripts/src/cell/effects/scripts.rs:343-458` (overflow into Health, spillover at :448-450) and `crates/cell-combat/src/cell/combat/damage/absorb.rs:82` (FOCUS_GATED_SCRIPTS). CURRENT CIMMERIA IMPLEMENTATION; the rule is the legacy emulator's (FAN-GUESS).
- **Gap and disposition.** The server's Focus resistance has no original source. **RECONSTRUCTED (owner call needed; no decision exists for Focus yet)** to keep or drop; no change proposed here.

### 3. Ability effectiveness (does the attacker's Focus scale their abilities?)

- **Original evidence.** No effect or ability text scales output by the user's Focus (pak scan, C15 `not found by the searches performed`). `Ability.xsd` (named at `docs/gameplay/ability-system.md:389`; not read in this packet), so whether it has a Focus field is UNRESOLVED; C15 `not searched exhaustively` for the schema. No `SGW.exe` string ties Focus to accuracy or effectiveness (C15 `not searched exhaustively`, strings only).
- **C2.** UNRESOLVED; no positive evidence for a link.
- **Current server.** `none`: `crates/cell-combat/src/cell/combat/damage/qr.rs:50` (`calculate_qr`) has no Focus term.
- **Gap and disposition.** No gap shown in the ability and effect text or the `SGW.exe` strings. The schema read and a native read stay open (Open items).

### 4. Suppression

- **Original evidence.** 54 effects and 46 abilities name suppression. Of the 46 abilities, 37 author a Focus damage column (for example the `-100F / -10H` style), so suppression attacks are mostly Focus-heavy hits. Of the 54 effects, 1 combines suppression with Focus: E2710 "FocusDegen DOT" with a suppression body component (ability 2052). Others are a timed state: E699 "Suppression State" (15 s, ability 636), E2301 "Suppression" (20 s, ability 969), E2590 "Suppress" (ability 1987). The client names the state (`GLConstants.en-us.lua:38`, `Icon_Suppression` in `Icons.imageset:9`) and the `.def` flag above exists. C15 `confirmed original asset` (QA paks and UI).
- **C2.** ORIGINAL CLIENT VERIFIED that suppression exists as a state and that most suppression abilities carry Focus damage. What the state does (movement, accuracy, Focus): UNRESOLVED; the legacy Python marks it unknown (`deprecated/python/cell/SGWBeing.py:213`).
- **Current server.** `crates/cell-effect-scripts/src/cell/effects/scripts.rs:270-299` (`Suppression`): a per-pulse Health chip, no Focus, no movement change. CURRENT CIMMERIA IMPLEMENTATION; its default value is RECONSTRUCTED.
- **Gap and disposition.** The state's effect is unknown and the Focus-degeneration form (E2710) is unscripted. **New packet** for E2710 using its authored text; the state's meaning is **blocked** on a native read of the state flag (Open items).

### 5. Recovery and regeneration

- **Original evidence.** 18 effects and 15 abilities raise Focus regeneration (for example E1211 Leadership, E2133 Trained Mind, E4826); 60 effects and 128 abilities raise maximum Focus (for example E1414 Enhance Focus, A1723 Stance: Courage, A2056 Tritonin); 77 effects restore Focus; 120 ability descriptions carry a placeholder Focus heal line and 13 more name a Focus heal. Four effects are named for Focus degeneration: two drain (E4086, pet ability 1654, about 10 % over 8 ticks; E2710, row 4), one purges a degeneration state (E1360, ability 1192 "Clear: Disruptions"), and one (E2495) carries only the placeholder heal text. `SGW.exe` carries the wide strings `FocusRegen` and `Focus` (VA `0x1957004`, `0x1957034`); the UI warns at low Focus (`SelfStatus.lua:19`, `FOCUS_WARNING`). C15 `confirmed original asset` (paks, UI); `not searched exhaustively` (exe).
- **C2.** ORIGINAL CLIENT VERIFIED that Focus is a pool with regeneration, maximum, heals and drains. The regeneration rate and whether it runs in combat: UNRESOLVED (the morale-based values in `stat-scaling-formulas.md` are legacy, RECONSTRUCTED).
- **Current server.** `crates/cell/src/cell/service/ticks/regen.rs:42-110`: out-of-combat regeneration, players only (`POOLS` at `:52`, gate on an empty threat list at `:62`, floor at `:102`), called at 1 Hz from `crates/cell/src/cell/service/message_loop.rs:264`. Buff mapping `crates/cell-effect-scripts/src/cell/effects/stat_buff/mod.rs:100`. CURRENT CIMMERIA IMPLEMENTATION.
- **Gap and disposition.** NPCs never regenerate Focus; degeneration effects are unscripted (also noted by PT-11, `crates/cell-catalog/src/cell/spawner/tests/npc_ability_animation.rs:49-57`). **New packet** for the degeneration effects from their authored text. NPC regeneration and the in-combat rule: **RECONSTRUCTED (owner call needed; no decision exists for Focus yet)**.

### 6. Ability execution (costs, interrupts)

- **Original evidence.** Costs: no ability text names a Focus cost (0 hits; description text only, C15 `not found by the searches performed`). Costs are ammunition (149 descriptions) or gigajoules (22, for example A1539). `Ability.xsd` (named at `docs/gameplay/ability-system.md:389`; not read in this packet), so whether it has a cost field is UNRESOLVED; C15 `not searched exhaustively` for the schema. Interrupts: 19 abilities and 18 effects name interruption; 4 abilities carry a Focus damage column (for example E722 "Interrupting Shot Damage"), and A811 "Concentration: Focused" grants interruption resistance (link by name only). `entities/defs/interfaces/SGWAbilityManager.def:88-93` declares `bIgnoreFocus` beside `bIgnoreHealth` (`:82-86`), and `SGW.exe` has `Event_SlashCmd_SetIgnoreFocus` (VA `0x18415b0`) and a non-negative-amount error string for the Focus value (`0x19adce0`, paraphrased), which reads as a GM setter. C15 `confirmed original asset` (interrupt names, `.def`); `not searched exhaustively` (exe).
- **C2.** UNRESOLVED whether any ability spends Focus: no ability description names a Focus cost (0 of 1886, text only), and the schema was not read. What `bIgnoreFocus` ignores: UNRESOLVED (a GM toggle like `bIgnoreHealth` is STRONGLY INFERRED from the pairing; its target is not known).
- **Current server.** Costs: `none` (no Focus cost path). Interrupts: `crates/cell-combat/src/cell/effects/interrupt.rs:44,133` use interruption resistance and coordination, no Focus. `bIgnoreFocus`: `none`.
- **Gap and disposition.** Focus cost: no gap shown in the description text (0 of 1886 abilities); the schema read stays open (Open items). Interrupt link: no gap shown beyond A811's name. `bIgnoreFocus`: **blocked** on a native read (Open items).

### 7. Defence

- **Original evidence.** One effect pairs the words: E4928 "Focus Buff" (ability 3328) grants a defence bonus for 25 s; the word "Focus" is the buff's name, not a mechanic. No other hit (pak scan, C15 `not found by the searches performed`).
- **C2.** ORIGINAL CLIENT VERIFIED (name only). No Focus-to-defence rule.
- **Current server.** `none`.
- **Gap and disposition.** None. **Excluded with evidence.**

### 8. Cover

- **Original evidence.** Pak scan for Focus near cover: only coincidental hits in long descriptions. Cover is expressed in QR terms with no Focus term ([directional-cover.md](directional-cover.md) Q2). C15 `not found by the searches performed`.
- **C2.** UNRESOLVED (no link found).
- **Current server.** `crates/cell-combat/src/cell/combat/damage/cover_damage.rs:43,146,161`: cover defence and cover QR modifier, no Focus.
- **Gap and disposition.** None. **Excluded with evidence.**

### 9. Crowd control

- **Original evidence.** Pak scan for Focus near stun, root, snare, daze, knock, fear, confuse or slow: one hit, A1988 (an internal `MS020_InduceDaze` test row whose text is the placeholder Focus heal line), i.e. noise. C15 `not found by the searches performed`.
- **C2.** UNRESOLVED (no link found).
- **Current server.** `none`.
- **Gap and disposition.** None. **Excluded with evidence** (the one hit is a placeholder).

### 10. NPC Focus (do NPCs have and use it?)

- **Original evidence.** The mob interface takes Focus changes in its threat and damage-tracking methods (`entities/defs/SGWMob.def:621,632`; EARLIEST LEGACY DATA, C18 original server data). The legacy Python counts Focus damage in threat (`deprecated/python/cell/SGWMob.py:106-115`; weights RECONSTRUCTED). The client shows NPC and pet Focus (`UnitFrames.lua:122,161`, `PetContainer.lua:450`). The client ships `SeqEvent_FocusMonitor` beside `SeqEvent_HealthMonitor` in `Engine.u`, and the RTTI `.?AVUSeqEvent_FocusMonitor@@` in `SGW.exe` (`0x1e519ec`); the seeds bind event 5016 to `EngageMusicSystem_Default` (`db/resources/Events/Seed/sequences.sql:2473,2499`), so the Focus monitor probably feeds combat music (STRONGLY INFERRED, see NM-H03). That event 5016 drives combat music through a Focus threshold is STRONGLY INFERRED from the reconstructed seed binding; no threshold is read from an original file. Pet abilities drain Focus (E4086). Low-Focus executes (row 1) hit NPCs too. C15 `confirmed original asset` (`.def`, UI, `Engine.u`); `not searched exhaustively` (exe).
- **C2.** ORIGINAL CLIENT VERIFIED that NPCs carry a displayed Focus pool and that the client ships a Focus-monitor sequence event (name only). NPC Focus values and whether NPC Focus fed threat: UNRESOLVED (legacy only).
- **Current server.** `crates/cell-world/src/cell/space_manager/spawn.rs:335-345`: every NPC gets a flat Focus (RECONSTRUCTED, "simple scaling"), overridden by `npc_data.vitals` for the target frame. `crates/cell-combat/src/cell/abilities/damage_apply/nvp_damage.rs:150-155`: on the NVP path Focus and Health damage resolve independently (the physical scripts gate Health on Focus overflow, see row 2); threat and death use Health only (`:153`). NPCs do not regenerate (row 5). Event 5016: only the name table (`crates/entity/src/abilities/defs.rs:103`), no handler.
- **Gap and disposition.** NPC Focus exists but does nothing beyond display and damage. **RECONSTRUCTED (owner call needed; no decision exists for Focus yet)** for NPC Focus values, threat weight and regeneration; event 5016 belongs to **NM-H03** (existing packet).

## Summary of dispositions

| Row | Original evidence exists? | Disposition |
|---|---|---|
| 1 Vulnerability | Yes, 5 effects, 8 abilities | New packet; composition RECONSTRUCTED (owner call, no decision id) |
| 2 Mitigation | No | RECONSTRUCTED (owner call, no decision id) keep or drop |
| 3 Effectiveness | No | No gap in text; schema unread |
| 4 Suppression | Yes, state and F-heavy attacks | New packet (E2710); state meaning blocked |
| 5 Recovery | Yes, pool, regen, heals, drains | New packet (drains); NPC regen RECONSTRUCTED (owner call, no decision id) |
| 6 Execution | Costs: no. `bIgnoreFocus`: yes | No cost in text, schema unread; `bIgnoreFocus` blocked |
| 7 Defence | Name only | Excluded with evidence |
| 8 Cover | No | Excluded with evidence |
| 9 Crowd control | Placeholder only | Excluded with evidence |
| 10 NPC Focus | Yes, pool, display, music event | RECONSTRUCTED (owner call, no decision id); event 5016 to NM-H03 |

## Open items

- A native read (Ghidra MCP or headless) of the `SGW.exe` functions behind `SeqEvent_FocusMonitor` parameters, the suppression state flag (2048) and `Event_SlashCmd_SetIgnoreFocus`. Each could move a row from UNRESOLVED or blocked to answered. Not run here: no Ghidra instance was running.
- Read `Ability.xsd` (named at `docs/gameplay/ability-system.md:389`; its tree was not located in this packet) for a Focus field (row 3) and a Focus cost field (row 6). Either finding reopens that row.
- Rows 1, 2, 5 and 10 need an owner decision that does not exist yet; D-NM45 covers group tactics and cover only.
- The launcher and Editor trees were not read; a match there would be `original asset in another distribution`.

## Conclusion

Original data shows Focus as a pool that attacks damage beside Health, that buffs raise and heal, that drains lower, and that some executes test (under 25 % or 50 %). Its ability and effect text names no Focus cost and no Focus-scaled effectiveness (the `Ability.xsd` schema was not read), and the searches found no link to defence, cover or crowd control. **Focus is not shown to be a second health bar**: beyond the authored F/H damage pairs and the low-Focus executes, no original file says Focus shields Health. The overflow-and-spillover model in the current server (`crates/cell-effect-scripts/src/cell/effects/scripts.rs:343-458`) is the legacy emulator's (FAN-GUESS). **No formula or number is proposed** by this document.
