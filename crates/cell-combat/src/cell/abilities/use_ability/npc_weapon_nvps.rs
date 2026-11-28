//! NY-22a: NPC phase sequences carry `getAmmoType=false` (NY-04 §2).
//!
//! `KIS-SA_Sing_Source` (584) and `KIS-SA_Burst_Source` (559) spawn the tracer
//! and impact only after `SeqAct_GetAmmoType`, which reads entity property 3.
//! NPCs never get property 3, so the chain stops. The `getAmmoType=false` NVP
//! on the `onSequence` sets the Kismet variable that makes both scripts skip
//! that node. STRONGLY INFERRED until NY-50.

use super::super::super::space_manager::SpaceManager;
use super::sequence::ability_sequence_args;

/// The NameValuePairs an NPC's phase sequences carry (NY-22a).
pub(in crate::cell::abilities) const NPC_WEAPON_NVPS: &[(&str, &str)] = &[("getAmmoType", "false")];

/// Pack `onSequence` like `ability_sequence_args`, with `nvps` written as
/// WSTRING name/value pairs before ViewType and InstanceId.
pub(in crate::cell::abilities) fn ability_sequence_args_with_nvps(
    sequence_id: i32,
    source_id: u32,
    target_id: i32,
    instance_id: i32,
    nvps: &[(&str, &str)],
) -> Vec<u8> {
    let mut seq_args = Vec::with_capacity(28 + nvps.len() * 16);
    seq_args.extend_from_slice(&sequence_id.to_le_bytes()); // KismetEventSetSeqID (sequence_id)
    seq_args.extend_from_slice(&(source_id as i32).to_le_bytes()); // SourceID
    seq_args.extend_from_slice(&target_id.to_le_bytes()); // TargetID
    seq_args.push(1); // PrimaryTarget = true
    seq_args.extend_from_slice(&0.0f32.to_le_bytes()); // ImpactTime
    seq_args.extend_from_slice(&(nvps.len() as u32).to_le_bytes()); // NameValuePairs count
    for (name, value) in nvps {
        crate::mercury::write_wstring(&mut seq_args, name);
        crate::mercury::write_wstring(&mut seq_args, value);
    }
    seq_args.push(0); // ViewType = KISMET_VIEW_Witness
    seq_args.extend_from_slice(&instance_id.to_le_bytes()); // InstanceId
    seq_args
}

/// The args for an ability phase: an NPC source adds `NPC_WEAPON_NVPS`, a
/// player source keeps the plain 26-byte layout.
pub(super) fn phase_sequence_args(
    space_mgr: &SpaceManager,
    sequence_id: i32,
    source_id: u32,
    target_id: i32,
    instance_id: i32,
) -> Vec<u8> {
    if is_npc(space_mgr, source_id) {
        ability_sequence_args_with_nvps(
            sequence_id,
            source_id,
            target_id,
            instance_id,
            NPC_WEAPON_NVPS,
        )
    } else {
        ability_sequence_args(sequence_id, source_id, target_id, instance_id)
    }
}

/// Same test as `sequence.rs`'s `is_npc`: an existing entity that is not a player.
fn is_npc(space_mgr: &SpaceManager, entity_id: u32) -> bool {
    space_mgr
        .get_entity(entity_id)
        .is_some_and(|e| !e.is_player)
}
