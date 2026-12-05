# SGW wiki, batch 1: W1, P0 contract tests, P1

> **Type:** Campaign ledger (findings, decisions, packet status)
> **Audience:** The orchestrator running the batch, packet reviewers, the owner for the decisions marked BlockedDecision
> **Last updated:** 2026-12-05
> **Status:** Designed. No packet dispatched. Packets: [work-packets.md](work-packets.md) (rules, contract, waves 1 and 2) and [work-packets-p0-p1.md](work-packets-p0-p1.md) (waves 3 and 4, export, docs follow-up). Resume card: [RESUME.md](RESUME.md).

The design dossier is [../sgw-wiki/](../sgw-wiki/README.md) as merged in #2220, #2229 and #2230. This batch builds **W1** (the wiki repo skeleton, its harness and its CI) and the **narrow P0 and P1** the dossier's README asks for: the contract tests from the second review ([design-review.md § 4](../sgw-wiki/design-review.md#4-second-review-contracts)) and the structured-data qualification ([information-architecture.md § 3.3](../sgw-wiki/information-architecture.md#33-recommendation-bucket-with-the-seed-as-the-agents-fact-source)). Bulk content, production publishing and migration packets are written only after P0 and P1 report.

Two rules bind every packet:

1. **Prototype results never satisfy a launch gate.** Results go to `evidence/p0/` or `evidence/p1/` with `"prototype": true`; nothing in this batch writes `evidence/gates/` ([launch-gate-evidence.md § 1](../sgw-wiki/launch-gate-evidence.md#1-rules), rule 2). The test cases are kept so W3, A0, S1 and W4 can rerun them against real builds.
2. **Throwaway local stack only.** Docker on the workstation, bound to loopback, torn down after each packet. No DNS, colo, node3, Hyper-V or VM work, no lab, no live wiki writes. Anything else needs the owner first.

## Scope

| In this batch | Gate prototyped | Packets |
|---|---|---|
| W1: repo skeleton, agents, skills, hooks, CI workflows, evidence and manifest tooling | (W6's evidence check is built later) | WB-01 to WB-08 |
| Throwaway stack and API test base | — | WB-09, WB-10 |
| Publisher merge guard and the four race tests | 10 | WB-11 |
| Effective-rights matrix of every scripted account | 10 | WB-12 |
| Reviewed-mark input (patrol-log mirror) | 10 (review marks), 6 (restore check input) | WB-13 |
| Upload queue, configuration (a) and (b) | 13 | WB-14, WB-15 |
| Updater transaction and its drills | 6 | WB-17, WB-18, WB-19 |
| Bucket write isolation and qualification (P1) | 14 | WB-16, WB-20, WB-21 |
| Findings report | — | WB-22 |
| Export to the real repo | — | WB-23 |
| Dossier follow-up for D-WB3 | 12 | WB-24 |

**Deferred to a later P0b** (not sliced here): both sign-in providers and the rename test (gate 1), the kill-switch drill, the packet-approval prototype and the Moderate-access edit test (gate 12, now hash-only, D-WB3), the pinned lesson load, the Haiku and Sonnet prose benchmark, the sourced ability page, and the full restore drill.

## Findings

| # | Finding | Evidence | Packet |
|---|---|---|---|
| F1 | W1 waits on "Owner creates the repo", but every repo tool this campaign runs on (`mk-worktree.ps1`, `ship.ps1`, the merge queue, `ops`) works only on Cimmeria | `tools/build-lane/mk-worktree.ps1`, `tools/ship.ps1` | WB-01, WB-23 (D-WB1) |
| F2 | A nested `CLAUDE.md`, `AGENTS.md` or `.claude/` under a Cimmeria folder is picked up by Cimmeria sessions that read files there, so the wiki's orchestrator rules would leak into Cimmeria workers | Claude Code and Codex load nested instruction files on demand | WB-01 (D-WB13) |
| F3 | MediaWiki treats an edit as no conflict when the same user made every edit since the base revision, and saves over it. Two runs of the one `publisher` account can therefore overwrite each other without an edit conflict | MediaWiki `EditPage` (same-user conflict rule) | WB-11 |
| F4 | `baserevid` alone merges non-overlapping edits ([harness-design.md § 4](../sgw-wiki/harness-design.md#4-the-content-pipeline)). Whether the API path runs `EditFilterMergedContent` on the post-merge text is undocumented; the guard logs the hash it receives, which settles it | Help:Edit conflict; the hook and API:Edit pages are silent | WB-11 |
| F5 | MediaWiki's `rev_sha1` is base-36 SHA-1, so approved hashes (SHA-256) cannot be compared with it; the publisher hashes revision text itself | MediaWiki revision schema | WB-11 |
| F6 | Custom rights that no grant lists are dropped from a BotPasswords session, so `editrecord`, `editreview`, `editagentpages` and `editsync` must be mapped into `$wgGrantPermissions` or every bot loses them | Manual:Bot passwords (rights are user rights ∩ grants) | WB-09, WB-12 |
| F7 | `edit` is a global right, so namespace protection keeps other accounts out of a bot's namespace but does not keep a bot out of open namespaces. A second layer is needed; AbuseFilter filters cannot be written from the repo or the API, so P0 uses a small permission fence (D-WB9) and reports the core-only result too | MediaWiki rights model; AbuseFilter has no filter-write API | WB-12 |
| F8 | Every logged-in account, bots included, is in the implicit `user` group. A deploy-mode flag that revoked rights from `user` would strip the bots that step 5 needs | `$wgRevokePermissions` semantics | WB-09 (D-WB7) |
| F9 | `$wgReadOnly` blocks bot writes as well, so a release run while it is set cannot install anything | Manual:$wgReadOnly | WB-17, WB-19 (D-WB8) |
| F10 | Old file versions live in `images/archive/`, deleted ones in `images/deleted/`, and stashed uploads in the temp zone (`images/temp/` by default); a static server that serves `images/` must refuse all three plus `lockdir/` | MediaWiki file backend layout; [security-design.md § 7](../sgw-wiki/security-design.md#7-uploads) | WB-09, WB-14 |
| F11 | Patrolling is possible only while the edit is in recent changes (`$wgRCMaxAge`), and a patroller's groups can change after they patrol; the mirror must check groups when it mirrors and run well inside that window | Manual:Patrolling | WB-13 |
| F12 | § 5.1 names no writer for `Data:`, `Transcript:` or `Update:` (all bot-only in information-architecture § 1). P0 leaves them sysop-only and reports it | [harness-design.md § 5.1](../sgw-wiki/harness-design.md#51-scripted-accounts-who-writes-what) | WB-12 (D-WB20) |
| F13 | Workflows under `incubator/.../.github/` never run in Cimmeria; until the export they are checked only by a static policy script | GitHub runs root `.github/workflows/` only | WB-06, WB-23 |
| F14 | A `.py` change anywhere in Cimmeria counts as code, so each incubator PR runs the full Rust `build-and-test` job in the merge queue | [pre-pr-checks.md](../../agents/pre-pr-checks.md) (the `changes` filter) | D-WB14 |
| F15 | `mediawiki:1.47` and `mariadb:11.4` exist on Docker Hub (checked 2026-12-05); packets pin them by digest | `docker manifest inspect` | WB-09 |
| F16 | The owner dropped signed packet approvals: a named maintainer's label or comment approves, and dispatch refuses a packet whose body hash differs from the one recorded at approval. Gate 12's "edit the approval comment" half becomes an accepted risk, because elevated repo access is trusted. The publisher approval record stays CI-signed | Coordinator message, 2026-12-05 | WB-24 (D-WB3) |

## Decisions

| ID | Decision | Status | Reason |
|---|---|---|---|
| D-WB1 | Incubate the wiki repo in Cimmeria at `incubator/cimmeria-wiki/` until the owner creates the real repo; WB-23 moves it out with history (`git subtree split`) and deletes the incubator in the same change | **BlockedDecision** (proposed by the architect; the owner confirms or vetoes before wave 1) | F1: the campaign tooling exists only here. The alternative is the owner creating the repo first plus an ops packet that teaches `mk-worktree` and `ship` a second repo |
| D-WB2 | Release manifests and publisher approval records are signed with Sigstore cosign keyless, the identity pinned to `release.yml` on `refs/heads/main` and GitHub's OIDC issuer, verified offline against a pinned trusted root. P0 uses a throwaway local ed25519 key behind the same `verify_*` interface | **BlockedDecision** (owner; needed before W3, not before this batch) | It is the one deploy trust anchor ([security-design.md § 3.4](../sgw-wiki/security-design.md#34-the-public-infra-repo-t9)); keyless avoids a long-lived key in CI |
| D-WB3 | **Packet approvals are hash-only, with no signing.** Approval is a label or comment by a named maintainer; dispatch re-reads the issue body and refuses the packet if its SHA-256 differs from the hash recorded at approval. No signatures, no pinned maintainer keys. Anyone with elevated repo access is trusted. Changes only repo-slimming § 4.3 and S1; the publisher approval record stays CI-signed on `main` | **Decided** (owner, 2026-12-05) | Owner decision. The dossier is not edited here; WB-24 carries the exact line changes |
| D-WB4 | Prototype namespace IDs: `Record:` 3022 (talk 3023), `Review:` 3024 (talk 3025) | Decided (architect) | information-architecture § 1 lists both namespaces' rules but no IDs; next free even IDs after `Feedback:` 3020 |
| D-WB5 | Wiki-side code is Python 3.13 (stdlib `unittest`, `urllib` as the API client) and PowerShell 7. PHP only for `LocalSettings.php`, overlays and one small in-repo extension (`CimWikiGuard`) whose hooks MediaWiki requires; Lua only for P1's Bucket modules | Decided (architect) | The brief's "Python/PowerShell only for the wiki side", read as: nothing that can be Python is PHP |
| D-WB6 | Evidence JSON contract `cimwiki-evidence/1`; the writer refuses `gates/`, and `check_evidence.py` fails any `p0`/`p1` file without `"prototype": true` and any `gates/` file with it | Decided (architect) | launch-gate-evidence rule 2, enforced by code |
| D-WB7 | Deploy mode is a flag file read by `LocalSettings.php` that sets `edit`, `createpage`, `createtalk`, `upload`, `reupload`, `move` and `createaccount` to false for `*`, `user`, `autoconfirmed`, `trusted`, `moderator`, `sysop`, `ai-agent` and `feedback-bot`; `import-bot` and `sync-bot` keep them through their own groups | Decided (architect) | F8; separate from `$wgReadOnly` as security-design § 3.4 requires |
| D-WB8 | `$wgReadOnly` set before a run: the updater changes nothing, records `deferred-read-only` and pages the owner. Set during a run: step 5 fails, the checkpoint is restored, the deploy flag clears after a passing health check, and `$wgReadOnly` stays set | Decided (architect) | F9; the updater never clears `$wgReadOnly` (security-design § 3.4) |
| D-WB9 | P0's second layer is a namespace fence in `CimWikiGuard` (`getUserPermissionsErrors`) per scripted group; AbuseFilter's tag action and its second-layer filters are W3 work, and W3 decides whether the fence stays | Decided (architect) | F7; deterministic and testable from the repo |
| D-WB10 | Reviewed marks mirror MediaWiki's patrol log: only a `patrol` entry (never `autopatrol`) by a current `moderator` or `sysop` for the page's current revision produces a mark; `publisher` (group `ai-agent`) is the only holder of `editreview`. Accepted pending WB-13's evidence | Decided (architect, as harness-design § 5.1 asks) | MediaWiki authenticates the patroller and binds the revision; no other review input exists |
| D-WB11 | Custom rights are mapped into grants (`cimwiki-records`, `cimwiki-review`, `cimwiki-agentpages`, `cimwiki-sync`) and bot passwords are created with them | Decided (architect) | F6 |
| D-WB12 | Test accounts reach `autoconfirmed` through `APCOND_INGROUPS` on a rights-free test group `p0-autoconfirm`; the production thresholds stay as designed | Decided (architect) | Deterministic without waiting 7 days or making 15 edits |
| D-WB13 | In the incubator the harness lives at `dot-claude/`, `CLAUDE.wiki.md` and `AGENTS.wiki.md`; WB-23 renames them to `.claude/`, `CLAUDE.md` and `AGENTS.md` | Decided (architect) | F2 |
| D-WB14 | Each wave ships as **one integration PR** (ops merges packet branches into `sgw-wiki/wave<N>` with `merge-noff.ps1`) | Decided (architect) | F14: one full CI run per wave, not per packet; packets touch disjoint files |
| D-WB15 | The owner confirms the three pending dossier refinements before the packets that test them: D-W13/D-W14 (script publisher, hash approvals, revision-bound mark) before WB-11 and WB-13; D-W19 (signed manifest and updater) before WB-17 to WB-19; D-IA3 (Bucket only if P1 passes) before acting on WB-22's recommendation | **BlockedDecision** (owner) | [sgw-wiki README](../sgw-wiki/README.md) lists all three as awaiting confirmation |
| D-WB16 | If neither upload configuration passes, there is no fallback: limiting uploads to `trusted` is a change to D-W6 for the owner | **BlockedDecision if it happens** (owner) | security-design § 5.1 |
| D-WB17 | P1 runs on MariaDB 11.4 first (D-IA5). WB-21 reruns on MySQL 8.4 only if WB-16 or WB-20 fails for a database-specific reason | Decided (architect) | Bucket is tested upstream on MySQL |
| D-WB18 | No Cimmeria CI job for the incubator. Local `test.ps1` (unit and lint) is the merge check, rerun by each reviewer; the wiki workflows first run for real after WB-23 | Decided (architect) | F13; a path-filtered Cimmeria job would be deleted at export anyway |
| D-WB19 | Contract tests run only through `tools/dev/test.ps1 -Contract`, which fails (does not skip) when the stack is down | Decided (architect) | A silent skip would look like a pass |
| D-WB20 | `Data:`, `Transcript:` and `Update:` are protected by `editgenerated`, held by `sysop` only in P0; W3's architect assigns the writer | Decided (architect), follow-up for W3 | F12 |
| D-WB21 | The owner creates the real wiki repo (name, visibility) and enables GHCR for it | **BlockedDecision** (owner) | Blocks WB-23 and any real CI run |

## Packets

Implementer key: **H** = Haiku `packet-coder`; **S** = Sonnet `rust-gameserver-dev`; **D** = `documentation-writer`. Every packet is `Host: windows`. Each wave merges into its integration branch in the order listed, then ships as one PR (D-WB14).

| Packet | Title | Wave | Impl | Depends on | Status |
|---|---|---|---|---|---|
| WB-01 | Incubator root, layout check, test runner | 1 | H | D-WB1 | BlockedDecision |
| WB-02 | Agent definitions, part 1 | 1 | H | WB-01 | BlockedDependency |
| WB-03 | Agent definitions, part 2 | 1 | H | WB-01 | BlockedDependency |
| WB-04 | Skill stubs and the agent-pages lock | 1 | H | WB-01 | BlockedDependency |
| WB-05 | Hooks and settings | 1 | H | WB-01 | BlockedDependency |
| WB-06 | CI workflows and workflow policy check | 2 | H | wave 1 | BlockedDependency |
| WB-07 | Evidence writer and evidence check | 2 | H | wave 1 | BlockedDependency |
| WB-08 | Release manifest and approval record: schema, build, sign, verify | 2 | H | wave 1 | BlockedDependency |
| WB-09 | Throwaway stack | 2 | S | wave 1 | BlockedDependency |
| WB-10 | API client, stack info, contract test base | 2 | H | wave 1 (stack smoke after WB-09) | BlockedDependency |
| WB-11 | Publish guard, publisher prototype, four race tests | 3 | S | wave 2; D-WB15 | BlockedDecision |
| WB-12 | Namespace fence and effective-rights matrix | 3 | S | wave 2 | BlockedDependency |
| WB-13 | Reviewed-mark mirror | 3 | S | wave 2; D-WB15 | BlockedDecision |
| WB-14 | Upload configuration (a) and the shared upload suite | 3 | S | wave 2 | BlockedDependency |
| WB-15 | Upload configuration (b) | 3 | S | WB-14 | BlockedDependency |
| WB-16 | Bucket write isolation (P1) | 3 | S | wave 2 | BlockedDependency |
| WB-17 | Updater state machine | 4 | H | wave 3; D-WB15 | BlockedDecision |
| WB-18 | Updater compose driver and release images | 4 | S | wave 3; D-WB15 | BlockedDecision |
| WB-19 | Updater drills | 4 | S | WB-17, WB-18 | BlockedDecision |
| WB-20 | Bucket qualification (P1) | 4 | S | WB-16 | BlockedDependency |
| WB-21 | Bucket rerun on MySQL 8.4 (conditional) | 4 | S | WB-16/WB-20 failing on MariaDB | BlockedDependency |
| WB-22 | P0/P1 findings report | 4 | D | WB-11 to WB-20 | BlockedDependency |
| WB-23 | Export to the real wiki repo | — | ops + H | D-WB21, wave 4 merged | BlockedDecision |
| WB-24 | Dossier follow-up: packet approvals hash-only | — | H | none | Ready |

**Merge order.** Wave 1: WB-01 into `sgw-wiki/wave1` first; WB-02 to WB-05 are cut from `sgw-wiki/wave1` after that merge and merge in number order. Wave 2: WB-06, WB-07, WB-08, WB-09, WB-10. Wave 3: WB-12, WB-14, WB-15, WB-16, WB-11, WB-13 (WB-15 is cut from WB-14's branch). Wave 4: WB-17, WB-18, WB-19, WB-20, WB-21 if run, WB-22 last. WB-24 ships alone, any time.

**Stack concurrency.** At most three packets with a running stack at once (each is about 1.5 GB of containers). Every stack has its own compose project name (`cimwiki-<worktree>`) and its own loopback ports.

## What is not tested

Everything above is a plan. No packet has run; the stack, the hook behaviour (F3, F4, F6), Moderation's upload path and Bucket on MariaDB are unverified until their packets report.
