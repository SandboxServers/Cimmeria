#!/usr/bin/env python3
"""Fail-fast HenType kernel gate for Cimmeria.

Discovers every ``*.ht`` file under ``crates/``, checks that the sibling
``.ht.lock`` and generated ``.rs`` exist, runs
``hentype check --strict-all --locked --agent-json``, and (unless
``--check-only``) rebuilds generated Rust into a temp file to catch drift
against the checked-in ``.rs``. No Cargo compile is required.

Usage
-----
    python tools/verify-kernels.py
    python tools/verify-kernels.py --check-only
    python tools/verify-kernels.py --json
    python tools/verify-kernels.py --hentype PATH

Exit status is 0 only when every discovered kernel passes
``--strict-all --locked`` and, unless ``--check-only`` is set, has zero
generated-Rust drift.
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
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
CRATES_DIR = REPO_ROOT / "crates"
DEFAULT_HENTYPE_WIN = Path(r"C:\code\hentype\.venv\Scripts\hentype.exe")
DEFAULT_HENTYPE_POSIX = Path("/code/hentype/.venv/bin/hentype")
PRELUDE = "crate::hentype_prelude"
SUBPROCESS_TIMEOUT_S = 180


@dataclass
class KernelResult:
    path: str
    ok: bool = False
    verified_scenes: int = 0
    z3_queries: int = 0
    seconds: float = 0.0
    drift: str = "n/a"
    check_exit: int | None = None
    diagnostics: list[dict[str, Any]] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)

    def to_json(self) -> dict[str, Any]:
        return {
            "path": self.path,
            "ok": self.ok,
            "verified_scenes": self.verified_scenes,
            "z3_queries": self.z3_queries,
            "seconds": round(self.seconds, 3),
            "drift": self.drift,
            "check_exit": self.check_exit,
            "diagnostics": self.diagnostics,
            "errors": self.errors,
        }


def configure_stdio() -> None:
    for stream in (sys.stdout, sys.stderr):
        reconfigure = getattr(stream, "reconfigure", None)
        if callable(reconfigure):
            try:
                reconfigure(encoding="utf-8", errors="replace")
            except (OSError, ValueError):
                pass


def resolve_hentype(explicit: str | None) -> Path:
    candidates: list[Path] = []
    if explicit:
        candidates.append(Path(explicit))
    env = os.environ.get("HENTYPE_BIN")
    if env:
        candidates.append(Path(env))
    which = shutil.which("hentype")
    if which:
        candidates.append(Path(which))
    candidates.append(DEFAULT_HENTYPE_WIN)
    candidates.append(DEFAULT_HENTYPE_POSIX)
    sibling_win = REPO_ROOT.parent / "hentype" / ".venv" / "Scripts" / "hentype.exe"
    sibling_posix = REPO_ROOT.parent / "hentype" / ".venv" / "bin" / "hentype"
    candidates.extend((sibling_win, sibling_posix))

    seen: set[str] = set()
    for candidate in candidates:
        key = str(candidate)
        if key in seen:
            continue
        seen.add(key)
        if candidate.is_file():
            return candidate.resolve()

    searched = ", ".join(str(p) for p in candidates)
    raise FileNotFoundError(
        "hentype executable not found. Pass --hentype PATH, set HENTYPE_BIN, "
        f"put hentype on PATH, or install it at {DEFAULT_HENTYPE_WIN}. "
        f"Searched: {searched}"
    )


def discover_kernels() -> list[Path]:
    if not CRATES_DIR.is_dir():
        raise FileNotFoundError(f"crates directory not found: {CRATES_DIR}")
    kernels = [p for p in CRATES_DIR.rglob("*.ht") if p.is_file()]
    kernels.sort(key=lambda p: p.relative_to(REPO_ROOT).as_posix())
    return kernels


def rel_posix(path: Path) -> str:
    return path.relative_to(REPO_ROOT).as_posix()


def lock_path_for(ht: Path) -> Path:
    return ht.with_name(ht.name + ".lock")


def rs_path_for(ht: Path) -> Path:
    return ht.with_suffix(".rs")


def normalize_newlines(text: str) -> str:
    return text.replace("\r\n", "\n").replace("\r", "\n")


def run_hentype(hentype: Path, args: list[str]) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [str(hentype), *args],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=SUBPROCESS_TIMEOUT_S,
        cwd=str(REPO_ROOT),
    )


def parse_agent_json(stdout: str) -> dict[str, Any] | None:
    text = stdout.strip()
    if not text:
        return None
    try:
        data = json.loads(text)
    except json.JSONDecodeError:
        start = text.find("{")
        end = text.rfind("}")
        if start < 0 or end <= start:
            return None
        try:
            data = json.loads(text[start : end + 1])
        except json.JSONDecodeError:
            return None
    return data if isinstance(data, dict) else None


def format_diagnostics(diagnostics: list[dict[str, Any]]) -> list[str]:
    lines: list[str] = []
    for diag in diagnostics:
        message = str(diag.get("message") or diag.get("class") or "diagnostic")
        lines.append(f"    {message}")
        counterexample = diag.get("counterexample") or {}
        if isinstance(counterexample, dict) and counterexample:
            rendered = ", ".join(f"{k}={v}" for k, v in counterexample.items())
            lines.append(f"      counterexample: {rendered}")
        hint = diag.get("safe_hint")
        if hint:
            lines.append(f"      safe_hint: {hint}")
    return lines


def check_kernel(hentype: Path, ht: Path, result: KernelResult) -> bool:
    proc = run_hentype(
        hentype,
        ["check", str(ht), "--strict-all", "--locked", "--agent-json"],
    )
    result.check_exit = proc.returncode
    report = parse_agent_json(proc.stdout)
    if report is None:
        detail = (proc.stderr or proc.stdout or "").strip() or "no output"
        result.errors.append(
            f"hentype check did not emit agent-json (exit {proc.returncode}): {detail}"
        )
        return False

    diagnostics = report.get("diagnostics") or []
    if isinstance(diagnostics, list):
        result.diagnostics = [d for d in diagnostics if isinstance(d, dict)]

    trust = report.get("trust_report") or {}
    verified = trust.get("verified_functions") or []
    if isinstance(verified, list):
        result.verified_scenes = len(verified)

    solver = report.get("solver_stats") or {}
    queries = solver.get("queries")
    if isinstance(queries, int):
        result.z3_queries = queries

    status = report.get("status")
    exit_code = report.get("exit_code", proc.returncode)
    if proc.returncode != 0 or exit_code != 0 or status != "verified":
        result.errors.append(
            f"hentype check --strict-all --locked failed "
            f"(status={status!r}, exit={exit_code})"
        )
        return False
    if result.diagnostics:
        result.errors.append("hentype check reported diagnostics on a verified kernel")
        return False
    return True


def drift_kernel(hentype: Path, ht: Path, rs: Path, result: KernelResult) -> bool:
    with tempfile.TemporaryDirectory(prefix="hentype-drift-") as tmp:
        out = Path(tmp) / (ht.stem + ".rs")
        proc = run_hentype(
            hentype,
            [
                "build",
                str(ht),
                "--strict-all",
                "--locked",
                "--emit-tests",
                "--no-rustc",
                "--prelude",
                PRELUDE,
                "-o",
                str(out),
            ],
        )
        if proc.returncode != 0 or not out.is_file():
            detail = (proc.stderr or proc.stdout or "").strip() or "no output"
            result.drift = "DRIFT"
            result.errors.append(
                f"hentype build --no-rustc failed (exit {proc.returncode}): {detail}"
            )
            return False
        generated = normalize_newlines(out.read_text(encoding="utf-8"))
        checked_in = normalize_newlines(rs.read_text(encoding="utf-8"))
        if generated != checked_in:
            result.drift = "DRIFT"
            result.errors.append(
                f"generated Rust drifted from checked-in {rel_posix(rs)}"
            )
            return False
        result.drift = "in-sync"
        return True


def verify_one(
    hentype: Path, ht: Path, *, check_only: bool
) -> KernelResult:
    started = time.perf_counter()
    result = KernelResult(path=rel_posix(ht), drift="skipped" if check_only else "n/a")
    lock = lock_path_for(ht)
    rs = rs_path_for(ht)

    if not lock.is_file():
        result.errors.append(f"missing sibling lockfile {rel_posix(lock)}")
    if not rs.is_file():
        result.errors.append(f"missing sibling generated Rust {rel_posix(rs)}")

    check_ok = False
    try:
        check_ok = check_kernel(hentype, ht, result)
    except subprocess.TimeoutExpired:
        result.errors.append(
            f"hentype check timed out after {SUBPROCESS_TIMEOUT_S}s"
        )
    except OSError as exc:
        result.errors.append(f"failed to run hentype check: {exc}")

    drift_ok = True
    if check_only:
        result.drift = "skipped"
    elif rs.is_file():
        try:
            drift_ok = drift_kernel(hentype, ht, rs, result)
        except subprocess.TimeoutExpired:
            result.drift = "DRIFT"
            drift_ok = False
            result.errors.append(
                f"hentype build timed out after {SUBPROCESS_TIMEOUT_S}s"
            )
        except OSError as exc:
            result.drift = "DRIFT"
            drift_ok = False
            result.errors.append(f"failed to run hentype build: {exc}")
    else:
        result.drift = "DRIFT"
        drift_ok = False

    siblings_ok = lock.is_file() and rs.is_file()
    result.ok = siblings_ok and check_ok and drift_ok
    result.seconds = time.perf_counter() - started
    return result


def print_table(results: list[KernelResult], total_s: float, *, check_only: bool) -> None:
    path_width = max([len("kernel")] + [len(r.path) for r in results] + [40])
    header = (
        f"{'kernel':<{path_width}}  {'scenes':>6}  {'z3':>5}  {'time':>7}  drift"
    )
    print(header)
    print("-" * len(header))
    for result in results:
        drift = result.drift
        if not result.ok and drift == "in-sync":
            drift = "FAIL"
        elif not result.ok and check_only:
            drift = "FAIL"
        print(
            f"{result.path:<{path_width}}  {result.verified_scenes:>6}  "
            f"{result.z3_queries:>5}  {result.seconds:>6.2f}s  {drift}"
        )
        if not result.ok:
            for err in result.errors:
                print(f"  error: {err}")
            for line in format_diagnostics(result.diagnostics):
                print(line)
    failed = sum(1 for r in results if not r.ok)
    print("-" * len(header))
    print(
        f"{len(results)} kernel(s), {failed} failed, "
        f"wall-clock {total_s:.2f}s"
        + (" (check-only)" if check_only else "")
    )


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description=(
            "Verify every Cimmeria HenType kernel with --strict-all --locked "
            "and optional generated-Rust drift detection. No Cargo required."
        )
    )
    parser.add_argument(
        "--check-only",
        action="store_true",
        help="skip generated-Rust drift rebuilds",
    )
    parser.add_argument(
        "--json",
        action="store_true",
        help="emit a machine-readable JSON summary on stdout",
    )
    parser.add_argument(
        "--hentype",
        metavar="PATH",
        help="path to the hentype executable",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    configure_stdio()
    args = parse_args(argv)
    started = time.perf_counter()

    try:
        hentype = resolve_hentype(args.hentype)
        kernels = discover_kernels()
    except FileNotFoundError as exc:
        if args.json:
            json.dump(
                {"ok": False, "error": str(exc), "kernels": []},
                sys.stdout,
                indent=2,
            )
            sys.stdout.write("\n")
        else:
            print(f"error: {exc}", file=sys.stderr)
        return 2

    if not kernels:
        message = f"no *.ht kernels found under {CRATES_DIR}"
        if args.json:
            json.dump(
                {"ok": False, "error": message, "kernels": []},
                sys.stdout,
                indent=2,
            )
            sys.stdout.write("\n")
        else:
            print(f"error: {message}", file=sys.stderr)
        return 2

    results = [
        verify_one(hentype, ht, check_only=args.check_only) for ht in kernels
    ]
    total_s = time.perf_counter() - started
    ok = all(r.ok for r in results)

    if args.json:
        payload = {
            "ok": ok,
            "check_only": bool(args.check_only),
            "hentype": str(hentype),
            "kernel_count": len(results),
            "failed": sum(1 for r in results if not r.ok),
            "total_seconds": round(total_s, 3),
            "kernels": [r.to_json() for r in results],
        }
        json.dump(payload, sys.stdout, indent=2)
        sys.stdout.write("\n")
    else:
        print("HenType kernel verification gate")
        print(f"hentype: {hentype}")
        print(f"mode: {'check-only' if args.check_only else 'check + drift'}")
        print()
        print_table(results, total_s, check_only=args.check_only)
        if ok:
            print("PASS: every kernel verified with zero drift" if not args.check_only
                  else "PASS: every kernel verified")
        else:
            print("FAIL: one or more kernels did not pass the gate")

    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
