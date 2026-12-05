//! Cimmeria-side additions to `CookedDataKismetSeqEvent.pak` (category 1).
//!
//! `onSequence` carries only an integer `KismetEventSetSeqID`. The client turns
//! it into a Kismet script path through the `_<id>` entry in its own cooked
//! catalogue — **not** through the server's `sequences` table. So a new row in
//! `db/resources/Events/Seed/sequences.sql` has zero effect on a client until
//! the catalogue carries the matching entry; an id the client has never seen is
//! a silent no-op.
//!
//! Same trick as [`super::dialog_overrides`]: add the entry in memory at server
//! startup and bump the category's metadata, so a client holding the shipped
//! table is resynced (`versionInfoRequest` → `onVersionInfo(InvalidateAll)` →
//! one `resourceFragment` per entry → the version stamp, #840) and receives
//! it. New keys have reached clients this way since dialog 3996.
//!
//! # Never edit the PAK's `MetaData` version on disk
//!
//! Category 1 used to have no override list, so any version the client did not
//! already hold made `cimmeria_base_session::base::cooked_data::handle_version_info_request` answer
//! `invalidate_all = true` and push nothing. The client does not lazy-fetch: it
//! emptied its sequence table, persisted the empty table to
//! `Cache.en-US/CookedDataKismetSeqEvent.pak`, and no Kismet sequence played
//! afterwards (ring transports, ability effects, VO, doors). That happened on
//! 2026-09-20. Since #840 a mismatch resyncs the whole category, so the wipe
//! cannot recur on a current build; the rule stands because the on-disk PAK is
//! the file clients already hold, and additions belong in overrides.
//!
//! The emitted XML is byte-for-byte the shape of the entries already in this
//! category (QA-build style: SOAP namespaces, `KismetScriptName` / `EventID` /
//! `KismetEventSetSeqID` order), since those are what the client demonstrably
//! parses for this element type.
//!
//! Overrides can also carry NVPs (`KismetScriptNVPs`), the per-sequence
//! parameters a Kismet script reads. Shipped entry `_2822`
//! (`KIS-abilities_human.KIS-SA_Effect_Target`) is the reference shape: its
//! five NVP children sit between the opening tag and the closing tag.
//!
//! The Straegis Titan entries (sequences 3030-3034) are RECONSTRUCTED pairings
//! of original Titan assets (README F9, D-NX3). Their NVPs mirror the seeded
//! `sequences_nvp` rows in `db/resources/Events/Seed/straegis_titan_events.sql`.
//! The ScavDog bite (sequence 3100, NY-31, D-NY2) is the same kind of entry; its
//! NVPs mirror `db/resources/Events/Seed/scavdog_events.sql`.
//! The V2 creature entries (3120 onward) mirror creature_v2_events.sql (NR-27a, NR-27b).

/// One sequence the client must be able to resolve.
pub struct SequenceOverride {
    /// Cooked catalogue key (`_<sequence_id>`) and `sequences.sequence_id`.
    pub sequence_id: u32,
    /// `sequences.event_id`; 8000 / 8001 are ring Teleport Out / In.
    pub event_id: u32,
    /// Full object path of the Kismet sequence in a client package.
    pub kismet_script_name: &'static str,
    /// (Name, Value) pairs, emitted in this order as
    /// `<KismetScriptNVPs Value="{value}" Name="{name}"></KismetScriptNVPs>`,
    /// both attribute-escaped. Empty for the ring rigs.
    pub nvps: &'static [(&'static str, &'static str)],
}

/// The ring rig cloned onto the mission-688 Armory pad (region 33) by
/// `upk_patch`. The object only exists in a patched
/// `Castle_CellBlock-fffeffff.umap`; on an unpatched client the path does not
/// resolve and the sequence is a no-op.
const ARMORY_RING_RIG: &str =
    "Castle_Cellblock-fffeffff.Main_Sequence.Prefabs.GLB-RingTransporterBase_TC00_Pf0_Seq_0";

