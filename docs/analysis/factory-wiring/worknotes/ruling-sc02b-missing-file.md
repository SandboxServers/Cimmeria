# Ruling: SC-02b, the preview step and a missing `status-preview.mjs`

> **Type:** Ruling · **Audience:** The orchestrator, ops, packet-coders, packet-reviewers · **Updated:** 2026-12-20
> **Answers:** SC-02b review, pass 1 (`.claude/reports/factory-wiring/SC-02b-review-1.md`), finding D1 (verdict `decision`) · **Ledger:** [README](../README.md) · **Packets:** [packets.md § SC-02b](../packets.md#sc-02b-preview-steps-in-the-inference-and-admission-workflows)

## Ruling

Take option (b), keep (a) as a merge precondition, and add a re-scoped (c) to SC-02a. Not an owner call: it changes no gate, no trigger, no token and no wire behaviour, and it carries out the existing rule that a preview never fails its job (SC-02a step 6).

1. **(b) `continue-on-error: true` on the three preview steps** (SC-02b fix pass). It is the only option that keeps a preview from turning a green run red. SC-02a's `try` covers renderer errors only. A missing file, an ES module that fails to link (an import resolved before the `try` runs) or a crash of `node` itself still exits non-zero. With the key set, GitHub marks the step's outcome `failure` and its conclusion `success`, so the following steps keep their default `success()` condition and run: the handoff check and the upload in both inference jobs, and the job result and outputs in `admit`.
2. **(a) merge precondition** (ops). `ops` merges SC-02b into fw-w2 only after SC-02a is merged and `Test-Path C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fw-w2\factory\cimmeria\status-preview.mjs` prints `True`. This is the planned order. The ruling makes the check explicit, so the wave 2 PR never holds a step that names an absent file.
3. **(c), re-scoped: a scripts-exist wiring test in SC-02a** (re-spec; SC-02a has not started, and no `sc-02a` worktree exists). The test is generic: every `node factory/....mjs` named in a factory workflow exists. It passes on SC-02a's own branch, because no workflow there names the preview yet. After SC-02b merges, the same test covers the preview lines on the fw-w2 tip, in the wave review and in the wave 2 PR's CI (`test.yml` runs `npm run test:factory`). This answers the one cost of (b): a missing or renamed file would otherwise show only as a warning annotation. Now it fails a test before merge.

## Why not the others alone

- **(a) alone** guards one merge and nothing after it. A later rename of the file, or a broken import in `status-v2.mjs` or `status-steering.mjs`, turns every factory run red, including the admission job that feeds the dispatcher.
- **(c) as written** (an exists-test inside SC-02b) fails on SC-02b's branch, where the file does not exist yet, so the fix pass could not pass its own checks. In SC-02a it passes on every branch it lands on.
- **Step `if: always()`** (or `failure()`) is barred by D-SC7 and shared rule 10, and the wiring test counts exactly two `if:` lines. Splitting the preview into its own job would need the `out/` handoff as an artifact, plus a new job-level `if:` that would have to be added to the `evalExpr` contract. That is more surface for a read-only preview.

## Constraints checked

- **D-SC7 and shared rule 10:** `continue-on-error` is not a step `if:`, holds no `${{` and sits on no `run:` line. A failed `run` step still skips the preview, as D-SC7 decided.
- **`evalExpr` subset:** the key takes the literal `true`, not an expression. `evalExpr` reads only job `if:` text (`jobIf`), so the key does not touch it. Never write `continue-on-error: ${{ ... }}`.
- **actionlint:** `continue-on-error` is a valid step key with a boolean value.
- **Wiring tests:** no existing assertion changes. The "only two `if:`" count, "no `if` between the check and the upload", the admission "no `write`" text check (the key does not contain it), "the preview is the last step" and the job-output checks all still hold.
- **No token, job separation:** the preview env stays `REJECTED` (and `COUNT`). The key changes no permission, Environment or secret.
- **Repo stance on `continue-on-error`:** the repo bars it where it would hide a failing check or a gating job (ci-review, event-factory). The preview checks nothing and gates nothing, and its spec already requires that it never fail its job. The scripts-exist test and SC-02a's runnable test keep a broken preview loud in CI, so nothing is hidden.

## Fix items, in order

| # | Who | When | What |
|---|---|---|---|
| 1 | packet-coder (fresh), worktree `sc-02b` | now | SC-02b fix pass below |
| 2 | packet-reviewer | after item 1 | SC-02b review pass 2: the fix pass diff only, plus the D1 constraints above |
| 3 | orchestrator | before dispatching SC-02a | Paste the SC-02a addition below into `packets.md` § SC-02a, and the D-SC8 row into the README decisions table |
| 4 | packet-coder, worktree `sc-02a` | after SC-01b merges (as planned) | SC-02a with the addition |
| 5 | ops | after SC-02a merges and SC-02b's review says `ship` | The `Test-Path` gate (item 2 of the ruling), then the no-ff merge of SC-02b into fw-w2 |

If SC-02a has already been dispatched by the time this ruling is read, do not re-spec it mid-flight. Run the scripts-exist test as a new packet, SC-02c (same text, its own worktree `sc-02c` from the fw-w2 tip after SC-02b merges, branch `factory-wiring/SC-02c-scripts-exist`), before the wave review.

## Packet text: SC-02b fix pass (fresh packet-coder)

- **Host:** windows. **Agent:** packet-coder. **Worktree:** `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\sc-02b` (branch `factory-wiring/SC-02b-preview-wiring`, existing). Begin every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\sc-02b;`. PowerShell 7 only; never Bash, never `cargo`. Run checks in the foreground and commit as soon as they pass.
- **Rules carried:** the SC shared rules 2, 3, 5, 6 and 10 in [packets.md](../packets.md#sc-packets-shared-rules-sc-01a-sc-01b-sc-02a-sc-02b) apply. Do not change an existing assertion (stop with `blocked reason=scope` if one needs changing). No step-level `if:`, no `${{` on a `run:` line, no new trigger. The non-comment text of `factory-admission.yml` must never contain the word `write`. `docs/` files are CRLF. Commit with explicit paths, never `git add -A`, never `git stash`, never push. Trailers: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` and `Claude-Session: https://claude.ai/code/session_015Wz3WhYcKj3JMefK5GHCXr`.
- **Files:** `.github/workflows/factory-inference.yml`, `.github/workflows/factory-admission.yml`, `factory/tests/cimmeria/wiring-inference.test.mjs`, `factory/tests/cimmeria/wiring-admission.test.mjs`, `docs/architecture/factory.md` (CRLF). Nothing else.
- **Workflows:** in each of the three `- name: preview the status comment` steps (`fake` and `claude` in `factory-inference.yml`, `admit` in `factory-admission.yml`), add one line directly under the `- name:` line, at the same indent as `env:`. Change nothing else in either file, and keep the two-line comment above each step as it is.

  ```yaml
        - name: preview the status comment
          continue-on-error: true
          env:
  ```

- **Inference test:** in `wiring-inference.test.mjs`, test `each job previews the status after run and before the handoff check`, after the line that asserts `REJECTED: ${{ steps.run.outputs.rejected }}`, add (4-space indent, inside the `for` loop):

  ```js
  assert.match(step, /\n {8}continue-on-error: true\n/, 'a preview failure never fails the job');
  ```

- **Admission test:** in `wiring-admission.test.mjs`, test `admission: the status preview follows route and holds no token`, after the `run: node factory/cimmeria/status-preview.mjs admission` assertion, add (2-space indent):

  ```js
  assert.match(preview, /^ {8}continue-on-error: true$/m, 'a preview failure never fails the job');
  ```

- **Docs:** in `docs/architecture/factory.md` § The status preview, replace the sentence "A renderer error prints a line and never fails the job." with: "A renderer error prints a line and never fails the job. The step also sets `continue-on-error: true`, so a failure before the renderer starts (a missing file, a module that does not load) shows as a warning on the step, and the handoff check, the upload and the admission outputs still run; a wiring test checks that every script a factory workflow runs exists." Keep every other line. 0 bare LF.
- **Revert proof:** on the committed tree, remove the new line from the `claude` job's preview only and run `wiring-inference.test.mjs`: the new assertion fails. Restore it. Remove it from the admission preview and run `wiring-admission.test.mjs`: it fails. Restore it. Name both in the commit body.
- **Checks:** `npx --yes actionlint .github/workflows/factory-inference.yml .github/workflows/factory-admission.yml` (or the YAML check of SC rule 8, as SC-02b ran it); `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/wiring-inference.test.mjs factory/tests/cimmeria/wiring-admission.test.mjs`; `npm run test:factory`; `python -m unittest discover -s tools/ci-runners -p "test_workflow_policy.py"`; `npx markdownlint-cli2 --no-globs docs/architecture/factory.md`; 0 bare LF in `factory.md`. The `regen.py --check` drift in `docs/readme.md` (`gen:docs-md-count`) predates the campaign. Do not fix it; the close-out regenerates it.
- **Commit:** `fix(factory): a status preview failure never fails its job (SC-02b)`. The body names the ruling (`worknotes/ruling-sc02b-missing-file.md`), the two new assertions and the revert proof.
- **Return:** `SC-02b done <sha> -`, or `blocked`/`failed` with `reason=`.

## Packet text: SC-02a addition (orchestrator pastes into § SC-02a)

Add to **Files:** "new `factory/tests/cimmeria/wiring-scripts.test.mjs`". Add this bullet after the existing **Test** bullet:

- **Test (static), `wiring-scripts.test.mjs`:** header comment: "Every script a factory workflow runs exists, so no step fails on a missing file (ruling-sc02b-missing-file)." Imports: `test` from `node:test`, `assert` from `node:assert/strict`, `readFileSync` and `existsSync` from `node:fs`, `resolve` and `dirname` from `node:path`, `fileURLToPath` from `node:url`. `root` as in `wiring-inference.test.mjs`.
  - `scriptsNamed(text)`: drop every line matching `/^\s*#/`; collect each capture of `/\bnode (factory\/[A-Za-z0-9_\/.-]+\.mjs)\b/g` over the rest; return the unique paths, sorted.
  - test `the scanner finds a script and skips comments`: `scriptsNamed('      run: node factory/cimmeria/no-such.mjs out\n      # node factory/x.mjs\n')` deep-equals `['factory/cimmeria/no-such.mjs']`, and `existsSync(resolve(root, 'factory/cimmeria/no-such.mjs'))` is `false`.
  - test `every script a factory workflow runs exists`: the union of `scriptsNamed` over `.github/workflows/cimmeria-factory.yml`, `factory-admission.yml`, `factory-inference.yml` and `factory-effects.yml` includes `factory/cli.mjs`, `factory/cimmeria/handoff.mjs` and `factory/cimmeria/startup.mjs`; for each path, `assert.ok(existsSync(resolve(root, p)), p + ' exists')`.
  - On revert (`scriptsNamed` returns `[]`, or reads comment lines too): the first test fails, and the `includes` check in the second fails. Name it in the commit body.
  - After SC-02b merges into fw-w2, the wave reviewer confirms that the union includes `factory/cimmeria/status-preview.mjs` and that the test passes on the fw-w2 tip.

## Ledger row (orchestrator pastes into the README decisions table, after D-SC7)

```markdown
| D-SC8 | The preview steps set `continue-on-error: true`, so a missing file or a load failure never turns a green run red. SC-02a adds a wiring test that every script a factory workflow runs exists, and `ops` merges SC-02b only after `status-preview.mjs` is on fw-w2. | Decided (architect, 2026-12-20) | A preview gates nothing; the test keeps a broken one loud in CI | - | [ruling-sc02b-missing-file.md](worknotes/ruling-sc02b-missing-file.md) |
```

## Other review notes

- **D2** (factory.md describes a file that does not exist yet): the SC-02a packet review brief must check that `status-preview.mjs` matches the § The status preview paragraph: exit 0 on a renderer error, the four notice codes, a silent line otherwise.
- **D3** (`gen:docs-md-count` drift): this drift predates the campaign. The campaign close-out regenerates it.
