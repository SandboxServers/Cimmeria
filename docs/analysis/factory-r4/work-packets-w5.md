# factory-r4: wave 5, acceptance criteria that count

> **Type:** Reference · **Audience:** The orchestrator, packet-coders and reviewers · **Updated:** 2026-12-21
> **Companions:** [ledger](README.md), [wave 6](work-packets-w6.md), [wave 7](work-packets-w7.md), [wave 8](work-packets-w8.md), [live wave](work-packets-w3.md#r4-20-live-probes), [contract of the first three waves](work-packets.md#contract)

Today a build can be called ready while the reviewer says a criterion is not met: `decide()` never reads the review's `contract` table. Wave 5 numbers the criteria, asks the reviewer about each one, and makes the answer count. Nothing is switched on.

## Dispatch rules for waves 5 to 8

- **Each wave ships as one pull request** from an integration branch: `factory-r4/w5`, `w6`, `w7`, `w8`, made by `ops` with `mk-worktree.ps1`. The next wave starts when that pull request has merged. This plan's own branch, `factory-r4/golive`, ships first, so every packet worktree holds these files.
- `ops` merges finished packets into the integration branch with `merge-noff.ps1`, in the merge order each wave gives. The wave review (one `packet-reviewer`) runs there.
- **A packet that depends on a sibling in its own wave:** `ops` makes its worktree from `origin/main`, then merges the integration branch into it before the coder starts. Its review range starts at the integration branch.
- **What a coder reads:** its own section, the files it lists under `Read`, and nothing else first. Packets from R4-33 on also say which part of the [stage contract](work-packets-w6.md#stage-contract) to read.
- **A coder that runs short of context** commits what passes, says in the commit body what is left, and returns. A fresh coder continues, at most three sessions a packet. Change a large test file with targeted edits. Never read `code-chain.test.mjs` whole.
- **Where a coder reports:** the body of its commit. It writes no report file.
- **Reviews:** one `packet-reviewer` for each packet. A packet marked `Security review: yes` also gets a read-only pass by `network-security-auth` before it is merged.
- After a merge from issue-template or triage work, run `npm run test:factory` again on the integration branch.

**Wave 5 order:** R4-24 and R4-26 in parallel. Then R4-25 (needs 24). Then R4-27, R4-28 and R4-29 in parallel (all need 25; 27 and 29 also need 26). Merge order: 24, 26, 25, 27, 28, 29. R4-27 and R4-29 may both touch the samples in `code-chain.test.mjs`: keep both sides.

---

## R4-24: number the acceptance criteria

- **Host:** windows · **Agent:** packet-coder · **Size:** S · **Security review:** no
- **Worktree, branch, base:** `r4-24`, `factory-r4/r4-24-criteria`, from `origin/main`
- **Files:** `factory/cimmeria/code/criteria.mjs` (new), `factory/tests/cimmeria/code-criteria.test.mjs` (new)
- **Read:** `factory/cimmeria/sections.mjs` (`parseSections`, `sectionValue`, `isEmpty`)

**Why:** the criteria are one block of free text, so nobody can say which one a reviewer skipped.

**Contract:** a pure module. The label is `Acceptance criteria` in every work form.

`authorCriteria(body)` returns `[{ id: 'AC1', text, origin: 'author' }, ...]` from the section `Acceptance criteria`:

- Each top-level list item (`-`, `*`, `+`, `1.`, `1)`, with or without `[ ]` or `[x]`) is one criterion. Indented lines, nested items and unindented lines that follow it belong to it. The list mark and the checkbox are removed.
- Text before the list is its own criterion, one for each paragraph, except a paragraph that ends with `:` and stands directly before the list.
- A section with no list gives one criterion for each paragraph. A line inside a code fence never starts an item.
- `text` is trimmed, with inner line breaks kept. Order is the order in the issue. No text is dropped except list marks and the `:` paragraph.
- An absent or empty section (`isEmpty`) gives `[]`.
- More than 30 criteria, or one over 1,000 characters, throws `RangeError` with a plain sentence. It is never cut.

`gradeContract(criteria, contract)` returns `{ rows, unmet, toCheck, ok }`:

- `rows`: one for each criterion, in order: `{ id, text, status, evidence }`. `status` is `met`, `not_met`, `cannot_check` or `missing`.
- `missing`: no contract row has that `id`. Two rows with the same `id` count as `not_met` with the evidence `answered twice`. A `status` outside the three words counts as `not_met`.
- `unmet`: the rows with `not_met` or `missing`. `toCheck`: the rows with `cannot_check`.
- `ok`: true only when `criteria` is not empty and `unmet` is empty. Contract rows with an unknown `id` are ignored.
- A `met` row with empty `evidence` counts as `not_met` with the evidence `no evidence given`.

**Test** (`node:test`, offline)

1. A dashed list, a numbered list and a checkbox list give the same three texts and AC1 to AC3.
2. A nested item and a wrapped line stay in their parent. A dash inside a code fence starts nothing.
3. An intro ending with `:` is dropped; a paragraph not ending with `:` is a criterion. A section with no list gives one for each paragraph.
4. No section, `None`, and an empty section give `[]`. 31 items throw; 30 pass. 1,001 characters throw.
5. CRLF and LF bodies give the same result.
6. `gradeContract`: all met is `ok`; one `not_met`, one missing, one answered twice, one with a bad status, and one `met` with no evidence are each not `ok`; `cannot_check` alone is `ok` and listed in `toCheck`; no criteria is not `ok`.

**Fails on revert:** let a missing row count as met and case 6 fails.

**Commit:** `feat(factory): number acceptance criteria and grade a review against them (R4-24)`

**Commands**

```powershell
Set-Location <worktree>; node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/code-criteria.test.mjs
Set-Location <worktree>; $log = "$env:TEMP\r4-24-factory.log"; npm run test:factory *> $log; "exit $LASTEXITCODE"; Select-String -Path $log -Pattern '^not ok|^# (tests|pass|fail) ' | Select-Object -First 30 | ForEach-Object Line
```

**Rules**

1. PowerShell only. Start every command with `Set-Location <worktree>;`. Give the `test:factory` call a timeout of 600000 ms, and never print its log (it is over 500 KB): search it.
2. Node only. No `cargo`, no build lane.
3. Edit only the files listed above. If another file must change, stop and return `blocked` with the reason.
4. At most 500 lines a file if you can, never over 700. `factory/**`, `plugins/**` and `.github/**` use LF; `docs/**` uses CRLF.
5. One local commit. No push, no `git stash`, no `git worktree prune`.
6. Tests are offline. Use the repo `fixture/cimmeria` and invented logins. Never start `gh`, `pwsh` or the real `claude`.
7. The word `authorization` appears only in `factory/lib/github.mjs`; no fetch or request to a literal URL; no `cimmeria-factory:claim` marker outside `claim.mjs`. A scan test checks this.
8. Never edit a donor file (`factory/lib/**`, `factory/commands/**`). Importing from them is fine.
9. Never change a GitHub label, variable, secret or setting, and never call the live API.
10. No credential, IP address, account name or real token shape in a file, except the invented ones a test needs.

---

## R4-25: brief version 2

- **Host:** windows · **Agent:** packet-coder · **Size:** S · **Security review:** no
- **Worktree, branch, base:** `r4-25`, `factory-r4/r4-25-brief-v2`, from `origin/main` with the integration branch merged in
- **Files:** `factory/cimmeria/code/brief.mjs`, `admit.mjs`, `prompt.mjs` (one line) in the same folder; `factory/tests/cimmeria/code-brief.test.mjs` (new), `code-admit.test.mjs`, `code-prompt.test.mjs`, `code-chain.test.mjs` (only if it fails)
- **Read:** `brief.mjs`, `admit.mjs` lines 78-108 and 205-250

**Why:** an approver's comments reach the coder only on a second build. On the first one they are dropped, and the reviewer never sees them.

**Contract**

- `version` becomes `2`. `checkBrief` refuses `1`.
- New keys, all required by `checkBrief`:
  - `criteria`: array of `{ id, text, origin }`; `id` is `AC1`, `AC2`, ... in order; `text` a non-empty string; `origin` is `author` or `added`. An empty array is allowed here (the probes use one); admission refuses it later (R4-30).
  - `comments`: array of `{ author, created_at, body }` strings.
  - `systems`, `advisors`: arrays of strings.
  - `research`, `plan`: `null` or a plain object. Wave 8 fills them.
- `prior.comments` is gone. `prior` is `{ pr, head_sha }`.
- `makeBrief` defaults: `criteria` = `authorCriteria(body)` from `criteria.mjs`, `comments` = `[]`, `systems` = `[]`, `advisors` = `[]`, `research` = `null`, `plan` = `null`. So the probes need no change.
- `admit.mjs`: rename `priorComments` to `approverComments` and call it on **every** build. Drop the cut-off at the earlier build label: a continuation must also see the comments the first build had. Keep the approver check, the pull request's own comments, `TEXT_LIMIT` and the newest-`PRIOR_LIMIT` rule. The result goes to `comments` in the brief.
- `prompt.mjs`: the implementer's `comments` block reads `checked.comments`. Nothing else changes there.

**Test**

1. `code-brief.test.mjs`: a brief from a body with two criteria holds AC1 and AC2; version 1 is refused; a criterion out of order, with an empty text or a third `origin`, is refused; `prior.comments` is refused as an unknown field (check `prior`'s keys).
2. `code-admit.test.mjs`: a first build with one approver comment has it in `brief.comments`. A continuation has the comments from before and after the earlier label. A comment by someone who is not an approver, and one by the bot, are left out. Change the old "before an earlier build label" test to the new rule.
3. `code-prompt.test.mjs`: move the sample's comments to the top level.
4. Keep every other assertion. Do not loosen one to get green.

**Fails on revert:** call `approverComments` only when `prior` is set and case 2 fails.

**Commit:** `feat(factory): carry criteria and approver comments in the build brief (R4-25)`

**Commands**

```powershell
Set-Location <worktree>; node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/code-brief.test.mjs factory/tests/cimmeria/code-admit.test.mjs factory/tests/cimmeria/code-prompt.test.mjs
Set-Location <worktree>; $log = "$env:TEMP\r4-25-factory.log"; npm run test:factory *> $log; "exit $LASTEXITCODE"; Select-String -Path $log -Pattern '^not ok|^# (tests|pass|fail) ' | Select-Object -First 30 | ForEach-Object Line
```

**Rules**

1. PowerShell only. Start every command with `Set-Location <worktree>;`. Give the `test:factory` call a timeout of 600000 ms, and never print its log (it is over 500 KB): search it.
2. Node only. No `cargo`, no build lane.
3. Edit only the files listed above. If another file must change, stop and return `blocked` with the reason.
4. At most 500 lines a file if you can, never over 700. `factory/**`, `plugins/**` and `.github/**` use LF; `docs/**` uses CRLF.
5. One local commit. No push, no `git stash`, no `git worktree prune`.
6. Tests are offline. Use the repo `fixture/cimmeria` and invented logins. Never start `gh`, `pwsh` or the real `claude`.
7. The word `authorization` appears only in `factory/lib/github.mjs`; no fetch or request to a literal URL; no `cimmeria-factory:claim` marker outside `claim.mjs`. A scan test checks this.
8. Never edit a donor file (`factory/lib/**`, `factory/commands/**`). Importing from them is fine.
9. Never change a GitHub label, variable, secret or setting, and never call the live API.
10. No credential, IP address, account name or real token shape in a file, except the invented ones a test needs.

---

## R4-26: the reviewer answers by number

- **Host:** windows · **Agent:** packet-coder · **Size:** S · **Security review:** no
- **Worktree, branch, base:** `r4-26`, `factory-r4/r4-26-review-schema`, from `origin/main`
- **Files:** `factory/cimmeria/code/schemas/review.json`, `factory/cimmeria/code/fixtures/review.json`, `plugins/cimmeria-factory/agents/change-reviewer.md`; the sample reviews in `factory/tests/cimmeria/code-plugin.test.mjs`, `code-run.test.mjs`, `code-probe.test.mjs`, `code-chain.test.mjs`
- **Read:** the schema and the agent file. In the tests, search for `contract:` and read only those lines

**Why:** `met: true` or `false` with free text cannot be matched to the issue, and the reviewer has no honest way to say "I cannot check this here".

**Contract**

Each item of `contract` in the schema is exactly `{ id, status, evidence }`, all required, no other field:

- `id`: string, "the criterion's number from the prompt, such as AC1".
- `status`: string, one of `met`, `not_met`, `cannot_check`.
- `evidence`: string, "the file and line or the quoted text that shows it; for cannot_check, what a person must do to check it".

`change-reviewer.md`: replace the "Check each acceptance criterion" paragraph and the `contract` field line so they say, in plain words:

- The prompt lists numbered criteria. Give one entry for every number, in order, and none twice. A number you leave out counts as not met.
- `met` needs evidence you saw in the patch or the tree. The coder's word is not evidence.
- `cannot_check` is for what this run cannot see: a live game client, a person's judgement, or a check that only CI runs. Say what a person must do. Never use it for something you did not look for.
- A criterion that is `not_met` is also a `blocking` comment, and the verdict is `changes`.

Sample reviews: give each one `id: 'AC1'` with the right `status` and evidence. `code-outcome.test.mjs` is not in this packet: it uses its own literals and changes in R4-27.

**Test** (`code-plugin.test.mjs`)

1. The good sample passes the schema.
2. A row with `met: true`, a row with no `id`, and a `status` of `maybe` are each refused.
3. The agent file names the three status words and says that a number left out counts as not met.

**Fails on revert:** put `met` back in the schema and case 2 fails.

**Commit:** `feat(factory): review each acceptance criterion by its number (R4-26)`

**Commands**

```powershell
Set-Location <worktree>; node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/code-plugin.test.mjs factory/tests/cimmeria/code-run.test.mjs factory/tests/cimmeria/code-probe.test.mjs
Set-Location <worktree>; $log = "$env:TEMP\r4-26-factory.log"; npm run test:factory *> $log; "exit $LASTEXITCODE"; Select-String -Path $log -Pattern '^not ok|^# (tests|pass|fail) ' | Select-Object -First 30 | ForEach-Object Line
```

**Rules**

1. PowerShell only. Start every command with `Set-Location <worktree>;`. Give the `test:factory` call a timeout of 600000 ms, and never print its log (it is over 500 KB): search it.
2. Node only. No `cargo`, no build lane.
3. Edit only the files listed above. If another file must change, stop and return `blocked` with the reason.
4. At most 500 lines a file if you can, never over 700. `factory/**`, `plugins/**` and `.github/**` use LF; `docs/**` uses CRLF.
5. One local commit. No push, no `git stash`, no `git worktree prune`.
6. Tests are offline. Use the repo `fixture/cimmeria` and invented logins. Never start `gh`, `pwsh` or the real `claude`.
7. The word `authorization` appears only in `factory/lib/github.mjs`; no fetch or request to a literal URL; no `cimmeria-factory:claim` marker outside `claim.mjs`. A scan test checks this.
8. Never edit a donor file (`factory/lib/**`, `factory/commands/**`). Importing from them is fine.
9. Never change a GitHub label, variable, secret or setting, and never call the live API.
10. No credential, IP address, account name or real token shape in a file, except the invented ones a test needs.

---

## R4-27: an unmet criterion is never ready

- **Host:** windows · **Agent:** packet-coder · **Size:** S · **Security review:** yes
- **Worktree, branch, base:** `r4-27`, `factory-r4/r4-27-enforce`, from `origin/main` with the integration branch merged in
- **Files:** `factory/cimmeria/code/outcome.mjs`, `factory/tests/cimmeria/code-outcome.test.mjs`, `code-chain.test.mjs` (only if it fails)
- **Read:** `outcome.mjs`, and `gradeContract` in `criteria.mjs`

**Why:** this is the fault that must not go live. `decide()` looks at the verdict and the findings only.

**Contract**

- `decide({ review, ci, round, fixRounds, criteria })`. The order stays: CI timeout, CI not full, no review. Then `const grade = gradeContract(criteria ?? [], review.contract)`. `ready` needs `verdict` `pass`, no blocking finding, green CI **and** `grade.ok`. Otherwise the existing `changes` or `ROUNDS_EXHAUSTED` rule.
- An empty or missing `criteria` stops with `BAD_HANDOFF`, after the "no review" row. Admission refuses such an issue, so this is a second lock.
- `makeFeedback({ round, review, ci, log, criteria })` adds `criteria: [{ id, text, status, evidence }]` with only the unmet rows, to the top level of the feedback. A `missing` row gets the evidence `The reviewer gave no answer for this one. Check it yourself and say how.`
- `finishRound` passes `brief.criteria` to both.
- `roundComment`: the table becomes `| No. | Criterion | Result | Evidence |`, one row for each criterion from `gradeContract`, with the brief's own text. Words: `met`, `not met`, `a person must check`, `no answer`.
- When the outcome is `ready` and `toCheck` is not empty, the comment has `**A person must check before merging:**` and one bullet for each row. When the outcome is `ready`, a last line says: `When this is merged and every item is checked, close this issue by hand.`
- All model text still goes through the file's `inline` or `cleanText`.

**Test**

1. Verdict `pass`, green CI, all met: `ready`. The same with one `not_met`: `changes` in round 0, `ROUNDS_EXHAUSTED` in the last round.
2. The same with one criterion left out of `contract`, and with an empty `contract`: not `ready`.
3. A `cannot_check` row alone: `ready`, and the comment has the "person must check" list.
4. No criteria in the brief: `BAD_HANDOFF`.
5. The feedback holds the unmet rows only, with their text.
6. Hostile text in `evidence` (a mention, a pipe, a closing keyword, a comment marker) is still defused in the comment.
7. The existing cases pass with `criteria` and a matching contract added to their input. Do not delete one.

**Fails on revert:** drop `grade.ok` from the `ready` condition and cases 1 and 2 fail.

**Commit:** `fix(factory): do not call a build ready with an unmet criterion (R4-27)`

**Commands**

```powershell
Set-Location <worktree>; node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/code-outcome.test.mjs factory/tests/cimmeria/code-chain.test.mjs
Set-Location <worktree>; $log = "$env:TEMP\r4-27-factory.log"; npm run test:factory *> $log; "exit $LASTEXITCODE"; Select-String -Path $log -Pattern '^not ok|^# (tests|pass|fail) ' | Select-Object -First 30 | ForEach-Object Line
```

**Rules**

1. PowerShell only. Start every command with `Set-Location <worktree>;`. Give the `test:factory` call a timeout of 600000 ms, and never print its log (it is over 500 KB): search it.
2. Node only. No `cargo`, no build lane.
3. Edit only the files listed above. If another file must change, stop and return `blocked` with the reason.
4. At most 500 lines a file if you can, never over 700. `factory/**`, `plugins/**` and `.github/**` use LF; `docs/**` uses CRLF.
5. One local commit. No push, no `git stash`, no `git worktree prune`.
6. Tests are offline. Use the repo `fixture/cimmeria` and invented logins. Never start `gh`, `pwsh` or the real `claude`.
7. The word `authorization` appears only in `factory/lib/github.mjs`; no fetch or request to a literal URL; no `cimmeria-factory:claim` marker outside `claim.mjs`. A scan test checks this.
8. Never edit a donor file (`factory/lib/**`, `factory/commands/**`). Importing from them is fine.
9. Never change a GitHub label, variable, secret or setting, and never call the live API.
10. No credential, IP address, account name or real token shape in a file, except the invented ones a test needs.

---

## R4-28: give both models what they were missing

- **Host:** windows · **Agent:** packet-coder · **Size:** S · **Security review:** yes
- **Worktree, branch, base:** `r4-28`, `factory-r4/r4-28-prompts`, from `origin/main` with the integration branch merged in
- **Files:** `factory/cimmeria/code/prompt.mjs`, `factory/tests/cimmeria/code-prompt.test.mjs`
- **Read:** both files

**Why:** the reviewer does not see approver comments, the coder's open questions, or what the last round's review asked for.

**Contract:** every text below is a data block made with the file's `dataBlock`. Nothing from an issue, a comment or a model goes outside one.

- Both prompts get `criteria`, right after `body`: one line for each, `AC1 (from the issue): <text>` or `AC2 (added in planning): <text>`. With no criteria the block says `none`.
- Both prompts get `comments` when there are any (move the join into one private function).
- `implementerPrompt`, when `feedback.criteria` is a non-empty array, adds `criteria-not-met`: `AC2 [not_met] <text>` and, on the next line, `Reviewer: <evidence>`. `feedback.review` may be null with a criteria list present: do not throw only for that.
- `reviewerPrompt({ brief, patch, result, rules, nonce, feedback = null })` adds:
  - `coder-decisions` from `result.open_decisions`, `coder-facts` from `result.facts`, `coder-blocked` from `result.blocked_reason`, each only when not empty.
  - With `feedback`: `last-round-criteria` and `last-round-findings`, in the same form the implementer gets. Before the data blocks, one trusted line: `This is a fix round. Check that each item of the last round is really fixed, then review the whole change again.`
- `dataBlock`, `fenceText` and `checkNonce` become exports, with no other change. Planning uses them (R4-37).

**Test**

1. Each prompt holds both criteria with their numbers inside the `criteria` block.
2. The reviewer's prompt holds an approver comment, the coder's open decisions, facts and the last round's findings, each inside its own block. Without `feedback` there is no `last-round` text.
3. The implementer's prompt in a fix round holds the unmet criterion and the reviewer's evidence.
4. A criterion text with a fake closing fence stays inside its block, and one that holds the nonce throws.
5. The prompt text outside the data blocks is the same for two issues with different text (compare after removing the blocks).

**Fails on revert:** remove the `criteria` block from `reviewerPrompt` and case 1 fails.

**Commit:** `feat(factory): give the coder and the reviewer the numbered criteria and all notes (R4-28)`

**Commands**

```powershell
Set-Location <worktree>; node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/code-prompt.test.mjs factory/tests/cimmeria/code-run.test.mjs
Set-Location <worktree>; $log = "$env:TEMP\r4-28-factory.log"; npm run test:factory *> $log; "exit $LASTEXITCODE"; Select-String -Path $log -Pattern '^not ok|^# (tests|pass|fail) ' | Select-Object -First 30 | ForEach-Object Line
```

**Rules**

1. PowerShell only. Start every command with `Set-Location <worktree>;`. Give the `test:factory` call a timeout of 600000 ms, and never print its log (it is over 500 KB): search it.
2. Node only. No `cargo`, no build lane.
3. Edit only the files listed above. If another file must change, stop and return `blocked` with the reason.
4. At most 500 lines a file if you can, never over 700. `factory/**`, `plugins/**` and `.github/**` use LF; `docs/**` uses CRLF.
5. One local commit. No push, no `git stash`, no `git worktree prune`.
6. Tests are offline. Use the repo `fixture/cimmeria` and invented logins. Never start `gh`, `pwsh` or the real `claude`.
7. The word `authorization` appears only in `factory/lib/github.mjs`; no fetch or request to a literal URL; no `cimmeria-factory:claim` marker outside `claim.mjs`. A scan test checks this.
8. Never edit a donor file (`factory/lib/**`, `factory/commands/**`). Importing from them is fine.
9. Never change a GitHub label, variable, secret or setting, and never call the live API.
10. No credential, IP address, account name or real token shape in a file, except the invented ones a test needs.

---

## R4-29: the coder's proof, in the pull request

- **Host:** windows · **Agent:** packet-coder · **Size:** S · **Security review:** no
- **Worktree, branch, base:** `r4-29`, `factory-r4/r4-29-result-fields`, from `origin/main` with the integration branch merged in
- **Files:** `factory/cimmeria/code/schemas/result.json`, `fixtures/result.json` and `pr.mjs` in the same folder; `factory/cimmeria/code/probe.mjs` (its sample result only); `plugins/cimmeria-factory/agents/rust-implementer.md`; `factory/tests/cimmeria/code-plugin.test.mjs`, `code-pr.test.mjs`, and the sample results in `code-run.test.mjs`, `code-probe.test.mjs`, `code-chain.test.mjs`, `code-prompt.test.mjs`
- **Read:** the schema, `pr.mjs` lines 90-125, the agent file. In the tests, search for `remaining_criteria` and read only those lines

**Why:** the repo asks for a test that fails when the fix is reverted, and for docs to be checked. Nothing in a factory pull request says whether that was done.

**Contract**

New required fields in `result.json`:

- `criteria`: array of `{ id, how }` (both strings, no other field): "for each numbered criterion, the test or file that shows it is met".
- `revert_proof`: array of strings: "each check you saw fail with the fix taken out, with its command; empty for a change with no behaviour, and body_markdown says why".
- `docs_checked`: array of strings: "each doc page you checked against the change, and whether you changed it".

`rust-implementer.md`: add the three fields to the list, and one sentence: work through the criteria by number, and put any you did not meet in `remaining_criteria`, starting with its number.

`pr.mjs` `render`, after "What changed":

- `## Acceptance criteria`: one bullet for each `brief.criteria`: `AC1: <text>` then ` - <how>`, or ` - the coder did not say how`. Leave the section out when the brief has none. An unknown `id` from the coder is ignored.
- `## Shown to fail without the fix` from `revert_proof`; with an empty list: `None reported`.
- `## Docs checked` from `docs_checked`; with an empty list: `None reported`.
- The last line is always `Refs #<issue>`. A person closes the issue after checking (D-R4-23): the pull request is written before the review, so it cannot know whether a person still has something to check.
- All text goes through the file's `items`, `bodyText` and `section`.

**Test**

1. The schema refuses a result without each of the three fields.
2. The body lists both criteria with the coder's `how`, says so when one is missing, and ignores `AC9`.
3. The two new sections appear with their items, and with `None reported` when empty.
4. The body ends with `Refs #`, also when `remaining_criteria` is empty, and has no closing keyword before a `#`.
5. The hostile-text test covers `how`, `revert_proof` and `docs_checked`.

**Fails on revert:** put `Closes` back and case 4 fails.

**Commit:** `feat(factory): report proof for each criterion in the pull request (R4-29)`

**Commands**

```powershell
Set-Location <worktree>; node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/code-plugin.test.mjs factory/tests/cimmeria/code-pr.test.mjs factory/tests/cimmeria/code-run.test.mjs factory/tests/cimmeria/code-probe.test.mjs
Set-Location <worktree>; $log = "$env:TEMP\r4-29-factory.log"; npm run test:factory *> $log; "exit $LASTEXITCODE"; Select-String -Path $log -Pattern '^not ok|^# (tests|pass|fail) ' | Select-Object -First 30 | ForEach-Object Line
```

**Rules**

1. PowerShell only. Start every command with `Set-Location <worktree>;`. Give the `test:factory` call a timeout of 600000 ms, and never print its log (it is over 500 KB): search it.
2. Node only. No `cargo`, no build lane.
3. Edit only the files listed above. If another file must change, stop and return `blocked` with the reason.
4. At most 500 lines a file if you can, never over 700. `factory/**`, `plugins/**` and `.github/**` use LF; `docs/**` uses CRLF.
5. One local commit. No push, no `git stash`, no `git worktree prune`.
6. Tests are offline. Use the repo `fixture/cimmeria` and invented logins. Never start `gh`, `pwsh` or the real `claude`.
7. The word `authorization` appears only in `factory/lib/github.mjs`; no fetch or request to a literal URL; no `cimmeria-factory:claim` marker outside `claim.mjs`. A scan test checks this.
8. Never edit a donor file (`factory/lib/**`, `factory/commands/**`). Importing from them is fine.
9. Never change a GitHub label, variable, secret or setting, and never call the live API.
10. No credential, IP address, account name or real token shape in a file, except the invented ones a test needs.
