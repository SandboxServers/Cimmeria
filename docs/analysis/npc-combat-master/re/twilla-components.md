# Twilla Tree Playback and TopPlayback components (NM-D40)

Status: research only. Not tested in the game. No seed, code or client file changed.

Decision [D-NM35](../addendum-5-disposition.md) keeps the Twilla Tree rooted with a
provisional attack in every direction. That attack is built from the original clips
and sockets, with the lower `Playback` and upper `TopPlayback` components animating
on their own. This packet reads the Twilla pawn archetype offline to name both
components and the clips each one plays. It also searches for any facing limit in
the attack clips and lists what changes for NM-K07's planned edits.

The tree read: a copy of `Packages\Character\MOB_TwillaTree.upk` from the QA client
tree (`Stargate Worlds-QA\Working\SGWGame\CookedPC`), 2,704,312 bytes, SHA-256
`30B5840E…4015EAD`, Epic version 486. The parse used a scratch script on
`tools/upk_parser.py`. No client bytes are copied into the repo; only names, counts
and numbers read from them appear below.

## Evidence classes used

| Class (C2) | What it covers here |
|---|---|
| ORIGINAL CLIENT VERIFIED | Export classes, property values, clip names and lengths, per-track key counts read from the package copy. Also facts cited from NM-D21, NM-D22 and NM-D23, which read the same tree. |
| CURRENT CIMMERIA IMPLEMENTATION | Seeds under `db/resources/` (event sets and sequences) and `crates/entity/src/cell_entity/rooted_body.rs` (NM-D29). Under C18 the seeds are a later reconstruction. |
| STRONGLY INFERRED | Readings that follow from verified facts but were not observed running. NM-C01 stays STRONGLY INFERRED. |
| RECONSTRUCTED | The D-NM35 attack in every direction. |
| UNRESOLVED | Not answered by the searches made. |

No C18 historical source (design intent, developer recollection, concept art) was used.

## Short answer

1. **Two meshes, two trees, two players.** The lower half (`BC_MOB_TwillaTreeBottom`,
   mesh #190, 30 bones) runs AnimTree #40 with `PlaybackChooser` #17 and the
   `Playback` player #188. The upper half (`BC_MOB_TwillaTreeTop`, mesh #191, 95
   bones) hangs on `TopSocket` and runs AnimTree #41 with `TopPlaybackChooser` #19
   and the `TopPlayback` player #189. ORIGINAL CLIENT VERIFIED.
2. **Both AnimSets hold the same eight clips.** These are idle, one melee attack,
   three ranged attacks, hit, death and a one-frame death pose. There is no aggro
   or combat-idle clip. ORIGINAL CLIENT VERIFIED.
3. **No clip turns the tree, and none needs to.** In every clip of both sets the
   root bones (`Origin`, `Root`, `SOCKET` below; `SOCKET` above) hold a single
   rotation key and a single translation key. No clip carries root motion or root
   rotation, no node is set to extract either, and no clip is named for a facing
   sector. ORIGINAL CLIENT VERIFIED (key counts and properties); the "no turn"
   reading is STRONGLY INFERRED.
4. **No facing limit was found** in names, nodes, sockets or properties. Which way
   each tentacle swing travels stays UNRESOLVED (C15: not searched exhaustively).
5. **NM-K07's edit list does not change.** The 360-degree attack needs no client
   edit. The TopPlayback attack route stays the O11e question under OD-5.

## Step 1: the two components (D40-1)

The pawn archetype is the BodySet `BS_MOB_TwillaTree` #44. Its lower body is the
bottom component and its `Weapon` BodySocket carries the top component on
`TopSocket` ([twilla-slot-links.md](twilla-slot-links.md), NM-D23).

