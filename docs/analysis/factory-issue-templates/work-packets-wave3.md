# Factory issue templates: wave 3 work packets

Ledger: [README.md](README.md). Design: [design.md](design.md). The wave-3 dispatch rules, start and merge order, ship gate and review pairing are in [work-packets.md § Dispatch rules](work-packets.md#dispatch-rules-waves-2-and-3-and-w5-04). Every packet below inlines the common rules it needs.

## Wave 3: routing, lab gate and rollup

> **IT-14a and IT-14b are dropped and never merged (D-IT24, 2026-12-22).** Do not dispatch them. The paragraph and the two sections below are kept for the record. Ledger: [README.md](README.md).

IT-14a and IT-14b are BlockedDependency: `factory/cimmeria/admin.mjs` (W5-04) is not on `origin/main` (checked at ff6518800). Wave 3 may ship without them. If it does, they ship later as their own integration PR, both cut from `origin/main` once wave 3 and W5-04 have merged, whatever base their sections name.

### IT-13a: form facts in the triage prompt

- **Host:** windows. **Agent:** packet-coder. **Size:** about 30k tokens.
- **Worktree:** `fit-13a`, branch `factory-issue-templates/it-13a-form-facts`, from `origin/main` after the wave-2 PR merges.
- **Depends:** wave 2.
- **Files:** `factory/cimmeria/form-check.mjs` (new export `formFacts`), `factory/cimmeria/triage-context.mjs`, `factory/tests/cimmeria/form-facts.test.mjs` (new), `factory/tests/cimmeria/triage-context.test.mjs`.
- **Contract (design § 2.7, § 3):**
  - `formFacts(context, map = loadMap())` returns a one-line string or `null`. It parses `context.body`, runs `identifyForm(parsed, {}, map)`; `freeform` or a human form returns `null`. Otherwise it runs `validateForm` and returns:
    `Form facts (deterministic): form=<id>; kind=<kind>; systems=<a, b|->; advisors=<list|->; lab=<lab|none>; host=<host|->; gaps=<key:why, …|none>`.
    - `kind`: the packet's `work-kind` value, else the form's `kind`.
    - `advisors`: each selected system's `advisor` from `map.systems`, de-duplicated, in system order, plus `server-authority-enforcer` when any selected system has `authority: true`.
    - `gaps`: soft forms list `validateForm` gaps; strict forms print `none` (admission already refused any gap).
    - Values come from map options only. No body text.
  - `approvedComments`: after the comment filter, when `formFacts(context)` is non-null and `policy.botLogin` is set, append `{ id: null, author: policy.botLogin, body: <facts> }` to `kept` in the returned context only. The returned `kept` and `total` counts stay the counts of real comments.
- **Test (unit):**
  1. A bug body with empty Evidence and Steps: the exact facts line with `gaps=evidence:empty, …` (pin it).
  2. A packet body selecting a system with `authority`: `advisors` ends with `server-authority-enforcer`.
  3. A freeform body: `null`; `approvedComments` appends nothing.
  4. The facts line never contains a marker string placed in `Description`.
  5. `approvedComments` with a bug body: the last context comment is the facts comment by the bot login; `kept` and `total` are unchanged from the body-less case.
  6. A null `policy.botLogin`: nothing appended.
- **Revert proof:** removing the append fails case 5; dropping the authority rule fails case 2.
- **Commands (PowerShell, each prefixed `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fit-13a;`):**
  1. `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/form-facts.test.mjs factory/tests/cimmeria/triage-context.test.mjs factory/tests/cimmeria/form-check.test.mjs`
  2. `npm run test:factory` (a `prompt-golden` diff means the facts line reached a golden prompt; return `blocked`).
- **Commit:** `factory: deterministic form facts in the triage prompt (IT-13a)`, then the attribution lines.
- **Rules:** 1-8 are § Common rules, inlined: (1) PowerShell only, with the `Set-Location` prefix; (2) no `cargo`, no lane; (3) edit only the listed files, else return `blocked` naming the file; (4) soft cap 500 lines, hard cap 700, `factory/**` and `.github/**` LF, `docs/**` CRLF; (5) no `git stash`, no `git worktree prune`, no push, one local commit; (6) tests use `fixture/cimmeria` and invented logins, and code never writes `authorization` outside `factory/lib/github.mjs`, never calls `req(`/`fetch(` with a literal URL and never spawns `gh`, `pwsh` or `claude`; (7) never change a GitHub label, variable, secret or setting, never call the live GitHub API; (8) never edit a donor file (`factory/lib/**`, `factory/commands/*.mjs` other than `trace.mjs`). Plus:
  9. Do not edit `factory/lib/prompts.mjs` or `factory/commands/run.mjs`.

### IT-13b: the form overlay on the triage result

- **Host:** windows. **Agent:** packet-coder. **Size:** about 35k tokens.
- **Worktree:** `fit-13b`, branch `factory-issue-templates/it-13b-overlay`, from the wave-3 tip once IT-13a is merged.
- **Depends:** IT-13a.
- **Files:** `factory/cimmeria/form-overlay.mjs` (new), `factory/tests/cimmeria/form-overlay.test.mjs` (new), `factory/cimmeria/trace.mjs` (one call), `factory/commands/apply.mjs` (one call, **donor**), `factory/upstream/manifest.json` (through `record-local` only), a new trace fixture and golden `factory/tests/fixtures/cimmeria/traces/triage-bug-form.json` and `triage-bug-form.trace.json`, `factory/tests/cimmeria/trace.test.mjs`.
- **Contract (design § 2.7 as corrected, D-IT17; finding F13):**

  ```js
  export function overlayResult(agent, result, subject, log = console.log)
  ```

  - Returns `result` unchanged unless `agent === 'triage'` and `subject?.form` is set. Never mutates its input; returns a new object.
  - `needs_spec`: `true` when `subject.form.gaps` has any entry whose `key !== 'template'`.
  - On `mode === 'strict'` with a form `kind` that differs from `result.kind`: set `kind` to the form's kind and `log(\`factory form: kind ${result.kind} -> ${form.kind}\`)`.
  - Touches only `kind` and `needs_spec`.
  - Call sites, straight after `acceptResult`:
    - `trace.mjs` (about line 121): `result = overlayResult(wake.agent, acceptResult(wake.agent, ev.result, 'trace'), subject);` (use the subject variable already in scope there).
    - `apply.mjs` (about line 301): `const result = overlayResult(agent, acceptResult(agent, readJson(resultPath), 'apply'), w.subject);` plus the import.
  - Then record the donor edit: `node factory/upstream/sync.mjs record-local --dest factory/commands/apply.mjs --id L15 --why "Cimmeria form overlay: a strict form's kind and form gaps override the triage result (D-IT17)"`. If `L15` is taken, use the next free id and say so.
- **Test (unit + trace golden):**
  1. A bug subject with gaps and a result `needs_spec: false`: `true`.
  2. A strict packet subject with kind `chore` and a result `kind: 'systems'`: `chore`, and the log line is emitted.
  3. Gaps only `template` (freeform): unchanged.
  4. A non-triage agent: the same object back.
  5. The input object is not mutated (deep-equal a copy).
  6. A new trace fixture `triage-bug-form.json`, copied from `triage-opted-in.json` with a bug-form body (`### What happened` first) and a fake result `needs_spec: false`: generate its golden with `node factory/cli.mjs trace --fixture … --out …`; the golden's `addLabels` effect includes `needs-spec`. Add the pair to `trace.test.mjs` the way the existing pairs are listed.
- **Revert proof:** removing the `trace.mjs` call makes the new golden drop `needs-spec`, so case 6 fails; removing the `record-local` entry fails `upstream.test.mjs`.
- **Commands (PowerShell, each prefixed `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fit-13b;`):**
  1. `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/form-overlay.test.mjs factory/tests/cimmeria/trace.test.mjs factory/tests/upstream.test.mjs`
  2. `npm run test:factory`
- **Commit:** `factory: issue-form overlay on the triage result (IT-13b)`, then the attribution lines.
- **Rules:** 1-8 are § Common rules, inlined: (1) PowerShell only, with the `Set-Location` prefix; (2) no `cargo`, no lane; (3) edit only the listed files, else return `blocked` naming the file; (4) soft cap 500 lines, hard cap 700, `factory/**` and `.github/**` LF, `docs/**` CRLF; (5) no `git stash`, no `git worktree prune`, no push, one local commit; (6) tests use `fixture/cimmeria` and invented logins, and code never writes `authorization` outside `factory/lib/github.mjs`, never calls `req(`/`fetch(` with a literal URL and never spawns `gh`, `pwsh` or `claude`; (7) never change a GitHub label, variable, secret or setting, never call the live GitHub API; (8) the one donor edit allowed is the `apply.mjs` import and call below, recorded with `record-local`; no other donor file. Plus:
  9. Existing goldens must not change. A diff in one means a fixture body read as a form: return `blocked`.
  10. Never hand-edit `manifest.json`; only `record-local` writes it.

### IT-14a: the lab gate module

**Dropped (D-IT24). Do not dispatch.**

- **Host:** windows. **Agent:** packet-coder. **Size:** about 35k tokens.
- **Worktree:** `fit-14a`, branch `factory-issue-templates/it-14a-lab-gate`, from `origin/main` after the wave-2 PR merges.
- **Depends:** wave 2, W5-04 (`admin.mjs`).
- **Files (new):** `factory/cimmeria/lab-gate.mjs`, `factory/tests/cimmeria/lab-gate.test.mjs`.
- **Contract (design § 5; D-IT12; D-IT19 decided: repository permission `admin` only):**

  ```js
  export const LAB_LINE = /^lab-approval: (none|lab-verify|lab-UAT|revoked)( until (\d{4}-\d{2}-\d{2}))?$/;
  export function covers(standing, wanted)          // lab-UAT covers lab-verify; none and revoked cover nothing
  export function latestApproval(comments, today)   // pure; comments [{ id, author, admin, body, html_url }] in order
    // -> { level, ref } of the latest matching line by an admin; an expired until gives level 'none'
  export async function findCampaign({ gh, issue, form, map })   // -> campaign issue number or null
  export async function labGate({ gh, issue, form, map, today }) // -> { labState: 'allowed'|'needs-lab-slot', labRef: url|null }
  ```

  - Lines are matched per line of each comment body (split on `\r?\n`). The latest matching line by an admin, across comments in order, wins. `revoked` and `none` give no cover.
  - `findCampaign`: read `GET /repos/{repo}/issues/<n>/parent`; on 404 or error use `form.partOf`. If the parent's form (identify it from its body and type) is `wave`, step once more to its parent the same way. A `campaign` form is the answer. Depth cap 2, with a visited set. Anything else gives `null`.
  - `labGate`: `form.lab === 'none'` gives `allowed`, `labRef: null` with no call. No campaign gives `needs-lab-slot`. Otherwise page the campaign's comments, call `adminOk(author, gh)` from `./admin.mjs` once per distinct author, then `latestApproval`. `covers(level, form.lab)` gives `allowed` with the comment URL; else `needs-lab-slot`. Any throw gives `needs-lab-slot`.
- **Test (unit, a stub `gh` keyed by route):**
  1. `covers`: lab-UAT covers lab-verify and lab-UAT; lab-verify does not cover lab-UAT; none and revoked cover nothing.
  2. `latestApproval`: the latest admin line wins; a non-admin line is ignored; `until` before `today` gives `none`; a line with trailing text is ignored; a match on the second line of a comment counts.
  3. `labGate`, packet -> wave -> campaign via the native parent: an admin `lab-approval: lab-UAT` allows `lab-verify`.
  4. Native parent 404, `partOf` points at the wave: the same result.
  5. A maintain-permission author's line: `needs-lab-slot`.
  6. `revoked` after an approval: `needs-lab-slot`.
  7. A comment read that throws: `needs-lab-slot`.
  8. `lab: 'none'`: `allowed` and no call made.
  9. A cycle (wave's parent is the packet): stops, `needs-lab-slot`.
- **Revert proof:** replacing `adminOk` with `() => true` fails case 5; ignoring `until` fails case 2.
- **Commands (PowerShell, each prefixed `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fit-14a;`):**
  1. `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/lab-gate.test.mjs`
  2. `npm run test:factory`
- **Commit:** `factory: standing lab approval gate (IT-14a)`, then the attribution lines.
- **Rules:** 1-8 are § Common rules, inlined: (1) PowerShell only, with the `Set-Location` prefix; (2) no `cargo`, no lane; (3) edit only the listed files, else return `blocked` naming the file; (4) soft cap 500 lines, hard cap 700, `factory/**` and `.github/**` LF, `docs/**` CRLF; (5) no `git stash`, no `git worktree prune`, no push, one local commit; (6) tests use `fixture/cimmeria` and invented logins, and code never writes `authorization` outside `factory/lib/github.mjs`, never calls `req(`/`fetch(` with a literal URL and never spawns `gh`, `pwsh` or `claude`; (7) never change a GitHub label, variable, secret or setting, never call the live GitHub API; (8) never edit a donor file (`factory/lib/**`, `factory/commands/*.mjs` other than `trace.mjs`). Plus:
  9. Read-only: no POST, PATCH or DELETE anywhere in the module.
  10. If `factory/cimmeria/admin.mjs` is not on your base, return `blocked` (W5-04 has not merged).

### IT-14b: lab state at admission and the needs-lab-slot label

**Dropped (D-IT24). Do not dispatch.**

- **Host:** windows. **Agent:** packet-coder. **Size:** about 35k tokens.
- **Worktree:** `fit-14b`, branch `factory-issue-templates/it-14b-lab-wiring`, from the wave-3 tip once IT-14a and IT-13b are merged.
- **Depends:** IT-14a, IT-13b.
- **Files:** `factory/cimmeria/policy.mjs` (`formSubject` call site in `admit()`), `factory/cimmeria/lab-gate.mjs` (add `labEffects`), `factory/cimmeria/pipeline.mjs` (`publishEffects`, one line), `factory/cimmeria/trace.mjs` (one line), `factory/tests/cimmeria/lab-wiring.test.mjs` (new).
- **Contract (design § 5, finding F11):**
  - `admit()`: when the subject gets a `form` and `form.lab !== 'none'`, `const lab = await labGate({ gh, issue, form, map: loadMap(), today: new Date().toISOString().slice(0, 10) })` and set `form.labState` and `form.labRef` from it.
  - `labEffects(agent, effects, subject)` in `lab-gate.mjs`: when `agent === 'triage'` and `subject?.form?.labState === 'needs-lab-slot'`, add `needs-lab-slot` to the first `addLabels` op for `subject.number` (if it is not already there) and return a new array; otherwise return `effects` unchanged. It never adds an op of its own.
  - `publishEffects`: first line `effects = labEffects(agent, effects, subject);`. `trace.mjs`: wrap the `planEffects(...)` result (about line 131) the same way, so the trace's gate record and the publish agree.
  - The triage prompt's form facts keep showing the level only (finding F12). Do not edit `form-check.mjs` or `triage-context.mjs`.
- **Test (unit):**
  1. `admit()` with a packet whose `lab` is `lab-verify` and a stub parent chain with an admin approval: `subject.form.labState === 'allowed'`.
  2. The same without approval: `needs-lab-slot`.
  3. `lab: 'none'`: no `labState` read, no extra GitHub call.
  4. `labEffects` adds the label once, is idempotent on a second call, and ignores non-triage agents and other states.
  5. `publishEffects` with a `needs-lab-slot` subject and a fake executor: the executed `addLabels` op carries `needs-lab-slot` (env `FACTORY_TRIAGE_LABELS: '1'`).
  6. Every existing trace golden is unchanged (run `trace.test.mjs`).
- **Revert proof:** removing the `publishEffects` line fails case 5; removing the `admit()` call fails cases 1 and 2.
- **Commands (PowerShell, each prefixed `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fit-14b;`):**
  1. `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/lab-wiring.test.mjs factory/tests/cimmeria/lab-gate.test.mjs factory/tests/cimmeria/pipeline.test.mjs factory/tests/cimmeria/trace.test.mjs factory/tests/cimmeria/admit-forms.test.mjs`
  2. `npm run test:factory`
- **Commit:** `factory: lab state at admission proposes needs-lab-slot (IT-14b)`, then the attribution lines.
- **Rules:** 1-8 are § Common rules, inlined: (1) PowerShell only, with the `Set-Location` prefix; (2) no `cargo`, no lane; (3) edit only the listed files, else return `blocked` naming the file; (4) soft cap 500 lines, hard cap 700, `factory/**` and `.github/**` LF, `docs/**` CRLF; (5) no `git stash`, no `git worktree prune`, no push, one local commit; (6) tests use `fixture/cimmeria` and invented logins, and code never writes `authorization` outside `factory/lib/github.mjs`, never calls `req(`/`fetch(` with a literal URL and never spawns `gh`, `pwsh` or `claude`; (7) never change a GitHub label, variable, secret or setting, never call the live GitHub API; (8) never edit a donor file (`factory/lib/**`, `factory/commands/*.mjs` other than `trace.mjs`). Plus:
  9. The factory never uses the lab; it only labels. Do not add a lab call.
  10. Any golden diff: return `blocked`.

### IT-15: rollup logic

- **Host:** windows. **Agent:** packet-coder. **Size:** about 40k tokens.
- **Worktree:** `fit-15`, branch `factory-issue-templates/it-15-rollup-logic`, from `origin/main` after the wave-2 PR merges.
- **Depends:** wave 2.
- **Files (new):** `factory/cimmeria/rollup.mjs`, `factory/tests/cimmeria/rollup.test.mjs`.
- **Contract (design § 4.2, § 4.3; D-IT9, D-IT10, D-IT11):** pure functions, no I/O.

  ```js
  export const ROLLUP_MARKER = ({ parent, closedBy }) => `<!-- cimmeria-factory:rollup v=1 parent=${parent}${closedBy ? ' closed-by=factory' : ''} -->`;
  export function parseRollupMarker(body)             // { parent, closedBy: boolean } or null
  export function childState(issue)                   // 'open' | 'done' (closed, state_reason completed) | 'blocking'
  export function tickBody(body, states, section)     // states: Map<number, state>; section 'Waves' or 'Packets'
  export function assertBoxOnlyDiff(before, after)    // throws unless only [ ]/[x] characters differ
  export function verdictOf(comments, children)       // comments [{ author, approver, body, created_at, html_url }]; children [{ number, reopened_at }]; -> { verdict, ref, url } | { verdict: 'pending' }
  export function lastReopenedAt(events)              // GitHub issue events -> ISO time of the latest 'reopened' | null (never reopened) | undefined (unknown)
  export function parentState({ kind, children, verdict })   // { complete, blocking: [n], done, total }
  export function progressText({ kind, state, verdict })      // one line, plus a Blocked: line per blocking child
  export function closingText({ kind, state, verdict })       // the closing line of design § 4.2 step 7
  ```

  - `tickBody`: only task-list lines (`- [ ]` or `- [x]`) under the `### <section>` heading, up to the next `### `, whose **first** reference (`#N` or an issue URL ending `/issues/N`) is a child. `done` ticks; `open` and `blocking` untick. Every line keeps its own line ending.
  - `verdictOf`: the latest line `^wave-review: (ship|fix|decision)\b` by a comment with `approver: true`, outside fenced code and HTML comments. A `ship` line with anything but a report path after it gives `pending`. `ref` is the report path or null; `url` is the winning comment's `html_url` or null.
  - `ship` is voided unless every child's `reopened_at` is `null` or a time before the comment. `undefined`, an unreadable value and the same second all void it (fail closed).
  - `lastReopenedAt`: input that is not an array, or a `reopened` event with an unreadable `created_at`, gives `undefined`. No `reopened` event gives `null`.
  - `closingText`: wave, `Closed by the factory: all 5 packets are done and the wave review returned ship (<verdict.url>).`, without the brackets when `url` is null; campaign, `Closed by the factory: all 3 waves are done.`
  - `parentState`: a wave is complete when it has at least one child, every child is `done`, and the verdict is `ship`. A campaign is complete when it has at least one child and every child is `done`. Zero children is never complete.
  - `progressText`, wave example: `3 of 5 packets done (#11, #12, #14); review verdict: pending.`; blocking line: `Blocked: #14 was closed as not planned. A maintainer resolves it by removing it from the sub-issues, reopening it and closing it as completed, or closing this wave by hand.`
- **Test (unit):**
  1. `tickBody` ticks a done child and unticks a reopened one, leaves lines outside the section, a line with no ref, and prose mentioning `#11` untouched; CRLF input stays CRLF.
  2. `assertBoxOnlyDiff` passes a tick and throws on any other character change, and on a line added or removed.
  3. `childState` for completed, not_planned, duplicate, null reason and open.
  4. `verdictOf`: the latest approver line wins; a non-approver line is ignored; a reopen after `ship` voids it, and so does a child with `reopened_at: undefined`; `null` does not; `wave-review: shipping` does not match; `url` is the winning comment's.
  5. `parentState`: no `ship` stays open; a `blocking` child blocks and is listed; zero children never completes; a campaign completes with all waves done.
  6. `progressText` pins both example lines.
  7. Marker round trip, with and without `closed-by`.
  8. `lastReopenedAt`: none, several out of order, not an array, an unreadable time. `closingText` pins both lines, and the wave line without a `url`.
- **Revert proof:** removing the section bound in `tickBody` fails case 1; letting `blocking` count as done fails case 5.
- **Commands (PowerShell, each prefixed `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fit-15;`):**
  1. `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/rollup.test.mjs`
  2. `npm run test:factory`
- **Commit:** `factory: parent rollup logic (IT-15)`, then the attribution lines.
- **Rules:** 1-8 are § Common rules, inlined: (1) PowerShell only, with the `Set-Location` prefix; (2) no `cargo`, no lane; (3) edit only the listed files, else return `blocked` naming the file; (4) soft cap 500 lines, hard cap 700, `factory/**` and `.github/**` LF, `docs/**` CRLF; (5) no `git stash`, no `git worktree prune`, no push, one local commit; (6) tests use `fixture/cimmeria` and invented logins, and code never writes `authorization` outside `factory/lib/github.mjs`, never calls `req(`/`fetch(` with a literal URL and never spawns `gh`, `pwsh` or `claude`; (7) never change a GitHub label, variable, secret or setting, never call the live GitHub API; (8) never edit a donor file (`factory/lib/**`, `factory/commands/*.mjs` other than `trace.mjs`). Plus:
  9. No I/O and no imports beyond `node:` built-ins and `./sections.mjs`.
  10. If the module passes 450 lines, return `blocked` with a proposed split rather than going over.

### IT-23: one linear heading reader

- **Host:** windows. **Agent:** packet-coder. **Size:** about 15k tokens.
- **Worktree:** `fit-23`, branch `factory-issue-templates/it-23-heading-reader`, from the wave-3 tip once IT-15 is merged.
- **Depends:** IT-15. Merges before IT-16.
- **Files:** `factory/cimmeria/sections.mjs`, `factory/tests/cimmeria/sections.test.mjs`, `factory/cimmeria/rollup.mjs` (delete the local copy, import the shared one).
- **Why (IT-15 review O1):** the `HEADING` regex in `sections.mjs` backtracks cubically on a user-controlled line. `###` + 2000 spaces + U+2028 takes 3.7-3.9 s, and a full-size body does not finish. Admission runs it on opted-in bodies, and the rollup will run it on children and parents.
- **Contract:** `sections.mjs` exports `headingText(line)`; `parseSections` and `rollup.mjs` both use it, so the two cannot disagree on what a heading is. What counts as a heading does not change: the function agrees with the old regex on every string of up to 7 characters after `###` over space, tab, `#`, a letter, NBSP, U+2028, CR and BOM.
- **Steps:**
  1. `sections.mjs`: delete the `HEADING` constant. Add this export after `normHeading`. It is the function IT-15 put in `rollup.mjs`, plus `export`:

     ```js
     /** The text of a `### ` heading line without its closing hashes, or null. Linear on any input. */
     export function headingText(line) {
       if (!/^###[ \t]/.test(line) || /[\n\r\u2028\u2029]/.test(line)) return null;
       const blank = (index) => line[index] === ' ' || line[index] === '\t';
       let start = 4;
       while (blank(start)) start += 1;
       if (start === line.length) return line.length > 4 ? '' : null;
       let end = line.length;
       while (blank(end - 1)) end -= 1;
       let bare = end;
       while (line[bare - 1] === '#') bare -= 1;
       if (bare < end && bare > start && blank(bare - 1)) {
         end = bare;
         while (blank(end - 1)) end -= 1;
       }
       return line.slice(start, end);
     }
     ```

  2. In `parseSections`: `const heading = headingText(line);`, `if (heading !== null) {`, `current = { heading, lines: [] };`. An empty string is a heading, so test for `null`, not truthiness.
  3. `rollup.mjs`: delete its local `headingText` and import it with `normHeading` from `./sections.mjs`. Change nothing else there.
- **Test (unit, in `sections.test.mjs`):**
  1. `parseSections('###' + ' '.repeat(2000) + '\u2028')` gives no section, and the call takes under 1000 ms by `performance.now()`. Keep 2000: the old regex then fails the assert after about 4 s; with a longer line it would hang the test run instead.
  2. `headingText` table: `'### '` null; `'###  '` `''`; `'### ##'` `'##'`; `'### a ## '` `'a'`; `'### a#'` `'a#'`; `'### a # #'` `'a #'`; `'### a\u2028b'` null; `'###a'`, `'#### a'` and `' ### a'` null.
  3. The existing `sections.test.mjs` and `rollup.test.mjs` cases pass unedited.
- **Revert proof:** putting the regex back in `parseSections` fails case 1.
- **Commands (PowerShell, each prefixed `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fit-23;`):**
  1. `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/sections.test.mjs factory/tests/cimmeria/rollup.test.mjs factory/tests/cimmeria/form-check.test.mjs`
  2. `npm run test:factory`
- **Commit:** `factory: linear heading reader shared by the parser and the rollup (IT-23)`, then the attribution lines.
- **Rules:** 1-8 are § Common rules, inlined: (1) PowerShell only, with the `Set-Location` prefix; (2) no `cargo`, no lane; (3) edit only the listed files, else return `blocked` naming the file; (4) soft cap 500 lines, hard cap 700, `factory/**` and `.github/**` LF, `docs/**` CRLF; (5) no `git stash`, no `git worktree prune`, no push, one local commit; (6) tests use `fixture/cimmeria` and invented logins, and code never writes `authorization` outside `factory/lib/github.mjs`, never calls `req(`/`fetch(` with a literal URL and never spawns `gh`, `pwsh` or `claude`; (7) never change a GitHub label, variable, secret or setting, never call the live GitHub API; (8) never edit a donor file (`factory/lib/**`, `factory/commands/*.mjs` other than `trace.mjs`). Plus:
  9. Any golden diff: return `blocked`.
  10. Do not touch the other regexes in either file.

### IT-16: rollup runner

- **Host:** windows. **Agent:** packet-coder. **Size:** about 40k tokens.
- **Worktree:** `fit-16`, branch `factory-issue-templates/it-16-rollup-run`, from the wave-3 tip once IT-15 and IT-23 are merged.
- **Depends:** IT-15, IT-23.
- **Files (new):** `factory/cimmeria/rollup-run.mjs`, `factory/tests/cimmeria/rollup-run.test.mjs`.
- **Contract (design § 4.1, § 4.2, § 4.4; D-IT14):**

  ```js
  export async function runRollup({ env, event, gh, map = loadMap(), say = console.log })
    // -> { action, writes: [..], exit }
  ```

  - Gates: `FACTORY_MODE` not `shadow`, `triage` or `pilot`, or `FACTORY_PAUSED_SNAPSHOT !== '0'`: action `off`, nothing read. `env.FACTORY_ROLLUP !== '1'`: compute everything, write nothing, `say` each planned write prefixed `dry run:`.
  - Subject per design § 4.2 step 1: `issues` closed or reopened gives the child; `issue_comment` gives the wave the comment is on; `workflow_dispatch` gives `env.ROLLUP_ISSUE` (validated `^[1-9][0-9]{0,9}$`) as the parent.
  - Parent: `GET /repos/{repo}/issues/<n>/parent`, falling back to the child's `Part of` field (parse with `parseSections` and the map). The native link wins; a mismatch is reported with `say`. Stop unless the parent's form is `campaign` or `wave`.
  - Children: `gh.paged('/repos/{repo}/issues/<P>/sub_issues')`; any error means fail closed: no write, `say` the error, exit 0. More than 100 children: report, no close.
  - Verdict comments (waves): page the wave's comments and map each to `{ author: user.login, approver, body, created_at, html_url }`. `approver` is `await approverOk(login, loadPolicy(), gh)` from `./policy.mjs`, called once per distinct author of a comment that contains `wave-review:`; every other comment gets `false`.
  - Reopen times (waves; design § 4.3): the REST issue object has no `reopened_at`, so read it from the events.
    1. `verdictOf(comments, [])` gives the verdict before any void. Not `ship`: use it, and read no events.
    2. `ship`: for **every** child, `gh.paged('/repos/{repo}/issues/<n>/events')`, then `reopened_at: lastReopenedAt(events)`, then `verdictOf(comments, children)`. That second result is the verdict used everywhere below.
    3. Any events read that throws means fail closed, like a failed `sub_issues` read: no write at all, `say` the error, exit 0.
    4. A child whose `repository_url` does not end in `/repos/<gh.repo>` (ignore case) belongs to another repo, where the same number is a different issue. Do not read its events; leave `reopened_at` undefined, which voids `ship`, and `say` it.
    5. Never default `reopened_at` to `null` yourself. Only `lastReopenedAt` may say "never reopened".
  - Writes, each only when it changes something: the body tick (re-read the body just before, `tickBody`, `assertBoxOnlyDiff`, then PATCH the issue `body`); the progress comment (find the bot marker comment for this parent, then POST or PATCH); the close (PATCH `state: closed, state_reason: completed`, after the comment gets `closingText` and `closed-by=factory`; the link in that text is `verdict.url`, the `html_url` of the winning verdict comment, never built by hand); the reopen of a parent the factory closed (PATCH `state: open` plus a comment, and the progress comment loses `closed-by=factory`), or only a comment for one a human closed. A reopened wave cascades once to its campaign (depth cap 2, visited set).
  - Wrap `gh` in an allowlist of exactly these routes; anything else throws (copy the shape of `guardGh` in `notice-run.mjs`):
    - `req` GET: `/issues/<n>`, `/issues/<n>/parent`, `/collaborators/<login>/permission`;
    - `paged` GET: `/issues/<n>/sub_issues`, `/issues/<n>/comments`, `/issues/<n>/events`;
    - `req` POST: `/issues/<n>/comments`;
    - `req` PATCH: `/issues/comments/<id>`, `/issues/<n>`.

    All are under `/repos/{repo}`.
  - CLI guarded by `pathToFileURL`, reading `GITHUB_EVENT_PATH` for the event and `client({ token: process.env.GH_TOKEN })`.
- **Test (unit, a stub `gh` keyed by route; no `fake-github.mjs`, which has no sub-issue routes):**
  1. A failed sub-issue read writes nothing and exits 0.
  2. A replay after a full sync writes nothing.
  3. The last packet closes completed with an approver's `ship`: the box ticks, the comment updates, the wave closes with `closed-by=factory`.
  4. The same without `FACTORY_ROLLUP=1`: no write, each planned write logged `dry run:`.
  5. A child reopens under a wave the factory closed: the wave reopens and its campaign gets the cascade.
  6. A wave a human closed only gets a comment.
  7. A `not_planned` child: no close; the comment names it.
  8. Native parent missing: `Part of` is used; both present and different: native wins and the mismatch is logged.
  9. Paused snapshot `1`: action `off`, no reads.
  10. The allowlist refuses `DELETE`.
  11. All children done, an approver's `ship`, and one child with a `reopened` event after the comment (closed again since): no close, and the comment says `review verdict: pending`. With the event before the comment, the wave closes.
  12. The same wave where one child's events read throws: no write, exit 0, the error logged.
  13. The closing comment contains the `html_url` of the verdict comment that won, with two approver verdicts present.
  14. A verdict of `fix`: no `/events` route is read. A child from another repo: its events are not read and the wave does not close.
- **Revert proof:** skipping the fail-closed branch fails case 1; ignoring `FACTORY_ROLLUP` fails case 4; passing `reopened_at: null` without reading events fails case 11; swallowing the events error fails case 12.
- **Commands (PowerShell, each prefixed `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fit-16;`):**
  1. `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/rollup-run.test.mjs factory/tests/cimmeria/rollup.test.mjs`
  2. `npm run test:factory`
- **Commit:** `factory: parent rollup runner, dry run unless FACTORY_ROLLUP=1 (IT-16)`, then the attribution lines.
- **Rules:** 1-8 are § Common rules, inlined: (1) PowerShell only, with the `Set-Location` prefix; (2) no `cargo`, no lane; (3) edit only the listed files, else return `blocked` naming the file; (4) soft cap 500 lines, hard cap 700, `factory/**` and `.github/**` LF, `docs/**` CRLF; (5) no `git stash`, no `git worktree prune`, no push, one local commit; (6) tests use `fixture/cimmeria` and invented logins, and code never writes `authorization` outside `factory/lib/github.mjs`, never calls `req(`/`fetch(` with a literal URL and never spawns `gh`, `pwsh` or `claude`; (7) never change a GitHub label, variable, secret or setting, never call the live GitHub API; (8) never edit a donor file (`factory/lib/**`, `factory/commands/*.mjs` other than `trace.mjs`). Plus:
  9. Never set `FACTORY_ROLLUP` anywhere; only the owner sets it.
  10. The sub-issue and parent REST routes are documented but have not run live here. Do not try them; the first live dry run checks them (README UAT row U2).

### IT-17: rollup workflow

- **Host:** windows. **Agent:** packet-coder. **Size:** about 30k tokens.
- **Worktree:** `fit-17`, branch `factory-issue-templates/it-17-rollup-workflow`, from the wave-3 tip once IT-16 is merged.
- **Depends:** IT-16.
- **Files:** `.github/workflows/factory-rollup.yml` (new), `factory/tests/cimmeria/wiring-rollup.test.mjs` (new), `factory/tests/cimmeria/wiring-dispatcher.test.mjs` (the App-key `filesWith` list only). **Fix pass only (ruling 1):** also `factory/cimmeria/rollup-run.mjs` and `factory/tests/cimmeria/rollup-run.test.mjs`.
- **Contract (design § 4.1):** copy the shape of `factory-command.yml` (pinned SHAs, `permissions: {}`, job `permissions: contents: read`, environment `factory-app`, `timeout-minutes: 10`, checkout with `persist-credentials: false` and `sparse-checkout: factory`, setup-node, App token with `permission-issues: write` only; no variables token).
  - `on:` `issues: types: [closed, reopened]`, `issue_comment: types: [created]`, and `workflow_dispatch` with input `issue` (string, required).
  - Job `rollup`, concurrency `group: factory-rollup`, `cancel-in-progress: false`, `queue: max`, `if:`:

    ```yaml
    if: |
      (vars.FACTORY_MODE == 'shadow' || vars.FACTORY_MODE == 'triage' || vars.FACTORY_MODE == 'pilot')
      && (github.event_name != 'issue_comment' || (
        github.event.issue.pull_request == null
        && contains(github.event.comment.body, 'wave-review:')
        && github.event.comment.user.type != 'Bot' && !contains(github.event.comment.body, '<!-- cimmeria-factory:')
        && (github.event.comment.author_association == 'OWNER' || github.event.comment.author_association == 'MEMBER' || github.event.comment.author_association == 'COLLABORATOR')))
    ```

  - Run step `node factory/cimmeria/rollup-run.mjs`, env `GH_TOKEN`, `FACTORY_MODE: ${{ vars.FACTORY_MODE }}`, `FACTORY_PAUSED_SNAPSHOT: ${{ vars.FACTORY_PAUSED }}`, `FACTORY_ROLLUP: ${{ vars.FACTORY_ROLLUP }}`, `ROLLUP_ISSUE: ${{ inputs.issue }}`, and the `FACTORY_BOT_LOGIN` line copied from `factory-claim.yml`.
- **Test (static, `workflow-guards.mjs` evaluator):** (1) an approver's `wave-review: ship` comment runs; (2) a Bot user, a marker comment, a `NONE` association, a PR comment and a comment without `wave-review:` are each skipped; (3) a closed event runs with no actor filter; (4) mode `off` skips every event; (5) the only token permission is `permission-issues: write`; (6) no model secret, no `secrets: inherit`, no `workflow_run` or `pull_request_target`; (7) the env reads `FACTORY_MODE`, `FACTORY_PAUSED_SNAPSHOT` and `FACTORY_ROLLUP` from `vars`; (8) concurrency is the single global group with `queue: max`; (9) the `on:` triggers and their types; (10) the checkout is limited to `factory`. In `wiring-dispatcher.test.mjs` add `factory-rollup.yml` to the App-key `filesWith` list (alphabetical order) and the test title.
- **Revert proof:** dropping the author-association clause fails case 2 (`NONE`).
- **Fix pass (ruling 1, 2026-12-21; the full text is in the ruling note):** in the workflow, `queue: max` and `sparse-checkout: factory`. In `rollup-run.mjs`: the off gate also honours `policy.paused`; no first progress comment on a parent with no sub-issues; the progress comment must start with the marker; one plan line per parent; the CLI also writes each line to the step summary. Each has a test that fails when it is reverted. Who may close a child (D-IT21) is the owner's decision and is not built here.
- **Commands (PowerShell, each prefixed `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fit-17;`):**
  1. `python -c "import sys,yaml; yaml.safe_load(open(sys.argv[1], encoding='utf-8'))" .github/workflows/factory-rollup.yml`
  2. `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/wiring-rollup.test.mjs factory/tests/cimmeria/wiring-dispatcher.test.mjs factory/tests/cimmeria/token-permissions.test.mjs factory/tests/cimmeria/workflow-guards.test.mjs factory/tests/cimmeria/wiring-scripts.test.mjs`
  3. `npm run test:factory`
- **Commit:** `factory: parent rollup workflow (IT-17)`, then the attribution lines.
- **Rules:** 1-8 are § Common rules, inlined: (1) PowerShell only, with the `Set-Location` prefix; (2) no `cargo`, no lane; (3) edit only the listed files, else return `blocked` naming the file; (4) soft cap 500 lines, hard cap 700, `factory/**` and `.github/**` LF, `docs/**` CRLF; (5) no `git stash`, no `git worktree prune`, no push, one local commit; (6) tests use `fixture/cimmeria` and invented logins, and code never writes `authorization` outside `factory/lib/github.mjs`, never calls `req(`/`fetch(` with a literal URL and never spawns `gh`, `pwsh` or `claude`; (7) never change a GitHub label, variable, secret or setting, never call the live GitHub API; (8) never edit a donor file (`factory/lib/**`, `factory/commands/*.mjs` other than `trace.mjs`). Plus:
  9. No `fromJSON`, no `secrets: inherit`, no model secret. `.github/**` is LF; copy pinned SHAs, never a bare tag.
  10. Never set `FACTORY_ROLLUP`; never write the bot login yourself.
