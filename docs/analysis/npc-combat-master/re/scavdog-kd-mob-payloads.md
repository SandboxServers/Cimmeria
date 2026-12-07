# ScavDog KD_MOB hit and death payloads (NM-D48)

Status: docs only. Static reads of cooked packages and of earlier findings. No lab, no x64dbg, no live client: every play claim below is TEST ONLY / NOT TESTED LIVE. "The server sends" never means "the client plays".

Question (D25 row W05, [scavdog-remaining-work.md](../design/scavdog-remaining-work.md):23): what do the `KD_MOBs` hooks and the local `Mul_MOB_ScavDog_*` exports on body 76 carry (particle system, socket, sound cue, lifespan), which Kismet graph reads them, what server event reaches them, and does set 1624 or sequence 3134 already carry any of it.

Inputs: [scavdog-76.md](../npc/scavdog-76.md) (Animation inventory, Abilities, Sound and Effects sections); [scavdog-combat-assets.md](../../../reverse-engineering/findings/scavdog-combat-assets.md) § 3; [death-kismet-graph.md](../../../reverse-engineering/findings/death-kismet-graph.md); [hit-reaction-pipeline.md](../../../reverse-engineering/findings/hit-reaction-pipeline.md) § NY-53a (D-NY9c, D-NY9g); [oneshot-route.md](oneshot-route.md); [scavdog-remaining-work.md](../design/scavdog-remaining-work.md) rows W03, W05, R04, R05, R07.

## Numbering and terms

