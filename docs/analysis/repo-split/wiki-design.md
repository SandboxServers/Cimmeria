# repo-split: wiki design

> **Status:** design proposal v2, 2026-12-05, companion to the [campaign README](README.md); reconciled the same day with the verified [GW1 wiki reference](gw1-wiki-reference.md). Covers the model, namespaces and rights, the Cargo schema, the template set (infoboxes, inline templates, notices, navboxes, Main Page templates), maintenance categories, formatting guidelines, the Main Page and the lab evidence pages. Nothing here is built yet; § 9 lists what the Phase 1 and 2 spikes must confirm.

## 1. The model: Guild Wars 1 wiki

### 1.1 What we take from it

Every pattern below was read on the live wiki on 2026-12-05 and is recorded, with the page it came from, in [gw1-wiki-reference.md](gw1-wiki-reference.md) (cited here as "ref § X"). Adopted:

- **A Main Page built only from templates** (ref § A): `{{Main page header}}`, a `{{latest update}}` line, then seven `{{Main page box}}` blocks. Only the parts that change are transcluded subpages (`Main Page/featured article`, `Main Page/activities`) or automatic queries (the latest game-update date is a `#dpl` query); the hub boxes are one level of `;hub : links` and stay put. Changes to the page are proposed on `Main Page/editcopy`.
- **One infobox per article type** (ref § B, D), documented on `/Documentation` subpages, with parameters written in the documented order. The infobox assigns every category from its parameters: content categories, fallback categories for a real "none" value (Untyped, No Attribute), and "missing X" maintenance categories (Skills missing concise description).
- **An unknown infobox field is left out**, never filled with "Unknown" or "?" (ref § D).
- **One formatting guideline per article type** (ref § B, C, E), grouped general, environment, character and item. Each fixes the section order (stub, infobox, body, then the optional Notes, Trivia and See also), says "omit empty sections" and "strip template comments", and has a `GWW:` shortcut. Guidelines are recommendations, the general guide wins on conflict, and each carries an accepted or under-review banner.
- **Stubs per article type, each stating its own removal criteria**: the skill stub goes once description, progression and acquisition are done (ref § D).
- **A notice vocabulary** of 73 templates in families: content state, navigation, meta, provenance, guild and talk-page state (ref § B).
- **Dated confirmation notes and no unconfirmed content**: a boss skill list confirmed with a Signet of Capture gets a dated "Skills SoC confirmed" note on the talk page, and the rule is "avoid adding unconfirmed skills" (ref § D).
- **A per-page history template**: `Skill history`, and `Unchanged skill history` for a skill that never changed (ref § B).
- **Verbatim transcription and fixed sort orders** (storyline, then alphabetical, then profession), so diffs stay small (ref § E).

Not read on 2026-12-05, so the design does not rely on them: how notices are styled and placed next to the infobox, that wiki's talk-page and policy conventions, and its patrol practice. Navboxes and parameter-driven status notices are our own additions; the reference does not show them.

### 1.2 How we adapt it

Our subject is not the game as a player meets it; it is the emulator, the protocol, the systems and the evidence for both. So every article separates two things the Guild Wars wiki did not need to: **what the original game did** (cited to RE findings, legacy data or lab evidence) and **what Cimmeria does** (cited to code at a commit).

| Guild Wars 1 wiki pattern (ref §) | Cimmeria Wiki form |
|---|---|
| Main Page of `Main page box` templates; dynamic parts transcluded or queried; `editcopy` proposals (A) | the same build: `{{Main page header}}`, `{{Latest update}}`, `{{Main page box}}` blocks; dynamic boxes are `Main Page/<box>` subpages or Cargo queries; hub boxes one click deep; changes proposed on `Main Page/editcopy` (§ 4.6, § 7) |
| Skill infobox assigning every category, maintenance ones included (D) | every infobox assigns its content, "none" and "missing X" categories from its parameters (§ 4.2, § 5) |
| Unknown field left out (D) | the same; the lint bot also flags placeholder values such as `unknown`, `?` and `TBD` (§ 5) |
| Skill, NPC and quest articles (C) | `Protocol:` message articles; `Protocol:` entity and main-namespace system articles; `Campaign:` articles |
| Formatting guideline per type, grouped, with a section order and a shortcut (B, C) | a general guide plus one per type under `Cimmeria Wiki:Formatting/`, grouped protocol, systems, evidence and project, each with a skeleton and a `CW:FMT/<kind>` shortcut (§ 6) |
| Stubs with removal criteria (D) | `{{Stub\|kind}}` renders the kind's removal criteria from its guideline (§ 4.3, § 6) |
| Notice vocabulary placed by hand (B, D) | two families: lifecycle notices, placed only by `{{Lifecycle}}` from parameters (our addition, against the S2 double banner), and an editorial vocabulary placed by hand (§ 4.4) |
| "Skills SoC confirmed" dated talk note; "avoid adding unconfirmed skills" (D) | `{{Confirmed}}`: a dated note next to the claim on the article itself, stored in Cargo (§ 4.3); no `Protocol:` page for a name absent from the `.def` files and the dispatch tables (§ 6) |
| `Skill history`, `Unchanged skill history` (B) | `{{Change history}}` with `{{Change}}` rows stored in Cargo, wire rows added by the sync bot, `\|unchanged=` for a page with none (§ 4.3) |
| Notes and Trivia (C) | "Known gaps", "Notes" and "Open questions" sections |
| (no equivalent) | `Lab:` evidence pages and `RE:` finding pages: the evidence the other articles cite |

