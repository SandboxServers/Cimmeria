# Per-NPC dossiers: the method

> **Type:** how-to (the method) with an index of dossiers. **Audience:** engineers and writers producing or reading a per-NPC audit. **Last updated:** 2026-12-01.
> **Companions:** [audit-template.md](audit-template.md) (the fields), [her addendum](../evidence/lomiada-addendum-2026-12-01.txt) § 5 and § 23 item 7, [work-packets-ad4c.md](../work-packets-ad4c.md) (C17, C15 amendment, NM-D34), [registry/roster-owners.md](../registry/roster-owners.md).

## Why one file per NPC

A shared skeleton, ability set or sound event does not prove an NPC looks, sounds and behaves right. Her § 5 requires one audit per combat NPC template, with the same fields, so nothing is skipped and two NPCs can be compared. Each audit is a **dossier**: one file, [audit-template.md](audit-template.md) filled in, named `npc/<name>-<template>.md` (lower case, hyphens, then the template id: `scavdog-76.md`).

## Dossier versus roster audit

The roster audits E01 to E07 (see [registry/roster-owners.md](../registry/roster-owners.md)) **classify**: they say which family, body class and owner an NPC has, and where its defects are. A dossier **completes**: it takes every field of the template to a finding or to `UNRESOLVED` with the searches made, lists each issue with its cause and owning packet, and ends in a completion disposition. A roster row is an input to a dossier, never a substitute. Family files such as [jaffa-family.md](jaffa-family.md) hold what a family shares; a dossier still checks each field against its own NPC.

## Order of work for one NPC

1. **Dossier.** Fill the template from the inputs below. Label every field with an evidence class and a C15 class. Nothing is labelled `ORIGINAL CLIENT VERIFIED` without a first-hand read of the original asset in this packet; a recollection or a reading of names is at most `STRONGLY INFERRED`.
2. **Issue list.** Section 10 of the template: one row per defect, with evidence, root cause, correction, owning packet, dependencies, client change needed, verification.
3. **Implementation packets.** Each issue row names the packet that fixes it; shared fixes are reused and checked against this NPC. Anything that needs a client patch, a new opcode or wire crypto goes to a maintainer first (D-NM29).
4. **Lab proof.** Stages 9 and 10 of C17 come only from the original client (a lab result file or a tester's recording, then a tester's words). CI, live-DB tests and pinning tests never fill them. Ask the user before any lab use.

Dossier packets (NM-D34 and the per-NPC packets before it) stop after step 2 and write the packet names; they do not implement.

## Where each input lives

| Input | Where |
|---|---|
| Template, family, owner, excluded rows | [registry/roster-owners.md](../registry/roster-owners.md), [roster-owners-excluded.md](../registry/roster-owners-excluded.md) |
| Known roster defects | [registry/roster-defects.md](../registry/roster-defects.md) |
| Body, animation and turning bindings | [registry/bindings-humanoid.md](../registry/bindings-humanoid.md), [bindings-organic.md](../registry/bindings-organic.md), [bindings-mechanical.md](../registry/bindings-mechanical.md) |
| Turning and locomotion rows | [registry/turning-humanoid.md](../registry/turning-humanoid.md), [turning-creatures.md](../registry/turning-creatures.md) |
| Ability execution type and timing source | [registry/ability-execution.md](../registry/ability-execution.md) |
| Ability evidence | [registry/ability-evidence.md](../registry/ability-evidence.md) |
| Sound, death, aggro, cover, effect RE | `../re/` (for example [sound-inventory.md](../re/sound-inventory.md), [death-presentation.md](../re/death-presentation.md)) |
| Readiness of test targets | [registry/test-readiness.md](../registry/test-readiness.md) |
| Her requirements | [her addendum](../evidence/lomiada-addendum-2026-12-01.txt) |

## The order of NPCs (NM-D34, the P4 order)

One NPC per packet, one dossier per packet, in this order: Straegis Titan, Straegis Fighter, Ashrak, BattleWalker, NID Guard, Prisoner Retrieval Unit, then by family in the order of [registry/roster-owners.md](../registry/roster-owners.md). A dossier packet updates nothing else: the orchestrator updates the completion matrix (NM-M02).

## Rules every dossier follows

- Contract C17: ten stage columns, each its own cell (date plus evidence link, or `n/a` with the reason, or blank). No combined label. Packet counts are ledger work, never a gameplay percentage.
- Contract C15 amendment: every search result takes exactly one of the ten asset-search classes; the tree, terms and tool are recorded.
- Stats keep their evidenced original values. A test variant gets its own template id and its own table (D-NM14).
- Silence, a missing clip or a missing effect is not assumed to be intended.

## Dossiers

| File | NPC | Packet | Status |
|---|---|---|---|
| [jaffa-family.md](jaffa-family.md) | Jaffa family (shared findings, not a per-NPC dossier) | earlier campaign packet | reference |
| [scavdog-76.md](scavdog-76.md) | ScavDog 76 | NM-D24 (#2164) | merged |
| [straegis-titan-79.md](straegis-titan-79.md), [animation](straegis-titan-79-animation.md) | Straegis Titan 79 | NM-D34 Titan (#2191); follow-ups #2192, #2194, #2196 | merged; docs only, 79e-2 phase effects merged and NOT tested live |
| [straegis-fighter-78.md](straegis-fighter-78.md), [animation](straegis-fighter-78-animation.md) | Straegis Fighter 78 (pointer rows for lineup 1567 and pet 350) | NM-D34b-F1..F4 (#2193) | merged; docs only, nothing tested |

Dossiers from the next NPC in the P4 order (Ashrak) onward join this table when their packets merge.
