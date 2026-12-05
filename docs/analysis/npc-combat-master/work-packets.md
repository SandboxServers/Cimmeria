# NPC combat master: work packets

> Ledger: [README.md](README.md). Resume card: [RESUME.md](RESUME.md). Scope: [the handoff](evidence/lomiada-master-handoff-2026-11-29.txt) (sections 4-18). UAT evidence: [evidence/uat-row-reconciliation.md](evidence/uat-row-reconciliation.md).

This file holds the dispatch rules, the contract every packet builds against, the wave and ship plan, and the packet index. The packet sections live in the wave files:

| File | Waves |
|---|---|
| [work-packets-a1.md](work-packets-a1.md) | A1 |
| [work-packets-a2.md](work-packets-a2.md) | A2, A3 |
| [work-packets-a3.md](work-packets-a3.md) | A4 |
| [work-packets-b.md](work-packets-b.md) | B1, B2 |
| [work-packets-c1.md](work-packets-c1.md) | C1 |
| [work-packets-c2.md](work-packets-c2.md) | C2, C3 |
| [work-packets-d1.md](work-packets-d1.md) | D1 |
| [work-packets-d2.md](work-packets-d2.md) | D2 |
| [work-packets-d3.md](work-packets-d3.md) | D3 |
| [work-packets-e.md](work-packets-e.md) | E1, E2 |
| [work-packets-e3.md](work-packets-e3.md) | E0, E3 |
| [work-packets-f.md](work-packets-f.md) | F1, F2 |
| [work-packets-g.md](work-packets-g.md) | G1, G2, G3 |
| [work-packets-k1.md](work-packets-k1.md) | K1a, K1b (and the K-track rules) |
| [work-packets-k2.md](work-packets-k2.md) | K2, K3 |
| [work-packets-v.md](work-packets-v.md) | V1, V2, V3, V4 (lab checkpoints) |
| [work-packets-r3a.md](work-packets-r3a.md) | Review 3: contracts C14-C16, K0, V0 |
| [work-packets-r3b.md](work-packets-r3b.md) | Review 3: R1, NM-F07 (F1), E0b, NM-A20 (K3), amendments to existing packets |
| [work-packets-r3c.md](work-packets-r3c.md) | Review-3 follow-up: NM-B11, B12, B13 (B2), G0 (NM-G08), contract C15 amendment, more amendments to existing packets |
| [work-packets-k18.md](work-packets-k18.md) | Wave KV and KVF: real-copy gate NM-K18a..g (D-NM33), contract KV-1..KV-7 |
| [work-packets-r3d.md](work-packets-r3d.md) | Lomiada's three scope points (2026-12-01): NM-E20 (E2), wave A6 (NM-A24..A27), rules blocks D and R, contract C15 amendment (asset trees), amendments to NM-V01, E13, D18, G07, E07 and client-patch-requirements § 3 |
| [work-packets-e2.md](work-packets-e2.md) | E2 (NM-E07 re-slice, 2026-12-01): NM-E07a..f and contract C13a (defect registers); scripts in [work-packets-e2-scripts.md](work-packets-e2-scripts.md) |
| [work-packets-b2c.md](work-packets-b2c.md) | B2c (NM-B07 gate spec, 2026-12-01): NM-B07a, B07b |
| [work-packets-c4.md](work-packets-c4.md) | Wave C4 (r3d): NM-C15a, C09b, C13c; the known-limitation audit is [worknotes/known-limitation-audit.md](worknotes/known-limitation-audit.md) |

## Dispatch rules