| Field | Lower half | Upper half | Class |
|---|---|---|---|
| Body component | #42 `BC_MOB_TwillaTreeBottom` (CompositeMeshes slot `Main`) | #43 `BC_MOB_TwillaTreeTop` (BodySocket slot `Weapon`, socket `TopSocket`, `bShareParentAnimTree 0`) | ORIGINAL CLIENT VERIFIED (NM-D23) |
| Skeletal mesh | #190 `MOB_TwillaTree_Bottom`, 30 bones | #191 `MOB_TwillaTree_Top`, 95 bones, root `SOCKET` | ORIGINAL CLIENT VERIFIED |
| AnimSet | #38 `MOB_TwillaTree_Animset_Bottom`, `bAnimRotationOnly 0` | #39 `MOB_TwillaTree_Animset_Top`, `bAnimRotationOnly 0` | ORIGINAL CLIENT VERIFIED |
| AnimTree | #40 `MOB_TwillaTree_Animtree_Bottom` | #41 `MOB_TwillaTree_Animtree_Top` | ORIGINAL CLIENT VERIFIED |
| Root blend | #17 `AnimNodeBlendList` `PlaybackChooser`, 2 children, `TargetWeight` (1, 0) | #19 `AnimNodeBlendList` `TopPlaybackChooser`, 2 children, `TargetWeight` (1, 0) | ORIGINAL CLIENT VERIFIED |
| Child 1 (default) | #20 `AnimNodeSequence` `sIdle1`, `bPlaying 1`, `bLooping 1` | #21 `AnimNodeSequence` `sIdle1`, `bPlaying 1`, `bLooping 1` | ORIGINAL CLIENT VERIFIED |
| Child 2 (one-shots) | #188 `SGWAnim_SequenceListPlayer` `Playback` | #189 `SGWAnim_SequenceListPlayer` `TopPlayback` | ORIGINAL CLIENT VERIFIED |
| Physics | #48 `MOB_TwillaTree_Bottom_Physics` | #49 `MOB_TwillaTree_Top_Physics` | ORIGINAL CLIENT VERIFIED (NM-D23) |

The two `SGWAnim_SequenceListPlayer` exports hold only `NodeName` and editor layout
fields. They store no clip list, rate, loop flag or root option of their own; the
clip they play is set at run time. ORIGINAL CLIENT VERIFIED (property dump).

`CachedNodeNames` on #44 is `[PlaybackChooser, Playback]`. The BodySocket entry on #43
carries its own list of all four names, and the client caches `TopPlayback` from it
([twilla-upper-half.md](twilla-upper-half.md), NM-D21). The seeded one-shots still name
only `Playback`, and no caller of `TopPlayback` was found
([twilla-top-tree.md](twilla-top-tree.md), NM-D22, verdict (d) UNRESOLVED).

AnimTree #40 previews the bottom mesh #190 with the top mesh #191 attached on
`SocketName TopSocket`. AnimTree #41 previews the top mesh #191. These are editor
preview fields; the run-time attachment comes from the bodyset. ORIGINAL CLIENT
VERIFIED (values); "editor only" STRONGLY INFERRED from the field names.

### Sockets

| Export | Name | Bone | Mesh | Class |
|---|---|---|---|---|
| #192 | `TopSocket` | `SOCKET` | bottom | ORIGINAL CLIENT VERIFIED; offset (0, 0, -208.5), no relative rotation |
| #193 | `Aim` | `Origin` | bottom | ORIGINAL CLIENT VERIFIED (NM-D22) |
| #194 | `Loot` | `Origin` | bottom | ORIGINAL CLIENT VERIFIED (NM-D22) |
| #195 | `Aim` | `SOCKET` | top | ORIGINAL CLIENT VERIFIED; no relative location or rotation |

The bodyset names `Aim` as its AimSocket (NM-D23). Both `Aim` sockets sit on a root
bone that no clip moves (Step 3). They are fixed attach points for projectiles and
effects, not rotators. STRONGLY INFERRED.

### Tentacle layout

The top mesh's reference skeleton places its six tentacle chains (`tent_1` to `tent_6`,
six to eight bones each) on the `SOCKET` root, all at a height of about 83 units. Their
root azimuths are about 10, 67, 133, -153, -74 and -61 degrees. Radii about 14 to 28
units from the `SOCKET` axis, except `tent_6` at about 3 units, whose azimuth is not
meaningful. Heights are relative to `SOCKET`. The five chains with a meaningful azimuth
spread around the axis; none is authored to face a single front. STRONGLY INFERRED.
Bone names and parents are ORIGINAL CLIENT VERIFIED; the positions are STRONGLY
INFERRED, since the bone record layout is the standard UE3 `FMeshBone` read at a
48-byte stride.

The other 50 top bones (`Point01` to `Point74`) are a second set of chains. They
start at the same six roots.

## Step 2: clips per state

Both sets list the same eight clip names with the same lengths and frame counts.
Track counts: 30 in the bottom set, 95 in the top set. All clips use rotation format
Float96NoW with uncompressed translation. ORIGINAL CLIENT VERIFIED.

