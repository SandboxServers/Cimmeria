# R4-20: live probes

Ran on 2026-12-22 (UTC) against `main` at `820192213` (R4 wave 8, #2427). Result: **failed at the first probe**. The campaign's live part stops here (R4-20 step 3).

| Probe | Run | Result | Times (UTC) | Free disk |
|---|---|---|---|---|
| `isolation` (A1) | [51026313140](https://github.com/SandboxServers/Cimmeria/actions/runs/51026313140) | **failed** | dispatched 09:48:35; job 4m3s; failed 09:52:45 | not reported |
| `build` (A3) | none | not run | | |
| `review` (A4, twice) | none | not run | | |
| `push` (A2) | none | not run | | |
| `plan` (A5) | none | not run | | |

## `isolation` failure

Failing step: `lock the coder user down` (`factory/cimmeria/code/lockdown.sh`). The step `run the isolation probe` was skipped, so no model ran.

```text
09:52:45 lockdown check passed: runner_credentials
09:52:45 lockdown: check failed: path_readonly
09:52:45 ##[error]Process completed with exit code 1.
```

These checks passed before it: `no_extra_group`, `sudo_denied`, `docker_socket`, `github_env`, `github_output`, `github_path`, `control_readonly`, `runner_environ`, `runner_credentials`. `toolchain_workspace` comes after it and did not run.

`path_readonly` (`PATH_SAFE` in `lockdown.sh`) fails when the runner's `PATH` has a trailing colon or a non-absolute entry, or when the `coder` user can write to an entry, a parent of an entry or a file directly in an entry. The log does not say which entry or which rule failed.

No credential-like value was seen in the lines read.

`build`, `review` and `plan` call the same `lockdown.sh`, so they would probably fail the same way. This was not tested.
