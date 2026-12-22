# Factory issue templates: contract

The contract every wave-1 packet builds against. Packets: [work-packets-wave1.md](work-packets-wave1.md) (merged); waves 2 and 3 cite it from [work-packets.md](work-packets.md). Ledger: [README.md](README.md).

Packets build against these exact names. A packet never changes a contract item it does not own. The packet that owns each item:

| Item | Owner |
|---|---|
| C1 | IT-01 |
| C2 | IT-02 |
| C3 | IT-03 |
| C4 | IT-04, IT-05 |
| C5 | IT-00, IT-04 |
| C6 | IT-06 |

## C1. Parser API (`factory/cimmeria/sections.mjs`, ESM, no imports except `node:` built-ins)

```js
export const DEFAULT_EMPTY_WORDS = ['none', 'n/a', 'na', '-', 'tbd'];
export function normHeading(text)        // trim, collapse /\s+/ to ' ', toLowerCase()
export function parseSections(body)      // -> { sections: [{ heading, norm, value }], duplicates: [norm], preamble }
export function sectionValue(parsed, label) // -> string | undefined   (undefined = heading absent; matches normHeading(label))
export function isEmpty(value, { noneValid = false, emptyWords = DEFAULT_EMPTY_WORDS } = {}) // -> boolean
export function parseChecks(text)        // -> [{ text, checked }]
export function parseRefs(text, repo)    // -> { refs: number[], invalid: string[] }
```

**`parseSections`:**

1. A non-string or empty `body` gives `{ sections: [], duplicates: [], preamble: '' }`. It never throws.
2. Strip a leading `\uFEFF`, then replace `\r\n` and lone `\r` with `\n`.
3. Walk the lines and track fences. A line starting with ```` ``` ```` or `~~~` (at column 0) opens a fence, and the next line starting with the same three characters closes it. Lines inside a fence are content.
4. Outside a fence, a line matching `/^###[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$/` starts a section. `heading` is capture 1 and `norm` is `normHeading(heading)`. Lines starting with `#`, `##` or `####` are content.
5. A value is the lines up to the next section start, joined with `\n`, with leading and trailing blank lines removed (`.trim()` is acceptable). Text before the first heading, trimmed, is `preamble`.
6. Sections keep body order, and only the first occurrence of a `norm` is kept. Each later occurrence pushes its `norm` onto `duplicates`.

**`isEmpty`:**

- `undefined`, `null` and `''` are empty.
- A value that is exactly `_No response_` (after trim) is empty.
- A value that is only HTML comments (`<!-- ... -->`, possibly over several lines) and whitespace is empty.
- With `noneValid` false, a trimmed lower-case value equal to an entry of `emptyWords` is empty. With `noneValid` true, that rule is skipped.

**`parseChecks`:** each line matching `/^\s*[-*] \[( |x|X)\] (.+)$/` gives `{ text: capture2.trim(), checked: capture1 !== ' ' }`. Other lines are ignored.

**`parseRefs`:** split `text` on `/[\s,]+/` and drop empty tokens. Each token is valid when it matches one of these:

- `/^#(\d+)$/`;
- `/^([\w.-]+\/[\w.-]+)#(\d+)$/`, where capture 1 equals `repo` case-insensitively;
- `/^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/issues\/(\d+)\/?$/`, with the same repo rule.

The number must also be greater than 0. A valid token pushes `Number(n)` onto `refs`; any other token pushes the raw token onto `invalid`.

## C2. The map (`factory/cimmeria/issue-forms.json`)

Top level: `{ "version": 1, "emptyWords": [...], "systems": {...}, "options": {...}, "forms": {...} }`.

