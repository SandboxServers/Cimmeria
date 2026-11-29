# NPC combat master: work packets

> Ledger: [README.md](README.md). Resume card: [RESUME.md](RESUME.md). Scope: [the handoff](evidence/lomiada-master-handoff-2026-11-29.txt) (sections 4-18). UAT evidence: [evidence/uat-row-reconciliation.md](evidence/uat-row-reconciliation.md).

This file holds the dispatch rules, the contract every packet builds against, the wave and ship plan, and the packet index. The packet sections live in the wave files:

| File | Waves |
|---|---|
| [work-packets-a1.md](work-packets-a1.md) | A1 |
| [work-packets-a2.md](work-packets-a2.md) | A2, A3 |
| [work-packets-b.md](work-packets-b.md) | B1, B2 |
| [work-packets-c1.md](work-packets-c1.md) | C1 |
| [work-packets-c2.md](work-packets-c2.md) | C2, C3 |
| [work-packets-d1.md](work-packets-d1.md) | D1 |
| [work-packets-d2.md](work-packets-d2.md) | D2 |
| [work-packets-d3.md](work-packets-d3.md) | D3 |
| [work-packets-e.md](work-packets-e.md) | E1, E2 |
| [work-packets-f.md](work-packets-f.md) | F1, F2 |
| [work-packets-g.md](work-packets-g.md) | G1, G2, G3 |

## Dispatch rules

1. **Roles** (campaign-packet skill). The orchestrator dispatches and keeps the ledger; `ops` makes worktrees, merges packets into the wave integration branch with `merge-noff.ps1`, opens and merges the wave PR and retires worktrees; one implementer per packet in its own worktree and test database (`sgw_nm_<id>`); read-only `packet-reviewer` loops per packet, per wave and for the campaign, 3 passes each; the architect rules only on `decision` or on `fix` after pass 3.
2. **Host.** Every packet is `Host: windows`: PowerShell 7, `tools/build-lane/lane.ps1`, never Bash. A worker on another platform returns `blocked`.
3. **Brief.** Under 25 lines: the worktree path, the packet section path (for example `docs/analysis/npc-combat-master/work-packets-a1.md` § NM-A01), the absolute report path `<worktree>\.claude\reports\npc-combat-master\<packet>-<role>.md`, the attribution lines and the one-line return contract (C1). The packet section carries its own rules; the worker does not read CLAUDE.md.
4. **Status flow.** Ready → Writing (dispatched) → Review (coder `done`) → Integrated (merged into the wave branch after `ship`) → UATPending (wave PR merged, live rows owed) → Done (NM-G04 or NM-G03 confirmed live, or nothing live to confirm). BlockedDependency and BlockedDecision rows turn Ready only when the ledger says so.
5. **Gated packets** ("Spec at gate"): before dispatch the orchestrator sends the architect the finished dependency reports; the architect rewrites the packet section with exact files, rows and tests (keeping the id blocks of C3 and the markers of C10), then the row turns Ready. A spec written at gate inlines the rule block of the same kind from a sibling packet: code NM-A01, seed NM-D13, investigation NM-A03, live-DB investigation NM-A02, RE NM-A07, docs NM-A14, lab NM-G03.
6. **Owner decisions** (BlockedDecision) are asked by the orchestrator with AskUserQuestion before the packets that need them; the architect never asks. Answers go into README § Decisions with the date.
7. **Lab.** No packet touches the lab, x64dbg or a live client except NM-G03, and only after the user says yes to "may I use the lab now?" (inherits D-NY11). Worker tests stub every daemon call.
8. **Client patches** (maps, `.upk`, Lua, DLL) are made only where the owner approved them: D-NM8, D-NM10 and D-NM11 (see the README decisions; each stays separate, versioned and reversible, and the packet that builds one names it). Any other finding that needs a client patch goes to `client-patch-requirements.md` (NM-C12) for a maintainer decision.
9. **Evidence** files `evidence/*Raw*` and `evidence/lomiada-*` are never edited (LF, committed as received). Status docs (`docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`) change only in NM-G07.
10. **Wave report.** At each wave boundary the orchestrator dispatches `documentation-writer` to write `worknotes/wave-<W>-report.md` (C11 headings) from the packet reports, then rewrites RESUME.md.

## Contract

### C1 Report and return

