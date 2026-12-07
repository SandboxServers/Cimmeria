# NM-O05b: ownership presentation, a proposal for the owner (AD5-2)

> Type: design (proposal). Audience: the owner (AD5-2 decider), the maintainer (channel C2) and the engineers who would build a patch. Last updated: 2026-12-05. Packet NM-O05b. Base: branch `npc-combat-master/o05-packet` on top of `a3c905245` (NM-O05a). Inputs: [re/ownership-channels.md](../re/ownership-channels.md), [re/healthbar-colour.md](../re/healthbar-colour.md), [design/encounter-ownership.md](encounter-ownership.md). Companions: [owner-decisions.md](../owner-decisions.md) (AD5-1, AD5-2, OD-5, OD-9, D-NM29), [data/client-patches/README.md](../../../../data/client-patches/README.md) § `018-nm-target-frame-pcall`. Nothing here is built. Not tested in the game. The owner decides (AD5-2); no client patch is built before that answer.

You asked for one thing, in D-NM38: when another player owns an NPC, a player should be able to tell, and the five aggression colours must stay as they are. This doc lays out what a stock 2009 client lets us do about that, what each choice costs, and the questions only you can answer. It makes no decision.

## 1. The contract (D-NM38, quoted)

Owner, addendum 5 item 2.9, verbatim:

> "Hostile red, Suspicious orange, Neutral yellow, Friendly green, Default green. Never a sixth aggression value in stock Lua, never a faction or AI-hostility change for a visual. Grey-for-claimed is desirable but must not overwrite hostility. Separate target-frame name, overhead name, Health/Focus meters, aggression, engagement, ownership, loot entitlement. `UnitFrames.lua` does not establish the overhead nameplate. Present the UI and any client patch before publication; validate with two clients."

What follows from it for this proposal:

- No option adds a `Colors` row, a value 6, or a change to faction or AI hostility. A sixth value is forbidden everywhere in this doc, including as a "temporary" visual.
- Ownership gets its own indicator. It is not folded into the name colour or into aggression.
- The proposal is presented before any build, and validated with two clients afterwards (§ 6).

NM-O04 [re/healthbar-colour.md](../re/healthbar-colour.md) § 5 suggested a sixth `Colors` row as its patch. D-NM38 supersedes that suggestion; it is recorded here (§ 9) and O04 is not edited.

## 2. Seven things kept separate

Each row is a different thing on screen or in the rules. The last column says whether ownership may change it.

| Thing | What it shows today (label) | What drives it | May ownership change it? |
|---|---|---|---|
| Target-frame name | Name text in one of five colours (ORIGINAL CLIENT VERIFIED, O04 § 1a: `updateName` L222-232) | The hostility value `unitHostilityToPlayer`, computed per local player (O04 § 2b) | **No.** The name colour is the aggression, and D-NM38 protects it |
| Overhead name | A mob name is drawn over the entity (STRONGLY INFERRED, lab note in the dispatch table) | UNRESOLVED: no path found (O04 § 1c; O05a § 5 c) | **No.** UNRESOLVED: no path found (O04 § 1c). Not proposable. No Lua or layout file is known to draw it |
| Health and Focus meters | Fill amount from the stat; Health text always green and Focus text always cyan; the bar texture has no per-unit colour (ORIGINAL CLIENT VERIFIED, O04 § 1a, § 1b) | Stat updates (`onStatUpdated` L145-171) | Not by default. A tint is a separate, later option (C, § 4), and only if the material graph allows it (UNRESOLVED) |
| Aggression (the five colours) | Red, orange, yellow, green, green (ORIGINAL CLIENT VERIFIED, O04 § 1a) | Hostility compute `0x00dea140`: group or pet, method 27 override, generic property 6, the combat set, then the faction table (O04 § 2b) | **No.** D-NM38. Method 27/28 and property keys 5 and 6 feed this compute, so ownership may not use them |
| Engagement | Who the NPC is fighting now: its current target (CURRENT CIMMERIA IMPLEMENTATION; [encounter-ownership.md](encounter-ownership.md) § 4) | The NPC's AI state and threat | **No.** Ownership never changes who the NPC attacks (O02 § 4) |
| Ownership | Nothing on a stock client. The tap properties are `CELL_PUBLIC` and never reach a client (O05a § 2 notes; EARLIEST LEGACY DATA) | `tappedEntity`, `tappedSquad` once NM-O03 exists (PROPOSAL) | This is the thing being shown |
| Loot entitlement | The loot window lists what the server sends to each player (O05a § 2, C5) | The server eligibility filter (O02 § 5 "Loot" row) | **Yes, by design.** It already follows ownership under AD5-1 item 3 and the squad loot mode, with no client change |