- `emptyWords`: `["none", "n/a", "na", "-", "tbd"]`.
- `systems`: the 17 entries of design § 1.4, in that order, each `{ "advisor": <name|null> }` plus `"authority": true` where design § 1.4 has it.
- `options`, each list in this order:

  | Key | Options |
  |---|---|
  | `client` | `Free (server-side only)`, `Needs a client patch`, `Not sure` |
  | `escalation` | `New opcode or wire message`, `Wire crypto change`, `Client UI or client patch`, `Database migration under db/scripts`, `Touches a path the maintainer protects (list not final)` |
  | `lab` | `No lab` (stored as `none`), `lab-verify`, `lab-UAT` |
  | `exit` | `A guard test fails when the fix is reverted`, `The doc-update-map rows touched are listed in the PR`, `An independent review returned ship`, `CI is green and the PR merged through the merge queue` |

**Form object:**

```json
{ "file": "packet.yml", "title": "[Packet] ", "issueType": "Packet", "signature": "Packet ID",
  "mode": "strict", "kind": null, "kindFrom": "work-kind", "labels": [], "fields": [ ... ] }
```

- `issueType` is a string or `null`.
- `mode` is `strict`, `soft` or `human`.
- `kind` is `bug`, `chore` or `null`.
- `kindFrom` is present only on the packet form.
- `signature` equals the label of the first field.

**Field object:** `{ "key", "label", "type", "need", "required" }`, plus only the optional members a field uses:

| Member | Meaning |
|---|---|
| `type` | `input`, `textarea`, `dropdown` or `checkboxes` |
| `need` | `req`, `gap`, `opt`, `cond` or `empty` |
| `required` | **The rule:** `need === "req"`, except on the bug form, where only `description` is `true` |
| `options` | An inline string array, or |
| `optionsFrom` | `"client"`, `"escalation"`, `"lab"`, `"exit"` (keys of `options`) or `"systems"` (the keys of `systems`, in order) |
| `multiple` | `true` (dropdown only) |
| `default` | An option index (dropdown only) |
| `pattern` | A regex string (input only) |
| `ref` | `"issue"` (exactly one ref), `"issue-list"` (`none` or one or more refs) or `"decision"` |
| `noneValid` | `true` |
| `forbid` | An array of option texts that are invalid |
| `tooBig` | An array of option texts that give `too-big` |
| `value` | The textarea default (campaign `resume` only) |

**Fields, in order.** Abbreviations in the tables below:

- `dd` = dropdown, `cb` = checkboxes, `ta` = textarea, `in` = input.
- `from:X` = `optionsFrom: "X"`.
- `def0` = `default: 0`.
- `nv` = `noneValid: true`.

**packet**

- Form members: `file packet.yml`, `title "[Packet] "`, `issueType "Packet"`, `signature "Packet ID"`, `mode strict`, `kind null`, `kindFrom "work-kind"`, `labels []`.

| # | key | label | type | need | extra |
|---|---|---|---|---|---|
| 1 | packet-id | Packet ID | in | req | pattern `^[A-Z][A-Z0-9]{1,5}-\d{1,3}[a-z]?$` |
| 2 | part-of | Part of | in | req | ref issue |
| 3 | depends | Depends on | in | req | ref issue-list, nv |
| 4 | agent | Agent | dd | req | options `packet-coder`, `rust-gameserver-dev`, `documentation-writer`, `database-persistence`, `other` |
| 5 | host | Host | dd | req | options `windows`, `linux`, `both` |
| 6 | work-kind | Work kind | dd | req | options `systems`, `bug`, `chore` |
| 7 | description | Description | ta | req | |
| 8 | systems | Game systems impacted | dd | req | from:systems, multiple |
| 9 | evidence | Evidence and sources | ta | req | |
| 10 | client | Client impact | dd | req | from:client, forbid [`Not sure`] |
| 11 | escalation | Escalation triggers | cb | opt | from:escalation |
| 12 | decision | Approving decision | in | cond | ref decision |
| 13 | lab | Lab usage | dd | req | from:lab, def0, nv |
| 14 | files | Files touched (hint) | ta | req | |
| 15 | steps | Steps | ta | req | |
| 16 | behaviour | Expected behaviour | ta | req | |
| 17 | acceptance | Acceptance criteria | ta | req | |
| 18 | verify | How to verify | ta | req | |
| 19 | non-goals | Non-goals | ta | req | nv |
| 20 | questions | Open questions | ta | empty | |
| 21 | size | Size | dd | req | options `Fits one packet (about 40k working tokens or less)`, `Bigger: re-slice before filing`; tooBig [the second] |
| 22 | exit | Exit criteria | cb | opt | from:exit |

