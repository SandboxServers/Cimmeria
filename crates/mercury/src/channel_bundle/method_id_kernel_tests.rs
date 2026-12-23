//! `method_id_kernel` against the encoder it replaced, and against the way the
//! client reads a method's number back.

use super::method_id_kernel::{encode_method, MethodId};

/// The old two branches of `append_entity_method`: the message id and the
/// extra byte. `None` where they panicked.
fn old_encode(method_index: u16, idbase: u8) -> Option<(u8, Option<u8>)> {
    let threshold = u16::from(idbase);
    if method_index >= threshold {
        let sub_index = u8::try_from(method_index - threshold).ok()?;
        Some((0xBD, Some(sub_index)))
    } else {
        Some(((method_index as u8) | 0x80, None))
    }
}

/// Every method number, for every threshold an entity type can have.
#[test]
fn methods_are_numbered_as_before_and_read_back() {
    for idbase in 0..=62u8 {
        for method in 0..=u16::MAX {
            let new = encode_method(method, idbase).map(|id| match id {
                MethodId::Direct(id) => (id, None),
                MethodId::Extended(sub) => (0xBD, Some(sub)),
            });
            assert_eq!(new, old_encode(method, idbase), "{method} with {idbase}");
            let read_back = new.map(|(id, sub)| match sub {
                Some(sub) => u16::from(idbase) + u16::from(sub),
                None => u16::from(id - 0x80),
            });
            assert!(read_back.is_none_or(|back| back == method));
        }
    }
}