Two consequences, both from O02 § 4. Threat flipping to a second player never moves ownership. Ownership never moves the NPC's target. The indicator must therefore be driven by the ownership state alone, not inferred from who is being hit.

## 3. Channels available (summary of O05a)

The full table, with evidence, is [re/ownership-channels.md](../re/ownership-channels.md) § 2. This is what each channel means for this proposal.

| Channel | Usable for ownership? | Why, in one line |
|---|---|---|
| C1 method 27/28 aggression override | **No, forbidden** | It changes aggression (D-NM38). The original sent it to the tapper's squad only (O04 § 2e); Cimmeria broadcasts it to every witness today (NA33). Replaying it is AD5-2.6 |
| C2 a client-visible entity property | Possible, **needs a maintainer decision** | Per observer, and stock Lua reads it by integer key through `getUnitProperty`. Keys 5 and 6 feed hostility, so they are forbidden. A new key (10 or above) is a new meaning on an existing message. The client stores an unnamed key and `getUnitProperty` reads it back (NM-O07, [c2-property-channel.md](../re/c2-property-channel.md) §§ 3-4; ORIGINAL CLIENT VERIFIED; not tested in the game) |
| C3 a unit effect icon | **Not deliverable for an NPC on a stock client** | The effect bar entries are created by `onTimerUpdate` type 5, which is bound under `SGWPlayer` (STRONGLY INFERRED, O05a § 2). Lua also cannot see the effect's source, so it could not tell "mine" from "theirs" (O05a § 5 a). Whether another path fills an NPC's effect set is UNRESOLVED |
| C4 server chat or system text | Yes, no client change | Sent to one player. No original string exists, so the wording is new (RECONSTRUCTED, O05a § 4) |
| C5 loot entitlement | Yes, no client change | Per-player loot display. Follows O02 § 5 |
| C6 the `onUnitCombat` flash | **No** | It shows hits, not ownership. A patch could only guess "first hit I saw", which is not the cell's decision (D-NM36) |
| C7 overhead name or nameplate | **Not proposable** | UNRESOLVED. No path found |

The stock target frame has no spare or hidden window for an indicator. Every unbound window is static art or is driven for another purpose (O05a § 3). A Lua patch would create its own child window under the frame's container. Candidate stock images are `Locked_Idle` and `Locked_Hover` in `CoreWidgets_2.imageset`, with `Circle` and `Circle_Highlight` as plainer fallbacks. Fitness of the meaning is a design call for you (AD5-2.1).

## 4. Options

All client-change options (B and C) are a **new patch id after 018** (NM-K06, reserved), appended to the stock `UnitFrames.lua` the same way 018 appends its block, with `"after"` naming 018. Stock lines are never edited. None touches `Colors`, `updateName` or the name colour. Every client-change option is gated on AD5-2 and OD-5: a new ownership indicator is not a target-frame fix, so D-NM29 does not cover it.

### Option A. No patch

| Aspect | Detail |
|---|---|
| What the player sees | A line of chat or system text when they hit an NPC another player or squad owns, and when a loot take is refused or filtered. Loot lists show only what the player is entitled to. The target frame is unchanged |
| Channel | C4 and C5. C3 is not usable (not deliverable for NPCs, § 3) |
| Server change | A text send in the hit path and the loot path, per player. The loot gate of O02 § 5 (NM-O03). Both are needed for ownership anyway |
| Client change | None |
| Decisions needed | AD5-1 (which states exist), and the wording of the text (AD5-2.3). No client decision |
| Risk | Chat text is easy to miss in a fight. It tells the player after the fact, not before they commit. No pre-attack cue on the frame |
| V06 rows it can pass | V06-2, V06-3, V06-4, V06-8 fully; V06-1, V06-5 and V06-6 for the text half only; V06-7 is not applicable (no patch) |

