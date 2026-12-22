# Factory issue templates: work packets

Ledger: [README.md](README.md). Design: [design.md](design.md). Wave 1 (IT-00..IT-06) merged in #2400. This file now also holds wave 2 (IT-07..IT-12), the factory-wiring packet W5-04 (D-FW61) and wave 3 (IT-13a..IT-17), written against `origin/main` 646b35c85. Waves 2 (#2412) and 3 (#2417) are merged. The current packets are in [work-packets-wave4.md](work-packets-wave4.md).

## Files

- This file: the contract pointer, the wave 2-3 dispatch rules, the common rules, W5-04 and wave 2.
- [work-packets-wave4.md](work-packets-wave4.md): wave 4 (IT-24, IT-18a..IT-20) and the close-out IT-21.
- [work-packets-wave3.md](work-packets-wave3.md): wave 3 (IT-13a..IT-17), merged in #2417 without IT-14a and IT-14b, which are dropped (D-IT24).
- [work-packets-wave1.md](work-packets-wave1.md): wave 1 (IT-00..IT-06), merged in #2400, kept for the record.

## Contract

The contract (C1-C6) is in [contract.md](contract.md). Every packet reads the items it names there before coding. A packet never changes a contract item it does not own.

## Waves 2 and 3

Written 2026-12-21 at the wave-1 boundary, against `origin/main` 646b35c85 (wave 1 merged in #2400). Rulings behind these packets: README § Decisions (D-IT19 decided, D-IT20 open, D-FW61 and D-FW49 relayed) and findings F11-F15.

### Dispatch rules (waves 2 and 3, and W5-04)

- **Base.** Cut every branch from `origin/main` (646b35c85 or later), never from local `main`, which is stale for `factory/`.
- **W5-04 ships alone, first.** It is a factory-wiring packet (D-FW61): its own worktree `fw-w5-04`, branch `factory-wiring/w5-04-resume-admin`, its own PR, cut from `origin/main`. It touches no file a wave-2 packet touches, so it can run in parallel with wave 2. Review: packet-reviewer plus a parallel `server-authority-enforcer` pass.
- **Wave 2 ship mode: one integration-branch PR.** Integration branch `factory-issue-templates/wave2`, worktree `fit-wave2`, from `origin/main`. Packet worktrees `fit-NN` on `factory-issue-templates/it-NN-<slug>`; `ops` merges each into the integration branch with `merge-noff.ps1`.
  - **Start order:** IT-07, IT-09 and IT-12 together from `origin/main`. IT-08, IT-10a and IT-11 from the integration tip once IT-07 and IT-09 are merged into it. IT-10b from the tip once IT-10a is merged.
  - **Merge order:** IT-07, IT-09, IT-12, IT-08, IT-11, IT-10a, IT-10b.
  - **Ship gate:** every packet loop `ship`; the wave loop `ship`; CI green; **D-IT20 answered** (it blocks only this merge, not dispatch). The PR body names the `policyVersion` bump from IT-12, says that every outstanding factory approval goes stale at merge, and says the needs-info notice posts live from the merge (`FACTORY_MODE=triage`). Doc-update-map rows: `docs/architecture/factory.md` (§ Rejection codes, IT-07).
- **Wave 3 ship mode: one integration-branch PR.** Integration branch `factory-issue-templates/wave3`, worktree `fit-wave3`, from `origin/main` after the wave-2 PR merges.
  - **Start order:** IT-13a and IT-15 together. IT-13b once IT-13a is merged into the tip. IT-23 once IT-15 is merged. IT-16 once IT-23 is merged. IT-17 once IT-16 is merged.
  - **Merge order:** IT-13a, IT-15, IT-23, IT-13b, IT-16, IT-17.
  - **IT-14a and IT-14b** wait on W5-04 (`admin.mjs`). If it merges in time, bring `origin/main` into the wave-3 branch, then IT-14a merges after IT-13a and IT-14b after IT-16 (IT-14b also needs IT-13b; both edit `trace.mjs`). Otherwise wave 3 ships without them and they ship later as their own integration PR from `origin/main`. **Dropped (D-IT24): do not dispatch.**
  - **Ship gate:** every packet loop `ship`; the wave loop `ship`; CI green. The PR body says the rollup lands as a dry run (`FACTORY_ROLLUP` unset; only the owner sets it) and that kind, `needs-spec` and `needs-lab-slot` changes act live under `FACTORY_TRIAGE_LABELS=1`. Doc-update-map rows: none in code packets (wave 4 owns the docs); the PR body says so.
- **Review pairing.** One packet-reviewer pass per packet. Add a parallel read-only `server-authority-enforcer` pass (notes `A<k>`, report `<packet>-authority-<N>.md`) for W5-04, IT-08, IT-10b, IT-13b, IT-14a, IT-14b and IT-17: each one decides who may act, or writes to GitHub. The wave reviewer holds the whole wave from the integration worktree.
- **Golden rule.** Trace goldens are regenerated with `node factory/cli.mjs trace --fixture <fixture> --out <golden>`, never hand-edited. Only IT-12 changes a golden. Any other packet that sees a golden diff returns `blocked`.
- **Donor rule.** Only IT-13b edits a donor file (`factory/commands/apply.mjs`, one line), and it records it with `node factory/upstream/sync.mjs record-local` (finding F13).
- **Return contract** for every agent: exactly one line, `<packet> <done|blocked|failed> <commit-sha|-> <report-path>`.
- **Wave 4** (IT-18..IT-20, docs) and the close-out IT-21 are in [work-packets-wave4.md](work-packets-wave4.md).

### Common rules (every packet below inlines these as rules 1-8)

1. PowerShell only. Prefix every call with the packet's `Set-Location`.
2. No `cargo` and no lane: these packets have no Rust.
3. Edit only the files the packet lists. If another file must change, return `blocked` and name it.
4. Soft cap 500 lines, hard cap 700. `factory/**` and `.github/**` are LF; `docs/**` is CRLF.
5. No `git stash`, no `git worktree prune`, no push. One local commit.
6. Tests use the repo `fixture/cimmeria` and invented logins. Never write `authorization` outside `factory/lib/github.mjs`, never call `req(`/`fetch(` with a literal URL, never spawn `gh`, `pwsh` or `claude` (the reference scan fails).
7. Never change a GitHub label, variable, secret or setting, and never call the live GitHub API.
8. Never edit a donor file (`factory/lib/**`, `factory/commands/*.mjs` other than `trace.mjs`) unless the packet says so.

## W5-04: only a repository admin can resume the factory (D-FW61)

- **Host:** windows. **Agent:** packet-coder. **Size:** about 25k tokens.
- **Worktree:** `fw-w5-04`, branch `factory-wiring/w5-04-resume-admin`, from `origin/main`. Ships as its own PR.
- **Depends:** none.
- **Files:**
  - `factory/cimmeria/admin.mjs` (new);
  - `factory/tests/cimmeria/admin.test.mjs` (new);
  - `factory/cimmeria/command.mjs`, `factory/cimmeria/command-run.mjs`;
  - `factory/tests/cimmeria/command.test.mjs`, `factory/tests/cimmeria/command-run.test.mjs`;
  - `docs/architecture/factory.md` (lines 80, 398, 400), `docs/analysis/factory-wiring/worknotes/r3-uat.md` (lines 20, 85, 100). Both CRLF.
- **Contract (owner ruling D-FW61, 2026-12-21):** any approver (admin, maintain or write) may still `/factory pause`. Only repository permission `admin` may `/factory resume`. A failed permission read is a refusal.
- **Steps:**
  1. `admin.mjs`, exactly this shape (IT-14a imports it later):

     ```js
     // Repository admin check (D-FW61, D-IT19). Only `admin` counts; a failed read is not admin.
     export const ADMIN_ROLES = Object.freeze(['admin']);
     export async function adminOk(actor, gh) {
       if (!actor) return false;
       try {
         const r = await gh.req('GET', `/repos/{repo}/collaborators/${encodeURIComponent(actor)}/permission`);
         return ADMIN_ROLES.includes(r?.role_name) || ADMIN_ROLES.includes(r?.permission);
       } catch { return false; }
     }
     ```

  2. `command.mjs`: add reply kind `'resume-refused'` with the text `Only a repository admin can resume the factory. FACTORY_PAUSED is unchanged.` In `noticeBody('pause', …)` change "until an approver comments" to "until a repository admin comments".
  3. `command-run.mjs`: right after the unknown-verb block (the `return { action: 'unknown', exit: 0 }` at about line 49) and before the value and dry-run lines, add:

     ```js
     if (cmd.verb === 'resume' && !(await adminOk(by, gh))) {
       say(`factory command: ${by} may pause but not resume`);
       await reply('resume-refused');
       return { action: 'refused-resume', exit: 0 };
     }
     ```

     Use the variable names the file already uses for the parsed command, the author and the client. The command client's route list already allows this GET.
  4. Docs (CRLF, keep the rest of each line):
     - `factory.md` line 80: "any approver can undo it with /factory resume (D-FW61 is open)" becomes "only a repository admin can undo it with /factory resume (D-FW61)".
     - line 398: "A writer can therefore start runs, pause the factory and resume it, including after the owner paused (D-FW61 is open)." becomes "A writer can therefore start runs and pause the factory; only a repository admin can resume it (D-FW61)."
     - line 400: "any approver can undo it with `/factory resume`" becomes "only a repository admin can undo it with `/factory resume`".
     - `r3-uat.md` line 20: "an approver's `/factory pause` and `/factory resume`" becomes "an approver's `/factory pause`, or an admin's `/factory resume`". Line 85: "any approver can undo it with `/factory resume` (D-FW61 is open)" becomes "only a repository admin can undo it with `/factory resume` (D-FW61)". Line 100: "Any approver can set it back" becomes "Only a repository admin can set it back".
- **Test (unit, `node:test`):**
  - `admin.test.mjs`, with a stub `gh` whose `req` returns per login: (1) `admin` gives true; (2) `maintain` (`role_name: 'maintain', permission: 'write'`) gives false; (3) `write` gives false; (4) a throwing `req` gives false; (5) an empty actor gives false and makes no call.
  - `command-run.test.mjs`: add a fake admin login `chief` next to `boss` (maintain) and `guest` (read). (6) In triage, `boss` comments `/factory resume`: action `refused-resume`, one reply comment containing `Only a repository admin`, no variables PATCH. (7) `chief` resumes: the PATCH sets `0`. (8) `boss` pauses: the PATCH sets `1`. (9) In shadow, `boss` resumes: action `refused-resume`, nothing written.
  - `command.test.mjs`: (10) `replyBody('resume-refused')` contains the text and the `command-reply` marker; the pause notice says "repository admin".
- **Revert proof:** deleting the new `if` block in `command-run.mjs` fails tests 6 and 9; changing `ADMIN_ROLES` to `['admin', 'maintain']` fails test 2. Say both in the report; leave the code as specified.
- **Commands (PowerShell, each prefixed `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fw-w5-04;`):**
  1. `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/admin.test.mjs factory/tests/cimmeria/command.test.mjs factory/tests/cimmeria/command-run.test.mjs`
  2. `npm run test:factory`
  3. `npx markdownlint-cli2 docs/architecture/factory.md docs/analysis/factory-wiring/worknotes/r3-uat.md`
  4. CRLF check, each file: `(([IO.File]::ReadAllText('<absolute path>')) -split "`r`n" | Where-Object { $_ -match "`n" }).Count` prints 0.
- **Commit:** `fix(factory): only an admin can resume the factory (D-FW61)`, then the attribution lines.
- **Rules:** 1-8 are § Common rules, inlined: (1) PowerShell only, with the `Set-Location` prefix; (2) no `cargo`, no lane; (3) edit only the listed files, else return `blocked` naming the file; (4) soft cap 500 lines, hard cap 700, `factory/**` and `.github/**` LF, `docs/**` CRLF; (5) no `git stash`, no `git worktree prune`, no push, one local commit; (6) tests use `fixture/cimmeria` and invented logins, and code never writes `authorization` outside `factory/lib/github.mjs`, never calls `req(`/`fetch(` with a literal URL and never spawns `gh`, `pwsh` or `claude`; (7) never change a GitHub label, variable, secret or setting, never call the live GitHub API; (8) never edit a donor file (`factory/lib/**`, `factory/commands/*.mjs` other than `trace.mjs`). Plus:
  9. Pause is unchanged: approvers still pause. Do not touch `approverOk` or `policy.json`.
  10. Do not edit the workflow; its author-association guard stays as it is.

## Wave 2: turn the gate on

### IT-07: the four form refusal codes

- **Host:** windows. **Agent:** packet-coder. **Size:** about 25k tokens.
- **Worktree:** `fit-07`, branch `factory-issue-templates/it-07-codes`, from `origin/main`.
- **Depends:** wave 1.
- **Files:** `factory/cimmeria/policy.mjs` (the `CODES` array only), `factory/tests/cimmeria/policy.test.mjs`, `factory/cimmeria/remedies.mjs`, `factory/tests/cimmeria/review5-remedies.test.mjs`, `factory/tests/cimmeria/rejections.test.mjs`, `docs/architecture/factory.md` (§ Rejection codes table, CRLF).
- **Contract (D-IT5, design § 2.5):** codes `PACKET_FORM_INCOMPLETE`, `RESEARCH_FORM_INCOMPLETE`, `DOCS_FORM_INCOMPLETE`, `CHORE_FORM_INCOMPLETE` (the values of `FORM_REFUSALS` in `form-check.mjs`). `INCOMPLETE_PACKET` keeps its meaning and text.
- **Steps:**
  1. `policy.mjs`: append the four codes, in that order, at the end of `CODES`. Change nothing else in the file.
  2. `policy.test.mjs`: the length assertion (about line 39) becomes 22.
  3. `remedies.mjs`: one frozen entry per code, after `UNSUPPORTED_KIND`:
     - `why`: `The <form> form is missing a required section, a value is invalid, open questions remain, or a needed decision is not linked`, with `<form>` = `packet`, `research`, `docs` or `chore`;
     - `toClear`: `Fill in each section the needs-info comment lists, then a person with an approver role re-applies the opt-in label.`
  4. `review5-remedies.test.mjs`: add the four `toClear` strings to `C36_TO_CLEAR`. Add a test: every value of `FORM_REFUSALS` (import from `../../cimmeria/form-check.mjs`) is in `CODES` and has a `REMEDIES` entry.
  5. `factory.md` § Rejection codes: four rows after the `INCOMPLETE_PACKET` row, `| \`PACKET_FORM_INCOMPLETE\` | <why> |`, each `why` exactly as in step 3.
  6. `rejections.test.mjs`: add the four codes to `ELSEWHERE` (their admission proofs land in IT-08's `admit-forms.test.mjs`); add a comment saying so.
- **Test:** the step-4 test (unit). Existing tests cover the rest.
- **Revert proof:** removing `CHORE_FORM_INCOMPLETE` from `CODES` fails the step-4 test and the 22 count; deleting its factory.md row fails the table test in `review5-remedies.test.mjs`.
- **Commands (PowerShell, each prefixed `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fit-07;`):**
  1. `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/policy.test.mjs factory/tests/cimmeria/review5-remedies.test.mjs factory/tests/cimmeria/rejections.test.mjs`
  2. `npm run test:factory`
  3. `npx markdownlint-cli2 docs/architecture/factory.md`, then `python tools/docs-gen/regen.py --check --skip-crate-graph`
  4. CRLF check on `factory.md` (as in W5-04) prints 0.
- **Commit:** `factory: four form refusal codes and remedies (IT-07)`, then the attribution lines.
- **Rules:** 1-8 are § Common rules, inlined: (1) PowerShell only, with the `Set-Location` prefix; (2) no `cargo`, no lane; (3) edit only the listed files, else return `blocked` naming the file; (4) soft cap 500 lines, hard cap 700, `factory/**` and `.github/**` LF, `docs/**` CRLF; (5) no `git stash`, no `git worktree prune`, no push, one local commit; (6) tests use `fixture/cimmeria` and invented logins, and code never writes `authorization` outside `factory/lib/github.mjs`, never calls `req(`/`fetch(` with a literal URL and never spawns `gh`, `pwsh` or `claude`; (7) never change a GitHub label, variable, secret or setting, never call the live GitHub API; (8) never edit a donor file (`factory/lib/**`, `factory/commands/*.mjs` other than `trace.mjs`). Plus:
  9. If any other test pins 18 codes, return `blocked` naming it; do not edit it.

### IT-09: the needs-info notice library

- **Host:** windows. **Agent:** packet-coder. **Size:** about 30k tokens.
- **Worktree:** `fit-09`, branch `factory-issue-templates/it-09-notice-lib`, from `origin/main`.
- **Depends:** wave 1.
- **Files (new):** `factory/cimmeria/notice.mjs`, `factory/tests/cimmeria/notice.test.mjs`.
- **Contract (design § 2.6):** pure functions, no I/O, no imports beyond `./form-check.mjs` if needed.

  ```js
  export const NOTICE_KIND = 'needs-info';
  export function noticeMarker({ form, inputHash })      // '<!-- cimmeria-factory:needs-info v=1 form=<form> input=<inputHash> -->'
  export function parseNoticeMarker(body)                // { form, inputHash } or null
  export const WHY_TEXT                                  // frozen map, below
  export function renderNotice({ form, inputHash, missing, optInLabel })   // string
  export function planNotice({ comments, botLogin, form, inputHash, missing, optInLabel })
    // -> { action: 'none' } | { action: 'create', body } | { action: 'update', id, body }
  ```

  `WHY_TEXT`:
  - `absent`: ``missing. Add a `### <label>` section.`` (`<label>` is the field label);
  - `empty`: `empty. Fill it in.`;
  - `invalid`: `not a valid value. Check the format the form asks for.`;
  - `questions-open`: `not empty. Answer them in the body, or file a Decision issue and link it.`;
  - `too-big`: `too big for one packet. Split the work into smaller packets.`;
  - `needs-decision`: ``needs a linked, closed Decision issue. Put its number under `Approving decision`.``;
  - `duplicate`: `appears more than once. Keep one section.`;
  - any other why: `needs attention (<why>).`

  `renderNotice` output, LF:

  ```text
  <marker>
  **Factory: needs info.** This <form> issue can't start until these sections are filled in:

  - **<label>**: <WHY_TEXT>
  …one bullet per missing item, in the order given…

  Edit the issue body, then ask an approver to re-apply `<optInLabel>`.
  ```

  `planNotice`: only comments whose `author === botLogin` and whose body parses as a marker count. None: `create`. The first one has the same `form` and `inputHash`: `none`. Otherwise: `update` with that comment's `id`. A null or empty `botLogin` returns `none` (fail closed).
- **Test (unit, `node:test`):**
  1. Each `WHY_TEXT` key renders its exact sentence (pin every string).
  2. An unknown why renders `needs attention (weird).`
  3. `parseNoticeMarker(renderNotice(x))` round-trips form and input.
  4. `renderNotice` never contains a body string: feed a `missing` item whose label is `Steps`, with an unrelated body string `SECRET-BODY-TEXT` elsewhere in the input object, and assert it is absent.
  5. `planNotice`: no comments gives `create`; a bot marker with the same input gives `none`; a different input gives `update` with that id; the same marker written by a non-bot login is ignored (gives `create`); two bot markers give `update` of the first; a null `botLogin` gives `none`.
- **Revert proof:** dropping the `author === botLogin` filter fails case 5 (non-bot ignored); comparing only `form` fails case 5 (different input).
- **Commands (PowerShell, each prefixed `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fit-09;`):**
  1. `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/notice.test.mjs`
  2. `npm run test:factory`
- **Commit:** `factory: needs-info notice text, marker and upsert plan (IT-09)`, then the attribution lines.
- **Rules:** 1-8 are § Common rules, inlined: (1) PowerShell only, with the `Set-Location` prefix; (2) no `cargo`, no lane; (3) edit only the listed files, else return `blocked` naming the file; (4) soft cap 500 lines, hard cap 700, `factory/**` and `.github/**` LF, `docs/**` CRLF; (5) no `git stash`, no `git worktree prune`, no push, one local commit; (6) tests use `fixture/cimmeria` and invented logins, and code never writes `authorization` outside `factory/lib/github.mjs`, never calls `req(`/`fetch(` with a literal URL and never spawns `gh`, `pwsh` or `claude`; (7) never change a GitHub label, variable, secret or setting, never call the live GitHub API; (8) never edit a donor file (`factory/lib/**`, `factory/commands/*.mjs` other than `trace.mjs`). Plus:
  9. The notice text is plain English with no packet or decision IDs.

### IT-12: needs-info and needs-lab-slot in policy.json

- **Host:** windows. **Agent:** packet-coder. **Size:** about 25k tokens.
- **Worktree:** `fit-12`, branch `factory-issue-templates/it-12-policy-labels`, from `origin/main`.
- **Depends:** wave 1.
- **Files:** `factory/cimmeria/policy.json`, `factory/tests/cimmeria/label-hold.test.mjs`, `factory/tests/cimmeria/policy.test.mjs`, and the three goldens that carry the policy version: `factory/tests/fixtures/cimmeria/traces/shadow-opted-in.trace.json`, `factory/tests/fixtures/cimmeria/traces/triage-opted-in.trace.json`, `factory/tests/fixtures/cimmeria/r15/shadow-opted-in.expected.json`.
- **Contract (D-IT7, design § 6.2):** in `policy.json`, append `"^needs-info$"` and `"^needs-lab-slot$"` to `triage.labels` (line 9), and `"needs-info"` and `"needs-lab-slot"` to `vocabulary.addable` (line 14). Nothing else. Not to `owned`.
- **Steps:**
  1. Edit `policy.json` as above.
  2. Tests in `policy.test.mjs`: `gateEffects` keeps `{op:'addLabels', issue:N, labels:['needs-info']}` and `['needs-lab-slot']` for a triage subject, and still refuses `['ready-for-agent']`.
  3. Tests in `label-hold.test.mjs`: with `FACTORY_TRIAGE_LABELS: ''` in the env argument both labels are held; with `'1'` both pass.
  4. Run `git grep -n 9e4d753c1c549117 -- factory/`. Regenerate each trace golden it lists with `node factory/cli.mjs trace --fixture <fixture> --out <golden>` (the fixture is the same name without `.trace`). Regenerate `r15/shadow-opted-in.expected.json` the way `r15-outcomes.test.mjs` builds it (read that test; if it has no regen path, return `blocked`). If the old version appears in a file that is not a golden, return `blocked` naming it.
- **Revert proof:** removing `^needs-lab-slot$` from `triage.labels` fails step 2; the goldens then fail too, which proves they track the version.
- **Commands (PowerShell, each prefixed `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fit-12;`):**
  1. `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/policy.test.mjs factory/tests/cimmeria/label-hold.test.mjs factory/tests/cimmeria/trace.test.mjs factory/tests/cimmeria/r15-outcomes.test.mjs`
  2. `npm run test:factory`
- **Commit:** `factory: needs-info and needs-lab-slot are proposable triage labels (IT-12)`. The body says: "Bumps policyVersion; every outstanding factory approval goes stale when this merges (D-IT7, D-IT20)." Then the attribution lines.
- **Rules:** 1-8 are § Common rules, inlined: (1) PowerShell only, with the `Set-Location` prefix; (2) no `cargo`, no lane; (3) edit only the listed files, else return `blocked` naming the file; (4) soft cap 500 lines, hard cap 700, `factory/**` and `.github/**` LF, `docs/**` CRLF; (5) no `git stash`, no `git worktree prune`, no push, one local commit; (6) tests use `fixture/cimmeria` and invented logins, and code never writes `authorization` outside `factory/lib/github.mjs`, never calls `req(`/`fetch(` with a literal URL and never spawns `gh`, `pwsh` or `claude`; (7) never change a GitHub label, variable, secret or setting, never call the live GitHub API; (8) never edit a donor file (`factory/lib/**`, `factory/commands/*.mjs` other than `trace.mjs`). Plus:
  9. Never hand-edit a golden. Regenerate it with the trace command.
  10. Labels apply live once merged (`FACTORY_TRIAGE_LABELS=1`, D-FW49). Do not add a label to `owned` or touch `holdLabels`.

### IT-08: the admission hook

- **Host:** windows. **Agent:** packet-coder. **Size:** about 35k tokens.
- **Worktree:** `fit-08`, branch `factory-issue-templates/it-08-admission-hook`, from the `factory-issue-templates/wave2` tip once IT-07 and IT-09 are merged.
- **Depends:** IT-07.
- **Files:** `factory/cimmeria/policy.mjs` (`admit()` and one helper), `factory/cimmeria/entry.mjs` (`routeGate`), `factory/tests/cimmeria/admit-forms.test.mjs` (new).
- **Contract (design § 2.5):**
  - Import `formGate` from `./form-check.mjs`. Straight after the `INCOMPLETE_PACKET` length check in `admit()`, add:

    ```js
    const fc = await formGate({ issue, gh });
    if (!fc.ok) return no(fc.code, fc.reason, { missing: fc.missing });
    ```

  - Add a helper `formSubject(form)` that returns only `{ form, mode, kind, systems, lab, host, partOf, gaps }`: `systems` = `form.fields.systems ?? []`, `lab` = `form.fields.lab ?? 'none'`, `host` = `form.fields.host ?? null`, `partOf` = `form.fields['part-of'] ?? null`, `gaps` = `form.gaps.map(({ key, why }) => ({ key, why }))`. These are map option strings and issue numbers only; never copy a free-text field.
  - In the final `return ok({ type: 'issue', … })`, add `...(fc.form.form !== 'freeform' ? { form: formSubject(fc.form) } : {})` to the subject.
  - `entry.mjs` `routeGate`: add `...(admitted.form ? { form: admitted.form } : {})` next to the `recover` spread. Freeform issues get no `form` key, so every existing trace golden stays byte-identical.
- **Test (unit, `admit-forms.test.mjs`)**, modelled on the admission cases in `policy.test.mjs` (a fake `gh` from `fake-github.mjs` with an opted-in issue and an approver):
  1. A packet-form body (build it with `renderSkeleton('packet')` from `form-skeleton.mjs`, then fill every field but `Evidence and sources`) is refused `PACKET_FORM_INCOMPLETE`, and `rejection.missing[0].key === 'evidence'`.
  2. One case each for research, docs and chore bodies with one empty required field: the matching code.
  3. A campaign-form body is refused `UNSUPPORTED_KIND`.
  4. A fully filled packet is admitted and `subject.form` deep-equals the expected `{ form:'packet', mode:'strict', kind, systems, lab, host, partOf, gaps: [] }`.
  5. A freeform body is admitted with no `form` key.
  6. A soft bug body with an empty `Evidence` is admitted, and `subject.form.gaps` lists it.
  7. `routeGate(policy, subject)` carries `form` onto the wake subject.
  8. `JSON.stringify(subject.form)` contains none of the body's free-text values (use a marker string in `Description`).
- **Revert proof:** removing the two `formGate` lines admits case 1's packet; removing the `routeGate` spread fails case 7.
- **Commands (PowerShell, each prefixed `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fit-08;`):**
  1. `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/admit-forms.test.mjs factory/tests/cimmeria/policy.test.mjs factory/tests/cimmeria/entry.test.mjs factory/tests/cimmeria/rejections.test.mjs`
  2. `npm run test:factory` (every trace golden must still pass unchanged).
- **Commit:** `factory: refuse incomplete issue forms at admission (IT-08)`, then the attribution lines.
- **Rules:** 1-8 are § Common rules, inlined: (1) PowerShell only, with the `Set-Location` prefix; (2) no `cargo`, no lane; (3) edit only the listed files, else return `blocked` naming the file; (4) soft cap 500 lines, hard cap 700, `factory/**` and `.github/**` LF, `docs/**` CRLF; (5) no `git stash`, no `git worktree prune`, no push, one local commit; (6) tests use `fixture/cimmeria` and invented logins, and code never writes `authorization` outside `factory/lib/github.mjs`, never calls `req(`/`fetch(` with a literal URL and never spawns `gh`, `pwsh` or `claude`; (7) never change a GitHub label, variable, secret or setting, never call the live GitHub API; (8) never edit a donor file (`factory/lib/**`, `factory/commands/*.mjs` other than `trace.mjs`). Plus:
  9. A trace golden diff means a fixture body was read as a form: return `blocked`, do not regenerate.
  10. Do not reorder the existing checks in `admit()`; the form check goes exactly after the length check.

### IT-11: status preview for the four codes

- **Host:** windows. **Agent:** packet-coder. **Size:** about 30k tokens.
- **Worktree:** `fit-11`, branch `factory-issue-templates/it-11-preview`, from the wave-2 tip once IT-07 and IT-09 are merged.
- **Depends:** IT-07, IT-09.
- **Files:** `factory/cimmeria/status-steering.mjs` (`REFUSAL_NOTICE_CODES`), `factory/cimmeria/status-preview.mjs`, `factory/tests/cimmeria/status-preview.test.mjs`, `factory/tests/cimmeria/status-steering.test.mjs`.
- **Contract:** `REFUSAL_NOTICE_CODES` gains the four `FORM_REFUSALS` values. In `previewFromAdmission({ rejected, count, event })`, when `rejected` is one of them, the preview also renders the needs-info comment the notice job would post: parse `event.issue.body` with `parseSections`, `identifyForm`, then the synchronous `validateForm(formId, parsed, loadMap())` (no decision read, so a decision gap shows as `needs-decision`), then `renderNotice({ form, inputHash: 'preview', missing, optInLabel })`. Head it with the line `Needs-info comment (computed from the event payload; the notice job re-reads the live issue):`. Any error in this part prints one line and never throws.
- **Test (unit):**
  1. For each of the four codes, with an event whose body is a packet, research, docs or chore form with one empty field, the preview contains the heading line and the field's `WHY_TEXT` sentence.
  2. `REFUSAL_NOTICE_CODES` includes all four.
  3. A code outside the list still prints the "stays silent" line.
  4. An event with no body prints the error line and does not throw.
- **Revert proof:** removing the four codes from `REFUSAL_NOTICE_CODES` fails cases 1 and 2.
- **Commands (PowerShell, each prefixed `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fit-11;`):**
  1. `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/status-preview.test.mjs factory/tests/cimmeria/status-steering.test.mjs`
  2. `npm run test:factory`
- **Commit:** `factory: admission preview shows the needs-info comment (IT-11)`, then the attribution lines.
- **Rules:** 1-8 are § Common rules, inlined: (1) PowerShell only, with the `Set-Location` prefix; (2) no `cargo`, no lane; (3) edit only the listed files, else return `blocked` naming the file; (4) soft cap 500 lines, hard cap 700, `factory/**` and `.github/**` LF, `docs/**` CRLF; (5) no `git stash`, no `git worktree prune`, no push, one local commit; (6) tests use `fixture/cimmeria` and invented logins, and code never writes `authorization` outside `factory/lib/github.mjs`, never calls `req(`/`fetch(` with a literal URL and never spawns `gh`, `pwsh` or `claude`; (7) never change a GitHub label, variable, secret or setting, never call the live GitHub API; (8) never edit a donor file (`factory/lib/**`, `factory/commands/*.mjs` other than `trace.mjs`). Plus:
  9. The preview holds no token and makes no GitHub call.

### IT-10a: the notice runner

- **Host:** windows. **Agent:** packet-coder. **Size:** about 35k tokens.
- **Worktree:** `fit-10a`, branch `factory-issue-templates/it-10a-notice-run`, from the wave-2 tip once IT-07 and IT-09 are merged.
- **Depends:** IT-09.
- **Files (new):** `factory/cimmeria/notice-run.mjs`, `factory/tests/cimmeria/notice-run.test.mjs`.
- **Contract (design § 2.6):**

  ```js
  export async function runNotice({ env, gh, map = loadMap(), say = console.log })
    // -> { action: 'skip-mode'|'skip-paused'|'bad-issue'|'skip-closed'|'skip-valid'|'none'|'created'|'updated', exit }
  ```

  In order:
  1. `env.FACTORY_MODE !== 'triage'`: `skip-mode`, exit 0.
  2. `env.FACTORY_PAUSED_SNAPSHOT !== '0'`: `skip-paused`, exit 0.
  3. `env.ISSUE_NUMBER` must match `^[1-9][0-9]{0,9}$`, else `bad-issue`, exit 1.
  4. `GET /repos/{repo}/issues/<n>`. Closed, or a pull request: `skip-closed`.
  5. `formGate({ issue, gh, map })`. `ok`, or a code not among the `FORM_REFUSALS` values: `skip-valid`.
  6. `inputHash` from `./approval.mjs` (use the same arguments admission uses; read `policy.mjs` to copy them). Comments: `gh.paged('/repos/{repo}/issues/<n>/comments')`, mapped to `{ id, author: c.user?.login, body }`.
  7. `planNotice({ comments, botLogin: env.FACTORY_BOT_LOGIN, form, inputHash, missing, optInLabel: loadPolicy().optInLabel })` (use the policy key that names the opt-in label). `create`: `POST /repos/{repo}/issues/<n>/comments`. `update`: `PATCH /repos/{repo}/issues/comments/<id>`. `none`: nothing.
  - Wrap `gh` in an allowlist: only the GET issue, the paged GET comments, the decision GET `formGate` makes (`GET /repos/{repo}/issues/<n>`), the POST comment and the PATCH comment pass; anything else throws `notice: route refused`.
  - CLI: guarded by `if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)`, it builds `client({ token: process.env.GH_TOKEN })` from `../lib/github.mjs`, calls `runNotice({ env: process.env, gh })` and exits with `exit`.
- **Test (unit, a stub `gh` object recording calls):**
  1. Shadow mode: `skip-mode`, no calls.
  2. Paused snapshot `1`: `skip-paused`, no calls.
  3. `ISSUE_NUMBER` `0`, `12a` and empty: `bad-issue`.
  4. A closed issue: `skip-closed`, no write.
  5. A valid packet: `skip-valid`, no write.
  6. An incomplete packet with no comments: one POST whose body starts with the marker and names the missing field.
  7. The same, with a bot marker comment of the same input: `none`, no write.
  8. A bot marker comment with an old input: one PATCH to that comment id.
  9. A non-bot marker comment: ignored, one POST.
  10. The allowlist refuses `DELETE /repos/{repo}/issues/comments/1`.
- **Revert proof:** removing step 2 fails case 2; removing the allowlist fails case 10.
- **Commands (PowerShell, each prefixed `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fit-10a;`):**
  1. `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/notice-run.test.mjs`
  2. `npm run test:factory`
- **Commit:** `factory: needs-info notice runner (IT-10a)`, then the attribution lines.
- **Rules:** 1-8 are § Common rules, inlined: (1) PowerShell only, with the `Set-Location` prefix; (2) no `cargo`, no lane; (3) edit only the listed files, else return `blocked` naming the file; (4) soft cap 500 lines, hard cap 700, `factory/**` and `.github/**` LF, `docs/**` CRLF; (5) no `git stash`, no `git worktree prune`, no push, one local commit; (6) tests use `fixture/cimmeria` and invented logins, and code never writes `authorization` outside `factory/lib/github.mjs`, never calls `req(`/`fetch(` with a literal URL and never spawns `gh`, `pwsh` or `claude`; (7) never change a GitHub label, variable, secret or setting, never call the live GitHub API; (8) never edit a donor file (`factory/lib/**`, `factory/commands/*.mjs` other than `trace.mjs`). Plus:
  9. The runner posts only the needs-info comment: no label, no close, no other write.
  10. Never quote issue body text in a log line or comment.

### IT-10b: the notice workflow and dispatcher job

- **Host:** windows. **Agent:** packet-coder. **Size:** about 35k tokens.
- **Worktree:** `fit-10b`, branch `factory-issue-templates/it-10b-notice-workflow`, from the wave-2 tip once IT-10a is merged.
- **Depends:** IT-10a.
- **Files:** `.github/workflows/factory-notice.yml` (new), `.github/workflows/cimmeria-factory.yml` (new `notice` job and the header comment), `factory/tests/cimmeria/wiring-dispatcher.test.mjs`, `factory/tests/cimmeria/wiring-notice.test.mjs` (new).
- **Contract (design § 2.6 as corrected; the guard evaluator has no `fromJSON`):**
  - `factory-notice.yml`: copy the shape of `factory-claim.yml` exactly (same pinned action SHAs, `permissions: {}` at top, job `permissions: contents: read`, environment `factory-app`, `timeout-minutes: 5`, checkout with `persist-credentials: false`, setup-node from `.nvmrc`, App token step with `app-id: ${{ vars.FACTORY_APP_ID }}`, the private key and `permission-issues: write`). `on: workflow_call` with input `issue` (type number, required) and secret `FACTORY_APP_PRIVATE_KEY` (required: true). The run step is `node factory/cimmeria/notice-run.mjs` with env `GH_TOKEN` (the token output), `FACTORY_MODE: ${{ vars.FACTORY_MODE }}`, `FACTORY_PAUSED_SNAPSHOT: ${{ vars.FACTORY_PAUSED }}`, `ISSUE_NUMBER: ${{ inputs.issue }}`, and the `FACTORY_BOT_LOGIN` line copied byte for byte from `factory-claim.yml`. No model secret.
  - Dispatcher job, after `admission`:

    ```yaml
    notice:
      if: vars.FACTORY_MODE == 'triage' && format('{0}', vars.FACTORY_PAUSED) == '0' && (needs.admission.outputs.rejected == 'PACKET_FORM_INCOMPLETE' || needs.admission.outputs.rejected == 'RESEARCH_FORM_INCOMPLETE' || needs.admission.outputs.rejected == 'DOCS_FORM_INCOMPLETE' || needs.admission.outputs.rejected == 'CHORE_FORM_INCOMPLETE')
      needs: admission
      uses: ./.github/workflows/factory-notice.yml
      permissions:
        contents: read
      with:
        issue: ${{ github.event.issue.number }}
      secrets:
        FACTORY_APP_PRIVATE_KEY: ${{ secrets.FACTORY_APP_PRIVATE_KEY }}
      concurrency:
        group: factory-notice-issue-${{ github.event.issue.number }}
        cancel-in-progress: false
    ```

  - Header comment of `cimmeria-factory.yml`: "five reusable workflows", add notice to the list, and "The App key is passed by name to admission, claim, notice and effects only".
- **Test (static, `workflow-guards.mjs` evaluator):**
  - `wiring-dispatcher.test.mjs`: add `notice` to `CONTRACT` with the `if:` text above; give `gate()` a `rejected` option that sets `needs.admission.outputs.rejected`; add `factory-notice.yml` to the App-key `filesWith` list (line 259); add notice to the "passes the App key to" test (line 262) and the per-issue concurrency test (line 201); add `factory-notice.yml` to the required-secret list (line 281); rename the affected test titles to match.
  - New gate cases: (1) runs for triage, unpaused, each of the four codes; (2) skipped in shadow; (3) skipped when paused; (4) skipped for `INCOMPLETE_PACKET`, `UNSUPPORTED_KIND` and an empty `rejected`.
  - `wiring-notice.test.mjs`: (5) `on:` is `workflow_call` only; (6) the token step asks only `permission-issues: write`; (7) no `CLAUDE_CODE_OAUTH_TOKEN` and no `secrets: inherit`; (8) the run step runs `factory/cimmeria/notice-run.mjs` and sets the five env names.
- **Revert proof:** adding `|| needs.admission.outputs.rejected == 'INCOMPLETE_PACKET'` to the `if:` fails the CONTRACT text test and case 4.
- **Commands (PowerShell, each prefixed `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fit-10b;`):**
  1. `python -c "import sys,yaml; yaml.safe_load(open(sys.argv[1], encoding='utf-8'))" .github/workflows/factory-notice.yml`, then the same for `cimmeria-factory.yml`
  2. `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/wiring-dispatcher.test.mjs factory/tests/cimmeria/wiring-notice.test.mjs factory/tests/cimmeria/token-permissions.test.mjs factory/tests/cimmeria/workflow-guards.test.mjs factory/tests/cimmeria/wiring-scripts.test.mjs`
  3. `npm run test:factory`
- **Commit:** `factory: comment-only needs-info notice job (IT-10b)`, then the attribution lines.
- **Rules:** 1-8 are § Common rules, inlined: (1) PowerShell only, with the `Set-Location` prefix; (2) no `cargo`, no lane; (3) edit only the listed files, else return `blocked` naming the file; (4) soft cap 500 lines, hard cap 700, `factory/**` and `.github/**` LF, `docs/**` CRLF; (5) no `git stash`, no `git worktree prune`, no push, one local commit; (6) tests use `fixture/cimmeria` and invented logins, and code never writes `authorization` outside `factory/lib/github.mjs`, never calls `req(`/`fetch(` with a literal URL and never spawns `gh`, `pwsh` or `claude`; (7) never change a GitHub label, variable, secret or setting, never call the live GitHub API; (8) never edit a donor file (`factory/lib/**`, `factory/commands/*.mjs` other than `trace.mjs`). Plus:
  9. No `fromJSON`, no `workflow_run`, no `pull_request_target`, no `secrets: inherit`.
  10. `.github/workflows/*.yml` are LF. Copy the pinned SHAs from `factory-claim.yml`; never use a tag alone.
  11. Never write the bot login yourself; copy the existing `FACTORY_BOT_LOGIN` line.
