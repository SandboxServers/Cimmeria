//! NY-22a: an NPC's phase `onSequence` carries the `getAmmoType=false` NVP;
//! a player's stays the 26-byte layout.

use super::super::npc_weapon_nvps::{
    ability_sequence_args_with_nvps, phase_sequence_args, NPC_WEAPON_NVPS,
};
use super::super::sequence::ability_sequence_args;
use super::sequence::{scene, NPC, SHOOTER};

/// A little-endian u32 at byte offset `at`.
fn u32_at(b: &[u8], at: usize) -> u32 {
    u32::from_le_bytes(b[at..at + 4].try_into().unwrap())
}

/// A WSTRING body as the wire writes it: a u32 char count, then UTF-16LE.
fn wstring(s: &str) -> Vec<u8> {
    let mut out = (s.chars().count() as u32).to_le_bytes().to_vec();
    out.extend(s.encode_utf16().flat_map(u16::to_le_bytes));
    out
}

#[test]
fn no_nvps_packs_the_plain_layout_byte_for_byte() {
    assert_eq!(
        ability_sequence_args_with_nvps(0x0102_0304, 7, -1, 42, &[]),
        ability_sequence_args(0x0102_0304, 7, -1, 42)
    );
}

#[test]
fn an_npc_phase_sequence_carries_get_ammo_type_false() {
    let mgr = scene();

    let b = phase_sequence_args(&mgr, 15, NPC, -1, 42);

    assert_eq!(b.len(), 66, "26 base bytes + (4 + 22) + (4 + 10)");
    assert_eq!(u32_at(&b, 17), 1, "one NVP pair");
    let mut pair = wstring("getAmmoType");
    pair.extend(wstring("false"));
    assert_eq!(&b[21..21 + pair.len()], pair.as_slice());
    let mut tail = vec![0u8]; // ViewType = KISMET_VIEW_Witness
    tail.extend_from_slice(&42i32.to_le_bytes()); // InstanceId
    assert_eq!(
        &b[61..66],
        tail.as_slice(),
        "the last 5 bytes are view and instance"
    );
    assert_eq!(NPC_WEAPON_NVPS, &[("getAmmoType", "false")]);
}

#[test]
fn a_player_phase_sequence_keeps_the_26_byte_layout() {
    let mgr = scene();

    let b = phase_sequence_args(&mgr, 15, SHOOTER, -1, 42);

    assert_eq!(b, ability_sequence_args(15, SHOOTER, -1, 42));
    assert_eq!(b.len(), 26);
}
