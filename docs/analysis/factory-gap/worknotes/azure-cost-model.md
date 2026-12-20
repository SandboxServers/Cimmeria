# Azure cost model for the central factory

> **Type:** Reference (worknote) · **Audience:** The owner, the factory-wiring architect · **Updated:** 2026-12-20
> **Companions:** [factory-gap README](../README.md), [hub study](gh-aw-factory-study.md)

Monthly cost of hosting the whole central factory in Azure pay-as-you-go, with **no private networking** (no VNet, private endpoints, private DNS or Bastion). All figures are USD per 30-day month (730 h = 2,628,000 s). Formulas are shown so each line can be rechecked.

## 1. Price sources (read 2026-12-20)

- **Azure Retail Prices API**, region `eastus2`, `priceType = Consumption`: `https://prices.azure.com/api/retail/prices`. This is the data behind the official pricing pages. The HTML pages under `https://azure.microsoft.com/en-us/pricing/details/<service>/` render prices with script, so the fetch showed `$-` placeholders; from those pages I only used the free grants (Functions Flex 250,000 executions and 100,000 GB-s; Container Apps 180,000 vCPU-s, 360,000 GiB-s and 2 M requests; Log Analytics 5 GB a month per billing account; Static Web Apps Free 100 GB).
- Verified through the API: Flex Consumption, Container Apps, ACI, Storage queue/table/blob, Key Vault, VM (B2s, B2ms, D2as v5, spot), standard public IPv4, Static Web Apps, internet egress tiers, Standard SSD E4 disk.
- **Unverified (from memory or extrapolated):** Log Analytics ingestion $2.30/GB (the API row was the legacy-named `Analytics Logs Data Analyzed`), disk sizes above E4 (E10 128 GB = 4 x $2.40 scale, about $9.60), public DNS zone ($0.50), Container Registry Basic (about $5), metric-alert rules (about $0.10 each), ACI spot availability, the GitHub $0.006/min rate (given by the owner).
- The Anthropic/Claude subscription is a **separate line item, not priced here**.
- Retail list prices only: no Enterprise Agreement, reservation, savings plan or free-account credit.

| Meter | Unit price |
|---|---|
| Flex on-demand execution time | $0.000026 per GB-s after 100,000 GB-s free |
| Flex on-demand executions | $0.40 per million (0.000004 per 10) after 250,000 free |
| Flex always-ready baseline / execution time / executions | $0.000004 / $0.000016 per GB-s; $0.40 per million |
| Container Apps vCPU active / idle | $0.000024 / $0.000003 per vCPU-s |
| Container Apps memory active / idle | $0.000003 per GiB-s (both) |
| ACI standard | $0.0405 per vCPU-h, $0.00445 per GB-h |
| ACI spot | $0.01215 per vCPU-h, $0.001335 per GB-h |
| VM Linux B2s / B2ms / D2as v5 / D4as v5 | $0.0416 / $0.0832 / $0.086 / $0.172 per h |
| VM spot D2as v5 / D4as v5 | $0.015919 / $0.031837 per h |
| Standard SSD E4 (32 GB) | $2.40 per month (+ $0.26 mount) |
| Standard public IPv4 | $0.005 per h = $3.65 per month |
| Queue (v1 LRS) ops / capacity | $0.00036 per 10 K / $0.045 per GB |
| Table (LRS) ops / capacity | $0.00036 per 10 K / $0.045 per GB |
| Blob hot LRS capacity / writes | $0.0184 per GB / $0.05 per 10 K |
| Key Vault standard operations | $0.03 per 10 K |
| Static Web Apps | Free $0, Standard $9 per app |
| Internet egress | first 100 GB free, then $0.08 per GB |
| Log Analytics ingestion | $2.30 per GB after 5 GB free (unverified) |

Queues v2 accounts charge $0.004 per 10 K (11 times v1). Even then, queue cost stays under $1 in every scenario below.

## 2. Load model

**Events.** The scenario's "events" are issue/comment events from people. Each factory task also causes webhook traffic (stage runs, check runs, PR events): assume 40 events per task. Total events = base + 40 x tasks.

