# Launcher AppImage plugin pin

Status: designed 2026-12-19, one packet (AP-01), two owner re-asks (D-AP1, D-AP2).

Scope: a standalone fix to `tools/launcher-release/build-desktop-linux.sh`. It is
**not** part of the factory-replacement campaign or PR #2356 and touches neither
`factory-replacement/fr-main` nor its docs. This note was written untracked in the
main checkout; AP-01 copies it into its worktree and commits it with the fix.

## Problem

`build-desktop-linux.sh tools` stages the three files tauri-bundler 2.10.1 would
download, each against a pinned SHA-256. The third,
`linuxdeploy-plugin-appimage.AppImage`, is pinned to
`49d6a17160675a6bd1781699aae6bdf7692d98552e02a3671d2183d10547842e` but fetched
from upstream's moving `continuous` release. Upstream replaced the file, so the
`Linux AppImage` job fails its checksum step:

```text
linuxdeploy-plugin-appimage.AppImage from https://github.com/linuxdeploy/linuxdeploy-plugin-appimage/releases/download/continuous/linuxdeploy-plugin-appimage-x86_64.AppImage is 31e9f25d8f6169cd27cf443facf36232f95a47dd890b007adcda375cacc1b098, not the pinned 49d6a17160675a6bd1781699aae6bdf7692d98552e02a3671d2183d10547842e
```

(run 50519140195, job 155887974841.) The same reusable workflow
(`launcher-desktop-linux.yml`) is the PR dry run (`launcher-desktop.yml`
`release-dry-run-linux`) and the real release (`launcher-release.yml`
`desktop-linux`), so every desktop-launcher PR and any launcher release are
blocked. The last green Linux dry run was 2026-12-01 14:22 UTC, 15 minutes before
upstream replaced the file.

## Findings

All checked read-only on 2026-12-19 with `gh api` and `curl.exe`; downloads were
only hashed, never run.

1. **Upstream rebuilds `continuous` every month from unchanged code.**
   `.github/workflows/main.yml` in linuxdeploy-plugin-appimage has
   `schedule: cron '0 0 1 * *'`. The `continuous` tag has pointed at commit
   `536b068` (2026-06-07) since June; the scheduled runs of 07-01, 08-01, 09-01,
   10-01 and 12-01 succeeded and re-uploaded the assets (11-01 failed, so
   nothing changed then). The x86_64 asset now on `continuous` was uploaded
   2026-12-01T14:37:37Z by `github-actions[bot]` from run 46669275166.
