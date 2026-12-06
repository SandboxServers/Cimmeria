//! Reads one `entities/defs/<Name>.def` file into a [`DefFile`]: its parent,
//! the interfaces it implements, its three method lists and its properties.
//! Comments are skipped. The file is read as written; walking the parent chain
//! and the interfaces is the builder's job (RS-20).

use std::fmt;

use quick_xml::events::{BytesStart, Event};
use quick_xml::{Reader, XmlVersion};

use crate::{Arg, Property};

/// One `.def` file as written, before any flattening.
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
pub struct DefFile {
    /// The `<Parent>` class name, or `None` when the file has no `<Parent>`.
    pub parent: Option<String>,
    /// The `<Interface>` names inside `<Implements>`, in document order.
    pub implements: Vec<String>,
    /// The `<ClientMethods>`, in document order.
    pub client: Vec<RawMethod>,
    /// The `<CellMethods>`, in document order.
    pub cell: Vec<RawMethod>,
    /// The `<BaseMethods>`, in document order.
    pub base: Vec<RawMethod>,
    /// The `<Properties>`, in document order.
    pub properties: Vec<Property>,
}

/// One method as its `.def` lists it: the element name, whether it carries
/// `<Exposed/>`, and its arguments in document order.
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
pub struct RawMethod {
    pub name: String,
    pub exposed: bool,
    pub args: Vec<Arg>,
}

/// Why a `.def` file did not read.
#[derive(Debug)]
pub enum DefError {
    /// The text is not well-formed XML.
    Xml(quick_xml::Error),
    /// The text holds no element at all.
    NoRoot,
    /// The root element is not `<root>`; it holds the name found.
    UnexpectedRoot(String),
}

impl fmt::Display for DefError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Xml(err) => write!(f, "malformed .def XML: {err}"),
            Self::NoRoot => write!(f, "the .def text has no root element"),
            Self::UnexpectedRoot(name) => write!(f, "expected a <root> element, found <{name}>"),
        }
    }
}

impl std::error::Error for DefError {}

impl From<quick_xml::Error> for DefError {
    fn from(err: quick_xml::Error) -> Self {
        Self::Xml(err)
    }
}

/// Read the `.def` file `text`.
pub fn read_def(text: &str) -> Result<DefFile, DefError> {
    let root = parse_root(text)?;
    if root.name != "root" {
        return Err(DefError::UnexpectedRoot(root.name));
    }
    let mut file = DefFile {
        parent: None,
        implements: Vec::new(),
        client: Vec::new(),
        cell: Vec::new(),
        base: Vec::new(),
        properties: Vec::new(),
    };
    for section in root.elements() {
        match section.name.as_str() {
            "Parent" => file.parent = Some(section.written(&[])),
            "Implements" => {
                file.implements = section
                    .elements()
                    .filter(|node| node.name == "Interface")
                    .map(|node| node.written(&[]))
                    .collect();
            }
            "ClientMethods" => file.client = read_methods(section),
            "CellMethods" => file.cell = read_methods(section),
            "BaseMethods" => file.base = read_methods(section),
            "Properties" => file.properties = section.elements().map(read_property).collect(),
            _ => {}
        }
    }
    Ok(file)
}

/// An element with its content in document order. Comments are not kept.
struct Node {
    name: String,
    content: Vec<Content>,
}

/// One piece of an element's content: text, or a child element.
enum Content {
    Text(String),
    Element(Node),
}

impl Node {
    fn new(start: &BytesStart<'_>) -> Self {
        let qname = start.name();
        let name: &str = qname.as_ref();
        Self {
            name: name.to_string(),
            content: Vec::new(),
        }
    }

    /// The child elements, in document order.
    fn elements(&self) -> impl Iterator<Item = &Node> {
        self.content.iter().filter_map(|part| match part {
            Content::Element(node) => Some(node),
            Content::Text(_) => None,
        })
    }

