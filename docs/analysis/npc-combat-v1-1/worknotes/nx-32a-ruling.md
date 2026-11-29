# NX-32a ruling (architect, 2026-11-28)

> **Packet**: NX-32a, combat-log path for a refused ability definition (RE, docs-only). Spec: [lomiada-uat-2026-11-28-reconcile.md](../../npc-combat-v1-2/worknotes/lomiada-uat-2026-11-28-reconcile.md) § 2 and § 3.
> **Range reviewed**: `6f96424a1367e1c72a558643d976d09d0ed8a50c..f4a1c421c4eed65b0e26157d2d62bb1a0cddeb32` (branch `npc-combat-v1-1/nx-32a-refused-definition-log`, local, not pushed).
> **Inputs**: `.claude/reports/npc-combat-v1-1/NX-32a-coder.md`, `NX-32a-review-1.md`, `-review-2.md`, `-review-3.md`, `NX-32a-fix-1.md`, `-fix-2.md`.
> **Evidence status**: TEST ONLY / NOT TESTED LIVE. All client evidence is static (headless Ghidra plus the shipped pak). No lab row (L3-T, L3-B) has run.

## Ruling: accept, with one follow-up packet (NX-32a-f1)

The packet meets its § 3 acceptance: each claim has an address and an evidence class, checks 1 and 2 of § 2 are answered, the "Category-2 XML shape" section exists, and the open questions are listed. Over three passes the reviews have moved from substance (pass 1: wrong open question, missing `AbilityName` minimum, unreconciled address-map rows) to evidence-class wording (passes 2 and 3). Pass 3's three notes are one-line relabels. None of them changes a fact, an address or what NX-32b has to build. Another full review loop would most likely just find more wording, so the loop stops here.

### Shippable as-is

- `docs/reverse-engineering/findings/combat-log-missing-ability.md`, every line except 15 and 78: the address table, the server table, steps 1-8, the `onCookedDataError` section, the Category-2 XML shape (lines 80-111), the corrections and the open questions.
- `docs/reverse-engineering/findings/npc-unknown-ability-id.md`, every line except 3.
- All earlier review notes. Review-1 N1-N5 and review-2 N1-N3 were applied and checked by the next pass. Review-1 N6 (the commit subject) is settled below.

### Fixed by NX-32a-f1 before the merge

Review-3 N1, N2 and N3, applied verbatim (the spec is below). These are the only edits. No fourth review pass: the orchestrator reads the verify results in the fix report, and the R1 wave reviewer covers the three lines at the wave boundary.

### Waived

- **Q3, one commit with the spec subject.** `ops` cannot squash, amend or reset (its fixed command list), and packet-coders must not rewrite history. NX-32a therefore merges as its commits through `merge-noff.ps1`. NX-32a-f1's commit carries the spec subject, so the branch tip names the packet. This only affects history, not content.

## NX-32b: may proceed

The gate in NX-32b step 0 is met: the finding holds the § 2 hypothesis (line 17, CONFIRMED by the static trace, with the effect being head-of-line blocking rather than a drop). The attribute list is at lines 86-111. No owner decision is needed. Pass-3 N1 relabels the 3510 paragraph without changing its scope, so the Beacon (3510) stays in NX-32b.

- **When:** once NX-32a-f1 is committed and `ops` has merged NX-32a into `npc-combat-all/pr2-integration` (R1 order: NX-32a first). NX-32b's branch is cut at the integration head, and its step 0 reads the finding from there.
- **Add to the NX-32b brief:**
  - The five entries go into the server's cooked catalogue (`apply_ability_additions`), so `serve_miss` finds key 3501. Adding them to the resync alone is not enough, because the shipped pak has no `_3500`-`_3503` or `_3510`.
  - Write all twenty root attributes in the finding's order, with `AbilityName` non-empty. Model `EffectIds` and `Moniker` children on `_1433`, because open questions 4 and 7 (attribute minimality, Moniker requirement) are still open.
  - The real proof is the A/B lab check (§ 2 item 4, run under NY-53b with the lab use asked for first). Until then, NX-32b reports TEST ONLY / NOT TESTED LIVE.

## Follow-up packets (queued, not blocking)