### Option B. A target-frame indicator, in Lua only

| Aspect | Detail |
|---|---|
| What the player sees | A small stock image (for example the lock) on the target frame when the target is owned by someone else. The name colour, the meters and the aggression are untouched |
| Channel | The data must come from a channel Lua can read. C3 is not deliverable for NPCs and exposes no source. That leaves **C2**: a new property key, sent only to observers who should see the indicator, read by a handler the patch adds. This needs a maintainer decision (AD5-2.4). Stock `onPropertyUpdated` looks up its frame with a misspelt variable and does not refresh live (O05a § 2 notes), so the patch must subscribe its own handler |
| Server change | A per-observer send of the new key on ownership change and on AoI entry (so a late arrival sees it). NM-O03 provides the state |
| Client change | A new patch id after 018: a project-written Lua block that creates a child window, reads the key, shows or hides the image, and fails closed under `pcall` like 018 |
| Decisions needed | AD5-2.1, AD5-2.2 (OD-5), AD5-2.3, AD5-2.4 (the maintainer, for C2), and AD5-1 for which states are shown |
| Risk | Whether the client stores an unnamed key and whether another native reader of the store is hurt by it are both UNRESOLVED (O05a § 6). A stock client that receives the key and has no patch ignores it, in the best case; that is not verified. The frame gets a new window, so the frame layout must be checked on all 15 frame instances |
| V06 rows it can pass | All of V06-1 to V06-8 |
| Feasibility | Feasible only if the key is stored and readable. If a lab or a decompile shows it is not, B is **not feasible without a new opcode (refused)**. That is a stop, not a prompt to find a workaround |

### Option C. B plus a grey meter tint

| Aspect | Detail |
|---|---|
| What the player sees | Everything in B, and the Health bar fill tinted grey for an NPC owned by someone else |
| Channel | The same as B, plus the material call `setMaterialVectorProperty` on the `UI_UnitMeters_MI` material, driving its unused `AlertColor` parameter (a stock binding, ORIGINAL CLIENT VERIFIED, O04 § 1b) |
| Server change | As B |
| Client change | As B, plus the material call from the patch's stat handler |
| Decisions needed | As B, plus AD5-2.5 |
| Risk | UNRESOLVED: material graph not traced. O04 § 1b records that `AlertColor` is unused on the unit-frame meters and that how `M_HealthAlert` mixes it into the fill was not traced. The tint may not appear at all, or may appear only below a health threshold. The meter fill must not become a second hostility signal, so the tint would apply to ownership only |
| V06 rows it can pass | As B, plus a frame check on the fill |
| Feasibility | Kept as a **later option**. It is not proposed until the material graph is traced, which needs a lab look (ask first, OD-9) |

### Option D. An overhead or nameplate indicator

A known limitation while C7 is UNRESOLVED. **Not proposed.** The overhead name exists (STRONGLY INFERRED), but no colour or draw path is known, and D-NM38 says `UnitFrames.lua` does not establish it. If a future RE finds the path, this becomes a new proposal with its own owner question.

## 5. Recommendation

Recommendation only; AD5-2 is yours.

- **A is the baseline and ships either way.** Chat text and loot entitlement need no client change, and NM-O03 needs the same server work for the credit gates. It also gives a player a fallback when the patch is absent.
- **B is the visual to approve under OD-5, if you want one.** It is the smallest change that puts "someone else owns this" on the target frame without touching aggression, but it is only feasible if the maintainer allows a new C2 key and a lab shows the key reaches Lua. Until then it is a plan, not a promise.
- **C stays a later option.** The tint has no traced path, and a lab look to trace it is a separate ask. It adds risk to a bar that carries no hostility today.
- **D is not proposed.** There is nothing to build on while C7 is UNRESOLVED.

So the recommended answer to AD5-2.1 is **A now, A+B after the C2 question is answered**, not B instead of A.

## 6. Two-client validation plan (proposed NM-V06 rows)