| Scenario | Base events | Tasks | Total events | Heavy minutes, typical (135 per task) |
|---|---|---|---|---|
| Quiet | 50 | 10 | 450 | 1,350 |
| Normal | 500 | 60 | 2,900 | 8,100 |
| Busy | 5,000 | 300 | 17,000 | 40,500 |
| Stress | 50,000 | 1,500 | 110,000 | 202,500 |

The one-day burst of 5,000 events sits inside Stress's 50,000. It adds 20,000 queue ops, 30,000 table ops and about 3,000 GB-s in a day (under $0.02), and a peak of about 0.06 events/s. The queue absorbs it; the cost risk is only the scale-out cap (section 9).

**Stages and model minutes per task.** Stages: Research, Refine, Plan, Implement, review, CI, docs, verify, repair.

| Profile | Stages | Minutes per stage (2 vCPU, 4 GB) | Minutes per task |
|---|---|---|---|
| Low | 6 | 5 | 30 |
| Typical | 9 | 15 | 135 |
| High | 14 | 40 | 560 |

The README's "10 minutes a task" is below even Low; treat it as a floor. Minutes include image pull, clone and dependency install (about 2 per stage). Outbound network is open, so the Claude CLI works with no extra design.

**Per-event control-tier work (assumptions).**

- Queue ops: put 1 + get 1 + delete 1 + visibility update 1 = 4 per event. Poll loop: queue-trigger backoff capped at 1 min = 43,200 gets, doubled for the scale controller = 86,400 a month.
- Table transactions: 6 per event (dedupe read, event-ledger insert, work-ledger upsert, journal write, status read, update) plus 25 per task. Fixed: 15 s outbox timer 172,800 reads + 15 min sweeps 2,880 x 20 = 57,600 + hourly dashboard 720 x 50 = 36,000 = 266,400.
- Functions executions: 2 per event (receiver, worker) plus fixed 172,800 + 2,880 + 720 = 176,400.
- GB-s on a 512 MB instance: receiver 0.2 s + worker 1.0 s = 1.2 s x 0.5 GB = 0.6 GB-s per event. Fixed: timer 172,800 x 0.3 s x 0.5 = 25,920; sweeps 2,880 x 2 s x 0.5 = 2,880; dashboard 720 x 5 s x 0.5 = 1,800; total 30,600.
- Key Vault: 4 secrets read every 5 min with in-process cache = 4 x 8,640 = 34,560 ops, plus App-token mints (13,500 in Stress).
- Telemetry: 8 KB per event and 0.2 GB fixed (timers sampled); 50 KB per task for control logs. Heavy-job console logs (V2 only): 9 MB per task. Egress to GitHub is about 20 KB per event.
- Heavy-job egress (V2): 20 MB per stage x 9 = 180 MB per task.

## 3. Control tier, V1 (Flex Consumption, on-demand, 0 always-ready)

Formulas: executions = 176,400 + 2E; GB-s = 30,600 + 0.6E; both against the free grants.

