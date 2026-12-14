# NPC combat master: Addendum 7 ledger (NM-L07a)

> **Type:** reference. **Audience:** the orchestrator, packet coders, the owner. **Last updated:** 2026-12-08 (owner answers D-NM89, D-NM91, D-NM95; D-NM98 raised); before that 2026-12-07 at the A7-0 merges. **Companions:** [addendum-7-disposition.md](addendum-7-disposition.md) (every finding with its fix route), [addendum-7-gate.md](addendum-7-gate.md) (decisions D-NM89..D-NM97, the 20-item gate), [work-packets-ad7.md](work-packets-ad7.md), [registry/implementation-matrix.md](registry/implementation-matrix.md), [RESUME.md](RESUME.md).

Labels as in [work-packets-ad7.md R8](work-packets-ad7.md): OBSERVED (a record or a player report, quoted), INFERRED (a reading of evidence, not proven), UNRESOLVED (no evidence yet). Nothing here is upgraded from one label to a stronger one. Player observations stay observations.

## 1. Correction: what was tested live

Earlier ledger text says nothing was tested live. That is wrong for A6. **OBSERVED:** Addendum 7 reports a player UAT on 2026-12-07 of release `v2026-12-07.1` (commit `ecb15108abde04135d685b95549bab196f053797`, final included PR #2296). Its verdict is FAIL (disposition row 3). The A6 packets themselves are still TEST ONLY / NOT TESTED LIVE in the sense that no lab run graded them; the release was exercised by a player, and the client observations in § 3 are what that session saw. **No automated test replaces a failed client observation.** The image digest and labels are recorded in [worknotes/nm-u00-dec7-log-pull.md](worknotes/nm-u00-dec7-log-pull.md). The DB rebuild time and the launcher manifest are not available; they are not guessed here.

## 2. Packet status (merged since #2296)

| Packet | PR | Packet | PR |
|---|---|---|---|
| NM-U00 | #2310 | NM-U10 | #2301 |
| NM-U00b | #2311 | NM-U14 | #2309 |
| NM-U01 | #2303 | NM-U16 | #2312 |
| NM-U02 | #2308 | NM-U16a | #2313 |
| NM-U04 | #2304 | NM-U18 | #2305 |
| NM-U05 | #2306 | NM-O06l | #2300 |
| NM-U06 | #2307 | A6 ledger | #2297, #2314 |
| NM-U07 | #2302 | NM-U09 | #2299 |

All are docs, worknotes, tests or analysis merged on main; each is TEST ONLY / NOT TESTED LIVE. NM-U03 merged as #2317; NM-U17 is superseded by NM-J24 (#2323, D-NM100); NM-U16 and NM-U16a are merged; D-NM91 answered 2026-12-08.

## 3. Findings and leads

The per-observation rows (4.1a to 5p, 100+ ids) are in [addendum-7-disposition.md § 2](addendum-7-disposition.md); each carries Kind, fix route and packet. This table is the status roll-up with the evidence pointer.

Working or improved items are credited, kept and promote nothing: [addendum-7-disposition.md § 3](addendum-7-disposition.md#3-credited-not-promoted); each becomes a regression-register row once that register exists (NM-L07b).

| Finding | Label | Status | Evidence |
|---|---|---|---|
| Jaffa staff melee no longer reliable (4.3h), release-critical | OBSERVED (player); cause UNRESOLVED | H1..H6 bisect `7200913f7..ecb15108a`; U01 and U02 merged; D-NM89 answered 2026-12-08 (melee only inside reach); NM-U03 merged as #2317 (TEST ONLY / NOT TESTED LIVE) | [worknotes/nm-u01-jaffa-melee.md](worknotes/nm-u01-jaffa-melee.md), [nm-u02](worknotes/nm-u02-jaffa-melee-mix.md); U01-F1: no server change lowers 710 frequency (CURRENT CIMMERIA IMPLEMENTATION) |
| Staff Auto Attack (584) casts carry the 1644 / 3154 presentation, and may interrupt a 710 swing | server send STRONGLY INFERRED (U02 rows); client effect UNRESOLVED (H2, U01-F3) | Not reproduced in a client; H1 (cadence, U01-F2) and H2 are separate hypotheses | [nm-u01](worknotes/nm-u01-jaffa-melee.md) U01-F2, U01-F3; [nm-u02](worknotes/nm-u02-jaffa-melee-mix.md) |
| Titan motionless (4.12a), critical | OBSERVED (player); which spawn UNRESOLVED | Titan 79 never aggroed: U06 candidates UNRESOLVED (template 79 spawns 13306 and 14320 both sent nothing; lineup spawn 14030 is a STRONGLY INFERRED third candidate) | [worknotes/nm-u06-titan-lifecycle.md](worknotes/nm-u06-titan-lifecycle.md) (F1, F2), [nm-u00-dec7-log-pull.md](worknotes/nm-u00-dec7-log-pull.md) (U00-F2) |
| ScavDog: no hit reaction, drool gone, combat-log name missing (4.2e to 4.2i) | OBSERVED; causes UNRESOLVED | U04 and U05 merged (traces); fixes follow | [nm-u04](worknotes/nm-u04-scavdog-server.md), [nm-u05](worknotes/nm-u05-scavdog-drool-sound.md) |
| Drone and Fighter remain standing after death (4.1d, 4.1e, 4.6e, 5k) | OBSERVED; Drone 81 chain STRONGLY INFERRED (U07-F1), Fighter 78 cause UNRESOLVED (U07-F5) | U07 merged; no server route found (U07-F4, F7); Drone: NM-K08 and OD-5; Fighter: a new K packet after NM-V16; NM-U08 only records "no server route" | [nm-u07](worknotes/nm-u07-drone-fighter-death.md) |
| Ashrak: underwear, A-pose, Health, no disengage (4.15b..h) | OBSERVED; causes UNRESOLVED | U09 and U10 merged; D-NM92 and D-NM93 with the owner | [nm-u09](worknotes/nm-u09-ashrak-leash.md), design/ashrak-reconstruction-proposal.md |
| Ashrak cover loop (session lead) | UNRESOLVED | A session report; no evidence pointer in the repo | none yet |
| No-op LMG Auto Attack Damage effect (session lead) | UNRESOLVED | A session report; no evidence pointer in the repo; see § 4 | none yet |
| Bull Jaffa rally gesture (4.4a) | OBSERVED; cause UNRESOLVED | U14 merged | [nm-u14](worknotes/nm-u14-bull-jaffa.md) |
| Rotation slow and stepped (4.2j, 4.5b, 5a, 5b) | OBSERVED; method ARCHITECT RULING | U16 and U16a merged; D-NM91 answered 2026-12-08 (per-body values); U17 superseded by NM-J24 (#2323) | [nm-u16-rotation](worknotes/nm-u16-rotation.md), [nm-u16-ruling](worknotes/nm-u16-ruling.md) |
| Attack, sound and damage out of sync (4.3b, 5g) | OBSERVED | U18 merged (execution model) | [nm-u18](worknotes/nm-u18-execution-model.md) |
| Round Robin deal index restarts at 0 per corpse (with a stable group and one item per corpse the lowest player id gets every item); not observed on Dec 7 | CURRENT CIMMERIA IMPLEMENTATION | O06l proposal merged; D-NM74 with the owner | design/round-robin-rotation.md |
| Missing sounds, hit reactions, attack animations on organic, rooted and mechanical bodies | OBSERVED; causes UNRESOLVED | Waves B and D; no packet merged | disposition § 2 |
| No combat music (5p) | OBSERVED; default-off, not a regression | D-NM95 answered 2026-12-08 (default on); configuration D-NM98 with the owner; D-NM98 (d) answered 2026-12-12 (on by default, off switch); NM-U63 unblocked once its re-spec § 4.15 is written; NM-U11 and U12 follow D-NM92 and D-NM93 (answered 2026-12-12) | disposition row 19 |

The deployment-identity and log pulls are [nm-u00-dec7-log-pull.md](worknotes/nm-u00-dec7-log-pull.md) and [nm-u00b-dec7-log-pull-2.md](worknotes/nm-u00b-dec7-log-pull-2.md).

## 4. Loose ends

1. **Stale NM-D42 ruling-check `fix`.** The worktree and its report are gone; PR #2264 merged. What it asked is unknown (UNRESOLVED). Action: the orchestrator confirms nothing is owed, or re-asks.
2. **cell-combat NameBook race flake.** `fire_los.rs` and `named_rows.rs` share the process-global `cimmeria_names::global()`. PROPOSAL: a test-hardening follow-up that gives each test its own book or serialises them. Not scheduled.
3. **Stray `u04-ruling-1.md`** in the main checkout's `.claude/reports`. Not in git; the owner of that checkout deletes or files it.
4. **LMG Auto Attack Damage no-op effect.** UNRESOLVED (see § 3). Needs a seed trace of the effect before any claim.
5. **`nm-a6-ledger-2` stale worktree.** Its PRs are merged (#2297, #2314). Retire it with `rm-worktree` (never `git worktree prune`).
