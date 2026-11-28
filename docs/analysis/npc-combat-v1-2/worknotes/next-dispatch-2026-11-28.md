# NPC combat: next dispatch across V1.1, V2 and V1.2

Type: architect reconcile. Date: 2026-11-28 (snapshot). Integration branch `npc-combat-v1-1/integration-nx-nr`, worktree `npc-combat-all`, head `c0fd5fc00`. Ledgers: [V1.1](../../npc-combat-v1-1/README.md), [V2](../../npc-combat-v2/README.md), [V1.2](../README.md).

## State from git (evidence)

- `git log --first-parent origin/main..HEAD` holds 202 commits, all dated 2026-11-28, with 52 packet merges. Every NX, NR and NY packet cut so far is merged; none is in review.
- **The branch is not on the remote.** `git ls-remote origin 'refs/heads/npc-combat-v*'` is empty, the branch tracks only `origin/main` (ahead 202, behind 0), and no PR exists. Every commit lives only in this checkout.
- Integrated: V1.1 NX-01..09, 11, 12a, 12b, 13..17, 19, 20 (NX-10 Done); V2 NR-01..08, 11..15 (NR-10 Done); V1.2 NY-01..09, 11, 22a, 24a, 24b, 25, 26, 31, 34, 35 (NY-10 Done partial, NY-20 Done). The ledgers hold the merge sha per packet.
- Wave reviews on record: V1.1 wave 0 and wave 2 `ship`; V2 wave 0 `ship`, and wave 2 `ship` after a ruling (`27c6c9eb5`); V1.2 waves 3-4 `ship` at pass 3. **Not run:** V1.1 wave 3 (NX-16, NX-19, NX-20). No report exists for V1.1 wave 1, V2 wave 1 or V1.2 waves 1-2 (research waves); each campaign review covers them.

## Re-slice recorded by this reconcile

| Change | Why | Where |
|---|---|---|
| D-NR13 marked Decided (the Beacon attacks) | owner, 2026-11-28; the row still read BlockedDecision | V2 ledger |
| New NR-34r (Beacon attack research) and NR-20 (architect step) | NR-08 left the Beacon's attack open (3472, self-targeted, no damage NVP, no attack sequence) | V2 `work-packets-w4-w6.md` § Wave 3r |
| NR-31 test 1, the NR-34 table and the NR-35 `HOLD_FIRE_PINS` drop 77 and 1568 | they asserted the hold-fire that D-NR13 reversed | V2 `work-packets-w4-w6.md` |
| New wave 4c: NR-27a/b (creature bindings), NR-37 (Beacon set 386), NR-35 moved here | NR-22..25 seed sets only; D-NY4 bindings were never sliced | V2 ledger and packets |
| Id split: NY-53 keeps 1601-1609 and 3101-3119; NR-27a/b take 1610-1619 and **3120-3129** | the two sequence ranges overlapped | V1.2 ledger (D-NY10 note) |
| New D-NY13 (BlockedDecision): does the Titan hold its ranged band? | raised by the V1.2 wave 3-4 review, every pass | V1.2 ledger |

## Dispatch order (maximum fan-out on disjoint files)

Every packet branches at the integration head (`ops` "branch at SHA"). `ops` merges each one back with `merge-noff.ps1` after its loop returns `ship`, in the merge order given. A fix pass in `npc-combat-all` runs only while no merge is in progress there.

### Round A: dispatch now, in one message (9 agents)

| Item | Campaign | Agent | Worktree | Files (disjoint) | Merge order |
|---|---|---|---|---|---|
| NX-W3R: V1.1 wave 3 review (NX-16, NX-19, NX-20) | V1.1 | packet-reviewer, read-only | `npc-combat-all` | report `.claude/reports/npc-combat-v1-1/wave3-review-1.md` | — |
| NY-40 Z12 UAT checklist and RE index rows | V1.2 | packet-coder (docs) | `ny-40` | `uat-checklist.md` (new), `debug-area.md` § Z12, RE indexes, `npc-combat-references.md` | 1 |
| NY-41 regression sweep | V1.2 | packet-coder | `ny-41` | `corrective/regression.rs`, the V1.2 registry | 2 |
| NR-21 Jaffa set 4 | V2 | packet-coder | `nr-21` | seed rows, `roster/jaffa.rs`, the B2 registry table | 3 |
| NR-22 Carnosaur | V2 | packet-coder | `nr-22` | seed rows, `roster/carnosaur.rs` | 4 |
| NR-23 Rhinolion | V2 | packet-coder | `nr-23` | seed rows, `roster/rhinolion.rs` | 5 |
| NR-24 Lenny | V2 | packet-coder | `nr-24` | seed rows, `roster/lenny.rs` | 6 |
| NR-25 Twilla Tree | V2 | packet-coder | `nr-25` | seed rows, spawn 14344, `roster/twilla.rs` | 7 |
| NR-34r Beacon attack research | V2 | game-archaeology-specialist (client tree) | `nr-34r` | `worknotes/NR-34r.md` (new) | 8 |

- NR-21..25 edit rows of the same `entity_templates.sql` that sit two lines apart. They code in parallel and merge in order. Each coder anchors on the template id, not the line number, because wave 2 shifted the lines.
- **Boundary A:** a V2 wave 3 review (NR-21..25) and a V1.2 wave 5 review (NY-40, NY-41), one packet-reviewer each. NX-W3R must return `ship` before lab L1.

### Round B: after boundary A

