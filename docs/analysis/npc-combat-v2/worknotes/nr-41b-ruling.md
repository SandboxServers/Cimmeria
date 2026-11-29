# NR-41b ruling (architect, review pass 1 ended on `decision`)

Inputs: `.claude/reports/npc-combat-v2/NR-41b-review-1.md`, `NR-41b-coder.md`, spec `docs/analysis/npc-combat-v1-2/worknotes/lomiada-uat-2026-11-28-reconcile.md` § 3 (NR-41b, NR-41d, NY-53d), range `6f96424a1..e205d9423` (one file, `docs/reverse-engineering/findings/pru-scavdog-attack-anims.md`).

Everything in this note is TEST ONLY / NOT TESTED LIVE: the finding is static reads, no lab run, no Ghidra run.

## Ruling

**Accept, with a fix pass and one follow-up packet.** NR-41b answered every question its spec asked (PRU, ScavDog bite, 3100 cause, collision and RotationRate of ScavDog, Twilla, Carnosaur, Rhinolion). The review's six fix notes are label and scope corrections, not wrong answers. D1 is not an NR-41b defect: NR-41d was specced on a premise (per-creature radii over 1.5 m) that the evidence removed, and NR-41d names BattleWalker, which NR-41b was never asked to measure. That is an NR-41d re-slice, ruled below.

No owner decision is needed. No `BlockedDecision`.

## 1. Fix pass on NR-41b (fresh packet-coder, then review pass 2)

Apply the review's N1-N6 exactly as written, plus N7 and N8 below. Same worktree `nr-41b`, same file, one new local commit (do not amend; D3 accepted, see § 4).

- **N7 (index row, ruled into this pass, not wave close-out).** Add one row to the hand-written table in `docs/reverse-engineering/findings/README.md`, after the `scavdog-attack-binding.md` row (line 114), in its shape: `| \`pru-scavdog-attack-anims.md\` | NR-41b (npc-combat v2, 2026-11-28) | PRU and ScavDog attack animations, the 3100 one-shot hypotheses, creature collision cylinder and RotationRate (static RE, no code changed) | Class per row (see file); no binary function decompiled |`. Do not touch the `<!-- gen:re-findings-count -->` block on line 3; `regen.py` owns it.
- **N8 (§ 4 NR-41d bullet).** Replace the bullet "**NR-41d (reach and spacing).** Use 34 UU ... (there is none)." with: "**NR-41d (reach and spacing).** The client cylinder gives no per-creature radius (34 UU for every creature measured here, STRONGLY INFERRED per § TL;DR). Per-creature reach must come from physics-asset box extents, as the Titan's did (NX-04, [straegis-titan-assets.md](../../../reverse-engineering/findings/straegis-titan-assets.md)). This packet did not read the `RB_BodySetup` boxes of `MOB_Carnosaur_Physics`, `MOB_Rhinolion_Physics` or the BattleWalker's physics asset; NR-41e does." Verify: § 4 names NR-41e and the three physics assets.

Rules for the fix coder (it does not read CLAUDE.md):
- Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nr-41b`; PowerShell only; start every call with `Set-Location <that path>;`.
- Edit only `docs/reverse-engineering/findings/pru-scavdog-attack-anims.md` and `docs/reverse-engineering/findings/README.md`.
- Docs are CRLF: after writing each file run `$p='<abs>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`.
- No cargo, no lane (docs only). `git -C <wt> diff --stat` must show only those two files.
- No new evidence and no new claims beyond the fix-note text; never copy client files or decompiled bodies.
- One local commit, files added by explicit path, subject `docs(re): NR-41b review pass 1 fixes`, with the brief's attribution lines. No push, no stash, no prune.
- Keep the file under 500 lines (it is 223).

Review pass 2 checks N1-N8 only.

## 2. Follow-up packet NR-41e (new, RE) and NR-41d re-spec

