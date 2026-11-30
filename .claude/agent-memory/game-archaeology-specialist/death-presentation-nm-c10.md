---
name: death-presentation-nm-c10
description: NM-C10 — creature death invisible on 74/75 because the top AnimNodeBlendList lacks NodeName PlaybackChooser; 81 lacks Playback and sDeath names
metadata:
  type: project
---

The death one-shot plays on `Playback` (it searches the tree), but it shows only if the mask entry `PlaybackChooser` (`bSearchAnimTree` True, `BeginTarget` 1) flips the top `AnimNodeBlendList` to child 2.

Cooked tree reads, 1-based exports:
- Carnosaur #18, Lenny #34 and BattleWalker #22 name the blend list `PlaybackChooser`. All PASS.
- AMBRat #7 and Rhinolion #11 have the same blend list, unnamed. Both FAIL.
- The name `PlaybackChooser` is not in either package's name table.

The fix is a client patch: append the name with client flags, then set the NodeName. The server is identical for all bodies (set 1025, sequence 2140).

Ancient Drone 81: the root is an unnamed `SGWAnim_MaskChooser`, with no `Playback`, and the clips are `Death1`/`Death2`. That is NM-K08.

**Why:** cooked-read correlation, STRONGLY INFERRED; the mask-to-blend-list call (`FUN_00dce820`, vfunc +0x17c) was not traced live.

**How to apply:**
- Effect_Source attack ops #1389-#1392 mask `PlaybackChooser` with search False. The D-NY9 BodySet patch should therefore cache `(PlaybackChooser, Playback)`, not `Playback` alone.
- Gotchas: `upk_parser` does not parse the `BodyComponent` header for `KismetData`. Op `AnimationName` values are var-bound, so the clip per op needs the `SeqVar_Name` link.
- Doc: `docs/analysis/npc-combat-master/re/death-presentation.md`. See [[creature-animation-path-nx07]] and [[name-flags-none-property-list]].
