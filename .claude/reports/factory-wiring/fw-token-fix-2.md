# fw-token-fix-2

Probe (read-only, 2026-12-21; no key, JWT or token printed or stored):
- POST installation access_tokens, permissions {actions_variables: write}: HTTP 201, permissions {"metadata":"read","actions_variables":"write"}.
- GET /repos/SandboxServers/Cimmeria/actions/variables with that token: HTTP 200. No variable written.
- POST with permissions {variables: write}: HTTP 422, "The permissions requested are not granted to this installation."

Change: `permission-variables` -> `permission-actions-variables` in .github/workflows/factory-command.yml, the two factory tests (token-permissions, wiring-command), and docs/analysis/factory-wiring (README findings 4/26, D-FW13, D-FW56, D-FW57; packets-r3.md; packets-r3-commands.md) and docs/architecture/factory.md (unverified wording removed). The existing tests assert the input name, so they serve as the regression guard.

Checks: test_workflow_policy.py OK (10); actionlint on factory-command.yml clean; factory node tests 2225 run, 0 fail; regen.py --check current; test_ledgers.py OK.