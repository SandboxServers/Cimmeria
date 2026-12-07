# NM-U05: ScavDog drool and sound binding

Packet NM-U05 (spec `work-packets-ad7.md` § 4.4). Addendum 7 rows: § 4.2f "Previously visible saliva/drool is no longer visible."; § 14.1 (audio, `mob_scav`, KD_MOB, D-NM88); § 14.2 (drool trigger with provenance and exact search scope). Gate: D-NM94 (drool route, ARCHITECT RULING after this packet). Fix packet: NM-U20. Client check: NM-V16.

Status: docs only. Static reads of the repo, of cooked client packages (read-only, through `tools/upk_parser.py`) and of `SGW.exe` bytes. No Ghidra session, no x64dbg, no lab, no cargo. Every play claim is TEST ONLY / NOT TESTED LIVE. "The server sends" never means "the client played". No client bytes are copied into this note.

## 1. What showed drool before v2026-12-07.1, and what changed

### 1.1 What the earlier UAT saw

| Fact | Label | Evidence |
|---|---|---|
| The 2026-11-29 UAT (Z12, ScavDog spawn 14302, template 76) recorded row 2 PASS "Speicheleffekt vorhanden" (saliva effect present) and row 3 PASS "Eigenes Angriffsgeräusch vorhanden" (own attack sound present). Row 1 (bite animation) FAILED in the same run | STRONGLY INFERRED (a tester's in-game note, quoted as recorded, not re-run) | `evidence/uat-row-map-3.md:49-57` (row 1 at :55) |
| At that time the bite (ability 1433) on template 76 used event set 1600, sequence 3100: `KIS-abilities_human.KIS-SA_Effect_Source` with NVPs `sAnimOneShot=sAttack1`, `useAnims=1`, `pfx1=VFX-ScavDog.VFX-Attack`, `pfx1Socket=Top`, `sfx1=mob_scav/s/attack` | CURRENT CIMMERIA IMPLEMENTATION (at 7200913f7); the pairing itself RECONSTRUCTED (NY-31) | `db/resources/Events/Seed/scavdog_events.sql:16-36`; `npc_ability_presentation.sql` at 7200913f7 holds `(76, 1433, 1600)` (`git diff 7200913f7 ecb15108a`); the same row and the sequence 3100 override are present in tags v2026-11-28.3 and v2026-11-29.1 (`git show <tag>:db/resources/Entities/Seed/npc_ability_presentation.sql`, `git show <tag>:crates/resources/src/base/sequence_overrides.rs`); the UAT is the PR 2100 run per `evidence/uat-row-map-3.md:1` |
| `KIS-SA_Effect_Source` plays no animation on this body (`bSearchAnimTree` False) but its emitter and sound branches do not depend on the AnimTree | ORIGINAL CLIENT VERIFIED (Kismet read, NY-06); STRONGLY INFERRED that pfx and sfx still ran | `re/oneshot-route.md:79`; `docs/reverse-engineering/findings/scavdog-attack-binding.md` (Effect_Source graph) |
| `VFX-ScavDog.VFX-Attack` (export 321) sits in the same package and particle family as `VFX-Idle1Drool` (322) and `VFX-Idle2Drool` (323), on socket `Top` (bone `Bip01_Head`) | ORIGINAL CLIENT VERIFIED (export table); "it looks like saliva" is STRONGLY INFERRED from its package, not from a render | `re/scavdog-abilities-stats.md:101`; `docs/reverse-engineering/findings/scavdog-attack-binding.md:86` |

Reading: the 1600 route fits the Nov 29 record exactly (effect and sound present, bite animation absent). So the "saliva" that tester saw was most likely `VFX-Attack` at the dog's head on each bite, not the idle drool systems, which nothing has ever triggered (§ 2). STRONGLY INFERRED, NOT TESTED LIVE.

### 1.2 What changed in `7200913f7..ecb15108a`

174 commits in the window. Commits that touch template 76 seeds or the sequence catalogue: 59dfbabc0, b172e7e5d, b6149d07e (seeds with `(76,`), and 59dfbabc0, b08ae0c82, faa606e71, 8a54f87a1 (`sequence_overrides.rs`). The last three touch other ids only.

| Commit | Change | Can it hide drool? | Label |
|---|---|---|---|
| 59dfbabc0 (2026-12-01, #2132, NM-C13a/C14a; not an ancestor of 7200913f7) | `npc_ability_presentation`: `(76, 1433, 1600)` becomes `(76, 1433, 1624)`. Set 1624 / sequence 3134 is `KIS-superAbilityGeneral` with only `animMode=1`, `oneShotAnim=sAttack1`, `one_shot_anim=sAttack1`. No `pfx1`, `pfx1Socket` or `sfx1` | **Yes.** The server no longer names `VFX-Attack` or `mob_scav/s/attack` in any sequence it sends for the ScavDog bite | CURRENT CIMMERIA IMPLEMENTATION (`npc_ability_presentation.sql:8`, `creature_v2_events.sql:83-99`, `sequence_overrides.rs:271-280`) |
| The NM-C14 route spec | Says to leave `pfx1` and `sfx1` unset, and that "NM-C14 decides whether to carry them". The carry-over is open as row R03 | Explains why they were dropped: a deferred decision, not a finding that they were wrong | CURRENT CIMMERIA IMPLEMENTATION (`re/oneshot-route.md:90`; `design/scavdog-remaining-work.md:66`) |
| b172e7e5d (B04, melee reach), b6149d07e (NM-D45, run speed) | Reach and speed for template 76 | No: neither touches an event set, sequence or NVP | CURRENT CIMMERIA IMPLEMENTATION (diff stat) |
| 8b6bf240e (NM-C14a), af47a9ada (NM-V08) | Lab results doc only (`lab/nm-v00-results.md`) | No | CURRENT CIMMERIA IMPLEMENTATION |
| 9bbb40868 and c8c026428 (aggro cue, #2267, #2262) | `combat_stance.rs` gains a call to `send_aggro_presentation` when the NPC is Fighting (+5 lines, `combat_stance.rs:132-136`). Template 76 has no `npc_aggro_presentation` row (`git grep "(76," ecb15108a -- db/resources/Entities/Seed/npc_aggro_presentation.sql` returns nothing), so nothing is sent for the dog. No idle row for template 76 exists in the window | No | CURRENT CIMMERIA IMPLEMENTATION |

Candidate cause (U05-F1): 59dfbabc0 dropped the `VFX-Attack` particle and the attack sound from the ScavDog bite. STRONGLY INFERRED. A candidate, not the cause, until NM-V16 shows the effect returns with the NVPs restored. The same change predicts that the attack sound (Nov 29 row 3) is also gone; the addendum does not record it either way. UNRESOLVED.

## 2. Compressed maps, decompressed and searched

D49 left about 3,890 compressed `.umap` files unsearched for drool terms (`re/scavdog-abilities-stats.md:111`). This packet searched them.

### 2.1 Exact search scope

| Item | Value |
|---|---|
| Tree | `..\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC`, read-only |
| Files | every `.umap` and `.upk`: 5,488 packages, 3,890 of them compressed (LZO), all decompressed in memory with `PackageReader` from `tools/upk_parser.py` (`lzallright` present). Parse errors: 0 |
| Fields | each package's name table, plus the whole decompressed package body (all exports), ASCII and UTF-16LE, case-insensitive |
| Terms | `drool`, `idle1drool`, `idle2drool`, `vfx-scavdog`, `scavdog`, `mob_scav`, `par-scavdog` |
| Method | throwaway scratch script outside the repo (`python -I`), not committed; rewrite from this table. Same approach as `re/beacon-map-kismet.md` § 9 |
| Not searched | the `..\SGW\Client` copy (same build per D49); files whose names do not end in `.umap` or `.upk` (paks, configs and the editor tree were covered by D49 § 4.2) |

### 2.2 Results

| Package | Hit | Reading | Label |
|---|---|---|---|
| `Packages\Character\VFX-ScavDog.upk` | names `VFX-ScavDog`, `VFX-Idle1Drool`, `VFX-Idle2Drool`, `Par-Scavdog00`, `MOB_ScavDog` | The owning package itself | ORIGINAL CLIENT VERIFIED |
| `Packages\Character\MOB_ScavDog.upk` | ScavDog body, AnimTree, `Mul_*` names; no drool term | The body package; no drool reference | ORIGINAL CLIENT VERIFIED |
| `Packages\GLB_Components.upk` | names `BS_MOB_ScavDog`, `MOB_ScavDog` only | The `Mission_Loot` body-set list, as D49 found | ORIGINAL CLIENT VERIFIED |
| `Maps\Dakara_E1\Dakara_E1-fffffffd.umap` (compressed) | one `drool` in the body, inside export 405 (class `Terrain`) | A run of ramp-shaped bytes in terrain data that happens to spell the word in upper case. No name-table entry. A coincidence | ORIGINAL CLIENT VERIFIED (owner export and context read) |
| `Maps\Lucia\Lucia-00010004.umap` (compressed) | one `drool` in the decompressed body, inside export 281 (class `Terrain`) | The same kind of coincidence. D49's raw-byte hit at file offset 362875 is in the same file. No name-table entry | ORIGINAL CLIENT VERIFIED |

No map, compressed or not, names `VFX-ScavDog`, either drool system or `mob_scav`. No package outside `VFX-ScavDog.upk` names the drool systems. **The drool emitters have no owner in any cooked package or map: `confirmed missing from the inspected sources`.** ORIGINAL CLIENT VERIFIED for the inspected scope. "Never bound in the original game" stays STRONGLY INFERRED, because the original server's data is lost.

### 2.3 `SGW.exe` string check (closes D49 § 4.3 at string level)

`..\Working\binaries\SGW.exe` was read whole, ASCII and UTF-16LE, case-insensitive, for `drool`, `scavdog`, `mob_scav`, `vfx`, `vfx-`, `vfx-%`, `vfx-idle`, `idle1`, `idle2`, `mob_`, `/s/hit`, `/s/death` and `breathe`. Every term had 0 hits except `vfx`/`vfx-`: 2 UTF-16 hits, both the literal `VFX-Weapons.Wep-CombatReticule00`. ORIGINAL CLIENT VERIFIED (byte search). So the executable holds no `VFX-<sequence>` format string and no drool or `mob_scav` literal. A native drool trigger by name pattern is therefore STRONGLY INFERRED absent. It is not excluded by decompilation: names built from other pieces at run time are possible, and no code was read.

## 3. Drool trigger proposal

Two different things are called "drool". Each gets its own route.

### 3.1 Attack saliva (`VFX-Attack`): a server route exists

PROPOSAL (RECOMMENDED for NM-U20), no client patch needed:

- Add three NVPs to sequence 3134: `pfx1=VFX-ScavDog.VFX-Attack`, `pfx1Socket=Top`, `sfx1=mob_scav/s/attack`. Edit both the seed (`creature_v2_events.sql`, block at lines 83-99) and the override (`sequence_overrides.rs:271-280`); the override change makes the client resync category 1 over the wire (`sequence_overrides.rs:1-30`, #840).
- Binding evidence: `KIS-superAbilityGeneral` (sequence #2623) holds `SeqVar_Object` #3691 `VarName=pfx1` and `SeqVar_Name` #3355 `VarName=pfx1Socket` with default `Buff`. ORIGINAL CLIENT VERIFIED (read in this packet from `KIS-abilities_human.upk` export properties). `sfx1` feeds sound #1569 (`re/oneshot-route.md:74`, ORIGINAL CLIENT VERIFIED there). That NVPs bind by `VarName` is STRONGLY INFERRED (`FUN_00d02140`, not decompiled; `re/oneshot-route.md:72`).
- Socket: `Top` exists on the ScavDog body (`npc/scavdog-76.md`, Effects section). Without the NVP the emitter would use `Buff`. ORIGINAL CLIENT VERIFIED (socket list) / RECONSTRUCTED (choice of `Top`, carried from NY-31).
- What is not known: whether `VFX-Attack` ends by itself after a bite. `KIS-superAbilityGeneral` emitter lifetime and cleanup was not read (R04). UNRESOLVED. NM-V16 must watch for a stuck emitter.
- Alternative (not recommended): put `(76, 1433, 1600)` back. That restores effect and sound but may lose the `sAttack1` animation that the one-shot route is meant to give (player-reported December 7 UAT, `addendum-7-disposition.md` row 4.2c: bite animation working; correlation with 1433 / 1624 / 3134 still owed to NM-U04 and NM-V16; NM-V00 frames at `lab/nm-v00-results.md:38` are inconclusive; NOT TESTED LIVE by this packet). PROPOSAL.

### 3.2 Idle drool (`VFX-Idle1Drool`, `VFX-Idle2Drool`): no original trigger

Nothing in the client binds these systems (§ 2; D49 § 4.2). Any trigger is RECONSTRUCTED. The options, smallest first:

| Option | What | Needs | Label |
|---|---|---|---|
| (a) Server route on an existing hook | A new sequence on `KIS-superAbilityGeneral` with `pfx1=VFX-ScavDog.VFX-Idle1Drool` (or `Idle2`), `pfx1Socket=Top`, sent with the NPC as Source and Target, like the aggro cue (`crates/cell-combat/src/cell/service/npc_ai/aggro_presentation.rs:1-6`). An idle tick would be new server code; there is no idle presentation table today | Server code and a new seed row; no client patch. Whether `animMode=1` without `oneShotAnim` leaves the idle animation alone is UNRESOLVED | PROPOSAL |
| (b) Smallest client correction, for OD-5 | Add an anim notify (particle effect on socket `Top`) to `ScavDog_Anim` sequences `Idle1` and `Idle2` (19 and 20) in a copy of `MOB_ScavDog.upk`, naming `VFX-Idle1Drool` and `VFX-Idle2Drool`. The names pair one to one (`re/scavdog-abilities-stats.md:101`), so the drool would follow the `IdleRandomizer` exactly | Client patch: OD-5 (route) and OD-6 (distribution); a new import of `VFX-ScavDog` in the body package | PROPOSAL |
| (c) Do nothing | Record the idle drool as "available but not activated" in the original build | Owner acceptance | PROPOSAL |

RECOMMENDED: do § 3.1 first; it is the most likely cause of the 4.2f report. Re-ask the tester after NM-V16 whether the drool they missed was on the bite or at rest. Only if it was at rest should D-NM94 pick (a), (b) or (c).

## 4. `mob_scav` hit and death sounds (KD_MOB, D-NM88)

Bank facts: `Content\audio\mobs\mob_scav.fev` has one group `s` with events `death`, `hit`, `breathe`, `shake` and `attack`, so the paths are `mob_scav/s/hit` (5 waves) and `mob_scav/s/death` (3 waves). ORIGINAL CLIENT VERIFIED (bank structure, `re/scavdog-kd-mob-payloads.md:60`). Runtime FMOD resolution of a Kismet `sfx` string is UNRESOLVED (NY-06 U2).

| Cue | Original route | Can the server fire it today? | Smallest route | Label |
|---|---|---|---|---|
| `mob_scav/s/attack` | None cooked; NY-31 bound it as `sfx1` on 3100 | It did until 59dfbabc0. Not on 3134 | `sfx1` on 3134 (§ 3.1) | CURRENT CIMMERIA IMPLEMENTATION; RECONSTRUCTED binding |
| `mob_scav/s/hit` | None: `KD_MOBs` hit hooks hold only a Recoil var; no string var class exists in either character package | No: no sequence the server sends on a hit carries a ScavDog sound | A per-template hit cue: a `KIS-superAbilityGeneral` sequence with `sfx1=mob_scav/s/hit`, sent to the dog as Source and Target when it takes damage. New server code shaped like `aggro_presentation.rs`; the NM-E13 gate applies | ORIGINAL CLIENT VERIFIED (absence, `re/scavdog-kd-mob-payloads.md:22-27, 38`); route PROPOSAL |
| `mob_scav/s/death` | None: `MOB-Death` carries float 1.0 and Recoil only, so the death graph's `PlaySound` #1499 gets no cue | No: the death event (set 570, sequence 1104, `KIS-abilities_human.Death`) is generic and per-template data cannot reach #1499 | The same shape: a per-template death cue with `sfx1=mob_scav/s/death` beside the generic death sequence. Whether an NVP can set #1499's string var directly is UNRESOLVED | ORIGINAL CLIENT VERIFIED (absence, `re/scavdog-kd-mob-payloads.md:43, 68`); route PROPOSAL |

A per-template hit or death presentation table does not exist in the server today: `cell-catalog` loads only `npc_ability_presentation` and `npc_aggro_presentation` (`crates/cell-catalog/src/cell/spawner/ability_presentation.rs:17`, `aggro_presentation.rs:15`). CURRENT CIMMERIA IMPLEMENTATION. D-NM83 (no propagation change) is not touched by any route here: each cue rides the normal `onSequence` fan-out to witnesses.

## 5. Tests that pin today's state

NM-U20 must update these together with the seed (CURRENT CIMMERIA IMPLEMENTATION):

- `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/scavdog.rs:67-88` (`assert_one_shot_sequence(&pool, 3134, "sAttack1")`) and `:121` (`live_db_scavdog_cast_sends_sequence_3134`).
- `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/presentation_binding.rs:43` (asserts set 1624).
- `crates/resources/src/base/sequence_overrides_tests.rs:291-297` (3134 and 3135 must be overridden).

Suggested guard: a live-DB assertion that sequence 3134 carries `pfx1=VFX-ScavDog.VFX-Attack` and `sfx1=mob_scav/s/attack`, plus an override test that the 3134 entry carries the same three NVPs. Removing the NVPs makes both fail. PROPOSAL; NOT TESTED.

## Hand-off

| Finding id | Observation (quoted, § 4 row id) | Candidate cause | Label | Evidence (file:line, commit, test row) | Fix route: seed / server code / client patch / owner decision / none | Proposed packet |
|---|---|---|---|---|---|---|
| U05-F1 | "Previously visible saliva/drool is no longer visible." (§ 4.2f) | 59dfbabc0 moved the ScavDog bite from 3100 (`pfx1=VFX-ScavDog.VFX-Attack`, `pfx1Socket=Top`, `sfx1=mob_scav/s/attack`) to 3134, which has none of the three. The Nov 29 "saliva" was most likely `VFX-Attack` | STRONGLY INFERRED; NOT TESTED LIVE | `npc_ability_presentation.sql:8`; `creature_v2_events.sql:83-99`; `sequence_overrides.rs:271-280`; `scavdog_events.sql:28-36`; `uat-row-map-3.md:56-57`; `oneshot-route.md:90`; R03 | seed (NVPs on 3134 in seed and override) | NM-U20; check NM-V16 |
| U05-F2 | "Previously visible saliva/drool is no longer visible." (§ 4.2f), idle reading | `VFX-Idle1Drool`/`VFX-Idle2Drool` have no binding anywhere: 5,488 packages (3,890 decompressed) and `SGW.exe` strings searched. They were never shown by Cimmeria, so they cannot have regressed | ORIGINAL CLIENT VERIFIED (scope in § 2.1); "never bound originally" STRONGLY INFERRED | § 2.2, § 2.3; `scavdog-abilities-stats.md:101-117` | owner decision (D-NM94 after NM-V16): server route (a), client patch (b) with OD-5 and OD-6, or none (c) | NM-U20 only if D-NM94 picks (a); otherwise a client-patch packet |
| U05-F3 | § 14.1 audio: `mob_scav` attack sound | Same change as U05-F1: `sfx1=mob_scav/s/attack` dropped with 3100 | STRONGLY INFERRED; runtime FMOD UNRESOLVED (U2) | as U05-F1; `uat-row-map-3.md:57` | seed (part of U05-F1) | NM-U20; check NM-V16 |
| U05-F4 | § 14.1 audio: `mob_scav/s/hit` (KD_MOB, D-NM88) | No original binding (`KD_MOBs` hooks hold Recoil only) and no server hit cue per template | ORIGINAL CLIENT VERIFIED (absence); route PROPOSAL | `scavdog-kd-mob-payloads.md:22-27, 38, 60`; § 4 | server code (per-template hit cue like `aggro_presentation.rs`) plus seed; NM-E13 gate | NM-E13 (or NM-U20 if folded in by ARCHITECT RULING) |
| U05-F5 | § 14.1 audio: `mob_scav/s/death` (KD_MOB, D-NM88) | No original binding (`MOB-Death` holds float 1.0 and Recoil only; #1499 gets no cue); the death sequence 1104 is generic | ORIGINAL CLIENT VERIFIED (absence); route PROPOSAL | `scavdog-kd-mob-payloads.md:43, 68`; § 4 | server code (per-template death cue) plus seed; NM-E13 gate | NM-E13 |
| U05-F6 | § 14.2 VFX: "drool trigger reconstructed with provenance and the exact search scope" | Search scope recorded; no owner of the drool emitters in any cooked map or package; no `VFX-` name rule string in `SGW.exe` | ORIGINAL CLIENT VERIFIED (scope); native rule absence STRONGLY INFERRED (not decompiled) | § 2.1 to § 2.3 | none (evidence row) | none; NM-V16 records the tester's answer |

Open questions:

- Does `VFX-Attack` under `KIS-superAbilityGeneral` end by itself (R04)? Read the emitter's lifetime or watch it in NM-V16. UNRESOLVED.
- Was the missing drool on the bite or at rest? Only the tester can answer; ask in NM-V16. UNRESOLVED.
- Does the client play a Kismet `sfx1` string through FMOD at all (NY-06 U2)? The Nov 29 row 3 PASS suggests yes, but it is a tester's note. UNRESOLVED.
