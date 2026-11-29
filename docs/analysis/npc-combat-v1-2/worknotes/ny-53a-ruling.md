# NY-53a ruling (architect, 2026-11-28)

Input: review 3 of NY-53a returned `fix` after pass 3 (`.claude/reports/npc-combat-v1-2/NY-53a-review-3.md`, head `faddde70c`). Spec: `lomiada-uat-2026-11-28-reconcile.md` § 3, NY-53a.

## Ruling: accept, with one fix pass and follow-ups

The findings meet the spec. D-NY9a/b/c/f/g are answered or UNRESOLVED with a reason, the matrix covers every named creature in both directions, and the Jaffa causes are ranked. Every review-3 note is a relabel or a one-sentence edit. One last fix pass (fix 3) applies them, and then the packet is done. **No fourth packet review.** The orchestrator checks the verify greps in the fix-3 report, and the R1 wave review reads the final file.

There are two architect changes to the NY-53h proposal (item 1). Both came from checking the code, and the reviews did not catch them:

- **The outcome name `no_event_set` is taken.** `abilities.sequence` already writes `outcome = "no_event_set"` for the NPC Ability_End WARN (`use_ability/sequence.rs:214`, `negative-logging-convention.md:339`). A second meaning on the same target would mix the two in one SigNoz query. NY-53h names its row `no_hit_sequence` instead.
- **The `info!` raise is dropped.** `OTEL_FILTER` already exports `abilities=debug` (`crates/server/src/logging/filters.rs:395`, pinned by `abilities_target_tests.rs:133-170`), so SigNoz sees the debug rows already. Lab L3 starts the local server with `abilities=debug` (reconcile § 4). An `info!` per player hit would only add console volume, and Q8 does not require it.

Item 1 also now describes a per-hit row for "nothing was sent", not a per-effect row. A per-effect `no_event_set` row would fire for nearly every player hit, because most effects have no set, and it would not say whether the hit sent anything. Review-3 N3 is therefore replaced by A1 below.

## Fix 3 (packet-coder, Sonnet): what it applies

Worktree `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\ny-53a`, branch `npc-combat-v1-2/ny-53a-hit-reaction-pipeline`. File: `docs/reverse-engineering/findings/hit-reaction-pipeline.md` only. Host: windows.

Rules:
- PowerShell only. Start every call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\ny-53a;`.
- First step: `git rev-parse HEAD` must print `faddde70cd02b542085b584875a0bfc2f2ceddd8`. Otherwise return `blocked`. Do not merge from the integration branch.
- Edit only the named file. No stash, no amend, no push, no cargo (docs-only lane).
- Docs are CRLF. After writing, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`, then `git ls-files --eol <file>` must print `w/crlf`. The file stays under 700 lines (about 440).
- Make one commit with the subject `NY-53a review fixes, pass 3`, the attribution lines from your brief, and the file added by explicit path.
- Write the report to `.claude\reports\npc-combat-v1-2\NY-53a-fix-3.md` with the verify-grep output. Return one line: `NY-53a done <sha> <report-path>`.

