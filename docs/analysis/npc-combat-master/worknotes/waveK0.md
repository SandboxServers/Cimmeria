# Wave K0 worknote

## Architect ruling, wave review pass 1 (2026-11-30)

Ruling: **accept-with-followup**. Input: `.claude/reports/npc-combat-master/waveK0-review-1.md` (verdict `decision`, head `242a0763a`). The wave's code is accepted as merged. D1 is closed by a new packet, NM-K17, in wave K0 before the K0 PR. N1-N4 go to a Sonnet implementer (N1 and N3 amended below). Nothing here is an owner call: D1 is a gap in the K0 contract the architect wrote (the K11 audit asked for a depends check in rows O13 and O14, and the K14 spec did not carry it). D-NM27 stays the architect's rule, not an owner approval. NM-K17 adds no new client-file edit kind, so OD-5 is not touched. No BlockedDecision.

### D1: option (b), follow-up packet NM-K17

`verify` gets a seventh check, `7 depends`, in a new file `patcher/verify_depends.rs`. Full spec: [work-packets-r3a.md § NM-K17](../work-packets-r3a.md#nm-k17-verify-check-7-the-depends-table). It reuses `DependsTable::parse` and checks four things:

- the patched table holds exactly one list per patched export;
- every stock list is a prefix of its patched list (an equal list is a prefix too);
- every added ref is in range and appears only once in its list;
- when the stock span is not in list form, the patched span is byte-equal to it.

`create-exports` calls `verify`, so it gets the check with no other change.

Why not (a), amend K14. K14 is merged and its ruling capped `verify.rs` at 450 lines; it is at 449. A seventh check written into K14 would push the file toward the soft cap and leave the work with no packet name or worktree. That is a new packet in all but name, so it is cut as one.

Why not (c), accept and say so in U14:

- Every creature package the K patches touch has real depends lists: Titan, Ancient Drone, ScavDog and TwillaTree (audit § the depends gate). NM-K07 (Twilla) and the Titan and Drone patches all write the table, through K16 `finish` and K13 `add_depends`.
- The linker precaches the depends table with the header. A wrong list count or a dropped stock ref is a load-time fault. The only tool left to catch it would be the lab-load, which costs a user-approved lab session and gives a freeze or crash instead of a line number.
- The D-NM27 ruling rule ([work-packets-r3a.md § D-NM27 ruling rule](../work-packets-r3a.md#d-nm27-ruling-rule-architect)) allows one failed lab-load, one fix attempt, then a Known limitation. A lab-load spent on a table fault that a unit check would have caught uses up that budget for an op row. The lab-load stays the final gate (ladder step 5). Step 4 has to prove the table first.
- K16's own tests prove the writer on fixtures. `verify` is the independent check on the real output, which a K patch runs against the real stock package. Without check 7, U14's "one command that checks it all" (O13) is false for exactly the packages K0 was built for.
- The cost is small: about 120 lines of code, 8 fixture tests and three doc cells. It fits one packet-coder packet (~40k working tokens).

Not in NM-K17, and why. Check 7 does not prove that a given parent's list holds a given new child (audit O15 "parent list contains the new ref"). `verify` has no spec of intent for depends, and adding an `Expect` field for it would widen the contract for one caller. K13 `new_export_depends_and_parent_list_are_written` and K16 `add_depends_writes_parent_and_new_lists` cover that wiring on fixtures. On a real package, the K patch's lab-load covers it. Check 7's summary line shows how many stock lists were extended, so the reader can compare it with the spec's `depends_parent` count. If a K patch shows a missing parent ref in the lab, that is an NM-K09 cut, not a reason to reopen this ruling.

### N1-N4: who applies what

One Sonnet implementer applies N1-N4 on `k0-integration`, in one commit `waveK0 review fixes, pass 1`, before NM-K17 is cut. All four touch only `docs/engine/upk-patcher-capabilities.md`. Keep CRLF: after the edit run `[IO.File]` normalization with the absolute path `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\k0-integration\docs\engine\upk-patcher-capabilities.md`, then `git ls-files --eol` must show `w/crlf`.

- **N1: apply, amended.** Apply every count and the soft-cap sentence exactly as the review states (I re-counted at `242a0763a`: `mod.rs` 510, `object_clone.rs` 597, `property_remap.rs` 315, `OBJECT_ARRAYS` 9 names, `tests/mod.rs` 833; all match). Also change the heading `## Baseline (main 0c2a641ec)` to `## Baseline (main 0c2a641ec plus wave K0)`, because the counts are no longer main's. No link targets that anchor (grep `baseline-main`: none). NM-K17 will bump `mod.rs` and `tests/mod.rs` by one line each and updates those two counts itself.
- **N2: apply verbatim.**
- **N3: apply the edits verbatim. The verify step is amended.** U23 (not edited by N3) already says "not yet applied to a real client file", so the verify step accepts "applied to a real client file" or "run on a real client package pair" in each `yes` row of U4-U8, U14 and U23, and the 23-row count.
- **N4: apply verbatim.**

### D2-D5

- D2 and D3: accepted as the review states. Nothing to do.
- D4: no edit. The audit is a dated snapshot.
- D5: the orchestrator updates statuses at wave close.

### Sequence

1. The Sonnet implementer applies N1-N4 on `k0-integration` (one commit).
2. `ops` cuts `nm-k17` from that commit. A packet-coder runs NM-K17 and merges it `--no-ff` into `k0-integration`.
3. Wave review pass 2 covers the fix commit and NM-K17. Then the one K0 PR.

### Ledger edits in this commit

- `work-packets-r3a.md`: the wave K0 intro now says seven packets and gives the new merge order; the NM-K17 section is added.
- `README.md`: the NM-K17 packet row is added, and the tooling row now reads "NM-K11..K17".
- `work-packets.md`: the NM-K17 row is added, plus the NM-K16 row that was missing from that table (an architect omission when r3a was written; same status and depends as in README).
