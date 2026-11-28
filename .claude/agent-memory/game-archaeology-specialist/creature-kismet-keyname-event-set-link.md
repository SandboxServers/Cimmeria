---
name: creature-kismet-keyname-event-set-link
description: How a creature body's Kismet hook links to an ability (KeyName appears to match event-set NVP beamWeapon/hitDamage); PRU 221->802/803 chain; Android borrows HF_Animation.Relaxed (NR-06, 2026-11-28)
metadata:
  type: project
---

A BodyComponent's `ComponentKismetData.KeyName` appears to correspond by name to the event set's NVPs in `CookedDataKismetSetEvent.pak` (inferred from exact-value matches; the client-side lookup was not traced). On the source side the NVP is `beamWeapon=<KeyName>` (`KIS-SA_Beam_Source`); on the target side it is `hitDamage=<KeyName>` (`KIS-SA_Sing_Target`). SequenceEvent 2 is the attack hook; 7, 8, 9 and 10 are hit, crit, crit2x and glance; 15 is death. To pair a creature with an ability, grep the pak for its KeyNames.

- PRU flyer (`MOB_CA_DroneTank.BS_MOB_DroneFlyer`, templates 4 and 145). Ability set 2 holds 221 Energy Shock, with seed event set 802 (`beamWeapon=EnergyShock`). Its effect 264 has set 803 (`hitDamage=EnergyShock`). Both match `Mul_CA-*EnergyShock` on `MOB_DroneFlyer00`. The flyer has no attack animation; its attack is the Kismet beam.
- The `singBeamContinued` key in the Goa'uld drone package's local Kismet (body attachment unconfirmed) matches sets 1055/1072, and the flyer's `Stasis` key matches 723. No seeded ability uses any of these three sets.
- `AN_Android` has only an empty `AnimSet` stub. Its stance borrows the import `HF_Animation.Relaxed`.
- `upk_info --properties` stops at a raw `ActiveChildIndex` on `MOB_Goauld_Drone00` (cause not established; the same property decodes on `MOB_AncientDrone_BC`).

**Why:** cooked abilities have no event-set or creature field, and creature packages name no abilities. This name match is the only client-side link between them.
**How to apply:** for any NR-style creature pairing, read the body's KismetData first. Full doc: `docs/reverse-engineering/findings/mechanical-and-other-creature-assets.md`. See [[scavdog-combat-assets-nc05]].