Apply:
- **Review-3 N1**: apply as written, (a) line 208, (b) line 344, (c) line 391 and the new Open-questions bullet. Verify as N1 says.
- **Review-3 N2**: apply as written, (a) line 401, (b) line 359, (c) line 397. Verify as N2 says.
- **Review-3 N3**: do **not** apply. A1 replaces it.
- **A1** (replaces N3). Replace the whole item-1 line under "NY-53h proposal" (it starts `1. **Server telemetry (server-only).**` and ends `using SigNoz alone.`) with the one line in this block:

  ```text
  1. **Server telemetry (server-only).** The per-send row (`abilities.sequence`, `event = "effect_hit"`) already carries `result_code`, `event_id` and `sequence_id` at debug. `OTEL_FILTER` exports `abilities.*` from debug (`crates/server/src/logging/filters.rs`), so SigNoz sees it and no row changes level. What is missing is a row for a hit that sends nothing. When `target_hit_event` returns `None` (`hit_sequence.rs:146-148`), the function returns without a row. When the plan is empty, because no effect has an event set (`hit_sequence.rs:58-64`) or every set lacks the event's row, no per-hit row says so. NY-53h adds two `debug!` rows in `send_target_hit_sequences`, both with `event = "effect_hit"`: `outcome = "no_event_for_result_code"`, and `outcome = "no_hit_sequence"` (once per hit, with `effect_count` and `effects_with_set`). The per-effect `no_sequence_for_event` row (`hit_sequence.rs:65-76`) stays as it is. The outcome name `no_event_set` is not reused, because `abilities.sequence` already uses it for the NPC Ability_End WARN (`use_ability/sequence.rs`). Both new rows keep the `// nt:id-only` markers on numeric ids, as the existing rows do. Then a UAT reviewer can tell "no flinch because glance" from "no flinch because nothing was sent" using SigNoz alone.
  ```

  Verify: `Select-String -Path <file> -SimpleMatch -Pattern 'raises the existing rows'` returns nothing, and `Select-String -Path <file> -SimpleMatch -Pattern 'no_hit_sequence'` returns one hit.
- **A2.** In item 2 under "NY-53h proposal", replace `Regrade the Lomiada rows against the matrix:` with `Regrade the Lomiada rows against the matrix in lab L3-H, which records the weapon kind and the Jaffa stance per hit:`. Verify: `Select-String -Path <file> -SimpleMatch -Pattern 'in lab L3-H'` returns one hit.

## Follow-ups (not in fix 3)

| Id | Item | Owner | Status |
|---|---|---|---|
| F1 | Commit `c549181a3` subject differs from the spec subject | orchestrator | Accepted as is. No squash; `merge-noff.ps1` lands the branch under a merge commit that names NY-53a |
| F2 | NY-53h: silent hit-sequence rows (cut below) | packet-coder (Haiku) | Ready |
| F3 | UAT regrade of rows 1b, 1c, 1d, plus the lab A/B (50+ single-shot hits at a Jaffa) | NY-53b, lab L3-H | Folded into L3-H, which also records the weapon kind (single-shot, burst, melee), the Jaffa stance and every `abilities.sequence` row per hit. Ask first under D-NY11; no new owner decision |
| F4 | Z14 bodies 74 AMBRat, 78 Fighter, 81 Ancient Drone: hit `SequenceName`s and `SGWAnim_SequenceListPlayer` node names (dump named in the findings, "Body facts") | new RE packet NY-53l (game-archaeology-specialist, docs-only, appends rows to the NY-53a matrix) | To cut at the next ledger update; not blocking |
| F5 | `Sing_Target` `PlayOneShot` 2368 and its `SeqCond_CompareObject` export; what the player body's `Abilities` slot holds for key `Hit` (`Burst_Target` 758) | new RE packet NY-53m (game-archaeology-specialist, docs-only) | To cut at the next ledger update. It turns the STRONGLY INFERRED self-flinch rows into verified or falsified rows before NY-52 |
| F6 | Beacon Generic AnimSet (`sHit`/`sHitC`) | NR-41c (already researches the Beacon hit assets) | Covered; no new packet |
| F7 | D-NY9a `+0x170` compare and the D-NY9b Lua remap (`FUN_00acbb10`, `FUN_0093b900`) | none | Deferred. Neither is on the flinch path and nothing consumes them |
| F8 | `tools/upk_parser.py` ByteProperty bug for version-486 packages | orchestrator, via `ops` issue create | Its own issue |
| F9 | `docs/architecture/negative-logging-convention.md` is 1306 lines, over the 700 cap | orchestrator, its own issue (split by subsystem) | NY-53h adds two bullets to it under this ruling; the split is out of scope for a Haiku packet |

No BlockedDecision.

## NY-53h: report the hit sequences that send nothing

Agent packet-coder (Haiku). **Host: windows.** Wave R3 (Ready, no blocker), first in R3's merge order. It ships into PR 2 after R1 and R2 and is merged by `ops` with `merge-noff.ps1`. The R3 wave review reads it. Worktree `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\ny-53h`, branch `npc-combat-v1-2/ny-53h-hit-sequence-no-send-rows`, cut by `ops` at the head of `npc-combat-all/pr2-integration`. Commit `feat(abilities): log the hit sequences that send nothing (NY-53h)`.

**Why.** A UAT reviewer cannot tell from SigNoz whether a hit with no flinch sent no `onSequence` or sent one that the client did not play. Two paths in `send_target_hit_sequences` send nothing and write no row. No wire change, no seed change.

**Rules (carry these; do not read CLAUDE.md):**
1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\ny-53h`. PowerShell only. Start every call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\ny-53h;`. First step: `git merge --ff-only npc-combat-all/pr2-integration`; if it is not a fast-forward, return `blocked`.
2. Run compiling cargo only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo <args>`. Never call `cargo` directly. Read the lane summary; never rerun just to see output. At most 5 reruns, then `blocked`.
3. Edit only the four files below. No stash, no prune, no push, no amend. Make one commit with the subject above and your brief's attribution lines, files added by explicit path.
4. The runtime change needs a test that fails when the change is reverted. Prove it: revert each row, run the filter, restore. Record both failing test names in the report.
5. Log rows: target `abilities.sequence`, level `debug!` (Q8: NPC-vs-NPC hits write them too). Every numeric id is paired with its name or carries a `// nt:id-only <reason>` comment, as the existing rows in the file do. Never bless `unpaired_id_baseline.txt`.
6. File caps: soft 500, hard 700. `hit_sequence.rs` is 161 lines and `hit_sequence_tests.rs` is 202; both stay under 300.
7. Docs are CRLF. After writing each doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`, then `git ls-files --eol <file>` must print `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md` or a `<!-- gen:NAME -->` block.
8. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\ny-53h\.claude\reports\npc-combat-v1-2\NY-53h.md`. Return one line: `NY-53h <done|blocked|failed> <sha|-> <report-path>`.

