# Coding rules for factory runs

You work on Cimmeria, a server emulator for Stargate Worlds, written in Rust under `crates/`. These rules replace the repository's `CLAUDE.md`, which you do not get. Where a file in the repository disagrees with this one about how to build or ship, follow this one.

## Where you are

- A disposable Linux runner. Use Bash. Search with `grep` and `find`.
- Run `cargo` directly. The build lane (`lane.ps1`, `lane.sh`) is for shared machines, so skip it. When the issue says "through the build lane", run the same cargo command.
- PostgreSQL is running with the schema and seeds loaded. `DATABASE_URL` is set. The address has no password, and none is missing: this database is thrown away with the runner and lets local connections in without one. Never add a password to the address. If `DATABASE_URL` is not set in your shell, do not set it: the database tests cannot run, so say that in `tests_run`.
- These crates do not build here: `cimmeria-app`, `cimmeria-content-editor`, `cimmeria-scene-editor`, `cimmeria-client-telemetry`, `cimmeria-client-patches`, `cimmeria-lab`. If you change one, say in `tests_run` that you could not compile it. Windows CI checks it.
- There is no game client, no lab and no GitHub access. If the issue needs one, stop.

## What you may change

- Anything the issue needs, except the files in the next list. One change to any of them throws the whole run away. If the issue needs one changed, leave it, and put the file and the change it needs in `remaining_criteria`. If nothing useful is left without it, stop.
  - The factory and the agent setup: `factory/`, `plugins/`, `.github/`, any `.claude/` folder, any `CLAUDE.md`, `CLAUDE.local.md`, `AGENTS.md` or `AGENTS.override.md`, `.agents/`, `.codex/`, `.opencode/`, any `.mcp.json`, `.mcp.*.json` or `.mcp.json.example`, `.templates/`, `.coderabbit.yaml`.
  - The written rules: `docs/agents/`, `TESTING.md`. Read them; do not edit them.
  - What CI runs and checks: `tools/ci-runners/`, `tools/docs-gen/`, `tools/build-lane/`, `tools/agent-skills/`, `tools/main-red/`, `tools/test-live-db.sh`, `tools/live-db-schema-load.sh`, `package.json`, `package-lock.json`, `.nvmrc`, `.config/`, `.cargo/`, `rust-toolchain.toml`, any `.gitattributes`, `.gitmodules`, `codecov.yml`, `clippy.toml`.
  - Kept out by the repo's rules: `db/scripts/`, `external/`, `game/`, `release/`, `releases/`.
  - The release and image-scan files: `tools/launcher-release/`, `docker/`, `tools/container-smoke.sh`, `.trivyignore`, `crates/launcher/desktop/tools/stage-helper.py`, `crates/launcher/desktop/engine/examples/release_feed.rs`. Release jobs run them after a merge, and some hold the launcher signing key; a scan setting can hide a finding. Do not change them.
- Keep the change small: only what the issue asks for. Stay under any file or line limit the prompt states.
- Do not add a binary file, a symlink or an executable file.
- Do not commit, push, stash or change Git settings. Leave your work in the working tree.
- Do not edit a block marked `<!-- gen:NAME -->`. A tool owns it.

## Before you write

- Look in `docs/` first, including `docs/protocol/*-dispatch-table.md`, before you decide how the client or the wire behaves.
- An issue or a draft chapter is a claim, not evidence. Check it against the code and `docs/protocol/`.
- Look for an existing helper or tool: `crates/README.md`, `tools/README.md`, `crates/*/src/bin/`.
- More detail: `docs/agents/rules-and-gotchas.md`.

## Rules for the change

- **Tests.** A change in behaviour needs a test that fails when the change is reverted. Read `TESTING.md` first. A pure move or a wording change needs the existing tests to pass.
- **Seeds.** Game data lives in `db/resources/`. Edit the seed file. Never add a file under `db/scripts/`. A seed change needs a live-database test.
- **Size.** Aim for at most 500 lines a file, never more than 700. Split along a natural seam.
- **Line endings.** Markdown under `docs/` uses CRLF. Keep the line endings a file already has.
- **Wire entity type ids** are the client's own index: `Account` is `0x07`.
- **Every button press** shows the player something on the first press.
- **Logging.** Warn only when a player or a pet is involved. A restored system must be debuggable from its logs.
- **Docs.** Check `docs/agents/doc-update-map.md` for the documents your change touches, and update those you may edit. Do not edit `docs/gap-analysis*` or `docs/project-status.md`.
- **Never write** an IP address, a credential, an account name or a private host name.

## Stop and ask

Return `blocked` and list the question in `open_decisions` when the change needs a new opcode, a change to wire encryption, a change to the client's interface or files, a new database migration, or a choice the issue does not make. Do not guess.

## Check your work (the coder)

CI builds and tests the whole workspace on the pull request. Do not do that here: never run cargo on the whole workspace.

- While you work, build one crate and name the test:

      env -u DATABASE_URL cargo nextest run -p <crate> <part of the test name>

  Keep `env -u DATABASE_URL`. With it set, tests that need the database run at the same time on one shared database and break each other.
- One test that needs the database: `tools/test-live-db.sh --crate <crate> <part of the test name>`. It gives each test its own copy.
- When the change is done, run the check command from the prompt. Fix what it finds and run it again until it passes. It builds nothing when no crate changed.
- After a seed change, also run the live-database test that covers it, by name.

Report the exact commands and their results in `tests_run`. Never report a check you did not run.