**bug**

- Form members: `file bug.yml`, `title "[Bug] "`, `issueType "Bug"`, `signature "What happened"`, `mode soft`, `kind "bug"`, `labels ["kind:bug"]`.
- Only `description` has `required: true`.

| # | key | label | type | need | extra |
|---|---|---|---|---|---|
| 1 | description | What happened | ta | req | |
| 2 | repro | Steps to reproduce | ta | gap | |
| 3 | where | Where did it happen | dd | opt | options `Community server`, `My own server`, `Launcher`, `Website or docs`, `Not sure` |
| 4 | build | Version or build | in | opt | |
| 5 | behaviour | Expected behaviour | ta | gap | |
| 6 | systems | Game systems impacted | dd | opt | from:systems, multiple |
| 7 | evidence | Evidence and sources | ta | gap | |
| 8 | client | Client impact | dd | gap | from:client |
| 9 | escalation | Escalation triggers | cb | opt | from:escalation |
| 10 | decision | Approving decision | in | cond | ref decision |
| 11 | lab | Lab usage | dd | opt | from:lab, def0, nv |
| 12 | acceptance | Acceptance criteria | ta | gap | |
| 13 | non-goals | Non-goals | ta | opt | nv |
| 14 | questions | Open questions | ta | empty | |
| 15 | exit | Exit criteria | cb | opt | from:exit |

**research**

- Form members: `file research.yml`, `title "[Research] "`, `issueType null`, `signature "Question"`, `mode strict`, `kind "chore"`, `labels ["question"]`.

| # | key | label | type | need | extra |
|---|---|---|---|---|---|
| 1 | description | Question | ta | req | |
| 2 | why | Why it matters | ta | req | |
| 3 | systems | Game systems impacted | dd | req | from:systems, multiple |
| 4 | evidence | Docs already checked | ta | req | |
| 5 | deliverable | Deliverable | dd | req | options `Doc update`, `Agent-memory note`, `Input to a Decision issue`, `Packet spec` |
| 6 | client | Client impact | dd | opt | from:client |
| 7 | escalation | Escalation triggers | cb | opt | from:escalation |
| 8 | decision | Approving decision | in | cond | ref decision |
| 9 | lab | Lab usage | dd | opt | from:lab, def0, nv |
| 10 | acceptance | Acceptance criteria | ta | req | |
| 11 | non-goals | Non-goals | ta | opt | nv |
| 12 | questions | Open questions | ta | empty | |

**docs**

- Form members: `file docs.yml`, `title "[Docs] "`, `issueType null`, `signature "Docs to change"`, `mode strict`, `kind "chore"`, `labels ["kind:chore", "documentation"]`.

| # | key | label | type | need | extra |
|---|---|---|---|---|---|
| 1 | docs | Docs to change | ta | req | |
| 2 | description | Description | ta | req | |
| 3 | systems | Game systems impacted | dd | opt | from:systems, multiple |
| 4 | evidence | Evidence and sources | ta | req | |
| 5 | map-rows | Doc-update-map rows | ta | opt | |
| 6 | acceptance | Acceptance criteria | ta | req | |
| 7 | non-goals | Non-goals | ta | opt | nv |
| 8 | questions | Open questions | ta | empty | |
| 9 | exit | Exit criteria | cb | opt | from:exit |

**chore**

- Form members: `file chore.yml`, `title "[Chore] "`, `issueType null`, `signature "Chore"`, `mode strict`, `kind "chore"`, `labels ["kind:chore"]`.

