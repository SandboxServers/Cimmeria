//! `020-nm-titan-heart`: the Straegis Titan's Heart, Base and Idle effects
//! (NM-K04). One op on `MOB_StraegisTitan.upk`, stock start, no alternatives.
//! Two sockets go under mesh export 40 and three `BodyParticles` entries are
//! appended to `BodyVisuals[0]` of `MOB_StraegisTitan00` (export 32). These
//! tests read the committed zip and the two edit files; the last one, ignored,
//! applies the zip to a scratch copy of a stock client.

use std::collections::HashSet;
use std::path::Path;

use cimmeria_upk::properties::{parse_tagged_properties_strict, PropValue, TaggedProperty};
use cimmeria_upk::{NameEntry, Package};

use crate::debug_area_rings_tests::{bsdiff_blocks, entry, recipe};
use crate::recipe::Transform;

const ID: &str = "020-nm-titan-heart";
const TITAN_PATH: &str = "Working/SGWGame/CookedPC/Packages/Character/MOB_StraegisTitan.upk";
const STOCK_SHA256: &str = "c453d28597a9b202323ab34b2d24c0a09c3583cf84c54cb1c5e10d14136f80cf";
/// `MOB_StraegisTitan` export numbers (1-based object refs).
const MESH: usize = 40;
const BODY: usize = 32;

/// Today the extra block is 131 compressed bytes and the delta 924 bytes.
/// The bound is 131 rounded up to the next 64.
const EXTRA_BOUND: i64 = 192;

fn props(data: &[u8], at: usize, names: &[NameEntry]) -> (Vec<TaggedProperty>, usize) {
    parse_tagged_properties_strict(data, at, names).expect("property list closes with None")
}

fn prop<'a>(list: &'a [TaggedProperty], name: &str) -> &'a TaggedProperty {
    list.iter()
        .find(|p| p.name == name)
        .unwrap_or_else(|| panic!("no property {name}"))
}

fn text(value: &PropValue) -> &str {
    match value {
        PropValue::Name(s) | PropValue::Str(s) => s.as_str(),
        other => panic!("not a name or string: {other:?}"),
    }
}

fn thousands(n: usize) -> String {
    let digits = n.to_string();
    let mut out = String::new();
    for (i, c) in digits.chars().enumerate() {
        if i > 0 && (digits.len() - i).is_multiple_of(3) {
            out.push(',');
        }
        out.push(c);
    }
    out
}

fn edit_file(name: &str) -> serde_json::Value {
    let path = Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../../data/client-patches/020-nm-titan-heart/edits")
        .join(name);
    serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap()
}

#[test]
fn committed_k04_patches_the_stock_titan_package_once() {
    let (r, z) = recipe(ID);
    assert_eq!(r.ops.len(), 1, "{r:?}");
    let op = &r.ops[0];
    assert_eq!(op.target, TITAN_PATH);
    assert_eq!(op.sources.len(), 1, "{op:?}");
    let src = &op.sources[0];
    assert_eq!(src.path, TITAN_PATH);
    assert_eq!(src.transform, Transform::UpkNormalize);
    assert_eq!(src.output_of, None);
    assert_eq!(src.sha256, STOCK_SHA256);
    assert!(op.alternatives.is_empty(), "{op:?}");
    assert_ne!(op.result_sha256, STOCK_SHA256);
    assert_eq!(z.len(), 2);
}

/// The no-CME-bytes rule, as far as a committed zip can show it. The extra
/// block is the only part of the delta not derived from a source, so it is
/// where verbatim package bytes would show up. Its size is pinned here.
#[test]
fn committed_k04_delta_carries_no_package_bytes() {
    let (r, mut z) = recipe(ID);
    let delta = entry(&mut z, &r.ops[0].delta);
    let (_, _, extra, _) = bsdiff_blocks(&delta);
    assert!(
        extra <= EXTRA_BOUND,
        "extra block is {extra} compressed bytes"
    );
    assert!(delta.len() < 64 * 1024, "delta is {} bytes", delta.len());
}

