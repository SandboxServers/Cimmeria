#!/usr/bin/env python3
"""Fail-fast proofc kernel gate for Cimmeria.

Discovers every ``*.pf`` file under ``crates/``, checks that the sibling
``.pf.lock`` and generated ``.rs`` exist, runs
``proofc check --strict-all --locked --deny-assumptions --agent-json``, and (unless
``--check-only``) rebuilds generated Rust into a temp file to catch drift
against the checked-in ``.rs`` and ``proofc_prelude.rs``. No Cargo compile is required.

A crate has one ``proofc_prelude.rs``, so every kernel in it must be built with
the same ``--prelude-rng`` mode: ``always`` if any of the crate's kernels uses
``Rng<T>``, else ``auto``, which leaves the random-number support out.

Usage
-----
    python tools/verify-kernels.py
    python tools/verify-kernels.py --check-only
    python tools/verify-kernels.py --json
    python tools/verify-kernels.py --jobs 2
    python tools/verify-kernels.py --proofc PATH

Exit status is 0 only when every discovered kernel passes
``--strict-all --locked`` and, unless ``--check-only`` is set, has zero
generated-Rust drift.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
CRATES_DIR = REPO_ROOT / "crates"
PRELUDE = "crate::proofc_prelude"
SUBPROCESS_TIMEOUT_S = 180


@dataclass
class KernelResult:
    path: str
    ok: bool = False
    verified_functions: int = 0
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
            "verified_functions": self.verified_functions,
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


def discover_kernels() -> list[Path]:
    if not CRATES_DIR.is_dir():
        raise FileNotFoundError(f"crates directory not found: {CRATES_DIR}")
    kernels = [p for p in CRATES_DIR.rglob("*.pf") if p.is_file()]
    kernels.sort(key=lambda p: p.relative_to(REPO_ROOT).as_posix())
    return kernels


def rel_posix(path: Path) -> str:
    return path.relative_to(REPO_ROOT).as_posix()


def lock_path_for(kernel: Path) -> Path:
    return kernel.with_name(kernel.name + ".lock")


def rs_path_for(kernel: Path) -> Path:
    return kernel.with_suffix(".rs")


def prelude_path_for(kernel: Path) -> Path:
    crate = kernel.relative_to(CRATES_DIR).parts[0]
    return CRATES_DIR / crate / "src" / "proofc_prelude.rs"


def prelude_rng_for(kernel: Path) -> str:
    """The ``--prelude-rng`` mode for the prelude of ``kernel``'s crate."""
    crate = kernel.relative_to(CRATES_DIR).parts[0]
    for source in (CRATES_DIR / crate).rglob("*.pf"):
        code = re.sub(r"//.*", "", source.read_text(encoding="utf-8"))
        if re.search(r"\bRng<", code):
            return "always"
    return "auto"


def find_orphans() -> list[Path]:
    """Artifacts whose `.pf` source is gone: nothing verifies them any more."""
    generated = [(p, p.with_suffix(".pf")) for p in CRATES_DIR.rglob("*_kernel.rs")]
    locks = [(p, p.with_suffix("")) for p in CRATES_DIR.rglob("*.pf.lock")]
    return sorted(p for p, source in generated + locks if not source.is_file())


def normalize_newlines(text: str) -> str:
    return text.replace("\r\n", "\n").replace("\r", "\n")


def run_proofc(proofc: Path, args: list[str]) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [str(proofc), *args],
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


def check_kernel(proofc: Path, kernel: Path, result: KernelResult) -> bool:
    proc = run_proofc(
        proofc,
        ["check", str(kernel), "--strict-all", "--locked", "--deny-assumptions", "--agent-json"],
    )
    result.check_exit = proc.returncode
    report = parse_agent_json(proc.stdout)
    if report is None:
        detail = (proc.stderr or proc.stdout or "").strip() or "no output"
        result.errors.append(
            f"proofc check did not emit agent-json (exit {proc.returncode}): {detail}"
        )
        return False

    diagnostics = report.get("diagnostics") or []
    if isinstance(diagnostics, list):
        result.diagnostics = [d for d in diagnostics if isinstance(d, dict)]

    trust = report.get("trust_report") or {}
    verified = trust.get("verified_functions") or []
    if isinstance(verified, list):
        result.verified_functions = len(verified)

    solver = report.get("solver_stats") or {}
    queries = solver.get("queries")
    if isinstance(queries, int):
        result.z3_queries = queries

    status = report.get("status")
    exit_code = report.get("exit_code", proc.returncode)
    if proc.returncode != 0 or exit_code != 0 or status != "verified":
        result.errors.append(
            "proofc check --strict-all --locked --deny-assumptions failed "
            f"(status={status!r}, exit={exit_code})"
        )
        return False
    if result.diagnostics:
        result.errors.append("proofc check reported diagnostics on a verified kernel")
        return False
    return True


