//! Renders a [`ProtocolModel`] as the export's files (RS-22): `protocol.json`,
//! `pages/messages.md` and one `pages/<Class>.md` per entity class. Every page
//! uses `\n` line endings only, because the golden test compares bytes.
//!
//! Each method table has the header `Index | Name | Args | Exposed | Evidence`;
//! the message table has `Id | Direction | Name | Evidence`.

use std::fmt::Write;

use crate::{Arg, Direction, EntityClass, Evidence, Method, ProtocolModel};

/// One output file: its path under the export directory, `/`-separated, and
/// its exact text.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Page {
    pub path: String,
    pub text: String,
}

/// Every file of the export, in a fixed order: `protocol.json`, then
/// `pages/messages.md`, then one page per class in model order.
pub fn export(model: &ProtocolModel) -> Result<Vec<Page>, serde_json::Error> {
    let mut pages = vec![
        Page {
            path: "protocol.json".to_string(),
            text: protocol_json(model)?,
        },
        Page {
            path: "pages/messages.md".to_string(),
            text: messages_page(model),
        },
    ];
    for class in &model.classes {
        pages.push(Page {
            path: format!("pages/{}.md", class.name),
            text: class_page(class),
        });
    }
    Ok(pages)
}

/// The whole model as pretty JSON, keys in struct field order, with a final
/// newline.
pub fn protocol_json(model: &ProtocolModel) -> Result<String, serde_json::Error> {
    let mut text = serde_json::to_string_pretty(model)?;
    text.push('\n');
    Ok(text)
}

/// `pages/messages.md`: every Mercury message in one table.
pub fn messages_page(model: &ProtocolModel) -> String {
    let mut out = String::from("# Messages\n\n");
    out.push_str("| Id | Direction | Name | Evidence |\n");
    out.push_str("| --- | --- | --- | --- |\n");
    for message in &model.messages {
        let direction = match message.direction {
            Direction::ClientToServer => "client to server",
            Direction::ServerToClient => "server to client",
        };
        writeln!(
            out,
            "| {} | {} | {} | {} |",
            message.id,
            direction,
            cell(&message.name),
            evidence_text(&message.evidence)
        )
        .expect("writing to a String cannot fail");
    }
    out
}

/// `pages/<Class>.md`: the class's client, cell and base method tables.
pub fn class_page(class: &EntityClass) -> String {
    let mut out = String::new();
    writeln!(out, "# {}\n", class.name).expect("writing to a String cannot fail");
    writeln!(out, "Client index: {}\n", class.client_index)
        .expect("writing to a String cannot fail");
    method_section(&mut out, "Client methods", &class.client_methods);
    method_section(&mut out, "Cell methods", &class.cell_methods);
    method_section(&mut out, "Base methods", &class.base_methods);
    out
}

/// One `## <title>` section holding the method table, or a line saying there
/// are no methods of this kind.
fn method_section(out: &mut String, title: &str, methods: &[Method]) {
    writeln!(out, "## {title}\n").expect("writing to a String cannot fail");
    if methods.is_empty() {
        out.push_str("No methods.\n\n");
        return;
    }
    out.push_str("| Index | Name | Args | Exposed | Evidence |\n");
    out.push_str("| --- | --- | --- | --- | --- |\n");
    for method in methods {
        writeln!(
            out,
            "| {} | {} | {} | {} | {} |",
            method.index,
            cell(&method.name),
            cell(&args_text(&method.args)),
            if method.exposed { "yes" } else { "no" },
            evidence_text(&method.evidence)
        )
        .expect("writing to a String cannot fail");
    }
    out.push('\n');
}

/// The argument list as `name: type` pairs joined by `, `, or `-` for none.
fn args_text(args: &[Arg]) -> String {
    if args.is_empty() {
        return "-".to_string();
    }
    args.iter()
        .map(|arg| match &arg.name {
            Some(name) => format!("{name}: {}", arg.ty),
            None => arg.ty.clone(),
        })
        .collect::<Vec<_>>()
        .join(", ")
}

/// Evidence as one table cell: `unverified`, `fixture <source>` or
/// `binary <source>`.
fn evidence_text(evidence: &Evidence) -> String {
    match evidence {
        Evidence::Fixture(source) => cell(&format!("fixture {source}")),
        Evidence::Binary(source) => cell(&format!("binary {source}")),
        Evidence::Unverified => "unverified".to_string(),
    }
}

/// Escape a value for a Markdown table cell: a `|` would end the cell early.
fn cell(value: &str) -> String {
    value.replace('|', "\\|")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn empty_args_render_as_dash() {
        assert_eq!(args_text(&[]), "-");
    }

    #[test]
    fn pipes_do_not_end_a_cell() {
        assert_eq!(cell("a|b"), "a\\|b");
    }
}