## 2. Namespaces and rights

Namespace numbers are assigned in Phase 1 (custom namespaces from 3000, each with its talk namespace). Rights by group, enforced with Lockdown:

| Namespace | Read | Edit | Create | Move |
|---|---|---|---|---|
| (main), `Protocol`, `RE`, `Spec`, `Campaign` | all | autoconfirmed, maintainer, `CimmeriaBot-promote` | same | maintainer, promote bot |
| `ADR` | all | maintainer, promote bot | same | maintainer, promote bot |
| `Lab` | all | `CimmeriaBot-lab`, sysop | same | sysop |
| `Archive` | all | maintainer, promote bot | same | maintainer, promote bot |
| `Draft` | all | user (any registered), `CimmeriaBot-docs` | same | maintainer, promote bot |
| `Template`, `Module`, `MediaWiki` | all | `CimmeriaBot-deploy`, sysop | same | sysop |
| `Cimmeria Wiki` | all | autoconfirmed; policy pages protected to maintainers; `Drift` and reports to `CimmeriaBot-sync` | same | maintainer |
| `*/gen` subpages | all | `CimmeriaBot-sync`, sysop | same | sysop |
| talk namespaces | all | user | user | maintainer |
| `File` | all | autoconfirmed; `Lab-*` names to `CimmeriaBot-lab` | same | sysop |

Groups: `user`, `autoconfirmed` (automatic), `maintainer` (trusted humans; patrol, rollback, protect, archive moves, roster edits), `lab-reviewer` (outside reviewers; listed on `Cimmeria Wiki:Reviewers`), `bot`, `sysop`. The `bot` flag hides edits from the default recent changes; only the sync and deploy bots get it, so docs, lab and promote edits stay visible to patrollers.

## 3. Cargo schema

Declared in `tools/wiki/site/` and deployed by the deploy bot. One shared table plus one per kind:

| Table | Stored by | Fields |
|---|---|---|
| `Lifecycle` | `{{Lifecycle}}`, called by every infobox | `kind`, `status`, `supersedes` (list of page), `superseded_by` (page), `decided` (date), `last_verified` (date), `verified_against` (string), `verified_by` (string), `code_paths` (list of string), `area`, `migrated_from` (string) |
| `Systems` | `{{System infobox}}` | `area`, `impl_status`, `crates` (list), `advisor`, `gap_row` |
| `Messages` | `{{Message infobox}}` | `entity`, `interface` (base, cell, client), `direction`, `method_index`, `def_file`, `handler`, `handling` (handled, stubbed, unhandled; left out until judged) |
| `Entities` | `{{Entity infobox}}` | `type_id` (the client's clientIndex), `entities_xml_row`, `def_file`, `server_crate` |
| `ADRs` | `{{ADR infobox}}` | `number`, `deciders`, `context_campaign`, `area` |
| `RE_findings` | `{{RE finding infobox}}` | `binary`, `binary_sha256`, `addresses` (list), `method`, `confidence`, `confirmed_by` (list of page) |
| `Campaigns` | `{{Campaign infobox}}` | `slug`, `state`, `started`, `closed`, `predecessor`, `successor`, `ledger_permalink`, `prs` (list) |
| `Lab_runs` | `{{Lab run infobox}}` | `run_id`, `started_utc`, `server_version`, `server_version_source`, `client_sha256`, `specs` (list), `coordinator`, `campaign`, `pr` |
| `Lab_rows` | `{{Lab evidence}}` | `run_id`, `section`, `row`, `system`, `result`, `required_native`, `native_used`, `messages` (list of page), `superseded_by` |
| `Lab_reviews` | `{{Lab review}}` on `Lab talk:` pages | `row_page`, `reviewer`, `verdict`, `checked` (list), `date` |
| `Drift` | `{{Drift row}}` on `Cimmeria Wiki:Drift` | `page`, `since_commit`, `changed_paths` (list), `checked` (date) |
| `Draft_reviews` | `{{Draft review}}` on drafts | `draft`, `target`, `reviewer`, `checklist`, `verdict`, `date` |
| `Changes` | `{{Change}}` rows on articles and on `/gen` subpages | `page`, `date`, `kind` (wire, behaviour, status, doc), `what`, `ref` (PR, ADR or commit range), `by` |
| `Confirmations` | `{{Confirmed}}` | `page`, `section`, `claim`, `how` (client, lab, re, legacy, capture), `ref` (page), `date`, `commit`, `by` |
| `Notices` | each content-state notice (§ 4.4) | `page`, `notice`, `reason`, `date` |

Agent filters use `Lifecycle.status IN ('draft','proposed','accepted','implemented')` plus the namespace confinement; readers see the same split through the notices and the navigation.

## 4. Templates

### 4.1 `{{Lifecycle}}`

Every infobox calls it with the lifecycle keys (README § 8). It stores the `Lifecycle` row, renders the status line inside the infobox, and places exactly one top-of-page notice from the lifecycle family (§ 4.4):

| Condition | Notice |
|---|---|
| `status = superseded` | `{{Superseded}}`: "Superseded by [[successor]] on <date>. Read that page." |
| `status = historical` | `{{Historical}}`: "Historical record; describes a state that no longer exists." |
| `status = deprecated` or `rejected` | `{{Deprecated}}` or `{{Rejected}}`, with the reason |
| `status = proposed` or `draft` | `{{Proposed}}` or `{{Claim}}` ("a claim, not evidence") |
| a `Drift` row newer than `last_verified` | `{{Stale}}`: "Code under this page changed since it was verified" with the changed paths |
| `last_verified` older than 180 days | `{{Stale}}` with the age |
| page in `Draft:` | `{{Draft notice}}` with the review state |
| `migrated_from` set and the area not cut over | `{{Mirror}}`: "The repo copy is canonical until this area's cut-over." |

It also assigns the maintenance categories (§ 5). The lifecycle notice templates refuse to render outside `{{Lifecycle}}` (a guard parameter), so a hand-placed one shows an error and lands in a category. Editorial notices are a separate family, placed by hand (§ 4.4).

### 4.2 Infoboxes

Every infobox takes the lifecycle keys plus its own fields, and follows GW1's `Skill infobox` (ref § D):

- **It assigns every category from its parameters**: content categories (`<Entity> messages`, `Cell messages`, `<Area> systems`, `Partial systems`), a "none" category when a field's real value is none (`Messages with no arguments`, `Systems with no seeds`), and a `<Kind> missing <field>` maintenance category for each expected field that is absent (§ 5). Editors never add these categories by hand.
- **An unknown value is left out**, never written as `Unknown`, `?` or `TBD`; the infobox renders no row for it.
- **Parameters go in the documented order**; the documentation lives on `Template:<name>/doc`, and the template is in `Category:Infobox templates`.
- **Fields marked (gen)** come from the page's `/gen` subpage, written by the sync bot from the server repo; nobody edits them by hand.

| Infobox | Kind | Own fields |
|---|---|---|
| `{{System infobox}}` | system | `area`; `impl_status` (complete, partial, stub, missing); `crates`; `messages` (auto: Cargo query on `Messages` by system); `seeds` (seed paths); `adrs` (auto); `advisor`; `gap_row`; `original_evidence` (RE and lab pages) |
| `{{Message infobox}}` | message | `entity`; `interface`; `direction`; `method_index` (gen); `def_file` (gen); `args` (gen); `dispatch_row` (gen); `handler` (code path); `handling`; `re_findings`; `lab_runs` (auto: `Lab_rows` whose packet tap saw it) |
| `{{Entity infobox}}` | entity | `type_id` (gen, the clientIndex, never the `entities.xml` row); `entities_xml_row` (gen); `def_file` (gen); method and property counts (gen); `server_crate`; `systems` |
| `{{ADR infobox}}` | adr | `number`; `decided`; `deciders`; `context_campaign`; `supersedes`; `superseded_by`; `code_paths`; `area` |
| `{{RE finding infobox}}` | re-finding | `question`; `binary` and `binary_sha256`; `addresses`; `function`; `method` (docs, Ghidra MCP, headless Ghidra, x64dbg, lab); `confidence` (confirmed, likely, speculative); `confirmed_by` (`Lab:` pages); `consumers` (code paths citing it) |
| `{{Lab run infobox}}` | lab-run | § 8.2 |
| `{{Lab evidence}}` | lab-row | § 8.3 |
| `{{Campaign infobox}}` | campaign | `slug`; `goal`; `state` (active, closed, abandoned; lifecycle `status` follows: `accepted` while active, `implemented` when closed, `superseded` when a later campaign replaced the outcome, `historical` when abandoned); `started`; `closed`; `predecessor`; `successor`; `waves` and `packets`; `prs`; `adrs_produced` (auto); `ledger_permalink`; `uat_rows` (auto: counts by result and review) |
| `{{Spec chapter infobox}}` | spec | `chapter`; `systems`; `verified_claims` and `unverified_claims` counts; `source_drafts` |
| `{{Guide infobox}}` | guide, runbook | `audience` (contributor, operator, agent); `applies_to` (host and platform); `commands_verified_on` (date and host) |
| `{{Security finding infobox}}` | security | `audit`; `category`; `severity`; `fix_status` (open, fixed, mitigated, accepted); `fixed_in` (PR); `code_paths` |
| `{{Status infobox}}` | status | `scope`; `generated_from` (Cargo queries listed) |

### 4.3 Inline templates

| Template | Use |
|---|---|
| `{{Cite code\|path\|commit\|line}}` | a link to the code at a commit on GitHub |
| `{{Cite RE\|page\|address}}` | a link to an `RE:` page and an address |
| `{{Cite lab\|run\|row}}` | a link to a `Lab:` row page with its result shown inline |
| `{{Unverified\|reason}}` | wraps a claim the verifier could not confirm; lands the page in a category |
| `{{Confirmed\|how=\|ref=\|date=\|commit=}}` | the dated confirmation note, our counterpart of GW1's "Skills SoC confirmed" (ref § D). It sits next to the claim, or at the head of the section whose list it confirms, on the article itself rather than the talk page, because agents read the article. `how` is `client` (the live client or x64dbg), `lab` (`ref` is a `Lab:` row), `re` (`ref` is an `RE:` page), `legacy` (the original server code in `Cimmeria-legacy`) or `capture` (a packet capture); `commit` is the server commit when the claim is about Cimmeria's behaviour. It stores a `Confirmations` row; a `ref` that does not resolve lands the page in a category |
| `{{Sic}}` | marks a verbatim client, `.def` or log string whose odd spelling is the original's |
| `{{Stub\|kind}}` | an incomplete page; placed first, above the infobox; renders the kind's removal criteria from `Module:Stub` (the same text as the kind's guideline, § 6) and assigns `<Kind> stubs` |
| `{{Original\|...}}` and `{{Emulator\|...}}` | the two-column "original game versus Cimmeria" comparison block |
| `{{Change history}}` with `{{Change\|date\|kind\|what\|ref}}` rows | the per-page history, our counterpart of GW1's `Skill history` (ref § B). Each row stores a `Changes` row; `kind` is `wire`, `behaviour`, `status` or `doc`, and `ref` is a PR, an ADR or a commit range. The sync bot writes a `wire` row to the page's `/gen` subpage whenever a generated value changes between two pinned server SHAs; `{{Change history}}` renders the page's rows from both places, newest first. `{{Change history\|unchanged=<date>}}` states that nothing changed since that date (GW1's `Unchanged skill history`) |
| `{{Draft review\|reviewer\|checklist\|verdict}}` | the approval record on a draft |
| `{{Lab review\|...}}` | a review on a `Lab talk:` page (§ 8.5) |

