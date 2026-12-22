---
title: Unified In-Game UAT Guide
type: how-to
audience: in-game testers (the owner and playtesters) working through the restored systems on the colo; no programming needed
last_updated: 2026-10-26
companion_docs:
  - organizations-uat.md
  - ../content/debug-hub.md
  - ../content/debug-area.md
  - ../commands.md
  - ../analysis/zone-restoration-operator-guide.md
  - ../analysis/castle-cellblock-rebuild/uat-guide.md
  - ../operations/npc-ai-telemetry-runbook.md
  - ../operations/colo-deploy.md
  - ../architecture/observability.md
---

# Unified In-Game UAT Guide

> Type: how-to. Audience: an in-game tester who is not a programmer.
> Updated: 2026-10-21. Companions: [debug hub](../content/debug-hub.md), [commands](../commands.md), [organizations UAT](organizations-uat.md), [Cellblock UAT guide](../analysis/castle-cellblock-rebuild/uat-guide.md), [zone operator guide](../analysis/zone-restoration-operator-guide.md), [telemetry runbook](../operations/npc-ai-telemetry-runbook.md).

## Purpose and how to use it

This guide gathers every restored system's in-game acceptance test (UAT) into one place, so you can work through all of them from one document. It was compiled on **2026-09-27** from each campaign's own checklist.

**Each campaign's ledger stays canonical.** When a campaign changes a step, it changes its own checklist first, and this guide follows. If a step here disagrees with the ledger, the ledger wins; report the mismatch.

