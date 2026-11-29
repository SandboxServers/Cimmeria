# NPC combat master: prior unresolved items

> Handoff 3 asks for a reconciliation of the earlier NPC combat campaigns before new work starts. Sources: [npc-combat-v1-1](../npc-combat-v1-1/README.md), [npc-combat-v1-2](../npc-combat-v1-2/README.md), [npc-combat-v2](../npc-combat-v2/README.md), [npc-combat-reference](../npc-combat-reference/README.md). Ledger: [README.md](README.md).

Completed investigations and fixed defects are kept apart: an investigation that landed found something, but fixed nothing. **No defect the PR #2100 UAT reports has been fixed by earlier work**; the earlier fixes that did land (for example NY-53g, NY-53i-a, NX-32b, NX-32c) are TEST ONLY / NOT TESTED LIVE until this campaign's NM-G03 and NM-G04.

## Completed investigations (inputs, nothing fixed)

| Item | What it found or pinned | Used by |
|---|---|---|
| `NY-53a` | Shared hit-reaction pipeline and the per-creature matrix (D-NY9a-g) | NM-C05, C06, C11, A06 |
| `NY-53c` | Jaffa ranged effects during melee (investigation test) | NM-D10 |
| `NY-53e` | Death sequence audit | NM-C10 |
| `NY-53f` | Creature name texts (not 70, 72, 76) | NM-D02 |
| `NY-53i-b` | Death Kismet graph and humanoid death animations (RE) | NM-C10 |
| `NY-53n` | NPC attack send order against the AoI and AI ticks (TEST ONLY) | NM-A02 |
| `NY-53o` | Cell tick timing telemetry (`cell_tick_slow`, `cell_tick_window`) | NM-A02, G03 |
| `NY-54a` | Client target-frame inputs and timing (RE) | NM-A04, A08 |
| `NY-54b` | What the server sends a target frame, 79 against 24 (test) | NM-A04 |
| `NY-54c` | Creature one-shot activation through the AnimTree (RE) | NM-C01 |
| `NY-54d` | Forward body extents of the creature roster (RE) | NM-B03 |
| `NY-54e` | Stop distance, melee reach and Twilla 1433 selection (test) | NM-B05, D12 |
| `NY-54f` | Twilla two-part presentation (RE) | NM-D12 |
| `NY-54g` | Titan beam aim and Heart: server-only route `KIS-SA_Beam_Source_Generic` for the beam; the Heart needs a client patch | NM-D06, D13 (D-NM8) |
| `NY-54h` | Straegis and Titan sound evidence (RE) | NM-C09 |
| `NY-54i` | Horden: mesh only; requirements for a client-side reconstruction | NM-D04 (D-NM9, D-NM12) |
| `NY-54j` | NID cover cadence (test) | NM-B06 |
| `NX-32a, NX-32d` | Titan definition refusal and combat-log path; Titan animation path, collision radius, RotationRate (RE) | NM-C07, B03, D06 |
| `NC-15` | Placeholder inventory (templates, callers, tests) | NM-E07 |

## Unresolved items and where they go

