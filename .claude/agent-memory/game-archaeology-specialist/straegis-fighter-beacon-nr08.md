# Straegis Fighter and Beacon, hostile NPC evidence (NR-08)

- Fighter package (`MOB_StraegisFighter.upk`): AnimSet `Generic` has 25 sequences, including `sEmitAura`, `sBeamShoot`, `sSkySummon`, `sReTask`, `sKnockdown{Begin,End,Idle}` and `sDeath1`. ORIGINAL CLIENT VERIFIED.
- Fighter BodyComponent has 11 ComponentKismetData objects: `Death_MOB_StraegisFighter`, five `STR-HandToHand_Melee_*` and five `STR-Sing_Beam_*`. No BodyParticles, no BodySounds. ORIGINAL CLIENT VERIFIED.
- Beacon package (`MOB_StraegisBeacon.upk`): AnimSet `Beacon_Anim` has 10 sequences (`Activate`, `Deactivate_*`, `Wakeup_*`, `Hit`, `Idle`, `sDeath1`). No aura, beam or summon sequence. ORIGINAL CLIENT VERIFIED.
- Seed rows: 3472 is the Beacon's only seeded attack (ranged Single Shot, effect 5261, no event set); 2826 and 3491/3493/3495-3497 are Summon Straegis self-casts; 3492 is Revive; 3494 has no row. Pet kit 1156/2847/1240 has no damage payload. Open: stance binding.
- Correction (NR-34r, 2026-11-28): 3472 is NOT an attack. 3464-3472 (`MS022_081121_Str-*`) are VFX hook templates (self, cooldown 0, no NVPs) that pair by name with event sets 1501-1509; the seed lost the links. The client has no Beacon attack; lore makes it a relay for Fighters. `Str-StraegisBeacon00` has no particle parameter; only `Str-BeaconWake*Beam` (unreferenced anywhere) can aim via `beamtarget`. Cooked effects never carry NVPs, so missing damage there proves nothing.
- Doc: `docs/reverse-engineering/findings/straegis-fighter-beacon-hostile.md`; spec `docs/analysis/npc-combat-v2/worknotes/NR-34r.md`.