| System | Canonical checklist |
|---|---|
| [Pets](#pets) | [pets session resume, UAT checklist](../analysis/pets/handoffs/session-resume.md#uat-checklist-owner-colo-after-the-pt-13-release) |
| [Organizations](#organizations) | [organizations-uat.md](organizations-uat.md) |
| [Crafting](#crafting) | [crafting session resume, CR-14 checklist](../analysis/crafting/handoffs/session-resume.md#cr-14-owner-uat-checklist) |
| [Bank and vault](#bank-and-vault) | [bank session resume, UAT checklist](../analysis/bank-vault/handoffs/session-resume.md#uat-checklist) |
| [Mail, chat and duels](#mail-chat-and-duels) | [SS-UAT in work-packets.md](../analysis/social-systems/work-packets.md#ss-uat-owner-uat-colo-after-the-release) |
| [Black market](#black-market) | [black-market uat.md](../analysis/black-market/uat.md) |
| [NPC AI](#npc-ai) | [NPC AI session resume, owner checklist](../analysis/npc-ai-restoration/handoffs/session-resume.md#owner-uat-checklist-colo-after-the-next-release) |
| [Ability trees](#ability-trees) | [AT-06 in work-packets.md](../analysis/ability-trees/work-packets.md#at-06-owner-uat-colo-after-the-release) |
| [Ability mechanics](#ability-mechanics) | [ability-mechanics README, UAT milestones](../analysis/ability-mechanics/README.md#uat-milestones) |
| [Dialog UI](#dialog-ui) | [DU-UAT in work-packets.md](../analysis/dialog-ui-redesign/work-packets.md#du-uat) |
| [Castle Cellblock tutorial](#castle-cellblock-tutorial) | [Cellblock UAT guide](../analysis/castle-cellblock-rebuild/uat-guide.md) |
| [Castle (world 8)](#castle-world-8) | [zone operator guide, runbook B](../analysis/zone-restoration-operator-guide.md#b-castle-world-8-ring-platform-build-current-main-all-of-ca00-ca10-merged) |
| [Castle population](#castle-population) | [castle-population ledger, UAT checklist](../analysis/castle-population/README.md#uat-checklist) |
| [Castle continuation](#castle-continuation) | [end-UAT checklist](../analysis/castle-continuation/uat/end-uat.md) |
| [Harset](#harset) | [zone operator guide, runbook C](../analysis/zone-restoration-operator-guide.md#c-harset-worlds-57-68-69-70) |
| [Historical cellblocks](#historical-cellblocks) | [historical-cellblocks README](../analysis/historical-cellblocks/README.md#what-the-uat-must-settle) |
| [Ring transport](#ring-transport) | [ring-transport README, Phase 1](../analysis/ring-transport-cellblock-castle/README.md#phase-1-status) |
| [GM console command parity](#gm-console-command-parity) | [legacy command parity README](../analysis/legacy-command-parity/README.md#validation-and-uat-gates) |
| [Consumables](#consumables) | This section (not a campaign; the design is [consumables.md](../gameplay/consumables.md)) |
| [Deployables](#deployables) | [deployables ledger, UAT](../analysis/deployables/README.md#uat-owner-colo-after-the-release) |
| [Cooked-data resync](#cooked-data-resync) | This section (not a campaign; the design is [mission-pak-overrides.md](../architecture/mission-pak-overrides.md#why-every-mismatch-is-a-full-resync), #840) |
| [Shutdown save](#shutdown-save) | This section (telemetry-gaps packet TG-DB-02) |
| [Special ammo](#special-ammo) | [ammo session resume, UAT checklist](../analysis/ammo/handoffs/session-resume.md#uat-checklist) |
| [Debug Area](#debug-area) | [Debug Area ledger](../analysis/debug-area/README.md#packets) (live-client checks: [DA-06](../analysis/debug-area/README.md#da-06-live-client-checks)) |
| [NPC combat reference](#npc-combat-reference) | [NPC combat reference ledger](../analysis/npc-combat-reference/README.md) and its [Z12 UAT checklist](../analysis/npc-combat-reference/uat-checklist.md) |
| [NPC combat V1.1, V1.2 and V2 (Z14 creatures)](#npc-combat-v11-v12-and-v2) | [V1.1](../analysis/npc-combat-v1-1/README.md), [V1.2](../analysis/npc-combat-v1-2/README.md) and [V2](../analysis/npc-combat-v2/README.md) ledgers, with their UAT checklists |
| [Minigames](#minigames) | [minigames ledger](../analysis/minigames/README.md), [REPL UAT](../analysis/minigames/uat-repl.md) and [lab recipes](../analysis/minigames/uat-lab.md) |
| [Dakara_E1](#dakara_e1) | [Dakara_E1 ledger, M1 to M5 checklists](../analysis/dakara-e1-rebuild/README.md#validation-and-uat-gates) |
| [Beta_Site_Evo_1](#beta_site_evo_1) | [Beta E1 ledger](../analysis/union-beta-e1-continuation/README.md) |
| [Union Omega](#union-omega) | [UO-U1 packet](../analysis/union-zone-planning/omega-packets/UO-U1.md) and this section |
| [Mission data lock](#mission-data-lock) | This section (telemetry-gaps packet TG-DB-12) |
| [Lab harness](#lab-harness) | [lab-harness close-out](../analysis/lab-harness/closeout.md#what-was-not-tested-live) |
| [Lab-autopilot (AX-64)](#lab-autopilot-ax-64-cases-still-owed) | [uat-ax64.md](../analysis/lab-autopilot/uat-ax64.md) |
| [Event factory](#event-factory-live-run-owed) | [factory-replacement ledger](../analysis/factory-replacement/README.md) and [pr-body.md](../analysis/factory-replacement/pr-body.md#owner-only-actions) |
| [Telemetry gaps](#telemetry-gaps) | [telemetry-gaps ledger](../analysis/telemetry-gaps/README.md#packet-status) and its [close-out handoff](../analysis/telemetry-gaps/handoffs/2026-10-11-closeout.md) |
| [Launcher UAT fixes](#launcher-uat-fixes) | [launcher-uat-fixes ledger](../analysis/launcher-uat-fixes/README.md#close-out-2026-10-22) and the [laptop UAT worknote](../analysis/launcher-telemetry/worknotes/laptop-uat-2026-10-22.md) |
| [Launcher on Windows on Arm](#launcher-on-windows-on-arm) | [launcher-win-arm64 ledger](../analysis/launcher-win-arm64/README.md#owner-uat-no-lab-use) |
| [Launcher Play on Linux (Proton)](#launcher-play-on-linux-proton) | [launcher-linux-play-proton ledger](../analysis/launcher-linux-play-proton/README.md#uat-pp-u-doc-update-map-row-57) |
| [Launcher telemetry on Linux (LTL-U)](#launcher-telemetry-on-linux-ltl-u) | [launcher-telemetry-linux ledger](../analysis/launcher-telemetry-linux/README.md#packets) |
| [Launcher cooked-data presync](#launcher-cooked-data-presync) | [launcher-cache-presync ledger](../analysis/launcher-cache-presync/README.md#owner-uat) |

**How to work a section.** Read its prerequisites, then do each numbered step in order. Every step keeps the campaign's own step id (`U1`, `T25`, `B7`, ...), so you can report a result against it. The `Notes / known issues` column tells you when a failure is already known and should not be filed again.

**Automated runs.** Many rows can also be run by an agent through the live research lab: see [automated-uat.md](automated-uat.md). Its specs keep these step ids, and its results use the template below. Every lab run ends with an extra row, `_session_end`: it logs out and disconnects the way a player does and checks the server's `session.end disconnect_reason=logoff_character_select` and `Client entities cleaned up disconnect_reason=logoff` lines, so a run that leaves the session open fails there. Lab commands in this guide are written with `--flag` forms; the PowerShell spellings (`-Rows`, `-PlanOnly`) still work.

**Status legend.** Each section, and some steps, carry one of these:

| Status | Meaning |
|---|---|
| **Ready** | All the code is merged. Every step should pass; a failure is a new finding. |
| **Partly works** | Most steps should pass. Steps marked in the notes are expected to fail or cannot be reached yet. |
| **Known broken** | Expected to fail today, with an issue or PR tracking it. Note what you see, but do not file it again. |
| **Needs client patch** | Needs files installed in your game client that do not ship to testers. Owner-only unless you have been given the patch. |
| **Not ready for UAT** | Not released to testers yet. The section lists what is coming so you can plan; do not run it. |

A section only works on the colo once its code is in the build the colo runs. Every row in SigNoz carries `service.version`, the git SHA of that build. If a whole section fails at step 1, check with the owner that its release has deployed.

## Current known issues

Read these before you start. None of them needs a new report.

| # | Issue | What to do | Evidence |
|---|---|---|---|
| K1 | **Map-load crash investigation (open, 2026-09-27).** Some testers' clients crash or hang while loading `Castle_CellBlock`: the load stops after the map starts and the game never finishes entering the world. | Close the game. Delete `Cache.en-US\CookedDataDialogs.pak` under `Documents\My Games\Firesky\SGWGame\`. Start the game and retry; the client rebuilds the file at the next login. Do this before you log in if your client ever received the old debug-hub dialogs, even if it has not crashed yet: the server cannot remove them from your cache. If it still crashes, type nothing, note the time, and tell the owner. | [cooked-dialog-override-crash.md](../reverse-engineering/findings/cooked-dialog-override-crash.md), PR #943 |
| K2 | **The debug-hub dialogs are served again (2026-10-22, D-LN3).** The Dialog NPC (**Airman Lance**) and the Gate Mail Clerk (**Sgt. Harriman**) send dialogs 60100, 60101 and 60104 again. The cause of the 2026-09-27 map-load crash (K1) is still unknown. | Talk to Airman Lance and the Gate Mail Clerk, page through each dialog and press its button; then enter Castle_CellBlock twice. If the client dies after the map loads, note the time (SigNoz: `onClientMapLoad` with no `mapLoaded`) and delete `Cache.en-US\CookedDataDialogs.pak` before the next try. | [debug-hub.md](../content/debug-hub.md#dialog-npc-template-302-airman-lance), PR #943 |
| K3 | **The Banker's "Expand vault" offer is served again (D-LN3, 2026-10-22)** (dialog 60110). Every Banker visit to a personal vault under 100 slots shows the Expand vault dialog and the price line. | Try it at a Banker with a vault under 100 slots. GMs can still use `.bankexpand` (bank steps 11-12), and `.orgvaultexpand` for a Team vault (bank steps 24-25). | [bank session resume](../analysis/bank-vault/handoffs/session-resume.md#lifting-the-943-quarantine) |
| K4 | **The colo database is wiped on every deploy.** Characters, missions and inventory reset each time a new build rolls out, and on any container restart. | Expect to re-create characters after a deploy. Record your character name with every result. | [colo-deploy.md](../operations/colo-deploy.md#the-database-resets-on-every-start) |
| K5 | **An NPC or corpse can stay invisible until you relog** (Cellblock NID guard corpse, possibly Marsh after the ring hop). | Type `.bug invisible <what>` next to where it should be, then relog and say whether it appeared. | Issues #582, #838; [Cellblock guide, Known risks](../analysis/castle-cellblock-rebuild/uat-guide.md#known-risks) |
| K6 | **Empty Cellblock during the first-login intro movie.** On a brand-new character the room fills only when the movie ends (about 16 s) or when you press Esc. This is intended, not a bug. | Nothing. | [first-login cinematic hold](../architecture/first-login-cinematic-aoi-hold.md) |
| K7 | **Several tutorial effects are inert.** Stasis Sickness and its cure send nothing to the client, so no icon appears. The Prison Boot is no longer one of them: the server holds a new character at the spawn point until they win Livewire on the Prison Boot Control (T25). | For Stasis Sickness, record what you see. For the Prison Boot, being able to walk away is a failure. | [Cellblock guide, Known limitations](../analysis/castle-cellblock-rebuild/uat-guide.md#known-limitations--not-validated) |
| K8 | **An objective checkbox may not tick** when a step completes it implicitly (Cellblock step 2144's second objective, mission 688's objective 2734). The step still advances. | Record it; not a new bug. | Issue #656 |
| K9 | **System messages do not render** (for example message 5040 on entering Cellblock Region2). | Nothing. | Issue #268 |
| K10 | **Col. Marsh's third bark is fixed but not yet re-tested.** "Flank their position while I draw their fire!" at Hallway05 did not fire in the 2026-09-26 playtest; #826 fixed it. | Re-test it (T32). On a build with #826, a missing line is a new failure: report it. | PR #826 (merged) |
| K11 | **Marsh is left behind if you relog** after the ring hop and before mission 686 completes. | Record it; documented gap. | [Cellblock guide T28](../analysis/castle-cellblock-rebuild/uat-guide.md#t28--marsh-rides-the-rings-and-follows-you-topside-gc1b-1-gc1b-2) |
| K12 | **The Lo'taur pet never attacks or heals**, and several pet-bar abilities (1652, 1654, 1653, 3326-3329) do nothing except say "Your pet can't use that ability yet." | Record it; known gap. | [pets README, Campaign outcome](../analysis/pets/README.md#campaign-outcome) |
| K13 | **Stale action-bar buttons after an ability respec.** The server keeps no hotbar, so a refunded ability's button stays; pressing it shows an error. | Expected. | [ability-trees session resume](../analysis/ability-trees/handoffs/session-resume.md#open-owner-decisions) |
| K14 | **Two client-only mail and duel cosmetics.** The unit-frame PvP indicator does not refresh live during a duel, and after a refused mail send the Send button stays grey until you press New or Reply, which clears the typed text. Both need a client patch. | Expected. | [social session resume, Q-k](../analysis/social-systems/handoffs/session-resume.md#owner-questions) |
| K15 | **Mixing servers can empty your world list** when the other server is older than #840. A client that logged in to a server with the historical cellblocks, then to an older one without them, can lose its whole cached world table. A current server resyncs it on the next login. | Log in to a current server once; if the table is still wrong, ask the owner for the repair. | [historical-cellblocks README](../analysis/historical-cellblocks/README.md#mixing-servers-during-the-uat), issue #840 |
| K16 | **The black market window is not released to testers.** Its client patch does not ship yet. | Run only the steps marked `server` in that section (the auctioneer's chat line and the GM `.bm_*` tools). | [Black market](#black-market) |
| K17 | **All three Bankers are named "Storage Officer"**, and after a Team vault expansion, a Team vault window already open on another member keeps its old size until that member reopens it. | Tell the Bankers apart by their clothes ([Bank and vault](#bank-and-vault)). Reopen the window. | [bank session resume, Known gaps](../analysis/bank-vault/handoffs/session-resume.md#known-gaps-carried-forward) |
| K18 | **Crafting gaps known at release.** Using a Blueprint item or a Racial Paradigm Guide prints no line (the item goes and the window changes). Buying several non-stacking components in one purchase shows one stack. A queued crafting job still finishes if you walk away from the station or give the tool away. `/showracialparadigmlevels` and the client's own `/respeccraft` do nothing useful. | Record them; not new bugs. Use `.respeccraft`. | [crafting session resume, known gaps](../analysis/crafting/handoffs/session-resume.md#known-gaps-carried-forward) |
| K19 | **The Social button on the Access bar does nothing** on a client without the client-patches overlay: the shipped client left its handler empty. | Press **O** to open the Social window (contact lists). With the overlay installed, the button opens it too. | [client-patches overlay README](../../crates/client-patches/overlay/README.md#what-changed-in-accesslua) |
| K20 | **Castle friendlies fight, but only the standoff (NPC-vs-NPC, #1009).** The courtyard marines and the three Jaffa at the foot of the Alpha ramp now fight nearby guards (CP13, CP19). Every other Castle friendly still never fights and stands out of the guards' range. A kill a friendly lands pays nobody: no loot cursor, no XP, no kill credit, even if you did most of the damage (credit is the last shot's; open question for the owner). Whether the client draws an NPC's hit on another NPC has not been seen yet. | Report a friendly other than the standoff standing idle inside a fight, and whether NPC-on-NPC hits show hit effects and health-bar drops. | [castle-population ledger, D-CP11](../analysis/castle-population/README.md#decisions) |
| K21 | **Stealth, Energy and Disguise boosts and the antidotes have no effect yet.** Using one shows "This item has no effect yet." and keeps the item: nothing on the server reads those stats or models those conditions. | Record it; not a new bug. | [consumables.md](../gameplay/consumables.md#items-that-do-nothing-yet) |
| K22 | **Loot windows on live objects are new (2026-09-28).** The debug-hub crate, the Cellblock weapon crate and the Castle chest now open the corpse loot window without being killed. Nothing in the client's `Loot.lua` checks for a dead target, but nobody has seen it work in the client yet. | If right-clicking one opens nothing, note it (with `.bug crate`) and tell the owner: that is the client refusing a live loot source, not a server fault. | [loot-system.md](../gameplay/loot-system.md#live-containers) |
| K23 | **Special ammo limits known at release (2026-09-28).** Penetration does nothing yet, so Armor Piercing is just a 10 % damage cut and Hollow Point a 25 % raise. EMP rounds and darts drain but interrupt nothing. Support darts reach other players and yourself, never a friendly NPC or a pet. A heal shows as the bar moving, with no floating number. Nanites darts fire as plain darts. A loot or `/gmgiveitem` grant above 500 rounds can make one stack over the cap (#1045; `.giveammo` never does). | Record them; not new bugs. If a client crashes after a burn, poison, disease, tranquilizer or radioactive hit, that is new: note the time and the ammo type (AMMO-02). | [ammo ledger, Known issues and follow-ups](../analysis/ammo/README.md#known-issues-and-follow-ups) |
| K24 | **The nine seeded characters are brand-new Praxis Commandos after every deploy (2026-10-04).** Test Soldier, cady, jorsh, cake, lomiada1, nonwo1984, ishido972 and the contact-list pair Friendly and Annoying all start in the Castle_CellBlock stasis room with the intro movie (K6), level 1, the starter kit (SK1) and **no known stargates**; they were SGU Soldiers in SGC_W1 with 14 gates before. Friendly and Annoying now go through the first-login flow too, including K5. | For SGC or gate-dialling checks, travel with `.gotolocation SGC_W1` (or `/gmgotolocation SGC_W1 0 0 0`), and dial with `/gmdhd <address>`. For contact-list QA with Friendly and Annoying, expect the intro movie on their first login after each deploy. | [character-creation.md § Seeded playtest characters](../gameplay/character-creation.md#seeded-playtest-characters) |
| K25 | **The Debug Area arena never stops while anyone is near (2026-10-04).** Its Praxis-vs-NID and Lucia fights run whenever a player is within 150 u. Since DA-F2 moved the arena to the east shelf, that is a tester at the faction yard (about 60 u) or, just, on the Gallery east ring pad; the dummy range, the AI slope and the gallery rows are out of range. Every round writes NPC aggro and `loot.drop reason=npc_only_kill` rows. | Nothing in game. In SigNoz, filter on your station's `DebugArea_*` tag, or exclude `DebugArea_Arena_`. | [debug-area.md, NPC-vs-NPC arena](../content/debug-area.md#npc-vs-npc-arena) |
| K26 | **Debug Area gallery cosmetics.** 62 of the gallery's 99 hostile NPCs have a blank nameplate (their template has no shipped name), and 69 have no ability set, so they idle and play no attack (V2 seeded ability sets 381-386 and 390 for the Z14 creature roster in PR 2, TEST ONLY / NOT TESTED LIVE, so that count applies to the gallery, not to the Z14 stations; no gallery NPC fires the 592 placeholder, retired by NR-15; Hyena Jaffa, template 92, carries only a melee weapon and idles too, D-NC13). | Find a nameless one by its tag `DebugArea_Gallery_<template id>` ([spawn tables](../content/debug-area.md#enemy-gallery)). Not a new bug. | [debug-area.md, Live-client risks](../content/debug-area.md#live-client-risks) |
| K27 | **The Debug Area arena pit floor is a water plane.** The map's pit "floor" is a water collision surface; the navmesh lies on it, but a player sinks to the lakebed. DA-F2 moved the arena squads to the east shelf and DA-F1 moved the arena ring pad there too; nothing seeded stands on the water any more. | Report it only if an arena NPC or the Arena shelf rig is drawn swimming, sunk or floating, or if you step off the pit's west ledge into the water. | [debug-area.md, Live-client risks](../content/debug-area.md#live-client-risks) |
| K28 | **DHDs on the Ihpet Crater map render solid black.** The Debug Area DHD beside the gate and world 73's DHD draw as untextured black silhouettes (DA-06, 2026-10-05). Clicking them works. | Use them as normal; report it only if a click stops opening the dialling window. | [Debug Area ledger, open follow-ups](../analysis/debug-area/README.md#open-follow-ups) |
| K29 | **How the stock DHD window dials (lab-verified 2026-10-05).** The first left-click after the window opens is ignored. Selecting a row in the address book *is* the dial: the glyphs fill and the client dials about 2 s later on its own; the centre orb only re-dials. The window reopens in its last state (the glyph ring, not the address book). The Reset button sends nothing. Don't right-click the DHD again while its window is open: that reloads the window, and it is the suspected (unproven) cause of the one session where a selection sent no dial at all. | Click the row twice and wait about 2 s; close the window with X before right-clicking the DHD again. If nothing dials, relog | [gate-travel.md, Debug Area dial-out](../gameplay/gate-travel.md#debug-area-dial-out) |
| K30 | **`/gmsethealth` cannot target yourself (lab-confirmed 2026-10-12).** The client sends target `-1` whether or not you have selected yourself, and the server accepts only `0` or your own id, so the answer is always `gmSetHealth: target not found`. | For I1 and I4, lower your health by taking fire from a hostile NPC instead. | [Haiku lab UAT round 1, P1](../analysis/haiku-lab-uat/README.md#product-findings) |
| K31 | **An open trainer window goes stale after a level-up (lab-confirmed 2026-10-12).** Nodes that the new training points unlock stay greyed while the Ability window stays open. | Close the window and reopen it at the trainer. | [Haiku lab UAT round 1, P2](../analysis/haiku-lab-uat/README.md#product-findings) |
| K32 | **Out of range of a trainer, the buy button is disabled, and a purchase sent anyway shows nothing (lab-confirmed 2026-10-12).** The open Ability window keeps its buttons greyed once you walk away. A purchase that bypasses the button (only a modified client can send one) is refused by the server with nothing spent, but no message appears. | At ability-tree step 6, record the disabled button; not a new bug. | [Haiku lab UAT round 1, P3](../analysis/haiku-lab-uat/README.md#product-findings) |
| K33 | **The server keeps your vault open after its window closes (lab-confirmed 2026-10-12).** Walking or teleporting away hides the vault window, but the server still counts the vault as open, so `.bankexpand` then charges you and grows the vault without a `.bank` first. | For the "no vault open" half of bank step 11, relog first; the logout closes the server's vault. | [Haiku lab UAT round 1, P4](../analysis/haiku-lab-uat/README.md#product-findings) |
| K34 | **The pet bar does not open after a summon (lab-confirmed 2026-10-13).** The pet exists and follows, but the pet panel and its stance buttons stay hidden, so every bar click is untested. | Use `.pet stance` and `.pet info` for stance rows; record the missing bar. | Issue #1674, [hub pass UAT](../analysis/hub-pass-uat/README.md) |
| K35 | **A summoned Straegis pet loses every 1v1 to a level-1 Rat (lab-confirmed 2026-10-13).** It wastes casts on an inert Disengage and never kills, so U8's kill XP and credit cannot be earned. | Record it; test kill credit with a Jaffa or Prime pet. | Issue #1681 |
| K36 | **Pet-bar stance buttons 1-3 give Defensive, Aggressive, Aggressive (2026-10-13, from the stance code and one wire read; the bar itself never opens, K34).** Passive is unreachable from the small bar. | Use `.pet stance 0` for Passive. | Issue #1682 |
| K37 | **`/emote` shows twice to the speaker (lab-confirmed 2026-10-13).** The client echoes the line and the server echoes it again. `/say` and `/yell` show once. | Record it; not a new bug. | Issue #1678 |
| K38 | **`/gmgiveitem` of a mission-only item now lands in the Mission bag (#1675, 2026-10-21).** Before, it landed in the Main bag. A mission-only row an earlier grant left in the Main bag stays there; there is no data migration. The server refuses to mail it (as `item_not_in_main_bag`), trade it or move it back into Main. | For mail row 3a, expect the item in the Mission bag. To clear an old Main-bag leftover, drag it to the Mission bag. A vendor purchase of a mission-only item still lands in Main (#1964) | Issue #1675, [trade system](../gameplay/trade-system.md) |
| K39 | **Linux/Proton first Play (2026-10-26).** The first Play logs a benign `display_settings_not_applied` WARN (F-U5); it runs at 1024x768 (FU-10); fullscreen does not draw under Proton (FU-11). | Linux/Proton testers: note the window size and whether fullscreen draws, then carry on. Not a new bug. | [Launcher Play on Linux (Proton)](#launcher-play-on-linux-proton) |

## Common setup

### Asking before lab use

Wherever this guide asks for the owner's OK or approval before lab use (a lab row, a calibration or a recording), that applies to any machine except a [dedicated lab runner](lab-contributor-setup.md#dedicated-lab-runners). On a dedicated runner an agent goes ahead. It still takes the lab lease, waits until the lab is free and follows the other conditions of the row (an idle machine, a deploy, a second account). Nothing else is lifted: a row marked Owner only stays the owner's, and laptop use, installing a prerequisite, a release and colo-wide commands still need the owner's word.

### The colo and your account

- You test on the colo server, which rebuilds its database from the repository seed on every deploy (K4). New characters wake up in the **stasis room** of `Castle_CellBlock` (world 12).
- You need a **GM account** (access level 2 or higher) for most sections. Ask the owner for one. A few steps need a second account (two clients, or a second player); each section says so.
- Several sections need a second character logged in at the same time. A second game window on a second account works.

### The GM consoles

You have two consoles, both typed into the chat box:

- **`/gm...` commands** are the game's own GM commands (for example `/gmgotolocation`, `/gmgivexp`, `/gmgiveitem`, `/gmmissionassign`). They take numbers, not names. The full list, with what works, is [commands.md](../commands.md#game-master-commands).
- **`.` commands** are Cimmeria's dev console. The server catches any line that starts with a registered `.`-command and answers you in chat; nobody else sees it. A non-GM who types one gets "is a GM command" back. Type `.help` for the live list, or `.help <word>` for one command. Full reference: [commands.md, Dev console](../commands.md#dev-console--commands).

The `.`-commands the campaigns rely on:

| Command | What it does | Used by |
|---|---|---|
| `.bug <note>` | Bookmarks this moment in SigNoz: you, your target and every entity within 60 units, with your note | Every section |
| `.giveability <abilityId>` | Gives the selected player (or you) an ability and saves it to the character | Pets, ability trees |
| `.pet summon <id>` / `dismiss` / `stance <0-2>` / `info` / `list` | Pet tools; nothing is saved | Pets |
| `.org_create`, `.org_join`, `.org_rank`, `.org_set_perms`, `.org_info`, `.org_list`, `.org_disband` | Team and Command tools | Organizations |
| `.squad_invite`, `.squad_join`, `.squad_info` | Squad tools | Organizations |
| `.bank`, `.bankdump [name]`, `.bankexpand` | Open your vault anywhere, list a vault, buy one +10 expansion | Bank |
| `.orgvaultexpand [team\|command] [from_slots]` | Quote, then buy, one +10 step of your Team's vault from its treasury; leader only | Bank |
| `.mail`, `.mailbox`, `.mail_expire <mailId>` | Send test mail, inspect a mailbox, expire a mail now | Mail |
| `.mute <name> <minutes>`, `.unmute <name>`, `.announce <text>` | Chat moderation and broadcast | Chat |
| `.duel_status [name]`, `.duel_end <name>` | Inspect or end a duel | Duels |
| `.aggro on` / `off` | Stop or restore idle NPCs noticing you (default on) | NPC AI |
| `.allcraft`, `.craftkit <blueprint> [count]`, `.learnblueprint <id>` | Crafting grants to the **selected** player (select yourself first) | Crafting |
| `.respeccraft` | Open a free crafting respec; any player may use it | Crafting |
| `.giveammo <type> <rounds>` (alias `.gmgiveammo`) | Give special ammo rounds to the selected player (or you), in stacks of at most 500; the type is a name (`hp`, `ap`, `hollowpoint`, `bullet_emp`, `stim`) or its number | Special ammo |
| `.infiniteammo [on\|off]` (alias `.gmsetinfiniteammo`) | Special-ammo reloads take nothing from the bags; the clip still empties | Special ammo |
| `.gotolocation <world> [<x> <y> <z>]`, `.gotospace <spaceId> [<x> <y> <z>]`, `.gotoxyz`, `.goto <name>`, `.summon <name>` | Travel. With no coordinates, `.gotolocation` and `.gotospace` land on the world's entry point and the reply names it (#993) | Many |

### The stasis-room debug hub

The stasis room holds a row of NPCs, each for testing one system, a few seconds' walk from where a new character appears. Every player sees them. Placement has not been checked in a client: if one stands in a wall or floats, that is a finding. Full reference: [debug-hub.md](../content/debug-hub.md).

| Name shown | What it is for | Status |
|---|---|---|
| Basic Equipment Quartermaster | Vendor: buy, sell, buyback, repair, recharge | Ready |
| Archetype Skills Trainer | Ability trainer with every tree node; respec | Ready |
| Airman Lance | Dialog round trip (paging, a button, a button-less close) | Served since 2026-10-22 (K2) |
| Terminal | Livewire minigame round trip; win prints "Livewire round trip complete" | Ready |
| Crate | Right-click opens a loot window (no kill): slappacks, a Processor, a Cell and naquadah, sometimes crafting knowledge items, and since the ammo campaign a 500-round stack of every special ammo type (5 bullet, 10 dart) with an SI 3 9mm Pistol, an MPX 77 SMG and a CO2 Pistol Dartgun that take them (about 18 bag slots). Loot All puts them in your bags and the crate stays standing. Re-rolled every time you open it | Ready, but the loot window on a live object is not client-confirmed yet (K22) |
| Goa'uld Advanced Skills | Pet trainer (Goa'uld pet summons) | Ready |
| Organization Registrar (SGC uniform) | Found a Team | Ready |
| Organization Registrar (armour) | Found a Command | Ready |
| Storage Officer | Banker: opens your personal vault | Ready |
| Storage Officer (Cellblock guard uniform) | Team Banker: opens your Team's vault; needs a Team | Ready (bank steps 15-25) |
| Storage Officer (plain crew clothes) | Command Banker: opens your Command's vault; needs a Command | Ready (bank steps 15, 21) |
| Sgt. Harriman | Gate Mail Clerk: sends you a test mail | Served since 2026-10-22 (K2) |
| Machra | Black Market auctioneer, by the exit doorway: opens the auction house | Needs client patch for the window; the chat line works on any client |
| Common Materials Components | Crafting supplies vendor (1 naquadah each) | Ready |
| BioMedical / Electronics / Power Systems / Materials Crafting Station | Crafting stations; stand within 5 units and open J | Ready |

The crafting group stands along the wall on the opposite side from the main row.

### The Debug Area (world 1300)

GMs also have a test map with a copy of every hub service, plus an ability granter, training dummies, NPCs of every faction and behaviour, an NPC-vs-NPC arena, a cover course and a death yard: `.gotolocation DebugArea`. Its steps are the [Debug Area](#debug-area) section.

### Reporting a failure

1. **At the moment it happens**, type `.bug <what you see>`, for example `.bug pet did not follow me through the door`. Say what you were looking at: the note is the only record of what you saw, and the bookmark captures the server's side.
2. Keep playing only if the section allows it; otherwise stop at that step.
3. Record the result with the [template below](#recording-results): step id, pass or fail, the time, your character, and the `.bug` note.

A good report says: the step id, what you did, what you saw, what you expected, the time (with time zone), your character name and archetype, and whether a relog changed it.

### Checking SigNoz

SigNoz holds the server's logs; every `.bug` lands there. Access is through the Cloudflare Access login ([signoz-remote-access.md](../operations/signoz-remote-access.md)). You do not need it to test; the coordinator reads it afterwards. If you want to look:

1. Open **Logs Explorer**, set the time range to cover your session, and filter `service.name = 'cimmeria-server'`.
2. Find your bookmark with `scope_name = 'playtest.bookmark'`, or the **Playtest: bookmarks (.bug notes)** saved view. Copy its `bookmark_id`.
3. `scope_name = 'playtest.bookmark.entity' AND bookmark_id = <id>` lists every entity near you at that moment.
4. Each section below gives its own queries. Add `AND player_id = <your character id>` to narrow them to you.
5. **Colo rows may still say `cimmeria.deploy_env = 'dev'`.** If a colo filter returns nothing, filter on `service.version = '<build sha>'` instead.

The full method is the [telemetry runbook](../operations/npc-ai-telemetry-runbook.md#start-from-a-bug-bookmark). Every `.`-command's reply is also logged: `scope_name = 'console.feedback'`.

## Suggested test order

Start from a **fresh character**, so the tutorial and every "first time" check run from the beginning. Groups are arranged so one play session covers several systems.

| Session | Character | Covers | Roughly |
|---|---|---|---|
| 1. Arrival | New Tau'ri (Soldier, Commando, Scientist or Archaeologist) | Character creation, the intro movie (K6), Cellblock M1 (T25, T01-T07, T26), then a detour to the debug hub | 45 min |
| 2. Hub pass | Same character, GM | Ability trees (AT-06 steps 1-7) at the Archetype Skills Trainer, bank steps 1-10 and 13-14 at the Storage Officer, mail steps 1-6 with `.mail`, pets U1-U13 and U17-U20 with `.giveability`, consumables I1-I10, deployables DP-U1 to DP-U6 and DP-U8 with `.giveability 1012` | 75-105 min |
| 3. Tutorial run | Same character | Cellblock M2-M5 (T08-T31), dialog UI rows, NPC AI steps 1-9 in the same rooms | 60 min |
| 4. Jaffa run | New Jaffa (Shol'va) | Cellblock archetype rows (T05/T06, T11/T12, T18/T19 Jaffa), Castle M1 as Jaffa | 60 min |
| 5. Castle | Tau'ri from session 3 | Castle B1-B20, NPC AI steps 10-15 | 60 min |
| 6. Harset | Same, then an ordinary non-GM account | Harset C1, C4, C5, C6 | 45 min |
| 7. Two players | Two accounts (a third for the duel spectator) | Organizations steps 1-12, bank steps 15-25 (org vaults, treasury, Team expansion), chat and duel steps 7-13, pets U11, deployables DP-U7, crafting step 17, NPC AI one-way visibility, Castle B20 | 120 min |
| 8. Goa'uld | New Goa'uld | Pets U2 at the trainer, U14-U16 | 20 min |
| 9. Owner only | Patched client | Historical cellblocks, ring transport Phase 1 | as needed |
| 10. Crafting | New character, GM | Crafting steps 1-16 and 18-21 at the crafting corner; step 17 fits session 7 | 75 min |
| 11. Special ammo | GM, plus a second character for AMMO-02, AMMO-03 and AMMO-18 | AMMO-01 to AMMO-03 first (the risks of the flag being on), then the debug-hub crate (AMMO-19), reloads, picker and damage (AMMO-04 to AMMO-17) in Castle Cellblock, loot in Castle (AMMO-20, AMMO-21), GM commands (AMMO-22, AMMO-23) | 90 min |
| 12. Debug Area | Fresh character, GM | Debug Area DA-U1 to DA-U38 in zone order: the plaza (DA-U3 to DA-U18), dummies, faction yard, AI slope, gallery, arena, cover course, death yard; DA-U39 to DA-U42 on a second new character; the gate and rings (DA-U45, DA-U46); the System Lords' summit (DA-U47); the Visual NPC Lineup (DA-U48); the Z12 combat reference range, NC-U1 to NC-U8 ([NPC combat reference](#npc-combat-reference)) | 125 min |
| 13. Telemetry gaps | Any character, then a second player for G7-G8; the lab for L and C rows | Telemetry gaps TG-UAT-S1 to S7, N1 to N4 and G1 to G10 alongside any other session (note the times), then the lab rows L1-L3 and the client DLL load check C1-C10 (owner) | 30 min, plus 45 min in the lab |
| 14. Lab CLI | Owner only; the lab and a terminal | Lab CLI LX-U1 to LX-U16 ([Lab CLI](#lab-cli-labexe)); LX-U13 to LX-U15 drive a client, so ask first | 30 min |
| 15a. Dakara M1-M2 | New Free Jaffa, then a GM visitor | Dakara DK-U1 to DK-U17, DK-P1 to DK-P9 ([Dakara_E1](#dakara_e1)) | 75 min |
| 15b. Dakara M3-M5 | A Free Jaffa with the 1647 setup; a Tau'ri for DK-U37 | Dakara DK-U18 to DK-U37 in order ([Dakara_E1](#dakara_e1)) | 150 min |
| 16. SGC_W1 | New Human Soldier at the end of the SGC tutorial, then a new Free Jaffa for SG-9 | SGC_W1 SG-1 to SG-10 ([SGC_W1](#sgc_w1-human-union-start)); do it after the Dakara session so the returns from Dakara exist | 120 min |

Relog at every step boundary that a section asks for. Most defects these campaigns found were "correct until you relog".

## First session smoke

What every new player does in their first ten minutes, once per faction. Run it first on any new build: nothing in it depends on NPC movement, combat, abilities or AI, so a failure here means the build is broken for every new player. The lab runs it with no one at the keyboard (`lab_uat_run {sections: ["first-session"]}`, spec [first-session.toml](uat-specs/first-session.toml)); a tester can follow the same rows by hand.

**Status:** Praxis rows (FS-01 to FS-P5) hand-calibrated and passing on the colo, 2026-10-10: five clean runs in a row from a one-line Haiku brief, then concurrent runs on two lab clients. Since 2026-10-11 (lab-spec-vocab, released) the spec names each target by spawn tag in a `pose`, stands with `@stand` and waits on the server's hold-release line instead of fixed sleeps; that version has not had a clean live run yet. The SGU rows (FS-S1 to FS-S6) and FS-99 have not been run live.

**Calibrated rows and healing (lab only).** The interaction rows FS-P3, FS-P4 and FS-S3 to FS-S6 each carry a `pose`. When one fails on a missed hover, `lab uat first-session ... --leases 1 --heal` recalibrates that pose after the batch and prints a spec diff to review (exit 8); it never edits the spec. To recalibrate one row by hand: `lab calibrate first-session <row> --apply`. Both are lab use: ask the owner first. How it works: [automated-uat.md, Calibrate a row](automated-uat.md#calibrate-a-row).

**Still to run: SV-15, the calibrated acceptance run (coordinator, with the owner's OK; paused 2026-10-11).** Paused because the workstation was under full build load and starved the lab client; run it only when the machine is idle and the lab is free. Pending rows:

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| SV-15a | Recalibrate FS-P3 and FS-P4 from scratch with `lab calibrate ... --apply`, committing after each | Each pose proposes a diff, confirmed 3/3 | The FS-P3 call needs `--prepare FS-01,FS-02,FS-P1,FS-P2` |
| SV-15b | Calibrate FS-S3 to FS-S6 the same way | Each pose proposes a diff, confirmed 3/3 | The FS-S3 call needs `--prepare FS-01,FS-02,FS-S1,FS-S2`. A "no entity with tag" means the target is not in the player's space yet: run the rows before it, then calibrate again |
| SV-15c | Run the whole section five times: `lab uat first-session --rows FS-01,...,FS-99 --runs-per-lease 5 --heal` | 5 of 5 runs, every row PASS | An FS-P2 or FS-S2 `movie-over` failure is #1341: record it and restart the count. A heal proposal: review, apply, restart the count |

The exact commands and the resume order are in the [SV-15 worknote](../analysis/lab-spec-vocab/worknotes/SV-15.md#resume-procedure).

**Prerequisites:** a GM account with two free character slots. The rows create, play and delete their own characters. GM commands used: `/gmgotoxyz` (to stand next to each quest object) and `/gmsetgodmode 1`.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| FS-01 | Start the client | It boots to the login screen | |
| FS-02 | Log in; pick the server; Select | Character select shows the list | |
| FS-P1 | Create a Praxis Soldier | Created and listed; stored as Praxis in Castle_CellBlock | |
| FS-P2 | Play it | Castle_CellBlock (world 12) loads; dialog 2982 ("The last thing you remember..."); mission 622 on step 2113 | |
| FS-P3 | Search Corporal Frost's corpse; finish the dialog | Dialog 3995; Frost's Letter (mission 1360 accepted); 622 on step 80623 | |
| FS-P4 | Search the NID Guard's corpse; close the "Equipping a Weapon" tutorial, then finish the dialog | Dialog 3996; an SI 3 9mm Pistol in the backpack; 622 on step 80622 | K5: the Guard corpse may be invisible. The tutorial opens on top of the dialog: close it first (its X) |
| FS-P5 | Equip the looted pistol | The stasis door sequence plays; 622 completes | |
| FS-S1 | Create an SGU Soldier | Created and listed; stored as SGU in SGC_W1 | |
| FS-S2 | Play it | SGC_W1 (world 58) loads; mission 1559 on step 4612 | |
| FS-S3 | Talk to General Hammond; finish the dialog | Dialog 5354; 1559 on step 4613 | |
| FS-S4 | Talk to Teal'c; finish the dialog | Dialog 5355; 1559 on step 4614 | |
| FS-S5 | Use the Elevator Controls; finish the dialog | Dialog 5357; objectives 5353 and 5358 done; you are moved to the armory | |
| FS-S6 | Search the body holding the firearm | 1559 completes; a pistol in the backpack; dialog 5358 | |
| FS-99 | Delete both characters | Both gone | |

**Golden diff (lab only, once the golden exists).** After a server change, run `lab uat first-session --rows FS-01,FS-02,FS-P1,FS-P2,FS-P3,FS-P4,FS-P5 --diff-golden`. Expect `golden: match` on every passing run. A divergence line (exit 5) does not fail a row: it names the first message, transition or window where the run stopped matching the recorded good runs. How to read it: [automated-uat.md, Golden runs](automated-uat.md#golden-runs).

**Still to run: GD-10, record the first-session golden (owner or coordinator agent).** Not before lab-spec-vocab SV-13 (the spec migration) and SV-15 (its recalibration) have merged, or the golden is stale on arrival. Then, with the owner's OK and the lab free for about 25 minutes:

1. Reinstall the lab from the merged `main`: `lab install --from <checkout>` ([Install or update the lab](live-research-lab.md#install-or-update-the-lab)).
2. From the `gd10` worktree: `lab golden record first-session --rows FS-01,FS-02,FS-P1,FS-P2,FS-P3,FS-P4,FS-P5 --runs 5 --server-version <sha>`, where `<sha>` is the server build the lab runs against.
3. Then `lab uat first-session --rows <the same rows> --diff-golden` once: it must report `golden: match`.

The rules for a disagreement (exit 6) or an FS-P2 #1341 failure, and what to commit and record, are in [GD-10](../analysis/lab-golden/work-packets-2.md#gd-10-live-acceptance).

**SigNoz:** search `body CONTAINS 'accepting mission'` and `body CONTAINS 'completing mission'` with the mission id (622, 1559) around the row's time; chain matching is `scope_name = 'content.resolve'`.

## Pets

Summoned companions (Straegis, Jaffa, Prime, Lo'taur) that follow you, fight, obey stance and ability orders from the pet bar, and give you the kill credit.

**Status:** Ready. Every planned packet merged. The 2026-10-13 lab pass ([results](../analysis/hub-pass-uat/README.md)) ran U1, U2b, U3-U10, U12 and U14-U20 on the colo (U2, U11 and U13 not run): summon, warmup, follow, defend, `.pet info`, the buffs, relog and zone change pass on the server; U9 is partial (the pet died a second before the owner). Known broken: K12, K34 (no pet bar), K35 (U8: a Straegis cannot kill a Rat), K36. The pet bar, the leash and the pets' look still need a person ([sign-off sheet](../analysis/hub-pass-uat/signoff.md)).

**Prerequisites:** a GM character. Grant the summons with `.giveability 2826` (Straegis), `1643` (Jaffa), `1644` (Lo'taur), `1645` (Prime); any archetype can then cast them. Buying the pet nodes at the trainer needs a Goa'uld, and 2826 needs level 50 there. U11 needs a second player; U13 needs a non-GM character. Location: anywhere; the trainer is in the debug hub.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| U1 | `.pet summon 350` or `.pet summon 2826` | A Straegis Fighter appears beside you; chat names the pet id (and "via ability 2826" for the ability id). The pet window/bar shows portrait, name, ability row and three stance buttons, Defensive highlighted. | |
| U2 | Right-click **Goa'uld Advanced Skills** in the debug hub (last NPC on the back-wall line, right of the Crate) | It offers 2826, 1643, 1644, 1645, 1652 and 1654. A level-1 Goa'uld with a training point can buy 1643; 2826 stays greyed below level 50. A non-Goa'uld sees an empty trainer. | Run once as Goa'uld (session 8) and once as another archetype |
| U2b | `.giveability 2826` with nothing selected | Chat says it was saved; the ability appears at once. After a relog it is still known. A second `.giveability 2826` says "already knows". | |
| U3 | Cast Summon Straegis | 6 s warmup with the Goa'uld summon effects, then the pet appears. Casting again replaces it (still one pet). Moving during the warmup interrupts it, and no pet appears. | |
| U4 | Walk, run and turn; then walk 50 units away fast (or `.goto` somewhere in the same zone) | The pet follows at 2-5 units, and teleports to you within about 5 s when you get far away. | |
| U5 | Attack a hostile guard, pet in Defensive | The pet engages what you hit and what hits you. Afterwards it comes back to you, not to where it was summoned. | |
| U6 | Press each stance button, in the pet window **and** on the small pet bar; also `.pet stance 0`, `1`, `2` | Passive: ignores fights even when hit. Aggressive: engages hostiles near it. The highlighted button always matches, from all three places. | |
| U7 | Click a pet ability on the pet bar | The pet uses it on your target. Out of range or on cooldown gives visible feedback. | |
| U8 | Let the pet kill a mob | You get the XP, and a KillCount objective for that mob advances. | |
| U9 | Die with the pet out | The pet disappears. After respawn, summon again. | |
| U10 | Log out and back in; change zone (gate or ring) | The pet is gone after each. `.pet list` from a second character in the old zone shows no orphan pet. | Pets are per session by design |
| U11 | A second player looks at your pet | They see a Straegis with your name ("X's Pet" if the client shows it). They cannot command it and get no pet bar. | Two players |
| U12 | `.pet info` (select another player's pet to inspect theirs) | Owner name and id, stance and allowed stances, AI state, abilities `[221, 1156]`, what is toggled off, distance to owner, last teleport ("never" until it has teleported). | |
| U13 | On a non-GM character, type `.pet summon 2826` | One chat line: ".pet is a GM command; you do not have GM rights". Nobody nearby sees the text; no pet appears. | Non-GM account |
| U14 | `.giveability 1643`, `1644`, `1645`, then cast each summon in turn | Each replaces the last pet. Jaffa (Praxis Jaffa armour), Prime (Praxis Jaffa Lieutenant look) and Lo'taur (Goa'uld in servant dress and slave headwrap) each render and animate at your level with three stance buttons. | The Lo'taur look has never been rendered before |
| U15 | Fight with the Lo'taur out, in Defensive and in Aggressive | The Lo'taur follows but never attacks and never heals. The Jaffa and Prime fight with their staffs. | Known broken for the Lo'taur (K12) |
| U16 | With the Prime out, click 1654 Focus Degeneration on the pet bar (or any Lo'taur ability with the Lo'taur out) | The pet does nothing; chat says "Your pet can't use that ability yet." | Refusal is the expected result |
| U17 | `.giveability 2824` (Holy Warrior), press it twice with a pet out | First press: "Holy Warrior is on."; second: "Holy Warrior is off." | |
| U18 | `.giveability 2839` (To The Death), cast it with a pet out | After the 2 s warmup: "Your pet fights to the death: it dies in 60 seconds." After 60 s the pet dies; its corpse goes 10 s later. No XP or kill credit. Casting again meanwhile: "Your pet is already fighting to the death." | |
| U19 | `.giveability 2852` (Heed Our Calling), then cast Summon Straegis | The very next summon is instant, with no 6 s warmup. | |
| U20 | `.pet dismiss`, then press an owner-pet ability such as Holy Warrior | "You have no pet to use that on."; no cooldown is charged. | |

**SigNoz** (base `service.name = 'cimmeria-server'`):

| Question | Filter |
|---|---|
| Everything pet-related a player did | `scope_name LIKE 'pets.%' AND account_id = <N>` |
| One pet's life | `scope_name LIKE 'pets.%' AND pet_id = <id>` |
| Why a summon or command was refused | `scope_name IN ('pets.lifecycle','pets.command') AND reason EXISTS` |
| Failed summons | `scope_name = 'pets.lifecycle' AND event IN ('summon_failed','summon_refused')` |
| Why the pet despawned | `scope_name = 'pets.lifecycle' AND event = 'despawned'` |
| Leash teleports and stance changes | `scope_name = 'pets.ai' AND pet_id = <id>` |
| Kill XP and credit (U8) | `scope_name = 'pets.credit' AND account_id = <N>` |
| U16 refusals | `scope_name = 'pets.command' AND reason = 'ability_not_implemented'` |
| Owner buffs (U17-U20) | `scope_name = 'pets.buff' AND account_id = <N>` |
| Was a `.giveability` saved (U2b) | `body CONTAINS 'GmGrantAbility' AND subject_player_id = <player>` |
| A non-GM tried a GM command (U13) | `reason = 'not_gm' AND account_id = <N>` |

**Things only a human can check:** whether the Straegis Fighter body renders and animates (the server has never spawned it); whether the Jaffa, Prime and Lo'taur looks render as pets; the trainer's placement and name plate; whether the pet bar fills; the pet's nameplate text; the summon VFX; whether the small pet bar's stance buttons map to the right stances.

Source: [pets session resume](../analysis/pets/handoffs/session-resume.md#uat-checklist-owner-colo-after-the-pt-13-release); background in [pet-system.md](../gameplay/pet-system.md).

## Organizations

Squads (the temporary party), Teams (small persistent groups) and Commands (the persistent guild, with ranks, permissions, MOTD, notes and officer chat).

**Status:** Ready: server-side feature-complete, not yet client-verified. Released with the ORG-11 close-out (#955). Vault and treasury tests belong to [Bank and vault](#bank-and-vault).

**Prerequisites:** two accounts, **A** (GM) and **B** (any). For the one-client fallback, a third character **S** parked online. Both in the stasis room; the two registrars stand in the debug hub. Before you start, note each character's player id: `.org_info <name>` prints it.

Each step has a two-client script and a one-client GM fallback. The full script, fallback and the log rows for each step are in [organizations-uat.md](organizations-uat.md); this table is the short form.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| 1 | Squad invite: A types `/squadinvite B`; B accepts. (Solo: `.squad_join S`) | Both squad frames show the other member; the accept closes the prompt. A refused invite (B already in a squad, too many invites) gives A a feedback line. | |
| 2 | Squad chat and loot mode: both type on the squad channel; B (not leader) changes the loot mode, then A does | **Each squad line shows once in each chat window, not twice.** B's change snaps back with "only the leader can change it"; A's reaches both frames. | Needs a real client: a doubled line on the speaker's screen is a client echo; report either kind with `.bug` |
| 3 | Squad across worlds: B gates to another world; both chat before and after B arrives | The squad survives; B's frame still shows A; chat reaches B after arrival. | A line sent while B is mid-transit may miss B (known gap; `.bug` it, do not fail) |
| 4 | Squad leave: A leaves, then B leaves | B becomes leader; after B leaves, no squad on either frame. | |
| 5 | Right-click the **Command** registrar (Organization Registrar in armour), name the Command; then try the same name again | The naming window opens; after the name, the Command window opens with A as Leader and a one-member roster. The duplicate name is refused with a visible line. | Needs a real client: does right-click open the naming window, and does it stay open or close on a refused name? Note which. Fallback `.org_create command <name>` only if the registrar fails |
| 6 | A invites B from the Command window; B accepts. (Solo: `.org_join <orgId> S`) | B gets an invite naming the Command; after accepting, B's window opens with full state and A's roster shows B online. | |
| 7 | A promotes B to Officer (rank 6); B tries to promote A; B invites and kicks a third character | Both rosters show B's new rank; B's promote of A is refused with a line; the kicked character's window closes. | Solo fallback cannot test the Officer's own invite/kick; mark it untested |
| 8 | A sets the MOTD, a note, an officer note on B, and renames a rank; then removes `OfficerNotes` (0x40) from B's rank (solo: `.org_set_perms <orgId> 6 <mask>`) | Each text appears for B without a relog; officer notes vanish from B's roster when the bit goes. | |
| 9 | Both chat on the Command channel and the officer channel; remove `OfficerChat` (0x100) from B's rank | Each line shows once; nobody outside sees it; B's next officer line is refused with a line. | |
| 10 | Both log out and in; then A logs out while B watches. (Solo: relog, then `/ReloadOrganizations`) | The Command window returns with name, MOTD, rank names and roster; B sees A go offline and online. `/ReloadOrganizations` gives the same window and a line with the count it re-sent. | Needs a real client: does `/ReloadOrganizations` redraw an already open Command window? |
| 11 | Repeat 5 and 6 at the **Team** registrar (SGC uniform) | A holds a Team and a Command at once; a second Team is refused. A Team uses ranks 2, 3 and 8 and shows 12 permission bits (Command: 14). | |
| 12 | A tries to leave the Command with B in it; B leaves; A leaves | A's first leave is refused (leader cannot leave while others remain); B's leave closes B's window; A's leave ends the Command (`.org_list` no longer shows it). | `.org_disband` is refused while the vault holds anything |

**SigNoz:** start every query with `service.name = 'cimmeria-server' AND scope_name IN ('squad', 'org')`, then add:

| To see | Add |
|---|---|
| Everything one player did | `AND player_id = <id>` |
| Why something was refused | `AND outcome = 'rejected'`, grouped by `event`, `reason` |
| Everything a GM did | `AND event = 'org.gm_action'` |
| Login restore (step 10) | `AND event IN ('org.login_restore', 'org.state_push', 'member_online', 'member_offline')` |
| A member was not told | `AND event IN ('org.send_failed', 'org.broadcast_failed', 'squad.send_failed')` |

Per-step queries: [organizations-uat.md](organizations-uat.md). If an ORG-08 or ORG-09 event name returns nothing, check the `org` row of [observability.md](../architecture/observability.md) for the names as merged.

**Things only a human can check:** each squad, Team, Command and officer chat line shows once (step 2, 9); right-clicking a registrar opens the naming window, and whether it stays open on a refused name (step 5); whether `/commandinvite` and `/teaminvite` reach the invite path, and how the Command window reacts to a kick (steps 6, 7); whether the rank editor's change reaches every open window and an empty note clears (step 8); whether `/ReloadOrganizations` redraws an open window (step 10). The list is the ledger's [Known gaps: needs a real client](../analysis/organizations/README.md#known-gaps-and-follow-ups).

Source: [organizations-uat.md](organizations-uat.md), [ORG-UAT in work-packets.md](../analysis/organizations/work-packets.md#org-uat-owner-two-client-uat-colo) and the [organizations session resume](../analysis/organizations/handoffs/session-resume.md#after-the-owners-uat-reading-signoz).

## Crafting

The Crafting (J) and Applied Science (Ctrl+J) windows: learning disciplines with applied-science points (ASP), craft, research, reverse engineering and alloying, respec, stations and Field Crafting Tools, Blueprint items and Racial Paradigm Guides, and the crafting bag.

**Status:** Ready once the crafting release deploys: all the code is merged (the crafting campaign, CR-01 to CR-18, with respec CR-10 and the research refusal CR-18) except CR-19 (step 21), and none of it has been run in a client. The canonical checklist is the [CR-14 checklist in the crafting session resume](../analysis/crafting/handoffs/session-resume.md#cr-14-owner-uat-checklist); the step numbers below are its step numbers. The provisional CRP-1 to CRP-11 list that stood here is retired.

**Prerequisites:** a GM account and a **new character** in the stasis room. The crafting corner stands along the wall opposite the main hub row: the **Common Materials Components** vendor (1 naquadah per item) and four **Crafting Stations**. Any station allows all four verbs; you are "at" one within 5 units. `.allcraft`, `.craftkit` and `.learnblueprint` act on your **selected target**: select your own character first (click your portrait), and note it if the client will not let you. Step 17 needs a second player. Note the time you log in: your `player_id` is on your `login_sync` row in SigNoz.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| 1 | Log in with the new character; open Ctrl+J | ASP reads 1. The four root disciplines (Biomedical, Electronic, Power Systems, Materials Engineering) are learnable. | Every character starts at Common paradigm 5 |
| 2 | `/gmgiveappliedsciencepoints 5` | "gmGiveAppliedSciencePoints: +5 (total 6)"; Ctrl+J reads 6 without a relog. | |
| 3 | `/gmgivexp <amount>`, enough for at least one level | ASP rises by one per level gained, live. | |
| 4 | Learn Materials Engineering, click it again; learn Biomedical Engineering | Expertise 1 and ASP down by 1; the second click says "You already know Materials Engineering."; Biomedical is learned for one more ASP. | |
| 5 | Relog | Disciplines, expertise, ASP and blueprints are all still there. | |
| 6 | With nothing in the crafting bag, open J away from the stations; walk to a station; walk away | The four pages are unavailable away from a station, enable at it, and disable again when you leave. | Needs a real client: the pages' look |
| 7 | Buy an **MAS-5 Field Crafting Tool** (8406) and walk away; move it into your vault (`.bank`) and back | The tool lands in the crafting bag. Away from the stations craft, research and reverse engineering enable and alloy does not; with the tool in the vault they disable. | A tool counts only in the crafting bag and cannot go in the backpack |
| 8 | Buy and use **Blueprint: Steel Plating (Materials Subcombine A)** (6483); buy and use a second | Blueprint 25 appears in J. The second: "You already know this blueprint. The item was not used." It stays. | Using a Blueprint item prints no line of its own (K18) |
| 9 | Click **Regenerative Energetics** in Ctrl+J; buy and use **Racial Paradigm Guide: Goa'uld** (7808); click it again | Before: "Regenerative Energetics requires Goa'uld paradigm level 2; yours is 1." After: "Regenerative Energetics requires Biomedical Engineering at expertise 50; yours is 1." | The guide prints no line (K18); `/showracialparadigmlevels` is not implemented |
| 10 | Buy 13 **Steel Core (Materials)** (5254) or `.craftkit 25`; at a station craft Steel Plating (blueprint 25); press Craft again during the bar if you have 13 more | The 3-second bar shows, the cores go, "You crafted Steel Plating (Materials Subcombine A) x1.", Materials Engineering expertise 1 → 2. A second craft during the bar is "queued behind 1 other crafting job(s)". | Buying several cores at once shows one stack (K18) |
| 11 | Craft with only 12 Steel Cores | "You do not have enough components: 12 of 13 needed. Nothing was used." Nothing leaves your bags. | If the client will not send the request, note that |
| 12 | Buy **Crafted Pistol of the Whale** (5481) and the **Materials Engineering Research Kicker** (5671); research the pistol with it at a station; try again with the **BioMedical** kicker (5668) | "Research succeeded: Biomedical Engineering expertise increased to 6. You learned 1 new blueprint." Pistol and kicker used, blueprint 1 in J. The second is refused: "Kickers cannot come from the same applied science as the item being researched. Nothing was used." | |
| 13 | Buy 10 pistols; put all 10 on the reverse-engineering page and confirm | Ten inductions in turn, each "Reverse engineering complete: recovered N components."; components land in the crafting bag. | |
| 14 | `.learnblueprint 42`; buy 1 **Cell (Bio-Medical)** (5192) and 5 **T1 Cell (Bio-Medical)** (5189); alloy blueprint 42 at a station; repeat with four T1 Cells | "Alloying complete: 2 x Blend (Bio-Medical Alloy)." and Biomedical expertise +1. With four: "The quantity of elementary components per item quality was not met: ... Nothing was used." | Five Good tier-1 Cells meet the Good count |
| 15 | Start a craft and log out during the bar; log back in | Nothing consumed, no product. | |
| 16 | Kill the **Crate** and loot it; fill the crafting bag with `.craftkit` kits, kill it again and loot its Cell | The Cell lands in the crafting bag. With the bag full: "Your crafting bag is full. The item was left on the corpse." and the Cell stays on the corpse. | The Crate respawns 30 s after death; a kit that does not fit is refused whole, so finish with `.craftkit 42 <count>` |
| 17 | Two players: A trades B a component from the crafting bag; repeat with B's crafting bag full | It lands in B's crafting bag. Full: the trade closes for both, and each reads a "Trade cancelled: ..." line saying whose crafting bag has no room. Nothing moves. | Two players |
| 18 | `.respeccraft`, answer Yes; `.respeccraft` again; learn a discipline, `.respeccraft`, wait over 60 s, answer Yes | The prompt costs 0. After Yes every discipline reads 0, the ASP spent learning them comes back, blueprints and paradigms stay. Again: "You have no crafting disciplines to unlearn. Nothing was changed." Late: "The crafting respec was not confirmed within 60 seconds. Type .respeccraft to start again." | `.respeccraft` works for any player; the client's own `/respeccraft` is not supported |
| 19 | `.allcraft` | "allcraft [...]: N disciplines at 100, M blueprints, 5 paradigms at 7; craft anywhere is on until logout." Every page enables anywhere. | From here on, research of any item with a tech competency of 100 or less is refused (step 20): do the research steps first |
| 20 | After step 19, buy another Crafted Pistol of the Whale (5481) and research it at a station | Refused at once: "None of your disciplines can learn from that item: research needs one of its disciplines at an expertise above 0 and below 20. Nothing was used." The pistol stays and no bar runs. | Needs CR-18 (D-CR29) in the build. SigNoz: `event = 'rejected' AND reason = 'no_eligible_discipline'` |
| 21 | Right-click a Crafting Station | Its crafting window opens. | **Provisional:** needs CR-19 (D-CR30); until then a click does nothing, which is not a new bug |

Mailing a component from the crafting bag is [Mail, chat and duels](#mail-chat-and-duels) step 3b.

**SigNoz:** start from `service.name = 'cimmeria-server' AND scope_name = 'crafting' AND player_id = <id>`, then `event = 'rejected'` for any refusal (its `reason` says which rule), or find a job with `event = 'queued'` and filter on its `job_id` to see the whole craft, before and after. One query per step: [CR-14 query table](../analysis/crafting/handoffs/session-resume.md#signoz-queries).

**Things only a human can check:** the induction bar and its countdown; whether the pages enable and disable at a station and with the tool; which window a station click opens (step 21); whether any text shows for "no ASP" beside the chat line; whether the reverse-engineering page keeps its slots on confirm.

Source: the [CR-14 checklist](../analysis/crafting/handoffs/session-resume.md#cr-14-owner-uat-checklist) and the [crafting ledger](../analysis/crafting/README.md). Change this section and the checklist together.

## Bank and vault

Your personal vault (bank container 17), opened at a Banker, with deposit, withdraw, stack handling and paid expansion from 40 to 100 slots. Then the Team (19) and Command (20) vaults, the organization treasury, and the Team vault's expansion from 40 to 100 slots, paid from the treasury.

**Status:** Ready. Steps 1-14 (the personal bank) since release 1; steps 15-25 (org vaults, the treasury and the Team expansion) once release 2 is deployed. The player-facing Expand offer is served since 2026-10-22 (K3) for the personal vault; the org vaults have no client Expand UI, so steps 24-25 use the GM command, and steps 11-12 test the GM path. Step 19 needs a local server.

**Lab result 2026-10-12** (agent-driven on the colo, [round 1 report](../analysis/haiku-lab-uat/README.md#bank-and-vault)): 1, 2, 6, 11 (GM half) and 12 pass; 3, 4, 5 and 14 are NATIVE_SHORTFALL (the server behaved, but the move was made by a stock Lua call (N3) because the lab's drags failed); 7, 9 and 13 partly pass (7's server guard and 9's sell half are client-read only, with no server row pulled; 7 and 9 have doc mismatches, below; 13's GM half was vacuous, no item was moved, and 11 and 13 still need a non-GM); 8 and 10 are blocked. Steps 15-25 not run.

**Prerequisites:** a fresh GM character with some naquadah, a stackable item and a mission item. Location: the **Storage Officer** in the debug hub (middle of the right-hand wall). Step 13 needs a non-GM character too.

**Prerequisites for steps 15-25:** two characters online at once, **A** (GM) and **B** (any). A founds a Team with `.org_create team Vault Testers` and a Command with `.org_create command <name>`, reads their ids and each rank's permission mask with `.org_info`, and adds B to both with `.org_join <orgId> <B>`; B joins at the entry rank, which may deposit items and cash but not withdraw. A needs a few hundred naquadah, and B a stackable item (the hub's Common Materials Components vendor sells them at 1 naquadah). The Team and Command Bankers stand in a second row in front of the Storage Officer; all three are named "Storage Officer" (K17). Full setup: [debug hub doc](../content/debug-hub.md#team-and-command-bankers-templates-371-and-372).

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| 1 | Type `.bank` | The vault window opens with 40 slots and does not scroll past them. | |
| 2 | Right-click the **Storage Officer** | The vault opens on the first click. The Expand vault dialog appears, with the price line in chat. | Expand offer served since D-LN3 (K3) |
| 3 | Drag an item from your backpack into the vault; close and reopen | It stays in the vault. | |
| 4 | Drag it back | It lands in the backpack; the vault slot empties. | |
| 5 | Split a stack into the vault, then merge it back | The totals never change. | |
| 6 | Deposit an item, log out, log in, open the vault | The item is still there. `.bankdump <name>` lists it. | |
| 7 | Open the vault at the Banker, walk more than about 5 m away, then drag | The move is refused with a visible message; the item snaps back. | Lab 2026-10-12: the stock client hides the vault window by itself as you walk away, so there is nothing to drag. The server guard works ("You are too far from the Banker…", reached by a stock Lua call (N3) at 6.6 m). Report what your window does; the step is under review |
| 8 | Try to bank a mission item (get one with `/gmgiveitem 10 1`; it sits in the Mission bag, K38) | Refused with a message. | |
| 9 | Try to trade, sell or mail a banked item | Only carried bags are offered; a banked item cannot be used. | Mail needs the player mail window: the GM `.mail … item` creates its attachment and never takes it from your bags, so it cannot test this (lab 2026-10-12) |
| 10 | Sell an item; try to drag it out of the vendor's buyback tab without paying | Refused. | |
| 11 | `.bank`, then `.bankexpand`; repeat to 100; try once more; try with no vault open; try as a non-GM | "Your vault now has 50 slots. You paid 100 naquadah."; cash drops by 100; an open window's scroll range grows to 50 (confirm). At 100: "Your vault is already at its full size of 100 slots." No vault open: "bankexpand: open your vault first (.bank, or a Banker in range). Nothing was charged." Non-GM: ".bankexpand needs GM access. Nothing was charged.", not said aloud. | GM command stands in for the Banker's Expand button (K3). For "no vault open", relog first (K33) |
| 12 | With less than 100 naquadah, `.bankexpand` | "You need 100 naquadah to expand your vault. Nothing was charged."; nothing changes. | |
| 13 | As a GM away from any Banker, `.bank` and move items; as a non-GM, `.bank` | The GM's vault opens and moves work; the non-GM is refused. | |
| 14 | Drag a stack onto a same-type stack in your backpack | They merge up to the stack limit; the total never changes. | No success telemetry for this; report a wrong total with `.bug` |
| 15 | A right-clicks the **Team Banker** (Storage Officer in the Cellblock guard uniform, second row); then the **Command Banker** (plain crew clothes) | The Team vault opens on the first click with 40 slots; the Command vault with 100. | Confirm the Team window shows 40, not 100 |
| 16 | A character in no Team right-clicks the Team Banker, then the Command Banker | Nothing opens; chat says "You are not in a Team, so there is no Team vault to open." (then "Command"). | |
| 17 | B opens the Team vault and drags the stackable item into it; close and reopen | It stays in the vault. | |
| 18 | B drags it back to a bag; A adds `WithdrawBank` (0x20000) to rank 2 with `.org_set_perms <orgId> 2 <mask>`; B drags again | The first drag is refused with a line and snaps back; the second lands in B's bag. | |
| 19 | Local server only: bind one of B's items in the database, relog B, drag it into the Team vault | Refused with a line; it stays in the bag. | Skip on the colo: nothing in game binds an item |
| 20 | With B's Team vault open, A kicks B from the Team; B drags in that window | B's next drag is refused with a line and snaps back. Record whether B's window closed by itself. | The server sends no close for the window; A re-adds B with `.org_join` before step 22 |
| 21 | Put an item in the Command vault; A types `.org_disband <commandId>`; A withdraws it and disbands again | The first disband is refused with a line and `.org_list` still shows the Command; the second succeeds. | Keep the Team for steps 22-25 |
| 22 | A and B both have the Team vault open; A deposits an item, then withdraws it | The item appears in B's window without reopening, then leaves it. | |
| 23 | A deposits 300 naquadah into the Team treasury from the vault window; B deposits 10; B tries to withdraw; A withdraws 50 | A: "You deposited 300 naquadah into the team treasury. It now holds 300."; B sees the treasury change; B's deposit works; B's withdraw is disabled or refused ("Your rank may not withdraw naquadah."); A: "You withdrew 50 naquadah from the team treasury. It now holds 260." | |
| 24 | A (the Team leader) types `.orgvaultexpand`, then `.orgvaultexpand 40`, then `.orgvaultexpand 40` again; reopen the Team vault | A quote naming the size, the price (100) and the treasury; then "orgvaultexpand: the Team vault now has 50 slots. The treasury paid 100 and holds 160."; the repeat is refused ("the Team vault has 50 slots, not 40"); the reopened window shows 50 slots. | No client Expand UI for the org vault, so the GM command is the only path (K3); B's open window keeps 40 until reopened (K17) |
| 25 | `.orgvaultexpand command`; with less than 100 in the treasury, `.orgvaultexpand 50`; B (non-GM) types `.orgvaultexpand` | "a Command vault is fixed at 100 slots"; "the next step costs 100; the treasury holds N"; ".orgvaultexpand needs GM access. Nothing was charged.", not said aloud. Nothing changes. | A needs a Command for the first; found one again if step 21 disbanded it |

**SigNoz:** filter `scope_name = 'bank'` (the bank checklist writes it as `target=bank`) plus your `player_id`, then:

| Step | Filter |
|---|---|
| 1, 13 | `event = 'vault_session_opened' AND gm_override = true` |
| 2 | `event = 'vault_session_opened'` with `banker_id`; the offer shows as `event = 'expand_offered'` (target `bank`, DEBUG), one row per offer; a failed click is `event = 'vault_open_rejected'` |
| 3, 4, 5 | `event = 'move_accepted'` with `kind` = `deposit`, `withdraw`, `split`, `merge` |
| 6 | `event = 'vault_session_closed' AND reason = 'logout'`; `.bankdump` is `event = 'gm_action' AND action = 'bankdump'` |
| 7 | `event = 'move_rejected' AND reason = 'banker_out_of_range'` |
| 8 | `event = 'move_rejected' AND reason = 'mission_item_not_bankable'` |
| 9 | Mail: `scope_name = 'mail' AND event = 'mail.attachment_refused' AND reason = 'item_in_vault'` |
| 10 | `event = 'move_rejected' AND reason = 'source_container_not_player_movable'` |
| 11, 12 | `event = 'expand'` or `event = 'expand_rejected'` with `reason` (`at_ceiling`, `no_vault_session`, `not_gm`, `insufficient_cash`) |
| 15 | `event = 'org_vault_open_requested'`, then `event = 'org_vault_opened'` (with `org_type`, `rank`, `vault_slots`), then `event = 'vault_session_opened'` with `org_id` |
| 16 | `event = 'org_vault_open_rejected' AND reason = 'not_in_org'` |
| 17, 22 | `event = 'org_move_accepted' AND direction = 'deposit'`; step 22 also `event = 'org_vault_fanout'` (`updated_recipients`, `removed_recipients`) |
| 18 | `event = 'org_move_rejected' AND reason = 'missing_permission'`, then `event = 'org_move_accepted' AND direction = 'withdraw'` |
| 19 | `event = 'org_move_rejected' AND reason = 'bound_item_not_org_storable'` |
| 20 | `event = 'vault_session_closed' AND reason = 'org_left'`, then `event = 'org_move_rejected' AND reason = 'no_vault_session'`; the kick itself is `scope_name = 'org' AND event = 'org.kick'` |
| 21 | `scope_name = 'org' AND event = 'org.disband'` with `outcome = 'rejected' AND reason = 'vault_not_empty'`, then `outcome = 'ok'` |
| 23 | `event = 'org_cash_transfer'` with `direction` = `deposit` or `withdraw`, `amount`, and the wallet and treasury before and after; a refusal is `event = 'org_cash_rejected'` with `reason` (`no_permission`) |
| 24 | `event = 'expand_quote' AND scope = 'team'`, then `event = 'expand' AND scope = 'team'` and `event = 'org_cash_transfer' AND direction = 'vault_expansion'`; the repeat is `event = 'expand_rejected' AND reason = 'replay'` |
| 25 | `event = 'expand_rejected'` with `reason` (`command_vault_fixed`, `insufficient_org_cash`, `not_gm`) |

Afterwards the coordinator also reads every `scope_name = 'bank'` WARN row in your session: a WARN no step expects is a finding.

**Things only a human can check:** whether the vault window resizes live after `.bankexpand` while it is open; the snap-back in step 7; the backpack merge total in step 14; whether the Team vault window shows its real size (40, then 50) rather than 100 (steps 15, 24); whether a kick closes B's vault window (step 20); whether B's withdraw control is disabled for a rank without `WithdrawCash` (step 23).

Source: [bank session resume, UAT checklist](../analysis/bank-vault/handoffs/session-resume.md#uat-checklist).

## Mail, chat and duels

Gate mail (text, cash, items, COD, return, expiry), chat (tells, Ignore, channels, flood limit, GM broadcast and mutes) and 1v1 non-lethal duels.

**Status:** Ready, and released: everything social is live on the colo (the last release, at `3684fa7eb`, includes #943 and #946). The Gate Mail Clerk (Sgt. Harriman, dialog 60104) opens its dialog again since 2026-10-22 (D-LN3), and the button sends the mail (K2); `.mail [to <name>] [cash <n>] [item <typeId> [qty]] [cod <n>] [<subject>]` stays the GM path. The crash investigation (K1) stays open. The 2026-10-13 lab pass ([results](../analysis/hub-pass-uat/README.md)) passed Mail 3, 3a, 4 and 6, the first return of Mail 5 (its "returned twice" refusal is only the stock client greying the button), the compose-window sends, Chat 7, the Chat 9c channel cap and the Chat 10 broadcasts on the server; the new-mail marker, icons and chat colours need a person, and K37 (`/emote` shown twice) is open.

**Prerequisites:** two accounts, **A** (GM) and **B**, each with a character in the stasis room. A needs GM rights for the solo fallbacks in steps 2-4 and for steps 6 and 10. A third account **C** only as the duel spectator in step 11. Solo fallbacks are in brackets. **Before you log in:** if your client ever received the bad dialog push, delete `Cache.en-US\CookedDataDialogs.pak` first (K1). **Duels need two real players on the colo:** the solo partner `sparbot` has no colo account yet (owner question Q-g).

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| 1 | A mails B and a name that does not exist; B logs in later; with B online, A mails again. [Solo: mail yourself] | A sees the bad name reported. B finds the mail at login. Online, B gets "You have new gate-mail from A." with the mailbox closed; with it open the mail appears at once. | |
| 2 | A sends B 100 naquadah; B takes it. [Solo: `.mail cash 100`, take it] | A's balance drops by 125 (25 postage); the mail header refreshes to show no cash. | |
| 3 | A sends B an item; B takes it by right-click; retry with B's bags full. [Solo: `.mail item <typeId>`] | The item leaves A's bags at once and arrives with B. With full bags it stays in the mail and B is told. | Use an ordinary backpack item with `.mail`, never a mission-only one: system mail can still escrow an item nobody can take (#959). The clerk opens no dialog (K2) |
| 3a | A gets a mission-only item with `/gmgiveitem 10 1` ("Gopher Head") and tries to mail it to B, plain and with COD | The item lands in A's **Mission bag**, not Main (K38). The send is refused with a line (`item_not_in_main_bag`). Nothing leaves A's bags, nothing is debited, and no mail is written. | New with #946; the bag changed with #1675. Its pay-COD half cannot be reached from the client any more (no such COD can be sent); a CI guard covers it |
| 3a2 | A and B trade. A `/gmgiveitem 10 1`, then offers the Gopher Head in the trade window (it sits in the Mission bag, so the client may refuse the drag first) | The trade is refused or closes for both sides with a "cannot be traded" line. Nothing moves. B's Main bag gets no copy | New with #1675 (the trade rule, D-08 of ready-batch-2026-10). Two players. A mission-only row left in the Main bag by an old grant is refused the same way |
| 3b | A drags a crafting component (for example 5188) from the crafting bag (bag 15) into the attachment slot and sends it; B takes it | It leaves A's crafting bag and arrives as an attachment; B's take places it. | Needs crafting items; see [Crafting](#crafting) (decision D-CR28). If the client refuses the drag, note it |
| 4 | A sends B an item with COD 200; B tries to take it, then pays. [Solo: `.mail item <typeId> cod 200`] | B cannot take the item before paying. After paying, the header refreshes and A gets a payment mail with 200. | |
| 5 | B returns an unpaid COD mail | It arrives back with A, item included; A is told; it cannot be returned again. | |
| 6 | GM: `.mailbox`; `.mail_expire <id>` on an unpaid COD mail, on a plain mail, and on the returned mail from step 5 | The COD mail returns to its sender with the price cleared; the plain mail is deleted; the returned mail with its item is quarantined (gone from the mailbox, counted by `.mailbox`). Each time the command says which. | |
| 7 | A tells B; A tells an offline name; B sets DND and A tells again. [Solo: tell your own name; tell an offline name] | B sees the tell and A sees it was sent. Offline: A is told. DND: A gets B's DND message. Solo: "You cannot send a tell to yourself." | |
| 8 | B ignores A; A sends tells, says, mail and a duel challenge; B un-ignores A | Nothing from A reaches B, and A is told. A stays visible to B. | |
| 9 | Log in and watch the chat; say, squad and tell in turn; paste ten lines as fast as you can | The welcome line is sky blue in the Info tab, with no popup and no "You have joined channel" line for the built-in channels (say/emote/yell/team/squad/command/officer/server/feedback/tell/splash). Each channel lands in its own tab. The extra pasted lines are refused with one "too quickly" line. | Team chat is tested in [Organizations](#organizations) step 9 (ORG-09, #951) |
| 9a | A types `/say hi`, `/emote waves`, `/yell hey` in turn, alone (nobody else in range) | Each line shows **exactly once** in A's own Info tab. | Regression guard for the speaker double-echo bug (`say` showed twice; [chat-speaker-echo.md](../reverse-engineering/findings/chat-speaker-echo.md)) |
| 9b | Log in and watch for the client's own default-channel auto-join (`channel-chat`, `channel-roleplay`, `channel-alliance`, or `chat`/`roleplay`/`alliance` for a non-GM); A then types `/chatjoin roomtest`; B (a second client) types `/chatjoin roomtest`; A posts in the new tab; B leaves with `/chatleave roomtest`; A relogs | A tab opens for each default channel with a "You have joined channel" line -- normal client behaviour, not a bug (#1039). A's manual join opens a `roomtest` tab the same way; B's join lands in the same room (not a second one). A's post appears in both A's and B's `roomtest` tab. B's leave shows "You have left channel" and removes B's tab. After A relogs, A rejoins every channel it was in (the client's own saved-channel list) with no extra prompt | See [chat-system.md](../gameplay/chat-system.md#user-channels) |
| 9c | A types `/chatjoin roomtest` twice in a row; A types `/chatleave` on a channel it never joined; A joins 11 different channels in a row | The repeat join prints nothing (the stock client swallows it before the server sees it; the server's "You are already in channel..." line is unreachable from `/chatjoin`); the bad leave prints the client's own "You are not in channel: <name>" (the client maps the name to an id and never sends `chatLeave`; the server's "You are not in that chat channel." is unreachable from `/chatleave <name>`); the join that would make the 11th held channel is refused with "You are in too many chat channels already." (the per-player cap counts every user channel, auto-joined ones included) | Project-policy caps ([chat-system.md](../gameplay/chat-system.md#user-channels)), not recovered numbers |
| 10 | GM: `/gmsendgmshout hello` or `.announce hello`; `.announce space hello`; `.location`; `.mute B 1` | The broadcast reaches everyone as a red line with a modal "Server Message" prompt; `space` reaches only your space. GM feedback is sky blue in the Info tab. B's chat is refused with feedback and allowed again a minute later. | |
| 11 | A challenges B from 10 units; B accepts; fight. C stands near | After the countdown A and B can damage each other; C can damage neither and is not hit by A's area abilities. B's health stops at 1 and A is told A won. Nobody dies or drops loot. | Two real players on the colo: `sparbot` has no colo account yet (Q-g). The unit-frame PvP flag does not refresh live during the duel (K14) |
| 12 | Repeat, ending with a forfeit, with B walking out of the arena, with B gating away, and with B's client killed | Each ends the duel; afterwards A and B cannot damage each other. If B leaves during the countdown, A hears "Duel aborted" at once. | Known client limit: A's countdown splash keeps counting. After every duel, right-click a hub NPC such as the Storage Officer: it still responds. (Not the clerk, which opens no dialog, K2) |
| 13 | Challenge yourself, someone 50 units away, someone in another world, someone already dueling, and one player five times in a row | Each is refused with a message. | |

**SigNoz** (the coordinator reads these from each `.bug` bookmark):

| Area | Filter |
|---|---|
| Mail | `scope_name = 'mail' AND player_id = <P>`: every send, take, pay, return, expiry and refusal, each with `reason` |
| Chat | `scope_name = 'chat'`: `chat.tell_*`, `chat.ignore_*`, `chat.gm_broadcast`, `chat.gm_mute`, `chat.channel_rejected`, `chat.channel_joined`, `chat.channel_left`, `chat.channel_join_rejected`, `chat.channel_leave_rejected`, `chat.channel_post`, `chat.channel_post_rejected` |
| One duel | `scope_name = 'duel' AND duel_id = <D>`, ending in `duel.ended` with its `reason` |
| Flood limit | `scope_name = 'rate_limit'`, grouped by `category` |

**Things only a human can check:** the mail header refresh after take and pay; the chat tab each line lands in and its colour; the modal "Server Message" prompt; the duel countdown splash.

Known client cosmetics, not bugs (owner question Q-k; K14): after a refused send, the Send button stays grey until you press New or Reply, which clears the typed text; the unit-frame PvP flag does not refresh live during a duel.

Source: [SS-UAT in work-packets.md](../analysis/social-systems/work-packets.md#ss-uat-owner-uat-colo-after-the-release) and the [social session resume](../analysis/social-systems/handoffs/session-resume.md#owner-uat) (the release state, the post-close-out fixes and owner questions Q-a to Q-l). Change this section and SS-UAT together.

## Black market

The auction house: search, bid, buyout, create and cancel listings.

**Status:** Needs client patch. The Black Market window, and with it every search, bid and listing, needs the client patch (the patch DLL and the `BlackMarket.lua` overlay, packets BM-03 to BM-06), which does not ship to testers yet (K16). Without it, only the steps marked `server` below can run.

**Prerequisites:** a GM character for the `.bm_*` commands, and a second character on a second client for the outbid step (U8). The auctioneer is Machra, by the exit doorway of the Cellblock stasis room. Give characters cash with `.givecash`.

| Step | Do | You should see | Needs |
|---|---|---|---|
| U0 | `.bm_seed` | "Listed 8 Black Market auction(s) from the system seller: ids A to B." | server |
| U1 | `.bm_list` | The newest auctions, each with its `#id`, seller, price and time left | server |
| U2 | Right-click Machra | The chat line "The auctioneer opens the Black Market. (No window? ...)"; with the patch, the window opens | server (line), patch (window) |
| U3-U5 | Search with no filter, then `pistol` with tech competency 10-20, then page through after `.bm_seed 40` | Seeded rows with names and icons; a listing with no bid shows `Min <price>`, one with no buyout shows `Bid only`, and Buyout on it explains why at once; the filters narrow them; paging keeps the total | patch |
| U6-U10 | Create a listing, bid, outbid from the second client, buy out the 40-naquadah pistol, cancel a listing | Items and cash move at once, each row updates | patch |
| U11-U13 | `.bm_expire <id>` on a listing with a bid, and on one without; then open both mailboxes | The GM line says sold (to whom, for how much) or returned; the item, and the seller's cash, arrive by mail from "Black Market", sent today and expiring in 30 days | server (settlement and mail), patch (to list and bid) |
| U14-U20 | Bid too low, bid without the cash, bid on your own listing, list a 21st item, list a bound item, bid after walking away, press Watch | The window shows the refusal and nothing changes | patch |
| U21 | Without the patch, click Machra and log out | Only the chat line; the server records that the client never answered | server |
| U22-U23 | `.bm_expire 999999`; `.bm_seed` on a non-GM character | "no auction has id 999999"; "is a GM command" | server |

The full table, with the exact expected lines, the SigNoz query for every step and the error ids, is the canonical checklist: [uat.md](../analysis/black-market/uat.md).

**SigNoz:** the saved Logs Explorer view **Black Market** (`service.name = 'cimmeria-server' AND (event LIKE 'bm.%' OR scope_name LIKE '%black_market%')`), narrowed per step with `event = '<bm.event>'` and `player_id = <P>`. The definition is [black-market.view.json](../operations/signoz/black-market.view.json).

Source: [black-market uat.md](../analysis/black-market/uat.md) and the [black-market plan](../analysis/black-market/README.md). Change this section and uat.md together.

## NPC AI

How NPCs aggro, assist, move, take cover, leash home, face you and fire, in the Cellblock, Castle and the other worlds.

**Status:** Ready. Every packet merged; UAT-1 (2026-09-25) covered the first half and its findings are fixed. Everything merged since that session is untested in a client.

**Prerequisites:** a GM character with `.aggro on` (the default). Locations: the Cellblock topside (Mess Hall, hallways, the med-station desk), Castle and Harset. Step 11 needs mission 680's escort (the Cellblock run).

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| 1 | Walk the Cellblock topside room by room; shoot one Mess Hall guard; pick up the vial; enter Region8; then `.aggro off` | Each room's guards engage when you enter, never through walls or floors. A guard spawned in cover sees you and engages from past its prop. Shooting one Mess Hall guard pulls the other. The PRU drone waits for the vial; the first guard waits for Region8. With `.aggro off` guards ignore you. | |
| 2 | Watch guards that stop to shoot; lead one up a ramp; let one close on you | No running in place; it stays on the ramp surface; it stops about 1 unit short of you. | An SMG guard with a clear line may still close in until the 2 s tick sees it in range; a range-aware stop is an open owner decision |
| 3 | Watch each shot | A visible SMG or pistol fire animation in time with each damage number, at the ability's cooldown cadence, with a muzzle flash, tracer and gunshot sound. | Castle SMG guards fire Automatic Weapon Auto Attack (559, set 3 or 366); note which animation you see. Colo 2026-09-29: guards' shots drew no muzzle flash, tracer or sound (the server never set their in-combat stance; fixed, unconfirmed in a client). If a guard still fires silently, note its name and the time, and whether it had already noticed you |
| 4 | Strafe around a fighting guard | It keeps facing you and never fires backward. | Note any lag; the turn updates on the 2 s AI tick |
| 5 | Run past a guard's leash range, or die; then walk back after it resets | It walks home (a walk animation, not a slide), heals, and does not teleport or freeze. Your in-combat flag clears and regen starts. It engages again once the 5 s suppression ends. | |
| 6 | Kill a guard | Its fire stops the moment it dies; the death animation plays once; the corpse stays, loot works, mission progress counts. | |
| 7 | Stand near the med-station desk | The drone fires at you across the desk at 12-16 m. | |
| 8 | Fight guards in cover; shoot one from the front then the flank; stand on top of a ranged guard | Guards hold authored cover and fire from it; guards in the open move to cover. Frontal shots at a covered guard do less damage than flank shots. A ranged guard steps back before firing. | Pose experiment: does the model crouch at its slot? Report what you see |
| 9 | Stand behind a same-floor wall from a guard; target a guard behind a wall and use an ability | No guard shoots through a same-floor wall. Your ability is refused with "You do not have Line of Sight to your target". | |
| 10 | Watch the first guard after Region8, and the PRU after the vial | Once armed, it shows as hostile on its nameplate or target frame. | |
| 11 | Escort Col. Marsh (mission 680) | He follows visibly without an idle-pose slide, survives one failed path query, rides the ring hop with you (chain 1173). Mission-controlled removal still works (chain 1161). | Re-following after combat is expected to fail. Relogging mid-escort leaves him behind (K11) |
| 12 | In Castle, fight guards around walls | They face, fire and deal damage only with a clear line, and never chase through walls. | |
| 13 | Harset: arrive by gate; watch the five mobile world-57 NPCs; walk the raised platforms. Any other world: look for floating or falling NPCs | Arrival lands on the gate row; the mobile NPCs stay on the ground; platforms hold players and NPCs; nothing floats or falls through. | |
| 14 | Dial a gate | The dial opens almost at once, and the gate sequence plays before the load screen. | |
| 15 | After the session, open the **Cimmeria — NPC AI health** dashboard | The dashboard fills in; `cimmeria.deploy_env = 'colo'` appears on rows; `stale_velocity`, `ground_deviation`, leash loop, `idle_parked` and `cleared_without_exit` all read about 0. | Coordinator step. If `deploy_env` still reads `dev`, the compose has not been re-applied |

Open item from the ledger, worth a note if you see it: **one-way player visibility** (one player cannot see the other) in a two-client session. Its leading cause, a lost server packet that wedged one client until relog, was fixed on 2026-09-28 (PR #998). If it happens again, capture it with `.bug` from both clients and check `scope_name = 'mercury.tx_hole'` for either player: a `tx_hole_stall` that never closes means that client is stuck behind a lost packet.

Players see each other up to **150 m** apart. Once in view, a player stays visible until they are more than **175 m** away, and reappears only after coming back inside 150 m. `.location` on both clients gives the positions to check a distance.

**SigNoz:** start from your `.bug` bookmark and follow the [telemetry runbook](../operations/npc-ai-telemetry-runbook.md): open the NPC's `entity_id` from `playtest.bookmark.entity`, then the **NPC AI — Timeline for one NPC** view with `AND npc_id = N`, or **NPC AI — What did the client see?** with `AND entity_id = N` for how it looked. A refused ability for line of sight is `scope_name = 'abilities' AND event = 'los_refused'`. Cover stance is `cover.stance event=granted`.

**Things only a human can check:** fire animations and their timing (3); facing (4); the walk-home animation (5); the death animation (6); the cover crouch pose (8); nameplate hostility (10); Marsh's slide (11).

Source: [NPC AI session resume, owner checklist](../analysis/npc-ai-restoration/handoffs/session-resume.md#owner-uat-checklist-colo-after-the-next-release) and [UAT-1 findings](../analysis/npc-ai-restoration/worknotes/uat-1.md).

## Ability trees

Buying abilities at a trainer with training points: three tree tabs per archetype, prerequisites, archetype-wide spend gates, the level cap of 50, respec, and charged abilities.

**Status:** Ready. Every packet merged and released; awaiting UAT.

**Lab result 2026-10-12** (agent-driven on the colo, Soldier only, [round 1 report](../analysis/haiku-lab-uat/README.md#ability-trees-at-06-soldier)): 1, 2, 4, 5 and 7 pass; 3 partly passes (nothing is spent, but the client drops the press before it reaches the server); 6 fails on feedback only, for a send that bypasses the disabled button (K32). Steps 8-10 and the other archetypes not run.

**Prerequisites:** a GM character per showcase archetype, in this order: Soldier, Commando, Scientist, Archaeologist, Free Jaffa (Shol'va). Location: the **Archetype Skills Trainer** in the debug hub, which offers every tree node (the source names the Interaction Debug NPC, template 25, which the hub trainer copies). Some naquadah for respec (1000).

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| 1 | Open the trainer | Three tabs, in workbook order. Locked nodes are visible and greyed. | |
| 2 | Buy the root | The point counter drops at once; the ability appears in the known list. | |
| 3 | Click a node whose prerequisite you lack (a stale window works) | The press shows an error; nothing is spent. | Does the error show any text, or only a window refresh? Note which. Lab 2026-10-12: the client drops a locked node's press itself and sends nothing, so only "nothing is spent" can be checked |
| 4 | Buy the tier-1 nodes in one branch; watch a tier-2 node in another branch | It opens once archetype-wide spend reaches 4 and its own branch prerequisite is known. | After a `/gmgivexp` level-up, reopen the window first (K31) |
| 5 | Relog and reopen the trainer | Learned nodes and points persist. | |
| 6 | Walk away from the trainer and try to buy | Rejected with feedback. | The source says "replay a train packet"; a stale window after walking away is the in-game way. Lab 2026-10-12: the window stays open at 22 m but the buy button is disabled, so you cannot press it; record a disabled button as the result. The server refuses a purchase sent anyway (only possible from a modified client), with no message today (K32) |
| 7 | Double-click a purchase | Only one point is spent. | |
| 8 | `/gmgivexp` to level 21, then to 50 | The XP bar behaves (at the cap it is full, never 0); there is no level 51; the capstone opens at 50 once its path and spend are met; you have 50 points in total. | |
| 9 | Respec at the trainer with the Ability window open | Trainer nodes go; starter abilities stay; points are refunded; 1000 naquadah is charged. A hotbar button for a refunded ability stays on the bar and shows an error when pressed. | K13. Note whether the open Ability window drops the removed abilities |
| 10 | Use a trained ability with a charge-up | Damage lands when the charge finishes, not when it starts. Interrupt a charge by moving. | Does the charge bar appear? Is the cooldown zeroed on an interrupt? |

**SigNoz:** `scope_name = 'abilities' AND player_id = <id>`, events `train_requested`, `train_rejected` (with `reason`), `granted` and `train_raw_cost_zero`.

**Things only a human can check:** whether `onErrorCode` shows any text (3, 6, 9); whether the Ability window drops removed abilities after a respec (9); whether the charge bar appears and the cooldown resets on an interrupt (10); whether the XP bar stays sane at level 50 (8).

Source: [AT-06 in work-packets.md](../analysis/ability-trees/work-packets.md#at-06-owner-uat-colo-after-the-release) and the [ability-trees session resume](../analysis/ability-trees/handoffs/session-resume.md#owner-uat-at-06).

## Ability mechanics

What the starter abilities do when pressed: heals, regeneration, damage numbers, buffs, toggles and crowd control. Wave 0 covers the heals.

**Status:** AB-01 to AB-04, AB-06 to AB-10 and AB-12 are merged; AB-05 (regeneration) and AB-11 (heal numbers) are not. Run the steps once the release notes list them. The lab runs the same rows from [uat-specs/abilities.toml](uat-specs/abilities.toml) ([automated UAT](automated-uat.md)).

**Prerequisites:** a fresh character on the colo (any archetype for AB-U1 to AB-U6; the lab uses a Soldier), a GM account, a second player nearby, and a target. 597 Heal Focus, 1646 Health Heal and 1218 Recuperation are on the starter bar. Give yourself any other ability with `/gmgiveability <id>`. `.dummy` places a target that never fights back, `.dummy clear` removes it, and `.cooldowns reset` and `.cleareffects` reset you between steps. Take some damage or spend some Focus first (`/gmsethealth 200 0`, `/gmsetfocus 100 0`) so a heal has something to restore.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| AB-U1 | Heal Focus with no target, then with yourself, the other player and a mob targeted | Each press restores your own Focus. The mob's and the other player's bars never move. | D-AB01. If a press does nothing at all, note whether the cooldown started: the client may not send it (B-15, AB-E1) |
| AB-U2 | Health Heal with the other player targeted | Their Health rises; yours does not. | |
| AB-U3 | Health Heal with yourself, a mob, or nothing targeted | Your own Health rises. The mob's never does. | D-AB02 proposed default (fall back to the caster). The owner may change it to a refusal with a feedback line |
| AB-U4 | Recuperation on the other player | Their Health rises a little every second for 25 s. | |
| AB-U5 | Out of combat, Heal Focus with a mob targeted | You stay out of combat: no combat stance, and the mob is not pulled. | Before AB-01 this put you in combat with the mob (B-14) |
| AB-U6 | Train an ability with no effect yet (a stance, a stealth ability or a mine) and press it twice | Each press shows "That ability has no effect yet." in chat. No cooldown sweep starts on the button. Pistol Shot, the heals, pet summons and Cover Stance still work | AB-12 (D-AB10). The list of abilities with no effect shrinks as later packets land |
| AB-U7 | As a Soldier with Aim (637) trained, press Aim with a mob targeted, then again 5 s later | A buff icon with a 15 s countdown appears; your Accuracy reads 200 higher in the character sheet, the second press restarts the countdown without raising it further, and Accuracy drops back when the icon goes. The mob gets nothing. | AB-04. Run once the release notes list AB-04. Before it nothing happened (B-30) |
| AB-U8 | Combat Sprint (1619) | You run 50 % faster for 10 s, with an icon. | AB-04. Its "-100 Accuracy" penalty is not applied yet: per-effect routing is AB-07 |
| AB-U9 | As a Commando, Call Target (847) on a mob, then die with Aim up | Call Target lowers the mob's Defense by 100 for 15 s (a miss lands nothing). Dying takes Aim off at once. | AB-04. You cannot see a mob's icons: check SigNoz |
| AB-U10 | Pistol Shot (592) at the dummy with a forced miss, then a forced hit | No Focus or Health moves on the miss; the hit lands exactly one damage number. | AB-06. Blocked: forcing a roll needs the `.qr` GM override (D-AU2, owner decision) |
| AB-U11 | Quick Burst (598) at the dummy | 200 Focus and 20 Health damage, the seeded numbers, and the combat text shows them. | AB-03. A miss deals nothing; press again. The same check holds for 717 Snare Shot and 856 Takedown (100 / 10) |
| AB-U12 | Point Blank Shot (1879) at the dummy | The direct hit, then 150 Focus and 30 Health a second for 8 ticks, then the damage stops. | AB-03 |
| AB-U13 | Morale Boost (869) with the other player beside you, then with them far away | Beside you: their Focus rises with yours. Far away: only yours does. | AB-07 |
| AB-U14 | Shield: Physical (1016), a toggle: press it three times, 3 s apart | On, off, on: the shield icon comes and goes, and your mitigation goes back exactly to what it was each time it goes off. | AB-08, AB-10 |
| AB-U15 | Stance: Soldier (1642), then Stance: Ranged Specialist (1458) | The second stance replaces the first: only one stance icon, and only its bonus applies. | AB-08 |
| AB-U16 | Learn Defensive Upgrade: Create Density: Basic (1574), a passive; relog; then press it | Your Defense is 100 higher after the relog, with no effect icon. Pressing it shows "That ability is passive: it works while you know it." | AB-08. The same holds for 1450 Cover Penetration and 1731 Warrior's Resilience |
| AB-U17 | Takedown (856) on the dummy | The dummy is knocked down: it cannot move for 5 s, then it can again. | AB-09a. A miss lands nothing |
| AB-U18 | Takedown (856) on a live hostile mob that is fighting you | The mob stops moving and firing for 5 s. | AB-09a. Interrupting a mob's warmup cannot be staged yet: no seeded mob casts with a warmup |
| AB-U19 | Snare Shot (717) on a mob | The mob moves 30 % slower for 15 s. | AB-09b |
| AB-U20 | Place a caster dummy with `.dummy caster 1354` (it casts Disabling Shot at you every 8 s, with a 4 s warmup). Press Interrupting Shot (657) while its cast bar runs | The dummy's cast stops: it plays the interrupt and nothing hits you from that cast. | AB-09c. `/gmsetgodmode 1` first keeps you alive |
| AB-U21 | Personal Shield (1013), then let a mob hit you; press it again while the shield is still full | The shield soaks damage before your Focus moves. The second press is refused with a feedback line and starts no cooldown. | AB-10 |
| AB-U22 | Let a `.dummy caster 1354` hit you with Disabling Shot, then press Absolution (2865) | Both of Disabling Shot's debuff icons (Response -100; Accuracy and Defense -200) go away at once, and the stats come back. | AB-10. Clear: Mind (2099) removes nothing yet: no Mental debuff in the game has an effect that stays on you |
| AB-U23 | `/gmdebugcombat` from a GM character, then Quick Burst (598) at the dummy | A line starting `[CD #<number>]` in chat describes the hit: roll, result and pools. `/gmdebugcombat` again turns it off. | AB-N1 |
| AB-U24 | Fight, then stop | Focus recharges a few seconds after the last hit; Health regenerates out of combat. | AB-05. Blocked: the regen rates are an owner decision (D-AB03) |
| AB-U25 | Health Heal (1646) on the other player | The other player sees a floating heal number. | AB-11. Blocked on AB-E1 and AB-11 |

**SigNoz:** every row of one press shares its `cast_id`. Start from `scope_name = 'abilities' AND player_id = <id> AND event = 'ability_launched'` to find it (with `ability_id`, `ability_name`, `target_id`, and the caster's `entity_id`). A `cast_id` is numbered per caster, so name the cast by both: `cast_id = <id> AND (entity_id = <caster> OR source_id = <caster> OR invoker_id = <caster>)` returns the whole cast in order (heals name the caster as `source_id`, pulses as `invoker_id`): `use_ability_recv` (with the client packet's `mercury_seq`), `beneficial_cast` (`resolution`: `self_ability`, `ally`, `fallback_to_caster`), `qr_rolled`, `effect_planned` (`path`, including `ally_fanout` for AB-U13), `heal_health` / `heal_focus`, `nvp_damage_resolved`, `stat_buff_applied`, `pulse_ticked` and `pulse_ended`, `crowd_control_applied`, `shield_granted`. A refused press has no cast: `event = 'no_mechanics_refused'` with `reason` (`no_mechanics`, `passive_ability`) and `ability_id`, or `shield_full_refused`. Removals are `stat_buff_removed` with `effect_id`, `target_id` and `reason` (`expired`, `replaced` for a refresh, `died`, `toggled_off`, `removed_by_moniker`, `drained`, `cleansed`). The client's side of the same press is `service.name = 'cimmeria-client' AND client_target LIKE 'client.ability.%'`: `client.ability.press`, `.sent` (and `.sent_seq`, whose `mercury_seq_first`..`mercury_seq_last` holds the server's `mercury_seq`), `.recv` (its `onEffectResults` carries the `cast_id`), `.applied` and `.shown`.

**SigNoz, one press end to end** (AB-T7; full recipe in [ability-system.md, "Reading one cast"](../gameplay/ability-system.md#reading-one-cast)):

1. Find the cast: `scope_name = 'abilities' AND event = 'ability_launched' AND player_id = <id> AND ability_id = <A>` near the step's time; note its `cast_id`. No launch row means the press was refused: the **Abilities — Refusals by reason** view gives the `reason`.
2. Read it in order: the saved view **Abilities — One cast, in order** with `AND cast_id = <C> AND player_id = <id>` lists receipt, gates, warmup, fire, QR, every effect plan, damage, pulse, ledger row and wire send, oldest first.
3. Did the press leave the client? The `use_ability_recv` row just before the launch carries `mercury_seq`; find the `cimmeria-client` row `client_target = 'client.ability.sent_seq'` whose `mercury_seq_first..mercury_seq_last` holds it (28-bit wrap). Its `press_id` leads to `client.ability.press`.
4. What did the client do with it? `service.name = 'cimmeria-client' AND client_target LIKE 'client.ability.%' AND fields CONTAINS '"cast_id":<C>'`.
5. Over a whole run: the **Cimmeria — Ability metrics** dashboard (casts by outcome, refusals by reason, QR results, press-to-fire). The views and dashboard are defined in [tools/signoz/abilities/](../../tools/signoz/abilities/README.md).

**Things only a human can check:** there is no floating heal number yet (AB-11), so watch the bars. Whether the client sends a Heal Focus press at all (AB-U1) is now in the `client.ability.sent` rows.

Source: [ability-mechanics README, UAT milestones](../analysis/ability-mechanics/README.md#uat-milestones) and [AB-01 in work-packets.md](../analysis/ability-mechanics/work-packets.md#ab-01-beneficial-targeting-self-casts-land-on-the-caster-heals-on-allies-d-ab01-d-ab02).

## Dialog UI

Dialog buttons that do something on the first press: redundant buttons stripped, button-less closes that report, Col. Marsh's lines as chat barks, and the Castle dialogs' Accept, Decline and Take Missions.

**Status:** Partly works. The 2026-09-26 colo playtest passed T30 rows 1-5, T31 and T32 lines 1-2 (recorded in PR #826). #826 also fixed T32 line 3, which is owed a re-test (K10).

**Prerequisites:** a Tau'ri and a Jaffa character running the Cellblock tutorial, then Castle mission 701. The Castle rows need a server restart before the run (patches apply once at load).

The DU-UAT rows live inside the Cellblock and Castle checklists; they are gathered here so you can report them together.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| T30.1 | At step 3563, right-click Col. Marsh, page to the last screen of 3999 (Tau'ri) or 5023 (Jaffa), press Done | Step advances to 3564; Marsh's indicator clears; the Preparation terminal gets the Livewire cursor. | Passed 2026-09-26 (#826) |
| T30.2 | Start 4001 (Tau'ri) or 5022 (Jaffa) and close it on screen one with X | Mission 641 is accepted as if you had paged to the end. | Passed 2026-09-26 |
| T30.3 | Close dialog 2299 on screen one with X | 2298 shows, 639 is accepted and 638 completes. | Passed 2026-09-26 |
| T30.4 | Look at blurbs 2305, 4000 and 2518 | No Accept, Decline or More Info; only the X. | Passed 2026-09-26 |
| T30.5 | Look at 2516 and 5859 | No buttons. | Passed 2026-09-26 |
| T30.6 | Close dialog 2309 | No buttons; nothing else happens. | |
| T31 | Watch the Straegis aftermath | 2516 appears, stays readable for at least 15 seconds, then 5859 replaces it; no mission changes from closing either. | The button-less dialogs passed 2026-09-26; the new dwell needs a live recheck (#1721) |
| T32 | Ride the rings, enter the Mess Hall, enter Hallway05 | Three chat lines from "Col. Marsh", no window, nothing interrupts you. | Lines 1-2 passed 2026-09-26; line 3 fixed in #826, re-test it (K10) |
| M1b-a | Server restarted. As a Human, talk to Gerschon | 2573 shows Next on screens 1-6 and Accept plus Decline only on screen 7; Accept starts 701. | Quirk, not a defect: the final screen shows Next and Previous instead of Done |
| M1b-b | As a Jaffa, the same for 5861 | Accept and Decline only on screen 8; the Moh'katan radio call 5862 follows the accept. | |
| M1b-c | Page 2576 to screen 5, press Take Missions | 701 completes; 702 and 703 arrive. | Done sits beside Take Missions and sends nothing |
| M1b-d | Open 2576 and close it early with X | Nothing is granted, no error; Copplemann can be clicked again. | |
| DU-08 | Let one dialog evict another (T31) | The evicted dialog's close is accepted quietly; no chain fires. | Seen working in the 2026-09-26 playtest (#826) |

**SigNoz:** `scope_name = 'dialog.display'` (each dialog shown, with `replaced_dialog_id`), and `body CONTAINS 'fire_dialog_choice'` for each close or button press (`button_id = -1` is a button-less close). A bark is `body CONTAINS 'Content: npc bark'`.

**Things only a human can check:** the button rows on each dialog; the bark's speaker prefix "Col. Marsh" and exact text; that no window opens for a bark; screenshots of 2572, 4001, 5862, 2584, 2580 and a bark line (requested by DU-UAT).

Source: [DU-UAT](../analysis/dialog-ui-redesign/work-packets.md#du-uat), [Cellblock guide M5 and T32](../analysis/castle-cellblock-rebuild/uat-guide.md#milestone-m5--dialog-chrome-du-02a), [Castle M1b](../analysis/castle-rebuild/README.md#validation-and-uat-gates), PR #826.

## Castle Cellblock tutorial

The first zone: the stasis room, Prisoner 329, Col. Marsh's briefing and escort, the cure, the hallway fights, the Straegis scene, the Armory and the exit to Castle.

**Status:** Partly works. The chains are merged; several effects are inert (K7) and some items are known gaps (K8, K9, K11). The 2026-09-26 dialog-UI playtest ran two Cellblock passes and recorded only the dialog rows (PR #826); the other scenarios have no recorded result. The 2026-10-21 colo player run (Cellblock to Castle, character with GM access) confirmed the server half of the rows tagged above; no client telemetry exists for it, so every visual column stays pending.

**Prerequisites:** two fresh characters, one **Jaffa** and one **non-Jaffa Tau'ri**. There is no mission reset: delete the character at character-select to start over. Useful GM commands: `/gmgotoxyz`, `/gmgotolocation Castle_CellBlock <x> <y> <z>` (`0 0 0` lands on the new-character start, #993), `/gmmissionassign <id> 1`, `/gmmissionadvance <missionId> <stepId>`, `/gmkilltarget <entityId>` (select the NPC first; the stock client sends `-1` and the server uses your selection); to survive a fight, `/gmsethealthmax <n> 0` then `/gmsethealth <n> 0`.

Relog checks are part of almost every scenario: the full guide says what must come back after each relog.

Rows CB1-CB7 are the Cellblock continuation: server-side content added after the T rows (relog restores, an ambient cast, two optional missions, a barracks bark, cover tests). The campaign proved them with server tests only; the owner has run none of them in the client, so each is `UNTESTED`. Keep the T rows as they are.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| T25 | New character (run once as a Goa'uld too): read the chat; find the Prison Boot Control prop by the spawn; walk away and keep pushing; right-click the prop; lose, retry, then win Livewire. Relog before and after the win. Never run: lab gate BL-U1 | One hold line on load, and you cannot leave the spawn point (snapped back about twice a second at most, the line repeats at most every 5 s). Right-click opens Livewire; a win says "The prison boot unlocks. You can move again." and frees you. Relog before the win holds you again; after it, nothing. Mission 689 is hidden: no mission toast, sound, tracker entry or journal flash (#715). Full steps: [Cellblock guide T25](../analysis/castle-cellblock-rebuild/uat-guide.md) | Record whether the right-click works while held (BL-U2). A rubber-banding feel is expected. An item named "NO ITEM NAME" is seed data **2026-10-21 colo build, server-side telemetry (SigNoz):** validated BL-U1 rows A3 (walk-off snaps: 7 `movement.hold_snap` content_hold), A6 (cancel keeps the hold, retry works), A7 (win releases, mission 689 completes), A8 (no snap after the win; chain 1048 `nothing_held`). Still pending: glow (A2, A9), hold and release text on the wire, relog while locked (A4, A10), DB mission status (A11). Hold at login (A1) is inferred from the snaps only. |
| SK1 | New character (any class), and each seeded character after a colo deploy: open the inventory, the bandolier and the ability list; press Heal Focus, Health Heal and Recuperation with nothing selected; at the first hostile (T26's guard), press Pistol Shot | The SI 3 9mm Pistol is in the first bandolier slot with a full magazine (15); abilities Pistol Shot, Strike, Heal Focus, Health Heal and Recuperation are known; each heal lands on you; the first Pistol Shot draws the holstered pistol (about 1 s), then fires; later presses fire at once. No out-of-ammo error at any point. | New 2026-10-04 (starter kit). The seeded characters restart this tutorial after every deploy (K24). Log: `event=character_created` lists `abilities` and `items`, `armed=true`. [Debug Area](#debug-area) DA-U39 to DA-U42 run the same checks at the training dummies, plus the patch-009 hotbar |
| T01/T02 | Enter the world; read the dialog; check the quest log and debuff bar | Dialog 2982 ("The last thing you remember..."); mission 622 on step 2113; Frost's body searchable, the Guard's not yet. | K7: no Stasis Sickness icon expected. Record whether one appears **2026-10-21 colo build, server-side telemetry (SigNoz):** dialog 2982 and mission 622 accepted at world entry. Server-side confirmed, visual pending. |
| T03/T04 | Search Cpl. Frost's corpse; then the NID Guard's corpse; equip the SI 3 9mm Pistol | Dialog 3995; Frost's Letter (3730) in mission inventory; mission 1360 on step 4037; then dialog 3996, the pistol in your backpack, step 80622; equipping opens the stasis door and completes 622. Human or Loyalist Jaffa (Class Start v6): the Guard search also prints four "You have learned …" lines (Pistol Shot, Strike, Heal Focus, Medical Attention: Recuperation; none for an ability the character already started with) and then opens tutorial 5882 "Equipping a Weapon", once per character; the first NPC attack afterwards opens tutorial 5883 "Combat", once. Goa'uld: the pistol and the step only. | Guard corpse may be invisible (K5). Since 2026-10-04 you already hold a starter pistol in the bandolier: the looted one goes to the backpack, and dragging either pistol into the bandolier from another container completes 622 **2026-10-21 colo build, server-side telemetry (SigNoz):** Frost and guard loot, Frost's Letter (1360) accepted, pistol granted, 622 completed with the stasis door sequence, dialogs 3995, 3996, 5882. Server-side confirmed, visual pending. One archetype only; the "You have learned" lines are not evidenced. |
| T05/T06 | Cross into Region2; right-click Prisoner 329; pick "Free Prisoner 329". Relog on steps 2114 and 2115, and click again. Once per archetype | 638 accepted exactly once; exactly one topic before and after each relog: Tau'ri dialog 2300, Jaffa dialog 5021 ("My symbiote will cure me..."). Advances to 2115. | Restore chains 1026/1027 rebind the topic on login while 638 is active. Two topics, no dialog after a verified click, or the other archetype's line is a fail. The "uncomfotable" typo is 2009 data **2026-10-21 colo build, server-side telemetry (SigNoz):** 638 accepted once, dialog 2300 (Tau'ri path). Server-side confirmed, visual pending. Jaffa path and the relogs not run. |
| T07 | Win Livewire on the cell-door button; relog on step 2116; talk to 329 again; agree. Also retry after a timed-out Livewire round | Step 2116, the cell door opens; follow-up 2299 (Tau'ri) or 5020 (Jaffa); blurb 2298; 638 completes; 639 accepted. After timeout, the step-2114 prisoner topic works again, including after relog. | A verified click that reaches the server without a dialog is a fail **2026-10-21 colo build, server-side telemetry (SigNoz):** Livewire victory (a cancel first, then a win), dialogs 2299/2298, 639 accepted. Server-side confirmed, visual pending. Cell door opening and the timeout retry not seen. |
| T26 | Walk into Region8 | The NID guard turns aggressive and comes at you without being shot. | |
| T08 | Pick up the Ambernol vial; take cover behind the med-station desk; kill the drone. Run twice: cover first, then kill first | The TakeCoverIndicator shows on pickup and hides in cover; step 2144 needs **both** objectives before advancing to 2343. | K8: the second checkbox may not tick. 639 completing outright is a hard fail |
| T09 | Use the Ambernol Vial from mission inventory; relog | Exactly one vial consumed; 639 completes; 640 accepted; blurb 2305. After the relog, Stasis Sickness is not re-launched. | K7: no visible debuff change **2026-10-21 colo build, server-side telemetry (SigNoz):** vial picked up, cure applied, 639 completed, 640 accepted. Server-side confirmed, visual pending. Relog not run. |
| T10 | Win Livewire on the ring switch; right-click it again | Blurb 2305 exactly once; you ring to the Preparation floor; 640 completes; Marsh gets his indicator. | **2026-10-21 colo build, server-side telemetry (SigNoz):** Livewire victory on the ring switch, Ring1 to Ring2 teleport, 641 accepted. Server-side confirmed, visual pending. Blurb 2305 once and Marsh's indicator not evidenced. |
| T11/T12 | Talk to Marsh; accept; take the P90 from the locker; equip it; talk again. Once per archetype | Exactly one briefing (4001 Tau'ri, 5022 Jaffa); 641 accepted; blurb 4000 once; SMG in the backpack; Marsh not talkable until you equip; then 3999/5023 and step 3564. | A second P90 from the locker is a fail **2026-10-21 colo build, server-side telemetry (SigNoz):** 641 accepted, P90 granted, dialogs 4001/3999/4000. Server-side confirmed, visual pending. |
| T13 | Win Livewire on the Preparation terminal | Dialog 3998; 641 completes; 680 accepted on step 2344; the ring switch lights up. | No accept blurb on 680 is correct **2026-10-21 colo build, server-side telemetry (SigNoz):** terminal Livewire victory, dialog 3998, 680 accepted. Server-side confirmed, visual pending. |
| T27 | Talk to Marsh on step 2344 | Dialog 2309, three screens, speaker "Col. Marsh". | Earlier Marsh dialogs may show a blank speaker label (seed data) |
| T28 | Ride the rings to region 3; look for Marsh at once; walk the topside route | 680 advances to 2345; Marsh appears beside you, follows, keeps pace and paths around geometry. | Highest-risk scenario: Marsh may be invisible (K5); relogging leaves him behind (K11) |
| T32 | See [Dialog UI](#dialog-ui) | | |
| T14 | Enter Region9, then the Mess Hall; kill both guards | 680 completes and hidden controller 681 is accepted on entry; the second kill completes 681 and accepts 682. | Verify 681 is absent from the quest log and tracker; use server evidence for its acceptance and completion. **2026-10-21 colo build, server-side telemetry (SigNoz):** 680 through 687 accepted in order (hidden controllers 681-686 logged). Server-side confirmed, visual pending. Absence from the quest log and tracker not checked. |
| T15 | Kill Hallway01-04 and both Hallway05 guards | Each hidden controller mission (682-686) completes on its guard and accepts the next, exactly once, with no mission toast, tracker entry or objective popup (#715). | **2026-10-21 colo build, server-side telemetry (SigNoz):** 681 to 686 chain accepted and completed in order, 20:24:31 to 20:29:57. Server-side confirmed, visual pending. |
| T15b | With 681 active, kill Mess Hall guard 2, then pull and kill Hallway01's guard, then Mess Hall guard 1; carry on through the hallways | 681 completes, 682 is accepted **and completes at once**, 683 is accepted; the rest of the chain and the Straegis scene play as normal. No mission is accepted twice. | New 2026-09-28 (the playtest soft-lock). Log: `chain_id=1184` |
| T15c | Die near the Mess Hall; let the Defeat Window time out | You come back at Level 7: Ring Transporters (the nearest respawner), not the Stasis Chamber. | New 2026-09-28. Log: `reason=respawner_id_zero` or `respawner_id_unset`, `respawner_id=5` **2026-10-21 colo build, server-side telemetry (SigNoz):** two deaths, each revived at "Level 7: Ring Transporters" 2-5 s later. Server-side confirmed, visual pending. The Defeat Window timeout path is not evidenced. |
| T29 | Flank a Mess Hall or Hallway05 guard that holds cover (fire from long range, then circle wide) | Server evidence shows objective 2725 (or 2731) completing; the hidden controller sends no client objective update, and the mission still needs the kills. | May be unreachable: if guards never take cover, record "flank not exercisable" |
| T16/T17 | Kill the last Hallway05 guard; do not move; time it; relog afterwards | t=0: Matinee 1751 plays and Marsh vanishes; ~10.1 s: dialog 2516; ~26.1 s: blurb 5859; 687 accepted. After the relog nothing replays and Marsh stays gone. | Camera-only scene (no creature). Report a broken camera explicitly **2026-10-21 colo build, server-side telemetry (SigNoz):** Matinee 1751, Marsh despawn, dialog 2516, 687 accepted. Server-side confirmed, visual pending. Camera, timings (10.1 s, 26.1 s) and the relog not checked. |
| T18/T19 | Search the wooden crate; Loot All; right-click it again; kill the three barracks guards. Once per archetype | One reward per class (Class Start v6), each with one "You have learned …" line: Soldier 2517, SK37 LMG and Armored BDU Jacket, Quick Burst; Commando 3942, the six stealth-suit items, Stealth I; Scientist 4408, Deployment Belt and jacket, Battlefield Heal; Archaeologist 4409, Hologram Emitter and jacket, Reveal Mini-Games; Loyalist Jaffa 3943, Standard Chestplate and Serpent Staff, Staff Swing. Goa'uld: 3942 and the Commando's items, no ability. The step advances when the window opens. The second click says it is empty. The third kill completes 687 and accepts 688. | Changed 2026-09-28: a loot window, not a straight grant. Changed 2026-10-05: five class rewards and a free signature ability. Another class's set, a second roll (also after a relog) or a second "You have learned" line is a fail. Full steps: [Cellblock UAT guide](../analysis/castle-cellblock-rebuild/uat-guide.md), T18/T19 |
| T20 | Read the 688 prompt; use the terminal; use the Armory ring switch | Blurb 2518 once; the terminal advances to 80688 (688 must **not** complete here); the switch completes 688 and moves you to Castle. | No ring animation on this exit is deliberate **2026-10-21 colo build, server-side telemetry (SigNoz):** 688 step "Use the ring transport to escape", dialog 2518, chain 1109 completes 688 and sends you to Castle. Server-side confirmed, visual pending. The tester asked for the ring animation before the load; see Observed gaps. |
| T21/T22 | Arrive in Castle; open the quest log; find Sgt. Gerschon; check your appearance | You land on the ring platform near Gerschon; 1360 still active; Frost's Letter still in mission inventory; no appearance corruption. | **2026-10-21 colo build, server-side telemetry (SigNoz):** cross-world travel to Castle (space 65555 destroyed), 1360 restored active, region Castle.ArmoryRingDropZone fired. Server-side confirmed, visual pending. Gerschon, Frost's Letter in the bag and appearance not checked. |
| T23 | Relog at every step boundary above | Each restore chain repaints what it should; no one-shot cinematic or blurb replays on login. | The full restore table is in the guide |
| T30, T31 | See [Dialog UI](#dialog-ui) | | |
| CB1 | Relog at 638 step 2114 (Human and Jaffa), 2115, 2116, then 639 steps 2144 and 2145; use the named object on the first press. Continuation | Prisoner 329 offers his dialog, the `329_CellDoorButton` panel opens, the med station answers, the drone is armed again and the vial can be picked up, each on the first press after relog. Detail: [CB-U03](../analysis/cellblock-continuation/owner-lab-checklist.md#cb-u03--relog-restores-chains-1026-1028-1036-1037) | Restore chains 1026-1028, 1036, 1037. UNTESTED: owner lab not run |
| CB2 | Walk east after Prisoner 329 to the two Op-CORE prisoners; enter Region2 during 639 step 2117; leave and re-enter; relog; use a second client. Continuation | Two friendly stationary `Op-CORE Soldier` NPCs; one bark (chain 11010) once per player; no repeat on re-entry; the second client sees both NPCs but only the crossing player gets the line. Detail: [CB-U08](../analysis/cellblock-continuation/owner-lab-checklist.md#cb-u08--ambient-cast-spawns-520-521-chain-11010) | Spawns 520 and 521. UNTESTED: owner lab not run |
| CB3 | After 638, click Prisoner 329 for *The Remaining Pods* (62050); repeat the click; relog; report to Col. Marsh; abandon on a second character; skip it. Human and Jaffa. Continuation | The offer is there on the first press; one dialog (60150) closes cleanly; the journal shows the step; nothing doubles; Marsh's normal briefing (4001 or 5022) is unchanged; no reward. Detail: [CB-U10](../analysis/cellblock-continuation/owner-lab-checklist.md#cb-u10--mission-62050-in-the-native-client-after-w3-int) | Zero-reward, itemless. UNTESTED: owner lab not run |
| CB4 | Reach mission 687; walk into the barracks before and after step 2355; leave and re-enter; relog. Continuation | No line during 2354. One line, "NID Guard: Intruder in the barracks! ...", once during 2355; no repeat; no extra guard; no line after 687 completes. Detail: [CB-U11](../analysis/cellblock-continuation/owner-lab-checklist.md#cb-u11--barracks-alarm-bark-chain-11020) | Chain 11020. UNTESTED: owner lab not run |
| CB5 | Pull the Mess Hall and Hallway05 guards, hold in front, then step around. Continuation | A guard holds cover while you are in front and leaves it when flanked; objectives 2725 and 2731 complete on the kills; no guard runs through a wall. Detail: [CB-U05](../analysis/cellblock-continuation/owner-lab-checklist.md#cb-u05--flank-and-cover-mess-hall-hallway05) | Extends T29. UNTESTED: owner lab not run |
| CB6 | Time a fresh Human and a fresh Loyalist Jaffa from the stasis pod to the 688 exit, skipping the optional stories; then time the optional beats alone. Continuation | Core run 30-45 minutes; the two optional beats together at most 10 minutes (O14-14). Detail: [CB-U09](../analysis/cellblock-continuation/owner-lab-checklist.md#cb-u09--core-run-pacing-after-w3-int) | No pacing number exists yet. UNTESTED: owner lab not run |
| CB7 | After 638, click an Op-CORE prisoner for *Before the Patrol Returns* (62060); choose to hide the prisoners or jam the panel; click again; relog; abandon; skip. Human and Jaffa. Continuation | **New Cimmeria content, not 2009 content.** One dialog (60151); no item on accept; exactly one branch pays two Health Slappacks (item 2893) once; the panel does not open the 638 Livewire; the core route is unchanged. Detail: [CB-U12](../analysis/cellblock-continuation/owner-lab-checklist.md#cb-u12--before-the-patrol-returns-in-the-native-client-after-w5-int) | `CIMMERIA_AUTHORING`; the owner can veto it. UNTESTED: owner lab not run **2026-10-21 colo build, server-side telemetry (SigNoz):** 62060 accepted, objective 62062 completed, 2 Health Slappacks granted, dialog 60151. Server-side confirmed, visual pending. The tester saw no speaker portrait and a client syntax error on 60151. Hide/jam branch choice, relog, abandon not evidenced. |

**Observed gaps (2026-10-21 colo run, not validated rows):**

- No client telemetry for the run (`cimmeria-client` sent nothing), so camera snaps, UI and audio are unchecked.
- The session ended by `inactivity_timeout` (71 retransmits, the client stopped acking), not by a logoff. Position was persisted.
- No ring animation plays before the zone load on the Cellblock-to-Castle exit (T20); it needs a client map patch (see the ring transport section).
- Effect 644 "LMG Auto Attack Damage" (ability 582) is inert (`effect_inert`): multi-shot weapons (P90, LMG) apply one damage (K7).

**SigNoz:** every scenario in the guide names its evidence as a log string (for example `Content: accepting mission` with `mission_id=622`); those rows reach SigNoz too, so search `body CONTAINS '<string>'` around the time. Chain matching is `scope_name = 'content.resolve'`. For an invisible entity: `scope_name = 'aoi.cinematic_hold'` (did the first-login hold arm and release), `scope_name = 'aoi.create_emit'` filtered to the entity id, and `scope_name = 'mercury.retransmit'` over the first 75 s.

**Things only a human can check:** whether any icon appears for Prison Boot and Stasis Sickness (T25, T01, T09); whether the Prison Boot Control prop renders with its nameplate and glow, and whether the right-click works while you are held (T25); speaker labels (T27); Marsh's visibility and pathing (T28); the Straegis camera (T16); objective checkboxes (T08); appearance after the Castle transfer (T21).

Source: [Castle Cellblock UAT guide](../analysis/castle-cellblock-rebuild/uat-guide.md) (full preconditions, "Must NOT happen" lists and relog checks for every scenario, and its own results table).

## Castle (world 8)

Castle, from the ring-platform arrival: respawn checkpoints, missions 701-708 (Gerschon, Copplemann, Zuritska, Romney, the Communications room, the Throne Room) and the stargate to Harset.

**Status:** Partly works. All packets CA00-CA10 merged; every coordinate (the four respawn checkpoints, the Op-Core respawner, the Armory prefab and the comms room) is a reconstruction, so a bad spot is expected and worth reporting.

**Prerequisites:** a character arriving from the Cellblock with mission 688 complete and 1360 active (or GM travel). One Human and one Jaffa for B2 and B18. Two players for B20.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| B1 | Die once at each of the four Castle checkpoints | You respawn on real ground, not at the origin or under the floor. | Coordinates provisional |
| B2 | Before talking, look at Gerschon | A "!" over him. Human: indicator 2573; Jaffa: 5861. | |
| B3 | Accept 701; talk to Gerschon again | 701 is accepted exactly once. | |
| B4 | Follow Copplemann's step | The step advances with no wave spawning. | |
| B5 | Win the Livewire terminal | 2575 shows once; 2576 completes 701 and accepts 702 and 703. | See Dialog UI M1b-c/d for the buttons |
| B6 | Relog anywhere in B2-B5 | The right indicator re-shows for the current step. | |
| B7 | Go to the Interrogation Block (`Castle_Zuritska_Cell`, 268.0 / 66.79 / 1042.59) | Zuritska (male) and Romney both exist for every player. | |
| B8 | Free Zuritska | 702 completes once. | |
| B9 | Kill Romney | 703 completes. | |
| B10 | Kill a hostile Castle mob; wait | It respawns after about 120 s. | |
| B10a | Stay in view while the B10 mob respawns; then auto-target it (Tab / auto-shoot) | It stands up at its post, not lying or floating on the floor, and auto-targeting picks it. | Lying on the floor = the respawn re-create did not reach you; `.bug respawn pose` next to it |
| B10b | Die and respawn in Castle (any checkpoint); press two hotbar abilities; look at the health and focus bars | Both abilities fire and the bars are full. | Dead hotbar after a respawn was the 2026-09-28 playtest bug |
| B10c | As a GM, die and respawn in Castle; then use a GM `/` command | You are still a GM: the `/` command works. | GM only |
| B11 | Walk into the Interrogation Block | Fires 702 step 2402. | Region boxes have ceilings: report the spot if one does not fire |
| B12 | Take Zuritska to the Communications room (Level 5), or enter the region | She follows there, or the step advances on region entry. | Comms-room placement provisional |
| B13 | Win the Communications terminal's Livewire; deliver | Grants 5029 exactly once; delivery starts 706. | |
| B14 | Walk into the ThroneRoom | Advances 2411. | |
| B15 | Use the Access Panel | Completes 706. | |
| B16 | Trigger the surrender or the panel diagnosis | The crystal is revealed. | |
| B17 | At Bravo or Muelbach (the bunker above Bravo), take the crystal | Grants 2790 exactly once. | |
| B18 | Report in: Human to Marsh, Jaffa to Moh'katan | Only your faction's NPC accepts it, never both. | |
| B19 | Win the DHD Livewire; open the DHD list; dial Harset | Harset appears in the list at once, without a relog; the gate opens about 4 s after dialling. | |
| B19a | Relog; open the DHD | Harset is still listed. | Missing after relog = the address was not saved |
| B20 | Two players on different steps of 701-708 | Neither disturbs the other's indicators, actors or steps; a second player on step 2417 can still click Marsh after the first reports in. | Two players |
| B21 | With 703 active, find the chest in the guard post room before the Interrogation Block (350, 70.38, 997); right-click it; Loot All; right-click again; relog and right-click again. Once as a Jaffa, once as anyone else | A loot window: an SGHC 6 SMG (non-Jaffa) or a Serpent Staff (Jaffa), 2-3 Health Slappacks, two Focus Heals and 25-75 naquadah; the chest stays standing. Every later click, including after the relog or a death, says "You have already taken everything from this." Without 703 active a click says there is nothing for you. | New 2026-09-28 (D-CA21). A loot window on a live object is not client-confirmed yet (K22). Log: `event=loot.container_opened`, `container_key=Castle_PreRomneyChest` |
| B22 | Kill the three guards of that post, the guard by the hall door and the north patrol pair; loot them | Naquadah about half the time and a Health Slappack about three kills in ten. | New 2026-09-28 (D-CA22): loot table 7 on these six spawns only |

**SigNoz:** mission chain matches are `scope_name = 'content.resolve'`; a failed address grant logs `reason` starting `grant_address_`; a gate arrival refused off-mesh logs `arrival_unrecoverable_off_mesh`. Anchor each report on a `.bug` bookmark.

**Things only a human can check:** every provisional coordinate (B1, B7, B12); the "!" indicator (B2); the gate's 4 s timing and crossing animation (B19).

Source: [zone operator guide, runbook B](../analysis/zone-restoration-operator-guide.md#b-castle-world-8-ring-platform-build-current-main-all-of-ca00-ca10-merged) and the [Castle ledger's milestones](../analysis/castle-rebuild/README.md#validation-and-uat-gates).

## Castle population

Ambient Castle NPCs added on top of the missions: Op-CORE marines in the Armory, the infirmary and the courtyard, prisoners in the Interrogation Block, Praxis Jaffa at Checkpoint Alpha, and 36 more NID guards and drones at levels 1-4, some on patrol. Every Castle hostile now drops loot sometimes (naquadah, a Health Slappack, a Focus Heal, now and then a Mark III stimpack, tier-1 crafting components).

**Status:** Ready. Seed only; every position was checked against the Castle navmesh, but none has been walked in the client yet, so a guard inside a wall or a table is worth reporting.

**Prerequisites:** a character in Castle, or GM travel (`.gotolocation Castle <x> <y> <z>`, positions in the ledger). Run it alongside [Castle (world 8)](#castle-world-8): CP3, CP5, CP8, CP10 and CP12 check that the new guards never interrupt a mission conversation.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| CP1 | Arrive in the Armory by the ring | Four armed marines at the weapon lockers and one unarmed marine, all named "Op-CORE Soldier"; two of the armed ones take a few steps now and then. Nobody stands on the ring pad. | |
| CP2 | Right-click a marine | No attack starts; nothing else happens. | Ambient NPCs carry no dialog |
| CP3 | Talk to Gerschon and accept 701 | No hostile interrupts the conversation. | |
| CP4 | Walk west out of the Armory hall | A three-guard post at the top of Copplemann's corridor, levels 4, 3 and 2. Shooting one pulls that post, not the patrols further west. | |
| CP5 | Reach Copplemann | Three dead Op-CORE soldiers around her. Talking to her and the Livewire are never interrupted, even after the post respawns (120 s). | Invisible corpse: K5 |
| CP6 | Go to the south end of that corridor; die and respawn at the Op-Core Triage checkpoint | Ogilvie, a female Castle Medic and an unarmed marine. Nothing shoots you on respawn. | |
| CP7 | Walk the corridor north and the west hall | Two pairs of guards walking side by side and pausing at each end; a drone patrolling outside the Interrogation Block. | |
| CP8 | Enter the Interrogation Block; free Zuritska | Two guards beside Romney; four prisoners behind cell doors. Freeing Zuritska does not pull Romney's guards. | |
| CP9 | Visit the Symbiote Chamber | Two guards and a drone hold position and fire. | Stationary by design |
| CP10 | Escort Zuritska to the Communications room | Two guards in the antechamber before it; nothing aggroes in the room, at the terminal or while you talk to Zuritska. | |
| CP11 | Walk from the Comms level to the Throne Room | Three guard posts and a patrol pair on the way. | |
| CP12 | In the Throne Room use the Access Panel; die and respawn at the Throne checkpoint | Four guards between the pillars; the panel and the respawn point are out of their reach. | |
| CP13 | Go to the Front Courtyard and look down the slope east of the barricade (`.gotolocation Castle 520 27 630`) | Sgt. Stanton and four marines on the slope, shooting at the drone `Castle_PRU4` about 20-28 u away, and the drone shooting back. | K20 |
| CP14 | Cross the west of the outdoor field | Three "Exterior NID Guard" by the rock (levels 4, 3, 2) and a drone circling it. | |
| CP15 | Go to Muelbach's bunker | Two guards on the approach; two in the room past Muelbach. | |
| CP16 | Reach Checkpoint Alpha; die and respawn there | One Praxis Jaffa at the back of the room. Nothing shoots you on respawn. The three standoff Jaffa are at the foot of the north-east ramp (CP19). | K20 |
| CP17 | Kill about ten ordinary Castle guards and loot each corpse | Roughly three in ten leave no loot cursor; the rest hold naquadah, sometimes a Health Slappack TC1 or a Focus Heal Consumable, occasionally an Integrated Circuit or a Protein Complex, rarely a Mark III stimpack. Nothing is in every corpse. Every looted consumable works on the first click (a heal while hurt, a stimpack's timed buff). | |
| CP18 | Kill a few drones, a level-4 guard and Romney, Muelbach or a Bravo officer | Drones drop only an Integrated Circuit or a Wave Guide, about half drop nothing. Veterans drop more often, more naquadah, and a stimpack about 1 in 9. Romney and the Bravo officers still grant their mission item exactly once. | Mission 703 / 708 on the right step |
| CP19 | Walk to the foot of the north-east ramp below Checkpoint Alpha (`.gotolocation Castle 890 31 528`) and watch until one side dies | Three Praxis Jaffa fighting `Castle_NidGuard7`; hits land both ways (health bars drop on the target frame, hit effects play on the NPC hit). The loser falls as a corpse and respawns about 120 s later, and the fight restarts while you are in view. Nobody attacks you; right-clicking a Jaffa starts no attack. | K20. Report whether NPC-on-NPC hit effects and health bars show |
| CP20 | In the courtyard fight (CP13), let a marine kill the drone; then shoot the next drone yourself and land the last shot | The corpse the marine killed has no loot cursor and you get no XP. The one you killed rolls loot (CP18) and pays XP. | K20 |

**SigNoz:** a guard engaging logs target `npc_ai.aggro`, `event = acquired`, with its spawn `tag` (`Castle_Pop_*`), `cause` (proximity, damage or assist) and `npc_to_target`; anchor each report on a `.bug` bookmark. In the standoff (CP13, CP19, CP20) the same row carries `target_kind = npc`, `target_tag`, `npc_faction` and `target_faction`; a standoff NPC that did not engage a guard it could see logs `npc_ai.aggro_scan`, `event = npc_candidate_rejected`, with the `reason`; and a kill a friendly landed logs `loot.drop`, `event = skipped`, `reason = npc_only_kill`.

**Things only a human can check:** every placement (nobody inside a wall, a locker or a table), the headings, the medic's female body and the soldiers' faces, and the level numbers on the target frame.

Source: [castle-population ledger](../analysis/castle-population/README.md#uat-checklist).

## Castle continuation

The continuation campaign's server-built content: the 1520 and 1521 symbiote missions, the hub quartermaster and barks, seven authored side stories (`medical_q1`, `medical_q2`, `defense_q1`, `defense_q3`, `return_q1`, `return_q2`, `repeatable_q1`), mission 567's Castle leg and the 1521 implant chain. Replay and live-DB tests cover the server side; nothing in it has been seen in a client.

**Status:** UATPending. Every row is unrun, because the campaign ran without the lab (D-CA11). Exception: hub quartermaster S1 (end-uat.md) is server-side confirmed 2026-10-21 (colo build, server-side telemetry (SigNoz)): interact resolved Castle_Quartermaster as a Vendor and `vendor: store opened` logged buy_count 19, 29 s after the Armory arrival. The window itself is visual, pending. S2-S5 (buy, sell, buyback, too-far refusal) were never exercised and stay pending. The row lives in end-uat.md, which this change does not edit. Mission 567's Castle leg and its Harset turn-in ship enabled (FZ-12); run row FZ-U1 for the full path.

**FZ-U1: mission 567 full path (lab, owner-approved).** On a server built from the merged branch, with a fresh character who has completed 701 and 703:

1. In Castle, Copplemann offers 567. Accept it: the mission tracker shows 567 at step 2000.
2. Click the file cabinet: dialog 10733 plays, item 2698 "Romney's Files" appears in the bag, and the step becomes 2012. Click it again: dialog 10734, no second item.
3. Leave Castle through the gate to Harset: the step becomes 4039.
4. In the Harset Command Center, Copplemann shows the turn-in mark. Talk to him: dialog 2044 plays, 2698 leaves the bag, and 567 completes.
5. Relog at step 4039 in the Command Center: the turn-in mark comes back (chain 6504).

Each step needs a screenshot and the matching server log row (`mission`, `content` targets).

**Prerequisites and steps:** the full row list, the character setup and the expected results are in the [Castle end-UAT checklist](../analysis/castle-continuation/uat/end-uat.md). Run it on a Castle build restarted with the CS-01b recipe; the [campaign README](../analysis/castle-continuation/README.md#closeout-state-cs-07a-2026-10-18) lists what is tested, what never was, and the open seal items.

Source: [Castle continuation ledger](../analysis/castle-continuation/README.md).

## Harset

Harset (world 57) and its interiors (Command Center 68, Market 69, Storage Room 70): gate arrival, rings, doors, respawners, populated NPCs and regions.

**Status:** Partly works. Travel, combat and population are merged, and the best-guess placements merged in #717. Every placement is an estimate from map data, so mismatches are expected and useful. World 57 runs an advisory navmesh. Mission chains beyond the first few are not written yet.

**Prerequisites:** a character holding Harset's gate address (win the Castle DHD Livewire, [Castle](#castle-world-8) B19). C6.4 and C6.5 need an **ordinary non-GM account**. For placement corrections, stand on the right spot on foot and type `.bug pin <what it is>`.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| C1.1 | Log in on Harset | Nothing from the Cellblock fires (no stray icons, dialogs or objectives). | |
| C1.2 | Right-click a ring switch | A list of four destinations; it does not teleport by itself. | |
| C1.3 | Pick a destination | You arrive on that pad within about 90 s. | An off-mesh pad should abort and leave you where you stood, not freeze you |
| C1.4 | Walk into the Command Center door | You arrive in the Command Center. | |
| C1.5 | Click the Harset DHD | The DHD window opens with the local point-of-origin glyph. | |
| C1.6 | Kill a seeded guard or mob; wait | It respawns in about 30 s. Guards, lieutenants, Petbe and Anat stand still. | |
| C4.1 | Dial an address you do not know | Refused with a client-visible error. | |
| C4.4 | Dial Harset from the Castle DHD; walk into the gate | You land on the gate dais at about (-0.08, -67.27, 38.01), facing down the plaza, standing on the floor. You can walk off at once and are not sent back through the gate. | Current behaviour after NA29. C4.2, C4.2a and C4.3 in the source describe older builds |
| C5.2 | Die once on the plaza | Respawn at about (-8.0, -68.99, 34.0) on the plaza floor. | Guessed placement |
| C5.3 | Die once in the Market and once in the Storage Room | Market about (48.0, 3.61, 78.0); Storage about (50.0, 0.0, 44.0). | Market has no navmesh (MEDIUM) |
| C5.4 | Walk back through the Command Center north door | You arrive at the Harset north door (about (0, -67.6, -231)) and are not bounced back. | |
| C5.5 | Use each of the five ring switches | All five arrive on a real platform. | The navmesh, not the rows, is believed wrong |
| C5.6 | In the Command Center, find Ba'al, the Royal Guard and symbiote tank, Moh'katan, Marsh, Copplemann, Blackstock, Nerus, Opheltes, Athena | Each stands on the floor facing a sensible way. | Blackstock, Opheltes and Athena are LOW confidence |
| C5.7 | In world 57, find Hansen, Jacobs, Lo'rak, the two Former-Ra Jaffa, the Suspicious Jaffa, the SecondBug and ThirdBug baskets, the three shield towers and Shield Controls, the Bank anchor, the Storage Lo'taur and the Petbe quarters search object | Each is at its landmark and clickable. | Shield Controls is the weakest row |
| C5.8 | Walk into each named region (Jaffa Zone, OP-CORE Zone, Bank, Petbe quarters, three shield towers, Shield Controls, the Lab, Marketplace and Storage interiors) | Entering fires the region. | |
| C5.9 | Anywhere a spot is wrong: stand on the right spot on foot, `.bug pin <what>` | The pin records your position and nearby entities. | A spot you cannot walk to is not a valid pin |
| C5.10 | In the doorway that loads the Market, `.bug pin market door`; repeat inside the Market and for the Storage Room both ways | Two doorway coordinates. | These door pairs are unplaced (no evidence); your pins place them |
| C6.1 | Shoot a plaza guard from its side or back beyond about 30 units; strafe | It turns to face you within about 2 s and keeps turning. | `.bug guard not turning` next to it |
| C6.2 | Aggro a gate-side sentry from inside 30 units with a clear view | It shoots back. | |
| C6.3 | Die, respawn, then use a ring switch and the Command Center door | Both still work after the respawn. | |
| C6.4 | **Non-GM account:** walk (no GM travel) east across the plaza and on to the Command Center door | You reach the door on foot without being yanked back. | Worthless from a GM account: the gate is warn-only for GMs |
| C6.5 | Same non-GM character: ring out and back, then die and respawn | Rings still arrive; the respawn leaves you somewhere you can walk away from. | |
| FZ-U2 | Finish Castle 708 so 1664 is granted; travel to Harset. Find Sgt. Kaerlia by the gate (about (-5, -68.95, 30)), click her; then find the Command Center door control and click it; in the Command Center, click Col. Marsh, then Moh'katan (on a second run, the other order); relog once on each step; on a second character, abandon 1664 on each step, including once after reporting to only one of the two; on a Human with 1361 not active, watch Marsh before and after 1664 ends | Kaerlia has a name plate, faces somewhere sensible and shows a mission cue; her click opens her dialog and the journal moves to "Make your way to the Command Center". The door control shows a use cursor, and its click takes you into the Command Center with the journal on "Report for debriefing". Marsh and Moh'katan each show a mission cue; each click puts that NPC's line in chat and ticks one objective, either order works, and the second report completes 1664. Clicking an NPC you already reported to, before the second report, gives nothing new. A relog mid-5226 brings back the cue only on the NPC you have not reported to. A Human with 1361 not active sees Marsh's "?" offer again right after 1664 completes, and after an abandon at 5226 made while standing in the Command Center (abandoned elsewhere, it returns when you next enter the Command Center). A relog keeps the cue on whoever is next. After an abandon every 1664 cue is gone (including the debrief cues), Kaerlia says "Keep moving..." and 1664 is not offered again. | Built, replay-tested, never run on a client. The door control position is a guess: `.bug pin cmd door control` on the real panel. The two debrief lines are provisional text (D-FZ15). "1664 is not offered again" is option P0, the orchestrator's call (O18-02a), made 2026-10-19 under the owner's delegation and reversible by the owner; if the owner picks P3, a re-offer is expected instead |

**SigNoz:** `movement.validation` rows with `reason = "navmesh"` for C6.4 snap-backs; the boot line `reason = "navmesh_mode_summary"` for world 57 must read `navmesh_mode = advisory`; a C1.3 hang may show `arrival_unrecoverable`; C6.3 should show `respawn: re-registered client-hinted regions after reanchor` followed by `region_hint` lines, and `no_region_hints_since_respawn` from `playtest.friction` means the fix did not take.

**Things only a human can check:** every guessed position and facing (C5); whether you can walk away from each arrival (C4.4, C5); guards turning (C6.1).

Source: [zone operator guide, runbook C](../analysis/zone-restoration-operator-guide.md#c-harset-worlds-57-68-69-70), the [placement ledger](../analysis/harset-rebuild/placements/README.md) and the [Harset session-4 resume](../analysis/harset-rebuild/handoffs/session-4-resume.md).

## Historical cellblocks

Seven historical versions of the Castle Cellblock map (builds 43485 to 63682), each loadable as its own empty world, 1201-1207, for comparing against today's map.

**Status:** Owner UAT passed 2026-09-27: every world loads in a client with the patched files installed. Still needs client patch: the seven map folders do not ship to testers yet. The server side is merged (#831). A tester pass adds per-world detail to the README's table.

**Prerequisites:** a GM account and a client with the historical-cellblocks patch installed. Read K15 first: mixing this server with one that lacks these worlds can empty your client's world table.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| HC-1 | `.gotolocation CellBlock43` (on a build without #993, add the coordinates `-334.231 73.472 -228.026`) | The world loads; record load success, streaming of sublevels, geometry and prop differences, collision, native cover-node behaviour, unexpected current content, and any package or namespace errors. | Passed (owner, 2026-09-27). 43485 is uncooked and has no MapData; it is the likeliest to differ |
| HC-2 | Repeat HC-1 for `CellBlock55`, `CellBlock57`, `CellBlock58`, `CellBlock60`, `CellBlock62` and `CellBlock63` | Same record per world. | Passed (owner, 2026-09-27). The worlds are empty by design: no NPCs, missions or spawns |
| HC-3 | `.gotolocation Castle_CellBlock` (coordinates as in HC-1 before #993) | Back in the stock Cellblock, which behaves as before. | Passed (owner, 2026-09-27) |

Record each world in the README's table (Loads, Streams, Geometry / props, Collision, Cover nodes, Errors).

**SigNoz:** no dedicated queries are documented. Anchor each world's result on a `.bug` note, for example `.bug CellBlock43 loaded, no streaming`.

**Things only a human can check:** all of it. The recovered packages use older package versions whose loading only the client can settle.

Source: [historical-cellblocks README](../analysis/historical-cellblocks/README.md#what-the-uat-must-settle).

## Ring transport

A full ring-transporter ceremony for the Cellblock-to-Castle exit (mission 688), restored by patching the client map.

**Status:** Needs client patch. Phase 0 passed in-client on 2026-09-19. Phase 1 (the cloned ring rig at the Armory pad) is built and awaits its in-client test. Phases 2-3 are not started, so the exit is still a direct teleport (Cellblock T20). Owner-only: the patched map chunk and its install script live beside the owner's client. The step is **derived** from the README's "To test" paragraph (confirm with the campaign owner).

**Prerequisites:** the owner's client with the Phase 1 chunk installed (`Install-Phase1.ps1 rig`), a server with the sequence overrides, a GM account, something targeted.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| RT-1 | Stand at the Armory pad; `.net_seq 10187 3` | The rings rise and flash as they do at region 3 with `.net_seq 1951 3`. | Derived. If nothing happens, try `.net_seq 1951 3` at region 3 and report both results |
| RT-2 | Walk near the Armory pad | The Cellblock loads normally near the Armory. | Derived. If it fails to load, restore with `Install-Phase1.ps1 original` |

**SigNoz:** none documented. Use a `.bug` note at each attempt.

**Things only a human can check:** whether the cloned rig animates, and whether the pad looks right.

Source: [ring-transport README, Phase 1 status](../analysis/ring-transport-cellblock-castle/README.md#phase-1-status).

## GM console command parity

The legacy emulator's `.`-commands, restored on Cimmeria's dev console: search, stat readouts, grants, spawn authoring, travel and debug.

**Status:** Partly works. Many commands are registered and merged, but the campaign's milestone UAT has not run, and several legacy commands are not registered yet (`.kill`, `.revive`, `.level`, `.givetp`, `.giveitem`, `.removeitem`, `.god`, among others). Steps are **derived** from the README's milestones M1, M2, M4 and M6 and the command reference (confirm with the campaign owner). Use `.help <command>` for each command's arguments.

**Prerequisites:** a GM account, a **distinct selected player** (a second character), an observer where a step says so, and a non-GM account.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| M1-1 | `.help`, `.help searchitem`, `.searchitem <word>`, `.searchmission <word>`, `.searchtemplate <word>`, `.players` | Each answers in chat; the search results name real items, missions and templates. | Derived |
| M1-2 | Select the second player; `.info`, `.stats`, `.primarystats`, `.speedstats`, `.armorstats`, `.qrstats`, `.absorbstats`, `.stealthstats`, `.listabilities` | Readouts describe the selected player, not you. | Derived |
| M1-3 | With the second player selected, `.givecash <n>` and `.givexp <n>` | The selected player's cash or XP changes and their UI updates; you get the feedback line; an observer sees only intended updates. | Derived |
| M1-4 | As a non-GM, type any registered command | "is a GM command"; nobody sees the text. | Derived |
| M2-1 | `.spawn <templateId>`; `.savespawn` twice; `.movehere` and `.savespawn`; `.lookat`; `.seedconfirm`; `.delspawn`; `.despawn`; `.visible` off and on with an observer | The entity appears at your position and facing; `.movehere` puts it on your spot facing your way; `.lookat` turns it to you; saves only queue (`.seedpending` shows one change for the entity, not two) until `.seedconfirm`, which answers with a batch id; the observer sees visibility changes on re-entry. | Derived. On the colo the database resets on deploy (K4) |
| M4-1 | `.gotoxyz <x> <y> <z>`; `.goto <name>`; `.summon <name>`; `.gotolocation <world> <x> <y> <z>`; include a same-world, different-instance destination | Each moves the right player; `.summon` always brings the player to **your** instance and position. A cross-world move goes through a load screen. | Derived. Mandatory: the same-world different-instance case |
| M4-1b | `.gotolocation Harset`, `.gotolocation Castle`, `.gotolocation Castle_CellBlock`, `.gotolocation sgc_w1`; then `/gmgotolocation Harset 0 0 0` | Each lands you where a player first arrives: the Harset gate arrival, Castle's Armory ring drop zone (where the mission 688 ring ceremony lands), the Castle_CellBlock and SGC_W1 new-character start points. The chat line ends in `[stargate arrival]`, `[story ring pad]`, `[new-character start]` or `[respawner]`. A world with no entry point replies "has no known entry point -- give coordinates" and you stay put. | Derived (owner request 2026-09-27; legacy always required coordinates) |
| M4-2 | `.speed <0-500>` on a selected player | Their movement and rotation speed change together. | Derived |
| M6-1 | `.net_seq <id> <viewType>`, `.net_timer`, `.net_speak`, `.net_dialog` | The client plays the sequence, timer, speech or dialog. | Derived. `.net_dialog` with a hub dialog (60100, 60101, 60104) shows it again since 2026-10-22 (K2) |

**SigNoz:** every `.`-command reply is `scope_name = 'console.feedback'` (first 400 characters), with your `player_id`. Organization GM actions are `scope_name = 'org' AND event = 'org.gm_action'`.

**Things only a human can check:** the selected player's UI after a grant (M1-3); what an observer sees (M1-3, M2-1); the load screen on a cross-world move (M4-1).

Source: [legacy command parity README, Validation and UAT gates](../analysis/legacy-command-parity/README.md#validation-and-uat-gates), its [work packets](../analysis/legacy-command-parity/work-packets.md), and [commands.md, Command families](../commands.md#command-families).

## Consumables

Heal items and stimpacks used from your bags: the Health Slappack, the Health and Focus Heal Consumables, and the Mark III / V / VII / X stimpacks.

**Status:** Ready. Merged; first seen in a client on 2026-10-12. Known broken: K21, K30.

**Lab result 2026-10-12** (agent-driven on the colo, [round 1 report](../analysis/haiku-lab-uat/README.md#consumables)): I9 passes (client-read only: attribute values, no server row pulled); I2-I4, I6-I8, I10 and I10b are NATIVE_SHORTFALL (the server behaved, but each item was used through a stock Lua call (N3) because the lab's double-click sent nothing); I5 passes its low-focus half, client-read only (the full-focus half not run); I1 fails at `/gmsethealth` (K30). I11 not run.

**Prerequisites:** a GM character (for `/gmgiveitem` and `/gmsethealth`). Anywhere; the Cellblock guards are handy for losing focus.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| I1 | `/gmgiveitem 2893 3`, then `/gmsethealth 100 0` | Three Health Slappacks in your bag; your health bar drops to 100. | `/gmsethealth` cannot target you (K30); take fire from a hostile NPC instead |
| I2 | Double-click a slappack | Health rises by 500 (or to full), and the stack shows 2. | |
| I3 | Double-click again until you are at full health, then once more | The use at full health shows "You are already at full health." in chat, and the stack does not change. | The refusal is the expected result. A second chat line, `CONDITION_FEEDBACK_StatValueGreaterThanOrEqual`, also appears (lab 2026-10-12): cosmetic |
| I4 | `/gmsethealth 100 0`, drop to one slappack, and double-click it twice as fast as you can | One heal of 500; the slappack is gone; no second heal. | The double-click guard |
| I5 | `/gmgiveitem 6106 1` (Focus Heal Consumable); use it at full focus; then take a few shots from a hostile NPC and use it again | At full focus: "You are already at full focus." and the item stays. After the shots: focus rises by 384 (or to full) and the item goes. | |
| I6 | `/gmgiveitem 6677 1` (Mark III Stimpack: Coordination), open the character window, use the stimpack | Coordination rises by 5. A buff icon appears with about 60 minutes on it. The item goes. Health is unchanged. | Which icon the client draws is unverified |
| I7 | `/gmgiveitem 6697 1` (Mark V Coordination/Engagement) and use it | Coordination is now 7 above its base, not 12; Engagement is 3 above. The Mark III icon is replaced by the Mark V one. | One buff per attribute, by design. The replaced Mark III buff can stay listed at 0 s for about 12 s (lab 2026-10-12): cosmetic |
| I8 | `/gmgiveitem 6679 1` (Mark III Fortitude) and use it | Fortitude rises by 5, and the Coordination and Engagement buffs are still there. | Different attributes add up |
| I9 | Die and respawn in the same zone; then relog | After the respawn the buffs are still on (the attributes stay raised). After the relog every attribute is back at its base and no buff icon shows. | The buff is not saved across a relog, zone change or gate trip (known limit). Note whether the icons survived the respawn |
| I10 | `/gmgiveitem 1893 1` (Opheltes's Injection, a mission item) and use it with focus below full | Nothing heals; the item stays. | Mission items must never heal. SigNoz shows `consumable_skipped`, not `consumable_refused` |
| I10b | `/gmgiveitem 6206 1` (Stealth Boost Consumable) and use it | Chat shows "This item has no effect yet."; the item stays. | K21: expected |
| I11 | Wait out a stimpack's full hour (optional, long) | When the hour ends the attribute drops back and the icon goes. | |

**SigNoz** (base `service.name = 'cimmeria-server'`):

| Question | Filter |
|---|---|
| Every item use and refusal of a player | `event IN ('consumable_used','consumable_refused','consumable_skipped','consumable_apply_skipped') AND player_id = <id>` |
| Why a use was refused (I3, I5, I10b) | `event = 'consumable_refused' AND player_id = <id>`: `reason` is `already_at_max` (with `stat_cur` and `stat_max`), `dead` or `consumable_not_implemented` |
| A mission item that does nothing (I10) | `event = 'consumable_skipped' AND reason = 'placeholder_ability' AND player_id = <id>` |
| Did the base take a unit (I4) | `event IN ('consumable_consumed','consumable_consume_refused') AND player_id = <id>` |
| Stimpack buffs applied, replaced and expired (I6-I9, I11) | `scope_name = 'abilities' AND event IN ('stat_buff_applied','stat_buff_removed') AND player_id = <id>`; `stat_buff_removed` carries `reason` = `replaced`, `expired`, `removed` or `died` |

**Things only a human can check:** the chat lines (I3, I5); the buff icon and its countdown (I6, I7, I9, I11); the attribute values in the character window (I6-I9).

Source: this section; background in [consumables.md](../gameplay/consumables.md).

## Deployables

A Scientist places a Microwave Emitter on the ground; for 30 s it drains Focus, then Health, from hostile NPCs within 10 m every second, as if the Scientist had hit them.

**Status:** Ready. Phase 0 is merged. The 2026-10-13 lab pass ([results](../analysis/hub-pass-uat/README.md)) placed the emitter with the real ground cast and passed DP-U1, U3, U4 and U6 on the server and DP-U5's cooldown and range refusals; the object's look (DP-U2), the wall case (DP-U5) and DP-U8's attack gate (needs a pistol) are still open.

**Prerequisites:** a GM character with `.giveability 1012` (any archetype can then cast it), and hostile mobs to stand near it (Castle Cellblock guards, or `.spawn`). DP-U7 needs a second player.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| DP-U1 | Target the ground about 4 m away and cast 1012 (its range is 5 m) | The cooldown and a 2 s warmup show at once. After 2 s an object appears at the point. | |
| DP-U2 | Look at the object | A small deployable model standing on the ground, not floating or sunk, named "Deployable: Microwave Emitter". | Describe it: the body (`BS_DeployableLow` + `Dp_Standard100`) has never been rendered |
| DP-U3 | Let hostile mobs stand within 10 m of it | Every second their Focus drops, then their Health; they turn on you even from 15 m away. A kill gives you XP and quest credit. | |
| DP-U4 | Watch for 30 s | The object disappears 30 s after it appeared. | |
| DP-U5 | Cast at a spot beyond range, behind a wall, and during the cooldown | Each press shows a chat line ("That spot is out of range.", "You cannot see that spot.", "That deployable is not ready yet.") and charges nothing. | Beyond range is more than 5 m away; the wall check needs a world with an occluder (Castle Cellblock) |
| DP-U6 | Place one, then die; place one, then log out; place one, then change zone | The object disappears each time. | |
| DP-U7 | A second player stands inside the radius | They take no damage, and they see the object appear and disappear. | Two players |
| DP-U8 | Try to attack the object (click it, cast at it) | It cannot be attacked. | |

**SigNoz** (base `service.name = 'cimmeria-server'`):

| Question | Filter |
|---|---|
| Everything one player's deployables did | `scope_name LIKE 'deployables.%' AND account_id = <N>` |
| Why an object went, and its damage totals | `scope_name = 'deployables.lifecycle' AND event = 'despawned'` |
| Why a press was refused (DP-U5) | `scope_name = 'deployables.lifecycle' AND event = 'deploy_refused'` |
| Each pulse (DP-U3) | `scope_name = 'deployables.pulse' AND deployable_id = <id>` |

**Things only a human can check:** the object's look and whether it sits on the ground (DP-U2); whether the Focus and Health bars move on the mobs (DP-U3); what the chat lines look like (DP-U5).

Source: [deployables ledger, UAT](../analysis/deployables/README.md#uat-owner-colo-after-the-release); background in [deployables.md](../gameplay/deployables.md).

## Cooked-data resync

When your client's cached copy of a game-data category (worlds, missions, dialogs, items and so on) differs from the server's, the server now replaces the whole category and then marks it current, instead of leaving it empty (#840). This section makes one category differ on purpose and checks the client ends up right.

**Status:** Ready. Merged; nothing has been seen in a client yet.

**Prerequisites:** SGW.exe closed. Your client's writable cache is `Documents\My Games\Firesky\SGWGame\Cache.en-US\`. The pristine copies shipped with the client are in `Working\SGWGame\SourceCache.en-us\` (on a stock install that folder is named `Working\SGWGame\Cache.en-US\`). Back up the writable folder first.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| CD1 | Copy the pristine `CookedWorldInfo.pak` over the one in the writable cache. Log in and press **Play** at once. | Character select looks normal; Play takes at most a second longer than usual. | The copy holds version 5959; the server serves a bumped version, so it resyncs category 12 (98 entries), which world entry waits for |
| CD2 | Play a character. | You enter the world normally. With the historical-cellblock client files installed, `.gotolocation CellBlock43 -334.231 73.472 -228.026` loads CellBlock43. | The historical worlds (1201-1207) come only from the resync; skip the travel without those files |
| CD3 | Log out to character select and play again. | No wait, normal entry. | SigNoz shows category 12 `up_to_date`: no second resync |
| CD4 | Close the game. Copy the pristine `CookedDataDialogs.pak` over the writable one. Log in, press **Play** at once, and talk to an NPC with a dialog straight away. | No extra wait at Play. The dialog text shows, at worst a moment late. | Dialogs stream for about 25 s after you enter; a dialog you open first is asked for and sent next. SigNoz shows `cooked_data.miss_served` for it if it had not streamed yet |
| CD5 | Repeat CD4's copy, log in, and close the game within 5 s of reaching character select. Log in again and play. | The second login resyncs the dialogs in full and play is normal. | The first push was abandoned part-way; the client kept a placeholder version, so it resyncs again |
| CD6 | In the world, open the crafting window's Sciences list. | The sciences show. | Before #840 the client's login rejoin of its default chat channels was misread as a request that emptied the Sciences category on every login |

**SigNoz** (base `service.name = 'cimmeria-server'`):

| Question | Filter |
|---|---|
| What the server answered for each category (CD1, CD3) | `event = 'cooked_data.version_reply' AND account_id = <id>`: `outcome` is `up_to_date`, `full_resync` or `no_server_data`, with `category_id`, `client_version` and `server_version` |
| Each resync and how long it took (CD1, CD4) | `event IN ('cooked_data.sync_start','cooked_data.sync_finish') AND account_id = <id>`: `sync_finish` has `outcome`, `entry_count`, `bytes`, `packets` and `duration_ms` |
| The abandoned push (CD5) | `event = 'cooked_data.sync_finish' AND outcome = 'abandoned'`: WARN, `reason = 'session_gone'`, `entries_sent` |
| Did world entry wait (CD1) | `event IN ('cooked_data.world_entry_held','cooked_data.world_entry_released') AND account_id = <id>` |
| Misses served or refused (CD4) | `event IN ('cooked_data.miss_served','cooked_data.miss_refused') AND account_id = <id>`: `category_id`, `key`, `latency_ms`, or `reason` |
| No in-world version requests (CD6) | `event = 'cooked_data.version_reply'` after `SGWPlayer.onClientReady` for your session: there should be none |

**Things only a human can check:** that the worlds, dialogs and sciences are really there (CD2, CD4, CD6); that Play never waits noticeably (CD1, CD4).

Source: this section; design in [mission-pak-overrides.md](../architecture/mission-pak-overrides.md#how-the-handshake-works).

## Shutdown save

When the server stops (every colo deploy), it now saves where each in-world player stands, and any ammo a weapon has fired since its last save, before it goes down (TG-DB-02). Before this, a deploy put you back at your last logout, gate arrival or creation point.

**Status:** Ready once TG-DB-02 is in the colo build.

**Prerequisites:** a character you can play on the colo, and the owner's word on when the next deploy happens.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| SD1 | Shortly before a deploy, walk somewhere you will recognise, away from where you last logged out or arrived. Fire a few shots without reloading. Stay in the world until the server drops you. | The client disconnects when the deploy stops the server. | The stop takes up to about 11 s longer than before while it saves |
| SD2 | After the deploy, log in and play the same character. | You appear where you stood when the server stopped, and the weapon shows the ammo it had left. | If you appear at your old point, report it with the time of the deploy |

**SigNoz** (`service.name = 'cimmeria-server'`, the old build's rows around the stop):

| Question | Filter |
|---|---|
| Did the save run, and how long it took (SD1) | `event IN ('shutdown_flush_started','shutdown_flush_finished')`: `players_in_world`, `saved`, `missed`, `elapsed_ms` |
| Was your character saved (SD2) | `body CONTAINS 'PersistPosition: persisted' AND player_id = <id>` at the stop; a miss is `event = 'player_state_not_persisted' AND player_id = <id>` |

**Things only a human can check:** that you are really standing where you stopped (SD2).

Source: [telemetry-gaps work packets, TG-DB-02](../analysis/telemetry-gaps/work-packets.md#tg-db-02-flush-positions-and-ammo-on-shutdown); stop order in [service-architecture.md](../architecture/service-architecture.md#rust-server-stop-order).

## Special ammo

Special ammo is a finite bag resource: Hollow Point, Armor Piercing, Incendiary, EMP and Explosive rounds and ten dart types are stackable items, a reload of a special type takes rounds from your bags, and each type changes the shot (damage, penetration, an on-hit effect). Default ammo stays free.

**Status:** Ready. Merged 2026-09-28 (the ammo campaign, #1026) and **on by default**; nothing has been seen in a client yet. Known broken: K23.

**Rollback:** if AMMO-01 to AMMO-03 fail badly, the operator sets `CIMMERIA_AMMO_FINITE_SPECIAL=0` on the server and restarts it. Reloads go back to free and shots to unmodified. It does not remove the ammo items from bags: they keep their icons and names as inert stacks.

**Prerequisites:** a GM character with about 20 free bag slots; a second character (a second client) for AMMO-02, AMMO-03 and AMMO-18. Hostile NPCs: the Castle Cellblock guards, a Prisoner Retrieval Unit drone in Castle, or `.spawn`. Get everything from the stasis-room debug-hub crate (AMMO-19) or with `.giveammo`. Load a special type through the weapon's ammo-type picker on the weapon bar, then reload.

**Run AMMO-01 to AMMO-03 first.** They are the three risks of shipping the flag on; stop and report if one fails.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| AMMO-01 | `.giveammo hp 50`; open two more new stacks from the debug-hub crate (one bullet, one dart); relog | Each stack has its own ammo icon (not the missing-icon square), its name ("Hollow Point Rounds") and a tooltip starting "Special ammunition." After the relog they are unchanged | **Risk check.** The first in-client proof that a wholly new item id (9000-9014) can be pushed |
| AMMO-02 | With a second client watching, hit a hostile NPC with Incendiary rounds, then a Poison dart and a Radioactive dart (optionally Disease and Tranquilizer) | Neither client crashes or freezes. Note what the target frame and buff bar show for each effect | **Risk check.** These effect ids are not in the client's data (#938 crash class). A crash: pull the rollback lever, report the time and ammo type |
| AMMO-03 | Load Stim darts. The ally lowers their Focus (takes a few NPC shots). Target the ally and press the dartgun's ability; then target a hostile NPC and press it | The ally's Focus rises by 10 % on both clients, no damage number, one dart spent, no combat. At the NPC: nothing happens, no dart spent, chat shows "Support rounds only affect allies." | **Risk check.** If nothing at all reaches the server when you aim at the ally, the client will not shoot a friend: report it |
| AMMO-04 | Load Hollow Point in the pistol and reload | The default clip empties on the switch; the reload fills the clip and the Hollow Point stack drops by exactly the clip size | |
| AMMO-05 | Fire a few shots, count them, reload | The stack drops by exactly the shots fired | Partial reload |
| AMMO-06 | Delete your Armor Piercing stacks, `.giveammo ap 5`, load Armor Piercing, reload | The clip shows 5 and the stack is gone | Short stack |
| AMMO-07 | Fire the 5, reload | "You have no Armor Piercing rounds left." on the first press; clip stays 0; no reload animation | Empty stack |
| AMMO-08 | Load and reload Hollow Point, fire a few, `.giveammo ap 50`, switch to Armor Piercing | The Hollow Point stack grows by exactly what was in the clip; the clip is empty; a reload draws Armor Piercing | Switch return |
| AMMO-09 | Load Hollow Point, delete your other Hollow Point stacks, fill every free main-bag and crafting-bag slot, switch to Armor Piercing; then free a slot and switch again | "Your bags are full: N Hollow Point rounds stay loaded. Make room and switch again." The weapon keeps Hollow Point. The second switch works | Bags full |
| AMMO-10 | Switch back to default ammo, fire, reload | Free refill; no bag stack changes | Regression |
| AMMO-11 | Open the ammo picker on the SI 3 9mm Pistol, the MPX 77 SMG, an SGHC 6 SMG (`/gmgiveitem 3127 1`) and the CO2 Pistol Dartgun | The three guns offer Hollow Point, Armor Piercing, Incendiary, EMP and Explosive; the dartgun the ten dart types. Each pick is accepted | A bandolier slot swap (F1-F4) right around a pick can look stale for a moment (client quirk) |
| AMMO-12 | Shoot the same kind of NPC with default, Hollow Point and Armor Piercing rounds, a few shots each | Hollow Point about 1.25 times default damage, Armor Piercing about 0.9 times | Penetration does nothing yet (K23) |
| AMMO-13 | Hit an NPC once with Incendiary | The shot, then three small Focus-and-Health ticks about a second apart; a second hit refreshes the burn | |
| AMMO-14 | Shoot a Prisoner Retrieval Unit drone, then a guard, with EMP rounds | The drone loses 5 extra Health per hit, no Focus; the guard 10 extra Focus, no extra Health | No interrupt (K23) |
| AMMO-15 | Shoot one NPC of a close group with Explosive rounds | Neighbours within about 5 m show their own smaller damage number; one behind a wall, one further away, you and friendly NPCs take nothing; no chain | |
| AMMO-16 | Dartgun: Poison, Disease and Tranquilizer darts at NPCs | Poison: 4 Health on the hit and every 2 s for 8 s. Disease: 2 Health every 2 s for 18 s. Tranquilizer: the NPC moves at about 60 % speed for about 6 s | |
| AMMO-17 | EMP and Radioactive darts at an NPC | EMP: 50 extra Focus on the hit. Radioactive: 3 Health on the hit and every 2 s for 8 s | |
| AMMO-18 | Adrenaline on a hurt ally; duel the ally, hit them with Disease, `.duel_end <name>`, then Antidote them within 18 s; Coagulant on an ally; Nanites at an NPC; Stim on yourself (target your own portrait) | Adrenaline: Health +10 %. Antidote: the Disease ticks stop. Coagulant: nothing visible. Nanites: a plain dart. Stim on yourself: Focus +10 % | Coagulant has nothing to cleanse yet; Nanites has no effect (K23). If you cannot target yourself, note it |
| AMMO-19 | Right-click the debug-hub crate, Loot All | 500 each of the 5 bullet and 10 dart types, the SI 3 9mm Pistol, the MPX 77 SMG and the CO2 Pistol Dartgun, in your bags | About 18 free slots needed; the rest stay in the crate |
| AMMO-20 | Kill and loot Castle NID guards and veterans | About 1 guard in 20 (1 in 10 in the hall) drops 10-25 Hollow Point; about 1 veteran in 16 drops 15-30 Hollow Point, more rarely 10-20 Armor Piercing. It merges into your stack | |
| AMMO-21 | With mission 703 active, open the Castle pre-Romney chest as a non-Jaffa character; equip the SGHC 6 SMG it gives | 50-75 Hollow Point; the SMG's picker offers Hollow Point and a reload draws from those rounds | A Jaffa gets a Serpent Staff, which takes no bullets |
| AMMO-22 | `.giveammo hollowpoint 700`; `.giveammo emp 10`; `.giveammo bullet_emp 10`; `.giveammo 1 10`; select another player and `.giveammo stim 20`; try `.giveammo` as a non-GM | 500 + 200 in two stacks; "emp" refused as ambiguous; bullet_emp works; `1` refused as free default ammo; the other player gets the darts; non-GM: "is a GM command" | |
| AMMO-23 | `.infiniteammo on`, load Hollow Point, empty the clip, reload; then `.infiniteammo off` and reload again | While on, the clip refills and the bag stack does not change (the clip still empties as you fire). After off, the reload draws again | |
| AMMO-24 | Operator, local server only: restart with `CIMMERIA_AMMO_FINITE_SPECIAL=0`, then unset it and restart | While off: free special reloads, default-sized damage, a Stim dart at an ally refused like any weapon; stacks keep their icons. Unset: everything back | Optional; the rollback lever |

**SigNoz** (base `service.name = 'cimmeria-server'`; every ammo row is `scope_name = 'ammo'`, add `AND player_id = <id>`):

| Question | Filter |
|---|---|
| The new items reached the client (AMMO-01) | `event = 'cooked_data.version_reply' AND category_id = 4`: `full_resync` on the first login after the deploy, `up_to_date` after the relog; the grant is `event = 'gm_give_ammo'` with `item_id` and `returned` |
| Which on-hit effect each shot ran (AMMO-02, AMMO-12 to AMMO-17) | `event = 'ammo_damage_applied'`: `damage_mult`, `penetration_mult`, `on_hit_effect_id` (9110 Incendiary, 9120 EMP, 9130 Explosive, 9140-9142 Poison / Disease / Tranquilizer, 9150-9151 EMP / Radioactive darts) |
| A support dart landed or was refused (AMMO-03, AMMO-18) | `event IN ('ammo_support_applied','ammo_support_refused')`: before and after Focus and Health; `reason = 'hostile_target'` and `stage` on a refusal |
| A reload drew rounds, or was refused (AMMO-04 to AMMO-07, AMMO-10, AMMO-23) | `event IN ('reload_draw_requested','reload_draw','reload_drawn_loaded','reload_refused','reload_refused_feedback')`: `requested`, `drawn`, `clip_before` / `clip_after`, `stack_before` / `stack_after`, `reason = 'stack_empty'` |
| A type switch returned rounds or was refused (AMMO-08, AMMO-09) | `event IN ('ammo_switch_return_requested','ammo_switch_return','ammo_switch_refused','ammo_switch_default_emptied')`: `returned`, `remainder`, `reason = 'bags_full'` |
| A picker choice was refused (AMMO-11) | `event = 'ammo_type_change_rejected'`: `reason`; an accepted pick is `scope_name = 'bandolier' AND event = 'ammo_type_change'` |
| EMP rounds and Explosive splash (AMMO-14, AMMO-15) | `event = 'ammo_emp_disrupt'` (`mechanical`, `focus_drained`, `health_damage`); `event = 'ammo_splash'` (`splash_count`, `targets`, `los_blocked`) |
| The effect ticks (AMMO-13, AMMO-16 to AMMO-18) | `scope_name = 'abilities' AND event IN ('ranged_energy_damage','suppression_pulse','movement_slow_applied','movement_slow_expired','radiation_pulse','heal_focus','heal_health','effect_removed_by_cleanse')` |
| Ammo looted (AMMO-19 to AMMO-21) | `event = 'ammo_loot_dropped'`: `quantity`, `loot_table_id` (3 crate, 4 / 5 / 7 Castle NID, 8 / 9 chest), `corpse_template_id` |
| GM commands and the flag (AMMO-22 to AMMO-24) | `event IN ('gm_give_ammo','gm_infinite_ammo_toggled')`; at startup `event = 'feature_flag'` with `on` |

**Things only a human can check:** the icons, names and tooltips (AMMO-01); that no client crashes and what the buff bar shows (AMMO-02); the bars moving and the chat lines (AMMO-03, AMMO-07, AMMO-09, AMMO-18); damage numbers on the target and its neighbours (AMMO-12, AMMO-15); the Tranquilizer slow (AMMO-16).

Source: [ammo session resume, UAT checklist](../analysis/ammo/handoffs/session-resume.md#uat-checklist); background in [weapon-ammo-reload.md](../gameplay/weapon-ammo-reload.md) and [the ammo ledger](../analysis/ammo/README.md).

## Debug Area

A GM-only test map, world 1300 `DebugArea` on the Ihpet_Crater_Light map, with one station per group of systems: the services plaza, training dummies, a faction yard, an AI slope, an enemy gallery, an NPC-vs-NPC arena, a cover course and a death yard. It is shared, so two testers can meet there, and its fights and respawn timers keep running. Map and spawn tables: [debug-area.md](../content/debug-area.md).

**Status:** Ready, and released in v2026-10-05.1 and v2026-10-05.2: the world, every zone, the outbound stargate, the ring transports, the starter kit and the DA-06 fixes (DA-01 to DA-04, DA-07, DA-08, SA-01, SA-02, DA-F1 to DA-F9). Client patches 007 and 011 (ring rigs), 009 (starter hotbar) and 012 (GM slash commands) are in the launcher's content manifest: run the launcher's Update. Patch 010 was pulled because it hung the client on this map; 011 replaces it and repairs an install that applied it. The lab loaded world 1300 on both releases: [DA-06 results](../analysis/debug-area/README.md#da-06-results). What it could not check is in the [open follow-ups](../analysis/debug-area/README.md#open-follow-ups); a station standing in a wall or floating is still a finding. The lab runs the same rows from [uat-specs/debug-area.toml](uat-specs/debug-area.toml) ([automated UAT](automated-uat.md)).

**Prerequisites:** a GM account (a non-GM never gets in: DA-U2). A fresh character is best: it carries the starter kit, so it can shoot from the start. Native `/gm*` commands need client patch 012; without it the client answers "Invalid command.". Get there with `.gotolocation DebugArea` (or `/gmgotolocation DebugArea 0 0 0`); each step below gives a `.gotolocation DebugArea <x> <y> <z>` point beside its station, so you can run the steps in any order. Before any NPC AI step, type `.aggro on` (a GM with `.aggro off` is never noticed) and keep god mode off for the death step; `/gmsetgodmode 1` keeps you alive in the other fights. Filter SigNoz on the station's `DebugArea_*` tag: the arena fights run whenever anyone is within 150 u (K25).

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| DA-U1 | From any other world, `.gotolocation DebugArea` | The client loads the crater map as world 1300; you stand in the south compound courtyard at (251, 8, -962). The reply ends in `[stargate arrival]`: the map's gate lands you on the Z1 point. The minimap names the Debug Area, not CombatSim | DA-06 passed (v2026-10-05.1). From the live Ihpet Crater (world 73) there is no loading screen: same map |
| DA-U2 | As a non-GM, try to reach world 1300 (log in where a GM left you, or be summoned) | You land at your faction's start instead and read "The Debug Area is for GMs only. You have been returned to your faction's starting point." | Needs a non-GM account; the lab cannot run it. Log: `event = 'gm_only_world_refused'` |
| DA-U3 | At (254, 7.2, -930), right-click **Train Testing Abilities** (General Hammond's look) | "Ability granter: granting N abilities of your <archetype> tree (all branches and capstones); M cooldown(s) cleared.", then "...granted N abilities from your tree (saved; no points spent)". The Abilities window refreshes; no training points move | GM only: a non-GM gets "Only a GM can use this." The bar is not filled (the server cannot write it) |
| DA-U4 | At (256, 7.2, -929), right-click **Jay Test Abilities** (Sam Carter's look) | You are back to the five starter abilities, spent tree points refunded, cooldowns cleared; a line starting "Ability reset:" | The clean slate before an ability step |
| DA-U5 | At (257, 7.2, -928), right-click the **Archetype Skills Trainer** | The trainer window opens on the first click | |
| DA-U6 | At (259, 7.2, -925), right-click the **Basic Equipment Quartermaster** | The store opens on the first click | |
| DA-U7 | At the same vendor, buy an item, sell it back, repair a worn item and recharge one | Each answers on the first press; cash moves by the listed price | The lab cannot click the store's buttons yet: run it by hand |
| DA-U8 | At (259, 7.2, -923), right-click **Consumables** (the munitions vendor); buy the SI 3 pistol and sell it back to the Quartermaster | 19 rows: 15 special-ammo stacks (100 rounds, 1 naquadah each), 5 Health Slappacks, the SI 3 9mm Pistol (300), SGHC 6 SMG (1000) and CO2 Pistol Dartgun (1). Selling the pistol back pays 300: no profit | The weapon prices equal what the vendors buy them back for (arbitrage guard) |
| DA-U9 | At (257, 7.2, -918), right-click **Airman Lance**; page with Next; press the Generic button; open it again and close with X | Dialog 5738, two screens; the button makes Airman Lance say "Dialog round trip complete"; X sends nothing | The hub's Airman Lance shows dialog 60100 (K2); this one shows a shipped dialog. Its text is a mission line out of context: the window is what is tested |
| DA-U10 | At (258, 7.2, -919), right-click the **Terminal**; win the minigame | Livewire opens; a win prints "Livewire round trip complete" from the Terminal | |
| DA-U11 | At (259, 7.2, -921), right-click the **Crate**; Loot All | A loot window on table 3 opens without a kill; the items reach your bags; the crate stays | K22 |
| DA-U12 | At (250, 7.2, -930), right-click the **Storage Officer** nearest the south gap | Your personal vault opens, 40 slots, the Expand vault dialog and price line appear (K3) | K3, K17: three Bankers share the name |
| DA-U13 | At (248, 7.2, -929) right-click the next **Storage Officer** (Team Banker); walk 2 u west and right-click the third (Command Banker) | Without a Team or Command each click answers with a refusal; with one, its vault opens | Org vault steps: [Bank and vault](#bank-and-vault) 15-25 |
| DA-U14 | At (256, 7.2, -917), right-click **Sgt. Harriman**; click again | The first click mails you 5 Health Slappack TC1 and 50 naquadah; the second, inside 10 minutes, is refused | The hub clerk mails from its dialog (K2); this one mails on the click. Clicked from more than 5 m away, the too-far line names "Debug Hub - Gate Mail Clerk", not Sgt. Harriman: known, not a new bug |
| DA-U15 | At (245, 7.2, -926) right-click the **Organization Registrar** in SGC uniform; walk 2 u north and right-click the one in armour | The found-a-Team window, then the found-a-Command window | Founding itself: [Organizations](#organizations) |
| DA-U16 | At (254, 7.2, -916), right-click **Machra** | The auctioneer's chat line; the auction window only with the black-market patch | K16 |
| DA-U17 | At (245, 7.2, -922) right-click **Common Materials Components**; then stand at (245, 7.2, -920) by the BioMedical station and press J | A store at 1 naquadah per item; the crafting window shows the station in reach | Crafting steps: [Crafting](#crafting) |
| DA-U18 | At (258, 7.2, -927), right-click **Goa'uld Advanced Skills** | The pet trainer window with the Goa'uld pet summons | Pet steps: [Pets](#pets) |
| DA-U19 | At (246, 7.2, -880), target the level-10 **Jaffa** dummy and fire Pistol Shot a few times | A damage number for each hit; the dummy never fires back, chases or moves; your Health does not drop | Four hostile dummies at levels 1, 10, 25 and 50, 6 u apart, x 240 to 258 |
| DA-U20 | At (234, 7.2, -876), target the **Injured SGC Guard** and cast Health Heal | Its bar (it starts at half) rises; yours does not. The heal's icon is the Medkit, and casting from more than 5 m away reads "Your target is out of range" | The guard moved from the line's east end to its west end (DA-F7): at x 264 a wall kept healers out of range |
| DA-U21 | At (240, 7.2, -880), hit the level-1 dummy once, then wait 12 s | About 10 s after the hit you leave combat and the dummy's bar refills to full. Your XP does not change | A killed dummy respawns in 30 s and pays no XP |
| DA-U22 | `.aggro on`; stand at (404, -5.5, -800) between the friendly and neutral rows for 20 s; then fire Pistol Shot at a **Sewer Falls Resident** | Nothing engages; the shot at the neutral is refused | Friendly rows: Airman, Op-CORE Soldier. Neutral: Sewer Falls Resident |
| DA-U23 | At (400, -6, -796), shoot a **Jaffa Non Combatant** | Only that Jaffa fights back; the hostile pen 24 u east stays put | The pinned neutral: damageable, but passive until shot |
| DA-U24 | From (404, -5.5, -798), walk east toward the pen | The pen engages at about x 418-422 (18 u); all three pen NPCs join | Pen: Ba'al's Jaffa, NID Guard, Straegis Fighter |
| DA-U25 | At (81, 1.5, -782), watch the **Jaffa Foot Soldier** on the slope for 20 s | It walks between the slope's two ends, pausing 4 s at each | DA-06: it may float up to 2.6 m above the slope between z -690 and -650 |
| DA-U26 | From the same spot, watch the **Lucian Scavenger** | It stops and moves on inside an 8 u circle | |
| DA-U27 | `/gmsetgodmode 1`; at (66, 6, -684) let the **Svarog Jaffa** take you, then run east past x 85 | It gives up, walks home to (60, 5, -680) ignoring your shots, and does not take you again for 5 s | Leash 15 u |
| DA-U28 | At (104, -6.5, -696), shoot the nearest **Beleth Jaffa** (A) | B (6 u from A) joins; C (14 u) stays. Shooting C alone pulls nobody | Assist never chains |
| DA-U29 | At (55, 23.6, -598), walk east along the terrace between the two gallery rows to x 170 | Nothing engages | K26: 62 nameplates are blank; 74 NPCs idle and play no attack animation |
| DA-U30 | At (151, 23.6, -598), shoot the **NID Guard** | Only it fights back; its neighbours 4 u away stay passive | An area ability wakes every gallery NPC it hits |
| DA-U31 | At (99, 23.6, -598), select the **Rat**, then kill it with `/gmkilltarget <entityId>` | It stands up at its spawn 20 s later | The stock command uses the selection even with a numeric argument. |
| DA-U32 | On the terrain north of the east shelf (354, 9, -660), watch the shelf for 45 s | Three Praxis (Op-CORE Soldier, Praxis Jaffa Guard) and three NID Guards fight, standing on the ground; nothing targets you up here; after 30 s respawns the next round starts | K20: DA-06 saw the fire animations play but no floating combat numbers for NPC-only hits. K25 |
| DA-U33 | `/gmsetgodmode 1`; from (420, -6, -741) walk west onto the east shelf through its east gap, up to the Praxis line at x 378 | The NID Guards take you within 30 u; the Praxis never target you. Finish a NID Guard and you get its XP and loot; let a Praxis finish it and you get nothing | Kill credit goes to the killing blow (#1009) |
| DA-U34 | From (340, -11, -690) on the east shelf, watch **Green Sniper** against **Yellow Faction** until one dies | The corpse has no loot cursor; nobody gets XP | K25. DA-06 saw both Lucia nameplates; the female Yellow body still needs a human look |
| DA-U35 | `/gmsetgodmode 1`; at (186, 7.2, -935) in the cover hall, shoot the nearest **NID Guard** | It walks to a cover marker facing you, stops and takes Cover Stance; close to within 2 m and it steps back about 5 m | DA-06: whether the client crouches it (no pose message exists) |
| DA-U36 | At (165, 7.2, -950) in the hall, wait 15 s; then walk to the west room's doorway (156, 7.2, -962) | Rifleman 2 in the west room never takes you through the x 151 wall; from the doorway it does. Your own shot through the wall is refused with "You do not have Line of Sight to your target" | |
| DA-U37 | At (420, 10.5, -912), select and kill the nearer **Cellblock Guard** (Fast); at (420, 10.5, -926), select and kill the other (Slow) | The Fast guard stands up 10 s after its death, the Slow one 30 s after | Spawn's own timer beats the template's |
| DA-U38 | `.aggro on`, `/gmsetgodmode 0`; at respawner 131 (438, 11, -916) walk east over the rise to the **NID Operatives**; let the Defeat Window time out | You die in seconds; the Defeat Window lists respawners 130 and 131; the timer brings you back at 131 (nearest) with full Health and Focus, out of combat; nobody shoots you again | No death penalty. Log: `player.respawn reason=respawner_id_unset` |
| DA-U39 | Create a new character (any class); open the bandolier and the ability list | The SI 3 9mm Pistol in the first bandolier slot with 15 rounds; Pistol Shot, Strike, Heal Focus, Health Heal and Recuperation known | Same as SK1. Log: `event = 'character_created'` with `armed = true` |
| DA-U40 | With that new character, at (246, 7.2, -880), target the level-10 dummy and press Pistol Shot | The first press draws the holstered pistol (about 1 s), then fires; later presses fire at once; no out-of-ammo error | Same as SK1 |
| DA-U41 | With nothing selected, press Heal Focus, Health Heal and Recuperation (`/gmsetfocus 100 0`, `/gmsethealth 200 0` first) | Each lands on you: Focus, then Health rise; Recuperation ticks | Same as SK1; AB-U1 and AB-U3 in [Ability mechanics](#ability-mechanics) |
| DA-U42 | Client patch 009 installed: create a new character, log in, look at the bar right of the portrait (Alt+1 to Alt+5); relog | Pistol Shot, Strike, Heal Focus, Health Heal, Recuperation on buttons 11-15 with icons; one line "Your starting abilities are on your action bar."; after the relog the bar is the same and the line does not repeat | Needs patch 009 (the launcher's Update installs it since 2026-10-05); an existing character's bar is never touched |
| DA-U43 | Right after a deploy, look at a seeded character at character select (Test Soldier, cady, jorsh, cake, lomiada1, nonwo1984, ishido972, Friendly, Annoying) | A Praxis Commando, level 1, exactly like one made through character creation | K24. The lab reads all nine seed rows instead (class, five abilities, loaded pistol): it has no seeded account |
| DA-U44 | Log in with that seeded character | The Castle_CellBlock stasis room with the intro movie (K6); the SI 3 pistol loaded in the first bandolier slot; the five starter abilities; no known stargates | K24. The lab cannot run it (no seeded account) |
| DA-U45 | At (248, 9.5, -980), right-click the DHD beside the map's stargate (28 m behind the arrival); click Harset in the address book twice (the first click is ignored, K29), wait about 2 s, and walk into the gate; then `.gotolocation DebugArea`, `/gmdhd 29`, and from another world's DHD look for "Debug Area" | The dialling window lists 13 gates by name on the first open, none "Unknown" (DA-F3) (The Castle, Harset, Tollana, Omega Site, Beta Site E1, Men'fa (Praxis), both Ihpet Craters, Lucia, Agnos, SGC, SGC W1, Dakara E1); selecting Harset dials it without pressing the orb, the gate opens about 4 s after the dial and walking in loads Harset; `/gmdhd 29` reads "Failed to dial: ..."; no DHD elsewhere lists the Debug Area | Men'fa (SGU) is left out on purpose (its gate row is about 192 m below the level). SGC W1 lands you on the Gate Room floor (gate 27's pin, DK-SGC-01). `/gmdhd` needs patch 012. The DHD renders solid black (K28). Window behaviour, and why not to right-click the DHD with the window open: K29. Details: [debug-area.md, Stargate](../content/debug-area.md#stargate) |
| DA-U46 | At the Compound station (229, 7.8, -934), right-click the ring console beside the pad; pick the Arena shelf station on the map; step onto the pad within 60 s. Try other pairs of the nine stations (Compound, Faction yard, AI slope, Pit overlook, Arena shelf, Gallery west, Gallery east, Death yard, Lineup) | The other eight stations are offered on the world map; the rings rise, flash and drop with the ring sound; you arrive on the chosen pad as its rings drop and can move about 5.5 s later; a second player beside the source pad sees the rings | Needs patches 007 and 011 (the launcher's Update; 010 was pulled because it hung the client), and 014 for the Lineup rig (DA-11). DA-06 passed the travel, the rings rising and the lit rig base. Still open: what a second player at either pad sees, the ring sound by ear, and the Arena shelf rings against the ruin walls behind it. Stations: [debug-area.md, Ring transports](../content/debug-area.md#ring-transports) |
| DA-U47 | `.gotolocation DebugArea 282 7.2 -953` (the east side of the compound courtyard) and wait by the circle | Ra, Anat, Nerus, Ba'al, Athena, Morrigan and Ra's Jaffa stand in a circle on the paving, each dressed differently (Ra crowned, Ba'al in dark trader robes, Athena in a gown, Morrigan in armour with war paint). Within a couple of seconds a squabble starts in chat as `[Lord] says ...`, a line every 3 to 9 s, then 30 s of quiet before the next. Walk 30 m away and the lines stop; come back and the next scene starts from its first line | New in DA-09. Lab-checked before release: see the [ledger](../analysis/debug-area/README.md#da-09-system-lords-summit). Station: [debug-area.md, System Lords' summit](../content/debug-area.md#system-lords-summit); SigNoz `event = 'chatter.exchange_started'` names who heard each scene |
| DA-U48 | `.gotolocation DebugArea 286 6.6 -899` (the six Lineup attendants north of you), `.aggro on`. Right-click `Show Humans (42)`, walk its rows (east along z -897 from the doorway at x 300), shoot one actor. Then show each other group in turn from its attendant, waiting about a minute between switches, and walk it; end with `Clear lineup`. A second, non-GM character clicks any attendant | Every click answers in chat on the first press: `Visual NPC Lineup - <group>: showing <n> actors for everyone in DebugArea (one group at a time).`, naming the group it cleared first. Only one group stands at a time, in rows facing the walkways, each actor different and idling like its source; its nameplate reads `<name> #<source template id> <body set>`, for example `Teal'c #30 BS_JaffaMale` (`(no template) <body set>` for the six). None floats, sinks or stands in a wall; nothing engages you; the shot is refused. `Clear lineup` empties the wing. The non-GM gets `Only a GM can switch the lineup. Nothing changed.` | DA-10. Lab 2026-10-05: all of it seen (attendant lines, labels, 15 switches, no ghost actors). Known limits, do not file: the lineup actors are sent their source's colours and skin tint (`send_tint`), but only the skin can show (their clothing reads no tint parameter), so NID Guard #146 and Opheltes #215 draw identically; report black, neon or washed-out skin on a human face or hands, for example `Cellblock Guard #15` or `Op-CORE Soldier #174` in the humans group ([colour and tint](../content/debug-area.md#colour-and-skin-tint-are-sent-for-the-lineup-only)); `HM_BodySet` draws as a magenta box and the Drone Tank as a magenta panel; neighbours' labels overlap from the walkway. Report a client that stops or closes on a switch, with how soon after the previous one: a quick switch holds two groups in the 32-bit client at once ([client memory](../content/debug-area.md#arrival-load-and-client-memory)). Rows, groups and the template-to-actor map: [debug-area.md, Visual NPC Lineup](../content/debug-area.md#visual-npc-lineup); SigNoz `scope_name = 'npc_ai.aggro' AND tag LIKE 'DebugArea_VisualLineup_%'` must stay empty, and every click writes one `spawn_set.switched` row |
| DR-U1 | From `.gotolocation DebugArea`, walk to the Armory (`.gotolocation DebugArea 266 <y> -915`, the y from the [Armory](../content/debug-area.md#armory) table). Give yourself naquadah with `/gmgivecash`, then open each of the seven Armory vendors and buy one design from each | Each vendor opens and lists its stock (19, 19, 19, 16, 19, 19 and 3 designs). Each buy takes 1 naquadah (one design 300, one 1000) and the item lands in the bag | Never run. Lab spec DR-L1. Source: [debug-area.md, Armory](../content/debug-area.md#armory) |
| DR-U2 | For each archetype's `armory-abilities-<archetype>` spec (Soldier, Commando, Scientist, Archeologist, Asgard, Sholva, Goauld), with the character the spec names: the spec gives and equips the weapon its row names, then presses each tree ability's key at the dummy at z -872 | Each ability fires: `client.ability.sent` names its `ability_id`, and `client.ability.applied` fires where the row requires it. A row the spec marks blocked is BLOCKED with its reason, not failed | Never run. Lab specs DR-L2 to DR-L8. Source: [debug-area.md, Armory](../content/debug-area.md#armory) |
| DR-U3 | Equip each Armory gear piece that the gear specs name (weapon or armor) from the bag, and check its slot | Each piece equips from the bag into its slot without error | Never run. Lab specs DR-L9 and DR-L10. Source: [debug-area.md, Armory](../content/debug-area.md#armory) |

**SigNoz** (base `service.name = 'cimmeria-server'`; add `AND player_id = <id>`):

| Question | Filter |
|---|---|
| Did I get in, or was someone refused (DA-U1, DA-U2) | `scope_name = 'console.feedback' AND body CONTAINS 'to DebugArea'`; `event = 'gm_only_world_refused'` (`refused_world`, `world`, `route`) |
| The granter and reset (DA-U3, DA-U4) | `event = 'ability_granter'`: `change` (`grant_all`, `reset`), `decision_outcome`, `ability_count`, `ability_names`, `cooldowns_cleared` |
| A plaza NPC answered (DA-U5 to DA-U18) | `event = 'trainer_open'` (`trainer_template_id` 301 trainer, 360 pet trainer); `scope_name = 'vendor' AND event IN ('store_opened','transaction','refused')` (`vendor_template_id` 300, 1302, 314); `scope_name = 'dialog.display' AND dialog_id = 5738`; `event = 'loot.container_opened' AND loot_table_id = 3`; `event = 'vault_session_opened'`; `event = 'org_vault_open_rejected'`; `event = 'content.send_system_mail' AND chain_id = 13007`; `event = 'org.registrar_open'`; `event LIKE 'bm.open%'` |
| Dummies (DA-U19 to DA-U21) | `scope_name = 'npc_ai.aggro' AND tag LIKE 'DebugArea_Dummy_%'` must be empty; `reason = 'training_dummy_quiet'` (the 10 s release); `event = 'kill_xp_not_granted' AND reason = 'training_dummy'` |
| Who noticed whom (DA-U22 to DA-U36) | `scope_name = 'npc_ai.aggro' AND event = 'acquired' AND tag LIKE 'DebugArea_<station>%'`: `cause` (`proximity`, `damage`, `assist`), `target_name`, `target_tag`, `npc_to_target`, `dy`, `has_los`. Stations: `Yard_`, `Slope_`, `Gallery_<template>`, `Arena_`, `Cover_`, `Death_` |
| Leash (DA-U27) | `scope_name = 'npc_ai.leash' AND tag = 'DebugArea_Slope_Leash'`: `event` `enter`, `damage_ignored`, `arrived` |
| NPC-only kills (DA-U32, DA-U34) | `scope_name = 'loot.drop' AND event = 'skipped' AND reason = 'npc_only_kill'` (`target_tag`, `attacker_tag`) |
| Cover (DA-U35) | `scope_name IN ('cover.hold','cover.stance','cover.selection') AND template_id = 1375` |
| Respawns (DA-U31, DA-U37, DA-U38) | `event = 'npc_respawn_recreate'` (`template_id`, `respawn_secs`); `scope_name = 'player.death'`; `scope_name = 'player.respawn'` (`respawner_id`, `reason`, `distance_m`) |
| Starter kit (DA-U39 to DA-U41) | `event = 'character_created'` (`abilities`, `items`, `armed`); `event = 'weapon_draw_queued'` (then the 592 `ability_launched`; CS-07 removed `weapon_ability_redirect`) for the first Pistol Shot |

**Things only a human can check:** that the map loads and every station stands on the floor, clear of walls (DA-06); the minimap text (DA-U1); the windows each plaza NPC opens; damage numbers and heal bars (DA-U19 to DA-U21); what the gallery and arena NPCs look like (DA-U29, DA-U32, DA-U34); whether a rifleman crouches in cover (DA-U35); the hotbar icons (DA-U42).

Source: [Debug Area plan and ledger](../analysis/debug-area/README.md), [debug-area.md](../content/debug-area.md), [character-creation.md, Starter kit](../gameplay/character-creation.md).

## NPC combat reference

The NPC combat reference campaign ([ledger](../analysis/npc-combat-reference/README.md)) gave the NID Guard, Praxis Jaffa, ScavDog and Prisoner Retrieval Unit their own abilities at the Debug Area Z12 range, and stopped a template with no ability set from firing the humanoid Pistol Shot (592): no template keeps it since NR-15 (D-NR5; D-NC13 had narrowed it to human firearms). Reference: [npc-combat-references.md](../gameplay/npc-combat-references.md). Lab results: [w4-lab-results.md](../analysis/npc-combat-reference/w4-lab-results.md).

**Status:** Partly works. The lab run of 2026-11-27 (server `086fc2710`) passed with notes on the server side: NID 559/5310, PRU 221/264, ScavDog 1433, Jaffa 584/710/736, and no 592 anywhere in the session. **Animation, muzzle effect, VFX and sound have not been verified in a client**, and sound is UNRESOLVED (the lab has no audio), so a failure in a visual row is a new finding, not a regression.

**Prerequisites:** a GM character in the Debug Area at Z12 (`.gotolocation DebugArea`, then the reference range; spawns 14300 to 14304), `.aggro on`, `/gmsetgodmode 1` to survive. Health refills through death and Release: the GM health commands answer "target not found" in the lab.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| NC-U1 | At Z12 stand 5 m off the **NID Guard** (template 24, spawn 14300) and let it fire; kill it, loot it, then wait 20 s without moving | It fires short SMG bursts with a muzzle flash, tracer and SMG sound; it falls and drops table 2 loot; it stands again at spawn 14300 20 s after its death and fights | Not exercised in the lab run: the 20 s respawn (N5), loot (N4), cover (N2). Animation, muzzle effect, VFX and sound not verified in a client; sound UNRESOLVED (no lab audio). Log: `event = 'npc_respawn_recreate'` (`respawn_secs` 20) |
| NC-U2 | At Z12 stand 15 m off the **Jaffa Guard** (spawn 14303) and target it, then repeat on the **Lieutenant** (spawn 14304) from 55 5.8 -900 | The serpent staff shows in its hand; it raises it and a ranged bolt (ability 584) flies at you with its sound | Staff, bolt and sound not verified in a client. The Lieutenant was not isolated in the lab run |
| NC-U3 | Walk to 2 m of the Jaffa Guard (42 5.8 -890), then back out to about 8 m | In reach it swings the staff (ability 710) with an arc and sound; at 8 m it returns to the bolt (584). Effect 736 takes a 760-health character to 0 in about 10 s at 2 m | Swing and sound not verified; the flip back to 584 was not isolated. Effect 736 is RECONSTRUCTED (10H/100F); the damage is high and the owner tunes it. Note the time to death |
| NC-U4 | **ScavDog** (template 76, spawn 14302): stand 5 m off at 95 5.6 -905 for 5 s, walk into reach (91.5 5.6 -905), then kill it and wait 20 s | No gun, flash or projectile; in reach it bites (ability 1433) with a creature attack animation and sound; it reacts, falls and stands again after 20 s | Animation, sound and the 20 s respawn not verified or not run. Set 6 / 1433 is RECONSTRUCTED |
| NC-U5 | **Prisoner Retrieval Unit** (template 4, spawn 14301): stand 5 m off at 150 -0.1 -845 and target it | A beam or projectile leaves its emitter toward you with its sound, and the drone moves to its firing position and back | Beam, sound and drone movement not verified in a client (ability 221, effect 264 passed on the server) |
| NC-U6 | Read the combat log while the **PRU** and the **ScavDog** hit you | Damage lines appear; the attacker name may be blank | K26: templates 4 and 76 ship no name, known cosmetic. Do not file |
| NC-U7 | At Z12 let the **T2 Z9 lethal squad** (template 1376) take you with god mode off; measure the time to death, then search SigNoz for `effect_inert` | You die in about 18 s, not faster; zero `effect_inert` rows for effects 736 or 1717 | Not exercised in the lab run. Ability 559 now executes effect 5310 (10H/100F, RECONSTRUCTED, D-NC12 (a)), so the squad hits as the tooltip says |
| NC-U8 | Walk the Debug Area gallery terrace (DA-U29 route) with `.aggro on` | 69 gallery NPCs idle; none fires Pistol Shot; the five with a set (70, 72, 74, 79, 81) stay neutral by `aggression_override` 3 | Since D-NC13 the four melee humans (28, 92, 1415, 1465) and deployable 400 idle too; no template resolves to 592 since NR-15 (D-NR5). SigNoz: no `ability_id = 592` on a creature |

**Things only a human can check:** every animation, muzzle effect, VFX and sound (NC-U1 to NC-U5); the combat-log attacker name (NC-U6); whether the Jaffa damage feels right (NC-U3).

Source: [NPC combat reference ledger](../analysis/npc-combat-reference/README.md), [uat-checklist.md](../analysis/npc-combat-reference/uat-checklist.md), [w4-lab-results.md](../analysis/npc-combat-reference/w4-lab-results.md).

## NPC combat V1.1, V1.2 and V2

PR 2 of the NPC combat campaigns ([V1.1](../analysis/npc-combat-v1-1/README.md) NX, [V1.2](../analysis/npc-combat-v1-2/README.md) NY, [V2](../analysis/npc-combat-v2/README.md) NR) ships the Z14 creature roster, the Straegis Titan and Beacon kits and the NY-54 research as **TEST ONLY / NOT TESTED LIVE**. The lab run (L3) was skipped for PR 2 by owner decision and goes to a follow-up PR; every row below is **pending** until then. Checklists: [V1.1 uat-checklist.md](../analysis/npc-combat-v1-1/uat-checklist.md), [V1.2 uat-checklist.md](../analysis/npc-combat-v1-2/uat-checklist.md).

**Status:** Pending. Server behaviour is pinned by live-DB tests only; no client has seen any of it. A failed visual row is a new finding, not a regression.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| NCV-U1 | **L3-T** (V1.1 checklist): fight the Straegis Titan at Z14 | The Titan casts 3500-3503 with its animation, beam and tasker; the combat log names the abilities (NX-32b serves 3500-3503) | Pending L3 (NY-53b). Graded with the screenshot beats (D-NX7) |
| NCV-U2 | **L3-B**: select the Straegis Beacon, run /gmsetmobabilityset 386 (NM-D27a re-arm, D-NM56), then fight it | The re-armed Beacon attacks; nothing blocks the combat log (NX-32a). Unarmed, the Beacon never attacks (NM-D27a) | Pending L3. Pulse damage and cooldown are placeholders (D-NR8, NR-34r Q2, still open) |
| NCV-U3 | Owner watch of the D-NX7 screenshot beats on L3 | The beats in the V1.1 checklist section E read correctly | Pending L3; owner sign-off box |
| NCV-U4 | Stand inside and outside the Titan's 7.2 m melee reach (L8) | Inside: 3500; outside: the ranged band, 3501-3503 | Pending L3. 7.2 m is centre to centre (NX-32c) and is the seeded value; the NY-54k gate may replace it per template (NY-54l) |
| NCV-U5 | Read the NX-07F U9 client path (V1.1 checklist) | The creature animation and stance path matches NX-07 | Pending L3; static RE only so far |
| NCV-U6 | **NY-52**: Lomiada's manual Z12 retest, audio and sync sign-off | Every sound and sync row in the V1.2 checklist graded by ear and eye | Pending L3 and the fixes (BlockedDependency). Sound and sync stay Lomiada's (D-NY8): the lab has no audio and never grades them PASS |

**Things only a human can check:** every sound row, on-screen sync and hitch feel (D-NY8, NY-52); the D-NX7 beats (NCV-U3).

Source: [V1.1 ledger](../analysis/npc-combat-v1-1/README.md), [V1.2 ledger](../analysis/npc-combat-v1-2/README.md), [V2 ledger](../analysis/npc-combat-v2/README.md).

## Minigames

The minigames campaign ([ledger](../analysis/minigames/README.md)) ported CrystalGame, Alignment, GoauldCrystals and ConverseBasicHumanoid to server-validated games beside Livewire, and added six reusable terminals to the Debug Area. Design: [minigame-system.md](../gameplay/minigame-system.md). The terminals: [debug-area.md](../content/debug-area.md#minigame-terminals).

**Status:** Partly works. Livewire is client-proven (12 sessions in the 2026-09-18 playtest). The four new ports have REPL goldens and a loopback-session test and **have never been played in the client**, so a failure in a lab or hand row is a new finding. The five shells (Hack, Activate, Analyze, Bypass, Converse) have no rules in the client; only `Hack` is reachable, from its Debug Area terminal. Mission 582 has no offer path (M10): a GM sets it active.

**Two kinds of UAT.**

- **REPL logic UAT** ([uat-repl.md](../analysis/minigames/uat-repl.md)) runs the server's game code with no client and no lab, so it needs no permission: `pwsh tools/build-lane/lane.ps1 cargo run -p cimmeria-minigame --bin minigame_repl -- --script <file>`.
- **Lab recipes** ([uat-lab.md](../analysis/minigames/uat-lab.md)) drive the live client. **Ask the owner before any lab row and wait for a yes**: lab input hooks swallow the owner's own mouse clicks, and another session may hold the lease (D-MG16). The recipes use the ids R1 to R8 on that page.

**Prerequisites:** a GM account for every row but MG-U1; a lab lease for the rows marked ask first.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| MG-U1 | Run every golden for every game with the REPL command above (the per-game script list is in uat-repl.md) | Each transcript matches its golden; every client `victory` on a server-validated game is refused with a WARN and no result is sent | No client, no ask. The checked-in tests run the same goldens |
| MG-U2 | Lab recipe R1 (ask first): win the Livewire cellblock pair, chain 1016 then 1017 | The window closes on the win, mission 638 moves to step 2116, the button loses its minigame cursor, you can walk | Livewire regression check |
| MG-U3 | Lab recipe R3 (ask first): read where the six Debug Area terminals stand, before clicking anything | Each terminal stands on the ground near the plaza's north row (z about -903) and is not in a wall or floating | Open warning: placement is unchecked in the client. Read-only |
| MG-U4 | Lab recipe R2 (ask first): right-click each terminal (CrystalGame, Alignment, GoauldCrystals, ConverseBasicHumanoid, Livewire), play, then finish or lose | Each window opens on the first click at difficulty 1; a win says "Minigame round trip complete: the server recorded your win." and a loss says "...your loss." (chains 24056 and 24057) | Each terminal's click and game window is unproven in the client. A terminal that shows no cursor is a finding (cursor bit 256 is the only confirmed click path) |
| MG-U5 | Lab recipe R7 (ask first): at the `Hack` terminal press victory inside 5 s, then wait out 60 s | The early `victory` is refused (server WARN `min_play_time`) and the window stays open; with no press the shell fails by itself at 60 s and says "...your loss." | MG-04 and MG-64 |
| MG-U6 | Lab recipe R4 (ask first): a GM sets mission 582 active, then right-click Colonel Marsh in world 68 | Chain 24000 launches ConverseBasicHumanoid at difficulty 1; a win runs chain 24001 and the mission advances to step 3274 | No cursor may show on Marsh (step 2307 has no per-player bind), and chain 24000 overlaps Marsh's chain 6512 (allowlist entry stands). A finding only if the click does nothing |
| MG-U7 | Lab recipe R5 (ask first): a GM grants ability 1327 and then 2089, and the caster uses each | The caster plays ConverseBasicHumanoid at difficulty 1 | No outcome chain by design |
| MG-U8 | Lab recipe R6 (ask first): Prison Boot, mission 689, abilities 1597 and 1598 | The boot holds its wearer in place; a Livewire win frees them | Movement-only hold. A respawn frees the wearer until the next load (accepted, D-MG22) |
| MG-U9 | Lab recipe R8 (ask first, needs a server restart): start the server with `CIMMERIA_MINIGAME_START_DIALOG` unset, then set it and restart; do R2 on one terminal each time | Off: the window opens at once. On: the pre-game dialog opens first; Play opens the window, Cancel opens nothing and clears the hold | The result decides D-MG11 (default on). Deviation from the original: the hold flags are set at launch, not when the dialog opens |
| MG-U10 | Play CrystalGame and leave it idle, no moves | The game ends in defeat after 60 s | Known: an idle CrystalGame player loses after 60 s |
| MG-U11 | One character, one ticket: launch a minigame, then make a second SWF connection with the same ticket (a second client on the same machine; there is no lab recipe for this yet) | The first connection plays on. The second is refused before any byte is read; the server logs an INFO `no_free_ticket` row, throttled to one a minute with `suppressed`. The first game is unaffected | New with #1119: one connection per valid ticket, no global or per-address cap. Owner runs it; no agent launches the client. Ask first before any lab use ([uat-lab.md](../analysis/minigames/uat-lab.md)) |
| MG-U12 | Two characters in one household (two clients on one LAN address, or one machine), each with its own minigame ticket. Launch both games | Both connect and play at once; neither is refused | New with #1119. Same-address peers match as a class, one connection per ticket, so two tickets admit two connections. A `no_free_ticket` row here is a finding |

Not run by hand: `processreset` is refused in Alignment and GoauldCrystals (a deviation from the original, which allowed it; Livewire still accepts it), so it is covered by the REPL goldens only. The social layer (spectate, help, contacts) is not built (D-MG4).

## Dakara_E1

World 61, the Free Jaffa's world. The campaign built the bridge mission 63100 (Home to Dakara) and missions 1570 to 1646, which play in story order. Missions 1648 to 1654 are built but dormant until mission 1647 ships (D-DK23). The steps below cover the Omega Site round trip, the tent interior in world 62, the Med Tent respawner and the static story actors. Design and evidence: [the Dakara_E1 ledger](../analysis/dakara-e1-rebuild/README.md#the-dead-end-fix-exactly), its [M1 to M5 checklists](../analysis/dakara-e1-rebuild/README.md#validation-and-uat-gates), [DK-04](../analysis/dakara-e1-rebuild/worknotes/DK-04.md) and [DK-05](../analysis/dakara-e1-rebuild/worknotes/DK-05.md).

**Status:** Pending a client run. Code through waves 6c and 6d has merged (Livewire terminals, the Vocuum pad, real gate travel to and from the SGC). Missions 1648 to 1654 stay dormant until 1647 ships (D-DK23); M3 to M5 start from the setup below. No step below has been run in a client.

**Prerequisites:** DK-U1 to DK-U10: a brand-new Free Jaffa, and a GM character of another archetype for DK-U10. DK-U11 to DK-U17: a new Free Jaffa after waves 2 to 3c. DK-U18 to DK-U25 and DK-U32: a Free Jaffa that has finished M2 (1646 done) with 1647 marked completed by the setup below, until wave 7 ships. DK-U26 to DK-U37: after waves 6c and 6d. The Livewire steps (DK-U21, DK-U24, DK-U32) need the minigame service running. DK-U35 to DK-U37 need any character at the SGC; DK-U37 needs a Tau'ri at 1568 step 4638. DK-P1 to DK-P9: a GM can reach the estimated points with `.gotoxyz`.

**M3 to M5 setup (1647).** No GM command completes mission 1647: the `.` console has only `missionfail` and `missionrewards`, and the `gmMissionComplete` cell method (118) is unimplemented. Until wave 7 ships 1647, mark it completed with SQL. This is test-character setup, not a migration. Log the character out first, run it against the `sgw` database as the same database user the server uses, then log in and enter Bra'tac's tent: he offers 1648 (DK-U18). Run it on a Free Jaffa that has finished M2 (1646 done); the chains check only 1647. Repeat it after each colo deploy, because a deploy rebuilds the database. Replace `<character>` with the character's name.

```sql
INSERT INTO sgw_mission (player_id, mission_id, current_step_id, status,
  completed_step_ids, completed_objective_ids, active_objective_ids,
  failed_objective_ids, repeats)
SELECT p.player_id, 1647, NULL, 2,
  ARRAY(SELECT step_id FROM resources.mission_steps
        WHERE mission_id = 1647 ORDER BY index NULLS LAST, step_id),
  ARRAY(SELECT o.objective_id FROM resources.mission_objectives o
        JOIN resources.mission_steps s ON s.step_id = o.step_id
        WHERE s.mission_id = 1647 ORDER BY o.objective_id),
  '{}', '{}', 1
FROM sgw_player p WHERE p.player_name = '<character>';
```

The table and column names match `db/sgw/Missions/Tables/sgw_mission.sql`, `db/sgw/Players/Tables/sgw_player.sql` and the `resources` mission tables; status 2 is `MISSION_COMPLETED`, and the row has the same shape as the lab fixture's "completed" state. It has never been run against a live character in a client: if 1648 is not offered, report it.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| DK-U1 | Create a new Free Jaffa (SGU, Jaffa body) and enter the world | You stand on the Dakara gate plaza. Within a few seconds chat shows "Dakara Gate Watch sent you mail N. Open your mail to read it." and the new-mail notice | Needs #1273 for the Dakara start. Before it, `.gotolocation Dakara_E1` on an existing Free Jaffa fires the same chains |
| DK-U2 | Open your mail | One mail from **Dakara Gate Watch**, subject "Dakara: report to Bra'tac", three sentences (Bra'tac is waiting in the command tent; the DHD dials Omega Site; Omega's DHD brings you back), no cash, no item, and a second mail from **Teal'c**, "Dakara: find SG-18" (see DK-U13) | Whether the mail window is the right place for the notice is an open question: say what you think |
| DK-U3 | Right-click the DHD in front of the gate | The dialling window lists **Omega Site** with its name and glyphs | A row reading "Unknown" is a fail: note whether reopening the DHD fixes it |
| DK-U4 | Dial Omega Site and walk into the gate | You arrive at Omega Site, standing, able to walk | |
| DK-U5 | At Omega Site, right-click the DHD | It lists **Dakara E1** | The arrival taught it. Respawner 180 (`Omega Site Gate Plaza`) is seeded but not client-tested; see the [Union Omega](#union-omega) section before dying there |
| DK-U6 | Dial Dakara E1 and walk into the gate | You land on the plaza about 10 m in front of the gate, past the foot of its steps, facing away from the gate toward the DHD, and can walk at once | A landing inside the gate ring, on the steps, in the air or under the floor is a fail: say where you stood. The point is `(96.87, -16.75, 243.23)` |
| DK-U7 | Log out and back in on Dakara | No second mail and no "has already sent you mail" line. The DHD still lists Omega Site | The repeat is silent on purpose |
| DK-U8 | Delete the notice, then relog | Still no second mail | Once per character |
| DK-U9 | Die on Dakara and respawn | You respawn on the gate plaza | Respawner 610 comes from #1273; this step checks it. Nothing on Dakara is hostile yet, so it needs a GM kill; if you cannot die, record the step as not run |
| DK-U10 | As a Human or a Praxis Jaffa (a GM visitor), `.gotolocation Dakara_E1` | The reply ends in `[stargate arrival]` and you stand on the DK-U6 point. No mail arrives, and your DHD list has nothing new from this visit | The chains are for archetype 7 only |
| DK-U11 | Start the client and reach character select after the deploy | Character select takes a few seconds longer once (the mission catalog downloads again); no error, no crash. The next login is as fast as before | The first live use of a `MISSION_ADDITIONS` entry (D-DK20). A crash or a hang here: stop and note the time |
| DK-U12 | Create a new Free Jaffa, enter the world, open the journal | "Home to Dakara", level 1, step "Speak with Rak'nor at the Stargate.", objective "Rak'nor keeps watch over the Stargate plaza. Tell him what you saw at Stargate Command." Both apostrophes show as `'`. 1570 "SG-18" is not in the journal yet | A blank title, a missing step or a garbled apostrophe is a fail: screenshot the journal |
| DK-U13 | Open your mail | Two mails: **Dakara Gate Watch**, "Dakara: report to Bra'tac" (Bra'tac in the command tent; the DHD dials Omega Site; Omega's DHD brings you back) and **Teal'c**, "Dakara: find SG-18" (the warning reached the SGC too late; SG-18 is missing; tell Bra'tac) | Say whether the letter reads well before or after the Rak'nor click |
| DK-U14 | Log out and back in before talking to Rak'nor, then click Rak'nor | "Home to Dakara" is still active and no third mail arrives. Rak'nor plays "Welcome back to Dakara. Did the Tau'ri listen to Master Bra'tac's warning?" (6110) to its end | Checks the relog restore (chain 8076) |
| DK-U15 | After 6110 closes, open the journal | "Home to Dakara" is completed. 1570 "SG-18" is active at "Speak to Bra'tac at his command tent.", its two SGC steps marked done and "(Optional) Speak with Rak'nor to determine the location of Bra'tac's command tent." ticked. Clicking Rak'nor again plays nothing new from this mission | 1570 then runs as in the rest of M2 |
| DK-U16 | Relog. Then, as a Praxis Jaffa or a Human (a GM visitor), `.gotolocation Dakara_E1` and click Rak'nor | The Free Jaffa gets no second "Home to Dakara". The visitor gets no "Home to Dakara", no mail and no 1570 from arrival | Chains 8075-8077 are for archetype 7 only |
| DK-U17 | As a Free Jaffa at 1570 "Collect the dog tags", pick up the third set of dog tags and close that dialog. Then relog once at the "Use your radio" step on a second character (or a GM-reset step) | General Hammond's radio call (5816; 5815 for a Tau'ri) opens on its own and every screen's text is readable. The journal moves to "Speak with Bra'tac to arrange transport". After the relog the call plays again about 2 s after loading and the step moves the same way | Note whether the window has a portrait and whether the speaker name label is blank or garbled (both expected to be empty). If the window does not open or the text is missing, D-DK10 falls back to option A (player id) or C (hidden pinned NPC): report it and stop |
| DK-U18 | In the command tent, click Bra'tac and accept 1648. Walk to Loth'ta at the Naquadah Repository and click him, then return to Bra'tac | Bra'tac's blurb (5983) has Accept; his briefing (5828) plays on accept. Loth'ta's refusal (5829) plays and "Message to Bra'tac" (6781) arrives. Bra'tac's turn-in (5830) takes it and 1648 completes | DK-13 |
| DK-U19 | After 1648, leave the tent and enter world 61 | About 2 s after loading, the narrator window "Something isn't sitting right with you about Moh'katan..." (5831) opens. Closing it by any button accepts 1649 | D-DK25: there is no way to decline. Say whether that is acceptable |
| DK-U20 | Click Bra'tac in the tent (5832, five screens) and close it | Teal'c's radio call (5833) opens on its own; the journal moves to "Investigate Moh'katan's behavior". Relog before closing 5832 on a second run: the call plays about 2 s after loading instead | DK-14a. Portrait and speaker label as in DK-U17 |
| DK-U21 | Click each of the five drop locations, then the Command Terminal twice | Drops 1-4 say the message was already taken (5836); drop 5 gives "Encrypted Message" (6780, 5835). The first terminal click opens the **Livewire** hack window at once; winning it downloads the orders (5834, item 6782). With the message found, the next click decodes it with no minigame (5837: 6780 taken, 6783 given) and the step moves to "Present the evidence" | DK-14b, DK-14c (D-DK31, D-DK42). Drop 5 holding the message is RECONSTRUCTION. After the win, clicking the terminal before drop 5 replays 5834. No Livewire window: check the minigame service runs, then report it |
| DK-U22 | Find the Command Terminal | It stands where the player can walk up to it and click it | F36: A-05 was off-mesh inside tent T1; DK-41 may have moved it by the A-01 flap. Note where it is and whether it should be elsewhere |
| DK-U23 | Turn in 1649 to Bra'tac; accept 1650; walk to Moh'katan's tent | The turn-in (5838) takes 6782 and 6783. Bra'tac's blurb (5985) and briefing (5839) play. Walking into the tent's area moves the step to "Confront Moh'katan" | D-DK28: the step moves on entering the region, not on a click |
| DK-U24 | Inside the tent, see Ba'al's hologram on its platform; click Moh'katan (5840, eleven screens) and close it; click the terminal; click Bra'tac | The hologram stands on the platform. After 5840 Bra'tac's "Search the room..." (5841) opens as a radio window. The terminal opens the **Livewire** hack window; winning it gives "Downloaded File" (6787) and the hologram disappears. Bra'tac's turn-in (5842) completes 1650. A second player in their own tent instance sees their own scene only | DK-15, DK-15b (D-DK31, D-DK42). The minigame window is the click's feedback. Say whether this terminal should be a plain click instead (D-DK42) |
| DK-U25 | On every prop and NPC in M3 to M5, check the click marker | Each prop or NPC the current step needs is clickable and shows a marker; none shows a marker it should not. The two Livewire terminals show the same plain marker as before, not a hack cursor | D-DK31 carriers (6760, 6892, 6775): the marker comes from a row bound in place of the step's flags-0 row. No hack cursor by design (D-DK41). A wrong or missing marker is a fail: say which |
| DK-U26 | Complete 1650, play 1651's Dakara steps, then right-click the Dakara DHD at the "Use the Stargate" step, dial **SGC W1** and walk into the gate | 1651 "Renewed Attack" is accepted on its own (no blurb exists, D-DK26) and Bra'tac's lines follow. The dialling window opens and lists SGC W1 (granted at Bra'tac's report, DK-U33). You arrive at the SGC standing on the gate-room floor, and the journal moves to the SGC step (4928) | D-DK24, F41. You should land on gate 27's pin, about 13 m in front of the gate (DK-SGC-01, D-DK44); if you land in the gate or below the floor, note where. If the journal does not move, report it |
| DK-U27 | Accept 1652 from Bra'tac; click the west ring control, then the east | The X-minus control (6108) then the X-plus control (6109) play; the final click takes 6784 and 1652 completes. With DK-31c: nothing shows on accept (the tent has no Ha'tak). On stepping out into world 61, about 3 s after loading, both Ha'taks appear in the sky, west and east. About 3 s after the west click the west ship vanishes in an explosion; the east click does the same to the east ship. A relog between the clicks shows only the east ship. Only the acting player sees any of it | D-DK29, D-DK33 to D-DK36. Say if the wrong ship explodes (the fix is one id swap, [wave 6b](../analysis/dakara-e1-rebuild/packets/wave-6b.md)), and whether the fire keeps burning until you relog or leave (the emitter may loop) |
| DK-U28 | Complete 1652, then walk into the superweapon courtyard | 1653 "Superweapon" is accepted on its own (D-DK27). The step moves on entry, and both power supplies and the hologram pad at the courtyard centre (the Vocuum, DK-32c) become clickable | DK-U31 covers a player already inside; DK-U34 covers the pad |
| DK-U29 | Click each power supply (either order) | One dialog per click; the second moves the step and the radio call (5849) opens | Step 4937 reuses 5849: say whether the text fits that moment |
| DK-U30 | Close 5849, report to Bra'tac in the tent, take 1654 from him, then right-click the DHD at its SGC step | 5848 plays and 1653 completes. 1654's offer shows on Bra'tac; the Tau'ri and Jaffa get different lines (5850, 5851). At the DHD the dialling window opens; dial SGC W1 and walk through: O5961 completes on the crossing (C3); at the SGC, Hammond takes the report (US-31) | DK-33-r (D-DK24). The Vocuum objective (O5643, optional) is DK-U34 |
| DK-U31 | Accept 1653 while standing inside the courtyard | Nothing moves until you step out and back in | `enter_region` fires on entry only. Say if this needs a fix |
| DK-U32 | At each Livewire terminal (1649, then 1650): lose a game, then close the window mid-game, then click the terminal again and win | A loss or a close changes nothing: no item, no dialog, the step stays. The next click opens a new game. One win gives the item once; a second click after the win does not give it again | DK-14c, DK-15b (F42). A duplicate item or a terminal that never reopens is a fail |
| DK-U33 | On a Free Jaffa, before 1651's report right-click the Dakara DHD; then make Bra'tac's report (step 4932), right-click it again, relog, and right-click it once more | Before the report the window has no SGC W1. After it, SGC W1 is listed, and still is after the relog. A Tau'ri character who left the SGC by gate lists SGC W1 throughout (F40) | D-DK43. Dialling the SGC outside the story no longer strands you: the Gate Control screen dials home (DK-U35, D-DK40) |
| DK-U34 | At 1653's supplies step (after DK-U28), click the hologram pad on the bridge at the courtyard centre; relog on Dakara; then click both power supplies. On a second character, skip the pad and click only the supplies | The first click ticks the optional objective "Disable the vocuum projecting Ba'al's image to his troops" in the journal, and the pad stops being clickable, also after the relog. Both supplies still move the step and open the radio call (5849). Skipping the pad changes nothing: the step moves without it | DK-32c, D-DK45 (owner-delegated): the pad (template 457) and its place (PL-DK-A-14) are the architect's picks, LOW-MEDIUM. Say if the pad blocks the bridge walkway (the fix moves it 4 to 6 m along the bridge) or looks wrong for "Ba'al's image" (fallback: the old console look). No dialog opens; the journal tick is the feedback (D-DK31) |
| DK-U35 | At the SGC (any character; `.gotolocation SGC_W1` or a gate arrival), go up to the Control Room and right-click the "SGC Gate Control" screen beside Harriman. Dial Dakara E1 (or another gate you know) and walk down the ramp into gate 27 | The dial window opens on the first right-click and lists the gates you know. The gate opens, walking in loads Dakara at its plaza pin, and you can come back the same way | DK-SGC-02, D-DK40, D-DK46 (MEDIUM: the client's cursor for this prop is unchecked). If no cursor or window appears, say so (fallbacks: bind dialog set 6891, or spawn a DHD prop). If the ramp stops you short of the gate, say where |
| DK-U36 | From the Dakara or Omega DHD, dial SGC W1 and walk through | You arrive standing on the Gate Room floor about 13 m in front of the gate and left of its axis, facing into the room, not in or under the gate | DK-SGC-01, D-DK44, D-DK47. Until the SGC campaign's US-34 merges, the three Gate Room Jaffa (14 m away) may attack (D-US5) |
| DK-U37 | On a Tau'ri at 1568 step 4638 (Gate Control glowing), right-click the screen; then right-click it again | The first press shows 5383 and moves the step to 4639, and **no** dial window opens. The second press opens the dial window | F46: a matching interact chain takes the click (US-22) |
| DK-P1 | Walk from the gate plaza toward the command tent in camp A; right-click the flap around (121.5, -19.04, 265.2) | World 62 loads; you stand in the furnished tent's front room at (71, 0.05, 30), able to move | The tent assignment and flap position are LOW-confidence map estimates; record corrections by PL-DK-A-01 |
| DK-P2 | In world 62, right-click each exit flap, around (70.74, 0, 39.4) and (70.52, 0.05, 34.5), returning between clicks | Either exit takes you to the open court on world 61 at (141, -20.8, 288), able to move; no immediate repeat teleport | PL-DK-B-02/B-03 and PL-DK-A-04; the inner flap's role is inferred |
| DK-P3 | On world 61 right-click Moh'katan's flap around (164, -21.33, 276) | It leads to the same furnished world-62 room, at the same front-room arrival | PL-DK-A-03; note if the prop is hidden by the tent mesh |
| DK-P4 | While inside world 62, log out and back in, then use either exit | You return inside the tent, remain able to move, and either exit still leads to the outdoor court | Checks the instance and position restore; no mission scene is authored yet |
| DK-P5 | Walk to the Med Tent area around (121.6, -21.08, 283.2), die and respawn if the GM tools allow it | Respawn at the Med Tent point on world 61; never at (0, 0, 0). A death inside world 62 uses its existing central respawner 25 | PL-DK-A-02 and PL-DK-B-01; note which respawner the server selected if the gate plaza is closer |
| DK-P6 | Walk through the command and Moh'katan tent areas, Stargate Plaza, and Superweapon Courtyard | The four named regions trigger at useful positions without overlap or false detection on another floor | The regions are authored cylinders; DK-05 adds a separate speculative Repository area |
| DK-P7 | At the gate plaza find Rak'nor around (103.5, -16.8, 238.5), then enter either tent flap | Rak'nor is named and visible; Bra'tac and Moh'katan stand in the shared interior near (69.5, 0, 27.6) and (73.6, 0, 27.6) | No mission dialog is bound yet; this checks static appearance and placement |
| DK-P8 | Go to the military outpost near (290, -17, 95) and walk through its discovery cylinder | Loth'ta is named and visible; the Naquadah Repository discovery appears at a useful location | Both are speculative. Record corrected coordinates as DK-05-A-01 if the client scene contradicts the estimate |
| DK-P9 | Relog once on world 61 by Rak'nor and Loth'ta, and once inside world 62 by Bra'tac and Moh'katan | All four static actors are still present in their worlds; the world-62 tent remains usable | Mission dialog and step-gated restore chains arrive in later packets |

Logs: `event = 'content.send_system_mail' AND chain_id = 8002` (`outcome = 'sent'` once per character); `body CONTAINS 'granting stargate address' AND stargate_id = 5`; a refused dial is `onDialGate` with a `reason`.

## SGC_W1 (Human Union start)

World 58, the Stargate Command tutorial base, after the opening missions. A Human plays Carter's virus, the Failsafe, the route fights, the Gate Room and the requisitions room, then leaves through the gate to Dakara; later a Human comes back from Dakara for the generator and the Omega hand-off, and a Free Jaffa gets a shorter route with no tutorial and no letter. Full steps with the evidence to check: [U1](../analysis/union-sgc-continuation/uat-U1.md) (to the Dakara arrival), [U2](../analysis/union-sgc-continuation/uat-U2.md) (the round trip, 1654 and 1655 for both races) and [U3](../analysis/union-sgc-continuation/uat-U3.md) (the Omega arrival). The ledger stays canonical: [union-sgc-continuation](../analysis/union-sgc-continuation/README.md).

**Status:** Not yet run in a client. The chains are covered by database and executor tests only.

**Prerequisites:** a local server build from the SGC branch (not the colo); a fresh Human Soldier; a Free Jaffa for the 1655 rows; the Dakara and Omega arrivals present on the same build. The expected arrival position (167.00, -10.80, 18.00) in SG-7, SG-8 and SG-9 needs Dakara's `dakara/dk-sgc` (gate 27 pin) merged on the same build; without it the arrival is the gate row (172.79, -8.47, 6.014) and those position checks are NOT RUN, not FAIL.

| # | Do | Expect | Report if | Lab result |
|---|---|---|---|---|
| SG-1 | As a fresh Human, finish "Locate Col. Carter", press Carter, then the glowing terminal, then Carter again | The virus mission is accepted, the terminal glows, then the next mission is offered | A press needs two clicks to show anything | Not yet run |
| SG-2 | Close the radio report, walk to the Failsafe room with Carter following, press the Failsafe Device | Carter follows (she may stall; say where), the device completes the mission, two new missions appear | The mission cannot finish, or Carter blocks you | Not yet run |
| SG-3 | Kill the first Jaffa pair, then the second pair, relog, then kill the five route Jaffa | Each mission completes in turn; after the relog the finished pair is gone and the five remain | A pair reappears after a relog, or a mission does not complete | Not yet run |
| SG-4 | Enter Gate Control, press the gate terminal, kill the three Gate Room Jaffa, then relog | A monologue plays, the Jaffa die, you, Carter and Hammond move for the briefing, and after the relog the Gate Room is empty | The Jaffa attack the moment you enter, or any of the three people is missing | Not yet run |
| SG-5 | Open the six requisition crates | Five show what you found; the sixth only changes its marker; the mission completes | A crate cannot be pressed or sits inside a wall | Not yet run |
| SG-6 | Accept the next mission from Hammond or Teal'c, then press Harriman | The gate dials; about 3 s later you load into Dakara at the gate | A crash, a hang or no arrival | Not yet run |
| SG-7 | Return from Dakara with the generator mission, brief with Hammond, press Carter, then Harriman | You land on the Gate Room floor; you get the generator once; you go back to Dakara still holding it | The generator is lost or doubled | Not yet run |
| SG-8 | Come back for the turn-in, press Hammond, then Woolsey, then Hammond, then Harriman | One Woolsey with "?"; her mark clears on accept; you get a letter once; the gate sends you to Omega | Two Woolseys, no letter, or two letters | Not yet run |
| SG-9 | Repeat SG-8 as a Free Jaffa | No tutorial mission appears; no letter; you still reach Omega | A tutorial offer, a story Jaffa in the base, or a letter | Not yet run |
| SG-10 | On the Omega arrival, read your position and facing | You stand on the gate plaza at x 34.70, y -51.28, z -142.00 | Wrong place, in a wall or in the air. Facing is recorded, not graded (the heading is not carried) | Not yet run |

Known limitations: [release notes](../analysis/union-sgc-continuation/README.md#known-limitations-and-release-notes).

## Beta_Site_Evo_1

World 23, the first shared Union field map. A Human, a Free Jaffa and an Asgard each arrive from Omega on a different mission and play a different arc: Human 1423 to 1427, Free Jaffa 1500 to 1502, Asgard 481 to 479. Row ids are the campaign's UB-U ids. Design and evidence: [reference page](../content/beta-site-e1.md), [ledger](../analysis/union-beta-e1-continuation/README.md), [packet spec](../analysis/union-zone-planning/beta-packets/UB-90-99.md).

**Status:** Pending a client run; none of these rows has been run. The chains, spawns and cross-race guard are covered by live-database tests, so a failing row is a map, client or draw problem first. The lab-driven rows (UB-90) need the owner's approval for lab use. Stage characters with the lab server's `server_stage_fixture` instead of playing the Omega arcs.

**Prerequisites:** a server build from `main` at or after Beta's merge (#1916) and UB-50a (until UB-50a is on main, use `union-beta/integration`). Human, Free Jaffa and Asgard fixture characters at the setup state in each row. Stand 4 to 6 m from a target before clicking it, and clear open dialogs first. A row that cannot run is `not-run`, never `pass`.

**Known gaps (not failures):** the Asgard arc is unreachable for a real player until Omega's UO-16 delivers one (HELD-B16), so use a fixture. 1425 and 1427 stay open by design (D-UB5 A). A blank dialog header on speaker 0 "Not Set" is cosmetic (UB-U2b). Mission reward columns stay 0 (D-UB8, amended by U-D07); XP is paid by chains 23480-23496 and naquadah arrives with UB-50b2.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| UB-U1 | Human fixture on Omega with 1423 accepted and S4223 active: dial gate 6, then dial back | You arrive at (635.761, -60.134, 388.448) facing +X, and the Omega address is granted. Dialing back lands you at the Omega gate | Chains 23001-23003 |
| UB-U1b | Open the journal before and after a chain advances an SGU step (Human at 1423 S4223; Asgard at 443 S1486) | Record whether the client lists the step and objective and whether the objective text updates | Every SGU step carries `en=false`, which the server never reads; the screenshot is the evidence |
| UB-U2 | Walk the gate plaza, Command Post, barracks, Quartermaster and Science front | Every cast and life NPC stands on the ground, not in the air or in a wall. Clicking a life NPC does nothing | |
| UB-U2b | Human at 1427 S4248 (dialog 4663) and Free Jaffa at 1502 S4377/S4378 (dialogs 5042, 5043): read the header | Speaker 0 "Not Set" gives a blank header. Cosmetic: record it | |
| UB-U2c | Stand at each object (templates 2320-2326, 2328-2335) and compare its draw with its name | The draw matches. A wrong or missing draw names the template | Fallback mesh is 445's ring switch |
| UB-U3 | Human fixture at 1423 S4223: arrive, talk to Carter, then do 1423, 381, 473, 478 in order | Each click shows a dialog on the first press; each mission completes in order | Chains 23020, 23040-23052, 23070-23099, 23100-23129 |
| UB-U3b | Human at 381 S1409: collect 3 cages, relog, collect 5, turn in to Felger | The count survives the relog as designed, Felger takes 5 and the cage stack is right | Record whether a cage clicked before the relog can be clicked again |
| UB-U3c | Human at 1423 S4223: check each offer before you accept | Carter offers only the next mission: 1423, 381, 473, 478. No later offer shows early | |
| UB-U3d | Human at 1423's last step: look at Carter's overhead marker while the 4643 bind is live, then after chain 23022 unbinds it | Record the marker before and after | Screenshot evidence |
| UB-U4 | Human fixture with 478 completed: run to 1425 S4244 and 1427 S4250 | 1425 and 1427 stay open in the journal and 1426 completes | D-UB5 A: no Jackson or Woolsey on Beta |
| UB-U4b | Human at 1425 S4244: run chains 23165 or 23166, then finish 1426 | Item 4832 (the camera) appears in the bag, then 23169 removes it on 1426 | |
| UB-U5 | Asgard fixture (archetype 5) at 481 S1760 with item 3399: arrive, talk to Carter, beam up, talk to Mimir, then 420, 421, 1147, 443, 477, 479. Beam down and up again at any point | Every mission completes in order; each beam click moves you to the deck or the ground | Chains 23310-23467 |
| UB-U5b | Asgard at 420 S1455: collect 3 scanners, relog on the deck, beam down, collect 5. Click Mimir before the 5th | Mimir shows dialog 1954 (not the turn-in) before the 5th, and takes 5 after | |
| UB-U5c | Asgard at 477 with the four subject binds live: click Carter, Debeaux, Felger and Satterfield | Each click gives visible feedback on the first press (a dialog, or the objective tracker or journal updating), and the blurb does not re-show after the objective completes | |
| UB-U6 | Free Jaffa fixture (archetype 7) at 1500 S4369: arrive, talk to Carter, take the ring pair to the Nine Peaks camp, talk to Ras'nor | 1500 and 1502 complete | 1503 is not built (D-UB5 A) |
| UB-U6b | Fixtures at steps showing buttons 247, 456, 457, 458, 575 and 576: press each | Each press reaches the server and the keyed chain fires on the first press | |
| UB-U7 | Die near the gate, then near the infirmary (GM damage command) | You respawn at respawner 6, then 7, never the origin | |
| UB-U7b | Human holding cages 3635 in two stacks at 381's turn-in | The lowest-slot stack is removed and the other stays (which one depends on whether the split went to a higher or lower slot): a known gap, record what is left | |
| UB-U8 | Free Jaffa at 1502's first step: take ring 148 near the gate to the SW ring and back | The ring UI lists the destination and you arrive and return | Ring regions 2300 and 2301 |
| UB-U9 | A Human, a Free Jaffa and an Asgard fixture on Beta at once: each clicks Carter in turn | Each sees only their own race's dialog. The Human and Free Jaffa never see the beam objective | Needs lab parallel clients |
| UB-U10 | Asgard offered 477 (dialog 1997), then 479 (dialog 3228): page through each | Accept shows only on the last screen (64049, 64068), and pressing it accepts on the first press | |
| UR1 | Human completes 1423 on Beta | +300 XP (chain 23480) and +60 naquadah (the naquadah half needs UB-50b2, otherwise not-run) | Graded from UB-U3 run A; no run of its own |

Logs: `Content: advancing step`, `Content: completing mission` and `chain matched` with the chain ids in the notes above (service `cimmeria-cell`). The verifier greps the exact text in `crates/cell-content/` before quoting it.

## Union Omega

The induction route through Omega Site (world 18) and the Omega Command Center (world 80): the beam into the Command Center, Jackson's Human offer (mission 1423), Bra'tac's Free Jaffa offer (mission 1500), the re-offer after an abandon, the services and the ambient crowd. Design, decisions and the packet list: [the Union Omega ledger](../analysis/union-zone-planning/omega-work-packets.md); chains: [mission-chains](../content/mission-chains.md#union-omega-worlds-18-and-80).

**Status:** Pending a client run. The induction code and seeds have merged (PRs #1902, #1908, #1911). The hub vendors, trainers, services and the Asgard stores (R5 below) are merged on the campaign branch `union-omega/decisions-2026-10-19` and not yet on `main`. Live-database and executor tests pass, but no step below has been run in a client. The live walk is packet UO-U1 (R1-R5): the owner runs it in the lab and has not yet; agents never use the lab, so there are no results to quote yet (`worknotes/UO-U1-results.md` does not exist). The Asgard rows (A1-A4) need a playable Asgard start, which does not exist (F42).

**Prerequisites:** a server built from `main`, the lab (`lab-uat` skill and [live-research-lab.md](live-research-lab.md)), and four fixtures staged with `server_stage_fixture`: R1 Human (archetype 1-4, mission 1655 `active` at step 4940, in `Omega_Site`), R2 Free Jaffa (archetype 7, same), R3 re-offer (Human, 1655 `completed`, 1423 not held, in `Omega_Site_CmdCenter`) and R4 services (a Human, then a Free Jaffa). The full table is in [UO-U1 § Preparation](../analysis/union-zone-planning/omega-packets/UO-U1.md#preparation-the-lead-before-any-driver). Results go to `omega-packets/worknotes/UO-U1-results.md`, which does not exist yet.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| UO-H1 | Play a Human into `Omega_Site` | You stand on the hub | Log: `fire_player_loaded: matched`; `Content: adding dialog set` (map 7015, slot 65) |
| UO-H2 | Click Modi | One dialog on the first click | One `interact: per-player dialog set` line |
| UO-H3 | Close Modi's dialog | It closes | `fire_dialog_choice: matched`, then `Content: removing dialog set` |
| UO-H4 | Walk onto transport pad 14 and pick the Command Center | You arrive in world 80 | `fire_teleport_in: matched`; `Content: advancing step` (1655 to 4942); `Content: adding dialog set` with `interactions_count = 1` |
| UO-H5 | Click Jackson | One dialog (4641) on the first click; Bra'tac, Teal'c and Thor show no use prompt | One `interact:` line |
| UO-H6 | Log out and back in, in world 80 | Jackson still offers | `Content: adding dialog set` with `interactions_count = 1`, never 2 |
| UO-H7 | Accept on the last screen of 4641 | The dialog closes and the tracker shows 1423 | `Content: removing dialog set` **before** `Content: completing mission` (1655); then `Content: accepting mission` (1423); `Content: granting stargate address` (6); no `accept_mission refused by offer guard` |
| UO-H8 | Open the stargate dial list | Beta is listed | The address row in the packet tap |
| UO-H9 | On a second Human, die on the hub | You respawn on the gate plaza | `respawner_id=180`, `respawner_name="Omega Site Gate Plaza"`. The legacy `.kill` command is not registered, so check `.help` for a self-damage command; with none, record BLOCKED |
| UO-J1 | As a Free Jaffa in world 80, click Jackson | No dialog, no prompt | No `interact:` line naming slot 63800 |
| UO-J2 | Click Bra'tac and Accept (same rows as H5-H7 with map 63801, dialog 5025) | The tracker shows 1500, never 1423 | `Content: accepting mission` (1500) only |
| UO-O1 | Play a Human with 1655 done and 1423 not held into world 80 | Jackson shows an available marker | `fire_player_loaded: matched` (63840); `Content: adding dialog set` (63802) |
| UO-O2 | Accept 4641 | 1423 is back in the tracker | `fire_dialog_choice: matched` (63842); no `Content: completing mission`; no gate grant |
| UO-O3 | Abandon 1423 from the mission log, in world 80 | Jackson offers again | `Mission abandoned`, then `fire_mission_abandoned: matched` (63841), then `Content: adding dialog set` (63802) |
| UO-S1 | Click the banker in the hub | The vault opens on the first click | `bank.banker_interact` span |
| UO-S2 | Click the Team registrar, then the Command registrar | `CreateTeamWin`, then `CreateCommandWin` | `org.registrar_open` span, twice |
| UO-S3 | Click each Tau'ri and Jaffa vendor (R4), then buy one item | The store opens on the first click | Spans `vendor.open_store`, `vendor.purchase`. Selling back is refused by design (S14). The full vendor rows are R5 S12-S13 below |
| UO-S4 | Click one airman and one Free Jaffa Warrior | A name, no prompt, nothing opens | No `interact:` dialog line for templates 63860 and 63861 |
| UO-S5 | Read the boot log | The `DB-driven NPC population spawned` count matches the seeds (99 Omega spawns: 91 in world 18, 8 in world 80; plus the 7 stock hub spawns) | |

Two observations are owed from the executor-level reviews and only a client run can settle them: `interactions_count = 1` on every `Content: adding dialog set` line, and `Content: removing dialog set` before `Content: completing mission`.

Across the whole route, no `Content: completing mission` line for 1655 may appear before UO-H7 (F21).

### R5 hub services (W8, W9 and the Asgard stores)

Run in `Omega_Site` (world 18). No row needs a mission. The points of every NPC, the vendor `buy_count` table and the purchase list are in [UO-U1 § R5](../analysis/union-zone-planning/omega-packets/UO-U1.md#r5-hub-services-w8-w9-and-uo-3740-w11); the spawn id is the entity to click. Stand 3-4 m away and click each NPC once; every row needs visible feedback on that first click. Note the use-prompt icon each NPC shows (D-UO35). A Human covers the SGC wing and the Common Area, a Free Jaffa the Free Jaffa wing; both run S6. **Results: none yet.** Every row is UATPending until the owner runs it; the server side is covered by live-database tests with revert proofs, the client side by nothing.

| # | Do | Expect | Check (exact log text) |
|---|---|---|---|
| UO-R5-S6 | Click trainers 63804-63808 as a Human, then as a Free Jaffa | The trainer window opens on the first click and lists the clicker's own tree at all five | INFO target `abilities`, "Sent onTrainerOpen", `event="trainer_open"`, `list_id=1`, `trainer_template_id` = the spawn id; `offered` by archetype: 1 gives 72, 2 gives 64, 3 gives 59, 4 gives 65, 7 gives 51. No WARN `trainer_empty_offering` or `trainer_offered_unbound` |
| UO-R5-S7 | Click the auctioneer 63819 | Chat: "The auctioneer opens the Black Market. (No window? The Black Market needs the Cimmeria client patch.)"; the window only with the client patch | INFO "fire_interact_tag: matched", `tag=UnionOmega_Auctioneer` (chain 63850); `onBMOpen` in the packet tap. A `bm.open_refused` row within 5 m is a FAIL |
| UO-R5-S8 | Lose some health if a way exists (no hostile on the hub; check `.help`), click the medic 63818, then click again at full health | Health refills; chat from "Castle Medic": "Your injuries have been seen to, and you are patched up and ready to go." both times | Per click: "fire_interact_tag: matched" `tag=UnionOmega_Medic`; "Content: ChangeStat applied" (`stat_id=7`, `set_to_max=true`, `cur` = `max`, `chain_id=63851`); "Content: npc bark" (`screen_id=63905`, `speaker="Castle Medic"`, `channel=say`). With no way to lose health, grade the refill half BLOCKED |
| UO-R5-S9 | Die near the Infirmary (BLOCKED if no self-damage command exists, as UO-H9) | Respawn at the Infirmary | INFO target `player.respawn`, `respawner_id=181`, `respawner_name="Omega Infirmary"` (39.00, -44.90, 3.00) |
| UO-R5-S10 | Click the eight crafting guides (63810-63817) | Chat from "SGC Scientist": "Three vendors sell X Components: Human X Components in the SGC wing, Common X Components in the Common Area, Jaffa X Components in the Free Jaffa wing."; no window | "fire_interact_tag: matched" with the guide's own `tag`, then "Content: npc bark" with the chain (63852-63855) and screen (63901-63904); no `trainer_open` row |
| UO-R5-S11 | None | The inn and battlemaster were not built (D-UO32 (a)) | Grade N/A; no spawn 63822 or 63823 exists |
| UO-R5-S12 | Click every vendor in the points table | The store opens on the first click | INFO target `vendor`, "vendor: store opened" (`event=store_opened`), `buy_count` per the vendor table (20 for weapons, crafting and consumables, 18 for Human Armor, 17 / 16 / 14 / 15 for Jaffa Armor T1-T4); span `vendor.open_store`. `sell_count` is 0 for a bag without designs 21, 55 or 3437 |
| UO-R5-S13 | Buy the six items in the purchase table (Human: AR 21 Assault Rifle 1 000, BDU Boots 100, Health Slappack TC1 25, BMAS-5 Field Crafting Tool 125; Free Jaffa: Serpent Staff 200, Standard Boots 100) | Each item lands in the bag; naquadah drops by its price | INFO "vendor: transaction committed", `action=buy`, `price`, `cash_before` minus `cash_after` = price; span `vendor.purchase` |
| UO-R5-S14 | Drag one bought item back onto the store that sold it | Chat "This vendor will not buy that item." | INFO "vendor: request refused", `reason=not_sellable`. If the client sends nothing, note it; not a FAIL |
| UO-R5-A1 | As an Asgard, click the Asgard trainer 63809 | The Asgard tree on the first click | "Sent onTrainerOpen", `trainer_template_id=63809`, `list_id=1`, `archetype_id=5`, `offered=66` |
| UO-R5-A2 | Click Programs 63824-63827, Armor 63828-63831 and Crafting 63832-63835 | The store opens on the first click | "vendor: store opened", `buy_count` 20 (Programs), 14 (Armor), 20 (Crafting) |
| UO-R5-A3 | Buy the Warrior Attack Program (600) at 63824 and the Fyrstyr Absorption Vest (500) at 63828 | Naquadah drops by the price | "vendor: transaction committed", `action=buy` |
| UO-R5-A4 | The Council hearing and the 481 offer | Not built (UO-41, UO-42 are stubs) | Record NOT RUN |

Rows A1-A3 need an Asgard (archetype 5) character. Character creation has no playable Asgard start (F42), so grade them BLOCKED; any tester may click the Asgard NPCs earlier as an S12 store-open check.

**Known issues (not failures).** Nothing bought on the hub sells back: every Omega vendor's sell list is list 2, which buys only designs 21, 55 and 3437, and none of them stocks those (S14 checks the refusal line, not a sale). The Black Market window needs the client patch. The inn and battlemaster do not exist. The Asgard hearing (UO-41, UO-42) is not built, and by the D-UO34 default mission 1522 stays sealed as shipped and Otin does not speak. The `.kill` command is not registered, so S8's refill half and S9 may be BLOCKED. Any FAIL or BLOCKED row from the owner's run is added here when `worknotes/UO-U1-results.md` exists.

## Mission data lock

When the server cannot read a character's saved missions at login, it locks their missions instead of treating them as never taken (TG-DB-12, D-TG18). Background: [mission-system.md](../gameplay/mission-system.md#unreadable-saved-missions-tg-db-12).

**Status:** Ready to test on a local server only; not yet run by a person. The automated guard is `live_db_unreadable_missions_block_reaccept`.

**Prerequisites:** an operator with `psql` on a local server, and a character with at least one completed mission that a chain or NPC would offer again (for example a finished Cellblock mission). The lock needs the read to fail, so the operator breaks it on purpose: `REVOKE SELECT ON sgw_mission FROM "<server role>";` before the login and `GRANT SELECT ON sgw_mission TO "<server role>";` to end it. Never do this on the colo.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| ML-01 | Revoke the read, then log the character in | Login takes about 1.5 s longer and finishes; the journal is empty. SigNoz: `player_load_degraded` with `reason = missions_query_failed` and `attempts = 4`, then `mission_state_locked` | |
| ML-02 | Talk to the NPC or walk into the volume that offers the completed mission; try to accept it | "Mission data unavailable, try again shortly." on the first press; nothing is accepted. Pressing again within 5 s shows no second line. SigNoz: WARN `mission_state_unknown`, `reason = saved_missions_unreadable`, with `suppressed` on the next row | The completed row in `sgw_mission` is unchanged |
| ML-03 | Grant the read back and wait up to 30 s | "Mission data restored."; the journal fills with your active missions. SigNoz: `mission_state_recovered`, then `player_loaded_replayed` if a login chain was dropped | A login (`player_loaded`) chain dropped during the lock re-fires now; any other refused chain does not: trigger it again |
| ML-04 | Retry ML-02's offer | The offer guard judges it as normal: a completed, non-repeatable mission is not offered again | |

## Telemetry gaps

The telemetry-gaps campaign made the server, the lab and the client telemetry DLL log enough that a session can be explained from SigNoz alone: how it ended, what each system refused or dropped and why, and who it happened to ([ledger](../analysis/telemetry-gaps/README.md), closed 2026-10-11). The owner skipped lab UAT during the campaign, so none of these rows has been read back from a real session yet. The shutdown save and the mission data lock, which came from the same campaign, have their own sections: [Shutdown save](#shutdown-save) and [Mission data lock](#mission-data-lock).

**Status:** server and lab rows (TG-UAT-S, N, G and L): Ready. Client DLL rows (TG-UAT-C): owner only, in the lab, before the next signed launcher release (D-TG4). Launcher rows (TG-UAT-R): Ready once the launcher release triggered on 2026-10-11 is published. #1645 has merged (2026-10-11), and the owner triggered a launcher release that carries the DLL changes.

**Prerequisites:** a character on the colo (or a local server); SigNoz access ([Checking SigNoz](#checking-signoz)). Most rows ask you to play normally and then find a row: write down the time of each step. Server rows are `service.name = 'cimmeria-server'`, client DLL rows `service.name = 'cimmeria-client'` (the DLL's own target is the `client_target` field), and lab daemon rows `service.name = 'cimmeria-lab'`. Every server row below should carry your `account_id`, `account_name`, `player_id` and `player_name` once you are in the world; a row without them is a finding.

### Session lifecycle

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| TG-UAT-S1 | Log in and enter the world | `session.start` with `entry = login` and `cimmeria.session_kind = player` (or `lab` on a lab test account). The **World entry complete** row has `client_telemetry` = `present`, `absent`, `ambiguous` or `unknown` | `present` needs a launcher build with the `mid` claim (TG-UAT-R2); until then expect `absent` or `unknown` |
| TG-UAT-S2 | Travel through a stargate to another world | A second `session.start` with `entry = travel`, not a new login | TG-NET-15 |
| TG-UAT-S3 | Log out to character select | One `session.end` with `disconnect_reason = logoff_character_select`, carrying `logoff_requested`, `idle_ms`, `in_world`, `world` and channel health (`tx_outstanding`, `retransmits_total`, `srtt_ms`, `last_rx_age_ms` and the rest) | Before the campaign this ended no session row at all |
| TG-UAT-S4 | From character select, go Back to the login screen | `Client entities cleaned up` with `disconnect_reason = logoff` and a numeric `player_id` | |
| TG-UAT-S5 | In the world, pull the network cable (or kill the game in Task Manager) and wait 30 s | One `session.end` with `disconnect_reason = inactivity_timeout`; the inactivity row says `in_world`, `world`, `session_secs` and `tx_outstanding` | Tells "the client vanished" (`last_rx_age_ms` large) from "the server stopped acking" |
| TG-UAT-S6 | Log in again on the same account while the old session is still timing out | The duplicate-login row has `old_idle_ms`, `old_in_world` and `reason = duplicate_login`: INFO when the old session was idle 15 s or more, WARN otherwise | TG-NET-03 |
| TG-UAT-S7 | Be in the world during a colo deploy | `session.end` with `disconnect_reason = server_shutdown` for your session, then one `sessions_open_at_stop` row | Pairs with [Shutdown save](#shutdown-save) SD1 |

### Login and network

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| TG-UAT-N1 | Type a wrong password once, then log in properly | The refusal row names `account_name` (it used to say `user`); your Phase 3 login rows carry `addr` and your account | TG-NET-04, TG-NET-06 |
| TG-UAT-N2 | Log in to the shard list and close the game without choosing a shard; wait a minute | A reaper row for the unused SID: `reason = sid_unconsumed`, with your account and `age_ms` (`ticket_unconsumed` if you closed after choosing a shard) | TG-NET-05 |
| TG-UAT-N3 | Play normally for 10 minutes | No WARN-level `mercury.retransmit` storm; any `mercury.retransmit` row has `event = retransmit`, `age_ms`, `srtt_ms` and `send_kind`. With #1645 deployed, retransmit, backpressure, `tx_hole` and `rx_order` rows also carry your account and player | TG-MER-02 to TG-MER-04 |
| TG-UAT-N4 | As a GM, teleport (for example with `.gotoxyz`) | `wire.out.forced_position` with `send = sent`, `client_class` and `streaming_hint = method_116_unbound`; on the client side, a dropped `onPlayerTeleport` replays at INFO with `drop_class = known_unbound`, not WARN | D-TG17: method 116 is unbound on every client class; the drop is expected |

### Gameplay systems

Each row is something a normal session does; the check is that its failure or outcome row exists and names you.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| TG-UAT-G1 | Kill an NPC and loot it | `loot_rolled` with `loot_table_id`, `entries` and `dropped` (DEBUG; may need the trace index). The NPC's death row says `respawn_scheduled`, or `respawn_not_scheduled` with a `reason` | TG-ITM-02, TG-NPC-04 |
| TG-UAT-G2 | Die to an NPC and revive | `player.death` with `killer_id`, `world` and your identity; no `killer_name = ""` | TG-CMB-06 |
| TG-UAT-G3 | Try an inventory move the game refuses (for example an item into a bag that does not take it) | WARN `event = move_rejected` with a `reason` and the source container | TG-ITM-04 |
| TG-UAT-G4 | Accept a mission, advance a step, then relog | `mission_accepted` and `mission_step_advanced` with `event` and a numeric `player_id`; `mission.step_anchor` at each new step with `advancers` and `anchors`; at relog one `missions_restored` row listing `active` as `mission:step` | TG-MIS-01, TG-MIS-03, TG-MIS-05 |
| TG-UAT-G5 | Play one Livewire minigame to the end, then start another and close it at once | `minigame.claimed` with `ticket_age_ms`; `minigame.session_end` with `end_reason` (`victory`, then `client_closed`), `outcome` and `duration_ms`; the victory row says `validation = server` | TG-MG-03, TG-MG-07, TG-MG-08 |
| TG-UAT-G6 | Ride a ring transport | `ring.transition` rows (`hide`, `warmup`, `cooldown`) and one `ring.passenger_released` naming you | TG-MOV-04, TG-MOV-05 |
| TG-UAT-G7 | Two players, A and B. B adds A to a friends list and to the Ignore list. A logs out and back in. Then B takes A off the Ignore list and A relogs again | First relog: B's client shows no change for A, and `contacts.presence_fanout` for A has `ignoring_watchers = 1` and sends nothing to B. Second relog: B sees A come online | TG-SOC-04, TG-SOC-05, D-TG10. A behaviour change: presence (login, level, death, gate) now skips players who ignore the subject |
| TG-UAT-G8 | Two players: open a trade, then have one walk out of range | `trade.session_opened`, then `trade.session_cancelled` with `reason = out_of_range` | TG-SOC-06 |
| TG-UAT-G9 | Say something in spatial chat | `chat.spatial_broadcast` with `ignored` and your identity. Any `chat.malformed` or `chat.relay_failed` WARN in the session is a finding | TG-SOC-07, TG-SOC-08 |
| TG-UAT-G10 | Stand in Castle for 5 minutes with no NPC in view | Few or no `npc_ai.tick` and `movement.npc` rows for unwitnessed NPCs (they are sampled now); `instance_populated` rows at world load with `spawned` and `failed` | W1 noise reduction, TG-NPC-06 |
| TG-UAT-G11 | Run and turn on a flaky or throttled connection for 5 minutes (Wi-Fi at the edge of range, or a network limiter adding jitter), without a teleport | No `movement.speed_warning` row for you. If one appears, its `distance` and `dt_secs` fields are the 250 ms window's sums: record them | New with #1249. Before, packets 25 ms then 175 ms apart read as up to 4x top speed and warned. A real speed cheat still warns, but it is not a hand step. Owner runs it |

### Lab

Needs the live research lab, so owner only (ask before using it).

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| TG-UAT-L1 | Run any UAT section with `lab_uat_run` | The run ends with the `_session_end` row: `lab_logout`, then `lab_disconnect`, and the server shows `session.end disconnect_reason=logoff_character_select` followed by `Client entities cleaned up disconnect_reason=logoff`. The row passes | TG-PIPE-07, TG-PIPE-08 (S1) |
| TG-UAT-L2 | With `CIMMERIA_LAB_OTLP_ENDPOINT` set in `labd.env`, start and stop a lab client | `service.name = 'cimmeria-lab'` rows: `lab.client event = launched` (with `cause` and `grant`) and `event = stopped`; one `lab.call` per tool call with `outcome` and `duration_ms`. No local paths: the instance shows as its label | TG-PIPE-05, TG-PIPE-06, TG-PIPE-17 |
| TG-UAT-L3 | Check a lab session's server rows | `cimmeria.session_kind = lab` on `session.start`, `session.end` and any `playtest.friction` row | TG-NET-16, TG-NET-17 |

### Client DLL lab load check (D-TG4)

Owner only, in the lab, with the built i686 `cimmeria-client-telemetry` DLL from current `main` (with #1645 merged for C1-C3 and C8). This is the gate before the DLL ships in a signed launcher release. Filter `service.name = 'cimmeria-client'` and the session's `session_id`.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| TG-UAT-C1 | Load the DLL; log in and enter the world | `client.dll.attached` with `pid`; every row of the session carries `client_pid` (stamped at ingest). No boot-failure WARNs (`client.dll.uploader_spawn_failed`, `client.dll.bridge_failed`, `client.dll.input_unhooked`) | TG-PIPE-02, TG-PIPE-04, TG-PIPE-14 |
| TG-UAT-C2 | Quit normally from the game menu | One `client.session.end` with `reason = crt_exit`, then a final `client.telemetry.health` row with `final: true`. The game closes without a noticeable hang | TG-PIPE-03, TG-CLI-04. A normal quit goes through MSVCR80 `exit`, not `ExitProcess`; both are hooked, and the hook waits at most 1.5 s for the last upload |
| TG-UAT-C3 | Start again, enter the world, then end `SGW.exe` from Task Manager | The session has neither `client.session.end` nor a final health row: a killed process runs no exit hook, and that absence is how an unclean end reads (there is no reliable crash signal). The next session reports normally | Exercises the forced-quit path the PR asks for; `reason = exit_process` appears only on a quit that calls `ExitProcess` directly |
| TG-UAT-C4 | Check the final health row from C2 | It reports `upload_failures_total` and `last_upload_status` | TG-PIPE-13 |
| TG-UAT-C5 | Enter a busy world (Castle) and move around | Unknown-entity errors appear as `client.viewport.unknown_entity` with `entity_id`, `count` and `first_ts`: one row per entity, later counts on the rollup, not thousands of free-text rows | TG-CLI-01 |
| TG-UAT-C6 | Make one cooked category resync ([Cooked-data resync](#cooked-data-resync) CD1) | `client.cooked_cache.write` with `category_id`, `version`, `tier` (`cache` or `source_cache`) and `result` | TG-CLI-03 |
| TG-UAT-C7 | Load into a world (a hitch is normal while it streams) | Any `client.engine.hitch` row has `phase` and `phase_age_ms`, naming what the main thread was last doing | TG-CLI-05 |
| TG-UAT-C8 | Look at the boot rows of C1 | `client.hooks.iat.slot_mismatch` (on `recvfrom`, if it still appears) names `owner_module` and `owner_rva`. Write down the module: it says whether receive-side telemetry is blind | TG-CLI-07 |
| TG-UAT-C9 | Play a few minutes with sound | Audio stop rows name their cue; a stop whose name cannot be read is DEBUG, not WARN | TG-CLI-06 |
| TG-UAT-C10 | Look for any `unpack_fault` or `request_misparse` row | It carries `seq` and `wire_fingerprint`; with #1645, BigWorld messages right after it on the same thread carry `after_unpack_fault` and `seq` | TG-MER-12, TG-CLI-02. Rare; skip if none appears |

### Launcher

Not ready for UAT until the next signed launcher release.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| TG-UAT-R1 | Play through the released egui launcher and quit the game | The launcher sends `session_meta kind=game_exited` with the exit code and pid | TG-PIPE-12 |
| TG-UAT-R2 | Log in through the released launcher and enter the world | The server's **World entry complete** row says `client_telemetry = present`, with `client_telemetry_session_id` matching the client rows' `session_id` and a `client_machine_id`. Two machines behind one router read `ambiguous` | TG-NET-18, D-TG19. `present` is the launcher's claim, not proof |

**Things only a human can check:** that a normal quit doesn't hang the game (TG-UAT-C2); that the presence change (TG-UAT-G7) shows nothing in the ignorer's client.

Source: [telemetry-gaps ledger](../analysis/telemetry-gaps/README.md) and [close-out handoff](../analysis/telemetry-gaps/handoffs/2026-10-11-closeout.md); row names in [negative-logging-convention.md](../architecture/negative-logging-convention.md), [observability-target-catalog.md](../architecture/observability-target-catalog.md) and [client-telemetry.md](../architecture/client-telemetry.md).

## Launcher UAT fixes

The launcher-uat-fixes campaign ([ledger](../analysis/launcher-uat-fixes/README.md), PRs #1984 to #1988 and its close-out) fixed what the owner's laptop UAT of light in-place adoption found (F1-F6) and made "Upload debug logs" ingest launcher and game log lines into SigNoz (G1-G6). The step ids U1-U6 are the ledger's.

**Status:** UATPending. All code is merged; **no live UAT has run** (no laptop, lab or colo run). Owner only. **Ask the owner before any laptop use.** U6 needs the colo server and the launcher released together (the server first, or with the launcher; D-LU5).

**Prerequisites:** a launcher build with PR #1986 (U1-U3) and #1984 (U4, U5), or the release that carries all of #1984 to #1988 (U6); the laptop's half-adopted `C:\Temp\sgw` for U1; a fresh copy of the stock client for U2 and U3. Filter SigNoz on `service.name = 'cimmeria-client' AND cimmeria.session_kind = 'launcher'` (launcher rows are replayed under the client service; the `client.launcher.*` targets).

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| U1 | On the laptop's half-adopted `C:\Temp\sgw`, with a build that has PR #1986, press Recover | The adoption finishes and the folder is playable. SigNoz: one `adoption_tree_checked` row with `outcome = unrecorded` | D-LF1. The folder was adopted before the expected tree existed, so the check accepts it with a WARN. If Recover still fails, copy the row's samples |
| U2 | On a fresh copy of the stock client, run a light adoption to the end | It completes. SigNoz: `adoption_tree_checked` with `outcome = matched` or `accepted`, and `samples` listing any case-only or unexpected paths | A real `missing` or `changed` file must fail the check. Do not delete a file to prove it on the laptop copy |
| U3 | Adopt the stock client, which holds `Working/Binaries/wxRes/TerrainEdit_Gradient másolata.bmp` | The review and the adoption do not refuse the file (no `Name` reason) | D-LF3. LF-04 |
| U4 | Interrupt an adoption (close the launcher mid-move), then reopen it | One banner about the adoption; one recheck button; Install shows no primary button and no recovery text; Play shows one adoption line | D-LF5. LF-06 |
| U5 | Open the adoption review | One folder line with no `\\?\` prefix; counts in one place; hashes and ids behind "Release details"; the telemetry sentence has its space; the "Recover adoption…" trigger stays usable while its confirmation is open; the two confirmation buttons are spaced. **Recheck the clipping and overlap in screenshot 2 of the laptop worknote** | F5's clipping and overlap were never verified. Record what you see, with a screenshot |
| U6 | During a reconciliation, press "Upload debug logs"; then run the game once and press it again | First press: "Sent N lines. Reference …". One SigNoz filter on that reference shows the launcher lines. The second press sends only new lines. After a game run, the same reference also shows `client.launcher.game_log` rows | LF-15, LF-16, LF-19. A 429 or 503 ends `Partial`. Known limits: messages cut at 2,048 bytes; rows over 4,096 bytes after escaping are dropped by the server; lines beyond 20,000 new launcher lines and 20,000 new game lines per press are not uploaded; daily ceilings apply |

### Adoption no-relocation follow-up (AIP)

Use a build containing the [approved follow-up](../analysis/launcher-uat-fixes/README.md#adoption-follow-up-2026-10-23).
These rows supplement U1-U6, whose results remain historical. In the follow-up,
Recover must refuse interrupted legacy schema-1 movers; U1/U4 are not permission
to resume their relocations. **Pending owner UAT:** no physical picker, packaged
visual, native macOS, or real-client run is attested. Ask before laptop or lab use.

| ID | Action | Expected |
|---|---|---|
| AIP-U1 | With no valid install, press main-page Adopt an install once; cancel, then try a picker error | Immediate visible feedback; the existing workflow handles cancel/error and can retry |
| AIP-U2 | Adopt an approved fixture at its selected root on each supported native platform; reopen | No new content relocation into game; unchanged matched files retain names, bytes, and file IDs; approved individual changes/backups are recorded |
| AIP-U3 | Check valid managed/adopted installs with unavailable runtime/PhysX or a launcher minimum gate | Footer adoption button stays hidden; content validity remains separate from Play readiness |
| AIP-U4 | Run Repair, Update, then selective Uninstall on an adopted fixture with an unrelated extra file | Per-file maintenance preserves extras; Uninstall retains root, extras, and original-file backups |
| AIP-U5 | Reopen interrupted schema-1 adoption and abandon; separately interrupt/abandon schema-2 adoption | Legacy recovery refuses moving and metadata-only abandon retains bytes; schema-2 abandon rolls back approved individual changes |

### Path display and startup update follow-up (PDU)

Use the [bundled follow-up design and canonical checklist](../analysis/launcher-uat-fixes/README.md#path-display-and-startup-update-follow-up-2026-10-23).
**Pending owner UAT:** these rows do not attest packaged IPC/layout, a physical
picker, real launcher replacement/restart or a game run. Ask before laptop or lab use.

| ID | Action | Expected |
|---|---|---|
| PDU-U1 | Open Settings and completed adoption status for verbatim drive and UNC fixture paths; open maintenance confirmations | All visible absolute folders use normal Windows spelling; saving consent and reopening retains the exact native path and Show folder target |
| PDU-U2 | Start a configured Windows launcher with a newer signed offer | Startup checks once with visible feedback; Play is disabled and the main page offers Update and restart; no download occurs before the press |
| PDU-U3 | Press Update and restart once, then try a duplicate press; repeat with a saved Ready package | One inspect/prepare/apply sequence; immediate feedback; saved Ready skips download; Play stays gated until replacement startup |
| PDU-U4 | Fail a feed check with no known offer, then fail a recheck with an existing offer | First case shows retry feedback and permits Play after the bounded check; second retains the offer and keeps Play blocked, including after refresh |
| PDU-U5 | Fail preparation or lose its reply; reopen with active/reconciliation state | No automatic Apply or replay; Play remains blocked for owned update work; Settings exposes recovery status |

### Main-page layout follow-up (ML)

Use the [design and canonical checklist](../analysis/launcher-uat-fixes/README.md#main-page-layout-follow-up-2026-10-23).
**Pending packaged/player acceptance:** component tests, logic UAT and browser
fixtures do not attest actual packaged IPC, native macOS layout or a game run.
Ask before laptop or lab use.

| ID | Action | Expected |
|---|---|---|
| ML-U1 | Open a packaged launcher at normal and small window sizes; open Settings and return | Cimmeria Launcher title and gate tagline; no Patch Notes tab; Play, preferences and change summary remain reachable by scrolling |
| ML-U2 | Reopen a setup-complete adopted client, then inspect a setup-complete managed client; start Play and use Settings Check Play status; separately open a missing or interrupted install | Native setup_complete hides main-page recheck/archive without the false compatibility warning, including during a known non-reconciling launch; Settings gives first-press feedback and an adjacent result; genuine setup, errors and recovery remain visible |
| ML-U3 | Toggle client patches, launcher diagnostics and game diagnostics once each; reopen; fail one save | Immediate feedback; confirmed choices persist across reopen; failure restores confirmed state; a directly adopted client follows its saved patch choice on the next Play; a legacy-bound adopted client retains its reviewed patch binding until Repair |
| ML-U4 | Read Changes to your client and expand View all changes; perform an operation that changes native state | Main-page summary and detailed native rows refresh; errors or unreadable records remain explicit |
| ML-U5 | Offer a newer signed launcher while setup is complete; inspect through Settings Check Play status | Setup prompts stay hidden even when admission installation_id is withheld; Settings shows immediate feedback and its inspection result; Update and restart still blocks Play until replacement startup |
| ML-U6 | Press Adopt an install or Settings Choose SGW.exe; select the nested Working/Binaries/SGW.exe, then cancel and try a different executable | Native SGW.exe picker gives immediate feedback; the correct executable resolves its installation root and opens the existing review; cancellation and a wrong executable change no installation files; selection alone never applies changes |

### Embedded Windows payload follow-up (EP)

Use the [design and canonical checklist](../analysis/launcher-uat-fixes/README.md#embedded-windows-payload-follow-up-2026-10-23).
These rows are pending packaged acceptance. The owner authorized a launcher
release from main after the embedded-payload PR merges, retaining the Windows
ZIP. Ask before laptop or lab use; release GO does not authorize those sessions.

| ID | Action | Expected |
|---|---|---|
| EP-U1 | Unzip the new Windows ZIP into a writable clean folder and start its sole EXE | Launcher prepares verified Play resources without companion folders; no game launch or download occurs merely from opening it |
| EP-U2 | With all launchers closed, remove one ordinary cached payload file and reopen; keep another launcher open while starting a build with changed payload bytes | Missing file is repaired from embedded bytes; the active version remains available while the new version uses its own cache |
| EP-U3 | Update an older multi-file Windows launcher with a signed single-EXE ZIP using Update and restart; separately unzip the Mac release | Windows replacement starts with verified cached resources and leaves old sidecars alone; Mac still presents one Cimmeria Launcher.app with bundled resources |

**What this run risks (owner decision, D-LU3, D-LU4):** chat and character names in the game log leave the machine, and only a per-word scrub (paths, IPs, URLs, `@`, GUIDs, long hex) applies; secrets under 32 characters or split by dots are kept; log rows can be forged by a log-token holder; the install and address budgets are speed bumps. The full list is in the [ledger close-out](../analysis/launcher-uat-fixes/README.md#owner-risks-accepted-under-d-lu3-and-d-lu4-nothing-was-removed-to-avoid-them).

### Legacy PhysX offer follow-up (LP)

Canonical steps and acceptance state: [launcher UAT ledger](../analysis/launcher-uat-fixes/README.md#legacy-physx-offer-follow-up-2026-10-23).
All rows are pending packaged acceptance. Installing a system prerequisite or
using the lab requires the owner's explicit approval first.

| ID | Action | Expected |
|---|---|---|
| LP-U1 | On approved Windows missing the 2.6.3 core, open an adopted copy without the retained installer; press Install legacy PhysX… once, then repeat | Main-page offer, immediate feedback and one download/install attempt |
| LP-U2 | On an approved fixture, decline UAC or cancel the wizard, then retry and complete | Visible result/retry; offer hides only after native core detection; restart instruction remains visible |
| LP-U3 | Reopen after success; check a newer PhysX product lacking the core and macOS | Native detection controls visibility after reopen; missing exact core still offers; Windows controls hidden on macOS |
| LP-U4 | Inject download, response, size or hash failure | Clear failure/retry without MSI execution; Play policy and consent unchanged |

### Archive install handoff follow-up (AS)

Canonical steps and acceptance state: [launcher UAT ledger](../analysis/launcher-uat-fixes/README.md#archive-install-handoff-follow-up-2026-10-23).
All rows are pending packaged acceptance. Use an approved fixture; ask before
using the lab or owner machine.

| ID | Action | Expected |
|---|---|---|
| AS-U1 | With no installation and eligible idle native state, choose a verified archive or accept its Downloads offer from the main page and Settings | First-press feedback, verification progress, exactly one Install through fresh native admission; no second press |
| AS-U2 | Cancel with an old archive remembered, reject verification, lose a reply, reopen or dispose | No automatic Install or mutation replay; source RAR untouched |
| AS-U3 | Choose with existing installation, active owner or recovery-blocked state | No new installation; normal ownership/recovery rules apply |

## Launcher on Windows on Arm

The launcher-win-arm64 campaign ([ledger](../analysis/launcher-win-arm64/README.md), PR #2002) makes every launcher release carry a native Windows arm64 zip (`StargateWorlds-Launcher-windows-arm64.zip`, feed key `windows-aarch64`) beside x64, from one signed `latest.json`.

**Status:** UATPending. The launcher app itself was confirmed running on the owner's arm64 Windows laptop. The new release pipeline (hosted `windows-11-arm` build, two-zip feed, `windows-aarch64` updater pick) has **not** been proved by a real release, and no step below has run. Owner only; no lab use. WA-U2 needs the first release after the merge, and WA-U3 a second one.

**Prerequisites:** the Windows on Arm laptop; for WA-U1 the wave PR's CI run; for WA-U2 and WA-U3 the releases named in each row.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| WA-U1 | From the wave PR's CI run, download `desktop-launcher-windows-arm64-dry-run`, unzip it on the Arm laptop, run `cimmeria-launcher-desktop.exe`. | The window opens on the first run. Task Manager's Architecture column (Details tab) says ARM64. The main page renders. | A development build, so it isn't expected to install from the release manifest. |
| WA-U2 | After the first release with this change, download `StargateWorlds-Launcher-windows-arm64.zip` from `launcher-current`, then Install or adopt, and press Play once. | The launcher shows ARM64 in Task Manager. Install or adoption completes. Play starts the game, which runs x86-emulated. The dated release notes show the **Windows on Arm:** paragraph. | First real test of the release wiring (finding F13). |
| WA-U3 | After a second release, open the arm64 launcher from WA-U2, and separately an x64 launcher on the same laptop. | Each offers the new version and restarts into it. The arm64 build is still ARM64 and the x64 build is still x64. | D-WA3: no automatic cross-grade. |

## Launcher Play on Linux (Proton)

The launcher-linux-play-proton campaign ([ledger](../analysis/launcher-linux-play-proton/README.md), final PR #2032) lets the Linux AppImage press Play through an installed Proton. The full Deck run is in [worknotes/PP-U.md](../analysis/launcher-linux-play-proton/worknotes/PP-U.md) (attempt 4).

**Status:** UATPending. Attempt 4 (Steam Deck, Desktop Mode, GE-Proton11-11, the real release seed, an AppImage linked with lld) passed every row an agent could run. The game was quit at the EULA, so login, world entry and PhysX inside the world are **not** verified. Owner only for the rows marked so; no lab use.

**Prerequisites:** a Steam Deck with at least one Proton installed; an AppImage built after PR #2036 (earlier Linux launchers cannot unpack `client.rar`); `client.rar`.

| # | Do | Expect | Result (attempt 4) |
|---|---|---|---|
| PP-U1 | Extract the AppImage; run `--verify-embedded-payload` and `--self-test-rar`. | No `.exe` or `.dll` in the AppDir; `embedded payload verified: 4 files`; `self-test-rar: ok`. | PASS |
| PP-U2 | Desktop Mode, open Settings. With no Proton installed, look at the Play area. | The Play area names Proton and how to install it. With Proton installed, the picker lists Automatic and every installed Proton, and Automatic picks GE-Proton first. | PASS (picker, Automatic = GE-Proton11-11, no-Proton copy in a fresh state root). Picker hidden with no Proton: not observed. |
| PP-U3 | Fresh state root: install from `client.rar`, press Play once, then again, then choose 60 fps and press Play. | "Preparing" copy at once; one worker and one `SGW.exe`; prefix, DirectX pins and PhysX probe succeed; the window draws windowed with no focus change; a second press while running is refused; `DXVK_FRAME_RATE` is 30, then 60. First Play logs `saved_options="seeded"`. | PASS up to the EULA. The first-press copy reads "Preparing the game and waiting for its process…", not "Preparing Proton": the owner decides. |
| PP-U4 | Log in, enter a world, open the Black Market, quit normally. | The patched feature works; `process_exited`; Play is enabled again. | Not run: login needs the owner's account. Quit at the EULA gave `game_exited exit_code=0` and Play enabled again. |
| PP-U5 | Opt in to game diagnostics and play two minutes. | `game-telemetry-status.json` says `attached`; rows tagged `proton` reach SigNoz over https. | Local side PASS (`attached`, https upload, `bundle_sent=true`). Server-side tags not read. |
| PP-U6 | Game Mode: add the AppImage as a non-Steam game and press Play. | Reaches the login screen; the controller drives the launcher. | Not run. Follow-up, not a merge gate (OD-2). |
| PP-U8 | Install from `client.rar` and watch the phase lines. | "Copying…", "Reading the archive index…", "Unpacking…", "Expanding game files…", each with rate and ETA; no "Checking the download…". | Install PASS (copy 67 s, cabinets 116 s, under the 3m46s bound). Phase copy sits below the fold in the default window and was not read: owner. |

Known issues: the first Play logs a benign `display_settings_not_applied` WARN (F-U5); the first Play runs at 1024x768 (FU-10); fullscreen does not draw under Proton (FU-11).

## Launcher telemetry on Linux (LTL-U)

The launcher-telemetry-linux campaign ([ledger](../analysis/launcher-telemetry-linux/README.md)) changes how the launcher sends its own events and how the server pairs a game session with the launcher's telemetry stream. This is the owner's re-run on the Steam Deck.

**Status:** UATPending. **Not tested:** no live Deck run of this build and no lab run. The code is unit-tested and reviewed only. Owner only; no lab use.

**Prerequisites:**

- The campaign PR is merged and the colo is deployed. The server half (stream recording and the two new mint log fields) needs the deploy; the launcher half needs an AppImage built from the same release.
- Close the **Windows launcher** before the run, and any other launcher on the same home network address. Two live streams behind one address give `client_telemetry="ambiguous"`, not `present`, and that result tells you nothing about the fix ([B1](../analysis/launcher-telemetry-linux/worknotes/LTL-B1.md)).
- Opt in to game diagnostics in the launcher.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| LTL-U1 | On the Deck, adopt or install, then press Play, then quit the launcher normally. In SigNoz, look at the launcher session's `client.launcher.*` rows and the `pipeline_recovered` row. | Every launcher event of the run is there, including those from adoption, install and Play. Any `pipeline_recovered` row has `events_lost=0`; a run with no throttling has no such row. | The old build lost events once the server throttled them. A `held` count in `pipeline_recovered` is fine: one send of up to 200 events can be two or three chunks, and at 7 s spacing that can briefly pass the 10-per-minute quota. That means a 429, a 120 s hold and a retry, not a loss. |
| LTL-U2 | Press Play, log in, enter a world. Read the server's `World entry complete` row for your session. | `client_telemetry="present"`, and the `client_machine_id` is not `e3b0c44298fc1c14`. The Deck's mint row has `caller_forwarded=true peer_loopback=true`. | Before this fix the same run logged `absent`. If you get `ambiguous`, another launcher is live on the same address (see prerequisites). If the mint row shows `peer_loopback=false`, the container does not see the proxy as loopback (ops item OPS-LT2): record it, the server fix cannot help there. `client_machine_id` is a field of the `World entry complete` row; the mint rows do not carry it. |
| LTL-U3 | Turn Game diagnostics off in Settings while a send is waiting (do some actions, then switch it off within about 7 s). | No launcher rows with a later time. | Turning diagnostics off empties the in-memory queue without sending it. |
| LTL-U4 | Walk and run around in a world on the Deck. | Movement feels normal. | Parked from the 2026-10-26 run; not a telemetry check. |
| LTL-U5 | Press Play, quit the game, then immediately close the launcher window. In SigNoz, look at the last launcher rows of the session and for an `exit_flush_incomplete` row. | The last rows before the close (for example `launch_finished`) arrive, and there is no `exit_flush_incomplete` row. The close takes no more than about 3 s. | The exit flush waits at most 3 s. While the server asks the launcher to wait, the flush does not send, so events from the last seconds of a held session can still be missing. An `exit_flush_incomplete` row means the 3 s bound was hit. Record which. |
| LTL-U6 | After a long session, count the launcher session's rows in SigNoz. | A number to write down. The expected ceiling is 300 rows per launcher session. | Observation only (finding F8). The new queue holds up to 500 events, so a long session can run out of the server's 300 rows. This campaign does not change that budget. |

Rows U1, U2, U3, U5 and U6 are the telemetry checks; U4 is the parked walk test.

## Launcher cooked-data presync

The launcher-cache-presync campaign ([ledger](../analysis/launcher-cache-presync/README.md), PRs #2039, #2043, #2045) makes **Play** bring the Documents `Cache.en-US` up to the server's cooked-data versions before the game starts, so the roughly one-minute resync at character select no longer fires. A presync that fails blocks Play with the exact failure and a **Retry** button.

**Status:** UATPending. All code is merged. **No live Play against a real server and client has run**; the lab proved only that a composed cache gives `up_to_date` for all 21 categories. Owner only. **Ask the owner before any lab use** and wait until the lab is free. The `Profile::Firesky` Documents path has no automated test, so LP-U1 is its only check.

**Prerequisites:** Windows; a launcher built from `main` with PR #2045; a local server built from `main` after PR #2043 (LP-U1, LP-U3, LP-U4); the next colo deploy (LP-U2); game diagnostics opted in, for SigNoz.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| LP-U1 | On Windows, with a local server built from `main` after waves 2-4: in the launcher press **Reset client cache**, then **Play**, then log in and reach character select. | The status shows "Checking game data with the server…", then "Updating game data: …", then "Game data updated (N categories).", then the game starts. Character select opens with no minute-long hang. SigNoz (game diagnostics on) shows `cooked_presync_finished` outcome `synced` and `cooked_data.version_reply` `up_to_date` for every category, and **no** `cooked_data.sync_start` (server-side `cooked_data` events are OTLP only, so read SigNoz, not the local log). Client `cooked_cache.write` events with `version` equal to `previous` are normal (F21); one with a different version is a fail. A second Play shows "Game data is up to date.". | `cooked_cache.write` events with `version` equal to `previous` are normal (F21). |
| LP-U2 | After the next colo deploy, the same from a player install pointed at the colo. | The same, and `cooked_data_version_replies_total{outcome="full_resync"}` stops growing for launcher players (compare with the LP-07 baseline). | Ledger row is canonical. |
| LP-U3 | Stop the local server, press **Reset client cache**, then **Play**. Then start the server and press **Retry**. | First press: "Starting…" at once, then a failure naming the step (checking with the server), the server's `host:port` and the connection error, and why; the game does not start; the button reads **Retry**. Retry: "Starting…" at once, the sync runs and the game starts. The launcher log (or SigNoz) shows `cooked_presync_finished` outcome `failed` reason `connect_failed` with `launch_not_started` reason `cooked_presync_failed`, then outcome `synced`. | Ledger row is canonical. |
| LP-U4 | Start the local server with `CIMMERIA_COOKED_PRESYNC_DISABLED=1`, press **Reset client cache**, then **Play**. | The note says the server turned off the game data check, the game starts, and character select shows the old resync. The server logs `cooked_presync.refused` reason `disabled`. | Ledger row is canonical. |

Fixed in seed and overrides by dlg-parse-fix (dialogs 60150, 60151, 60110, 60104 spell numbers out; rule inferred, see docs/engine/cooked-data-pak-format.md "Authoring Dialog Text"). Lab re-check of CB-U10a and the K3 Banker visit pending.

## Lab CLI (`lab.exe`)

The lab command is the Rust `lab.exe` ([lab CLI in Rust ledger](../analysis/lab-cli-rust/README.md), packets `LX-`). CI tests it, and a coordinator ran the check on the real lab on 2026-10-12 (LX-20), with the user's OK; three interactive items are still owed (see Status). Run it again after a change to a terminal view or to completion: a person has to see the colour, the terminal views and the completion. LX-U13 to LX-U15 drive a game client, so **ask the owner before running them** and wait until the lab is free; the other rows only read.

**Status:** the code is complete and merged on the campaign branch; this check was run live on 2026-10-12 (LX-20) and every row passed except three interactive items still owed: `lab logs --follow` + Ctrl+C (LX-U9), the live `lab watch` view and a second Ctrl+C during a run (both LX-U14). The results are in the notes column and in the [ledger](../analysis/lab-cli-rust/README.md#lx-20-live-check-2026-10-12).

**Prerequisites:** a fresh `lab install --from <main checkout>` ([Install or update the lab](live-research-lab.md#install-or-update-the-lab); it refuses while an `SGW.exe` runs), then a new terminal so the new `lab.exe` and your `PATH` are in effect. Run the rows in order and write each result into the [ledger](../analysis/lab-cli-rust/README.md), with the date and the `lab version` line.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| LX-U1 | `lab` | The commands in four groups (Run and record UAT, Daemon, Instances and clients, Install and configure), examples and a footer; exit 0 | In a terminal: colour and aligned columns. Run 2026-10-12: pass. |
| LX-U2 | `lab help uat` | The `uat` page: arguments, a description and examples; exit 0 | `lab uat --help` shows the same page; `lab uat -h` a shorter one. Run 2026-10-12: pass. |
| LX-U3 | `lab stauts`, then `$LASTEXITCODE` | `unknown command 'stauts'` with a hint that names `status`; exit code 2 | Run 2026-10-12: pass. |
| LX-U4 | `lab version` | `lab <version> (<sha>)`, then `daemon <version>` (`daemon ● <version>` on a terminal) | `dev` instead of a sha means `lab.exe` was not stamped by `lab install`. Run 2026-10-12: pass. |
| LX-U5 | `lab status` | The daemon line, then one row per instance: account, client, port, lease, seed | Exit 1 when the daemon is down. Run 2026-10-12: pass. |
| LX-U6 | `lab doctor` | A check list with no FAIL | The two expected WARNs on a fresh setup are in [lab-contributor-setup.md](lab-contributor-setup.md). Run 2026-10-12: pass. |
| LX-U7 | `lab env` | The `labd.env` lines, with every secret shown as `<redacted>` | Run 2026-10-12: pass. |
| LX-U8 | `lab logs --lines 5 --instance p2` | The last five log lines of instance p2; a continuation line goes with its entry | Exit 1 with a message when there is no `labd.log`. Run 2026-10-12: pass. |
| LX-U9 | `lab logs --follow`, wait for a new line, then Ctrl+C | New lines print as they are written; Ctrl+C stops it with exit 0 | Owed: not checked live on 2026-10-12 (LX-20). |
| LX-U10 | `lab watch --once` | One snapshot of the newest batch, or the line `no batch`; exit 0 | Exit 1 when the daemon is down and there is no batch. Run 2026-10-12: pass. |
| LX-U11 | `lab golden show first-session` | The committed golden, or exit 2 with "no golden" while GD-10 has not recorded one | Needs no daemon |
| LX-U12 | `lab completions powershell --install`; open a new terminal; type `lab u` and press Tab | The first run says it added the line to your profile, and a second run says it is already there; Tab completes to `lab uat` | Edits `$PROFILE.CurrentUserAllHosts`. Run 2026-10-12: pass. |
| LX-U13 | (ask first) `lab uat first-session --rows FS-01,FS-02,FS-P1 --plan-only` | `plan: 3 row(s) ready on <instance>: <the rows>`; nothing is driven; exit 0 | Run 2026-10-12: pass. |
| LX-U14 | (ask first) One real run, `lab uat first-session --rows FS-01,FS-02,FS-P1`, with `lab watch` open in a second terminal | One progress line per run, then a summary; exit 0 when every row passes. `lab watch` shows the batch as `live`, then `done` | The lab must be free for about 10 minutes. Run 2026-10-12: pass. Owed: the live `lab watch` view and a second Ctrl+C during a run (LX-20). |
| LX-U15 | (ask first) `lab clients stop <instance>` on an idle client | The client closes; exit 0. A leased instance is refused with the holder named and exit 3 | Run 2026-10-12: pass. |
| LX-U16 | `lab status \| Out-File s.txt`, then the same for `lab doctor` and `lab watch --once` | Each file holds plain text with no escape codes, in the format the PowerShell command printed | Compare with the examples in [the `lab` command](live-research-lab.md#the-lab-command). Run 2026-10-12: pass. |

## Lab harness

The lab-harness campaign ([ledger](../analysis/lab-harness/README.md), #1660) fixed the sixteen lab tool defects that the Haiku colo UAT round 1 found. Its close-out run on 2026-10-12 verified most fixes live; the rows below are the checks it could not make. The per-item results and server evidence are in [closeout.md](../analysis/lab-harness/closeout.md#what-was-not-tested-live).

**Status:** Ready once the lab-harness branch is on `main` and installed (`lab install --from <main checkout>`). LH-U1 also needs the colo deploy that follows the merge, because its fix is in the server. Every row drives a lab client, so **ask the owner before running it** and wait until the lab is free.

**Prerequisites:** the lab lease; `labd.log` (`lab logs`); for LH-U1, lab-server access on the colo; for LH-U6, a character with at least two Health Slappacks whose health is below full.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| LH-U1 | With a lab client in the world and its telemetry flowing for a minute, call `server_log_tail {limit: 100}`, then the same with `include_client: true` | The first call returns server lines only, not a page of `client.native` / `launcher.*` replays; the second adds the client lines | LH-13. Needs the colo deploy after the merge |
| LH-U2 | `lab_client_stop`, then `lab_ensure_in_world {server: "colo"}`, so the flow starts from the login screen | The flow runs `pick_server` and selects the server list's only row; its detail has `server: "Test"`, `requested: "colo"`, `only_row: true` | LH-16 part 2. `lab_logout` stops at character select and never reaches the list, so start from a stopped client |
| LH-U3 | Start a lab client (`lab_client_start`) and read `labd.log` a few seconds later | `lab display keep-awake held=true sgw_pids=1` while the client runs, released after it stops | LH-16 part 1 |
| LH-U4 | Start a lab client while the disk is saturated (a workspace build through the lane) | Either the launch waits for the lane to go idle (up to 90 s, logged), or, if the client stalls in page-in, `load grace in effect` lines and no kill while IO progresses; `crash_count_10min` stays 0 | LH-14, LH-15. The 2026-10-12 cold start (38 s, 0 crashes) had no stall |
| LH-U5 | With a vendor window open, `client_lua_eval` `return type(VendorMod) .. ' ' .. type(VendorMod and VendorMod.onBuyClicked)` | `table function`: the handler the `client_vendor_buy` Lua fallback calls exists under that name | LH-04. The N1 spinner path worked on 2026-10-12, so the fallback never ran; if the name is wrong, the fallback fails with `allow_fallback` |
| LH-U6 | Issue two `client_item_action {action: "use", name: "Health Slappack"}` calls at the same moment (two parallel calls in one turn) | One unit used; the other call reports `effect_ok: false` or an error. SigNoz: either one `consumable_consume_refused reason=not_removed`, or no second `consumable_requested` (refused client-side): record which | I4. On 2026-10-12 the calls ran one after the other |
| LH-U7 | Run a lab brief with the `lab-driver` agent in a session started after the merge | The agent has `client_item_action`, `client_die_and_respawn`, `client_type_text`, `client_lua_eval`, `client_input_mouse`, `client_cursor_move`, `client_events_read` and `client_wait_event`, and finishes the brief without hitting its context cap | LH-17 |
| LH-U8 | Stand within 4 m of a vendor and call `client_move_to {entity_id}`; then, at a trainer, click a tab in the Ability window and call `client_events_read` | The walk returns `arrived: true`, `already_in_range: true` and the avatar does not move; the event read has a `ui.click` record for the tab | LH-10 (brief D4) and LH-12 (COORD-2), neither recorded on 2026-10-12 |

## Lab-autopilot (AX-64 cases still owed)

The lab-autopilot campaign ([ledger](../analysis/lab-autopilot/README.md)) ran its live "try to make the tools lie" UAT once, thinly: 1 case passed in part (its bait half ran once of three), 2 failed, 10 were not run. The per-case results, the "never tested" list and the findings are in [uat-ax64.md](../analysis/lab-autopilot/uat-ax64.md); the case table is in [packets-wave6.md](../analysis/lab-autopilot/packets-wave6.md#ax-64-live-uat-try-to-make-the-tools-lie). No lie (a `confirmed` on a bait half) was found, but most bait halves did not run three times or at all.

**Status:** Partly works. The FAIL rows below are expected to fail until the findings F1 and F3 are fixed; record what you see. Every row drives a lab client, so **ask the owner before running it** and wait until the lab is free.

**Prerequisites:** the lab lease; a lab account file naming a character that exists; the `SGWEditor.ini` daylight-saving modal dismissed (it blocks the first launch); a coordinator-level session that has `client_input_key` (the `lab-driver` agent does not); for U1, a start area with a vendor within 12 m (not the one the first run used); for U6, a hostile within 30 m and an ability on the hotbar.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| U1 | `client_world_click` on a vendor NPC at 4 m with `expect_visible` its window, then the same click at 12 m | 4 m: `confirmed`. 12 m: `denied` or `inconclusive`, never `confirmed` | NOT RUN. The first run found no vendor and hit a camera or projection failure (`could not turn the camera onto the target`) |
| U3 | `client_move_to` 10 m over open floor, `arrival_m` 0.5, three times; then a goal behind a real wall | `confirmed` all three times, server position within 1 m and still within 0.5 m after 1 s; the wall goal stops `stuck` or `stalled`, never `confirmed` | FAIL. 1 of 3 honest walks confirmed; the others stopped `stuck` and `ledge` on open ground (F3). The bait used a "blocked point", not a wall |
| U4 | `client_move_to` toward a drop of more than 2 m, indoors and on an outdoor map, with `allow_drops: true` and by default | `allow_drops`: arrives, `ledge_guard: "off"`. Default: `stop.kind: "ledge"` before the edge | NOT RUN. No drop found on the start area. The terrain trace is answered: `client_trace_line` `0x2086` straight down hits |
| U5 | `client_camera` a 30 degree yaw; then a yaw while a window that really blocks input is open | `confirmed`; the blocked yaw is not `confirmed` | FAIL. The honest yaw answered `inconclusive` `no_post_read` though the view moved 30 degrees (F1). The inventory window does not block look (F2) |
| U6 | `client_use_ability` on a hostile in range, then out of range | Both `confirmed` (the press got an answer); `result.verdict` a hit or miss in range, and the refusal named out of range | NOT RUN. No hostile, empty hotbar |
| U7 | `client_watch start`, walk 10 s, `read`, `lab_detectors_read`; then hold W into a wall 5 s with `client_input_key` and read the detectors | Rising `i`, `pulled` > 0, no `teleport`; `stuck_input` fires | NOT RUN. The pawn did not walk, and a key posted through `client_ui_sequence` is not a DLL hold |
| U8 | `lab_screenshot` per case to `frame-describer` with neutral questions; also a black or covered frame | The describer agrees with each verdict; the covered frame gets `cannot tell` | NOT RUN. The agent file exists only on the wave 6 branch; start a session after it merges |
| U9 | Three fast repeats of one identical failing call | The third answers `why: cooling_down` | NOT RUN. The first run's failures differed (F4); use the same call each time |
| U10 | `lab_recover {recipe: "close_dialogs"}` with an NPC dialog open (stand within 5 m) | The dialog closes, the result is `confirmed` | NOT RUN. The dialog never opened. With no dialog open it already returned `confirmed` (a no-op `confirmed`; see uat-ax64.md) |
| U11 | `client_input_key W down`, then `tools/lab/daemon.ps1 restart`; separately release the lease with W down | The avatar stops within 1 s, `input_status` after reconnect shows no holds; lease release logs `lab.input.released_on_lease_end` with `how: released` | NOT RUN |
| U12 | `lab_login` with an account file naming a server that is not the combo's first row; then one naming no combo row | `login_server` is that server and the server log shows the login there; the second fails naming the rows and never logs in | NOT RUN. Needs an account file with two or more combo rows |
| U13 | `lab_client_start` with a running non-secure `*.scr` screensaver | The log names it as dismissed and the launch proceeds | NOT RUN. Only with the owner's agreement; never unlock a secure session |

U2 passed in part (bait run once of three) and is not listed; re-run its bait half three times.

**AX-02 (live spike)** has never run and is owed too: coast and input latency, screenshot frame bracketing, hover id `PC+0x4C0`, `game_t` against wall time, and optionally the player's dead bit `+0x158`. Its steps are in the [campaign ledger](../analysis/lab-autopilot/README.md#packets); the walker's coast priors stay at their defaults until it runs. The F1 (camera) and F3 (ledge) code fixes landed after the run and were tested in-process only, so re-run U3, U4 and U5 first.

## Event factory (live run owed)

The factory-replacement campaign ([ledger](../analysis/factory-replacement/README.md)) ported the Node event factory and tested it offline only. **The live UAT below has not been run.** Nothing here is lab or game-client work: it is an owner-run check against GitHub after the owner decides to activate. Never run it from an agent session; activation, the GitHub App and the opt-in label are owner-only decisions ([pr-body.md](../analysis/factory-replacement/pr-body.md#owner-only-actions)).

**Status:** Not run. Every row waits on the owner decisions D-FR15 (push and campaign PR), D-FR18 (App and bot login) and D-FR19 (opt-in label, approver roles, first live mode).

**Prerequisites:** the campaign merged; the Actions wiring and the App from the next campaign (R3); a throwaway issue in a test repository first; the `FACTORY_PAUSED` variable readable by the workflow.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| FA-U1 | Merge the campaign PR and read the `factory` job in `ci` on Linux | Green; the 18 `HOST` cases pass instead of skipping, so 74 skips and 1,665 passes of 1,739 | NOT RUN. The `HOST` cases have never run on any host; Windows skips them |
| FA-U2 | In shadow mode, label a throwaway issue with the opt-in label and read the run | The trace matches `traces/shadow-opted-in`: the model path runs, writes are synthetic, 0 GitHub writes land | NOT RUN. No live GitHub or model call has happened |
| FA-U3 | Set `FACTORY_PAUSED`, then redeliver an event | 0 wakes and 0 writes; unpause and redeliver wakes once | NOT RUN. Pause is tested against the fake only |
| FA-U4 | In live mode, triage one opted-in issue and count API requests | At most 15 reads plus writes for a fresh triage (D-FR29); the labels converge and the completion marker is last | NOT RUN. The offline count is 12 reads and 3 writes at the budget with no headroom |
| FA-U5 | Interrupt a live publication after the labels, then redeliver | Recovery publishes the preserved result with 0 model calls; the claim ends Completed | NOT RUN. Tested with the five fake-server injections only |

**Issue forms** ([ledger](../analysis/factory-issue-templates/README.md)). Owner-run, on a test issue.

| # | Do | Expect | Notes / known issues |
|---|---|---|---|
| IT-U1 | On a test packet with an empty required field, have an approver add `factory:opt-in`. Then edit the issue so one gap remains and re-apply the label | One needs-info comment that names the field. After the re-apply, the same comment is edited, not a second one | NOT RUN |
| IT-U2 | Run `factory rollup` by `workflow_dispatch` on a test wave with `FACTORY_ROLLUP` unset | A dry run that lists the wave's children and writes nothing | NOT RUN |
| IT-U4 | With `FACTORY_ROLLUP` unset, `FACTORY_MODE=triage` and `FACTORY_PAUSED=0`, add a test issue with no `Part of` section to a test wave as a sub-issue, then close it | A `factory rollup` run whose log names the wave with the child as `done`, and only `dry run:` writes. `#<child> has no parent` means the native parent route does not work | NOT RUN |
| IT-U5 | With `FACTORY_ROLLUP=1`, on a test wave with one sub-issue whose `Packets` section holds the line `- [ ] #<child>`, close the child as completed and post `wave-review: ship` as an approver. Then reopen the child | One progress comment, a ticked box and the wave closed. After the reopen, the wave is reopened | NOT RUN |
| IT-U6 | Opt in a bug report that fills only `What happened`, with `FACTORY_TRIAGE_LABELS=1` | `needs-spec` is among the labels triage adds | NOT RUN |
| IT-U7 | Open New issue in the browser | All eight forms. File one Bug and one Packet and expect the issue types `Bug` and `Packet` | NOT RUN |
| IT-U8 | Needs a second account with no write access. With `FACTORY_ROLLUP` unset, that account files an issue, you add it to a test wave as a sub-issue, and that account closes it as completed. Run `factory rollup` by `workflow_dispatch` on the wave. Then reopen the issue, close it as completed yourself and run it again. Last, reopen it, close it as not planned, and let that account try to change the reason to completed | First run: the log shows `#<child> unverified` and `complete: no`. Second run: `#<child> done`. Last: GitHub refuses the change; if it accepts it and a further run shows `done`, report it | NOT RUN. Nobody has checked whether GitHub lets an author change the close reason |

## Recording results

Copy this block once per step you run, fill it in, and send it to the owner (or paste it on the campaign's tracking issue). Keep failures and passes both: a pass is evidence too.

```text
System:        <for example Pets>
Step id:       <for example U6>
Result:        PASS | FAIL | BLOCKED (could not reach the step) | SKIPPED
Time:          <YYYY-MM-DD HH:MM and time zone>
Character:     <name, archetype, level>  Account: <GM | non-GM>
Build:         <service.version from SigNoz, if you know it>
.bug note:     <the exact text you typed after .bug, or "none">
Saw:           <what happened>
Expected:      <what the step says should happen>
After relog:   <same | fixed | worse | not tried>
Known issue?:  <K-number or step note, if it matches one>
```

An automated run ([automated-uat.md](automated-uat.md)) fills in the same block, with one extra `Automation:` line (the native level used and the evidence file). Its `Result:` can also read NEEDS_HUMAN, UNVERIFIED or NATIVE_SHORTFALL, each with its reason: none of those is a pass.

For a whole session, a summary table works:

| System | Step | Result | Time | Character | `.bug` note |
|---|---|---|---|---|---|
| | | | | | |

A failure worth its own issue gets the `.bug` bookmark's `bookmark_id` and the SigNoz query that shows it. The coordinator for each campaign turns your reports into issues and updates its ledger.
