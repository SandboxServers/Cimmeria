---
name: staff-bolt-pfxdart-nm-c08
description: KIS-SA_Sing_Source tracer wiring - SetObject 1713 copies named object var pfxDart over the KD tracer before the Null gate; bolt speed is a literal 10000 UU/s; Sing_Target has no getAmmoType gate
metadata:
  type: reference
---

- `KIS-abilities_human.upk`, `KIS-SA_Sing_Source` (1-based exports): ComponentSlotData 785 writes the KD tracer into SeqVar_Object 3619 ('tracer'). Chain 726 -> Delay 886 (0.04) -> Delay 888 (sfx lead) -> SetObject 1713 (Target 3619, Value 3620 `pfxDart`) -> CompareObject 2362 (A 3619, B 3617 'Null'; only A != B) -> SpawnEmitter 2033 (ParticleSystem 3619, bone `Muzzle`). ORIGINAL CLIENT VERIFIED wiring.
- Nothing writes `pfxDart`: one var with that name, string not in SGW.exe, no seed NVP. Object NVPs exist (Deployable_Source var `tracer`, seed seq 1723 sends a VFX path), so the server can send `pfxDart`. Whether stock SetObject clears 3619 on an unset pfxDart was not read (NM-C12 R1).
- Bolt speed: SeqVar_Float 3049 = 10000.0, comment 'velocity', no VarName (no NVP override) = 100 m/s. 3050 = 0.04 s min particle life.
- `KIS-SA_Sing_Target` has no getAmmoType var; frame 2857 rewrites the hit key from a non-`Standard` ammo name + `Hit`. NY-22a's NVP does not reach it. The template `ammo_type` is never sent to the client (`templates.rs` select list), so which value property 3 holds on an NPC is UNRESOLVED (NM-C12 R2).
- Decode links with `kismet_extractor.extract_kismet_node(pkg, idx0, export, tile)`; link `target_op` values are 1-based.
- Detail: `docs/analysis/npc-combat-master/re/staff-projectile.md`. See [[weapon-source-kismet-ny04]], [[sing-target-gate-2368]].
