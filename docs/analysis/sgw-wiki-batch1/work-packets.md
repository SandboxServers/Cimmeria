# SGW wiki, batch 1: work packets (rules, contract, waves 1 and 2)

> **Type:** Work packets
> **Audience:** `packet-coder` (Haiku) for packets marked H, `rust-gameserver-dev` (Sonnet) for S, `documentation-writer` for D, and `packet-reviewer` (Sonnet). Ledger, findings and decisions: [README.md](README.md). Waves 3 and 4: [work-packets-p0-p1.md](work-packets-p0-p1.md).
>
> `<W>` below means the root of a worktree of the wiki repo `SandboxServers/cimmeria-wiki` (D-WB1). Cimmeria files are read only through the absolute path of a read-only Cimmeria checkout that the brief gives (R11). Every command runs from the worktree root, and each PowerShell call starts with `Set-Location <worktree>;`.

## Contents

- [Rules every packet carries](#rules-every-packet-carries)
- [Contract](#contract)
- [Wave 1: harness](#wave-1-harness): WB-01 to WB-05
- [Wave 2: tooling and the throwaway stack](#wave-2-tooling-and-the-throwaway-stack): WB-06 to WB-10

## Rules every packet carries

Each packet below repeats the short form `Rules: R1-R10`. Read this list before you start.

- **R1 Shell.** PowerShell 7 only (`Host: windows`). No Bash, no `git stash`, no `git worktree prune`, no push. Commit locally in your worktree and stop.
- **R2 No cargo.** This batch compiles no Rust. If you ever need cargo, it goes through `pwsh tools/build-lane/lane.ps1`; a direct call is refused by a hook.
- **R3 Tests.** Python stdlib `unittest` only. Unit tests in `<W>/tests/unit/` (no network, no Docker) run with `pwsh -NoProfile -File <W>/tools/dev/test.ps1`. Contract tests in `<W>/tests/contract/` need the stack and run with `... test.ps1 -Contract`. Lint runs with `... test.ps1 -Lint`. Never call `python -m unittest` directly. A test you add must fail when your change is reverted; say why in the report.
- **R4 Line endings.** `*.md` are CRLF; `*.py`, `*.php`, `*.lua`, `*.yml`, `*.yaml`, `*.json`, `*.sh`, `Dockerfile` and `*.conf` are LF; `*.ps1` are CRLF. `<W>/.gitattributes` (WB-01) enforces it in git; write files that way anyway. In PowerShell write with `[IO.File]::WriteAllText(<absolute path>, $text)`, never a relative path.
- **R5 Size.** Soft cap 500 lines per file, hard cap 700. Split along natural seams.
- **R6 Evidence.** Prototype results go only to `<W>/evidence/p0/` or `<W>/evidence/p1/` through `wikilib.evidence.write_evidence`. Nothing in this batch writes `<W>/evidence/gates/`. A prototype result never satisfies a launch gate.
- **R7 Throwaway stack only.** Docker on this workstation, ports bound to loopback, compose project `cimwiki-<worktree name>`. No DNS, colo, node3, Hyper-V, VM, lab or live wiki. Run `stack.ps1 down` before you commit; it deletes the volumes.
- **R8 Nothing private or third-party.** No IP address other than loopback, no credential, no real account name in any committed file; test accounts are named by role (`P0 Sync bot`). Passwords are generated at run time into gitignored `<W>/stack/state/`. No third-party transcripts, images or binaries: test images are generated in code. Never call seed data original, retail or 2009. Test IPs are built at run time, never written as a literal.
- **R9 Files.** Edit only the files your packet names. If another file must change, stop and return `blocked` with the reason.
- **R11 Cimmeria is read-only and by path.** The brief gives the absolute path of a read-only Cimmeria checkout. Read the dossier (`<cimmeria>/docs/analysis/sgw-wiki/`) and the hooks (`<cimmeria>/.claude/hooks/`) from there; never copy the dossier into the wiki repo, and never read Cimmeria files by a relative path.
- **R10 Report and return.** Write the report to the path in your brief. Return exactly one line: `<packet> <done|blocked|failed> <commit-sha|-> <report-path>`. Commit subject as given, then a blank line and the attribution lines from your brief.

## Contract

### C1 Layout of `<W>`

```text
.gitattributes .gitignore README.md CLAUDE.md AGENTS.md requirements-dev.txt
.claude/            (the harness; no state fallbacks)
  agents/ skills/ hooks/ settings.json agent-pages.lock
.github/workflows/     ci.yml image.yml release.yml
docs/style/ docs/runbooks/ docs/campaigns/
tools/dev/             bootstrap.ps1 test.ps1
tools/ci/              check_layout.py check_workflows.py check_evidence.py
wikilib/               __init__.py evidence.py canonical.py manifest.py approval.py signing.py
                       mwapi.py stack.py publisher.py review_mirror.py updater/ (wave 3-4)
stack/                 compose.yaml versions.lock.json stack.ps1
  mediawiki/           Dockerfile LocalSettings.php
  overlays/            *.php (opt-in config, one file per experiment)
  extensions/CimWikiGuard/  extension.json includes/*.php i18n/en.json
  files/nginx.conf
  vendor/ state/       (gitignored: fetched extensions; generated secrets, ports, flags, logs)
tests/                 __init__.py unit/__init__.py contract/__init__.py visual/README.md
evidence/              p0/.gitkeep p1/.gitkeep gates/README.md
```

### C2 Commands

| Purpose | Command |
|---|---|
| Create the venv | `pwsh -NoProfile -File <W>/tools/dev/bootstrap.ps1` |
| Unit tests | `pwsh -NoProfile -File <W>/tools/dev/test.ps1 [-Pattern test_x*.py]` |
| Lint (every `tools/ci/check_*.py`, `php -l` in Docker, `docker compose config -q`) | `pwsh -NoProfile -File <W>/tools/dev/test.ps1 -Lint` |
| Contract tests (stack must be up; fails, never skips, if it is down) | `pwsh -NoProfile -File <W>/tools/dev/test.ps1 -Contract [-Pattern ...]` |
| Stack | `pwsh -NoProfile -File <W>/stack/stack.ps1 fetch\|up\|accounts\|status\|down [-Overlay a,b]` |

`test.ps1` prints a last line `test.ps1 status=<pass|fail> suite=<unit|lint|contract> ran=<n> failed=<n>` and exits non-zero on failure.

### C3 Namespaces, groups and rights (P0 values)

| NS | Name | Protection right | Holders |
|---|---|---|---|
| 0, 3000, 3002, 3008, 3010, 3012 | Main, Lore, Guide, RE, Dev, Archive (the **content namespaces**) | none | everyone who can edit |
| 3004, 3006, 3014 | Transcript, Data, Update | `editgenerated` | sysop (D-WB20) |
| 3016 | Agent | `editagentpages` | ai-agent, sysop |
| 3018 | Calculator | `editsync` | sync-bot, sysop |
| 3020 | Feedback | none | everyone who can edit |
| 3022 | Record | `editrecord` | import-bot only |
| 3024 | Review | `editreview` | ai-agent only |
| 10, 828 | Template, Module | `editsync` | sync-bot, sysop |
| 8 | MediaWiki | `editinterface` (core) | sync-bot (+ `editsitecss`, `editsitejson`, not `editsitejs`), sysop |

Talk namespaces are odd IDs (+1) with no protection. Groups: `user`, `autoconfirmed`, `p0-autoconfirm` (no rights; makes its members autoconfirmed through `APCOND_INGROUPS`, D-WB12), `trusted` (+`patrol`, `autopatrol`, `skip-moderation` rights of the Moderation extension), `moderator` (+`patrol`, `rollback`, `block`, `moderation`), `sysop`, `import-bot`, `sync-bot`, `feedback-bot`, `ai-agent`. `$wgRevokePermissions['ai-agent']` = `move`, `delete`, `block`, `protect`, `editinterface`, `editsitecss`, `editsitejs`, `autopatrol`, `rollback`, `upload`, `applychangetags`. `import-bot` revokes `move`, `delete`, `upload`. Grants (D-WB11): `cimwiki-records` → `editrecord`; `cimwiki-review` → `editreview`; `cimwiki-agentpages` → `editagentpages`; `cimwiki-sync` → `editsync`, `editinterface`, `editsitecss`, `editsitejson`.

**Fence** (D-WB9), `$wgCimWikiFence` in `LocalSettings.php`: a member of the group may edit, create or move only in the listed namespaces. `import-bot` → 3022 plus the content namespaces; `sync-bot` → 8, 10, 828, 3018; `feedback-bot` → 3020; `ai-agent` → content namespaces, 3016, 3024. Human groups are not fenced. `$wgCimWikiFenceEnabled` (default true) lets WB-12 measure the core-only result. Config lines in `LocalSettings.php` (N9): `$wgNamespaceContentModels[3024] = CONTENT_MODEL_JSON;` (Review pages only, not 3022), `$wgGroupPermissions['autoconfirmed']['autopatrol'] = true;` and `$wgCimWikiProbeSchema = (bool)getenv('CIMWIKI_PROBE_SCHEMA');`.

**Flags** (D-WB7, D-WB8), read by `LocalSettings.php` from `/cimwiki/flags/` (bind mount of `<W>/stack/state/flags/`): file `deploy-mode` present → the D-WB7 rights set to false and a site notice; file `read-only` present → `$wgReadOnly` set to the file's first line.

### C4 Test roles

`stack.ps1 accounts` creates one account per role with `createAndPromote.php`, then a bot password (app id `p0`) with `createBotPassword.php`, and writes `<W>/stack/state/accounts.json`: `{"<role>": {"username": "...", "login": "<username>@p0", "password": "..."}}`.

| Role | Username | Groups |
|---|---|---|
| `user` | P0 User | (none) |
| `autoconfirmed` | P0 Autoconfirmed | p0-autoconfirm |
| `trusted` | P0 Trusted | p0-autoconfirm, trusted |
| `moderator` | P0 Moderator | p0-autoconfirm, moderator |
| `sysop` | P0 Sysop | p0-autoconfirm, sysop |
| `import-bot` | P0 Import bot | import-bot |
| `sync-bot` | P0 Sync bot | sync-bot |
| `publisher` | P0 Publisher | ai-agent |
| `feedback-bot` | P0 Feedback bot | feedback-bot |

Bot-password grants: `basic`, `highvolume`, `editpage`, `editprotected`, `createeditmovepage`, `uploadfile`, `uploadeditmovefile`, `patrol`, `rollback`, `editinterface`, `editsiteconfig`, `cimwiki-records`, `cimwiki-review`, `cimwiki-agentpages`, `cimwiki-sync`. Grants only intersect: the groups decide.

### C5 Evidence (`wikilib/evidence.py`, D-WB6)

```python
def write_evidence(root: Path, tier: str, check: str, result: str,
                   observations: list[dict], stack: dict, notes: str = "") -> Path
```

`tier` in `{"p0", "p1"}` else `ValueError`; `check` matches `^[a-z0-9][a-z0-9-]{2,63}$`; `result` in `{"pass", "fail", "finding"}`; each observation is `{"name": str, "expected": str, "actual": str, "ok": bool}`. Writes `root/evidence/<tier>/<check>.json`, LF, `indent=2`, `sort_keys=True`:

```json
{"schema": "cimwiki-evidence/1", "tier": "p0", "check": "...", "prototype": true,
 "result": "pass", "ran_at": "<UTC ISO-8601 Z>", "check_commit": "<git rev-parse HEAD>",
 "stack": {"mediawiki": "...", "images": {"web": "sha256:..."}, "extensions": {"Moderation": "<sha>"},
           "database": "mariadb:11.4@sha256:...", "config_hash": "sha256:<hex>", "overlays": ["..."]},
 "observations": [...], "notes": "..."}
```

`stack` comes from `wikilib.stack.stack_meta(root)` (WB-10). The writer refuses (`ValueError`) any string in the document that matches an IPv4 or IPv6 literal other than `127.0.0.1` and `::1`, or any key named `password`, `token` or `secret`.

### C6 Signed records (`wikilib/canonical.py`, `manifest.py`, `approval.py`, `signing.py`)

Canonical bytes for hashing and signing: `json.dumps(obj, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")`.

Release manifest `cimwiki-release/1`: `release` (str), `created_at`, `source_commit` (40 hex), `image` `{repository, digest: "sha256:<64 hex>"}`, `mediawiki` (str), `extensions` `{name: 40-hex commit}`, `bundle` `{sha256, path}`, `data_export` `{version, sha256, path}`, `needs_update_php` (bool).

Publisher approval record `cimwiki-approval/1` (harness-design § 5.1): `repository`, `commit` (40 hex), `artifact_sha256` (64 hex), `destination` `{title, page_id: int|null}`, `base_revid` (int, or null for a new page), `verdicts` `[{"reviewer": "<agent role>", "verdict": "approve"}]` (at least one, all `approve`), `policy_version` (str). Packet approvals are **not** this record: they are hash-only (D-WB3) and out of this batch.

```python
class TrustConfig:  # dataclass
    kind: str               # "ed25519-local" (P0) or "sigstore-keyless" (W3; raises NotImplementedError)
    public_key_pem: bytes | None = None
def sign_ed25519(payload: bytes, private_key_pem: bytes) -> bytes        # raw 64-byte signature
def verify_signature(payload: bytes, signature: bytes, trust: TrustConfig) -> None   # raises SignatureError
def build_manifest(**fields) -> dict            # validates, raises ManifestError
def verify_manifest(manifest_bytes: bytes, signature: bytes, trust: TrustConfig) -> dict
def build_approval(**fields) -> dict            # validates, raises ApprovalError
def verify_approval(record_bytes: bytes, signature: bytes, trust: TrustConfig) -> dict
```

Signatures are stored beside the file as `<name>.sig`, base64 of the raw signature, one line.

### C7 Stack (`wikilib/stack.py`, WB-10)

```python
@dataclass
class Account: role: str; username: str; login: str; password: str
@dataclass
class StackInfo: project: str; wiki_url: str; files_url: str; accounts: dict[str, Account]
def load_stack(root: Path) -> StackInfo          # reads stack/state/stack.json and accounts.json
def config_hash(root: Path) -> str               # "sha256:" + hex over LocalSettings.php, active overlays (sorted), versions.lock.json, files/nginx.conf, compose.yaml and mediawiki/Dockerfile
def stack_meta(root: Path) -> dict               # the "stack" object of C5
def db_query(root: Path, sql: str) -> list[list[str]]   # read-only SELECT via docker compose exec db mariadb -N -B
def set_flag(root: Path, name: str, value: str | None) -> None  # name in {"deploy-mode", "read-only"}; None removes
```

`stack/state/stack.json` (written by `stack.ps1 up`): `{"project", "wiki_url", "files_url", "overlays": [...], "web_image": "sha256:..."}`.

### C8 API client (`wikilib/mwapi.py`, WB-10)

```python
class ApiError(Exception): code: str; info: str; data: dict
class MwApi:
    def __init__(self, wiki_url: str, user_agent: str = "cimwiki-p0/1", timeout: float = 30.0)
    def login(self, login: str, password: str) -> None
    def get(self, **params) -> dict
    def post(self, **params) -> dict        # raises ApiError when the reply has "error"
    def token(self, kind: str = "csrf") -> str
    def edit(self, title: str, text: str, summary: str, *, baserevid: int | None = None,
             createonly: bool = False, nocreate: bool = False) -> dict
    def latest(self, title: str) -> tuple[int | None, str | None]     # (revid, text) or (None, None)
    def revisions(self, title: str, *, newer_than: int | None = None, limit: int = 50) -> list[dict]  # ids, user, sha256 of text
    def userinfo(self) -> dict              # groups, implicitgroups, rights
    def upload(self, filename: str, data: bytes, comment: str, *, ignorewarnings: bool = False) -> dict
    def patrol(self, revid: int) -> dict
    def logevents(self, letype: str, **params) -> list[dict]
```

`format=json`, `formatversion=2`, cookies in an `http.cookiejar.CookieJar`, `multipart/form-data` for uploads built with the stdlib.

### C9 `CimWikiGuard` extension (WB-09 creates, later packets fill)

`stack/extensions/CimWikiGuard/extension.json` registers, from WB-09 on: `EditFilterMergedContent` → `CimWikiGuard\PublishGuard::onEditFilterMergedContent` (WB-11), `getUserPermissionsErrors` → `CimWikiGuard\NamespaceFence::onGetUserPermissionsErrors` (WB-12), `ModerationIntercept` → `CimWikiGuard\UploadOnlyModeration::onModerationIntercept` (WB-14), `LoadExtensionSchemaUpdates` → `CimWikiGuard\ProbeSchema::onLoadExtensionSchemaUpdates` (WB-18). WB-09 writes each class as a stub that returns `true` and does nothing. Later packets edit only their own class file and add i18n keys in `i18n/en.json` only if their packet says so.

---

## Wave 1: harness

Merges into `sgw-wiki/wave1` in the merge order of the ledger README (D-WB14 is superseded by D-WB1). WB-01 merges first; ops cuts WB-02 to WB-05 from `sgw-wiki/wave1` after it.

### WB-01 Incubator root, layout check, test runner

**Implementer:** packet-coder (H). **Size:** S. **Wave:** 1. **Depends on:** D-WB1. **Host:** windows.
**Branch:** `sgw-wiki/wb-01-root`. **Worktree:** `sgw-wiki-wb01`. **Subject:** `sgw-wiki: repo root, layout check and test runner (WB-01)`.
Depends on: D-WB21 (repo exists, initial commit on `main`). Rules: R1-R11. Contract: C1, C2. Worktree command, run from a clone of the wiki repo: `git worktree add ../sgw-wiki-wb01 -b sgw-wiki/wb-01-root`.

Files (all new, under `<W>`):

- `.gitattributes`: `* text=auto eol=lf` first, then the lines below; `stack/overlays/README.md merge=union` (overlays go in `stack/overlays/<name>.md`); `*.md text eol=crlf`; `*.ps1 text eol=crlf`; `*.py *.php *.lua *.yml *.yaml *.json *.sh *.conf text eol=lf` (one pattern per line); `Dockerfile text eol=lf`; `*.png binary`.
- `.gitignore`: `.venv/`, `__pycache__/`, `stack/vendor/`, `stack/state/`, `.claude/state/`, `*.pyc`.
- `README.md`: what the wiki repo is (one paragraph, links to the dossier by its Cimmeria `main` URL for `docs/analysis/sgw-wiki/`, and to this ledger), the C1 tree and the C2 table.
- `CLAUDE.md` (≤ 80 lines): the wiki repo's core rules for its sessions, condensed from the dossier's `harness-design.md` § 2-§ 5 (read from the Cimmeria checkout, R11): orchestrator dispatches only; publisher is a script and the only wiki credential holder for agents; prose namespaces only; evidence rules R6; CRLF docs; 500-line cap; tests via `tools/dev/test.ps1`; no IPs, credentials or account names.
- `AGENTS.md` (≤ 40 lines): the same rules for Codex, pointing at `CLAUDE.md`.
- `requirements-dev.txt`: `PyYAML==6.0.3` and `cryptography==48.0.0`.
- `tools/dev/bootstrap.ps1`: creates `<W>/.venv` with `python -m venv`, installs `requirements-dev.txt`, prints `bootstrap status=ok python=<version>`.
- `tools/dev/test.ps1`: params `[switch]$Lint`, `[switch]$Contract`, `[string]$Pattern = "test_*.py"`. Resolves `<W>` from `$PSScriptRoot`; uses `<W>/.venv/Scripts/python.exe` (exit 2 with "run bootstrap.ps1" if missing); runs from `<W>`. Unit: `python -m unittest discover -s tests/unit -t . -p $Pattern`. Contract: exit 3 with `stack is down` unless `stack/state/stack.json` exists and a GET of its `wiki_url` + `/api.php?action=query&meta=siteinfo&format=json` returns 200; then sets `$env:CIMWIKI_CONTRACT = "1"` and discovers `tests/contract`. Lint: runs `python <f>` for each `tools/ci/check_*.py` (glob, sorted), then for each `stack/**/*.php` `docker run --rm -v "<W abs>:/src:ro" php:8.3-cli php -l /src/<rel>` (the image is pinned by digest in `stack/versions.lock.json` once WB-09 lands; read `php_lint_image` from it if present, else `php:8.3-cli`), then `docker compose -f stack/compose.yaml config -q` if that file exists. Last line as C2.
- `tools/ci/check_layout.py`: exits 1 listing anything missing from: the files of this packet, `tests/__init__.py`, `tests/unit/__init__.py`, `tests/contract/__init__.py`, `evidence/p0/.gitkeep`, `evidence/p1/.gitkeep`, `evidence/gates/README.md`, `wikilib/__init__.py`, `docs/style/README.md`, `docs/runbooks/README.md`, `docs/campaigns/README.md`, `tests/visual/README.md`. Requires `CLAUDE.md`, `AGENTS.md` and `.claude/settings.json` under `<W>`; fails on a `.claude/` folder or any `*.wiki.md` file. Scans with `git ls-files`, falling back to a directory walk that skips `.venv`, `stack/vendor` and `stack/state` (a `CLAUDE.md` inside `.venv/x/` is ignored). Exposes `def problems(root: Path) -> list[str]`.
- The placeholders listed above. `evidence/gates/README.md` says: gate evidence is written only against a real release (launch-gate-evidence rule 1); nothing writes here before W3. The three `docs/*/README.md` and `tests/visual/README.md` each say in two lines what will live there (harness-design § 8, visual-qa.md).
- `tests/unit/test_layout.py`: calls `problems()` on the real root (expects `[]`) and on a temp copy with `CLAUDE.md` renamed away (expects one problem naming `CLAUDE.md`), and on a copy with a `CLAUDE.md` inside `.venv/x/` (expects `[]`).

Acceptance: `bootstrap.ps1` prints `status=ok`; `test.ps1` → `status=pass`; `test.ps1 -Lint` → `status=pass`; `git -C <worktree> ls-files --eol` shows `w/crlf` for every `.md` and `.ps1` and `w/lf` for the rest, including `requirements-dev.txt`, on a fresh clone. Reverting `check_layout.py`'s `.claude` rule fails `test_layout`.

### WB-02 Agent definitions, part 1

**Implementer:** packet-coder (H). **Size:** S. **Wave:** 1. **Depends on:** WB-01 (cut from `sgw-wiki/wave1`). **Host:** windows.
**Branch:** `sgw-wiki/wb-02-agents-1`. **Worktree:** `sgw-wiki-wb02`. **Subject:** `sgw-wiki: agent definitions, part 1 (WB-02)`.
Rules: R1-R11.

Write `<W>/.claude/agents/<name>.md` for: `orchestrator`, `architect`, `page-drafter`, `page-enricher`, `fact-checker`, `style-reviewer`, `page-designer`, `design-reviewer`, `data-steward`. Source for each: its row in [harness-design.md § 3](../sgw-wiki/harness-design.md) (role, model, tools, what it may write) and § 4-§ 6. Shape of each file (≤ 60 lines, CRLF):

```markdown
---
name: <name>
description: <one sentence from the roster row: what it does and when to use it>
model: <haiku|sonnet|opus, as the roster row says>
tools: <comma list; no shell for orchestrator, page-drafter, page-enricher, fact-checker, style-reviewer>
---
<3-6 short paragraphs: job, inputs, outputs and where they are written, what it must never do (no wiki credential; the publisher is a script), its one-line return format>
```

Add a unit test `tests/unit/test_agents_part1.py` that parses each of the nine files' front matter (split on the `---` lines; no YAML library needed) and asserts `name` equals the file stem, `description` is non-empty, and `model` is one of `haiku`, `sonnet`, `opus`, and that `model` matches the roster row (harness-design § 3) for all 18 agents. For each agent whose roster row says no shell, `tools` has no Bash or PowerShell; for fact-checker, style-reviewer, design-reviewer and security-reviewer, `tools` has no Write or Edit. It fails if a file is deleted or its front matter is broken.

Acceptance: `test.ps1` and `test.ps1 -Lint` pass. No file outside `.claude/agents/` and that test changes.

### WB-03 Agent definitions, part 2

**Implementer:** packet-coder (H). **Size:** S. **Wave:** 1. **Depends on:** WB-01. **Host:** windows.
**Branch:** `sgw-wiki/wb-03-agents-2`. **Worktree:** `sgw-wiki-wb03`. **Subject:** `sgw-wiki: agent definitions, part 2 (WB-03)`.
Rules: R1-R11.

Same shape and source as WB-02 for: `ops`, `infra-dev`, `upgrade-steward`, `security-reviewer`, `backup-warden`, `patrol-assistant`, `incident-watcher`, `docs-writer`, `memory-curator`. `patrol-assistant` may only read and summarise the patrol queue; it never patrols (D-WB10: marks come from human patrol only). Add `<W>/.claude/agents/README.md`: one table of all 18 agents (name, model, one line) plus the four scripts that are not agents (`publisher`, `sync-bot`, `import-bot`, `visual-qa`) with "a script, no model". Test `tests/unit/test_agents_part2.py` as in WB-02 for these nine (the same roster-model and `tools` assertions), plus: every `.md` in `.claude/agents/` other than `README.md` appears in the README table, and no agent file is named after a script.

Acceptance: as WB-02. Note for the reviewer: after both merge, the README test covers all 18 files.

### WB-04 Skill stubs and the agent-pages lock

**Implementer:** packet-coder (H). **Size:** S. **Wave:** 1. **Depends on:** WB-01. **Host:** windows.
**Branch:** `sgw-wiki/wb-04-skills`. **Worktree:** `sgw-wiki-wb04`. **Subject:** `sgw-wiki: skill stubs and agent-pages lock (WB-04)`.
Rules: R1-R11.

- `<W>/.claude/skills/<name>/SKILL.md` for `wiki-page`, `page-design`, `data-import`, `ship-pr`, `upgrade`, `restore-drill`, `patrol-digest`, `incident`, `retire` (harness-design § 8). Each ≤ 40 lines: front matter `name`, `description` (when to load it), then a "Status: stub, filled by the campaign that builds <W3/W4/A0>" line, the steps known from the dossier as a numbered list, and links to the dossier sections. `retire` covers retiring an agent or a skill (harness-design § 3).
- `<W>/.claude/agent-pages.lock`: JSON, LF: `{"schema": "cimwiki-agent-pages-lock/1", "pages": {}}` with a comment-free README line in `.claude/skills/README.md` explaining it pins `Agent:` page revisions by SHA-256 for the loader (agent-user-pages.md § 3).
- `tests/unit/test_skills.py`: each skill folder has a `SKILL.md` whose front-matter `name` equals the folder name; the lock file parses and has `"pages": {}`.

Acceptance: `test.ps1` and `test.ps1 -Lint` pass.

### WB-05 Hooks and settings

**Implementer:** packet-coder (H). **Size:** S. **Wave:** 1. **Depends on:** WB-01. **Host:** windows.
**Branch:** `sgw-wiki/wb-05-hooks`. **Worktree:** `sgw-wiki-wb05`. **Subject:** `sgw-wiki: session hooks and settings (WB-05)`.
Rules: R1-R11.

Port three Cimmeria hooks; read the originals first (`<cimmeria>/.claude/hooks/shell_guard.py`, `orchestrator_guard.py`, `resume_card.py` in the read-only Cimmeria checkout, R11) and keep their stdin/stdout protocol (JSON on stdin; exit 2 with a reason on stderr to refuse). Each new file ≤ 200 lines, stdlib only.

- `<W>/.claude/hooks/shell_guard.py`: refuses (exit 2) a shell command that is a plain file read (`cat`, `type`, `Get-Content`, `head`, `tail`; use the Read tool), runs tests directly (`python -m unittest`, `pytest`; use `tools/dev/test.ps1`), or contains `git stash`, `git worktree prune`, `git push --force`, `docker system prune` or `docker volume prune`. No cargo rules.
- `<W>/.claude/hooks/orchestrator_guard.py`: when the session's agent is `orchestrator`, refuses Write and Edit outside `docs/campaigns/**` and `.claude/state/**`.
- `<W>/.claude/hooks/resume_card.py`: on SessionStart, reads one line from `.claude/state/active-campaign` and prints the first 40 lines of `docs/campaigns/<name>/RESUME.md`; prints nothing when the pointer is missing or empty.
- `<W>/.claude/settings.json`: registers the three hooks (PreToolUse for shell and Write/Edit, SessionStart for the card). Each hook command is `f="$CLAUDE_PROJECT_DIR/.claude/hooks/<x>.py"; [ -f "$f" ] || exit 0; set -- "$f"; . "$CLAUDE_PROJECT_DIR/.claude/hooks/py.sh"`, the existence guard and launcher of Cimmeria's hooks. Also `"agent": "orchestrator"`; the hooks are live, not inert.
- `<W>/.claude/hooks/py.sh`: a copy of `<cimmeria>/.claude/hooks/py.sh`.
- `tests/unit/test_hooks.py`: run each hook with `subprocess` and a JSON payload: `Get-Content x` refused, `git status` allowed, `python -m unittest` refused, `git stash` refused; orchestrator Write to `tools/x.py` refused and to `docs/campaigns/a/README.md` allowed; a non-orchestrator Write allowed; resume card prints 40 lines from a temp repo with a 50-line RESUME and nothing without a pointer. Each hook command string runs under `sh` with its hook file missing and must exit 0.

Acceptance: `test.ps1` and `test.ps1 -Lint` pass. Reverting any one refusal rule fails a named test.

---

## Wave 2: tooling and the throwaway stack

Ships as one PR from `sgw-wiki/wave2`, cut from `main` after the wave 1 PR merges. Merge order: WB-06, WB-07, WB-08, WB-09, WB-10. WB-10's unit tests need nothing from WB-09; its smoke contract test runs once WB-09 is in its worktree (ops merges `sgw-wiki/wb-09-stack` into WB-10's branch when WB-09 returns `done`).

### WB-06 CI workflows and workflow policy check

**Implementer:** packet-coder (H). **Size:** S. **Wave:** 2. **Depends on:** wave 1. **Host:** windows.
**Branch:** `sgw-wiki/wb-06-ci`. **Worktree:** `sgw-wiki-wb06`. **Subject:** `sgw-wiki: CI workflows and workflow policy check (WB-06)`.
Rules: R1-R11. Model the policy check on Cimmeria's `tools/launcher-release/test_workflow_policy.py` (read it first).

- `<W>/.github/workflows/ci.yml`: `on: pull_request` and `push` to `main`. Top-level `permissions: {}`; job `test` with `permissions: contents: read`, `runs-on: ubuntu-latest`: checkout, setup-python 3.13, `pip install -r requirements-dev.txt`, `python -m unittest discover -s tests/unit -t .`, every `tools/ci/check_*.py`, `php -l` over `stack/**/*.php` (setup-php or the `php:8.3-cli` container), `docker compose -f stack/compose.yaml config -q`.
- `<W>/.github/workflows/image.yml`: `on: workflow_dispatch` only until W3 (no `push:` trigger while this is a P0 prototype; `check_workflows` enforces it). Job `permissions: contents: read, packages: write`. Builds `stack/mediawiki/Dockerfile` (fetching extensions at the commits in `stack/versions.lock.json` first) and pushes to `ghcr.io/${{ github.repository }}` by digest; writes the digest to the job summary.
- `<W>/.github/workflows/release.yml`: `on: workflow_dispatch` from `main` only (first step fails unless `github.ref == 'refs/heads/main'`). Job `permissions: contents: read, packages: read, id-token: write`. Builds the manifest with `python -m wikilib.manifest build ...` (WB-08's CLI) and signs it with `cosign sign-blob --yes --bundle manifest.json.bundle manifest.json` (keyless, D-WB2 pending); uploads both as a release asset.
- Every `uses:` is pinned to a 40-hex commit SHA with a `# vX.Y.Z` comment. Resolve SHAs with `git ls-remote https://github.com/<owner>/<action> refs/tags/<tag>` (dereference annotated tags with `^{}`).
- `<W>/tools/ci/check_workflows.py`: `def problems(workflow_dir: Path) -> list[str]` and a `__main__` that exits 1 with the list. Rules: top-level `permissions` key present (test `'permissions' in data`, never truthiness); the trigger map is read as `data.get('on', data.get(True))`; no `push:` trigger in `image.yml` while the prototype is on; no `pull_request_target`; no `self-hosted` in any `runs-on`; every `uses:` that is not a local path is pinned by 40 hex; `id-token: write` appears only in `release.yml`; `packages: write` only in `image.yml`; no `secrets.` reference except `GITHUB_TOKEN`.
- `tests/unit/test_check_workflows.py`: the real folder → `[]`; temp copies that each break one rule (add `pull_request_target`, `runs-on: self-hosted`, `uses: actions/checkout@v4`, `id-token: write` in `ci.yml`, drop top-level `permissions`, add a `push:` trigger to `image.yml`) → exactly one problem each.

Acceptance: `test.ps1` and `test.ps1 -Lint` pass. The PR's `ci.yml` run is green; link it in the report.

### WB-07 Evidence writer and evidence check

**Implementer:** packet-coder (H). **Size:** S. **Wave:** 2. **Depends on:** wave 1. **Host:** windows.
**Branch:** `sgw-wiki/wb-07-evidence`. **Worktree:** `sgw-wiki-wb07`. **Subject:** `sgw-wiki: prototype evidence writer and check (WB-07)`.
Rules: R1-R11. Contract: C5 (exactly).

- `<W>/wikilib/evidence.py`: `write_evidence` per C5. `check_commit` from `git -C <root> rev-parse HEAD` (`"unknown"` if git fails). `ran_at` is `datetime.now(timezone.utc)` with `Z`. The IP check uses `ipaddress` on every token matching `[0-9a-fA-F:.]{7,}` that parses as an address.
- `<W>/tools/ci/check_evidence.py`: `def problems(root: Path) -> list[str]`: every `evidence/p0/*.json` and `evidence/p1/*.json` parses, has `schema == "cimwiki-evidence/1"`, `prototype is True`, `tier` equal to its folder, `check` equal to its file stem, and passes the same IP and key checks; every `evidence/gates/*.json` has `prototype is False` and a non-empty `manifest_digest`; no other file types except `.gitkeep` and `README.md`.
- `tests/unit/test_evidence.py`: writing to `"gates"` raises; a bad check name raises; an observation containing the IP built at run time as `".".join(("10","0","0","5"))` raises; `127.0.0.1` is allowed; the written file round-trips with `prototype: true`. `tests/unit/test_check_evidence.py`: a temp tree with a good p0 file → `[]`; a p0 file with `prototype: false` → one problem; a gates file with `prototype: true` → one problem.

Acceptance: `test.ps1`, `test.ps1 -Lint` pass. Reverting the `gates` refusal fails a test.

### WB-08 Release manifest and approval record

**Implementer:** rust-gameserver-dev (S). **Size:** S. **Wave:** 2. **Depends on:** wave 1. **Host:** windows.
**Branch:** `sgw-wiki/wb-08-manifest`. **Worktree:** `sgw-wiki-wb08`. **Subject:** `sgw-wiki: release manifest and approval record, ed25519 prototype (WB-08)`.
Rules: R1-R11. Contract: C6 (exactly).

- `wikilib/canonical.py`: `canonical_bytes(obj) -> bytes` and `sha256_hex(data: bytes) -> str`.
- `wikilib/signing.py`: `TrustConfig`, `SignatureError`, `sign_ed25519`, `verify_signature`, `generate_ed25519() -> tuple[bytes, bytes]` (private PEM, public PEM) using `cryptography.hazmat.primitives.asymmetric.ed25519`. `kind == "sigstore-keyless"` raises `NotImplementedError("D-WB2: W3 implements keyless verification")`.
- `wikilib/manifest.py`: `ManifestError`, `build_manifest`, `verify_manifest` (verifies the signature over the bytes as given, then parses, then validates; validation failures after a good signature still raise), and a CLI `python -m wikilib.manifest build --out <file> --field k=v ...` and `verify --manifest <f> --sig <f> --pubkey <pem>`.
- `wikilib/approval.py`: `ApprovalError`, `build_approval`, `verify_approval`, same rules (C6 field list; `verdicts` non-empty and all `approve`).
- `tests/unit/test_manifest.py` and `tests/unit/test_approval.py`: build, sign, verify round trip; one flipped byte in the file → `SignatureError`; a valid signature over a record missing `base_revid` → `ApprovalError`; a digest without `sha256:` → `ManifestError`; a `reject` verdict → `ApprovalError`; key order does not change `canonical_bytes`.

Acceptance: `test.ps1`, `test.ps1 -Lint` pass. No key file is committed; tests generate keys in a temp dir.

### WB-09 Throwaway stack

**Implementer:** rust-gameserver-dev (S). **Size:** S (about 40k). **Stop-and-split rule:** if the work passes about 40k tokens, stop, commit only passing work, and split the packet along the seam: LocalSettings and rights (WB-09a) apart from compose and nginx (WB-09b). Record the split in the worknote. **Wave:** 2. **Depends on:** wave 1. **Host:** windows.
**Branch:** `sgw-wiki/wb-09-stack`. **Worktree:** `sgw-wiki-wb09`. **Subject:** `sgw-wiki: throwaway MediaWiki 1.47 stack for P0 and P1 (WB-09)`.
Rules: R1-R11. Contract: C1, C3, C4, C9.

Files under `<W>/stack/`:

- `versions.lock.json`: `mediawiki_image` (`mediawiki:1.47@sha256:...`, the digest from `docker buildx imagetools inspect mediawiki:1.47`), `mediawiki_version` (read from the running wiki's siteinfo), `mariadb_image` (11.4), `nginx_image` (`nginx:1.27-alpine`), `php_lint_image` (`php:8.3-cli`), and `extensions`: `Moderation` (`https://github.com/edwardspec/mediawiki-moderation`, the newest commit whose `extension.json` `requires.MediaWiki` admits 1.47), `Bucket` (the repository linked from mediawiki.org's Extension:Bucket page; newest commit admitting 1.47). Commits are 40 hex from `git ls-remote`. Check whether `AbuseFilter` and `Scribunto` ship in the image (`ls /var/www/html/extensions`) and record it in the report.
- `stack.ps1`: `fetch` clones each extension into `stack/vendor/<Name>` at its commit (`git clone --filter=blob:none`, then `checkout`); `up [-Overlay <names>]` generates `stack/state/.env` (random DB and admin passwords, secret key) if absent, picks two free loopback ports, copies the named `overlays/<name>.php` into `stack/state/overlays-active/`, writes `stack/state/stack.json` (C7), runs `docker compose -p cimwiki-<worktree folder name> up -d --build`, waits for the DB, installs with `php maintenance/run.php installPreConfigured` (fall back to `install.php` then restoring our `LocalSettings.php`, and say which in the report), runs `update.php --quick`, and waits for siteinfo; `accounts` per C4; `status` prints one line `stack status=<up|down> project=... wiki_url=...`; `down` runs `docker compose ... down -v` and deletes `stack/state/` entirely. (`checkpoint <dir>` and `restore <dir>` are added by WB-18b, which owns them.)
- `compose.yaml`: services `db`, `web` (`image: ${WEB_IMAGE:-<build>}`, built from `mediawiki/` by default), `files` (nginx). Ports `127.0.0.1:${WIKI_PORT}:80` and `127.0.0.1:${FILES_PORT}:80`. Volumes `db-data`, `images` (shared: `web` read-write at `/var/www/html/images`, `files` read-only). Bind mounts read-only: `mediawiki/LocalSettings.php`, `state/overlays-active/` → `/cimwiki/overlays/`, `state/flags/` → `/cimwiki/flags/`; read-write `state/logs/` → `/cimwiki/logs/`. `files` has no route to `db` (separate network).
- `mediawiki/Dockerfile`: `FROM` the pinned digest; `COPY` `vendor/Moderation`, `vendor/Bucket` and `extensions/CimWikiGuard` into `/var/www/html/extensions/`.
- `mediawiki/LocalSettings.php`: secrets from `getenv()`; `$wgServer` from env; uploads on (`png`, `jpg`, `jpeg`, `webp`; `$wgAllowCopyUploads = false`); `$wgUseRCPatrol = true`; `$wgNamespaceContentModels[3024] = CONTENT_MODEL_JSON;` (not 3022), `$wgGroupPermissions['autoconfirmed']['autopatrol'] = true;`, `$wgCimWikiProbeSchema = (bool)getenv('CIMWIKI_PROBE_SCHEMA')`; namespaces, protection, groups, revocations, grants and fence per C3; `$wgAutopromote['autoconfirmed']` with `APCOND_INGROUPS` `p0-autoconfirm` (D-WB12); flags per C3; `wfLoadExtension` for Moderation (with `$wgModerationEnable = false` here; overlays turn it on), Scribunto if bundled, and CimWikiGuard; `$wgDebugLogGroups['CimWikiGuard'] = '/cimwiki/logs/guard.log'`; then `foreach (glob('/cimwiki/overlays/*.php') as $f) { require $f; }` last. Bucket is not loaded here (WB-16's overlay loads it).
- `files/nginx.conf`: serves `/images/` from the volume; `location ~ ^/images/(temp|deleted|archive|lockdir)/ { return 403; }`; `add_header X-Content-Type-Options nosniff`; `add_header Content-Security-Policy "default-src 'none'; img-src 'self'; sandbox"`; no directory listing.
- `extensions/CimWikiGuard/`: `extension.json` (C9, all four hooks, `AutoloadNamespaces` `CimWikiGuard\\` → `includes/`), four stub classes, `i18n/en.json` with `cimwiki-publishguard-refused` and `cimwiki-fence-refused`.
- `overlays/README.md`: one line per overlay as later packets add them.
- `tests/contract/test_stack_smoke.py`: siteinfo reports the pinned MediaWiki version; `namespaces` include 3016, 3022 and 3024 with the right names; a 1x1 PNG generated in code uploaded as `trusted` is fetchable from `files_url` (200); a GET of `files_url + /images/<prefix>/x` returns 403 for each of the four prefixes `temp`, `archive`, `deleted` and `lockdir`.

Stop and split (N25): this packet is about 40k tokens. If it runs past that, stop and split it in two: LocalSettings and rights in one part, compose and nginx in the other.

Acceptance: `stack.ps1 fetch`, `up`, `accounts`, `status` (`status=up`), `test.ps1 -Contract -Pattern test_stack_smoke.py` pass; `test.ps1 -Lint` passes (php -l and compose config); `stack.ps1 down`. The smoke test fails if the nginx refusal is removed. Report: install path used, bundled extensions, every digest and commit.

### WB-10 API client, stack info, contract test base

**Implementer:** packet-coder (H). **Size:** S. **Wave:** 2. **Depends on:** wave 1, WB-07 (import), WB-09 (smoke). **Host:** windows.
**Branch:** `sgw-wiki/wb-10-api`. **Worktree:** `sgw-wiki-wb10`. **Subject:** `sgw-wiki: MediaWiki API client and contract test base (WB-10)`.
Rules: R1-R11. Contract: C7, C8 (exactly).

- `wikilib/mwapi.py` per C8. Login: GET `meta=tokens&type=login`, then POST `action=login` with `lgname`, `lgpassword`, `lgtoken`; raise `ApiError("login-failed", ...)` unless `result == "Success"`. `edit` sends `baserevid`, `createonly`, `nocreate` only when given and always `token`. `revisions` requests `rvprop=ids|user|content|timestamp`, `rvslots=main`, and adds `sha256` (of the UTF-8 text) to each item (F5).
- `wikilib/stack.py` per C7. `db_query` runs `docker compose -p <project> -f <W>/stack/compose.yaml exec -T db mariadb -N -B -u root -p<from .env> <db> -e <sql>` and refuses (`ValueError`) any SQL not starting with `SELECT` or `SHOW`.
- `tests/contract/base.py`: `class ContractTest(unittest.TestCase)`; `setUpClass` raises `unittest.SkipTest` unless `CIMWIKI_CONTRACT == "1"` (test.ps1 sets it only when the stack is up, D-WB19); `cls.stack = load_stack(root)`; `def api(self, role) -> MwApi` (cached, logged in); `def unique_title(self, ns_prefix: str, stem: str) -> str` (adds a short random suffix); `def png(self, w=2, h=2, rgb=(0, 0, 0)) -> bytes` (stdlib `zlib` and `struct`, no files); `def record(self, tier, check, result, observations, notes="")` → `write_evidence(... stack=stack_meta(root))`.
- `tests/unit/test_mwapi.py`: a stdlib `http.server` in a thread fakes `api.php`: login flow, a token, an error reply raising `ApiError` with its code, an edit carrying `baserevid`, `revisions` computing `sha256`. `tests/unit/test_stack.py`: `config_hash` changes when an active overlay, `files/nginx.conf`, `compose.yaml` or `mediawiki/Dockerfile` changes, and not when the order of overlay files on disk changes; `db_query("DELETE ...")` raises.
- `tests/contract/test_roles.py`: every role in C4 logs in; `userinfo` groups match C4; `autoconfirmed` is in `implicitgroups` for every human role except `user`.

Acceptance: `test.ps1` and `test.ps1 -Lint` pass; with WB-09 merged in, `stack.ps1 up`, `accounts`, `test.ps1 -Contract -Pattern test_roles.py` pass, then `down`.
