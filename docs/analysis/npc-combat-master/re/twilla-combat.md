# How the Twilla Tree attacks without turning (NM-D30)

Status: research only. TEST ONLY / NOT TESTED LIVE. No seed or code changed.

The question comes from § 14 of her brief. The Twilla Tree is rooted. Can the
upper part or the vines aim or swing at a target, or does the tree only hit what
is in front of it? The answer feeds owner decision D-NM35. NM-D29 shipped
"attacks in every direction" as RECONSTRUCTED (`crates/entity/src/cell_entity/rooted_body.rs`).

Inputs: [twilla-upper-half.md](twilla-upper-half.md) (NM-D21),
[twilla-top-tree.md](twilla-top-tree.md) (NM-D22),
[twilla-slot-links.md](twilla-slot-links.md) (NM-D23),
[turning-creatures.md](../registry/turning-creatures.md) (NM-T03b),
[bindings-organic.md](../registry/bindings-organic.md) (NM-C03) and
[twilla-two-part-presentation.md](../../../reverse-engineering/findings/twilla-two-part-presentation.md) (NY-54f).
No new Ghidra or package parse was run for this packet. Every client fact below
is cited from those docs, which name the tree and tool they read.

## Evidence classes used

| Class (C2) | What it covers here |
|---|---|
| ORIGINAL CLIENT VERIFIED | Package class census, AnimTree node names, clip names, socket table, body component fields, client functions. Read from the QA client tree by the cited packets. |
| EARLIEST LEGACY DATA | The deprecated Python server under `deprecated/python/` (the ability `positions` check, the mob AI loop). |
| CURRENT CIMMERIA IMPLEMENTATION | Seeds under `db/resources/` and the Rust code under `crates/`. Per C18 the seeds are a later reconstruction, not original server data. |
| STRONGLY INFERRED | Readings that follow from verified facts but were not observed. |
| RECONSTRUCTED | Choices Cimmeria makes where the original is not known. |
| UNRESOLVED | Not answered by the searches made. |

C18 historical sources (design intent, developer recollection, concept art)
were not used. No claim here rests on one.

## Short answer

1. **No node aims part of the tree.** Neither AnimTree has a SkelControl, aim
   offset or look-at node. The two `Aim` sockets are fixed attach points, not
   rotators. ORIGINAL CLIENT VERIFIED; Original asset verified.
2. **The clips carry no direction.** There is one melee clip (`sMAttack1`) and
   three ranged clips (`sRAttack1..3`), with no left, right or back variants.
   Which way each swing travels was not measured. Clip names: ORIGINAL CLIENT
   VERIFIED. Swing direction: UNRESOLVED.
3. **No original arc is known.** The two seeded abilities (1433 and 1216) have
   `positions` NULL. The earlier emulator's Python reads NULL as "all positions"
   (mask 31) and turned every mob to face its target before each attack; that is
   emulator behaviour (FAN-GUESS, see the Step 3 caveat), not original server
   data. No source restricts the tree to a front arc. EARLIEST LEGACY DATA and
   CURRENT CIMMERIA IMPLEMENTATION.
4. **The vines are not separate actors.** "Twilla Vines" is the display name
   (text 26844) of the whole creature. Template 1561 is the debug-lineup clone
   of template 80 with the same body. No vine actor, particle or sound was found
   in the package or the body components (ORIGINAL CLIENT VERIFIED for the body
   and package census; CURRENT CIMMERIA IMPLEMENTATION for the templates). That
   the vines are the top mesh's tentacle bones on `TopSocket` is STRONGLY
   INFERRED (bone names only).
