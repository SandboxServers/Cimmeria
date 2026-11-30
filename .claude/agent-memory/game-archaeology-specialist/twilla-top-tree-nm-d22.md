---
name: twilla-top-tree-nm-d22
description: Kismet play ops use the tree of whatever mesh Target resolves to (FUN_00dca410); a SkeletalMeshComponent Target reaches an attached mesh's tree; Twilla skeletons share only SOCKET
metadata:
  type: project
---

NM-D22 (2026-11-30), static reads only, full note `docs/analysis/npc-combat-master/re/twilla-top-tree.md`.

- `FUN_00dca410` (Kismet `Target` resolve for PlayAnimationBase/PlayBIE/PlayOneShot/PlayRecoil): pawn -> pawn+0x34c; else IsA `DAT_01ee2e30` (= USkeletalMeshComponent; builder mislabelled `UGameEngine__unknown_0060f750`) and owner at mesh+0x4c cast to ASGWGamePawn. So `FUN_00dcf220`'s "tree filter" is the resolved mesh's tree, not a main-mesh filter.
- RTTI names: TD 0x01e5192c = USeqAct_PlayBIE (vtable 0x019cce6c), 0x01e5194c = PlayOneShot, 0x01e51970 = PlayRecoil (vtable 0x019cd15c), 0x01e51904 = PlayAnimationBase.
- `SeqAct_ComponentSlotAttachment` (FUN_00dcb710) puts the socket-attached SkeletalMeshComponent into var `Mesh` (value STRONGLY INFERRED). Donors in KIS-abilities_human #713.. (0-based); that package has 4511 exports.
- `FUN_00608320` = AnimSets refresh, not the per-frame tick.
- Twilla: bottom 30 bones, top 95, only `SOCKET` shared -> bShareParentAnimTree (O11b) fails.

**Why:** a candidate NM-K07 route only: verdict (d) per the NM-D22 ruling, with three links unread (variant+0x2c = BodySocket list, Twilla's pawn+0x3c4/0x3c0 variant, the value written to Mesh); NM-D23 reads them. The death Kismet lives in shared KIS-abilities_human, so a top-half death edit there is outside D-NM10: OD-5 at the K07 gate.
**How to apply:** for any "play anim on an attached mesh" question, route Target through ComponentSlotAttachment.Mesh before proposing a client code change. Related: [[creature-animation-path-nx07]].
