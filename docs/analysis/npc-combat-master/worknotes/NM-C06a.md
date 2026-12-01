# NM-C06a ruling (review pass 3 of 3)

Ruling: **re-spec** (one fix, no fourth review pass). Reviewed head ee0d9cb61. Sources: `.claude/reports/npc-combat-master/NM-C06a-review-1.md`, `-review-2.md`, `-fix-2.md`, `-review-3.md`.

## Why

- Pass 3 confirms every pass-2 note (N1-N4) is applied exactly, the numbers stand, bytes are clean (CRLF, 0 bare LF) and nothing outside the packet changed. The findings doc is done.
- The one open note (pass-3 N1) is a stale line in `.claude/agent-memory/game-archaeology-specialist/sing-target-gate-2368.md`, a file this packet already owns. It says the Burst_Target and Melee_Target rows are "not yet corrected", but 33efc1476 (NM-C06a-FU1) corrected them. Shipping it would commit memory that contradicts the doc, so it is fixed here, not deferred.
- The fix is one literal string swap with a grep check, so a fourth review pass adds nothing. The orchestrator checks the two verify lines below on the fix commit and ships.

## Fix list (packet-coder, in the `nm-c06a` worktree)

1. `.claude/agent-memory/game-archaeology-specialist/sing-target-gate-2368.md`, the NM-C06a bullet: replace exactly
   `Rows for Burst_Target (2475-2479) and Melee_Target (2496-2500) look 0-based too (§ NY-53a lists 2476-2480, 2497-2501); not yet corrected.`
   with
   `Rows for Burst_Target (2476-2480) and Melee_Target (2497-2501) were 0-based too and are corrected to 1-based in the same table (NM-C06a-FU1).`
   Change nothing else in the file or in any other file.

Rules for the fix: PowerShell only, `[IO.File]` with absolute paths, keep CRLF, no cargo, no push, no stash. Commit only that file (explicit path), subject `docs(memory): NM-C06a mark Burst/Melee rows corrected`, trailers `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` and `Claude-Session: https://claude.ai/code/session_015Wz3WhYcKj3JMefK5GHCXr` as the last two lines with no blank between.

Verify (orchestrator, on the fix commit):

- `Grep "not yet corrected"` in `.claude/agent-memory/game-archaeology-specialist/` returns no match.
- `git ls-files --eol` on the memory file shows `w/crlf`; a byte scan finds 0 bare LF. `git diff --stat HEAD~1` shows 1 file, 1 line changed.

If both pass, NM-C06a is accepted and merges into the C1 integration branch.

## Follow-up (named, not blocking)

- **NM-C06a-FU2 (tools, open):** `tools/upk_parser.py` `parse_tagged_properties` skips an 8-byte enum FName after every ByteProperty, but these packages store none, so nodes with an `EventType` or `PIEAmmoType` byte (EffectPulse 2505-2508, GetAmmoType 1026) lose ParentSequence and their links (pass-1 item 5; recorded in the same agent-memory file). Fix it with a test on a fixture that has a ByteProperty with no enum name. The orchestrator adds it to the ledger; it does not gate NM-C06a or wave C1.