| State | Clip | Length (s) | Frames | Bottom export | Top export | Who plays it | Class |
|---|---|---|---|---|---|---|---|
| Idle | `sIdle1` | 1.867 | 56 | #22 | #30 | Child 1 of each chooser, looping; always on | ORIGINAL CLIENT VERIFIED |
| Aggro | none | | | | | No aggro or combat-idle clip; the stance has `Combat 0` (NM-D23) | ORIGINAL CLIENT VERIFIED (absence in an 8-clip set) |
| Melee attack | `sMAttack1` | 1.433 | 43 | #23 | #36 | `Playback`: event sequence 3123 (`sAnimOneShot`), set 1613, ability 1433 | clip ORIGINAL CLIENT VERIFIED; binding CURRENT CIMMERIA IMPLEMENTATION |
| Ranged attack | `sRAttack1` | 3.367 | 101 | #27 | #37 | `Playback`: event sequence 3124, set 1614, ability 1216 | clip ORIGINAL CLIENT VERIFIED; binding CURRENT CIMMERIA IMPLEMENTATION |
| Ranged attack | `sRAttack2` | 1.367 | 41 | #28 | #32 | Unbound | ORIGINAL CLIENT VERIFIED; binding UNRESOLVED |
| Ranged attack | `sRAttack3` | 2.8 | 84 | #29 | #33 | Unbound | ORIGINAL CLIENT VERIFIED; binding UNRESOLVED |
| Hit | `sHit` | 2.167 | 65 | #26 | #35 | `MOB-Hit` family Kismet (KismetData on both components) | clip ORIGINAL CLIENT VERIFIED; routing STRONGLY INFERRED (NM-D23) |
| Death | `sDeath1` then `sDeath1Pose` | 1.2 / 0.033 | 36 / 1 | #24 / #25 | #31 / #34 | `MOB-Death` Kismet, bottom one-shot | clip ORIGINAL CLIENT VERIFIED; routing STRONGLY INFERRED (NM-D22) |

No route to `TopPlayback` is known: the seeded one-shots and the death freeze reach the
lower `Playback` and main mesh only. The play ops can reach `TopPlayback` when a Kismet
`Target` is the top component (NM-D22), and whether any shipped Kismet does is
UNRESOLVED (NM-D23 verdict (d)). STRONGLY INFERRED. Freeze-on-death stops only the lower
mesh, so the upper half keeps looping `sIdle1`
([twilla-upper-half.md](twilla-upper-half.md), NM-D21). ORIGINAL CLIENT VERIFIED.

Per clip, the number of animated tracks (more than one key) out of 30 bottom and 95
top is:

| Clip | Bottom | Top |
|---|---|---|
| sIdle1 | 27 | 82 |
| sMAttack1 | 22 | 79 |
| sRAttack1 | 26 | 82 |
| sRAttack2 | 22 | 81 |
| sRAttack3 | 27 | 88 |
| sHit | 27 | 81 |
| sDeath1 | 27 | 84 |
| sDeath1Pose | 0 | 0 |

ORIGINAL CLIENT VERIFIED (key counts from `CompressedTrackOffsets`). The top attack
clips animate all six tentacle chains. `sRAttack3` is the only clip with translation
keys on the top tentacle roots.

## Step 3: the trunk never turns, and no clip needs it to

- **No root rotation or motion in any clip.** In all 16 sequences:
  - Bottom `Origin`, `Root` and `SOCKET` each have exactly one rotation key and one
    translation key.
  - Top `SOCKET` has one of each.
  - ORIGINAL CLIENT VERIFIED.
- **No node extracts root motion.** Neither `AnimNodeSequence` sets a root bone or
  root rotation option, so both are at their defaults (no extraction). The
  `SGWAnim_SequenceListPlayer` exports carry no such field. ORIGINAL CLIENT VERIFIED
  (property dump; absent means default).
- **No turn clip.** None of the eight names is a turn, rotate or step clip.
  ORIGINAL CLIENT VERIFIED.
- **Reading.**
  - Nothing in the archetype turns the trunk, and no clip is authored to rely on a
    turned trunk.
  - An attack clip plays the same whichever side the target stands on, because
    nothing turns the trunk; whether its swing favours a side is UNRESOLVED (Step 4).
  - D-NM35's rooted trunk therefore needs no clip the client lacks.
  - STRONGLY INFERRED.
- **Server side.** NM-D29's `rooted_body.rs` keeps the trunk still and attacks in
  every direction. CURRENT CIMMERIA IMPLEMENTATION, RECONSTRUCTED.

## Step 4: directional-limit search (D40-2)

