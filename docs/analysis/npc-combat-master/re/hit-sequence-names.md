# Hit SequenceNames for bodies 74, 78 and 81 (NM-C05, carried NY-53l)

Status of this document: documentation only. Nothing here is live-verified. Every result is `TEST ONLY / NOT TESTED LIVE` for any claim about in-game behaviour.

## Question

Carried NY-53l, from finding F4 in [ny-53a-ruling.md](../../npc-combat-v1-2/worknotes/ny-53a-ruling.md): for Z14 bodies 74 AMBRat, 78 Straegis Fighter and 81 Ancient Drone, what are the hit `SequenceName`s of the `AnimSequence` exports, and what are the `SGWAnim_SequenceListPlayer` node names? The dump was named in [hit-reaction-pipeline.md](../../../reverse-engineering/findings/hit-reaction-pipeline.md) ("Body facts", rows 284-300 and the open items at 434-437).

## Answer

| Creature (Z14 id) | Body package (CookedPC\Packages\Character) | Hit SequenceNames (AnimSet export) | Player node names | Verdict |
|---|---|---|---|---|
| AMBRat (74) | `MOB_AMBRat.upk` | none. No `sHit`, `Hit` or `HitC` sequence (AnimSet `Ambrat_Anim`, export 16) | `Playback` (`SGWAnim_SequenceListPlayer`, export 26) | Hit sequence absent. Answered from the package. |
| Straegis Fighter (78) | `MOB_StraegisFighter.upk` | `sHit` (export 55), `sHitC` (export 56); AnimSet `Generic`, export 58. No `sHitS` | `Playback` (`SGWAnim_SequenceListPlayer`, export 1753) | Answered from the package. |
| Ancient Drone (81) | `MOB_AncientDrone.upk` | `Hit` (export 28), `Hit2` (export 25); AnimSet `AncientDrone_Anim`, export 32 | none. The AnimTree has no `SGWAnim_SequenceListPlayer`; it uses four `AnimNodeSequence` nodes (exports 15-18) with `AnimSeqName` values `Idle1`, `Idle2_Idle` and `run` (export 15 has none) | Hit sequences answered. The node that plays them is UNRESOLVED. |

Export numbers are 0-based `upk_info --exports` indices. Names are quoted as `SequenceName` (or `NodeName`) property values. [player-hit-slot.md](player-hit-slot.md) numbers exports 1-based, so its export N is [N-1] here.

## Body detail

### 74 AMBRat, `MOB_AMBRat.upk`

- Exports (0-based): AnimSet `Ambrat_Anim` 16; AnimTree `MOB_AMBRat_AnimTree` 17; BodyComponent `MOB_AMBRat_00` 18; BodySet `BS_MOB_Rat` 19 (the BodySet is named `BS_MOB_Rat`, not `BS_MOB_AMBRat`); `SGWAnim_SequenceListPlayer` 26.
- AnimSequence `SequenceName` values, exports 11-15: `sDeath1`, `Idle1`, `Idle2`, `RunF`, `sDeath1Pose`. No hit name.
- Player node: `Playback`.
- Verdict: no hit sequence in the body. This agrees with the earlier read in [organic-creature-assets-nr05.md](../../../../.claude/agent-memory/game-archaeology-specialist/organic-creature-assets-nr05.md) (`MOB_AMBRat.upk`: "No attack, no hit sequence"). A hit on an AMBRat has no body-side hit animation (ORIGINAL CLIENT VERIFIED for the absence; the consequence is STRONGLY INFERRED).

### 78 Straegis Fighter, `MOB_StraegisFighter.upk`

- Exports (0-based): AnimSequence exports 33-57 in AnimSet `Generic` (58); AnimTree `MOB_StraegisFighter_AnimTree` 59; BodyComponent `MOB_StraegisFighter00_00` 60; BodySet `BS_MOB_StraegisFighter` 61; `SGWAnim_BlendByPosture` 1751; `SGWAnim_MaskChooser` 1752; `SGWAnim_SequenceListPlayer` 1753 (the only one in the package); `SGWAnim_TransitionByPosture` 1754.
- Hit-related `SequenceName` values: export 55 `sHit`, export 56 `sHitC`. No `sHitS`, `Hit`, `HitCrit` or `Hit2` name.
- Other names in the same set (context for the NR-08 read in [straegis-fighter-beacon-nr08.md](../../../../.claude/agent-memory/game-archaeology-specialist/straegis-fighter-beacon-nr08.md)): `sBeamShoot`, `sEmitAura`, `sKnockdownBegin/End/Idle`, `sDeath1`, `sRunF`, `sIdle`, `cIdle1`.
- Player node: `Playback`, the only `SGWAnim_SequenceListPlayer`. Its `NodeName` is the only node name checked here; its sequence list was not decoded in this packet.
- Verdict: the body has two hit sequences, `sHit` and `sHitC`. Which one a given hit plays is not decoded; the `sHitC` name suggests a critical variant (STRONGLY INFERRED from the name only).

