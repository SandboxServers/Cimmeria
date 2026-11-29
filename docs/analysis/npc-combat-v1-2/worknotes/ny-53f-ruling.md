# NY-53f ruling (review-2 verdict `decision`)

Ruling: **accept**. No re-spec, no re-slice, no fix pass. NY-53f ships at head `d482f2e31` as it stands.

Inputs: `.claude/reports/npc-combat-v1-2/NY-53f-coder.md`, `-review-1.md`, `-fix-1.md` and `-review-2.md`; spec in `worknotes/lomiada-uat-2026-11-28-reconcile.md` § 3 (line 90).

## The open item (review-2 D1)

The spec subject `docs(re): client name texts for the Z14 roster templates (NY-53f)` is not in the history. The packet commits are `2d368a47f NY-53f Z14 name texts findings` and `d482f2e31 NY-53f review fixes, pass 1`. Both carry the `Co-Authored-By` and `Claude-Session` trailers.

Decision: keep the current subjects. Do not reword, squash or rebase the packet branch.

Why:

- The content is right. Review-2 checked N1 and N2 as applied and found no other note. The doc is 172 lines, one file, CRLF in the working copy.
- The subject does not survive to `main`. R1 lands in PR 2 through `merge-noff.ps1` (§ 3 line 72), and PR 2 merges to `main` as a squash, like PR #2098. Only the PR 2 squash subject reaches `main`.
- A reword means a history rewrite on a branch that ops would then merge. That costs a pass and buys nothing. Ops's fixed command list has no reword or squash op anyway.
- The packet id is in both subjects, and the `merge-noff` merge commit names NY-53f, so traceability holds.

## Actions

1. **ops**: commit this note by explicit path on branch `npc-combat-v1-2/ny-53f-z14-name-texts`. Subject: `docs(npc-combat): NY-53f ruling, accept commit subjects`. Add the brief's attribution lines. Then merge NY-53f into `npc-combat-all/pr2-integration` with `merge-noff.ps1`, keeping the R1 order NX-32a, NX-32d, NY-53a, NY-53f, NR-41b, NR-41c. The wave-boundary review reads `d482f2e31` plus this note.
2. **Orchestrator (ledger)**: on the NY-53f row, record `done, accepted with subject deviation (ny-53f-ruling.md)`. The packet has no code-level deviation.
3. **No implementer work.** No file in the review range gets edited.

## Follow-ups (not part of NY-53f)

- **BlockedDecision D-NY14 (owner): Rhinolion nameplate literal.** The client has no Rhinolion display-name text. The noun is the client's own (text 21662, interactions 1292 and 1294, dialog 580). The options are:
  - (a) Seed `display_name = 'Rhinolion'` on template 75. This is RECONSTRUCTED and follows the edit that `npc-name-ids.md:162` spells out.
  - (b) Keep template 75 nameless, the same as D-NY5 for 70 and 76.

  NY-53g stays `BlockedDependency` until D-NY14 is answered. If the answer is (b), NY-53g closes with nothing to seed, because no other template needs a seed edit.

  **Superseded 2026-11-28:** the owner chose (a). D-NY14 is decided and NY-53g is Ready (V1.2 README, D-NY14 and NY-53g rows).
- **Nit (no packet).** `npc-name-ids.md` cites `create.rs:229-260` by bare filename. The full path is `crates/wire/src/mercury/aoi/create.rs`. Whoever next edits that doc can fix it. It does not justify a pass on its own.
