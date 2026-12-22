#!/usr/bin/env bash
# Build the desktop launcher (crates/launcher/desktop) for Windows in stages.
# The release workflow (.github/workflows/launcher-release.yml) runs these;
# launcher-desktop.yml runs the same stages on every desktop-launcher PR as a
# dry run, so the release is exercised before it is needed.
#
# Usage: tools/launcher-release/build-desktop.sh <stage> [args]
#
#   helpers          build the 32-bit pieces the launcher starts the game
#                    with: cimmeria-launch-worker.exe, cimmeria_client_patches.dll
#                    and the player build of cimmeria_client_telemetry.dll
#                    (no lab-bridge feature)
#   stage            copy them into the launcher's bundled resources through
#                    crates/launcher/desktop/tools/stage-helper.py, which
#                    checks each one's architecture and digest
#   launcher         build the UI and the launcher for WINDOWS_ARCH, pinned to the
#                    SHA-256 of each staged file; a release exports
#                    CIMMERIA_LAUNCHER_TAG, CIMMERIA_LAUNCHER_BUILD_EPOCH,
#                    CIMMERIA_LAUNCHER_VERSION, LAUNCHER_MANIFEST_PUBKEY_HEX
#                    and, once the updater key exists, LAUNCHER_UPDATER_PUBKEY
#   verify           check the result: bitness, the telemetry DLL is not a
#                    lab-bridge build, the files beside the launcher are the
#                    ones it was pinned to, and the release stamps reached it
#   package          zip the self-contained launcher EXE into
#                    artifacts/StargateWorlds-Launcher-windows-<x64|arm64>.zip, the
#                    executable at the zip's root as the self-update requires,
#                    with a .sha256 beside it
#   play-pieces      after stage: copy the three staged Play pieces into
#                    artifacts/play-pieces/ with a play-pieces.sha256 list,
#                    for the release's separate mac-pieces job
#   play-pieces-in <dir> <sha256>
#                    check <dir>/play-pieces.sha256 against <sha256> and each
#                    piece against it, then put them back as the staged files
#   mac-helpers      build the two Windows pieces only the macOS app carries,
#                    for Install under Wine: the 64-bit
#                    cimmeria-archive-worker.exe and the 32-bit
#                    cimmeria-prerequisite-worker.exe
#   mac-pieces       after stage (or play-pieces-in) and mac-helpers: copy the
#                    five Windows pieces the macOS app carries into
#                    artifacts/mac-pieces/ with a
#                    mac-pieces.sha256 listing them, for
#                    build-desktop-macos.sh pieces on the macOS runner
#   feed-tool        build the release_feed example (release-tools profile)
#                    that sign and verify-feed run; never with the
#                    signing key in the environment
#   sign <version> <base-url> <notes>
#                    Minisign-sign every Windows zip (FEED_ARCHES: x64 and
#                    arm64) with LAUNCHER_UPDATER_MINISIGN_KEY (and _PASSWORD)
#                    and write artifacts/<zip>.sig and artifacts/latest.json,
#                    the feed offering each from <base-url>/<zip name>;
#                    runs the built tool, no cargo
#   verify-feed <version>
#                    run the launcher engine's own feed, signature and zip
#                    checks on all of them against LAUNCHER_UPDATER_PUBKEY
#   feed-dry-run <version>
#                    feed-tool, then sign and verify-feed with a throwaway key
#                    made here, for the PR dry run, which has no real key
#   overlay <url>    build pack-client-overlay (cimmeria-launcher-core) and pack
#                    crates/client-patches/overlay into overlay-out/; <url> is
#                    the release download base the manifest entry points at
#   paths            print the artifact paths
#
# PROFILE=release (default) or dev. Output goes under cargo's target dir
# (CARGO_TARGET_DIR if set, else target/). The desktop launcher is its own
# workspace, so it and the launch worker build into target/desktop; the two
# DLLs build into target/ itself. Release-only feed and overlay tools use
# the desktop graph and target/desktop/release-tools, independent of PROFILE.
#
# The Windows EXE embeds all three pinned Play pieces. The release stays a ZIP
# containing that EXE at its root; startup owns extraction and cache cleanup.
#
# WINDOWS_ARCH=x64 (default) or arm64 picks the zip name and the PE machine verify requires.
set -euo pipefail

