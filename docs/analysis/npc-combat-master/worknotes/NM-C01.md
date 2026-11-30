# NM-C01 worknote (coder session 2)

Status: deliverable written at `docs/analysis/npc-combat-master/re/oneshot-route.md` (85 lines, CRLF). The packet's checks are docs-only (no lane). Commit made with the subject from the packet.

## Done

- Session 1 facts kept (asgard op layout, 1-based export numbers).
- Decoded the `AnimationName` link of every tree-searching op in all 12 pairs with a scratch script (outside the repo). Results are in § 2 of the doc.
- O5 answered UNRESOLVED: NVP-fed names for `KIS-superAbilityGeneral` (#1441, #1444), `KIS-superAbilityCDEffectSource` (#1421) and `KIS-superAbilityGeneralEffect` (#1446). Human `KIS-SA_Beam_Source` is the only fixed-literal "No"; the other unset names are kismet-data variables fed by `SeqAct_ComponentSlotData`.
- Sections 1-7 written. Section 3 has 5 rows (71, 73, 74, 75, 76). Death cited.
- Review pass 1 (N1-N6): literals of #1442 and #968 read; `SeqAct_ComponentSlotData` feed read; BodySet numbers made 1-based; AnimSets of Carnosaur, Lenny, ScavDog and Rhinolion read; AMBRat attack and hit absent.

## Left

1. The `Playback` node exists in each of the five trees (doc § 3, export numbers there). Trace the client's tree search for it (`creature-oneshot-activation.md` § 5).
2. Kismet-data name feed (`SeqAct_ComponentSlotData` #19-#21 asgard, #758/#759/#779 human): byte-pattern match only; confirm the link direction and the KD field value per body.
3. Hit names: read from `re/hit-sequence-names.md`.

## Next step

Item 1: trace the client's tree search for `Playback` from the ScavDog node first (`SGWAnim_SequenceListPlayer` #172 in `MOB_ScavDog.upk`, `BS_MOB_ScavDog` #27).

## Last check

`status=` not applicable (docs-only packet, no lane check run). Review pass 1: read-only `python -I` reads of the UPK files (scratch script outside the repo).
