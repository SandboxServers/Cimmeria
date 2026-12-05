# repo-split: resume card

- **State:** design v2 written 2026-12-05 after the owner's rulings (wiki as source of truth, everything public except secrets, translate-and-verify, lab evidence pages, the Guild Wars 1 model), then reconciled the same day with the verified [GW1 reference](gw1-wiki-reference.md) (README § Reconcile). No packets, no worktrees, nothing in flight.
- **Read first:** [README.md](README.md) (§ 7 phases, § 10 decisions), then [wiki-design.md](wiki-design.md) and [migration-verify.md](migration-verify.md).
- **Next action:** an architect slices Phase 0 (the in-repo lifecycle fence, about 5 packets, one PR each); it needs no open decision. Before slicing, ask ops for `git log --since=2026-11-01 -- docs/architecture docs/agents tools/build-lane` on origin/main.
- **Blocked on the owner:**
  - Phase 1 (platform) and Phase 4 (lab evidence): D17 engine, D18 hosting, D19 hostname and name, D20 licence, D22 edit policy, D23 reviewer roster.
  - Phase 5 (translate and verify): D11 Bible drafts, D14 ADR backfill, D21 promotion authority, D24 campaign raw files.
  - Phases 6-8: D3-D10, D12, D15, D16, D25.
- **Resolved:** D1, D2, D13 (owner ruling 2026-12-05).
- **Resolved 2026-12-05 (owner, by AskUserQuestion):** D18 hosting: Canasta on an isolated owner-run VM. D20 licence: CC BY-SA 4.0 for wiki text. D21 promotion: split authority as recommended (a rostered reviewer agent approves ordinary drafts; a human handles ADR status changes, archive moves of accepted or implemented pages, and the Main Page). README § 10 still lists these as open; fold the rulings in at the next README edit.
