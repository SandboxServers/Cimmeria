# repo-split: translate-and-verify migration

> **Status:** design proposal v2, 2026-12-05, companion to the [campaign README](README.md) (§ 7). Covers the pipeline, the secrets-scrub gate, the manifest, the checklists per page kind, the verifier per area and the packet shapes. The packets themselves are sliced per area from the triage manifest, after the owner rules on D11, D14, D21 and D24.

## 1. The pipeline

| Step | Who | Input | Output |
|---|---|---|---|
| 1. Triage | `tools/wiki/triage.py`, then one triage-review packet per area (the area's verifier) | the repo tree at a pinned SHA | the manifest rows for the area: kind, tier, proposed disposition, verifier, target title, packet bin |
| 2. Translate | `tools/wiki/translate.py`, run inside the verify packet | a repo doc and its frontmatter | staged wikitext with the infobox filled from the frontmatter and links mapped to wiki titles (unmapped links listed) |
| 3. Scrub | `tools/wiki/scrub.py`, run by `translate.py` and again by `publish.py` | staged wikitext | pass, or `path:line:rule` findings with values masked |
| 4. Verify | the domain advisor for the area (§ 6), inside the verify packet | the staged page, the code at the pinned SHA, the RE evidence | a disposition, the checklist result, corrections made to the staged page, `{{Unverified}}` on claims it could not confirm |
| 5. Draft | `tools/wiki/publish.py` as `CimmeriaBot-docs`, inside the verify packet | the verified staged page | `Draft:<target title>` with `{{Draft notice}}` |
| 6. Review | packet-reviewer at the wave boundary | the wave's drafts and manifest rows | `{{Draft review}}` on each draft (approve or fix), the wave note |
| 7. Promote | ops runs `publish.py promote --wave <W>` as `CimmeriaBot-promote` | approved drafts | content or `Archive:` pages; ADR numbers assigned; manifest rows marked `promoted` with the oldid |
| 8. Cut-over | a packet-coder packet per area, in the server repo | a fully promoted area | the area's docs deleted, `MOVED.md`, citations and skill links rewritten to `wiki:`, the moved-area guard extended |

Staged wikitext lives outside git (`$CIMMERIA_WIKI_STAGING`, default `../wiki-staging/<packet>`); the `Draft:` namespace is the durable staging. The manifest is the only migration state committed to the server repo, one file per packet: `docs/analysis/repo-split/manifest/<area>/<packet>.csv`, so parallel packets never conflict.

## 2. The secrets-scrub gate

**Scope.** Excluded from the wiki: keys, tokens, passwords and other credentials; account names; IP addresses; hostnames of our own hosts; personal user names in paths; email addresses outside an allowlist; anything on the private denylist. Everything else is public, security findings included.

**Rules** (in `tools/wiki/scrub_rules.toml`, reviewed by network-security-auth):

| Rule | Pattern | Allowlist |
|---|---|---|
| `gitleaks` | gitleaks default rules, pinned version | gitleaks allowlist file |
| `ipv4`, `ipv6` | addresses | `127.0.0.0/8`, `0.0.0.0`, `::1`, `::`, `192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24`, `2001:db8::/32`; a dotted quad preceded by `v`, `version`, `build` or inside a semver context is a version, not an address |
| `own-host` | hostnames of our hosts, from the denylist | none |
| `home-path` | `C:\Users\<name>\`, `/home/<name>/`, `/Users/<name>/` | `<user>`, `%USERNAME%`, `$HOME`, `~` |
| `auth-header` | `Authorization:`, `Bearer <token>`, `Basic <b64>` with a value | placeholders such as `<token>` |
| `assignment` | `*_TOKEN`, `*_KEY`, `*SECRET*`, `*PASSWORD*` followed by `=` or `:` and a value | empty values and `<...>` placeholders |
| `webhook` | Discord, Slack and generic webhook URLs with a token part | none |
| `pem` | PEM private key and certificate blocks | none |
| `email` | email addresses | `noreply@anthropic.com`, project role addresses listed in the allowlist |
| `denylist` | account names, real names, hostnames from `$CIMMERIA_SCRUB_DENYLIST` (a file outside git) | none |

**Behaviour.** Exit 0 on pass; exit 1 with findings as `path:line:rule:<masked>`; exit 2 when the denylist file is missing (the gate never runs without it; in CI the file comes from a repository secret, and on agent hosts from the credential store). `--redact` replaces each hit with `<redacted: rule>`; the lab publisher always redacts, the migration never does (a human or verifier decides, because a redacted IP in a runbook usually means the sentence needs rewriting). A false positive goes on the allowlist with a reason, in a PR reviewed by network-security-auth.

**Test corpus.** `tools/wiki/tests/scrub/` holds planted positives for every rule and the known false-positive shapes (version strings, RFC 5737 examples, placeholder tokens); the gate's own CI runs it.

**AbuseFilter.** The live wiki carries the same patterns except gitleaks' long tail: the denylist as a hidden filter, the rest public. A hit on save is refused with a message pointing at the editing policy.

## 3. Manifest schema

One CSV row per source file:

| Column | Values |
|---|---|
| `path` | the repo path at `source_sha` |
| `source_sha` | the pinned server SHA the packet verified against |
| `bytes`, `last_commit` | size; date of the last commit touching it |
| `inbound_code_refs` | Rust and seed citations to it (F7) |
| `area` | from § 6 |
| `kind` | the page kind (README § 8) |
| `tier` | `A` (current candidate, full checklist), `B` (campaign summary), `C` (archive, light check), `R` (raw, not imported) |
| `proposed` | the triage's disposition |
| `disposition` | the verifier's disposition (README § 7.2) |
| `target` | the wiki title, or the page it is folded into |
| `verifier` | the agent or wiki user |
| `checklist` | the failed check ids, empty when all passed |
| `unverified_claims` | count of `{{Unverified}}` wraps |
| `packet`, `draft_oldid`, `promoted_oldid` | packet id; revision ids once drafted and promoted |
| `note` | one line; required for `drop`, `historical` and every override of `proposed` |

Triage rules for `proposed`: a closed campaign folder becomes one tier B row for its `README.md` plus tier C or `drop` for the rest (D24); `docs/drafts/` is a spec draft (D11); a Phase 0 frontmatter status of superseded or historical is tier C; `reverse-engineering/decompiled` is tier R; everything else is tier A.

## 4. Checks for every page

| Id | Check |
|---|---|
| C1 | The scrub passes. |
| C2 | Every code path the page cites exists at `source_sha`, or the page is historical and says so. `translate.py` lists the missing ones. |
| C3 | `status` is from the list, with a reason when it is not `implemented` or `accepted`. |
| C4 | `superseded_by` and `supersedes` resolve, both ways. |
| C5 | Every link is a wiki title, a `{{Cite code}}` at a commit, or a permalink; no repo-relative path survives. |
| C6 | Every wire constant (opcode, method index, typeID, layout) matches `docs/protocol/` at `source_sha` and the RE evidence; a typeID is the client's clientIndex. A mismatch is fixed or wrapped in `{{Unverified}}`, never copied. |
| C7 | The infobox has every required field for its kind, and `last_verified`, `verified_against` and `verified_by` are set; an unknown optional field is left out, never written as "Unknown", "?" or "TBD" (the translator drops such frontmatter values); the page follows the section order of its formatting guideline ([wiki-design.md § 6](wiki-design.md#6-formatting-guidelines-per-article-type)). |
| C8 | No hand-written status banner remains in the body. |

## 5. Checklists per page kind

Each kind adds these to C1-C8.

| Kind | Checks |
|---|---|
| System | S1 the `impl_status` matches what the code does (the handlers exist and are wired, not stubs); S2 each "original behaviour" claim cites an `RE:` page, legacy evidence or a lab row, or is `{{Unverified}}`; S3 known gaps match the gap analysis row; S4 the seeds named exist under `db/resources/` |
| Message | M1 the method index and argument list match the dispatch table and the `.def` at `source_sha` (the sync bot's gen data is the reference); M2 the handler path exists and handles it (handled, stubbed or unhandled, judged from the code); M3 RE claims about client behaviour cite an `RE:` page |
| Entity | E1 the typeID is the clientIndex; E2 the `.def` file and counts match the gen data; E3 the server crate exists |
| ADR | A1 the decision is still what the code does (implemented), is planned (accepted), or is not (superseded or rejected, with the successor found or the reason); A2 the context names its campaign; A3 alternatives and consequences are present or marked as not recorded; A4 numbering is left to promotion |
| RE finding | R1 the binary and its SHA-256 are named; R2 each address or function claim is reproducible by the recorded method (re-lookup skill; the cheapest source first); R3 confidence is set; R4 consumers (code citing it) are listed from the citation grep; R5 a finding contradicted by a later one is superseded, not edited |
| Guide or runbook | G1 every command exists and its flags are current (the tool's `--help` or source at `source_sha`); G2 the commands for both shells are given where the guide applies to both; G3 no host addresses, account names or personal paths |
| Operations | G1-G3; O1 the services, ports and dashboards named exist in `docker/` or `config/` at `source_sha` |
| Spec chapter (verified) | P1 each claim is confirmed by RE, legacy evidence or a lab row, or wrapped in `{{Unverified}}`; P2 the chapter's systems link to their system pages |
| Spec draft | P3 `status: draft`, the claim notice, no per-claim check (D11) |
| Security finding | X1 the fix status is judged from the code at `source_sha` (open, fixed with the PR, mitigated, accepted); X2 the exploit detail is kept (everything is public) and secrets are not |
| Status | T1 hand-maintained counts are replaced by Cargo queries; prose claims are dated |
| Campaign summary (tier B) | B1 goal, outcome and lineage from the ledger README; B2 the outcome spot-checked against the code (one or two claims); B3 each `D-xx` row with lasting effect becomes an ADR draft or is marked campaign-local; B4 durable material in the folder (contracts, RE tables, data dictionaries) is flagged for its own tier A row; B5 the raw ledger permalink at `pre-wiki-split` |
| Archive (tier C) | C1, C3, C4 and a one-line reason only |

## 6. Verifiers by area

| Area | Verifier | Second reader for the wave review |
|---|---|---|
| Protocol: messages, entities, mailboxes, the wire, engine | bigworld-engine-advisor | network-security-auth for auth and login messages |
| Architecture ADRs (code structure, services, build, observability) | rust-gameserver-dev | the area advisor when the ADR is about one system |
| Combat, abilities, cover, line of sight | combat-systems-advisor | |
| Items, inventory, vendors, crafting, loot, black market | items-systems-advisor | |
| Missions, dialogs, content chains | mission-systems-advisor | |
| Minigames | minigame-systems-advisor | |
| Movement, teleport, gates, spaces | movement-teleport-advisor | |
| NPC AI, spawns, navmesh | npc-ai-spawn-advisor | |
| AoI, witnesses, broadcast | aoi-witness-broadcast | |
| Chat, contacts, organisations, squads, mail, trade, duels | social-systems-engineer | |
| Persistence, schemas, seeds | database-persistence | |
| Auth, crypto, the security audit's auth category | network-security-auth | |
| Server-authority audit findings (the other categories), `audits/` | server-authority-enforcer | the area advisor |
| RE findings, toolchain, binaries, legacy evidence | game-archaeology-specialist | bigworld-engine-advisor for wire findings |
| The Bible | game-archaeology-specialist | the area advisor |
| Testing, UAT guides, lab docs | testing-validation-engineer | |
| Operations, building, host guides | rust-gameserver-dev | |
| Campaign summaries, status docs, archive tier | documentation-writer | the area advisor spot-checks B2 |

Template conformance (C5, C7, C8 and the formatting guideline) is the packet-reviewer's job at the wave boundary, not the verifier's.

## 7. Packet shapes

All packets are about 40k working tokens. Every packet carries its own rules, because packet-coders and domain agents skip CLAUDE.md.

| Packet | Agent | Size rule | Commits |
|---|---|---|---|
| Triage review | the area's verifier | about 200 manifest rows | the area's manifest file |
| Verify | the area's verifier | at most about 70 KB of source text, one area, one verifier; the triage bins them | its manifest file (dispositions, oldids) |
| Campaign summaries | documentation-writer | about 6 campaigns | its manifest file |
| Archive tier | documentation-writer | about 25 tier C files | its manifest file |
| Cut-over | packet-coder | one area; split by citation count if the rewrite exceeds the budget | the deletion, `MOVED.md`, citation and skill rewrites, the moved-area guard paths |

Rules to inline in every verify packet:

1. Pin: read the code at `source_sha` only; record it in every row.
2. Run `translate.py`, then verify, then `publish.py draft`; never write outside `Draft:`.
3. A wire constant is checked against `docs/protocol/` and the RE evidence, never against a draft chapter or a ticket; typeIDs are clientIndex values.
4. RE questions follow the re-lookup order: repo docs and dispatch tables, then the Ghidra MCP, then headless Ghidra; no live client without the user's OK.
5. Unconfirmed claims are wrapped in `{{Unverified|reason}}`, not deleted and not asserted.
6. The scrub must pass; never redact to make it pass without rewriting the sentence.
7. Commit only the manifest file; `docs/` files are CRLF; no cargo calls (no compile is needed).
8. Return the one line of the brief's reporting section.

Waves: about 6 verify packets of one area, or of two small areas with the same verifier. A wave ships as one PR of manifest files on an integration branch; its drafts are reviewed on the wiki at the wave boundary, then promoted. The area's cut-over packet runs after its last wave is promoted and ships as its own PR.

## 8. Area order and estimate

Order, most-cited and most-misleading first: protocol and entities (generated data, prose verify only); architecture ADRs (S1-S5); systems and reference (`engine/`, `gameplay/`, `content/`, `client/`, `technical/`); RE; guides, operations and testing; security audits and audits; the Bible; status docs; closed campaigns (tier B); the archive tier.

Estimate before triage: about 12 MB of tier A text (architecture 2.0, RE 4.0, the five reference folders 3.5, guides 0.9, operations 0.5, security and audits 0.9, status 0.3), so 120-180 verify packets; about 100 campaign summaries in 17 packets; several hundred tier C files in about 15 packets; 10 cut-over packets. That is 25-30 waves. The triage measures it and replaces this estimate before any verify packet is sliced.