    /// The first child element named `name`.
    fn child(&self, name: &str) -> Option<&Node> {
        self.elements().find(|node| node.name == name)
    }

    /// The element as written, with whitespace collapsed to single spaces.
    /// Child elements are spelled back in (`ARRAY <of> WSTRING </of>`), except
    /// the direct children named in `skip`.
    fn written(&self, skip: &[&str]) -> String {
        let mut out = String::new();
        self.spell(skip, &mut out);
        out.split_whitespace().collect::<Vec<_>>().join(" ")
    }

    fn spell(&self, skip: &[&str], out: &mut String) {
        for part in &self.content {
            match part {
                Content::Text(text) => out.push_str(text),
                Content::Element(node) if skip.contains(&node.name.as_str()) => {}
                Content::Element(node) => {
                    out.push('<');
                    out.push_str(&node.name);
                    out.push('>');
                    node.spell(&[], out);
                    out.push_str("</");
                    out.push_str(&node.name);
                    out.push('>');
                }
            }
        }
    }
}

/// Parse `text` into its root element. Text outside any element is dropped.
fn parse_root(text: &str) -> Result<Node, DefError> {
    let mut reader = Reader::from_str(text);
    let mut open: Vec<Node> = Vec::new();
    let mut root: Option<Node> = None;
    loop {
        match reader.read_event()? {
            Event::Start(start) => open.push(Node::new(&start)),
            Event::Empty(start) => close(&mut open, &mut root, Node::new(&start)),
            Event::End(_) => {
                if let Some(node) = open.pop() {
                    close(&mut open, &mut root, node);
                }
            }
            Event::Text(text) => add_text(&mut open, &text.xml_content(XmlVersion::Implicit1_0)),
            Event::GeneralRef(entity) => {
                add_text(&mut open, &entity.xml_content(XmlVersion::Implicit1_0));
            }
            Event::Eof => break,
            _ => {}
        }
    }
    root.ok_or(DefError::NoRoot)
}

/// Attach a finished element to its open parent, or keep it as the root.
fn close(open: &mut [Node], root: &mut Option<Node>, node: Node) {
    match open.last_mut() {
        Some(parent) => parent.content.push(Content::Element(node)),
        None if root.is_none() => *root = Some(node),
        None => {}
    }
}

fn add_text(open: &mut [Node], text: &str) {
    if let Some(parent) = open.last_mut() {
        parent.content.push(Content::Text(text.to_string()));
    }
}

fn read_methods(section: &Node) -> Vec<RawMethod> {
    section.elements().map(read_method).collect()
}

fn read_method(node: &Node) -> RawMethod {
    RawMethod {
        name: node.name.clone(),
        exposed: node.child("Exposed").is_some(),
        args: node
            .elements()
            .filter(|arg| arg.name == "Arg")
            .map(read_arg)
            .collect(),
    }
}

fn read_arg(node: &Node) -> Arg {
    Arg {
        name: node
            .child("ArgName")
            .map(|name| name.written(&[]))
            .filter(|name| !name.is_empty()),
        ty: node.written(&["ArgName"]),
    }
}

fn read_property(node: &Node) -> Property {
    Property {
        name: node.name.clone(),
        ty: field(node, "Type"),
        flags: field(node, "Flags"),
    }
}

/// The text of the child element `name`, or an empty string when absent.
fn field(node: &Node, name: &str) -> String {
    node.child(name)
        .map(|child| child.written(&[]))
        .unwrap_or_default()
}

#[cfg(test)]
mod tests {
    use super::*;

    /// The `(name, ty)` pairs of a method's arguments, for compact asserts.
    fn arg_pairs(method: &RawMethod) -> Vec<(Option<&str>, &str)> {
        method
            .args
            .iter()
            .map(|arg| (arg.name.as_deref(), arg.ty.as_str()))
            .collect()
    }

