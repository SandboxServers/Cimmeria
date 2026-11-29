//! NX-32b: category 2 serves the Titan and Beacon definitions (D-NX13).

use super::super::*;
use crate::base::ability_additions::{generate_ability_xml, ABILITY_ADDITIONS};

const IDS: [u32; 5] = [3500, 3501, 3502, 3503, 3510];

fn data_dir() -> &'static str {
    concat!(env!("CARGO_MANIFEST_DIR"), "/../../data/cache")
}

fn shipped_abilities() -> CategoryData {
    ResourceCache::load_pak(&format!("{}/CookedDataAbilities.pak", data_dir()))
        .expect("committed ability PAK loads")
}

/// Root attribute names in document order, namespace declarations dropped.
fn root_attr_names(xml: &[u8]) -> Vec<String> {
    use quick_xml::events::Event;
    use quick_xml::Reader;
    let text = std::str::from_utf8(xml).expect("UTF-8");
    let mut reader = Reader::from_str(text);
    loop {
        match reader.read_event().expect("well-formed XML") {
            Event::Start(e) if e.name().as_ref() == "COOKED_ABILITY" => {
                return e
                    .attributes()
                    .map(|a| a.expect("attr").key.as_ref().to_string())
                    .filter(|k| !k.starts_with("xmlns"))
                    .collect();
            }
            Event::Eof => panic!("no COOKED_ABILITY element"),
            _ => {}
        }
    }
}

#[test]
fn shipped_pak_lacks_the_five_ids() {
    let shipped = shipped_abilities();
    for id in IDS {
        assert!(!shipped.elements.contains_key(&id), "pak ships {id}");
    }
}

#[test]
fn generated_xml_has_the_shipped_attribute_order_and_names() {
    let shipped = shipped_abilities();
    let reference = root_attr_names(shipped.elements.get(&221).expect("_221 ships"));
    assert_eq!(reference.len(), 20);
    for a in ABILITY_ADDITIONS {
        let xml = generate_ability_xml(a);
        assert_eq!(
            root_attr_names(&xml),
            reference,
            "attribute order, {}",
            a.ability_id
        );
        let text = String::from_utf8(xml).unwrap();
        assert!(text.contains(&format!("AbilityId=\"{}\"", a.ability_id)));
        assert!(text.contains(&format!("AbilityName=\"{}\"", a.name)));
        assert!(!a.name.is_empty());
        assert!(text.contains(&format!("<EffectIds>{}</EffectIds>", a.effect_id)));
    }
}

#[test]
fn additions_cover_exactly_the_five_ids() {
    let ids: Vec<u32> = ABILITY_ADDITIONS.iter().map(|a| a.ability_id).collect();
    assert_eq!(ids, IDS);
}

#[test]
fn apply_serves_the_ids_and_bumps_metadata() {
    let mut categories = HashMap::new();
    let shipped = shipped_abilities();
    let before = shipped.metadata;
    categories.insert(2u32, shipped);
    let overridden = ResourceCache::apply_ability_additions(&mut categories);
    let cat = &categories[&2];
    for id in IDS {
        assert!(cat.elements.contains_key(&id), "missing {id}");
    }
    assert_ne!(cat.metadata, before, "category metadata must change");
    assert_eq!(overridden[&2], IDS.to_vec());
}

/// Revert proof: without the call line in `load_all`, `get(2, 3501)` is None.
#[test]
fn load_all_serves_key_3501_from_the_cache() {
    let cache = ResourceCache::load_all(data_dir()).expect("load_all");
    for id in IDS {
        assert!(cache.get(2, id).is_some(), "cache.get(2, {id}) is None");
    }
    assert!(cache.overridden_elements(2).contains(&3501));
}
