# discord-service resume card

**State (2026-11-28):** design done. Nothing dispatched, and no worktree or branch exists yet.

**Goal:** a discord.js gateway service that runs one headless `claude -p` child per turn, needs no open Claude session, and has:

- memory in a SQLite store;
- a reviewed read-only permission policy (repo, tier-gated game folder, `readonly-tools.json`);
- the same JSONL queue and outbox as the orchestrator interface.

**Owner decisions (2026-11-28):** recorded in README § Decisions. D-DS1 (b) startup task, D-DS2 (a), D-DS3 (b) OAuth token, D-DS4 (a), D-DS5 (b) are owner choices. D-DS6, D-DS7, D-DS8 and D-DS19 stand by recommendation (owner may revise). Allowlist names: `lomiada1` and `Cadacious` (owner); no ids in docs.

**Blocked before wave 1:** the interim bridge PR (branch `tools/discord-bridge`, with `readonly-tools.json` and `test/readonly-tools.test.mjs`) must merge to main. Another session edits `watch.ps1`, so leave it alone.

**Next action:**

1. Ship the bridge branch `tools/discord-bridge` as its own PR. Open items: the canary rerun and the review fix pass.
2. Wave 1 of the service starts after it merges (D-DS17). `ops` creates `campaign/discord-service-w1` and the worktrees `ds-01` to `ds-06` and `ds-26`; dispatch wave 1 in one message, in the background.
3. DS-21 starts with the D-DS1 (b) probe task and falls back to (a) if it fails.

| Wave | Packets | Ships | Merge order |
|---|---|---|---|
| 1 Foundations | DS-01 to DS-06, DS-26 | one PR from `campaign/discord-service-w1` | DS-04, 01, 02, 05, 06, 26, 03 |
| 2 Memory | DS-07 to DS-12 | one PR from `-w2` | DS-07, 08, 11, 09, 10, 12 |
| 3 Persona and commands | DS-13 to DS-18 | one PR from `-w3` | DS-15, 13, 14, 17, 16, 18 |
| 4 Assembly | DS-19 to DS-22 | one PR from `-w4`; DS-20 branches after DS-19 | DS-19, 20, 22, 21 |
| 5 Migration | DS-23, DS-24; review; DS-25 | one PR, then the review PR, then DS-25 | DS-23, 24 |

**Gates:**

- DS-23 waits for owner UATs DS-U1 to DS-U6 and a day of unattended running.
- Owner UATs DS-U1 to DS-U9 never run on a worker.
- The canary (`node service/canary.mjs`) is owner-run.

**Files:** [README.md](README.md) is the ledger, findings and decisions. [work-packets.md](work-packets.md) holds the dispatch rules, the waves and contract C1 to C13. The packets are in [wave 1](packets-wave1.md) and [its part 2](packets-wave1-part2.md), [wave 2](packets-wave2.md), [wave 3](packets-wave3.md), [wave 4](packets-wave4.md) and [wave 5](packets-wave5.md).

**Reports:** `<worktree>\.claude\reports\discord-service\<packet>-<role>.md`. Copy anything worth keeping to `worknotes/` before a worktree is retired.