| # | key | label | type | need | extra |
|---|---|---|---|---|---|
| 1 | chore | Chore | in | req | |
| 2 | description | Description | ta | req | |
| 3 | systems | Game systems impacted | dd | opt | from:systems, multiple |
| 4 | evidence | Evidence and sources | ta | req | |
| 5 | files | Files touched (hint) | ta | opt | |
| 6 | client | Client impact | dd | opt | from:client |
| 7 | escalation | Escalation triggers | cb | opt | from:escalation |
| 8 | decision | Approving decision | in | cond | ref decision |
| 9 | lab | Lab usage | dd | opt | from:lab, def0, nv |
| 10 | behaviour | Expected behaviour | ta | opt | |
| 11 | acceptance | Acceptance criteria | ta | req | |
| 12 | non-goals | Non-goals | ta | opt | nv |
| 13 | questions | Open questions | ta | empty | |
| 14 | exit | Exit criteria | cb | opt | from:exit |

**decision**

- Form members: `file decision.yml`, `title "[Decision] "`, `issueType null`, `signature "Decision needed"`, `mode human`, `kind null`, `labels ["ready-for-human"]`.

| # | key | label | type | need |
|---|---|---|---|---|
| 1 | description | Decision needed | ta | req |
| 2 | evidence | Context and evidence | ta | req |
| 3 | options | Options | ta | req |
| 4 | recommendation | Recommendation | ta | req |
| 5 | consequences | Consequences | ta | opt |

**campaign**

- Form members: `file campaign.yml`, `title "[Campaign] "`, `issueType "Campaign"`, `signature "Campaign slug"`, `mode human`, `kind null`, `labels []`.

| # | key | label | type | need | extra |
|---|---|---|---|---|---|
| 1 | slug | Campaign slug | in | req | pattern `^[a-z0-9][a-z0-9-]*$` |
| 2 | goal | Goal | ta | req | |
| 3 | ledger-link | Ledger | in | opt | |
| 4 | children | Waves | ta | opt | |
| 5 | resume | Resume card | ta | req | `value` = the five resume lines below joined with `\n`, plus a trailing `\n` |
| 6 | non-goals | Non-goals | ta | opt | nv |
| 7 | questions | Open questions | ta | opt | |

The resume lines are byte-equal to today's form:

```text
<!-- resume -->
**State:** not started
**Next step:**
**Hard rules:**
<!-- /resume -->
```

**wave**

- Form members: `file wave.yml`, `title "[Wave] "`, `issueType "Wave"`, `signature "Wave number"`, `mode human`, `kind null`, `labels []`.

| # | key | label | type | need | extra |
|---|---|---|---|---|---|
| 1 | wave | Wave number | in | req | pattern `^\d+$` |
| 2 | part-of | Part of | in | req | ref issue |
| 3 | ships-as | Ships as | dd | req | options `One integration-branch PR`, `One PR per packet` |
| 4 | merge-order | Merge order | ta | req | |
| 5 | children | Packets | ta | opt | |

## C3. Validator API (`factory/cimmeria/form-check.mjs`)

```js
export const FORM_REFUSALS = Object.freeze({ packet: 'PACKET_FORM_INCOMPLETE', research: 'RESEARCH_FORM_INCOMPLETE',
  docs: 'DOCS_FORM_INCOMPLETE', chore: 'CHORE_FORM_INCOMPLETE' });
export const HUMAN_REFUSAL = 'UNSUPPORTED_KIND';
export function loadMap()                                 // readFileSync(new URL('./issue-forms.json', import.meta.url)), JSON.parse, cached
export function fieldOptions(field, map)                  // -> string[] (options | map.options[optionsFrom] | Object.keys(map.systems))
export function identifyForm(parsed, issue, map)          // -> { form: <id>|'freeform', via: 'type'|'first-heading'|'any-heading'|'none' }
export function decisionRef(formId, parsed, map, repo)    // -> number | null
export function validateForm(formId, parsed, map, opts = {}) // pure; opts = { repo, decision: { ref, ok } }
export async function checkDecision({ gh, ref, map })     // -> { ref, ok }
export async function formGate({ issue, gh, repo = gh?.repo, map = loadMap() })
//   -> { ok: false, code, reason, missing } | { ok: true, form: { form, mode, kind, fields, gaps } }
```

