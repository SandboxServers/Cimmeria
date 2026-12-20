# Ruling: the App key is empty in `admission / admit` (R1.5 run 50673836103)

Architect ruling, 2026-12-20. Design note only. Proposed ledger row: D-FW28 (below).

## Facts

- `admission / admit` declares `environment: factory-app`. `vars.FACTORY_APP_ID` (an Environment variable) resolves to 6309589, so the Environment is attached.
- The step header of `actions/create-github-app-token` has no `private-key` line. GitHub leaves out inputs that evaluated to an empty string, so `${{ secrets.FACTORY_APP_PRIVATE_KEY }}` was empty **before the action ran**.
- `FACTORY_APP_PRIVATE_KEY` exists as a secret of `factory-app` only (no repo-level or other-Environment copy). The Environment has no protection rules or branch policy.
- The dispatcher's `admission` caller job (`.github/workflows/cimmeria-factory.yml` lines 54-58) has no `secrets:` block. `factory-admission.yml` declares no `on.workflow_call.secrets`.

## Cause (certain, documented)

GitHub docs, "Reuse workflows" (docs.github.com/en/actions/how-tos/reuse-automations/reuse-workflows):

> To use an environment secret in a reusable workflow, set `environment` on the job in the reusable workflow. The job that calls the reusable workflow can't use the `environment` keyword. The caller workflow must still pass the secret. You can pass a secret by name even if it only exists in the environment. If the caller workflow doesn't pass an environment secret, the secret resolves to an empty string in the reusable workflow. The workflow run doesn't show an error.

That is this run exactly: the called job has the Environment, the caller passes no secret, and the secret resolves to an empty string with no error. A secret is visible to a called workflow only when the caller passes it (by name or with `secrets: inherit`), even when the secret lives in an Environment that the called job declares.

The other candidates are ruled out:

