"""Release Python runs isolated (`-I`): a new file beside a script, or in the checkout root, is never imported.

Without `-I`, Python puts the script's folder (or, for `-` and `-c`, the working
directory) first on sys.path, so an added `hashlib.py` would run in the release
build and could defeat the digest check. `-P` is not enough: the Linux build runs
on ubuntu-22.04, whose Python 3.10 does not have it.
"""
import hashlib
import os
from pathlib import Path
import re
import shutil
import struct
import subprocess
import sys
import tempfile
import unittest
import zipfile

ROOT = Path(__file__).resolve().parents[2]
SCRIPTS = "tools/launcher-release"
HELPER = "crates/launcher/desktop/tools/stage-helper.py"
STAGED = "crates/launcher/desktop/shell/resources/windows"
# Python calls in each script a release job runs. test-release-scripts.sh is left
# out: only PR checks run it, and the test it starts imports release_identity.py.
CALLS = {"build-desktop.sh": 5, "build-desktop-linux.sh": 1, "build-desktop-macos.sh": 2,
         "publish.sh": 2, "stamp.sh": 1}
PYTHON = re.compile(r"(?<![\w./-])python3?(?=\s)(.*)")
SHADOWED = ["argparse", "hashlib", "json", "pathlib", "re", "struct", "tempfile", "zipfile"]
DESKTOP_I686 = "target/desktop/i686-pc-windows-msvc/release"
ROOT_I686 = "target/i686-pc-windows-msvc/release"
# Staged file name: (the folder build-desktop.sh builds it in, PE characteristics).
WINDOWS_PIECES = {"cimmeria-launch-worker.exe": (DESKTOP_I686, 0),
                  "cimmeria_client_patches.dll": (ROOT_I686, 0x2000),
                  "cimmeria_client_telemetry.dll": (ROOT_I686, 0x2000)}
LINUX_PIECES = {**WINDOWS_PIECES, "cimmeria-prerequisite-worker.exe": (DESKTOP_I686, 0)}


def python_calls(text):
    """What follows `python` or `python3` on each line that is not a comment."""
    lines = [line for line in text.splitlines() if not line.lstrip().startswith("#")]
    return [match[1] for line in lines for match in PYTHON.finditer(line)]


def pe(flags):
    data = bytearray(512)
    data[:2] = b"MZ"
    struct.pack_into("<I", data, 60, 128)
    data[128:132] = b"PE\0\0"
    struct.pack_into("<H", data, 132, 0x14C)
    struct.pack_into("<H", data, 150, flags)
    struct.pack_into("<H", data, 152, 0x10B)
    return bytes(data)


class EveryReleaseCallIsIsolated(unittest.TestCase):
    def test_each_python_call_passes_the_isolated_flag_first(self):
        for name, count in CALLS.items():
            calls = python_calls((ROOT / SCRIPTS / name).read_text(encoding="utf-8"))
            self.assertEqual(len(calls), count, f"{name}: update CALLS when a call is added or removed")
            for call in calls:
                self.assertTrue(call.startswith(" -I "), f"{name}: python{call}")

    def test_no_other_release_script_calls_python(self):
        for script in (ROOT / SCRIPTS).glob("*.sh"):
            if script.name not in CALLS and script.name != "test-release-scripts.sh":
                self.assertEqual(python_calls(script.read_text(encoding="utf-8")), [], script.name)


@unittest.skipUnless(sys.platform == "linux", "runs the release scripts with the Linux shell tools")
class PlantedModulesAreNotImported(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.tree = Path(temporary.name) / "checkout"
        for name in [f"{SCRIPTS}/build-desktop.sh", f"{SCRIPTS}/build-desktop-linux.sh", HELPER]:
            (self.tree / name).parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(ROOT / name, self.tree / name)
        for folder in [self.tree, (self.tree / HELPER).parent]:
            for module in SHADOWED:
                (folder / f"{module}.py").write_text("raise SystemExit('planted module ran: ' + __file__)\n")
        tools = Path(temporary.name) / "bin"
        tools.mkdir()
        python = f'exec "{sys.executable}" "$@"'
        for name, body in [("python", python), ("python3", python), ("git", f"echo {'a' * 40}")]:
            (tools / name).write_text(f"#!/bin/sh\n{body}\n")
            (tools / name).chmod(0o755)
        self.env = {"PATH": f"{tools}:{os.environ['PATH']}", "HOME": temporary.name}

    def run_script(self, name, *args):
        done = subprocess.run(["bash", f"{SCRIPTS}/{name}", *args], cwd=self.tree, env=self.env,
                              capture_output=True, text=True)
        self.assertEqual(done.returncode, 0, done.stdout + done.stderr)

    def write(self, path, data):
        path = self.tree / path
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)

    def assert_staged(self, pieces):
        for name, (_, flags) in pieces.items():
            self.assertEqual((self.tree / STAGED / name).read_bytes(), pe(flags), name)

    def test_windows_stage_uses_the_real_modules(self):
        for name, (folder, flags) in WINDOWS_PIECES.items():
            self.write(f"{folder}/{name}", pe(flags))
        self.run_script("build-desktop.sh", "stage")
        self.assert_staged(WINDOWS_PIECES)

    def test_linux_pieces_uses_the_real_modules(self):
        listing = ""
        for name, (_, flags) in LINUX_PIECES.items():
            self.write(f"pieces/{name}", pe(flags))
            listing += f"{hashlib.sha256(pe(flags)).hexdigest()}  {name}\n"
        self.write("pieces/mac-pieces.sha256", listing.encode())
        self.run_script("build-desktop-linux.sh", "pieces", "pieces", hashlib.sha256(listing.encode()).hexdigest())
        self.assert_staged(LINUX_PIECES)

    def test_package_ignores_modules_in_the_working_directory(self):
        self.write("target/desktop/release/cimmeria-launcher-desktop.exe", b"launcher fixture")
        self.run_script("build-desktop.sh", "package")
        with zipfile.ZipFile(self.tree / "artifacts/StargateWorlds-Launcher-windows-x64.zip") as archive:
            self.assertEqual(archive.read("cimmeria-launcher-desktop.exe"), b"launcher fixture")


if __name__ == "__main__":
    unittest.main()
