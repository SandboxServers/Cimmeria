# #2351 comment draft (not posted)

> **Type:** Reference · **Audience:** The owner · **Updated:** 2026-12-17
> **Companions:** [ledger](../README.md), [PR body draft](../pr-body.md)
>
> Draft only. Posting and closing are the owner's call (D-FR16). It names no login, token or address.

**Draft comment for #2351:**

The event factory this PR hardened was retired on the `factory-replacement/fr-main` branch (not on `main`), and a port of the Node factory replaced it. The port is inert and has never run against live GitHub. What happened to this PR's safeguards:

**Carried.**

- The workflow safeguards (FR-03): `factory/*` branches run on GitHub-hosted runners, and the comment and review triggers ignore bot senders and comments carrying the `<!-- cimmeria-factory:` marker. The marker prefix changed from `<!-- factory:` because the old pattern would never match the new prefix.
- The guard tests (FR-04): the routing matrix shows `merge_group` reaching the colo while a `factory/*` PR and push do not.
- FR-38's trigger matrix: 11 contexts tested, and `ci gate` now refuses a required but skipped `factory` job.

**Not carried, and why (D-FR11).** The loop guard (loop-graph, loop-limits, the regen-docs generation counter, `tools/factory/loopguard*`) belongs to the retired design. The Node factory bounds a run differently: a claim per approval generation, a request budget per flow, and a live pause check before every write.

**Suggested disposition (D-FR16, owner):** close this PR once the campaign PR lands, or earlier if you prefer; nothing here needs rebasing.