- Report path: `<worktree>\.claude\reports\npc-combat-master\<packet>-<role>.md`, `<role>` one of `coder`, `review-<N>`, `fix-<N>`, `ruling-<N>`, `ruling-check`. Wave reviews: `wave<W>-review-<N>.md`. The orchestrator copies anything worth keeping into `worknotes/` before the worktree retires.
- Coder report sections, in order: `## Summary`, `## Changes` (file:line per change), `## Checks run` (each lane command with its result and log path), `## Revert proof` (the test that failed and how), `## Open items`.
- Return exactly one line: `<packet> <done|blocked|failed> <commit-sha|-> <report-path>`. `blocked` names the reason after the path only in the report.

### C2 Evidence classes and status labels

- Every claim carries one evidence class (handoff 13): ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED.
- Every result carries one status label: Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved.
- Test-only results say `TEST ONLY / NOT TESTED LIVE`. Only NM-G03 (lab) and NM-G04 (tester) produce live evidence. An intermittent result is never "works" (handoff 16).

### C3 Id blocks (D-NM17)

Each packet that adds event sets or sequences uses only its block. NM-C02 checks the blocks are free on main (`registry/id-block-check.md`); a collision returns the row to the architect.

| Packet | Event sets | Sequences | File |
|---|---|---|---|
| NM-D13 | 1615 | 3125 | `db/resources/Events/Seed/creature_v2_events.sql` |
| NM-D12 | 1616-1617 | 3126-3127 | `db/resources/Events/Seed/creature_v2_events.sql` |
| NM-C13 | 1618-1623 | 3128-3133 | `db/resources/Events/Seed/npc_master_events.sql` (new) |
| NM-C14 | 1624-1631 | 3134-3141 | same |
| NM-D07 | 1632-1635 | 3142-3145 | same |
| NM-D08 | 1636-1639 | 3146-3149 | same |
| NM-D09 | 1640-1643 | 3150-3153 | same |
| NM-D10 | 1644-1647 | 3154-3157 | same |
| NM-D15 | 1648-1651 | 3158-3161 | same |
| NM-D17 | 1652-1655 | 3162-3165 | same |
| NM-D16 | 1656-1659 | 3166-3169 | same |
| NM-D18 | 1660+, assigned at gate | assigned at gate | same |

Template 1397 and spawn 14365 are reserved for NM-D11 (the Ashrak test variant).

### C4 Cast trace (NM-A01)

```rust
// crates/cell-combat/src/cell/abilities/cast_trace.rs
pub(crate) enum CastPhase { Warmup, AbilityEnd, SourceSequence, StatUpdate }
// as_str: "warmup", "ability_end", "source_sequence", "stat_update"
pub(crate) fn trace(phase: CastPhase, cast: Option<InstanceId>, caster_id: EntityId, caster_name: &str,
                    ability_id: u32, ability_name: &str, target_id: Option<EntityId>, target_name: &str);
// plus a pure row builder the tests call: fn row(..) -> Vec<(&'static str, String)>
```

- Target `abilities.lifecycle`, level `debug`; field `cast_trace` is the `effect_seq` of the cast, or `none`. Every id is paired with its name. No behaviour change.

### C5 Binding registry (NM-C02..C04)

- One table row per (template, attack or reaction). Columns, in order: template, body, attack or reaction, then the ten fields of handoff 10 (package and export; skeleton or body type; animation name; AnimTree node; original event or ability; server sequence and parameters; expected timing; actual client playback; missing links; proposed correction), then `verdict` (`server-row-possible`, `client-patch`, `unresolved`) and one evidence class per field as a final `classes` column (ten letters O/L/C/S/R/U in field order).
- Files: `registry/bindings-mechanical.md`, `registry/bindings-organic.md`, `registry/bindings-humanoid.md`. Only `server-row-possible` rows become seed rows (NM-C13, C14, D07-D18).

### C6 Investigation tests

- An investigation pins today's behaviour and changes no runtime code. Names: `live_db_investigation_<what>` (live DB, starts with `let pool = require_db_or_skip!();`) or `investigation_<what>`. Doc comment: `/// Investigation (<packet>): pins current behaviour; TEST ONLY, not a fix.`
- Live-DB runs: `pwsh tools/build-lane/live-db-test.ps1 <filter>`; a skip is not a pass. The worknote records the measured values in a table and names the fix packet each one feeds.

