# Game Archaeology Specialist — Memory Index

## Phase −0.5 triage status (2026-05-13)

Each entry tagged with bucket assignment per #264 step 4. Bible chapter targets reference the chapter_id format from #264.

## Project orientation

- [Project shape — game/sgw tree](project_sgw_tree.md) — **[PROMOTE → spec.engine.client-tree-orientation or appendix]** — Full UE3 client tree layout; high-value artifact locations for server RE work.
- [Entity defs — canonical source](reference_entity_defs.md) — **[PROMOTE → spec.engine.entity-description-parse-chain appendix]** — Where entity .def files live, their relationship to repo entities/defs/, and how they feed the server.
- [User profile — Steven](user_steven.md) — **[KEEP — user memory, not bible-relevant]** — Role, goals, collaboration style. Permanent agent memory.

## Campaign session findings

- [Session-3 annotation sweep](project_annotation_sweep_s3.md) — **[PROMOTE → spec.engine.cme-event-signal §"naming conventions"]** — W-rename campaign COMPLETE: 489/489 OnEvent_* renames to MemberCallbackRtti_*, 0 rejections.
- [CME emit patterns — two patterns confirmed](project_emit_patterns.md) — **[PROMOTE → spec.engine.cme-event-signal §"emit patterns A vs B"]** — Pattern A vs Pattern B + emitter catalog + CmeMemberCallback struct.
- [State-flag broadcast findings — session 4](findings_state_flags_s4.md) — **[PROMOTE → spec.player.state-fields + spec.combat.combat-lifecycle]** — BSF_* flag master table, FUN_00e01c90 XOR-delta dispatch, BSF_Holster bit 8 NOT dispatched. Critical correction.

## Subsystem deep-dives (session 5/5b)

- [Mercury cipher chain (W-auth)](mercury-cipher-chain.md) — **[PROMOTE → spec.protocol.cipher-and-auth]** — PacketEncrypter vtable, AES-256-CBC+HMAC-MD5 via CryptoPP, zero IV per packet, no-KDF. Highest-confidence promotion in this agent's memory.
- [CME anomalies resolved](cme-anomalies-resolved.md) — **[PROMOTE → spec.engine.cme-event-signal §"architectural anomalies" (or distributed)]** — BM uses Pattern B; GiveInventory NetOut is server-only; SGWHomeless is editor dev tool.
- [Faction / alignment system](faction-alignment-system.md) — **[PROMOTE → spec.player.faction-alignment]** — EFaction 34-value enum, hostile sentinel=10, GameBeing+0x134/0x135 field layout, 1-byte wire format, combat gate logic.
- [Crafting / DHD / Loot mechanics](crafting-dhd-loot-mechanics.md) — **[PROMOTE → spec.crafting.state-machine + spec.gate-travel.dhd-and-stargate + spec.combat.loot-generation]** — three-chapter split when promoted.
- [DataType registry system](datatype-registry-system.md) — **[PROMOTE → spec.engine.entity-description-parse-chain §"DataType registries"]** — Two-registry model, 17 primitive subclasses, MD5 type hashing, CME property system, sub-slot confirmed.
- [Timer system extended map](timer-system-extended.md) — **[PROMOTE → spec.combat.ability-resolution §"timer types" + cross-chapter timer-type index]** — 8 Event_NetIn_TimerUpdate subscribers (not 5); types 6/14/16 newly found; CooldownManager has no type-gate.
- [World entry resolved questions](world-entry-resolved.md) — **[RE-VERIFY — Q1 contradicted by V5 W-enable-entities]** — Q2/Q3/Q4 still look correct; Q1 (ENABLE_ENTITIES = 1 byte) is wrong. The V5 W-enable-entities finding confirmed 8 bytes; this memory misread the static initializer disassembly. See `findings/world-entry-pipeline.md` §"CONFIRMED (W-enable-entities, 2026-05-13)" for the correction. Re-verify before promoting.

## Mercury wire-format bible chapter (sessions 2026-05-14/15)

