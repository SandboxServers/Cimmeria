# NX-32d ruling (architect)

Packet: NX-32d, Titan animation path, collision radius and RotationRate (RE, docs only).
Range: `6f96424a1..328a556ca` (`e86b3e5ca`, `8f381623b`, `328a556ca`).
Inputs: reviews 1-3, fix-1, fix-2, the coder report, and the spec in
`docs/analysis/npc-combat-v1-2/worknotes/lomiada-uat-2026-11-28-reconcile.md` § 3.
Scope: TEST ONLY / NOT TESTED LIVE. Everything in the finding comes from static reads
(headless Ghidra, package byte scans). No lab or live client was used.

## Ruling

**accept**. The packet ships as it stands, with no history rewrite and no new fix pass.

## Why

1. **The content is done.** Review 3 lists no content fix notes. Every review-1 and
   review-2 content note (N1-N4, N6; N1 and N3 of review 2) is applied and verified.
   The evidence classes are now honest: the "no path" conclusion is STRONGLY INFERRED,
   with U1, U2 and U4 as the checks that would settle it. The 4.2 m half-width and the
   7.2 m reach are STRONGLY INFERRED. The PlaybackChooser layout matches
   `scavdog-attack-binding.md:75-76` and claims no tree position. The diff touches one
   file (253 lines, CRLF in the working copy), and no status doc, generated block or
   code.
2. **D1 (commit subjects) does not justify a history rewrite.** Wave R1 lands through
   `merge-noff.ps1` into the PR 2 integration branch, and main takes PRs as a single
   squashed commit (for example `de83747a1 ... (#1999)`). So the three packet subjects
   never reach main. They only show up inside the integration branch, where the
   `NX-32d` prefix already identifies them. A soft reset needs a lead or ops step that
   is not on the `ops` command list, and it would buy nothing that reaches main. The
   spec subject is a naming convention, not an acceptance criterion: the NX-32d
   acceptance line is "each claim has an address and an evidence class; the open
   questions are listed", and that is met.
3. **D1 (trailers) is not a defect.** Each commit names the model that wrote it: Opus
   for the coder pass, Haiku for fix-1 and Sonnet for fix-2. Every commit carries the
   correct `Claude-Session:` line. The attribution rule asks each committing agent to
   use its own attribution lines. Requiring `Claude Sonnet 5.5` on commits Sonnet did
   not write would make the record less accurate. Do not reword them.

## Shippable as-is

- `docs/reverse-engineering/findings/straegis-titan-animation-path.md` at `328a556ca`.
  The whole note ships, including the § 3 table that marks all 12 sequences "Fix:
  client patch", the § 4 patch outline (out of scope until U3 settles for `Death`,
  `DIdle1` and `DRunF`) and the § 5 radius and RotationRate results.

## Merge instructions (for the orchestrator and ops)

- Merge order is unchanged: NX-32a, NX-32d, NY-53a, NY-53f, NR-41b, NR-41c, each with
  `merge-noff.ps1` into the PR 2 integration branch. Do not reset or reword NX-32d's
  commits.
- At PR 2 time, use the spec subject `docs(re): how the Titan's D* sequences were meant
  to play (NX-32d)` as the NX-32d line in the PR body, so the squash message on main
  carries it.
- The wave-boundary reviewer for R1 should treat review-3 D1 as closed by this ruling.

## Downstream effects (no new packets needed)

- **NR-41d**: the finding says the client has no Titan-specific collision radius (the
  34 UU cylinder is a stock UE3 default). So NR-41d's trigger ("a radius other than
  4.2 m") is **not met**: row 79 stays at 7.2 m, and NR-41d keeps only its other rows.
  Its dependency on NX-32d is cleared when NX-32d merges.
- **NY-53d**: use the `Engine.Pawn` default RotationRate of 20000 (109.86 deg/s) for the
  Titan, named as the engine default in a comment. Whether the client applies it to
  server-driven NPCs stays UNRESOLVED (U5). The dependency on NR-41b is unchanged.
- **Row 1f (Titan animations)**: the answer is "client patch only (G3 / D-NY9)". There
  is no server-only fix, so no server packet follows from NX-32d.

## Follow-ups (already noted, not blocking)

- **Findings index rows.** `docs/reverse-engineering/findings/README.md` has no rows
  for this note or its siblings from NX-04, NX-05 and NX-07. Add all four in one docs
  packet at campaign close-out, or fold them into the R1 wave-boundary fix list. This
  is not NX-32d's job; its spec names one file.
- **U1 and U2 live confirmation.** Read mesh `+0x2a0`/`+0x2fc` on a live Titan to
  confirm the "no tree, no AnimSets" model (U1). The same read settles BodySet `+0x74`
  as `AnimationTreeName` (U2). This needs the lab, and the lab rule is to ask the user
  first. Queue it with the campaign's other lab rows; do not dispatch it from this
  ruling.
- **Titan client patch (§ 4 of the finding).** Any patch work goes through D-NY9. This
  ruling raises no new owner decision.

## Owner decisions

None (no BlockedDecision).
