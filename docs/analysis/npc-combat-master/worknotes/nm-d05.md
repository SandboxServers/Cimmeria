# NM-D05 worknote: peaceful guard

Packet: [work-packets-d1.md § NM-D05](../work-packets-d1.md#nm-d05-peaceful-npcs-stay-peaceful-guard-and-the-hostile-drone-pin). Reviews: `.claude/reports/npc-combat-master/NM-D05-review-1.md` to `-review-3.md` in the `nm-d05` worktree. TEST ONLY / NOT TESTED LIVE.

## Ruling pass 3

**Ruling: apply the fix, with one re-spec, plus a follow-up packet.** This is not a BlockedDecision; no owner question. Template 69 stays peaceful (D-NM13), and nothing here changes runtime code or seeds.

### Why

Review 3 is right on the facts. I checked them in the code:

- `pass()` (`crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/live_db.rs:237-260`) sets `fire_at = now` for every listed NPC and then runs `warmup_tick`. `fire_and_credit` clears `pending_cast` before it fires (`crates/cell-combat/src/cell/abilities/use_ability/warmup/tick.rs:353-355`). So `pending_cast.is_some()` read after `pass()` is always false. CURRENT CIMMERIA IMPLEMENTATION, Current Cimmeria runtime observed.
- `pending_cast` is set only for a cast that has a warmup (`warmup/mod.rs:169`). An instant cast never sets it, so even a read between the ticks would miss some casts.
- An NPC casts only from the fight tick (`crates/cell-combat/src/cell/service/npc_ai/fight.rs:464` and `:474`; the pet path does not apply). The fight tick runs only when the NPC is not `Idle`. So the `aiState != Idle` term already covers every NPC cast, and the threat term covers aggro. CURRENT CIMMERIA IMPLEMENTATION, Strongly inferred (from the call sites, not from a test).

**Re-spec.** The packet's "no cast" check becomes two checks: (a) the NPC stays `Idle` with an empty threat list (no cast can start outside the fight tick), and (b) the player's HP does not change in phase 1, which shows directly that no damaging cast landed. The `pending_cast` term goes. A term that is always false and still in the code misleads the next reader more than a doc caveat helps.

**Step 2 gap (1396 ability and sequence).** The HP sequence and the kit `[1216]` are recorded. The cast ability id and its `onSequence` id are not. Naming them needs the outgoing messages that `pass()` drains (`while rx.try_recv().is_ok() {}`), so it means a new helper. Accepted for NM-D05; it becomes follow-up packet **NM-D05-F1** (below). Acceptance "1396 behaviour recorded" is met by the HP sequence, state trace and kit.

The two items review 3 accepted (phase 2 has a live player only for its early passes; the mutation proofs bite only in phase 1) stay accepted.

### Fix instructions (Sonnet implementer)

Rules for this fix (they replace CLAUDE.md):

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d05`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d05;`.
2. Edit only `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/peaceful_guard.rs`, `.claude/reports/npc-combat-master/NM-D05-fix-2.md`, `.claude/reports/npc-combat-master/NM-D05-coder.md` and this worknote (commit it as it is; do not edit it). Anything else: stop and return `blocked`.
3. Cargo runs only through the lane, in the foreground. Never type `cargo` without it. At most 5 reruns per check, then `blocked`.
4. No seed change. `git diff -- db` must be empty at commit.
5. No `git stash`, no amend, no rebase, no push, no `git worktree prune`. One new commit, files added by explicit path.
6. This worknote is CRLF: before you commit, run `git ls-files --eol docs/analysis/npc-combat-master/worknotes/nm-d05.md` and check that it shows `w/crlf`. If it does not, run `$p='C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d05\docs\analysis\npc-combat-master\worknotes\nm-d05.md'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`.
7. Label every claim in a report with its evidence class and status label, as the reports already do. Keep every TEST ONLY / NOT TESTED LIVE label.

**R1. `engaged` drops the `pending_cast` term** (`peaceful_guard.rs:53-57`). Replace the doc comment and body with:

```rust
/// True when `id` has aggroed or left `Idle`. An NPC casts only from the
/// fight tick, which never runs in `Idle`, so this also covers every cast.
/// `pending_cast` is not read: `pass()` fires and clears every due cast
/// before it returns, so it is always `None` here.
fn engaged(mgr: &SpaceManager, id: u32) -> bool {
    let e = mgr.get_entity(id).unwrap();
    !e.threat_list.is_empty() || e.ai_state() != AiState::Idle
}
```

Leave module doc line 3 as it is (it states the goal, which still holds). Add this sentence after line 16: `//! The player's HP in phase 1 is the direct cast signal: nothing else in range can hurt the player.`

**R2. Phase 1 player-HP check** in `live_db_peaceful_guard_idle_passes_and_neighbour_attack_leave_them_peaceful`. After `let hp0 = peaceful.map(|id| hp(&mgr, id));` (line 100) add `let player_hp0 = hp(&mgr, PLAYER);`. After the loop and **before** `assert!(!engaged_ever, "a peaceful NPC engaged with no attack");` (line 105) add:

```rust
assert_eq!(
    hp(&mgr, PLAYER),
    player_hp0,
    "the player lost health with only peaceful NPCs in range: a peaceful NPC cast"
);
```

It goes before the engaged assert on purpose, so the proof in R5 needs only one temporary edit.

**R3. The investigations stop printing `pending`.** In `live_db_investigation_player_attack_on_drone_69` and `live_db_investigation_hostile_drone_1396_aggro_and_casts`, remove the `pending={}` field from the format string and the matching `e.pending_cast.is_some(),` argument. Add this line to the end of both doc comments:

```rust
/// No cast column: `pass()` clears `pending_cast` before it returns, so HP changes are the evidence.
```

**R4. Reports.** Edit the two reports in place:

- `NM-D05-fix-2.md`: leave the existing result blocks as they are, and add this line directly under each block: `The pending column was always false (pass() clears pending_cast before the print) and was removed from the output in the pass-3 ruling; it is not a cast record. CURRENT CIMMERIA IMPLEMENTATION, Current Cimmeria runtime observed. TEST ONLY / NOT TESTED LIVE.`
- `NM-D05-fix-2.md` line 39: replace `but no damage to either side and no cast (pending=false) in 10 passes` with `but no damage to either side in 10 passes; a non-damaging cast cannot be seen from this test, so no-cast is not shown`.
- `NM-D05-fix-2.md` line 57: replace the sentence that begins `The ability it used is not recorded:` and ends `does not print the cast id.` with `The ability is not identified: the pass clears pending_cast before the print, so the pending column was always false. The player lost 27 HP per pass, so 1396 did act, and its only known ability is kit [1216] (Strongly inferred). Naming the cast and its sequence is follow-up NM-D05-F1.`
- `NM-D05-coder.md` line 41: replace the sentence that begins `The ability it cast is not recorded` and ends `at every pass end).` with the same text as the line 57 replacement.
- Check: Grep both reports for `pending=false`. Every hit must be a result-block row, or sit under a block followed by the removed-column line above.

Then write `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d05\.claude\reports\npc-combat-master\NM-D05-ruling-3.md` with the sections Summary, Changes, Checks run with results, Revert proof, Open items.

**R5. Checks, in order.**

1. `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p cimmeria-cell`
2. `pwsh tools/build-lane/lane.ps1 cargo clippy -p cimmeria-cell --all-targets -- -D warnings`
3. `pwsh tools/build-lane/live-db-test.ps1 peaceful_guard`: all five tests pass, and the DB ran (a skip is not a pass). Record the lane log path and the test count.
4. Revert proof, temporary: set `AMBIENT_TEMPLATE` to `1396`, rerun step 3, and see the guard test fail with `the player lost health with only peaceful NPCs in range`. Record the failing line. Restore `63861` and rerun step 3 green. `git diff` must show no `1396` in `AMBIENT_TEMPLATE` at commit.
5. Mutation proof of the kit check (from pass 1) stays as recorded. Do not rerun it.

Commit subject: `NM-D05 ruling fixes, pass 3`, with the attribution lines from your brief. Add exactly these by explicit path: `peaceful_guard.rs`, the two edited reports, `NM-D05-ruling-3.md` and `docs/analysis/npc-combat-master/worknotes/nm-d05.md`.

### Follow-up packet NM-D05-F1 (for the ledger; not part of NM-D05)

Name the ability and the `onSequence` id that hostile drone 1396 sends when it casts on a player. Add an observing pass helper (the `pass()` steps, but with the drained `CellToBaseMsg`s recorded before the drain), owned by a packet that lists `live_db.rs` or a new helper file under Files. Use it in a `live_db_investigation_` test. It changes no runtime code. Wave: whichever D/E wave first changes the drone kit (set 373); until then it is not urgent. The orchestrator adds the ledger row; this note does not edit the ledger.

### Ruling check

Yes. After the implementer commits, one fresh `packet-reviewer` runs a ruling check against this section, outside the 3-pass count, and writes `.claude/reports/npc-combat-master/NM-D05-ruling-check.md`. It confirms R1 to R5 were applied as written, that the revert proof failed on the HP assert, and that `git diff -- db` is empty. Any verdict other than `ship` makes this a BlockedDecision.