PROFILE="${PROFILE:-release}"
TARGET_DIR="${CARGO_TARGET_DIR:-target}"
I686=i686-pc-windows-msvc
DESKTOP=crates/launcher/desktop
MANIFEST="$DESKTOP/Cargo.toml"
case "$PROFILE" in
  release) PROFILE_FLAG=(--release); PROFILE_DIR=release ;;
  dev) PROFILE_FLAG=(); PROFILE_DIR=debug ;;
  *) echo "PROFILE must be release or dev, got $PROFILE" >&2; exit 2 ;;
esac

DESKTOP_DIR="$TARGET_DIR/desktop"
WORKER="$DESKTOP_DIR/$I686/$PROFILE_DIR/cimmeria-launch-worker.exe"
PATCHES_DLL="$TARGET_DIR/$I686/$PROFILE_DIR/cimmeria_client_patches.dll"
TELEMETRY_DLL="$TARGET_DIR/$I686/$PROFILE_DIR/cimmeria_client_telemetry.dll"
STAGED="$DESKTOP/shell/resources/windows"
OUT="$DESKTOP_DIR/$PROFILE_DIR"
LAUNCHER="$OUT/cimmeria-launcher-desktop.exe"
# The release names (D-WA2). Players and docs link to each zip by this exact
# name on launcher-current; the updater offers whatever latest.json names.
WINDOWS_ARCH="${WINDOWS_ARCH:-x64}"
# <feed platform> <zip name> <PE machine of the launcher>
arch_row() {
  case "$1" in
    x64) echo "windows-x86_64 StargateWorlds-Launcher-windows-x64.zip 0x8664" ;;
    arm64) echo "windows-aarch64 StargateWorlds-Launcher-windows-arm64.zip 0xaa64" ;;
    *) echo "WINDOWS_ARCH must be x64 or arm64, got $1" >&2; return 2 ;;
  esac
}
ROW="$(arch_row "$WINDOWS_ARCH")" || exit 2
read -r _ ZIP_NAME LAUNCHER_MACHINE <<<"$ROW"
# Every zip one release feed signs and offers (D-WA4).
FEED_ARCHES=(x64 arm64)
ZIP="artifacts/$ZIP_NAME"
FEED="artifacts/latest.json"
# The macOS app's Install pieces: the archive worker for the host (x86-64)
# and the prerequisite worker for i686, both of the desktop workspace.
ARCHIVE_WORKER="$OUT/cimmeria-archive-worker.exe"
PREREQUISITE_WORKER="$DESKTOP_DIR/$I686/$PROFILE_DIR/cimmeria-prerequisite-worker.exe"
MAC_PIECES="artifacts/mac-pieces"
PLAY_PIECES="artifacts/play-pieces"
PACKER="$DESKTOP_DIR/release-tools/pack-client-overlay"
case "$(uname -s)" in MINGW*|MSYS*|CYGWIN*) PACKER="$PACKER.exe" ;; esac

# The staged file name of each piece and the build variable that pins it.
PIECES=(
  "cimmeria-launch-worker.exe CIMMERIA_LAUNCH_HELPER_SHA256"
  "cimmeria_client_patches.dll CIMMERIA_CLIENT_PATCHES_SHA256"
  "cimmeria_client_telemetry.dll CIMMERIA_CLIENT_TELEMETRY_SHA256"
)

# Text only a lab-bridge build of the telemetry DLL carries. Same literal as
# cimmeria_client_telemetry::LAB_BRIDGE_MARKER.
LAB_BRIDGE_MARKER="cimmeria-client-telemetry build flavour: lab-bridge"

die() { echo "::error::$*" >&2; exit 1; }
need() { [ -s "$1" ] || die "$1 was not built"; }
sha() { sha256sum "$1" | cut -d' ' -f1; }