1. **Roles** (campaign-packet skill). The orchestrator dispatches and keeps the ledger; `ops` makes worktrees, merges packets into the wave integration branch with `merge-noff.ps1`, opens and merges the wave PR and retires worktrees; one implementer per packet in its own worktree and test database (`sgw_nm_<id>`); read-only `packet-reviewer` loops per packet, per wave and for the campaign, 3 passes each; the architect rules only on `decision` or on `fix` after pass 3.
2. **Host.** Every packet is `Host: windows`: PowerShell 7, `tools/build-lane/lane.ps1`, never Bash. A worker on another platform returns `blocked`.
3. **Brief.** Under 25 lines: the worktree path, the packet section path (for example `docs/analysis/npc-combat-master/work-packets-a1.md` § NM-A01), the absolute report path `<worktree>\.claude\reports\npc-combat-master\<packet>-<role>.md`, the attribution lines and the one-line return contract (C1). The packet section carries its own rules; the worker does not read CLAUDE.md.
4. **Status flow.** Ready → Writing (dispatched) → Review (coder `done`) → Reviewed-ship (the packet loop said `ship`; the commit is local on the packet branch, not yet merged into the wave branch) → Integrated (merged into the wave branch after `ship`) → UATPending (wave PR merged, live rows owed) → Done (NM-G04 or NM-G03 confirmed live, or nothing live to confirm). BlockedDependency and BlockedDecision rows turn Ready only when the ledger says so.
5. **Gated packets** ("Spec at gate"): before dispatch the orchestrator sends the architect the finished dependency reports; the architect rewrites the packet section with exact files, rows and tests (keeping the id blocks of C3 and the markers of C10), then the row turns Ready. A spec written at gate inlines the rule block of the same kind from a sibling packet: code NM-A01, seed NM-D13, investigation NM-A03, live-DB investigation NM-A02, RE NM-A07, docs NM-A14, `.upk` tooling NM-K01, client patch NM-K06, Python tool NM-E10, lab checkpoint NM-V01, final lab run NM-G03.
6. **Owner decisions** (BlockedDecision) are asked by the orchestrator with AskUserQuestion before the packets that need them; the architect never asks. Answers go into README § Decisions with the date.
7. **Lab.** No packet touches the lab, x64dbg or a live client except the checkpoints NM-V01..V04 (the owner approved the checkpoint plan on 2026-11-29, D-NM25), the early probe NM-V00 (D-NM28 approved 2026-11-30) and the final run NM-G03, and each run only after the user says yes to "may I use the lab now?" (inherits D-NY11). Worker tests stub every daemon call.
8. **Client patches** (maps, `.upk`, Lua, DLL) are made only where the owner approved them: D-NM8, D-NM10, D-NM11 and D-NM24 (approved 2026-11-29; see the README decisions). The K track builds them ([work-packets-k1.md § The K track](work-packets-k1.md#the-k-track), contract C12): each stays separate, versioned and reversible, and the orchestrator walks the patch plan with Cadacious before the first patch packet. Any other finding that needs a client patch goes to `client-patch-requirements.md` (NM-C12) and, once approved, to an NM-K09 cut; until then it stays BlockedDecision.
9. **Evidence** files `evidence/*Raw*` and `evidence/lomiada-*` are never edited (LF, committed as received). Status docs (`docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`) change only in NM-G07.
10. **Wave report.** At each wave boundary the orchestrator dispatches `documentation-writer` to write `worknotes/wave-<W>-report.md` (C11 headings) from the packet reports, then rewrites RESUME.md.
11. **Changed specs.** A packet is dispatched only against the spec in the ledger at that moment. When an NM-G05 cut, a checkpoint finding or a ruling changes a spec or a contract (C1..C16), the architect lists the packets it touches in the ledger; each stays BlockedDependency until its section is rewritten, and a packet already in Writing or Review is re-reviewed against the new text.
12. **Priority** (review 3 § 17, D-NM30). When more packets are dispatchable than there are workers, dispatch in this order: wave G0 (NM-G08, which A3 and B2 wait for); wave K0 (the patcher capability); the cadence and projectile packets NM-A15..A17 and the aim scenarios A18; turning (wave B2, NM-A10, A18); player melee (NM-A21, then A11); the early route probe (wave V0); the Titan patches (wave K1b); the target frame (NM-A19, A20, K06, A13); persistent effects (NM-A12, A22, D08); hit and death presentation (C13, C14, K05, K08); the other per-NPC fixes (waves D2, D3, K2); the roster (waves E0b-E3); the Debug Area (waves F1, F2); then wave G. Independent packets still run in parallel; the order only breaks ties.
13. **Doc-adding packets** (2026-12-02). A packet that adds a dossier, a roster audit row or a § 13 disposition must update `registry/npc-completion.md` and run `python -m unittest discover -s tools/npc-roster -p "test_*.py"` (the CI npc-roster step) before shipping. The checker accepts a follow-up only as a bare packet id, `existing packet <id>`, `new packet (proposed: ...)`, `approved reconstruction D-NM<n>`, `excluded: ...` or `blocked: ...`; the packet id must match `NM-[A-Z]+\d+[a-z]*(?:-\d+)?` in full, so NM-D34-79e-2 cannot be spelled and the parent id NM-D34 is used with the sub-packet named in the note cell.

## Contract

Contracts C14 (versions in every result), C15 (resource-search status) and C16 (test quality and the milestone ladder) are in [work-packets-r3a.md § Contract additions](work-packets-r3a.md#contract-additions) and bind every packet like C1..C13.

### C1 Report and return

- Report path: `<worktree>\.claude\reports\npc-combat-master\<packet>-<role>.md`, `<role>` one of `coder`, `review-<N>`, `fix-<N>`, `ruling-<N>`, `ruling-check`. Wave reviews: `wave<W>-review-<N>.md`. The orchestrator copies anything worth keeping into `worknotes/` before the worktree retires.
- Coder report sections, in order: `## Summary`, `## Changes` (file:line per change), `## Checks run` (each lane command with its result and log path), `## Revert proof` (the test that failed and how), `## Open items`.
- Return exactly one line: `<packet> <done|blocked|failed> <commit-sha|-> <report-path>`. `blocked` names the reason after the path only in the report.

### C2 Evidence classes and status labels

- Every claim carries one evidence class (handoff 13): ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED.
- Every result carries one status label: Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved.
- Test-only results say `TEST ONLY / NOT TESTED LIVE`. Only NM-V00, NM-V01..V04 (lab checkpoints; V00 is the D-NM28 probe), NM-G03 (lab) and NM-G04 (tester) produce live evidence. An intermittent result is never "works" (handoff 16).

### C3 Id blocks (D-NM17)

Each packet that adds event sets or sequences uses only its block. NM-C02 checks the blocks are free on main (`registry/id-block-check.md`); a collision returns the row to the architect.

| Packet | Event sets | Sequences | File |
|---|---|---|---|
| NM-D13 | 1615 | 3125 | `db/resources/Events/Seed/creature_v2_events.sql` |
| NM-D12 | 1616-1617 | 3126-3127 | `db/resources/Events/Seed/creature_v2_events.sql` |
| NM-C13 | 1618-1623 | 3128-3133 | `db/resources/Events/Seed/npc_master_events.sql` (new) |
| NM-C14 | 1624-1631 | 3134-3141 | same; NM-C14a (wave V0) takes 1624-1625 and 3134-3135 of this block in `creature_v2_events.sql`, and NM-C14 keeps them |
| NM-D07 | 1632-1635 | 3142-3145 | same |
| NM-D08 | 1636-1639 | 3146-3149 | same |
| NM-D09 | 1640-1643 | 3150-3153 | same |
| NM-D10 | 1644-1647 | 3154-3157 | same |
| NM-D15 | 1648-1651 | 3158-3161 | same |
| NM-D17 | 1652-1655 | 3162-3165 | same |
| NM-D16 | 1656-1659 | 3166-3169 | same |
| NM-D18 | 1660-1669, assigned at gate | from 3200, assigned at gate | same |
| NM-K02 | 1670-1673 | 3170-3173 | same |
| NM-K03 | 1674-1675 | 3174-3175 | same |
| NM-K04 | 1676-1677 | 3176-3177 | same |
| NM-K09 | 1678-1679 | 3178-3179 | same |
| NM-E11 | 1680-1683 | 3180-3183 | same |
| NM-E12 | 1684-1687 | 3184-3187 | same |
| NM-E13 | 1688-1691 | 3188-3191 | same |
| NM-E14 | 1692-1695 | 3192-3195 | same |
| NM-E15 | 1696-1699 | 3196-3199 | same |

NM-D18's gate assigns event sets from 1660-1669 and sequences from 3200 upward, so it cannot collide with the K and E blocks. NM-K07 uses NM-D12's reserved 1616-1617 and 3126-3127. A packet that needs more than its block returns to the architect.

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
- Radii come only from NM-B03 rows labelled ORIGINAL CLIENT VERIFIED. From the NM-B03 ruling (`worknotes/NM-B03.md`), it also accepts NM-B09 rows with that label; physics extents labelled STRONGLY INFERRED do not qualify.

### C9 Turn rate (NM-B01, B02, D-NM2)

- The contract is the carried spec "NY-53d-a" and "NY-53d-b" in `docs/analysis/npc-combat-v1-2/worknotes/followup-packets-2026-11-28.md` (from lines 175 and 221): `NPC_TURN_RATE_UNITS_PER_SEC = 20000.0`, `FacingGoal`, `step_yaw`, `turn_toward`, `facing_tick`, `settle_facing` (tests only). D-NM2 removes its L3-R lab gate. NM-A10 (the aim gate: launch only when the actual facing error is within tolerance) builds on `turn_toward`; NM-A18 tests it against an orbiting target, a target switch, repositioning and a smooth turn.

### C10 Presentation rows and markers

- New rows in `db/resources/Events/Seed/npc_master_events.sql` and `db/resources/Entities/Seed/npc_ability_presentation.sql` go inside the packet's own block:

```sql
-- NM-D07 begin (owner NM-D07; ids per contract C3)
-- NM-D07 end
```

- NM-C13 creates `npc_master_events.sql` with its `\ir resources/Events/Seed/npc_master_events.sql` include in `db/database.sql` after the `creature_v2_events.sql` include (line 374), and empty marker blocks for NM-C14, D07, D08, D09, D10, D12, D13, D15, D16, D17 and D18 in both files. A packet that runs before NM-C13 merges, and every packet NM-C13 made no block for (the K packets and NM-E11..E15), appends its own block at the end of the file in the same marker form. No packet edits another packet's block.
- Every new row has a live-DB test that it loads and is returned for its (template, ability). Rows cite their registry row.

### C11 Completion matrix, acceptance criteria and wave report

- The matrix fields are handoff 11's list; [completion-matrix.md](completion-matrix.md) gives the column codes. A field nobody has proved is `UNRESOLVED (<packet>)`, naming the packet that resolves it. NM-E02..E06 replace the seed-derived cells with audited ones; NM-G01 adds automated status; NM-G04 adds live UAT status.
- Acceptance criteria per template: 3-6 lines, each observable in game by a tester, each with an expected result, in the form `<id>-<n>: <what to do> -> <what you see>`.
- Wave report `worknotes/wave-<W>-report.md`, headings in order (handoff 17): New findings; Implemented changes; Actual gameplay improvements; Client-side changes requiring approval; Automated verification; Integrated verification; Remaining manual UAT; Remaining unresolved work.

### C12 Client patch versions and lab evidence (K track, NM-V01..V04)

- A campaign patch lives in `data/client-patches/<id>/` with id `0NN-nm-<slug>`, assigned by the orchestrator from 018 upward and recorded in `worknotes/k-plan-coordination.md`. The id is the version: a fix to a shipped patch takes a new id with `"after"` on the old one. Published patch directories are append-only.
- Three states, never merged: **implemented** (the zip builds and its tests pass, the K packet merged), **verified** (a lab-load by NM-V03 or NM-V04 passed), **distributed** (NM-K10 recorded the owner's signed manifest entry). Only the owner signs; no agent reads the signing key.
- Every lab run (NM-V01..V04, NM-G03) opens its results file with a header: date, server commit, host, client build, and every campaign patch applied with its id, version and zip SHA-256, or "stock client, no campaign patch". A row without that header is not live evidence.

### C13 Roster ownership register (NM-E09, NM-E10)

- `registry/roster-owners*.md` has one row per template id in `db/resources/Entities/Seed/entity_templates*.sql`, the id first and bare: `| Tid | Name | Seed file | Category | Owner | Disposition | Tags | Evidence |`. The full row rules are in [work-packets-e3.md § NM-E09](work-packets-e3.md#nm-e09-roster-reconciliation-one-owner-per-template).
- Owners: NM-E02 hostile humanoids, armed and unarmed humans, Asgard (fixed: 151, 152, 1341, 1429, 1430); NM-E03 Jaffa; NM-E04 Goa'uld; NM-E05 organic creatures, mechanical, bosses, stationary, turrets and deployables; NM-E06 companions and pets, summoned, friendly assisters, passive variants. Encounter and mission templates take the owner of their body family. Dispositions: `audit`, `preserve-passive`, `removed (D-NM12)`, `not-npc`.
- **The register wins** over an audit packet's own template list. Each audit file has one heading `### <tid> <name>` per template it owns.
- `registry/roster-defects*.md` (NM-E07b..f; header, triage and the Known-limitation rule are in C13a, [work-packets-e2.md](work-packets-e2.md#contract-c13a-defect-registers-amends-c13)) routes each defect by category: appearance and equipment NM-E11; animation and event binding NM-E12; effect and sound NM-E13; movement and targeting NM-E14; lifecycle NM-E15; ability NM-E08; client only NM-K09. Fixes apply per family; verification stays per template.
- `python -I tools/npc-roster/coverage_check.py` (NM-E10) is the mechanical check: every seed template has exactly one owner, every matrix row agrees, and (with `--require-audits`) every `audit` template has its heading and every defect its route. It exits 0 clean, 1 on findings, 2 on missing input, and runs in CI.

## Waves and shipping

- The campaign docs PR (this folder) merges first.
- **Every wave ships as one PR** from its integration branch (waves in flight together share one PR and one release, [D-NM22](README.md#decisions); how their integration branches combine is settled when the first concurrent wave is ready to ship, not here), cut from `origin/main` after the wave's "starts after" condition holds (a wave that needs an earlier wave's unshipped integration-branch commit, such as K2 needing K05, is cut from that integration commit, or has it merged in before dispatch). `ops` merges each packet branch after its packet loop says `ship`, in the order below, with `merge-noff.ps1`; the wave loop reviews the integration tree; one PR ships it through the merge queue (green CI). Packet worktrees retire with `rm-worktree.ps1 --merged-into <PR> <name>...`. A docs-only wave (A2, C1, E1) runs no lane beyond the CRLF and link checks.
- NM-A06 merges before NM-A01 because NM-C11 depends on it and A01 avoids its file. NM-C13 merges before NM-C14. NM-E01 merges before E02..E06 start (they branch from the integration branch after E01 is in). NM-A18 merges after NM-A10 (it tests A10's gate). NM-K01 merges first in K1a. NM-C06a merges after NM-C06 in C1; NM-D05-F1 merges after NM-D05 in D1 (it branches from the integration branch once D05 is in); NM-B09 merges before NM-B04 in B2.
- Parallel from the start: A1, A2, B1, C1, D1, F1, and E0 and K1a's NM-K01. E1 starts when C1 and E0 have merged.
- Review 3 (D-NM30): waves K0 and R1 start together once the amendment PR merges, with NM-F07 in F1; V0 starts when C1 has merged; E0b when E0 has merged. In K0, NM-K11, K12 and K14 run in parallel; K15 waits on K11 and K12, K13 on K15. Merge orders are in the table.
- Review-3 follow-up (2026-11-30, [work-packets-r3c.md](work-packets-r3c.md)): wave G0 (NM-G08) starts as soon as the follow-up merges, A3 and B2 start only after G0 has merged, so G0 lands before A3, A4 and B2 change the paths its guards cover; G1 waits on it. NM-B11 and B13 join B2 when B1 has merged; NM-B12 is cut at its gate after B04, B10, B11 and B13. B2 has seven packets: B11 and B13 are short investigations and B12 is reserved.
- Real-copy gate (D-NM33, [work-packets-k18.md](work-packets-k18.md)): wave KV starts once PR #2114 (the K0 review fixes) has merged. NM-K18a and K18d run in parallel first; K18b, K18c and K18f start when K18a is in the KV integration branch; K18e after K18d; K18g last. Run slices return `done` with failed rows recorded; the wave-KV ruling cuts `NM-K18-F<op>` fix packets into wave KVF. NM-K02, K03, K04, K05, K07, K08 and every `.upk` or `.umap` K09 cut stay BlockedDependency until the gate closes (work-packets-k18.md § Gate closure). Wave KV never uses the lab.
- Lomiada's three scope points (2026-12-01, [work-packets-r3d.md](work-packets-r3d.md)): NM-E20 joins E2 and merges before or after NM-E07. Wave A6 starts at once with NM-A24, A26a and A26b; NM-A27 waits for the A4 PR; NM-A25 runs only if A24's gate is open. Wave C4 starts at once with NM-C15a; NM-C09b and C13c follow it in parallel. C4 is named so because C3 is the merged wave of NM-C13a and C13b (#2132). Neither new wave stalls a running one.
- Gate re-slices (2026-12-01): NM-E07 became NM-E07a..f in wave E2 (one PR with NM-E20; [work-packets-e2.md](work-packets-e2.md)), and NM-E08 moved to wave E2b, its own PR after the E2 PR merges and OD-8a..c are answered; E3 does not wait for E2b. NM-B07 became NM-B07a and B07b in wave B2c ([work-packets-b2c.md](work-packets-b2c.md)); `ops` cuts `npc-combat-master/b2c-integration` from `origin/main` (not the stale `b2-integration`), merge order B07a, B07b, B04, B12, one PR.
- The lab checkpoints V1-V4 are waves of one docs-only packet each; they run between the code waves they check; a failing row becomes an NM-G05 cut with a retest row (D-NM23 point 7), and the cut lists every not-yet-dispatched packet whose spec it changes; those packets stay BlockedDependency until the architect has rewritten their section (dispatch rule 11). NM-G03 stays the final integrated run.
- Wave size is about six; D3 has seven because three of them are short gated seed packets, C1 and C2 have seven because NM-C06a and NM-C06b are short RE follow-ups, and D1 has seven because NM-D05-F1 is a short investigation follow-up (NM-D05 ruling, `worknotes/nm-d05.md`); KV has seven because five of them are run-and-record slices with no code. Colo releases happen between waves (D-NM26).

| Wave | Packets | Scope | Starts after | Integration branch (worktree) | Merge order into it |
|---|---|---|---|---|---|
| A1 | 6 | P0 investigations and shared trace | campaign docs PR merged | `npc-combat-master/a1-integration` (`nm-a1-int`) | NM-A06, then NM-A01..A05 |
| A2 | 3 | P0 client RE (docs only) | campaign docs PR merged | `npc-combat-master/a2-integration` (`nm-a2-int`) | NM-A07..A09 |
| A3 | 5 | P0 fixes, aim-gate scenarios and the pipeline doc | A1, A2, B2 and R1 merged (R1 feeds A11 and A12; A12 rows 2, 7b and the witness case also wait on R2); G0 merged; each reserved fix spec written at gate | `npc-combat-master/a3-integration` (`nm-a3-int`) | NM-A10, A11, A12, A14, then A18 |
| R1 | 6 | Review-3 investigations: player melee path, target-frame causes, Beacon circles, body dimensions, Ashrak weapon, Twilla upper half (docs only) | review-3 amendment merged | `npc-combat-master/r1-integration` (`nm-r1-int`) | NM-A21, A19, A22, B10, D20, D21 |
| R2 | 2 | Wave-R1 follow-ups: Beacon emitter end and BSF_Dead handlers, Twilla top-tree callers and bone names (docs only; Ghidra, one at a time) | R1 merged | `npc-combat-master/r2-integration` (`nm-r2-int`) | NM-A23, then D22 |
| R3 | 1 | Wave-R2 follow-up: the three Twilla ComponentSlotAttachment links (docs only; Ghidra) | R2 merged | none: one packet, one PR, branch `npc-combat-master/d23-twilla-slot-links` (`nm-d23`) | NM-D23 |
| A4 | 3 | Per-ability cast scheduling and projectile travel (D-NM5, D-NM6) | A3 merged; NM-C08 merged (A16) | `npc-combat-master/a4-integration` (`nm-a4-int`) | NM-A15, A16, A17 |
| A6 | 5 | Synchronization follow-ups (r3d): tick-burst evidence and conditional fix, client sequence RE, one sequence per witness | none for A24, A26a, A26b; A27 after the A4 PR merged; A25 after A24 with its gate open | `npc-combat-master/a6-integration` (`nm-a6-int`) | NM-A26a, A26b, A24, A27, then A25 if its gate opened |
| B1 | 5 | Turn-rate core, collision RE, movement investigations | campaign docs PR merged | `npc-combat-master/b1-integration` (`nm-b1-int`) | NM-B01, B03, B05, B06, B08 |
| B2 | 7 | Turn-rate callers, appearance-proxy size RE, body radius, NID cover fix, convergence and hold-distance investigations, spacing fix | B1 and G0 merged (B04 also NM-B10, wave R1; B12 also B04, B10, B11, B13 and its gate) | `npc-combat-master/b2-integration` (`nm-b2-int`) | NM-B02, B09, B11, B13, B04, B07, then B12 |
| C1 | 7 | One-shot route and binding registry (docs only) | campaign docs PR merged | `npc-combat-master/c1-integration` (`nm-c1-int`) | NM-C01..C06, then C06a |
| C2 | 7 | Projectile, sound, death RE; hit coverage; patch register; player Abilities RE (optional) | C1 merged (C12, C06b); A1 merged (C11) | `npc-combat-master/c2-integration` (`nm-c2-int`) | NM-C07..C12, then C06b if scheduled |
| V0 | 2 | Early one-shot route rows and lab probe (D-NM28) | C1 merged (NM-C01); review-3 amendment merged; V00 also lab yes (D-NM28 approved 2026-11-30) | `npc-combat-master/v0-integration` (`nm-v0-int`) | NM-C14a, then V00 |
| C3 | 2 | Presentation rows | C1 merged; C14 also a C01 route or wave K1a merged, and V0 graded | `npc-combat-master/c3-integration` (`nm-c3-int`) | NM-C13, then C14 |
| C4 | 3 | Editor-download census, alternative sound sources, animation donors and hit keys (r3d; docs only) | none for C15a; C09b and C13c after C15a merged | `npc-combat-master/c4-integration` (`nm-c4-int`) | NM-C15a, then C09b and C13c |
| D1 | 7 | Per-NPC investigations, and the NM-D05 follow-up | campaign docs PR merged (D05-F1: NM-D05 merged into it) | `npc-combat-master/d1-integration` (`nm-d1-int`) | NM-D01..D06, then D05-F1 |
| D2 | 6 | Per-NPC fixes, severe first | C2 and C3 merged; A3 merged (D08, D09); A4 merged (D10); E0 merged (D11) | `npc-combat-master/d2-integration` (`nm-d2-int`) | NM-D07..D12 |
| D3 | 7 | Per-NPC fixes, gated | D1 and D2 merged (D15 also NM-D20, wave R1) | `npc-combat-master/d3-integration` (`nm-d3-int`) | NM-D13..D19 |
| E0 | 2 | Roster owner register and its coverage check | campaign docs PR merged | `npc-combat-master/e0-integration` (`nm-e0-int`) | NM-E09, then E10 |
| E0b | 3 | Roster source reconciliation, passive sub-dispositions, coverage check | E0 merged; review-3 amendment merged | `npc-combat-master/e0b-integration` (`nm-e0b-int`) | NM-E16, E17, E18 |
| E1 | 6 | Roster audit (docs only) | C1 and E0 merged | `npc-combat-master/e1-integration` (`nm-e1-int`) | NM-E01, then E02..E06 |
| E2 | 7 | NC-15 revalidation, roster defect routing and ability proposals (NM-E07a..f); the 312-inventory search (NM-E20, r3d) | E1 and E0b merged | `npc-combat-master/e2-integration` (`nm-e2-int`) | NM-E07a..e and E20 (any order), then E07f; one PR |
| E2b | 1 | Evidence-backed ability fixes | E2 merged; OD-8a..c answered | own branch, own PR | NM-E08 (spec at gate) |
| E3 | 5 | Roster fixes per category, applied per family | E2, C3 and D2 merged (not E2b); NM-V03 and NM-V04 done or recorded `Test blocked`; each spec written at gate | `npc-combat-master/e3-integration` (`nm-e3-int`) | NM-E11..E15 |
| F1 | 4 | Debug Area registry, survey, chunk-OBJ obstacle pass, layout proposal | campaign docs PR merged (F07: review-3 amendment merged) | `npc-combat-master/f1-integration` (`nm-f1-int`) | NM-F01, F02, F07, F03 |
| F2 | 3 | Debug Area moves, guard, test route | F1 merged and D-NM19 | `npc-combat-master/f2-integration` (`nm-f2-int`) | NM-F04..F06 |
| K0 | 7 | UPK patcher capability audit, `verify`, string, struct and object-array writes, depends-table rewrite, export creation (D-NM27) | review-3 amendment merged | `npc-combat-master/k0-integration` (`nm-k0-int`) | NM-K11, K14, K12, K15, K16, K13, K17 |
| KV | 7 | The patcher on real client copies: unpatched round-trip, one real edit per claimed operation, `clone-subtree` CLI, per-row result (D-NM33; offline, never the lab) | PR #2114 merged | `npc-combat-master/kv-integration` (`nm-kv-int`) | NM-K18a, K18d, K18b, K18c, K18f, K18e, K18g |
| KVF | rolling | Fix packets `NM-K18-F<op>` for rows wave KV recorded `failed`, cut by the wave-KV ruling (`worknotes/waveKV.md`) | the KV PR merged and the ruling written | `npc-combat-master/kvf-integration` (`nm-kvf-int`) | as the ruling lists |
| K1a | 3 | `.upk` property writer; target-frame and creature patches (D-NM10, D-NM11) | campaign docs PR merged (K01); K06 and K05 as their dependencies merge (K05 also the NM-K18 gate, D-NM33) | `npc-combat-master/k1a-integration` (`nm-k1a-int`) | NM-K01, K06, K05 |
| K1b | 3 | Titan patches (D-NM8, D-NM24) | K1a, K0 and D3 merged (K04 needs NM-D13); K02, K03 approved by D-NM24; the NM-K18 gate closed (D-NM33) | `npc-combat-master/k1b-integration` (`nm-k1b-int`) | NM-K04, K02, K03 |
| K2 | 2 | Twilla and Ancient Drone patches | K1a and K0 merged; NM-D12, NM-D21, NM-D22 and NM-D23 merged, and OD-5 answered if K07's edit list leaves the Twilla package (K07); the NM-K18 gate closed (D-NM33) | `npc-combat-master/k2-integration` (`nm-k2-int`) | NM-K07, K08 |
| K3 | 3 (rolling) | Later client defects, target-frame cause fixes and publishing | each K09 cut when its finding is approved (a `.upk` or `.umap` cut also after the NM-K18 gate, D-NM33); each A20 cut after NM-A19 (a cut outside D-NM11 ships under D-NM29, YES 2026-11-30); K10 per patch, after its lab-load (NM-V03, V04 or G03) | none of its own: a K09 or A20 cut merges into the integration branch of the wave in flight, named at gate; K10 has no branch | each K09 or A20 cut; K10 per patch |
| V1 | 1 | Lab checkpoint: scheduling, aim, projectile timing, melee (D-NM25) | A3 and A4 merged; lab yes | `npc-combat-master/v1-integration` (`nm-v1-int`) | NM-V01 |
| V2 | 1 | Lab checkpoint: turning, spacing, cover, disengage (D-NM25) | B2 and A3 merged; lab yes | `npc-combat-master/v2-integration` (`nm-v2-int`) | NM-V02 |
| V3 | 1 | Lab checkpoint: client patches and presentation rows (D-NM25) | K1a and C3 merged; lab yes | `npc-combat-master/v3-integration` (`nm-v3-int`) | NM-V03 |
| V4 | 1 | Lab checkpoint: per-NPC corrections before the roster rollout (D-NM25) | D2, D3, K1b and K2 merged; NM-V03 done; lab yes | `npc-combat-master/v4-integration` (`nm-v4-int`) | NM-V04 |
| G0 | 1 | § 15 regression guards: player death and Release, several attackers, seeded cooldowns | review-3 follow-up merged; A3 and B2 wait for it | `npc-combat-master/g0-integration` (`nm-g0-int`) | NM-G08 |
| G1 | 2 | Coverage matrix and tester checklist | waves A-F, G0, K1a, K1b and K2 merged | `npc-combat-master/g1-integration` (`nm-g1-int`) | NM-G01, G02 |
| G2 | 3 | Final lab run, tester retest, fix packets | G1, E3, K1b and K2 merged; V1-V4 run (D-NM25 approved); lab yes; colo deploy | `npc-combat-master/g2-integration` (`nm-g2-int`) | NM-G03, G04, then G05 |
| G3 | 2 | Campaign review and close-out | G2 done | `npc-combat-master/g3-integration` (`nm-g3-int`) | NM-G06, then G07 |

## Packet index

| Packet | Title | Wave | Agent | Status | Depends |
|---|---|---|---|---|---|
| [NM-A01](work-packets-a1.md#nm-a01-combat-lifecycle-trace-rows) | Combat lifecycle trace rows | A1 | packet-coder | Reviewed-ship | none |
| [NM-A02](work-packets-a1.md#nm-a02-sync-and-cadence-per-attack-class-investigation) | Sync and cadence per attack class (investigation) | A1 | packet-coder | Ready | none |
| [NM-A03](work-packets-a1.md#nm-a03-player-melee-repro-and-ranged-guard) | Player melee repro and ranged guard | A1 | rust-gameserver-dev | Reviewed-ship | none |
| [NM-A04](work-packets-a1.md#nm-a04-target-frame-server-audit-across-the-roster) | Target-frame server audit across the roster | A1 | packet-coder | Reviewed-ship | none |
| [NM-A05](work-packets-a1.md#nm-a05-persistent-effect-lifecycle-audit-beacon-3510) | Persistent-effect lifecycle audit: Beacon 3510 | A1 | packet-coder | Reviewed-ship | none |
| [NM-A06](work-packets-a1.md#nm-a06-hit-sequences-that-send-nothing-write-a-row-carried-ny-53h) | Hit sequences that send nothing write a row (carried NY-53h) | A1 | packet-coder | Reviewed-ship | none |
| [NM-A07](work-packets-a2.md#nm-a07-client-combat-timing-and-the-original-ai-cadence-re) | Client combat timing and the original AI cadence (RE) | A2 | game-archaeology-specialist | Ready | none |
| [NM-A08](work-packets-a2.md#nm-a08-target-frame-portrait-native-path-and-a-pcall-proposal-re) | Target-frame portrait native path and a pcall proposal (RE) | A2 | game-archaeology-specialist | Ready | none |
| [NM-A09](work-packets-a2.md#nm-a09-beacon-beam-and-red-circle-effect-ownership-re) | Beacon beam and red-circle effect ownership (RE) | A2 | game-archaeology-specialist | Ready | none |
| [NM-A10](work-packets-a2.md#nm-a10-npc-launches-only-when-it-actually-faces-its-target-aim-gate) | NPC launches only when it actually faces its target (aim gate) | A3 | packet-coder | BlockedDependency | NM-A02, NM-A07, NM-B02 merged |
| [NM-A11](work-packets-a2.md#nm-a11-player-melee-fix-reserved) | Player melee fix (reserved) | A3 | packet-coder | BlockedDependency | NM-A03, NM-A21 merged (r3b amendment, re-specced by the wave-R1 ruling) |
| [NM-A12](work-packets-a2.md#nm-a12-persistent-effect-cleanup-fix-reserved) | Persistent-effect cleanup fix (reserved) | A3 | packet-coder | BlockedDependency | NM-A05, NM-A09, NM-A22 merged (r3b amendment); rows 2, 7b and the witness case also NM-A23 (wave R2) |
| [NM-A13](work-packets-a2.md#nm-a13-target-frame-server-fix-reserved) | Target-frame server fix (reserved) | A3 | packet-coder | Done | closed at gate: client-side, NM-K06 and NM-A20 (wave-R1 ruling) |
| [NM-A14](work-packets-a2.md#nm-a14-shared-combat-pipeline-and-timing-doc) | Shared combat pipeline and timing doc | A3 | documentation-writer | BlockedDependency | NM-A01, NM-A02, NM-A07 merged |
| [NM-A18](work-packets-a2.md#nm-a18-aim-gate-scenarios-orbiting-target-target-switch-repositioning-smooth-turn) | Aim gate scenarios: orbiting target, target switch, repositioning, smooth turn | A3 | packet-coder | BlockedDependency | NM-A10 merged into the A3 integration branch |
| [NM-A15](work-packets-a3.md#nm-a15-per-ability-npc-cast-scheduling-d-nm5) | Per-ability NPC cast scheduling (D-NM5) | A4 | packet-coder | BlockedDependency | NM-A02, NM-A07, NM-A10 merged |
| [NM-A16](work-packets-a3.md#nm-a16-projectile-travel-data-table-seed-rows-and-loader-d-nm6-part-1) | Projectile travel data: table, seed rows and loader (D-NM6, part 1) | A4 | packet-coder | BlockedDependency | NM-C08, NM-A07 merged |
| [NM-A17](work-packets-a3.md#nm-a17-projectile-travel-runtime-damage-lands-on-impact-d-nm6-part-2) | Projectile travel runtime: damage lands on impact (D-NM6, part 2) | A4 | rust-gameserver-dev | BlockedDependency | NM-A16 merged |
| [NM-A21](work-packets-r3b.md#nm-a21-player-melee-the-full-client-and-server-path-re) | Player melee: the full client and server path (RE) | R1 | game-archaeology-specialist | BlockedDependency | review-3 amendment merged |
| [NM-A19](work-packets-r3b.md#nm-a19-target-frame-each-silent-failure-path-per-body-re) | Target frame: each silent failure path, per body (RE) | R1 | game-archaeology-specialist | BlockedDependency | review-3 amendment merged |
| [NM-A22](work-packets-r3b.md#nm-a22-beacon-red-circles-owner-and-end-event-separate-from-the-beam-re) | Beacon red circles: owner and end event, separate from the beam (RE) | R1 | game-archaeology-specialist | BlockedDependency | review-3 amendment merged |
| [NM-B10](work-packets-r3b.md#nm-b10-body-dimensions-per-combat-body-re) | Body dimensions per combat body (RE) | R1 | game-archaeology-specialist | BlockedDependency | review-3 amendment merged |
| [NM-D20](work-packets-r3b.md#nm-d20-ashrak-weapon-abilities-hit-names-and-armour-tier-re) | Ashrak weapon, abilities, hit names and armour tier (RE) | R1 | game-archaeology-specialist | BlockedDependency | review-3 amendment merged |
| [NM-D21](work-packets-r3b.md#nm-d21-twilla-tree-upper-half-topplayback-facing-and-repeated-movement-rows-re) | Twilla Tree upper half: TopPlayback, facing and repeated movement rows (RE) | R1 | game-archaeology-specialist | BlockedDependency | review-3 amendment merged |
| [NM-A23](work-packets-r3b.md#nm-a23-beacon-emitter-end-and-bsf_dead-handlers-engine-side-re) | Beacon emitter end and BSF_Dead handlers, engine side (RE) | R2 | game-archaeology-specialist | BlockedDependency | wave R1 merged |
| [NM-D22](work-packets-r3b.md#nm-d22-twilla-top-tree-fun_00dcf220-callers-bone-names-and-the-anim-tick-call-re) | Twilla top tree: FUN_00dcf220 callers, bone names and the anim-tick call (RE) | R2 | game-archaeology-specialist | BlockedDependency | NM-A23 merged into r2-integration |
| [NM-D23](work-packets-r3b.md#nm-d23-twilla-top-tree-the-three-componentslotattachment-links-re) | Twilla top tree: the three ComponentSlotAttachment links (RE) | R3 | game-archaeology-specialist | BlockedDependency | wave R2 merged |
| [NM-B01](work-packets-b.md#nm-b01-npc-turn-rate-core-and-tick-carried-ny-53d-a) | NPC turn rate: core and tick (carried NY-53d-a) | B1 | packet-coder | Reviewed-ship | none (D-NM2 removes the L3-R gate) |
| [NM-B03](work-packets-b.md#nm-b03-client-collision-radii-per-combat-body-re) | Client collision radii per combat body (RE) | B1 | game-archaeology-specialist | Reviewed-ship | none |
| [NM-B05](work-packets-b.md#nm-b05-humanoid-and-creature-melee-spacing-investigation) | Humanoid and creature melee spacing (investigation) | B1 | packet-coder | Reviewed-ship | none |
| [NM-B06](work-packets-b.md#nm-b06-nid-distance-and-cover-selection-investigation) | NID distance and cover selection (investigation) | B1 | packet-coder | Reviewed-ship | none |
| [NM-B08](work-packets-b.md#nm-b08-disengage-reset-re-aggro-and-two-player-target-switch) | Disengage, reset, re-aggro and two-player target switch | B1 | packet-coder | Reviewed-ship | none |
| [NM-B02](work-packets-b.md#nm-b02-npc-turn-rate-route-the-facing-writes-carried-ny-53d-b) | NPC turn rate: route the facing writes (carried NY-53d-b) | B2 | packet-coder | BlockedDependency | NM-B01 merged |
| [NM-B04](work-packets-b.md#nm-b04-per-template-body-radius-in-melee-reach-and-chase-stop-ny-54l) | Per-template body radius in melee reach and chase stop (NY-54l) | B2 | packet-coder | BlockedDependency | NM-B09, NM-B05, NM-B10 merged (r3b amendment) |
| [NM-B09](work-packets-b.md#nm-b09-pawnappearanceproxy-collision-size-source-re) | PawnAppearanceProxy collision-size source (RE) | B2 | game-archaeology-specialist | BlockedDependency | wave B1 merged (NM-B03 integrated; `b2-integration` cut) |
| [NM-B07](work-packets-b.md#nm-b07-nid-cover-and-distance-fix-reserved) | NID cover and distance fix (reserved) | B2c | - | Split: NM-B07a, B07b | - |
| [NM-B07a](work-packets-b2c.md#nm-b07a-ranged-cover-users-keep-their-distance-engagement-band-cover-pick) | Ranged cover users keep their distance: engagement-band cover pick | B2c | packet-coder | Ready | `b2c-integration` cut from origin/main |
| [NM-B07b](work-packets-b2c.md#nm-b07b-ranged-npcs-fire-while-walking-to-cover-only-when-facing-the-target-d-nm7) | Ranged NPCs fire while walking to cover, only when facing the target (D-NM7) | B2c | packet-coder | BlockedDependency | NM-B07a merged into b2c-integration |
| [NM-B11](work-packets-r3c.md#nm-b11-several-melee-npcs-converging-on-one-player-investigation) | Several melee NPCs converging on one player (investigation) | B2 | packet-coder | BlockedDependency | wave B1 merged (`b2-integration` cut) |
| [NM-B13](work-packets-r3c.md#nm-b13-ranged-hold-distance-per-family-stationary-and-flying-bodies-investigation) | Ranged hold distance per family, stationary and flying bodies (investigation) | B2 | packet-coder | BlockedDependency | wave B1 merged (`b2-integration` cut) |
| [NM-B12](work-packets-r3c.md#nm-b12-spacing-fix-separation-hold-distance-and-body-height-reserved) | Spacing fix: separation, hold distance and body height (reserved) | B2 | named at gate | BlockedDependency | NM-B04, B10, B11, B13 merged; a separation cut with no original evidence also D-NM31 |
| [NM-C01](work-packets-c1.md#nm-c01-server-only-one-shot-route-for-bodies-without-cachednodenames-re) | Server-only one-shot route for bodies without CachedNodeNames (RE) | C1 | game-archaeology-specialist | Ready (respecified 2026-11-29 after the rule-11 review) | none |
| [NM-C02](work-packets-c1.md#nm-c02-binding-registry-mechanical-bodies-and-the-id-block-check-re) | Binding registry: mechanical bodies, and the id-block check (RE) | C1 | game-archaeology-specialist | Ready (respecified 2026-11-29 after the rule-11 review) | none |
| [NM-C03](work-packets-c1.md#nm-c03-binding-registry-organic-creatures-re) | Binding registry: organic creatures (RE) | C1 | game-archaeology-specialist | BlockedDependency | NM-C01 merged |
| [NM-C04](work-packets-c1.md#nm-c04-binding-registry-humanoids-by-weapon-class-re) | Binding registry: humanoids by weapon class (RE) | C1 | game-archaeology-specialist | Ready | none |
| [NM-C05](work-packets-c1.md#nm-c05-hit-sequencenames-for-bodies-74-78-81-carried-ny-53l) | Hit SequenceNames for bodies 74, 78, 81 (carried NY-53l) | C1 | game-archaeology-specialist | Reviewed-ship | none |
| [NM-C06](work-packets-c1.md#nm-c06-sing_target-playoneshot-2368-and-the-player-hit-slot-carried-ny-53m) | Sing_Target PlayOneShot 2368 and the player Hit slot (carried NY-53m) | C1 | game-archaeology-specialist | Reviewed-ship | none |
| [NM-C06a](work-packets-c1.md#nm-c06a-hit-reaction-pipeline-rows-53-and-272-in-1-based-numbering) | Hit-reaction pipeline rows 53 and 272 in 1-based numbering | C1 | game-archaeology-specialist | BlockedDependency | NM-C06 merged into the C1 integration branch |
| [NM-C07](work-packets-c2.md#nm-c07-address-map-rows-and-nx-32a-findings-index-carried-nx-32e) | Address-map rows and NX-32a findings index (carried NX-32e) | C2 | game-archaeology-specialist | Ready | none |
| [NM-C08](work-packets-c2.md#nm-c08-jaffa-staff-projectile-pipeline-re) | Jaffa staff projectile pipeline (RE) | C2 | game-archaeology-specialist | Ready | none |
| [NM-C09](work-packets-c2.md#nm-c09-combat-sound-inventory-and-the-missing-asset-list-re) | Combat sound inventory and the missing-asset list (RE) | C2 | game-archaeology-specialist | Ready | none |
| [NM-C10](work-packets-c2.md#nm-c10-death-presentation-for-bodies-74-75-81-against-71-and-73-re) | Death presentation for bodies 74, 75, 81 against 71 and 73 (RE) | C2 | game-archaeology-specialist | Ready | none |
| [NM-C11](work-packets-c2.md#nm-c11-hit-reaction-coverage-per-event-set-server-test) | Hit-reaction coverage per event set (server test) | C2 | packet-coder | BlockedDependency | NM-A06 merged |
| [NM-C12](work-packets-c2.md#nm-c12-client-patch-requirements-register) | Client patch requirements register | C2 | documentation-writer | BlockedDependency | NM-C01..C04, NM-A08, NM-A09, NM-C08..C10 merged; it feeds the K track |
| [NM-C06b](work-packets-c2.md#nm-c06b-player-body-abilities-hit-entry-re-optional) | Player body Abilities Hit entry (RE, optional) | C2 | game-archaeology-specialist | BlockedDependency | wave C1 merged; optional, the orchestrator schedules it |
| [NM-C13](work-packets-c2.md#nm-c13-presentation-rows-for-bodies-that-already-have-cachednodenames) | Presentation rows for bodies that already have CachedNodeNames | C3 | packet-coder | BlockedDependency | NM-C02 merged |
| [NM-C14](work-packets-c2.md#nm-c14-presentation-rows-for-creatures-without-cachednodenames-gated) | Presentation rows for creatures without CachedNodeNames (gated) | C3 | packet-coder | BlockedDependency | NM-C01, NM-C03 merged; a server route from NM-C01, or wave K1a merged (NM-K05); NM-V00 graded or D-NM28 declined (r3b amendment) |
| [NM-C14a](work-packets-r3a.md#nm-c14a-one-shot-route-rows-for-scavdog-and-lenny-probe) | One-shot route rows for ScavDog and Lenny (probe) | V0 | packet-coder | BlockedDependency | NM-C01 merged (wave C1); review-3 amendment merged |
| [NM-D01](work-packets-d1.md#nm-d01-goauld-ashrak-assassin-restoration-re) | Goa'uld Ashrak Assassin restoration (RE) | D1 | game-archaeology-specialist | Ready | none |
| [NM-D02](work-packets-d1.md#nm-d02-combat-log-names-for-battlewalker-and-scavdog-investigation) | Combat-log names for BattleWalker and ScavDog (investigation) | D1 | packet-coder | Ready | none |
| [NM-D03](work-packets-d1.md#nm-d03-pru-melee-ability-221-or-the-592-fallback-investigation) | PRU melee: ability 221 or the 592 fallback (investigation) | D1 | packet-coder | Reviewed-ship | none |
| [NM-D04](work-packets-d1.md#nm-d04-horden-dependency-audit) | Horden dependency audit | D1 | packet-coder | Reviewed-ship | none |
| [NM-D05](work-packets-d1.md#nm-d05-peaceful-npcs-stay-peaceful-guard-and-the-hostile-drone-pin) | Peaceful NPCs stay peaceful (guard), and the hostile drone pin | D1 | packet-coder | Reviewed-ship | none |
| [NM-D06](work-packets-d1.md#nm-d06-straegis-titan-restoration-re) | Straegis Titan restoration (RE) | D1 | game-archaeology-specialist | Ready (respecified 2026-11-29 after the rule-11 review) | none |
| [NM-D05-F1](work-packets-d1.md#nm-d05-f1-hostile-drone-1396-name-its-cast-ability-and-sequence-follow-up) | Hostile drone 1396: name its cast ability and sequence (follow-up) | D1 | packet-coder | BlockedDependency | NM-D05 merged into the D1 integration branch |
| [NM-D07](work-packets-d2.md#nm-d07-straegis-fighter-78-presentation-rows) | Straegis Fighter 78 presentation rows | D2 | packet-coder | BlockedDependency | NM-C02, NM-C05, NM-C09 merged |
| [NM-D08](work-packets-d2.md#nm-d08-straegis-beacon-77-presentation-and-sound) | Straegis Beacon 77 presentation and sound | D2 | packet-coder | BlockedDependency | NM-A12, NM-C02, NM-C09 merged |
| [NM-D09](work-packets-d2.md#nm-d09-armed-human-1395-shot-animation-aim-and-hit-reliability) | Armed human 1395: shot animation, aim and hit reliability | D2 | packet-coder | BlockedDependency | NM-A02, NM-A10, NM-C04, NM-C11 merged |
| [NM-D10](work-packets-d2.md#nm-d10-staff-jaffa-family-34-1380-1381-bolt-sound-and-hit) | Staff Jaffa family 34, 1380, 1381: bolt, sound and hit | D2 | packet-coder | BlockedDependency | NM-C04, NM-C08, NM-C09, NM-A16, NM-A17 merged |
| [NM-D11](work-packets-d2.md#nm-d11-ashrak-test-only-variant-the-tester-can-kill) | Ashrak test-only variant the tester can kill (spot from radii and navmesh) | D2 | packet-coder | BlockedDependency | wave E0 merged (NM-E09, NM-E10) |
| [NM-D12](work-packets-d2.md#nm-d12-twilla-tree-the-upper-half-after-death-and-its-rows) | Twilla Tree: the upper half after death, and its rows | D2 | packet-coder | Ready | none (the rows are NM-K07) |
| [NM-D13](work-packets-d3.md#nm-d13-titan-beam-through-the-generic-beam-source-carried-ny-54n) | Titan beam through the generic beam source (carried NY-54n) | D3 | packet-coder | BlockedDependency | NM-D06 merged |
| [NM-D14](work-packets-d3.md#nm-d14-remove-the-horden-spawns-d-nm12) | Remove the Horden spawns (D-NM12) | D3 | packet-coder | BlockedDependency | NM-D04 merged and go |
| [NM-D15](work-packets-d3.md#nm-d15-ashrak-fixes-reserved) | Ashrak fixes (reserved) | D3 | packet-coder | BlockedDependency | NM-D01, NM-D20 merged (r3b amendment) |
| [NM-D16](work-packets-d3.md#nm-d16-lenny-family-adult-baby-and-pets) | Lenny family: adult, baby and pets | D3 | packet-coder | BlockedDependency | NM-C03 merged |
| [NM-D17](work-packets-d3.md#nm-d17-ancient-drone-81-gated) | Ancient Drone 81 (gated) | D3 | packet-coder | BlockedDependency | NM-C02, NM-C10 merged; NM-K08 merged if no server route |
| [NM-D18](work-packets-d3.md#nm-d18-nid-guard-sound-timing-and-impact-reserved) | NID Guard sound timing and impact (reserved) | D3 | packet-coder | BlockedDependency | NM-C09, NM-C11 merged |
| [NM-D19](work-packets-d3.md#nm-d19-battlewalker-and-scavdog-log-names-gated) | BattleWalker and ScavDog log names (gated) | D3 | packet-coder | BlockedDependency | NM-D02 merged; D-NM15 decided: RE first, else UNRESOLVED |
| [NM-E09](work-packets-e3.md#nm-e09-roster-reconciliation-one-owner-per-template) | Roster reconciliation: one owner per template | E0 | game-archaeology-specialist | Ready | none |
| [NM-E10](work-packets-e3.md#nm-e10-roster-coverage-check-tool) | Roster coverage check tool | E0 | packet-coder | BlockedDependency | NM-E09 merged into the E0 integration branch |
| [NM-E16](work-packets-r3b.md#nm-e16-roster-source-reconciliation) | Roster source reconciliation | E0b | npc-ai-spawn-advisor | BlockedDependency | wave E0 merged; review-3 amendment merged |
| [NM-E17](work-packets-r3b.md#nm-e17-passive-sub-dispositions-for-the-241-preserve-passive-rows) | Passive sub-dispositions for the 241 preserve-passive rows | E0b | npc-ai-spawn-advisor | BlockedDependency | NM-E16 merged into the E0b integration branch |
| [NM-E18](work-packets-r3b.md#nm-e18-coverage-check-the-new-dispositions) | Coverage check: the new dispositions | E0b | packet-coder | BlockedDependency | NM-E17 merged into the E0b integration branch |
| [NM-E01](work-packets-e.md#nm-e01-inventory-revalidation-and-the-ability-evidence-registry) | Inventory revalidation and the ability evidence registry | E1 | game-archaeology-specialist | BlockedDependency | NM-C02, NM-C03, NM-C04 merged |
| [NM-E02](work-packets-e.md#nm-e02-humanoid-ranged-and-unarmed-audit-sets-1-3-366-and-the-set-390-humans) | Humanoid ranged and unarmed audit (sets 1, 3, 366 and the set-390 humans) | E1 | game-archaeology-specialist | BlockedDependency | NM-E01 merged; wave E0 merged |
| [NM-E03](work-packets-e.md#nm-e03-jaffa-audit-staff-hand-to-hand-set-390) | Jaffa audit (staff, hand-to-hand, set 390) | E1 | game-archaeology-specialist | BlockedDependency | NM-E01 merged; wave E0 merged |
| [NM-E04](work-packets-e.md#nm-e04-goauld-and-lords-audit-ribbon) | Goa'uld and lords audit (ribbon) | E1 | game-archaeology-specialist | BlockedDependency | NM-E01 merged; wave E0 merged |
| [NM-E05](work-packets-e.md#nm-e05-creatures-and-mechanicals-audit) | Creatures and mechanicals audit | E1 | game-archaeology-specialist | BlockedDependency | NM-E01 merged; wave E0 merged |
| [NM-E06](work-packets-e.md#nm-e06-pets-children-dummies-and-peaceful-variants-audit) | Pets, children, dummies and peaceful variants audit | E1 | game-archaeology-specialist | BlockedDependency | NM-E01 merged; wave E0 merged |
| [NM-E07](work-packets-e.md#nm-e07-placeholder-revalidation-and-missing-assignment-proposals-carried-nc-15) | Placeholder revalidation and missing-assignment proposals (carried NC-15) | E2 | - | Superseded: NM-E07a..f | - |
| [NM-E07a](work-packets-e2.md#nm-e07a-nc-15-placeholder-revalidation-scripted) | NC-15 placeholder revalidation (scripted) | E2 | packet-coder | Ready | e2-integration cut |
| [NM-E07b](work-packets-e2.md#nm-e07b-jaffa-and-unas-defects-and-proposals) | Jaffa and Unas defects and proposals | E2 | packet-coder | Ready | e2-integration cut |
| [NM-E07c](work-packets-e2.md#nm-e07c-set-390-jaffa-defects-and-proposals) | Set-390 Jaffa defects and proposals | E2 | packet-coder | Ready | e2-integration cut |
| [NM-E07d](work-packets-e2.md#nm-e07d-humanoid-ranged-and-goauld-defects-and-proposals) | Humanoid ranged and Goa'uld defects and proposals | E2 | packet-coder | Ready | e2-integration cut |
| [NM-E07e](work-packets-e2.md#nm-e07e-creature-mechanical-pet-and-dummy-defects-and-proposals) | Creature, mechanical, pet and dummy defects and proposals | E2 | packet-coder | Ready | e2-integration cut |
| [NM-E07f](work-packets-e2.md#nm-e07f-roster-defect-and-proposal-register-index) | Roster defect and proposal register index | E2 | packet-coder | BlockedDependency | NM-E07a..e merged into e2-integration |
| [NM-E08](work-packets-e.md#nm-e08-apply-the-evidence-backed-roster-fixes-reserved) | Apply the evidence-backed roster fixes (reserved) | E2b | packet-coder | BlockedDecision and BlockedDependency | the E2 PR (NM-E07a..f) merged; OD-8a..c answered; spec at gate |
| [NM-E11](work-packets-e3.md#nm-e11-roster-appearance-and-equipment-fixes) | Roster appearance and equipment fixes | E3 | packet-coder | BlockedDependency | NM-E07 merged; NM-V03 and NM-V04 done or recorded `Test blocked`; spec at gate |
| [NM-E12](work-packets-e3.md#nm-e12-roster-animation-and-event-binding-fixes) | Roster animation and event-binding fixes | E3 | packet-coder | BlockedDependency | NM-E07, NM-C13 merged; NM-V03 and NM-V04 done or recorded `Test blocked`; spec at gate |
| [NM-E13](work-packets-e3.md#nm-e13-roster-effect-and-sound-fixes) | Roster effect and sound fixes | E3 | packet-coder | BlockedDependency | NM-E07, NM-C09 merged; NM-V03 and NM-V04 done or recorded `Test blocked`; spec at gate |
| [NM-E14](work-packets-e3.md#nm-e14-roster-movement-and-targeting-fixes) | Roster movement and targeting fixes | E3 | packet-coder | BlockedDependency | NM-E07, NM-B04 merged; NM-V03 and NM-V04 done or recorded `Test blocked`; spec at gate |
| [NM-E15](work-packets-e3.md#nm-e15-roster-combat-lifecycle-fixes) | Roster combat lifecycle fixes | E3 | packet-coder | BlockedDependency | NM-E07 merged; NM-V03 and NM-V04 done or recorded `Test blocked`; spec at gate |
| [NM-F01](work-packets-f.md#nm-f01-debug-area-combat-spawn-registry) | Debug Area combat spawn registry | F1 | packet-coder | Reviewed-ship | none |
| [NM-F02](work-packets-f.md#nm-f02-terrain-navmesh-and-cover-survey-of-candidate-test-areas) | Terrain, navmesh and cover survey of candidate test areas | F1 | packet-coder | Reviewed-ship | none |
| [NM-F07](work-packets-r3b.md#nm-f07-debug-area-chunk-objs-and-the-obstacle-pass) | Debug Area chunk OBJs and the obstacle pass | F1 | movement-teleport-advisor | BlockedDependency | review-3 amendment merged |
| [NM-F03](work-packets-f.md#nm-f03-debug-area-layout-proposal-for-d-nm19) | Debug Area layout proposal (for D-NM19) | F1 | documentation-writer | BlockedDependency | NM-F01, NM-F02, NM-F07 merged (r3b amendment) |
| [NM-F04](work-packets-f.md#nm-f04-move-the-debug-area-spawns-gated-on-d-nm19) | Move the Debug Area spawns (gated on D-NM19) | F2 | packet-coder | BlockedDependency | NM-F03 merged; D-NM19 pre-approved |
| [NM-F05](work-packets-f.md#nm-f05-aggro-overlap-and-on-navmesh-guard-for-debug-area-combat-spawns) | Aggro-overlap and on-navmesh guard for Debug Area combat spawns | F2 | packet-coder | BlockedDependency | NM-F04 merged |
| [NM-F06](work-packets-f.md#nm-f06-teleport-commands-and-the-manual-test-route) | Teleport commands and the manual test route | F2 | documentation-writer | BlockedDependency | NM-F04 merged |
| [NM-G08](work-packets-r3c.md#nm-g08-regression-guards-player-death-and-release-several-attackers-seeded-cooldowns) | Regression guards: player death and Release, several attackers, seeded cooldowns | G0 | packet-coder | BlockedDependency | review-3 follow-up merged |
| [NM-G01](work-packets-g.md#nm-g01-test-coverage-matrix) | Test coverage matrix | G1 | documentation-writer | BlockedDependency | waves A-E, K1a, K1b, K2 merged |
| [NM-G02](work-packets-g.md#nm-g02-tester-checklist-handoff-18) | Tester checklist (handoff 18) | G1 | documentation-writer | BlockedDependency | waves A-F, K1a, K1b, K2 merged |
| [NM-G03](work-packets-g.md#nm-g03-lab-run-integrated-client-measurements-l3-and-carried-lab-rows) | Lab run: integrated client measurements (L3 and carried lab rows) | G2 | orchestrator-run lab session (lab-uat skill) | BlockedDependency | waves A-E, K1a, K1b, K2 merged; NM-V01..V04 run; the user's yes at run time |
| [NM-G04](work-packets-g.md#nm-g04-tester-retest-carried-ny-52) | Tester retest (carried NY-52) | G2 | owner or tester (manual) | BlockedDependency | NM-G02 merged; a colo deploy with the campaign |
| [NM-G05](work-packets-g.md#nm-g05-lab-and-retest-fix-packets-reserved) | Lab and retest fix packets (reserved) | G2 | at gate | BlockedDependency | findings from NM-V01..V04, NM-G03 or NM-G04; each cut names its retest row |
| [NM-G06](work-packets-g.md#nm-g06-campaign-review) | Campaign review | G3 | packet-reviewer | BlockedDependency | every code wave merged |
| [NM-G07](work-packets-g.md#nm-g07-close-out) | Close-out | G3 | documentation-writer | BlockedDependency | NM-G06 `ship` or an accepted ruling |
| [NM-K11](work-packets-r3a.md#nm-k11-upk-patcher-capability-audit-re) | UPK patcher capability audit (RE) | K0 | game-archaeology-specialist | BlockedDependency | review-3 amendment merged |
| [NM-K14](work-packets-r3a.md#nm-k14-upk_patch-verify-patch-validation-command) | `upk_patch verify`: patch validation command | K0 | rust-gameserver-dev | BlockedDependency | review-3 amendment merged |
| [NM-K12](work-packets-r3a.md#nm-k12-string-and-object-array-property-writes) | String and object-array property writes | K0 | rust-gameserver-dev | BlockedDependency | review-3 amendment merged |
| [NM-K15](work-packets-r3a.md#nm-k15-struct-and-struct-array-property-writes) | Struct and struct-array property writes | K0 | rust-gameserver-dev | BlockedDependency | NM-K11, NM-K12 merged into the K0 integration branch |
| [NM-K13](work-packets-r3a.md#nm-k13-export-creation-and-subtree-clone-in-packages-without-a-level) | Export creation and subtree clone in packages without a Level | K0 | rust-gameserver-dev | BlockedDependency | NM-K11, NM-K15, NM-K16 merged into the K0 integration branch |
| [NM-K16](work-packets-r3a.md#nm-k16-depends-table-rewrite-for-packages-with-real-depends-lists) | Depends-table rewrite for packages with real depends lists | K0 | rust-gameserver-dev | BlockedDependency | NM-K11 merged into the K0 integration branch |
| [NM-K17](work-packets-r3a.md#nm-k17-verify-check-7-the-depends-table) | `verify` check 7: the depends table (wave K0 ruling D1) | K0 | packet-coder | BlockedDependency | wave K0 review pass-1 fix commit (N1-N4) on the K0 integration branch |
| [NM-K18a](work-packets-k18.md#nm-k18a-real-copies-round-trip-through-the-patcher) | Real copies round-trip through the patcher (D-NM33) | KV | packet-coder | BlockedDependency | PR #2114 merged |
| [NM-K18d](work-packets-k18.md#nm-k18d-upk_patch-clone-subtree-a-verified-subtree-clone-from-the-command-line) | `upk_patch clone-subtree`: a verified subtree clone from the command line | KV | packet-coder | BlockedDependency | PR #2114 merged |
| [NM-K18b](work-packets-k18.md#nm-k18b-scalar-name-and-string-writes-on-a-real-twilla-copy) | Scalar, name and string writes on a real Twilla copy | KV | packet-coder | BlockedDependency | NM-K18a merged into the KV integration branch (U1 verified on Twilla) |
| [NM-K18c](work-packets-k18.md#nm-k18c-array-struct-and-tail-writes-on-real-copies) | Array, struct and tail writes on real copies | KV | packet-coder | BlockedDependency | NM-K18a merged into the KV integration branch (U1 verified on Twilla) |
| [NM-K18f](work-packets-k18.md#nm-k18f-actor-clone-and-host-splice-on-a-real-level-copy) | Actor clone and host splice on a real level copy | KV | packet-coder | BlockedDependency | NM-K18a merged into the KV integration branch (U1 verified on CellBlock) |
| [NM-K18e](work-packets-k18.md#nm-k18e-export-creation-and-subtree-clone-on-a-real-twilla-copy) | Export creation and subtree clone on a real Twilla copy | KV | rust-gameserver-dev | BlockedDependency | NM-K18a, NM-K18d merged into the KV integration branch |
| [NM-K18g](work-packets-k18.md#nm-k18g-record-each-rows-real-copy-result-in-the-capability-table) | Record each row's real-copy result in the capability table | KV | packet-coder | BlockedDependency | NM-K18a..f merged into the KV integration branch |
| [NM-K01](work-packets-k1.md#nm-k01-upk-property-writer-and-upk_patch-set-properties) | upk property writer and `upk_patch set-properties` | K1a | rust-gameserver-dev | Integrated (on main via #2105, 0c2a641ec) | none |
| [NM-K06](work-packets-k1.md#nm-k06-target-frame-pcall-lua-patch-d-nm11) | Target-frame pcall Lua patch (D-NM11) | K1a | packet-coder | BlockedDependency | NM-A08 merged; NM-A13 closed (wave-R1 ruling); patch id assigned |
| [NM-K04](work-packets-k1.md#nm-k04-titan-heart-and-base-effects-patch-d-nm8) | Titan Heart and base effects patch (D-NM8) | K1b | packet-coder | BlockedDependency | waves K1a, K0 merged; NM-D06, NM-D13 merged; patch id assigned; NM-K18 gate closed (D-NM33) |
| [NM-K05](work-packets-k1.md#nm-k05-creature-cachednodenames-and-one-shot-activation-d-nm10) | Creature CachedNodeNames and one-shot activation (D-NM10) | K1a | packet-coder | BlockedDependency | NM-K01, NM-C01, NM-C03, NM-C12, NM-K14 merged; patch id assigned; NM-K18 gate closed (D-NM33) |
| [NM-K02](work-packets-k1.md#nm-k02-titan-animtree-bodystances-idle-movement-and-attack-playback-d-nm24) | Titan AnimTree, BodyStances, idle, movement and attack playback (D-NM24) | K1b | packet-coder | BlockedDependency | waves K1a, K0 merged; NM-D06, NM-C12 merged; patch id assigned (D-NM24 approved); NM-K18 gate closed (D-NM33) |
| [NM-K03](work-packets-k1.md#nm-k03-titan-hit-reactions-death-and-phase-presentation-d-nm24) | Titan hit reactions, death and phase presentation (D-NM24) | K1b | packet-coder | BlockedDependency | NM-K02, NM-D06 merged; wave K0 merged (D-NM24 approved); NM-K18 gate closed (D-NM33) |
| [NM-K07](work-packets-k2.md#nm-k07-twilla-tree-topplayback-and-multipart-lifecycle-d-nm10) | Twilla Tree TopPlayback and multipart lifecycle (D-NM10) | K2 | packet-coder | BlockedDependency | waves K1a, K0 merged; NM-D12, NM-D21, NM-D22, NM-D23, NM-C03 merged; OD-5 answered if the gate's edit list leaves MOB_TwillaTree.upk; patch id assigned; NM-K18 gate closed (D-NM33) |
| [NM-K08](work-packets-k2.md#nm-k08-ancient-drone-81-animation-activation-d-nm10) | Ancient Drone 81 animation activation (D-NM10) | K2 | packet-coder | BlockedDependency | waves K1a, K0 merged; NM-C02, NM-C10 merged; patch id assigned; NM-K18 gate closed (D-NM33) |
| [NM-K09](work-packets-k2.md#nm-k09-later-client-defects-reserved-cut-per-patch) | Later client defects (reserved, cut per patch) | K3 | at gate | BlockedDependency | a new NM-C12 row, a client finding from NM-V01..V04 or NM-G03, or a `client only` roster defect; a cut that edits a `.upk` or `.umap` also waits on the NM-K18 gate (D-NM33) |
| [NM-K10](work-packets-k2.md#nm-k10-publish-a-campaign-patch-owner-signs-per-patch) | Publish a campaign patch (owner signs; per patch) | K3 | `ops`, then the owner | BlockedDecision | the patch merged and its lab-load (NM-V03, V04 or G03) passed; D-NM26 |
| [NM-A20](work-packets-r3b.md#nm-a20-target-frame-cause-fixes-reserved-cut-per-cause) | Target-frame cause fixes (reserved, cut per cause) | K3 | named at gate | BlockedDependency | NM-A19 merged; a cut outside D-NM11 ships under D-NM29 (YES 2026-11-30) as a separate, versioned, reversible patch, reported to the owner before shipping |
| [NM-V00](work-packets-r3a.md#nm-v00-focused-lab-probe-the-one-shot-route-on-scavdog-and-lenny) | Focused lab probe: the one-shot route on ScavDog and Lenny | V0 | orchestrator-run lab session (lab-uat skill) | BlockedDependency | D-NM28 approved 2026-11-30; NM-C14a merged into the V0 integration branch; the user's yes at run time |
| [NM-V01](work-packets-v.md#nm-v01-lab-checkpoint-cast-scheduling-aim-projectile-timing-and-player-melee) | Lab checkpoint: cast scheduling, aim, projectile timing and player melee | V1 | orchestrator-run lab session (lab-uat skill) | BlockedDependency | waves A3, A4 merged; the user's yes at run time (D-NM25 approved) |
| [NM-V02](work-packets-v.md#nm-v02-lab-checkpoint-turning-spacing-cover-and-disengage) | Lab checkpoint: turning, spacing, cover and disengage | V2 | orchestrator-run lab session (lab-uat skill) | BlockedDependency | waves B2, A3 merged; the user's yes at run time (D-NM25 approved) |
| [NM-V03](work-packets-v.md#nm-v03-lab-checkpoint-client-patches-and-presentation-rows) | Lab checkpoint: client patches and presentation rows | V3 | orchestrator-run lab session (lab-uat skill) | BlockedDependency | waves K1a, C3 merged; the user's yes at run time (D-NM25 approved) |
| [NM-V04](work-packets-v.md#nm-v04-lab-checkpoint-individual-npc-corrections-before-the-roster-rollout) | Lab checkpoint: individual NPC corrections before the roster rollout | V4 | orchestrator-run lab session (lab-uat skill) | BlockedDependency | waves D2, D3, K1b, K2 merged; NM-V03 done; the user's yes at run time (D-NM25 approved) |
| [NM-E20](work-packets-r3d.md#nm-e20-locate-and-reconcile-the-312-template-inventory) | Locate and reconcile the 312-template inventory | E2 | packet-coder | Ready | none |
| [NM-A24](work-packets-r3d.md#nm-a24-tick-burst-evidence-and-a-pinning-test) | Tick-burst evidence and a pinning test | A6 | packet-coder | Ready | none |
| [NM-A25](work-packets-r3d.md#nm-a25-missed-tick-behaviour-conditional) | Missed-tick behaviour (conditional) | A6 | packet-coder | BlockedDependency | NM-A24 merged with its gate `open` |
| [NM-A26a](work-packets-r3d.md#nm-a26a-client-sequence-replay-cancellation-and-drop-thresholds-re) | Client sequence replay, cancellation and drop thresholds (RE) | A6 | game-archaeology-specialist | Ready | none |
| [NM-A26b](work-packets-r3d.md#nm-a26b-combatqueue-drain-mid-sequence-facing-and-the-unread-npc-scripts-re) | CombatQueue drain, mid-sequence facing and the unread NPC scripts (RE) | A6 | game-archaeology-specialist | Ready | none |
| [NM-A27](work-packets-r3d.md#nm-a27-exactly-one-source-sequence-per-witness-per-launch) | Exactly one Source sequence per witness per launch | A6 | packet-coder | BlockedDependency | the wave A4 PR merged |
| [NM-C15a](work-packets-c4.md#nm-c15a-census-of-the-editor-download-asset-tree) | Census of the Editor-download asset tree | C4 | packet-coder | Ready | none |
| [NM-C09b](work-packets-c4.md#nm-c09b-alternative-sound-sources-for-the-absent-rows) | Alternative sound sources for the absent rows | C4 | packet-coder | BlockedDependency | NM-C15a merged into the C4 integration branch |
| [NM-C13c](work-packets-c4.md#nm-c13c-animation-donors-hit-keys-and-ability-id-candidates) | Animation donors, hit keys and ability-id candidates | C4 | packet-coder | BlockedDependency | NM-C15a merged into the C4 integration branch |