#[test]
fn the_k04_edit_files_name_the_three_original_systems() {
    fn field<'a>(item: &'a serde_json::Value, name: &str) -> &'a serde_json::Value {
        let fields = item.as_array().unwrap();
        &fields.iter().find(|f| f["name"] == name).unwrap()["value"]
    }

    let edits = edit_file("MOB_StraegisTitan.json");
    let sockets = &edits[0];
    assert_eq!(sockets["export"], 40);
    assert_eq!(sockets["name"], "Sockets");
    assert_eq!(
        sockets["value"]["ObjectArrayAppend"],
        serde_json::json!(["@TitanHeartSocket", "@TitanBaseSocket"])
    );

    let body = &edits[1];
    assert_eq!(body["export"], 32);
    assert_eq!(body["name"], "BodyVisuals");
    let element = &body["value"]["StructArrayElement"];
    assert_eq!(element["index"], 0);
    let particles = &element["fields"][0];
    assert_eq!(particles["name"], "BodyParticles");
    let items = particles["value"]["StructArrayAppend"]["elements"]
        .as_array()
        .unwrap();
    let mut system_names = Vec::new();
    let mut socket_names = Vec::new();
    for item in items {
        let import = &field(item, "ParticleSystem")["Import"];
        assert_eq!(import["package"], "Straegis-VFX");
        system_names.push(import["name"].as_str().unwrap().to_string());
        socket_names.push(
            field(item, "SocketName")["Str"]
                .as_str()
                .unwrap()
                .to_string(),
        );
    }
    assert_eq!(
        system_names,
        ["Str-TitanHeart", "Str-TitanBase", "Str-TitanIdle"]
    );
    assert_eq!(socket_names, ["Heart", "Base", "Heart"]);

    let spec = edit_file("MOB_StraegisTitan.spec.json");
    let spec = spec.as_array().unwrap();
    assert_eq!(spec.len(), 2);
    let want = [
        ("TitanHeartSocket", "Heart", "Bone_Heart"),
        ("TitanBaseSocket", "Base", "Origin"),
    ];
    for (s, (name, socket, bone)) in spec.iter().zip(want) {
        assert_eq!(s["name"], name);
        assert_eq!(s["class"], "SkeletalMeshSocket");
        assert_eq!(s["outer"], 40);
        assert_eq!(s["archetype"], 0);
        assert_eq!(s["object_flags"], 1970324836974592u64);
        let list = s["body"]["Properties"].as_array().unwrap();
        assert_eq!(list[0]["value"]["Name"], socket);
        assert_eq!(list[1]["value"]["Name"], bone);
    }
}

#[test]
fn the_readme_states_the_committed_k04_zip_and_result_hashes() {
    use sha2::{Digest, Sha256};
    let dir = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../data/client-patches");
    let readme = std::fs::read_to_string(dir.join("README.md")).unwrap();
    let zip = std::fs::read(dir.join(format!("{ID}.zip"))).unwrap();
    let zip_sha: String = Sha256::digest(&zip)
        .iter()
        .map(|b| format!("{b:02x}"))
        .collect();
    let (r, _) = recipe(ID);
    for (what, value) in [
        ("020 zip sha256", zip_sha),
        ("020 zip size", thousands(zip.len())),
        ("020 result sha256", r.ops[0].result_sha256.clone()),
        ("stock MOB_StraegisTitan sha256", STOCK_SHA256.to_string()),
    ] {
        assert!(
            readme.contains(&value),
            "data/client-patches/README.md does not state the {what} ({value}); \
             update it with the zip, or the zip is not the one the README describes"
        );
    }
}

