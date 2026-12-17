// Named request budgets for the review-3 checks (FR-44, C22, D-FR35). The numbers live only in this file. BUDGET holds
// the owner's coded defaults (D-FR35); MEASURED holds the reads and writes the loopback fake counts for the fixture flows.
// Only FR-50 changes MEASURED. A count that moves in any other packet is a finding to report, not a reason to edit these.

export const BUDGET = { routeApply: { fresh: 20, conflict: 22 }, fullFlow: { fresh: 30, conflict: 32 } };

export const MEASURED = {
  routeApply: { fresh: { reads: 12, writes: 3 }, conflict: { reads: 13, writes: 4 } },
  fullFlow: { fresh: { reads: 20, writes: 3 }, conflict: { reads: 21, writes: 4 } },
};
