# Straegis Beacon: the intended encounter (NM-D26)

Research only. Nothing in this note was tested in the game client. **Not tested.**

This note answers one question for decision D-NM40: what was the Straegis Beacon's attack meant to be,
and are the red circles it leaves a telegraph or a residue? It builds on
[beacon-circles.md](beacon-circles.md) (NM-A22), [beacon-emitter-end.md](beacon-emitter-end.md) (NM-A23),
[beacon-effect-ownership.md](beacon-effect-ownership.md) (NM-A09), the Beacon finding
[straegis-fighter-beacon-hostile.md](../../../reverse-engineering/findings/straegis-fighter-beacon-hostile.md)
(NR-08, NR-41c) and the reconstruction worknote [NR-34r.md](../../npc-combat-v2/worknotes/NR-34r.md).

## Labels used

- Each claim carries a C2 label and a C18 class
  ([C18 classes](../work-packets-final.md#contract-c18-historical-evidence-classes)).
- The brief caps every C2 label in this packet at **STRONGLY INFERRED**. Where a fact was read
  directly from a client file, the C2 label is still STRONGLY INFERRED; the C18 class
  ("Original client asset verified") records where it came from.
- Each search carries a C15 status (`found`, `absent-verified`, `not-searched-exhaustively`,
  `needs-new-reconstruction`) and names the tree it read.
- Trees read:
  - **Client cooked data**: `..\SGW\Stargate Worlds-QA\Working\SGWGame\SourceCache.en-us\*.pak`
    (zip archives of XML records), read-only through a Python `zipfile` reader. No client bytes are
    copied here; only names, ids and short text strings are quoted.
  - **Client packages**: `Straegis-VFX.upk`, `MOB_StraegisBeacon*.upk` and `KIS-*.upk`, as already
    decoded by NM-A22, NM-A23 and NR-08. Not re-read in this packet.
  - **Seeds**: `db/resources/` in this worktree (a Project Giza reconstruction, not CME data).

## Bottom line

No Beacon attack is evidenced in the inspected build. Its client assets describe a stationary relay
that wakes, plays a sky-summon effect (Str-BeaconCall; what it summons is UNRESOLVED), links to
Straegis Fighters and dies with a large one-shot burst. The only "Beacon attack" in the game today,
ability 3510 "Straegis Beacon Pulse", is a Cimmeria reconstruction (NR-34r option A). It reuses the
Beacon's own sky-pillar effect, Str-StraegisBeacon00, on the player. The red circles are that
pillar's rising ring sprites. They appear after the hit, deal no damage and loop forever, so they
are residue, not a telegraph. They become a trail only because the emitter rides a moving player.

- C2: STRONGLY INFERRED. C18: Strongly inferred (from Original client asset verified facts below).

## Step 1: every reference to the Beacon and to ability 3510

### 1.1 Names, descriptions and tooltips

| Item | Where | Text | C2 / C18 |
|---|---|---|---|
| Text 6979 `DN_Mb_StraBeacon_Pvt*_Agnos_34-36` | TextStrings.pak `_6979`; seed texts.sql:53006 | "Straegis Beacon" | STRONGLY INFERRED / Original client asset verified |
| Text 8094 `DN_Mb_Agnos_Straegis_Beacon_36-50` | TextStrings.pak `_8094` | empty display name | STRONGLY INFERRED / Original client asset verified |
| Text 8634 `DN_Mob_PH_BetaE2_StraegisBeacon_Placeholder` | TextStrings.pak `_8634` | placeholder name | STRONGLY INFERRED / Original client asset verified |
| Entity template 77 "Straegis Beacon" | seed entity_templates.sql:166 | body set `MOB_StraegisBeacon.BS_MOB_StraegisBeacon`, name 6979, ability set 386, event set 570 | STRONGLY INFERRED / Current Cimmeria implementation |
| Item "Straegis beacon core" | seed items.sql:5182 | name matches the mission 636 objective; no id link | STRONGLY INFERRED / Current Cimmeria implementation |
| Ability 3510 "Straegis Beacon Pulse" | seed abilities_npc_v2_beacon.sql (ability); effects_npc_v2_beacon.sql (effect 9180, "Beacon Pulse Damage") | HealthDamage 16, FocusDamage 80, cooldown 3, target type 2, event set 1509 | RECONSTRUCTED / Reconstructed (NR-34r) |

The display names say the Beacon is an Agnos mob for levels 34 to 36, with a 36 to 50 variant whose
name was never filled in. No tooltip or description text describes a Beacon attack.

### 1.2 Ability 3510 is not in the client

- `CookedDataAbilities.pak` has no record `_3510`; its highest ability id is 3498.
  C15: `absent-verified` (client cooked data). C2: STRONGLY INFERRED. C18: Not implemented in the
  inspected original build.
- `CookedDataEffects.pak` has no record `_9180` (effect of 3510); its highest effect id is 5309.
  C15: `absent-verified` (client cooked data). Same labels.
- The only client abilities that name the Beacon are the six `MS022_081121` VFX templates, all
  "Single Shot Ability template.", target type 1, cooldown 0:

| Ability | Name | Effect | Paired event set (by name or order) |
|---|---|---|---|
| 3465 | HM_Effect_Source_Generic_BeaconActivate | 5253 | 1502 activate |
| 3466 | MS022_081121_Str-Beaconcall | 5254 | 1503 call (sky summon) |
| 3467 | MS022_081121_Str-Beaconcall | 5256 | 1504 deactivate (by order; its name repeats 3466) |
| 3468 | MS022_081121_Str-BeaconDeath | 5257 | 1505 death |
| 3469 | MS022_081121_Str-BeaconHeart | 5258 | 1506 heart |
| 3472 | MS022_081121_Str-StraegisBeacon00 | 5261 | 1509 beacon 00 |

C15: `found` (CookedDataAbilities.pak). C2: STRONGLY INFERRED. C18: Original client asset verified.
These are effect-preview templates (NR-34r section 2), not combat abilities: no damage, no cooldown,
template description text. The pairing of ability to event set is by name only; the client records
carry no event-set link (C2: STRONGLY INFERRED; C18: Strongly inferred).

### 1.3 Ability flags: ground-targeted, channelled, telegraph

- None of 3465-3472 is ground-targeted, channelled or warmed up: `WarmupSeconds="0"`,
  `CooldownSeconds="0"`, `TargetTypeId="1"`, `AbilityTypeId="5"`. C15: `found`. C2: STRONGLY
  INFERRED. C18: Original client asset verified.
- No client ability or effect record carries a telegraph or ground-marker field for the Beacon.
  C15: `absent-verified` for "beacon" across CookedDataAbilities.pak and CookedDataEffects.pak (no
  effect record names the Beacon at all). C2: STRONGLY INFERRED. C18: Not implemented in the
  inspected original build.
- Ability 3510's target type 2 is a Cimmeria choice. C2: RECONSTRUCTED. C18: Reconstructed.

### 1.4 Missions and the area

Mission and step text in `CookedDataMissions.pak` (10 records mention "beacon"):

| Mission | Step / objective | Text | Beacon kind |
|---|---|---|---|
| 181, 319 | steps 637, 1167 | Destroy Straegis and their beacons to draw reinforcements away from the Tower | Straegis Beacon |
| 1487 | objective 5045 | "Kill the Straegis and the beacon." | Straegis Beacon |
| 636 | step 2243 | Recover a Straegis Beacon Core | Straegis Beacon |
| 848 | step 2682 | Destroy the Central Beacon | unclear (mission "Endgame"; the record names no faction) |
| 1241 | step 3616 | "Kill the infiltrators and dismantle their beacon." | unclear |
| 267 | steps 957, 1283, 1284 | makeshift Straegis communication beacon | player-built |
| 130 | step 2813 | "Scramble the Red Collar Spaceport Landing Beacon" | unrelated |
| 679 | steps 2325, 2326 | "Kill the Jaffa here setting up the beacon", "Disassemble the beacon" | Jaffa, unrelated |
| 881 | steps 2903, 2904 | "tracking beacon" from the Internment Camp | unrelated |

C15: `found` (CookedDataMissions.pak). C2: STRONGLY INFERRED. C18: Original client asset verified.
The Straegis missions treat the Beacon as an objective to destroy or loot, never as something that
fights back. Destroying beacons draws reinforcements away; that matches a summoner or relay role.

Dialogs (`CookedDataDialogs.pak`, 27 records; seed dialog_screens.sql):

- Dialog 1049 (seed :3745): "Ra's beacons are relay points - connecting to this main Straegis source".
- Dialog set 594, dialogs 2339, 2341 and 2343 (interaction set 2914, topic "The Beacons";
  seed :10660-10696): only the Fighters link directly with the beacons; the beacons may relay
  orders from Ra; "it would explain why the beacons occasionally show aggression"; the beacon core
  "holds many separate frequencies at once".
- Dialogs 2901 and 2902 (seed :12627, :12629): "The Beacon's down... The Straegis are defeated."
- Dialog 5604 (seed :24550): "You successfully dismantle the Straegis Beacon."

C15: `found` (CookedDataDialogs.pak, CookedInteractionSet.pak `_2914`-`_2917`). C2: STRONGLY
INFERRED. C18: Original client asset verified.

The phrase "occasionally show aggression" is the only line that hints the Beacon does anything
hostile. It ties the aggression to Fighters transmitting back through the Beacon, not to a weapon on
the Beacon. C2: STRONGLY INFERRED. C18: Original client asset verified (the text), Strongly inferred
(the reading).

Items (`CookedDataItems.pak`): 2621 "Makeshift Beacon" and 2726 "Parts of a Beacon"; records 5146
"Straegis beacon core" (seed items.sql:5182; its name matches the mission 636 objective "Recover a
Straegis Beacon Core", with no id link in either record) and 3615 "Prisoner Tracking Beacon"
(Internment Camp, unrelated; seed items.sql:12030) also mention a beacon. None of the read records
is a weapon. C15: `found`. C2: STRONGLY INFERRED. C18: Original client asset verified.

### 1.5 Kismet graphs that name it

Every client Kismet record that names the Beacon uses `KIS-abilities_human.KIS-SA_Effect_Target`:

| Set | Name (seed event_sets.sql) | Seq | Event | pfx1 | Socket |
|---|---|---|---|---|---|
| 1502 | Straegis Beacon activate ability source | 2827 | 1001 Ability_End | Str-Beaconactivate | Origin |
| 1503 | Straegis beacon call (sky summon) ability source | 2828 | 1001 | Str-BeaconCall | Heart, anim `sSkySummon` |
| 1504 | Straegis beacon deactivate ability source | 2829 | 1001 | Str-BeaconDeactivate | Origin |
| 1505 | Straegis beacon death ability source | 2830 | 1001 | Str-BeaconDeath | Origin |
| 1506 | Straegis beacon heart ability source | 2831 | 1001 | Str-Beaconheart | Center |
| 1519 | Straegis beacon heart target | 2844 | 2000 | Str-Beaconheart | Heart |
| 1509 | Straegis beacon 00 ability source | 2834 | 1001 | Str-StraegisBeacon00 | Center |

C15: `found` (CookedDataKismetSetEvent.pak and CookedDataKismetSeqEvent.pak, 7 hits each). C2:
STRONGLY INFERRED. C18: Original client asset verified.

- Set 1509 also holds seq 2944 on event 1002 Interrupt (a sound), per NM-A22.
- No set carries a `pfx1LifeSpan`, unlike Str-GroundCrystalHold (seq 2835, 30.0 s). Per NM-A22.
- Set 1503 asks for the one-shot animation `sSkySummon`. The Beacon's anim set has no such sequence
  (NR-08: ten sequences, none an attack, none `sSkySummon`). C2: STRONGLY INFERRED. C18: Original
  client asset verified. Who plays `sSkySummon` is UNRESOLVED.
- Sockets Center and Heart are not on the Beacon mesh (only Loot on bone Origin, per NR-08). The
  death KD uses Bone_Heart. C2: STRONGLY INFERRED. C18: Original client asset verified.
- Map Kismet (placed sequences in the Agnos maps and `Cine-Marsh_Straegis.upk`) was read by NM-D47: [beacon-map-kismet.md](beacon-map-kismet.md).
  C15: `confirmed missing from the inspected sources` (Beacon names and effects).

### 1.6 Emitter modules of Str-StraegisBeacon00

From NM-A22 (export #35165), by name and module type only:

| Emitter | State | Type data | Notable modules |
|---|---|---|---|
| main_beam | enabled | Beam2 | source Z -160, target Z 4000: a vertical pillar about 4,160 uu tall |
| streaks | enabled | sprite | Location module; spawn rate 5 |
| widebeam | disabled | Beam2 | none needed |
| streaks_Dup | enabled | sprite, circle material | spawn 2/s; lifetime 1.5-2.0 s; size X 145-225, Y/Z 25; StartVelocity Z 80-125; no Location module |

- None sets EmitterLoops, Duration, bUseLocalSpace or a bKill flag, so the system loops forever and
  its particles live in world space (UE3 defaults). C2: STRONGLY INFERRED. C18: Original client
  asset verified (module list), Strongly inferred (the engine defaults).
- The pillar endpoints are constants, so the beam cannot aim (NR-41c). C2: STRONGLY INFERRED. C18:
  Original client asset verified.

## Step 2: telegraph or residue

| Test | What a telegraph needs | What Str-StraegisBeacon00 has | Points to |
|---|---|---|---|
| Timing | appears before the hit | seq 2834 fires on 1001 Ability_End, after the effect lands | residue |
| Lifetime | ends when the hit lands | loops forever; no lifespan; no stop node in KIS-SA_Effect_Target | residue |
| Spawn location | fixed on the ground at the impact point | attached to the ability target (the player in the 3510 reconstruction) at socket Center by seq 2834; 2/s, rising 80-125 uu/s | rising rings, not a ground mark |
| Space | world-fixed decal | world-space sprites from a moving attach point | trail on a moving target |
| Damage delay | damage after the marker | effect 9180 has delay 0 (effects_npc_v2_beacon.sql:6); the client holds no delay; the circles carry no effect | not a warning |
| Ground marker module | Location or decal on the ground | streaks_Dup has no Location module | not a ground marker |

C2: STRONGLY INFERRED. C18: Strongly inferred, from Original client asset verified module data and
the Current Cimmeria implementation of 3510.

Reading: on a fixed body (which body is UNRESOLVED, see Step 1.5), streaks_Dup would emit flat red rings
that rise up the pillar and fade within about two seconds. That is an ambient "signal" effect. On a
moving player, the rings are left behind in world space where the player was. Each new cast attaches
another forever-looping copy (NM-A22, NM-A09), so the circles multiply.

- The circles are a residue, not a telegraph. C2: STRONGLY INFERRED. C18: Strongly inferred.
- The circles deal no damage. C2: STRONGLY INFERRED. C18: Strongly inferred (no effect is bound to a
  particle system; damage comes only from effect 9180).
- The beam and the circles are one particle system, so one cast shows both. C2: STRONGLY INFERRED.
  C18: Original client asset verified.

## Step 3: comparable systems and how they end

| System | Purpose (inferred) | How it ends | Source |
|---|---|---|---|
| Str-GroundCrystalHold (seq 2835) | crystal hold on a target | `pfx1LifeSpan` 30.0 s | NM-A22 |
| Str-GroundCrystal | ground crystal, circle material | EmitterLoops 1, bUseLocalSpace on every emitter | NM-A22 |
| Str-BeaconDeath (seq 2830) | the Beacon's death burst | 19 emitters, all EmitterLoops 1 (one-shot) | NM-A23 |
| Str-BeaconWakeIdle | the Beacon awake | loops (an idle state) | NR-08 |
| Str-BeaconWakeBuff | buff pulse | one-shot | NR-08 |
| Str-BeaconWake{Dark,Energy,Light}Beam | aimable beams (a DistributionVectorParticleParameter) | not wired to any Kismet record | NR-41c |
| Str-BeaconCall (seq 2828) | sky summon | Kismet event 1001; module lifetimes not decoded here | this note |

C15: `found` for the rows cited; `not-searched-exhaustively` for other ring or telegraph systems
outside `Straegis-VFX.upk` (no general telegraph search over every VFX package was made). C2:
STRONGLY INFERRED. C18: Original client asset verified.

Pattern: the client's attack and hold effects end themselves (a lifespan, EmitterLoops 1, or local
space). Only state effects, such as WakeIdle and the Beacon00 pillar, loop forever, and a state
effect is ended by the actor's state changing or the actor dying. The Beacon00 pillar fits the state
pattern, not the attack pattern. C2: STRONGLY INFERRED. C18: Strongly inferred.

No client system was found that draws a ground telegraph before a Straegis hit. C15:
`not-searched-exhaustively` (Straegis-VFX.upk and the cooked data only). C2: STRONGLY INFERRED. C18:
Not implemented in the inspected original build (for the Straegis set only).

## Step 4: the most strongly evidenced design

**Design.** The Straegis Beacon is a stationary, killable relay with no attack evidenced. Its life
cycle is (order inferred from asset and anim names; no graph orders the stages): wake
(Str-Beaconactivate, BeaconWake*), stand as a signal pillar (Str-StraegisBeacon00 and
Str-Beaconheart, looping while active), play a sky-summon effect (Str-BeaconCall; what it summons is
UNRESOLVED, `sSkySummon`), link to Fighters (the classification-212 dialogs; BeaconWakeBuff is a
one-shot wake burst, and only its name suggests a buff), deactivate (Str-BeaconDeactivate) and die
in a one-shot burst (Str-BeaconDeath). The danger to the player is the Fighters linked to it, not an
evidenced Beacon attack.

- C2: STRONGLY INFERRED. C18: Strongly inferred, resting on Original client asset verified data
  (anims, VFX, Kismet records, mission and dialog text). The dev recollection that Straegis parts
  orbit and levitate (SGW-H05-h1, Retrospective developer recollection) is consistent but adds no
  attack.

**What this means for the red circles.** They belong to the pillar. Whether the pillar was placed on
the Beacon is UNRESOLVED: seq 2834 attaches at `Center` and the Beacon mesh has no `Center` socket
(NR-41c). Under the relay design they should not appear on a player. If the server keeps a Beacon
attack, the attack needs its own effect, and the pillar should end (patch 019, a finite
`pfx1LifeSpan`, or stop sending seq 2834 on the player, per NM-A22).

### UNRESOLVED

| Question | Searches made | C15 |
|---|---|---|
| Is the pillar placed on Beacons by map Kismet in the Agnos maps? | none read in this note; read by NM-D47: [beacon-map-kismet.md](beacon-map-kismet.md) | Answered by NM-D47: `confirmed missing from the inspected sources` |
| What starts the wake cycle (aggro, proximity, mission script)? | anims and cooked Kismet records only; map Kismet: [beacon-map-kismet.md](beacon-map-kismet.md) (NM-D47) | `not-searched-exhaustively` |
| Who plays `sSkySummon`? | Beacon anim set (absent); Fighter anim sets not re-read; map Kismet: [beacon-map-kismet.md](beacon-map-kismet.md) (NM-D47) | `not-searched-exhaustively` |
| Where are the Center and Heart sockets? | Beacon mesh has only Loot/Origin | `needs-new-reconstruction` |
| What do "beacons occasionally show aggression" mean in play? | dialogs only; no ability, effect or anim supports an attack | `needs-new-reconstruction` |
| What did the 36-50 Beacon (text 8094) do differently? | display name only, empty | `not-searched-exhaustively` |
| Which body was Str-StraegisBeacon00 authored for, given the Beacon mesh has no Center socket? | Beacon mesh sockets (NR-41c) | `needs-new-reconstruction` |

### Questions for D-NM40

1. Does the Beacon attack at all, or does it only play its sky-summon effect and link to
   Fighters? No attack is evidenced in the inspected build; keeping 3510 is a reconstruction choice.
2. If it keeps an attack, should the pillar move off the player and onto the Beacon (as a looping
   state effect ended by death or deactivation), with the attack given its own effect?
3. Should a reconstructed attack use a Str-BeaconWake*Beam, the only Beacon effects that can aim?
4. Should a telegraph be reconstructed at all? None exists in the client, so any telegraph is
   RECONSTRUCTED and, per the addendum-4 default, needs Lomiada's review (NM-D27).
5. Should the Beacon's threat be its sky-summon effect (Str-BeaconCall) instead of damage, once
   what it summons is known?

The addendum-4 default for D-NM40 is "keep evidenced parts, end the loop (019), and reconstruct the
telegraph only with her review" ([addendum-4-disposition.md](../addendum-4-disposition.md)). This
note does not change that default; it adds that the "evidenced part" is a relay; no attack is evidenced.

## Searches

| # | Search | Tree | C15 |
|---|---|---|---|
| S1 | "beacon", case-insensitive, UTF-8 and UTF-16, every record of every `.pak` | client cooked data (21 paks) | `found` (hits listed above) |
| S2 | record `_3510` and `_9180` | CookedDataAbilities.pak, CookedDataEffects.pak | `absent-verified` |
| S3 | records `_3465`-`_3469`, `_3472` | CookedDataAbilities.pak | `found` |
| S4 | records `_2827`-`_2831`, `_2834`, `_2844` and sets 1502-1506, 1509, 1519 | Kismet seq and set paks | `found` |
| S5 | mission records `_130`, `_181`, `_267`, `_319`, `_636`, `_679`, `_848`, `_881`, `_1241`, `_1487` | CookedDataMissions.pak | `found` |
| S6 | dialogs and interaction set 2914 | CookedDataDialogs.pak, CookedInteractionSet.pak | `found` |
| S7 | Beacon, set, sequence and template rows | `db/resources/` seeds | `found` |
| S8 | Beacon anims, sockets and particle systems | prior decode (NR-08, NR-41c, NM-A22, NM-A23) | `found` |
| S9 | map Kismet, `Cine-Marsh_Straegis.upk` | client packages | Answered by NM-D47 ([beacon-map-kismet.md](beacon-map-kismet.md)): `confirmed missing from the inspected sources` |
| S10 | telegraph or ring systems outside Straegis-VFX | client packages | `not-searched-exhaustively` |
| S11 | items 5146 and 3615 by id | CookedDataItems.pak | `found` |

Ghidra was not used: the question is about data, not code. The client was not launched or patched.