### C7 Removed-spawn record (NM-D14)

- `worknotes/removed-spawns.md`: one section per removed row with the verbatim SQL row, its file and line before removal, the date, the packet, the reason (decision id) and the restore instruction ("paste the row back at line N of <file> and reload the seeds").

### C8 Body radius (NM-B04, D-NM3)

- `db/resources/Entities/Tables/npc_melee_reach.sql`: add `body_radius_m real NOT NULL DEFAULT 0`.
- `melee_reach_m(template) = max(reach_m + body_radius_m, COMBINED_RADII)`; chase `stop_distance` is at most the effective reach and never below `COMBINED_RADII`, so the `COMBINED_RADII` floor (1.0 m) wins when a row's reach is smaller. The loader or a seed test warns on a row whose `reach_m + body_radius_m` is below `COMBINED_RADII`. A template with no row keeps 3.0 m and today's stop distance.
- Radii come only from NM-B03 rows labelled ORIGINAL CLIENT VERIFIED.

### C9 Turn rate (NM-B01, B02, D-NM2)

- The contract is the carried spec "NY-53d-a" and "NY-53d-b" in `docs/analysis/npc-combat-v1-2/worknotes/followup-packets-2026-11-28.md` (from lines 175 and 221): `NPC_TURN_RATE_UNITS_PER_SEC = 20000.0`, `FacingGoal`, `step_yaw`, `turn_toward`, `facing_tick`, `settle_facing` (tests only). D-NM2 removes its L3-R lab gate. NM-A10 (facing before onSequence) builds on `turn_toward`.

### C10 Presentation rows and markers

- New rows in `db/resources/Events/Seed/npc_master_events.sql` and `db/resources/Entities/Seed/npc_ability_presentation.sql` go inside the packet's own block:

```sql
-- NM-D07 begin (owner NM-D07; ids per contract C3)
-- NM-D07 end
```

- NM-C13 creates `npc_master_events.sql` with its `\ir resources/Events/Seed/npc_master_events.sql` include in `db/database.sql` after the `creature_v2_events.sql` include (line 374), and empty marker blocks for NM-C14, D07, D08, D09, D10, D12, D13, D15, D16, D17 and D18 in both files. A packet that runs before NM-C13 merges appends its own block at the end of the file. No packet edits another packet's block.
- Every new row has a live-DB test that it loads and is returned for its (template, ability). Rows cite their registry row.

### C11 Completion matrix, acceptance criteria and wave report

- The matrix fields are handoff 11's list; [completion-matrix.md](completion-matrix.md) gives the column codes. A field nobody has proved is `UNRESOLVED (<packet>)`, naming the packet that resolves it. NM-E02..E06 replace the seed-derived cells with audited ones; NM-G01 adds automated status; NM-G04 adds live UAT status.
- Acceptance criteria per template: 3-6 lines, each observable in game by a tester, each with an expected result, in the form `<id>-<n>: <what to do> -> <what you see>`.
- Wave report `worknotes/wave-<W>-report.md`, headings in order (handoff 17): New findings; Implemented changes; Actual gameplay improvements; Client-side changes requiring approval; Automated verification; Integrated verification; Remaining manual UAT; Remaining unresolved work.

## Waves and shipping