**`identifyForm`:** the first rule that matches wins.

1. `issue?.type?.name` equals a form's `issueType` gives `via: 'type'`.
2. The first section's `norm` equals `normHeading(signature)` gives `via: 'first-heading'`.
3. Any section's `norm` equals a signature gives `via: 'any-heading'`. Forms are tried in map order.
4. Otherwise `{ form: 'freeform', via: 'none' }`.

**`validateForm`** returns `{ form, mode, ok, code, missing, gaps, fields }`, where each item is `{ key, label, why }`.

- **`freeform`:** `{ form: 'freeform', mode: 'soft', ok: true, code: null, missing: [], gaps: [{ key: 'template', label: null, why: 'absent' }], fields: {} }`.
- **`mode: 'human'`:** `ok: false`, `code: 'UNSUPPORTED_KIND'`, no field checks.
- **Every other form:** each field, in map order, gives at most one item. The first rule that applies decides it:

  1. The field's `norm` is in `parsed.duplicates`: `duplicate`.
  2. `need: 'empty'`: a value that is not `isEmpty(v)` is `questions-open`; otherwise the field passes.
  3. `need: 'cond'` (the decision field). `needsDecision` is true when the `client` value equals `Needs a client patch` (case-insensitive) or any `escalation` option is checked.
     - If `needsDecision` and `opts.decision?.ok !== true`: `needs-decision`.
     - Else, a value that is not empty and does not parse to exactly one ref with no invalid tokens: `invalid`.
     - Else the field passes.
  4. Absent (`sectionValue` returns `undefined`): `req` and `gap` give `absent`; `opt` passes.
  5. `isEmpty(v, { noneValid, emptyWords: map.emptyWords })`: `req` and `gap` give `empty`; `opt` passes.
  6. Then the value checks, each giving `invalid` unless it says otherwise:
     - key `description` with `v.replace(/\s/g, '').length < 20`;
     - a `pattern` that does not match `v.trim()`;
     - `ref: 'issue'` not parsing to exactly one ref with no invalid tokens;
     - `ref: 'issue-list'` that is neither `none` (case-insensitive) nor one or more refs with no invalid tokens;
     - a dropdown where any part (single: the whole trimmed value; `multiple`: split on `/,\s*/`) does not equal an option case-insensitively;
     - a matched option listed in `forbid`;
     - a matched option listed in `tooBig`, which gives `too-big` instead of `invalid`.

     Checkboxes are never invalid.
- **Where items go:**
  - `strict`: every item goes to `missing`. `ok = missing.length === 0`, and `code` is `FORM_REFUSALS[form]` when not ok, else `null`.
  - `soft`: every item goes to `gaps`. `ok: true`, `code: null`.
- **`fields`** holds valid values only:
  - a single dropdown: the canonical option string;
  - a `multiple` dropdown: an array of canonical options;
  - checkboxes: an array of the checked canonical option texts;
  - `ref: 'issue'` and `ref: 'decision'`: a number;
  - `ref: 'issue-list'`: an array, `[]` for `none`;
  - an input with a `pattern`: the trimmed string.

  Textareas and plain inputs are never in `fields`.

**`decisionRef`:** when `needsDecision` holds and the decision value parses to exactly one ref with no invalid tokens, return that number; otherwise return `null`.

**`checkDecision`:**

1. `const issue = await gh.req('GET', `/repos/{repo}/issues/${ref}`)`. `gh.req` fills `{repo}` itself.
2. `ok` is true only when all of these hold:
   - `!issue.pull_request`;
   - `issue.state === 'closed'`;
   - `issue.state_reason === 'completed'`;
   - `identifyForm(parseSections(issue.body), issue, map).form === 'decision'`.
3. Any throw gives `ok: false` (fail closed).

**`formGate`:**

