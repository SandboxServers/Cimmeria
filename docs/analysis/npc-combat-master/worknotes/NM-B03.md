# NM-B03 ruling (review pass 1, verdict decision)

Architect ruling, 2026-11-29. Reviewed head `53600b462` on `npc-combat-master/NM-B03`. Inputs: `work-packets-b.md` § NM-B03 and § NM-B04, contract C8, D-NM3, the coder report and `NM-B03-review-1.md`.

## Ruling: accept, after one fix pass, with follow-up packet NM-B09

NM-B03 meets its own acceptance. Every listed template has a radius or UNRESOLVED, and the unit scale is cited. The review's decision item is about NM-B04's gate, not about NM-B03's quality. The packet is accepted once fix pass 1 below lands and review pass 2 returns `pass`. The RE gap it found (the writer of `PawnAppearanceProxy` `+0x34..+0x40`) becomes a new packet, NM-B09. NM-B03 is not re-opened for it.

## Fix pass 1 (fresh packet-coder, worktree nm-b03)

Apply review-1 fix notes N1, N2 and N3 exactly as written, with one amendment to N3:

- N3 amendment: at line 132, write the full path once, as `docs/reverse-engineering/findings/pru-scavdog-attack-anims.md § 3`. At lines 136, 137 and 141, write `pru-scavdog-attack-anims.md § 3`. `Test-Path` must succeed for the full path and for the two worknote paths.
- Edit only `docs/analysis/npc-combat-master/re/collision-radii.md`. Make one new commit, `docs(re): label collision radii UNRESOLVED for NM-B04 (NM-B03 fix 1)`. Do not amend, rebase, stash or push.
- Docs are CRLF. Run the packet's rule 8 conversion. `git ls-files --eol` must then show `w/crlf`.
- Run every verify command named in N1, N2 and N3, and paste their output into the report.
- Do not touch `straegis-titan-animation-path.md` or this worknote.

Review items 2 to 5 under "Not fixed" need no change in this packet.

## Why C8 is not loosened (review option c rejected)

- The NX-04 physics box and the mesh bounds (`large-creature-physics-extents.md`) are mesh extents. They are not a collision cylinder. The handoff warns against reading a mesh's extent as its gameplay radius (lomiada handoff line 280). NY-54d made exactly that mistake, and D-NM3 replaced it.
- D-NM3 and D-NY2 allow a radius only from client collision evidence, with no substitution. If STRONGLY INFERRED extents were admitted, the evidence policy would change. That needs the owner, and it is not needed yet.
- C8 stays as written: "Radii come only from NM-B03 rows labelled ORIGINAL CLIENT VERIFIED". From now on it also accepts NM-B09 rows with that label.

## Follow-up packet NM-B09 (orchestrator: add it to the ledger and to `work-packets-b.md` Wave B2)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: B2. Status: Ready once NM-B03 is integrated. Depends: NM-B03 integrated.
- Title: PawnAppearanceProxy collision-size source (RE). Branch `npc-combat-master/b09-appearance-proxy-size`, worktree `nm-b09`, integration branch `npc-combat-master/b2-integration`.
- Commit subject: `docs(re): source of the PawnAppearanceProxy collision size (NM-B09)`. Test type: none (docs). Findings: NF-06.
- Files: new `docs/analysis/npc-combat-master/re/appearance-proxy-size.md` (under 300 lines). It may also change the Evidence class cells and Open items 1 to 3 of `re/collision-radii.md`, and nothing else in that file.
- Steps, static only (Ghidra MCP first, then headless by the recipe; no lab, no x64dbg):
  1. Find every store to `+0x34`, `+0x38`, `+0x3c` or `+0x40` through a `PawnAppearanceProxy*`. Start with the xrefs to ctor `0x00ebca70` and to vtable `0x019f0288`, then the holders of `job+0x48`. Scan only the instructions in `0x00eb0000-0x00ec2000`, in chunks below the probe's 400-result cap, and state the coverage.
  2. If a writer exists, name its data source: package property, data table, body-set field or wire field. Read the per-body-set values for the B03 priority templates. Give every value its evidence class.
  3. Settle collision-radii.md open item 2 (which argument is the radius). Use the other callers of `0x0076eb20` named in review-1 "Not fixed" item 2. Also settle open item 3 (whether NPC pawns go through `PawnAppearanceJob`).
- Acceptance: either (a) a named writer, plus a per-body-set radius table with labels, in which ORIGINAL CLIENT VERIFIED rows are allowed; or (b) UNRESOLVED, stating the address ranges and functions covered, plus one exact live recipe: a non-freezing breakpoint on `0x00ebcb20` that logs `proxy+0x34..+0x40` per pawn. The recipe is not run in this packet.
- Inline the same 11 rules as NM-B03 (worktree `nm-b09`, ff-only from `b2-integration`, report path `.claude\reports\npc-combat-master\NM-B09-coder.md`).

## NM-B04 consequence

- NM-B04 stays BlockedDependency. Its dependency changes from "NM-B03, NM-B05 merged" to "NM-B09, NM-B05 merged". Its Gate line is unchanged: the architect lists the rows before dispatch.
- If NM-B09 returns acceptance (b), the orchestrator asks the user for lab time for the live recipe. That is the standing lab-consent rule (D-NY11), not an owner decision. A lab read that yields per-pawn values is labelled Current Cimmeria runtime observed, against the original client binary. The architect rules on whether it qualifies for C8 at the NM-B04 gate.
- Only if both routes stay UNRESOLVED does the architect raise a BlockedDecision for the owner, at the NM-B04 gate: admit STRONGLY INFERRED physics extents for large bodies, or ship NM-B04 as mechanism only with zero seeded rows and keep NF-06's large-body rows as a Known limitation.

## Owed elsewhere (not this packet)

- Close-out, or the doc owner: flag `docs/reverse-engineering/findings/straegis-titan-animation-path.md` § 5 as disputed by `re/collision-radii.md` (review-1 "Not fixed" item 5).
- Orchestrator: the coder reports that `npc-combat-master/b1-integration` did not exist and based the work on `4ab549d29`. Create the integration branch at that SHA before NM-B03 is merged into it.