**Files:**
- `crates/cell-combat/src/cell/abilities/damage_apply/hit_sequence.rs`
- `crates/cell-combat/src/cell/abilities/damage_apply/hit_sequence_tests.rs`
- `docs/architecture/negative-logging-convention.md`
- `docs/architecture/abilities-and-effects-system.md`

**Code (`hit_sequence.rs`).** Change only `send_target_hit_sequences`. Leave `plan_effect_sequences`, `send_effect_sequences` and their rows unchanged. The new body:

```rust
    let ability_name = space_mgr
        .ability_defs
        .get(&ability_id)
        .map_or("unknown", |d| d.name.as_str());
    let Some(event_id) = target_hit_event(result_code) else {
        tracing::debug!(
            target: "abilities.sequence",
            event = "effect_hit",
            outcome = "no_event_for_result_code",
            ability_id,
            ability_name,
            source_id = attacker_id, // nt:id-only attacker entity id, its name is not in scope
            target_id, // nt:id-only target entity id, its name is not in scope
            result_code,
        );
        return;
    };
    let rows = plan_effect_sequences(space_mgr, effect_ids, event_id);
    if rows.is_empty() {
        let effects_with_set = effect_ids
            .iter()
            .filter(|&&id| {
                space_mgr
                    .effect_defs
                    .get(&id)
                    .and_then(|d| d.event_set_id)
                    .is_some()
            })
            .count();
        tracing::debug!(
            target: "abilities.sequence",
            event = "effect_hit",
            outcome = "no_hit_sequence",
            ability_id,
            ability_name,
            event_id,
            event_name = sequence_event_name(event_id).unwrap_or("unknown"),
            source_id = attacker_id, // nt:id-only attacker entity id, its name is not in scope
            target_id, // nt:id-only target entity id, its name is not in scope
            result_code,
            effect_count = effect_ids.len(),
            effects_with_set,
        );
        return;
    }
    send_effect_sequences(
        attacker_id, target_id, ability_id, &rows, result_code, "effect_hit", tx, space_mgr,
    )
    .await;
```

Update the function's doc comment to: `/// `target_hit_event`, then plan, then send with "effect_hit". A result code with no event writes `no_event_for_result_code`; an empty plan writes one `no_hit_sequence` (NY-53h).` Let `cargo fmt` lay out the `send_effect_sequences` call.

