# SGW wiki and repo slimming: the plan

> **Type:** Explanation and plan (the dossier's entry point; nothing built)
> **Audience:** The owner, the architect who slices the build campaigns, and anyone running them
> **Last updated:** 2026-12-05
> **Status:** Planned. Every owner decision is answered (interview rounds 1 to 8). The next step is the first build campaign; no packets are written yet.

A public MediaWiki for Stargate Worlds at `wiki.cimmeria.app`, in the style of the Guild Wars wikis: game reference, lore and the 2006–2009 archive, plus Cimmeria's reverse-engineering and development pages. It runs on its own VM on node3, behind the colo's existing Caddy. The same plan moves campaigns to GitHub Issues and slims this repository down to the server code.

## What is decided

| Area | Decision | Detail |
|---|---|---|
| Platform | MediaWiki 1.47 LTS, Citizen skin with a Stargate theme, dark by default, CC BY-SA 4.0 text | [interview-log.md](interview-log.md) D-W1 to D-W23 |
| Sign-in | Discord and GitHub only (PluggableAuth + WSOAuth), no passwords, no email needed | [security-design.md § 4](security-design.md#4-identity) |
| Hosting | A hardened Debian VM on node3, its own VLAN, behind the existing colo Caddy; deployed from GHCR by a scoped Watchtower; no CDN | [security-design.md § 3](security-design.md#3-blast-radius-isolation-from-everything-else) |
| Launch | Open sign-up and editing on day one; all 12 launch gates pass before the DNS record exists | [security-design.md § 12](security-design.md#12-launch-gates) |
| Day-one content | Game reference, lore and archive, Dev and RE; player guides after; a fair-use image subset | [interview-log.md § Round 8](interview-log.md#round-8-every-open-decision-2026-12-05) |
| Structure | 11 custom namespaces plus `Map:`, 55 page types, Bucket for structured data, a screened extension set | [information-architecture.md](information-architecture.md) |
| Live facts | Pages about what Cimmeria does today are generated from the repo, never hand-written | [knowledge-management-review.md](knowledge-management-review.md) |
| Quality | Playwright checks at 8 viewports in 2 colour modes on every content and template change | [visual-qa.md](visual-qa.md) |
| Writing | Terse reference body, lively lead; evidence tiers on every claim | [writing-and-design.md](writing-and-design.md), [data-provenance-and-credits.md](data-provenance-and-credits.md) |
| AI harness | A wiki repo harness modelled on Cimmeria's; agents publish live, labelled, with humans patrolling | [harness-design.md](harness-design.md) |
| Agent pages | An `Agent:` namespace; agents load only revisions pinned by PR; private memory in a private repo | [agent-user-pages.md](agent-user-pages.md) |
| Repo slimming | Campaigns to GitHub Issues; launcher, tools and workflow to three public repos; `docs/protocol/` generated from code | [repo-slimming.md](repo-slimming.md) |

What the plan rests on: [local-inventory.md](local-inventory.md) (what exists in the repo and on the colo).

## Order of work

Each row is a campaign for the `architect`. The wiki track and the slimming track run in parallel; the arrows are the only dependencies.

| # | Campaign | Delivers | Depends on |
|---|---|---|---|
| W1 | Wiki repo and harness | The public `cimmeria-wiki` repo (name proposed), its agents and skills, CI on GitHub-hosted runners, the pinned image build to GHCR | Owner creates the repo |
| W2 | VM and network | The node3 VM, the wiki VLAN and gateway rules, the runner disk ACL, SSH over VPN, SigNoz shipping (commands below) | Plan merged (approved R5-3) |
| W3 | MediaWiki stack | The compose stack, extensions, sign-in, Moderation and AbuseFilter, rate limits, uploads pipeline, backups and the restore drill | W1, W2 |
| W4 | Data and templates | Seed export, Bucket tables, the 55 page-type templates, TemplateData, the visual-QA suite | W3 |
| W5 | Launch content | Game reference from the seed, lore and archive pages, generated `Dev:` and `RE:` pages, transcripts | W4, S8, S9 |
| W6 | Launch | All 12 gates evidenced, the edge site block, the DNS records | W5 |
| S0–S7 | Repo slimming | As in [repo-slimming.md § 5](repo-slimming.md#5-order-of-work) | In-flight campaigns closed |
| S8 | Status export | Per-system JSON from CI for the generated `Dev:` pages | none |
| S9 | Protocol inversion | Rust name tables and `.def` files become the source; protocol pages generated; `docs/protocol/` tables removed | none |
| A1 | Agent pages | The `Agent:` loop and the memory migration | W6 |

## Prepared commands (not run)

Nothing below has been run. Each block runs only at its campaign's step, shown to the owner first. Addresses and secrets are read at run time and never written into the repo.

### DNS (W6, after every launch gate passes)

The `cimmeria.app` zone in resource group `cimmeria` is ours ([local-inventory.md C1](local-inventory.md#4-colo-hosting-facts)); `board` and `play` are A records to the colo edge. The wiki uses the same edge address.

```powershell
# Confirm the zone again, then reuse the edge address the board already points at.
az network dns zone show -g cimmeria -n cimmeria.app --query name -o tsv      # must print cimmeria.app
$edge = az network dns record-set a show -g cimmeria -z cimmeria.app -n board --query "ARecords[0].ipv4Address" -o tsv

foreach ($name in 'wiki', 'wiki-files') {
    az network dns record-set a create -g cimmeria -z cimmeria.app -n $name --ttl 3600
    az network dns record-set a add-record -g cimmeria -z cimmeria.app -n $name --ipv4-address $edge
}

# Undo
foreach ($name in 'wiki', 'wiki-files') { az network dns record-set a delete -g cimmeria -z cimmeria.app -n $name --yes }
```

### Edge site block (W6, in the private `agent-board` repo)

One block in `deploy/board-proxy/Caddyfile`, next to `board`. Certificates come from the same Azure DNS-01 setup the `board` site uses. `WIKI_UPSTREAM` (the VM's address and web port on the wiki VLAN) lives in the proxy's untracked env file.

```caddy
wiki.cimmeria.app, wiki-files.cimmeria.app {
	# same tls { dns azure ... } block as the board site
	request_body {
		max_size 100MB
	}
	reverse_proxy {$WIKI_UPSTREAM} {
		header_up X-Forwarded-For {remote_host}
		header_up X-Forwarded-Proto {scheme}
	}
}
```

Install with the board's own tooling: `deploy/deploy.sh diff proxy`, review, then `deploy/deploy.sh apply proxy`. Undo: remove the block and apply again. The inner Caddy on the VM trusts only the edge's address for forwarded headers (launch gate 2).

### The VM on node3 (W2, approved for after this plan merges)

Run on node3 in an elevated PowerShell by the owner, the only node3 administrator. It creates one VM and attaches it to the **existing** external switch with a VLAN tag; it creates no switch and changes no other VM or host setting. `$root` is a new folder on one of the Hyper-V data drives; `$switch` is the existing external switch's name; `$vlan` is the new wiki VLAN id.

```powershell
$name = 'sgw-wiki'
New-Item -ItemType Directory -Path $root | Out-Null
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
Disable-VMIntegrationService -VMName $name -Name 'Guest Service Interface'
Set-VM -Name $name -AutomaticCheckpointsEnabled $false -AutomaticStartAction Start -AutomaticStopAction ShutDown

# Runner disk ACL (launch gate 11): re-run the runner setup, which adds the inherited DENY for gha-runner
# on every VM folder, then prove it with a read attempt as that account.
pwsh tools/ci-runners/windows/setup.ps1
```

Undo: `Stop-VM -Name sgw-wiki -TurnOff; Remove-VM -Name sgw-wiki -Force`, then delete `$root`.

### Gateway rules (W2, UniFi, with the `unifi` key from `cimmeria-kv`)

| Rule | From | To | Allow |
|---|---|---|---|
| New network | the wiki VLAN | none | isolated from every other colo network by default |
| Web | the colo edge host | the VM's web port | yes |
| Admin | the WireGuard road-warrior network | the VM, SSH | yes |
| Telemetry | the VM | the colo SigNoz collector port | yes |
| Egress | the VM | `ghcr.io`, the Debian mirrors, `discord.com`, `github.com`, the backup target | yes |
| Everything else | the VM | anywhere, including node3's management address | **no** |

## What is not tested

- None of the commands above have run. The Hyper-V cmdlets and the Caddy block are written from the documentation and the existing colo pattern.
- Bucket on MariaDB, `$wgNamespaceProtection` with custom rights, and every MediaWiki 1.47 setting named in the dossier are untested on 1.47.
- The Universe 2026 findings rest mostly on session abstracts ([knowledge-management-review.md § 1](knowledge-management-review.md#1-limits-of-the-evidence)).
