# factory-replacement: resume card

> **Type:** Reference · **Audience:** The orchestrator resuming this campaign, the owner · **Updated:** 2026-12-19
> **Companions:** [ledger](README.md), [wave 7 packets](packets-w7.md), [owner answers 2026-12-19](worknotes/owner-answers-2026-12-19.md), [#2351 note](worknotes/issue-2351-note.md), [sign-off](worknotes/signoff.md), [PR body draft](pr-body.md)

**State (2026-12-19): close-out complete; the campaign PR is open.** Wave 7 is complete. Waves 7a, 7b and 7c and the campaign reviews all returned `ship` (campaign review pass 2 at `6e02e983c`, merged as `9fab17270`, the `fr-main` tip). The campaign PR is [#2356](https://github.com/SandboxServers/Cimmeria/pull/2356), opened 2026-12-19 per D-FR15. It awaits CI and the owner's merge. Nothing is activated. Rollback SHA `9a02a3691335915716bf019af0dd923fab144376`.

**Retired state:** every packet worktree is retired and the packet branches stay local. Only `fr-main` is pushed.

**Who does what:**

- **Orchestrator:** nothing is dispatched until CI reports or the owner answers. On a CI failure, send fix notes to a fresh `packet-coder` and have `ops` push `fr-main`. Coders never push.
- **Owner, now:** merge #2356 once CI is green.
- **Owner actions:**
  1. Close PR #2351 with [the drafted note](worknotes/issue-2351-note.md), minus its last "Suggested disposition" line.
  2. Check that the `main` ruleset still requires only `ci gate` (D-FR23).
  3. Create and install the GitHub App (D-FR18), without `workflows` permission or a ruleset bypass.
  4. Register the runners, including the lab runner (D-FR21).
  5. Create the `factory-inference` Environment secret and an Anthropic Console workspace with a spend limit.
  6. Create the variables `FACTORY_PAUSED` (set to paused) and `FACTORY_MODE` (`off`).
- **Owner, open:** D-FR35 (budgets) is still open. It blocks every paid turn in R2 and R3.

**After the merge:** the R1 to R4 staged rollout starts. Each stage's entry conditions are in [owner-answers-2026-12-19.md](worknotes/owner-answers-2026-12-19.md) and the review rulings it links. R2, R3 and R4 each get their own campaign.

**Hazards:**

- No paid turn before E-R2-1, E-R2-2, E-R2-8 and E-R2-9 (D-FR39 plus D-FR40 put an API key and file reads in one process).
- D-FR21c: a self-hosted runner may hold the key, the game install and the lab token together; the bounds rest on reviewed code.
- No new CLI command, no `policy.json` change, no golden or `MEASURED` change, `CODES` 18.
- `factory/**` is LF; `docs/**` is CRLF. Never `git worktree prune`. No real login, token or IP.