/// Manual check against a stock client: `SGW_STOCK_CLIENT` = the install root.
/// Only a scratch copy of `MOB_StraegisTitan.upk` is patched. Without the
/// variable, or without the file, the test returns early. Run with
///   cargo test -p cimmeria-patchset real_client_titan_heart -- --ignored --nocapture
#[test]
#[ignore = "needs a stock client; see the comment"]
fn real_client_titan_heart() {
    let Some(client) = std::env::var_os("SGW_STOCK_CLIENT") else {
        eprintln!("SGW_STOCK_CLIENT is not set; skipping");
        return;
    };
    let stock_file = Path::new(&client).join(TITAN_PATH);
    if !stock_file.is_file() {
        eprintln!("{} is absent; skipping", stock_file.display());
        return;
    }
    let tree = tempfile::tempdir().unwrap();
    let to = tree.path().join(TITAN_PATH);
    std::fs::create_dir_all(to.parent().unwrap()).unwrap();
    std::fs::copy(&stock_file, &to).unwrap();
    let zip = Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../../data/client-patches/020-nm-titan-heart.zip");
    let report = crate::apply(&zip, tree.path(), &mut |_| {}).unwrap();
    assert_eq!(report.rebuilt, vec![TITAN_PATH.to_string()]);
    let (r, _) = recipe(ID);
    let rebuilt = std::fs::read(&to).unwrap();
    assert_eq!(crate::sha256_hex(&rebuilt), r.ops[0].result_sha256);
    let again = crate::apply(&zip, tree.path(), &mut |_| {}).unwrap();
    assert_eq!(again.already_current, vec![TITAN_PATH.to_string()]);

    let stock = Package::open(&stock_file).unwrap();
    let pkg = Package::open(&to).unwrap();
    let flags_41 = pkg.exports[40].object_flags;

    // Mesh ref 40: two sockets appended after the stock ones.
    let mesh_data = pkg.read_export_data(&pkg.exports[MESH - 1]).unwrap();
    let stock_mesh = stock.read_export_data(&stock.exports[MESH - 1]).unwrap();
    let (mesh, _) = props(&mesh_data, 4, &pkg.names);
    let (stock_mesh_props, _) = props(&stock_mesh, 4, &stock.names);
    let refs = object_refs(&array_of(&mesh, "Sockets"));
    let stock_refs = object_refs(&array_of(&stock_mesh_props, "Sockets"));
    assert_eq!(refs.len(), stock_refs.len() + 2);
    for (r, (socket, bone)) in refs[refs.len() - 2..]
        .iter()
        .zip([("Heart", "Bone_Heart"), ("Base", "Origin")])
    {
        let export = &pkg.exports[*r as usize - 1];
        assert_eq!(pkg.export_class_name(export), "SkeletalMeshSocket");
        assert_eq!(export.object_flags, flags_41);
        let data = pkg.read_export_data(export).unwrap();
        let (list, _) = props(&data, 4, &pkg.names);
        assert_eq!(text(&prop(&list, "SocketName").value), socket);
        assert_eq!(text(&prop(&list, "BoneName").value), bone);
    }

    // BodyComponent ref 32: NetIndex only, so props start at +4, no tail.
    assert!(!cimmeria_upk::patcher::layout::has_template_prefix(
        "BodyComponent"
    ));
    let data = pkg.read_export_data(&pkg.exports[BODY - 1]).unwrap();
    let stock_data = stock.read_export_data(&stock.exports[BODY - 1]).unwrap();
    assert_eq!(data[..4], stock_data[..4]);
    let (top, top_end) = props(&data, 4, &pkg.names);
    assert_eq!(top_end, data.len());
    assert_eq!(top.len(), 1, "{top:?}");
    assert_eq!(top[0].name, "BodyVisuals");
    let (stock_top, _) = props(&stock_data, 4, &stock.names);
    let visuals = match &top[0].value {
        PropValue::Array(bytes) => bytes,
        other => panic!("BodyVisuals is {other:?}"),
    };
    assert_eq!(visuals[..4], 1i32.to_le_bytes());
    let (elem, elem_end) = props(visuals, 4, &pkg.names);
    assert_eq!(elem_end, visuals.len());
    let stock_visuals = array_of(&stock_top, "BodyVisuals");
    let (stock_elem, _) = props(&stock_visuals, 4, &stock.names);
    assert_eq!(names(&elem), names(&stock_elem));
    for p in elem.iter().filter(|p| p.name != "BodyParticles") {
        let same = stock_elem.iter().find(|s| s.name == p.name).unwrap();
        assert_eq!(
            format!("{:?}", p.value),
            format!("{:?}", same.value),
            "{}",
            p.name
        );
    }
    let particles = match &prop(&elem, "BodyParticles").value {
        PropValue::Array(bytes) => bytes,
        other => panic!("BodyParticles is {other:?}"),
    };
    assert_eq!(particles[..4], 3i32.to_le_bytes());
    let mut pos = 4;
    let mut items = Vec::new();
    for _ in 0..3 {
        let (item, end) = props(particles, pos, &pkg.names);
        items.push(item);
        pos = end;
    }
    assert_eq!(pos, particles.len());
    let want = [
        ("Heart", "Str-TitanHeart"),
        ("Base", "Str-TitanBase"),
        ("Heart", "Str-TitanIdle"),
    ];
    for (item, (socket, system)) in items.iter().zip(want) {
        assert_eq!(
            names(item),
            [
                "BodySlot",
                "SocketName",
                "ParticleSystem",
                "bHidden",
                "InstanceParameters"
            ]
        );
        assert_eq!(text(&prop(item, "SocketName").value), socket);
        let PropValue::Object(r) = prop(item, "ParticleSystem").value else {
            panic!("ParticleSystem is not an object");
        };
        assert!(r < 0, "ParticleSystem ref {r} is not an import");
        let path = pkg.resolve_object_path(r);
        assert!(path.ends_with(system), "{path}");
        assert!(path.contains("Straegis-VFX"), "{path}");
    }

    // No CME bytes: no 64-byte run of the stock package is in the zip's delta.
    let (r, mut z) = recipe(ID);
    let delta = entry(&mut z, &r.ops[0].delta);
    let stock_bytes = std::fs::read(&stock_file).unwrap();
    let runs: HashSet<&[u8]> = delta.windows(64).collect();
    assert!(
        !stock_bytes.windows(64).any(|w| runs.contains(w)),
        "a 64-byte run of the stock package is in the zip"
    );
}

/// The named array property's bytes.
fn array_of(list: &[TaggedProperty], name: &str) -> Vec<u8> {
    match &prop(list, name).value {
        PropValue::Array(bytes) => bytes.clone(),
        other => panic!("{name} is {other:?}"),
    }
}

/// The object refs of an `ObjectArray` property: a count, then one i32 each.
fn object_refs(bytes: &[u8]) -> Vec<i32> {
    let count = i32::from_le_bytes(bytes[..4].try_into().unwrap()) as usize;
    (0..count)
        .map(|i| i32::from_le_bytes(bytes[4 + 4 * i..8 + 4 * i].try_into().unwrap()))
        .collect()
}

fn names(list: &[TaggedProperty]) -> Vec<String> {
    list.iter().map(|p| p.name.clone()).collect()
}