| Kind of limit | Looked for | Result | C15 |
|---|---|---|---|
| Named sector clips | All 16 `SequenceName` values; names such as `Left`, `Right`, `Back`, `Fwd`, `Turn`, `Aim`, `Rot` | 8 names per set, none directional | confirmed absent in this package |
| Aim offsets | Class census for `AnimNodeAimOffset`, `AnimNodeBlendDirectional`, `AnimNodeBlendBySpeed` or any SkelControl | 4 `AnimNodeBlendList`, 2 `AnimNodeSequence`, 2 `SGWAnim_SequenceListPlayer`; no aim, direction or SkelControl class | confirmed absent in this package |
| Yaw limit | Properties of #17, #19, #20, #21, #40, #41, #188, #189, #192, #195, #38, #39 and all 16 sequences | No yaw, angle, arc or limit field; sockets carry no rotation | confirmed absent in this package |
| Root rotation | Root-bone key counts and root options | One key on every root track; no root option set | confirmed absent in this package |
| AnimNotifies | Sequence properties | No `Notifies` property on any of the 16 sequences | confirmed absent in this package |
| Swing direction | Tentacle chain rotation keys, decoded as Float96NoW | Decoded excursions came back near 180 degrees for every chain in every clip, idle included. That is not plausible, so the decode is not trusted. | not searched exhaustively |
| Server facing limit | Ability set 384 `positions`, legacy `lookAt` | See [twilla-combat.md](twilla-combat.md) Step 3: `positions` NULL; the legacy mask is FAN-GUESS | not found by the searches performed |

No facing limit is authored in the archetype. Whether a single attack clip
visibly favours one side of the tree stays UNRESOLVED. Answering it needs a
validated decode of the tentacle tracks, presentation only. That decode would not
change D-NM35, which already accepts any target bearing.

## Step 5: K07 delta list (D40-3)

NM-K07's planned edits come from NM-D12 and O11 in
[twilla-upper-half.md](twilla-upper-half.md): the upper half stops with the body and
on death.

| D40 finding | K07 edit-list delta |
|---|---|
| Two players: `Playback` #188 and `TopPlayback` #189, each child 2 of its chooser | None. Same exports K07 already names. |
| Eight shared clip names, the same in both sets | None. A top one-shot may name the same clip as the bottom. |
| No aggro clip | None. No aggro edit is possible or needed. |
| Root bones never animate; no root options | None. No root or rotation edit is needed for a rooted tree. |
| No aim offset, sector clip or yaw limit | None. The 360-degree attack needs no client edit. |
| `Aim` sockets fixed on root bones | None. |
| `TopPlayback` has no caller found; the play ops can reach it when `Target` is the top component (NM-D22 verdict (d) UNRESOLVED) | None new. The attack and death route stays the O11e-1..5 candidate list under OD-5. |
| AnimTree preview fields (bottom tree previews both meshes on `TopSocket`) | None. They are editor fields; K07 has no reason to edit them. |

Net delta: **no change** to NM-K07's planned edits. CURRENT CIMMERIA IMPLEMENTATION
(the K07 spec), checked against the findings above.

## Search log (C15)

| Search | Tree read | Terms | Tool | Status |
|---|---|---|---|---|
| Export census | QA `MOB_TwillaTree.upk` copy | all 199 exports | `upk_parser.py` scratch script | confirmed |
| Node, tree, socket and AnimSet properties | Same | #17, #19, #20, #21, #38-#41, #188, #189, #192, #195 | Same | confirmed |
| Sequence properties and key counts | Same | 16 sequences | Same | confirmed |
| Reference skeleton | Same, mesh #191 | `tent_*_1`, `Point0*`, `SOCKET` | Same | confirmed (layout STRONGLY INFERRED) |
| Tentacle swing direction | Same | rotation keys of six chains | Same, Float96NoW decode | not searched exhaustively (decode unvalidated) |
| Prior docs | `docs/analysis/npc-combat-master/` | NM-D21, NM-D22, NM-D23, NM-D30 | Read | confirmed |

The Ghidra MCP and headless Ghidra were not needed: every question was a package
question, answered by the package parse and the earlier binary work in NM-D21 and
NM-D22. x64dbg was not used.

## Open questions

- Which way the tentacle chains swing in `sMAttack1` and `sRAttack1..3`. Needs a
  validated rotation decode (presentation only, no effect on D-NM35).
- Whether the unbound `sRAttack2` and `sRAttack3` belonged to original Twilla
  abilities. No original ability data is held.
- How `TopPlayback` would be driven (O11e under OD-5); see
  [twilla-top-tree.md](twilla-top-tree.md).

## Sources

- [twilla-combat.md](twilla-combat.md) (NM-D30), [twilla-upper-half.md](twilla-upper-half.md) (NM-D21)
- [twilla-top-tree.md](twilla-top-tree.md) (NM-D22), [twilla-slot-links.md](twilla-slot-links.md) (NM-D23)
- [addendum-5-disposition.md](../addendum-5-disposition.md) (D-NM35), [work-packets-k2.md](../work-packets-k2.md) (NM-K07)
- `tools/upk_parser.py`; `crates/entity/src/cell_entity/rooted_body.rs` (NM-D29)
