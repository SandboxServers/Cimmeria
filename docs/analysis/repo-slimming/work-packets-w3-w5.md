# Repo slimming: work packets, waves 3 to 5

> **Type:** Reference (prescriptive packets)
> **Audience:** The orchestrator, packet-coders and packet-reviewers
> **Last updated:** 2026-12-05
> **Companions:** [ledger](README.md), [waves 1-2, rules R1-R11 and the contract](work-packets.md), [held packets](work-packets-held.md)

Every packet here carries rules R1 to R11 from [work-packets.md](work-packets.md#rules-every-packet-carries); the orchestrator pastes them into each brief. None of these packets moves or deletes anything, so the pre-move grep does not apply. Wave 4 may run beside wave 2. Wave 3 waits for wave 2 to merge (its first packet, RS-13, follows the repo-slimming steps in `test.yml`); waves 3 and 4 do not depend on each other.

---

## Wave 3: campaigns on Issues (S1)

Ships as one PR from `repo-slimming/w3-int`. Merge order RS-13, RS-14, RS-16, RS-15, RS-17. **RS-15 and RS-17 edit harness files** (`.claude/hooks/`, `.claude/agents/`, `.claude/skills/`): if `inventory/ownership.tsv` lists `harness-tuning` as `open` or `unknown`, they stay `BlockedDependency` and the wave ships RS-13, RS-14 and RS-16 alone. Nothing in this wave moves a live ledger.

**Issue contract** (dossier D-S1, D-S2, D-WB3):

- A campaign is one issue of type `Campaign` with label `campaign:<slug>`; each wave is a `Wave` sub-issue, each packet a `Packet` sub-issue of its wave.
- The packet issue body holds the packet exactly as `work-packets.md` would: `Host`, `Agent`, `Files`, `Steps`, `Acceptance`. The campaign issue body holds a block `<!-- resume -->` ... `<!-- /resume -->` of at most 40 lines: the RESUME card.
- **Approval** (D-WB3): a comment whose line reads `approved-sha256: <64 lowercase hex>` from an account whose repository role is `write`, `maintain` or `admin`; never the issue's author, never `triage`, never a bot (`[bot]` suffix or the app account). The hash is SHA-256 over the body's UTF-8 bytes after `\r\n` becomes `\n`, read again at check time; any body edit voids it. No signing.

### RS-13: Issue forms and the label manifest

- **Host:** windows · **Agent:** packet-coder · **Size:** about 30k
- **Files:** create `.github/ISSUE_TEMPLATE/campaign.yml`, `.github/ISSUE_TEMPLATE/wave.yml`, `.github/ISSUE_TEMPLATE/packet.yml`, `.github/labels.toml`, `tools/campaign-issues/setup_labels.py`, `tools/campaign-issues/test_forms.py`, `tools/campaign-issues/README.md`; add one step to `.github/workflows/test.yml` after the repo-slimming steps: `run: python3 -m unittest discover -s tools/campaign-issues -p "test_*.py"`.
- **Forms:** GitHub issue-form YAML (`name`, `description`, `title`, `labels`, `body`). `campaign.yml` fields (ids): `slug`, `goal`, `resume` (textarea; its default text is the `<!-- resume -->` block skeleton), `ledger-link`. `wave.yml`: `campaign`, `wave`, `ships-as`, `merge-order`. `packet.yml`: `packet-id`, `host` (dropdown `windows`, `linux`, `both`), `agent`, `depends`, `files`, `steps`, `acceptance`. The packet form's description says an approval is the `approved-sha256:` comment and that editing the body voids it.
- **`labels.toml`:** `[[label]] name, color, description` for `archive`, `intake:untrusted`, `campaign:repo-slimming`, `status:ready`, `status:blocked-dependency`, `status:blocked-decision`, `status:writing`, `status:review`, `status:integrated`, `status:done` (the ledger status words).
- **`setup_labels.py [--print]`** prints one `gh label create "<name>" --color <hex> --description "<text>"` line per label (ops may not create labels; the owner runs them, D-RS28). Never runs `gh` itself.
- **Tests (`test_forms.py`, no PyYAML; line-based reads):** `test_every_form_has_name_description_body`, `test_ids_unique_per_form`, `test_packet_form_has_contract_fields`, `test_campaign_form_has_resume_block`, `test_labels_cover_status_words` (every status word from the campaign-packet skill has a `status:` label), `test_setup_labels_prints_one_line_per_label`.
- **Acceptance:** suite passes; removing `acceptance` from `packet.yml` fails `test_packet_form_has_contract_fields`.

### RS-14: `approval.py`: hash-bound packet approvals

- **Depends:** RS-13 (appends to `tools/campaign-issues/README.md`, which RS-13 creates).
- **Host:** windows · **Agent:** packet-coder, then one read-only pass by `network-security-auth` on the diff · **Size:** about 35k
- **Files:** create `tools/campaign-issues/approval.py`, `tools/campaign-issues/test_approval.py`; append to `tools/campaign-issues/README.md`.
- **Contract:**

  ```python
  def body_hash(body: str) -> str                       # sha256 hex of body.replace("\r\n", "\n").encode("utf-8")
  @dataclass(frozen=True)
  class Comment: login: str; body: str; created_at: str; is_bot: bool
  def check(body: str, author: str, comments: Sequence[Comment], role_of: Callable[[str], str]) -> tuple[bool, str]
      # (approved, reason); the newest valid approval wins; reasons: "approved by <login>",
      # "no approval", "hash mismatch", "author cannot approve", "role <r> cannot approve", "bot cannot approve"
  ```

  CLI: `approval.py hash --file <path>` prints `body_hash`; `approval.py check --issue <n>` reads the body, author and comments with `gh issue view <n> --json body,author,comments` and each commenter's role with `gh api repos/{owner}/{repo}/collaborators/<login>/permission --jq .role_name`, prints the reason, and exits 0 only when approved. The runner is injectable (`run=subprocess.run`) so tests never call `gh`.
- **Tests (the six dossier contract tests, plus two):** `test_body_edited_after_approval_fails`, `test_correct_hash_from_read_role_fails`, `test_valid_approval_passes`, `test_label_without_comment_fails`, `test_author_approval_fails`, `test_bot_approval_fails`, `test_triage_role_fails`, `test_crlf_body_hashes_like_lf`.
- **Acceptance:** suite passes; removing the author check fails `test_author_approval_fails`; `network-security-auth` returns no blocking note.

### RS-15: Resume block cache and `resume_card.py` issue mode

- **Host:** windows · **Agent:** packet-coder · **Size:** about 35k
- **Depends:** `harness-tuning` closed per `ownership.tsv`.
- **Files:** create `tools/campaign-issues/resume.py`, `tools/campaign-issues/test_resume.py`; edit `.claude/hooks/resume_card.py`, `tools/agent-skills/test_hooks.py` (new cases only).
- **`resume.py fetch --issue <n> [--root <repo>]`** reads the issue body (`gh issue view <n> --json body`, injectable runner), extracts the text between `<!-- resume -->` and `<!-- /resume -->`, refuses (exit 1) when the block is missing or longer than 40 lines, and writes `<root>/.claude/state/campaign-issue-<n>.md` (git-ignored).
- **`resume_card.py`:** when the pointer read from the transcript matches `^issue:(\d+)$`, the card file is `.claude/state/campaign-issue-<n>.md` and the text says `Active campaign: issue #<n>. Read the cached resume block and issue #<n> before acting.` Every other pointer behaves exactly as today. A missing cache file means no card (the hook never fails).
- **Tests:** `test_resume.py`: `test_block_extracted`, `test_missing_block_exit_1`, `test_41_lines_refused`. `test_hooks.py`: `test_issue_pointer_reads_cache`, `test_issue_pointer_without_cache_prints_nothing`, `test_folder_pointer_unchanged`.
- **Checks:** `python -m unittest discover -s tools/campaign-issues -p "test_*.py"`; `python -m unittest discover -s tools/agent-skills -p "test_*.py"`.
- **Acceptance:** both suites pass; reverting the `resume_card.py` change fails `test_issue_pointer_reads_cache`.

### RS-16: `link.py`: sub-issues and Project fields

- **Depends:** RS-13 (appends to `tools/campaign-issues/README.md`, which RS-13 creates).
- **Host:** windows · **Agent:** packet-coder · **Size:** about 30k
- **Files:** create `tools/campaign-issues/link.py`, `tools/campaign-issues/test_link.py`; append to `tools/campaign-issues/README.md`.
- **Behaviour:** `link.py sub --parent <n> --child <m>` resolves both node ids (`gh api graphql` query `repository.issue(number:).id`) and runs the `addSubIssue(input:{issueId, subIssueId})` mutation. `link.py field --issue <n> --project <number> --field <name> --value <option>` adds the issue to the organisation Project if absent (`addProjectV2ItemById`) and sets a single-select field (`updateProjectV2ItemFieldValue`). Owner and repo come from `gh repo view --json owner,name`. Every call goes through an injectable runner; `--dry-run` prints the GraphQL documents and variables.
- **Tests (fake runner records calls):** `test_sub_issue_mutation_uses_node_ids`, `test_field_adds_item_when_missing`, `test_field_reuses_existing_item`, `test_unknown_option_exit_1`, `test_dry_run_calls_nothing_mutating`.
- **Acceptance:** suite passes; nothing in the tests calls the real `gh`.

### RS-17: `ops` allowlist, campaign-packet issue mode, docs

- **Host:** windows · **Agent:** packet-coder, then one read-only pass by `network-security-auth` on the `ops.md` diff (as RS-14; the allowlist widens) · **Size:** about 30k
- **Depends:** RS-09, RS-13 to RS-16; `harness-tuning` closed.
- **Files:** edit `.claude/agents/ops.md` (allowed operations), `.claude/skills/campaign-packet/SKILL.md` (a new section `## Issue mode`), `tools/repo-slimming/README.md`; then run `python tools/agent-skills/sync.py` and commit every file it changes.
- **`ops.md` additions, one bullet each, worded like the existing bullets:** `pwsh -NoProfile -File tools/repo-slimming/tag-archive.ps1 -C <wt> -Name <archive/...> -Sha <40-hex> -Message <msg>`; `python tools/campaign-issues/approval.py check --issue <n>` (read only); `python tools/campaign-issues/resume.py fetch --issue <n> --root <wt>`; `python tools/campaign-issues/link.py sub|field ...` with numbers and names from the brief; `gh issue close <n> --reason completed` **only** for an issue that carries the `archive` label (read the labels first; otherwise `blocked`). The tag push and the issue close are the allowlist widening the security pass checks.
- **Skill section (at most 40 lines):** how a campaign runs on issues (forms, approval comment, resume block, sub-issues), that the ledger folder stays the record until RS-32, and that S1 never moves a live ledger.
- **Checks:** `python -m unittest discover -s tools/agent-skills -p "test_*.py"`. If a test demands a Bash twin for a new ops command, return `blocked reason=twin-required at=checks`.
- **Acceptance:** agent-skills suite passes; `sync.py` leaves no diff on a second run.

---

## Wave 4: typed protocol model (S9a)

Ships as one PR from `repo-slimming/w4-int`. Merge order RS-19, RS-21, RS-20, RS-23, RS-22, RS-24. No packet edits `crates/wire` (D-RS20).

**Model contract** (`crates/protocol-model`, package `cimmeria-protocol-model`):

```rust
pub struct ProtocolModel { pub messages: Vec<Message>, pub classes: Vec<EntityClass> }
pub struct Message { pub id: u8, pub direction: Direction, pub name: String }   // Direction::{ClientToServer, ServerToClient}
pub struct EntityClass {
    pub client_index: u8, pub name: String,
    pub client_methods: Vec<Method>, pub cell_methods: Vec<Method>, pub base_methods: Vec<Method>,
    pub properties: Vec<Property>,
}
pub struct Method { pub index: u16, pub name: String, pub args: Vec<Arg>, pub exposed: bool, pub evidence: Evidence }
pub struct Arg { pub name: Option<String>, pub ty: String }                     // ty as written in the .def
pub struct Property { pub name: String, pub ty: String, pub flags: String }
pub enum Evidence { Fixture(String), Binary(String), Unverified }
```

All types derive `Debug, Clone, PartialEq, Eq, serde::Serialize`. Lists are in wire-index order.

### RS-19: `protocol-model` crate and the `.def` reader

- **Host:** windows · **Agent:** packet-coder · **Size:** about 40k
- **Files:** create `crates/protocol-model/Cargo.toml`, `crates/protocol-model/src/lib.rs` (the model types), `crates/protocol-model/src/def.rs`; edit the root `Cargo.toml` (`members` and `default-members`), `crates/README.md` (one row), `tools/crate-graph/groups.toml` (put it in the protocol group, or the group `wire` is in); regenerate `crates/workspace-hack` and manifests with `pwsh tools/build-lane/lane.ps1 cargo hakari generate` then `pwsh tools/build-lane/lane.ps1 cargo hakari manage-deps --yes`, and `python tools/crate-graph/crate_graph.py`; commit what they change.
- **`def.rs`:** `pub fn read_def(text: &str) -> Result<DefFile, DefError>` with `quick-xml` (workspace dependency): `DefFile { parent: Option<String>, implements: Vec<String>, client: Vec<RawMethod>, cell: Vec<RawMethod>, base: Vec<RawMethod>, properties: Vec<Property> }`, `RawMethod { name, exposed, args }`. Comments are skipped; `<Exposed/>` sets `exposed`; `<Arg>` children keep document order. Dependencies: `cimmeria-wire`, `quick-xml`, `serde` (derive), `serde_json`; dev: none new.
- **Tests (in `def.rs`):** `reads_parent_and_implements`, `exposed_flag_read`, `args_keep_order`, `comments_ignored`, `real_sgwplayer_def_parses` (reads `entities/defs/SGWPlayer.def` through `env!("CARGO_MANIFEST_DIR")/../../entities/defs/`).
- **Checks:** `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-protocol-model`; `pwsh tools/build-lane/lane.ps1 cargo clippy -p cimmeria-protocol-model --all-targets -- -D warnings`; `pwsh tools/build-lane/lane.ps1 cargo hakari verify`; `python tools/crate-graph/crate_graph.py --check`.
- **Acceptance:** all pass; removing the `<Exposed/>` handling fails `exposed_flag_read`.

### RS-20: Model builder: flattening and the names cross-check

- **Host:** windows · **Agent:** packet-coder · **Size:** about 40k
- **Depends:** RS-19.
- **Files:** create `crates/protocol-model/src/build.rs`; edit `crates/protocol-model/src/lib.rs` (`pub fn build(defs_dir: &Path) -> Result<ProtocolModel, BuildError>`).
- **Flattening rule** (quoted from `crates/wire/src/mercury/def_conformance/flatten.rs`): walk the `<Parent>` chain from root to leaf; at each level first flatten that level's `<Implements>` interfaces, recursively and in document order, then append the level's own methods. ClientMethods count every method; CellMethods and BaseMethods count only `<Exposed/>` ones. A `<Parent>` resolves only against `defs/<Name>.def` (a missing file is the chain root: `Account`'s parent `GamePawn` is an engine class); an `<Interface>` resolves only against `defs/interfaces/<Name>.def` (`SGWBeing` exists as both).
- **Classes and messages:** client indices are every `id` in `0..=255` for which `cimmeria_wire::names::class_name(id)` is `Some`; messages are every id with `client_msg_name` (ServerToClient) or `server_msg_name` (ClientToServer). Evidence is `Unverified` until RS-21.
- **Cross-check test (the guard against two parsers drifting):** `flattened_indices_match_wire_names`: for every class and every index, `client_method`, `cell_method` and `base_method` from `cimmeria_wire::names` equal the model's method name at that index, and the model has no index past the end of the wire table. Plus `account_is_client_index_7`, `sgwbeing_interface_not_parent`.
- **Checks:** as RS-19 (nextest, clippy).
- **Acceptance:** tests pass; swapping the interface and own-method order in the flattener fails `flattened_indices_match_wire_names`.

### RS-21: Evidence index

- **Host:** windows · **Agent:** packet-coder · **Size:** about 30k
- **Depends:** RS-19.
- **Files:** create `crates/protocol-model/evidence.toml`, `crates/protocol-model/src/evidence.rs`; edit `lib.rs` (`pub fn load_evidence(path) -> Result<EvidenceIndex, ..>`, `pub fn apply(model: &mut ProtocolModel, idx: &EvidenceIndex) -> Vec<String>` returning unknown keys).
- **`evidence.toml`:** `[[method]] class = "SGWPlayer" kind = "client" name = "onEntityMove" evidence = "binary" source = "docs/protocol/client-verified-wire-formats.md#..."` and `[[message]] direction, name, evidence, source`. Seed it only from entries `docs/protocol/client-verified-wire-formats.md` names as client-verified (`binary`), each with its doc anchor as `source`. Every other entry stays implicit `unverified`. No `fixture` entry is invented; RS-21 adds none.
- **Tests:** `unknown_key_reported` (a key naming no model entry makes `apply` return it), `binary_entry_applied`, `seed_file_has_no_unknown_keys` (loads the real file against `build()`).
- **Acceptance:** tests pass; adding a misspelt method to the real file fails `seed_file_has_no_unknown_keys`.

### RS-22: `protocol-export` binary

- **Host:** windows · **Agent:** packet-coder · **Size:** about 35k
- **Depends:** RS-20, RS-21.
- **Files:** edit `.gitattributes` (add `crates/protocol-model/tests/golden/** text eol=lf`, beside the lab-record golden rule at lines 22-23, because the golden compares `\n` bytes and a Windows checkout would write CRLF); create `crates/protocol-model/src/bin/protocol-export.rs`, `crates/protocol-model/src/render.rs`, `crates/protocol-model/tests/golden.rs`, `crates/protocol-model/tests/golden/` (a small fixture `defs/` with two classes and one interface, and the expected `protocol.json` and `pages/*.md`).
- **Behaviour:** `protocol-export --defs <dir> --evidence <file> --out <dir>` writes `protocol.json` (pretty, sorted keys via the struct order) and `pages/messages.md` plus `pages/<Class>.md` (one Markdown table per method kind: `Index | Name | Args | Exposed | Evidence`). Output uses `\n` only; the golden test compares bytes. Defaults point at the repo's `entities/defs` and `evidence.toml`.
- **Tests:** `golden_export_matches` (renders the fixture, compares every file); `rendering_is_deterministic` (two runs, same bytes).
- **Checks:** nextest and clippy as RS-19; `pwsh tools/build-lane/lane.ps1 cargo run -p cimmeria-protocol-model --bin protocol-export -- --out <scratch>\export` and record the file count in the commit body.
- **Acceptance:** tests pass; changing a table header in `render.rs` fails `golden_export_matches`.

### RS-23: `docs/protocol` content map

- **Host:** windows · **Agent:** packet-coder · **Size:** about 25k
- **Depends:** RS-20.
- **Files:** create `docs/analysis/repo-slimming/inventory/protocol-map.md`.
- **Steps:** for each of the 15 files in `docs/protocol/`, list its sections (`##` headings) and classify each as `derived` (a method or message table that `doc_conformance` checks against `wire::names`, and RS-20's cross-check ties to the model), `prose: RE` (findings, handshakes, wire formats: goes to the wiki `RE:` namespace under dossier D-S7 before S9b) or `rule` (a project rule that CLAUDE.md or a skill cites; stays in the server repo, moved to `docs/architecture/` in RS-53). Then list every file outside `docs/` that cites each `docs/protocol/` file (`git grep -l -F -e "docs/protocol/<file>"`).
- **Acceptance:** 15 file rows, every `##` heading classified; R5 passes; only the one file changed.

### RS-24: CI artifact and docs

- **Host:** windows · **Agent:** packet-coder · **Size:** about 20k
- **Depends:** RS-22.
- **Files:** edit `.github/workflows/test.yml` (a step after the workspace tests: `cargo run -p cimmeria-protocol-model --bin protocol-export -- --out target/protocol-export`, then `actions/upload-artifact` with name `protocol-export`, the same action version the file already uses); edit `docs/protocol/README.md` (a short section "Generated export" naming the binary and the artifact; outside any gen block); create `crates/protocol-model/README.md`.
- **Acceptance:** the workflow file parses (`python -c "import sys"` is not enough: open it with the Read tool and check indentation against the neighbouring steps); the README section exists; R5 passes for `docs/protocol/README.md`. CI proves the step on the PR.

---

## Wave 5: status export (S8)

Ships as one PR from `repo-slimming/w5-int`. Merge order RS-25, RS-26, RS-27, RS-28. RS-29 and RS-30 join a later wave once D-RS32 and D-RS33 are answered.

**Status contract** (dossier S8: six independent states per system):

```json
{"system": "<gap-matrix row name>", "states": {"defined": "yes|no|unknown", "implemented": "...", "tested": "...",
 "released": "...", "deployed": "unknown", "observed": "unknown"}, "evidence": {"<state>": ["<file or tag>", "..."]}}
```

A state with no mapping is `unknown`, never `no`. States never imply one another.

### RS-25: Status schema, systems map, "defined"

- **Host:** windows · **Agent:** packet-coder · **Size:** about 35k
- **Files:** create `tools/status-export/status_export.py`, `tools/status-export/systems.toml`, `tools/status-export/test_status_export.py`, `tools/status-export/README.md`.
- **Steps:** import `parse_gap_matrix` from `tools/docs-gen/regen.py` (add `tools/docs-gen` to `sys.path`; never copy it) to list systems from `docs/gap-analysis.md`. Write `systems.toml` with one `[[system]] name = "<row>"` per row and empty `methods = []`, `paths = []`, `tests = []`. "defined" reads the RS-22 `protocol.json` (`--protocol <file>`): `yes` when every listed method is in it, `no` when one is missing, `unknown` when `methods` is empty.
- **Tests:** `test_systems_match_gap_rows` (every gap row has a `[[system]]`, and no extra), `test_defined_unknown_without_methods`, `test_defined_no_when_method_missing`, `test_defined_yes`.
- **Acceptance:** suite passes; adding a fake system to `systems.toml` fails `test_systems_match_gap_rows`.

### RS-26: "implemented" and "tested"

- **Host:** windows · **Agent:** packet-coder · **Size:** about 35k
- **Depends:** RS-25.
- **Files:** edit `tools/status-export/status_export.py`, `tools/status-export/test_status_export.py`.
- **Rules:** implemented = `yes` when every `paths` prefix has tracked `.rs` files and every listed method name occurs in Rust source under `crates/` (`git grep -l -w`), `no` when one does not, `unknown` when both lists are empty. tested = `yes` when some `fn <pattern>` matching a `tests` entry exists under a `#[test]`, `#[tokio::test]` or a `tests/` folder (`git grep -n -E`), `no` when none does, `unknown` when `tests` is empty. Evidence lists the matched files.
- **Tests:** one `yes`, one `no` and one `unknown` case for each state, on a temp git repo.
- **Acceptance:** suite passes.

### RS-27: "released", assembly, golden

- **Host:** windows · **Agent:** packet-coder · **Size:** about 30k
- **Depends:** RS-26.
- **Files:** edit `status_export.py`, `test_status_export.py`; create `tools/status-export/testdata/golden.json`; edit `.gitattributes` (add `tools/status-export/testdata/*.json text eol=lf`, same reason as RS-22).
- **Rules:** released = `yes` when the newest commit touching the system's `paths` (`git log -1 --format=%H -- <paths>`) is contained in a tag matching `v*` (`git tag --contains <sha> --list "v*"`), `no` when it is not, `unknown` without `paths`. `deployed` and `observed` are always `unknown` with evidence `["D-RS32"]` / `["D-RS33"]`. CLI `status_export.py --protocol <file> --out <file.json>` writes one object per system, sorted by name.
- **Tests:** `test_released_yes_when_tagged`, `test_released_no_after_tag`, `test_golden_output` (temp repo fixture, compares to `golden.json`).
- **Acceptance:** suite passes; making `released` read `HEAD` instead of tags fails `test_released_no_after_tag`.

### RS-28: CI and docs

- **Host:** windows · **Agent:** packet-coder · **Size:** about 20k
- **Depends:** RS-27, RS-24.
- **Files:** edit `.github/workflows/test.yml` (discover step for `tools/status-export`; a step after the protocol export that runs `status_export.py --protocol target/protocol-export/protocol.json --out target/status.json` and uploads it as artifact `status-export`); append to `tools/status-export/README.md` how a campaign fills `systems.toml` rows.
- **Acceptance:** CI proves both steps on the PR; R5 is not needed (no `docs/` file).