5. **Recommendation for D-NM35: keep "attacks in every direction".** Class of
   the recommendation: RECONSTRUCTED, resting on STRONGLY INFERRED and
   EARLIEST LEGACY DATA rows. See [Step 5](#step-5-recommendation-for-d-nm35).

## Step 1: does any node rotate part of the tree toward a target

| Claim | Class | Status | Source |
|---|---|---|---|
| `MOB_TwillaTree.upk` holds 16 AnimSequence, 4 AnimNodeBlendList, 2 AnimNodeSequence, 2 AnimTree, 2 AnimSet and 4 SkeletalMeshSocket exports, and no `SkelControl*`, `AnimNodeAimOffset` or look-at class. | ORIGINAL CLIENT VERIFIED | Original asset verified | [twilla-upper-half.md, step 2](twilla-upper-half.md#step-2-upper-half-clips-and-the-node-that-plays-each); [turning-creatures.md § 1a](../registry/turning-creatures.md#1a-search-log-c15) S1 |
| No name in the package contains `RotationRate`, `AimOffset`, `SkelControlLookAt`, Turn, Strafe, Yaw, Look or Direction. | ORIGINAL CLIENT VERIFIED | Original asset verified | [turning-creatures.md § 1a](../registry/turning-creatures.md#1a-search-log-c15) S2, S3 |
| The two trees are blend lists over sequences only: `PlaybackChooser` #17 over `Playback` #188 (bottom) and `TopPlaybackChooser` #19 over `TopPlayback` #189 (top). Nothing in them reads a target. | ORIGINAL CLIENT VERIFIED | Original asset verified | [twilla-upper-half.md, step 1](twilla-upper-half.md#step-1-topplayback-its-parent-what-activates-it-cachednodenames) |
| Sockets: `TopSocket` #192 on bone `SOCKET`, offset (0, 0, -208.5); `Aim` #193 and `Loot` #194 on `Origin` (bottom); `Aim` #195 on `SOCKET` (top). A socket is a fixed offset on a bone; it does not turn. | ORIGINAL CLIENT VERIFIED | Original asset verified | [twilla-top-tree.md, Q2](twilla-top-tree.md#q2-bone-tables-step-1) |
| The `Aim` sockets are where a ranged effect starts, not an aiming control. | STRONGLY INFERRED | Strongly inferred | Socket name; [turning-creatures.md § 1a](../registry/turning-creatures.md#1a-search-log-c15) S5 |
| The top mesh has no entity and no bone controller. It faces wherever the pawn faces, plus the bottom pose at `SOCKET`. | STRONGLY INFERRED | Strongly inferred | [twilla-upper-half.md, step 3](twilla-upper-half.md#step-3-what-drives-upper-half-facing-and-whether-death-stops-it) |

**Answer.** No node of either tree rotates any part of the tree toward a target,
and the package holds no property that could drive one (ORIGINAL CLIENT
VERIFIED, package census). That facing comes only from the pawn's yaw is
STRONGLY INFERRED (row above); native or script-side facing of an attached
mesh was not searched exhaustively (turning-creatures.md S4).
C15: **confirmed missing from the inspected sources** (tree: QA client
`CookedPC`, package `MOB_TwillaTree.upk`; terms: the class and name lists above;
tool: the package parsers named in NM-D21 and NM-T03b).

## Step 2: which clips attack in which direction

Both AnimSets (bottom #38, top #39) hold the same eight clip names
([twilla-upper-half.md, step 2](twilla-upper-half.md#step-2-upper-half-clips-and-the-node-that-plays-each)):

| Clip | Length (s) | Reading from the name | Bound today |
|---|---|---|---|
| `sMAttack1` | 1.433 | Melee attack | Yes: set 1613, sequence 3123 (ability 1433) |
| `sRAttack1` | 3.367 | Ranged attack 1 | Yes: set 1614, sequence 3124 (ability 1216) |
| `sRAttack2` | 1.367 | Ranged attack 2 | No |
| `sRAttack3` | 2.8 | Ranged attack 3 | No |
| `sIdle1`, `sHit`, `sDeath1`, `sDeath1Pose` | 1.867, 2.167, 1.2, 0.033 | Idle, flinch, death | Hit and death through the `KismetData` entries |

Bindings: [bindings-organic.md § 2.7](../registry/bindings-organic.md#27-template-80-twilla-tree-mob_twillatree-two-halves-ny-54f).

| Claim | Class | Status |
|---|---|---|
| The clip names are as listed, identical in both AnimSets. | ORIGINAL CLIENT VERIFIED | Original asset verified |
| No clip carries a direction suffix (Left, Right, Back, Front, 90, 180, 360, Spin, Sweep). | ORIGINAL CLIENT VERIFIED | Original asset verified |
| The `M` and `R` prefixes mean melee and ranged, as in the other MOB packages. | STRONGLY INFERRED | Strongly inferred |
| Whether `sMAttack1` swings to the front only or sweeps round, and whether `sRAttack*` lob forward or upward. | UNRESOLVED | Unresolved |
| With 94 tentacle and trunk bones on the top mesh, the attacks are probably whips of the vines. | STRONGLY INFERRED | Strongly inferred (bone names only; [twilla-top-tree.md, Q2](twilla-top-tree.md#q2-bone-tables-step-1)) |

C15 for the swing direction: **not searched exhaustively**. The bone tracks of
the four attack sequences were not decoded (tree: QA client `CookedPC`; terms:
none run; tool: none). Decoding them would tell which way the tentacle chains
move, but it would still not set a game rule: the client plays the clip
wherever the pawn faces, and hit resolution is the server's.

## Step 3: the attack arc the original allowed

| Claim | Class | Status | Source |
|---|---|---|---|
| Template 80 uses ability set 384: abilities 1433 'Mob Strike' (melee, cooldown 2, ranges 0/0) and 1216 'Drone Ranged AA' (ranged, cooldown 1.5, ranges 0/0, target type 2). Both have `positions` NULL. | CURRENT CIMMERIA IMPLEMENTATION | Current Cimmeria runtime observed (seed read; not run) | `db/resources/Abilities/Seed/abilities.sql` lines 1947 and 2047; `db/resources/Entities/Seed/entity_templates.sql:176` |
| Template 80's ability set is itself RECONSTRUCTED (NR-25, D-NR10). The older Giza data gave template 80 no ability set at all. | CURRENT CIMMERIA IMPLEMENTATION | Reconstructed | `entity_templates.sql:175` comment; `deprecated/db-monolithic-sql/db-deprecated/resources.sql` |
| The legacy server parses `positions` into a bit mask and uses 31 (front, flank, rear, above, below) when the column is NULL. | EARLIEST LEGACY DATA | Strongly inferred (code read, not run) | `deprecated/python/common/defs/Ability.py` lines 59-63 |
| Before launch it computes `facingType(target)` on the **user**: the target's bearing against the user's own yaw. Front is within 45 degrees of the user's heading, rear within 45 degrees of its back, flank between. A bit missing from the mask refuses the launch with a PositionCheck feedback code. | EARLIEST LEGACY DATA | Strongly inferred | `deprecated/python/cell/AbilityManager.py` lines 493-498 and 566-570; `cell/SGWSpawnableEntity.py` lines 304-352; `common/Constants.py` lines 92-100 |
| The legacy mob AI calls `self.lookAt(entity.position)` before choosing and launching each attack, so a legacy mob always faced its target when it attacked, whatever its body. | EARLIEST LEGACY DATA | Strongly inferred | `deprecated/python/cell/SGWMob.py` lines 272-284 |
| Seeded abilities with a narrower mask exist (12 rows `{CAS_POSITION_FRONT}`, one REAR/ABOVE), but none is in set 384. | CURRENT CIMMERIA IMPLEMENTATION | Current Cimmeria runtime observed (seed read) | [directional-cover.md, Q2](directional-cover.md#q2-cover-in-hit-resolution) |
| No client-side range or facing refusal is known for a targeted ability (not searched exhaustively for melee). | ORIGINAL CLIENT VERIFIED (absence within the paths read) | Original behavior verified | [player-melee-path.md, step 3b](player-melee-path.md) |

Caveat: the legacy Python mirrors the original `.def` names, but its values and
AI behaviour (the default mask 31, the 45-degree cones, `lookAt` before an
attack) are the emulator authors' own; [combat-formulas-status.md](../../../reverse-engineering/findings/combat-formulas-status.md)
classes them FAN-GUESS. These rows show what the earlier emulator did, not what
the original server did.

**Answer.** No original evidence gives the Twilla an attack arc. Its abilities
have no `positions` restriction, and the legacy code treats that as every
direction. The earlier emulator's AI turned the pawn to face its target before each
strike. Whether the original did is UNRESOLVED; the rooted tree has no turn
animation for that
([turning-creatures.md § 2.7](../registry/turning-creatures.md#27-template-80-lineup-1561-twilla-tree-rooted)),
so such a turn could only have been an instant yaw snap (STRONGLY
INFERRED). C15 for an original arc
value: **not found by the searches performed** (trees: `db/resources/`,
`deprecated/python/`, `deprecated/db-monolithic-sql/`, `docs/`; terms:
`positions`, `CAS_POSITION`, `facing`, `arc`, `angle`, `TwillaTree`; tool:
Grep). The original server's ability data is not in any tree we hold, so the
original value is unknown, not proven absent.

## Step 4: the vines

| Claim | Class | Status | Source |
|---|---|---|---|
| Text 26844 is `DN_Mb_Twilla_Vines` = "Twilla Vines". Template 80 and template 1561 both use name_id 26844. | CURRENT CIMMERIA IMPLEMENTATION (text from the older Giza data) | Current Cimmeria runtime observed (seed read) | `deprecated/db-monolithic-sql/db-deprecated/resources.sql` line 112434; `entity_templates.sql:176`; `entity_templates_debug_area_lineup.sql:433` |
| Template 1561 is the debug-area lineup clone of template 80: same body set `MOB_TwillaTree.BS_MOB_TwillaTree`, faction 1, no event set. It is not a vine actor. | CURRENT CIMMERIA IMPLEMENTATION | Current Cimmeria runtime observed (seed read) | `db/resources/Entities/Seed/entity_templates_debug_area_lineup.sql:433` |
| The body has two meshes: the bottom (30 bones, bone 29 `SOCKET`) and the top (95 bones: root `SOCKET` plus 94 tentacle and trunk bones), joined by `BC_MOB_TwillaTreeTop` #43 on `TopSocket`. | ORIGINAL CLIENT VERIFIED | Original asset verified | [twilla-top-tree.md, Q2](twilla-top-tree.md#q2-bone-tables-step-1); [twilla-slot-links.md, link 1](twilla-slot-links.md#link-1-variant0x2c-is-the-bodysocket-array-of-43-44) |
| `BodyParticles` and `BodySounds` are empty. `MOB_TwillaTree.upk` holds no Kismet exports and no particle system. | ORIGINAL CLIENT VERIFIED | Original asset verified | [twilla-slot-links.md, step 2](twilla-slot-links.md#step-2-kismet-exports-in-mob_twillatreeupk) |
| `TopPlayback`, `TopPlaybackChooser` and `TopSocket` occur in no package or map other than `MOB_TwillaTree.upk`; no pak names `TopPlayback` or `TwillaTree`. | ORIGINAL CLIENT VERIFIED | Original asset verified | [twilla-two-part-presentation.md](../../../reverse-engineering/findings/twilla-two-part-presentation.md) (405 upk, 5,083 umap, 24 pak) |
| Today the vines attack only through whole-body clips on the bottom tree's `Playback`; the top tree's `TopPlayback` is never driven. | ORIGINAL CLIENT VERIFIED (play op) and CURRENT CIMMERIA IMPLEMENTATION (bindings) | Known limitation | [twilla-top-tree.md, verdict](twilla-top-tree.md#verdict-for-the-nm-k07-gate-step-5) |
| The lore lines ("Think Twilla vines, a hundred times stronger", dialog 771; "Clear out the Twilla infestation", mission step 725) treat the vines as the creature itself. | CURRENT CIMMERIA IMPLEMENTATION (older Giza text) | Strongly inferred | `resources.sql` dialogs 602 and 771, mission 207 |

**Answer.** The vines are the creature (STRONGLY INFERRED: the top mesh's tentacle
bones), not separate actors, sockets or effects (ORIGINAL CLIENT VERIFIED
absence in the inspected sources).
The spec's "template 1561 shares the body" is right about the body but
1561 is the lineup copy of the same Twilla, not a vine entity. The vines can
only attack by the tree's own clips, and those play wherever the pawn faces.
C15 for a separate vine actor: **not found by the searches performed**
(client: NY-54f name-table sweep of `.upk` and `.umap` for `TopPlayback`,
`TopPlaybackChooser`, `TopSocket`, raw search of the paks for `TopPlayback` and
`TwillaTree`, and the package class census; repo: Grep of `db/resources/` for
`TwillaTree`, `Twilla`, `Vine`). `Twilla` and `Vine` were not searched in the
client trees.

## Step 5: recommendation for D-NM35

**Recommendation: keep "attacks in every direction" (NM-D29's default).**

Reasons, each with its class:

1. The client has no way to aim any part of the tree, so a front arc could not
   be shown by turning the top or the vines. ORIGINAL CLIENT VERIFIED (step 1).
2. Nothing in the clip set marks a front-only attack. ORIGINAL CLIENT VERIFIED
   for the names; the swing direction is UNRESOLVED (step 2).
3. No arc exists in any data we hold, and the legacy code reads a missing
   `positions` as every direction. EARLIEST LEGACY DATA (step 3; emulator
   behaviour, FAN-GUESS caveat above; supports but does not set the rule).
4. The legacy AI faced every target before attacking, so a legacy Twilla would
   never have refused a target behind it; it would have snapped round. NM-D29
   keeps the rooted body still instead, which matches a rooted tree better and
   gives the same result: the attack lands. EARLIEST LEGACY DATA for the AI;
   STRONGLY INFERRED for the outcome (emulator behaviour, FAN-GUESS caveat
   above; supports but does not set the rule).

Class of the recommendation: **RECONSTRUCTED**. No ORIGINAL CLIENT VERIFIED or
EARLIEST LEGACY DATA row sets the Twilla's arc. A front arc would be a new rule
with no evidence behind it, and players behind the tree would be unhittable by
a creature that cannot turn.

What would change it: an original-server ability row for the Twilla with a
`positions` mask, or a decode of `sMAttack1`'s bone tracks showing a strictly
forward swing (that alone would set presentation, not the rule).

## Search log (C15)

| Search | Tree read | Terms | Tool | Result |
|---|---|---|---|---|
| Aim or look-at node in either AnimTree | QA client `CookedPC`, `MOB_TwillaTree.upk` (cited from NM-D21, NM-T03b) | `SkelControl*`, `AnimNodeAimOffset`, `LookAt`, `RotationRate`, Turn, Yaw, Look, Direction | Package parser (NM-D21, NM-T03b) | confirmed missing from the inspected sources |
| Direction variants of attack clips | Same | Clip names | Same | confirmed missing from the inspected sources |
| Swing direction from bone tracks | Same | none run | none | not searched exhaustively |
| Original Twilla attack arc | `db/resources/`, `deprecated/python/`, `deprecated/db-monolithic-sql/`, `docs/` | `positions`, `CAS_POSITION`, `facing`, `arc`, `angle`, `TwillaTree` | Grep | not found by the searches performed |
| Legacy facing semantics | `deprecated/python/` | `facingType`, `positions`, `lookAt` | Grep, Read | confirmed (EARLIEST LEGACY DATA) |
| Separate vine actor, socket or effect | QA client maps, packages, paks (NY-54f); `db/resources/` | `TopPlayback`, `TopPlaybackChooser`, `TopSocket` (client); `TwillaTree`, `Twilla`, `Vine` (repo) | NY-54f sweep, Grep | not found by the searches performed |

## Open questions

- Which way `sMAttack1` and `sRAttack1..3` move the tentacle chains. Needs a
  bone-track decode from a copy of the package (presentation only).
  [twilla-components.md](twilla-components.md) (NM-D40) names both components and
  their clips, finds no facing limit and no root rotation in any clip, and leaves
  the swing direction UNRESOLVED.
- Whether the unbound `sRAttack2` and `sRAttack3` belong to abilities the
  original server gave the Twilla. No original ability data for it is held.
- The top tree's attacks stay unreachable until the NM-K07 gate (O11e, OD-5)
  is decided; see [twilla-top-tree.md](twilla-top-tree.md#verdict-for-the-nm-k07-gate-step-5).

## Sources

- [twilla-upper-half.md](twilla-upper-half.md), [twilla-top-tree.md](twilla-top-tree.md), [twilla-slot-links.md](twilla-slot-links.md), [twilla-components.md](twilla-components.md)
- [turning-creatures.md](../registry/turning-creatures.md), [bindings-organic.md](../registry/bindings-organic.md)
- [directional-cover.md](directional-cover.md), [player-melee-path.md](player-melee-path.md)
- [twilla-two-part-presentation.md](../../../reverse-engineering/findings/twilla-two-part-presentation.md)
- `deprecated/python/common/defs/Ability.py`, `cell/AbilityManager.py`, `cell/SGWSpawnableEntity.py`, `cell/SGWMob.py`, `common/Constants.py`
- `db/resources/Abilities/Seed/abilities.sql`, `db/resources/Entities/Seed/entity_templates.sql`, `entity_templates_debug_area_lineup.sql`
- `crates/entity/src/cell_entity/rooted_body.rs` (NM-D29)