| Item | Agent | Gate |
|---|---|---|
| V2 wave 4a: NR-33a, NR-32a, NR-31, NR-34, NR-36 (merge in that order) | 4 packet-coder, NR-36 rust-gameserver-dev | wave 3 in |
| NR-20 architect step: writes NR-27a, NR-27b and NR-37 | architect | NR-34r report, wave 3 in |
| **Lab L1 (ask first):** NX-30 + NX-31 in one session, with the owner watching (D-NX7). Also settle D-NY13 there, read pawn velocity (U6), and try the `pawn+0x3d2` read (U9) | orchestrator with a Haiku lab-driver | NX-W3R `ship`, a yes |
| **Lab L2 (ask first):** NY-50 + NY-51 in one lease | orchestrator with a Haiku lab-driver | V1.2 wave 5 review, a yes |

L1 and L2 can share one lease if a single yes covers both. **Boundary B:** the V2 wave 4a review; the architect cuts NX-32 and NY-53 from the FAIL rows.

### Round C: after boundary B

- V2 wave 4b: NR-32b (rust-gameserver-dev), NR-33b, NR-26a, then NR-26b. Merge order: NR-32b, NR-33b, NR-26a, NR-26b.
- NX-32 and NY-53 fix packets, if any. NY-53 edits the presentation seed and its `map.len()` pin, so it merges **before** wave 4c starts.
- NX-07F, but only if L1 settled U9.
- **Boundary C:** the V2 wave 4b review, plus one review over the fix packets.

### Round D: V2 wave 4c

NR-27a and NR-37 run in parallel. Then NR-27b, then NR-35. Merge order: NR-27a, NR-37, NR-27b, NR-35. **Boundary D:** the V2 wave 4c review.

### Round E: V2 lab

- **NR-40 (ask first, each session):** 2-3 sessions, after NY-50. NR-41 fixes follow, if any.
- NY-52, the owner or Lomiada retest, stays **BlockedDecision until D-NY8 is decided**.

### Round F: combined close

1. Three campaign reviews in parallel: NX-40, NR-50 and NY-60, one packet-reviewer each, with up to 3 passes and an architect ruling after pass 3.
2. One documentation-writer runs NX-41, NR-51 and NY-61 together, because each changes the same status docs once. It runs `tools/docs-gen/regen.py` for the stale generated blocks.
3. `ops` pushes the branch and opens **the one combined PR**. It goes through the merge queue with full CI and a fresh adversarial review. Retire every packet worktree on merge.

## Lab and owner calls

| Call | Kind | Blocks |
|---|---|---|
| L1 (NX-30/31), L2 (NY-50/51), NR-40 (2-3 sessions) | lab, ask "may I use the lab now?" each time | waves V1.1-4, V1.2-6, V2-5 |
| D-NX7 owner watch during L1 | owner time (already decided) | V1.1 animation and VFX sign-off |
| **D-NY8** who signs off sound and on-screen sync | **BlockedDecision** | NY-52 only |
| **D-NY13** does the Titan hold its ranged band (recommended: yes, as is) | **BlockedDecision** | nothing; one doc line or one small packet |
| NX-07F | BlockedDependency on U9 (a lab read or a decompile) | nothing else |

## ETA (working sessions; a session is one orchestrator sitting of about 3-4 h)

| Item | Remaining | Basis |
|---|---|---|
| Planned packets | 21 (NY-40, 41; NR-21..25, NR-34r, NR-31, 32a, 33a, 34, 36, 32b, 33b, 26a, 26b, 27a, 27b, 37, 35) plus NX-07F (blocked) | evidence (the ledgers) |
| Fix packets (NX-32, NY-53, NR-41) | 3-6 likely, 0-9 possible | estimate |
| Waves still to run | V1.1: 2 (lab, close); V2: 6 (3, 4a, 4b, 4c, lab, close); V1.2: 3 (5, lab, close) | evidence (the ledgers) |
| Review loops | about 21 packet loops, 6 wave reviews (NX-W3R; V2 3, 4a, 4b, 4c; V1.2 5), 3 campaign reviews | count is evidence; 1-3 passes each is an estimate |
| Lab sessions | 4-5 (L1, L2, NR-40 2-3), plus the owner watch and the NY-52 retest | estimate |
| Combined PR | 1 (push, CI, merge queue, adversarial review) | evidence (D-NX12, D-NR12, D-NY7) |
| Working sessions | **5-7**, plus the waits for lab yeses and owner calls | estimate. Today's rate: 52 packet merges in about 9 h (00:13 to 08:57 -06:00), but in wide waves with no lab. What is left is more serial (the 4a, 4b and 4c chains, the lab) |

## Discord status (snapshot 2026-11-28)

> NPC combat status, snapshot 2026-11-28. All three campaigns (V1.1 Titan and Horden, V2 roster, V1.2 presentation fixes) build on one local integration branch, npc-combat-v1-1/integration-nx-nr at c0fd5fc00. 52 packets are merged there: V1.1 waves 0-3, V2 waves 0-2 and V1.2 waves 1-4. Every wave review that ran returned ship. None of it is on GitHub yet: the branch is not pushed, there is no PR, and nothing has reached main. Next: a V1.1 wave 3 review, the V1.2 checklist and regression, V2 wave 3 (Jaffa, Carnosaur, Rhinolion, Lenny, Twilla), and research into what the Straegis Beacon attacks with. Then V2 waves 4a-4c and the lab runs (Titan and Horden, Z12, the V2 batches), each one after asking for the lab. Open owner calls: who signs off sound and sync (D-NY8), and whether the Titan holds its ranged band (D-NY13). Rough remaining effort, an estimate: about 21 packets plus 3-6 fixes, 4-5 lab sessions and 3 campaign reviews, then one combined PR. That is about 5-7 working sessions plus lab and owner waits.
