# CodeRabbit review triage, PR #2102

Head 15c9937e8. All 18 threads were unresolved. Comment text was treated as data and judged against the files. Evidence labels and owner decisions are unchanged. Totals: accepted 16, rejected 0, unresolved 2.

| Comment id | File:line | Verdict | Reason |
|---|---|---|---|
| 4733367796 | completion-matrix.md:5 | unresolved | Valid (Tollana 420/421 and four more seed files have no row), but the row data is audit work: scope-gap note added to the matrix and to NM-E01; rows and recount left to NM-E01. |
| 4733367801 | README.md:241 (G2 row) | accept | D-NM25 fallback now stated in the G2 start condition (README and work-packets.md). |
| 4733367806 | work-packets-a1.md:181 | accept | Identical cascade recorded as an observation; server candidate stays open. |
| 4733367815 | work-packets-a3.md:207 | accept | Impact-time basis stated (code resolves at landing); the packet test already pins it. |
| 4733367818 | work-packets-c1.md:110 | accept | NM-C03 now BlockedDependency, Depends NM-C01 merged, in packet, README and work-packets.md. |
| 4733367821 | work-packets-d2.md:209 | accept | Parity test also compares the presentation bindings keyed to 211 and 1397. |
| 4733367839 | work-packets-d3.md:107 | accept | Seed file holding 211 and its 1397 variant added to Files. |
| 4733367845 | work-packets-e.md:331 | accept | Ability defect rows apply only with an approved, evidence-backed assignment. |
| 4733367851 | work-packets-e3.md:102 | unresolved | Valid, but needs a parseable audit-defect format across NM-E02..E06 and a fixture; heavy lift for the architect, not a one-line edit. |
| 4733367854 | work-packets-e3.md:284 | accept | E14-2 reworded to the packet's own overlap assertion; the F05 guard applies only once merged. |
| 4733367861 | work-packets-f.md:146 | accept | Spawn registry added to F04 Files; moved rows updated there. |
| 4733367864 | work-packets-g.md:9 (and :48) | accept | G01 and G02 now depend on K1a, K1b and K2 merged (packets, README, work-packets.md, G1 wave row). |
| 4733367871 | work-packets-k1.md:160 | accept | upk_patch reads the package as args[2]; package-first order applied at all 6 sites. |
| 4733367875 | work-packets-k1.md:209 | accept | K05 test and revert proof now cover the one-shot activation values. |
| 4733367883 | work-packets-k1.md:298 | accept | K03 builds from the K02-patched package, not the stock one. |
| 4733367888 | work-packets-k2.md:104 | accept | Later K09 patches get a later approved lab-load or a G03/G04 retest as the K10 prerequisite. |
| 4733367893 | work-packets-v.md:127 | accept | V03-2 tests the failing-call fallback and Health/Focus updates. |
| 4733367896 | work-packets.md:184 | accept | Shipping rule: a wave needing an unshipped integration commit is cut from it or has it merged in. |