| Candidate | Verdict |
|---|---|
| Caller passes no secret | **The cause** (quoted above). |
| Move `environment:` to the caller job | Not allowed: a job with `uses:` cannot set `environment`. |
| PEM format (PKCS#1 vs PKCS#8, CRLF) | No. The input never reached the action (the header has no line). A bad PEM shows `private-key: ***` and fails while it parses the key. The action takes PKCS#1 and PKCS#8. |
| Secret name casing | No. Secret names are case-insensitive. |
| `environment:` on the called job vs the caller | It is on the called job, which is the only legal place. Keep it. |

## Ruling

Pass the secret **by name**, per caller job, to the two workflows that need it. Do **not** use `secrets: inherit`: it passes every repo and org secret into admission and effects. That is broader than needed, and a later repo-level secret would flow in silently. A by-name pass of an Environment-only secret carries no value at the caller (the caller job has no Environment and no runner). The value resolves only inside the job that declares `factory-app`. So the key stays in `factory-app` only, and nothing moves to repo level.

Fix `effects` in the same packet. It has the same defect and would fail the same way at its first `triage` run (R3). Declare the secret `required: true` in both called workflows, so a dropped pass fails at startup and does not silently resolve to empty.

The 3-job rule (D-FW5) stands unchanged. The `inference` caller gets no `secrets:` block. `CLAUDE_CODE_OAUTH_TOKEN` stays in `factory-inference`, and no job gets both credentials. The static guards do need a review: today's test `secrets: the App key is read only by admission and effects` breaks, because the dispatcher now names the secret. Replace it with tests that pin where the name may appear (packet below). D-FW5 gets a clarifying amendment, not a re-decision.

Proposed ledger row (the coordinator adds it with the packet):

`| D-FW28 | Environment secrets reach a reusable workflow only when the caller passes them (GitHub docs). The dispatcher passes FACTORY_APP_PRIVATE_KEY by name to the admission and effects caller jobs only; both called workflows declare it required: true. No caller uses secrets: inherit; the inference caller has no secrets: block. The key stays in factory-app only. Amends D-FW5 (wording) and supersedes the "no secret input" line of ruling-fw05-wake.md. | Decided (architect, 2026-12-20) | R1.5 run 50673836103: private-key empty | - | [ruling-app-key-empty.md](worknotes/ruling-app-key-empty.md) |`

## Packet FW-AK1 (packet-coder, about 15k tokens)

Host: windows. Worktree: the R1.5 fix worktree that the coordinator names. Files: exactly the five below. Workflow files stay LF, as they are now. Docs under `docs/` are CRLF. Test: `Set-Location <wt>; node --test factory/tests/cimmeria/wiring-dispatcher.test.mjs`, then `node --test factory/tests` (no cargo, no lane). Commit with explicit paths. Do not touch variables, secrets or runs.

1. `.github/workflows/cimmeria-factory.yml`, `admission` job: after line 58 (`      contents: read`), add:

   ```yaml
       secrets:
         FACTORY_APP_PRIVATE_KEY: ${{ secrets.FACTORY_APP_PRIVATE_KEY }}
   ```

   Do the same in the `effects` job, after its `      contents: read` (line 81) and before `    concurrency:`. Use 4 spaces before `secrets:` and 6 before the key. Do not change `inference`, `record` or `config`. In the header comment (lines 22-23), append the sentence: `The App key is passed by name to admission and effects only; GitHub resolves it inside their factory-app job, and no caller uses secrets: inherit (D-FW28).`
2. `.github/workflows/factory-admission.yml`: under `  workflow_call:` (line 10), before `    outputs:`, add:

   ```yaml
       secrets:
         FACTORY_APP_PRIVATE_KEY:
           required: true
   ```

3. `.github/workflows/factory-effects.yml`: under `  workflow_call:` (line 9), after the `wake` input block (line 13), add the same three lines at the same indent as `    inputs:`.
4. `factory/tests/cimmeria/wiring-dispatcher.test.mjs`: replace the test at lines 204-207 with these tests:
   - `secrets: the App key is read only by admission and effects`. Assert `filesWith(/secrets\.FACTORY_APP_PRIVATE_KEY/)` deep-equals `['cimmeria-factory.yml', 'factory-admission.yml', 'factory-effects.yml']`.
   - `secrets: the dispatcher passes the App key to admission and effects only`. For `admission` and `effects`, `jobBlock(job)` includes `'      FACTORY_APP_PRIVATE_KEY: ${{ secrets.FACTORY_APP_PRIVATE_KEY }}'`. For `inference`, `record` and `config`, `jobBlock(job).includes('secrets')` is false.
   - `secrets: no factory workflow uses secrets: inherit`. `filesWith(/secrets:\s*inherit/)` filtered to files that start with `factory` or equal `cimmeria-factory.yml` is `[]`.
   - `secrets: admission and effects require the App key`. Both files match `/workflow_call:[\s\S]*secrets:\s*\n\s+FACTORY_APP_PRIVATE_KEY:\s*\n\s+required: true/`.

   Keep the `has()` skip guards as the old test had them. Revert proof: delete the dispatcher's `secrets:` block from `admission`, and the second test must fail.
5. `docs/architecture/factory.md`: on line 121 (the `FACTORY_APP_PRIVATE_KEY` row), change the last cell to `The App key, read by admit and apply. The dispatcher passes it by name to those two caller jobs (GitHub resolves an Environment secret in a reusable workflow only when the caller passes it); no caller uses secrets: inherit (D-FW28).` At the end of the paragraph on line 148, add: `The App key reaches admit and apply because the dispatcher passes it by name; the inference caller passes no secret.` Keep CRLF.

## Confirming with one live run

Run 50673836103 cannot confirm the fix. A rerun reuses the original commit, and `issues` events always run the workflow file on the default branch. Land FW-AK1 on `main`, then fire one new issue event, such as `edited` on the R1.5 test issue. Pass: the `admission / admit` step header shows `private-key: ***`, and the token step and `route` succeed. If the header still has no `private-key` line, the cause is somewhere else (an Environment name mismatch is the next suspect), so stop and rule again. If the line appears but the step fails while it parses the key, the PEM is at fault and the owner re-sets it from the App's downloaded `.pem`. That is an owner action, not a file change.
