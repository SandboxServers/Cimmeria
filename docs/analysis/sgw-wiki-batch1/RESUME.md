# SGW wiki batch 1: resume card

**State (2026-12-05):** designed, nothing dispatched. Ledger: [README.md](README.md). Packets: [work-packets.md](work-packets.md) (rules R1-R11, contract C1-C9, WB-01..WB-10) and [work-packets-p0-p1.md](work-packets-p0-p1.md) (C10, WB-11..WB-25).

**Design branch:** `docs/sgw-wiki-batch1`, worktree `.claude/worktrees/sgw-wiki-batch1` (PR #2234).

## Next action

1. Owner: D-WB1 and D-WB21 are done (the empty repo `SandboxServers/cimmeria-wiki` exists). D-WB22 (plain `git` and `gh`, first commit on `main`) is the orchestrator default; the owner may override. D-WB15's confirmations (D-W13/D-W14, D-W19, D-IA3) can wait until wave 3.
2. Dispatch WB-24 at once (Ready, docs-only, ships alone).
3. WB-01 makes the first commit on `main` of the wiki repo, then `sgw-wiki/wave1` is cut for WB-02..WB-05, which merge after WB-01.
4. D-WB2 (cosign keyless identity) is needed before wave 3 closes; ask it with the wave 3 questions.

## Waves

| Wave | Packets | Ships as | Blocked on |
|---|---|---|---|
| 1 | WB-01..05 | one PR from `sgw-wiki/wave1` | D-WB21 (repo exists) |
| 2 | WB-06..10 | one PR from `sgw-wiki/wave2` | wave 1 |
| 3 | WB-11..16 | one PR from `sgw-wiki/wave3` | wave 2; D-WB15 for WB-11, WB-13 |
| 4 | WB-17..22 (WB-18a, WB-18b) | one PR from `sgw-wiki/wave4` | wave 3; D-WB15 for WB-17..19; WB-21 conditional |
| - | WB-23 | D (one Cimmeria PR: dossier pointer) | D-WB21, WB-22 |
| - | WB-25 | D (docs PR) | none |
| - | WB-24 | own docs PR | none |

## Standing rules

- Throwaway local stack only: no DNS, colo, node3, VM, lab or live wiki writes.
- Prototype evidence goes to `evidence/p0/` or `evidence/p1/` and never satisfies a launch gate.
- At most three stacks running at once; one worktree per packet.
- The repo-slimming hold covers every open campaign, NPC Combat first. The wiki and slimming work never block NPC Combat or Worldforge (WB-25).
- D-WB3 (owner): packet approvals are hash-only, no signing; the publisher approval stays CI-signed. WB-24 carries the dossier edits.

## Packets in flight

None.