| Line | Formula | Quiet | Normal | Busy | Stress |
|---|---|---|---|---|---|
| Executions | 176,400 + 2E | 177,300 | 182,200 | 210,400 | 396,400 |
| Executions cost | (n - 250,000) x $0.40/M | $0 | $0 | $0 | $0.06 |
| GB-s | 30,600 + 0.6E | 30,870 | 32,340 | 40,800 | 96,600 |
| GB-s cost | (n - 100,000) x $0.000026 | $0 | $0 | $0 | $0 |
| Queue ops | 4E + 86,400 | 88,200 | 98,000 | 154,400 | 526,400 |
| Queue cost | ops/10 K x $0.00036 | $0.003 | $0.004 | $0.006 | $0.019 |
| Table ops | 6E + 25T + 266,400 | 269,350 | 285,300 | 375,900 | 963,900 |
| Table ops cost | ops/10 K x $0.00036 | $0.010 | $0.010 | $0.014 | $0.035 |
| Table capacity | GB x $0.045 (0.01/0.05/0.3/1.5 GB) | $0.001 | $0.002 | $0.014 | $0.068 |
| Blob capacity | GB x $0.0184 (0.1/0.5/2.5/12 GB) | $0.002 | $0.009 | $0.046 | $0.221 |
| Blob writes | 30T/10 K x $0.05 | $0.002 | $0.009 | $0.045 | $0.225 |
| Host storage (deploy package, host state) | assumed flat | $0.10 | $0.10 | $0.10 | $0.10 |
| Key Vault | ops/10 K x $0.03 | $0.10 | $0.11 | $0.12 | $0.15 |
| Telemetry GB (control) | 0.2 + 8 KB x E + 50 KB x T | 0.21 | 0.23 | 0.36 | 1.16 |
| Log Analytics | (GB - 5) x $2.30 | $0 | $0 | $0 | $0 |
| Static Web App (Free) | free plan | $0 | $0 | $0 | $0 |
| Egress | under 100 GB free | $0 | $0 | $0 | $0 |
| Budget alert, public IP, VNet | none | $0 | $0 | $0 | $0 |
| **V1 subtotal** | | **$0.22** | **$0.24** | **$0.34** | **$0.88** |

Key Vault is the largest line for most of the tier at about $0.10 to $0.15. Without caching (2 reads per event) Stress would be 220,000 ops = $0.66. Optional extras: Static Web Apps Standard +$9 (custom auth, SLA), public DNS zone +$0.50, three metric alert rules about +$0.30.

**V1a, always-ready 1 (kills cold start).** Replaces the on-demand execution lines; the free grants no longer apply to that instance.

| Line | Formula | Quiet | Normal | Busy | Stress |
|---|---|---|---|---|---|
| Baseline | 0.5 GB x 2,628,000 s x $0.000004 | $5.26 | $5.26 | $5.26 | $5.26 |
| Execution time | GB-s x $0.000016 | $0.49 | $0.52 | $0.65 | $1.55 |
| Executions | n x $0.40/M | $0.07 | $0.07 | $0.08 | $0.16 |
| Rest of V1 (storage, KV) | V1 subtotal minus execution lines | $0.22 | $0.24 | $0.34 | $0.82 |
| **V1a subtotal** | | **$6.04** | **$6.09** | **$6.33** | **$7.79** |

**Cold start.** On-demand Flex cold start is typically 1 to 3 s (from memory, unverified), inside GitHub's 10 s webhook limit; a missed delivery is redelivered. Always-ready 1 for the receiver costs about $5.3 a month if the owner wants it.

**Worst case to check first:** if Flex bills a warm on-demand instance through idle time and the 15 s timer keeps it warm, GB-s become 0.5 x 2,628,000 = 1,314,000: (1,314,000 - 100,000) x $0.000026 = **$31.6**. Verify on the first invoice. A visibility-delayed queue message instead of a 15 s timer removes the risk.

## 4. Heavy compute, V2 variants (add to V1)

Common V2 lines (typical profile): heavy console logs 9 MB per task into Log Analytics: GB = 0.09 / 0.54 / 2.7 / 13.5; with control telemetry the total is 0.30 / 0.77 / 3.06 / 14.66 GB, so only Stress bills: (14.66 - 5) x $2.30 = **$22.22**. Egress 180 MB per task = 1.8 / 10.8 / 54 / 270 GB; only Stress bills: (270 - 100) x $0.08 = **$13.60**. Logs to blob instead of Log Analytics avoids the $22.22 (about $0.25).

**V2a, Container Apps jobs (consumption), 2 vCPU / 4 GiB.** Per minute: 2 x 60 x $0.000024 + 4 x 60 x $0.000003 = $0.00288 + $0.00072 = $0.0036. Free grants cover 1,500 minutes. Cost = $0.0036 x m - $5.40 (above 1,500 min). A consumption-only environment has no hourly charge (unverified); GHCR image hosting is free (Container Registry Basic would be about $5).