- [Mercury Section 2 Track B evidence](mercury-section-2-track-b-evidence.md) — **[PROMOTE → spec.protocol.mercury-wire-format §2 — all subsections]** — R11–R15 behavior, 46 ClientInterface handler RTTI names, 37+ error strings catalogued, protocol_digest chain investigated, retry cap = 5.0f not 20, R13 sweep-timer claim UNCONFIRMED. **Investigation 6 (added 2026-05-15) contributed to Gap B closure by distinguishing two hashes that earlier passes had conflated: (a) the wire `protocol_digest` is MD5, 32 uppercase-hex chars, sourced from the CME `Event_Net_GetProtocolDigest` event listener and passed as `param_4` to `logOnBegin`; (b) a SEPARATE 40-char SHA-1 dispatch-table hash is stored at `ServerConnection+0x130` for internal commitment only — it is NOT the wire `protocol_digest`.**
- [Mercury Section 2 live-capture findings](mercury-section-2-live-capture-findings.md) — **[PROMOTE → spec.protocol.mercury-wire-format §2.5 and §2 protocol_digest subsection]** — Live x64dbg + AteraLoader session log capture. Closes Gap A (canonical 57-entry msg_id table with names + sizes) and Gap B (**protocol_digest is MD5/32-char from CME `Event_Net_GetProtocolDigest`; a separate 40-char SHA-1 lives at ServerConnection+0x130 as an internal dispatch-table hash — two distinct hashes**). Resolves static-vs-dynamic InterfaceElementVec architecture. 8-bit angle quantization confirmed from avatarUpdate variant size deltas. Live Mercury connection lifecycle traced from AteraLoader session log; tick rate = 10ms (100Hz). Atrea byte-patches fail under ASLR but symbol-based hooks (incl. MercuryLogger) still work.

## Mercury wire-format bible chapter (session 2026-05-14)

