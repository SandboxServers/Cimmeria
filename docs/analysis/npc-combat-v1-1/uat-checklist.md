# NPC combat V1.1: lab UAT checklist (NX-19)

Type: campaign checklist. Audience: the owner's watch session and the NX-30 lab run. Ledger: [README.md](README.md). Packets: [work-packets-w2-w5.md](work-packets-w2-w5.md). Kit: [kit-spec.md](kit-spec.md) (NX-10). Evidence: [evidence-registry.md](evidence-registry.md).

Each row carries the expected result (from the kit spec), the server evidence (a live-DB test or a log event), the client evidence (filled in the lab, never before), the evidence class, the screenshot beat (D-NX7) and the owner sign-off box. Nothing here is observed yet: the "Client evidence" column stays empty until the lab run.

Evidence classes follow the kit spec: ORIGINAL CLIENT VERIFIED, RECONSTRUCTED, STRONGLY INFERRED, UNRESOLVED (G-number) and NOT VERIFIED (G-number).

## Set-up

- **World:** `DebugArea` (the lab's world name). **Account:** the lab's GM account (access level 2, GameMaster). The client's `/` console is available; the server's `.`-console is the GM console.
- **Titan:** `DebugArea_NT_Titan`, Debug Area spawn 14320, set 360, loot table 40 (item 2041). See [debug-area.md](../../content/debug-area.md).
- **Kill path:** select the Titan (click it), then run the client's `/gmkilltarget` slash command (cell method `gmKillTarget`, index 190, GM-gated, NPC-only). The stock command sends `TargetId -1` even when given an id, and the server then kills the selected target, so an unselected Titan gives "select an NPC first". The lab's GM account holds it, so the drill clone of template 1390 is not built. A GM kill does not pass through the 50% phase: T5 needs real damage.
- **Lab gotchas (V1 W4):**
  - `/gmsethealth` fails. Refill health by dying and Release.
  - Stand 4-6 m off targets.
  - The driver reads chat unless the call has `image: true`; use `lab_screenshot` with `image: true` for every beat below.
- **Extra NVP (NY-22a):** every NPC phase onSequence carries getAmmoType=false. It is expected, not a defect. The phase transition (sequence 3034) does not carry it.

## A. Titan rows

| # | Row | Expected | Server evidence | Client evidence | Class | Shot | Owner |
|---|---|---|---|---|---|---|---|
| T1 | Idle | The Titan stands idle, casts nothing and does not aggro until a player enters its 18 m aggro radius. | No cast event before aggro. | | CURRENT CIMMERIA IMPLEMENTATION (default 18 m aggro radius, 4 m vertical band) | none | [ ] |
| T2 | Aggro | The Titan aggroes on a player inside 18 m and turns to face them. | NPC aggro log; `live_db_titan_fights_with_its_own_kit`. | | RECONSTRUCTED | aggro | [ ] |
| T3 | Melee | Ability 3500 Titan Melee (`-300F -30H`, cooldown 3 s, 7.2 m from the centre, NX-32c). Sequence 3030, `DMelee_FINAL`. Stand within 7.2 m of the Titan's centre; see L8. | `live_db_titan_melee_in_reach_ranged_outside` (first cast 3500 at 2 m); `live_db_titan_sends_its_sequences` (sequence 3030). | | RECONSTRUCTED (numbers, kit); STRONGLY INFERRED (sequence pairing) | each cast | [ ] |
| T4 | Ranged | Ability 3501 Ranged Attack (`-250F -25H`, cooldown 4 s, 30 m). Sequence 3031, `DRAttack_FINAL`. Beam aim is L4. | `live_db_titan_melee_in_reach_ranged_outside` (first cast 3501 at 12 m); sequence 3031 has no test, read it from the packet tap. | | RECONSTRUCTED | each cast | [ ] |
| T5 | 50% transition | At `health * 2 <= max_health` the Titan switches from `S` to `D` once. Sequence 3034 `DTransition` plays. | `creature_stance_changed` with `from S`, `to D`, `cause health_below_50`; `live_db_titan_holds_tasker_until_half_health`; `titan_switches_phase_once_at_half_health`. | | RECONSTRUCTED (threshold, D-NX6); STRONGLY INFERRED (D systems) | 50% health | [ ] |
| T6 | Create tasker | Ability 3502 runs only when no tasker is live. Sequence 3032 `CreateTasker` plays on the Titan. The point is marked under the target. | `tasker_created` log line. | | RECONSTRUCTED | each cast | [ ] |
| T7 | Detonate tasker | Ability 3503 runs only once the tasker is 4.6 s old. Sequence 3033 plays. Every alive player within 8 m (horizontal) takes effect 9174 (`-400F -40H`). The tasker then clears. | `tasker_detonated` with `targets_hit` (the count of players hit). Each player hit loses 40 health and 400 focus (seed effect 9174: `RangedPhysicalDamage`, NVPs 484 and 485); read the health stat and the combat log, not only `targets_hit`. A second client (p2) stands more than 8 m from the marked point and loses nothing; `targets_hit` equals the number of players inside 8 m. | | RECONSTRUCTED (radius, timing, damage, D-NX5) | each cast | [ ] |
| T8 | Hit | A player hit by 3500, 3501 or 9174 loses health as the effect says. The combat log names the ability. | Damage event with ability 3500-3503 or effect 9174. | | ORIGINAL CLIENT VERIFIED (fallback text); RECONSTRUCTED (numbers) | hit | [ ] |
| T9 | Death | The Titan dies at zero health and the tasker clears. | Death event; `creature_stance_changed` with `cause death` if the phase was `D`; `phase_resets_on_leash_and_death` in `npc_ai/titan/tests.rs`. | | RECONSTRUCTED | death | [ ] |
| T10 | Respawn | The Titan respawns at spawn 14320 in phase `S` with no tasker. | Spawn log; phase reset to `S`; `cause leash_reset` or `death` as applicable. | | RECONSTRUCTED | none | [ ] |
| T11 | Loot | Killing the Titan drops item 2041 from table 40, on spawn 14320 only. | `live_db_titan_loot_table`. | | RECONSTRUCTED (the link, D-NX8) | none | [ ] |

## B. Kit-spec limitations (own rows, graded as observed)

These are accepted for V1.1 (kit spec § 7). Grade what the lab shows; do not treat a limitation as a failure of T1-T11.

| # | Limitation | Expected (accepted) | Server evidence | Client evidence | Class | Shot | Owner |
|---|---|---|---|---|---|---|---|
| L1 | Melee reach | Melee reach is measured from the Titan's centre and is 7.2 m (3 m plus the 4.2 m physics half-width, F8; NX-32c). A player touching the Titan is inside reach and gets 3500; 3501 is for players beyond 7.2 m. | Cast choice when a player stands at touching distance. | | RECONSTRUCTED (F8); STRONGLY INFERRED (NX-32c reach; lab check owed in L3-T) | touch range | [ ] |
| L2 | "<Unknown Ability>" in the combat log | Before NX-32b: no combat-log line for 3500-3503, not "<Unknown Ability>" (NX-32a, STRONGLY INFERRED). With NX-32b served: the ability names appear. TEST ONLY / NOT TESTED LIVE; graded in L3-T and L3-B. | Combat log text. | | ORIGINAL CLIENT VERIFIED (the fallback text exists, NX-08); STRONGLY INFERRED (NX-32a: not reached for an uncached id) | hit | [ ] |
| L3 | Tasker has no ground marker | Only `CreateTasker` plays, on the Titan. Nothing marks the point on the ground. | Sequence 3032 only. | | RECONSTRUCTED (kit § 7.3) | each cast | [ ] |
| L4 | Beam aim | The ranged beam may not aim at the target: `Str-TitanRangedAttack` has a `beamtarget` parameter the NVPs cannot set. | Sequence 3031 NVPs. | | UNRESOLVED (lab, NX-30) | each cast | [ ] |
| L5 | `DIdle1` selection | No server message picks an idle, so the client may never select `DIdle1`. | Idle sequences seen in T1. | | UNRESOLVED (lab, NX-30) | none | [ ] |
| L6 | `D` sequences in phase `S` | Both attacks play their `D` sequences in either phase (F11). | Sequences 3030 and 3031 in phase `S`. | | RECONSTRUCTED (F11) | each cast | [ ] |
| L7 | Sound | No sound is checked. | None. | | UNRESOLVED (G2); NOT VERIFIED (G3) | none | n/a (sound NOT VERIFIED, G3) |
| L8 | Ranged band hold (D-NY13, NY-26) | While 3501-3503 cool down, the Titan holds its ranged band instead of closing to its 7.2 m melee reach. To see 3500, stand within 7.2 m of the Titan's centre. | Titan position over time while 3501 cools. | | RECONSTRUCTED (D-NY3); decided (D-NY13, 2026-11-28) | hold band | [ ] |

## C. Horden rows

| # | Row | Expected | Server evidence | Client evidence | Class | Shot | Owner |
|---|---|---|---|---|---|---|---|
| H1 | Rendering | Horden (template 983) renders in Debug Area with its model. | Spawn log for Horden in Debug Area. | | RECONSTRUCTED (setup) | one | [ ] |
| H2 | Invisible 983 Bite | The 983 Bite lands damage on a player with no attack animation on the client. | Damage event for Bite 983. | | UNRESOLVED (attack animation) | one | [ ] |

## D. Effect 9174 (NX-16 follow-up)

Effect 9174 (`-400F -40H`, Tasker Blast) is applied by the tasker code only, through `apply_damage_to_target`. NX-16 deferred its own test of it to this checklist. The tasker row T7 is its lab check: the damage lands on each player inside 8 m and on no one outside. Effect 9174 is in no ability's `effect_ids`, so a cast of 3503 alone does not show it without the tasker code. This is the only check that runs the seeded 9174 (script and NVPs) through the damage path: the cast tests use an in-memory 9174.

## E. Screenshot beats (D-NX7)

`lab_screenshot` with `image: true` at: aggro (T2), each cast of 3500-3503 (T3, T4, T6, T7), 50% health (T5) and death (T9). Horden takes one beat (H1).

## F. Owner watch session

The owner signs off the rows that match what was watched, by ticking the box in the Owner column. Rows left unticked after the session are open.