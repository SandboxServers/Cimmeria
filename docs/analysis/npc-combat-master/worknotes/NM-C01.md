# NM-C01 worknote (coder session 2)

Status: deliverable written at `docs/analysis/npc-combat-master/re/oneshot-route.md` (85 lines, CRLF). The packet's checks are docs-only (no lane). Commit made with the subject from the packet.

## Done

- Session 1 facts kept (asgard op layout, 1-based export numbers).
- Decoded the `AnimationName` link of every tree-searching op in all 12 pairs with a scratch script (outside the repo). Results are in § 2 of the doc.
- O5 answered UNRESOLVED: NVP-fed names for `KIS-superAbilityGeneral` (#1441, #1444), `KIS-superAbilityCDEffectSource` (#1421) and `KIS-superAbilityGeneralEffect` (#1446); no NVP route for `KIS-SA_Beam_Source`, `KIS-SA_Burst_Target` and the Melee/asgard pairs.
- Sections 1-7 written. Section 3 has 5 rows (71, 73, 74, 75, 76). Death cited.

## Left

1. Read the five BodySets' AnimSets for the NVP values (`sMAttack1`, `one_shot_anim` / `oneShotAnim`). Packages: `CookedPC\Packages`, the mesh packages named by each BodySet.
2. Check tree search finds `Playback` in each of the five trees (`creature-oneshot-activation.md` § 5).
3. Row 12 (`KIS-15_CA_DroneTankDeath`, #968): locate the `AnimationName` link (the window scan found only `Target`).
4. Row 2 of § 2 `#1442` (superAbilityGeneral): the name link was not located by the window scan.
5. Hit names for 74 and the hit verdicts for 71, 73, 75, 76 (from the c1-integration hit-sequence doc, not in this worktree).

## Next step

Item 1: read the AnimSet sequence names for BodySet `BS_MOB_ScavDog` (#26) first.

## Last check

`status=` not applicable (docs-only packet, no lane check run).
