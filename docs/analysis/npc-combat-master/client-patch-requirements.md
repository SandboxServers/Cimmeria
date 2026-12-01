# NPC combat master: client patch requirements register

| | |
|---|---|
| Type | Reference |
| Audience | Engineers and the owner (what needs a client patch, and who builds it) |
| Last updated | 2026-12-01 (NM-C12) |
| Owner of this file | NM-C12 only (contract Y7). Later rows arrive through the coordinator, never in parallel edits |
| Companions | [README.md](README.md), [owner-decisions.md](owner-decisions.md), [work-packets-k1.md](work-packets-k1.md), [work-packets-k2.md](work-packets-k2.md), [work-packets-c2.md § NM-C12](work-packets-c2.md#nm-c12-client-patch-requirements-register), [docs/engine/upk-patcher-capabilities.md](../../engine/upk-patcher-capabilities.md) |

This register lists every NPC combat fix that cannot be done from the server alone, as a versioned, reversible requirement. It is the input of the K track: every `approved` row names the K packet that builds it, and a row whose decision is open stays `BlockedDecision`. It authors no patch. No row below says a fix is done; nothing here is live-verified, so every result is `TEST ONLY / NOT TESTED LIVE`.

Rules that apply to every row:

- **Reversible.** Each patch is a separate, versioned zip under `data/client-patches/<id>/`, applied to a copy, never the cooked original. Reversal is removing the patch from the signed manifest (README section of the patch).
- **Distribution.** Signed content manifest, built by the K packet and signed and uploaded by the owner in NM-K10. A patch is "implemented" when its zip builds, "verified" only after an NM-V03 or NM-V04 lab-load, and "distributed" only when NM-K10 records the signed entry ([work-packets-k1.md § The K track](work-packets-k1.md#the-k-track)).
- **Asset rule.** A patch uses only shipped data (D-NY2): no borrowed animation, no invented asset.
- **Label meaning.** `approved` = an owner decision covers the build. `BlockedDecision` = the decision is open; the row records the requirement for later. `pending <packet>` = the packet is not merged; its row is listed, not copied. `Known limitation` = no patch is proposed.

## 1 Approved rows

| Id | Fixes | Client asset or code changed | Why no server-only route | Decision | K packet | Status |
|---|---|---|---|---|---|---|
| CP-01 | Straegis Titan 79 and 1570 (spawn 14320): no idle, walk, run or attack animation. Findings NF-17, NF-07 UAT section 9.1. | `MOB_StraegisTitan.upk`: bind AnimSet 29 and AnimTree 30 to BodySet 32, add `AnimationTreeName` and `BodyStances`, add the attack sequences (`DMelee_FINAL`, `DRAttack_FINAL`) to the tree | No row can bind an AnimSet to the mesh or write `BodyStances` ([re/titan-restoration.md](re/titan-restoration.md) items 1-6) | D-NM24 (owner 2026-11-29; widens D-NM8) | [NM-K02](work-packets-k1.md#nm-k02-titan-animtree-bodystances-idle-movement-and-attack-playback-d-nm24) | approved Evidence: assets ORIGINAL CLIENT VERIFIED / Original asset verified; the binding and the play path STRONGLY INFERRED. TEST ONLY / NOT TESTED LIVE |
| CP-02 | Titan hit reactions, death and the 50 % phase transition. NF-17, NF-08, NF-09 UAT section 9.1, 10. | `MOB_StraegisTitan.upk` tree: `sHit`, `Death`, `DTransition`, damaged idle and run; death node UNRESOLVED (U3) | Same as CP-01, items 7-9 and the animation part of 13; the death node is not nameable from a row | D-NM24 | [NM-K03](work-packets-k1.md#nm-k03-titan-hit-reactions-death-and-phase-presentation-d-nm24) (starts from K02's output) | approved Evidence: clips ORIGINAL CLIENT VERIFIED / Original asset verified; the play path STRONGLY INFERRED; death node UNRESOLVED (U3). TEST ONLY / NOT TESTED LIVE |
| CP-03 | Titan Heart, Base and Idle effects, plus the damaged-phase particles. NF-17 UAT section 9.1. | `MOB_StraegisTitan.upk` BodyComponent `BodyParticles`: entries for `Str-TitanHeart`, `Str-TitanBase`, `Str-TitanIdle` and the `D` variants; sockets UNRESOLVED | The shipped data has no carrier for them (D-NY18; [straegis-titan-beam-heart.md](../../reverse-engineering/findings/straegis-titan-beam-heart.md)); the server cannot attach a particle to a socket | D-NM8 (= D-NY18; owner 2026-11-29) | [NM-K04](work-packets-k1.md#nm-k04-titan-heart-and-base-effects-patch-d-nm8) | approved Evidence: systems ORIGINAL CLIENT VERIFIED / Original asset verified (count 0 of BodyParticles); placement STRONGLY INFERRED; sockets UNRESOLVED. TEST ONLY / NOT TESTED LIVE |
| CP-04 | Target frame loses portrait, Health and Focus when the portrait call raises. NF-02 UAT section 6. | `SGWGame/Content/UI/Core/UnitFrames/UnitFrames.lua`: `pcall` wrapper on `updateImage` (plus `updateName`, `onStatUpdated`, `onUnitEffectsUpdate`), fallback image `CircleHighlight_64` | The raise is inside client Lua; a server send changes only which input arrives ([re/target-frame-portrait.md](re/target-frame-portrait.md), [re/target-frame-causes.md](re/target-frame-causes.md) F-L1). K06 is expected to change nothing visible if the raise is ruled out: STRONGLY INFERRED | D-NM11 (owner 2026-11-29); D-NM29 for fixes beyond it (answered YES 2026-11-30) | [NM-K06](work-packets-k1.md#nm-k06-target-frame-pcall-lua-patch-d-nm11) | approved Evidence: stock script ORIGINAL CLIENT VERIFIED / Original behavior verified (static); that a raise is the cause STRONGLY INFERRED. TEST ONLY / NOT TESTED LIVE |
| CP-05 | AMBRat 74 and Rhinolion 75 die without the `sDeath1` clip showing. NF-09 UAT section 10. | `MOB_AMBRat.upk` AnimTree export #7 and `MOB_Rhinolion.upk` export #11 (0-based): append name `PlaybackChooser` (client name flags), set `NodeName = PlaybackChooser` | The death graph is fixed and its event 2140 cannot rename a tree node ([re/death-presentation.md § 5](re/death-presentation.md#5-the-client-patch-for-74-and-75)) | D-NM10 (creature node patches; owner 2026-11-29) | An NM-K09 cut (not yet cut; the architect cuts it with the NM-K07 shape). Not NM-K05: oneshot-route lists no body for K05 | approved only if D-NM10 covers a NodeName edit (architect confirms at the K09 cut; otherwise BlockedDecision under OD-5); K09 cut pending Evidence: tree and name tables ORIGINAL CLIENT VERIFIED / Original asset verified; cause STRONGLY INFERRED / Strongly inferred. TEST ONLY / NOT TESTED LIVE |

CP-05 reading note: D-NM10 is written for `CachedNodeNames` creature patches. Setting `NodeName` on an existing node is the same kind of edit on the same bodies, but the architect confirms that reading when cutting the K09 packet; if D-NM10 does not cover it, the row becomes `BlockedDecision` under OD-5. STRONGLY INFERRED (scope reading); Not tested live.

## 2 Rows that need a decision

| Id | Fixes | Client asset or code changed | Why no server-only route | Decision | K packet | Status |
|---|---|---|---|---|---|---|
| CP-06 | Ancient Drone 81: no attack or hit animation (abilities 1216, `RAttack1`, `Hit`, `Hit2`). NF-07, NF-09 UAT section 9, 10. | `MOB_AncientDrone.upk`: new `SGWAnim_SequenceListPlayer` export under `MOB_AncientDrone_AnimTree` (0-based export 33) naming `mAttack1`, `RAttack1`, `Hit`, `Hit2` ([registry/bindings-mechanical.md § 3 row 1](registry/bindings-mechanical.md#3-client-patch-edits)) | Body 81 has no sequence-list player, so no row reaches a node | D-NM27 (patcher operations; open, architect): a new export needs `object_clone.rs` or a recorded limitation. Scope itself is D-NM10 | [NM-K08](work-packets-k2.md#nm-k08-ancient-drone-81-animation-activation-d-nm10) | BlockedDecision (D-NM27). Evidence: asset absence ORIGINAL CLIENT VERIFIED; wanted names RECONSTRUCTED; attack timing UNRESOLVED (per-field letters in [registry/bindings-mechanical.md](registry/bindings-mechanical.md) rows 81). TEST ONLY / NOT TESTED LIVE |
| CP-07 | Ancient Drone 81: no death animation UAT section 10. | Same node as CP-06; the clips exist as `Death1` 2.467 s and `Death2` 3.433 s, but the graph asks for `sDeath1` and `sDeath2`, and there is no `Playback` or `PlaybackChooser` node ([re/death-presentation.md § 6](re/death-presentation.md#6-ancient-drone-81)) | Renaming clips or wiring a tree is not a server row | D-NM27, as CP-06 | NM-K08 (carries the body-81 edits) | BlockedDecision (D-NM27). The Drone's assets are present, so this is not "asset absent" Evidence: clip tables ORIGINAL CLIENT VERIFIED / Original asset verified; screen result UNRESOLVED. Not tested |
| CP-08 | Twilla Tree upper half keeps living after death. NF-19 UAT section 9.13. | O11e candidate list: a death branch on `KIS-abilities_human.upk` (shared by every body) plus TopPlayback activation in `MOB_TwillaTree.upk` (row O11) ([re/twilla-top-tree.md](re/twilla-top-tree.md), [re/twilla-upper-half.md](re/twilla-upper-half.md), [re/twilla-slot-links.md](re/twilla-slot-links.md)) | The play ops reach TopPlayback only when Target is the top component; no row can add a death branch. Gate verdict (d) UNRESOLVED | OD-5 (a client patch outside the approved set), because the edit leaves `MOB_TwillaTree.upk`; D-NM27 for the new clone and struct-array operations | [NM-K07](work-packets-k2.md#nm-k07-twilla-tree-topplayback-and-multipart-lifecycle-d-nm10) | BlockedDecision (OD-5). The runtime BodySet of a Twilla pawn is STRONGLY INFERRED only Evidence: verdict (d) UNRESOLVED; links 1 and 3 of O11e ORIGINAL CLIENT VERIFIED / Original asset verified; Not tested live |
| CP-09 | Morrigan 1404 (Debug Area): no female ribbon melee animation. NF-07 UAT section 9, 10. | `GF_Animation` has no `RibbonDevice` melee sequence ([registry/bindings-humanoid.md](registry/bindings-humanoid.md) row 1404). A borrowed sequence from another body is not allowed (D-NY2) | No sequence exists to point a row at | OD-5 | An NM-K09 cut, if approved | BlockedDecision (OD-5). Evidence: missing sequence ORIGINAL CLIENT VERIFIED; the fix route STRONGLY INFERRED; the rest UNRESOLVED (per-field letters in [registry/bindings-humanoid.md](registry/bindings-humanoid.md) row 1404). Not tested |
| CP-10 | Beacon beam and red circles never end when the Beacon dies, on Release, or on AoI leave. NF-03 UAT section 7. | A stop node in the death graph or a Beacon-owned attach for the `pfx1` emitter ([re/beacon-circles.md § 5](re/beacon-circles.md), [re/beacon-emitter-end.md § 7](re/beacon-emitter-end.md)) | Server-only options exist and NM-A12 weighs them (a finite `pfx1LifeSpan` on seq 2834, or stop sending it); neither is an authored "end on Beacon death". The client has no event that ends the emitter except level teardown: STRONGLY INFERRED | OD-5; D-NM27 stays open | An NM-K09 cut, if approved and if the server-only options fail | BlockedDecision (OD-5). Do not cut before NM-A12's server fix is judged in a lab row. Not tested live Evidence: authored absence of an end ORIGINAL CLIENT VERIFIED / Original asset verified; client behaviour STRONGLY INFERRED. Not tested live |
| CP-11 | Jaffa staff NPC shows no tracer bolt, and the hit key may rewrite to a non-`Standard` ammo key. NF-07, NF-11 UAT section 9, 10. | Conditional. Four live checks, each decides whether a patch is needed at all ([re/staff-projectile.md § 5](re/staff-projectile.md#5-nm-c12-client-requirements-live-proof-needed-before-d1)) | See R1-R4 below | OD-5 for any patch that results | None until a proof says a patch is needed | BlockedDecision (OD-5), conditional. Not tested |

NM-D10's `pfxDart` row (D0 in [re/staff-projectile.md § 4](re/staff-projectile.md)) is the server half of CP-11 R1 and needs no client patch. It is RECONSTRUCTED, and the lab check below decides whether a client change is needed after it.

| CP-11 check | Requirement | How | Status |
|---|---|---|---|
| R1 | Prove whether SetObject #1713 clears the tracer when `pfxDart` is unset, and whether sending `pfxDart` (NM-D10's row) makes the bolt appear | Read the `SeqAct_SetObject` native in Ghidra, or a lab run with and without the `pfxDart` row; a non-freezing x64dbg break on the SpawnEmitter native is the fallback | Not tested; lab use needs the user's yes |
| R2 | Read what `FUN_00dca660` returns for an NPC pawn whose property 3 is never sent, and the key `Sing_Target` builds from it | Lab probe or trace at `FUN_00dca660` | Not tested; STRONGLY INFERRED (H1) |
| R3 | Confirm the staff mesh resolves the `Muzzle` bone for #2032 and #2033 | Lab screenshot of the muzzle flash at close range | Not tested |
| R4 | Find whether the client reads ability XML `Velocity` or effect `Use_Ability_Velocity` at all | Ghidra search for the attribute strings | Not done |

## 3 Known limitations (no patch proposed)

| Id | What | Evidence | Status |
|---|---|---|---|
| CP-L1 | Sound M7: Battle Walker 70 and Ancient Drone 81 have no attack, hit or death sound. `MOB_BattleWalker`, `MOB_AncientDrone` and `KD_MOBs` name no FMOD path, and the ini has only two mob projects | [re/sound-inventory.md](re/sound-inventory.md) M7. ORIGINAL CLIENT VERIFIED (absence) | Known limitation. The asset is absent in the client; no patch is proposed, because a patch would have to invent a sound (D-NY2) |
| CP-L2 | Sound M8: Straegis 77, 78 and 79 have no body attack or death sound; no Straegis mob FEV exists. The beam family `abil_strae` is present but not activated | [re/sound-inventory.md](re/sound-inventory.md) M8 and § 3 item 2 | Known limitation for body sounds; the beam family is a seed matter, not a client one Evidence: ORIGINAL CLIENT VERIFIED (absence of a mob FMOD path) / Known limitation |

## 4 Pending rows (packet not merged)

The packet owns its row. This register lists it, and does not copy it, so there is one source of truth.

| Id | Packet | What it may add | Status |
|---|---|---|---|
| CP-P1 | NM-A11 (player melee fix, reserved) | A client-patch requirement only if NM-A03 proves the server accepts melee and the gap is client-side ([work-packets-a2.md § NM-A11](work-packets-a2.md#nm-a11-player-melee-fix-reserved)) | pending NM-A11 |
| CP-P2 | NM-A12 (persistent-effect cleanup, reserved) | None known; CP-10 is the client side of its Beacon work | pending NM-A12 |
| CP-P3 | NM-A12a | A pending row exists on branch `npc-combat-master/a5-integration`, not on main | pending NM-A12a (not copied) |
| CP-P4 | NM-A13 (target-frame server fix, closed at gate by the wave-R1 ruling) | Nothing pending: the client side is CP-04 (NM-K06); a cause fix beyond D-NM11 is an NM-A20 cut under D-NM29 ([README.md](README.md) NM-A13 row) | closed; no pending row |
| CP-P5 | NM-D15 (Ashrak fixes, reserved) | Ashrak 211: hit T-pose (D15-F4, only if the sequence or hook is absent), hand device (D15-F6), cast animation (D15-F7), and an `sHitS` AnimSet on `RibbonDevice` ([re/ashrak.md](re/ashrak.md), [re/ashrak-weapon.md](re/ashrak-weapon.md)). Sound M3 (blade sounds present but not activated, a client ini patch) is a separate candidate | pending NM-D15; any resulting patch is OD-5 |
| CP-P6 | NM-D17 (Ancient Drone 81, gated) | Depends on CP-06 and CP-07 (NM-K08) when no server route exists | pending NM-D17 |

## 5 Open items

1. CP-06, CP-07: D-NM27 (new export or a recorded limitation) is the single decision that unblocks the body-81 patch.
2. CP-08, CP-09, CP-10, CP-11: each is an OD-5 request; the K09 cuts wait on it ([owner-decisions.md § OD-5](owner-decisions.md#od-5-a-client-patch-outside-the-approved-set-nm-k09-cuts)).
3. CP-05: the architect cuts the K09 packet and confirms the D-NM10 scope reading.
4. Ability ids 3500-3503 and 3510 show `<Unknown Ability>` on the client (D-NX4): [registry/ability-evidence.md](registry/ability-evidence.md) marks it as needing a client patch decision. No row here yet; the coordinator adds one if the owner asks.
5. NF-18 and D-NM9 (Horden) are decided NO (README.md decision D-NM9): no reconstruction and no patch row.
6. Every client-side claim in this file is Not tested live. NM-V03 and NM-V04 are where a row becomes verified.
