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
| `MOB_Goauld_Drone.upk` | 658693 | 658693 | 658693 | Goa'uld drone package; not a ribbon package |
| `BS_GoauldMale.upk` | 2083717 | 2083717 | 2083717 | male Goa'uld BodySet package |
| `BS_GoauldFemale.upk` | 2353724 | 2353724 | 2353724 | female Goa'uld BodySet package |
| `Wep-AG.upk` | absent | absent | 2905827 | editor-only (audit row 33) |
| `HT-Building_orig.upk` (`CookedPC\Packages`) | absent | absent | 66048982 | editor-only; same size as the QA `HT-Building.upk` |
| `Content\audio\weapTau\turret` | present | present | present | audio folder only; no turret model by name |

The QA and Launcher folders hold the same packages named above. The Launcher `Character` folder lists 128 files against QA's 130; the difference is not used by any row here.

No file name contains `Flyer`, `Tank_Animset`, `Ribbon` or `1562` in any of the three trees. The AnimSet names are inside the packages above.

## Rows

Outcome vocabulary: `recover`, `rebind (donor)`, `server-route`, `owner decision (BD-L5)`, `owner decision (BD-L7)`, `reconstruction-proposal`, `Known limitation`. Exactly one per row.

### Row 1: PRU `Flyer_Animset` has no attack clip

- Claim source: `audit/creatures-mechanicals.md` lines 22 and 33, `registry/bindings-mechanical.md` lines 132 and 141 (ORIGINAL CLIENT VERIFIED for the absence in the QA build; C2 label as cited there).
- Routes tried:
  1. Own AnimSet, `Flyer_Animset` (QA; the attack clip is absent). Rejected: no attack sequence exists.
  2. Donor `Tank_Animset` `sFire` of body 1563, same package `MOB_CA_DroneTank.upk` (all three trees by name, same size). Taken: same function (attack fire), same package, so the donor is reachable without a new file.
- Caveat: body 4 uses BodySet `BS_MOB_DroneFlyer`, which caches no node names (`registry/bindings-mechanical.md` § 2.1), so the donor clip would need a sequence row on that body to play. That is the seed-row change named below.
- Outcome: `rebind (donor)`, RECONSTRUCTED under BD-L4 (owner 2026-12-01: YES, after original sources are exhausted). The original source here (`Flyer_Animset`) is searched and has no attack, so the donor use is allowed.
- Seed row to change for NM-E13b: body 4 (`MOB_CA_DroneTank.upk`, `BS_MOB_DroneFlyer`), attack sequence name `sFire` taken from the body 1563 `Tank_Animset` export. The sequence row is named here; the export index is not read in this packet.

### Row 2: 74 AMBRat has no attack clip

- Claim source: `audit/creatures-mechanicals.md` line 181 (absent by package read, BO M1/M2).
- Routes tried:
  1. Own AnimSet `Ambrat_Anim` (absent, as cited).
  2. Donor AnimSets of the same skeleton: name search finds no second Rat package in any tree (route rejected: none exists by name).
- Outcome: `Known limitation`. Every route failed; the D-NM27 condition is not located in this folder, so the architect confirms it at the E13 gate.

### Row 3: female ribbon melee has no `sMAttack`

- Claim source: `audit/goauld.md` line 64.
- Routes tried:
  1. Own BodySet `BS_GoauldFemale.upk` (ribbon component `NPC_GF_*`; no `sMAttack` as cited).
  2. Male ribbon AnimSet donor, in `BS_GoauldMale.upk` (name hit in all three trees, same size). Not read here: the AnimSet export and the `sMAttack` name are the content step.
- Outcome: `reconstruction-proposal`. The donor package exists in all three trees; the clip name and seed row are the content step for NM-C13c's follow-up. No `rebind` is claimed until that read.

### Row 4: body 1562 lineup bind pose

- Claim source: `audit/creatures-mechanicals.md` line 239 (a bind pose is expected; Known limitation there).
- Routes tried:
  1. Mesh and AnimSet by name: no package named `1562` or with a body name for 1562 in any tree (name miss in all three).
  2. Donor: no same-function donor identified (the lineup body has no attack or hit role).
- Outcome: `Known limitation`. The D-NM27 check is the architect's, as in row 2.

### Row 5: `sHitS` and `sHitC` (burst and crit hits)