- [Mercury wire-format open questions](mercury-wire-format-openqs.md) — **[PROMOTE → spec.protocol.mercury-wire-format §Q1/Q2/Q3/Q4/Q5]** — Q4 (port=20022 not 19510), Q3a (offsets 24-35 are a previous-position reference, not velocity and not rotation — corrected by a second Ghidra pass that traced the pointer-pass into `PackageAndSendEntityMove`'s `pOrientation` → `pPrevPos`), Q1 (width-per-interface not sentinel), Q5 (512-entry hash table + 32-bit ACK bitmap, no fixed slot count), Q2 (+0x170/+0x174 = last-recv rdtsc baseline, medium confidence on write site).
- [Mercury Section 2 discovery manifest](mercury-section-2-discovery.md) — **[PROMOTE → spec.protocol.mercury-wire-format §Section 2]** — Phase A client-tree sweep: 7 hit files, 31 findings; no INI tunes Mercury; BWNetDriver confirmed; NetInactivityTimeout=15 is the only INI-adjacent wire parameter; MercuryLogger at 0x0041C2E0 is new symbol; 86 footnotes re-classified (38 REQUIRED / 7 RECOMMENDED / 3 TOLERATED / 38 CLIENT-ONLY).

## Entity property sync (2026-05-16)

- [Entity-property-sync OQ-1 CLOSED](entity-property-sync-oq1.md) — **[PROMOTE → spec.protocol.entity-property-sync §1.15 OQ-1 + OQ-X + F1 + G39]** — 0x3C/0x3D thresholds are server-side only; client uses UE3 FArchive uint32_t via FNetworkPropertyChange__vfunc_0 @ 0x015652d0. (Earlier sub-claim that 0x00dd0bb0 was misnamed as RemoveEntityListener has been retracted — Ghidra name is correct per audit Appendix E.)

## NPC aggression broadcast (NA33, 2026-09-25)

- [SGWMob aggression ClientMethod indices + legacy wire bug](npc-aggression-broadcast-na33.md) — **[PROMOTE → docs/reverse-engineering/findings/npc-aggression-broadcast.md DONE]** — `onAggressionOverrideUpdate`/`Cleared` = flat indices 27/28 (Lootable has 0 client methods); legacy `setAggression` used a client-dead `onEntityProperty`, only `createOnClient` used the working ClientMethod.

## Auto-cycle / auto-fire system (2026-05-20)

- [Auto-cycle system findings](auto-cycle-findings.md) — **[PROMOTE → spec.combat.auto-cycle or doc-reference from gameplay/combat-system.md]** — Full wire path confirmed: cell method 83, 2-byte payload, server-driven loop, `BSF_AutoCycling` bit 1, cooldown-expiry re-fire pattern. Implementation gap identified.

## UE3 terrain serializer RE (2026-05-27)

- [UTerrain::Serialize binary layout](ue3-terrain-serialize.md) — **[PROMOTE → issue #46 appendix DONE; unblocks Phase 1.3]** — ATerrain__vfunc_12 @ 0x007517C0, full trailer layout, None-scan gotcha, 92% confidence.

## UE3 BSP (UModel/UPolys) serializer RE (2026-09-19)

- [UModel/UPolys/FBspNode/FBspSurf/FPoly binary layout](umodel-bsp-serialize.md) — **[PROMOTE → issue #46 appendix DONE; unblocks Phase 1.4]** — UModel::Serialize @ 0x008eeff0, UPolys::Serialize @ 0x00807de0, byte-exact validated against real Castle-000a0002.umap exports (7 Model + 6 Polys, zero-remainder). **Resolves the central open question: cooked packages do NOT strip Polys.** FBspNode.iVertPool/iSurf offsets confirmed via 399/399 bounds-check sweep. Full finding: `docs/reverse-engineering/findings/bsp-model-polys-serialize.md`.

## x64dbg session discipline

- [x64dbg session liveness check protocol](feedback-x64dbg-session-liveness-check.md) — **[KEEP — process-health check BEFORE any cave writes; 2026-06-22 crash postmortem]** — get_debugger_status + get_latest_event must both be clean before proceeding. Second-chance AV = dead process, no recovery. **2026-07-25: x64dbg upgraded (plugin v0.8.0-ghost_fungus, client 0.9.0), old client process terminated — next session is a fresh launch, adds programmatic log capture for BP hits.**

## Black Market createAuction send-side (2026-06-22)

- [createAuction send wiring — NOP patch confirmed](bm-create-auction-send-wiring.md) — **[PROMOTE → docs/reverse-engineering/findings/black-market-client-window-patch.md §createAuction-send]** — Entity-guard JZ at 0x00e599a8 NOP'd (6 bytes), send BP hit confirmed, wire layout vs server decode verified. Full Lua binding map + reversibility bytes.
- [createAuction FUN_00A372F0 dispatch diagnosis](bm-create-auction-dispatch-diagnosis.md) — **RE-VERIFIED 2026-07-25**: hash constant `0x6DF41E32` / stride ×4 / hash-derived (not static) bucket slot all CONFIRMED by fresh decompile + independent Python re-derivation. Sections calling `FUN_00D6CE00` are RETRACTED inline (marked at each heading); the file's own "FINAL LOCKED PLAN — OPTION B SYNTHESIZE" section is CONFIRMED CORRECT (manual callback_obj + direct `FUN_00A37790`, never calls D6CE00) — don't conflate the two.
- [createAuction registration key mismatch — UN-SUPERSEDED 2026-07-25](bm-create-auction-registration-key-bug.md) — **THIS IS THE CORRECT PLAN.** FUN_00D46F70 hardcodes SellItems' C++ template (confirmed via Ghidra RTTI symbol names, not just offsets) — CME subscription must use a manual callback_obj + direct `FUN_00A37790`, never `FUN_00D6CE00` (which mis-keys under SellItems regardless of args passed). "SLOT 2 static" rendezvous claim in this file corrected to hash-derived math.

## Black Market fork-B session (2026-06-21)

- [BM fork-B crash notes + correct registration pattern](bm-fork-b-session-crash-notes.md) — Client crashed from flag3 handler calling 0x00403EC0 without first pushing _G. Correct sequence: 0x00403BB0(L,NULL) then 0x00403EC0. All cave addresses, JMP patches, and Lua shadow problem documented. All work survives client restart ONLY if caves were in fixed-VA exe space — they were not (heap allocs), so next session needs full rebuild.

## SGWHomeless full recovery (2026-05-25)

- [SGWHomeless full recovery](sgwhomeless-full-recovery.md) — **[PROMOTE → docs/reverse-engineering/findings/atrea-editor.md §SGWHomeless]** — Complete v5 RE: 30 CME subscriptions confirmed, all handler VAs, singleton at `0x01ef23fc` (CORRECTS prior `cme-anomalies-resolved.md`), GLevel ToD/Wind/Weather layout, Ghidra renames applied.

## Stargate dial/travel timing (NA35, 2026-09-25)

- [Stargate dial and travel timing](stargate-dial-travel-timing-na35.md) — **[PROMOTE → spec.gate-travel.dhd-and-stargate]** — deprecated Python is not gate-travel evidence; DHD dial is single-shot and server-invisible per-chevron (chevron broadcast needs a client patch); `GATE_DIAL_DURATION`/`onStargatePassage`/crossing-hold fixed 2026-09-25 (`907c187a`).

## Client engine sinks and seams (2026-09-28)

- [Engine log sinks and silent-failure seams](client-engine-sinks-seams.md) — **[PROMOTE → docs/reverse-engineering/findings/client-engine-sinks-and-seams.md DONE]** — BigWorld `0x00a36460`, UE3 GLog/GError/check(), log4cxx IAT, PhysX discarded stream, Bink-from-memory, UObject/FName layout, GNames `0x01ecade0` correction; UE3 debugf compiled out, UnrealAppender dead.

## Recurring RE-table failure modes

- [RTTI table shifts + RVA/VA traps](rtti-table-shift-and-rva-va-traps.md) — one-row shifts in contiguous RTTI tables (blank trailing cell is the tell); Atrea config mixes RVAs with VAs in one column.

## Cooked-dialog override crash (2026-09-27, unnumbered)

- [Cooked-dialog override crash — dialog ids 100100/100101](cooked-dialog-override-crash-na-unnumbered.md) — client crash on map load; >65535 element-key hypothesis **REFUTED** by same-day live headless-Ghidra decompile of the actual category-5 instantiations; root cause open, new lead is novel `SpeakerID=754`.
- [Headless-Ghidra decompile workaround](headless-ghidra-decompile-workaround.md) — **[USE THIS FIRST for any live RE need]** — `analyzeHeadless.bat` + a custom `GhidraScript` gives decompile/xref/string-search with no GUI and no MCP bridge, sidestepping the ToolSearch tools/list_changed gap entirely; recipe, gotchas, and the N:/X: triage pattern for template-instantiated functions.

## Ammo system (AM-01, ammo campaign, 2026-09-28)

- [Ammo system AM-01 findings](ammo-system-am01.md) — **[PROMOTE → docs/reverse-engineering/findings/ammo-system.md DONE]** — no reserve exists in the client schema (`knownAmmoTypes` is a discovery flag, not a count); `getAmmoTypes`/`getCurrentAmmoType`/`requestAmmoChange` all hit the same live `SGWPlayer+0x8c → *+0x24` container cache as the bandolier active-slot map (not cooked data); toggle abilities 715/719 are independent of `requestAmmoChange`; `docs/**/*.md` CRLF claim does NOT hold for `docs/reverse-engineering/findings/` (verified LF in git HEAD) — check the sibling file before assuming.

## Client entity lifecycle / telemetry (2026-09-28)

- [Client entity lifecycle + telemetry hooks](client-entity-lifecycle-telemetry.md) — **[PROMOTE DONE → findings/client-entity-lifecycle.md]** — EntityManager four maps, create parks at enter count < 1 (#838 hypothesis), `ret N` beats the decompiler, don't hook the shared dispatcher `0x00c6f8f0`, harness command quirks.

## Target-frame portrait (NM-A08, 2026-11-29)

- [Target-frame portrait failure path](target-frame-portrait-nm-a08.md) — portrait native can't raise from NPC data; +0x13c is hostility; refresh has no pcall; unitName open

## Phase −0.5 maintenance notes (2026-05-13)

- This MEMORY.md was merged from two trees during Phase −0.5 agent surgery (orchestrator commit `1917d20`). The previous index referenced several files that didn't exist (`findings_cover_system_s4.md`, `findings_respawn_lifecycle_s7.md`, `findings_mission_state_s4b.md`, `findings_world_entry_s4b.md`, `findings_mercury_layer_s5b.md`, `mercury-protocol-internals.md`) — those were hallucinated references. The triage step (this commit) resolves them by either annotating present files with bucket tags or noting their absence here.
- The canonical findings docs for the topics those hallucinated files purported to cover live in `docs/reverse-engineering/findings/` (not in agent memory) — see `state-flag-broadcast.md`, `cover-system.md`, `respawn-lifecycle.md`, `mission-state-machine.md`, `world-entry-pipeline.md`, `mercury-protocol-internals.md`.
- The Phase −0.5 triage step (step 4 of #264) ran 2026-05-13. All PROMOTE entries should be kept in memory until the corresponding bible chapters are scaffolded in Phase 0; chapter authoring will copy these forward into the chapter's section 1.
- [Client Mercury receive path](client-mercury-receive-path.md) — ACK-before-decision, one fragment group per channel, header-must-not-straddle rule, log fn is a ret stub (PR #1088)

## Multi-client lab (2026-09-29)

- [Two SGW.exe on one machine](multi-client-lab-findings.md) — no client single-instance guard, SGW.lock is Ghidra's, focus throttle 0x00417100, named lab instances; live run pending

## NPC attack presentation (2026-09-29)

- [NPC shots draw nothing on the client](npc-attack-presentation.md) — NPC BSF_InCombat never set; SequenceManager play path addresses, Kismet weapon-slot chain, per-shot telemetry method; cause MEDIUM until a client confirms

## Ability client hook anchors (AB-C0 / AB-N0, 2026-10-04)

- [Ability hook anchors and combat-debug premise fixes](ability-client-hook-anchors-ab-c0.md) — **[PROMOTED → findings/ability-client-hook-anchors.md + native-combat-debug.md]** — event bag, single outgoing seam, central dispatch `0x00a372f0`, silent `AbilitySet` drop `0x00d2afcf`, `onSendCombatDebug` is not a client method; new Probe tokens

## Package name flags (DA-F1, 2026-10-05)

- [Name flags read as NAME_None](name-flags-none-property-list.md) — **[documented in data/client-patches/README.md 011 + docs/engine/ue3-package-format.md]** — non-client name entry (loader 0x4bad20) reads as None and ends a tagged list; 0x4bc6a0 AV, 0xB5000000 signature; patch 010 freeze; upk_patch audit-names

## World map art (2026-10-05)

- [World map art layout](world-map-art-layout.md) — MapData.upk tiles + world__default_; Ihpet default texture is a 2x crop (stock defect); patch 013; lab watchdog and direct-entry pitfalls
- [Dakara_E1 map facts (DK-02)](dakara-e1-map-facts.md) — wall with 3 arches, nav 279/324 unlinked, four furnished camps, cover paks not per-map
- [Iterator residue (#1341)](iterator-residue-1341.md) — sticky per-process residue, first-packet-only exposure, 37-byte record math, stock-vs-hook probe; cooked-version signed theory refuted

## Move-message rotation (PC-06, 2026-10-18)

- [avatarUpdate rotation source](avatar-update-rotation-source.md) — wire angles = pawn Rotation, never camera; pitch/roll 256/π; server unpack doubles pitch
- [SGC_W1 Union meshes and sequences](sgc-w1-union-meshes-sequences.md) - Failsafe/ViewScreen02/chair/crate exports, name_id fallbacks, 10047/10060 = 6100/6113 (US-02)

## Minigames (MG-R3, 2026-10-19)

- [GoauldCrystals extension rules](goauld-crystals-extension-rules.md) — victory = powered finish cell; unseeded RNG; Python is a Livewire copy; no core shared with CrystalGame
- [BM reopen = overlay clock bug (LN-12)](bm-overlay-clock-reopen-ln12.md) — worldGetDeltaSeconds is a per-frame delta; accumulate it, never use it as a clock (fixed by LN-12b)
- [UE3 trace/reflection/view anchors](ue3-reflection-trace-anchors.md) — LIVE 2026-10-31: pawn traces need flag bit 0x1, FindFunctionChecked 0x0049ffb0, gain 20, load flag unobservable, 7-arg shim; AX-01 actor count + clock owner
- [controller-mouse-input-model.md](controller-mouse-input-model.md) — PC mouse handlers, button/mode bits, drag/click classes, DI pump (static 2026-10-22)
- [client-display-knobs](client-display-knobs.md) — SavedSystemOptions windowedMode wins over the ini and args for display mode
- [client-mouse-lock-pd38](client-mouse-lock-pd38.md) — the client never clips the cursor in game; engine mode global addresses
- [Creature anim stance path (NX-07)](creature-animation-path-nx07.md) — FUN_00e7b4c0 unions AnimSets over 3 stance bytes; meleeRange gb+0x150; F11 (a) unlikely in its passive form, still UNRESOLVED (U8)
- [ScavDog combat assets (NC-05)](scavdog-combat-assets-nc05.md) — one attack anim, no notifies, no notify or literal mob_scav event path, player unresolved, cooked abilities lack event sets
- [Straegis Titan assets (NX-04)](straegis-titan-assets-nx04.md) — 12 anims no notifies, no stances or tree path, 35.15 is eye height, GLB ref = loot sparkle
- [Straegis Fighter and Beacon hostiles (NR-08)](straegis-fighter-beacon-nr08.md) — Fighter has sEmitAura, beams and knockdown sequences; Beacon has a deploy cycle and no aura or beam sequence; 3472 is a VFX hook, STRONGLY INFERRED not an attack (NR-34r)
- [Horden assets (NX-06)](horden-assets-nx06.md) — mesh+textures only, no AnimSet or link in any known build, 54-bone rig matches no MOB, ref pose inferred
- [Ability name display, unknown ids (NX-08)](ability-name-display-unknown-id.md) — getAbilityInfo 0x00aa2790 returns an empty table: "<Unknown Ability>", no lazy request; K26 is the empty name
- [NPC name texts (NY-07)](npc-name-ids-ny07.md) — TextStrings MonikerName pairs; t4->6968, t207->8404, t220->8430; no Horden/ScavDog text; literal is display_name
- [AMBRat, Carnosaur, Rhinolion assets (NR-05)](organic-creature-assets-nr05.md) — rat has no attack anim; Carnosaur 3 stances + ranged RAttack1; Rhinolion no sHit; all pairings RECONSTRUCTED
- [Creature Kismet KeyName to event set (NR-06)](creature-kismet-keyname-event-set-link.md) — KeyName appears to match beamWeapon/hitDamage NVP; PRU 221->802/803; Android borrows HF Relaxed
- [Goa'uld and Unas combat (NR-07)](goauld-unas-combat-evidence-nr07.md) — ribbon kit packages, GF has no ribbon attack, Unas cosmetic only, Jaffa Hand2Hand fists, 711/712/733 item bindings
- [Praxis Jaffa Guard vs Lieutenant (NY-08)](praxis-jaffa-lieutenant-ny08.md) — only name 8918 and torso differ (adds shoulders + cape); no NPC-type data client-side; rank perks no evidence
- [Straegis Titan VFX and tasker (NX-05)](straegis-titan-vfx-tasker-nx05.md) — 17 Str-Titan* systems, no sockets, only RangedAttack aims; DetonateTasker fixed +X beam; tasker is name-only
- [NPC weapon-slot natives (NY-05)](npc-weapon-slot-native-ny05.md) — Loaded needs slot key in pawn+0x410 (from WP-* appearance); GetAmmoType = entity property 3; no target gate
- [Weapon-source Kismet (NY-04)](weapon-source-kismet-ny04.md) — Sing/Burst/Melee/Beam gates; getAmmoType is the Sing-only input; staff/SMG KD keys
- [Sing_Target gate 2368 (NM-C06)](sing-target-gate-2368.md) — export 2368 is the local-player compare; PlayOneShot 1411/1412; 1-based export numbering
- [Staff bolt pfxDart (NM-C08)](staff-bolt-pfxdart-nm-c08.md) — SetObject 1713 copies unset pfxDart over the tracer; bolt 10000 UU/s literal; Sing_Target no ammo gate
- [Hit-reaction pipeline (NY-03)](hit-reaction-pipeline-ny03.md) — onEffectResults plays nothing; Target KIS keys Hit/HitBurst/HitMelee from Source Weapon KD; Source pawn required
- [ScavDog attack binding (NY-06)](scavdog-attack-binding-ny06.md) — Effect_Source NVP/useAnims map; FMOD is mob_scav/s/attack; cooked statecast/interupt misses "interrupt"
- [NPC hit SequenceNames, bodies 74/78/81 (NM-C05)](npc-hit-sequence-names-nm-c05.md) — AMBRat no hit; Fighter sHit/sHitC on Playback; Ancient Drone Hit/Hit2 with no list player; playback UNRESOLVED
- [Goa'uld male stances and hit names (NM-D20)](goauld-male-stances-hit-names.md) — stance weapon bytes, ribbon Weapon=7, no sHitS in in-combat union, log name = cooked AbilityName
- [Collision cylinder + PawnAppearanceProxy (NM-B03/B09)](collision-cylinder-appearance-proxy.md) — 34/78 UU default overwritten; writers 0x00ebca30/50 from mesh bounds, r=0.5*max half-extent
- [Spawned emitter end paths](spawned-emitter-end-paths.md) — DestroyActor 0x00875290 detaches children; lifespan 0 infinite; EmitterSpawnable self-destroys on finish; BSF_Dead handlers (NM-A23)
- [Twilla top tree (NM-D22)](twilla-top-tree-nm-d22.md) — Kismet Target resolve uses the resolved mesh's tree; ComponentSlotAttachment.Mesh reaches attached meshes; only SOCKET shared
- [Pawn BodySet + variant layout (NM-D23)](pawn-bodyset-variant-layout.md) — pawn+0x3c0 = BodySet (writer FUN_00eb4be0); variant = BodyVisuals; socket stride 0x50; dca220 value in EDI
- [SpeedSoundDelay observer (NM-H02)](speedsounddelay-observer-nm-h02.md) — sound delay = dist(Origin, local pawn)/SpeedSound, once, per observer; ImpactTime only feeds Source scripts
- [Combat sound inventory (NM-C09)](combat-sound-inventory-nm-c09.md) — sounds live in weapon KD; only CA_DroneTank and Goauld_Drone bodies hold FMOD paths; ini ashrakblade lines lack =; no melee_punch project
- [Death presentation (NM-C10)](death-presentation-nm-c10.md) — 74/75 blend list lacks NodeName PlaybackChooser so sDeath1 plays at weight 0; 81 has no Playback; client patch
- [CombatQueue head-of-line blocking](combatqueue-head-of-line-blocking.md) - one uncached ability id stalls all later combat-log lines; the "+0x14 list" is the CME system's (NM-C07)
- [Organic binding registry + C15 sweep (NM-C03)](organic-binding-registry-c15.md) — name-table sweep recipe; AMBRat/Rhinolion absences verified; Lenny test Kismet in KIS-abilities_tests
- [SMG stance and shot clip (NM-D09a)](smg-stance-nm-d09a.md) — BS_HumanMale stance table; SMG Weapon=2 -> TwoHanded; shot = s/cRecoilBlend; 559 = set 15 Burst
- [Remote yaw filter (NM-T01)](remote-yaw-filter-sgw-avatar.md) — USGWAvatarFilter for mobs/players; extrapolates from previous row, w=(2D/dt+w)/3, no clamp, no render delay
- [Humanoid turn-in-place (NM-T02)](humanoid-turn-in-place.md) — accumulated yaw > 90 deg plays sTurnR/L; any pawn; hold movement during NPC turns
- [Client hostility compute (NM-O04)](client-hostility-compute.md) — 0x00dea140 order; generic prop 6 IS read; GameMob vtable slot 11 recompute; only name text coloured, no grey
- [Remote pawn locomotion (NM-T04)](remote-pawn-locomotion-nm-t04.md) — filter Output writes Actor.Velocity; creature trees speed-only so Run plays while turning; ScavDog Run 975 vs 600 UU/s
- [NPC tap and loot rights (NM-O01)](npc-tap-and-loot-rights-evidence.md) — tap props CELL_PUBLIC, never client-side; no tap strings in SGW.exe; handler 1301 open
- [Squad affinity is not original (NM-H04c)](squad-affinity-not-original.md) — cover scorer ally spread has no original weight; only slot exclusivity is data-backed
- [SeqVar_Named resolver](seqvar-named-resolver.md) — 0x006c92f0 climbs ParentSequence only; SpeedSound not in binary; relink vfunc_96
- [Twilla components (NM-D40)](twilla-components-nm-d40.md) — root bones single-key in all 16 clips; no facing limit; obj refs = export+1; tentacle decode unvalidated
- [Titan phase onset (NM-D39)](titan-phase-onset-nm-d39.md) — "next tick" = next fight pass 0.1-2 s (+lateness); FUN_006a02c0 predicate; per-Source seq map
- [SpeedSound units + FMOD (NM-H08)](speedsound-units-fmod-nm-h08.md) — runtime UU/s, FMOD in metres, no FMOD delay; link open
- [SMG impact alertXBR (NM-H09)](smg-impact-alertxbr-nm-h09.md) — KD HM-Hit_SBR names alertXBR/sbr hit; FSB4 plain
- [Evidence package: previews only (NM-D44b)](evidence-package-previews-only-nm-d44b.md) — archive holds thumbs only; workbooks transcribe seeds; Ashrak concepts female T2-T5, no 211 tie
- [Beacon map Kismet (NM-D47)](beacon-map-kismet-nm-d47.md) — no umap names a Beacon; Beacon sets on Fighter sockets
