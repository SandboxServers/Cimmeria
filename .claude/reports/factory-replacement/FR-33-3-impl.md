# FR-33.3 impl report

Commits: c92317d47 (claim format, state derivation, admission), e9f02e220 (guard updateComment for own claim), final slice (route claim, run ownership check).

Steps: claim.mjs postClaim/lostClaim/supersedeBody; policy.claim.ttlMinutes=60; admit returns approverHolds; seedApproval reuses admission's approval read; entry.mjs and trace.mjs post the claim after the gate and stamp subject.claim (shadow: synthetic id 0); run.mjs checks ownership before preModelCheck (L4 re-recorded via record-local); pipeline lets the subject's own claim PATCH past the approved-scope check (guard still limits it to that comment id).

Deviations: forwarded counts +1 (the claim) in N5, P4/P5, FR-34, pipeline, converge, trace tests; policyVersion golden values changed in part 1; goldens regenerated (triage: claim write, attempted/effective/forwarded 3, reads 12, expect.writes 3; shadow: synthetic claim write, attempted 3); cli-parity pins FACTORY_NOW on both sides; claim posted in entry.mjs via a precomputed route() to avoid editing ported route.mjs. Publication order and N4 recovery ordering left to FR-33.4.

Requests: fresh triage reads 12 + writes 3 = 15 (budget 15); conflicting kind 13+4 = 17 (budget 20).
Totals: npm run test:factory pass 1573, fail 0, skipped 92 (baseline). sync check ok. No file over 700 lines.
Revert proof: making the lost-claim branch never stop leaves the loser calling the model; N3 two deliveries fails; restored, passes.