- The campaign docs PR (this folder) merges first.
- **Every wave ships as one PR** from its integration branch (waves in flight together share one PR and one release, [D-NM22](README.md#decisions); how their integration branches combine is settled when the first concurrent wave is ready to ship, not here), cut from `origin/main` after the wave's "starts after" condition holds. `ops` merges each packet branch after its packet loop says `ship`, in the order below, with `merge-noff.ps1`; the wave loop reviews the integration tree; one PR ships it through the merge queue (green CI). Packet worktrees retire with `rm-worktree.ps1 --merged-into <PR> <name>...`. A docs-only wave (A2, C1, E1) runs no lane beyond the CRLF and link checks.
- NM-A06 merges before NM-A01 because NM-C11 depends on it and A01 avoids its file. NM-C13 merges before NM-C14. NM-E01 merges before E02..E06 start (they branch from the integration branch after E01 is in).
- Parallel from the start: A1, A2, B1, C1, D1, F1. E1 starts when C1 merges.
- Wave size is about six; D3 has seven because three of them are short gated seed packets.

| Wave | Packets | Scope | Starts after | Integration branch (worktree) | Merge order into it |
|---|---|---|---|---|---|
| A1 | 6 | P0 investigations and shared trace | campaign docs PR merged | `npc-combat-master/a1-integration` (`nm-a1-int`) | NM-A06, then NM-A01..A05 |
| A2 | 3 | P0 client RE (docs only) | campaign docs PR merged | `npc-combat-master/a2-integration` (`nm-a2-int`) | NM-A07..A09 |
| A3 | 5 | P0 fixes and the pipeline doc | A1, A2 and B2 merged; each reserved fix spec written at gate | `npc-combat-master/a3-integration` (`nm-a3-int`) | NM-A10..A14 |
| B1 | 5 | Turn-rate core, collision RE, movement investigations | campaign docs PR merged | `npc-combat-master/b1-integration` (`nm-b1-int`) | NM-B01, B03, B05, B06, B08 |
| B2 | 3 | Turn-rate callers, body radius, NID cover fix | B1 merged | `npc-combat-master/b2-integration` (`nm-b2-int`) | NM-B02, B04, B07 |
| C1 | 6 | One-shot route and binding registry (docs only) | campaign docs PR merged | `npc-combat-master/c1-integration` (`nm-c1-int`) | NM-C01..C06 |
| C2 | 6 | Projectile, sound, death RE; hit coverage; patch register | C1 merged (C12); A1 merged (C11) | `npc-combat-master/c2-integration` (`nm-c2-int`) | NM-C07..C12 |
| C3 | 2 | Presentation rows | C1 merged; C14 also D-NM10 or a C01 route | `npc-combat-master/c3-integration` (`nm-c3-int`) | NM-C13, then C14 |
| D1 | 6 | Per-NPC investigations | campaign docs PR merged | `npc-combat-master/d1-integration` (`nm-d1-int`) | NM-D01..D06 |
| D2 | 6 | Per-NPC fixes, severe first | C2 and C3 merged; A3 merged (D08, D09) | `npc-combat-master/d2-integration` (`nm-d2-int`) | NM-D07..D12 |
| D3 | 7 | Per-NPC fixes, gated | D1 and D2 merged | `npc-combat-master/d3-integration` (`nm-d3-int`) | NM-D13..D19 |
| E1 | 6 | Roster audit (docs only) | C1 merged | `npc-combat-master/e1-integration` (`nm-e1-int`) | NM-E01, then E02..E06 |
| E2 | 2 | Placeholder proposals and roster fixes | E1 merged | `npc-combat-master/e2-integration` (`nm-e2-int`) | NM-E07, then E08 |
| F1 | 3 | Debug Area registry, survey, layout proposal | campaign docs PR merged | `npc-combat-master/f1-integration` (`nm-f1-int`) | NM-F01..F03 |
| F2 | 3 | Debug Area moves, guard, test route | F1 merged and D-NM19 | `npc-combat-master/f2-integration` (`nm-f2-int`) | NM-F04..F06 |
| G1 | 2 | Coverage matrix and tester checklist | waves A-F merged | `npc-combat-master/g1-integration` (`nm-g1-int`) | NM-G01, G02 |
| G2 | 3 | Lab run, tester retest, fix packets | G1 merged; lab yes; colo deploy | `npc-combat-master/g2-integration` (`nm-g2-int`) | NM-G03, G04, then G05 |
| G3 | 2 | Campaign review and close-out | G2 done | `npc-combat-master/g3-integration` (`nm-g3-int`) | NM-G06, then G07 |

## Packet index

| Packet | Title | Wave | Agent | Status | Depends |
|---|---|---|---|---|---|
| [NM-A01](work-packets-a1.md#nm-a01-combat-lifecycle-trace-rows) | Combat lifecycle trace rows | A1 | packet-coder | Ready | none |
| [NM-A02](work-packets-a1.md#nm-a02-sync-and-cadence-per-attack-class-investigation) | Sync and cadence per attack class (investigation) | A1 | packet-coder | Ready | none |
| [NM-A03](work-packets-a1.md#nm-a03-player-melee-repro-and-ranged-guard) | Player melee repro and ranged guard | A1 | rust-gameserver-dev | Ready | none |
| [NM-A04](work-packets-a1.md#nm-a04-target-frame-server-audit-across-the-roster) | Target-frame server audit across the roster | A1 | packet-coder | Ready | none |
| [NM-A05](work-packets-a1.md#nm-a05-persistent-effect-lifecycle-audit-beacon-3510) | Persistent-effect lifecycle audit: Beacon 3510 | A1 | packet-coder | Ready | none |
| [NM-A06](work-packets-a1.md#nm-a06-hit-sequences-that-send-nothing-write-a-row-carried-ny-53h) | Hit sequences that send nothing write a row (carried NY-53h) | A1 | packet-coder | Ready | none |
| [NM-A07](work-packets-a2.md#nm-a07-client-combat-timing-and-the-original-ai-cadence-re) | Client combat timing and the original AI cadence (RE) | A2 | game-archaeology-specialist | Ready | none |
| [NM-A08](work-packets-a2.md#nm-a08-target-frame-portrait-native-path-and-a-pcall-proposal-re) | Target-frame portrait native path and a pcall proposal (RE) | A2 | game-archaeology-specialist | Ready | none |
| [NM-A09](work-packets-a2.md#nm-a09-beacon-beam-and-red-circle-effect-ownership-re) | Beacon beam and red-circle effect ownership (RE) | A2 | game-archaeology-specialist | Ready | none |
| [NM-A10](work-packets-a2.md#nm-a10-npc-faces-its-target-before-the-source-onsequence) | NPC faces its target before the Source onSequence | A3 | packet-coder | BlockedDependency | NM-A02, NM-A07, NM-B02 merged |
| [NM-A11](work-packets-a2.md#nm-a11-player-melee-fix-reserved) | Player melee fix (reserved) | A3 | packet-coder | BlockedDependency | NM-A03 merged |
| [NM-A12](work-packets-a2.md#nm-a12-persistent-effect-cleanup-fix-reserved) | Persistent-effect cleanup fix (reserved) | A3 | packet-coder | BlockedDependency | NM-A05, NM-A09 merged |
| [NM-A13](work-packets-a2.md#nm-a13-target-frame-server-fix-reserved) | Target-frame server fix (reserved) | A3 | packet-coder | BlockedDependency | NM-A04, NM-A08 merged |
| [NM-A14](work-packets-a2.md#nm-a14-shared-combat-pipeline-and-timing-doc) | Shared combat pipeline and timing doc | A3 | documentation-writer | BlockedDependency | NM-A01, NM-A02, NM-A07 merged |
| [NM-B01](work-packets-b.md#nm-b01-npc-turn-rate-core-and-tick-carried-ny-53d-a) | NPC turn rate: core and tick (carried NY-53d-a) | B1 | packet-coder | Ready | none (D-NM2 removes the L3-R gate) |
| [NM-B03](work-packets-b.md#nm-b03-client-collision-radii-per-combat-body-re) | Client collision radii per combat body (RE) | B1 | game-archaeology-specialist | Ready | none |
| [NM-B05](work-packets-b.md#nm-b05-humanoid-and-creature-melee-spacing-investigation) | Humanoid and creature melee spacing (investigation) | B1 | packet-coder | Ready | none |
| [NM-B06](work-packets-b.md#nm-b06-nid-distance-and-cover-selection-investigation) | NID distance and cover selection (investigation) | B1 | packet-coder | Ready | none |
| [NM-B08](work-packets-b.md#nm-b08-disengage-reset-re-aggro-and-two-player-target-switch) | Disengage, reset, re-aggro and two-player target switch | B1 | packet-coder | Ready | none |
| [NM-B02](work-packets-b.md#nm-b02-npc-turn-rate-route-the-facing-writes-carried-ny-53d-b) | NPC turn rate: route the facing writes (carried NY-53d-b) | B2 | packet-coder | BlockedDependency | NM-B01 merged |
| [NM-B04](work-packets-b.md#nm-b04-per-template-body-radius-in-melee-reach-and-chase-stop-ny-54l) | Per-template body radius in melee reach and chase stop (NY-54l) | B2 | packet-coder | BlockedDependency | NM-B03, NM-B05 merged |
| [NM-B07](work-packets-b.md#nm-b07-nid-cover-and-distance-fix-reserved) | NID cover and distance fix (reserved) | B2 | packet-coder | BlockedDependency | NM-B06 merged; D-NM7 decided (fire while walking only when facing the target) |
| [NM-C01](work-packets-c1.md#nm-c01-server-only-one-shot-route-for-bodies-without-cachednodenames-re) | Server-only one-shot route for bodies without CachedNodeNames (RE) | C1 | game-archaeology-specialist | Ready | none |
| [NM-C02](work-packets-c1.md#nm-c02-binding-registry-mechanical-bodies-and-the-id-block-check-re) | Binding registry: mechanical bodies, and the id-block check (RE) | C1 | game-archaeology-specialist | Ready | none |
| [NM-C03](work-packets-c1.md#nm-c03-binding-registry-organic-creatures-re) | Binding registry: organic creatures (RE) | C1 | game-archaeology-specialist | Ready | none |
| [NM-C04](work-packets-c1.md#nm-c04-binding-registry-humanoids-by-weapon-class-re) | Binding registry: humanoids by weapon class (RE) | C1 | game-archaeology-specialist | Ready | none |
| [NM-C05](work-packets-c1.md#nm-c05-hit-sequencenames-for-bodies-74-78-81-carried-ny-53l) | Hit SequenceNames for bodies 74, 78, 81 (carried NY-53l) | C1 | game-archaeology-specialist | Ready | none |
| [NM-C06](work-packets-c1.md#nm-c06-sing_target-playoneshot-2368-and-the-player-hit-slot-carried-ny-53m) | Sing_Target PlayOneShot 2368 and the player Hit slot (carried NY-53m) | C1 | game-archaeology-specialist | Ready | none |
| [NM-C07](work-packets-c2.md#nm-c07-address-map-rows-and-nx-32a-findings-index-carried-nx-32e) | Address-map rows and NX-32a findings index (carried NX-32e) | C2 | game-archaeology-specialist | Ready | none |
| [NM-C08](work-packets-c2.md#nm-c08-jaffa-staff-projectile-pipeline-re) | Jaffa staff projectile pipeline (RE) | C2 | game-archaeology-specialist | Ready | none |
| [NM-C09](work-packets-c2.md#nm-c09-combat-sound-inventory-and-the-missing-asset-list-re) | Combat sound inventory and the missing-asset list (RE) | C2 | game-archaeology-specialist | Ready | none |
| [NM-C10](work-packets-c2.md#nm-c10-death-presentation-for-bodies-74-75-81-against-71-and-73-re) | Death presentation for bodies 74, 75, 81 against 71 and 73 (RE) | C2 | game-archaeology-specialist | Ready | none |
| [NM-C11](work-packets-c2.md#nm-c11-hit-reaction-coverage-per-event-set-server-test) | Hit-reaction coverage per event set (server test) | C2 | packet-coder | BlockedDependency | NM-A06 merged |
| [NM-C12](work-packets-c2.md#nm-c12-client-patch-requirements-register) | Client patch requirements register | C2 | documentation-writer | BlockedDependency | NM-C01..C04, NM-A08, NM-A09, NM-C08..C10 merged |
| [NM-C13](work-packets-c2.md#nm-c13-presentation-rows-for-bodies-that-already-have-cachednodenames) | Presentation rows for bodies that already have CachedNodeNames | C3 | packet-coder | BlockedDependency | NM-C02 merged |
| [NM-C14](work-packets-c2.md#nm-c14-presentation-rows-for-creatures-without-cachednodenames-gated) | Presentation rows for creatures without CachedNodeNames (gated) | C3 | packet-coder | BlockedDependency | NM-C01, NM-C03 merged; server route from NM-C01 or the D-NM10 client patch (approved) |
| [NM-D01](work-packets-d1.md#nm-d01-goauld-ashrak-assassin-restoration-re) | Goa'uld Ashrak Assassin restoration (RE) | D1 | game-archaeology-specialist | Ready | none |
| [NM-D02](work-packets-d1.md#nm-d02-combat-log-names-for-battlewalker-and-scavdog-investigation) | Combat-log names for BattleWalker and ScavDog (investigation) | D1 | packet-coder | Ready | none |
| [NM-D03](work-packets-d1.md#nm-d03-pru-melee-ability-221-or-the-592-fallback-investigation) | PRU melee: ability 221 or the 592 fallback (investigation) | D1 | packet-coder | Ready | none |
| [NM-D04](work-packets-d1.md#nm-d04-horden-dependency-audit) | Horden dependency audit | D1 | packet-coder | Ready | none |
| [NM-D05](work-packets-d1.md#nm-d05-peaceful-npcs-stay-peaceful-guard-and-the-hostile-drone-pin) | Peaceful NPCs stay peaceful (guard), and the hostile drone pin | D1 | packet-coder | Ready | none |
| [NM-D06](work-packets-d1.md#nm-d06-straegis-titan-restoration-re) | Straegis Titan restoration (RE) | D1 | game-archaeology-specialist | Ready | none |
| [NM-D07](work-packets-d2.md#nm-d07-straegis-fighter-78-presentation-rows) | Straegis Fighter 78 presentation rows | D2 | packet-coder | BlockedDependency | NM-C02, NM-C05, NM-C09 merged |
| [NM-D08](work-packets-d2.md#nm-d08-straegis-beacon-77-presentation-and-sound) | Straegis Beacon 77 presentation and sound | D2 | packet-coder | BlockedDependency | NM-A12, NM-C02, NM-C09 merged |
| [NM-D09](work-packets-d2.md#nm-d09-armed-human-1395-shot-animation-aim-and-hit-reliability) | Armed human 1395: shot animation, aim and hit reliability | D2 | packet-coder | BlockedDependency | NM-A02, NM-A10, NM-C04, NM-C11 merged |
| [NM-D10](work-packets-d2.md#nm-d10-staff-jaffa-family-34-1380-1381-bolt-sound-and-hit) | Staff Jaffa family 34, 1380, 1381: bolt, sound and hit | D2 | packet-coder | BlockedDependency | NM-C04, NM-C08, NM-C09 merged |
| [NM-D11](work-packets-d2.md#nm-d11-ashrak-test-only-variant-the-tester-can-kill) | Ashrak test-only variant the tester can kill | D2 | packet-coder | Ready | none |
| [NM-D12](work-packets-d2.md#nm-d12-twilla-tree-the-upper-half-after-death-and-its-rows) | Twilla Tree: the upper half after death, and its rows | D2 | packet-coder | Ready | none (rows part: D-NM10) |
| [NM-D13](work-packets-d3.md#nm-d13-titan-beam-through-the-generic-beam-source-carried-ny-54n) | Titan beam through the generic beam source (carried NY-54n) | D3 | packet-coder | BlockedDependency | NM-D06 merged |
| [NM-D14](work-packets-d3.md#nm-d14-remove-the-horden-spawns-d-nm12) | Remove the Horden spawns (D-NM12) | D3 | packet-coder | BlockedDependency | NM-D04 merged and go |
| [NM-D15](work-packets-d3.md#nm-d15-ashrak-fixes-reserved) | Ashrak fixes (reserved) | D3 | packet-coder | BlockedDependency | NM-D01 merged |
| [NM-D16](work-packets-d3.md#nm-d16-lenny-family-adult-baby-and-pets) | Lenny family: adult, baby and pets | D3 | packet-coder | BlockedDependency | NM-C03 merged |
| [NM-D17](work-packets-d3.md#nm-d17-ancient-drone-81-gated) | Ancient Drone 81 (gated) | D3 | packet-coder | BlockedDependency | NM-C02, NM-C10 merged; D-NM10 client patch (approved) if no server route |
| [NM-D18](work-packets-d3.md#nm-d18-nid-guard-sound-timing-and-impact-reserved) | NID Guard sound timing and impact (reserved) | D3 | packet-coder | BlockedDependency | NM-C09, NM-C11 merged |
| [NM-D19](work-packets-d3.md#nm-d19-battlewalker-and-scavdog-log-names-gated) | BattleWalker and ScavDog log names (gated) | D3 | packet-coder | BlockedDependency | NM-D02 merged; D-NM15 decided: RE first, else UNRESOLVED |
| [NM-E01](work-packets-e.md#nm-e01-inventory-revalidation-and-the-ability-evidence-registry) | Inventory revalidation and the ability evidence registry | E1 | game-archaeology-specialist | BlockedDependency | NM-C02, NM-C03, NM-C04 merged |
| [NM-E02](work-packets-e.md#nm-e02-humanoid-ranged-audit-sets-1-3-366) | Humanoid ranged audit (sets 1, 3, 366) | E1 | game-archaeology-specialist | BlockedDependency | NM-E01 merged |
| [NM-E03](work-packets-e.md#nm-e03-jaffa-audit-staff-hand-to-hand-set-390) | Jaffa audit (staff, hand-to-hand, set 390) | E1 | game-archaeology-specialist | BlockedDependency | NM-E01 merged |
| [NM-E04](work-packets-e.md#nm-e04-goauld-and-lords-audit-ribbon) | Goa'uld and lords audit (ribbon) | E1 | game-archaeology-specialist | BlockedDependency | NM-E01 merged |
| [NM-E05](work-packets-e.md#nm-e05-creatures-and-mechanicals-audit) | Creatures and mechanicals audit | E1 | game-archaeology-specialist | BlockedDependency | NM-E01 merged |
| [NM-E06](work-packets-e.md#nm-e06-pets-children-dummies-and-peaceful-variants-audit) | Pets, children, dummies and peaceful variants audit | E1 | game-archaeology-specialist | BlockedDependency | NM-E01 merged |
| [NM-E07](work-packets-e.md#nm-e07-placeholder-revalidation-and-missing-assignment-proposals-carried-nc-15) | Placeholder revalidation and missing-assignment proposals (carried NC-15) | E2 | documentation-writer | BlockedDependency | NM-E02..E06 merged |
| [NM-E08](work-packets-e.md#nm-e08-apply-the-evidence-backed-roster-fixes-reserved) | Apply the evidence-backed roster fixes (reserved) | E2 | packet-coder | BlockedDependency | NM-E07 merged and its architect rows |
| [NM-F01](work-packets-f.md#nm-f01-debug-area-combat-spawn-registry) | Debug Area combat spawn registry | F1 | packet-coder | Ready | none |
| [NM-F02](work-packets-f.md#nm-f02-terrain-navmesh-and-cover-survey-of-candidate-test-areas) | Terrain, navmesh and cover survey of candidate test areas | F1 | packet-coder | Ready | none |
| [NM-F03](work-packets-f.md#nm-f03-debug-area-layout-proposal-for-d-nm19) | Debug Area layout proposal (for D-NM19) | F1 | documentation-writer | BlockedDependency | NM-F01, NM-F02 merged |
| [NM-F04](work-packets-f.md#nm-f04-move-the-debug-area-spawns-gated-on-d-nm19) | Move the Debug Area spawns (gated on D-NM19) | F2 | packet-coder | BlockedDependency | NM-F03 merged; D-NM19 pre-approved |
| [NM-F05](work-packets-f.md#nm-f05-aggro-overlap-and-on-navmesh-guard-for-debug-area-combat-spawns) | Aggro-overlap and on-navmesh guard for Debug Area combat spawns | F2 | packet-coder | BlockedDependency | NM-F04 merged |
| [NM-F06](work-packets-f.md#nm-f06-teleport-commands-and-the-manual-test-route) | Teleport commands and the manual test route | F2 | documentation-writer | BlockedDependency | NM-F04 merged |
| [NM-G01](work-packets-g.md#nm-g01-test-coverage-matrix) | Test coverage matrix | G1 | documentation-writer | BlockedDependency | waves A-E merged |
| [NM-G02](work-packets-g.md#nm-g02-tester-checklist-handoff-18) | Tester checklist (handoff 18) | G1 | documentation-writer | BlockedDependency | waves A-F merged |
| [NM-G03](work-packets-g.md#nm-g03-lab-run-integrated-client-measurements-l3-and-carried-lab-rows) | Lab run: integrated client measurements (L3 and carried lab rows) | G2 | orchestrator-run lab session (lab-uat skill) | BlockedDecision | waves A-D merged; the user's yes |
| [NM-G04](work-packets-g.md#nm-g04-tester-retest-carried-ny-52) | Tester retest (carried NY-52) | G2 | owner or tester (manual) | BlockedDependency | NM-G02 merged; a colo deploy with the campaign |
| [NM-G05](work-packets-g.md#nm-g05-lab-and-retest-fix-packets-reserved) | Lab and retest fix packets (reserved) | G2 | at gate | BlockedDependency | NM-G03 or NM-G04 findings |
| [NM-G06](work-packets-g.md#nm-g06-campaign-review) | Campaign review | G3 | packet-reviewer | BlockedDependency | every code wave merged |
| [NM-G07](work-packets-g.md#nm-g07-close-out) | Close-out | G3 | documentation-writer | BlockedDependency | NM-G06 `ship` or an accepted ruling |