2. **Both hashes are upstream CI builds of the same commit.** The run artifacts
   still exist. Run 36815339264 (2026-10-01, artifact expires 2026-12-30)
   contains a plugin hashing to `49d6a171...` (the old pin, added in #2020 on
   2026-10-24). Run 46669275166 (2026-12-01, expires 2027-03-01) contains one
   hashing to `31e9f25d...`, which is also the SHA-256 GitHub computed at upload
   (the asset's `digest` field). So nothing was tampered with; the builds are
   not reproducible because they pull moving inputs (below). Whatever pin we take
   from `continuous` breaks again at the next successful rebuild, the earliest
   2027-01-01 00:00 UTC.
3. **Why the builds differ.** Upstream's `ci/build-bundle.sh` downloads
   appimagetool from `AppImage/appimagetool` `continuous` and
   `ci/build-appimage.sh` downloads linuxdeploy from its `continuous`, inside a
   freshly pulled `debian:stable` image. appimagetool changed in October and
   November 2026 (AppDir checks, logging, ELF byte order).
4. **Upstream does publish versioned releases.** Tags `1-alpha-20230712-1`,
   `1-alpha-20230713-1` and `1-alpha-20250213-1` each have a full release with
   per-architecture AppImages (a fourth tag, `2.0.0-alpha-1-20241226`, has no
   release). The newest, `1-alpha-20250213-1`, targets commit `a96502d`, was
   created by `github-actions[bot]` on the tag push (release body links run
   13316306238, whose log has since expired), and its x86_64 asset was uploaded
   2025-02-13T20:18:02Z and never replaced (`updated_at` equals `created_at`).
   Size 15889136 bytes, SHA-256
   `992d502a248e14ab185448ddf6f6e7d25558cb84d4623c354c3af350c25fccb3` (computed
   here; GitHub has no `digest` for assets uploaded before mid-2025, and upstream
   publishes no checksum or signature). It has 88k downloads. The plugin's own
   code between `a96502d` and `536b068` changed only a license file, CI action
   bumps and a compiler-flag probe. GitHub marks none of these releases
   immutable, so the SHA-256 pin is the integrity check.
5. **The sibling pins are already version-addressed.** AppRun comes from
   `tauri-apps/binary-releases` tag `apprun-old` and linuxdeploy from tag
   `linuxdeploy-07333c6`: Tauri's own mirror of fixed builds. That mirror has no
   copy of the appimage plugin. Neither sibling file changed.
6. **The plugin does not carry the runtime.** The script and
   `crates/launcher/desktop/docs/release.md` say the plugin "provides the runtime
   every AppImage starts with". It provides appimagetool, and appimagetool's
   `fetch_runtime` downloads
   `https://github.com/AppImage/type2-runtime/releases/download/continuous/runtime-x86_64`
   at build time unless it is given `--runtime-file` (which the plugin passes
   when `LDAI_RUNTIME_FILE` is set; supported in `a96502d` too). So the first
   bytes of every shipped AppImage come from an **unpinned** moving download,
   whatever we do with the plugin pin. type2-runtime has a versioned release,
   `20251108` (`runtime-x86_64`, 944632 bytes, GitHub digest
   `sha256:2fca8b443c92510f1483a883f60061ad09b46b978b2631c807cd873a47ec260d`,
   with a detached `.sig`), and a `continuous` built 2026-10-19 that adds
   "Create directories for extraction with mode 0700" (2026-09-28).
7. **What the guard test checks today.** `test_linux_appimage_tools_are_pinned_before_the_bundler_runs`
   in `tools/launcher-release/test_workflow_policy.py` checks the three cache
   names, an `https://github.com/` URL and a 64-hex digest per entry, and that
   `stage_tools` runs before `cargo tauri build`. Nothing stops a moving tag.
8. **Alternatives looked at and rejected.** A CI-run artifact as the source:
   artifacts expire after 90 days and need a token to download. Building the
   plugin ourselves from `536b068`: the build pulls the same moving inputs, so it
   is no more reproducible.

## Decisions

Architect decisions (no owner call needed):

- **D-AP3** The cache file name stays `linuxdeploy-plugin-appimage.AppImage`;
  tauri-bundler 2.10.1 looks it up by that name. Only the URL and SHA-256
  change.
- **D-AP4** The policy test refuses any `APPIMAGE_TOOLS` URL that downloads
  from `/download/continuous/` or `/releases/latest/`, so a moving tag cannot
  come back unnoticed.
- **D-AP5** The script comment and the `release.md` paragraph stop claiming the
  plugin provides the runtime, and say the runtime download is not pinned
  (until D-AP2 is settled).
- **D-AP6** One packet, one PR straight to `main`, no integration branch.
  Factory-replacement (#2356) picks the fix up by bringing `main` into
  `fr-main` after AP-01 merges; that is the orchestrator's call and outside
  this packet.

### RE-ASK D-AP1: where the plugin comes from

1. **(Recommended) Upstream's versioned release `1-alpha-20250213-1`**, pin
   `992d502a248e14ab185448ddf6f6e7d25558cb84d4623c354c3af350c25fccb3`. A
   versioned, upstream-owned URL, as asked; nothing for us to host; unchanged for
   22 months. Trade-offs: appimagetool and mksquashfs from February 2025 instead
   of the October 2026 build that made every Linux launcher shipped so far
   (the runtime itself is unaffected, see finding 6); no upstream checksum, so
   trust rests on our hand-checked hash plus the asset's unchanged upload record;
   the CI dry run is the compatibility proof.
2. **Mirror an exact upstream CI build in an org-owned repo with immutable
   releases.** Either the 2026-10-01 build (`49d6a171...`, bit-identical to what
   built the shipped Linux launchers) or the 2026-12-01 build (`31e9f25d...`,
   matches GitHub's own upload digest). The provenance is strongest (hash = CI
   run artifact = old pin or GitHub digest), as Tauri does for linuxdeploy. Costs:
   a maintainer must create the repo and the release (ops cannot), we host a
   third-party binary, and it must not be a release in SandboxServers/Cimmeria,
   whose release list holds `Latest` and `launcher-current`. The 2026-10-01
   artifact expires **2026-12-30**; after that only the 2026-12-01 build can be
   proved this way.
3. **Keep `continuous` and pin `31e9f25d...`.** Verified by GitHub's digest and
   the run artifact, a one-line change, but it breaks again at the next
   successful monthly rebuild. A bridge only; you have already ruled out a bare
   hash swap.

AP-01 below is written for option 1. Under option 2 only the URL and hash in
step 1 change (and the mirror must exist first); under option 3 the D-AP4
assertion is dropped.

### RE-ASK D-AP2: the AppImage runtime download

1. **(Recommended) A follow-up packet AP-02 pins type2-runtime `20251108`**: a
   fourth staged file checked against its SHA-256 (and its `.sig` checked by
   hand), passed to the bundler as `LDAI_RUNTIME_FILE`, with the policy test
   extended. Reproducible and signed. Trade-off: it predates the 2026-09-28
   change that creates extraction directories with mode 0700, which matters only
   when a player's AppImage extracts itself (no FUSE) on a shared multi-user
   machine. Move up when type2-runtime tags a newer release.
2. **Leave the runtime unpinned** and only document it (AP-01 already does).
   Always the latest runtime, but its bytes are not reviewed, and a release can
   ship a runtime nobody tested.
3. **Pin the current `continuous` runtime** (`617aa773...`, 2026-10-19) through
   the D-AP1 option 2 mirror. Newest hardening plus a pin, but needs the mirror.

## Wave and merge order

One wave, one packet, one PR to `main`. Merge AP-01 as soon as CI is green; it
unblocks the Linux dry run for every desktop-launcher PR, including #2356 once
`main` is brought into `fr-main`. A launcher release should not be cut before it
merges.

## AP-01: pin the AppImage plugin to a versioned release

- **Host:** windows
- **Agent:** packet-coder (Haiku-sized, about 15k tokens)
- **Branch / worktree:** `fix/launcher-appimage-pin` / `appimage-pin`, created
  by ops from current `origin/main` (not from `fr-main`)
- **Commit subject:** `fix(launcher): pin the AppImage plugin to a versioned upstream release`

### Rules for this packet

1. PowerShell only, never Bash. Start every command with
   `Set-Location <worktree>;` and use absolute paths.
2. Edit only the five files listed below. No `git stash`, no `git add -A`;
   commit the named paths only.
3. No cargo is needed. If you run any, it goes through
   `pwsh tools/build-lane/lane.ps1`; a hook refuses direct calls.
4. `*.sh` files are LF (`.gitattributes`: `*.sh text eol=lf`); keep the script
   LF. Files under `docs/` are CRLF; keep `release.md` and the memory file in
   their existing line endings.
5. File caps: soft 500 lines, hard 700. All files here stay far below.
6. Do not touch `factory-replacement/*`, `.github/workflows/*` or any other
   `APPIMAGE_TOOLS` entry.
7. The test is the existing workflow-policy unit test (static policy over the
   release script); it must fail when the URL goes back to `continuous`.

### Steps

1. **Check the hash by hand** before editing anything:

   ```powershell
   $d = Join-Path $env:TEMP "appimage-pin-$(Get-Random)"; New-Item -ItemType Directory $d | Out-Null
   curl.exe -sSfL -o "$d\plugin.AppImage" https://github.com/linuxdeploy/linuxdeploy-plugin-appimage/releases/download/1-alpha-20250213-1/linuxdeploy-plugin-appimage-x86_64.AppImage
   (Get-FileHash "$d\plugin.AppImage" -Algorithm SHA256).Hash.ToLower(); (Get-Item "$d\plugin.AppImage").Length
   gh api repos/linuxdeploy/linuxdeploy-plugin-appimage/releases/tags/1-alpha-20250213-1 --jq '.target_commitish, (.assets[] | select(.name == "linuxdeploy-plugin-appimage-x86_64.AppImage") | "\(.size) \(.created_at) \(.updated_at)")'
   ```

   Expect `992d502a248e14ab185448ddf6f6e7d25558cb84d4623c354c3af350c25fccb3`,
   `15889136`, `a96502d15ce19ec1df3d46e6cbe87ddf38589a71` and
   `15889136 2025-02-13T20:18:02Z 2025-02-13T20:18:02Z`. Any difference: stop
   and report `blocked`. Never run the downloaded file; delete `$d` afterwards.
2. **`tools/launcher-release/build-desktop-linux.sh`**: replace the third
   `APPIMAGE_TOOLS` entry with exactly

   ```text
     "linuxdeploy-plugin-appimage.AppImage https://github.com/linuxdeploy/linuxdeploy-plugin-appimage/releases/download/1-alpha-20250213-1/linuxdeploy-plugin-appimage-x86_64.AppImage 992d502a248e14ab185448ddf6f6e7d25558cb84d4623c354c3af350c25fccb3"
   ```

   and replace the comment block above `TAURI_TOOLS=` (from `# The tools
   tauri-bundler 2.10.1` to `# Bump all three with the CLI.`) with:

   ```bash
   # The tools tauri-bundler 2.10.1 (tauri-cli 2.12.1) fetches to build an
   # AppImage: cache file name, URL, SHA-256. It skips a download when the file is
   # already in its cache, so staging checked copies first pins them. Every URL
   # names a versioned release, never a moving tag such as `continuous`
   # (test_workflow_policy.py checks it): upstream rebuilds the appimage plugin's
   # `continuous` asset every month, so it is pinned to release
   # 1-alpha-20250213-1 (docs/analysis/launcher-appimage-pin/). The plugin
   # carries appimagetool, which downloads the AppImage runtime from
   # AppImage/type2-runtime's `continuous` release while it builds; that
   # download is not pinned here. Bump all three with the CLI.
   ```

3. **`tools/launcher-release/test_workflow_policy.py`**, in
   `test_linux_appimage_tools_are_pinned_before_the_bundler_runs`, extend the
   loop so it reads:

   ```python
           for name, url, digest in entries:
               self.assertTrue(url.startswith("https://github.com/"), name)
               self.assertRegex(digest, r"^[0-9a-f]{64}$", name)
               # A moving tag is rebuilt upstream and breaks the pin.
               self.assertNotIn("/download/continuous/", url, name)
               self.assertNotIn("/releases/latest/", url, name)
   ```

4. **`crates/launcher/desktop/docs/release.md`**: replace the bullet for the
   `tools` stage (the six lines from "(run by `app`) puts the three files" to
   "until the pin is updated on purpose.") with:

   ```markdown
   - **`tools`** (run by `app`) puts the three files the Tauri bundler would
     download into its cache, each checked against a SHA-256 pinned in the script:
     AppRun, linuxdeploy and linuxdeploy's AppImage plugin, which carries
     appimagetool. The bundler uses a cached file instead of downloading it. Each
     comes from a versioned release; the plugin is upstream's
     `1-alpha-20250213-1`, because upstream rebuilds its `continuous` asset every
     month. appimagetool still downloads the AppImage runtime from
     AppImage/type2-runtime's `continuous` release while it builds; that file is
     not pinned.
   ```

5. **`docs/analysis/launcher-appimage-pin/README.md`**: copy this note from
   the main checkout (its `docs/analysis/launcher-appimage-pin/README.md`)
   into the worktree unchanged and commit it.
6. **`.claude/agent-memory/rust-gameserver-dev/launcher-release-feed-traps.md`**:
   append this paragraph at the end, after a blank line:

   ```markdown
   **2026-12-19:** linuxdeploy-plugin-appimage rebuilds its `continuous` assets
   on the 1st of every month from unchanged code, so a SHA-256 pin on
   `continuous` breaks monthly; pin a versioned tag. The plugin's appimagetool
   downloads the AppImage runtime from type2-runtime `continuous` unless
   `LDAI_RUNTIME_FILE` is set (docs/analysis/launcher-appimage-pin/).
   ```

### Verify

1. Policy tests pass (PyYAML 6.0.3 is installed locally):
   `Set-Location <worktree>; python -m unittest discover -s tools/launcher-release -p "test_*.py"`.
2. Revert proof: put `continuous` back in place of `1-alpha-20250213-1` in the
   script's plugin URL, rerun the command above and confirm
   `test_linux_appimage_tools_are_pinned_before_the_bundler_runs` **fails** on
   the `/download/continuous/` assertion; restore the line and confirm it passes.
3. `git diff --stat` shows only the five files; `git diff` of the script shows
   the URL, the hash and the comment, nothing else, with no CRLF added.
4. Markdown lint: `pwsh tools/lint-md.ps1 crates/launcher/desktop/docs/release.md docs/analysis/launcher-appimage-pin/README.md`
   reports nothing new.
5. After ops opens the PR (not this packet): the `desktop release build dry run
   (Linux) / Linux AppImage` job must pass. Its log shows
   `pinned linuxdeploy-plugin-appimage.AppImage` and
   `verified: x86-64 AppImage`. If the bundler fails with the older plugin,
   report it in the PR and fall back to D-AP1 option 2.

### Docs rows owed

The launcher release reference (`crates/launcher/desktop/docs/release.md`,
step 4). No status doc changes; no generated blocks.

### What is tested and what is not

Tested by AP-01: the hash by hand, the policy guard and its revert proof, and
(in CI) a full AppImage build and its verify stage with the new plugin. Not
tested: running the new AppImage on a player's Linux desktop; the next launcher
release's device UAT covers that.
