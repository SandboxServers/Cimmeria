# Factory issue templates: design

> **Status:** decided (2026-12-21). The owner ruled on D-IT1..D-IT18 (§ 7). D-IT19 was decided the same day (admin only); D-IT20 concerned only the wave-2 merge; D-IT21 was decided last, the same day, and is built by IT-25 ([work-packets-it25.md](work-packets-it25.md)). Waves 1 to 4 merged in #2400, #2412, #2417 and #2419 ([work-packets-wave1.md](work-packets-wave1.md), [work-packets.md](work-packets.md), [work-packets-wave3.md](work-packets-wave3.md), [work-packets-wave4.md](work-packets-wave4.md)). IT-14a and IT-14b, the lab gate of § 5, are dropped and never merged (D-IT24, 2026-12-22). The ledger is [README.md](README.md). Sections 2.6, 2.7, 5, 6.2 and 8 were corrected at the wave-1 boundary against the merged code (README findings F11-F15). Sources: [research.md](research.md), `origin/main` factory code (`factory/cimmeria/*`, `factory/lib/*`), [factory-wiring README](../factory-wiring/README.md) (D-FW decisions), the three current forms under `.github/ISSUE_TEMPLATE/`, and `tools/campaign-issues/`.

## 0. Frame

The owner fixed these points. The design builds on them and does not reopen them.

- Hierarchy: **Campaign -> Wave -> Packet**, linked by native sub-issues **and** a `Part of #N` body field. The body field records the link at filing time and is the fallback when the API read fails.
- The factory **works** Packets, Bugs, Research and Docs (and Chores). Humans or agents **draft** Campaign, Wave and Decision issues. On those parents the factory only ticks task-list boxes, comments, closes and reopens. It never edits their titles or any other body text.
- Packets, Research, Docs and Chores are **strict**: a gap is refused, and a needs-info comment names each missing item. Bugs are **soft**: the spec-writer fills the gaps (D-IT4).
- The factory's labels win (`kind:*`, `needs-spec`, `factory:opt-in`, `spec:ready`, `spec:approved`). The `ready-for-agent` family stays for human-only tickets.

Constraints from the code as it stands:

- Nothing in `factory/` parses body sections today.
- The model sees the issue body plus approver and factory comments only (D-FW52).
- `inputHash` covers title + body (D-FW54).
- `policyVersion` is the hash of `policy.json` + `paths.json`, so **any edit to either file makes every outstanding approval stale**.
- Label effects are held until `FACTORY_TRIAGE_LABELS=1` (D-FW49).
- `policy.triage.labels` allows only `kind:bug|systems|chore` and `needs-spec`.
- The admission job's token is read-only, and the general status writer is deferred to R4 (D-FW58).
- Every App token is `permission-issues: read|write` (D-FW57).
- The model credential lives only in inference jobs (D-FW5). Secrets are passed by name (D-FW28).
- `factory/` and `.github/` are `control` paths in `paths.json`, so the factory can never edit its own forms or map.
- D-FW21 (protected paths) is an unconfirmed R4 owner call, so no template may promise protected-path behaviour.
- The issue-mode tooling in `tools/campaign-issues/` (`approval.py`, `link.py`, `resume.py`) is **not** wrapped or duplicated. Its `approved-sha256:` gate and the factory's opt-in gate remain separate systems.
- Live state (read 2026-12-21): the org has the issue types Task, Bug, Feature, Campaign, Wave and Packet. The repo has `needs-info` and `factory:opt-in`, and lacks every `kind:*`, `needs-spec`, `needs-plan`, `spec:ready`, `spec:approved` and `needs-lab-slot` label.

## 1. Template catalogue

GitHub writes each form field into the body as `### <label>`, then the value. An empty optional field renders `_No response_`. **The label text is the parser contract**, and one map file holds it (§ 1.4). Issues filed through the API (agents via `ops`) bypass forms entirely, so the factory's validator is the real gate. A form's `required:` flag only helps people filing on the web.

### 1.1 Forms, mode and labels

| Form file | Form id | Signature heading (first field) | Mode | Issue type | Labels the form applies |
|---|---|---|---|---|---|
| `campaign.yml` (replaced) | campaign | `Campaign slug` | human-only (rollup parent) | Campaign | none |
| `wave.yml` (replaced) | wave | `Wave number` | human-only (rollup parent) | Wave | none |
| `packet.yml` (replaced) | packet | `Packet ID` | **strict** | Packet | none |
| `bug.yml` | bug | `What happened` | **soft** | Bug (D-IT16) | `kind:bug` |
| `research.yml` | research | `Question` | strict | none | `question` |
| `docs.yml` | docs | `Docs to change` | strict | none | `kind:chore`, `documentation` |
| `chore.yml` | chore | `Chore` | strict | none | `kind:chore` |
| `decision.yml` | decision | `Decision needed` | human-only | none | `ready-for-human` |
| `config.yml` (new) | - | - | - | - | `blank_issues_enabled: false` (D-IT15) |

- No form applies `intake:untrusted` or `status:writing` (D-IT2, D-IT3). Both labels stay defined in `.github/labels.toml`: `approval.py` still refuses an issue a maintainer labels `intake:untrusted` by hand, and `test_forms.py` requires a `status:` label for every ledger status word, `Writing` included. Impact: § 6.1.
- Issue types (D-IT16): only types the org already has are used. Bug exists, so `bug.yml` sets `type: Bug`. Research, Docs, Chore and Decision have no type, and creating one is an org setting outside D-IT8, so those forms set none. Task and Feature are not used.
- `campaign:<slug>` stays an `ops` label added after filing, as today.
- GitHub silently skips a form label that does not exist, so IT-00 creates the missing labels before wave 1 merges (D-IT8).

### 1.2 The shared spine

The spine applies to the worked forms (P packet, B bug, R research, D docs, H chore). Cell values:

- `req`: the form marks it required, and on a strict form an empty value is refused.
- `gap`: soft. An empty value is passed to triage and the spec-writer.
- `opt`: optional.
- `cond`: required when its condition holds.
- `-`: the form does not have the field.

| Key | `### ` label | Type, validation | P | B | R | D | H |
|---|---|---|---|---|---|---|---|
| `description` | `Description` (bug: `What happened`; research: `Question`) | textarea, at least 20 non-blank chars | req | req | req | req | req |
| `systems` | `Game systems impacted` | dropdown `multiple: true`, options from § 1.4 `systems` | req | opt | req | opt | opt |
| `evidence` | `Evidence and sources` | textarea. `none` counts as empty. Research label: `Docs already checked` | req | gap | req | req | req |
| `client` | `Client impact` | dropdown: `Free (server-side only)` / `Needs a client patch` / `Not sure` | req, not `Not sure` | gap | opt | - | opt |
| `escalation` | `Escalation triggers` | checkboxes, none required: `New opcode or wire message` / `Wire crypto change` / `Client UI or client patch` / `Database migration under db/scripts` / `Touches a path the maintainer protects (list not final)` | opt | opt | opt | - | opt |
| `decision` | `Approving decision` | input, one `#N` ref to a closed, completed Decision issue | cond | cond | cond | - | cond |
| `lab` | `Lab usage` | dropdown: `No lab` / `lab-verify` / `lab-UAT`, default `No lab` (stored as `none`; GitHub rejects an option spelled `None`) | req | opt | opt | - | opt |
| `acceptance` | `Acceptance criteria` | textarea | req | gap | req | req | req |
| `behaviour` | `Expected behaviour` | textarea | req | gap | - | - | opt |
| `non-goals` | `Non-goals` | textarea. `none` is a valid answer | req | opt | opt | opt | opt |
| `questions` | `Open questions` | textarea. Must be **empty** (empty, `_No response_` or `none`). On the soft bug form a non-empty value becomes a gap | empty | empty | empty | empty | empty |
| `exit` | `Exit criteria` | checkboxes, fixed, none required, tick state ignored | opt | opt | - | opt | opt |