    #[test]
    fn reads_parent_and_implements() {
        let file = read_def(
            r#"<?xml version="1.0"?>
<root>
    <Parent>SGWBeing</Parent>
    <Implements>
        <Interface>Communicator</Interface>
        <Interface> OrganizationMember </Interface>
    </Implements>
</root>"#,
        )
        .unwrap();
        assert_eq!(file.parent.as_deref(), Some("SGWBeing"));
        assert_eq!(file.implements, ["Communicator", "OrganizationMember"]);
    }

    #[test]
    fn exposed_flag_read() {
        let file = read_def(
            r#"<root><BaseMethods>
                <logOff><Exposed/><Arg>INT8</Arg></logOff>
                <onLogOffTimer><Arg>INT8</Arg></onLogOffTimer>
            </BaseMethods></root>"#,
        )
        .unwrap();
        assert_eq!(file.base.len(), 2);
        assert!(file.base[0].exposed);
        assert!(!file.base[1].exposed);
    }

    #[test]
    fn args_keep_order() {
        let file = read_def(
            r#"<root><ClientMethods><onTimerUpdate>
                <Arg>INT32 <ArgName>ID</ArgName></Arg>
                <Arg>FLOAT<ArgName>TotalTime</ArgName></Arg>
                <Arg>ARRAY<of>WSTRING</of></Arg>
                <Arg> ARRAY <of> INT32 </of> <ArgName>aVisibleEntities</ArgName> </Arg>
            </onTimerUpdate></ClientMethods></root>"#,
        )
        .unwrap();
        assert_eq!(
            arg_pairs(&file.client[0]),
            [
                (Some("ID"), "INT32"),
                (Some("TotalTime"), "FLOAT"),
                (None, "ARRAY<of>WSTRING</of>"),
                (Some("aVisibleEntities"), "ARRAY <of> INT32 </of>"),
            ]
        );
    }

    #[test]
    fn comments_ignored() {
        let file = read_def(
            r#"<root>
                <!-- <Parent>Wrong</Parent> -->
                <Parent>SGWBeing</Parent>
                <Implements>
                    <!-- <Interface>Gone</Interface> -->
                    <Interface>Communicator</Interface>
                </Implements>
                <BaseMethods>
                    <!-- <logOff><Exposed/></logOff> -->
                    <logOff><Arg>INT8<!-- hidden --></Arg></logOff>
                </BaseMethods>
            </root>"#,
        )
        .unwrap();
        assert_eq!(file.parent.as_deref(), Some("SGWBeing"));
        assert_eq!(file.implements, ["Communicator"]);
        assert_eq!(file.base.len(), 1);
        assert!(!file.base[0].exposed);
        assert_eq!(arg_pairs(&file.base[0]), [(None, "INT8")]);
    }

    #[test]
    fn real_sgwplayer_def_parses() {
        let path = concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/../../entities/defs/SGWPlayer.def"
        );
        let text = std::fs::read_to_string(path).unwrap();
        let file = read_def(&text).unwrap();
        assert_eq!(file.parent.as_deref(), Some("SGWBeing"));
        assert!(file.implements.iter().any(|name| name == "ClientCache"));
        let log_off = file.base.iter().find(|m| m.name == "logOff").unwrap();
        assert!(log_off.exposed);
        assert_eq!(arg_pairs(log_off), [(Some("Disconnect"), "INT8")]);
        let store_open = file
            .client
            .iter()
            .find(|m| m.name == "onStoreOpen")
            .unwrap();
        assert_eq!(
            &arg_pairs(store_open)[..3],
            [
                (Some("EntityId"), "INT32"),
                (Some("VendorType"), "INT32"),
                (Some("Items"), "ARRAY <of> StoreItem </of>"),
            ]
        );
        let player_name = file
            .properties
            .iter()
            .find(|p| p.name == "playerName")
            .unwrap();
        assert_eq!(player_name.ty, "WSTRING");
        assert_eq!(player_name.flags, "CELL_PUBLIC");
    }
}
