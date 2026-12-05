# Review-2234 fixes: worknote (part 1)

Campaign: sgw-wiki-batch1. Packet: review-2234 (review notes N1-N31, pass 1). Session stopped on context (blocked: context).

## Done (committed in part 1)

- N1, N3 (decision D-WB22, orchestrator default), N2 (paths, R11, check_layout, WB-01 and WB-05 wording), N4 (WB-23 is a dossier pointer), N5 (R11 added after R10 in work-packets.md; test IP line in R8 region), N6, N8, N9, N12, N13 (WB-11, WB-12, WB-13, WB-16 acceptance lines not yet; WB-12, WB-13, WB-19 acceptance done), N14, N15, N19, N20, N21, N22, N23 (work-packets.md 304 and p0-p1 97-103), N24, N25 (README and WB-08 and WB-17 rows only), N28 (README merge-order note and .gitattributes line), N29, N30 (WB-09 stack/state deletion, C7 config_hash), N31.
- Ledger: D-WB1, D-WB2, D-WB13 removed, D-WB14, D-WB18 superseded, D-WB21, D-WB22 added, F1 rewritten, F2 removed, F13 and F14 superseded, WB-25 row.

## Left (next step: the first item)

1. N7: WB-22 spec in work-packets-p0-p1.md: add "Inputs: the absolute path of the wiki repo's evidence/ (R11). Evidence file names are cited, not copied." Verify: table row count equals files in evidence/p0 plus evidence/p1.
2. N25: split WB-18 into WB-18a (registry, release.ps1, ProbeSchema) and WB-18b (ComposeDriver and tests, plus stack.ps1 checkpoint and restore per N10); WB-17 and WB-08 header Implementer S (WB-08 in work-packets.md, WB-17 in p0-p1); WB-19 depends on WB-17 and WB-18b; WB-20 depends on WB-18b.
3. N10: p0-p1 lines near 211, 244, 248: checkpoint/restore owned by WB-18b; WB-20 adds -ExtensionOverride, WB-21 adds -Database.
4. N11: C10 (p0-p1 181, 225, 229): CLI `run|recover --manifest --sig --pubkey --state-dir --driver compose [--crash-at N] [--hold-after N --hold-file F]`; __main__ loads wikilib.updater.compose_driver:ComposeDriver via importlib; D2 and D6 use --hold-after 4. Verify: python -m wikilib.updater run --help lists all.
5. N16: WB-19 D5 (p0-p1 228): run_release appends to State.history; ComposeDriver.set_flag appends to stack/state/flags.log; D5 asserts neither log has a deploy-mode entry.
6. N17: WB-20 Q2 (p0-p1 246): row count 0 after emptying; count and checksum equal C1 after rebuild.
7. N18: WB-16 (p0-p1 133-139): add I8, I9, I10.
8. N27: C10 lock (p0-p1 183, 185): Driver.pid_alive(pid); stale when boot_id differs or pid_alive is false; FakeDriver knob and unit test.
9. N26: WB-24 (p0-p1 295-308): harness-design.md:22 row; repo-slimming.md:127 verbatim text; design-review.md:48 dated note; interview-log Round 9 table (D-WB3); acceptance grep as in the note.
10. WB-25 spec (new section in work-packets-p0-p1.md after WB-24): repo-slimming hold for every open campaign (NPC Combat first), S1 only on a new campaign, no docs/analysis folder leaves before its campaign is closed and tagged, pre-move grep, wiki and slimming never block NPC Combat or Worldforge (a); source-registration table (b); per-agent budget proposed by P0 and ai-agent-only write-disable (c); versioned offline research snapshot per release manifest (d); gate 6 restore drill names revision history and group rights, plus rights review of full transcripts before import (e). Exact target files: docs/analysis/sgw-wiki/repo-slimming.md, a new source-register table, harness-design.md, launch-gate-evidence.md. Do not edit docs/analysis/sgw-wiki/ itself.
11. Final checks: rg -n "incubator|dot-claude|\.wiki\.md|D-WB13|D-WB14|D-WB18|F13|F14" over the batch (only superseded lines and the intended check_layout and wave lines remain); bareLF=0 for every file; each file under 700 lines.

## Not applied (open decisions)

- docs/campaigns/ conflicts with harness-design § 2 and § 8: architect decides.
- N28 merge-tree check: needs the wave branches, not runnable yet.
- N29 fresh-clone check: not yet run.
- N30 line 121 (C5): no config text to change there; the config_hash change is applied at C7 and its test.

## Last status

No lane check ran (docs only). Line-ending check: bareLF=0 for README.md, RESUME.md, work-packets.md, work-packets-p0-p1.md.