/// The nine Debug Area ring rigs in `Ihpet_Crater_Light-fff80002.umap` (world
/// 1300), in station order: Compound, Faction yard, AI slope, Arena rim, Arena
/// pit, Gallery west, Gallery east, Death yard (client patch
/// `011-debug-area-rings-fix`, DA-08), then Lineup (patch
/// `014-debug-area-lineup-ring`, cloned into 011's chunk, DA-11). All nine are
/// copies of region 3's rig, so each copy's root sequence took the next free
/// instance number under `Main_Sequence.Prefabs`: the first has no suffix, the
/// rest `_0` to `_7`. Seeded as event sets 13810-13818 in
/// `db/resources/Events/Seed/debug_area_ring_events.sql`.
pub const DEBUG_AREA_RING_RIGS: [&str; 9] = [
    "Ihpet_Crater_Light-fff80002.Main_Sequence.Prefabs.GLB-RingTransporterBase_TC00_Pf0_Seq",
    "Ihpet_Crater_Light-fff80002.Main_Sequence.Prefabs.GLB-RingTransporterBase_TC00_Pf0_Seq_0",
    "Ihpet_Crater_Light-fff80002.Main_Sequence.Prefabs.GLB-RingTransporterBase_TC00_Pf0_Seq_1",
    "Ihpet_Crater_Light-fff80002.Main_Sequence.Prefabs.GLB-RingTransporterBase_TC00_Pf0_Seq_2",
    "Ihpet_Crater_Light-fff80002.Main_Sequence.Prefabs.GLB-RingTransporterBase_TC00_Pf0_Seq_3",
    "Ihpet_Crater_Light-fff80002.Main_Sequence.Prefabs.GLB-RingTransporterBase_TC00_Pf0_Seq_4",
    "Ihpet_Crater_Light-fff80002.Main_Sequence.Prefabs.GLB-RingTransporterBase_TC00_Pf0_Seq_5",
    "Ihpet_Crater_Light-fff80002.Main_Sequence.Prefabs.GLB-RingTransporterBase_TC00_Pf0_Seq_6",
    "Ihpet_Crater_Light-fff80002.Main_Sequence.Prefabs.GLB-RingTransporterBase_TC00_Pf0_Seq_7",
];

/// Teleport Out / Teleport In for Debug Area station `n`: ids `10189 + 2n` and
/// `10190 + 2n`.
const fn debug_area_ring(n: usize, event_id: u32) -> SequenceOverride {
    SequenceOverride {
        sequence_id: 10189 + 2 * n as u32 + (event_id - 8000),
        event_id,
        kismet_script_name: DEBUG_AREA_RING_RIGS[n],
        nvps: &[],
    }
}