These replace the rows in `work-packets-ad4c.md` lines 186-190. The old V06-1 says "B sees grey", which needs a patch that is not approved. The orchestrator replaces them (§ 9).

Setup: two lab clients, A and B, on one NPC. The user's lab yes is needed per run (OD-9). Evidence classes follow the campaign rule (C19): **server row** (a database or entity read), **frame** (a screenshot of the target frame), **packet tap** (decoded Mercury traffic). One class per row is the minimum; two are better.

| Row | Scenario | Pass | Evidence class |
|---|---|---|---|
| V06-1 | A hits first | A and B both see the aggression colour unchanged. Ownership shows only through the chosen indicator (A: chat text; B or C: also the frame). *Indicator half only if B or C is approved* | server row (ownership), frame (both name colours), packet tap (the per-observer sends) |
| V06-2 | B's damage does not take ownership | After B hits, the server owner is still A and B gets the "owned by someone else" text. No indicator change for A | server row, packet tap |
| V06-3 | B's final blow | A gets the credit and the loot entitlement. B's loot window does not list A's items (squad loot mode aside) | server row (credit, loot lists), frame (loot window) |
| V06-4 | The NPC attacks B | Aggro and ownership stay separate: the NPC's target is B, the owner is A, B's name colours are unchanged | server row (target and owner), frame |
| V06-5 | Release on A's death or a leash | Ownership clears per AD5-1 items 5 to 8, and the indicator clears for both clients. *Indicator half only if B or C is approved* | server row, packet tap (the clearing sends), frame |
| V06-6 | A and B grouped | They share ownership per D-NM36, and neither client shows the "someone else" indicator. *Indicator half only if B or C is approved* | server row (tapped squad), frame |
| V06-7 | **Stock-client control** | B runs without the patch: no Lua error in the client log, the frame is unchanged, and the chat text still arrives (A). Not applicable while no patch exists | frame, client Lua log, packet tap |
| V06-8 | Colour regression | The five name colours are unchanged on both clients for hostile, suspicious, neutral, friendly and default targets, before and after ownership changes | frame (five targets, two clients), server row (aggression values) |

Not tested in the game: every row above is a plan. NM-V06 stays blocked on NM-O03, AD5-2 and the user's lab yes.

## 7. Patch outline (only if AD5-2 approves option B or C)

An outline for the patch packet. It holds no Lua.

1. **Patch id.** "Next free after 018, assigned by the orchestrator." NM-K06 (018) is reserved and built, but not published or lab-loaded, so the ordering note matters: the new patch carries `"after": 018` and starts from the 018 result file, not from stock.
2. **What it appends.** One project-written Lua block, appended to the `UnitFrames.lua` that 018 leaves behind. Stock lines are not edited.
3. **Fail closed.** Every entry point runs under `pcall`, the 018 pattern. On failure the indicator stays hidden, and the frame behaves as it does without the patch. One log line per distinct failure, to the same log call 018 uses.
4. **Own handler.** It subscribes to its own property-update event (O05a § 2 notes: the stock handler does not refresh live).
5. **Logic UAT.** A lupa or lua5.1 test against a clean-room model, like 018's, with its own scenarios for show, hide, retarget and error. The test always runs against a clean-room model; setting `SGW_UI_DIR` adds the real client scripts, as for 015.
6. **README row.** One entry in `data/client-patches/README.md`, marked reserved and not tested live until it is.
7. **Lab load before the manifest.** The patch is lab-loaded and reverted before it goes into a signed manifest. Signing and publishing are the owner's (OD-5 and the K-track rules). Patch ids are versions and a published directory is append-only.
8. **Doc rows.** The patch packet owes `docs/client/` client-side analysis for the UI change (doc-update map, "Client-side analysis"). Not owed now.

## 8. Owner batch AD5-2

None of these is decided here. Recommendations are proposals.