### 4.4 Notice vocabulary

A fixed list, grouped the way GW1's notice-template category is (ref § B). Every notice assigns a category; a template used as a notice that is not on this list lands the page in "Pages with an unlisted notice". On a page, the lifecycle notice comes first, then any content-state notices, then `{{Stub}}`, then the infobox.

| Family | Placed by | Notices |
|---|---|---|
| Lifecycle | `{{Lifecycle}}` only (§ 4.1); a hand-placed one renders an error | `{{Superseded}}`, `{{Historical}}`, `{{Deprecated}}`, `{{Rejected}}`, `{{Proposed}}`, `{{Claim}}`, `{{Stale}}`, `{{Mirror}}`, `{{Draft notice}}` |
| Content state | any editor, by hand, with `reason` and `date` | `{{Disputed}}` (a claim is contested; discussion on the talk page); `{{Outdated}}` (a person saw that the page is wrong now; the lint bot queues a re-verify, while computed drift and age stay `{{Stale}}`); `{{Cleanup}}`; `{{Rewrite}}`; `{{Incomplete list}}`; `{{Work in progress}}` (lapses after 14 days); `{{Unreleased content}}` (in the client's data but never live in the 2009 game, GW1's "Unimplemented content"); `{{Known bug\|issue}}` (links the GitHub issue) |
| Inline | any editor | `{{Unverified}}`, `{{Confirmed}}`, `{{Sic}}` (§ 4.3) |
| Navigation | any editor | `{{Otheruses}}`, `{{Disambig}}`, `{{Merge\|target}}`, `{{Moved}}` |
| Meta, on `Cimmeria Wiki:` pages | maintainers | `{{Policy}}`, `{{Guideline\|state}}` (`under review` or `accepted`), `{{Formatting guideline\|kind\|state}}`, `{{Shortcut}}`, `{{Sandbox}}` |
| Provenance | any editor | `{{Attribution\|source\|licence}}` (material imported from outside the repo); `{{Unofficial}}` (community knowledge with no RE, legacy or lab source); `{{Low-trust source}}` (rests on `Cimmeria-legacy` or the Bible drafts alone) |
| Talk-page state | any editor | `{{Resolved}}`, `{{Unresolved}}` |