/// All Cimmeria-introduced sequences. Adding one:
///
///   1. Add the row to `db/resources/Events/Seed/sequences.sql` so the server's
///      catalogue (event sets, the ring FSM) agrees.
///   2. Add a `SequenceOverride` here so clients can resolve the id.
///
/// Ids must not collide with an entry the shipped PAK already has; the
/// `on_disk_kismet_sequence_pak_is_the_client_shipped_file` test enforces that.
pub const SEQUENCE_OVERRIDES: &[SequenceOverride] = &[
    SequenceOverride {
        sequence_id: 10187,
        event_id: 8000,
        kismet_script_name: ARMORY_RING_RIG,
        nvps: &[],
    },
    SequenceOverride {
        sequence_id: 10188,
        event_id: 8001,
        kismet_script_name: ARMORY_RING_RIG,
        nvps: &[],
    },
    debug_area_ring(0, 8000),
    debug_area_ring(0, 8001),
    debug_area_ring(1, 8000),
    debug_area_ring(1, 8001),
    debug_area_ring(2, 8000),
    debug_area_ring(2, 8001),
    debug_area_ring(3, 8000),
    debug_area_ring(3, 8001),
    debug_area_ring(4, 8000),
    debug_area_ring(4, 8001),
    debug_area_ring(5, 8000),
    debug_area_ring(5, 8001),
    debug_area_ring(6, 8000),
    debug_area_ring(6, 8001),
    debug_area_ring(7, 8000),
    debug_area_ring(7, 8001),
    debug_area_ring(8, 8000),
    debug_area_ring(8, 8001),
    // Straegis Titan (RECONSTRUCTED, README F9, D-NX3): NVPs as seeded in
    // straegis_titan_events.sql, in seed order.
    SequenceOverride {
        sequence_id: 3030,
        event_id: 1001,
        kismet_script_name: "KIS-abilities_human.KIS-SA_Effect_Source",
        nvps: &[
            ("pfx1", "Straegis-VFX.Str-TitanMelee"),
            ("sAnimOneShot", "DMelee_FINAL"),
            ("cAnimOneShot", "DMelee_FINAL"),
            ("useAnims", "1"),
        ],
    },
    SequenceOverride {
        sequence_id: 3031,
        event_id: 1001,
        kismet_script_name: "KIS-abilities_human.KIS-SA_Effect_Source",
        nvps: &[
            ("pfx1", "Straegis-VFX.Str-TitanRangedAttack"),
            ("sAnimOneShot", "DRAttack_FINAL"),
            ("cAnimOneShot", "DRAttack_FINAL"),
            ("useAnims", "1"),
        ],
    },
    SequenceOverride {
        sequence_id: 3032,
        event_id: 1001,
        kismet_script_name: "KIS-abilities_human.KIS-SA_Effect_Source",
        nvps: &[
            ("pfx1", "Straegis-VFX.Str-TitanCreateTasker"),
            ("sAnimOneShot", "CreateTasker"),
            ("cAnimOneShot", "CreateTasker"),
            ("useAnims", "1"),
        ],
    },
    SequenceOverride {
        sequence_id: 3033,
        event_id: 1001,
        kismet_script_name: "KIS-abilities_human.KIS-SA_Effect_Source",
        nvps: &[
            ("pfx1", "Straegis-VFX.Str-TitanDetonateTasker"),
            ("sAnimOneShot", "DentonateTasker_FINAL"),
            ("cAnimOneShot", "DentonateTasker_FINAL"),
            ("useAnims", "1"),
        ],
    },
    SequenceOverride {
        sequence_id: 3034,
        event_id: 1001,
        kismet_script_name: "KIS-abilities_human.KIS-SA_Effect_Source",
        nvps: &[
            ("pfx1", "Straegis-VFX.Str-TitanTransition"),
            ("sAnimOneShot", "DTransition"),
            ("cAnimOneShot", "DTransition"),
            ("useAnims", "1"),
        ],
    },
    // Titan damaged phase (NM-D34-79e-2, route R2): re-sent by the server; lifespan ends the loop.
    SequenceOverride {
        sequence_id: 3035,
        event_id: 2000,
        kismet_script_name: "KIS-abilities_human.KIS-SA_Effect_Target",
        nvps: &[
            ("pfx1", "Straegis-VFX.Str-TitanHeartD"),
            ("pfx1Socket", "Origin"),
            ("pfx1LifeSpan", "8.0"),
        ],
    },
    SequenceOverride {
        sequence_id: 3036,
        event_id: 2000,
        kismet_script_name: "KIS-abilities_human.KIS-SA_Effect_Target",
        nvps: &[
            ("pfx1", "Straegis-VFX.Str-TitanIdleD"),
            ("pfx1Socket", "Origin"),
            ("pfx1LifeSpan", "8.0"),
        ],
    },
    // ScavDog bite (NY-31, RECONSTRUCTED, D-NY2): NVPs as seeded in
    // scavdog_events.sql, in seed order.
    SequenceOverride {
        sequence_id: 3100,
        event_id: 1001,
        kismet_script_name: "KIS-abilities_human.KIS-SA_Effect_Source",
        nvps: &[
            ("sAnimOneShot", "sAttack1"),
            ("useAnims", "1"),
            ("pfx1", "VFX-ScavDog.VFX-Attack"),
            ("pfx1Socket", "Top"),
            ("sfx1", "mob_scav/s/attack"),
        ],
    },
    // Carnosaur Bite (NR-27a, RECONSTRUCTED, D-NY2): NVPs as seeded in
    // creature_v2_events.sql, in seed order.
    SequenceOverride {
        sequence_id: 3120,
        event_id: 1001,
        kismet_script_name: "KIS-abilities_human.KIS-SA_Effect_Source",
        nvps: &[("sAnimOneShot", "Attack1"), ("useAnims", "1")],
    },
    // Rhinolion Mob Strike (NR-27a, RECONSTRUCTED, D-NY2): NVPs as seeded in
    // creature_v2_events.sql, in seed order.
    SequenceOverride {
        sequence_id: 3121,
        event_id: 1001,
        kismet_script_name: "KIS-abilities_human.KIS-SA_Effect_Source",
        nvps: &[("sAnimOneShot", "Attack1"), ("useAnims", "1")],
    },
    // Lenny Mob Strike (NR-27b, RECONSTRUCTED, D-NY2): NVPs as seeded in
    // creature_v2_events.sql, in seed order.
    SequenceOverride {
        sequence_id: 3122,
        event_id: 1001,
        kismet_script_name: "KIS-abilities_human.KIS-SA_Effect_Source",
        nvps: &[("sAnimOneShot", "sMAttack1"), ("useAnims", "1")],
    },
    // Twilla Tree Mob Strike (NR-27b, RECONSTRUCTED, D-NY2): NVPs as seeded in
    // creature_v2_events.sql, in seed order.
    SequenceOverride {
        sequence_id: 3123,
        event_id: 1001,
        kismet_script_name: "KIS-abilities_human.KIS-SA_Effect_Source",
        nvps: &[("sAnimOneShot", "sMAttack1"), ("useAnims", "1")],
    },
    // Twilla Tree Drone Ranged (NR-27b, RECONSTRUCTED, D-NY2): NVPs as seeded in
    // creature_v2_events.sql, in seed order.
    SequenceOverride {
        sequence_id: 3124,
        event_id: 1001,
        kismet_script_name: "KIS-abilities_human.KIS-SA_Effect_Source",
        nvps: &[("sAnimOneShot", "sRAttack1"), ("useAnims", "1")],
    },
    // ScavDog and Lenny attacks through superAbilityGeneral (NM-C14a, D-NM28):
    // NVPs as seeded in creature_v2_events.sql, in seed order.
    SequenceOverride {
        sequence_id: 3134,
        event_id: 1001,
        kismet_script_name: "KIS-abilities_human.KIS-superAbilityGeneral",
        nvps: &[
            ("animMode", "1"),
            ("oneShotAnim", "sAttack1"),
            ("one_shot_anim", "sAttack1"),
        ],
    },
    SequenceOverride {
        sequence_id: 3135,
        event_id: 1001,
        kismet_script_name: "KIS-abilities_human.KIS-superAbilityGeneral",
        nvps: &[
            ("animMode", "1"),
            ("oneShotAnim", "sMAttack1"),
            ("one_shot_anim", "sMAttack1"),
        ],
    },
    // BattleWalker and hostile drone attacks through SA_Effect_Source (NM-C13a, NM-C13b):
    // NVPs as seeded in npc_master_events.sql, in seed order.
    // 3128 BattleWalker Drone Strike (MAttack).
    SequenceOverride {
        sequence_id: 3128,
        event_id: 1001,
        kismet_script_name: "KIS-abilities_human.KIS-SA_Effect_Source",
        nvps: &[("sAnimOneShot", "MAttack"), ("useAnims", "1")],
    },
    // 3129 BattleWalker Drone Ranged (RAttack1).
    SequenceOverride {
        sequence_id: 3129,
        event_id: 1001,
        kismet_script_name: "KIS-abilities_human.KIS-SA_Effect_Source",
        nvps: &[("sAnimOneShot", "RAttack1"), ("useAnims", "1")],
    },
    // 3130 hostile Malfunctioning Drone Ranged (Attack2).
    SequenceOverride {
        sequence_id: 3130,
        event_id: 1001,
        kismet_script_name: "KIS-abilities_human.KIS-SA_Effect_Source",
        nvps: &[("sAnimOneShot", "Attack2"), ("useAnims", "1")],
    },
    // Straegis Fighter attack through SA_Effect_Source (NM-D07): NVPs as seeded in npc_master_events.sql, in seed order.
    // 3142 Straegis Fighter Energy Shock (sBeamShoot).
    SequenceOverride {
        sequence_id: 3142,
        event_id: 1001,
        kismet_script_name: "KIS-abilities_human.KIS-SA_Effect_Source",
        nvps: &[("sAnimOneShot", "sBeamShoot"), ("useAnims", "1")],
    },
    // Staff Jaffa bolt through Sing_Source with pfxDart (NM-D10): NVPs as seeded in npc_master_events.sql.
    // 3154 Staff Jaffa Staff Auto Attack (pfxDart).
    SequenceOverride {
        sequence_id: 3154,
        event_id: 1001,
        kismet_script_name: "KIS-abilities_human.KIS-SA_Sing_Source",
        nvps: &[("pfxDart", "VFX-Weapons.Jaffa.WFX-SerpentStaffTracer")],
    },
    // Straegis Titan target beam through Beam_Source_Generic (NM-D13): NVPs as seeded in creature_v2_events.sql, in seed order.
    // 3125 Straegis Titan Ranged Attack (pfxBeam).
    SequenceOverride {
        sequence_id: 3125,
        event_id: 1001,
        kismet_script_name: "KIS-abilities_human.KIS-SA_Beam_Source_Generic",
        nvps: &[
            ("pfxBeam", "Straegis-VFX.Str-TitanRangedAttack"),
            ("abilityDelay", "0"),
        ],
    },
];

