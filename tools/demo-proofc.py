#!/usr/bin/env python3
"""60-second live demo: why proofc kernels, contracts, and lockfiles matter.

Read-only against the Cimmeria tree. Temporary copies live in a
``tempfile.TemporaryDirectory`` and tracked files are never modified.

Acts
----
1. Verify every checked-in kernel with ``verify-kernels.py --check-only``.
2. Catch an i32 overflow that typical unit tests miss, with a Z3 counterexample.
3. Show ``.pf.lock`` + ``--locked`` blocking a weakened postcondition.
4. Show ``--strict-all`` / ``--deny-assumptions`` rejecting ``unchecked fn`` and ``assume``.

Usage
-----
    python tools/demo-proofc.py
    python tools/demo-proofc.py --proofc PATH
    python tools/demo-proofc.py --pause
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
TOOLS_DIR = Path(__file__).resolve().parent
VERIFY_SCRIPT = TOOLS_DIR / "verify-kernels.py"
STAT_KERNEL = REPO_ROOT / "crates" / "entity" / "src" / "stats" / "stat_kernel.pf"
STAT_LOCK = STAT_KERNEL.with_name(STAT_KERNEL.name + ".lock")
SUBPROCESS_TIMEOUT_S = 180


def configure_stdio() -> None:
    for stream in (sys.stdout, sys.stderr):
        reconfigure = getattr(stream, "reconfigure", None)
        if callable(reconfigure):
            try:
                reconfigure(encoding="utf-8", errors="replace")
            except (OSError, ValueError):
                pass


def resolve_proofc(explicit: str | None) -> Path:
    candidates: list[Path] = []
    if explicit:
        candidates.append(Path(explicit))
    env = os.environ.get("PROOFC_BIN")
    if env:
        candidates.append(Path(env))
    which = shutil.which("proofc")
    if which:
        candidates.append(Path(which))

    seen: set[str] = set()
    for candidate in candidates:
        key = str(candidate)
        if key in seen:
            continue
        seen.add(key)
        if candidate.is_file():
            return candidate.resolve()
    raise FileNotFoundError(
        "proofc executable not found. Pass --proofc PATH, set PROOFC_BIN, "
        "or put proofc on PATH."
    )


def banner(title: str) -> None:
    line = "=" * 72
    print()
    print(line)
    print(title)
    print(line)


def pause_if_needed(enabled: bool) -> None:
    if enabled and sys.stdin.isatty():
        try:
            input("[Enter] to continue...")
        except EOFError:
            pass


def run(
    args: list[str], *, cwd: Path | None = None
) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        args,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=SUBPROCESS_TIMEOUT_S,
        cwd=str(cwd or REPO_ROOT),
    )


def parse_agent_json(stdout: str) -> dict[str, Any]:
    text = stdout.strip()
    data = json.loads(text)
    if not isinstance(data, dict):
        raise ValueError("agent-json payload is not an object")
    return data


def print_diagnostics(report: dict[str, Any], *, want_class: str | None = None) -> None:
    diagnostics = report.get("diagnostics") or []
    shown = 0
    for diag in diagnostics:
        if not isinstance(diag, dict):
            continue
        if want_class and diag.get("class") != want_class:
            continue
        shown += 1
        print(f"  class:     {diag.get('class')} [{diag.get('code')}]")
        print(f"  function:  {diag.get('function')}")
        print(f"  message:   {diag.get('message')}")
        counterexample = diag.get("counterexample") or {}
        if isinstance(counterexample, dict) and counterexample:
            rendered = ", ".join(f"{k}={v}" for k, v in counterexample.items())
            print(f"  counterexample: {rendered}")
        hint = diag.get("safe_hint")
        if hint:
            print(f"  safe_hint: {hint}")
        print()
    if shown == 0:
        for diag in diagnostics:
            if isinstance(diag, dict):
                print(f"  {diag.get('message')}")


def classes_of(report: dict[str, Any]) -> set[str]:
    found: set[str] = set()
    for diag in report.get("diagnostics") or []:
        if isinstance(diag, dict) and diag.get("class"):
            found.add(str(diag["class"]))
    return found


def copy_kernel(tmpdir: Path, name: str, *, with_lock: bool) -> Path:
    dest = tmpdir / name
    dest.write_text(STAT_KERNEL.read_text(encoding="utf-8"), encoding="utf-8")
    if with_lock:
        dest.with_name(dest.name + ".lock").write_text(
            STAT_LOCK.read_text(encoding="utf-8"), encoding="utf-8"
        )
    return dest


def act1_verify_all(proofc: Path) -> bool:
    banner("Act 1 - Verify every Cimmeria kernel (no Cargo)")
    print("Z3 checks each kernel across the full i32/u32/u64 input space.")
    print("This is the same gate CI can run in a few seconds.")
    print()
    started = time.perf_counter()
    proc = run(
        [
            sys.executable,
            str(VERIFY_SCRIPT),
            "--check-only",
            "--proofc",
            str(proofc),
        ]
    )
    elapsed = time.perf_counter() - started
    sys.stdout.write(proc.stdout)
    if proc.stderr:
        sys.stderr.write(proc.stderr)
    print(f"Act 1 wall-clock: {elapsed:.2f}s")
    if proc.returncode != 0:
        print("Act 1 FAILED: kernel gate did not exit 0.")
        return False
    print("Act 1 PASSED.")
    return True


def act2_overflow(proofc: Path, tmpdir: Path) -> bool:
    banner("Act 2 - Catch an overflow unit tests usually miss")
    print("A typical test hits small deltas such as +1 or -5.")
    print("Z3 asks whether ANY i32 input can overflow `s.cur + delta`.")
    print()
    mutant = copy_kernel(tmpdir, "overflow_stat_kernel.pf", with_lock=False)
    source = mutant.read_text(encoding="utf-8")
    needle = "s.cur.saturating_add(delta)"
    if needle not in source:
        print(f"Act 2 FAILED: expected `{needle}` in stat_kernel.pf")
        return False
    mutant.write_text(source.replace(needle, "s.cur + delta", 1), encoding="utf-8")
    print(f"Mutated temp copy: {needle}  ->  s.cur + delta")

    started = time.perf_counter()
    proc = run([str(proofc), "check", str(mutant), "--agent-json"])
    elapsed = time.perf_counter() - started
    try:
        report = parse_agent_json(proc.stdout)
    except (json.JSONDecodeError, ValueError) as exc:
        print(f"Act 2 FAILED: could not parse agent-json ({exc})")
        print(proc.stdout)
        print(proc.stderr)
        return False

    print(f"proofc check finished in {elapsed:.2f}s (exit {proc.returncode})")
    print_diagnostics(report, want_class="OverflowRisk")
    classes = classes_of(report)
    if proc.returncode == 0 or "OverflowRisk" not in classes:
        print("Act 2 FAILED: expected OverflowRisk from the unchecked add.")
        print_diagnostics(report)
        return False
    print("Act 2 PASSED: Z3 produced a concrete overflowing input.")
    return True


def act3_lockfile(proofc: Path, tmpdir: Path) -> bool:
    banner("Act 3 - Lockfile blocks a weakened postcondition")
    print("Dropping `ensures result >= 0` on scale_stat_max still typechecks.")
    print("Without --locked the proof can pass. The lockfile refuses the weaken.")
    print()
    mutant = copy_kernel(tmpdir, "weak_stat_kernel.pf", with_lock=True)
    source = mutant.read_text(encoding="utf-8")
    needle = "    ensures result >= 0\n"
    if needle not in source.replace("\r\n", "\n"):
        # Accept either newline style from the checked-in file.
        normalized = source.replace("\r\n", "\n")
        if needle not in normalized:
            print("Act 3 FAILED: expected `ensures result >= 0` on scale_stat_max")
            return False
        source = normalized
    mutant.write_text(source.replace("\r\n", "\n").replace(needle, "", 1), encoding="utf-8")
    print("Mutated temp copy: removed `ensures result >= 0` from scale_stat_max")

    unlocked = run([str(proofc), "check", str(mutant), "--agent-json"])
    try:
        unlocked_report = parse_agent_json(unlocked.stdout)
    except (json.JSONDecodeError, ValueError) as exc:
        print(f"Act 3 FAILED: unlocked check did not emit JSON ({exc})")
        return False
    print(
        f"Unlocked check: status={unlocked_report.get('status')} "
        f"exit={unlocked.returncode}"
    )
    if unlocked.returncode != 0:
        print("Act 3 FAILED: weakened kernel should still verify without --locked.")
        print_diagnostics(unlocked_report)
        return False
    print("Without the lockfile, the weaker contract is accepted.")
    print()

    locked = run(
        [
            str(proofc),
            "check",
            str(mutant),
            "--strict-all",
            "--locked",
            "--agent-json",
        ]
    )
    try:
        locked_report = parse_agent_json(locked.stdout)
    except (json.JSONDecodeError, ValueError) as exc:
        print(f"Act 3 FAILED: locked check did not emit JSON ({exc})")
        return False
    print(f"Locked check: exit={locked.returncode}")
    print_diagnostics(locked_report, want_class="ContractChanged")
    if locked.returncode == 0 or "ContractChanged" not in classes_of(locked_report):
        print("Act 3 FAILED: expected ContractChanged [E208].")
        print_diagnostics(locked_report)
        return False
    print("Act 3 PASSED: ContractChanged [E208] blocked the weakened contract.")
    return True


def act4_escape_hatches(proofc: Path, tmpdir: Path) -> bool:
    banner("Act 4 - Reject unchecked fn / assume escape hatches")
    print("`unchecked fn` skips overflow proofs. `assume` is an unchecked assumption.")
    print("Cimmeria kernels must stay fully verified.")
    print()

    unchecked = copy_kernel(tmpdir, "unchecked_stat_kernel.pf", with_lock=True)
    unchecked.write_text(
        unchecked.read_text(encoding="utf-8")
        + "\nunchecked fn leaky_add(a: i32, b: i32) -> i32 {\n    a + b\n}\n",
        encoding="utf-8",
    )
    print("Injected unexported `unchecked fn leaky_add` into a temp copy.")
    unchecked_proc = run(
        [
            str(proofc),
            "check",
            str(unchecked),
            "--strict-all",
            "--locked",
            "--agent-json",
        ]
    )
    try:
        unchecked_report = parse_agent_json(unchecked_proc.stdout)
    except (json.JSONDecodeError, ValueError) as exc:
        print(f"Act 4 FAILED: unchecked check did not emit JSON ({exc})")
        return False
    print_diagnostics(unchecked_report, want_class="UncheckedForbidden")
    if unchecked_proc.returncode == 0 or "UncheckedForbidden" not in classes_of(unchecked_report):
        print("Act 4 FAILED: expected UncheckedForbidden [E209] under --strict-all.")
        print_diagnostics(unchecked_report)
        return False
    print("`--strict-all` rejected the unchecked fn with UncheckedForbidden [E209].")
    print()

    assumed = copy_kernel(tmpdir, "assume_stat_kernel.pf", with_lock=True)
    source = assumed.read_text(encoding="utf-8").replace("\r\n", "\n")
    needle = "    let prev: i32 = s.cur;\n"
    if needle not in source:
        print("Act 4 FAILED: expected change_stat body marker for assume injection")
        return False
    assumed.write_text(
        source.replace(
            needle,
            '    assume "trust me" true;\n' + needle,
            1,
        ),
        encoding="utf-8",
    )
    print('Injected `assume "trust me" true;` into change_stat.')
    # --strict-all rejects unchecked functions; assume needs --deny-assumptions.
    assumed_proc = run(
        [
            str(proofc),
            "check",
            str(assumed),
            "--strict-all",
            "--locked",
            "--deny-assumptions",
            "--agent-json",
        ]
    )
    try:
        assumed_report = parse_agent_json(assumed_proc.stdout)
    except (json.JSONDecodeError, ValueError) as exc:
        print(f"Act 4 FAILED: assume check did not emit JSON ({exc})")
        return False
    print_diagnostics(assumed_report, want_class="AssumptionForbidden")
    if assumed_proc.returncode == 0 or "AssumptionForbidden" not in classes_of(assumed_report):
        print("Act 4 FAILED: expected AssumptionForbidden [E210].")
        print_diagnostics(assumed_report)
        return False
    print("`--deny-assumptions` rejected the assumption with AssumptionForbidden [E210].")
    print("Act 4 PASSED.")
    return True


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Live proofc demo for Cimmeria kernels. Does not modify the repo."
    )
    parser.add_argument("--proofc", metavar="PATH", help="path to the proofc executable")
    parser.add_argument(
        "--pause",
        action="store_true",
        help="wait for Enter between acts when stdin is a TTY",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    configure_stdio()
    args = parse_args(argv)
    started = time.perf_counter()

    print("proofc + Cimmeria: 60-second kernel demo")
    print("Read-only: mutations run on temporary copies only.")

    try:
        proofc = resolve_proofc(args.proofc)
    except FileNotFoundError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 2

    if not VERIFY_SCRIPT.is_file():
        print(f"error: missing {VERIFY_SCRIPT}", file=sys.stderr)
        return 2
    if not STAT_KERNEL.is_file() or not STAT_LOCK.is_file():
        print(f"error: missing {STAT_KERNEL} or its lockfile", file=sys.stderr)
        return 2

    print(f"proofc: {proofc}")
    print(f"repo:    {REPO_ROOT}")

    results: list[tuple[str, bool]] = []
    with tempfile.TemporaryDirectory(prefix="proofc-demo-") as tmp:
        tmpdir = Path(tmp)
        ok1 = act1_verify_all(proofc)
        results.append(("Act 1 verify", ok1))
        pause_if_needed(args.pause)

        ok2 = act2_overflow(proofc, tmpdir)
        results.append(("Act 2 overflow", ok2))
        pause_if_needed(args.pause)

        ok3 = act3_lockfile(proofc, tmpdir)
        results.append(("Act 3 lockfile", ok3))
        pause_if_needed(args.pause)

        ok4 = act4_escape_hatches(proofc, tmpdir)
        results.append(("Act 4 escape hatches", ok4))

    elapsed = time.perf_counter() - started
    banner("Demo summary")
    all_ok = True
    for name, ok in results:
        status = "PASS" if ok else "FAIL"
        print(f"  {status}  {name}")
        all_ok = all_ok and ok
    print(f"Total wall-clock: {elapsed:.2f}s")
    if all_ok:
        print("Demo complete.")
        return 0
    print("Demo failed.")
    return 1


if __name__ == "__main__":
    sys.exit(main())