Each content-state notice stores a `Notices` row, so the weekly report lists the ones older than 30 days.

### 4.5 Navboxes

| Navbox | Groups |
|---|---|
| `{{Systems nav}}` | every system page by area (combat, abilities, items and inventory, vendors and crafting, missions and dialog, minigames, movement and gates, NPC AI and spawns, AoI, social, persistence, auth) |
| `{{Protocol nav\|entity}}` | an entity's methods and messages by interface (auto from `Messages`) |
| `{{RE nav}}` | findings by binary area; toolchain pages |
| `{{ADR nav\|area}}` | current ADRs of an area; a link to the area's archived ones |
| `{{Campaign lineage\|slug}}` | the predecessor and successor chain (fixes S8) |
| `{{Lab nav}}` | recent runs, the unreviewed queue, how to review |
| `{{Policy nav}}` | policies, formatting guidelines, the agent policy |

Navboxes and portal boxes are Cargo queries wherever they list pages, so archiving a page removes it from every list at once.

### 4.6 Main Page templates

GW1's main-page family (ref § B), reduced to what we use:

| Template | Use |
|---|---|
| `{{Main page header}}` | the welcome line: what Cimmeria is, the page count (`{{NUMBEROFARTICLES}}`) and the system count (Cargo), links to Getting started and to the server repo |
| `{{Latest update}}` | one line: the latest server release and its date, and the newest `wire` row in `Changes`, both from Cargo queries; the counterpart of GW1's `{{latest update}}` |
| `{{Main page box\|title\|icon\|width}}` | one box; `width=double` for the featured box; the body is either `;hub : links` lines or a transclusion or a query |
| `{{Main page footer}}` | "Changes to this page are proposed at `Main Page/editcopy`", with links to `Cimmeria Wiki:Featured pages` and the previously featured list |

## 5. Maintenance categories

All are hidden categories, assigned by `{{Lifecycle}}`, the infoboxes, the notices or the lint bot, and counted on the Main Page's Contribute box.

| Category | Set by | Meaning |
|---|---|---|
| Pages without an infobox | lint bot | a content page with no `Lifecycle` row |
| `<Kind> missing <field>` | the infobox | an expected field is absent, which is how an unknown shows (ref § D): for example "Messages missing a handler", "Messages missing a handling status", "Entities missing a server crate", "RE findings missing an address", "Systems missing original evidence", "Lab runs missing a server version source" |
| Infoboxes with a placeholder value | lint bot | a field holds `unknown`, `?`, `TBD`, `n/a` or `-` instead of being left out |
| Pages with an unknown status | `{{Lifecycle}}` | `status` not in the list |
| Superseded pages with a broken successor | lint bot | `superseded_by` missing, not current, or not listing this page in `supersedes` |
| Status and namespace mismatch | lint bot | an archived status outside `Archive:`, or a current status inside it; counted as an error after 24 hours |
| Pages with a hand-placed lifecycle notice | notice guard | rule 4 |
| Pages with an unlisted notice | lint bot | a notice template not in § 4.4 |
| Old content-state notices | lint bot | a `Disputed`, `Outdated`, `Cleanup` or `Rewrite` notice older than 30 days |
| Stale pages | `{{Lifecycle}}` | drift or age (§ 4.1) |
| Long-proposed decisions | `{{Lifecycle}}` | rule 6 |
| Pages with unverified claims | `{{Unverified}}` | |
| Confirmations with a broken reference | `{{Confirmed}}` | `ref` does not resolve |
| `<Kind> stubs` | `{{Stub}}` | the kind's removal criteria are not met yet |
| Pages without a change history | lint bot | a message, entity, system or ADR page with neither `{{Change}}` rows nor `unchanged=` |
| Unconfirmed protocol pages | lint bot | a `Protocol:` page whose name is absent from the latest generated data |
| Pages citing deleted code | lint bot | a `code_paths` glob or `{{Cite code}}` path absent at the latest server SHA |
| Mirrored pages | `{{Mirror}}` | areas not yet cut over |
| Drafts awaiting review | `{{Draft notice}}` | |
| Unreviewed lab evidence | `{{Lab evidence}}` | no rostered review yet |
| Lab evidence with concerns | `{{Lab evidence}}` | a `concerns` or `reject` review is the latest |
| Orphaned pages | lint bot | no inbound links from content namespaces |