- Claim source: `re/oneshot-route.md` line 66, `registry/bindings-organic.md` lines 47 and 57, `re/hit-sequence-names.md` (body 78 has `sHitC`, export 56, and no `sHitS`).
- Code site for the hit key: none on the server. The client picks the hit clip from the attacker's `Weapon`-slot KD key (`registry/bindings-organic.md` line 47). Searched non-test sources under `crates/` for `sHit`, `sHitS` and `sHitC`: no match. The server's ability phase is `AbilityPhase` in `crates/cell-combat/src/cell/abilities/use_ability/sequence.rs` lines 86 to 115 (Begin, End and Interrupt; kismet events for the warmup, fire and cancel), and it sends the phase event, not the hit key name.
- Creature targets that would take the single-shot or melee hit key instead: body 78 (Straegis Fighter) has `sHitC` but no `sHitS`, so a crit hit plays there and a burst hit does not; no other body with a hit key was found in the registry rows above.
- Outcome: `reconstruction-proposal`. The route the spec names (server-side, no client patch) is not supported by the code read, because the server does not set the hit key. The proposal is that the NM-E13 architect decide whether a melee hit key (`sHit`, which 78 has as well) stands in for `sHitS`. Nothing is bound here.

### Row 6: `<Unknown Ability>` 77, 3500-3503 and 3510

- Claim source: `audit/creatures-mechanicals.md` line 120, `registry/ability-evidence.md` line 285 (D-NX4).
- Routes tried:
  1. Client ability tables in both trees: the ability names sit in package content, which a name search does not reach. Not read in this packet.
  2. Server ability-name table (`crates/cell-world/src/cell/effects/content_names.rs`, `ability_name`): the ids are RECONSTRUCTED Cimmeria ids (`audit/creatures-mechanicals.md` line 112), so the table is not the client's.
- Candidates: none with a verified matching effect and event set.
- Outcome: `owner decision (BD-L5)`. The remap is BD-L5; this row supplies no candidate ids.

### Row 7: Lo'taur and Prime pet event sets

- Claim source: `registry/ability-evidence.md` line 283, `audit/pets-dummies.md` lines 46 and 86.
- Routes tried: name search of `Lo_taur`, `Lotaur` and `Prime` in all three trees (miss; the names are inside packages, not file names). Pet ownership is not a name fact.
- Outcome: `owner decision (BD-L7)`.

### Row 8: BabyLenny 1557 and the G4 turret model

- BabyLenny 1557: `audit/creatures-mechanicals.md` line 223 (body `MOB_Lenny.BS_MOB_LennyBaby`). Name hit in all three trees (`MOB_Lenny.upk`, same size). The body is present, so no donor is needed. The AnimSet content is the open step.
  - Outcome: `reconstruction-proposal`. The seed row for body 1557 names `MOB_Lenny.upk` and `BS_MOB_LennyBaby`; the clip names are not read here.
- G4 turret model: name search finds only `Content\audio\weapTau\turret` (`turret_gen.fev` and `.fsb`, audio) in all three trees. No turret model by name in any tree (miss).
  - Outcome: `Known limitation`. Every name route failed. The D-NM27 check is the architect's.

## Donor uses for review

Rows with outcome `rebind (donor)`: 1 only.

| Row | Donor (tree, package, export) | Body or sequence served | Why no original exists |
|---|---|---|---|
| 1 | `Tank_Animset` `sFire`, body 1563, `MOB_CA_DroneTank.upk` (QA, Launcher, Editor; same size) | body 4 (`BS_MOB_DroneFlyer`), attack sequence | `Flyer_Animset` has no attack sequence (QA, registry rows cited above). RECONSTRUCTED, BD-L4 YES. |

Each use is listed here so NM-E13 and NM-E13b can take it with the label RECONSTRUCTED.

## Acceptance check

- C13c-1: each row has both-tree results (name level, table above) and one outcome.
- C13c-2: each `recover`, `rebind (donor)` and `server-route` names its seed row or code site. Row 1 names body 4 and `sFire`; no row carries `server-route` or `recover`.
- C13c-3: the table in § "Donor uses for review" lists the one `rebind (donor)` row.

## Open items

- The AnimSet and ability-table content steps (rows 1 to 4, 6, 8) need a package read on copies, not in this packet (D-NM33).
- D-NM27 is cited by the packet spec but its definition is not in this folder; rows 2, 4 and 8 (turret) are `Known limitation` pending the architect's check.
- Row 5: the server does not set the hit key, so the `server-route` route in the spec is unsupported; the architect decides at the E13 gate.
- BD-L5 (row 6), BD-L7 (row 7).
