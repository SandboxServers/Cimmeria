# Animation donors, hit keys and ability-id candidates for the missing clips (NM-C13c)

Part of wave C4 ([work-packets-c4.md](../work-packets-c4.md#nm-c13c-animation-donors-hit-keys-and-ability-id-candidates)). Contract C15 amendment: [work-packets-r3d.md](../work-packets-r3d.md#contract-c15-amendment-asset-trees). Route trail rule: [client-patch-requirements.md](../client-patch-requirements.md) § 3 entry rule. Tree census: [asset-trees.md](asset-trees.md) (NM-C15a).

Evidence class of this file: documentation only. Nothing here is live-verified. Claims from earlier registry and audit rows keep their own labels and are cited, not re-labelled. The name searches below are ORIGINAL CLIENT VERIFIED for file existence and size only (C18: Original client asset verified). No package bytes were read or copied in this packet, and no client was launched or patched.

## Method

Trees searched, by name and size only (C15 status in brackets):

- QA: `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame` (C15 status: searched by name, `CookedPC\Packages\Character` and `CookedPC\Packages`, non-recursive).
- Launcher: `C:\Users\Steve\source\projects\SGW\Client\game\Working\SGWGame` (same folders, same status).
- Editor: `C:\Users\Steve\source\projects\SGW\Editor-download\extracted\SGWGame` (same folders, same status; community 64-bit editor distribution, BD-L2).

Animation clip names (`sFire`, `sHit`, `sMAttack`, `sHitS`, `sHitC`) and AnimSet names sit inside `.upk` exports. A name search of the file tree cannot answer them, so the clip-level facts below are the registry and audit citations, which were read in earlier packets. Where the Editor tree adds only a package name, the row says so. A row marked `not-searched-exhaustively` is still open for the content step.

Route trail rule: each route is listed with the reason it was taken or rejected.

## Name-level results, both trees

| Package (folder `CookedPC\Packages\Character` unless noted) | QA (bytes) | Launcher (bytes) | Editor (bytes) | Note |
|---|---|---|---|---|
| `MOB_CA_DroneTank.upk` | 1741123 | 1741123 | 1741123 | body 4 and 1563 package; same in all three |
| `MOB_AMBRat.upk` | 279652 | 279652 | 279652 | body 74 package; the only Rat package by name |
| `MOB_Lenny.upk` | 1914741 | 1914741 | 1914741 | body 1557 package (`BS_MOB_LennyBaby`) |
| `MOB_AN_Android.upk` | 1587842 | 1587842 | 1587842 | body 1562 package (`BS_AN_Android`, `audit/creatures-mechanicals.md` line 233) |
| `MOB_Goauld_Drone.upk` | 658693 | 658693 | 658693 | Goa'uld drone package; not a ribbon package |
| `BS_GoauldMale.upk` | 2083717 | 2083717 | 2083717 | male Goa'uld BodySet package (not the clip source) |
| `BS_GoauldFemale.upk` | 2353724 | 2353724 | 2353724 | female Goa'uld BodySet package |
| `GM_Animation.upk` | 13666996 | 13666996 | 13666996 | male Goa'uld AnimSet package (`RibbonDevice`) |
| `GF_Animation.upk` | 13837716 | 13837716 | 13837716 | female Goa'uld AnimSet package (`RibbonDevice`) |
| `Wep-AG.upk` | absent | absent | 2905827 | editor-only (audit row 33) |
| `HT-Building_orig.upk` (`CookedPC\Packages`) | absent | absent | 66048982 | editor-only; same size as the QA `HT-Building.upk` |
| `Content\audio\weapTau\turret` | present | present | present | audio folder only; no turret model by name |

The QA and Launcher folders hold the same packages named above. The Launcher `Character` folder lists 128 files against QA's 130; the difference is not used by any row here.

No file name contains `Flyer`, `Tank_Animset`, `Ribbon` or `1562` in any of the three trees. The AnimSet names are inside the packages above, and body 1562 is found by its body name (`MOB_AN_Android`), not by its number.

## Rows

Outcome vocabulary: `recover`, `rebind (donor)`, `server-route`, `owner decision (BD-L5)`, `owner decision (BD-L7)`, `reconstruction-proposal`, `Known limitation`. Exactly one per row.

### Row 1: PRU `Flyer_Animset` has no attack clip

- Claim source: `audit/creatures-mechanicals.md` lines 22 and 33, `registry/bindings-mechanical.md` lines 132 and 141 (ORIGINAL CLIENT VERIFIED for the absence in the QA build (NR-06 package read, as cited); the Editor tree is the same size, not read).
- Routes tried:
  1. Own AnimSet, `Flyer_Animset` (QA; the attack clip is absent). Rejected: no attack sequence exists.
  2. Donor `Tank_Animset` `sFire` of body 1563, same package `MOB_CA_DroneTank.upk` (all three trees by name, same size). Taken: same function (attack fire), same package, so the donor is reachable without a new file.
- Caveat: a `sAnimOneShot` seed row for `sFire` does not play on body 4 by itself: `BS_MOB_DroneFlyer` [47] caches no node names (`registry/bindings-mechanical.md` lines 38-39), so the rebind also needs a client edit that caches `Playback` (a CP row for NM-E13b to draft; not a seed-only route). `Tank_Animset` and `Flyer_Animset` skeleton compatibility is not read (open step).
- Outcome: `rebind (donor)`, RECONSTRUCTED under BD-L4 (owner 2026-12-01: YES, after original sources are exhausted). The original source here (`Flyer_Animset`) is searched and has no attack, so the donor use is allowed. Whether the client edit in the caveat changes that is listed under Open items.
- Seed row to change for NM-E13b: body 4 (`MOB_CA_DroneTank.upk`, `BS_MOB_DroneFlyer`), attack sequence name `sFire` taken from the body 1563 `Tank_Animset` export. The sequence row is named here; the export index is not read in this packet.

### Row 2: 74 AMBRat has no attack clip

- Claim source: `audit/creatures-mechanicals.md` line 181 (absent by package read, BO M1/M2).
- Routes tried:
  1. Own AnimSet `Ambrat_Anim`: present (export 16), no attack sequence, ORIGINAL CLIENT VERIFIED (`re/hit-sequence-names.md`, row 74). Rejected: no attack clip in the set.
  2. Donor AnimSets of the same skeleton: same-skeleton donors not evaluated; BodySet `BS_MOB_Rat` skeleton not read. A package-name search cannot answer this route (no second Rat package by name in any tree).
- Outcome: `reconstruction-proposal`. `Known limitation` is not claimed: no D-NM27 ruling note or NM-K11 record covers this row (`docs/analysis/npc-combat-master/README.md` line 206 defines D-NM27; `work-packets-r3a.md` § D-NM27 ruling rule). The skeleton read (route 2) is the open step.

### Row 3: female ribbon melee has no `sMAttack`

- Claim source: `audit/goauld.md` lines 35 and 64 (ORIGINAL CLIENT VERIFIED there); `registry/bindings-humanoid.md` lines 25 and 56.
- Routes tried:
  1. Own package, `GF_Animation.RibbonDevice` (female ribbon; `sMAttack*` absent, as cited). Rejected: no melee sequence in the female set; `BS_GoauldFemale.upk` is the BodySet and holds the ribbon component `NPC_GF_*`.
  2. Donor `GM_Animation.RibbonDevice` `sMAttack1` / `sMAttack2` (registry cited; packages present in all three trees; male and female skeleton compatibility not read). Taken as the candidate. `registry/bindings-humanoid.md` line 56 says a borrowed sequence from another body is not allowed (rule 6); BD-L4 YES (2026-12-01) supersedes that rule for donors after original sources are exhausted, and route 1 is exhausted.
- Target: body 1404 (Morrigan, female ribbon, abilities 584 and 710, event set 300 reads `Melee1` = `GA-Ribbon_Melee_01` -> `sMAttack1`, `audit/goauld.md` line 34).
- Outcome: `reconstruction-proposal`. No `rebind` is claimed until the skeleton read and the seed row name are done.

### Row 4: body 1562 lineup bind pose

- Claim source: `audit/creatures-mechanicals.md` lines 233 and 239 (body `MOB_AN_Android.BS_AN_Android`; a bind pose is expected; Known limitation there).
- Routes tried:
  1. Mesh and AnimSet by body name: `MOB_AN_Android.upk` is present in all three trees (same size, table above). AnimSet content not read.
  2. Donor: no same-function donor identified (the lineup body has no attack or hit role).
- Outcome: `reconstruction-proposal`. The package is present and the bind pose is expected; the AnimSet read is the open step. The D-NM27 question is not used here.

### Row 5: `sHitS` and `sHitC` (burst and crit hits)

- Claim source: `re/oneshot-route.md` line 66, `registry/bindings-organic.md` lines 47 and 57, `re/hit-sequence-names.md` (body 78 has `sHit` export 55 and `sHitC` export 56, and no `sHitS`).
- Code site for the hit event (server, `crates/cell-combat/src/cell/abilities/damage_apply/hit_sequence.rs`):
  - `target_hit_event` (line 27) maps the result code to the event id: `RC_HIT` -> 2002 (line 29), `RC_CRITICAL` -> 2003 (line 30), other result codes at lines 31 to 37.
  - `plan_effect_sequences` (line 51) looks up `space_mgr.sequence_map` by `(event_set_id, event_id)` (line 65).
  - `send_target_hit_sequences` (line 139) sends the planned sequence.
  - The `AbilityPhase` in `use_ability/sequence.rs` is the ability phase (Begin, End, Interrupt), not the hit; it is not the hit code site.
- Seed rows that carry the route (not edited here):
  - Event set 289 (Burst_Target): sequences 313 (event 2002) to 317 (event 2006), `KIS-SA_Burst_Target` (`event_sets_sequences.sql` rows for set 289; `sequences.sql` rows 313-317). Event set 301 (Melee_Target): sequences 348 (event 2002) to 352 (event 2006), `KIS-SA_Melee_Target` (`event_sets_sequences.sql` rows for set 301; `sequences.sql` rows 348-352). Sets 1048 and 1070 are referenced by no effect row and are not on this route.
- Clip chosen by the target template: `KIS-SA_Burst_Target` reads `HitBurst`, which is `sHitS`; `KIS-SA_Melee_Target` reads `HitMelee`, which is `sHit` (`docs/reverse-engineering/findings/hit-reaction-pipeline.md` lines 12 and 62). The flinch name comes from the attacker's `Weapon`-slot KD key (STRONGLY INFERRED, `hit-reaction-pipeline.md` line 12).
- Creature targets that would take the hit key: body 71 (`sHit`, `registry/bindings-organic.md` line 57, export 25, copy 33), body 78 (`sHit` export 55 and `sHitC` export 56). Body 78 has no `sHitS`, so a burst hit on 78 has no burst clip from its AnimSet.
- Single-shot route (`KIS-SA_Sing_Target`, key `Hit`, clip `sHit`): not taken, op 1412 does not search the AnimTree and is not shown to play (`re/oneshot-route.md` line 66, UNRESOLVED).
- Crit hit on 78 is UNRESOLVED: the node list that the Playback node reaches is not decoded (`re/hit-sequence-names.md` open item 1).
- Outcome: `server-route`. The server sets the hit event by result code and plays the event-set sequence for it. The change for NM-E13b is in the `event_set_id` column of the creature-target effect rows that use set 289 (for example effect 1381 of ability 1216; the other effect ids on set 289 are 1393, 1386, 644, 698, 621, 5310, 2036, 3226, 3559, each to be checked for a creature target by the architect): change 289 to 301 (`Melee_Target`) where the clip should be `sHit`. Whether a melee hit stands in for the burst hit is the architect's call at the E13 gate. No seed file is edited here. The melee route plays only when the attacker's `Weapon` slot KD has a `HitMelee` entry (`hit-reaction-pipeline.md` line 273); a ranged player weapon without it plays nothing, so the architect checks the weapon KDs at the E13 gate.

### Row 6: `<Unknown Ability>` 77, 3500-3503 and 3510

- Claim source: `audit/creatures-mechanicals.md` line 120, `registry/ability-evidence.md` line 285 (D-NX4).
- Routes tried:
  1. Client ability tables in both trees: the ability names sit in package content, which a name search does not reach. Not read in this packet; no client ability table located by package name.
  2. Server ability-name table (`crates/cell-world/src/cell/effects/content_names.rs`, `ability_name`): the ids are RECONSTRUCTED Cimmeria ids (`audit/creatures-mechanicals.md` line 112), so the table is not the client's.
- Candidates: none with a verified matching effect and event set.
- Outcome: `owner decision (BD-L5)`. The remap is BD-L5; this row supplies no candidate ids.

### Row 7: Lo'taur and Prime pet event sets

- Claim source: `registry/ability-evidence.md` line 283, `audit/pets-dummies.md` lines 46 and 86.
- Routes tried: name search of `Lo_taur`, `Lotaur` and `Prime` in all three trees (miss; the names are inside packages, not file names). Pet ownership is not a name fact.
- Outcome: `owner decision (BD-L7)`.

### Row 8: BabyLenny 1557 and the G4 turret model

- BabyLenny 1557: `audit/creatures-mechanicals.md` line 223 (body `MOB_Lenny.BS_MOB_LennyBaby`). Name hit in all three trees (`MOB_Lenny.upk`, same size). The body is present, so no donor is needed. The AnimSet content is the open step. The seed row for body 1557 names `MOB_Lenny.upk` and `BS_MOB_LennyBaby`; the clip names are not read here.
- G4 turret model: name search finds only `Content\audio\weapTau\turret` (`turret_gen.fev` and `.fsb`, audio) in all three trees. No turret model by name in any tree (miss). The route trail is open: the model is not reachable by name, and the content search is the open step.
- Outcome: `reconstruction-proposal` for both parts. Not a `Known limitation`: the turret route trail is not exhausted and no D-NM27 ruling covers it (`README.md` line 206).

## Donor uses for review

Rows with outcome `rebind (donor)`: 1 only.

| Row | Donor (tree, package, export) | Body or sequence served | Why no original exists |
|---|---|---|---|
| 1 | `Tank_Animset` `sFire`, body 1563, `MOB_CA_DroneTank.upk` (QA, Launcher, Editor; same size) | body 4 (`BS_MOB_DroneFlyer`), attack sequence; client edit for `Playback` caching also needed (Open items) | `Flyer_Animset` has no attack sequence (QA, registry rows cited above; `registry/bindings-mechanical.md` lines 38 and 141). RECONSTRUCTED, BD-L4 YES. |

Each use is listed here so NM-E13 and NM-E13b can take it with the label RECONSTRUCTED.

## Acceptance check

- C13c-1: each row has both-tree results (name level, table above) and one outcome.
- C13c-2: each `recover`, `rebind (donor)` and `server-route` names its seed row or code site. Row 1 names body 4 and `sFire`; row 5 names `hit_sequence.rs` lines 27 to 65 and the event-set rows 289 and 301. No row carries `recover`.
- C13c-3: the table in § "Donor uses for review" lists the one `rebind (donor)` row.

## Open items

- The AnimSet and ability-table content steps (rows 1 to 4, 6, 8) need a package read on copies, not in this packet (D-NM33). The read is not run here: Rules block D item 7 bars a build for a docs-only packet, so the `upk_info` export read is not performed.
- D-NM27: defined in `README.md` line 206; the ruling rule is in `work-packets-r3a.md` § D-NM27 ruling rule. Rows 2, 4 and 8 (turret) are `reconstruction-proposal` until the architect rules.
- Row 1: whether a rebind that needs a client edit (`CachedNodeNames` on `BS_MOB_DroneFlyer`) counts as `rebind (donor)` is the architect's call at the E13 gate.
- Row 5: `server-route`; the architect decides at the E13 gate which event-set rows change (sets 289 and 301) and whether a melee hit stands in for the burst hit.
- BD-L5 (row 6), BD-L7 (row 7).