## 6. Formatting guidelines per article type

GW1 keeps a general guide and one guide per article type, grouped (ref § B); so do we. Each guideline page opens with `{{Formatting guideline|kind|state}}`, starts `under review`, and is marked `accepted` by a maintainer after discussion on its talk page (ref § D). Guidelines are recommendations; the general guide wins on conflict (ref § E).

- **General:** `Cimmeria Wiki:Formatting` (the general guide), and the guides for article names, categories, infoboxes, templates, notices (§ 4.4), citations (`{{Cite code}}`, `{{Cite RE}}`, `{{Cite lab}}`, `{{Confirmed}}`, `wiki:` references), images and figures, and redirects.
- **Per type,** under `Cimmeria Wiki:Formatting/<kind>`, in four groups (the table below).

Every page starts the same way (ref § C): the generated lifecycle notice, any content-state notices, `{{Stub|kind}}` if the page is a stub, then the infobox. The body sections follow in this order:

| Group | Kind | Sections, in order | The stub comes off when |
|---|---|---|---|
| Protocol | Message | lead (one sentence: what it does); Wire layout (gen table); Server handling (code at a commit); Client behaviour (RE); Evidence (lab rows, auto); Notes; Change history; Protocol navbox | the wire layout is generated, Server handling cites code and `handling` is set |
| Protocol | Entity | lead; Type id and definition (gen); Methods and properties (auto); Server implementation; Notes; Change history; Protocol navbox | the generated data is present and Server implementation is written |
| Systems | System | lead (one paragraph: what the system is to a player); Original behaviour (evidence); Cimmeria behaviour (code); Components (crates, seeds); Messages (auto); Known gaps; Decisions (auto); Evidence (lab rows, auto); Change history; Systems navbox | Original behaviour and Cimmeria behaviour are written and Components is filled |
| Systems | Spec chapter | Scope; Chapter text with `{{Unverified}}` on unconfirmed claims; Sources; Systems navbox | Scope and Sources are written |
| Systems | Security finding | Finding; Impact; Fix status (from the code at `verified_against`); References | never a stub; complete at promotion |
| Evidence | RE finding | Question; Method; Finding; Evidence (addresses, short decompiled excerpts; long dumps link to the raw release asset); Confidence and open questions; Consumers; RE navbox | Finding and Evidence are written, with at least one address, and `confidence` is set |
| Evidence | Lab run, lab row | generated; no free text except "Coordinator notes" on the run page (§ 8) | never a stub |
| Project | ADR | Context; Decision; Consequences; Alternatives considered; Status history (`{{Change history}}`); ADR navbox | never a stub; complete at promotion |
| Project | Campaign | Goal; Outcome; Decisions (lasting ones link to ADRs, the rest marked campaign-local); Packets and PRs; Lab evidence (auto); Lineage navbox; Raw ledger (permalink) | Goal, Outcome and Packets and PRs are written |
| Project | Guide or runbook | Purpose; Prerequisites; Steps (each command once, for `pwsh:` and `bash:` where both apply); Verification; Troubleshooting; Policy navbox where relevant | Steps and Verification are written and `commands_verified_on` is set |

Each guideline page carries a commented copy-paste skeleton in this order and a shortcut (`CW:FMT/<kind>`).

Common rules on every page, from ref § D and § E, adapted:

- One infobox, its parameters in the documented order. An unknown field is left out, never written as `Unknown`, `?` or `TBD`; its absence puts the page in a "missing <field>" category. A field whose real value is none says so (`crates = none`).
- No page for an unconfirmed name: a `Protocol:` page exists only for a name in the `.def` files or the dispatch tables (GW1: "avoid adding unconfirmed skills").
- Lifecycle notices only through `{{Lifecycle}}`; editorial notices only from § 4.4.
- Omit empty sections, and strip the skeleton's comments. `__NOTOC__` on pages with fewer than three sections.
- Transcribe client strings, `.def` names and log lines verbatim, with exact case and punctuation; mark an original misspelling with `{{Sic}}`.
- Don't bold the page's own subject; link a term on its first mention only.
- No first person and no opinions; a judgement goes on the talk page.
- Fixed sort orders: methods by index, systems by area order and then name, histories newest first, everything else alphabetical.
- Claims cited per the verifiability policy; no secrets (README § 7.3); dates in ISO 8601; code cited at a commit.

## 7. Main Page portal

Built the way GW1 builds its Main Page (ref § A): `{{Main page header}}`, `{{Latest update}}`, then `{{Main page box}}` blocks, then `{{Main page footer}}` (§ 4.6). The page is fully protected and has two kinds of box:

- **Dynamic boxes** change without anyone editing the Main Page. Each is a transcluded subpage (`Main Page/<box>`, edited by maintainers) or a Cargo query that excludes `Archive:` and `Draft:`.
- **Hub boxes** are one level of `;hub : links`, so every topic is one click from the front page. They change only through a proposal on `Main Page/editcopy`, applied by a maintainer (D21).

The boxes follow a reader's questions in order: what is new, how do I start, what does the server do, where is the evidence, how do I help. Help and editor links sit next to the content.

| # | Box | Kind | Contents |
|---|---|---|---|
| 1 | Featured page (double width) | dynamic: `Main Page/featured` | one well-verified system, RE finding or lab run, rotated by maintainers; links to `Cimmeria Wiki:Featured pages` (nominations) and the previously featured list |
| 2 | Latest activity | dynamic: queries | the newest lab runs with their result counts and the unreviewed count; ADRs accepted or superseded in the last 30 days, with their successors; active campaigns (`state: active`) with their blockers; the newest `wire` rows in `Changes`. The counterpart of GW1's "Latest in-game activities" |
| 3 | Getting started | hub | Run a server (Windows, Linux), Connect a client, FAQ, Glossary, Abbreviations; Contribute code; Review lab evidence; Ask a question |
| 4 | Systems | hub, with counts by query | one line per area from `{{Systems nav}}`, linking its systems, with the count of complete ones |
| 5 | Protocol | hub | entity index, message index, the dispatch-table mirrors, a wire primer, the clientIndex rule for typeIDs |
| 6 | Reverse engineering and evidence | hub, latest findings by query | the latest findings, the toolchain, the binaries we study, how lab evidence works |
| 7 | Decisions and campaigns | hub | current ADRs by area, the campaign index, lineages |
| 8 | Project and wiki | hub, with counts by query | project status (systems by `impl_status`, messages by `handling`), recent changes, policies, wiki news (short dated items by maintainers); GW1's "News, events, and more" |
| 9 | Contribute | hub, with counts by query | editing policy, formatting guidelines, the template list, maintenance category counts ("missing X" first), stubs by kind, the agent policy |

## 8. Lab evidence pages

### 8.1 Pages and who writes them

The publisher (`tools/wiki/publish_lab_run.py`, run by the lab coordinator after grading) reads an evidence bundle and writes, through `CimmeriaBot-lab`:

- one run page, `Lab:Run/<date>-<build8>-<run id>`, with `{{Lab run infobox}}`, a row table (auto from `Lab_rows`) and the coordinator's notes;
- one row page per row, `Lab:Run/<run id>/<section>/<row>`, with `{{Lab evidence}}`;
- uploads: each row's `final.png` and the screenshots that decide a row, `packet-tap.json` and the tool reads, as `File:Lab-<run id>-<section>-<row>-<name>`.

The publisher reads the bundle, never the lab-driver's prose: the driver's summary is a claim, the bundle is the evidence. Evidence pages are immutable records; a correction is a re-run, and the old row page gets `superseded_by` pointing at the new row.

### 8.2 Run page fields (`{{Lab run infobox}}`)