| Packet | What | Agent | Depends | Status |
|---|---|---|---|---|
| NX-32a-f1 | Apply review-3 N1-N3 (spec below) | packet-coder | none | Ready |
| NX-32e | Reconcile `docs/reverse-engineering/address-map.md` Damage Pipeline rows `0x00eb11a0` (returns false, entry kept at the head; only `0x00eb15a0` drops), `0x00eb0a70` and `0x00eb14d0` (finding lines 116-117, marked unreconciled, not refuted). Index `combat-log-missing-ability.md` and `npc-unknown-ability-id.md` in `docs/reverse-engineering/findings/README.md`, then run `python tools/docs-gen/regen.py` for the `re-findings-count` block (never by hand). Add a `game-archaeology-specialist` memory note on CombatQueue head-of-line blocking | game-archaeology-specialist | NX-32a merged | Ready after NX-32a |
| NX-32f | Candidate: `serve_miss` sends `onCookedDataError` (97) for an unknown category-2 key, so one missing ability cannot freeze the combat log (it drops that ability's lines). A server-only behaviour change with no new opcode; it needs a test that fails when reverted. Cut it only if L3-T shows the block in play or open question 1 shows it lasts the whole session. It is a fallback, not a fix | rust-gameserver-dev | NX-32b merged; L3-T | BlockedDependency |

## NX-32a-f1 spec (packet-coder)

`Host: windows`. Worktree `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nx-32a`, existing branch `npc-combat-v1-1/nx-32a-refused-definition-log` at `f4a1c421c`. About 5k working tokens.

Rules:
1. PowerShell only. Start every call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nx-32a;`. Do **not** run the Q1 `git merge --ff-only` step, because the branch already exists. If HEAD is not `f4a1c421c`, return `blocked`.
2. Edit only `docs/reverse-engineering/findings/combat-log-missing-ability.md` and `docs/reverse-engineering/findings/npc-unknown-ability-id.md`. Docs only: no cargo and no lane.
3. Docs are CRLF. After the edits, run on each file: `$p='<abs>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`. Use absolute paths.
4. No Ghidra run and no new claims. Never copy client files or decompiled bodies.
5. One local commit, with the files added by explicit path. Subject: `docs(re): combat-log path for an ability the client has no definition for (NX-32a)`. Use your brief's attribution lines. No push, no amend, no stash, no reset.
6. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md` or any `<!-- gen:NAME -->` block.
7. Report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nx-32a\.claude\reports\npc-combat-v1-1\NX-32a-fix-3.md`. Return one line: `NX-32a-f1 <done|blocked|failed> <sha|-> <report-path>`.

Edits (exact strings):
- **E1** (`combat-log-missing-ability.md`, line 78). Replace `ORIGINAL CLIENT VERIFIED (path and pak contents). Lab confirmation is row L3-B of the spec.` with `ORIGINAL CLIENT VERIFIED (client path and pak contents); CURRENT CIMMERIA IMPLEMENTATION (the refusal); STRONGLY INFERRED (that it blocks the queue, as for 3501, step 5). Lab confirmation is row L3-B of the spec.`
- **E2** (same file, line 15). Replace `So neither event fires, the line for the missing ability stays at the head forever, and **every later combat line` with `So, by inference from the subscriptions (STRONGLY INFERRED, static only), neither event fires, the line for the missing ability stays at the head, and **every later combat line`. In the same line, replace `until the queue is destroyed.` with `until the queue is destroyed (when that happens in play is open question 1).`
- **E3** (`npc-unknown-ability-id.md`, line 3). Append to the end of the line: ` (static trace; the no-reply half is STRONGLY INFERRED and lab rows L3-T and L3-B are still pending).`

Verify, and paste the results into the report:
- `Select-String -Path <finding> -Pattern 'ORIGINAL CLIENT VERIFIED \(path and pak contents\)\.'` returns nothing, and line 78 contains `L3-B`.
- Line 15 contains `STRONGLY INFERRED` and `open question 1`, and does not contain `forever`.
- Line 3 of `npc-unknown-ability-id.md` ends with `still pending).`
- `git ls-files --eol` shows `w/crlf` for both files, and the bare-LF count is 0 in each.
- `git diff --stat f4a1c421c..HEAD` lists only the two files.

## Owner decisions

None. No BlockedDecision.