def drift_kernel(proofc: Path, kernel: Path, rs: Path, result: KernelResult) -> bool:
    with tempfile.TemporaryDirectory(prefix="proofc-drift-") as tmp:
        out = Path(tmp) / (kernel.stem + ".rs")
        prelude_out = Path(tmp) / "proofc_prelude.rs"
        proc = run_proofc(
            proofc,
            [
                "build",
                str(kernel),
                "--strict-all",
                "--locked",
                "--deny-assumptions",
                "--emit-tests",
                "--no-rustc",
                "--prelude",
                PRELUDE,
                "--prelude-out",
                str(prelude_out),
                "--prelude-rng",
                prelude_rng_for(kernel),
                "-o",
                str(out),
            ],
        )
        if proc.returncode != 0 or not out.is_file():
            detail = (proc.stderr or proc.stdout or "").strip() or "no output"
            result.drift = "DRIFT"
            result.errors.append(
                f"proofc build --no-rustc failed (exit {proc.returncode}): {detail}"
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
        prelude = prelude_path_for(kernel)
        if not prelude.is_file():
            result.drift = "DRIFT"
            result.errors.append(f"missing shared prelude {rel_posix(prelude)}")
            return False
        if normalize_newlines(prelude_out.read_text(encoding="utf-8")) != normalize_newlines(
            prelude.read_text(encoding="utf-8")
        ):
            result.drift = "DRIFT"
            result.errors.append(f"shared prelude drifted: {rel_posix(prelude)}")
            return False
        result.drift = "in-sync"
        return True


def verify_one(
    proofc: Path, kernel: Path, *, check_only: bool
) -> KernelResult:
    started = time.perf_counter()
    result = KernelResult(path=rel_posix(kernel), drift="skipped" if check_only else "n/a")
    lock = lock_path_for(kernel)
    rs = rs_path_for(kernel)

    if not lock.is_file():
        result.errors.append(f"missing sibling lockfile {rel_posix(lock)}")
    if not rs.is_file():
        result.errors.append(f"missing sibling generated Rust {rel_posix(rs)}")

    check_ok = False
    try:
        check_ok = check_kernel(proofc, kernel, result)
    except subprocess.TimeoutExpired:
        result.errors.append(
            f"proofc check timed out after {SUBPROCESS_TIMEOUT_S}s"
        )
    except OSError as exc:
        result.errors.append(f"failed to run proofc check: {exc}")

    drift_ok = True
    if check_only:
        result.drift = "skipped"
    elif rs.is_file():
        try:
            drift_ok = drift_kernel(proofc, kernel, rs, result)
        except subprocess.TimeoutExpired:
            result.drift = "DRIFT"
            drift_ok = False
            result.errors.append(
                f"proofc build timed out after {SUBPROCESS_TIMEOUT_S}s"
            )
        except OSError as exc:
            result.drift = "DRIFT"
            drift_ok = False
            result.errors.append(f"failed to run proofc build: {exc}")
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
        f"{'kernel':<{path_width}}  {'fns':>6}  {'z3':>5}  {'time':>7}  drift"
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
            f"{result.path:<{path_width}}  {result.verified_functions:>6}  "
            f"{result.z3_queries:>5}  {result.seconds:>6.2f}s  {drift}"
        )
        if not result.ok:
            for err in result.errors:
                print(f"  error: {err}")
            for line in format_diagnostics(result.diagnostics):
                print(line)
    failed = sum(1 for r in results if not r.ok)
    print("-" * len(header))
    functions = sum(r.verified_functions for r in results)
    queries = sum(r.z3_queries for r in results)
    print(
        f"{len(results)} kernel(s), {functions} function(s), {queries} Z3 checks, {failed} failed, "
        f"wall-clock {total_s:.2f}s"
        + (" (check-only)" if check_only else "")
    )


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description=(
            "Verify every Cimmeria proofc kernel with --strict-all --locked --deny-assumptions "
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
        "--proofc",
        metavar="PATH",
        help="path to the proofc executable",
    )
    parser.add_argument(
        "--jobs",
        type=int,
        default=min(4, os.cpu_count() or 1),
        metavar="N",
        help="kernels to verify at once (default: up to 4)",
    )
    args = parser.parse_args(argv)
    if args.jobs < 1:
        parser.error("--jobs must be at least 1")
    return args


def main(argv: list[str] | None = None) -> int:
    configure_stdio()
    args = parse_args(argv)
    started = time.perf_counter()

    try:
        proofc = resolve_proofc(args.proofc)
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

    orphans = find_orphans()
    if not kernels or orphans:
        message = (
            "no .pf source for: " + ", ".join(rel_posix(p) for p in orphans)
            if orphans
            else f"no *.pf kernels found under {CRATES_DIR}"
        )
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

    # Each kernel is its own proofc process, so threads only wait on them.
    with ThreadPoolExecutor(max_workers=args.jobs) as pool:
        results = list(
            pool.map(lambda k: verify_one(proofc, k, check_only=args.check_only), kernels)
        )
    total_s = time.perf_counter() - started
    ok = all(r.ok for r in results)

    if args.json:
        payload = {
            "ok": ok,
            "check_only": bool(args.check_only),
            "proofc": str(proofc),
            "kernel_count": len(results),
            "failed": sum(1 for r in results if not r.ok),
            "total_seconds": round(total_s, 3),
            "kernels": [r.to_json() for r in results],
        }
        json.dump(payload, sys.stdout, indent=2)
        sys.stdout.write("\n")
    else:
        print("proofc kernel verification gate")
        print(f"proofc: {proofc}")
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