| Id | Question | Options | Recommendation | What it blocks |
|---|---|---|---|---|
| AD5-2.1 | Which presentation? | (a) A only. (b) A+B. (c) A+C | A now, A+B after AD5-2.4 is answered (§ 5) | NM-O03 text sends; the patch packet; NM-V06 indicator rows |
| AD5-2.2 | May the client patch be built (OD-5)? | (a) Yes, B. (b) Yes, C. (c) No, A only | Yes for B, once AD5-2.4 allows a channel. Presentation goes to you before publication regardless (D-NM38) | The patch packet; any lab load of the patch |
| AD5-2.3 | Which ownership states does the indicator or text show? Owned by someone else; owned by me; owned by my squad; released; loot-locked | A subset or all | Show only "owned by someone else", plus the text for a refused loot. "Mine" needs no cue. Depends on AD5-1 (D-NM63), because the states exist only after item 1 to 9 are answered | The server send rules in NM-O03; the V06 expected values |
| AD5-2.4 | Channel semantics. May the project give a new meaning to an existing client-visible property (a new C2 key)? | (a) Yes: a new key, owned by the maintainer. (b) No: A only. (c) Trace first: decompile `0x00aebce0` and the property handler, then ask again | (c), then (a) if the key is stored. A new opcode is refused outright. If the chosen channel were C3 (an effect), this would be a seed row for an effect instead; C3 is not deliverable for NPCs (§ 3) | Option B and C. This is a maintainer question, not only yours |
| AD5-2.5 | Grey meter tint (option C)? | (a) Yes, after a trace. (b) No | (b) now. Revisit after the material graph is traced in a lab (OD-9) | Option C only |
| AD5-2.6 | Does Cimmeria ever replay the original tapper aggression override (method 27 to the tapping squad, O04 § 2e)? | (a) Yes. (b) No | **No.** It changes aggression, which D-NM38 forbids for a visual. Today's broadcast of methods 27 and 28 stays outside ownership | Nothing in A, B or C. It would block a "just recolour the name" shortcut |

Related and already asked elsewhere: AD5-1 (D-NM63, the 17 sub-decisions in [encounter-ownership.md](encounter-ownership.md) § 9) and OD-9 (the lab yes, per run). AD5-2.3 cannot be answered fully before AD5-1.

## 9. Open items

| Item | Owner | Note |
|---|---|---|
| Replace the NM-V06 rows in `work-packets-ad4c.md` (lines 186-190) with § 6, and add "AD5-2 answered" to NM-V06's Depends cell | orchestrator | Row V06-1 today says "B sees grey" |
| Re-title `registry/scenario-matrix.md` row 28 ("Grey health-bar presentation") to the ownership indicator | orchestrator | Not edited here |
| Mark NM-O05 Done in the ledger README, with the "proposal" note; add AD5-2 to the addendum-5 owner batch using § 8 | orchestrator | |
| O04 § 5 (the sixth-row patch) and O04's verdict section are superseded by D-NM38 | recorded here | O04 is not edited. A sixth value is forbidden |
| C7 (overhead name) stays UNRESOLVED | RE, later | Not proposable. Would need a native search or a lab look (ask first) |
| Does the client store an unnamed generic-property key (10+) and does `getUnitProperty` read it? | RE, later | Decides whether B is feasible at all (O05a § 6) |
| Can an NPC's effect set be filled any other way than `onTimerUpdate` type 5? | RE, later | If yes, C3 may return as a per-entity channel, but still with no source in Lua |
| Material graph of `UI_UnitMeters_MI`: does `AlertColor` reach the fill? | RE, later | Decides option C |
| Wording of the chat text (option A) | owner | New Cimmeria text; no original string exists |
| `CURRENT CIMMERIA IMPLEMENTATION` broadcasts methods 27/28 to every witness (NA33) | owner (AD5-2.6) | Not an ownership display; unchanged here |

Documentation debt flagged: no `docs/client/` page exists for the target-frame indicator, and none is owed until a patch is approved.

## Not tested

Not tested in the game. This is a proposal written from the NM-O04 and NM-O05a reverse-engineering notes, the NM-O02 design and the 018 patch README. No client launch, lab, x64dbg, Ghidra call, patch build or test of any option was done, and the client tree was not read for this doc. Whether a new property key reaches Lua, whether the meter tint appears, and whether an unpatched client ignores a new key are all unverified. NM-C01 stays STRONGLY INFERRED; nothing here changes it.