1. Parse `issue.body`, then identify the form.
2. A human form returns `{ ok: false, code: 'UNSUPPORTED_KIND', reason: 'campaign, wave and decision issues are rolled up, not worked', missing: [] }`.
3. Otherwise `ref = decisionRef(...)`. When a ref is found, `decision = await checkDecision(...)`; otherwise no read is made.
4. Run `validateForm`. When it is not ok, return `{ ok: false, code, reason: `${form} form: ${n} missing (${missing.map(m => `${m.key}: ${m.why}`).join('; ')})`, missing }`.
5. When it is ok, return `{ ok: true, form: { form, mode, kind, fields, gaps } }`, where `kind` is `fields['work-kind'] ?? null` for the packet form and `map.forms[form].kind` for the rest, and `null` for a strict form that fails `headShowsKind` (the body does not start with the form's own fields down to the one that decides the kind). Freeform uses `kind: null`.

## C4. Form YAML conventions (`.github/ISSUE_TEMPLATE/*.yml`)

Two drift tests read these files line by line with regexes (no YAML library), so every form follows this exact shape. The values come from C2.

```yaml
name: "Packet"
description: "One line."
title: "[Packet] "
type: Packet
labels: ["kind:bug"]
body:
  - type: markdown
    attributes:
      value: |
        One paragraph, optional, anywhere in body. Markdown elements have no id.
  - type: input
    id: packet-id
    attributes:
      label: "Packet ID"
      description: "One line, no double quotes inside."
    validations:
      required: true
  - type: dropdown
    id: systems
    attributes:
      label: "Game systems impacted"
      description: "..."
      multiple: true
      options:
        - "Combat and abilities"
        - "Items and inventory"
      default: 0
    validations:
      required: true
  - type: checkboxes
    id: exit
    attributes:
      label: "Exit criteria"
      options:
        - label: "A guard test fails when the fix is reverted"
    validations:
      required: false
```

- `type:` (the issue type) appears only when C2 `issueType` is not null. `labels:` appears only when C2 `labels` is not empty, on one line, in flow style.
- Indentation is exact: elements at 2 spaces (`  - type:`), `id`/`attributes`/`validations` at 4, attribute keys at 6, list items at 8.
- Quoting:
  - every `label`, `description`, `title` and `name` value is in double quotes, with no double quote inside;
  - dropdown options are `- "<text>"`;
  - checkbox options are `- label: "<text>"`, with no per-option `required`.
- Every field element has `validations:` / `required: <true|false>`, matching C2 `required`.
- `multiple: true` and `default: N` appear only where C2 has them.
- A textarea default uses `value: |` (campaign `resume` only).
- `config.yml` is exactly one line: `blank_issues_enabled: false`.

## C5. Labels (D-IT8)

The owner authorised creating exactly these eight labels on the repository. `needs-info` already exists.

| Name | Color | Description |
|---|---|---|
| `kind:bug` | `d73a4a` | Factory kind: a defect to fix |
| `kind:systems` | `1d76db` | Factory kind: game-systems work |
| `kind:chore` | `c5def5` | Factory kind: docs, tooling or upkeep |
| `needs-spec` | `fbca04` | Factory: needs a spec before work starts |
| `needs-plan` | `fbca04` | Factory: needs a plan before work starts |
| `spec:ready` | `0e8a16` | Factory: spec written, waiting for approval |
| `spec:approved` | `0e8a16` | Factory: spec approved |
| `needs-lab-slot` | `d93f0b` | Lab step waits on the owner's lab approval |

## C6. Skeleton API (`factory/cimmeria/form-skeleton.mjs`)

```js
export function renderSkeleton(formId, map = loadMap()) // -> string; throws Error(`unknown form: ${formId}`)
// CLI: node factory/cimmeria/form-skeleton.mjs <form>  -> stdout skeleton, exit 0; unknown form -> stderr message, exit 2
```

For each field in order, `renderSkeleton` writes `### <label>\n\n<body>\n\n`. The body is:

- textarea or input: `value` when C2 has one, else empty;
- dropdown: `<!-- one of: a | b | c -->`, or `<!-- one or more, comma separated: a | b -->` when `multiple`;
- checkboxes: one `- [ ] <option>` line per option.