| Field | From |
|---|---|
| `run_id`, `started_utc` | the bundle folder name, `run.json` host clock |
| `server_version`, `server_version_source` | `run.json` (`arg` or `attested`; left out when the bundle has neither) |
| `client_sha256`, `dll_sha256` | `run.json` client fingerprint |
| `specs` | each spec file with its SHA-256, linked at the matching commit |
| `sections`, `result_counts` | auto from `Lab_rows` |
| `owner_approvals` | `run.json` (rule-6 words), verbatim |
| `characters` | `run.json` (in-game character names) |
| `account_kind` | `run.json`; the account name itself is removed by the scrub |
| `coordinator`, `driver` | the publisher's arguments (agent role or wiki user) |
| `lab_host` | `colo` or `local`; never an address |
| `campaign`, `packet`, `pr` | the publisher's arguments |
| `server_evidence` | which checks the coordinator ran (server log, packet tap, `lab_timeline`, SigNoz) |

### 8.3 Row page fields (`{{Lab evidence}}`)

| Field | From the row JSON |
|---|---|
| `row`, `section`, `system`, `spec_row` | the row id, its section, the spec's `system` line (linked to the system page), the spec row at its commit |
| `result` | `result` (PASS, FAIL, BLOCKED, SKIPPED, NEEDS_HUMAN, UNVERIFIED, NATIVE_SHORTFALL, NOT_RUN) |
| `reasons`, `flags` | verbatim |
| `required_native`, `native_used` | verbatim |
| `clauses` | one `{{Lab clause}}` per entry of `clauses[]`: id, text, source, expected, observed, verdict; for SigNoz the query and window |
| `attestations` | one `{{Lab attestation}}` per entry: clause, by, row count or answer, verdict |
| `actions` | a collapsed table from `actions[]`: role, tool, fallback, tier and its source, elapsed ms, result or error |
| `anchor` | bookmark id, server offset |
| `messages` | the message names seen in `packet-tap.json`, linked to `Protocol:` pages |
| `heal` | the heal hint (`pose`, `step`) when present |
| `screenshots` | the uploaded files, each with the frame-describer's neutral question and answer when one decided the row |
| `started_utc`, `ended_utc` | verbatim |
| `coordinator_grade` | `agrees` or `overrides`, with the server evidence that decided it (lab-uat skill § 5) |
| `review_status` | auto from `Lab_reviews` |

### 8.4 Probes outside a spec

A lab probe driven step by step (no `lab_uat_run`) has no bundle. The coordinator writes a probe file from the lab-driver's report, and the publisher makes `Lab:Probe/<date>-<slug>` with one `{{Lab step}}` per step: the step text, the tool, `evidence.verdict` and `evidence.why` verbatim, any `stop.kind` and message, the raw values, the screenshot path (uploaded), and `server_check`: what the coordinator saw in the server log or the packet tap for that step. A step whose tool gave no `evidence` is `unjudged`. Probe pages carry `result: probe` and never count toward a campaign's UAT gate.

### 8.5 Review workflow

1. **Publish.** The run and row pages appear; every row is in "Unreviewed lab evidence".
2. **Review.** A reviewer on the roster (lomiada first, D23) opens a row page, reads the clauses, the attachments and `packet-tap.json`, and adds on its talk page:

   ```wikitext
   {{Lab review
   |verdict  = accept        <!-- accept | concerns | reject -->
   |checked  = clauses, packet-tap, screenshots, signoz
   |notes    = Clause C2 observed the vendor window; packet tap shows method 91.
   }} ~~~~
   ```

   The signature records who and when; the Cargo row records the verdict. Only reviews by rostered users count in `review_status`; anyone may comment.
3. **Concerns.** The coordinator answers on the talk page. A real defect gets a re-run; the new run supersedes the old rows. A misread gets an answer and, if the reviewer agrees, a new `accept` review.
4. **Campaign gate.** A campaign's closeout can require its UAT rows to be `PASS` and reviewed `accept`; the `Campaign:` infobox shows the counts.
5. **Onboarding.** A maintainer adds the reviewer to `Cimmeria Wiki:Reviewers` and the `lab-reviewer` group; `Cimmeria Wiki:Reviewing lab evidence` explains the result grades, native tiers and what each attachment proves (from `docs/guides/automated-uat.md`).

## 9. Spike questions for Phases 1 and 2

- Does the chosen host run Cargo 3.9.5 and Lockdown on the current MediaWiki LTS? If not, SMW, and per-namespace rights through `$wgNamespaceProtection`.
- Can the ProfessionalWiki MCP server confine search to a namespace list, run in a read-only mode, and run Cargo queries? Its tool names, for the agent briefs.
- Can `#cargo_store` run from talk pages (`Lab_reviews`), and can a Cargo query compare dates against today (for `{{Stale}}` by age)? Otherwise the lint bot computes the age.
- Do dumps omit suppressed revision text?
- Does Canasta's image bundle every extension in README § 7.1, including VisualEditor for outside editors?