| Line | Formula | Quiet | Normal | Busy | Stress |
|---|---|---|---|---|---|
| vCPU-s billable | 120m - 180,000 | 0 | 792,000 | 4,680,000 | 24,120,000 |
| vCPU cost | x $0.000024 | $0 | $19.01 | $112.32 | $578.88 |
| GiB-s billable | 240m - 360,000 | 0 | 1,584,000 | 9,360,000 | 48,240,000 |
| Memory cost | x $0.000003 | $0 | $4.75 | $28.08 | $144.72 |
| Logs + egress | section 4 common | $0 | $0 | $0 | $35.82 |
| V1 control | section 3 | $0.22 | $0.24 | $0.34 | $0.88 |
| **V1 + V2a** | | **$0.22** | **$24.00** | **$140.74** | **$760.30** |

**V2b, ACI per task, 2 vCPU / 4 GB.** Per minute: 2 x $0.0405/60 + 4 x $0.00445/60 = $0.00135 + $0.000297 = $0.001647 (about 45 % of Container Apps, no free grant). Spot: 2 x $0.01215/60 + 4 x $0.001335/60 = $0.000405 + $0.0000890 = $0.000494 (evictable; availability unverified). Container groups bill from image pull to stop.

| Line | Formula | Quiet | Normal | Busy | Stress |
|---|---|---|---|---|---|
| ACI standard | m x $0.001647 | $2.22 | $13.34 | $66.70 | $333.52 |
| ACI spot | m x $0.000494 | $0.67 | $4.00 | $20.01 | $100.04 |
| Logs + egress | section 4 common | $0 | $0 | $0 | $35.82 |
| **V1 + ACI standard** | + V1 control | **$2.44** | **$13.58** | **$67.04** | **$370.22** |
| **V1 + ACI spot** | + V1 control | **$0.89** | **$4.24** | **$20.35** | **$136.74** |

**V2c, VM, D2as v5 (2 vCPU, 8 GB, $0.086/h).** B2ms ($0.0832/h) is cheaper but burstable; sustained builds exhaust its CPU credits, so it is not used. Always-on unit = $0.086 x 730 = $62.78 + E10 disk $9.60 (extrapolated) + public IP $3.65 = **$76.03**. A VM serves about 730 x 60 x 70 % = 30,660 minutes a month, so VMs = ceil(m / 30,660). No Log Analytics agent assumed (egress only). VMs can also host Actions self-hosted runners, which bill no minutes.

| Line | Formula | Quiet | Normal | Busy | Stress |
|---|---|---|---|---|---|
| VM count | ceil(m / 30,660) | 1 | 1 | 2 | 7 |
| Always-on VMs | count x $76.03 | $76.03 | $76.03 | $152.06 | $532.21 |
| Egress | section 4 | $0 | $0 | $0 | $13.60 |
| **V1 + always-on VMs** | + V1 control | **$76.25** | **$76.27** | **$152.40** | **$546.69** |
| VMSS scale-to-zero, spot D2as v5 | m/60 x 1.25 x $0.015919 (ephemeral OS disk) | $0.45 | $2.69 | $13.43 | $67.16 |
| **V1 + VMSS spot** | + V1 + egress | **$0.67** | **$2.93** | **$13.77** | **$81.64** |
| VMSS scale-to-zero, on-demand | m/60 x 1.25 x $0.086 | $2.42 | $14.51 | $72.56 | $362.81 |
| **V1 + VMSS on-demand** | + V1 + egress | **$2.64** | **$14.75** | **$72.90** | **$377.29** |

The 1.25 factor is boot, clone and idle tail. Spot VMs can be evicted mid-stage: the dispatch journal must treat an eviction as `dispatch-uncertain` and retry.

## 5. Control tier, V3 (no Functions)

Heavy work then runs on Actions, colo or one of the V2 options; add its line from section 4.

