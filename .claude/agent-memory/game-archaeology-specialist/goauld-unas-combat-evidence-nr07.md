---
name: goauld-unas-combat-evidence-nr07
description: NR-07 client evidence for Goa'uld ribbon and Unas combat - where the ribbon kit, Hand2Hand fist anims and the 711/712/733 item bindings live; Unas have no attack asset
metadata:
  type: reference
---

Findings doc: `docs/reverse-engineering/findings/goauld-and-unas-combat-evidence.md` (npc-combat-v2 NR-07, 2026-11-28).

- Ribbon kit: `WP-Goauld` (35 `WP_Ribbon_<Element>_<n>A` BodyComponents + `WP_AshrakBlade_*`), Kismet in `KD_WP-Goauld` (`GA-Equip/Sing/BurstASR/Hit*/HitMiss_*`), particles imported from `VFX-Weapons` (`WFX-PlasmaBeam` and others).
- `GM_Animation.RibbonDevice` has `sMAttack1-2` plus an aim grid; `GF_Animation.RibbonDevice` has **no** attack sequence.
- AnimSequence exports are all named `AnimSequence`; read the `SequenceName` NameProperty from the export bytes to get the real name.
- Cooked items: non-electric player ribbons bind 711 on EventID 6 and 712 on EventID 7; Electricity ribbons bind 710 and 584 (Staff abilities); item 2699 "Fists" binds 733 on EventID 6.
- Unas: `AR_J_Unas` is cosmetic only (no AnimSet, Kismet or particle); no cooked ability names the Unas. They ride the Jaffa body, whose `Hand2Hand` AnimSet has `sMAttack1-4`.
- The only unarmed melee Kismet is human male (`KD_WP-Human` `HM-Hand2Hand_Melee_*`); none for the Jaffa or Goa'uld bodies.
- Seed ability set 5 (711+712) is a Cimmeria reconstruction (Harset H11). It matches the non-electric ribbon items, not the Elec ribbon (710/584) that the six Goa'uld seed templates carry; D-NR7 is an owner call.

Related: [[scavdog-combat-assets-nc05]].