### 81 Ancient Drone, `MOB_AncientDrone.upk`

- Exports (0-based): AnimSequence exports 19-31 in AnimSet `AncientDrone_Anim` (32); AnimTree `MOB_AncientDrone_AnimTree` 33; BodyComponent `MOB_AncientDrone_BC` 34; BodySet `MOB_AncientDrone_BS` 35; `SGWAnim_MaskChooser` 130. No `SGWAnim_SequenceListPlayer` export.
- Hit-related `SequenceName` values: export 25 `Hit2`, export 28 `Hit`.
- Other names in the set: `Idle2_begin`, `Idle2_End`, `Spawn`, `mAttack1`, `RAttack1`, `Idle2_Idle`, `Death1`, `Death2`, `Idle1`, `Walk`, `run`.
- Player nodes: the AnimTree holds four `AnimNodeSequence` nodes (exports 15-18). Their `AnimSeqName` values are `Idle1` (16), `Idle2_Idle` (17) and `run` (18); export 15 has no `AnimSeqName`. No node in the package plays a hit name. The node wiring (which node feeds which blend) was not decoded.
- Verdict: the hit names exist in the AnimSet but no AnimTree node in this package plays them. How they are reached (a Kismet link, a script call, or a name search as in the Jaffa case of [hit-reaction-pipeline.md](../../../reverse-engineering/findings/hit-reaction-pipeline.md)) is UNRESOLVED. The Kismet links of this body were not decoded.

## Evidence

- Names and export indices: ORIGINAL CLIENT VERIFIED. Status: Original asset verified. Source: `upk_info --exports 99999` and `upk_info --properties <export>` on the three packages above (read only, client tree untouched).
- Tool: `upk_info` built from crate `cimmeria-upk` in this worktree (`tools/build-lane/lane.ps1 cargo build -p cimmeria-upk --bin upk_info`). Nothing was copied out of the client tree.
- Absence of a hit sequence in AMBRat: ORIGINAL CLIENT VERIFIED (the AnimSet holds five sequences, none a hit). Consequence for play: STRONGLY INFERRED.
- Which sequence a given hit plays, and which node plays it, for all three bodies: UNRESOLVED.

## Missing-resource list

- Kismet links for the hit kinds of `MOB_StraegisFighter.upk` and `MOB_AncientDrone.upk` were not decoded. The Fighter's `ComponentKismetData` (export 72) is named `STR-Sing_Beam_WhiteLight`, a beam effect, and was not decoded further.
- The sequence list of the Fighter's `Playback` node (export 1753) was not decoded. It determines whether `sHit` or `sHitC` is reachable through that node.
- The AnimTree wiring of the Ancient Drone (which node feeds which blend) was not decoded.

## Open items

1. Decode the `Playback` sequence list of export 1753 in the Fighter package to say which of `sHit` and `sHitC` the node can reach.
2. Decode the Ancient Drone Kismet data (no `ComponentKismetData` was seen in the export list) to find whether `Hit` or `Hit2` is linked.
3. Confirm with a lab test (not in this packet; `TEST ONLY / NOT TESTED LIVE`) that a hit on a Fighter or Drone plays a hit sequence at all.

## Sources reused

- [ny-53a-ruling.md](../../npc-combat-v1-2/worknotes/ny-53a-ruling.md) F4 (the question).
- [hit-reaction-pipeline.md](../../../reverse-engineering/findings/hit-reaction-pipeline.md) rows 284-300 (the body-facts table this packet completes) and rows 434-437 (open items).
- [organic-creature-assets-nr05.md](../../../../.claude/agent-memory/game-archaeology-specialist/organic-creature-assets-nr05.md) (AMBRat has no hit).
- [straegis-fighter-beacon-nr08.md](../../../../.claude/agent-memory/game-archaeology-specialist/straegis-fighter-beacon-nr08.md) (Fighter sequence context).