**V3a, always-on Container App (min 1 replica, 0.25 vCPU / 0.5 GiB).** Total vCPU-s = 0.25 x 2,628,000 = 657,000; GiB-s = 0.5 x 2,628,000 = 1,314,000. Active seconds (timer 172,800 x 0.3 s + 1.2 s per event) are 52 K to 184 K, giving active usage of at most 45,960 vCPU-s and 91,920 GiB-s, which the grants absorb. Billable idle: (657,000 - 180,000) x $0.000003 = $1.43; (1,314,000 - 360,000) x $0.000003 = $2.86; total **$4.29** in every scenario. At 0.5 vCPU / 1 GiB it is (1,314,000 - 180,000) x $0.000003 + (2,628,000 - 360,000) x $0.000003 = $3.40 + $6.80 = $10.20. Requests stay under the 2 M free. No host storage is needed (-$0.10). Subtotals: Quiet **$4.41**, Normal **$4.43**, Busy **$4.53**, Stress **$5.01** (V3a 4.29 + storage and Key Vault without the host line: 0.12 / 0.14 / 0.24 / 0.72).

**V3b, B2s VM (2 vCPU, 4 GB).** $0.0416 x 730 = $30.37 + E4 disk $2.40 + mount $0.26 + public IP $3.65 = **$36.68**, plus storage and Key Vault 0.12 / 0.14 / 0.24 / 0.72. Subtotals: **$36.80 / $36.82 / $36.92 / $37.40**. It also needs patching, TLS (Let's Encrypt, free) and an NSG (free), and it is a single point of failure.

## 6. Summary matrix (typical profile, USD per month)

Heavy compute for V1, V3a and V3b rows is "elsewhere" (public-repo Actions $0, colo runners $0 in minutes).

| Variant | Quiet | Normal | Busy | Stress |
|---|---|---|---|---|
| V1 control (Flex on-demand), heavy elsewhere | 0.22 | 0.24 | 0.34 | 0.88 |
| V1a Flex, always-ready 1 | 6.04 | 6.09 | 6.33 | 7.79 |
| V1 + V2a Container Apps jobs | 0.22 | 24.00 | 140.74 | 760.30 |
| V1 + V2b ACI standard | 2.44 | 13.58 | 67.04 | 370.22 |
| V1 + V2b ACI spot | 0.89 | 4.24 | 20.35 | 136.74 |
| V1 + V2c VMs always-on | 76.25 | 76.27 | 152.40 | 546.69 |
| V1 + V2c VMSS spot | 0.67 | 2.93 | 13.77 | 81.64 |
| V1 + V2c VMSS on-demand | 2.64 | 14.75 | 72.90 | 377.29 |
| V3a Container App control, heavy elsewhere | 4.41 | 4.43 | 4.53 | 5.01 |
| V3b B2s VM control, heavy elsewhere | 36.80 | 36.82 | 36.92 | 37.40 |

**Heavy compute sensitivity (heavy line only, excludes control, logs and egress).** Low = 30 min/task, typical = 135, high = 560.

| Heavy runtime | Q low / typ / high | N low / typ / high | B low / typ / high | S low / typ / high |
|---|---|---|---|---|
| Container Apps ($0.0036m - 5.40) | 0 / 0 / 14.76 | 1.08 / 23.76 / 115.56 | 27.00 / 140.40 / 599.40 | 156.60 / 723.60 / 3,018.60 |
| ACI standard | 0.49 / 2.22 / 9.22 | 2.96 / 13.34 / 55.34 | 14.82 / 66.70 / 276.70 | 74.12 / 333.52 / 1,383.48 |
| ACI spot | 0.15 / 0.67 / 2.77 | 0.89 / 4.00 / 16.60 | 4.45 / 20.01 / 82.99 | 22.23 / 100.04 / 414.96 |
| VMSS spot ($0.0003317 per min) | 0.10 / 0.45 / 1.86 | 0.60 / 2.69 / 11.15 | 2.99 / 13.43 / 55.73 | 14.93 / 67.16 / 278.63 |
| GitHub-hosted private repo ($0.006m) | 1.80 / 8.10 / 33.60 | 10.80 / 48.60 / 201.60 | 54 / 243 / 1,008 | 270 / 1,215 / 5,040 |

## 7. Drivers, sensitivities, what is free

- **One driver: heavy minutes.** Everything else totals under $1 a month for the control tier up to Stress. Heavy cost is linear in tasks x stages x minutes: low to high is a factor of 18. Doubling stage minutes doubles the heavy line; the ACA free grant (1,500 minutes) matters only in Quiet.
- **Build size.** Using 4 vCPU / 8 GiB for builds doubles the per-minute price (ACA $0.0072, ACI $0.0033), less any wall-time saved.
- **Always-on anything** (VM $76, always-ready $5.26, V3a $4.29, V3b $36.68) is a fixed floor that exceeds the whole V1 control tier up to Stress. ACA beats ACI only inside its free grant; ACI is cheaper per minute by about 2.2 times.
- **Telemetry.** 10 times the log volume (verbose model-job stdout, unsampled dependency tracking) puts Stress control telemetry at about 11.6 GB: (11.6 - 5) x $2.30 = $15. Set a daily cap and sampling.
- **Effectively free:** Functions (inside both free grants up to Busy), queues and tables (cents), Key Vault ($0.10 to $0.15), 5 GB of logs, 100 GB of egress, Static Web Apps Free, budget alerts, managed identity, and public IPv4 for Functions and Container Apps.
- **Not priced:** Claude/Anthropic subscription; owner time; colo power and hardware; Container Registry (GHCR is free, ACR Basic about $5 unverified); public DNS ($0.50 unverified); Defender or backup add-ons.

## 8. Comparison

- **GitHub Actions.** Public repository: Linux hosted minutes are free but share the 20-job org limit. Private repository at $0.006/min: the typical heavy line is $8.10 / $48.60 / $243 / $1,215. ACI standard is 3.6 times cheaper than that, ACI spot 12 times, VMSS spot 18 times. Colo self-hosted runners cost $0 in minutes, while their power, hardware and admin time are not priced here.
- **Control tier.** Hosting it in Azure costs under $1 a month on Flex (about $6 with always-ready). Running control jobs in Actions would add the roughly $2 to $28 a month described in the README's table, so Azure is cheaper in a private repository and costs a few dollars more than nothing in a public one.

## 9. Recommendation

1. **Control tier: V1.** Flex Consumption on-demand for receiver and worker (about $0.22 to $0.88), with Storage queues and tables, Key Vault with an in-process secret cache, Application Insights with sampling, and a Free Static Web App. Add always-ready 1 on the receiver (+$5.26) only if cold starts cause missed deliveries. Skip V3: a VM or always-on app costs 5 to 160 times more with no benefit at these loads.
2. **Heavy compute: keep it on the colo runners (or public-repo Actions) first**: $0 in minutes, no new attack surface. If it must be Azure, use **ACI per task** (about $13.6 Normal, $67 Busy) driven by the controller with a 60-minute enforced timeout; use ACI spot or a spot VMSS only for retry-tolerant stages (Implement and repair are not). Pick Container Apps jobs only if you want job retries and parallelism built in (about 1.8 times the price). Avoid always-on VMs unless Busy-level load is permanent.
3. Replace the 15 s timer with queue visibility delays where possible, and measure the first invoice for the Flex warm-instance risk in section 3.

## 10. If costs surprise you

- **Budget:** create a subscription budget with alerts at 50 %, 80 % and 100 % of $25 (free), plus an anomaly alert.
- **Functions:** set `maximumInstanceCount` on the Flex app to 10 (the default is 100), and per-function concurrency low; the queue absorbs bursts.
- **Queue:** cap the controller's queue depth and in-flight dispatches (D-GAP-12, proposed 2); route poison messages after 5 dequeues; alert on queue length.
- **Heavy compute:** one hard cap on concurrent jobs (ACA `parallelism` and `replicaTimeout` 3,600 s; ACI max groups; VMSS `capacity.maximum` 3), delete groups after the timeout, and meter minutes in the dispatch journal with a daily budget.
- **Logs:** Log Analytics daily cap (for example 0.5 GB), App Insights sampling at 10 to 20 %, 30-day retention, and heavy stdout to blob.
- **Egress:** alert at 80 GB (the free tier is 100 GB).
- **Static Web Apps:** stay on Free; the site stops serving past the quota rather than billing.