| Item | Status before | Status now | Depends on | Packet |
|---|---|---|---|---|
| `NY-53h report hit sequences that send nothing` | Ready, not built | Carried spec | none | NM-A06 |
| `NY-53l hit SequenceNames for bodies 74, 78, 81` | Ready, not built | Carried spec | none | NM-C05 |
| `NY-53m Sing_Target PlayOneShot 2368 and the player Hit slot` | Ready, not built | Carried spec | none | NM-C06 |
| `NX-32e address-map rows and NX-32a findings index` | Ready, not built | Carried spec | none | NM-C07 |
| `NY-53d-a turn rate core` | Lab-gated (L3-R) | Gate removed (D-NM2) | none | NM-B01 |
| `NY-53d-b turn rate callers` | Lab-gated | Gate removed (D-NM2) | NM-B01 | NM-B02 |
| `NY-54l per-template stop distance and reach` | Reserved at gate | Contract C8 (D-NM3) | NM-B03, B05 | NM-B04 |
| `NR-41d large-creature reach rows (held branch)` | Held, not merged | Superseded by NM-B04; the branch is not merged | NM-B04 | NM-B04 |
| `NY-54m target-frame delivery fix` | Reserved at gate | Split: audit, RE, fix | NM-A04, A08 | NM-A04, A08 -> A13 (D-NM11) |
| `NY-54n Titan beam` | Reserved at gate | Spec at gate | NM-D06 | NM-D13 (Heart: D-NM8) |
| `NY-54o Twilla second-half rows` | Reserved at gate | Investigation now; rows gated | D-NM10 for rows | NM-D12 |
| `NY-54p creature one-shot NVP fix` | Reserved at gate | Route RE, then rows | NM-C01, C03 | NM-C13, C14 (D-NM10) |
| `NY-54k gate D1-D4` | BlockedDependency on L3 | Superseded: D1 -> D-NM3; D2 ids kept in C3; D3 -> D-NM7 and NM-B06; D4 recorded in NM-A14 | none | NM-B04, B06, A14 |
| `NY-53b lab L3 (with the handoff 3 rows)` | Lab-gated, skipped for PR 2 | Folded into one lab run | the user's yes | NM-G03 |
| `NY-53p lab L3-Q sync M1-M9` | Lab-gated | Folded into NM-G03 | NM-A01, A02 merged | NM-G03 |
| `NY-53i-c lab death beat per creature` | Lab-gated | Folded into NM-G03 | wave C merged | NM-G03 |
| `NY-53i-d corpse InCombat clear before DEAD` | Lab-gated, conditional | Conditional fix | NM-G03 confirms C5 | NM-G05 |
| `NY-50, NY-51 lab Z12 presentation and behaviour` | Lab-gated | Folded into NM-G03 | waves A-D merged | NM-G03 |
| `NR-40 lab UAT by batch` | Lab-gated | Folded into NM-G03 | waves A-D merged | NM-G03 |
| `NX-32f `serve_miss` fallback` | Lab-gated candidate | Candidate, only if NM-G03 shows the block | NM-G03 | NM-G05 |
| `NR-41 lab fix packets` | Reserved | Reserved | NM-G03 | NM-G05 |
| `NY-52 tester retest (audio and sync, D-NY8)` | BlockedDependency | Replaced by the new checklist and retest | NM-G02, colo deploy | NM-G04 |
| `NY-60, NY-61 v1-2 review and close-out` | BlockedDependency | Absorbed into this campaign's review and close-out | every wave | NM-G06, G07 |
| `fight.rs` (622 lines) and `death/mod.rs` (686) near the hard cap | Noted | Only NM-B02 edits fight.rs (one line); split recorded as a follow-up | none | NM-G07 |
| Stale generated doc blocks | Noted | `tools/docs-gen/regen.py` once | every wave | NM-G07 |

## Earlier decisions carried

| Earlier | Now | Note |
|---|---|---|
| `D-NY2 (no generic substitution)` | Rule in every packet | A missing asset, name or ability stays UNRESOLVED. |
| `D-NY5 (nameless creatures stay UNRESOLVED)` | Holds until D-NM15 | NM-D19 waits. |
| `D-NY8 (audio and sync are the tester's)` | Holds | NM-G04 signs off sound and sync. |
| `D-NY9 (creature one-shot client patch)` | D-NM10 | Maintainer. |
| `D-NY11 (ask before the lab)` | Rule 7 of the dispatch rules | NM-G03 only. |
| `D-NY16 (projectile travel delay)` | D-NM6 | Owner. |
| `D-NY17 (UAT build and host)` | D-NM21 | Open fact. |
| `D-NY18 (Titan Heart client patch)` | D-NM8 | Maintainer. |
| `D-NY19 (Horden reconstruction)` | D-NM9 | Owner; D-NM12 removes the spawns meanwhile. |