- `MOB_ScavDog.upk` export numbers are 0-based, as in `scavdog-combat-assets.md` § 3 (`Mul_MOB_ScavDog_Death` 27 to `_HitCrit2x` 30). `hit-reaction-pipeline.md` counts the same hit exports from 1 (29-31).
- `KIS-abilities_human` export numbers are 1-based where they come from `hit-reaction-pipeline.md` (758, 1384) and `#`-prefixed as printed in `death-kismet-graph.md` (#2584, #739, #2099).
- SequenceEvent bytes: 7 hit, 8 crit, 9 crit2x, 10 glance, 11 miss, 15 death.
- C15 classes are the ten listed in [audit-template.md](../npc/audit-template.md):14, used as written.

## Fresh read for this packet (name-table scan)

Tree: `..\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC\Packages\Character`. Tool: PowerShell 7 `[IO.File]::ReadAllBytes` plus an ASCII regex over printable runs (read-only, no bytes copied out). Both packages are uncompressed, so the name table reads as plain text.

| Package | Names found (relevant) | Names absent | Evidence class | C15 class |
|---|---|---|---|---|
| `KD_MOBs.upk` (2,470 bytes) | `ComponentKismetData`, `ComponentFloatVar`, `ComponentRecoilVar`, `Recoil`, `RecoilVar`, `KeyName`, `SequenceEvent`, `Death`, `Hit`, the six `MOB-*` object names | `ComponentObjectVar`, `ComponentStringVar`, `ComponentNameVar`, any `Emitter`, `ParticleSystem`, `SoundCue`, socket or bone name, any `mob_scav` or `VFX-` path, `Glance`, `Miss` | ORIGINAL CLIENT VERIFIED | confirmed missing from the inspected sources |
| `MOB_ScavDog.upk` | `ComponentKismetData`, `ComponentFloatVar`, `ComponentNameVar`, `ComponentRecoilVar`, the four `Mul_MOB_ScavDog_*` names, `Socket`, `SocketName`, `Sockets` | `ComponentObjectVar`, `ComponentStringVar`, `Emitter*`, `ParticleSystem`, `SoundCue`, `Lifespan`, any `mob_scav` or `VFX-` path | ORIGINAL CLIENT VERIFIED | confirmed missing from the inspected sources |

What the absence means:

- A UE3 package cannot hold an export of a class whose name is not in its name table. So **no hook in either package has an object var (emitter), a string var (sound cue) or a bone name for an emitter**. The death graph reads exactly those three fields for its emitter and sound branch (`death-kismet-graph.md`, the `Link 1` row: `PlaySound` #1499 from string #3815, `CompareObject` #2330 on object #3428). ORIGINAL CLIENT VERIFIED (name table) for the absence; STRONGLY INFERRED that the graph then skips both branches (the null-object compare is read, not run).
- `KD_MOBs` has only two short key names, `Death` and `Hit`. `MOB-HitGlance` and `MOB-HitMiss` must therefore use key `Hit` (or `Death`); `Hit` with SequenceEvent 10 and 11 is STRONGLY INFERRED from the naming pattern. Their export properties were not decoded.
- The `Socket*` names in `MOB_ScavDog.upk` belong to the body's socket list (Top, Center, Buff, DeBuff, Priority, ground, Loot; `scavdog-76.md`, Effects section, row Sockets), not to any KD export. BodyComponent `MOB_ScavDog_00` has `BodySockets`, `BodySounds` and `BodyParticles` counts of 0 (`scavdog-combat-assets.md`:28).
- The 2.4 kB size and the names list match `scavdog-combat-assets.md`:155 ("a 2.4 kB stub ... no sound reference"). This scan adds the class-level absence.

## Hook table

Columns: Graph is key / SequenceEvent / the template that reads it. Payload is particle, socket, sound cue, lifespan. Reach is the server event or set that gets there. 1624/3134 is whether that route already carries it.

| Hook (source) | Graph | Payload | Reach (server) | 1624 / 3134 | Evidence class | C15 class |
|---|---|---|---|---|---|---|
| `KD_MOBs.MOB-Hit` (import 26, `KismetData[0]`, slot `Abilities`) | `Hit` / 7. Read by `Burst_Target` 758 (Target `Abilities`, key `Hit`, fed by NORMAL) into `PlayOneShot` 1384 | Recoil var only. No particle, socket, sound or lifespan. No `ComponentNameVar`, so 1384 gets no animation name | A player **burst** hit on the dog: set 289, event 2002. Single-shot (262) and melee (301) templates never read the target body | No: 1624/3134 is the dog's attack route (event 1001, `KIS-superAbilityGeneral`) and reads no target-body slot | ORIGINAL CLIENT VERIFIED (export read, 758 wiring); what Recoil plays UNRESOLVED | confirmed original asset |
| `KD_MOBs.MOB-HitCrit` (import 27, `KismetData[1]`, `Abilities`) | `Hit` / 8. 758 via CRIT input | Recoil only (same class set as MOB-Hit; export not decoded field by field) | Player burst crit: set 289, event 2003 | No | STRONGLY INFERRED (payload from name table + D-NY9c); hook ORIGINAL CLIENT VERIFIED | confirmed original asset |
| `KD_MOBs.MOB-HitCrit2x` (import 28, `KismetData[2]`, `Abilities`) | `Hit` / 9. 758 via DOUBLE CRIT input | Recoil only (as above) | Player burst double crit: set 289, event 2004 | No | STRONGLY INFERRED (payload); hook ORIGINAL CLIENT VERIFIED | confirmed original asset |
| `KD_MOBs.MOB-HitGlance` (import 29, `KismetData[3]`, `Abilities`) | `Hit` (STRONGLY INFERRED) / 10. **No traced reader**: 758 has no GLANCE link | Recoil at most; no particle, sound or name var can exist | None traced: a glance on set 289 does not reach 758 | No | ORIGINAL CLIENT VERIFIED (no GLANCE link to 758); other sequences not swept | available but not activated |
| `KD_MOBs.MOB-HitMiss` (import 30, `KismetData[4]`, **empty slot**) | `Hit` (STRONGLY INFERRED) / 11. No traced reader; 758 has no MISS link, and the entry has no slot name, so an `Abilities` lookup cannot find it | Recoil at most | None | No | ORIGINAL CLIENT VERIFIED (empty slot, no MISS link) | available but incorrectly bound |
| `KD_MOBs.MOB-Death` (import 25, `KismetData[5]`, `Abilities`) | `Death` / 15. Read by `KIS-abilities_human.Death` (#2584) `ComponentSlotData` #739 | Float 1.0 (steers `Switch` #2099 to `Link 1`: `sDeath1` #1362, `cDeath1` #1363), Recoil subobject #6. **No emitter, no bone, no sound string**, so `CompareObject` #2330 never fires `SpawnEmitter` #1973 and `PlaySound` #1499 has no cue. Lifespan: none in the hook; the graph's own `Delay` #818 is 2.4 s before Thaw (NonWitness branch) | Server death event: set 570 → sequence 1104 (`KIS-abilities_human.Death`), independent of 1624 | No | ORIGINAL CLIENT VERIFIED (export read, graph); on-screen result: death animation seen in UAT (tester's note, `scavdog-76.md`, Abilities section, row Death route; STRONGLY INFERRED, not verified here), effects not observed (NOT TESTED LIVE) | confirmed original asset |
| `Mul_MOB_ScavDog_Death` (export 27, local) | `Death` / 15. **Not in `KismetData`**, so no slot lookup returns it | Recoil subobject; a float var may exist (`ComponentFloatVar` is in the name table) but was not decoded. No emitter or sound class in the package | None (unlinked) | No | ORIGINAL CLIENT VERIFIED (unlinked); float value UNRESOLVED | available but not activated |
| `Mul_MOB_ScavDog_Hit` (export 28, local) | `Hit` / 7, `ComponentNameVar` `Hit`. Unlinked | Recoil + animation name `Hit`. The dog has no `Hit` sequence; its clip is `sHit` (`ScavDog_Anim` export 19, 1-based) | None (unlinked) | No | ORIGINAL CLIENT VERIFIED (`hit-reaction-pipeline.md`:279-280) | available but not activated |
| `Mul_MOB_ScavDog_HitCrit` (export 29, local) | `Hit` / 8, name var `Hit`. Unlinked | As export 28 | None | No | ORIGINAL CLIENT VERIFIED | available but not activated |
| `Mul_MOB_ScavDog_HitCrit2x` (export 30, local) | `Hit` / 9, name var `Hit`. Unlinked | As export 28 | None | No | ORIGINAL CLIENT VERIFIED | available but not activated |

Notes on the table:

- The import-to-KismetData mapping is from `scavdog-combat-assets.md`:61-70 and the hit wiring from `hit-reaction-pipeline.md`:269-275. Rows MOB-HitCrit and MOB-HitCrit2x reuse the D-NY9c statement that the `MOB-Hit*` entries "carry only a `Recoil` reference"; their exports were not decoded one by one in this packet.
- Even if the local `Mul_*` hit exports were linked, the name `Hit` finds no sequence on `ScavDog_Anim` (only `sHit`). Linking them would need a name change too. PROPOSAL only; no client patch is asked for here.
- The legacy dossier route ScavDog 1433 → set 301 (`Melee_Target`) is the dog **attacking**; it reads the dog's `Weapon` slot, which has no KD, so none of these hooks is reached by the dog's own attack (`hit-reaction-pipeline.md`:349, STRONGLY INFERRED).
- A player **melee** hit on the dog (set 301) plays `sHit` from the player's weapon KD (`HitMelee`), not from these hooks; that is the only predicted flinch (`hit-reaction-pipeline.md`:281, STRONGLY INFERRED, not decompiled).

## Sound and effect sources that are not hooks

| Asset | Where it is | Bound by any ScavDog hook? | Evidence class | C15 class |
|---|---|---|---|---|
| FMOD `mob_scav/s/hit` (5 waves), `mob_scav/s/death` (3 waves) | `Content\audio\mobs\mob_scav.fev` | No: no string var exists in either package, and no cooked row names `mob_scav/` (`scavdog-combat-assets.md`:104-119) | ORIGINAL CLIENT VERIFIED | available but not activated |
| `VFX-ScavDog.VFX-Attack` (321), `VFX-Idle1Drool` (322), `VFX-Idle2Drool` (323) | `VFX-ScavDog.upk` | No: no object var exists in the two character packages. No uncompressed cooked file outside that package names them; compressed maps were not decompressed by this packet (NM-D47 did, for Beacon terms only) | ORIGINAL CLIENT VERIFIED (no object var); STRONGLY INFERRED (no other reference; scavdog-abilities-stats.md § 4.2) | available but not activated |
| A ScavDog hit or death particle system | none found | n/a | ORIGINAL CLIENT VERIFIED for the two packages and `VFX-ScavDog.upk`; the whole tree was byte-searched for ScavDog names only (compressed packages not decompressed by this packet) | not found by the searches performed |
| `pfx1=VFX-ScavDog.VFX-Attack` at socket `Top`, `sfx1=mob_scav/s/attack` | old sequence 3100 (server seed); 3134 leaves pfx and sfx unset (`oneshot-route.md`) | Attack only, not hit or death | CURRENT CIMMERIA IMPLEMENTATION (seed) / RECONSTRUCTED | reconstructed |

## Answer

1. **Hit hooks carry no payload except Recoil.** No particle, socket, sound or animation name. Only a player burst hit (set 289) reaches them, through `Burst_Target` 758. Glance and miss hooks are never reached (ORIGINAL CLIENT VERIFIED wiring; Recoil behaviour UNRESOLVED).
2. **The death hook carries only float 1.0 (+ Recoil).** It picks `sDeath1`/`cDeath1` and nothing else: the death graph's emitter and sound branches have no input on this body (ORIGINAL CLIENT VERIFIED for the hook payload: no object var or string var class in either package, and no `KD_MOBs` name var). So the original client, through these hooks, plays **no death effect and no death sound** for the ScavDog (STRONGLY INFERRED: the graph's null-object compare was read, not run; NOT TESTED LIVE). Whether some other path (a hard-coded FMOD call in `SGW.exe`) plays `mob_scav/s/death` is UNRESOLVED (`scavdog-combat-assets.md`:155).
3. **The four local `Mul_*` exports are dead data** (unlinked; their name var `Hit` would not match `sHit` anyway).
4. **Set 1624 / sequence 3134 carry none of it.** That route is the dog's attack presentation (event 1001) and reads no target-body slot.

## D25 rows this unblocks

| Row | Effect of this packet | Label |
|---|---|---|
| W05 (death effects and pose; hit and death hooks) | **Unblocked for disposition.** "What the hooks play is not read" is now answered: the hooks hold no effect or sound. Any ScavDog death or hit effect would be a reconstruction, not a binding, and needs an owner call before a packet is cut. Pose: `sDeath1` held by the witness freeze; `sDeath1Pose` (export 15) only for NonWitness clients (`death-kismet-graph.md`:27-31) | ORIGINAL CLIENT VERIFIED (hooks); next step PROPOSAL |
| W03 (hit and death sound, NM-E13) | **Informed, not unblocked.** No KD route exists for `mob_scav/s/hit` or `death`, so NM-E13 cannot bind through these hooks; it needs either the unresolved engine FMOD path or a reconstructed string var. E13's own gate stands | ORIGINAL CLIENT VERIFIED (absence) |
| R07 (death clip evidence, V00-10) | **Gives the expected result:** float 1.0 → `sDeath1` (1.700 s, 51 frames) + freeze; no emitter, no cue. V00-10 should grade against that | ORIGINAL CLIENT VERIFIED (graph: float 1.0 to sDeath1 plus freeze); STRONGLY INFERRED (1.700 s, 51 frames, second hand from `scavdog-76.md`, Animation inventory section, row Death one-shot); on-screen NOT TESTED LIVE |
| R04 (attack effect end and cleanup on 3134) | **Not unblocked.** None of these hooks touches the attack effect; R04 stays on NM-C14 / V00-9 | ORIGINAL CLIENT VERIFIED |
| R05 (I15 hit animation) | **Not unblocked; narrowed.** The `KD_MOBs` hit hooks supply no animation name, so a dog flinch comes only from the player weapon's KD (melee). R05 stays gated on the V00 grade and NM-C14 | STRONGLY INFERRED |

No stage cell in the C17 stages table of `scavdog-76.md` or the D25 table is filled by this packet.

## Open questions

- Field-by-field decode of `KD_MOBs` exports 1-5 and `Mul_MOB_ScavDog_Death` (float value). Needs `upk_info --properties` or `upk_parser.py` with the Epic 486 ByteProperty skip removed (`death-kismet-graph.md`:22). The name-table scan already rules out emitter and sound fields.
- What `ComponentRecoilVar` / `Recoil` plays without an animation name (`hit-reaction-pipeline.md`:275). UNRESOLVED.
- Whether `SGW.exe` plays `mob_scav/s/*` events by a hard-coded path. Trace the FMOD event-get callers in Ghidra. UNRESOLVED.
- Whether any sequence other than the three `*_Target` templates and `Death` reads key `Hit` with event 10 or 11 on a target `Abilities` slot. Not searched exhaustively.