**NR-41e Large-creature physics extents (RE).** Agent game-archaeology-specialist. Host: windows. Worktree `nr-41e`, branch `npc-combat-v2/nr-41e-creature-physics-extents`, cut by `ops` at the integration head after NR-41b merges. Commit `docs(re): physics-box extents of Carnosaur, Rhinolion and BattleWalker (NR-41e)`.
- Files: new `docs/reverse-engineering/findings/large-creature-physics-extents.md`; one row in `docs/reverse-engineering/findings/README.md`; one "Superseded in part by" line under the collision bullet of `organic-creature-assets.md` (line 147) and its open question (line 251).
- Do: for Carnosaur (t71, `MOB_Carnosaur_Physics` export 47), Rhinolion (t75, `MOB_Rhinolion_Physics`) and BattleWalker (t70 and lineup 1569, the physics asset named by `BS_MOB_BattleWalker` in `MOB_BattleWalker.upk`), read every `RB_BodySetup` box (X, Y, Z half-extents, UU) and the skeletal mesh bounds, by the NX-04 method in `straegis-titan-assets.md` § 4. Report per creature the largest horizontal half-extent in UU and in metres (100 UU = 1 m, as NA31 and NX-04 use). Optionally, if a static read settles it cheaply, answer NR-41b U5 (which pawn class the client spawns for these templates); otherwise leave U5 open.
- Rules: Q1, Q3, Q6, Q9, Q10 of the reconcile § 3. Docs-only lane: run Q6, then `git -C <wt> diff --stat` shows only the named files. Each number gets an evidence class.
- Output: a table `template | physics asset export | largest horizontal half-extent (UU, m) | class`, feeding NR-41d.

**NR-41d re-spec (replaces the reconcile § 3 NR-41d paragraph; the ledger owner copies it there at wave close-out).** Depends: NX-32c merged, NR-41e merged, NX-32d radius. Status: BlockedDependency until then.
- Rows in `db/resources/Entities/Seed/npc_melee_reach.sql` for each NR-41e creature whose largest horizontal half-extent is over 1.5 m: `reach_m` = 3.0 + that half-extent, the NX-32c Titan formula. Comment per row: `-- STRONGLY INFERRED (NR-41d): 3.0 + the <h> m physics-box half-width (NR-41e, ORIGINAL CLIENT VERIFIED box); collision cylinder 34 UU for every creature (NR-41b)`. A creature at or under 1.5 m gets no row (the 3.0 default holds) and is named as such in the report.
- Titan row 79: change it only if NX-32d reports a different half-width than 4.2 m; the cylinder radius is no longer an input (NR-41b: 34 UU for every pawn).
- Tests: one per row as in NX-32c (at reach minus 0.5 m the creature launches its melee; a template without a row keeps 3.0). Revert proof: removing a row fails its test.

NR-41e is a single docs-only packet: it ships into PR 2 after the R1 wave (merge order NX-32a, NX-32d, NY-53a, NY-53f, NR-41b, NR-41c, then NR-41e), with `merge-noff.ps1`, and gets its own packet review; the R3 wave review covers NR-41d.

## 3. NY-53d: unblocked on the NR-41b side, no owner call

The reviewer asked whether the owner should confirm the 109.9 deg/s cap. Ruled not needed: the NY-53d spec already says "rate from NR-41b's RotationRate per creature or the engine default", and NR-41b found no per-creature value, so the engine default applies. Smoothing a server-sent facing is a server-authoritative fix that needs no client patch, and it answers Lomiada's report 7b directly. Spec amendment for NY-53d (copied into the ledger with NR-41d):
- One constant, 20000 rotator units/s (about 109.9 deg/s), for every NPC; comment `// ORIGINAL CLIENT VERIFIED value (Engine Default__Pawn RotationRate, NR-41b); UNRESOLVED whether the client smooths server facing (NX-32d U5, lab L3-R); the server caps it either way`.
- No per-creature table (no creature overrides it).
- NY-53d still waits on L3-R (lab, ask first).

## 4. Other review items

- **D2 (index row):** folded into the fix pass as N7.
- **D3 (commit subject):** accepted as is. No amend or history rewrite; the fix commit uses the conventional prefix.

## 5. For the ledger

- NR-41b: fix pass (N1-N8), then review pass 2, then merge in the R1 order.
- New: NR-41e (Ready after NR-41b merges).
- NR-41d: re-specced, depends on NR-41e.
- NY-53d: rate settled (engine default); still gated on L3-R.
- Lomiada's rules: no damage balancing here (reach rows are spacing, not damage); no generic humanoid substitution (PRU stays without an attack one-shot, no tank-body swap); shared pipeline first (one reach formula and one turn-rate constant for all creatures, no per-creature workaround).
