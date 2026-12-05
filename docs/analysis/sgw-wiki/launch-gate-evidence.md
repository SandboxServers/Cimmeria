# SGW wiki: launch gate evidence

> **Type:** Reference (the contract between the launch gates and the build packets)
> **Audience:** The architect who slices the build campaigns, and whoever signs off W6
> **Last updated:** 2026-12-05
> **Status:** Planned. No gate has evidence yet.

The 14 launch gates are defined in [security-design.md § 12](security-design.md#12-launch-gates). This page says, for each one, which packet builds it, which executable check proves it, where the evidence goes, and what it must have passed against. It exists so that "documented", "prototyped" and "proven in the production configuration" can't be mistaken for each other. It was added after the second design review ([design-review.md § 4](design-review.md#4-second-review-contracts)).

## 1. Rules

1. **A gate passes only against the release being launched.** Each check writes `evidence/gates/<NN>.json` in the wiki repo, recording the result, the time, the check script's commit, the **release manifest digest** it ran against, and the **configuration hash** (the VM's `LocalSettings.php` plus the edge block, or the host configuration for gates 3 and 11). W6 is blocked by a CI check that all 14 files exist, pass, and name the manifest digest W6 deploys.
2. **A P0 or P1 result never satisfies a gate.** P0's and P1's test cases are kept in the wiki repo and rerun against the real builds from W3, W4, A0 and S1. A prototype result is recorded under `evidence/p0/` or `evidence/p1/`, never under `evidence/gates/`.
3. **A new release voids the evidence** for every gate whose check touches what changed. By default that is every gate, and the check runs again; a narrower rule is a later W1 decision.
4. **Manual steps are named as manual.** Where a gate needs a human (the legal pages, a provider's MFA setting), the evidence file records who checked, when, and against which configuration.

## 2. Gates

| # | Gate | Built by | Executable check | Prototyped at |
|---|---|---|---|---|
| 1 | Identity bound to provider ID | W3 | Rename a test Discord and a test GitHub account, sign in again, assert the same wiki account (and that a second provider account taking the old name reaches nothing) | P0 |
| 2 | Real client IPs | W3 (with the edge block) | Block one test address; a request from a second address still edits | — |
| 3 | Egress allowlist | W2, W3 | From inside the FPM container, connect to the game server, the colo LAN and the board; every attempt fails, and so does `ghcr.io`; separately, from the VM host as the updater's user, `ghcr.io` and the signature check's endpoint succeed | — |
| 4 | Upload pipeline | W3 | Upload the five fixtures (polyglot, EXIF JPEG, SVG, renamed PHP, oversize); each is refused or neutralised | — |
| 5 | Rate limits | W3 | A scripted burst from one account and one address hits the limits; the object cache is confirmed in use | — |
| 6 | Kill switch and restore drill | W3, A0 | Flip read-only and back; run the kill-switch script; restore the latest checkpoint into a throwaway stack and check each of these as a named item: page revision history (restored and compared, not only page text); structured data (`Record:` rows against the export version); permissions and group rights (each account's effective rights, as [harness-design.md § 5.1](harness-design.md#51-scripted-accounts-who-writes-what) lists them); agent memory pins (pinned `Agent:` revisions by hash); identities; queued uploads; and `Review:` marks ([security-design.md § 9](security-design.md#9-recovery)). Run the updater drills (a reboot mid-run, two concurrent runs) | P0 |
| 7 | Privileged roles need MFA | W3 | Sign in as a moderator whose provider account has no MFA; the elevated groups are not granted. The provider setting itself is a manual check | — |
| 8 | Legal pages up | W5 | Link check of the DMCA, takedown, privacy and terms pages; the owner's sign-off is the manual part. Before any full transcript is imported, its rights review is recorded in the [source register](source-register.md) | — |
| 9 | Visual QA green | W4 | The `visual-qa` script over the specimen set: 16 renders, every inspection and the workflow checks ([visual-qa.md](visual-qa.md)) | — |
| 10 | Agent pages locked, agents stoppable | A0 | A test account fails to edit `Agent:`; the loader refuses a wrong hash; the publisher refuses a wrong hash, a wrong page and a changed base, and passes the four race tests without a merged revision ([harness-design.md § 4](harness-design.md#4-the-content-pipeline)); every scripted account's effective rights and refused writes match [harness-design.md § 5.1](harness-design.md#51-scripted-accounts-who-writes-what); the kill-switch script blocks every scripted account in § 5.1 and each of their credentials is then refused | P0 |
| 11 | node3 isolation | W2 | As the runner account, read the wiki VM's disk (denied); from the VM, reach node3's management interface and the other VMs (unreachable) | — |
| 12 | Feedback bot gated | W3, plus S1's intake and dispatch controls | A test report containing instructions is filed verbatim as a quote under `intake:untrusted`; dispatch refuses it; a packet body edited after approval is refused by dispatch and by the worker on hash mismatch; a correct-hash approval comment from a non-maintainer is refused ([repo-slimming.md § 4.3](repo-slimming.md#43-guarding-it)) | P0 |
| 13 | Queued uploads unreachable | W3 | While a test upload waits, fetch its original, its thumbnails and an older version of a replaced file from the uploads host, including by the hashed path; every fetch returns 403 or 404 | P0 |
| 14 | Structured data has one writer | W4 (store chosen in P1) | P1's write tests and qualification runs (import, rebuild, schema upgrade, backup and restore), rerun against W4's real store and the launch release's configuration ([information-architecture.md § 3.3](information-architecture.md#33-recommendation-bucket-with-the-seed-as-the-agents-fact-source)) | P1 |

The tester gate at the edge is not a launch gate; it is removed at launch. Its 403 from outside the allowlist is checked once before any other test relies on it ([README.md](README.md#what-is-not-tested)).

**Gate-adjacent, not a fifteenth gate:** the offline research snapshot each release manifest publishes ([harness-design.md § 5.3](harness-design.md#53-release-snapshot-for-offline-development)) is checked by the release build. It is not in the table, so the count of 14 stays.

## 3. What is not tested

Everything here is a plan. The evidence layout, the CI check that blocks W6, and every check script are W1 to W5 work; none exists yet.
