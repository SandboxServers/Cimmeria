"""Event factory CLI: the Dispatcher and stage helpers that the Factory workflows run."""

from __future__ import annotations

import argparse
import importlib
import os
import sys
from collections.abc import Mapping
from types import ModuleType

import config

COMMANDS: dict[str, tuple[str, str]] = {
    "route": ("dispatcher_route", "run"),
    "admit": ("dispatcher_admit", "run"),
    "release": ("dispatcher_release", "run_release"),
    "sweep": ("dispatcher_release", "run_sweep"),
    "close": ("dispatcher_close", "run"),
    "sync-labels": ("sync_labels", "run"),
    "prepare": ("stage_prepare", "run"),
    "stub": ("stage_stub", "run"),
    "apply": ("stage_apply", "run"),
    "finish": ("aw_output", "run"),
    "lockguard": ("lockguard", "run"),
    "research": ("research", "run"),
    "loop-lint": ("loopguard", "run"),
    "breaker-check": ("breaker", "run"),
    "watchdog": ("watchdog", "run"),
}
NEEDS_GH = {"route", "admit", "release", "sweep", "close", "sync-labels", "prepare", "apply"}
CLIENTS: dict[str, tuple[str, str]] = {
    "breaker-check": ("gh_guard", "GhGuardCli"),
    "watchdog": ("gh_guard", "GhGuardCli"),
}


class _Missing(Exception):
    """A module the command needs does not exist yet; carries the name printed after command=."""

    def __init__(self, label: str) -> None:
        super().__init__(label)
        self.label = label


def build_parser() -> argparse.ArgumentParser:
    """The argument parser: one subcommand per entry of COMMANDS."""
    parser = argparse.ArgumentParser(prog="factory.py", description="Event factory CLI.")
    sub = parser.add_subparsers(dest="command", required=True)

    sub.add_parser("route", help="route a comment or label event")

    admit = sub.add_parser("admit", help="admit queued issues into free slots")
    admit.add_argument("--event-issue", type=int, default=None)
    admit.add_argument("--generation", type=int, default=0)

    release = sub.add_parser("release", help="release a finished run's slot")
    release.add_argument("--title", required=True)
    release.add_argument("--conclusion", required=True)
    release.add_argument("--run-url", default="")

    sub.add_parser("sweep", help="release slots whose runs have ended")

    close = sub.add_parser("close", help="close the issue of a merged pull request")
    close.add_argument("--pr", type=int, required=True)
    close.add_argument("--pr-body-file", required=True)
    close.add_argument("--head-ref", required=True)
    close.add_argument("--merged", choices=["true", "false"], required=True)
    close.add_argument("--same-repo", choices=["true", "false"], required=True)

    sync = sub.add_parser("sync-labels", help="compare the labels with labels.json")
    sync.add_argument("--apply", action="store_true")

    prepare = sub.add_parser("prepare", help="write the stage context")
    prepare.add_argument("--stage", required=True)
    prepare.add_argument("--issue", type=int, required=True)
    prepare.add_argument("--out", required=True)

    stub = sub.add_parser("stub", help="write the dry-run stage output")
    stub.add_argument("--stage", required=True)
    stub.add_argument("--out", required=True)

    apply = sub.add_parser("apply", help="apply a stage's proposals to the issue")
    apply.add_argument("--stage", required=True)
    apply.add_argument("--issue", type=int, required=True)
    apply.add_argument("--in", dest="in_dir", required=True)

    finish = sub.add_parser("finish", help="turn gh aw agent output into proposals and outcome")
    finish.add_argument("--stage", required=True)
    finish.add_argument("--issue", type=int, required=True)
    finish.add_argument("--artifact", required=True)
    finish.add_argument("--out", required=True)
    finish.add_argument("--agent-result", default="")
    finish.add_argument("--rate-limit", default="")
    finish.add_argument("--detection", default="")
    finish.add_argument("--detection-reason", default="")
    finish.add_argument("--aic", default="")

    lockguard = sub.add_parser("lockguard", help="check the compiled gh aw lock")
    lockguard.add_argument("--dir", default=".github/workflows")

    research = sub.add_parser("research", help="run a research probe on the workstation")
    research.add_argument("--issue", type=int, required=True)
    research.add_argument("--probe", required=True)
    research.add_argument("--context", required=True)
    research.add_argument("--out", required=True)

    loop_lint = sub.add_parser("loop-lint", help="check the workflow loop graph")
    loop_lint.add_argument("--root", default=None)

    breaker = sub.add_parser("breaker-check", help="check and trip the circuit breaker")
    breaker.add_argument("--latch-only", action="store_true")
    breaker.add_argument("--generation", type=int, default=0)
    breaker.add_argument("--reset-plan", action="store_true")

    sub.add_parser("watchdog", help="check that the factory is still alive")
    return parser


def main(argv: list[str] | None = None, env: Mapping[str, str] | None = None, gh=None) -> int:
    """Run one command; returns its exit code (2 when a module it needs does not exist yet)."""
    args = build_parser().parse_args(argv)
    settings = config.load_settings(os.environ if env is None else env)
    try:
        module_name, function = COMMANDS[args.command]
        module = _load(module_name, args.command)
        if gh is None and args.command in NEEDS_GH:
            gh = _load("gh", "gh").GhCli(settings.repo)
        if gh is None and args.command in CLIENTS:
            client_module, class_name = CLIENTS[args.command]
            gh = getattr(_load(client_module, client_module), class_name)(settings.repo)
        return getattr(module, function)(args, gh, settings)
    except _Missing as missing:
        print(f"status=error reason=not-implemented command={missing.label}")
        return 2


def _load(name: str, label: str) -> ModuleType:
    """Import a factory module; a module that does not exist yet raises _Missing(label)."""
    try:
        return importlib.import_module(name)
    except ModuleNotFoundError as exc:
        if exc.name != name:
            raise
        raise _Missing(label) from exc


if __name__ == "__main__":
    sys.exit(main())
