# Factory replacement recon (read-only)

## Known
- origin/main 9a02a3691335915716bf019af0dd923fab144376
- #2351 open (head ef-w1l, +2991/-69, touches factory-checks.yml and ~20 workflows; 28 files match factory paths)
- #2338 merged; factory-checks last 3 runs green
- worktree .claude/worktrees/fr-main on branch factory-replacement/fr-main

## Donor
- C:\Users\Steve\source\projects\_donor\skid-patrol-2219 (SandboxServers/skid-patrol-2219), detached HEAD 7979a4e6c2a24cd5428da8cf5432efb86d8fa724 (verified)
- origin/main is 4 commits ahead of that SHA
- No LICENSE/NOTICE/COPYING file in repo root at that SHA (not searched in subdirs). Licensing unresolved.

## Cimmeria rulesets (readable, no permission denial)
- 24891672 "main: merge queue" (active, updated 2026-12-12), target default branch
  - required status check: "ci gate" (integration_id 15368), strict=false
  - pull_request rule: squash only, 0 approvals
  - merge_queue: SQUASH, ALLGREEN, max build 5, max merge 5, min 1, wait 0, timeout 90 min
  - bypass: DeployKey always; RepositoryRole 5 (pull_request mode)
- 24891649 "main: no force-push or deletion" (deletion, non_fast_forward), no bypass
- Classic branch protection for main: 404 not protected (rulesets only)

## Open PRs (14)
- #2351 ef-w1l Event factory wave 1L (TOUCHES factory paths)
- #2350 dependabot cargo; #2097 tools/discord-bridge; #2078, #2070, #2055 dependabot actions
- #2075, #2074, #2073, #745, #718, #617, #605, #604, #603: unrelated, none touch factory paths

## Workflows on origin/main with schedule/workflow_dispatch/workflow_run/issue_comment (line-start grep; includes any in comments)
coverage, launcher-desktop, launcher-release-on-comment, launcher-release, pr-container, prune-container, regen-docs, release-container, release-on-comment, senpai-review, test
(Per-trigger breakdown not done.)

## References to tools/factory in .github on origin/main
- only .github/workflows/factory-checks.yml