# An absolute Windows path, for Windows tools (python) that do not read MSYS
# paths.
winpath() {
  local p="$1"
  case "$p" in /*|[A-Za-z]:*) ;; *) p="$PWD/$p" ;; esac
  if command -v cygpath >/dev/null; then cygpath -w "$p"; else echo "$p"; fi
}

# PE machine field: 0x14c = i386, 0x8664 = x86-64, 0xaa64 = Arm64.
pe_machine() {
  python -I - "$(winpath "$1")" <<'PY'
import struct, sys
d = open(sys.argv[1], "rb").read()
pe = struct.unpack_from("<I", d, 0x3C)[0]
assert d[pe:pe + 4] == b"PE\0\0", "not a PE image"
print(hex(struct.unpack_from("<H", d, pe + 4)[0]))
PY
}

# Return 0 when the file contains the given text, 1 when it does not. Anything
# else (an unreadable file, an empty needle, python failing) ends the build, so
# a "does not contain" check can never pass because the search did not run.
has_text() {
  [ -n "$2" ] || die "has_text: empty search text for $1"
  local rc=0
  python -I -c '
import sys
try:
    data = open(sys.argv[1], "rb").read()
except OSError as error:
    print(f"cannot read {sys.argv[1]}: {error}", file=sys.stderr)
    sys.exit(2)
sys.exit(0 if data.find(sys.argv[2].encode()) >= 0 else 1)
' "$(winpath "$1")" "$2" || rc=$?
  [ "$rc" -le 1 ] || die "could not search $1 (exit $rc)"
  return "$rc"
}

stage_helpers() {
  # Separate invocations: building the DLLs together would unify their
  # dependency features. The telemetry DLL is built with its
  # default features, never lab-bridge. The launch worker is a binary of the
  # desktop workspace's runtime-probe package.
  cargo build --locked --manifest-path "$MANIFEST" -p cimmeria-runtime-probe \
    --bin cimmeria-launch-worker "${PROFILE_FLAG[@]}" --target "$I686" --target-dir "$DESKTOP_DIR"
  cargo build --locked -p cimmeria-client-patches "${PROFILE_FLAG[@]}" --target "$I686"
  cargo build --locked -p cimmeria-client-telemetry "${PROFILE_FLAG[@]}" --target "$I686"
  need "$WORKER"; need "$PATCHES_DLL"; need "$TELEMETRY_DLL"
}

stage_stage() {
  need "$WORKER"; need "$PATCHES_DLL"; need "$TELEMETRY_DLL"
  local revision; revision="$(git rev-parse HEAD)"
  local kind file
  for pair in "launch $WORKER" "client-patches $PATCHES_DLL" "client-telemetry $TELEMETRY_DLL"; do
    read -r kind file <<<"$pair"
    python -I "$DESKTOP/tools/stage-helper.py" "$(winpath "$file")" \
      --kind "$kind" --sha256 "$(sha "$file")" --revision "$revision"
  done
}

# Print NAME=<sha256> for each staged piece.
pins() {
  local name var
  for pair in "${PIECES[@]}"; do
    read -r name var <<<"$pair"
    need "$STAGED/$name"
    echo "$var=$(sha "$STAGED/$name")"
  done
}

stage_launcher() {
  # A release carries its tag. Such a build with no manifest key cannot
  # verify any release, and says only "The release could not be verified".
  if [ -n "${CIMMERIA_LAUNCHER_TAG:-}" ] && [ -z "${LAUNCHER_MANIFEST_PUBKEY_HEX:-}" ]; then
    die "a tagged build needs LAUNCHER_MANIFEST_PUBKEY_HEX (the release manifest's public key)"
  fi
  npm ci --ignore-scripts --prefix "$DESKTOP/frontend"
  npm run build --prefix "$DESKTOP/frontend"
  local revision; revision="$(git rev-parse HEAD)"
  local pin
  while read -r pin; do
    echo "pinning $pin"
    export "${pin?}"
  done < <(pins)
  CIMMERIA_EMBED_PAYLOAD=1 CIMMERIA_DESKTOP_SOURCE_REVISION="$revision" \
  CIMMERIA_BUILD_GIT_SHA="${CIMMERIA_BUILD_GIT_SHA:-$revision}" \
  CIMMERIA_BUILD_BRANCH="${CIMMERIA_BUILD_BRANCH:-$(git rev-parse --abbrev-ref HEAD)}" \
    cargo build --locked --manifest-path "$MANIFEST" -p cimmeria-launcher-desktop \
      "${PROFILE_FLAG[@]}" --target-dir "$DESKTOP_DIR"
  need "$LAUNCHER"
}

stage_verify() {
  need "$LAUNCHER"
  [ "$(pe_machine "$LAUNCHER")" = "$LAUNCHER_MACHINE" ] || die "$LAUNCHER is not a Windows $WINDOWS_ARCH executable (PE machine $LAUNCHER_MACHINE)"
  local name var
  for pair in "${PIECES[@]}"; do
    read -r name var <<<"$pair"
    # tauri-build copies the bundled resources beside the executable, which
    # is where the launcher looks for them on Windows.
    need "$OUT/windows/$name"
    [ "$(pe_machine "$OUT/windows/$name")" = 0x14c ] || die "$OUT/windows/$name is not 32-bit"
    [ "$(sha "$OUT/windows/$name")" = "$(sha "$STAGED/$name")" ] \
      || die "$OUT/windows/$name is not the staged file the launcher was pinned to"
    # The digest is compiled in as text; a launcher built before the last
    # staging would refuse the file at Play.
    has_text "$LAUNCHER" "$(sha "$STAGED/$name")" \
      || die "the launcher is not pinned to this $name ($var)"
  done
  if has_text "$OUT/windows/cimmeria_client_telemetry.dll" "$LAB_BRIDGE_MARKER"; then
    die "the telemetry DLL is a lab-bridge build; players must get the build without it"
  fi
  if [ -n "${CIMMERIA_LAUNCHER_TAG:-}" ]; then
    has_text "$LAUNCHER" "$CIMMERIA_LAUNCHER_TAG" \
      || die "the launcher does not embed its release tag $CIMMERIA_LAUNCHER_TAG"
    echo "launcher embeds release tag $CIMMERIA_LAUNCHER_TAG"
  fi
  # A stamp that never reached the compile would leave the package version
  # (the updater compares against it) or a Disabled updater, silently.
  if [ -n "${CIMMERIA_LAUNCHER_VERSION:-}" ]; then
    has_text "$LAUNCHER" "$CIMMERIA_LAUNCHER_VERSION" \
      || die "the launcher does not embed its version $CIMMERIA_LAUNCHER_VERSION"
    echo "launcher embeds version $CIMMERIA_LAUNCHER_VERSION"
  fi
  if [ -n "${LAUNCHER_UPDATER_PUBKEY:-}" ]; then
    has_text "$LAUNCHER" "$LAUNCHER_UPDATER_PUBKEY" \
      || die "the launcher does not embed LAUNCHER_UPDATER_PUBKEY"
    echo "launcher embeds the updater public key"
  fi
  # Copy only the EXE to an empty folder: no nearby windows/ or graphics/.
  # Exercise cold extraction, reuse and repair without WebView2 or a game.
  python -I - "$(winpath "$LAUNCHER")" "$(winpath "$STAGED")" <<'PY'
import hashlib, pathlib, shutil, subprocess, sys, tempfile
names = ["cimmeria-launch-worker.exe", "cimmeria_client_patches.dll", "cimmeria_client_telemetry.dll"]
expected = {name: hashlib.sha256((pathlib.Path(sys.argv[2]) / name).read_bytes()).hexdigest() for name in names}
with tempfile.TemporaryDirectory(prefix="cimmeria-embedded-probe-") as temporary:
    root = pathlib.Path(temporary)
    exe = root / "launcher.exe"
    shutil.copyfile(sys.argv[1], exe)
    cache = root / "payloads"
    for attempt in range(3):
        subprocess.run([str(exe), "--verify-embedded-payload", str(cache)], check=True)
        versions = [entry for entry in cache.iterdir() if entry.is_dir()]
        if len(versions) != 1:
            raise SystemExit("expected one embedded payload version")
        windows = versions[0] / "windows"
        actual = {entry.name: hashlib.sha256(entry.read_bytes()).hexdigest() for entry in windows.iterdir()}
        if actual != expected:
            raise SystemExit("embedded bytes do not match trusted staged payload")
        if attempt == 1:
            (windows / names[0]).write_bytes(b"corrupt cache fixture")
print("single-EXE embedded payload: cold extraction, reuse and corrupt-cache repair passed")
PY
  echo "verified: self-contained Windows $WINDOWS_ARCH launcher with pinned 32-bit worker and DLLs"
}

stage_package() {
  need "$LAUNCHER"
  local root="artifacts/package-root"
  rm -rf "$root" "$ZIP" "$ZIP.sha256" "$ZIP.sig" "$FEED"
  mkdir -p "$root"
  cp "$LAUNCHER" "$root/"
  # The payload and frontend assets are embedded; users extract one EXE.
  # The executable sits at the zip's root, not in a folder: the self-update
  # swap (engine updater/apply/zip_swap.rs) refuses a zip without exactly one
  # root .exe. Files only, sorted, `/` separators.
  python -I - "$(winpath "$root")" "$(winpath "$ZIP")" <<'PY'
import os, sys, zipfile
root, out = sys.argv[1], sys.argv[2]
names = os.listdir(root)
if len(names) != 1 or not names[0].lower().endswith(".exe") or not os.path.isfile(os.path.join(root, names[0])):
    raise SystemExit("Windows release ZIP must contain exactly one root launcher EXE")
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for here, dirs, files in os.walk(root):
        dirs.sort()
        for name in sorted(files):
            path = os.path.join(here, name)
            z.write(path, os.path.relpath(path, root).replace(os.sep, "/"))
PY
  rm -rf "$root"
  need "$ZIP"
  printf '%s  %s\n' "$(sha "$ZIP")" "$ZIP_NAME" > "$ZIP.sha256"
  cat "$ZIP.sha256"
}

stage_mac_helpers() {
  cargo build --locked --manifest-path "$MANIFEST" -p cimmeria-launcher-engine \
    --bin cimmeria-archive-worker "${PROFILE_FLAG[@]}" --target-dir "$DESKTOP_DIR"
  cargo build --locked --manifest-path "$MANIFEST" -p cimmeria-runtime-probe \
    --bin cimmeria-prerequisite-worker "${PROFILE_FLAG[@]}" --target "$I686" --target-dir "$DESKTOP_DIR"
  need "$ARCHIVE_WORKER"; need "$PREREQUISITE_WORKER"
  [ "$(pe_machine "$ARCHIVE_WORKER")" = 0x8664 ] || die "$ARCHIVE_WORKER is not 64-bit"
  [ "$(pe_machine "$PREREQUISITE_WORKER")" = 0x14c ] || die "$PREREQUISITE_WORKER is not 32-bit"
}

# The three Play pieces are the staged files the Windows launcher was pinned
# to, so both platforms ship the same bytes from one build. The manifest is
# written with printf, not sha256sum, whose MSYS build marks names with `*`.
stage_mac_pieces() {
  need "$ARCHIVE_WORKER"; need "$PREREQUISITE_WORKER"
  local name var
  for pair in "${PIECES[@]}"; do
    read -r name var <<<"$pair"
    need "$STAGED/$name"
  done
  rm -rf "$MAC_PIECES"
  mkdir -p "$MAC_PIECES"
  cp "$ARCHIVE_WORKER" "$PREREQUISITE_WORKER" "$MAC_PIECES/"
  for pair in "${PIECES[@]}"; do
    read -r name var <<<"$pair"
    cp "$STAGED/$name" "$MAC_PIECES/"
  done
  local file
  for name in cimmeria-archive-worker.exe cimmeria-prerequisite-worker.exe \
    cimmeria-launch-worker.exe cimmeria_client_patches.dll cimmeria_client_telemetry.dll; do
    file="$MAC_PIECES/$name"
    need "$file"
    printf '%s  %s\n' "$(sha "$file")" "$name"
  done > "$MAC_PIECES/mac-pieces.sha256"
  cat "$MAC_PIECES/mac-pieces.sha256"
}

# The release builds the macOS pieces in their own job, off the Windows
# release's critical path. play-pieces hands that job the three staged Play
# pieces the Windows launcher was pinned to; play-pieces-in takes them back in,
# checked against the list's digest from the Windows job's output, a channel
# separate from the artifact store.
stage_play_pieces() {
  local name var
  rm -rf "$PLAY_PIECES"
  mkdir -p "$PLAY_PIECES"
  for pair in "${PIECES[@]}"; do
    read -r name var <<<"$pair"
    need "$STAGED/$name"
    cp "$STAGED/$name" "$PLAY_PIECES/"
    printf '%s  %s\n' "$(sha "$PLAY_PIECES/$name")" "$name"
  done > "$PLAY_PIECES/play-pieces.sha256"
  cat "$PLAY_PIECES/play-pieces.sha256"
}

stage_play_pieces_in() {
  local dir="${1:?play-pieces-in needs the artifact directory}" expected="${2:-}"
  [[ "$expected" =~ ^[0-9a-f]{64}$ ]] \
    || die "play-pieces-in needs the SHA-256 of play-pieces.sha256 from the Windows job, got '$expected'"
  local list="$dir/play-pieces.sha256"
  need "$list"
  [ "$(sha "$list")" = "$expected" ] || die "$list is not the one the Windows job wrote"
  [ "$(wc -l < "$list" | tr -d ' ')" -eq "${#PIECES[@]}" ] \
    || die "$list must list exactly ${#PIECES[@]} pieces"
  local name var digest
  mkdir -p "$STAGED"
  for pair in "${PIECES[@]}"; do
    read -r name var <<<"$pair"
    digest="$(awk -v n="$name" '$2 == n { print $1 }' "$list")"
    [[ "$digest" =~ ^[0-9a-f]{64}$ ]] || die "$list has no single digest for $name"
    need "$dir/$name"
    [ "$(sha "$dir/$name")" = "$digest" ] || die "$dir/$name is not the file the Windows job staged"
    cp "$dir/$name" "$STAGED/$name"
  done
  echo "took in the three Play pieces the Windows launcher was pinned to"
}

# Release-side tool using the launcher's own verification code, built without
# LLVM optimization in release-tools. Player binaries keep their release profile.
FEED_TOOL="$DESKTOP_DIR/release-tools/examples/release_feed"
case "$(uname -s)" in MINGW*|MSYS*|CYGWIN*) FEED_TOOL="$FEED_TOOL.exe" ;; esac

# Built in its own step, before any key is in the environment: compiling it
# runs build scripts and proc macros of its dependencies for the first time,
# and none of them may see the signing key.
stage_feed_tool() {
  cargo build --locked --profile release-tools --manifest-path "$MANIFEST" -p cimmeria-launcher-engine \
    --example release_feed --target-dir "$DESKTOP_DIR"
  need "$FEED_TOOL"
}

# Runs the already-built tool. No cargo here, so `sign` compiles nothing while
# the key is set.
release_feed() {
  need "$FEED_TOOL"
  "$FEED_TOOL" "$@"
}

stage_sign() {
  local version="${1:?sign needs the version}" base="${2:?sign needs the release download base URL}" notes="${3:-}"
  local arch platform name args=()
  for arch in "${FEED_ARCHES[@]}"; do
    read -r platform name _ <<<"$(arch_row "$arch")"
    need "artifacts/$name"
    args+=("$platform" "$(winpath "artifacts/$name")" "${base%/}/$name")
  done
  [ -n "${LAUNCHER_UPDATER_MINISIGN_KEY:-}" ] || die "sign needs LAUNCHER_UPDATER_MINISIGN_KEY"
  release_feed sign "$version" "$notes" "$(winpath artifacts)" "${args[@]}"
  for arch in "${FEED_ARCHES[@]}"; do
    read -r platform name _ <<<"$(arch_row "$arch")"
    need "artifacts/$name.sig"
  done
  need "$FEED"
}

stage_verify_feed() {
  local version="${1:?verify-feed needs the version}"
  [ -n "${LAUNCHER_UPDATER_PUBKEY:-}" ] || die "verify-feed needs LAUNCHER_UPDATER_PUBKEY"
  need "$FEED"
  local arch platform name args=()
  for arch in "${FEED_ARCHES[@]}"; do
    read -r platform name _ <<<"$(arch_row "$arch")"
    need "artifacts/$name"; need "artifacts/$name.sig"
    args+=("$platform" "$(winpath "artifacts/$name")" "$(winpath "artifacts/$name.sig")")
  done
  release_feed verify "$(winpath "$FEED")" "$LAUNCHER_UPDATER_PUBKEY" "$version" "${args[@]}"
}

stage_feed_dry_run() {
  local version="${1:?feed-dry-run needs the version}"
  stage_feed_tool
  local keys; keys="$(mktemp -d)"
  # Throwaway: made here, used once, deleted. Never a release key.
  export LAUNCHER_UPDATER_MINISIGN_PASSWORD="dry-run-$RANDOM$RANDOM"
  release_feed keygen "$(winpath "$keys")"
  LAUNCHER_UPDATER_MINISIGN_KEY="$(cat "$keys/secret.key")" \
    stage_sign "$version" \
    "https://github.com/SandboxServers/Cimmeria/releases/download/launcher-dry-run" \
    "Dry run $version"
  LAUNCHER_UPDATER_PUBKEY="$(cat "$keys/public.key")" stage_verify_feed "$version"
  rm -rf "$keys"
}

# The client-patches UI overlay, packed as a patch zip and its manifest entry.
# With no overlay committed the packer prints "nothing to pack" and writes
# nothing, which the release reads as "no overlay this time".
stage_overlay() {
  local base="${1:?overlay needs the release download base URL}"
  cargo build --locked --profile release-tools --manifest-path "$MANIFEST" \
    -p cimmeria-launcher-core --bin pack-client-overlay --target-dir "$DESKTOP_DIR"
  need "$PACKER"
  mkdir -p overlay-out
  "$PACKER" --overlay crates/client-patches/overlay --out-dir overlay-out --blob-base-url "$base"
  ls -l overlay-out
}

case "${1:-}" in
  helpers) stage_helpers ;;
  stage) stage_stage ;;
  launcher) stage_launcher ;;
  verify) stage_verify ;;
  package) stage_package ;;
  mac-helpers) stage_mac_helpers ;;
  mac-pieces) stage_mac_pieces ;;
  play-pieces) stage_play_pieces ;;
  play-pieces-in) shift; stage_play_pieces_in "$@" ;;
  feed-tool) stage_feed_tool ;;
  sign) shift; stage_sign "$@" ;;
  verify-feed) shift; stage_verify_feed "$@" ;;
  feed-dry-run) shift; stage_feed_dry_run "$@" ;;
  overlay) shift; stage_overlay "$@" ;;
  paths) printf '%s\n' "WORKER=$WORKER" "PATCHES_DLL=$PATCHES_DLL" "TELEMETRY_DLL=$TELEMETRY_DLL" "LAUNCHER=$LAUNCHER" "ARCHIVE_WORKER=$ARCHIVE_WORKER" "PREREQUISITE_WORKER=$PREREQUISITE_WORKER" "MAC_PIECES=$MAC_PIECES" "PLAY_PIECES=$PLAY_PIECES" "ZIP=$ZIP" "FEED=$FEED" "FEED_TOOL=$FEED_TOOL" "PACKER=$PACKER" "WINDOWS_ARCH=$WINDOWS_ARCH" "LAUNCHER_MACHINE=$LAUNCHER_MACHINE" ;;
  *) sed -n '2,72p' "$0" >&2; exit 2 ;;
esac
