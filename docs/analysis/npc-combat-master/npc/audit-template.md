# Per-NPC audit template

> **Type:** reference. **Audience:** engineers and documentation writers filling one NPC audit. **Last updated:** 2026-12-01.
> **Companions:** [README.md](README.md) (the method and the order of work), [her addendum](../evidence/lomiada-addendum-2026-12-01.txt) § 5 and § 23 item 7, [work-packets-ad4c.md](../work-packets-ad4c.md) (contracts C15 amendment and C17), [registry/roster-owners.md](../registry/roster-owners.md), [work-packets-final.md](../work-packets-final.md).

Copy everything below the rule into `npc/<name>-<template>.md`, one file per combat NPC template. Fill every field. A field with no answer says `UNRESOLVED` and lists the searches made; it is never deleted and never left empty.

## How to label a field

Every field carries two labels.

**Evidence class** (the claim's source), exactly one of: `ORIGINAL CLIENT VERIFIED`, `EARLIEST LEGACY DATA`, `CURRENT CIMMERIA IMPLEMENTATION`, `STRONGLY INFERRED`, `RECONSTRUCTED`, `UNRESOLVED`. Nothing is labelled `ORIGINAL CLIENT VERIFIED` unless you read the original asset, or ran the original client, in this packet. A claim that rests on a recollection, a press statement or a reading of names is at most `STRONGLY INFERRED`. A claim copied from another file keeps that file's label or a lower one. A claim drawn from a historical source (an interview, press, concept art, a developer recollection) also names its class from [work-packets-final.md § Contract C18](../work-packets-final.md#contract-c18-historical-evidence-classes) in the Source cell; the C18 class never raises the label.

**C15 class** (the asset search result), exactly one of: `confirmed original asset`; `original asset in another distribution` (name it); `available but incorrectly bound`; `available but not activated`; `incompatible with the current body or client build`; `not found by the searches performed`; `not searched exhaustively`; `confirmed missing from the inspected sources`; `reconstructed`; `unresolved`. A search result also records tree, terms and tool. `Known limitation` needs `not found by the searches performed` or `confirmed missing from the inspected sources`, with every tree of NM-C15b listed.

Write each field as a table row: `Field | Finding | Source (file:line) | Evidence class | C15 class`. Fields that are not an asset (for example the faction) leave the C15 cell `n/a`.

---

# `<Name>` `<template id>`: dossier

> **Type:** reference. **Audience:** engineers. **Last updated:** `<date>`. **Packet:** `<NM-D..>`. **Result:** ledger work, not a gameplay result.

## 1. Identity and original role (§ 5.1)

Fields: template ID; original template identity; original name; display name; creature or species class; faction; archetype; intended gameplay role; hostility class; original and current world placements; encounter membership; relevant missions or scripted behaviour; normal, elite, boss or special; parent template and clone relationships; whether the NPC should take part in combat at all.

## 2. Appearance and equipment (§ 5.2)

Fields: BodySet; BodyComponents; skeletal meshes; static meshes; skeleton; materials; armour; clothing; accessories; weapons; weapon attachments; body sockets; effect attachments; missing or incorrect models; multipart body construction; appearance transitions; combat stance presentation.

## 3. Animation inventory (§ 5.3)

First the clip list, one row per clip, covering every relevant original animation (not only the attack clip in use): idle and variations; ambient; awareness and alert; aggro; threat display; weapon draw and holster; combat idle; walk; run; forward, backward, strafe, directional; turn left and right; turn in place; upper-body and lower-body rotation; start and stop; acceleration and deceleration; crouch; cover entry, idle, attacks and exit; aim; attack preparation; every attack; reload; ability-specific; cast; channel; recovery; normal, critical and glancing hit reactions; stunned or interrupted; death; corpse; respawn; hover and fly; special multipart. Do not invent a clip because it sounds right: first establish that it exists and how it was meant to be used.

Then, for each clip, the 14 fields (her § 5.3, verbatim):

| # | Field |
|---|---|
| 1 | Original package |
| 2 | Asset and export name |
| 3 | Applicable skeleton and body type |
| 4 | Animation length |
| 5 | Original AnimSet |
| 6 | AnimTree and relevant node |
| 7 | Blend and transition configuration |
| 8 | Original animation notifications |
| 9 | Associated event or ability |
| 10 | Current server and client binding |
| 11 | Missing links |
| 12 | Expected gameplay behaviour |
| 13 | Required correction |
| 14 | Actual verification status |

Each clip row also carries an `Evidence class` and a `C15 class` for the clip as a whole, and one `Source (file:line)` per field that has a finding.

## 4. Abilities and attacks (§ 5.4)

One row per ability, plus the NPC-level fields.

Per ability: original available ability; current ability set; missing, incorrect and placeholder assignments; ability requirements; weapon requirement; range and minimum range; cooldown; warmup; preparation time; animation duration; recovery; damage; focus consumption and damage; hit and critical behaviour; damage over time; area effects; buffs and debuffs; crowd control; summoning; special attacks; targeting rules; **execution type and timing source** (from [registry/ability-execution.md](../registry/ability-execution.md), NM-A29; one execution type, one timing source, with the floor table value if one applies).

NPC-level: original AI selection logic; ability priority; conditions for melee versus ranged; behaviour when an ability cannot run; unused original abilities that belong to this NPC or its family. Do not assign an ability because a clip looks compatible: identity, purpose, effect logic and presentation must agree.

## 5. Sound (§ 5.5)

One row per cue kind: ambient; idle; alert; aggro; threat vocalisation; growl; weapon draw; footsteps; locomotion; mechanical movement; hover; ability preparation; weapon discharge; melee; projectile; impact; hit reaction; pain; death; reset and despawn if intended.

Per row: original sound cue; audio resource; package; trigger; attachment point; timing; and one of: exists but not activated, bound incorrectly, missing from one client distribution, cannot be recovered. Silence is never assumed to be intended.

## 6. Effects (§ 5.6)

One row per effect: ambient; body-mounted; weapon; aggro; preparation; telegraph; muzzle; melee; projectile; beam; ground; area indicator; impact; damage-over-time; status; hit; death and destruction.

Per row: original source; intended purpose; relationship to the actual ability; **attach point** (source NPC, weapon, skeletal socket, target, fixed world position, projectile, other object); timing; lifetime; **end event** (what cancels it and where cleanup happens).

## 7. Stats and gameplay values (§ 5.7)

Per value: the evidenced original value, its source, and the current seed value. Values: level; health; focus; regeneration; damage output; defences and resistances; attack cadence; ability cooldowns; movement speed; turning behaviour; aggro range; assistance range; melee range; ranged range; collision size; body dimensions; pursuit distance; leash distance; reset behaviour; respawn time; experience; loot; encounter difficulty; cover values; AI configuration.

Preserve evidenced original values. A value changed to ease testing goes in a separate **test variant** table with its own template id (D-NM14), never over the original row.

## 8. Turning and locomotion

Rows from [registry/turning-humanoid.md](../registry/turning-humanoid.md) (NM-T03a) or [registry/turning-creatures.md](../registry/turning-creatures.md) (NM-T03b): body class; rotation rate; whether the whole mesh rotates or a part does; turn-in-place clips; the rotation rule for the body class (rotate whole pawn at RotationRate, rotate part only, never rotate, UNRESOLVED).

## 9. Aggro presentation

The NM-S02 row for this NPC's family: what the player sees and hears when the NPC enters combat (clip, sound, effect, health-bar colour), and whether this NPC differs from its family row.

## 10. Issues (§ 5.8)

The audit does not end as an inventory of missing features. One row per issue:

| Id | Issue | Evidence | Root cause | Required correction | Owning packet | Dependencies | Client change needed | Verification | Result |
|---|---|---|---|---|---|---|---|---|---|

`Result` is the observed outcome, or `not tested`. `Client change needed` follows D-NM29 (a maintainer decision, not a coder's).

The `Evidence` cell names the evidence class of the issue's evidence.

## 11. Contract C17 stages

Ten columns, each its own cell, in this order. A cell holds a date and a link to its evidence (a PR, a report, a lab result file, a tester's note), or `n/a` with the reason, or is blank. Never one combined label such as "done".

| Stage | Cell |
|---|---|
| 1 Research complete | |
| 2 Original asset verified | |
| 3 Original behaviour statically verified | |
| 4 Implementation complete | |
| 5 Automated tests passed | |
| 6 Offline package validation passed | |
| 7 Client patch successfully loaded | |
| 8 Deployed to the test environment | |
| 9 Actual gameplay observed | |
| 10 Manual UAT accepted | |

Stage 8 names the release tag and the deploy evidence. Stage 9 needs the original client and a lab result file or a tester's recording; CI, live-DB tests and pinning tests never fill it. Stage 10 needs a tester (Lomiada or the owner) and their words. A row whose stage 9 or 10 found unacceptable gameplay stays open whatever stages 1 to 8 say, and its issue becomes an NM-G05 cut.

## 12. Completion disposition

This field cannot be blank. Exactly one of:

- `Complete`: every issue row is closed and stages 1 to 10 are filled or `n/a` with a reason.
- `Open`: at least one issue row is open; list the ids.
- `Blocked`: name the blocker (a decision, a missing asset, a lab gate).
- `Known limitation`: only with the C15 conditions above; name the asset and every tree searched.
- `Excluded from combat`: only with the evidence that the NPC should not take part in combat (section 1).

Shared fixes are reused, but each is checked for this NPC's body and skeleton: a shared ability, skeleton or sound event does not by itself prove the presentation is right here.

## Open items

List what is unresolved, what was never tested, and which lab gates are owed. State `TEST ONLY / NOT TESTED LIVE` for anything not seen in the original client.