fn escape_xml_attr(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    for c in text.chars() {
        match c {
            '&' => out.push_str("&amp;"),
            '<' => out.push_str("&lt;"),
            '>' => out.push_str("&gt;"),
            '"' => out.push_str("&quot;"),
            '\'' => out.push_str("&apos;"),
            _ => out.push(c),
        }
    }
    out
}

/// Generate the `<COOKED_KISMET_EVENT_SEQUENCE>` entry for one override. The
/// NVP children, if any, sit between the opening tag's `>` and the closing tag.
pub fn generate_sequence_xml(ov: &SequenceOverride) -> Vec<u8> {
    let mut xml = format!(
        concat!(
            "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n",
            "<COOKED_KISMET_EVENT_SEQUENCE",
            " xmlns:SOAP-ENV=\"http://schemas.xmlsoap.org/soap/envelope/\"",
            " xmlns:SOAP-ENC=\"http://schemas.xmlsoap.org/soap/encoding/\"",
            " xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\"",
            " xmlns:xsd=\"http://www.w3.org/2001/XMLSchema\"",
            " xmlns:CookedData1=\"SGW\"",
            " KismetScriptName=\"{}\" EventID=\"{}\" KismetEventSetSeqID=\"{}\">",
        ),
        escape_xml_attr(ov.kismet_script_name),
        ov.event_id,
        ov.sequence_id,
    );
    for (name, value) in ov.nvps {
        xml.push_str(&format!(
            "<KismetScriptNVPs Value=\"{}\" Name=\"{}\"></KismetScriptNVPs>",
            escape_xml_attr(value),
            escape_xml_attr(name),
        ));
    }
    xml.push_str("</COOKED_KISMET_EVENT_SEQUENCE>");
    xml.into_bytes()
}

#[cfg(test)]
#[path = "sequence_overrides_tests.rs"]
mod tests;
