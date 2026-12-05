# SGW wiki and repo slimming: the plan

> **Type:** Explanation and plan (the dossier's entry point; nothing built)
> **Audience:** The owner, the architect who slices the build campaigns, and anyone running them
> **Last updated:** 2026-12-05
> **Status:** Planned. Every owner decision is answered (interview rounds 1 to 9). Revised the same day after an outside design review ([design-review.md](design-review.md)); three refinements wait for the owner's confirmation (below). A second review tightened five contracts (publishing, approvals, accounts, deploys, uploads). The next batch is W1 (the repo and harness) plus narrowly scoped P0 and P1 packets; packets for bulk content, production publishing and migration are written only after P0 and P1 report, because their results set those packets' boundaries.

A public MediaWiki for Stargate Worlds at `wiki.cimmeria.app`, in the style of the Guild Wars wikis: game reference, lore and the 2006–2009 archive, plus Cimmeria's reverse-engineering and development pages. It runs on its own VM on node3, behind the colo's existing Caddy. The same plan moves campaigns to GitHub Issues and slims this repository down to the server code.

## What is decided

| Area | Decision | Detail |
|---|---|---|
| Platform | MediaWiki 1.47 LTS, Citizen skin with a Stargate theme, dark by default, CC BY-SA 4.0 text | [interview-log.md](interview-log.md) D-W1 to D-W23 |
| Sign-in | Discord and GitHub only (PluggableAuth + WSOAuth), no passwords, no email needed | [security-design.md § 4](security-design.md#4-identity) |
| Hosting | A hardened Debian VM on node3, its own VLAN, behind the existing colo Caddy; the VM pulls a signed release manifest from GHCR and a deterministic updater applies it with backup and rollback; no CDN | [security-design.md § 3](security-design.md#3-blast-radius-isolation-from-everything-else) |
| Launch | Open sign-up and editing on day one; all 14 launch gates pass before the DNS record exists, and until then the edge answers only testers | [security-design.md § 12](security-design.md#12-launch-gates), evidence per gate in [launch-gate-evidence.md](launch-gate-evidence.md) |
| Day-one content | Game reference, lore and archive, Dev and RE; player guides after; a fair-use image subset | [interview-log.md § Round 8](interview-log.md#round-8-every-open-decision-2026-12-05) |
| Structure | 11 custom namespaces plus `Map:`, a bot-only `Record:` for structured records and a publisher-only `Review:` for reviewed marks, 55 page types, Bucket for structured data if its write tests pass (Cargo otherwise), a screened extension set | [information-architecture.md](information-architecture.md) |
| Live facts | Pages about what Cimmeria does today are generated from the repo, never hand-written | [knowledge-management-review.md](knowledge-management-review.md) |
| Quality | Playwright checks at 8 viewports in 2 colour modes on every content and template change | [visual-qa.md](visual-qa.md) |
| Writing | Terse reference body, lively lead; evidence tiers on every claim | [writing-and-design.md](writing-and-design.md), [data-provenance-and-credits.md](data-provenance-and-credits.md) |
| AI harness | A wiki repo harness modelled on Cimmeria's; models draft, a deterministic publisher holding the only credential publishes approved content live, labelled server-side, with humans patrolling | [harness-design.md](harness-design.md) |
| Agent pages | An `Agent:` namespace; agents load only revisions pinned by PR, by page id, revision and content hash; private memory in a private repo | [agent-user-pages.md](agent-user-pages.md) |
| Repo slimming | Campaigns to GitHub Issues; launcher, tools and workflow to three public repos; `docs/protocol/` generated from code | [repo-slimming.md](repo-slimming.md) |
| Source register | Every source the wiki may draw on has one row: where it is kept, its rights tier, import status, SHA-256 and whether it is hosted | [source-register.md](source-register.md) |

The wiki's tooling and agent harness now live in their own public repo, [SandboxServers/cimmeria-wiki](https://github.com/SandboxServers/cimmeria-wiki) (D-WB1).

What the plan rests on: [local-inventory.md](local-inventory.md) (what exists in the repo and on the colo).

### Refinements for the owner to confirm

The design review ([design-review.md](design-review.md)) changed three earlier answers in ways the owner should confirm. Each keeps the decision's intent and only changes the mechanism:

| Decision | Was | Now |
|---|---|---|
| D-W19 deploys | GHCR image plus a scoped Watchtower, the colo way | Still pull-based from GHCR, but a signed release manifest and a deterministic updater (backup, migration, swap, health check, rollback); no Watchtower, or a maintained fork if one is ever used |
| D-IA3 data store | Bucket | Bucket only if P1's write tests prove a single bot writer; otherwise Cargo, as a planned migration |
| D-W13 / D-W14 agent publishing | A Haiku publisher agent tags edits and adds `{{AI-assisted}}`; humans remove it to mark review | A script on the wiki VM publishes only CI-signed approvals of reviewed content hashes, behind a server-side guard that refuses a changed base instead of merging; AbuseFilter applies the tag; review is a revision-bound mark; the kill switch blocks accounts and revokes credentials |

## Order of work

Each row is a campaign for the `architect`. The wiki track and the slimming track run in parallel; the arrows are the only dependencies.

| # | Campaign | Delivers | Depends on |
|---|---|---|---|
| W1 | Wiki repo and harness | The public `cimmeria-wiki` repo (D-WB1, exists), its agents and skills, CI on GitHub-hosted runners, the pinned image build to GHCR, the release manifest | (D-WB1, exists) |
| **P0** | **End-to-end proof** (added by the design review; before any bulk work) | On a private stack nobody else can reach: both sign-in providers; one sourced ability page carrying the five provenance fields; one community edit; one queued upload that stays unreachable until approved (gate 13); one hash-approved campaign packet dispatched and voided by a later edit and a correct-hash approval from a non-maintainer refused; one lesson published, pinned and loaded by hash; one upgrade through the updater, then a restore; the kill-switch drill; the Haiku/Sonnet prose benchmark on a few representative pages. P0 builds throwaway prototypes of the updater, the upload queue, the publisher, the kill switch and the packet-approval check; W3, A0 and S1 build the real ones. The contract tests from the second review run here: the publisher's four race tests and merge guard, every scripted account's effective rights and refused writes, a packet body edited after approval, the updater under a reboot mid-run and two concurrent runs, and the two upload-queue configurations. P0's test cases are kept and rerun against the real W3, A0 and S1 builds; a prototype passing never satisfies a launch gate ([launch-gate-evidence.md](launch-gate-evidence.md)) | W1 |
| P1 | Structured-data write tests | The Bucket write tests in [information-architecture.md § 3.3](information-architecture.md#33-recommendation-bucket-with-the-seed-as-the-agents-fact-source); the choice between Bucket and Cargo | W1 (runs with P0) |
| W2 | VM and network | The node3 VM, the wiki VLAN and gateway rules, the runner disk ACL, SSH over VPN, SigNoz shipping (commands below) | Plan merged (approved R5-3) |
| W3 | MediaWiki stack | The compose stack, extensions, sign-in, Moderation and AbuseFilter, rate limits, uploads pipeline, the `Feedback:` bot, the updater, backups and the restore drill | W1, W2, P0 |
| W4 | Data and templates | The evidence-backed data layer and its versioned export (a small versioned schema: stable entity ids, source fingerprints, the five provenance fields, applicability, and the six S8 states as independent fields; "why this value?"), the structured-data store, the 55 page-type templates, TemplateData, the visual-QA suite with workflow checks | W3, P1 |
| W5 | Launch content | Game reference from the seed, lore and archive pages, generated `Dev:` and `RE:` pages, transcripts | W4, S8, S9a |
| A0 | Agent pages, minimal | The `Agent:` namespace protection, the publisher, the lock file, the hash-checking loader for one agent and the kill-switch script: enough for gate 10 | W3 |
| W6 | Launch | All 14 gates evidenced, the edge tester block removed, the DNS records | W5, A0, and from S1 only its intake and dispatch controls (the untrusted-intake label and the approval-hash check gate 12 needs), not the whole migration of campaign tracking |
| S0–S7 | Repo slimming | As in [repo-slimming.md § 5](repo-slimming.md#5-order-of-work); `docs/drafts/` goes only after its wiki destinations are verified | S2 to S7 (they move or delete): in-flight campaigns closed. S0 and S1 (additive): none |
| S8 | Status export | Per-system JSON from CI with six states, defined to observed in play, with "deployed" read from the image the colo is running | none |
| S9a | Protocol export | A typed protocol model from the Rust name tables and `.def` files; protocol pages generated; fixtures and binary observations kept as independent evidence | none |
| S9b | Old protocol inputs removed | `doc_conformance` and the codegen read the typed model; `docs/protocol/` tables deleted | S9a |
| A1 | Agent pages, migration | Every agent's pages and the memory migration | W6 |

## Prepared commands (not run)

Nothing below has been run. Each block runs only at its campaign's step, shown to the owner first. Addresses and secrets are read at run time and never written into the repo.

### DNS (W6, after every launch gate passes)

The `cimmeria.app` zone in resource group `cimmeria` is ours ([local-inventory.md C1](local-inventory.md#4-colo-hosting-facts)); `board` and `play` are A records to the colo edge. The wiki uses the same edge address.

```powershell
# $ErrorActionPreference does not stop on a failed native command, so every az call checks $LASTEXITCODE.
$ErrorActionPreference = 'Stop'
function Assert-Az([string]$what) { if ($LASTEXITCODE -ne 0) { throw "az failed: $what" } }

# Confirm the zone again, then reuse the edge address the board already points at.
$zone = az network dns zone show -g cimmeria -n cimmeria.app --query name -o tsv; Assert-Az 'zone show'
if ($zone -ne 'cimmeria.app') { throw "unexpected zone '$zone'" }
$edge = az network dns record-set a show -g cimmeria -z cimmeria.app -n board --query "ARecords[0].ipv4Address" -o tsv; Assert-Az 'board show'
if (-not $edge) { throw 'no edge address' }

# Refuse to start if any name exists in any record type (A, AAAA, CNAME...): it may not be ours.
foreach ($name in 'wiki', 'wiki-files') {
    $existing = az network dns record-set list -g cimmeria -z cimmeria.app --query "[?name=='$name'].type" -o tsv; Assert-Az "list $name"
    if ($existing) { throw "$name already exists ($existing); nothing created" }
}

# Record each name as soon as this run creates it, so the undo deletes only those.
# The finally block prints the list even when a later call fails.
$created = [System.Collections.Generic.List[string]]::new()
try {
    foreach ($name in 'wiki', 'wiki-files') {
        az network dns record-set a create -g cimmeria -z cimmeria.app -n $name --ttl 300 | Out-Null; Assert-Az "create $name"
        $created.Add($name)
        az network dns record-set a add-record -g cimmeria -z cimmeria.app -n $name --ipv4-address $edge | Out-Null; Assert-Az "add-record $name"
    }
} finally {
    "created: $($created -join ', ')"      # paste this list into the W6 worknote
}
```

Undo, run separately and only if needed, in the same session or with `$created` set from the printed list. It deletes only the names that run created (TTL 300 so it takes effect quickly; raise to 3600 once stable).

```powershell
$ErrorActionPreference = 'Stop'
function Assert-Az([string]$what) { if ($LASTEXITCODE -ne 0) { throw "az failed: $what" } }
foreach ($name in $created) {
    az network dns record-set a delete -g cimmeria -z cimmeria.app -n $name --yes; Assert-Az "delete $name"
}
```

### Edge site block (W6, in the private `agent-board` repo)

One block in `deploy/board-proxy/Caddyfile`, next to `board`. Certificates come from the same Azure DNS-01 setup the `board` site uses. `WIKI_UPSTREAM` (the VM's address and web port on the wiki VLAN) and, until launch, `WIKI_TESTERS` (space-separated CIDRs of the testers) live in the proxy's untracked env file.

```caddy
wiki.cimmeria.app, wiki-files.cimmeria.app {
	# same tls { dns azure ... } block as the board site
	request_body {
		max_size 6MB
	}
	reverse_proxy {$WIKI_UPSTREAM} {
		header_up X-Forwarded-For {remote_host}
		header_up X-Forwarded-Proto {scheme}
	}
}
```

Install with the board's own tooling: `deploy/deploy.sh diff proxy`, review, then `deploy/deploy.sh apply proxy`. Undo: remove the block and apply again. The inner Caddy on the VM trusts only the edge's address for forwarded headers (launch gate 2). The 6 MB limit is the 5 MB upload cap plus form overhead; any larger sysop-only import limit lives in the inner Caddy behind login. Before `apply`, run `caddy validate` with the proxy's env loaded, so an unset `WIKI_UPSTREAM` or `WIKI_TESTERS` can't take the board down.

**Testing the gates before DNS exists.** Gates 2, 3, 9 and 13 need traffic through the edge. A missing DNS record is not access control: anyone who sends the right `Host` header to the edge address reaches the site, and certificate transparency logs publish the name as soon as the certificate is issued. So until launch the site block carries a tester gate in front of `reverse_proxy`: a `remote_ip` allowlist of the testers' addresses (the WireGuard road-warrior network), or `basic_auth` with a credential from `cimmeria-kv`. Test from a workstation with `curl --resolve wiki.cimmeria.app:443:<edge>` and the same for `wiki-files`, and check that a request from outside the allowlist gets 403. The certificate is issued by DNS-01, which needs no A record. W6 removes the tester gate and creates the DNS records last.

```caddy
	# Pre-launch only; W6 deletes these lines.
	@outside not remote_ip {$WIKI_TESTERS}
	respond @outside 403
```

### The VM on node3 (W2, approved for after this plan merges)

Run on node3 in an elevated PowerShell by the owner, the only node3 administrator. It creates one VM and attaches it to the **existing** external switch with a VLAN tag; it creates no switch and changes no other VM or host setting. `$root` is a new folder on one of the Hyper-V data drives; `$switch` is the existing external switch's name; `$vlan` is the new wiki VLAN id.

```powershell
$ErrorActionPreference = 'Stop'
$name = 'sgw-wiki'
foreach ($v in 'root', 'switch', 'vlan', 'debianNetinstIso') {
    if (-not (Get-Variable $v -ValueOnly -ErrorAction SilentlyContinue)) { throw "set `$$v first" }
}
if (Get-VM -Name $name -ErrorAction SilentlyContinue) { throw "VM $name already exists" }
if (Test-Path -LiteralPath $root) { throw "$root already exists" }
if (-not (Get-VMSwitch -Name $switch -SwitchType External -ErrorAction SilentlyContinue)) { throw "no external switch $switch" }

New-Item -ItemType Directory -Path $root | Out-Null
# Runner disk ACL (launch gate 11): the same inherited DENY the runner setup applies, on this folder only,
# before any disk exists. Then prove it with a read attempt as gha-runner.
icacls $root /deny 'gha-runner:(OI)(CI)(RX)' /C /Q
New-VHD -Path "$root\$name-os.vhdx"   -SizeBytes 40GB  -Dynamic | Out-Null
New-VHD -Path "$root\$name-data.vhdx" -SizeBytes 200GB -Dynamic | Out-Null

New-VM -Name $name -Generation 2 -Path $root -MemoryStartupBytes 8GB -VHDPath "$root\$name-os.vhdx" -SwitchName $switch
Add-VMHardDiskDrive -VMName $name -Path "$root\$name-data.vhdx"
Add-VMDvdDrive      -VMName $name -Path $debianNetinstIso
Set-VMProcessor     -VMName $name -Count 4
Set-VMMemory        -VMName $name -DynamicMemoryEnabled $false
Set-VMFirmware      -VMName $name -EnableSecureBoot On -SecureBootTemplate MicrosoftUEFICertificateAuthority -FirstBootDevice (Get-VMDvdDrive -VMName $name)
Set-VMKeyProtector  -VMName $name -NewLocalKeyProtector
Enable-VMTPM        -VMName $name
Set-VMNetworkAdapterVlan -VMName $name -Access -VlanId $vlan
Set-VMNetworkAdapter     -VMName $name -MacAddressSpoofing Off -DhcpGuard On -RouterGuard On
Disable-VMIntegrationService -VMName $name -Name 'Guest Service Interface', 'Key-Value Pair Exchange', 'VSS'
Set-VM -Name $name -AutomaticCheckpointsEnabled $false -AutomaticStartAction Start -AutomaticStopAction ShutDown
```

Do not run the runner `setup.ps1` for the ACL: it installs software, writes registry keys and restarts runner services. A later `tools/ci-runners/windows/deploy.ps1` run from the workstation also covers the new folder.

Undo: check that `(Get-VM sgw-wiki).Path` is under `$root`, then `Stop-VM -Name sgw-wiki -TurnOff; Remove-VM -Name sgw-wiki -Force`, then delete `$root`, which this block created.

### Gateway rules (W2, UniFi, with the `unifi` key from `cimmeria-kv`)

| Rule | From | To | Allow |
|---|---|---|---|
| New network | the wiki VLAN | none | isolated from every other colo network by default |
| Web | the colo edge host | the VM's web port | yes |
| Admin | the WireGuard road-warrior network | the VM, SSH | yes |
| Telemetry | the VM | the colo SigNoz collector's OTLP port | yes (publishing that port to the wiki VLAN is a change to the colo host; ask first) |
| Egress | the VM | `ghcr.io` and its blob host (verify at W2), the Debian mirrors, `discord.com`, `github.com`, `api.github.com`, the colo DNS resolver, NTP, the backup target | yes |
| Everything else | the VM | anywhere, including node3's management address | **no** |

Secrets are fetched from Key Vault by the owner from a workstation at deploy time; the VM has no Key Vault egress. Whether UniFi supports hostname-based egress rules is checked in W2; if not, the egress goes through a filtering proxy on the VM's side.

## What is not tested

- None of the commands above have run. The Hyper-V cmdlets and the Caddy block are written from the documentation and the existing colo pattern. The private `agent-board` repo's `deploy.sh diff|apply proxy` interface and its current body limit were not re-read for this plan.
- Bucket on MariaDB, `$wgNamespaceProtection` with custom rights, and every MediaWiki 1.47 setting named in the dossier are untested on 1.47. P0 and P1 exist to test the riskiest of them before any bulk work.
- The DNS block's `record-set list` query and the Caddy tester gate are written from the documentation; the gate's 403 is checked from outside the allowlist before any other test relies on it.
- The Universe 2026 findings rest mostly on session abstracts ([knowledge-management-review.md § 1](knowledge-management-review.md#1-limits-of-the-evidence)).
