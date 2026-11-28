---
name: organic-creature-assets-nr05
description: AMBRat, Carnosaur, Rhinolion client assets (NR-05, 2026-11-28) - AMBRat has no attack anim and only a Death KD hook; Carnosaur has 3 stances, melee Attack1 and ranged RAttack1 with VFX-Carnosaur; Rhinolion one Attack1, no sHit; no cooked ability names any of them
metadata:
  type: project
---

Full finding: `docs/reverse-engineering/findings/organic-creature-assets.md`.

- `MOB_AMBRat.upk`: `Idle1`, `Idle2`, `RunF`, `sDeath1`, `sDeath1Pose` only. **No attack, no hit sequence**, and `KismetData` is the single `KD_MOBs.MOB-Death` hook. Any ability given to the rat plays no attack animation and a hit on it no hit reaction. Its AnimSet preview mesh is BattleWalker's (an authoring leftover).
- `MOB_Carnosaur.upk`: three AnimSets bound to stances `Combat` 2 (relaxed), 1 (combat), 0 (generic, only `sPtoA`). `Attack1` (1.667 s, RateScale 0.9) is melee; `RAttack1` (2.0 s) is ranged, given `VFX-Carnosaur.upk` `VFX-Rattack1` and `VFX-RattackTracer`. No seeded ability is ranged.
- `MOB_Rhinolion.upk`: one AnimSet, `Idle1`-`Idle4`, `WalkF`, `RunF`, `Attack1` (2.0 s), death; six KD_MOBs hooks but **no `sHit`**.
- All three: `BodyParticles`, `BodySounds` and `BodySockets` empty, `MeleeDistance` 0, no AnimNotify, no FEV bank. Cooked paks name them only in text (`TextStrings _26846` Carnosaur; dialog 580 "trampled by Rhinolions").
- The `s` prefix is not a reliable on-demand marker: these attacks have no prefix, the Carnosaur's walk and run loops do. `Priority` (12 attack, 10 hit, 100 death, 8 move, 2 idle) is the consistent field.

**Why:** npc-combat-v2 NR-10/NR-14/NR-22/NR-23 pick creature abilities (sets 380-382) from this; every pairing is RECONSTRUCTED.

**How to apply:**
- Campaign briefs may forbid bare ORIGINAL CLIENT VERIFIED without in-game visual confirmation; use "ORIGINAL CLIENT VERIFIED (export tables)" for package-table facts, as the npc-combat-v2 README R5 does.
- Cooked paks live in `SGWGame\SourceCache.en-us\`, not under `CookedPC\`.
- Same decoder recipe as [[scavdog-combat-assets-nc05]]; `GLB_Components.upk` imports 20 creature/race BodySets (AMBRat and Rhinolion yes, Carnosaur no).
