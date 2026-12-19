---
title: "Project Status"
type: reference
audience: anyone tracking the project
last_updated: 2026-10-26
---

# Project Status

Where the Cimmeria server emulator stands today and what's ahead.

> This document summarizes the findings of the [Gap Analysis](gap-analysis.md), which tracks **514 individual features across 45 systems** (37 gameplay + 8 infrastructure) against the active Rust codebase on `main`.
>
> **Re-verified 2026-09-25** against the code at `acbcc22e`, after about 160 PRs landed since the previous (2026-07-25) edition. Every row was re-read, and a feature counts as Confirmed Working only when there is a written record of an in-client test: the 2026-09-18 colo playtest, the 2026-09-25 NPC AI UAT, a PR or issue note, or a recorded confirmation. That stricter bar moved some rows down (vendors, spawn population, mission cash, mail sending, effect clear-flags) while the playtest moved others up (character creation, minigames, ring trips, damage, loot). The previous edition's headline also did not match its own table: it printed 443 / CW 159 / KM 128 against rows that summed to 444 / CW 164 / KM 124. The figures below are recomputed from the rows.
>
> **2026-09-27 update**: the headline and the Chat, Mail, Dueling, Rate limiting and Admin / GM rows follow the social-systems close-out ([ledger](analysis/social-systems/README.md)), which also recounted the gap-analysis matrix from its feature tables (World entry, XP, Crafting and Anti-cheat counts changed with it). The Inventory notes also follow the Bank and Vault campaign's personal-bank close-out ([ledger](analysis/bank-vault/README.md)). The headline and the Organizations, Groups and Chat rows then follow the organizations close-out (ORG-11, [ledger](analysis/organizations/README.md)), which recounted §21, §23 and §30. The headline, and the Inventory and Organizations rows, then follow the Bank and Vault campaign's org close-out (BV-10, [ledger](analysis/bank-vault/README.md)), which moved §23's treasury and vault rows from KM to NT. The headline, the Crafting row, the crafting content row and known issue, the critical path and the roadmap then follow the crafting close-out (CR-13, [ledger](analysis/crafting/README.md)), which moved all nine §19 rows to NT.
>
> **2026-09-28 update**: the headline and the Combat, Inventory and Loot rows follow the ammo close-out (AM-12, [ledger](analysis/ammo/README.md)), which added five new special-ammo rows to §9, §12 and §14 (four NT, one IM) and changed no existing row. Other rows keep their 2026-09-25 prose.
>
> **2026-10-03 update**: the token-usage close-out (TP-12, [ledger](analysis/token-usage/README.md)) adds [Development Tooling](#development-tooling) and changes no gameplay row. The same close-out split the gap analysis into an index and [one file per area](gap-analysis/); its numbers did not change.
>
> **2026-10-05 update**: the headline and the Observability pipeline, Discord notifications and Metrics / telemetry rows follow the named-telemetry close-out (NT-50b, [ledger](analysis/named-telemetry/README.md)), which added one NT row each to §33 and §35 of the gap analysis and changed no existing row. Every logged ID is now paired with its name (7,039 unpaired ID fields to 0), and Discord shows every object as `Name (#id)`.
>
> **2026-10-05 update (Debug Area)**: the headline and the Character creation, World entry, NPC AI, Stargate travel, Ring transport and Admin / GM rows follow the Debug Area and starter-kit close-out (DA-05, [ledger](analysis/debug-area/README.md)), which added eleven NT rows across §5, §6, §16, §20, §37 and Admin / GM Tools and changed no existing row. The campaign is released; its rows wait on the [DA-06 live-client checks](analysis/debug-area/README.md#da-06-live-client-checks).
>
> **2026-11-28 update (NPC combat reference)**: the NPC AI row follows the NPC combat reference close-out (NC-51, [ledger](analysis/npc-combat-reference/README.md)): four reference NPCs fight with their own abilities, and NPCs with no ability set idle instead of firing Pistol Shot (592) unless they carry a human firearm. Server side is lab-verified (2026-11-27); animation, muzzle effect, VFX and sound are not verified in a client (sound UNRESOLVED), and the owed rows are in [unified UAT, NPC combat reference](guides/unified-uat.md#npc-combat-reference). Headline numbers did not change.
> **2026-11-29 update (NPC combat V1.1, V1.2, V2; PR 2)**: the Z14 creature roster, Beacon arming (D-NR13), creature melee reach and the NY-54 research are in PR 2 as test-only work, **NOT TESTED LIVE**. The lab run was skipped for PR 2 by owner decision (follow-up PR after L3), and sound and sync sign-off stay Lomiada's (D-NY8). Ledgers: [V1.1](analysis/npc-combat-v1-1/README.md), [V1.2](analysis/npc-combat-v1-2/README.md), [V2](analysis/npc-combat-v2/README.md); owed rows in [unified UAT](guides/unified-uat.md). Headline numbers did not change.
>
> **2026-10-11 update (telemetry gaps)**: the headline and the Missions, Contact lists, Observability pipeline, Tauri admin app + tools, World state and Metrics / telemetry rows follow the telemetry-gaps close-out ([ledger](analysis/telemetry-gaps/README.md)), which added eight NT rows across §13, §26, §33, §36, World State Persistence and Metrics / Telemetry and changed no existing row. A session can now be explained from SigNoz: how it ended, what each system refused or dropped and why, and who it happened to. The client DLL half ships with the next signed launcher release.
>
> **2026-10-11 update (lab)**: the lab spec vocabulary close-out (SV-16, [ledger](analysis/lab-spec-vocab/README.md)) adds the live research lab's UAT runner to [Development Tooling](#development-tooling) and changes no gap-analysis row: it is tooling, not a game system.
>
> **2026-10-12 update (lab)**: the lab-harness close-out (LH-18, [close-out](analysis/lab-harness/closeout.md), #1660) fixes the lab tool defects the Haiku UAT round 1 found and changes no gap-analysis row: it is tooling. Item use and vendor buys now run at N1; drags and splits still land at N3 until CEGUI resolves the drop target. Eight live checks are owed ([unified-uat.md § Lab harness](guides/unified-uat.md#lab-harness)).
>
> **2026-11-01 update (lab)**: the lab-autopilot close-out (AX-65, [ledger](analysis/lab-autopilot/README.md#close-out)) changes no gap-analysis row: it is tooling. Lab action tools now return an `evidence` verdict that a gate checks, with the server corroborating `client_move_to` and real minigame results; every other `confirmed` still rests on the client's own reads, and the held-key, watch, trace and detector tools are tested in-process only. The live "make the tools lie" UAT (AX-64) ran once, thinly: 1 pass, 2 fail, 10 not run, no lies found; AX-02 never ran. Re-runs are owed ([unified-uat.md § Lab-autopilot](guides/unified-uat.md#lab-autopilot-ax-64-cases-still-owed), [uat-ax64.md](analysis/lab-autopilot/uat-ax64.md)).
>
> **2026-10-19 update (Union SGC_W1)**: the SGC_W1 Union close-out (US-99, [ledger](analysis/union-sgc-continuation/README.md#release-readiness-2026-10-19)) authored missions 1563-1571 plus the SGC halves of 1651, 1654 and 1655, with the crossings to Dakara and Omega. Most packets are on `main`; US-33, US-34, the S4 fix pass and the close-out ship in the single Union SGC PR. Database and executor tests cover it; nothing has run in the lab or client ([unified-uat.md § SGC_W1](guides/unified-uat.md#sgc_w1-human-union-start)).
>
> **2026-10-19 update (Union Beta E1)**: the Union Beta E1 close-out (UB-99, [ledger](analysis/union-beta-e1-continuation/README.md)) built the first visit of world 23 for Human, Free Jaffa and Asgard players on the `uzp-e1` campaign branch. It is not on `main`, so no gap-analysis row changes yet. Database tests cover it; nothing has run in the lab or client ([unified-uat.md § Beta_Site_Evo_1](guides/unified-uat.md#beta_site_evo_1)).
>
> **2026-10-20 update**: the headline and the Minigames row follow the minigames close-out (MG-99, [ledger](analysis/minigames/README.md)): 514 features, NT 148.
>
> **2026-10-24 update (Windows on Arm launcher)**: the launcher campaign ([ledger](analysis/launcher-win-arm64/README.md), PR #2002) changed no gap-analysis row and no count; none of the matrix rows covers launcher platforms, so `gap-analysis*` is unchanged. The desktop launcher now ships natively for Windows on Arm beside x64: a hosted `windows-11-arm` build, a two-zip signed `latest.json` and a `windows-aarch64` updater pick. What is verified: the launcher app itself was confirmed running on the owner's arm64 Windows laptop. What is not: the new release pipeline has not been proved by a real release, and the owner checks WA-U1 to WA-U3 ([unified UAT § Launcher on Windows on Arm](guides/unified-uat.md#launcher-on-windows-on-arm)) are owed. Release proof is pending.
>
> **2026-10-24 update (launcher on Linux, https-only telemetry)**: the launcher Linux install and telemetry campaign ([ledger](analysis/launcher-linux-install-telemetry/README.md), PRs #2025, #2026, #2027 and the final LI-09 PR) changed no gap-analysis row and no count; no matrix row covers launcher platforms or launcher transport, so `gap-analysis*` is unchanged. On Linux and the Steam Deck, installing from the archived client RAR now expands its cabinet set natively, with no Wine (`unpack::cab_portable`, #2020 and #2023). A failed install or repair stage now logs the unpack error's kind and keeps the detail local. Launcher summaries and game telemetry are sent only over https: an http login server with a dotted name is reached as the same name over https on 443, loopback http stays allowed for game telemetry on this machine, and an IP or single-word http server gets neither. What is verified: the unit and engine tests, and the ignored `real_client_rar` test on the Deck, which expanded the real archive to the full 31,228,448-byte `SGW.exe`. What is not: the owner's UAT rows U1, U2 and U4 (a Deck install to the login screen, and summary and game-telemetry rows arriving in SigNoz) and the `ops` CI read U3 ([ledger § UAT](analysis/launcher-linux-install-telemetry/README.md#uat-close-out-doc-update-map-row-53)) are owed.
>
> **2026-10-26 update (launcher Play on Linux through Proton)**: the Linux and Steam Deck Play campaign ([ledger](analysis/launcher-linux-play-proton/README.md), one final PR, #2032) changed no gap-analysis row and no count; the only launcher row (`SGW launcher (egui)` in `gap-analysis/new-systems.md`) is the older egui launcher, and no matrix row covers the desktop launcher's platforms, so `gap-analysis*` is unchanged. The Linux AppImage now offers **Play** through an installed Proton (Automatic picks GE-Proton, then Experimental, then numbered Valve Proton; the player can choose another in Settings). It makes a private Proton prefix, installs the game's own `d3dx9_40` and `xinput1_3`, installs PhysX in the prefix, and starts the game windowed with the client-patches DLL and, when opted in, the game-telemetry DLL. Repair, game Update and launcher self-update stay unavailable on Linux. What is verified: the unit and engine tests, and a Deck run (Desktop Mode, GE-Proton11-11, the real release seed): install, prefix creation, DirectX pins, PhysX install and probe, the game loading its PhysX core, and a windowed game that draws up to the EULA screen. What is not: login, world entry and PhysX inside the world (the run stopped at the EULA), the server-side rows tagged `proton` in SigNoz, Game Mode, and the Windows and macOS CI jobs on the final branch. Found on the way: Linux launchers linked with mold 1.0.3 cannot unpack the release seed, because the linker mislinks the bundled UnRAR, and that includes the released `launcher-20261024-c22f36c`. PR #2036 links them with lld and adds a `--self-test-rar` check; a launcher release built after it is owed. Open follow-ups FU-1 to FU-17 and PP-F1 are in the ledger.
>
> **2026-10-26 update (launcher cooked-data presync)**: the launcher cooked-data presync campaign ([ledger](analysis/launcher-cache-presync/README.md), PRs #2039, #2043 and #2045, plus the close-out) changed no gap-analysis row and no count; no matrix row covers the launcher's game-data check or the cooked-data cache, so `gap-analysis*` is unchanged. On Windows, **Play** now brings the Documents `Cache.en-US` up to the server's cooked-data versions before the game starts, so the roughly one-minute resync at character select no longer fires. The server serves a catalog (changed entries only, never CME bytes) on two anonymous login-port routes with a per-IP quota and a kill switch; the launcher composes the rest from the player's own `SourceCache.en-us`, checks a SHA-256 digest, stages every PAK and then commits them by rename. **A presync that fails blocks Play** with the exact step, reason and server, and the button reads **Retry**; there is no fallback to the resync. macOS and Linux skip the check. What is verified: the unit, engine, shell and frontend tests, an offline compose against a real client copy, and a lab run in which a composed cache gave `up_to_date` for all 21 categories with no resync. What is not: **a live Play against a real server and client has never run**, so the owner UATs LP-U1 to LP-U4 ([unified UAT § Launcher cooked-data presync](guides/unified-uat.md#launcher-cooked-data-presync)) are owed, as is the `Profile::Firesky` Documents path that tests cannot reach. The index is unsigned over plain HTTP (the digest catches corruption, not an attacker; the owner chose to ship as-is, follow-up LP-F2). Open decision D-LP28 and follow-ups LP-F1 to LP-F6 are in the ledger.
>
> **Scope note**: only work merged to `main` is counted. The black-market implementation on `feat/571-black-market-phase1` (PR #586) is real but unmerged, and is counted as missing until it lands.

## Status Taxonomy

| Status | Symbol | Meaning |
|--------|--------|---------|
| **Confirmed Working** | CW | Tested end-to-end with the game client and verified correct, with a written record of the test |
| **Needs Test** | NT | Code exists, looks reasonable, but hasn't been verified with a live client |
| **Implemented** | IM | Code written but may be incomplete or have known issues |
| **Known / Missing** | KM | We know this needs to exist but no code exists in `crates/` |
| **Needed / Unknown** | NU | Server-only system we infer must exist but have no direct evidence for |

## Overall Completion

| Status | Features | Percentage |
|--------|----------|-----------|
| Confirmed Working (CW) | 167 | 32.5% |
| Needs Test (NT) | 148 | 28.8% |
| Implemented (IM) | 102 | 19.8% |
| Known/Missing (KM) | 94 | 18.3% |
| Needed/Unknown (NU) | 3 | 0.6% |
| **Total** | **514** | |

**Code exists (CW + NT + IM)**: 417 features (81.1%)  
**Missing (KM + NU)**: 97 features (18.9%)  
**Tested end-to-end (CW)**: 167 features (32.5%)

The story of this quarter is the Needs Test column, which tripled from 18 to 58 by 2026-09-25 and reached 121 on 2026-09-27, when the social-systems, pets, organizations, bank and crafting campaigns merged, 125 on 2026-09-28 with the ammo campaign, 127 on 2026-10-05 with named telemetry, 138 the same day with the Debug Area and starter kit, and 146 on 2026-10-11 with the telemetry-gaps campaign, 148 on 2026-10-20 with the minigames campaign. Castle Cellblock and Castle were rebuilt and played end to end in the 2026-09-18 colo playtest, Harset was rebuilt, and the NPC AI restoration campaign replaced aggro, leash, cover and line of sight. Most of that merged with unit, live-DB and wire-format coverage but has not yet been run in a client. A tester working through the NT rows is now the fastest way to move the headline.

## System Status

### Infrastructure — Solid

| System | Status | Features | Notes |
|--------|--------|----------|-------|
| Authentication & login | CW | 13 (8 CW, 1 NT, 2 IM, 2 KM) | Full login flow tested. TLS listener + cert hot-reload (#566/#577). Server-side passwords are argon2id with opportunistic migration; the stock client still sends SHA-1 and cannot move off it without a patch. Duplicate login evicts the older session. Continuous validation pending |
| Mercury protocol | CW | 15 (10 CW, 3 IM, 2 KM) | v1 AES-256-CBC + HMAC-MD5 is the client-compatible default. **v2 shipped** (per-packet IV, HKDF-split keys, truncated HMAC-SHA256, downgrade defense, key rotation) but is opt-in and **untested against a live client**. Cumulative ACKs implemented; piggyback ACKs still missing |
| Game data pipeline | CW | 9 (6 CW, 2 NT, 1 KM) | 21 wire categories (client 1–21), 112,626 DB rows, PAK overrides for missions and items. New: per-key Kismet sequence overrides (#755) and dialog override patch mode (#767). Hot reload pending |
| Database persistence | CW | 8 (6 CW, 2 KM) | sqlx 0.9 with runtime-checked queries (there are no compile-time `query!` macros), durable Base→Cell outbox, 775 live-DB regression guards. No migration framework yet |

### Core Gameplay — Real Code, Mostly Working

| System | Status | Features | Notes |
|--------|--------|----------|-------|
| Character creation | CW | 14 (4 CW, 7 NT, 1 IM, 2 KM) | **Promoted.** Two characters (Human Soldier, Jaffa) created and played in the 2026-09-18 colo playtest: list, preview, archetype and starting equipment are CW. Delete and visuals remain NT. **Starter kit 2026-10-05 (NT):** every class starts with a loaded SI 3 9mm Pistol and five abilities (#1218), client patch 009 puts them on Alt+1 to Alt+5 (#1213, published), and the seeded playtest characters are real Praxis Commandos |
| World entry & spaces | CW | 14 (7 CW, 6 NT, 1 IM) | About 32,500 lines across 95 files. New 2026-10-05 (NT): one added-worlds table serving the historical CellBlocks and the GM-only Debug Area (world 1300, #1223), and GM-only worlds enforced at login and on transfer (#1230). Castle Cellblock and Castle end-to-end. Same-world respawn resync added (#756). Open: fresh clients logging straight into Castle or SGC_W1 hang (recorded in #756, no issue filed yet) |
| Movement & navigation | IM | 11 (1 CW, 3 NT, 7 IM) | **Every world now has a navmesh** (#794), with tiled meshes for the large exteriors (#796) and per-world containment modes. Four-layer movement validation (#437/#478). Open: the speed check divides by per-packet time and can produce Inf; Castle's navmesh does not connect its interior to its exterior |
| Entity lifecycle (AoI) | IM | 10 (6 CW, 2 NT, 1 IM, 1 KM) | Grid-based AoI and witness lifecycle work, but an entity a witness was correctly introduced to can still fail to render (invisible corpse until relog). The first-login cinematic hold (#747) is the experiment on it and **has not been observed in game**. Player-to-player introduction (#737) is implemented and **awaiting two-client validation** — see [architecture/player-ghost-aoi-cascade.md](architecture/player-ghost-aoi-cascade.md) |
| Combat & abilities | IM | 26 (6 CW, 1 NT, 15 IM, 4 KM) | About 11,400 production lines and 194 tests. Damage application is CW (26 kills and 19 player deaths in the colo playtest). Line of sight is enforced on the NPC side but **not** on player `useAbility`; no facing check, min range, prerequisite monikers or threat decay. Two #673 divergences (`EF_DONT_USE_QR` value, damage-type wire values) are still open. **Special ammo (ammo campaign, 2026-09-28, [ledger](analysis/ammo/README.md))**: the loaded ammo type modifies every player weapon shot (Hollow Point, Armor Piercing, Incendiary, EMP, Explosive and ten dart types), and support darts heal or cleanse allies. On by default (`ammo.finite_special`); penetration stays inert while `MITIGATION` is 0 |
| Effects & buffs | IM | 13 (3 CW, 5 IM, 5 KM) | Framework works. The clear-on-damage, clear-on-revive and clear-on-bandolier-swap flags do not exist; permanent vs non-permanent stat tracking does not exist. Long tail of 3,216 effect rows needs script coverage |
| Stats | IM | 8 (5 CW, 2 KM, 1 NU) | Stat list + dirty sync + per-level scaling shipped. Equipment bonuses + derived formulas pending |
| Inventory & items | IM | 15 (8 CW, 5 NT, 1 IM, 1 KM) | About 5,600-line dispatcher with stacking (#405), bandolier discipline, Slappack PAK override. Item binding is respected by trade, sell and stack. **Bank and vault done server-side 2026-09-27, awaiting the owner's UAT** (Bank and Vault campaign BV-01 to BV-10, [ledger](analysis/bank-vault/README.md); release 1 carried the personal bank, release 2 the organization vaults): a Banker or GM `.bank` opens the personal vault, every move re-checks the session and the Banker's range, and the vault grows from 40 to 100 slots. The Team and Command vaults open at their own Bankers and take moves under the organization lock, and the Team vault grows from 40 to 100, paid from the treasury. Players cannot buy a step of either yet (the Expand dialog is quarantined after #943), so only GM `.bankexpand` and `.orgvaultexpand` buy. **Special ammo is a finite bag resource** (ammo campaign AM-02/AM-03, [ledger](analysis/ammo/README.md)): a special reload draws rounds from bag stacks, switching type returns them, and `requestAmmoChange` checks the weapon's allowed types and fails closed; awaiting the owner's UAT |
| Missions | IM | 13 (7 CW, 1 NT, 3 IM, 2 KM) | Content-engine driven. About 30 missions have content chains and about 22 were played in the client (Castle Cellblock, Castle 701-706). Completion works, but **missions pay no cash or items** (#310) and mission XP is 0 in the data. #657 (objectives lost on relog) is fixed on `main` (#682) and awaiting a relog test. New 2026-10-11 (NT): when the saved-missions read fails at login, missions lock instead of resetting (TG-DB-12, D-TG18). New 2026-10-19 (NT): SGC_W1 Union arc, missions 1563-1571 plus the SGC halves of 1651, 1654 and 1655 and the crossings to Dakara and Omega, tested in the database only (UAT U1-U3 not run) |
| Loot | IM | 10 (4 CW, 2 NT, 4 KM) | Loot generation, take-all and bag drop verified in the colo playtest; looter distance re-validated per item (#446). Tables mostly empty; there is **no** per-player eligibility list in Rust. Castle NID corpses, the Castle pre-Romney chest and the debug-hub crate now drop special ammo (AM-05) |
| Vendors | NT | 8 (1 CW, 6 NT, 1 IM) | About 7,450 lines across buyback / purchase / sell / paid_repair / paid_recharge. #609 found that the vendor window had been routed to the mission handler, so earlier vendor testing was void, and no client has tested the store since. **No world currently spawns a vendor** (`.spawn 25` is the only way to reach one) |

### NPC Systems — Partial

| System | Status | Features | Notes |
|--------|--------|----------|-------|
| NPC AI & behavior | IM | 27 (8 CW, 7 NT, 9 IM, 3 KM) | Training dummies that never fight back (#1230, NT); the Debug Area stages every behaviour at its own station ([debug-area.md](content/debug-area.md)). **NPC AI restoration campaign complete** (NA00–NA33, PRs #774–#797): faction proximity aggro, assist aggro (CW in the 2026-09-25 UAT), a leash rewrite, grounding and stop hygiene, world-space cover from the client maps (236 nodes in Cellblock, 3,788 in Castle) and line of sight over per-world collision geometry. Everything merged after UAT-1 is unseen in a client. Remaining gaps: hearing radius, mob groups, kill-credit tapping |
| Spawn system | IM | 23 (7 CW, 1 IM, 14 KM, 1 NU) | **Corrected down.** Castle Cellblock and Castle lifecycles and 120 s respawn timers are CW. SpawnRegion/SpawnSet activation, population tracking, set cooldowns, weighted spawn tables and level ranges had been credited to `spawner/regions.rs`, which loads a different kind of region (client-hinted trigger regions); they are not implemented (#62) |

### Secondary Systems

| System | Status | Features | Notes |
|--------|--------|----------|-------|
| XP & leveling | IM | 12 (7 CW, 3 NT, 1 IM, 1 KM) | Kill-XP pipeline + level scaling CW. The ability-tree campaign (2026-09-27, [ledger](analysis/ability-trees/work-packets.md)) raised the cap to 50 and moved to 1 training point per level; both are NT until the owner's UAT. It also shipped the 439-node FINAL v2 trees, the archetype-wide spend gate, trainer authority, respec, and fire-after-warmup for charged abilities. Mission XP has a `GrantXP` action (#618) but `reward_xp` is 0 on all 1,041 missions and the formula needs a maintainer decision |
| Crafting | NT | 9 (all NT) | **Crafting campaign, merged 2026-09-27, awaiting the owner's [CR-14 UAT](analysis/crafting/handoffs/session-resume.md#cr-14-owner-uat-checklist).** Learning disciplines with ASP (earned at 1 per level), craft, research, reverse engineering and alloying on a 3-second induction that consumes only when the bar ends, a free two-step respec (`.respeccraft`), crafting stations and Field Crafting Tools, Blueprint items and Racial Paradigm Guides, and the login sync that restores all of it. Components live in the crafting bag, which trades and mails. The debug hub has four stations and a supplies vendor; GMs have `.allcraft`, `.craftkit` and `.learnblueprint`. See the [crafting ledger](analysis/crafting/README.md) and gap-analysis §19 |
| Stargate travel | IM | 12 (2 CW, 6 NT, 3 IM, 1 KM) | Gate passage CW. DHD interaction, gate cancel, address discovery and multi-player gate sync are NT (#662, #663, #682); stargate open/cross events are now emitted. Return-trip state is IM. New 2026-10-05 (NT): the Debug Area's outbound-only dial hub (gate 29) and clickable template-1 DHDs on nine worlds (#1232) |
| Chat | NT | 11 (8 NT, 3 KM) | **Social-systems campaign, merged 2026-09-27, awaiting the owner's UAT.** Say, emote and yell reach other players (#737), with a one-way Ignore filter. Tells (with AFK and DND replies) and `chatIgnore` (SS-C1). A flood limit and text rules on every line (SS-00), a channel allowlist, GM `.mute` / `.unmute`, and a feedback line for each unimplemented Communicator method (SS-C3). GM broadcast through `/gmshout` and `.announce` (SS-C2), which the client now displays because the channel ids match its own (SS-C4); no channel is registered at login, as in the legacy server. Squad chat (ORG-04) and team, command and officer chat (ORG-09) reach the right members. User channels work (join/leave/post, issue #1039); channel moderation is unported |
| Trading | IM | 8 (all IM) | **Ported 2026-06** (#438): full propose → lock → confirm → atomic item+cash swap, with disconnect unwind and live-DB commit guards. Needs a two-client smoke to reach CW |
| Ring transport | IM | 11 (3 CW, 6 NT, 2 IM) | New 2026-10-05 (NT): an eight-station Debug Area network on client patch 010 (published) and ring sequences fanned out to witnesses on every ring world (#1234). About 5,850 lines. **Four in-client Cellblock ring trips** in the colo playtest make region loading, the destination list and the state machine CW. Stall timeouts and the mission 688 client-patch ceremony are new rows; the patched map passed its Phase 0 in-client check (2026-09-19) and Phase 1 awaits a test |
| Contact lists | CW | 11 (10 CW, 1 NT) | **Shipped 2026-06-20**, confirmed working in-client (#572/#574/#578/#579/#581/#583). Schema, list CRUD, member add/remove, and presence fanout for LoggedInStatus / GainLevel / Death / GateTravel. `eventId` is a bitfield (LoggedInStatus = 1). New 2026-10-11 (NT): presence skips players who have the subject on their Ignore list (TG-SOC-04, D-TG10); the matching trade refusal is not built |

### Stub-Only / Largely Missing

| System | Status | Features | Notes |
|--------|--------|----------|-------|
| Organizations / guilds | NT | 21 (18 NT, 1 IM, 2 KM) | **Organizations campaign, merged 2026-09-27, not yet client-verified; awaiting the owner's two-client [ORG-UAT](analysis/organizations/work-packets.md#org-uat-owner-two-client-uat-colo).** Squads (ORG-03, ORG-04): invite, accept, leave, kick, leader-only loot mode, disconnect, gate travel and squad chat, as cell state. Teams and Commands on the base (ORG-02, ORG-05 to ORG-09): founded at a registrar NPC in the debug hub, restored at every login with online and offline presence, invite, kick and rank change under the organization lock, leave and disband, MOTD, member and officer notes, the rank-permission and rank-name editor, and team, command and officer chat. GM `.squad_*` and `.org_*` commands and `/ReloadOrganizations` (ORG-10). Tested with unit, live-DB and fan-out tests and two wire clients. Team and Command vaults, the treasury and the Team vault expansion are done server-side by the Bank and Vault campaign (BV-07 to BV-09, [ledger](analysis/bank-vault/README.md)); open owner questions and follow-ups are in the [ledger](analysis/organizations/README.md#open-questions-for-the-owner) |
| Mail | NT | 17 (15 NT, 2 KM) | **Social-systems campaign, merged 2026-09-27, awaiting the owner's UAT.** Text mail to up to 10 recipients, offline ones included (SS-M1); gift cash, an item or COD to one recipient, with 25 naquadah postage and the item held in escrow (SS-M2); taking cash and items, paying COD (the price reaches the sender by mail, online or not) and return-to-sender (SS-M3); a new-mail line and live header push, and a 30-day expiry that returns, deletes or quarantines (SS-M4). A server-side system-mail API and GM `.mail` / `.mailbox` / `.mail_expire` (SS-U1), and the debug hub's Gate Mail Clerk (SS-U3). Missing: a GM release for quarantined mail, and vault and organization aliases (Bank and organizations campaigns) |
| Black market | KM | 10 (9 KM, 1 NU) | Still 94 lines of stubs **on `main`**. A full Phase 1 is on the unmerged `feat/571-black-market-phase1` (PR #586), and the client window additionally needs a client patch (#587) |
| Dueling | IM | 6 (5 IM, 1 KM) | **Social-systems campaign, merged 2026-09-27, awaiting the owner's UAT.** Challenge, response, the countdown, the engaged duel and every end implemented (SS-D1 to SS-D3): duelists are PvP-flagged, can damage each other and only each other, and are in combat together. A duel ends on forfeit, on partner damage that would kill (held at 1 HP instead, D-SS20), on death from anyone else, disconnect, teleport or range; the winner hears 879, nothing is awarded (D-SS22). A `sparbot` wireclient partner and GM `.duel_status` / `.duel_end` help testing (SS-U2). The duel marker is not ported (D-SS24); squad duels are refused |
| Pets | NT | 7 (6 NT, 1 IM) | **Restored server-side 2026-09-27, pending the owner's in-game UAT** (pets campaign, #570; every packet merged). A player summons a Straegis, Jaffa, Prime or Lo'taur by casting its summon ability. The pet follows, fights by stance, takes pet-bar orders behind an ownership guard, and pays its kill XP and credit to its owner; it goes away when its owner logs out, dies or travels. The owner's own pet abilities act on it, and GMs have `.pet`, `.giveability` and a debug-hub pet trainer. Not done: persistence (not planned, D-PT01), turrets (no client model), a Lo'taur that heals, several no-op kit abilities, and pet leveling past the owner's level |
| Minigames | NT | 11 (5 CW, 2 NT, 1 IM, 3 KM) | **Ported 2026-10-20 (minigames campaign).** All five games with rules are server-validated: Livewire (client-verified: 12 in-client sessions, 11 wins that fired their follow-on chains) plus CrystalGame, Alignment, GoauldCrystals and ConverseBasicHumanoid, ported from the AS1 extensions in their SWFs. The four new ports have REPL goldens and a loopback-session test and have never been played in the client. The five shells (Hack, Activate, Analyze, Bypass, Converse) have no rules in the client: they stay client-declared with a 5 s minimum play time and a 60 s server timer. Owed: lab UAT through the Debug Area terminals (owner-run, ask first), D-MG11 default-on, an offer path for mission 582, the social layer ([ledger](analysis/minigames/README.md#open-owner-items-at-close-out)) |
| Groups / parties | NT | 7 (3 NT, 1 IM, 3 KM) | The group is the Squad organization (see Organizations): creation, invite and leave work server-side. The loot mode is set and shown but not yet applied to loot; member info updates and the combat-assist hooks are not ported |

### Systems New Since the Original Audit

These didn't exist in the Python codebase and so weren't tracked. They're substantial in Rust today.

| System | Status | Features | Notes |
|--------|--------|----------|-------|
| Content engine | CW | 11 (6 CW, 2 NT, 1 IM, 2 KM) | About 11,200 non-test lines in cell/content/ plus the content-engine crate, with about 960 tests. Drives missions / dialogs / triggers / conditions / actions. New: NPC barks (NT) |
| Mercury bundle | CW | 5 (5 CW) | ChannelBundle accumulator, AoI-burst bundling, backpressure handling |
| Observability pipeline | CW | 17 (10 CW, 7 NT) | OTLP exporter, SigNoz overlay, Mercury packet logging, dev-session telemetry, negative-logging convention. New and used in real sessions: the `.bug` playtest bookmark and the NPC AI telemetry and detectors. New and untested: stuck-player detectors, the NPC AI dashboard (#782), the `cimmeria-trace` log index (#792), and **named telemetry** (2026-10-05, [ledger](analysis/named-telemetry/README.md)): every logged ID carries its name, a CI scan blocks new unpaired IDs, and two saved SigNoz views (**Logs with names**, **Missing names**) read the result. Also new and untested, from **telemetry gaps** (2026-10-11, [ledger](analysis/telemetry-gaps/README.md)): every system logs its refusals, drops and fallbacks with a reason and the player; one `session.end` per session says how it ended, with channel health and whether it was a lab or player session; and the client DLL reports its exit, unknown entities, hitch phase and cooked cache writes (merged, but it ships with the next signed launcher release after a lab load check) |
| Wireclient + chaos | IM | 7 (3 CW, 3 IM, 1 KM) | `crates/wireclient` has no UDP socket, no `connect()`, and no replay engine. What works: the SOAP auth leg, phase-3 handshake builders/parsers, and a JSONL trace loader with a diff policy. The 3 CW rows are the Mercury-side LossyTransport, loopback harness and chaos scenarios |
| Discord notifications | CW | 7 (6 CW, 1 NT) | Event routing, channel toggles, embed formatting, panic-hook capture. New and untested in a live channel: every object renders as `Name (#id)`, and no embed links to SigNoz or another VPN-only host (#1199, #1208; [before/after](analysis/named-telemetry/discord-before-after.md)) |
| Tauri admin app + tools | IM | 14 (2 CW, 3 NT, 6 IM, 3 KM) | Admin API, content editor, scene editor, sgw-launcher. New: the UPK patcher (CW, Phase 0 in-client 2026-09-19), the live research lab, and its telemetry (2026-10-11, NT): labd logs to SigNoz as `cimmeria-lab`, and every lab UAT run ends with a logout and disconnect. JWT auth for remote access and the WebSocket entity stream are still TODO stubs. Three.js space viewer pending |

### Server Infrastructure (Cross-Cutting)

| System | Status | Features | Notes |
|--------|--------|----------|-------|
| Session management | IM | 7 (4 IM, 3 KM) | Two-layer inactivity timeout (#711). Cross-IP session binding (#738) warns only. Developer mode does not skip duplicate-login eviction, despite a config comment promising multi-login. No reconnection grace or continuous validation |
| Rate limiting | KM | 6 (1 CW, 2 NT, 3 KM) | Ability cooldowns enforced; dev-session token mint quota (#740). Per-player buckets for chat, mail sends and duel challenges (social-systems SS-00, SS-M1, SS-D1), not yet client-tested. Action, trade and login throttling pending |
| Anti-cheat | IM | 8 (1 CW, 6 IM, 1 KM) | Four-layer movement validation (#437/#478): bounds/NaN/Z-clip, speed (warn-only pending calibration), teleport (hard reject + snap-back), navmesh containment. Ability range enforced server-side. Remaining gap: no max-damage cap |
| Economy | IM | 7 (4 NT, 3 KM) | **Corrected down.** Vendor-priced sinks and faucets are NT until vendors are re-tested after #609. **Mission cash rewards do not exist** (#310). AH listing fees + cash-flow tracking pending |
| World state | IM | 7 (1 CW, 2 NT, 1 IM, 3 KM) | Outbox CW. Player position on logout was never persisted until #756, which has no in-client relog test yet. Since 2026-10-11 (NT) a server stop saves every in-world player's position and ammo first (TG-DB-02), so a deploy no longer sends players back to their last logout. Gate/door state + world-state table pending |
| Scheduler | IM | 4 (1 IM, 3 KM) | Per-chain timers via content engine. No global cron |
| Admin / GM | IM | 14 (4 CW, 3 NT, 5 IM, 2 KM) | New 2026-10-05 (NT): the Debug Area's GM ability granter and reset NPCs (#1230). Teleport and item-grant via the client's native `/` console (the SGWGmPlayer class flip, #518). About 6,070 lines of GM handlers plus a 12,730-line dev/authoring `.`-console with 89 commands (#523). The legacy command-parity campaign has integrated 12 of 49 packets. Access-level gate enforced server-side; GM surface confirmed working 2026-06-20. GM broadcast (`/gmshout`, `.announce`) and a chat mute (`.mute` / `.unmute`, not saved across a restart) landed with the social-systems campaign. **Ban is still missing** |
| Metrics / telemetry | CW | 10 (4 CW, 4 NT, 2 IM) | Full OTLP pipeline. New: the NPC AI health dashboard (#782) and disk-to-SigNoz log parity (#792). Named telemetry (2026-10-05) is counted under the observability pipeline: client-telemetry IDs are named at ingest, and the lab tools return names next to IDs. New 2026-10-11 (NT): AoI, navmesh, base-to-cell stall and Discord outcome counters, a DB pool monitor, and a noise budget (sampled per-packet and unwitnessed-NPC rows, demoted routine rows) from the telemetry-gaps campaign |

## Development Tooling

Tools for working on the project rather than features of the server. They have no rows in the gap analysis.

| Tool | Status | Notes |
|------|--------|-------|
| Token profiler (`tools/token-profile/`) | Working | Measures what AI-assisted work costs: ingests local Claude Code transcripts, reports tokens, list-price USD (a floor about 10% under Claude Code's own total), context pressure and attribution per PR and campaign, and reconciles against Claude Code's `cost-state` totals. Every merged PR gets one stats comment (406 backfilled on 2026-10-03), and local scheduled jobs post missed comments daily and write a weekly report. The OTel reconciliation waits for the first telemetry export. How-to: [guides/token-profiling.md](guides/token-profiling.md); findings: [retro cost study](analysis/token-usage/retro-cost-study.md) |
| Live research lab UAT runner (`lab uat`, `lab calibrate`) | Working; live acceptance pending | Runs the TOML UAT specs against the real client with no agent in the loop. The lab spec vocabulary (released 2026-10-11) lets a step name its target by spawn tag, stand at a pose, set an absolute camera and wait on a server log line; `lab calibrate` finds a pose by hover alone and `lab uat --heal` proposes the fix for a missed hover, both as a spec diff, never a commit. The calibrated first-session acceptance run (SV-15) is paused until the workstation is idle. The lab-harness campaign (2026-10-12, [close-out](analysis/lab-harness/closeout.md)) made the drive tools honest about what they did: item use and vendor buys run at N1, drags and splits land at N3. The `lab` command is now the Rust `lab.exe` ([lab CLI in Rust](analysis/lab-cli-rust/README.md): code complete, its live check on the workstation is owed). How-to: [guides/automated-uat.md](guides/automated-uat.md); ledger: [analysis/lab-spec-vocab/](analysis/lab-spec-vocab/README.md) |
| Event factory (`factory/`, Node port of the Skid Patrol factory) | Offline only; never run live | The Python event factory was retired and the Node factory ported, with 1,902 tests on Windows with Node 22.22.0 (1,810 pass, 0 fail, 92 skip) and 1,813 tests on Linux (1,739 pass, 74 skip, 0 fail, FR-51 WSL run); the hosted-Linux `factory` job has never run and 26 dry-run fixture traces against a fake GitHub. It is inert: no live GitHub or model run has happened, no Actions wiring and no GitHub App exist, the pilot is disabled, and activation is owner-only. Ledger: [analysis/factory-replacement/](analysis/factory-replacement/README.md); design: [architecture/factory.md](architecture/factory.md) |

## Content Coverage

| Content Type | Total in DB | Tested/Verified | Notes |
|--------------|-------------|-----------------|-------|
| Zones | 91 shipped world definitions plus 8 Cimmeria-added worlds (historical CellBlocks 1201-1207, Debug Area 1300) | 2 (Castle Cellblock, Castle) played in client; Harset rebuilt, unplayed; Union Omega induction, ambient NPCs, vendors, trainers, services and the Asgard stores merged or on the campaign branch 2026-10, all unplayed (UO-U1 is the owner's lab run, pending; Asgard has no playable start) | Every shipped world has a navmesh (#794); the Debug Area uses Ihpet_Crater_Light's |
| Missions | 1,041 | About 30 with content chains, about 22 played in client | Content engine drives mission chains generically; missions pay no cash or items yet (#310). A 2026-10-19 regex count over `db/resources/**/*.sql` for `content_chains` rows with `scope_type = 'mission'` finds 68 distinct mission ids (rough; space-scoped chains are not counted), so "about 30" predates the Castle, Harset, Omega, Beta and SGC campaigns |
| Abilities | 1,887 | many | Three-bucket selection landed (#368), PR #420 closed ability gaps |
| Items | 6,060 | ~30 routinely | Slappack stacking + bandolier discipline verified |
| Effects | 3,216 | framework + most-common scripts | Long tail still needs content authoring |
| NPCs | 153 templates | Castle Cellblock and Castle populations | 2026-09-18 playtest and 2026-09-25 NPC AI UAT |
| Dialog trees | 5,406 | Castle Cellblock and Castle | Dialog UI cleanup (buttons, barks) merged 2026-09-25, awaiting a client test |
| Stargates | 29 | Castle ↔ neighbor smoke | Open/cross events emitted (#663); multi-player sync awaiting a two-observer test |
| Crafting blueprints | 498 (40 alloys) | 0 in a client | Every verb works server-side against the whole catalog (78 disciplines); 193 Blueprint items teach their blueprints. The CR-14 UAT crafts from blueprints 25, 1 and 42 |
| Loot tables | defined | mostly empty | Generation verified in the colo playtest; content sparse |

## Known Issues

### AoI entity-introduction drop (open)

A witness can be correctly introduced to an entity and still never render it — the reproducible case is a Castle Cellblock GuardBody corpse (a `class_id 0` static mesh) that stays invisible until the player relogs. Two hypotheses are retired. The 2026-06-20 colo repro **disproved** the address-gate hypothesis (the expected warnings never fired). The 2026-09-19 colo repro retired Mercury delivery: the introduction went out as reliable packets with no `aoi.create_send_failed`, and only one reliable packet was retransmitted in the session's first 75 s, so the client ACKed every create before its RTO. **The drop is inside the client, after delivery.**

That repro also found why the `aoi.create_emit` seam had never appeared in SigNoz — the OTLP `EnvFilter` did not name the target, so its DEBUG events inherited `info`. That is fixed and pinned by a unit test, so the next repro will carry the seam either way.

The one thing that differed between the failing and succeeding session was the first-login cinematic (played in full vs. dismissed after 1.5 s), which is a single observation, not a finding. On that lead, a first-login cinematic AoI hold (#747) now buffers entity introductions until the intro movie ends. It is shipped as an **experiment**, and as of 2026-09-25 nobody has recorded an in-game look since, which is why Entity Lifecycle (AoI) is still not CW. Design and the alternatives if it fails: [architecture/first-login-cinematic-aoi-hold.md](architecture/first-login-cinematic-aoi-hold.md).

### Player-to-player visibility (implemented, unvalidated)

Two players in a shared world (Castle, Harset) used to introduce each other with the NPC-shaped `createOnClient` cascade — no `BeingAppearance`, no nameplate, placeholder stats, `stateField = 0` — and a player could be introduced during its own map load, when its cell entity exists but is still blank. Both are fixed: a dedicated `SGWPlayer` ghost cascade joins the cell's live state with the base session's identity at emit time, and an `is_introducible` gate keeps a loading player out of everyone's AoI until it can be introduced properly. Test coverage is wire-format, fan-out byte and negative-log only — **nobody has stood two clients next to each other yet**, so this is `NT`. Design, known gaps and the two-client UAT checklist: [architecture/player-ghost-aoi-cascade.md](architecture/player-ghost-aoi-cascade.md). Separate from the introduction drop above.

### Missions pay nothing beyond completion

Mission completion works in the client, but no code grants cash or items on completion (#310), and `reward_xp` is 0 on every mission. The `GrantXP` content action exists (#618); the reward formula needs a maintainer decision.

### Combat formula calibration

Combat works at a basic level but several formulas are still calibration items:

- No diminishing returns on stats (NU)
- Armor / resistance calibration vs. original is approximate
- AoE damage falloff curves need verification (PR #420 landed AoE framework)
- Line-of-sight is enforced on the NPC firing path but **not** on player `useAbility` (which checks range only)
- Two #673 divergences are open: `EF_DONT_USE_QR` is 32 (the original is 16) and nothing reads it, and damage-type wire values are 0-4 where the original uses 13-18

### Mercury protocol gaps

The transport layer works; the remaining BigWorld gaps are narrower than they were:

- Cumulative ACKs are now implemented (they drain the TX window and the unsent queue in one pass)
- No piggyback ACKs
- Reconnection grace period missing (instant disconnect = lost session)
- Mercury v2 encryption ships but no client speaks it — it is back-compatible and opt-in, and **has never been exercised against a live client**

### Effect content gap

The framework works (PR #420), but the clear-on-damage, clear-on-revive and clear-on-bandolier-swap flags are not implemented, and the long tail of the 3,216 effect rows still needs script coverage. `cell/effects/scripts.rs` has grown to 1,648 lines.

### Crafting awaits its first client run

The crafting campaign restored the whole activity layer on the Phase 1 state (#427): every verb, respec, stations and tools, and the crafting items, each refusal with a visible line. None of it has been run in a client. Known gaps carried into the UAT: the station or tool gate is checked when a job is requested, not when it completes; a vendor purchase of several non-stacking components makes one stack; using a Blueprint item or a guide prints no line of its own. The list is in the [session resume](analysis/crafting/handoffs/session-resume.md#known-gaps-carried-forward).

### Seeded cinematic data never reaches the client

`sequences_nvp` seeds 2,042 NameValuePair rows (sound-bank names and similar), but no Rust code reads the table — all six `onSequence` emit sites hardcode a NameValuePairs count of 0. Cinematics fire, but without their authored parameters.

### September landings await client verification

148 rows are Needs Test: the two minigames rows (the [unified UAT § Minigames](guides/unified-uat.md#minigames)), the eight telemetry-gaps rows (the [unified UAT § Telemetry gaps](guides/unified-uat.md#telemetry-gaps), plus the client DLL lab load check before the next launcher release), the eleven Debug Area and starter-kit rows (the [DA-06 live-client checks](analysis/debug-area/README.md#da-06-live-client-checks) and the [unified UAT § Debug Area](guides/unified-uat.md#debug-area)), the named-telemetry rows (a first session read in SigNoz and Discord covers them), the NPC AI changes merged after the 2026-09-25 UAT, the four special-ammo rows (the [unified UAT guide § Special ammo](guides/unified-uat.md#special-ammo)), the social-systems rows (mail, chat, duels; the owner's [SS-UAT](analysis/social-systems/work-packets.md#ss-uat-owner-uat-colo-after-the-release) covers them), the organizations and bank rows, the nine crafting rows (the owner's [CR-14](analysis/crafting/handoffs/session-resume.md#cr-14-owner-uat-checklist)), gate dial/open/cross with a second observer, the dialog-UI buttons and barks, two-client chat and player visibility, relog position and objectives, and vendors (untested since #609). The per-row tester actions are in the [Gap Analysis](gap-analysis.md).

## Critical Path for Playability

Re-ranked 2026-09-25.

1. **Client-test the September landings** — the 148 NT rows above; the cheapest way to move the headline
2. **Effect-script content coverage** — the 3,216 effect rows need script authoring for the long tail, plus the missing clear-on flags
3. **AoI entity-introduction drop** — needs an in-game look at the #747 hold, not more code
4. **Mission rewards** — a reward formula for XP, and cash and item dispatch (#310)
5. **Crafting UAT** — the crafting campaign is merged; the owner's CR-14 run moves its nine NT rows
6. **Multi-zone end-to-end** — Harset's first playtest; content campaigns for the next zones
7. **Two-client verification** — trading, player-to-player introduction, chat, mail, duels, squads, Teams and Commands between players

Quality-of-life items (black market merge, minigame lab UAT and the social layer, group loot and member info) follow the above and can be picked up independently. Contact lists and GM tooling have shipped; mail, chat and 1v1 duels (the social-systems campaign), pets, squads, Teams and Commands (the organizations campaign), the personal and organization vaults with the treasury (the Bank and Vault campaign), crafting, and finite special ammo (the ammo campaign) are restored server-side and waiting for the owner's in-game UAT.

## Roadmap

### Near-term — close critical-path gaps

- Client-test the NT rows, starting with the NPC AI post-UAT changes, gate travel with two observers, and vendors
- Run the [DA-06 live-client checks](analysis/debug-area/README.md#da-06-live-client-checks) in the lab, then the Debug Area UAT ([unified UAT § Debug Area](guides/unified-uat.md#debug-area)): world 1300 now has a station for nearly every restored system
- The owner's bank UAT on the colo ([checklist](analysis/bank-vault/handoffs/session-resume.md#uat-checklist)): steps 1-14 for the personal bank after release 1, steps 15-25 for the organization vaults, the treasury and the Team expansion after release 2; then serving the Expand dialog, for both vaults, once #943's crashing field is known
- The owner's organizations UAT on the colo after the release ([guide](guides/organizations-uat.md)), then the follow-ups in the [ledger](analysis/organizations/README.md#known-gaps-and-follow-ups)
- The owner's crafting UAT on the colo after the release ([CR-14 checklist](analysis/crafting/handoffs/session-resume.md#cr-14-owner-uat-checklist)), then the carried gaps: re-check the station or tool gate when a job completes, and the vendor's stack size
- Effect-script coverage for the most-played encounters
- Observe the AoI first-login hold in game
- Mission reward formula and cash/item dispatch
- Harset's first playtest

### Medium-term — restore retired subsystems

- Merge `feat/571-black-market-phase1`
- Spawn population control (SpawnRegion / SpawnSet, #62)

### Long-term — finish-out

- Group loot by mode, member info updates and the minigame lab UAT (in any order)
- Social-systems follow-ups after UAT: a GM release for quarantined mail, the owner questions in the [session resume](analysis/social-systems/handoffs/session-resume.md#owner-questions), and vault and organization mail aliases
- Pets follow-ups after UAT: a Lo'taur that heals (an ally-target pet AI branch), effects for the no-op kit abilities, and turrets once a model is chosen
- Server infrastructure: rate limiting, damage sanity checking, promoting speed validation from warn-only to enforcing, reconnection grace
- Ban, and saved mutes, on top of the shipped GM command surface
- Mercury v2 verification against a patched client
- Three.js space viewer (Phase 2 of the admin UI)

## Related Documents

- [Gap Analysis](gap-analysis.md) — per-feature status tracking (source of truth); the feature tables are in [gap-analysis/](gap-analysis/)
- [Token profiling](guides/token-profiling.md) — measuring what AI-assisted work costs
- [Gameplay Dashboard](gameplay/README.md) — per-system gameplay breakdowns
- [Content Engine](content/content-engine.md) — the data-driven runtime
- [NPC AI](gameplay/npc-ai.md) — AI state machine and threat system
- [Spawn System](gameplay/spawn-system.md) — spawn region/set architecture
- [Loot System](gameplay/loot-system.md) — loot generation algorithm
- [Progression](gameplay/progression-system.md) — XP, leveling, training points
- [Character Creation](gameplay/character-creation.md) — character creation flow
- [Server Infrastructure Proposals](architecture/server-infrastructure-proposals.md) — the five unbuilt server-only systems (session resume, rate limiting, world-state persistence, scheduler, economy instrumentation)
- [../README.md](../README.md) — high-level project status