**Tests (`hit_sequence_tests.rs`, unit, `#[tokio::test]` current-thread).** Add `send_target_hit_sequences` to the existing `use super::hit_sequence::{...}` line. Add `use crate::test_support::LogCapture;` and `use tracing::Level;`. Add one helper, `fn outcome_rows(logs: &crate::test_support::LogCaptureGuard, outcome: &str) -> Vec<crate::test_support::Captured>`, which keeps `logs.all()` rows with `c.target == "abilities.sequence" && c.has_field("outcome", outcome)`. Each test builds `sequenced_mgr()`, `let (tx, mut rx) = mpsc::channel(64);` and `let logs = LogCapture::install();`, then calls `send_target_hit_sequences(PLAYER, NPC, PISTOL_SHOT, &<effects>, <code>, &tx, &mgr).await`:
1. `a_hit_with_no_event_set_logs_no_hit_sequence`: insert `EffectDef { effect_id: PLAIN_EFFECT, ..Default::default() }`, effects `[PLAIN_EFFECT]`, `RC_HIT`. Exactly one `no_hit_sequence` row at `Level::DEBUG` with `event`=`effect_hit`, `ability_id`=`592`, `event_id`=`2002`, `effect_count`=`1`, `effects_with_set`=`0`. `drain(&mut rx)` is empty.
2. `a_glance_with_no_set_row_logs_both_rows`: effects `[PISTOL_SHOT_EFFECT]`, `RC_GLANCING` (the sentinel set has no 2005 row). One `no_sequence_for_event` row, and one `no_hit_sequence` row with `event_id`=`2005` and `effects_with_set`=`1`.
3. `a_result_code_with_no_event_logs_no_event_for_result_code`: effects `[PISTOL_SHOT_EFFECT]`, `RC_NONE`. One `no_event_for_result_code` row with `result_code`=`0` and `ability_id`=`592`. No `no_hit_sequence` row.
4. `a_hit_that_sends_writes_no_empty_row`: effects `[PISTOL_SHOT_EFFECT]`, `RC_HIT`. `sent_with_args(&drain(&mut rx), &ability_sequence_args(SEQ_HIT, PLAYER, NPC as i32, 0))` is true, and neither outcome has a row.

Add a `**Guard (NY-53h).**` doc comment on each test that names its revert proof. Removing the `no_hit_sequence` row fails 1 and 2. Removing the `no_event_for_result_code` row fails 3. Writing `no_hit_sequence` unconditionally fails 4.

**Lane checks (in order):**
- `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p cimmeria-cell-combat`
- `pwsh tools/build-lane/lane.ps1 cargo clippy -p cimmeria-cell-combat --all-targets -- -D warnings`
- `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-cell-combat hit_sequence`
- `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-cell-combat sequence` (the NA43 `no_event_set` WARN tests stay green)
- `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-server unpaired_id`
- `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-server abilities_target`

**Docs rows (doc-update-map: the negative-log convention; the abilities system reference):**
- `docs/architecture/negative-logging-convention.md`: change the heading `## Target hit sequence seams (NY-11)` to `## Target hit sequence seams (NY-11, NY-53h)`. Under the existing `no_sequence_for_event` bullet, add these two lines:

  ```text
  - `no_hit_sequence` (`abilities.sequence`, DEBUG, `event = "effect_hit"`, `outcome = "no_hit_sequence"`): a hit (2002 to 2006) whose plan is empty, so no `onSequence` went out and the target cannot flinch. One row per hit. `effects_with_set = 0` means no effect of the ability has an event set. A higher count means every set lacks the event's row, and each such effect also writes `no_sequence_for_event`. It is DEBUG because it is a content fact and NPC-vs-NPC hits write it too. Fields: `ability_id`, `ability_name`, `event_id`, `event_name`, `source_id`, `target_id`, `result_code`, `effect_count`, `effects_with_set`.
  - `no_event_for_result_code` (`abilities.sequence`, DEBUG, `event = "effect_hit"`, `outcome = "no_event_for_result_code"`): the hit's result code has no `Effect_Hit_*` event (`RC_NONE`, or a code outside `target_hit_event`'s table), so nothing is planned. Fields: `ability_id`, `ability_name`, `source_id`, `target_id`, `result_code`.
  ```

  This file is over the 700 cap (1306 lines). The two-line growth is allowed by this ruling; the split is F9.
- `docs/architecture/abilities-and-effects-system.md` (line 270): after the closing sentence of that line (it ends ``the second case logs `no_sequence_for_event`.``), append on the same line:

  ```text
   A hit that sends no sequence at all logs one `no_hit_sequence` row, and a result code with no event logs `no_event_for_result_code` (NY-53h).
  ```
- PR-body doc rows: "negative-log convention" and "abilities and effects system".

**Acceptance.** Every lane check is green. `git diff --stat` shows only the four files. Both revert proofs are in the report. `hit_wire.rs` is unchanged (the signature is the same).