- **`decision` condition (D-IT18):** the field is required when `client` = `Needs a client patch` or any `escalation` box is ticked. The validator checks that the ref parses and points at an issue of form `decision` that is closed with `state_reason: completed`. Who closed it is not checked. An author can close their own issue without any access, so this is a known gap (README FU-3). Admission's read token can fetch that issue.
- **`exit` options, verbatim:**
  1. `A guard test fails when the fix is reverted`
  2. `The doc-update-map rows touched are listed in the PR`
  3. `An independent review returned ship`
  4. `CI is green and the PR merged through the merge queue`

  The boxes are ticked in the PR, never in the issue. Ticking them in the issue would be a body edit, which voids the approval (D-FW54).
- **Bug form layout:** the community-facing bug form marks only `What happened` as `required: true`. A markdown element headed "For maintainers (optional)" introduces the other spine fields.
- The exact field order of every form is contract C2 in [work-packets.md](contract.md#c2-the-map-factorycimmeriaissue-formsjson).

### 1.3 Fields specific to each form

| Form | Key | `### ` label | Type, validation | Need |
|---|---|---|---|---|
| packet | `packet-id` | `Packet ID` | input, `^[A-Z][A-Z0-9]{1,5}-\d{1,3}[a-z]?$` | req |
| packet | `part-of` | `Part of` | input, one `#N` (the parent wave) | req |
| packet | `depends` | `Depends on` | input, `none` or a comma list of `#N` | req (`none` valid) |
| packet | `agent` | `Agent` | dropdown: `packet-coder` / `rust-gameserver-dev` / `documentation-writer` / `database-persistence` / `other` | req |
| packet | `host` | `Host` | dropdown: `windows` / `linux` / `both` | req |
| packet | `work-kind` | `Work kind` | dropdown: `systems` / `bug` / `chore` | req |
| packet | `files` | `Files touched (hint)` | textarea. A hint only, never an allowlist (paths.json governs) | req |
| packet | `steps` | `Steps` | textarea | req |
| packet | `verify` | `How to verify` | textarea | req |
| packet | `size` | `Size` | dropdown: `Fits one packet (about 40k working tokens or less)` / `Bigger: re-slice before filing` | req, first option only |
| bug | `repro` | `Steps to reproduce` | textarea | gap |
| bug | `where` | `Where did it happen` | dropdown: `Community server` / `My own server` / `Launcher` / `Website or docs` / `Not sure` | opt |
| bug | `build` | `Version or build` | input | opt |
| research | `why` | `Why it matters` | textarea | req |
| research | `deliverable` | `Deliverable` | dropdown: `Doc update` / `Agent-memory note` / `Input to a Decision issue` / `Packet spec` | req |
| docs | `docs` | `Docs to change` | textarea, repo paths | req |
| docs | `map-rows` | `Doc-update-map rows` | textarea | opt |
| chore | `chore` | `Chore` | input, one line | req |
| chore | `files` | `Files touched (hint)` | textarea | opt |
| campaign | `slug` | `Campaign slug` | input, `^[a-z0-9][a-z0-9-]*$` | req |
| campaign | `goal` | `Goal` | textarea | req |
| campaign | `ledger-link` | `Ledger` | input, a `docs/analysis/<slug>/` path | opt |
| campaign | `children` | `Waves` | textarea, task list `- [ ] #N <title>` | opt |
| campaign | `resume` | `Resume card` | textarea, the current `<!-- resume -->` default, unchanged for `resume.py` | req |
| campaign | `non-goals`, `questions` | `Non-goals`, `Open questions` | textarea | opt |
| wave | `wave` | `Wave number` | input, `^\d+$` | req |
| wave | `part-of` | `Part of` | input, one `#N` (the campaign) | req |
| wave | `ships-as` | `Ships as` | dropdown: `One integration-branch PR` / `One PR per packet` | req |
| wave | `merge-order` | `Merge order` | textarea | req |
| wave | `children` | `Packets` | textarea, task list `- [ ] #N <title>` | opt |
| decision | `description` | `Decision needed` | textarea | req |
| decision | `evidence` | `Context and evidence` | textarea | req |
| decision | `options` | `Options` | textarea | req |
| decision | `recommendation` | `Recommendation` | textarea | req |
| decision | `consequences` | `Consequences` | textarea | opt |

- A field's YAML `id` equals its map `key`. Ids that exist today are kept (`slug`, `goal`, `ledger-link`, `resume`, `wave`, `ships-as`, `merge-order`, and the packet ids); the wave's `campaign` id becomes `part-of`.
- **Decision outcome:** the owner records the outcome by closing the Decision issue as completed (accepted) or not planned (rejected), with a comment `decision: <option>`. The form has no outcome field, because the author of the body is not the decider.
- **Renames from today's forms:**

  | Form | Old label | New label |
  |---|---|---|
  | campaign | `Slug` | `Campaign slug` |
  | campaign | `Ledger link` | `Ledger` |
  | wave | `Campaign` | `Part of` |
  | wave | `Wave` | `Wave number` |
  | packet | `Depends` | `Depends on` |
  | packet | `Files` | `Files touched (hint)` |
  | packet | `Acceptance` | `Acceptance criteria` |

  `test_forms.py` follows the renames (IT-04). Nothing in `tools/campaign-issues/` reads a heading, so no script changes.

### 1.4 The single label-to-key map

`factory/cimmeria/issue-forms.json` is Cimmeria-owned, not a donor file, and sits on a `control` path. It is the one place where heading text becomes keys. The forms, the validator, the skeleton CLI and the drift test read it. The full schema and every form's field list are contract C2 in [work-packets.md](contract.md#c2-the-map-factorycimmeriaissue-formsjson). Shape:

```json
{
  "version": 1,
  "emptyWords": ["none", "n/a", "na", "-", "tbd"],
  "systems": {
    "Combat and abilities":   { "advisor": "combat-systems-advisor", "authority": true },
    "Items and inventory":    { "advisor": "items-systems-advisor", "authority": true },
    "Missions and dialogs":   { "advisor": "mission-systems-advisor" },
    "NPC AI and spawns":      { "advisor": "npc-ai-spawn-advisor" },
    "Movement and teleport":  { "advisor": "movement-teleport-advisor", "authority": true },
    "AoI and witnesses":      { "advisor": "aoi-witness-broadcast" },
    "Social (guild, mail, chat, trade)": { "advisor": "social-systems-engineer", "authority": true },
    "Minigames":              { "advisor": "minigame-systems-advisor" },
    "Login, network and security": { "advisor": "network-security-auth" },
    "Database and seeds":     { "advisor": "database-persistence" },
    "Engine and protocol":    { "advisor": "bigworld-engine-advisor" },
    "Client reverse engineering": { "advisor": "game-archaeology-specialist" },
    "Launcher":               { "advisor": null },
    "Lab tooling":            { "advisor": null },
    "Factory, CI and tooling": { "advisor": null },
    "Docs only":              { "advisor": "documentation-writer" },
    "Other or not sure":      { "advisor": null }
  },
  "options": { "client": ["..."], "escalation": ["..."], "lab": ["No lab", "lab-verify", "lab-UAT"], "exit": ["..."] },
  "forms": {
    "packet": {
      "file": "packet.yml", "title": "[Packet] ", "issueType": "Packet", "signature": "Packet ID",
      "mode": "strict", "kind": null, "kindFrom": "work-kind", "labels": [],
      "fields": [
        { "key": "packet-id", "label": "Packet ID", "type": "input", "need": "req", "required": true, "pattern": "^[A-Z][A-Z0-9]{1,5}-\\d{1,3}[a-z]?$" },
        { "key": "questions", "label": "Open questions", "type": "textarea", "need": "empty", "required": false },
        { "key": "decision", "label": "Approving decision", "type": "input", "need": "cond", "required": false, "ref": "decision" }
      ]
    }
  }
}
```

- `need` takes one of `req | gap | opt | cond | empty`. `required` is the form's web flag and is set per field (the bug form marks only one field).
- `mode` takes one of `strict | soft | human`.
- `authority: true` adds `server-authority-enforcer` to the advisor list.
- The refusal code of each strict form is **not** in the map: `form-check.mjs` holds it (`FORM_REFUSALS`), so a map edit cannot invent a code.
- The map does **not** enter `policyVersion` (D-IT13). The validator runs again at every admission, so a map change needs no re-approval.

## 2. Section parser and validator

### 2.1 Where it lives

| File (new) | Role |
|---|---|
| `factory/cimmeria/sections.mjs` | Pure parser: `parseSections(body)`, `sectionValue`, `isEmpty`, `parseChecks(text)`, `parseRefs(text, repo)`. No I/O. |
| `factory/cimmeria/form-check.mjs` | `identifyForm`, `validateForm` (pure), `checkDecision` and `formGate` (one read through the caller's `gh`). |
| `factory/cimmeria/issue-forms.json` | The map (§ 1.4). |
| `factory/cimmeria/form-skeleton.mjs` | CLI: `node factory/cimmeria/form-skeleton.mjs <form>` prints a body skeleton with the exact headings, for agents filing through `ops`. |

These files sit beside the other Cimmeria modules and need no donor sync. Nothing in `tools/campaign-issues/` calls them, and they do not call it. Exact signatures: contract C1 and C3 in [contract.md](contract.md).

### 2.2 Parsing rules (`parseSections`)

1. Strip a leading BOM. Turn CRLF and lone CR into LF.
2. Scan line by line and track fenced code blocks (```` ``` ```` or `~~~` at line start, matching fence). A heading inside a fence is content.
3. A section starts at a line matching `^### +(.+?) *#* *$`, with no indent. Only level 3 counts. Lines starting with `#`, `##` or `####` inside a value are content.
4. A section's value runs up to the next section start outside a fence. Leading and trailing blank lines are trimmed. Text before the first heading is kept as `preamble`.
5. Heading keys are normalised: trim, collapse whitespace, lower-case. Labels are matched on the normalised form.
6. A duplicate heading: the first one wins, and the duplicate is reported (`duplicate`, a refusal on a strict form).
7. Unknown headings are never fatal; the validator ignores them. Authors may add sections.
8. **Empty** means any of:
   - an empty string;
   - exactly `_No response_`;
   - only HTML comments and whitespace;
   - a value equal (case-insensitive) to an `emptyWords` entry, for fields not marked `noneValid`.

   `Non-goals`, `Depends on` and `Lab usage` are `noneValid`.
9. Dropdown values:
   - single select: the trimmed text;
   - `multiple`: split on `, ` and match each part against the option list case-insensitively;
   - an unknown option is `invalid`, not empty.
10. `parseChecks`: lines `^\s*[-*] \[( |x|X)\] (.+)$` become `{text, checked}`. Options are matched by normalised text. Lines with no matching option are ignored.
11. `parseRefs` accepts:
    - `#123`;
    - `<owner>/<repo>#123`, where the repo must equal the current one;
    - `https://github.com/<owner>/<repo>/issues/123`, same rule.

    Anything else is `invalid`.

The parser never throws on input. It returns `{ sections, duplicates, preamble }`.

### 2.3 Identifying the form (`identifyForm`)

Checked in order (D-IT1: issue type, then the first heading; no new label family):

1. The native issue type, `issue.type?.name`, equal to a form's `issueType` (Campaign, Wave, Packet or Bug) maps to that form. If the field is absent from the payload or the live read, steps 2-3 decide.
2. The first section heading equals one form's `signature`.
3. Any section heading equals one form's `signature` (an author reordered sections).
4. Otherwise `freeform`, handled as a soft form with the single gap `template: absent`. Issues that are opted in today keep working unchanged.

An issue of type Packet whose signature is missing is validated as a packet, so it is refused: the type is authoritative, and an agent cannot get past strictness by leaving the headings out.

### 2.4 Validation (`validateForm`)

`validateForm` returns `{ form, mode, ok, code, missing: [{key, label, why}], gaps: [...], fields: {key: value} }`.

| `why` | Meaning |
|---|---|
| `absent` | The heading is not in the body |
| `empty` | The value is empty by rule 8 |
| `invalid` | Bad option, bad pattern, bad ref, a forbidden option, or under 20 characters |
| `questions-open` | `Open questions` is not empty |
| `needs-decision` | An escalation box is ticked or a client patch is needed, and `Approving decision` is empty or does not point at a closed, completed Decision issue |
| `too-big` | `Size` is not the first option |
| `duplicate` | The heading appears twice |

- **strict:** `ok = missing.length === 0`, and a failure carries the form's own refusal code (D-IT5):

  | Form | Code |
  |---|---|
  | packet | `PACKET_FORM_INCOMPLETE` |
  | research | `RESEARCH_FORM_INCOMPLETE` |
  | docs | `DOCS_FORM_INCOMPLETE` |
  | chore | `CHORE_FORM_INCOMPLETE` |

- **soft:** always `ok: true`. Failed `req` and `gap` items, and invalid values, go to `gaps` instead.
- **human:** `ok: false` with the code `UNSUPPORTED_KIND`, reason `campaign, wave and decision issues are rolled up, not worked`. `UNSUPPORTED_KIND` already exists and is in `REFUSAL_NOTICE_CODES`.

The `needs-decision` check fetches one issue through admission's existing read client and adds no new token. A failed fetch counts as `needs-decision`, so it fails closed.

### 2.5 The hook: before inference, inside `admit()`

`admit()` in `policy.mjs` already rejects `INCOMPLETE_PACKET` (title empty or body under 20 characters) after the STALE checks and before the kind and approval checks. The form check runs **straight after that line**:

1. `const fc = await formGate({ issue, gh, repo: gh.repo, map })`.
2. On failure, `return no(fc.code, fc.reason, { missing: fc.missing })`. The reason is one line, for example `packet form: 3 missing (evidence: empty; questions: questions-open; steps: absent)`.
3. On success, `fc.form` rides on the admitted subject as `subject.form`, with the key fields and the gaps only, and no body text. Routing (§ 3) and the notice job read it from there.

Effects of putting the check here:

- No model runs and nothing is spent on a refused issue.
- The rejection goes out through the existing `rejected` output and the admission summary.
- A body edit to fix a gap is caught first by the STALE check (D-FW54). The author edits, an approver re-applies `factory:opt-in` (a new generation), and admission re-validates.

**Codes (D-IT5):** the four codes in § 2.4 are new. `INCOMPLETE_PACKET` keeps its meaning (title, body length, kind paths) and its remedy text. Adding the codes touches, in one packet (IT-07): `CODES` in `policy.mjs` (18 to 22, and the length test), one `REMEDIES` entry each in `remedies.mjs`, the `C36_TO_CLEAR` copy in `review5-remedies.test.mjs`, four rows in the `factory.md` § Rejection codes table (the remedies test reads it), and the `ELSEWHERE` list in `rejections.test.mjs` with their proofs in `admit-forms.test.mjs`. Each code's text:

- `why`: "The <form> form is missing a required section, a value is invalid, open questions remain, or a needed decision is not linked".
- `toClear`: "Fill in each section the needs-info comment lists, then a person with an approver role re-applies the opt-in label."

### 2.6 The needs-info comment

Admission cannot write: its token is read-only, and D-FW58 deferred the general status writer. So the dispatcher gets one narrow **write job** for this single notice, now, comment only, and in triage mode only (D-IT6). It is a small piece of R4's status writer, not the writer itself:

- **Dispatcher job `notice`** in `cimmeria-factory.yml`:
  - `needs: admission` (the `config` job is skipped in every known mode, so a job that needs it would never run; F14);
  - `if: vars.FACTORY_MODE == 'triage' && format('{0}', vars.FACTORY_PAUSED) == '0' && (needs.admission.outputs.rejected == 'PACKET_FORM_INCOMPLETE' || ... || needs.admission.outputs.rejected == 'CHORE_FORM_INCOMPLETE')`, one `==` per code, because the guard evaluator the wiring tests use has no `fromJSON` (F14);
  - calls the reusable `factory-notice.yml`.
- **Reusable `factory-notice.yml`:**
  - environment `factory-app`, `permissions: {}`;
  - App token `permission-issues: write` (D-FW57 compliant, picked up automatically because the file name starts with `factory`);
  - `FACTORY_APP_PRIVATE_KEY` passed by name (D-FW28);
  - no model credential (D-FW5).
- **The job runs `node factory/cimmeria/notice-run.mjs`.** It re-reads the live issue, recomputes `inputHash` and `formGate`, and stops if the issue is now valid, closed or paused. Otherwise it upserts one comment.
- **Shadow mode:** the admission job's existing status-preview step prints the same text to the step summary. Nothing is written.

Comment format:

```text
<!-- cimmeria-factory:needs-info v=1 form=packet input=<inputHash> -->
**Factory: needs info.** This packet can't start until these sections are filled in:

- **Evidence and sources**: empty. Link a doc, log, issue or RE finding.
- **Open questions**: not empty. Answer them in the body, or file a Decision issue and link it.
- **Steps**: missing. Add a `### Steps` section.

Edit the issue body, then ask an approver to re-apply `factory:opt-in`.
```

- There is one bullet per `missing` item. The sentence for each `why` is fixed in `notice.mjs`, so a test can pin it.
- The comment never quotes body text.
- **Idempotency:** a comment that has the marker, was written by `cimmeria-factory[bot]` and carries the same `input=` means nothing is written. A marker comment with a different `input=` is edited in place. There is never more than one needs-info comment per issue.
- The comment is a factory comment, so the next triage prompt sees it (D-FW52). That is intended.
- The `needs-info` **label** becomes allowed by the D-IT7 `policy.json` edit (IT-12), but no effect proposes it: the donor label filter keeps a model from proposing it (F11), and the comment does the job. Letting triage propose it is follow-up FU-1. `FACTORY_TRIAGE_LABELS=1` is set (D-FW49), so label effects apply live.

### 2.7 Soft forms (bug, freeform)

The model gets a deterministic **form facts** line. `approvedComments` in `triage-context.mjs` receives the context, not the wake subject (F12), so `formFacts(context)` recomputes it from the body and appends it as a factory comment. It is factory text rather than body text. Strict forms print `gaps=none`, because admission already refused any gap, and the lab shows the level only:

```text
Form facts (deterministic): form=bug; kind=bug; systems=Combat and abilities; advisors=combat-systems-advisor,
server-authority-enforcer; lab=none; host=-; gaps=evidence:empty, repro:empty, acceptance:empty
```

Straight after `acceptResult`, before `planEffects`, a Cimmeria overlay (`form-overlay.mjs`) reads `subject.form` and does two things. It is called in donor `commands/apply.mjs` (one line, recorded as local change L16) and in the owned `cimmeria/trace.mjs`; `pipeline.mjs` only publishes, so it is not the seam (F13):

- it forces `result.needs_spec = true` when `gaps` is not empty;
- on strict forms, it forces `result.kind` to the form's kind when the model disagrees (D-IT17), and logs `factory form: kind <model> -> <form>`. The form's kind counts only when the body starts with the form's own fields, down to the one that decides the kind; otherwise the model's kind stands and the log says so.

The spec-writer brief then lists the gaps to fill. Bugs are never refused for gaps.

## 3. Routing by fields

Every route is deterministic, read from `subject.form`, and needs no model. The model gets the result through the form facts block.

| Field | Route | Where |
|---|---|---|
| form / issue type | Strict forms are validated (§ 2.4). Human forms are refused, and the rollup handles them (§ 4) | `admit()` |
| `kind` / `kindFrom` | The kind label proposal: `kind:<work-kind>` for packets; `kind:bug` for bugs; `kind:chore` for research, docs and chores. The form's kind overrides the model's on strict forms whose fields start the body (D-IT17) | `form-overlay.mjs` |
| `systems` | Advisor list from the map, plus `server-authority-enforcer` when any entry has `authority`. Written into the spec-writer brief (`advisors:`) so the orchestrator runs the matching read-only advisor pass | form facts, spec brief |
| `lab` | None: the lab gate (§ 5) was dropped | admission read, form facts |
| `host` | Copied into the spec brief as `Host:`. It does not choose the factory runner: hosted jobs are always Linux | spec brief |
| `client`, `escalation` | Need an `Approving decision` (strict), or become a gap (soft). The triage comment says `needs a maintainer decision` | validator, form facts |
| `questions` | Must be empty on strict forms. Soft: a gap the spec-writer answers or turns into a Decision issue | validator |
| `size` | `Bigger` is refused with `too-big` (re-slice) | validator |
| `depends` | Format only, for now. Gating on open dependencies belongs to the R4 pilot stage | validator |
| `part-of` | Used by the rollup as the fallback parent (§ 4) | rollup |

## 4. Parent rollup

### 4.1 Workflow and job

The new standalone workflow is `.github/workflows/factory-rollup.yml`. It follows the D-FW46 pattern of `factory-command.yml` and is not part of the dispatcher. The dispatcher's triggers drive the opt-in pipeline, and adding `closed` there would wake admission on every closure.

- **Triggers:**
  - `issues: [closed, reopened]`;
  - `issue_comment: [created]`, for wave verdict lines only;
  - `workflow_dispatch` with input `issue`, for a manual resync.
- **Concurrency:** one global group, `factory-rollup`, with `cancel-in-progress: false` and `queue: max`. Running one at a time keeps two runs from ticking the same parent at once.
  - Every issue closure in the repository joins the group. With the default queue a third arrival cancels the pending run, and a lost close or verdict is not retried. `queue: max` keeps up to 100 pending runs (IT-17 ruling 1).
  - Past 100, GitHub cancels runs. GitHub does not guarantee the order either. Both are safe to repair, because each run works from live state: the next event on that parent, or a `workflow_dispatch` on it, re-syncs it.
  - actionlint 1.7.12 does not know the key and reports `unexpected key "queue"`. No CI job runs actionlint; a manual run passes `-ignore 'unexpected key "queue"'`.
- **One job, `rollup`:**
  - `runs-on: ubuntu-latest`, environment `factory-app`, top-level `permissions: {}`;
  - steps: a checkout limited to `factory/` (`sparse-checkout: factory`; cone mode keeps the root `.nvmrc`), setup-node, an App token with `permission-issues: write`, then `node factory/cimmeria/rollup-run.mjs`;
  - no model credential (D-FW5); the private key is referenced by name, as in `factory-command.yml` (D-FW28).
- **Job `if:`** for `issue_comment`:
  - skip PR comments;
  - require author association `OWNER | MEMBER | COLLABORATOR`;
  - require the body to contain `wave-review:`;
  - skip comments that carry the `<!-- cimmeria-factory:` marker.

  For `issues` events there is no actor filter. The App's own close of a wave must wake the campaign rollup, and it does: events caused by an App token trigger workflows, while events caused by `GITHUB_TOKEN` do not.
- **Gates (D-IT14):**
  - `FACTORY_MODE` `off`, a pause snapshot other than `0`, or the committed pause (`policy.json` `paused: true`) does nothing;
  - otherwise writes need `FACTORY_ROLLUP == '1'`; unset is a **dry run** that prints the plan to the step summary: one line per parent with its state, each child and its state, the verdict and whether it is complete, then each planned write. The parent line is printed even when nothing would change. It holds numbers and fixed words only, never issue or comment text.

  Setting `FACTORY_ROLLUP=1` needs the owner's word. No packet and no agent sets it.
- **App scopes:** Issues read/write covers everything the job does: sub-issue and issue-event reads, comments, editing body boxes, closing and reopening, and the collaborator-permission read already used by `approverOk`. Nothing is added to D-FW3.

### 4.2 Algorithm

The I/O lives in `rollup-run.mjs`. The pure logic lives in `rollup.mjs`.

1. **Subject.** The event issue E is a closed or reopened child, or the wave the comment is on. For `workflow_dispatch`, E is the input issue, treated as a parent.
2. **Parent.** Read the native parent: REST `GET /repos/{r}/issues/{n}/parent`, or GraphQL `issue.parent`; IT-16 verifies which one works live. If there is none, use the child's `Part of` field. If both exist and differ, the native link wins and the step summary notes the mismatch. Stop if the parent's form is not `campaign` or `wave`.
3. **Children.** `GET /repos/{r}/issues/{P}/sub_issues`, paginated, at most 100. If the read fails, **fail closed**: no tick, no close, an error in the summary, and exit 0 so the next event retries.
4. **State.** Each child is `open`, `done` (closed with `state_reason: completed`), `unverified` or `blocking` (closed with any other reason: `not_planned`, `duplicate`, or none). `unverified` (D-IT21) is a child closed as completed whose author does not pass `approverOk`, when that author closed it, when GitHub names no author or no closer, or when the child is in another repo. The closer is `closed_by` on `GET /repos/{repo}/issues/N`, read only for such an author. A child filed by the factory is exempt. A failed read, a 404 on the permission route aside, fails closed for the parent.
   - A wave is complete when it has at least one child, every child is `done`, and the verdict (§ 4.3) is `ship`.
   - A campaign is complete when it has at least one child and every child wave is `done`.
   - A parent with zero children is never closed automatically.
   - **A `blocking` child stops auto-close (D-IT11).** The progress comment names it, for example `Blocked: #14 was closed as not planned. A maintainer resolves it by removing it from the sub-issues, reopening it and closing it as completed, or closing this wave by hand.` The rollup never resolves it itself.
5. **Ticks.** `tickBody(body, states)` rewrites only `[ ]`<->`[x]` on task-list lines in the `Waves` or `Packets` section whose first reference (`#N` or an issue URL) is a child. A `done` child is ticked; every other child is unticked. Lines anywhere else are untouched. Before the PATCH:
   - re-read the body;
   - apply the change;
   - check with `assertBoxOnlyDiff(old, new)` that the two bodies differ only in box characters.

   Any other difference aborts the edit. No change means no PATCH.
6. **Progress comment.** One per parent, `<!-- cimmeria-factory:rollup v=1 parent=<P> -->`, edited in place. It reads, for example: `3 of 5 packets done (#11, #12, #14); review verdict: pending.`, plus a `Blocked:` line per blocking child and a `Not counted:` line per unverified child. It is written only when the text changes. A parent with no sub-issues gets no first comment, because any user can name it in `Part of`. The comment is recognised by its author (the bot) and by a body that starts with the marker; a marker further down does not count.
7. **Close.** When complete and still open, the job edits the progress comment to the closing form, then PATCHes `state: closed`, `state_reason: completed`. Closing text:
   - wave: `Closed by the factory: all 5 packets are done and the wave review returned ship (<comment link>).`
   - campaign: `... all 3 waves are done.`

   The comment link is the `html_url` of the verdict comment that won, which `verdictOf` returns as `url`. The marker gains `closed-by=factory`, and loses it when the factory reopens the parent.
8. **Reopen (D-IT9).** When a child reopens:
   - its box is unticked;
   - if the parent is closed and its marker says `closed-by=factory`, the parent is reopened with a comment;
   - a parent a human closed only gets a comment.

   A reopened wave then cascades the same way to its campaign.

**Idempotency:** every run works out what is wanted from live state and writes only the difference. Replays, retries and duplicate events converge.

**Approval interplay:** the parents are human-only forms and never factory subjects. A tick does change their `inputHash`, but no approval on them can exist that matters, because they are refused with `UNSUPPORTED_KIND`. `approval.py` approves packets, which are never ticked.

### 4.3 The wave-review verdict

The source is an approver comment on the **wave issue** containing a line `^wave-review: (ship|fix|decision)\b`, optionally followed by a report path (D-IT10). Lines inside fenced code or HTML comments do not count, and a `ship` line with any other text after it is not a verdict.

- The author must pass `approverOk` (admin, maintain or write).
- The latest verdict line wins.
- `ship` counts only if no child of the wave was reopened after the comment.
- The REST issue object carries no reopen time. When the latest verdict is `ship`, the runner reads `GET /repos/{r}/issues/{n}/events` (paged) for every child and takes the latest `reopened` event. No such event means never reopened. An unknown time voids `ship`, and a failed read stops the run before any write.

Packets close when their PRs merge, which comes after the wave review, so the check cannot be "verdict newer than the last close". The orchestrator records the verdict through `ops`, which already posts issue comments, using the packet-reviewer's returned verdict.

### 4.4 Failure modes

| Case | Behaviour |
|---|---|
| Child reopened | Its box is unticked. A parent the factory closed is reopened, which cascades. A parent a human closed only gets a comment |
| Child moved to another parent | Each run reads the live sub-issues of the parent it touches, so the new parent is correct at once. The old parent's stale task-list line is left as it is, because the rollup ticks only lines whose first reference is a current sub-issue; the progress comment does not mention it. `workflow_dispatch` on the old parent re-syncs it |
| Cycle or deep chain (body fallback only; GitHub blocks native cycles) | A visited set plus a depth cap of 2 (packet -> wave -> campaign). Beyond that, stop and note it in the summary |
| Child closed as `not_planned`, `duplicate` or with no reason | `blocking` (D-IT11): the parent is not auto-closed, and the progress comment names the child and how a human resolves it |
| Parent closed by hand early | Respected. A wave a human closed as completed counts as `done` for the campaign; one closed any other way is `blocking` |
| Over 100 children | GitHub's limit. Reported, never closed |
| API or permission error | Fail closed: nothing is written past the failing step, and the next event re-runs |
| A child's events cannot be read while the verdict is `ship` | Fail closed: nothing is written, and the next event re-runs |
| A child belongs to another repository | Its events are not read, so `ship` is void and a human closes the wave. The summary names it |
| Native parent and `Part of` disagree | The native link wins, and the summary notes the mismatch |
| Verdict posted by a non-approver | Ignored, and the summary says why |
| A child is closed or reopened by its own author, who has no write access | The close does not count (D-IT21, IT-25): the child is `unverified`, its box stays unticked and its parent stays open. Without this, closing it as completed could complete a wave that already has `ship`, or a campaign, with no work merged. A maintainer counts it by reopening it and closing it as completed, which voids an earlier `ship`. Write access is read when the rollup runs, not as of the close. A reopen by the author unticks the box and voids `ship` (D-IT9), which is the safe direction |
| More than 100 rollup runs are waiting | GitHub cancels runs. The next event on the parent, or a `workflow_dispatch`, re-syncs it |

## 5. The lab-usage gate

> **Superseded (D-IT24, 2026-12-22).** This section was never built and will not be. There is no lab gate, no standing approval and no `lab-approval:` comment, and nothing adds `needs-lab-slot`; a person adds that label by hand. Agents ask before lab use except on a declared dedicated lab runner: see the [`lab-uat` skill](../../../.claude/skills/lab-uat/SKILL.md) § 0. The text below is kept for the record.

The standing rule is "ask the user before any lab use and wait until it's free". Hosted factory jobs cannot reach the lab: it has no MCP and runs on a workstation. So the factory never **uses** the lab. It decides whether the lab step of the work may be **dispatched** without asking again.

- **Standing approval** (D-IT12) is a comment by the owner on the **campaign** issue with the line `^lab-approval: (none|lab-verify|lab-UAT|revoked)( until \d{4}-\d{2}-\d{2})?$`.
  - Only the owner posts it. The machine check is that the author's repository permission is `admin` (the collaborator-permission read `approverOk` already uses). `maintain` and `write` are refused (D-IT19, decided). The check is `adminOk` in `factory/cimmeria/admin.mjs`, shared with the admin-only `/factory resume` (D-FW61, W5-04).
  - The latest line wins.
  - `lab-UAT` also covers `lab-verify`.
  - An expired `until` date counts as `none`.
  - `ops` **refuses** to post a `lab-approval:` line, as it does `approved-sha256:` today.
- **Evaluation**, at admission, read-only. For an issue with `lab != none`:
  1. walk packet -> wave -> campaign (native parent, then `Part of`);
  2. read the campaign's comments;
  3. compare the issue's `lab` level with the standing level.

  For a bug or chore with no parent there is no campaign approval, so the result is always the slot path below.
- **Allowed.** Form facts carry `lab=lab-UAT (standing approval <comment link>)`, and the spec brief says the approved level. The orchestrator still takes the lab lease (`lab_lease_acquire`), which is the "wait until it's free" half.
- **Not allowed.** Form facts carry `lab=lab-UAT (needs-lab-slot)`. Triage and spec still run, because they use no lab. Admission stamps `labState` on `subject.form`, and the owned `labEffects` adds `needs-lab-slot` to triage's label effect (a model cannot propose it, F11). Labels apply live (D-FW49). The orchestrator must ask the user before dispatching any lab step. The R4 pilot gate refuses lab-capable agents (`playtest-analyst`, `verify`, which need the `lab` capability) without an allowed lab state.
- **Fail closed.** Any read failure means `needs-lab-slot`.

## 6. Migration and docs

### 6.1 Forms and tooling

- Replace `campaign.yml`, `wave.yml` and `packet.yml` in place. Add `bug.yml`, `research.yml`, `docs.yml`, `chore.yml`, `decision.yml` and `config.yml`.
- Forms keep `[Packet] `-style title prefixes: `[Campaign]`, `[Wave]`, `[Packet]`, `[Bug]`, `[Research]`, `[Docs]`, `[Chore]`, `[Decision]`.
- `tools/campaign-issues/test_forms.py` (IT-04): `FORM_NAMES` becomes every `*.yml` in the folder except `config.yml`; the packet field list and quoted host options follow the new form; a new test fails if any form applies `intake:untrusted` or `status:writing`. `test_forms_worked.py` (IT-05) pins the worked forms and `config.yml`.
- One Node drift test (IT-06) reads each YAML file line by line (no YAML dependency) and checks it against the map: labels, issue type, field order, ids, types, labels, options, defaults and `required`. A Python copy of the same check is not written: one drift test is enough, and the Python tests pin what the issue-mode scripts depend on.
- `.github/labels.toml` (IT-04) adds `kind:bug`, `kind:systems`, `kind:chore`, `needs-spec`, `needs-plan`, `spec:ready`, `spec:approved` and `needs-lab-slot`, with the colours and descriptions IT-00 creates them with. `needs-info` already exists live.
- **Labels are created by one agent (D-IT8, IT-00).** The owner authorised creating exactly those eight labels and no other GitHub setting. `ops` cannot run `gh label create` (its command list refuses it), so the orchestrator gives IT-00 to one catch-all agent with a fixed command list. IT-00 must finish before the wave-1 PR merges.
- **Impact of dropping `intake:untrusted` (D-IT2).** Web filings no longer arrive held. Until now a web-filed packet needed two keys before `approval.py check` passed: a maintainer removed the label by hand, and a write-or-higher account other than the author posted `approved-sha256:`. Now only the second key applies. The factory is unaffected: it never read the label, and it still needs an approver's `factory:opt-in` bound to `inputHash`. No code changes: `approval.py` keeps refusing the label when a maintainer sets it by hand, and issues that carry it today keep it. `tools/campaign-issues/README.md` (IT-04) and the campaign-packet skill (IT-20) stop saying every form carries it.
- **Impact of dropping `status:writing` (D-IT3).** Nothing reads it from a form. The label stays defined, because `test_forms.py` requires a label for each ledger status word; maintainers and the ledger still set it.
- Unchanged:
  - `approval.py`, which hashes the body only and refuses the intake label when present;
  - `link.py`, which still does the sub-issue and Project linking at filing time;
  - `resume.py`, whose `Resume card` default is kept byte for byte.

### 6.2 Labels

| Family | Labels | Used for |
|---|---|---|
| Factory (factory-bound work) | `factory:opt-in`, `kind:bug/systems/chore`, `needs-spec`, `needs-plan`, `spec:ready`, `spec:approved`, `needs-lab-slot` (new) | Opted-in issues. Triage proposes the kind and `needs-spec`; a person adds `needs-lab-slot` by hand (D-IT24) |
| Human (not factory-bound) | `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix` | Tickets humans dispatch, and Decision issues (`ready-for-human`). `needs-info` is shared: humans set it; the factory policy allows it, but nothing proposes it yet (FU-1) |
| Intake | `intake:untrusted` | No longer applied by forms (D-IT2). A maintainer may still set it by hand to hold an issue; only a maintainer removes it |
| Ledger | `status:*`, `archive`, `campaign:<slug>` | Set by maintainers and `ops`. No longer applied by forms (D-IT3) |
| Category | `bug`, `documentation`, `question`, `security`, `enhancement` | As today. Forms apply `documentation` and `question` |

`policy.json` change (D-IT7, one batched edit, IT-12): add `^needs-info$` and `^needs-lab-slot$` to `triage.labels`, and the same two to `vocabulary.addable`. It bumps `policyVersion` and so stales every outstanding approval, and the commit body says so. `FACTORY_MODE` is `triage` now, so the "land in shadow" plan no longer holds: how the wave-2 PR merges is D-IT20. `FACTORY_TRIAGE_LABELS=1` is set (D-FW49), so labels apply.

### 6.3 Docs

| Doc | Change |
|---|---|
| `docs/architecture/factory-issue-forms.md` (new) | Reference for the map, parser rules, the validator, needs-info, rollup. It says there is no lab gate (D-IT24). It is new because `factory.md` (442 lines) would pass the 500-line soft cap |
| `docs/architecture/factory.md` | The four new rejection-code rows land with IT-07 (a test reads that table). Later (IT-18): rows in the workflows table for `factory-notice.yml` and `factory-rollup.yml`, and a link to the new doc |
| `docs/agents/issue-tracker.md` | The § Ticket body contract becomes the spine plus a link to the forms. § Wayfinding names `Part of #N` and the rollup |
| `docs/agents/triage-labels.md` | The family table above. `ready-for-agent` is scoped to tickets that are not factory-bound |
| `docs/agents/doc-update-map.md` | New row: "Issue forms (`.github/ISSUE_TEMPLATE/**`) or `factory/cimmeria/issue-forms.json`" -> `factory-issue-forms.md`, `issue-tracker.md`, `triage-labels.md`, `test_forms.py` |
| `.claude/skills/campaign-packet/SKILL.md` § Issue mode | File bodies from `form-skeleton.mjs`. Every child carries `Part of #N`. Forms no longer apply `intake:untrusted`. Record wave verdicts as `wave-review: <verdict>`. Lab use follows the `lab-uat` skill (D-IT24). Then `python tools/agent-skills/sync.py` |
| `.claude/agents/ops.md` | Issue create and edit from a skeleton-shaped file. Posts `wave-review:` lines on request. Refuses `lab-approval:` lines |
| `tools/campaign-issues/README.md` | The form list, the renamed fields and the dropped intake label (IT-04) |

## 7. Owner decisions

The owner answered D-IT1..D-IT18 on 2026-12-21, in order, and D-IT19 later the same day. Those answers are authoritative. D-IT20 came later and concerned only the wave-2 merge. D-IT21 was decided on 2026-12-21, and D-IT24, which supersedes D-IT12, D-IT19, D-IT22 and D-IT23, on 2026-12-22.

| ID | Decision | Status | Ruling |
|---|---|---|---|
| D-IT1 | How to identify the form | Decided | Native issue type, then the first (signature) heading. No new label family |
| D-IT2 | `intake:untrusted` on the forms | Decided (changed from the recommendation) | Dropped from every form. Impact in § 6.1 |
| D-IT3 | `status:writing` on the packet form | Decided | Dropped from every form |
| D-IT4 | Which forms are strict | Decided | Packet, research, docs and chore strict. Bug soft. Campaign, wave and decision human-only (`UNSUPPORTED_KIND` if opted in) |
| D-IT5 | The refusal code | Decided (changed) | A new code per strict form: `PACKET_FORM_INCOMPLETE`, `RESEARCH_FORM_INCOMPLETE`, `DOCS_FORM_INCOMPLETE`, `CHORE_FORM_INCOMPLETE`. `INCOMPLETE_PACKET` is not reused |
| D-IT6 | When to post needs-info | Decided | Now, through the narrow comment-only `notice` job, in triage mode only |
| D-IT7 | `needs-info` and `needs-lab-slot` in `policy.json` | Decided | One batched edit (IT-12). The shadow landing no longer holds (D-IT20) |
| D-IT8 | Who creates the labels | Decided (changed) | Creation is authorised for `kind:bug`, `kind:systems`, `kind:chore`, `needs-spec`, `needs-plan`, `spec:ready`, `spec:approved`, `needs-lab-slot` and `needs-info` (already present). One agent does it (IT-00). No other GitHub setting |
| D-IT9 | Reopen a parent the factory closed when a child reopens | Decided | Yes. Comment only for a parent a human closed |
| D-IT10 | The wave-review verdict source | Decided | An approver comment line `wave-review: ship`, posted by `ops` from the reviewer's verdict |
| D-IT11 | Children closed `not_planned` or `duplicate` | Decided (changed) | They do **not** count as done. They block auto-close until a human resolves them, and the progress comment names the child |
| D-IT12 | The standing lab approval | Superseded by D-IT24 | A comment `lab-approval: <level> [until <date>]` on the campaign issue, posted by the owner only. `ops` refuses to post it |
| D-IT13 | `issue-forms.json` in `policyVersion` | Decided | No. Re-validated at every admission |
| D-IT14 | What enables rollup writes | Decided | `FACTORY_ROLLUP=1`; unset is a dry run. Setting it needs the owner's word |
| D-IT15 | Blank issues | Decided | `blank_issues_enabled: false` |
| D-IT16 | Issue types for the other five forms | Decided | Only where the org supports them: Bug yes; research, docs, chore and decision get none |
| D-IT17 | A strict form's kind against the model's | Decided | The form's kind overrides, with a log line |
| D-IT18 | How deep to check `Approving decision` | Decided | A ref to a closed, completed Decision issue. Who closed it is not checked |
| D-IT19 | The machine check for "posted by the owner only" (D-IT12) | Superseded by D-IT24 | A `lab-approval:` line counts only if its author holds repository permission `admin`. Any other repo admin counts too; no login is configured |
| D-IT20 | How wave 2 merges while `FACTORY_MODE=triage` | Decided (2026-12-21) | IT-12 stales every outstanding approval, and form refusals and notices act at merge. (a) The owner sets `shadow` for the merge, then `triage`; (b) merge in triage and re-apply `factory:opt-in` on any issue in flight. Ruling: (b), then re-apply `factory:opt-in` on #2402, the one issue in flight |
| D-IT21 | Does a child closed by its own author, who has no write access, count as done? | **Decided (owner, 2026-12-21): no** | It does not count as done for the rollup: its box is not ticked, and it does not let a wave or a campaign close. Built by IT-25 as the child state `unverified` (§ 4.2 step 4), and a failed read of the author's access or of who closed it fails closed. D-IT9 stays as it is. The option not taken was to accept the risk and keep today's behaviour. No earlier ruling covered it: D-IT11 is about non-completed closures, and D-IT18 is about Decision issues |
| D-IT22 | Does an edited admin comment count as a `lab-approval:`? | Superseded by D-IT24 | Raised on the unmerged IT-14 branch. No approval comment exists |
| D-IT23 | Does a standing approval replace asking before each lab use? | Superseded by D-IT24 | Raised on the unmerged IT-14 branch. No standing approval exists |
| D-IT24 | When does an agent ask before lab use? | **Decided (owner, 2026-12-22)** | The rule protects the owner's desktop while they use it. On a machine declared a dedicated lab runner, agents use the lab without asking (server switches, calibration and recording included); everywhere else they ask. The lease and one driver at a time still apply. The declaration is the line `This machine is a dedicated lab runner.` in that machine's untracked `CLAUDE.local.md`; absent or in doubt means ask. The owner is setting up a laptop for this; it is not set up yet. IT-14 is dropped, `needs-lab-slot` stays manual, FU-4 (the checker) is not built |

## 8. Waves and packets

The rules every packet inlines (the full text is in each packet in [work-packets.md](work-packets.md)):

1. On win32 use PowerShell only. Run `Set-Location <worktree>;` before each call.
2. No direct `cargo`. These packets need none. Node tests run with `node --test --import ./factory/tests/setup.mjs <file>` and then `npm run test:factory`; Python with `python -m unittest discover -s tools/campaign-issues -p "test_*.py"`.
3. Files have a soft cap of 500 lines and a hard cap of 700.
4. Files under `docs/` are CRLF.
5. No `git stash`, no `git worktree prune`, no push. Commit locally only.
6. Never edit the donor repo, and never change a GitHub variable, label, secret or setting (IT-00 is the one authorised exception, and it is not a code packet).
7. Any `policy.json` or `paths.json` edit bumps `policyVersion`. Say so in the commit body.
8. A behaviour change needs a test that fails when the change is reverted (`TESTING.md`). A test that only rereads constants does not count.
9. Every packet is `Host: windows`, with packet-coder as the agent unless the row says otherwise.

**Ship mode:** each wave ships as **one integration-branch PR** (`factory-issue-templates/wave<W>`). Within a wave, packets merge into it with `merge-noff.ps1` in the order listed. Why: the forms, the map and the drift test have to agree, and a workflow plus its wiring tests have to land together.

### Wave 1: parser, map, forms, validator (no runtime change)

All its decisions are made. Nothing in the factory calls the new modules until wave 2, so wave 1 changes no factory behaviour. The forms go live when the PR merges. Merged in #2400. Full packets: [work-packets-wave1.md § Wave 1](work-packets-wave1.md#wave-1).

| Packet | Files | Depends | Test (revert-proof) |
|---|---|---|---|
| IT-00 labels (one agent, no commit) | none; eight `gh label create` calls | - | `gh label list` shows all eight. Must finish before the wave PR merges |
| IT-01 parser | `factory/cimmeria/sections.mjs`, `factory/tests/cimmeria/sections.test.mjs` | - | Removing fence tracking or CRLF normalisation fails named cases |
| IT-02 map | `factory/cimmeria/issue-forms.json`, `factory/tests/cimmeria/issue-forms-map.test.mjs` | - | Pins modes, labels, types and signatures; adding `intake:untrusted` to a form fails |
| IT-03 validator | `factory/cimmeria/form-check.mjs`, `factory/tests/cimmeria/form-check.test.mjs` | IT-01, IT-02 | Dropping the type-first rule, or the fail-closed decision read, fails named cases |
| IT-04 parent forms | `.github/ISSUE_TEMPLATE/{campaign,wave,packet}.yml`, `tools/campaign-issues/test_forms.py`, `.github/labels.toml`, `tools/campaign-issues/README.md` | - | Re-adding `intake:untrusted` or `status:writing` to any form fails; the `Resume card` default is byte-equal |
| IT-05 worked forms | `.github/ISSUE_TEMPLATE/{bug,research,docs,chore,decision,config}.yml`, `tools/campaign-issues/test_forms_worked.py` | - | Enabling blank issues, or a second `required: true` on the bug form, fails |
| IT-06 drift + skeleton | `factory/tests/cimmeria/issue-forms-drift.test.mjs`, `factory/cimmeria/form-skeleton.mjs`, `factory/tests/cimmeria/form-skeleton.test.mjs` | IT-03, IT-04, IT-05 | A renamed label in a YAML string is caught; the skeleton parses back with only `empty` gaps |

### Wave 2: turn the gate on

Runs after wave 1 merges. `FACTORY_MODE` is `triage`, so the wave acts live at merge, and IT-12 bumps `policyVersion`: the merge waits on D-IT20. Full packets: [work-packets.md § Wave 2](work-packets.md#wave-2-turn-the-gate-on). W5-04 (D-FW61, admin-only resume) ships beside it as its own PR.

| Packet | Files | Depends | Test (revert-proof) |
|---|---|---|---|
| IT-07 refusal codes | `policy.mjs` (`CODES` only), `policy.test.mjs`, `remedies.mjs`, `review5-remedies.test.mjs`, `docs/architecture/factory.md` (§ Rejection codes rows), `rejections.test.mjs` (`ELSEWHERE`) | W1 | `CODES` has 22; every `FORM_REFUSALS` value is in `CODES` and `REMEDIES`; the factory.md table test passes |
| IT-08 admission hook | `policy.mjs` (the call after the length check), `factory/tests/cimmeria/admit-forms.test.mjs` | IT-07 | A packet missing `evidence` is refused `PACKET_FORM_INCOMPLETE` with `missing[0].key === 'evidence'` before any model call; a human form gives `UNSUPPORTED_KIND`; a valid packet gets `subject.form`. Removing the call admits the bad packet |
| IT-09 notice library | `factory/cimmeria/notice.mjs` (text, marker, upsert plan), test | W1 | Text for each `why` is pinned. Same `input=` writes nothing. A different `input=` edits the comment. Never two comments |
| IT-10a notice runner | `factory/cimmeria/notice-run.mjs`, test | IT-09 | Valid, closed, paused or shadow issues write nothing; an allowlist refuses any other route; same input writes nothing |
| IT-10b notice workflow | `.github/workflows/factory-notice.yml`, the `notice` job in `cimmeria-factory.yml`, wiring tests | IT-10a | The guard evaluator shows the job runs only on triage + one of the four codes + unpaused, with no model secret. Widening the `if:` fails |
| IT-11 status preview | `status-steering.mjs` (`REFUSAL_NOTICE_CODES` gains the four codes), `status-preview.mjs`, tests | IT-07, IT-09 | In shadow, the preview shows the needs-info text for each new code, and nothing is written |
| IT-12 policy labels | `factory/cimmeria/policy.json` (D-IT7), tests, the three goldens that pin `policyVersion` (regenerated) | W1 | `gateEffects` lets `needs-info` and `needs-lab-slot` through and still refuses `ready-for-agent`; both are held with the flag empty and pass with `1` |

### Wave 3: routing, lab gate and rollup

Runs after wave 2 merges. Full packets: [work-packets-wave3.md](work-packets-wave3.md). The rollup lands as a dry run (`FACTORY_ROLLUP` unset).

| Packet | Files | Depends | Test (revert-proof) |
|---|---|---|---|
| IT-13a form facts | `form-check.mjs` (`formFacts`), `triage-context.mjs`, tests | W2 | The facts line is pinned, lists advisors (plus `server-authority-enforcer` for authority systems) and holds no body text |
| IT-13b form overlay | `form-overlay.mjs`, `trace.mjs` and donor `apply.mjs` (one call each, L16), a new trace fixture, tests | IT-13a | A soft bug with gaps gives `needs_spec: true` even when the model says false. On a strict packet the model's `kind:systems` becomes the form's `chore` |
| IT-14a lab gate (dropped, D-IT24) | `factory/cimmeria/lab-gate.mjs` (reuses `adminOk` from W5-04), test | W2, W5-04 | Expired, revoked and non-admin lines give `needs-lab-slot`. `lab-UAT` covers `lab-verify`. A read error fails closed |
| IT-14b lab wiring (dropped, D-IT24) | `policy.mjs` (admission stamp), `lab-gate.mjs` (`labEffects`), `pipeline.mjs` and `trace.mjs` (one line each), test | IT-14a, IT-13b | `needs-lab-slot` rides on triage's label effect when the lab is not allowed; goldens unchanged |
| IT-15 rollup logic | `factory/cimmeria/rollup.mjs` (`tickBody`, `assertBoxOnlyDiff`, `parentState`, `verdictOf`, `lastReopenedAt`, `closingText`), test | W2 | A tick changes only box characters. A non-box diff throws. A wave without `ship` stays open. A reopen after `ship` voids it. A `not_planned` child blocks the close and is named. Zero children never closes |
| IT-23 heading reader | `sections.mjs` (`headingText`), `rollup.mjs` (imports it), test | IT-15 | A 2000-space heading line parses in under a second; the old regex takes about 4 s |
| IT-16 rollup runner | `factory/cimmeria/rollup-run.mjs`, test with a stub `gh` | IT-15, IT-23 | A failed sub-issue or events read writes nothing. A packet reopened after `ship` keeps the wave open. A replay writes nothing. A wave closed by the factory reopens when a child reopens. A wave a human closed only gets a comment. The depth cap holds |
| IT-17 rollup workflow | `.github/workflows/factory-rollup.yml`, guard tests; in the fix pass also `rollup-run.mjs` and its test (ruling 1) | IT-16 | The `issue_comment` guard skips bots, markers and non-members. A dry run happens without `FACTORY_ROLLUP=1`. The token test passes and finds no model secret. The group keeps waiting runs. A dry run names the parent and its children |

### Wave 4: docs

Runs after wave 3 merges. Packets go to `documentation-writer`.

| Packet | Files | Depends | Test |
|---|---|---|---|
| IT-18 architecture docs | `docs/architecture/factory-issue-forms.md` (new), `docs/architecture/factory.md` | W3 | Links resolve. Every rejection code and workflow named exists on the branch |
| IT-19 agent docs | `docs/agents/issue-tracker.md`, `triage-labels.md`, `doc-update-map.md` | W3 | The label families match `labels.toml` |
| IT-20 skill + ops | `.claude/skills/campaign-packet/SKILL.md`, `.claude/agents/ops.md`, then `python tools/agent-skills/sync.py` | W3 | The sync check is clean, and the skill names `form-skeleton.mjs`, `wave-review:`, `lab-approval:` and the dropped intake label |

**Close-out:** IT-21 is a single PR after wave 4 merges. It runs the campaign review loop, then adds one line each to the ledger and to the factory-wiring README cross-reference. `docs/project-status.md` changes only if the owner wants it.

## 9. Risks

| Risk | Mitigation |
|---|---|
| Heading drift: a renamed form label breaks parsing without anyone noticing | One map, one drift test and a skeleton CLI for agents. Unknown headings are kept, not fatal |
| An agent files through the API with the wrong headings and slips past strictness | The issue type Packet forces strict mode, so a typed packet with wrong headings is refused. An issue with no type and no form's signature heading is freeform and is not refused; only the approver's opt-in gates it |
| Web filings arrive without `intake:untrusted` (D-IT2) | The factory still needs an approver's opt-in bound to `inputHash`; `approval.py` still needs a non-author write-or-higher hash. A maintainer can still set the label by hand |
| `policy.json` edits stale live approvals | One batched edit (IT-12); the commit and PR body say so; the merge waits on D-IT20 |
| Ticking a parent races a human's body edit | One rollup run at a time (`queue: max`, so waiting runs are kept); re-read just before the PATCH; `assertBoxOnlyDiff`. Two runs in a few seconds can still clash, and the next event re-syncs |
| The rollup closes too early | It needs at least one child, every child closed as completed and an approver's `ship`. A dry run comes first (D-IT14). A reopen cascades back. An outsider closing their own child does not count (D-IT21) |
| A `not_planned` child leaves a wave open forever (D-IT11) | The progress comment names the child and the three ways a human resolves it |
| The sub-issue REST endpoints are not verified against the live API (the donor marks them unverified) | IT-16 verifies both the parent and the list read. The `Part of` fallback covers a failed parent read, and a failed list read fails closed |
| `ops` posts verdicts with the owner's gh auth, so an agent can record `ship` | That is the orchestrator recording a reviewer's verdict, as issue mode already does. `approved-sha256` stays owner-typed, and `ops` refuses it |
| Community bug forms get too long | Only `What happened` is required, and the maintainer fields sit under an optional heading |
| Strict refusals cost a re-approval for every fix | That is the D-FW54 rule working. The needs-info comment lists every gap in one pass, so one fix round is enough |
| Labels missing live, so form labels are silently dropped | IT-00 runs before the wave-1 PR merges. The drift test cannot see live labels, so the PR body includes a `gh label list` check |
