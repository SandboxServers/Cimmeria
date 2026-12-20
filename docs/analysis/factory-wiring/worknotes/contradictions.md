# factory-wiring: earlier decisions that the code or this session's facts contradict

> **Type:** Reference · **Audience:** The owner, the orchestrator, the FW-07 and FW-13 writers · **Updated:** 2026-12-20
> **Companions:** [ledger](../README.md), [activation matrix](../../factory-replacement/worknotes/activation-matrix.md), [owner answers 2026-12-19](../../factory-replacement/worknotes/owner-answers-2026-12-19.md)

Each item names the earlier text, what replaces it and the packet that corrects the docs. FW-13 amends the matrix rows in place with an `(amended 2026-12-20, D-FWn)` marker. It leaves the owner-answers file alone, because that file is a dated record.

## C1. Credential: API key versus subscription token

- Earlier: D-FR39 chose an API key, replacing "subscription only" (owner-answers:28). E-R2-2 (amended) says there is exactly one credential, `ANTHROPIC_API_KEY`, inference only (owner-answers:52). Matrix R2-3 names `ANTHROPIC_API_KEY`. R2-14 asks for a Console workspace spend limit and a key rotation. R2-15 asks to calibrate signatures "under API-key auth". RA-4 option 1 offers "a monthly Console spend limit". The factory-replacement RESUME owner actions say "a spend-limited Console workspace".
- Now: `CLAUDE_CODE_OAUTH_TOKEN`, a subscription token (D-FW1). A subscription has no per-key dollar cap, so spend control becomes turn and rate budgets (D-FW15, BlockedDecision). The revocation check needs the owner to confirm that a setup token can be revoked (D-FW16, BlockedDecision). R2-15 calibrates under subscription auth.
- Code: no factory code names either credential. The rename is in docs, workflows and tests (FW-04, FW-07, FW-13).

## C2. Branch limit

- Earlier: `factory-inference` was limited to `main` (R2-3; owner-answers:43, 146, 443). Effects run pinned `main` code (owner-answers:434, 557). R15-1 says "from `main`". R3-5 says "`main` only".
- Now: no branch limit on either Environment; any writer may use the factory (D-FW2). The residual risk is accepted: a writer can push a branch workflow that names either Environment and reads the token or mints an App token. The mode and pause gates do not stop a modified workflow. Docs must not claim branch confinement.
- R4-6 (`factory-lab`, owner as reviewer, `main` or an approved SHA) is untouched: that Environment does not exist and is not part of the owner's fact.

## C3. R15-1: "No model key exists in any environment yet"

- This is false now: `factory-inference` holds `CLAUDE_CODE_OAUTH_TOKEN`. The R1.5 fake path therefore runs in a job with no `environment:` and no `secrets.` reference (D-FW8), and the static tests in FW-04 and FW-06 enforce that.

## C4. F10 #1 versus R15-1

- F10 #1 says production ignores `CLAUDE_BIN` from R1.5. R15-1 wants a committed fake binary in production workflows. Today `executor.mjs` honours `CLAUDE_BIN` in production.
- Ruling D-FW9: the fake model is selected by `FACTORY_FAKE_MODEL=1` and refused when a model credential is present; `CLAUDE_BIN` works only with `FACTORY_TEST_EXECUTOR=1` (FW-08).

## C5. R15-6: every job calls `assertNoForbidden(process.env)`

- Admission and effects must hold a GitHub token, so the literal rule would refuse them. Ruling D-FW10 replaces it with a start-up check per command (FW-01). The model child's environment is the allowlist (FW-10).

## C6. R15-3 and the pause read

- R15-3 asked which credential can read `FACTORY_PAUSED`. None can. `GITHUB_TOKEN` has no variables permission. The App has no Variables permission, and `actions/create-github-app-token` v3.5.0 cannot downscope to one. Ruling D-FW12: a job-start snapshot (FW-09). The FR-70 API read stays in code, as the fallback when no snapshot is set.

## C7. "Anyone with write access may use the factory" versus D-FR19 and `approverRoles`

- D-FR19 makes the owner the sole approver (E-R3-13, not built), and matrix R2-7 brings that forward with `FACTORY_APPROVERS`. `policy.json` has `approverRoles: ["admin", "maintain"]`.
- In the code, applying the opt-in label is the approval (`policy.mjs:154`), so owner-only approval would stop a writer from using the factory at all. The owner confirmed write access on 2026-12-20 (answer A1). Ruling D-FW20: `approverRoles` gains `write` in an R2 packet, and D-FR19's sole approver and R2-7's `FACTORY_APPROVERS` are superseded (FW-13 amends R2-7). This campaign does not change `policy.json`.

## C8. Smaller items

- `loadPolicy` forces `off` without `FACTORY_BOT_LOGIN` (`policy.mjs:43-46`); no owner step set it. The workflows set it to the literal `cimmeria-factory[bot]` (D-FW14).
- R15-5: an unknown `FACTORY_MODE` maps to `off` silently (`policy.mjs:15,40`). FW-01 adds the stop.
- R15-7 needs the pinned `plugins/cimmeria-factory`, but the manifest defers it to R2 (D-FW17).
- `factory/README.md` and `docs/architecture/factory.md` § Activation say that adding a workflow that acts on GitHub is owner-only. The owner commissioned this campaign; turning the factory on stays owner-only (FW-07).
- `factory/README.md` says "No workflow sets the mode". It stays true: the workflows read `vars.FACTORY_MODE`, and only the owner sets it.

## C9. The owner answers of 2026-12-20 versus the matrix and `paths.json`

- RA-1 and RA-3: matrix R2-12 keeps inference off the colo pool and asks about a dedicated class; R4-9 asks for one. Now the token may sit on the colo pool under its normal label, and no dedicated class is required (FW-13).
- RA-2: R4-8 leaves the MCP policy open. Now MCP is set per runner class: the full set on self-hosted runners, lab tools included, none on hosted. Role files still choose within that ceiling; R2 triage keeps E-R2-8.
- RA-4: R2-1 and RA-4 option 1 name a Console spend limit. Now the architect proposes turn and rate budgets from donor defaults and the owner confirms them (D-FW15).
- RA-5: R4-3 asks for a module scope. Now there is none, but `paths.json` still has a per-kind `allow` scope that lists `db/resources/**`, which the owner's protected paths cover (seeds). The R4 campaign replaces `allow` with the D-FW21 denylist after the owner confirms it.
- Source: [owner-answers-2026-12-20.md](owner-answers-2026-12-20.md).
