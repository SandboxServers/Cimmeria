# RESUME: npc-combat-master

Campaign: master NPC combat reconstruction. Ledger: [README.md](README.md). Final directive (2026-12-01): [directive-final-disposition.md](directive-final-disposition.md), packets [work-packets-final.md](work-packets-final.md). Addendum 4: [addendum-4-disposition.md](addendum-4-disposition.md), [work-packets-ad4a.md](work-packets-ad4a.md). Owner decisions: [owner-decisions.md](owner-decisions.md). Lessons: [worknotes/lessons-2026-12-01.md](worknotes/lessons-2026-12-01.md).

## State (2026-12-01, origin/main ba4f1b330)

- Merged since 77856b5d4: #2134, #2135 (A4), #2136 (K06, patch not lab-loaded), #2137 (E2), #2138 (B07a, B07b), #2139 (addendum 4), #2140 (D32), #2141 (T05, D29), #2142 (A29), #2143 (wave H0: P01, T01..T04), #2144 (NM-A28).
- Open: none from the earlier waves; PR #2145 (final directive) carries this ledger.
- The final directive adds 13 packets: J0 (Q01, Q02, H01, H02, H04a, H04b), J1 (H03, H05, H06a, H06b), J2 gated (H03b, H04c, Q03), and amends D34, M02, C15b, V01, D18, A30, T06, B14 (rule 11 met).
- Nothing is live-verified. No campaign patch has been client-loaded.

## Next actions (in order)

1. Dispatch NM-T08 (older yaw-path docs; H0 merged).
2. Dispatch wave J0: NM-Q01 first (one PR per packet); H01, H02, H04a, H04b in parallel. Q02 after Q01 merges; it writes the first checkpoint, then runs every 24 h.
3. Continue H2..H4 and A6 (A24, A26a, A26b, A27 Ready) per README § Waves; J1 as slots free.
4. Ask D-NM43 when Q01 marks the first test batch ready (non-blocking; D-NM22 and D-NM26 stand until then).
5. Keep the earlier waves (V0, B2b, D2, A12b, C4, E2b) moving per README § Remaining PRs.

## Policies (D-NM42; directive-final-disposition.md § 2)

- P1 autonomy: keep dispatching while a packet is Ready; ask only at a gate, on new client-patch scope, a lab or deploy action, a serious regression, or when no work remains; batch non-urgent questions with the checkpoint.
- P2 batched gameplay testing through the NM-Q01 test-readiness queue; P3 technical lab gates (V00, patch lab-loads such as A12b-4, the V07 baseline, shared patches) run outside batches, each after the user's yes and a lease.
- P4 merged is not deployed: a batch handoff passes the 16-step check first. P5 ids `TB-<yyyymmdd>-<n>`, `TC-<subject>-<nnn>`; results PASS, FAIL, PARTIAL, NOT TESTED, NOT APPLICABLE, BLOCKED.
- P6 C17 first: every status report leads with the per-NPC C17 matrix (NM-M02, `registry/npc-completion.md`); until M02 merges it says so and gives no completion figure. Packet completion is not gameplay completion.
- P7 a 24-hour checkpoint (NM-Q02); with nothing ready it says "No meaningful new gameplay test batch is ready yet. Development is continuing."

## Open decisions

- New: D-NM43 (release cadence, non-blocking); D-NM44 (music, NM-H03b gate); D-NM45 (tactics and cover, NM-H04c gate).
- Existing: OD-4 (NM-B04 gate), OD-8a..c, BD-L1 (Lomiada), D-NM34..D-NM41 at their gates; OD-6 and OD-9 per patch and per run.

## Rules to remember

- No client bytes in the repo; status docs change once, in NM-G07; reviewers run the live-DB tiers locally.
