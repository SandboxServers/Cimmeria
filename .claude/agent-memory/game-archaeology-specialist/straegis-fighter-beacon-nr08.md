# Straegis Fighter and Beacon, hostile NPC evidence (NR-08)

- Fighter package (`MOB_StraegisFighter.upk`): AnimSet `Generic` has 25 sequences, including `sEmitAura`, `sBeamShoot`, `sSkySummon`, `sReTask`, `sKnockdown{Begin,End,Idle}` and `sDeath1`. ORIGINAL CLIENT VERIFIED.
- Fighter BodyComponent has 11 ComponentKismetData objects: `Death_MOB_StraegisFighter`, five `STR-HandToHand_Melee_*` and five `STR-Sing_Beam_*`. No BodyParticles, no BodySounds. ORIGINAL CLIENT VERIFIED.
- Beacon package (`MOB_StraegisBeacon.upk`): AnimSet `Beacon_Anim` has 10 sequences (`Activate`, `Deactivate_*`, `Wakeup_*`, `Hit`, `Idle`, `sDeath1`). No aura, beam or summon sequence. ORIGINAL CLIENT VERIFIED.
- Open: stance binding on a non-pet body (UNRESOLVED); rows 2826, 3472 and 3491-3497 (3492 is `Revive`, so the range is not one family).
- Doc: `docs/reverse-engineering/findings/straegis-fighter-beacon-hostile.md`.
