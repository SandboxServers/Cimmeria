---
title: Live Research Lab — the research rulebook
type: how-to
audience: engineers and AI agents doing RE / live verification against a running SGW.exe + cimmeria-server
last_updated: 2026-10-12
companion_docs:
  - ../architecture/live-research-lab.md
  - ../architecture/client-telemetry.md
  - automated-uat.md
  - lab-contributor-setup.md
  - ../commands.md
  - ../analysis/ability-mechanics/lab-uat-and-telemetry.md
  - ../../tools/lab/install.ps1
  - ../analysis/lab-cli/README.md
  - ../architecture/observability.md
  - re-toolchain-setup.md
  - reverse-engineering-with-claude.md
  - ../operations/colo-deploy.md
---

# Live Research Lab — the research rulebook

The Live Research Lab gives an agent hands, eyes, and a body inside a
running Stargate Worlds session: a client bridge that evaluates Lua and
installs non-freezing hooks on the live `SGW.exe`, a supervisor that owns
the process and merges timelines, and a token-gated in-server endpoint
that reads live entity/witness/packet state. The design is the ADR at
[../architecture/live-research-lab.md](../architecture/live-research-lab.md);
this guide is the **operating manual and the rules of the road**.

The one rule everything else serves:

> **Do not infer client behavior when the running client can answer the
> question.**

If a probe can answer in minutes, a decompilation-only inference is a
draft, not a finding.

## The rulebook

These seven rules expand ADR §7. They apply to every session, local or
colo.

Beyond the seven: **a tool's word is its `evidence.verdict`.** Read [lab-evidence.md](lab-evidence.md) before you report that anything worked.

### 1. Ask the running game first

Static analysis produces a hypothesis. A probe produces an answer. If
`client_lua_eval` or a logging hook can confirm the behavior in minutes,
run it before you publish anything derived from Ghidra alone. Inference is
allowed — it is just labeled `inferred` until a probe upgrades it.

### 2. Static finds the *where*, runtime proves the *what*

Ghidra (or x64dbg for single-step work) locates the address, the Lua
global, the message handler. The lab confirms what actually happens there
at runtime. The two are complementary, not competing: never skip the
static step (you need the address), never stop at it (you need the proof).

### 3. Every finding cites its probe

A finding is not done until it records, together:

- the **probe** — the exact Lua chunk or the hook capture spec (address,
  registers/args captured, hit limit, sample rate);
- the **dev-session id** — the id every client and server event was
  tagged with, so the run is findable in SigNoz;
- the **client build** — the SGW.exe build the probe ran against.

A finding without a replayable probe is marked `inferred`. A finding with
one can be re-run by anyone. This is the difference between "we think" and
"we checked".

### 4. Non-freezing hooks only

Logging hooks, never breakpoints. The client's Mercury channel dies if the
main thread stalls past the heartbeat window, and a dead channel means the
server disconnects you — you lose the session you were measuring. Every
lab hook is a log-and-continue trampoline that cannot stall the Tick
drain. Reach for the x64dbg MCP **only** when single-stepping is genuinely
unavoidable, and expect the disconnect when you do.

### 5. Writes and native calls are experiments, not fixes

`client_mem_write` and `client_call_native` exist to *learn* — to prove
that flipping a byte or calling a function produces the effect you
predicted. Nothing that works this way ships as a memory poke. Anything
worth keeping gets re-derived as a launcher patch (client side) or a
server change (server side), with its own test. The lab is the workbench,
not the product.

### 6. On the colo, touch only the lab character and what it spawns

The colo runs with other, non-telemetry players connected. Anything that
reaches beyond your own lab character — `reloadmap`, `respawnall`, a
shutdown, a world-wide content reload — needs the owner's explicit say-so
*in that session*. Spawning an NPC next to your lab character is fine;
anything a stranger three zones away would notice is not. The token does
not enforce this; it is a discipline. (The audit trail does record it —
see "Audit" below.)

### 7. Authored from scratch

AteraLoader and AtreaRL are reference material for how a bridge *can* be
built. They are not code to extend or vendor. Everything in the lab is our
own, so the trust boundary is one we control end to end.

## Before you drive the client: the lab lease

One workstation runs one lab client per instance, and several Claude
sessions may want it. Driving it takes the
[lab lease](#the-lab-lease), which the supervisor enforces. An agent also asks
you first, unless the machine is a
[dedicated lab runner](lab-contributor-setup.md#dedicated-lab-runners); the
lease applies either way.

1. **Take the lease first.** `lab_lease_acquire {owner, purpose}` returns a
   `lease_id`; pass it to every tool that drives the client. A refusal names
   who holds the lab, what for and since when: wait, or ask that session to
   `lab_lease_release`. Take it over (`force: true` with a `reason`) only
   when the holder is gone; the takeover is logged and the holder's next
   call is told who took it. `lab_lease_status` shows the holder at any
   time, and reading tools (screenshots, UI readers, status) need no lease.
   When the daemon hosts several clients, the lease is per client: pass
   `instance` (such as `lab2`) to `lab_lease_acquire`
   ([Parallel clients](#drive-your-own-client)).
2. **Release it when you finish.** An idle lease expires after its
   `ttl_s` (default 600 s) anyway, and with no lease held the watchdog
   leaves a dead client down instead of relaunching it.
3. **Run the shared daemon.** The lease covers every session only when
   they all reach the same supervisor, the
   [shared daemon](#the-shared-daemon-cimmeria-lab---http). A stdio
   `cimmeria-lab` enforces the lease for its own session only, and its
   watchdog relaunches its client whoever killed it (seen 2026-10-04, when
   a client killed from one session came straight back under another
   session's supervisor). While stdio supervisors still run on the
   machine, find who owns a running `SGW.exe` before you touch it. The
   bridge listens inside the client on the instance's bridge port (8770 by
   default), and the supervisor that owns the client holds an open
   connection to it; the supervisor's parent chain names the session's
   `claude.exe`:

   ```powershell
   $sgw = (Get-Process SGW).Id
   $port = (Get-NetTCPConnection -OwningProcess $sgw -State Listen).LocalPort
   Get-NetTCPConnection -RemotePort $port -State Established |
     ForEach-Object { Get-CimInstance Win32_Process -Filter "ProcessId=$($_.OwningProcess)" } |
     Select-Object ProcessId, ParentProcessId, Name
   ```

   [`tools/lab/install.ps1`](../../tools/lab/install.ps1) prints the same
   chain when it refuses to install over a running client. Ask that
   session to call `lab_client_stop` rather than killing the client
   yourself.

> **The folder lock is obsolete.** Before the lease, sessions agreed to
> create `%LOCALAPPDATA%\cimmeria-lab\live.lock` as a directory before
> driving. Nothing enforced it. Do not create it any more, and delete a
> leftover one; the lease replaces it.

## How to run an experiment

The loop, concretely (ADR §4):

1. **Find a candidate** in Ghidra: an address, a Lua global, a message
   handler. Note the client build.
2. **Place a probe** with `client_hook_install` (a capture spec at the
   address) or `client_lua_eval` (a chunk). No rebuild, no relaunch.
3. **Cause the behavior.** Drive it from the real client body: a slash
   command via `client_console`, a Lua call into the UI, or a server-side
   `server_console_exec` — e.g. spawn a mob beside the lab character.
4. **Read what happened.** `lab_timeline` for the merged client+server
   window (below), `lab_screenshot` for the eyes, `server_packet_tap_read`
   / `server_witnesses` / `server_entity_get` for the server's view.
5. **Write it up** with the probe, the dev-session id, and the client
   build (rule 3). Then re-derive anything worth keeping as a patch or a
   server change (rule 5).

### Reading the merged timeline

`lab_timeline` interleaves local client events with server packet-tap
rows on **one clock**. Client events (the bridge heartbeat today; see the
note below) arrive on the dev-box clock; packet-tap rows arrive on the server clock. The
supervisor estimates the offset between the two from the packet-tap round
trip and projects the client events onto the server clock, so a client
observation and the packet that caused it line up.

Call it with the server session whose tap you want merged in:

```jsonc
// tool: lab_timeline
{
  "session_id": "<the lab character's session>",  // omit for client-only
  "window_ms": 30000,                              // lookback; default 60000
  "limit": 1000                                    // tap-row cap; default 1000
}
```

The result carries the estimated `offset` (with its RTT and method), the
resolved `window`, and the ordered `events`. Each event says whether it is
`client` or `server` sourced, its `server_ts_ms` (the merge key), the
original `client_ts_ms` for client events, and a `kind`
(`bridge.heartbeat`, `mercury.<name>`, …).

`lab_timeline` is the **low-latency local read**. SigNoz remains the
durable copy under the dev-session id — use SigNoz for anything you need
to keep or share; use `lab_timeline` for the fast inner loop.

> **What it merges today.** The client side of the timeline is still the
> bridge heartbeat ring: enough to answer "did the client's main thread
> keep ticking while the server sent packet X". The rich client events
> (CME events, `net.out`, entity lifecycle, Lua errors, and the
> `ability.*` rows below) do exist now: the supervisor drains them into
> its event store, and `client_events_read` and `client_wait_event` read
> them. `lab_timeline` does not merge that store yet: its seam
> (`drain_event_ring` in `crates/lab/src/timeline/client_events.rs`)
> returns nothing. Until it is wired, read client events with
> `client_wait_event` and line them up with the tap by hand. The clock
> offset is a coarse estimate from the packet-tap round trip (there is no
> dedicated server ping tool yet).

### Did the client accept what the server sent?

Two client events answer this without a probe (2026-09-28, see
[client-telemetry.md](../architecture/client-telemetry.md#gameplay-seams-what-the-client-accepted-and-what-its-ui-complained-about)):

- `client.cme.event` with `kind = net_in` names every inbound entity
  method the client routed (`event = Event_NetIn_onDialogDisplay`, …).
  `client.dispatch.method_dropped` names the ones it discarded. If the
  server's packet tap shows the method sent and neither event appears, it
  was lost below the dispatcher.
- `client.ui.cegui_log` at `error` carries the text of CEGUI errors,
  including `ScriptException`s from failed UI Lua binding calls.

Both reach SigNoz (`service.name = 'cimmeria-client'` and
`cimmeria.session_kind = 'lab'`, the event name in `client_target`) and, with the bridge, the local ring
(`client_events_read`, kinds `cme.event` and `cegui.log`). Both are
throttled per name: a hot name gets 8 in a burst then 4 a second, and the
next event that gets through carries `suppressed`. The backlog of further
client seams is
[docs/analysis/lab-automation/tooling-backlog.md](../analysis/lab-automation/tooling-backlog.md).

### The free Lua-VM check (SigNoz Q1)

Before you build any autologin probe, answer the open question from
the #685 spike — **is the Lua VM alive at the login screen?** — for free, with
no new probe. The client already emits a `client.lua.newstate` event when
the Lua state is created, and it ships to SigNoz under your dev-session id.
Query it:

- **Signal:** Logs (or Traces).
- **Filter:** `service.name = 'cimmeria-client'` AND
  `session_id = <your session>` AND `client_target = 'client.lua.newstate'`.
  `lab_client_start` returns the session id under `telemetry.session_id`.
- **Read:** the timestamp of the first `client.lua.newstate` relative to
  the login-screen render tells you whether the VM exists before or only
  after character select. If it fires at the login screen, Lua-driven
  autologin is viable; if not, autologin falls back to synthesized input
  until the VM appears.

This is the pattern for the whole lab: the cheapest probe is often a query
against telemetry you are already emitting.

## Tools at a glance

Supervisor (`cimmeria-lab` on the dev box: the [shared daemon](#the-shared-daemon-cimmeria-lab---http), or stdio per session). Tools that drive the client need a `lease_id` ([the lab lease](#the-lab-lease)):

| Tool | Purpose |
|---|---|
| `lab_lease_acquire` / `_renew` / `_release` / `_status` | Take, extend, give back and inspect the one-driver lab lease. A refusal names the holder; `force` with a `reason` takes over. |
| `lab_ensure_in_world` | One call from any state to in the world as a character: start, wait for the window and bridge, log in, play (create when `create` is given), finish the intro dialog, virtual focus. Returns at once when already there. See [Fewer calls](#fewer-calls-composites-and-compact-results). |
| `client_batch` | Ordered read and probe steps in one call (`lua`, `mem_read`, `call_native`, `wait`, `player_state`, `window_text`) with `$id` references to earlier results. |
| `client_ui_sequence` | One scripted UI step in one call: clicks, keys, typing, drags, window waits; reports the least native level used. Clicks and edit-box focus refuse a point covered by another CEGUI window before sending input. |
| `lab_client_start` / `_stop` / `_restart` | Own the SGW.exe lifecycle. `_stop` waits up to 10 s until the process and its window are gone, so a start right after it is not refused as "outside the lab". `exited: false` means the wait ran out (logged as a warning); the next start will refuse that client. |
| `lab_client_status` | PID, process uptime, heartbeat age, login state, crashes. |
| `lab_login` | Log in with the client's own input (Escape through the intro movies, type the account and password, pick the server) and stop at character select. Credentials default to `lab-account.json`. See [Client flows](#client-flows). |
| `lab_characters` / `lab_create_character` / `lab_delete_character` / `lab_ensure_character_slot` | Character select: list, create, delete by name, keep free slots under the 8-character cap. |
| `lab_play_character` / `lab_finish_dialog` / `lab_logout` | Enter the world (cutscene skipped), finish the open dialog with the green checkmark, `/logout` back to character select. |
| `lab_disconnect` | From character select, click Back: the client sends the account `logOff` and shows the login screen. Already at the login screen is not an error. Leased. |
| `client_ui_state` | One read: visible top-level windows, open dialog (title, text, buttons), prompts, mission tracker, chat tail. |
| `client_wait_for` | Poll a Lua boolean expression until it holds or times out (`met: false` on timeout). Dispatch timeout/queue-full and connection reset/EOF reads during a world load are retried within the original timeout (allow at least 90 s for world 1300). A deadline result has `met: false`, `last_error`, `elapsed_ms`, `polls` and `failed_polls`; Lua, lease and malformed-response errors return immediately. Each read is bounded by the remaining timeout. |
| `client_wait_event` | Wait for a client event matching a predicate (kind, name, entity id, text, fields; globs) or a window becoming visible, through a named persistent cursor. `arm: true` marks now. A timeout is `met: false`. See [Abilities, combat and event waits](#abilities-combat-and-event-waits). |
| `client_hotbar` | The action bar: each button's action (ability or item id, name, quantity), cooldown, and both key bindings with the lab key that presses them. |
| `client_use_ability` | Fire an ability by id or name like a player (bound key, button click, or the Ability window), then report what came back: sent, cast started, effect applied, refused, feedback text, cooldown. |
| `client_combat_log` | The floating-combat-text feed (every `UnitCombat` event: ability, hit type, source, target, stat changes) with a read cursor and a dealt/taken summary. |
| `client_die_and_respawn` | Optional GM setup, wait for the defeat window, read its respawners, click Release (or let it time out), verify alive, position and world. |
| `client_entity_table` | Walk the client's BigWorld entity maps: per entity id, vtable, enter count, rendered, `isReady()`; limbo and pending enter counts. |
| `lab_screenshot_region` / `lab_pixel_probe` | Crop of the capture as an image; count pixels in an RGB box (a nameplate colour, a HUD element). |
| `lab_screenshot` | The client window's game area (client rect, the UI's pixel space) → MCP image. Refuses a minimised window or an all-black frame. |
| `lab_crash_report` | Last minidump, last N commands, quarantined command. |
| `lab_timeline` | Merged client+server window (above). It drains the player's packet tap, so don't call it on an instance that `lab_record_start` is recording, or while `lab golden record` runs. |
| `lab_golden_record` | Open (no lease), never drives the client. Records `<specs_dir>/golden/<section>.json` from at least five fresh fingerprint-mode run directories (`run_dirs`) that agree, every row PASS, on one spec file, server build and SGW.exe; `rebless` replaces an existing golden. Replies `{ok, path, rows, events, bytes, runs}` or `{ok: false, code, error}` with `code` one of `exists`, `disagree`, `not_passing`, `cannot_record` (a tap that dropped, was replaced or was unavailable is `cannot_record`, and so is a chaos run: "chaos runs never become golden"). |
| `lab_golden_diff` | Open (no lease), never drives the client. Compares one fingerprint-mode run directory with its section's golden under the golden's stored variance: `{ok: true, match: true}`, or `match: false` with `first` (the first divergence, one line) and, when more rows diverged, `diverged` and `rows` (up to four more lines). `code: no_golden` when the golden is missing or unreadable, `cannot_diff` when the run is. |
| `client_lua_eval` / `client_module_info` / `client_mem_read` | Probe tools proxied to the bridge. |
| `client_ui_click` / `client_cursor_move` | Click a named UI window (`Name` or `Parent/Child`) like a player: cursor onto its centre (native `injectMousePosition`, a real CEGUI `MouseMove`), real button messages. |
| `client_input_key` / `client_type_text` | Key presses and typing as `WM_KEYDOWN`/`WM_KEYUP` (the game translates them; Shift is virtual). Types letters, digits, space, `-_/.`, so `/logout` and `.`-console lines work through chat. |
| `client_input_mouse` | DirectInput relative motion (mouse-look) and button clicks. `x` and `y` (UI pixels, both or neither) put the UI cursor there first, with a real CEGUI `MouseMove`, and the press lands on it; without them the press lands wherever the cursor already is (CEGUI applies a button at its own cursor, never at the message's coordinates). `x`/`y` with no button just move the cursor. |
| `client_input_focus` / `client_input_status` / `client_input_release` | Virtual focus (the game keeps reading input in the background), hook counters, let go of everything. `events_delivered` and `data_reads_keyboard` are the DirectInput counters the mouse-look path moves; they read 0 on a client whose keyboard works. Keys are posted window messages (`WM_KEYDOWN`/`WM_KEYUP`), so these counters are not keyboard health. To test movement input, hold `client_input_key {key:"w", hold_ms:1500}` and compare `server_entity_get`; `client_move_to` does this itself and fails as `input_probe` when the avatar does not move. |
| `client_window_read` | Read an open window: title, buttons with enabled state, text, list rows. `kind` adds the module's state for vault, trainer, crafting, pet, organization, mail, loot, DHD, dialog/blurb, prompt, greet, vendor, trade, character. Prompt reads return each visible numbered prompt's title, message, and visible buttons with enabled state. See [UI readers and item tools](#ui-readers-and-item-tools). |
| `client_window_click` | Click a named widget, the widget showing a text, or a list row, with a real click at its screen point. Before pressing, checks the point with `Root:getTargetChildAtPosition`; the receiver must be the target or one of its descendants. A covered target fails with `covered-target` naming the covering window, and a successful result includes `received_by`. |
| `client_world_map_click` | On an open ring destination map, left-click UI pixel `x,y`. The result carries the mouse input path (`mouse.cursor_via`) into its native trail; Lua cursor placement and the stock-handler fallback are N3. `native_candidate` records native cursor placement, a queued left click and map closure. The standalone tool keeps `native_pass: false` because it has no server packet proof; an open map is `effect_ok: false`. In automated UAT, a required packet clause with `direction = "to_server"`, `message = "setRingTransporterDestination"` and `min_rows = 1` must PASS before the runner promotes that candidate to N1 and sets `native_pass: true`. |
| `client_chat_log` | Chat, feedback and Server Message lines with channel, speaker, colour and tabs, from the lab's chat ring through the event store, read through a named cursor. |
| `client_inventory` | Every loaded container, the bandolier's ammo and cash; `snapshot` / `diff_against` for before-and-after checks. |
| `client_player_state` | Position, world, level, experience, every stat, effects, the active weapon's ammo, the target. |
| `client_item_action` | Use, equip, unequip (a right-click on the slot), double-click, Loot All, loot one row; slash-command fallback. |
| `client_drag_drop` | A drag between slots or onto a named window through the client's own CEGUI injectors; `split` is the stock Ctrl-drag (one off the stack). Verified by an inventory diff. |
| `client_entity_find` | Entities the client knows, by id, name, client mob id, server template id, life state, hostility or distance: name, level, hostility, rendered, targetable, position (client and server coordinates), distance and screen point. Template and life filters need the server lab MCP. Read-only. See [World tools](#world-tools). |
| `client_world_click` / `client_target` | Click an entity or world point in the 3D view with real input; entity selectors include server template id, life state and match index. The camera turns if needed and mouse-over checks occluders. `client_target` left-clicks and requires `Unit.Target` to become the entity. |
| `client_move_to` | Walk to a point, an entity selected by id/name/template and life state, or through waypoints with `W` and the client's bound turn keys; closed loop on player position with stuck detection, arrival radius and timeout. |
| `lab_route_record` / `lab_route_stop` | Start a named 2 Hz player-position recording, then stop and return simplified waypoints and a TOML candidate. Both calls require the current `lease_id`; sampling stops when that lease expires, is released or is taken over, and a different lease cannot stop or read its recording. Recorders are separate per lab instance. The recorder does not move the client or write the catalog. Review and replay each leg twice before adding it to `uat-specs/routes/castle-cellblock.toml`. |
| `client_camera` | Mouse-look yaw/pitch, wheel zoom, face an entity or point, then an absolute pitch, yaw and zoom (`pitch_deg`, `yaw_offset_deg`, `zoom`). Reports `pitch_clamped` when the pitch sits at the +-78.75 deg limit; a face that starts there brings it back to 10 deg first. |
| `client_hover_probe` | Hover an entity or a world point without clicking and score it: verdict under the cursor, jitter hits, distance to the avatar and the screen edge. Never turns the camera. See [World tools](#world-tools). |
| `client_interact` | Interact with an entity by id with no screen pick, by calling the client's own interact function (N3 `native_call`, never a native pass). For targets whose pixels the hover search cannot hit. See [World tools](#world-tools). |
| `client_watch` | Start, read and stop the DLL's per-frame sampler (pose, hover, controller mode, game time). A read: no evidence. See [lab-evidence § Watching a run](lab-evidence.md#6-watching-a-run). |
| `lab_detectors_read` | Open. Run the hitch, teleport, fall, NaN, stuck-input and error detectors over the watch samples and call log. See [lab-evidence § Watching a run](lab-evidence.md#6-watching-a-run). |
| `client_ui_clickables` | Open. List clickable CEGUI windows under a root with full names, type, text and rect; pages with `cursor`. See [lab-evidence § Clicks and items](lab-evidence.md#5-clicks-and-items). |
| `lab_recover` | Leased. Run a recovery recipe (`release_input`, `close_dialogs`, `recenter_camera`, `unstick`) and read back whether it worked. See [lab-evidence § Stop reports and recovery](lab-evidence.md#4-stop-reports-and-recovery). |
| `client_trace_line` | A line trace through the engine's collision check (client space). A fault latches it off until the client restarts. See [lab-evidence § Movement](lab-evidence.md#8-movement). |
| `lab_uat_calibrate` | Takes its own lease (owner `lab_uat_calibrate`). Sweeps a spec row's poses by hover, never a click, and writes the best as a spec diff in a new run folder; the spec is never written. `{section, row, pose?, specs_dir?, budget_minutes?, radii_m?, bearing_step_deg?, lease_id?}` → `{run_dir, outcomes: [{ok, section, row, pose, score, confirmed, changed, diff_path, probes, reason}]}`; `diff_path` only on the first outcome that proposed (one diff holds every proposal). Refused per pose, before anything moves, when the section is not `account = "gm"`, the server lab MCP is not configured or the client is not in the world. `budget_minutes` above 0 (default 15, capped at 30), `radii_m` within 1 to 8, `bearing_step_deg` 1 to 360, at most 1999 grid candidates a pose. Behind [`lab calibrate`](#commands); see [Calibrate a row](automated-uat.md#calibrate-a-row). |
| `lab_record_start` | Takes its own lease (owner `lab_record`) and holds it until the recorder ends (the stop, `max_minutes`, a write failure, the size cap, or a takeover); takes no `lease_id`, and is refused while anyone holds the lab or a recording runs on the instance. Records a person playing this instance by hand: every 500 ms it reads the player's tap, server entity, camera readout, windows, dialog and (after server activity) a DB snapshot into `<uat root>/records/<recording_id>/record.jsonl`. Only reads: never input, camera or focus. Stops by itself after `max_minutes` (default and at most 30) or on `lease_lost`. `{section, character?, specs_dir?, max_minutes?}` → `{ok, recording_id, instance, section}`. Don't call `lab_timeline` on the instance while it records. Behind [`lab record`](#commands); see [Recording a draft](automated-uat.md#recording-a-draft). |
| `lab_record_status` | Open. This instance's recording: `{ok, recording, recording_id, instance, section, age_s, ticks, anchors}`; `recording` is false once the recorder stopped by itself and waits for a stop to collect it. |
| `lab_record_stop` | Open, gated by the `recording_id`: a wrong id is refused and the recording keeps running. Waits at most 60 s for the recorder to end, transforms the log, and writes `<specs_dir>/drafts/<section>-<yyyyMMdd-HHmm>.toml`, never over an existing file. `{recording_id, character_expr?, profile?, no_draft?}` → `{ok, draft, rows, steps, todo, dropped, raw, ended?}` (`draft` a file name, `raw` the recording id); with `no_draft`, `{ok, recording_id, ticks, raw, ended?}`. A failure is `{ok: false, exit, error}`; it keeps the raw log and leaves the recording for a retry. |
| `lab_record_transform` | Open: no client, no lease. Drafts a stopped recording already on disk again, with other options: `{dir, section?, character_expr?, profile?, specs_dir?}`. `dir` is the recording id or its folder, a direct child of `<uat root>/records/`; anything else (another path, `..`, UNC, `\\?\`, a link out of the folder) is refused. A recording without its stop line fails (exit 1). Writes `<name>-2.toml`, `-3`, ... when the draft exists, and answers like `lab_record_stop`. |

For `lab_client_status`, `uptime_ms` is milliseconds since the verified client process was created. `uptime_state` is `available` only when the PID is alive and its creation time matches the value captured at launch. Otherwise uptime is zero and the state is `not_running`, `exited`, `process_unavailable`, `creation_time_unavailable`, `identity_unavailable`, or `pid_reused`; `running` follows the process query except for `pid_reused`, which is false because the launched client is gone. The launch records its process creation time in this instance's `lab-instance.json`. On supervisor restart, it adopts that PID only when the port and creation time still match. Older registry files without creation time remain readable to peer discovery but cannot be adopted; stop the old client and launch it again to establish a verified identity.

Server endpoint (`cimmeria-lab-mcp`, in-server, token-gated HTTP —
WireGuard-only on the colo): `server_console_*`, `server_sessions`,
`server_entity_*`, `server_witnesses`, `server_ability_state`, `server_minigame_state`, `server_minigame_tap_read`, `server_packet_tap_*`,
`server_log_tail`, `server_content_reload`, `server_db_query`, and
`server_stage_fixture`, which stages a UAT row fixture for an offline lab
fixture character ([below](#staging-a-row-fixture-server_stage_fixture)).
A lab-chaos build adds `server_chaos_set`, `server_chaos_clear` and
`server_chaos_status`.
See ADR §3.5 for the full set; `docs/operations/colo-deploy.md` for the port.

### Workbench Lua probes and object browser (DW-04)

The local companion API saves named Lua snippets under the daemon's per-user
`workbench/probes/<instance>/` data directory (`CIMMERIA_LAB_HOME`, otherwise
`%LOCALAPPDATA%/cimmeria-lab`). Definitions have schema version 1 and a SHA-256
of mode and source; a save or run with a stale hash is refused. The list API
returns saved definitions, favorites and a bounded history of run names/statuses.
History does not store parameters or result content. Concurrent saves check the expected hash under one catalog lock; a failed replacement preserves the previous definition. If a run succeeds but its history row cannot be saved, the result includes a `probe_history` gap. The browser session's
instance, same-origin cookie and CSRF check apply to every write. Probe runs,
global browsing and CEGUI window reads also require a current lab lease.

The API paths are `GET /workbench/api/v1/probes?instance=<label>` and POST
`/workbench/api/v1/probes/{save,run,globals,window}?instance=<label>`. Save takes
`{instance,name,mode,chunk,expected_sha256,favorite}` where mode is `read` or
`mutate`; run takes `{instance,lease_id,name,sha256,parameters}`. A snippet sees
its parameters as the first Lua vararg (`local params = ...`). Parameters are
converted to Lua literals as data, never spliced into source. The read label
describes operator intent; arbitrary Lua source can still cause side effects,
so inspect the snippet before running it. Mutate requires the same lease and
CSRF boundary and receives an explicit mode badge in the result.

The Lua wrapper uses the existing main-thread `client_lua_eval` bridge and a
100,000-instruction debug-hook budget; it refuses execution if the hook is
unavailable. Hook availability in the live client remains unverified. An
operator-written snippet can disable its own hook, so this is a diagnostic
budget, not a security boundary. The host wait is capped at 3 seconds. A
blocking native C call may remain in flight after that timeout, so `timeout` means the result is
unknown, not that the effect was cancelled. Result trees stop at depth 4,
128 nodes and 1,024 bytes per string; bridge output stops at 32 KiB. Cycles,
oversized values, Lua errors, missing return capture and partial trees are
reported distinctly. Non-string and non-integer table keys are skipped with a partial-tree marker. Global enumeration uses `next` and `rawget` and leaves
userdata opaque; the CEGUI branch reuses `client_window_read` with depth 4,
128 nodes and 32 rows. No Lua namespace is retained across a relog.

The probe list is initially empty. Built-in catalog snippets will be added
only when their client behavior is source-backed; saved local snippets are
operator experiments, not protocol evidence.

### Companion Lua probe view (DW-12B)

Open `lab workbench open --instance <name>` and select **Lua probes**. The catalog lists named definitions; **New probe** opens an empty editor. Edit the name, read/mutate mode, Lua source and favorite flag, then press **Save probe**. Unsaved edits stay in the page only: switching definitions is refused, and **Reload catalog** asks before discarding them. Save uses the previous SHA-256 so a concurrent edit fails visibly rather than replacing it. A changed name saves a new definition, leaving the old one intact. The catalog survives page reload; no Lua runtime namespace does.

Enter a current lab lease ID in the local companion window to enable **Run saved probe** and **Read object**. The browser checks for a nonempty ID before sending either request; the daemon validates the lease for the bound instance. The run button also requires a saved, unchanged definition and sends JSON object parameters as data. Mutate mode asks for an explicit confirmation. Read mode describes intent, not guaranteed purity: inspect the source before execution. A result shows its status, error detail and partial/truncated markers; cyclic or truncated tree nodes are labeled. The object browser reads a named Lua global or CEGUI window with the bounded DW-04 API. The lease ID stays only in page memory and is never saved with a probe.

A Lua error or expired lease is shown in the result/status area. A timeout means the host wait ended and the client effect may still be in flight. This view has offline logic and route checks; real client execution and visual layout still require DW-35 lab UAT with an approved lease.
### GM workbench command catalog

`server_console_list {"entity_id": <in-world GM entity id>}` first reads that
entity through the live cell `EntityGet` query and refuses missing or
non-GameMaster actors.

The `entity_id` is caller-supplied, so this tool is safe only behind the
privileged lab MCP bearer. An `EntityGet` result for that ID is not browser
authorization. DW-30 must derive the browser actor from its authenticated,
instance-bound session and recheck live cell authority when executing.

The tool projects dot commands from the same
`COMMANDS` table that dispatches the in-world `.` console. The raw
registry retains 129 spellings; `.gmgiveammo` and `.gmsetinfiniteammo`
are searchable aliases of `.giveammo` and `.infiniteammo`, so the
workbench catalog exposes 127 actions. Workbench fields
include `id`, `channel = dot`, stable `target_policy` and structured `target`, `metadata_version`,
per-command `availability`, typed arguments, impact, verification and
compensation. Pending rows remain searchable without a typed Run action.
The 27 progression, ability, stat, ammo and pet rows now carry source-reviewed
forms from [DW-21-E](../analysis/dev-workbench/evidence/DW-21-E.md). Live cell
reads such as `.effects` and stat reports can be runnable, but their
snapshots do not prove persistence. For grants, capture the exact target
`player_id`, query the named database columns before and after the Base
result, and repeat after relog. A queued Cell line is not a commit; a DB
delta does not prove client delivery or original-session ownership. Those
grants stay disabled in the typed palette until owner fences and post-await
sends are safe. A no-argument `.infiniteammo` read is safe in isolation, but
the whole command is disabled because the current catalog has only
command-level availability and the `on`/`off` forms are not safe to expose.
The same applies to `.pet` info/list versus summon/dismiss/stance and static
`.dummy` versus caster. If `server_entity_get` or `server_ability_state` has
no entity during a transition, mark verification unknown rather than failed.
These rows are offline source-reviewed contracts; no live client pass has
been claimed. The native slash catalog is a
separate source. Its first 27 patch-012 entries
have typed, evidence-backed disabled forms in `slash_descriptors_1a`.
Patch entries 55–81 also have standalone disabled forms in
`slash_descriptors_2a`, including the non-`/gm` word
`/debugminigamecomplete`. They preserve the patch's exact 27 names,
events and argument order. All free-text arguments are marked sensitive and
redacted in audit previews. Those previews do not format a native slash line.
The item recharge word has no GM handler, and the minigame completion word
does not route to the separate ticketed SmartFox result path. Candidate
server handlers for spawn, despawn, respawn and kill do not make their native
client bindings or patch argument conversions proven. See
`docs/analysis/dev-workbench/evidence/DW-26A-E.md` for each limitation.
Selected NPC and explicit entity targets in this slice carry fresh server
target policies. The unproved `-1` kill sentinel fails closed in the typed
validator. Debug readbacks use `client_chat_log` Feedback lines; world-action
recipes name the additional server, packet and client state evidence needed
before any effect could be verified from more than a snapshot.
`/gmmobdata` accepts a fresh, same-space entity ID regardless of whether the
entity is a player, NPC or prop; its target kind is `any_entity`. Combat
readbacks require the exact command prefix including `:` so AbilityOnMob and
CombatVerbose feedback cannot satisfy the shorter command's recipe.
Patch entries 82–108 have the same fail-closed typed treatment in
`slash_descriptors_2b`; see
`docs/analysis/dev-workbench/evidence/DW-26B-E.md` and its worknote.
Their three implemented server methods (`testLOS`, `onPhysics`, `sendGMShout`)
do not establish that the corresponding patch events invoke them. The
contact/address words cannot resolve or mutate another player here.
The `testLOS` descriptor accepts any fresh entity kind, including props,
for its explicit target ID; the handler checks both supplied IDs in the
GM's exact space.
The `/gmsendgmshout` descriptor marks `Text` sensitive and has pure
redaction and audience-preview helpers. The companion does not yet use
them: DW-28–31 must redact before serializing history, audits, traces or
screenshots and show exact-space versus all-online recipients before submit.
A submitted line, server acceptance, aggregate delivery counts
and receipt by one player are distinct outcomes. The native slash forms
remain disabled pending client binding, encoding and submission proof.
Each form states its server handler status, caller or target scope, impact,
readback, compensation and the specific reason it cannot run. See the
`DW-25A-E.md` and `DW-26A-E.md` evidence files under
`docs/analysis/dev-workbench/evidence/` for per-command sources.
The native submission path and client event-to-method binding remain unproved,
so a displayed preview or submitted string cannot establish server acceptance.
`server_console_exec` remains a
raw lab tool: the acting entity must still pass the cell-side GameMaster
check. A future GM-scoped GUI catalog caller must pass a server-verified GM
result, never a browser flag. The MCP list tool checks live cell authority on
every call. No live-client validation is claimed here.
`server_minigame_state {"entity_id": <player entity id>}` reads the Livewire
board after SmartFox login and board generation. Its `state` object contains
the phase (`ready`, `running`, or `finished`), outcome when finished,
difficulty, game-start flag, timer state and time remaining, goal counts, and
wires in ascending depth order. Each wire has its name, art library, kind
(`goal`, `playfield`, `moving`, or `obstacle`), clickability, position, depth,
and cut flag. `events` is a 128-row ring of ordered SmartFox traffic and
lifecycle rows. Each row has `seq`, `t_ms`, `dir` (`in`, `out`, or `internal`),
`cmd`, whitelisted scalar `params`, the event label, elapsed milliseconds,
and an optional wire name. Incoming login, hover, door and cut commands and
outgoing startup, `over`, `destroy`, and `victory` responses are recorded.
`events_dropped` counts older rows discarded from the ring. Passwords,
tickets and full board response arrays are excluded. The final board and
events remain readable for ten minutes after teardown, unless a new session
for that entity starts. Before board generation and after retention expires,
`state` is null. This tool cannot act on the board.

`server_minigame_tap_read {"entity_id": <player entity id>, "since_seq": 0}`
reads the same bounded event ring without draining it. Increase `since_seq`
to see only newer rows. Its `tap` is null before board generation or after
retention expires; otherwise it includes the phase, retained outcome,
`events_dropped`, and the filtered events.

`lab_livewire_plan {"board": <server_minigame_state.state>}` uses the private
installed-client atlas to return a read-only ordered click plan. Each click
names a wire and up to five candidate points in 1280x960 movie stage
coordinates, ranked by clear area. The plan marks missing, unattached art
libraries and refuses a goal whose art is absent. Map stage points into the
current movie area before input, and confirm the matching SmartFox
`processover` through `server_minigame_tap_read` before each click. Planning
does not send input or claim that a rollover was observed.

`client_minigame_play {"entity_id": <player entity id>}` drives the visible
Livewire movie through native CEGUI cursor movement and mouse-button messages.
It reads the installed hit atlas and server board, clicks Open for a ready
board, calibrates on an exposed solver point outside the mouse-opaque cover,
then requires a matching `processover` for each planned wire
before clicking. It confirms `processmove` and `destroy` in the SmartFox tap.
If the board is already running, it resumes the remaining plan without
clicking Open again. A failed native cursor injection stops the flow without
the Lua cursor fallback, and `effect_ok: false` prevents a UAT action pass.
It reports victory only when the server outcome is victory and the client
window closes. The reply includes the probe log, tap rows and before/after
movie images. This N1 action requires the lab lease. For known placeholder
games, pass `game` (Hack, Activate, Analyze, Bypass or Converse) when no board
exists; the tool clicks the SWF `win_btn` with native input and leaves the
outcome unverified for the UAT row's content-effect check. A successful
placeholder click followed by the client window closing passes the action;
the row still has to prove the server-side content effect.

`lab_uat_run` drives the packet tap itself for a row with `packet`
clauses ([automated-uat.md](automated-uat.md#packet-clauses)): one tap
per row from the anchor to teardown, always stopped.

Two of them take filters the UAT runner relies on for
[poses and server waits](automated-uat.md#targets-poses-and-waits). Both
are reads.

| Tool | Arguments | Reply |
|---|---|---|
| `server_entity_query` | `space_id`, `template_id`, `class_id` (2 player, 4 NPC), `tag` (a `spawnlist.tag`, exact), `radius` with `around_entity` or `around_point`; all AND-combined | `entities` (each with `tag`, `space_id`, `position`), `returned`, `total_matched`, `capped` (at 256). Always give `space_id` with `tag`: one tag matches once in every player's copy of an instanced map |
| `server_nav_path` | `space_id`, `from:[x,y,z]`, `to:[x,y,z]` in server metres | `status`, `reason` (`no_path` for partial/failed corridors, `end_snap_far` for a distant end snap, null for `ok`), `start_snap`, `end_snap`, and `waypoints:[{x,y,z}]` only for a complete (`ok`) navmesh corridor. `partial`, failed, and `end_snap_far` paths have no replayable waypoints (`end_snap_far` means the snapped destination is over 1.5 m from the requested point). Read-only: `native_level: read` |
| `server_log_tail` | `level`, `target` (the tracing target, exact), `contains` (a case-sensitive substring of the message), `since_ms` (strictly after), `include_client` (default false; also return the client telemetry the server replays into its log), `limit` (default 100) | `entries` (`timestamp_ms`, `level`, `target`, `message`, `fields`), `count`, `total_buffered`, `newest_ms` |

The three `server_chaos_*` tools are not reads: they arm and clear fault
injection on a live session. They exist only in a server built with
`--features lab-chaos` and refuse unless it runs with `DEVELOPER_MODE` on
([lab chaos](../analysis/lab-chaos/README.md)). Every refusal, a malformed
call included, is a successful call that replies `{refused: "<reason>"}`
and writes an audit row. Unknown fields, a `net` with no knob set, a flush
knob its mode does not use, and a `seed` nothing reads are refused, not
ignored. A return to character select clears the session's chaos.

Chaos set by `entity_id` can only start once that character is in the
world, after its login's first AoI flush. To disturb that flush, set it by
`account` before the login (lab-chaos D-CH10): the chaos is armed for that
account's next world entry, one arm per account, and the server attaches it
at that login's `playCharacter`, tagged with the new player entity, before
the client can send `onClientReady`. From then on it behaves like chaos set
by entity id. The arm is spent by that one world entry; it survives a
return to character select and a disconnect before it (both are before the
next world entry), and expires on its own TTL, counted from the set, so a
slow login can outlive it. Any account may be named, as any entity may.

An arm reaches further than a set: it waits for an account that is not
online, until its TTL, and attaches at that account's next login whoever
makes it. Nothing in the tool keeps it off a real player; only deployment
does (no colo image is built with `lab-chaos`). Arm only lab accounts. An
armed `net` profile does not shape authentication, the character list or
`playCharacter` itself: shaping starts with the RESET_ENTITIES send that
answers `playCharacter`. A world entry that fails or is abandoned after the
attach (the send fails, or the session is replaced mid-entry) gives the arm
back to the account, unless the lab cleared chaos since. The account name is
at most 32 characters (the `account_name` column); a longer one, or one with
a control character, is refused and the audit row records only its length.

| Tool | Arguments | Reply |
|---|---|---|
| `server_chaos_set` | exactly one of `entity_id` (a player entity, not 0) and `account` (an account name of at most 32 characters, matched exactly as login matches it; arms the account's next world entry); `net` (`latency`, `jitter` in ms, at most 5000; `loss`, `dup` in percent with at most one decimal; `reorder` in packets, at most 1000) and/or `flush` (`mode` `delay` with `delay_ms` at most 60000, `reorder`, `pack` with `records` 1 to 34, the most one packet holds behind the longest filler, or `shift` with `shift` 0, 2 to 38 or `"sweep"`); `seed` (default 0; for `net`, flush `reorder` and `"sweep"`); `ttl_s` (default 300; 0 or over 1800 is refused, never clamped); `label` (the spec text logged as `level`, at most 120 printable characters, built from the profiles when omitted) | `{set: true, expires_in_s}` for an entity, `{armed: true, account_id, expires_in_s}` for an account, or `{refused}` with the server's reason (both or neither target, an unknown account). Replaces the session's chaos or the account's arm |
| `server_chaos_clear` | `entity_id` (the chaos set for that entity, wherever its session is now), or `account` (that account's pending arm), or neither for every session and every arm | `{cleared: n}` |
| `server_chaos_status` | none | `{sessions: [{entity_id, net?, flush?, expires_in_s}], more?, armed: [{account_id, net?, flush?, expires_in_s}], armed_more?}`, sessions by entity id and pending arms by account id (never an address), at most 10 of each; `more` and `armed_more` count the rest |

`server_log_tail` reads a ring of the last 500 server lines (or 2 MiB). Client telemetry that the server replays into its log (targets `client.native`, `launcher.client_log`, `launcher.debug_log`, `launcher.key_dump`, `launcher.session_meta`) goes to a second ring of the same size, so a running lab client cannot push server lines out; pass `include_client: true` to read it. Its
`total_buffered` counts the lines that passed the filters, while
`newest_ms` is the newest timestamp in the whole ring, taken before
filtering, so you can wait from it even when nothing matches yet; an empty
ring has no `newest_ms`. `limit` is not capped and replies are not
truncated, so pass a small one with the filters. **Never poll with
`since_ms` alone:** every endpoint call writes a `lab.tool_call` audit line
into the same ring, so a `since_ms`-only poll matches its own previous
polls. Always pass `contains` or `target`, and poll no faster than every
250 ms (each poll adds a line to the 500-line ring).

### Names next to IDs in the server tools

`server_entity_get`, `server_entity_query`, `server_witnesses` and `server_sessions` pair every ID with its name, per Rule 6 of [instrumentation-discipline.md](../architecture/instrumentation-discipline.md#rule-6--every-id-field-is-paired-with-its-name). A name that does not resolve is left out of the reply, never `null`, `""` or `"unknown"`: a `template_id` with no `template_name` is a seed hole worth reporting.

| Tool | ID → name keys |
|---|---|
| `server_entity_get`, `server_entity_query` | `entity_id` → `entity_name` (character name; for an NPC its `npc_name`, else the text of its `name_id` or its template's); `template_id` → `template_name`; `space_id` → `world`; `archetype_id` → `archetype_name`; `current_target_id` → `current_target_name` (a live target in the same space) |
| `server_witnesses` | The entity's `entity_name`, `template_id` + `template_name` and `world`. `witnessed_by` and `witnesses` are lists of `{ entity_id, entity_name, template_id, template_name }`, not bare IDs |
| `server_sessions` | `entity_id` → `entity_name`, `player_id` → `player_name`, `account_id` → `account_name`, and the zone as `world` |

The cell fills the names it holds live (a character or NPC name, the space's world, the target's name); the lab endpoint fills the seed names from the NameBook (`cimmeria-names`) on the way out. The older keys stay for existing callers: `name` and `world_name` on a snapshot, `name` and `zone` on a session row. The snapshot's `spawn_id`, `class_id`, `faction` and per-stat `stat_id` have no name table and stay bare.

`client_entity_table` and `client_inventory` are answered by the lab daemon from the client's memory and UI Lua; the server never sees those replies, so it does not name them. `client_inventory` already carries the client's item names; `client_entity_table` reports only IDs (use `client_entity_find` or `server_entity_get` for the name).

Before and after for an NPC (`server_entity_get`, trimmed, illustrative IDs):

```json
// before
{ "entity_id": 900, "space_id": 3, "world_name": "Castle_CellBlock", "name": null,
  "template_id": 7001, "current_target_id": 100 }
// after
{ "entity_id": 900, "entity_name": "Jaffa Guard", "space_id": 3, "world": "Castle_CellBlock",
  "world_name": "Castle_CellBlock", "name": null, "template_id": 7001,
  "template_name": "Jaffa_Guard_T1", "current_target_id": 100, "current_target_name": "Tealc" }
```

### Staging a row fixture (`server_stage_fixture`)

`server_stage_fixture` is the endpoint's one tool that changes server state, and it writes no row itself: it puts a fixture in the server's in-memory store, and the BaseApp writes it when that character next presses Play, before world entry reads anything. `lab_uat_run` calls it for [row fixtures](automated-uat.md#row-fixtures) at character select; you rarely call it by hand. The design is in the [lab-fixtures ledger](../analysis/lab-fixtures/README.md) (D-FX1, D-FX2).

The arguments are a row spec's `[row.fixture]` fields with `character` set to the character's name, its full name or the name's last word, compared ignoring case. An unknown field is refused.

```json
{ "character": "Fxpraxisdefa", "world": "Castle_CellBlock",
  "missions": [{ "id": 622, "step": 80623 }, { "id": 1360, "state": "not_active" }],
  "items": [{ "id": 55, "count": 0 }], "tutorials_unseen": [5882] }
```

It is lab-only by construction. The gates, in the order the tool checks them:

1. The endpoint's bearer token, like every lab tool. No chat or console command reaches the store.
2. Exactly one character matches the name.
3. It is a **lab fixture character**: the last word of its name is `Fx` followed by letters (`Uat Fxpraxisdefa`). Any other character, a GM's main included, is refused before its account is looked at.
4. Its account is a **GM** (`accesslevel` 2 or more).
5. It is **offline or mid-login**: no session plays it. A session at character select of the same account does not block, so stage while logged in at character select.
6. The fixture matches the seed: a finite position, a world in `resources.worlds`, each mission once and in the seed, an active step that belongs to its mission, a completed mission that has steps, each item design once and in the seed with a count of 0 to 10 in `main` or `mission`, tutorial ids above 0.

On success it replies `{ "staged": true, "player_id", "player_name", "replaced" }`, where `player_name` is the full name and `replaced` is true when an earlier fixture for the character was still staged (the new one replaces it).

A refusal is a JSON-RPC `invalid_params` error (-32602) whose message starts `stage refused:`, unlike the other `server_*` tools, which return an error result. A malformed call is refused the same way, naming the field (`stage refused: arguments: missions[0].state: unknown variant ...`). A database failure is an `internal_error` (-32603) whose message still starts `stage refused:` and says `lookup failed`. Each refusal logs one `lab fixture stage refused` event with a stable `reason`: WARN for `arguments`, `no_database`, `no_character`, `ambiguous`, `not_fixture_character`, `not_gm`, `online`, `position`, `world`, `mission`, `step`, `item` and `tutorial`, ERROR for `lookup_failed`. A stage logs INFO `lab fixture staged`, and every call is audited on `lab.tool_call` as usual.

What happens to a staged fixture:

- **Applied at the next Play, taken once.** Only the owning account's Play takes it: another account's `playCharacter` for the same id leaves it staged (WARN `account_mismatch`). It is applied once, so gate travel and respawn, which rerun the client-ready path, do not apply it again.
- **Expires after 10 minutes.** A run that died before Play leaves nothing behind for long (WARN `expired` when a later Play finds it).
- **Checked again at Play.** The session must still be a GM's, or the fixture is discarded (WARN `not_gm`). The apply logs INFO `lab fixture applied`, or ERROR `lab fixture not applied` with `reason` `precheck_refused` (nothing written) or `write_failed`. The character enters the world either way, so the runner verifies the state before the row runs.
- **Lost on a server restart:** the store is in memory.

On the colo this keeps rule 6: the tool reaches only `Fx...` characters on GM accounts, and only while they are offline.

## Driving the client with its own input

The input tools press nothing through Lua: Lua only reads where a widget is. What the live client showed (2026-09-29, cursor and drag findings 2026-10-10):

- Keys and typing are window messages. A posted `WM_KEYDOWN`/`WM_KEYUP` reaches the game; a bare posted `WM_CHAR` is ignored, because the game turns keys into characters itself with `GetKeyboardState` + `ToUnicodeEx`. The bridge makes Shift virtual by answering those two calls.
- Mouse buttons are window messages, applied at CEGUI's cursor position, not at the message's coordinates.
- The game feeds CEGUI's cursor only when DirectInput reports mouse motion: its input pump then calls `CEGUI::System::injectMousePosition`. A posted `WM_MOUSEMOVE` never reaches CEGUI, Lua's `MouseCursor:setPosition` moves the pointer without a `MouseMove` event, and the client's Lua has no `CEGUI.System` binding. So the supervisor moves the cursor by calling `injectMousePosition` natively on the game's main thread (`call_native`), which gives CEGUI a real `MouseMove` (hover, drag thresholds, minigame input), and mirrors the point into a virtual `GetCursorPos`. If the native call fails it falls back to `setPosition` and says so (`cursor_via: lua_set_position`, `client_ui_lua`). Addresses and evidence: [CEGUI mouse input feed](../reverse-engineering/findings/cegui-mouse-input-feed.md).
- A UI drag is driven with native CEGUI input: `injectMousePosition` onto the source, `injectMouseButtonDown(0)`, one `injectMousePosition` step per frame to the target, `injectMouseButtonUp(0)`. These are the calls the game's own input path makes, so those steps count as N1 (`native_cegui`). But CEGUI has never resolved a drop target in the live client, so every live drag so far landed through the explicit drop (`notifyDragDropItemDropped`, `native_call`), which makes the drag as a whole N3. A drag that moves nothing is no pass at any level (`effect_ok: false`).
- The DirectInput keyboard is created but never read. The mouse is read while the viewport has it captured (mouse-look), and only while the game thinks it is focused: virtual focus answers `GetForegroundWindow`, `GetFocus`, `GetActiveWindow`, and lets a background `Acquire` succeed.
- Launch skips the intro movies with Escape; on a new character Escape also skips the arrival cutscene, and dialogs are paged with Next to the green checkmark (`Dialog_DoneButton`).
- `lab_client_start` refuses while an `SGW.exe` the lab does not own is running, and while its own instance's client runs. A second lab client is allowed only as a named instance ([Parallel clients](#parallel-clients-up-to-five)). It injects `cimmeria-client-patches.dll` first when `CIMMERIA_LAB_PATCHES_DLL` is set, as the launcher does.

## Parallel clients (up to five)

Trade, duels, squads and teams, mail between players, player-to-player visibility and chat need two players, and parallel testing needs several clients that don't wait for each other. One workstation runs up to five lab clients at once, one per seeded lab account (`lab`, `lab2` to `lab5`). Each client is a **lab instance**: its own account, session file, bridge port, crash markers, logs and Firesky folder. One shared daemon hosts every instance, and each instance has its own lease, so five agents can each drive their own client. Evidence and measurements: [multi-client-lab.md](../reverse-engineering/findings/multi-client-lab.md).

**Why each client gets its own Firesky folder.** A running `SGW.exe` holds all 22 cooked-data archives (`Documents\My Games\Firesky\SGWGame\Cache.en-US\*.pak`) open for writing with read-only sharing for its whole life. A second client on the same folder can't open one, reports cooked version 0 for every category, and the server answers each of its logins with a full resync of about 59,000 entries, which pins its main thread for a minute or more. So the supervisor gives every client its own folder.

### Set it up

1. In `%LOCALAPPDATA%\cimmeria-lab\labd.env`, list the instances the daemon hosts (`lab env set CIMMERIA_LAB_INSTANCES default,p2,p3,p4,p5` writes it with a backup):

   ```text
   CIMMERIA_LAB_INSTANCES=default,p2,p3,p4,p5
   ```

   `default` is the unnamed instance on `lab-account.json`. A shorter list (`default,p2`) hosts fewer clients. Instance *i* in the list (counting from 0) bridges on `CIMMERIA_LAB_BRIDGE_PORT` + *i*, so 8770 to 8774 by default. In this mode the daemon ignores `CIMMERIA_LAB_BRIDGE`, and `CIMMERIA_LAB_TOKEN` applies to the first instance only. The daemon refuses to start on more than five instances, a name listed twice, or a bad name (1 to 16 letters, digits, `-` or `_`). Unset, the daemon hosts the one instance `CIMMERIA_LAB_INSTANCE` names (none: the default), as before.
2. Write the account files for the extra instances:

   ```powershell
   lab instances init                  # or: pwsh tools/lab/instances.ps1 init
   ```

   It copies `Binaries\sessions\lab-account.json` to `lab-account.p2.json` to `lab-account.p5.json`, with username `lab2` to `lab5` and character `Labtwo` to `Labfive`. Every other field, the password included, is copied unchanged and never printed. Existing files are kept unless you pass `--force`, and `--count 3` stops at `p3`. `lab instances status` prints each instance's account, character, whether its profile is seeded, and whether its client runs.
3. Restart the daemon so it reads `labd.env`: `lab restart` (or `pwsh tools/lab/daemon.ps1 restart`).
4. Reconnect the lab MCP server in **every** Claude session (`/mcp`). With more than one instance hosted, every tool gains an optional `instance` argument, and a session that connected before the restart still has the old tool list.

### Drive your own client

Take the lease on the instance you were given, then pass its `lease_id` to every call. The lease routes the call, so you don't need to repeat `instance`:

```text
lab_lease_acquire { owner: "...", purpose: "...", instance: "lab2" }
  -> { lease_id: "...", instance: "p2", account: "lab2", ... }
lab_ensure_in_world { lease_id: "..." }        # runs on p2
```

Each call picks its instance in this order:

1. the `instance` argument: a label (`p2`) or a lab account name (`lab2`), ignoring case. A label wins over another instance's account name. An instance whose account file can't be read can be named only by its label;
2. else the instance that issued the call's `lease_id` (this covers `lab_lease_renew` and `lab_lease_release` too);
3. else the first instance in `CIMMERIA_LAB_INSTANCES`.

A call with neither runs on the first instance. That matters for read-only tools, which need no lease: `lab_screenshot` without `instance` captures the first client, not yours. A lease is valid only on its own instance. Naming one instance and passing another instance's lease is refused, and every refusal in a multi-instance daemon ends with the instance that refused it, such as `(instance p3)`.

`lab_lease_status` without `instance` lists every instance: its label, account, lease (holder, purpose, since, expiry and recent history) and client pid. With `instance` it reports that one instance, labelled with its instance and account. It never shows a lease id.

In `labd.log`, every routed tool call runs in a `lab_call` span, each watchdog in a `lab_watchdog` span, and each lease sweeper in a `lab_instance` span, all with an `instance` field. Filter on it to follow one client.

### What each instance gets

| | Default instance | Named instance, such as `p2` |
|---|---|---|
| Session file | `sessions\current-session.json` | `sessions\instances\p2\current-session.json` (the DLL finds it through `CIMMERIA_LAB_SESSION_FILE`) |
| Bridge port | `CIMMERIA_LAB_BRIDGE_PORT` (8770) | that port + its position in `CIMMERIA_LAB_INSTANCES` |
| Credentials | `sessions\lab-account.json` | `sessions\lab-account.p2.json`, never the default file |
| Crash marker, minidumps | `sessions\` | `sessions\instances\p2\` |
| DLL logs | `cimmeria-client-*.log` | `cimmeria-client-*-p2.log` |
| Firesky folder | `%LOCALAPPDATA%\cimmeria-lab\instances\default\profile` | `%LOCALAPPDATA%\cimmeria-lab\instances\p2\profile` |
| Lease | its own | its own |

All paths are under the install's `Binaries\`, except the Firesky folder (see below).

### The per-instance profile

Every instance, the default one included, launches the game with `USERPROFILE` set to `<root>\<label>\profile`. The root is `%LOCALAPPDATA%\cimmeria-lab\instances`, or the absolute path in `CIMMERIA_LAB_PROFILE_ROOT` (`labd.env` or the environment). It must lie outside the game install: `SGW.exe` refuses a user folder inside its own install folder (`Failed to create user directory ... Force quitting`), so a profile under `Binaries\` fails at boot. Outside the install any length works, with or without spaces. Profiles seeded by an earlier build under `<install>\Binaries\sessions\instances\<label>\profile` are not used; delete them (each instance reseeds), or move one to the new root to keep its warm cache.

The client finds My Documents in one place, `SHGetFolderPathW(CSIDL_PERSONAL)`, and Windows resolves the default `%USERPROFILE%\Documents` with the calling process's own `USERPROFILE`, so the client's whole `My Games\Firesky\SGWGame` folder moves into the profile. Its one other folder lookup, Local AppData, moves there too.

The first launch seeds the profile's `SGWGame` from the real one: the top-level files (`SavedSystemOptions.xml`, `WindowStates.xml`, ...) and the `Config`, `Content` and `Cache.en-US` folders. The per-account folders (saved vars), `Logs`, `CrashDumps`, `Stats` and every other folder are left out. A warm `Cache.en-US` means the instance's first login is a routine one, not a full resync. After that the seed never runs again, so the instance keeps the cache its own logins bring up to date. The copy goes to `SGWGame.seeding` and is renamed when complete, so a seed cut short is redone on the next launch. With no real `SGWGame` folder (the game never ran on this Windows account), the profile starts empty and the server fills its cache at the first login.

A change you make to the real `Config\*.ini` doesn't reach an instance that is already seeded. To reseed one, stop its client and delete its `profile` folder.

`labd.log` records the outcome at every launch under `lab.instance`: `user_dir_ready` with `seeded` (`copied`, `already_there` or `no_source`), or a `user_dir_shared` warning with its `reason`.

- **`no_profile_root`**: neither `CIMMERIA_LAB_PROFILE_ROOT` nor `LOCALAPPDATA` is set. The client uses the shared folder.
- **`profile_root_inside_install`**: the root lies inside the install folder. Set `CIMMERIA_LAB_PROFILE_ROOT` to a folder outside it. The client uses the shared folder.
- **`profile_root_not_absolute`**: the root is relative, so it would resolve inside `Binaries\`. Use an absolute path. The client uses the shared folder.
- **`CIMMERIA_LAB_SHARED_USER_DIR=1`** (also `true` or `yes`) in `labd.env` turns this off and puts every lab client back on the real, shared folder (`reason = opted_out`). Two clients then lock each other's cache again.
- **OneDrive and redirected Documents.** The redirect works only where the `Personal` shell folder (`HKCU\Software\Microsoft\Windows\CurrentVersion\Explorer\User Shell Folders`) is `%USERPROFILE%`-relative, the Windows default. If OneDrive Known Folder Move or a policy points Documents at an absolute path, every launch logs `reason = documents_not_redirectable` and uses the shared folder, and so does a failed registry read. A seed that fails (`reason = seed_failed`) falls back the same way. On such a machine run one lab client at a time. The durable fix, a `SHGetFolderPathW` hook in the lab DLL, is on the [tooling backlog](../analysis/lab-automation/tooling-backlog.md#backlog-lab-bridge-and-supervisor-for-the-session-that-owns-them).

### Ini overrides for an instance

Lab-only changes to the client's user `SGWEngine.ini`, such as the texture streaming budget, come from an `ini-overrides.toml` file. There is none by default, so nothing is overridden. `tools/lab/ini-overrides.example.toml` lists the targets, every entry commented out. Copy it, uncomment what you need, and put it where the supervisor looks. The first match wins:

1. The path in `CIMMERIA_LAB_INI_OVERRIDES`. For the installed daemon, `lab env set CIMMERIA_LAB_INI_OVERRIDES <path>` writes it to `labd.env`, then `lab restart` picks it up.
2. `%LOCALAPPDATA%\cimmeria-lab\ini-overrides.toml`, the lab state folder. Use this one for the installed daemon: it runs from that folder and never sees a checkout.
3. `tools/lab/ini-overrides.toml` in a checkout, found walking up from the supervisor's working folder or its exe. This covers a stdio supervisor or a daemon run from a checkout.

The file is read at every launch, so an edit takes effect at the next client launch. Only a change to the variable needs `lab restart`. An entry looks like this:

```toml
[[override]]
file = "SGWEngine.ini"
section = "TextureStreaming"
key = "HysteresisLimit"
value = "..."
```

`value` can be a string, an integer, a float or a boolean. Booleans are written `TRUE` and `FALSE`, as in UE3's own ini files. Only a bare `Key=` line matches: `;Key=` comments and `+Key=` array edits are left alone, and only the first `Key=` in the section changes. A missing key is added at the end of its section, and a missing section at the end of the file.

The overrides go only into an instance's own seeded profile, its `Documents\My Games\Firesky\SGWGame\Config\SGWEngine.ini`, at each launch after the seed, so they come back after a reseed. When the instance falls back to the shared folder (`opted_out`, `documents_not_redirectable`, `no_profile_root`, `profile_root_not_absolute`, `profile_root_inside_install` or `seed_failed`, above), nothing is applied: the real, shared ini is never touched. A new profile with nothing to seed from (`seeded = no_source`) has no ini until the client writes one, so that launch logs `ini_override_skipped` and the overrides apply from its second launch.

Everything logs under `lab.instance`. `ini_override_file` (info) names the file used, and `ini_override_none` (debug) says there was none. Each override logs `ini_override_applied` with its old and new value and `changed`, which is false when the key already had the value. A bad file logs `ini_override_failed` and applies nothing: TOML that does not parse, an entry for `[IniVersion]`, a `file` that is not a plain name in `Config` (a path, `:`, or a Windows device name such as `NUL`), or a section with a bracket in it. A missing or unwritable ini logs `ini_override_failed` and is skipped. The ini is written to `<file>.tmp` and renamed over the original, after clearing its read-only attribute; a UTF-8 BOM is kept.

An override lasts only while the user ini's `[IniVersion]` matches the chain files' timestamps. A reinstall or a patch can lose it, and then the client prompts to regenerate the ini, which can block a headless lab client. The chain and the target keys are in [engine.md](../client/limits/engine.md#ini-chain-and-lab-override-targets).

### Accounts, characters, the cap and the windows

**Accounts.** A second login on the same account evicts the first client (`duplicate_login`), so every instance needs its own account. The seed has `lab` plus `lab2` to `lab5` (account ids 10 to 14, same password as the other seed accounts); keep all five in the Discord `muted_accounts` list.

**Characters.** Characters belong to an account, so each instance plays the `character` in its own account file (`instances.ps1 init` writes `Labtwo` to `Labfive`). If an account has no such character yet, create it with `lab_ensure_in_world` and `create`.

**The cap.** `CIMMERIA_LAB_MAX_CLIENTS` caps the lab clients. It defaults to the number of hosted instances (at least 2) and is clamped to 1 to 5, the five seeded accounts. The start guard still refuses when an `SGW.exe` the lab does not own is running.

**Booting several at once.** With other clients running, a new client's bridge took about 25 s to come up on 2026-10-10. The watchdog leaves a client that has never answered its bridge alone for 90 s after launch ([the watchdog](#the-watchdog-hangs-world-loads-and-the-recovery-cap)).

**Focus.** The stock player client does not throttle a background window: the below-normal priority and 5 ms sleep in `FEngineLoop::Tick` run only when `GIsEditor` is set, which the player never does (static; [multi-client-lab.md](../reverse-engineering/findings/multi-client-lab.md)). Turn on `client_input_focus` (virtual focus) on every instance all the same: it answers `GetForegroundWindow` per process so each keeps reading its own lab input. Real keyboard and mouse still go to the window in front, so don't type while a scenario runs.

**Windows.** Every client opens at the same place and size, stacked. Arranging them is up to you; no lab tool moves a window. Screenshots use `PrintWindow` per window, so an overlapped window still captures.

### Two-player UAT rows

`lab_uat_run` drives p2 itself for a `players = 2` row ([automated-uat.md, Two-player rows](automated-uat.md#two-player-rows)). In a daemon that hosts several instances, the run drives the hosted `p2` instance and holds p2's lease for the length of the run. In a single-instance daemon it makes an in-process supervisor for the second instance on the first such row, with that instance's session file, credentials, logs and bridge port, and keeps it for the life of the server, so p2's client stays up between runs. You need:

- `sessions\lab-account.p2.json` with its own account (`lab2`) and a `character`. Without it, two-player rows are BLOCKED and the reason names the file;
- in a single-instance daemon only: `CIMMERIA_LAB_UAT_P2` to use another instance name (default `p2`), and `CIMMERIA_LAB_UAT_P2_BRIDGE_PORT` to use another bridge port (default: this instance's port + 1, so 8771).

Don't also run a separate stdio `cimmeria-lab` with `CIMMERIA_LAB_INSTANCE=p2` while the daemon drives p2. Both would own p2's session file, and whichever starts second has its client start refused. Virtual focus is turned on for each client by the runner's chat macro.

### When to use `wireclient` instead

A second player that only has to exist and answer (a duel partner, a body to be visible, a trade or squad counterpart driven with `cell_method`/`base_method`) needs no window at all: use `sparbot` or `GameSession` from `crates/wireclient` ([wireclient.md](../architecture/wireclient.md)). It has no throttling and no client cache, and needs its own account too. Use a full client when that player's UI is part of what is being tested.

## The display: screensaver and D3D

**Windowed, 16:9.** The supervisor launches the client with `-windowed ResX=1280 ResY=720` (UE3's command-line overrides, which SGW.exe parses). `CIMMERIA_LAB_WINDOW` in `labd.env` sets another size (`1600x900`) or `off` (no arguments; the client's own settings decide). The stock `SystemOptions.xml` defaults `windowedMode` to false, so a profile that never saved its options opened a borderless window at the desktop resolution (5120x1440 on the lab box, 2026-10-10), and `lab_screenshot` captured it black. The lab's own client profile (`Documents\My Games\<game>\SGWGame`) also carries a `SavedSystemOptions.xml` with `windowedMode` true, so a client started outside the supervisor opens windowed too.

Lab input goes through the client's hooked DirectInput, which never resets Windows' idle timer, so an unattended run reaches the screensaver after about ten minutes. While a screensaver owns the display, Direct3D 9 reports no adapter (`D3DERR_NOTAVAILABLE` from `GetDeviceCaps`): a client launched then dies on a "GetDeviceCaps failed" message box and an R6025 box, each with a Windows error sound, and the watchdog relaunches it until its cap. The supervisor prevents this:

- While any `SGW.exe` process exists, window or not (a client hung before its window still counts), a supervisor thread holds `ES_DISPLAY_REQUIRED` (checked every 2 s, released when none runs), so the screensaver doesn't start. `labd.log` shows `lab display keep-awake held=true` within a few seconds of `launched`.
- Before every launch (including watchdog relaunches) it probes Direct3D. If the display is unavailable and a screensaver that is not password-protected is running, it dismisses it and probes again; otherwise the launch is refused with the reason (screensaver still running, password-protected screensaver, or display off/locked) instead of starting a client that can only show an error box. A passing probe logs `display_probe ok=true`.

## The watchdog: hangs, world loads and the recovery cap

The supervisor polls the bridge heartbeat (the client's Tick-drain counter) once a second. Every bridge call, the heartbeat included, is answered on the client's main thread, so while that thread is blocked each poll times out after 5 s with `dispatch timeout`. Two rules kill the client:

- five failed polls in a row (`MAX_HEARTBEAT_FAILS`, about 30 s of stall), unless another bridge call completed within the last 5 s (`heartbeat::BUSY_GRACE_MS`);
- polls that answer but show the counter stopped for 8 s (`HEARTBEAT_STALE_AFTER`).

A world load blocks the main thread too: loads of Ihpet_Crater_Light (world 1300) took 19-42 s on a busy machine, with a further hitch after `mapLoaded`, and were killed mid-load. So before either rule kills, the watchdog checks the **load grace** (`supervisor::stall_grace`). It reads the main thread's CPU time from outside the process (`supervisor::main_thread`, the process's first-created thread), because nothing can be asked of the client while it is blocked. A thread that used at least 2 % of the interval since the last poll is busy, which is what a load looks like; a deadlocked thread or one in a crash dialog uses none. Busy is sticky for the stall: once one sample inside it shows work, the stall stays in grace until the Tick counter advances or the cap, so a disk-bound stretch of a load doesn't get it killed. The first two samples after the last Tick advance don't count, because they still cover frames the thread rendered before it stalled. A busy stall waits up to 120 s, counted from the last Tick advance. A stall that never showed work dies at the rules above, at the old time, and a busy one dies at the cap. `CIMMERIA_LAB_LOAD_GRACE_SECS` changes the cap (in `labd.env` for the daemon; `0` turns the grace off; at most 3600).

What `labd.log` shows:

| Line (`WARN`) | Meaning |
|---|---|
| `load grace in effect` | a kill rule tripped but the stall has shown work; `stalled_ms`, `grace_ms`, `fails`, and `main_thread_cpu_ms` over `interval_ms` say how far in, and `busy_now` whether this last interval was busy too |
| `client main thread busy past the load grace; terminating` | `load_in_progress=true`: a load, or a busy loop, outlasted the cap; with `io_seen=true` the cap was the IO grace |
| `client hung (main thread stalled and idle); terminating` | `load_in_progress=false`; `rule` is `heartbeat unreachable` or `heartbeat stale` |
| `client process gone` | the process exited on its own |

A spinning main thread also reads as busy, and so does a deadlock that strikes mid-load: both die at the cap instead of after about 30 s.

A client starting while the drive is saturated (concurrent builds, sccache writes) can sit in page-in waits at 0 ms of main-thread CPU for minutes. So the watchdog also samples the whole process (`supervisor::process_activity`): at least 256 KiB read in a sample interval counts as progress, sticky for the stall like busy. CPU of other threads is not progress: a deadlocked main thread with live audio or render threads must die as a crash. A stall that showed progress waits up to the **IO grace** (300 s from the last Tick advance, or from the launch for a client whose window never came) instead of 120 s. `CIMMERIA_LAB_IO_GRACE_SECS` changes it (`labd.env`; at most 3600; never below the load grace). A stall with no reads and no CPU still dies at the old time. The grace and kill lines carry `io_read_kb`, `process_cpu_ms` and `io_seen`.

A client still booting gets a **boot grace** too (`stall_grace::BOOT_GRACE`, 90 s). Until its bridge has answered once, a failed poll within 90 s of the launch doesn't count toward either rule; the watchdog logs `bridge not up yet; boot grace in effect` at debug instead. With several clients booting at once a bridge took about 25 s to come up, and the old rules killed it as `heartbeat unreachable` at about 17 s (2026-10-10). A client that dies during boot is still caught at once (the process check runs first), the grace ends at the first answer, and a client that never answers is judged by the normal rules after 90 s.

After a kill the watchdog relaunches the client and logs back in, but only while someone holds the lease, and at most three crashes in ten minutes (`recovery cap reached (3 crashes / 10 min, or 6 load stalls / 1 h); not relaunching`). A kill that came after the IO grace while the process was still reading (a starved disk, `load_in_progress=true` with `io_seen=true`) counts against a separate budget of six per hour, so slow starts under build load do not use up the crash budget. To avoid them, start lab clients when the build lane is idle (see below) or keep the client install on the Dev Drive. The count lives in the supervisor's memory, so it resets ten minutes after the oldest of those crashes, or when the supervisor restarts (`pwsh tools/lab/daemon.ps1 restart`). `lab_client_start` launches a client whatever the count.

Before every launch (`lab_client_start`, `lab_client_restart`, and a watchdog relaunch) the supervisor waits up to 90 s for the build lane to go idle: no `slot.N` directory under `%LOCALAPPDATA%\cimmeria-build\lane` (or `$LANE_ROOT\lane`), ignoring slots whose `lane.ps1` holder is dead. It then launches anyway; `labd.log` shows `lane_idle` (INFO, `waited_ms`) or `lane_busy_launch` (WARN, the held slots). A client that starts while four cargo jobs and sccache saturate the drive can sit in page-in waits until the watchdog gives up, so on a shared workstation still prefer to start labs when `python tools/build-lane/lane_stats.py --recent 5` shows nothing running. The wait renews the caller's lease at every 5 s poll, so even a 30 s lease survives it. `CIMMERIA_LAB_LANE_WAIT_SECS` changes the wait (`labd.env`; `0` turns it off; at most 600). Putting the client install on the Dev Drive avoids the contention altogether.

## Fewer calls: composites and compact results

A lab-driving agent re-sends its whole context on every turn, so the cost of a session grows with the number of calls, and each result stays in that context for every later turn. Measured 2026-10-10: a four-call probe (lease, status, player state, release) by the Haiku `lab-driver` agent ended at 37.3k tokens of context, 33.9k of it there before the first result (the system prompt and the agent's 27 tool schemas). So the lab offers fewer, larger calls, and keeps results small.

**`lab_ensure_in_world {server?, shard?, character?, focus = true, create?}`** observes the client and runs the existing flows until it is in the world as `character` (default `lab-account.json`'s): `lab_client_start` when nothing runs, a wait for the window and the bridge heartbeat (up to 120 s), `lab_login` (server row `shard`, else `server`). `server` / `shard` name a row of the client's server list, which is the shard list (the colo's one row is `Test`), not the launcher's login-server label: a name that is not in a list with exactly one row selects that row (the result's `pick_server` step carries `only_row: true` and `requested`); with two or more rows a name that is missing is still an error naming them, `lab_logout` when in the world as someone else, `lab_play_character` (with `create: {alignment, archetype, gender, first?}`, a missing character is made first, `character` being its last name), `lab_finish_dialog` once for an intro dialog, then virtual focus. Already there, it returns after one observation with `already: true`. The result is `{in_world, character, world_id, pos, steps_ms}`; a failure names the step. `stop_at: "running"` stops once the window and bridge are up, on any screen; `stop_at: "character_select"` stops at character select (logging out of the world first if needed) and returns `{at, characters}`.

**`client_batch {steps, stop_on_error = true}`** runs read and probe steps in order and returns `{steps: {id: value | {error}}, ms, stopped_at?}`:

| `op` | Arguments | Value |
|---|---|---|
| `lua` | `chunk` | its return values (one: a scalar; none: `true`) |
| `mem_read` | `addr`, `len?` (default 4), `as` = `hex` / `u8` / `u16` / `u32` / `i32` / `f32` / `f64` (default `u32` for a 4-byte read, else `hex`) | the decoded value, an array when `len` holds several |
| `call_native` | `addr`, `conv?`, `args?`, `ret?` = `u32` / `i32` / `f32` / `f64` / `void` / `hex` | the return value |
| `wait` | `frames` (bridge heartbeat ticks) or `ms` (up to 30 s) | none |
| `player_state` | `fields?` | `client_player_state` without stats and effects, projected |
| `window_text` | `window`, `children?` | the window's text and visibility, and its visible children's names and texts |

A string argument that is exactly `$id`, `$id.key` or `$id+0x270` (`-4`, decimal or hex) is an earlier step's value, plus the offset: read a pointer, then `{"op": "mem_read", "addr": "$ptr+0x270", "as": "f32"}`. `${id}` inside a longer string (a Lua chunk) is replaced by the value's text. In `call_native` arguments a JSON float (`1.5`, `2.0`) is passed as its single-precision bits, `{"f32": x}` says so explicitly, and `{"f64": x}` passes a double as two words, low first. `call_native` goes through the same journaled, exception-guarded bridge call as `client_call_native` and is never replayed after a crash. A step without an `id` is named by its position.

**`client_ui_sequence {actions, stop_on_error = true}`** runs `{do: click, window, button?}`, `{do: key, key, action?}`, `{do: type, text, into?}`, `{do: drag, from, to, split?}` (ends `{container, slot}` or `{window}`), `{do: wait_window, window, gone?, timeout_ms?}` and `{do: wait, ms}` through the same paths as the single tools, and stamps the least native level used (`native_level`, `native_tier`, `native_pass`).

A composite is admitted under one lease like any guarded tool; every bridge call and posted input inside it renews the lease, and its idle waits renew it every 5 s.

**Compact results.** What an MCP client receives is compacted at the server's edge: one-line JSON; null, empty-string, empty-list and empty-object fields left out (`false` stays); floats rounded to 2 decimals; lists capped at 50 items with `<key>_total` and `truncated: true`; and the per-step native trail (`native_steps`, `trail`) left out, while `native_level`, `native_tier` / `tier` and `native_pass` / `counts_as_native_pass` stay. The cursor reads (`client_events_read`, `client_chat_log`, `client_combat_log`, `client_wait_event`) are not capped, because their cursor has already moved past what they return; their own `max` bounds them. The probe tools (`client_batch`, `client_call_native`, `client_mem_read`, `client_lua_eval`, `client_events_read`, `client_wait_event`) keep their floats exact, because a measurement rounded to 2 decimals is a different measurement. Inside a list, an empty item stays in place; a capped list with no key of its own ends with `{"truncated_total": n}`. Any tool takes `verbose: true` for the full result and `fields: ["position", "world_id"]` (or `"a.b"`) to keep only some keys; the heaviest tools list both in their schemas. A tool that declares one of these names itself keeps it: `client_wait_event`'s `fields` is its equality filter. A field that matches nothing comes back in `fields_missing`, with the result's keys in `fields_available`. At the top level, empty lists and objects stay (`windows: []` means "none open"); below it they are left out. `lab_uat_run` calls the tools in-process and grades the full results, never the compacted ones.

**Images as files.** An image block (`lab_screenshot`, `lab_screenshot_region`) is saved to `%LOCALAPPDATA%\cimmeria-lab\screenshots\<tool>-<time>.png` and the result says `image saved: <path>`; `image: true` (or `verbose: true`) returns it inline. An inline 1280x720 capture costs an agent over a thousand tokens on every later turn, and the session that briefed the agent can open the file.

**Lean schemas.** `tools/list` strips what the schema generator adds but a caller never needs (`"default": null`, `["T", "null"]` types, integer formats, `minimum: 0`, `$schema`, null-wrapping `anyOf`): about 12% of every schema, which an agent pays on every turn.

**The camera is native.** The world tools turn and zoom the camera through its own handlers (`ASGWCamera_Player` vtable thunks), found by scanning the level's actors for the player controller, so mouse-look no longer depends on DirectInput (#1243). A turn reports `native_level: native_camera` (N1). Pitch turns are clamped to ±78.75°, because the handler does not clamp the stored offset. `client_camera` takes `zoom_to` (distance 100 to 775) and returns `view_before` / `view_after` (`zoom`, `yaw_offset_deg`, `pitch_offset_deg`, `gain`). Findings: `docs/reverse-engineering/findings/cegui-mouse-input-feed.md` §10.

**Click retries.** When every point on a `client_world_click` target is covered or off screen, the tool changes the view and tries again before failing: pitch up twice, yaw each way, then zoom in. The yaw and pitch steps sum to zero, and the result lists them under `view_retries`. `rotate_camera: false` turns this off.

**Off-screen windows.** A window position saved at another resolution can leave a visible window off screen, where every click in it misses. Before a slot action, the lab moves the host window (inventory, character, vault) fully on screen and reports `moved_on_screen`. This is layout setup, not the action under test, so it stays out of the native trail.

## Client flows

To run whole unified-UAT rows (steps, checks, evidence and ledger text) rather than single flows, use `lab_uat_run`: [automated-uat.md](automated-uat.md).

The `lab_*` flow tools turn the scripts agents kept rewriting (log in, make a fresh character, play it, click through the intro dialog, log out) into single calls. Each is supervisor-side orchestration over the input tools above: every button press is a real click or key, and Lua only reads (visibility, widget text, the character list). The one Lua-driven step is picking a server row by name, because list rows are not named windows; the Select button is still clicked.

For the common case, getting in the world as the lab character, `lab_ensure_in_world` does all of this in one call ([Fewer calls](#fewer-calls-composites-and-compact-results)). `lab_login` itself now waits up to 90 s for a fresh client's window before its first step; it used to fail at `focus` after 0 ms.

Before `lab_login` types credentials, it confirms the target HWND still belongs to that client PID. It tries direct desktop activation and one bounded attempt with its input queue attached to the current foreground thread. If Windows denies physical activation, the lab logs the target and actual foreground HWNDs and PIDs and continues through the client-PID-scoped PostMessage path with virtual focus. Each edit box must still pass the CEGUI dispatch hit-test, receive a native click, and read back the typed value; a covered field or mismatched readback cannot pass. Account and password values are omitted from step logs. A shared daemon serializes the whole account-and-password transaction across instances, including a retry, because both clients contend for the one Windows desktop foreground; a second lane waits before its account focus step until the first lane finishes password entry or fails. Unit tests in `crates/lab/src/supervisor/flows/login_tests.rs` and `login_credential_concurrency_tests.rs` cover bounded recovery, modal refusal, PID ownership and concurrent lane ordering; a live recovery probe remains pending.

A typical run on a fresh character:

1. `lab_client_start`, then `lab_login` (ends at character select with the list).
2. `lab_ensure_character_slot {protect: ["Labone"]}` (keeps a slot free; the lab account's character is always protected).
3. `lab_create_character {first, last, alignment, archetype, gender}`.
4. `lab_play_character {name: <last>}` (reports whether a dialog is open).
5. `lab_finish_dialog`, then your probes (`client_ui_state`, `client_entity_table`, `lab_pixel_probe`).
6. `lab_logout`.

Every flow returns `elapsed_ms` and a `steps` list with per-step timings. A failure is an MCP error whose text names the flow, the step and the widget or condition, and whose `data` carries the steps completed so far and the client state at that moment (visible screens and any prompt text, so a bad password or a taken name reads as the client's own message).

What the flows guard against:

- **Deleting the wrong character.** Delete and Play act on the *selected* slot, so the flow checks the client's `CharSelectMod.selectedCharacterIndex` and name after the click, and confirms a delete only when the prompt text names the character.
- **Escape opening the game menu.** `lab_play_character` presses Escape only while a movie plays or from the moment character select goes away until the world HUD shows, one press per 1.5 s poll, up to the timeout. The HUD test is `SelfStatusWin` visible and nothing else: on the first live run a new character's intro dialog (and the minimap) read visible while the Bink arrival cutscene still played, and `SelfStatusWin` appeared only after an Escape. Once the HUD is up the flow stops pressing. With `skip_cutscene: false` it never presses Escape.
- **A busy client after Create.** Right after Create the client's main thread is busy, and a bridge call can time out in its queue (`dispatch timeout`; the first live run failed there although the character was made). `lab_create_character` retries such timeouts until its 30 s budget, and once one has happened it also reads the character list, so a character that is already in the list counts as created. Any other bridge error still fails the step.
- **Closing a dialog the wrong way.** `lab_finish_dialog` pages with Next until Done (the green checkmark) shows. If Done leaves `DialogWin` visible, it clicks the native close X (which sends choice -1) and verifies the window closed; if it remains visible, the tool fails. `accept: true` presses Accept on an offer with no Done. The Guard search can open the Equipping a Weapon tutorial over its one-page dialog; close `TutorialWin` first, then call `lab_finish_dialog`.

Typing covers letters, digits, space and `-_/.`; a password with other characters is refused before anything is typed. Names in character creation must be letters only.

`client_entity_table` reads the `GameEntityManager` singleton (VA `0x01EF244C` plus the ASLR slide) and walks its three `std::map`s with one memory read per tree node and one per entity. Hundreds of small reads once starved the watchdog's heartbeat and got a healthy client killed; the watchdog now forgives a missed heartbeat while other bridge calls are completing (`heartbeat::BUSY_GRACE_MS`), and a crash relaunch logs back in with `lab_login` and plays the `lab-account.json` character.

Proven on the first live run (colo, 2026-10-04): `lab_create_character` made a level-1 Soldier that showed at character select, and `lab_play_character` entered the world on it. That run found the two problems fixed since (the create step's bridge timeout and the in-world test that accepted the intro dialog); the fixes themselves have not run live yet.

Not yet proven on the live client (the prototype scripts these port were): the EULA path, the server-row selection by name, the `SelfStatusWin` world-HUD test for a returning character and for a new one after the Escapes, `client_ui_state`'s root-window and chat sections, and `isReady()` through the vtable.

## World tools

The world tools drive the 3D view the way a player does, so an automated UAT step exercises the client's own picking, targeting and movement code:

| Tool | Arguments | Result |
|---|---|---|
| `client_entity_find` | `entity_id`, `name` (substring, `exact`), client `mob_id`, server `template_id`, `alive`, `hostility`, `max_distance_m`, `rendered_only`, `include_player`, `limit` (10), `project` (true), `nearest` (true) | Nearest first by default: `id`, `name`, `level`, `hostility`, `mob_id`, `template_id` and `alive` when queried, `rendered`, `targetable`, `position` (`client` UE3 units, `server` metres, `yaw_deg`), `distance_m`, `screen`, `on_screen` |
| `client_target` | `entity_id`, `name` or server `template_id`; optional `alive`, `nearest` and zero-based `index`; `rotate_camera` (true), `force`, `allow_fallback`, `settle_ms` (1200) | Left-click; passes when `Unit.Target` becomes the entity. `result` has the target before and after, windows opened and closed; `hover_verified`; `camera` when it had to turn |
| `client_world_click` | as above plus `point`, `button` (`right`), `expect` (`target`, `window`, `any`, `nothing`) | Same shape; `expect: nothing` (also the default for point clicks) confirms native click dispatch without reading the client UI afterward, so the after fields are null (`after_observed: false`). Use a separate server or world-state clause to check a transition or a negative effect. `result.range` = `{distance_m, interact_range_m: 5, in_interact_range}` (straight line, entity clicks only); a right-click that opened nothing from beyond 5 m says so in its error; `prop_scan` (false): for a small prop (a vial, a switch) whose body heights hover nothing, scan a box of about 15 cm sideways and 0 to 40 cm up around its origin for a pixel where `Unit.MouseOver` is the entity, and click there (at most 60 reads and about 4 s, first view only, inside the 10 s hover deadline; the scan is the last `tried` entry, with `scan.candidates`, `reads` and `hit`). The pick shape of a prop with no pickable surface is never found; not live-tested |
| `client_move_to` | `point`, `entity_id`, `name` or server `template_id`; optional `alive`, `nearest` and zero-based `index`; `waypoints`; `waypoint_arrival_m` (0.5 m); `arrival_m` (1.5 for a point, 4.0 for an entity); `timeout_ms` (60000) | `arrived`, `start`, `end`, per-leg outcome and unstick attempts, learned turn rate/key sign, a path sampled every second; `already_in_range` when no leg had to move. A walk diverging by 6 m stops, and failures carry path and distance evidence. |
| `client_camera` | `yaw_counts`, `pitch_counts`, `zoom_notches` or `zoom_to`; `face_entity_id`, `face_name` or `face_point`; `max_steps` (10); then absolute `pitch_deg`, `yaw_offset_deg` and `zoom` (the same setting as `zoom_to`; give one) | Camera actor pose and readout (`view_before` / `view_after`) before and after; for a face, whether the target ended up centred; `absolute.pitch` / `absolute.yaw` as `{want, got, looks}`; `face.pitch_clamped` / `face.pitch_recovered_from` when the face started at the pitch limit; top-level `pitch_clamped` and `warning` when the call ends there; `camera_before` / `camera_after` are `null` when the camera actor's location reads all zero (use `view_after`) |
| `client_hover_probe` | `entity_id`, or `point` with an optional `expect_entity`; `jitter_px` (12); `prop_scan` (false, entity aim only) | `verdict` (`ok`, `off_screen`, or the miss: `own`, `nothing`, `{other_entity: id}`, `{ui: "<window>"}`; mouse pass-through and disabled windows are skipped, so they no longer cause a `ui` miss), `pixel`, `hover`, `mouse_over` (the raw `Unit.MouseOver` id at the centre, also on a `ui` verdict), `jitter_hits` of 8, `avatar_px`, `edge_px`, `cursor_restored`, `entity` |
| `client_interact` | `entity_id` (required; must be in the client's entity map and not the player) | Calls the client's interact firer (`FUN_00def4b0`, `__stdcall(entity_id)`, the function a right-click reaches after its pick) with the id. `fired`, `range` (`{distance_m, interact_range_m: 5, in_interact_range}`), `native_level: native_call` (N3, `counts_as_native_pass: false`). `evidence` is always `inconclusive` (the server's reaction is graded separately from the server log or packet tap). Beyond 5 m nothing is fired: `fired: false`, `evidence` `denied` / `out_of_range`. Needs a lease. Not live-tested: the wire result (an `interact` call reaching the server with the right target) is unconfirmed. The stock checks in front of the firer are not made by the tool: the map-check-dep early-out (`DAT_01eb082c`), the allowed-target filter `FUN_00e85e80` and the seen-flag gate `FUN_00e68570` (`+0x30`/`+0x31`) |

Points are server coordinates (BigWorld metres, Y up, as `.location` and `server_entity_get` print them) unless the point says `"space": "client"`; the client uses UE3 units with Z up, `client = (z, x, y) * 100`.

The `template_id` and `alive` selectors join `server_entity_query` in the player's space to the client map by entity id. They require the server lab MCP and refuse an unavailable or capped response. `unitMobId` is a different client id: in a 2026-10-13 live comparison, General Hammond reported 2410 while server template 29 was seeded; Airman reported 0 while server template 31 was seeded. An inanimate prop with no health has unknown life state: `template_id` can find it, but an `alive` filter excludes it. `nearest: false` orders by entity id, and `index` is zero-based after filtering and ordering. The server lookup is read-only; the selected click or walk remains real client input.

A UAT action can use `route = "leg-name"` with `tool = "@move_to"` or `client_move_to`. The spec validator rejects a name absent from the committed route catalog; the runner expands it to waypoints and a final point, then calls the native walker. The `prisoner-to-med-station` leg was recorded and replayed twice in the live client on 2026-10-13; it starts in the prisoner corridor after the cell door opens and ends by the Med Station desk.

For a loaded space, call `server_nav_path` with the player position and destination from `server_entity_get`, then pass its `waypoints` to `client_move_to` only when `status = "ok"`. The walker approaches intermediate corners within 0.5 m by default so it does not cut a tight turn by its 1.5 m final-point radius; `waypoint_arrival_m` can be set from 0.2 to 1.5 m. The path query reads the server mesh; it does not move the avatar or qualify a UAT native pass. Grade the subsequent walk from `client_move_to` (`native_level: real_input`) and confirm arrival from the server position. A closed door can still block a valid navmesh route; treat that as a walk failure. `client_move_to` walks a straight line with `W` and the bound turn keys. It cannot path-find, so a wall or counter on the way (the Castle_CellBlock hub is full of them) ends it as `stuck`. Go round with `waypoints`, hold a key (`{"do":"key","key":"s","hold_ms":2500}` in `client_ui_sequence`), or teleport on the server (`gotoxyz`, `server_console_exec`) and click without walking. Check `already_in_range` first: a target within 4 m needs no walk. The `ui_sequence` `key` step and `client_input_key` use the same `post_key` path, so a held key in a sequence is no workaround for a pawn that ignores `client_input_key`.

`client_move_to` releases `W` early by a learned coast distance and calls the walk arrived only where the pawn settled (the leg's `coast` object). It also traces for a ledge ahead and stops with `stop.kind: "ledge"` unless you pass `allow_drops: true`; `ledge_guard` in the result says `on`, `off` or `unavailable: <reason>`. See [lab-evidence § Movement](lab-evidence.md#8-movement).

**Native level.** Every result carries `native_level` (`read`, `real_input`, `native_camera`, `ui_lua` or `native_call`), its UAT tier (`N1`, `N3`) and `counts_as_native_pass`. The only fallback is `client_target {allow_fallback: true}`: when the click does not change the target it calls the stock `targetUnit()` and reports `ui_lua` / N3, so a runner can refuse to count it. Mouse-over bridge reads time out after 1 s, and target preparation from the first state read through projection and view retries is capped at 10 s. A read or bridge dispatch timeout is an MCP error at `read_mouse_over`, with the attempted pixel and remaining deadline; it is not treated as `Hover::Nothing`, and no click/fallback occurs, so the current target is preserved. A failure is an MCP error naming the tool, the step (`resolve_target`, `on_screen`, `hover`, `observe`, `leg_N`, ...), the entity or point, the evidence at that moment (mouse-over at each height tried, target and windows before and after, position and distance left) and the steps done so far with timings.

**Point clicks.** A point within 0.05 m of one rendered entity's actor position uses the entity hover search and requires that entity ID under the cursor immediately before input, after the final cursor move, even with `force: true`. A point matching several rendered entities fails with their candidate IDs; choose an explicit `entity_id`. An unmatched point checks mouse-over at its projected pixel and refuses an occluded click. The player's own avatar can be the occluder. `force` never bypasses point-click occlusion. A deliberately offset body point remains an unmatched point; use `entity_id` when the actor is available.

**Interaction range.** The server refuses an interact, a vendor or a trainer open from more than 5.0 m away, measured in a straight line in 3D (`MAX_INTERACT_DISTANCE`), and only logs an info line. In the Haiku UAT round of 2026-10-12 a right-click at 6.4 m hovered the trainer and opened nothing; at 4.2 m it worked. `client_world_click` now reports `result.range`, and a failed right-click from beyond 5 m names the distance. Stand 3.5 to 4.5 m away: far enough that the camera is not inside your avatar, near enough to be well inside the range. `client_entity_find`'s `distance_m` is horizontal; the range check is not.

How they work:

- **Positions** come from memory, not Lua: each entity's actor (`Entity + 0x08`) holds UE3 `AActor::Location` at `+0xDC` and the `FRotator` at `+0xE8`, which is exactly what the stock `unitPosition` and `unitOrientation` read (`FUN_00aeb960`, `BW__unknown_00e685c0`). One 0x18-byte read per actor, so the walk loop polls the player's position every 100 ms without touching Lua.
- **Names, level, hostility, mob id** come from the stock `unit*` Lua functions. Lua units are *slots*, not entity ids: `GameEntityManager + 0x130` is a `std::map<int, int>` from slot (`Unit.Target`, `Unit.MouseOver`, `Unit.Pet1` = 10, `Unit.Dialog` = 17, ...) to entity id. `client_entity_find` points private slots (7700 and up, which no stock code uses) at the nearest 48 entities with the client's own slot writer (`FUN_00c67bd0`, a journaled native call), then reads all of them in one Lua call. The slot writer raises `Event_UI_UnitMappingChanged`; the only stock handler ignores slots it does not track.
- **Projection** uses the game's own `view:worldToPixel`, which only exists inside `Events.PreRender`. The tools re-subscribe `SCTWin`'s PreRender to `LabWorld.pre`, which calls `SCTMod.onPreRender` first (combat text keeps working) and then projects the queued points. `MinimapWin` is the fallback host. If the frame counter stops moving (a UI reload), the chain is re-installed once.
- **Clicking** places the CEGUI cursor on the projected point (plus a `WM_MOUSEMOVE` when the mouse-over does not follow), looks up only `Unit.Player`, `Unit.Target` and `Unit.MouseOver` in the slot map (rather than walking the private slots pinned by entity search), and aims at the chest, then the shoulders, head and knee. An entity click tries the actor origin last for small props such as desk vials; humanoids usually hover at a body height rather than their feet. It fails as occluded when another entity answers at every height. Then it presses and releases the real button and polls the target slot and the visible windows. When no height hovers the entity (another entity under the cursor, your own avatar, or nothing while the target is within 8 m of you) it changes the view and tries again: yaw about 27 degrees each way first, then pitch up twice, then zoom in, and puts the view back if none helps (`view_retries`, `view_restored`, `tried_after_restore` in the hover step). A hover that lands on your own avatar shows as `own_avatar` in `tried`, with `saw_own_avatar: true` in the step, and the failure says to stand to the side. `rotate_camera: false` turns the retries off.
- **Walking** holds `W` and turns with the client's bound turn keys (read from `getBindingKey('TurnLeft'|'TurnRight')`, default Q / E): the pawn's heading ignores mouse-look, which only moves the camera. Big errors hold a key, small ones pulse it for a timed fraction of a tick; the turn rate (about 110 deg/s) and the key sign are learned from the pawn's yaw (`turn_rate` in the result). Ten ticks of a held key with no yaw change fail the walk as `did not turn`. No progress for 2.5 s while walking is a snag: jump, strafe right (`D`), strafe left (`A`), then fail. More than 30 m in one tick fails as a teleport. Every exit releases `W`, `A`, `D` and the turn keys (a cancelled call too: the tool re-reads the bindings and lets go of them).
- **Facing** turns until the target projects within a quarter of the half-width of the centre. While it is behind the camera, it turns by the bearing from the camera actor (see below), or a quarter turn when that is unknown. It turns yaw, and pitches only when the target projects outside the vertical margin (40 px from the top or bottom edge). It starts from the camera's own signed yaw and pitch gains (the readout's `yaw_gain` and `pitch_gain`), so an inverted axis is right from the first look, and if the pitch is pinned at the +-78.75 deg limit it first returns the camera to 10 deg (`face.pitch_clamped`): at the limit the lab's clamp makes a push into it no call at all, so the pixel never moved and nothing was learned (#1660). A failed face says "pitch clamped" in its message when that was the case.
- **Absolute camera.** `client_camera` runs relative counts, then zoom, then the face, then `pitch_deg`, then `yaw_offset_deg`. `pitch_deg` is a closed loop on the readout's `pitch_offset_deg`: up to 4 looks to within 0.5 deg, learning the real gain from each look, and it fails as "the camera stopped at ..." when it runs out of looks or hits the pitch limit. `yaw_offset_deg` (-180 to 180) is a turn from where the face left the camera, closed loop on the camera actor's world yaw through the signed `yaw_gain`: positive is the way positive `yaw_counts` turn on a camera without yaw inversion, and the same view on one with it. Use them instead of counts: the result no longer depends on the pitch or yaw the camera started at.
- **Hover probe.** `client_hover_probe` places the cursor on the aim pixel and on 8 points `jitter_px` around it and reads what is under each, without a click. Entity aims use the same body heights and actor-origin fallback as clicking, while `avatar_px` scores only the humanoid body heights. An entity aim passes when the entity is under the cursor; a point aim when nothing is, or `expect_entity`. A HUD window over the pixel outranks the mouse-over and reads as `{ui: name}`; your own avatar is `own`. It never turns the camera, so an aim off screen is `verdict: "off_screen"`: face the target with `client_camera` first. `avatar_px` is null when the avatar is off screen (with `avatar_error` when it could not be read). It reads the cursor first and puts it back on every path (`cursor_restored`). It needs a lease, like the other world tools.

### Clicking a body on the floor (measured 2026-10-10)

The first-session spec's Castle_CellBlock corpses fixed these numbers on the live client (1280x720). The spec header has the full calibration table. A spec row now carries them as a [`pose`](automated-uat.md#targets-poses-and-waits) (stand-off, absolute pitch and yaw, zoom), and `lab calibrate` finds new ones by hover; the notes below explain why the poses look the way they do.

- **The avatar eats clicks.** The camera orbits behind the avatar, so a target straight ahead or centred by a face sits behind the avatar's legs or head and under the HUD ring. The hover then answers the player's own entity id. Stand 4-4.5 m off and to the side of the target, never straight behind it. A click now dodges it by itself (yaw retries first); standing off to the side is still the reliable way for a fixed pose.
- **Pitch.** A new character starts level: `pitch_offset_deg` 0, zoom 250. `pitch_counts: 200` tilts it down by 21.97 deg (gain 20, about 9.1 counts per degree; positive is down). A face that follows re-centres the target vertically when it sits outside the margin: from +22 deg, facing Frost lands on -28.8 deg every time, and that is the pitch every passing click ran at. Pitch is relative and a face can change it, so assert `view_after.pitch_offset_deg` after the last camera move rather than assume it.
- **Yaw.** A teleport keeps whatever facing the player had, so face the target first, then turn `yaw_counts: 230` (+25.3 deg). The target then projects left of the avatar (screen x about 430). Click with `rotate_camera: false`, or the click turns the camera back onto the avatar.
- **Bodies that never hover.** Earlier Cellblock runs found that some corpses answered no entity hover at their origin, and an offset torso point sometimes interacted. The point-click guard now refuses input when a different entity or your avatar owns that projected pixel. Use `client_entity_find` to get the corpse ID and try the entity hover search first; an offset point is only usable when mouse-over is empty.
- **`camera_before` / `camera_after.pose` read zeros** on the live client; use `view_before` / `view_after`.

### Not yet verified on the live client

These tools were written and tested against a simulated client only (the lab lock was not available); the Ghidra facts above are static. Still true on 2026-10-04: no live run has happened. Start that run with the [AB-L0 smoke](#first-live-check-the-ab-l0-smoke), which installs fresh binaries and proves the supervisor, the server endpoint and the new ability hooks; then check, in this order:

1. `client_entity_find {include_player: true}`: the player's `position.client` equals `unitPosition(Unit.Player)` from `client_lua_eval`, and `yaw_deg` matches `unitOrientation(Unit.Player) * 360` (a fraction of a turn, per `FUN_00aeb9b0`). Compare `position.server` with `.location` to confirm the swizzle.
2. The private-slot pin: debug-hub NPC names and levels read correctly; no Lua error or UI glitch after `Event_UI_UnitMappingChanged` for slots 7700+. Check `call_native` returns cleanly for the thiscall slot writer.
3. Projection: `on_screen` and `screen` match where the NPC is in `lab_screenshot`; `SCTWin` combat text still shows after the chain is installed.
4. Mouse-over: does `Unit.MouseOver` follow the CEGUI cursor alone, or only after the posted `WM_MOUSEMOVE`? `client_target`'s `hover` step records which one worked.
5. `client_target` on a debug-hub NPC changes the target frame; `client_world_click` (right) opens its dialog or greet window.
6. Mouse-look: does DirectInput motion turn the camera without a mouse button held? If a button must be held, the tools need a `look_button` option (not implemented). Record the learned `counts_per_rad` and update `steer::DEFAULT_COUNTS_PER_RAD`.
7. The camera chain `[[[[g_pGLevel + 0x50] + 0x3C]] + 0x35C]`: is that actor the player controller (its yaw follows mouse-look) or the pawn? `client_camera` reports it as `camera_before` / `camera_after`.
8. `client_move_to` a few metres across the stasis room: the character walks with `W`, turns toward the point, stops inside the radius, and `W` is released. Then a point behind a wall to see the unstick sequence and the `leg_0` failure.
9. Movement keys: `A`/`D` strafe (per `SGWInput.ini`) rather than turn.

## Abilities, combat and event waits

These tools drive combat the way a player does and say how they did it. Every result carries a `native_level`: `N1` real input (a key press or a click through the lab's hooked input), `N2` a slash command, `N3` a call into the stock UI's own Lua (what a button handler runs, minus the input), `G` GM setup typed into chat, `X` a server shortcut. A step driven at N3 or below is not a native pass for a UAT row.

**`client_hotbar`** reads `ActionButtonMod.buttons` (ids 1 to 100, windows `ActionButtons_<id>Button`), `getActionInfo` for each bound action, and `getBindingKey('ActionButton<id>', 1|2)`. The hotbar lives only in the client's Lua profile; the server keeps no copy.

**`client_use_ability {ability_id | name}`** resolves the ability against the hotbar and the Ability window's training trees, then fires it:

1. On the hotbar: presses the button's bound key (the binding's virtual-key code mapped to a lab key), or clicks the button when the key is one the lab cannot post (`press: key | click` forces one). N1.
2. Not on the hotbar, `place: true`: puts it on the first visible empty button the lab can press (a bound key; with `press: click` any visible empty button), or, when every such button is taken, on the last pressable ability button (overwriting it, so a file of any length never runs out of buttons), with the calls the drop handler makes (`getUnusedAction`, `ActionProfileMod.setButtonCurrentAction`, `setActionToAbility`), reported as N3, then presses it (N1). Posted mouse moves cannot start a CEGUI drag; the native drag `client_drag_drop` uses (above) could, but the hotbar placement has not been moved onto it yet. The placement stays in the player's profile.
3. Not on the hotbar (default `fallback: window`): opens the Ability window with its bound key (N3 `AbilityMod.onToggleAbilityWin` when unbound), selects the tree tab, clicks `Ability_Button<i>` (N1), and closes the window again. An ability outside the trees (a GM `.giveability` grant) has no window button: use `place: true` or `fallback: lua`.
4. `fallback: lua`: `useAbility(id, Unit.Target)`, N3.

**Ground-targeted abilities** (`target_type_id` 3, area-of-effect reticles): the press only opens the reticle; the client sends `useAbilityOnGroundTarget` after a left click on the ground. Pass `ground` and the flow left-clicks a ground point right after the press, before it observes; the click is the `ground_confirm` step and the `ground` field of the result, which names the point used. `ground` is either an offset from the live avatar, `{distance_m, bearing_deg}` (default 8 m, 0 degrees from the camera's forward, resolved at click time from the avatar position and camera yaw), or an absolute `{x, y, z, space}` (a `client_world_click` `point`: `space` `server` metres by default, or `client` UE3 units). An offset the hover refuses (your own avatar covers it, or it is off screen) is retried at up to five more offsets (8 m at +/-30 degrees, 6 m at +/-30 degrees, then 10 m at +30 degrees, each from the first bearing) and the refusals are listed in `ground.refused`; an absolute point is never replaced. Specs use the offset form because a fixed point straight ahead of the camera, 8 m from the plaza spawn, hovered as the avatar's own body in every row (DR-07m, run cgbqlxwcorkvjx); an offset follows the avatar and turns 30 degrees off the camera axis. Each refused offset can cost up to the hover budget (about 12 s). In a UAT spec it is `args = { ability_id = 724, press = "key", ground = { distance_m = 8, bearing_deg = 30 } }`. Without it a ground ability reads `nothing_observed` (`denied: ignored`).

No slash command for abilities is known, so there is no N2 path. The result is read from the events that follow the press, for up to `observe_ms` (default 2500), from both generations of client telemetry: the `cme.event` / `net.out` names and the ability trace's `ability.*` rows ([client-telemetry.md § Ability telemetry](../architecture/client-telemetry.md#ability-telemetry-clientability)).

| Signal | Events |
|---|---|
| sent | `net.out useAbility*`, `ability.sent` |
| refused by the client | `ability.press_dropped` (its `reason` is in `result.press_dropped`) |
| cooldown or warmup timer | `onTimerUpdate` (`cme.event` or `ability.recv`), `ability.applied` `kind = cooldown` |
| cast started | `onSequence` |
| effect applied | `onEffectResults`, `ability.applied` `kind = stat`, `stat_base`, `effect_bar_add` or `effect_bar_refresh`, `ability.shown` combat text, a combat-text record |
| refused by the server | `onErrorCode` |
| feedback | speaker-less chat lines, `ability.shown` `feedback_line` |

`result.verdict` is one of `effect_applied`, `refused`, `refused_client_side`, `cast_started` (a sequence or a timer, nothing landed yet), `refused_with_feedback`, `sent_no_reply`, `nothing_observed`. One message seen by several sources (its CME name, its `ability.recv` decode, its `ability.applied` row) counts once. Timers, stat changes and CME names carry no ability id, so a timer or a stat change from another source inside the window (regeneration, a damage-over-time) counts too; effect results, combat text, combat records and dropped presses name the ability, and another ability's are skipped. The hotbar button's cooldown after the press is included. With `place: true` the first hotbar read includes the empty buttons, which a fresh character's bar is made of.

**`client_combat_log`** wraps `SCTMod.onUnitCombat`, the stock handler for `Events.UnitCombat`. The wrapper records the raw event (ability id and name, `HitType`, source and target unit names and whether each is the player, mortal, every stat change with value and result code) into a ring in `_G.CimmeriaLab`, then calls the original, so the SCT verbosity option cannot hide anything and the player sees no change. It re-subscribes `SCTWin`'s `Events.UnitCombat` to the same stock name after wrapping, in case the event system caches the resolved function; it never touches `SCTWin`'s `Events.PreRender` subscription, which the world tools own (a window holds one subscription per event). The chat wrapper records `ChatMod.onMessageReceived` into the same Lua ring; the lab tracks the chat window object and re-subscribes the stock handler after that window is recreated, without stacking subscriptions on the same window. Capture starts when a pump first installs the hook. The event keeper skips character select and stalled world loads. An `onClientReady` welcome can therefore arrive before installation and be absent from the cursor; live relog capture has not been verified. The first later non-peek chat read reports and acknowledges this gap in `capture_warning`; unrelated pumps do not clear it. The lab does not synthesize missed lines from the HUD tail. A failed subscription reports its Lua error in `capture.lua_install`. An interface reload rebuilds the Lua state (a new ring epoch), and the wrappers are installed again when the client can answer a pump.

**`client_die_and_respawn`** is for the defeat and respawn rows. Getting killed is setup: `setup_health: n` types `/gmsethealth n 0` (G). That GM command only writes the stat; it does not run the death sequence, so the flow waits for the defeat window (`PlayerDefeatWin`, opened by the server's `onBeginAidWait`), which only a real lethal hit opens. It then reads the respawners and countdown, clicks `PlayerDefeat_Release` (N1; `respawn: auto` lets the countdown release, `none` stops at the window; picking a non-default `respawner` selects its list row through the list's own call, N3), and verifies the window closed, health above zero, and the position and world before, at death and after.

**Events and cursors.** The bridge ring behind `events_read` is drain-and-clear, so two readers would steal from each other. The supervisor is its only drainer: each pull lands in a bounded store (8192 events) with a seq that never repeats in one lab process. Between tool calls a per-launch keeper ticks once a second: it drains the bridge ring into the store (so the DLL's 4096-slot ring does not overflow into `bridge_dropped` while nobody is reading) and re-runs the ring install with `max = 0`, so the chat, combat and click wrappers are back within a second of a relog or an interface reload. It skips a tick while the client is known to be busy: `login_state` is `logging_in`, `character_select` or `crashed`, the watchdog has no heartbeat yet (boot), or the heartbeat has not advanced for 3 s (a world load); a tick can hold the bridge for up to 3 s, which would contend with the watchdog heartbeat. Every other state ticks, so a client logged in by `client_ui_sequence`, already in the world when the lab started, or left `failed` by a `lab_play_character` timeout still gets its ring drained; the first tick after a busy spell re-arms the wrappers. It reads no ring record; those stay in the client until a reader pump. Set `CIMMERIA_LAB_EVENT_KEEPER=0` to turn it off. `bridge_dropped` in `client_events_read` (and in a wait's `last_pump`) is the drops inside the range that reader covered, whichever pump saw them, told to it once; `bridge_dropped_total` is the lab's running total. It counts the DLL's `cme.event`/`net.out`/`cegui.log` ring only. `chat.line`, `combat.hit` and `ui.click` come from in-client rings and are not part of it. The click ring subscribes on `BackgroundWin` (`Root` is not a child of a ScriptedWindow, so it cannot host a global subscription); the report says `installed host=BackgroundWin` once and `ok host=BackgroundWin` afterwards. A ring that cannot install reports `failed: <host>=<Lua error>; ...` in `lua_install`, one entry per host tried; `missing` means the install block did not run (the pump read no status). The ring sees every window's click, not just the host's. `bridge_dropped` in the same report is a different ring (see above).

Readers keep cursors instead of consuming:

- `client_wait_event` starts after `since_seq`, else its named cursor (default `wait`), else the newest event (a fresh cursor never matches stale history). A met wait moves the cursor to its last match, so the next wait sees only later events, including ones that arrived between the two calls. A timeout leaves the cursor, so a later wait with another predicate still sees what this one scanned past. The safe pattern is arm, act, wait: `client_wait_event {arm: true}`, press or click, then `client_wait_event {name: "*onEffectResults"}`.
- `client_combat_log` has its own cursor (`combat_log`) and returns `next_since_seq`.
- `client_events_read` keeps a cursor too (`events_read`), so it still returns each event once, now with its seq.
- A reader whose cursor fell behind the oldest kept event gets `gap: true`. Events the bridge ring dropped while full are counted as `dropped`, and `cme.event` names past the throttle (8 burst, then 4 per second) carry a `suppressed` count.

Event kinds: `cme.event` (field `event`, e.g. `Event_NetIn_onEffectResults`; `kind` `net_in`, `action`, ...), `net.out` (`method`, `entity_id`), `entity.*`, `cegui.log` (`message`), `lua.error`, `lua.print`, `hook.hit`, the native ability rows `ability.press`, `ability.press_dropped`, `ability.sent`, `ability.sent_seq`, `ability.recv`, `ability.applied`, `ability.shown` and `sequence.dropped` ([Ability telemetry in the lab ring](#ability-telemetry-in-the-lab-ring)) from the bridge; `combat.hit` and `chat.line` (`text`, `channel`, `channel_name`, `speaker`) from the Lua rings. Predicates are case-insensitive globs: `name` matches `event`, `method`, `name`, `ability_name` or `channel_name`; `text` is a substring (or a glob with `*`/`?`) of `text`, `message` or `line`; `fields` compares field by field.

### Not yet verified on the live client (combat tools)

These tools were written against the stock UI Lua and tested against a fake bridge. The first live smoke run (colo, 2026-10-04) proved:

- `client_hotbar {include_empty: true}` on a fresh level-1 Soldier lists all 100 buttons, `ActionButtons_<n>Button`, button 1 visible, every one empty (`action_id` 0, no action type).
- `client_use_ability` sends `net.out useAbility` for a Heal Focus press, and the ability trace's rows reach the lab store within 2 s: `ability.applied` `kind = cooldown` for the warmup and cooldown timers (`timer_type` 1 and 2, both matching the server's two `onTimerUpdate` sends) and `ability.applied` `kind = stat`.

That run also found two `client_use_ability` bugs, fixed since and not yet rerun live: `place: true` read the bar without its empty buttons and so found none to place on, and the verdict ignored the `ability.*` rows (`sent_no_reply` for that press).

Still to check, in this order, after the [AB-L0 smoke](#first-live-check-the-ab-l0-smoke). Steps 1, 4 and 5 can be read against the native [`client.ability.*` rows](#ability-telemetry-in-the-lab-ring) for the same press: a `combat.hit` record should have an `ability.shown` row with `kind = combat_text` beside it, and every `net.out useAbility` an `ability.sent` with the same method.

1. `client_combat_log` once in the world: `capture.status` is `installed`, then `ok` on the next call. Fire one shot: a `combat.hit` record arrives and the floating combat text still shows. No record means the event system kept the old handler; `installed_no_resubscribe` means the re-subscribe call failed.
2. `chat.line`: an ability refusal (no target, out of range) arrives with an empty `speaker`, and a player's `/say` has one. `client_use_ability` treats speaker-less lines as feedback.
3. `client_hotbar`: `getBindingKey` returns `key` as a virtual-key code (49 for `1`), and whether it carries modifier fields.
4. `client_use_ability` on a bar ability with `press: key` and then `press: click`: both send `net.out useAbility`. Check that the Heal Focus press now reads `effect_applied`, that a damaging ability's `onSequence` and `onEffectResults` arrive (as `cme.event` names and as `ability.recv` rows), that an untaught ability gives `ability.press_dropped` and `refused_client_side`, and that the button's cooldown reads back.
5. The Ability-window path: `getBindingKey('ToggleAbility', 1)` resolves (else the window opens through the N3 toggle), the tab click switches `AbilityMod.currentTab`, and the `Ability_Button<i>` click casts. Then `place: true` on the empty bar: the ability lands on button 1 and stays there after a relog.
6. `client_die_and_respawn`: `/gmsethealth 1 0` leaves the player alive (it does not kill), a lethal hit opens `PlayerDefeatWin` with the respawner list, Release respawns, and `respawn: auto` releases on the countdown.
7. After an interface reload (anything that rebuilds the UI Lua state), the next pump reports `lua_epoch_changed` and combat capture resumes.

## Ability telemetry in the lab ring

Since 2026-10-04 the telemetry DLL that every player runs follows one cast through the client natively, with no lab Lua: the press, whether the client sent it, what it sent, what came back, what the stock handlers applied and what the UI drew. The events go to SigNoz (`service.name = 'cimmeria-client'`, the target in `client_target`) for every player. In a DLL built `--features lab-bridge` each one is also pushed onto the bridge ring, so the lab reads it within one pump, without a SigNoz round trip. The ring kind is the target without `client.`. This section is how the lab reads them; the full field lists, hook addresses and decoders are in [client-telemetry.md, Ability telemetry](../architecture/client-telemetry.md#ability-telemetry-clientability).

| Target (ring kind) | What it says | Fields you match on most |
|---|---|---|
| `client.ability.press` (`ability.press`) | The press chain knows the ability, or knows the press failed | `press_id`, `source` (`hotbar` or `lua`), `slot`, `ability_id`, `target_id`, `self_cast`, `pending_expired`, `suppressed` |
| `client.ability.press_dropped` (`ability.press_dropped`) | The client threw the press away itself, before the wire | `press_id`, `ability_id`, `reason` (`bad_args`, `no_action`, `pet_missing`, `not_known`, `pet_state_flag`, `pet_ability_flag`, `not_connected`, `class_mismatch`), `drop_site` |
| `client.ability.sent` (`ability.sent`) | The router sent an allowlisted method (`useAbility`, `useAbilityOnGroundTarget`, the pet sends, `confirmationResponse`, `trainAbility`, `resetMyAbilities`, the `gmDebug*` methods) | `send_id`, `press_id`, `press_to_sent_ms`, `method`, `ability_id`, `target_id`, `client_target_id` |
| `client.ability.sent_seq` (`ability.sent_seq`) | The packets that carried the send | `send_id`, `press_id`, `mercury_seq_first`, `mercury_seq_last`, `packets` |
| `client.ability.recv` (`ability.recv`) | An ability method arrived, payload decoded | `method` (`onSequence`, `onTimerUpdate`, `onEffectResults`, `onStateFieldUpdate`, `onStatUpdate`, `onStatBaseUpdate`, feedback-channel `onPlayerCommunication`, `onKnownAbilitiesUpdate`, `onErrorCode`, `onAbilityTreeInfo`), `entity_id`, `path`, `cast_id`, `send_id`, `send_reply`, `sent_to_recv_ms`, `decode_error` |
| `client.ability.applied` (`ability.applied`) | What the stock handler did with it | `kind` (`effect_bar_add`, `effect_bar_refresh`, `effect_bar_clear`, `effect_bar_ignored`, `cooldown`, `stat`, `stat_base`, `state_flag`), `entity_id`, `effect_id` or `ability_id`, `ui`, `outcome`, `recv_to_applied_ms` |
| `client.ability.shown` (`ability.shown`) | The UI Lua handler that drew it, and whether it failed | `kind` (`combat_text`, `combat_chat_line`, `feedback_line`, `effect_bar_ui`, `sequence_played`), `handler`, `status`, `ability_id`, `text`, `cast_id`, `interrupt` |
| `client.sequence.dropped` (`sequence.dropped`) | The `SequenceManager` threw a sequence away (now also at net-in) | `path`, `stage`, `sequence_id`, `entity_id`, `cast_id` |

`client.ability.timing` (the per-stage latency histograms) is built by the uploader's governor and goes to SigNoz only; the intervals themselves ride on the `sent`, `recv` and `applied` rows above.

**Reading them.**

- `client_wait_event` is the tool to use. `kind` takes a glob (`ability.*`); `name` matches `method`, so `{kind: "ability.recv", name: "onEffectResults"}` waits for the results; `entity_id` matches `entity_id`, `source_id` or `target_id`; and `fields` compares field by field. The `kind` field that `applied` and `shown` rows carry is a field, not the store kind: write `{kind: "ability.applied", fields: {kind: "cooldown"}}`. Arm first, then press, then wait:

  ```jsonc
  // client_wait_event
  { "arm": true }
  // client_use_ability
  { "ability_id": 597, "press": "key" }
  // client_wait_event: did the press leave the client, and with which target?
  { "kind": "ability.sent", "fields": { "ability_id": 597 }, "timeout_ms": 3000 }
  // client_wait_event: the answer, joined to the send by press_id
  { "kind": "ability.recv", "name": "onEffectResults", "timeout_ms": 3000 }
  ```

- `client_events_read` takes no filter: it returns every new event once, with its store seq, through its own cursor. That cursor belongs to whoever drives the lab, which is why the UAT runner never calls it.
- A UAT `client_event` clause names the target with its prefix (`event = "client.ability.sent"`) and the runner strips it. The runner reads through `client_wait_event` with an explicit `since_seq`, so it shares no cursor with you. Clause fields: [automated-uat.md, Client event clauses](automated-uat.md#client-event-clauses-and-cast_id).
- `client_use_ability` reads both the CME names (`net.out useAbility*`, `onEffectResults`, ...) and the `ability.*` rows for its verdict ([the signal table](#abilities-combat-and-event-waits)); the [first live check](#first-live-check-the-ab-l0-smoke) compares the two.

**The throttle.** Every `client.ability.*` name gets a burst of 8, then 4 a second, and the next event of that name that gets through carries the count it dropped as `suppressed`. A press and its answer are kept or dropped together: rows with a `press_id` (`press_dropped`, `sent`, `sent_seq`) follow the decision made for their `press` row, and suppressed presses are counted only on the *next* `press` row. So a dropped `sent` leaves no row of its own, and a suppression at the very end of a window, with no press after it, cannot be seen. `recv`, `applied` and `shown` have their own buckets per method or kind, split by the local player (`self`) and everyone else (`other`), so NPC traffic cannot starve your own rows. Two more loss signals are separate from the throttle: `dropped` in a read (the bridge ring of 4096 was full) and `gap` (the supervisor's store of 8192 evicted past your cursor). Do not bound counts over a burst of more than 8 presses a second.

**The kill switch.** `CIMMERIA_CLIENT_HOOKS_DISABLE` leaves named inline hooks uninstalled: a comma-separated list of the `hook` names that `client.hooks.inline.installed` reports, where a trailing `*` matches a prefix and `all` matches every inline hook. `ability_*` leaves out the 23 ability hooks (12 for presses and sends, 11 for what the handlers applied), and `sequence_net_in` the `onSequence` net-in drop. The `recv` and `shown` rows ride on hooks that existed before (the `onEntityMethod` detour and the `lua_pcall` / `lua_call` detours), so `ability_*` does not stop them. The DLL reads the variable once, when it installs its hooks. The client inherits the supervisor's environment, so put the variable in the `env` block of the `cimmeria-lab` MCP entry, reconnect the MCP server, then `lab_client_restart`. If a client misbehaves on the wire after login, try `ability_nub_send,ability_channel_send,ability_seq_next` first: an extra frame around a Mercury send is the kind of change that once broke `processOrderedPacket` ([client-telemetry.md](../architecture/client-telemetry.md#ability-telemetry-clientability)).

### Not yet verified on the live client (ability hooks)

Every ability anchor was read statically from the QA `SGW.exe`, and the decoders are tested against synthetic wire bytes and the checked-in definitions. The first live smoke run (colo, 2026-10-04) loaded them: `ability.press`, `ability.sent`, `ability.sent_seq` and `ability.applied` rows (cooldown timers of type 1 and 2, a stat update) were observed for a Heal Focus press. `ability.recv` was broken in that run and is being fixed in #1203; `ability.shown` and `ability.press_dropped` were not exercised. Still to check, with one hotbar press each:

1. `client.hooks.inline.installed` lists the 12 press-and-send hooks (`ability_use_action`, `ability_use_ability`, `ability_slot`, `ability_lookup`, `ability_send_builder`, `ability_pet_action`, `ability_pet_send`, `ability_start_entity_message`, `ability_start_proxy_message`, `ability_channel_send`, `ability_nub_send`, `ability_seq_next`), the 11 apply hooks (`ability_effect_*`, `ability_cooldown_*`, `ability_stat_*`) and `sequence_net_in`.
2. A hotbar press of a known ability gives `ability.press` then `ability.sent` with the same `press_id`, and an `ability.sent_seq` whose range contains the server's `use_ability_recv` `mercury_seq` (28-bit wrap: the join rule is in client-telemetry.md).
3. `client_target_id` on `ability.sent` equals the server's `setTargetID` (the field is `client_target_inferred` until this holds).
4. A press of an ability the client was never taught gives `ability.press_dropped` with `reason = not_known`; a non-GM character's `/gmdebugcombat` gives `class_mismatch`.
5. `ability.recv` `onEffectResults` carries the server's `cast_id`, an `ability.applied` `cooldown` row has `outcome = applied`, and an `ability.shown` `combat_text` row arrives beside the lab's own `combat.hit` record.
6. The client stays connected and in sync through a minute of presses. If not, use the kill switch above and record which hook it was.

### First live check: the AB-L0 smoke

AB-L0 of the [ability-mechanics lab plan](../analysis/ability-mechanics/lab-uat-and-telemetry.md#part-4-lab-tools-and-the-uat-run-ab-l-ab-r) is the first thing any live run does. It needs no code unless it fails:

1. [Install from `main`](#install-or-update-the-lab) and restart the daemon (`lab restart`; with a stdio supervisor, reconnect the MCP server), then take the [lab lease](#before-you-drive-the-client-the-lab-lease). Restart first: the restart closes the lab clients and refuses while a client is leased, and the lease would not survive it anyway. Record the commit from `installed-from.txt`.
2. Point the lab at the colo: the colo row in `lab-account.json`, and `CIMMERIA_LAB_MCP_URL` / `CIMMERIA_LAB_MCP_TOKEN` at its WireGuard-only endpoint ([colo-deploy.md](../operations/colo-deploy.md)).
3. `server_sessions` answers. A 403 "Host header is not allowed" is gap G6 in the plan: the endpoint's allowed-hosts setting.
4. `lab_uat_run { plan_only: true }` matches the [spec coverage table](automated-uat.md#spec-coverage): no row BLOCKED on a missing tool that the table says is routed.
5. One hotbar press, checked against the list above. Write the SHAs and the result into the plan's ledger.

## Ability lab commands

The ability rows need a target that holds still, a way to reset cooldowns and effects between presses, and a server readout to compare with the client. These commands do that from the lab character's chat (`client_type_text`, or the UAT runner's `chat` setup lines, tier G). They are setup and readback, never the graded press. Details, refusals and limits: [commands.md](../commands.md).

| Command | Use it for | UAT capability |
|---|---|---|
| `.dummy [hostile\|friendly\|clear] [templateId]` | A target 3 m in front of you: 1,000,000 Health, no AI, no respawn; template 34 unless you name one. At most 4 each, gone after 10 minutes, on logout or on `.dummy clear` | `@dummy` (stores `${dummy_id}`) |
| `.dummy caster <abilityId> [intervalSecs]` | The same hostile dummy, casting that ability at you every interval (default 8 s) through the real NPC launch, so its warmup can be interrupted and its effects cleansed. The ability UAT uses `.dummy caster 1354` | `@dummy` |
| `.effects [target]` | Your selected target's ability state (else yours) in chat: Health, Focus, state field, warmup, cooldowns, pulses, ledger entries, held flags. Read-only | `@ability_state` reads the full form, `server_ability_state` |
| `.cooldowns [reset [id]]` | List your cooldowns, or clear them all or one; the client gets the clear timer, so the hotbar sweep stops too | `@cooldowns_reset` |
| `.cleareffects [target]` | Strip every timed and pulsing effect from your selected target (else you), reason `cleansed` | `@clear_effects` |
| `/gmgiveability <id>`, `/gmgiveallabilities`, `/gmresetabilities` | Teach one ability, the archetype's whole tree, or reset to the starters; no training points | `chat` setup line |
| `/gmsetgodmode <0\|1>` | Take no Health or Focus damage from hits and DoTs (they show "Absorbed"); yourself only, off at relog | `chat` setup line |
| `/gmsetmobabilityset <setId>` | Give your selected mob an NPC ability set until it respawns | `chat` setup line |
| `/gmdebugcombat`, `/gmdebugcombatverbose`, `/gmdebugability <id>`, `/gmdebugabilityonmob <id>`, `/gmdebugheal` | Combat and ability debug lines, delivered as feedback-channel chat lines that start `[CD #<cast id>]`. The client sends them only from a GM character ([native-combat-debug.md](../reverse-engineering/findings/native-combat-debug.md)) | `chat` setup line; read with `client_chat_log` or an `ability.recv` `onPlayerCommunication` row |

Every state change also logs one `abilities.gm` row, so SigNoz shows who changed what.

**Colo rule 6.** These commands act on you, your selection or your own dummies. On the colo, keep it that way: place your own dummies and clear only your own (`.dummy clear` cannot remove anyone else's); select only your lab character or your own dummy before `.cleareffects`; use `/gmsetmobabilityset` only on a mob you spawned; and leave other players' mobs and characters alone, even for a read. `.cooldowns` never touches another player.

## The ability UAT section

The ability-mechanics rows are [docs/guides/uat-specs/abilities.toml](uat-specs/abilities.toml), section `ability-mechanics` (AB-U1 to AB-U25 of the [unified UAT guide](unified-uat.md#ability-mechanics)). It runs on the colo with the GM lab account and a fresh Soldier per run. Each row places its ability on the bar in setup (N3), resets its cooldown, then makes the graded press with the bound hotbar key (N1); its clauses check the client's own `client.ability.*` rows, the server's `server_ability_state`, the packet tap and SigNoz.

**Before you run it:** the lab lease (pass its `lease_id`, or let the run take its own), the AB-L0 smoke, `CIMMERIA_LAB_MCP_URL` and `CIMMERIA_LAB_MCP_TOKEN` set (without them every `server` and `packet` clause is UNVERIFIED), and, for the two-player rows, `lab-account.p2.json` naming `lab2`, which must be a GM account for p2's own `/gm*` lines ([Parallel clients](#parallel-clients-up-to-five)).

**Run it in batches.** Long rows can outlast an MCP call's timeout, so take about five rows at a time on one `run_dir`:

```jsonc
// lab_uat_run: see what can run first
{ "sections": ["ability-mechanics"], "plan_only": true }
// then the first batch; pass the returned run_dir to every later batch
{ "sections": ["ability-mechanics"], "rows": ["AB-U1a", "AB-U1b", "AB-U1c", "AB-U3a", "AB-U3b"],
  "server_version": "<service.version>" }
```

**Attest SigNoz.** The runner has no SigNoz client: every SigNoz clause comes back PENDING with its filter. The filters name the cast by `${cast_key}`, which the runner fills in after each press: the cast id together with its caster (`cast_id = C AND (entity_id = E OR source_id = E OR invoker_id = E)`), because a cast id is unique per caster, not per server. Run each filter with the SigNoz MCP, then `lab_uat_attest` the rows; finish with `lab_uat_report { ledger: true }`. How the runner finds the cast (`client_recv`, `seq_join`, `press_window`): [automated-uat.md](automated-uat.md#client-event-clauses-and-cast_id).

**The server tools it uses.** `server_ability_state` (through `@ability_state`, defaulting to the lab character) for every `server` clause; `server_packet_tap_*` for the `packet` clauses (one tap per row, anchor to teardown); `server_log_tail` for the `seq_join` and `press_window` cast lookups; `server_db_query` where a row compares damage with the seed; `server_sessions` to find the character's session.

**What can run.** 25 one-player rows are ready. The five two-player rows (AB-U1d, AB-U2, AB-U4, AB-U13a/b) run once p2 is set up and are BLOCKED, with the reason, until then; AB-U10 (`.qr`, D-AU2), AB-U24 and AB-U25 are BLOCKED on open decisions. The current list is the `ability-mechanics` row of the [spec coverage table](automated-uat.md#spec-coverage). `.qr` does not exist, so a miss on a graded hostile press fails a damage or debuff row: check `qr_rolled` for the row's cast in SigNoz before filing it. A FAIL becomes a fix packet in the plan's ledger.

## UI readers and item tools

These tools serve automated UAT: read what the client shows, and act on items the way a player does. Readers use the stock UI's own Lua bindings (`getItemIDForSlot`, `getUnitStat`, `getEffectInfo`, `getLootInfo`, the CEGUI window tree); actions put the UI cursor on a widget's screen rectangle and send real button and key messages through the input path above. Container, stat and channel ids are read from the client's `Container`, `Stat` and `UIChannel` tables at run time, never hard-coded.

**Native level.** Every result carries `native_level`, `native_tier` (the UAT matrix labels the world and combat tools use) and a `native_steps` list. The levels, most native first: `real_input` (N1, key and mouse messages), `native_cegui` (N1, the client's own CEGUI input injectors called natively: the calls its input pump makes, minus the DirectInput read in front of them), `slash_command` (N2, a line typed into chat, which the client parses and sends itself), `client_ui_lua` (N3, a call into the stock UI's Lua), `native_call` (N3, a native call that stands in for a decision the UI should have made itself, such as firing a drop the client did not resolve). The overall level is the least native step; `native_pass` is true only when every step was N1, so a UAT runner can refuse to count a pass that fell back. Readers report `native_tier: "read"` and `mode: "read"`. A failure is an MCP error naming the tool, the widget or step, and the elapsed time.

| Tool | How it drives or reads | Fallback (reported) |
|---|---|---|
| `client_window_read` | Walks the window's subtree: name, type, visibility, enabled state, text, screen rectangle, list rows (Listbox and MultiColumnList, with selection). `kind` adds the module's state: loot items (`getLootInfo`), trainer abilities with id, cost and trainable (`TrainerMod`), mail headers, vendor stock (`getVendorItemInfo`), greet topics, crafting permission per craft type, vault items, pet, DHD active, or visible numbered prompts with title, message, and visible button labels and enabled state. A prompt read checks `Prompt1_PromptWin` through `Prompt5_PromptWin`; its single-button OK control is `PromptN_SingleButton` (the hidden `PromptN_Button1` is not reported). | — |
| `client_window_click` | Real click at a named widget, at the widget showing a text, or at a list row (the row's point comes from the list's `getItemAtPoint`, else from item heights), then reads the row's selection back. Before pressing, it asks `Root:getTargetChildAtPosition` which visible window receives the point. It accepts the target or a descendant; for rows, the owning list and its descendants are the hit surface. A covering sibling returns a `covered-target` failure naming that window and sends no click. Successful results include `received_by`. Auto-created children (`Vendor_Item1Quantity__auto_incbtn__`, `TutorialWin__auto_closebutton__`) are found by their CEGUI window name, as `client_ui_click` and `client_ui_sequence` find them (`ui_click` falls back to `getWindow` after the Lua global). | Row not selected after the click: `setItemSelectState` (`client_ui_lua`). Scrolling a row into view is `ensureItemIsVisible` (`client_ui_lua`). |
| `client_chat_log` | Pumps the lab's one chat capture, the `chat.line` ring (see [Abilities, combat and event waits](#abilities-combat-and-event-waits)), into the event store and reads it through its own cursor (`chat_log:<name>`), so it never takes lines from `client_wait_event`. Adds the channel name (`UIChannel`, with Feedback as the documented fallback for channel 9), speaker-flag names, and the colour and tabs the stock `ChatMod.ChannelMap`, `channelColors` and `channel2tabs` assign to built-in channels. Channel 9 is Feedback; its stock colour and Info tab are read from those Lua tables. Numeric channel filters continue to match `channel_id`. Unknown channel IDs have null display metadata. The hook follows a recreated chat window; `capture_warning` reports a possible capture gap on the first non-peek chat read after installation or re-subscription. A failed subscription gives the Lua error in `capture.lua_install`. | — |
| `client_inventory` | Every container the client has loaded, the bandolier's ammo per slot, cash. `snapshot` / `diff_against` give slot changes, per-item quantity deltas and the cash delta. | — |
| `client_player_state` | Position, facing (`unitOrientation` is a 0..1 turn fraction; `heading_deg` too), world, level, experience, every stat, effects, the active weapon's ammo, the target. Stats are read by the 34 names in the client's `Stat['.get']` table (`Stat.Intelligence`, not `Intellect`; `pairs(Stat)` lists only metamethods); when none can be read the result has `stats_note` saying what the table looked like. A stat the unit lacks is left out. | — |
| `client_item_action` | `use` / `equip` / `unequip` / `rightclick`: a right-click on the item's slot, which the stock UI turns into `contextSensitiveUseItem`; it is sent through CEGUI's own button injectors first, then as posted button messages (both N1), each followed by an inventory check. `doubleclick` on a slot is performed as the same right-click (the stock inventory has no double-click handler; `requested`/`performed` say so). The inventory or character window is opened with its bound key (`getBindingKey`) and the right tab and the All filter are clicked first; each tab or filter click is read back and, if the posted click had no effect, repeated through CEGUI's button injectors (N1) and finally through the button's stock handler (client_ui_lua, N3), so a lost click is never five silent retries. `loot_all` clicks Loot All; `loot_slot` pages the loot window and double-clicks the row. The result carries `effect_ok` and `native_pass: false` when the inventory did not change (`expect_change: false` for a negative check, which also stops after the first native click and reports `escalation: "skipped_negative_check"`, so it sends no extra use attempts; its result carries the native level and tier of that single click and `native_pass: true`, with `effect_ok` unset, so a runner grades a correct refusal as a native pass). `attempts` lists the clicks that showed no change; `double_use_risk` is true when a later step ran after a click that was sent but showed nothing, because a slow server round trip can make that first click land late and use the item twice. | Window toggle unbound: the window's toggle handler (`client_ui_lua`). Slot beyond the 40 visible: the scrollbar (`client_ui_lua`). Slot cannot be put on screen: `/useitem`, `/equip`, `/lootitem` (`slash_command`). The clicks changed nothing and `allow_fallback` is on: the stock handler `contextSensitiveUseItem` through Lua (`client_ui_lua`, N3). |
| `client_drag_drop` | Native CEGUI input (`native_cegui`): `injectMousePosition` onto the source slot, `injectMouseButtonDown(0)`, the cursor walked to the target one `injectMousePosition` per frame (a bridge round trip between steps; at least 3 steps, since the move that crosses the threshold only starts the drag), `injectMouseButtonUp(0)`. The source must be a CEGUI `DragContainer` (checked by vtable before anything is pressed). `split` holds Ctrl: the stock inventory pulls one item off the stack on a Ctrl-drag; its Shift-drag split is an unimplemented `TODO`. A press CEGUI does not take is refused. Verified by an inventory diff: `drag_started` (the source container's own dragging byte, `+0x23e`), `drop_target_resolved` (the container's `d_dropTarget` before release), `drop_notified`, `moved`, `snap_back`, and the raw `diff`. With slot ends `moved` means the source slot's item reached the target slot (`moved_check: slots`); with a named-window end any inventory change counts (`any_change`). Nothing moved: `effect_ok: false` and `native_pass: false`, and the UAT runner fails the action. On a Ctrl-drag of a stack (and on every Bandolier drag) the stock Lua hands the drag to a stand-in window (InventoryDragItemWin, VaultDragItemWin, BandolierDragWin); the tool follows it (result fields `stand_in`, `handed_off`, `mod_drag_type`) and a split lands as `native_cegui` only when CEGUI resolves the drop target itself, otherwise through the explicit drop as `native_call` (N3), like a plain drag. | No drop target at the end of a drag of the source container itself (every live drag so far): fires the target window's `DragDropItemDropped` (`notifyDragDropItemDropped`) before release, so the stock handlers send `moveItem` (`native_call`, N3). A drag `getDragInfo` reports for some other item never triggers it. `allow_fallback: false` skips it and the drag snaps back. |
| `client_vendor_buy` | Buy from the open vendor window: row `row` (1-based as shown) to `quantity` by clicking the spinner's `__auto_incbtn__` / `__auto_decbtn__` (read back after each click), then `Vendor_BuyButton`; verified by an inventory and cash diff (`bought`, `effect_ok`). `double_buy_risk: true` means a later Buy step ran after a click that was sent but showed no change within `wait_ms`, so the first click may land late and buy twice (D-LH14). | The spinner buttons cannot reach the quantity: `setCurrentValue` / `setVendorSelectedQuantity` through Lua (`client_ui_lua`, N3), only with `allow_fallback`. |

Quirks to keep in mind:

- The chat log only has lines shown after the chat hook is installed and subscribed to the current chat window. `capture_warning` identifies the possible gap before installation or re-subscription, including an `onClientReady` welcome during a world load. `client_ui_state`'s chat tail is a separate snapshot and is never copied into the event log. Centre-screen splash text does not go through the chat handler and is not in the log.
- Items in the Mission and Crafting tabs share `InventoryWin` with Main: a drag between two tabs of the same window is refused, because both ends cannot be on screen at once.
- Vault slots can be read and dragged only while the vault window is open at a banker.
- `d_dropTarget` stays null over an inventory slot in the live client (2026-10-10), so a drag only lands through the explicit drop. Why is open: the leading suspect is that no window from the slot up to the GUI sheet has `DragDropTarget` set ([findings, section 8](../reverse-engineering/findings/cegui-mouse-input-feed.md#8-follow-up-d_droptarget-stays-0-after-a-live-injected-drag-2026-10-10)). When that is fixed, drags report `drop_target_resolved: true` and N1 with no change to the tool. Until then every drag and split lands at N3: in the lab-harness close-out run (2026-10-12) bag, vault and split drags all started natively and all landed through the explicit drop, while item use and vendor buys ran at N1 ([close-out, native tiers](../analysis/lab-harness/closeout.md#native-tiers-against-the-issues-acceptance)).
- Before the press, client_drag_drop raises the source slot's top-level window above the others (`raised_window` in the result, through `moveToFront`): the bag opens exactly over the vault, and CEGUI gives the press to the topmost window. The drop target may stay underneath; the drop is the explicit `notifyDragDropItemDropped` (N3) as before.
- `client_ui_click` / `client_item_action` on a slot hidden under another window hit the window on top; raise it first with a `client_lua_eval` `Window:moveToFront()` (follow-up, same cause).

**Not yet proven on the live client.** These tools were built and unit-tested against fixtures and a Lua 5.1 mock of the bindings (every reader chunk loads and runs under Lua 5.1), without a live client; still true on 2026-10-04. The lab-harness close-out of 2026-10-12 ([closeout.md](../analysis/lab-harness/closeout.md)) has since run checks 4, 6 (a Main-bag split and merge: `handed_off` true, landed at N3), 8 (one stat) and 9 (a buy of 6) live; the others are still open. After the [AB-L0 smoke](#first-live-check-the-ab-l0-smoke), the first live session should check:

1. `client_chat_log`: a typed `/say` line appears once, with `channel: "Say"`, the chat window's colour and tab; a `/tell` error arrives as a `Feedback` line; the chat window still shows every line; a second `client_chat_log` with the same cursor returns nothing new, while `client_wait_event {kind: "chat.line"}` still sees the line.
2. `client_window_read {kind: "loot"}` and `{kind: "trainer"}` at the debug hub's crate and trainer: items and abilities match the windows.
3. `client_window_click` on a `Trainer_Choices` row: `method: "item_at_point"` and `selected: true` with no `fallback`.
4. `client_item_action {action: "use"}` on a consumable: the inventory window opens with its bound key (`getBindingKey('ToggleInventory', 1)` returns a key), the right-click consumes one (diff `delta: -1`), `native_level: "native_cegui"` or `"real_input"`, `effect_ok: true`.
5. `client_item_action {action: "equip"}` and `unequip`: the item moves between `Main` and its equipment container.
6. `client_drag_drop` between two `Main` slots: `drag_started` true and `moved` true, with `drop_target_resolved` and `drop_notified` saying which drop landed it; with `split: true`, one item moves (Ctrl reaches CEGUI's button state as 9); with `split: true` on a stack of 2 or more, `handed_off` is true and `mod_drag_type.inventory` is 1.
7. `client_item_action {action: "loot_all"}` on the loot crate: loot count drops to 0 and the items appear in the diff.
8. `client_player_state`: `position` matches `unitPosition`, `stats.Health` and the active weapon's ammo match the HUD.
9. `client_vendor_buy {row: 1, quantity: 3}` at a vendor: `spinner_clicks` 3, `quantity_via: "spinner_buttons"`, `bought: true`, `native_tier: "N1"`.

## Trust, audit, and the colo

- **Lab telemetry reaches SigNoz under a real token.** Each
  `lab_client_start` mints a dev-session token with `session_kind = lab`
  from the server the client logs into: the login URL of the server row
  (the `server` argument, else `lab-account.json`'s `server`) in the
  install's `LoginInternal.lua`, whose login port serves the mint route,
  as it does for the launcher. With one row, that row is used whatever
  the name. `CIMMERIA_LAB_SERVER_URL` overrides the server. The token and
  the server's upload endpoint go into `current-session.json`
  (`CIMMERIA_LAB_UPLOAD_ENDPOINT` overrides the endpoint). The client's
  events then land in `service.name = 'cimmeria-client'` tagged
  `cimmeria.session_kind = 'lab'`. **A failed mint stops the launch**,
  and the error says why (a server without
  `CIMMERIA_TELEMETRY_HMAC_SECRET` answers 500).
  `CIMMERIA_LAB_TELEMETRY=optional` launches without uploads instead, and
  the start result's `telemetry` block reports the reason. Until
  2026-10-03 the default was `http://127.0.0.1:8443`, a local admin API,
  so a lab client playing on the colo launched with telemetry silently
  off. The telemetry token is not the bridge token, which never
  leaves the machine. The minted token is cached next to the session file
  (`lab-telemetry-grant.json`, one per lab instance) and reused while it
  has at least 30 minutes left, so relaunches don't mint again: the server
  allows 30 mints per install id per window, and a relaunch-heavy repro
  campaign that minted every launch ran out and uploaded nothing.
- **Activation is double-gated.** The bridge code exists only in a
  telemetry DLL built `--features lab-bridge` (off by default), and even
  then starts only when `current-session.json` carries a `lab` block that
  only the supervisor writes. A DLL handed to anyone else physically lacks
  the bridge.
- **No server→client command relay exists.** The agent drives the client
  from the same box as the client. Other players' clients are unreachable
  by construction.
- **Fail-closed server endpoint.** `cimmeria-lab-mcp` starts only when
  both `CIMMERIA_LAB_MCP_BIND` and `CIMMERIA_LAB_MCP_TOKEN` are set, with
  a token of at least 32 bytes. Absent env = endpoint absent.
- **Audit is the log trail.** Every server-endpoint tool call emits one
  `info` event on `lab.tool_call` (tool, arguments, caller, outcome),
  which reaches SigNoz through the existing exporter. On the colo, that
  log line is the whole audit trail per the owner's decision — which is
  why rule 6 matters.
- **`lab record`'s limits, honestly.** The stop gate, the `recording_id`
  that `lab_record_stop` must name, guards against accidents only (a stale
  id, the wrong instance). It is not authorization: `lab_record_status`
  returns the id to anyone who can reach the daemon, which in this
  single-operator lab is fine. And `lab_record_start` and the open
  `lab_record_transform` can each write a `.toml` into the `drafts\`
  folder of any existing local `specs_dir`: both refuse a UNC or `\\?\`
  path or a folder that doesn't exist, but neither limits it to the
  checkout. Follow-ups in the
  [LR-07 worknote](../analysis/lab-record/worknotes/LR-07.md#left-over):
  a random stop token, the same `specs_dir` check on `lab_golden_record`,
  `lab_uat_run` and `lab_uat_calibrate`, and a refusal for `lab_timeline`
  on a recording instance.

## Setup

Setting the lab up for the first time on your own machine, with a local
server, Claude Code or Codex, and none of the colo: follow
[lab-contributor-setup.md](lab-contributor-setup.md), which also lists
every secret and where it lives. The lab is wired into `.mcp.json`
alongside Ghidra and x64dbg — see
[re-toolchain-setup.md](re-toolchain-setup.md) for the entries, and [reverse-engineering-with-claude.md](reverse-engineering-with-claude.md)
for where the lab sits in the RE workflow (the "ask the running game"
path). Lab-account credentials live in
`<install>/Binaries/sessions/lab-account.json`, gitignored. `lab_login`
types them with native key presses, which cover letters, digits, space and
`-_/.` only: an account name or password with any other character (`!`,
`@`, ...) fails `lab_login` and the post-crash relogin, so give the lab
account a password inside that set.

`lab_client_start` needs the i686 `sgw-start32.exe` helper beside
`cimmeria-lab.exe` (or at `CIMMERIA_LAB_START32`). The supervisor is 64-bit
and cannot inject into the 32-bit client itself; the helper starts
`SGW.exe` suspended, injects the bridge DLL at the game's bitness and
resumes it (#985). The install script below builds and places it.

### Install or update the lab

The lab runs from installed copies, not from a target dir, so a build of
`main` changes nothing until you install it. Nothing refreshes them on
their own: on 2026-10-04 the installed DLL still dated from 2026-09-29.
Use [`lab install --from <worktree>`](#the-lab-command): it runs
[`tools/lab/install.ps1`](../../tools/lab/install.ps1) from that worktree,
which builds the five pieces and installs them, then refreshes the `lab`
command's own copy:

| Built (through the build lane) | Installed to |
|---|---|
| `cimmeria-lab` (release, host) | `%LOCALAPPDATA%\cimmeria-lab\bin\cimmeria-lab.exe` |
| `cimmeria-lab-cli` (release, host; the same lane call as `cimmeria-lab`) | `%LOCALAPPDATA%\cimmeria-lab\bin\lab.exe`, the `lab` command itself. The running copy is moved aside, so `lab install` can replace the `lab.exe` that runs it |
| `cimmeria-client-telemetry --features lab-bridge` (release, i686) | `%LOCALAPPDATA%\cimmeria-lab\bin\cimmeria_client_telemetry.dll`, and `<CIMMERIA_LAB_INSTALL_DIR>\Binaries\cimmeria-client-telemetry.dll`, the one the supervisor injects unless `CIMMERIA_LAB_DLL` names another |
| `cimmeria-start32` (release, i686) | `%LOCALAPPDATA%\cimmeria-lab\bin\sgw-start32.exe` |
| `cimmeria-client-patches` (release, i686) | `%LOCALAPPDATA%\cimmeria-lab\bin\cimmeria_client_patches.dll` |

1. Take the [lab lease](#before-you-drive-the-client-the-lab-lease).
   The script refuses while any `SGW.exe` runs and prints its PID and the
   supervisor that owns it; ask that session to `lab_client_stop`.
2. Install from the worktree you want:

   ```powershell
   lab install --from C:\src\Cimmeria\.claude\worktrees\lab-fix
   ```

   `lab install` runs the script with `-InstallDir` taken from `labd.env`'s
   `CIMMERIA_LAB_INSTALL_DIR`, and with `-SkipBuild` when you pass
   `--skip-build`. To see the plan first, or to install without the `lab` command, run the script
   itself from that checkout:

   ```powershell
   pwsh tools/lab/install.ps1 -DryRun
   pwsh tools/lab/install.ps1                     # or -Worktree <path>
   ```

   The script builds through `tools/build-lane/lane.ps1`; no bash is
   involved. `-InstallDir` names the SGW install when neither
   `CIMMERIA_LAB_INSTALL_DIR` nor the main checkout's `.mcp.json` does.
   `-SkipBuild` installs what the target dir already holds. The script
   finds the outputs in the target dir the lane uses
   (`$CIMMERIA_TARGET_ROOT\<worktree>\` on a Dev Drive, else
   `<worktree>\target\`), keeps each replaced file as
   `<name>.<yyyymmdd>.old`, skips a file whose content has not changed,
   and writes the source commit to `bin\installed-from.txt`.
   When Python and the installed `SGWGame\CookedPC\UI\Flash\Livewire.upk`
   are present, it also generates a private Livewire hit atlas at
   `%LOCALAPPDATA%\cimmeria-lab\livewire_atlas.json`. The shared daemon
   refreshes it from the local package when it starts. The installer also
   refreshes the scheduled task's `labd\daemon.ps1` wrapper for this step.
   The atlas contains
   per-library 5-unit hit points and shape bounds; neither the movie nor
   the generated JSON belongs in Git. `CIMMERIA_LAB_HOME` (or the install
   script's `-LabHome`) moves the private cache with the rest of the lab.
   Set `CIMMERIA_LIVEWIRE_ATLAS` to override the cache path for a solver
   or test process. The supervisor retains the validated atlas across
   cloned requests so the solver can read it without reparsing the movie.
3. Restart the supervisor. With the
   [shared daemon](#the-shared-daemon-cimmeria-lab---http),
   `lab restart` (or `pwsh tools/lab/daemon.ps1 restart`) copies the new
   `bin\cimmeria-lab.exe` and every session uses it from its next call.
   A stdio supervisor is still the old
   process (the script renamed its exe; it did not stop it). Run
   `/mcp reconnect cimmeria-lab`. If the server is still connected and
   the reconnect keeps the old process, stop that `cimmeria-lab.exe`
   first; the reconnect then spawns the new one. The script lists the
   running supervisors' PIDs. Stop only your own session's: another
   session's supervisor is that session's lab.
4. Verify: `lab doctor` passes its binary check (the daemon runs the exe
   you installed), `lab_uat_run { plan_only: true }` lists the tools the
   new build routes, and `lab_client_start` launches with the new DLL.

To roll back, rename the `.old` copies back over the installed files and
reconnect again.

## The `lab` command

`lab` is one program, `lab.exe`, in front of the lab and the [shared daemon](#the-shared-daemon-cimmeria-lab---http): its status, its log, `labd.env`, installs, instances and clients, and UAT runs, recordings, goldens and calibration. It is Rust ([`crates/lab-cli`](../../crates/lab-cli/)) and stands alone: no PowerShell starts for any command except `start`, `stop`, `restart`, `instances`, `install`, `setup` and `local-setup`, which run a daemon or installer script (see "Where things live" below), and `lab completions powershell --install`, which runs `pwsh` once to ask for `$PROFILE.CurrentUserAllHosts`. It runs from an installed copy, never from a checkout, so a checkout on an old branch can't drive the lab (D-LC4 in the [lab CLI ledger](../analysis/lab-cli/README.md)). It replaced a PowerShell dispatcher in the [lab CLI in Rust](../analysis/lab-cli-rust/README.md) campaign (D-LX1).

### Set up the `lab` command

`lab.exe` is `%LOCALAPPDATA%\cimmeria-lab\bin\lab.exe`, next to `cimmeria-lab.exe`. There is no shim: `lab` is found through your user `PATH`. On a machine that has no `lab.exe` yet, bootstrap from a checkout on a current `main`:

```powershell
pwsh tools/lab/install.ps1      # builds and installs cimmeria-lab.exe, lab.exe and the other lab binaries
pwsh tools/lab/cli/setup.ps1    # copies the scripts lab still runs; offers to put bin on your PATH
```

`setup.ps1` does three things:

1. Copies the PowerShell the CLI still runs into `%LOCALAPPDATA%\cimmeria-lab\cli\`: the checkout's `tools/lab/cli/*.ps1` (`install`, `setup`, `local-setup` and their libraries) go to `cli\cli\`, and `daemon.ps1`, `instances.ps1` and `labd-lib.ps1` from `tools/lab/` go to `cli\`. Tests are not copied, and a script the checkout no longer has is removed. `cli\cli\VERSION`, the checkout's short commit, is written last, so a copy that failed part way has no `VERSION`.
2. Deletes `%LOCALAPPDATA%\cimmeria-lab\bin\lab.cmd` when an older setup left it: it ran a PowerShell dispatcher that no longer exists, and `lab.exe` is the command now.
3. Asks `Add ...\cimmeria-lab\bin to your user PATH? [y/N]` when the
   folder isn't on it yet. `-Yes` adds it without asking, and `-NoPath`
   leaves the `PATH` alone. The edit goes through `HKCU\Environment`
   directly, so a `REG_EXPAND_SZ` `PATH` keeps its type, and setup
   broadcasts the change. Open a new terminal to see it.

From then on `lab` does the same itself. `lab setup --from C:\src\Cimmeria` refreshes the copied scripts (`--no-path` leaves the `PATH` alone, `--yes` adds it without asking); from the installed copy there is no checkout to copy from, so `lab setup` needs `--from`. `lab install --from <worktree>` builds and installs the lab, `lab.exe` included, and refreshes the scripts from that worktree. Each replaced file is kept as `<name>.<yyyymmdd>.old`, and Windows lets `lab install` rename the running `lab.exe`, so the command can replace itself. `lab version` shows which commit your `lab.exe` was built from.

Upgrading from the PowerShell `lab` command: run `pwsh <checkout>\tools\lab\cli\install.ps1 -From <checkout>` once (or open a new terminal after `lab install`); a "The batch file cannot be found" message from the old `lab.cmd` at the end is harmless.

### Help, flags and output

- **Help.** `lab` or `lab help` prints the commands in four groups: Run and record UAT (`uat`, `watch`, `record`, `calibrate`, `golden`), Daemon (`status`, `workbench`, `start`, `stop`, `restart`, `logs`, `doctor`), Instances and clients (`instances`, `clients`), and Install and configure (`env`, `install`, `setup`, `local-setup`, `version`, `completions`), with a line for each, then examples. `lab help <command>` (or `lab <command> --help`) prints that command's page: its arguments, a longer description and examples; `lab <command> -h` prints the shorter page, without the long description. A mistyped command exits 2 and names the nearest commands (`lab stauts` suggests `status`).
- **Flags.** Flags are `--long-flags`, which is how this guide writes them. The PowerShell spellings still work: `-Rows`, `-PlanOnly` and `-Instance:p2` run the same as `--rows`, `--plan-only` and `--instance=p2`, because `lab` rewrites them before it parses anything. Commands, scripts and agent briefs written either way keep working.
- **Colour and plain output.** On a terminal, `lab` prints colour, glyphs and tables. When stdout is redirected (a pipe or a file), when `NO_COLOR` is set to a non-empty value, or when `TERM` is `dumb`, it prints plain text with no colour codes or glyphs, in the line format that scripts and agents read. `--json` output and exit codes are the same either way.
- **Completions.** `lab completions powershell | Out-String | Invoke-Expression` loads tab completion for the current session. `lab completions powershell --install` runs `pwsh` once to find `$PROFILE.CurrentUserAllHosts` (so it needs `pwsh` on the `PATH`), adds a guarded line to it once: `if (Test-Path -LiteralPath '<lab.exe>') { & '<lab.exe>' completions powershell | Out-String | Invoke-Expression }`, with lab.exe's full path, so the profile never errors when lab is not on the `PATH` or has moved (it looks for the line first, so running it again changes nothing; a line an earlier version wrote, exactly `lab completions powershell | Out-String | Invoke-Expression` or the same guarded line for another path, is replaced in place; any other line of yours is left alone) and says what it did; open a new terminal afterwards, and `lab u` then Tab completes to `lab uat`. `lab completions bash`, `zsh` and `fish` print their scripts for you to load; `--install` is for PowerShell only.

### Workbench target dossier

`GET /workbench/api/v1/dossier?instance=<name>&entity_id=<id>` reads the current `Unit.Target` slot twice and accepts the requested runtime entity id only when both reads agree. The browser session must be bound to the same instance. A target change clears the entity fields in the response, so a delayed read cannot present the previous target as current. The read does not need a lab lease and does not pin a private client unit slot.

The response has `schema_version`, `context`, `data` and `gaps`. Each field carries its source, sample time and age. Client actor/render remain separate from the server's template, health, spawn, witnesses and position. Targetability, `unitMobId` and target name are null with a `slot_metadata_unbound` gap: the client unit-slot reply has no entity id from the same observation, so a target switch and return could attach another entity's metadata. The position delta converts client UE3 units to server metres before comparison and uses the older of its client and server sample times for age. The selected id is never inferred from a name. The client table's embedded id and pointer must agree with the world snapshot; an actor pose read failure adds a client gap.

The server endpoint is shared by all lab instances. The dossier currently has no live capture that binds a client player and server session, so server template, health, spawn, witnesses, recent messages and position delta are null with a `server_session_unbound` gap, even when the selected numeric entity id exists on the server. A future live binding needs a trusted capture of client instance, process, selected id, player id and server session from the same connection, plus a unique server roster row for both session and player; a numeric id or fabricated context is insufficient. Only then may the reader join server fields. The nondestructive log read then requests the full 500-row server ring and filters structured entity-id fields; `log_tail_truncated` marks any incomplete reply. An empty message array only means no matching rows in the returned ring.

The companion page now has a dossier view. Open it with `lab workbench open --instance <name>`, select Target dossier, enter the runtime entity ID, and press Inspect. The choice survives a page reload for that browser session and instance. Refresh dossier rereads it; Clear removes the saved target. A changed or unconfirmed target hides prior values, a failed read clears them, and every field shows observed, unknown or stale with its source and sample time. Stale means the response target changed or its reported sample age exceeds five seconds; it does not certify that the target still exists at render time. The current live server join remains unavailable pending the session binding packets, so server fields stay unknown.

### Workbench spatial frame and bookmarks (DW-05)

`GET /workbench/api/v1/spatial?instance=<label>` samples the client player world, actor positions and screen projections through `client_entity_find`, and the camera through its existing memory reader. Actor positions have both UE3 units (100 per metre) and converted BigWorld metres; projected screen positions are UI pixels. The response carries the hosted instance, world ID, sample window and frame time. A world or sampled process/player change, or a projection older than two seconds, clears observed client rows and marks a gap. A coherent observation can show source, time and units, but `current` and `identity_verified` remain false with `client_identity_unbound`: the reader cannot distinguish a same-process relog into the same player until a trusted login generation is available. The client entity map may be truncated, and the response says so.

Authored `resources.generic_regions` and `resources.spawnlist` rows come from the existing capped, read-only `server_db_query` filtered by the client-reported world ID. They are labelled definitions: region corner coordinates, radius and height are BigWorld metres; region flags are unitless; spawn coordinates are BigWorld metres and `heading` is radians. Region rows retain all four corners and flags. These are not live spawns. The server runtime entity list remains null with `server_session_unbound` until a trusted client/server binding exists; a matching numeric entity ID is not enough to join the two sources. Server query failure or truncation leaves that layer unknown.

`GET /workbench/api/v1/bookmarks?instance=<label>` lists local observations. `POST /workbench/api/v1/bookmarks/save?instance=<label>` accepts `{instance,id?,bookmark:{world_id,space_id?,position_m:[x,y,z],facing_deg?,label,source,screenshot_path?,observed_at_ms}}`. Omit `id` to create a stable UUID; provide it to update. Delete accepts `{instance,id}` at `/bookmarks/delete`. The JSON file lives in the daemon's per-user `workbench/bookmarks/` data directory. A bookmark never changes seed content. Its `source` is an operator-supplied label, not proof of a client or server read. The screenshot path is a label only; this API does not open or write that path. Saves and deletes use the browser's same-origin session and CSRF check.

`POST /workbench/api/v1/bookmarks/action?instance=<label>` accepts `{instance,id,lease_id,action}` with `click` or `teleport`. It reloads the saved record and requires the current lab lease, then refuses both `click` and `teleport` with `bookmark_action_unavailable` and a `session_identity_unbound` gap before client input. A saved bookmark with `space_id` is likewise non-actionable. Enabling actions requires a trusted BoundSession and a guard at the actual mouse-down or final Enter input boundary; checking only before a multi-step click or chat action leaves a world-change race. The companion spatial view follows in DW-12C.
### Workbench mission X-ray

`GET /workbench/api/v1/missions?instance=<name>&mission_id=<positive integer>` is a read-only, cookie-gated route for the local companion. The browser session's instance must match the query. It returns the selected mission's `resources.missions` definition, ordered `resources.mission_steps`, authored `resources.mission_objectives` joined through those steps, mission-scoped `resources.content_chains` references, the visible tracker, and explicit live-server/wire/client gaps. Each observed layer has its source, capture time and age. The tracker title is matched only to the definition's exact `mission_defn` when it occurs once among visible tracker entries **and** a bounded authored lookup proves exactly one mission ID owns that title; `mission_label` is not the title. Duplicate authored titles leave tracker binding and step disagreement unknown even if only one matching title is visible. A failed `missions:` UI section makes the tracker layer unknown even if partial rows arrived before the error. Tracker step text never becomes persisted state. The pure model can show a disagreement between a trusted server active step and tracker text for a uniquely titled mission, but today's route leaves player-specific server state and live disagreement unknown because no trusted client-to-server binding is produced. DW-06A adds that read only after DW-03S-B's generation and Cell-epoch binder is available. The route does not take a lease or activate the server packet tap. See [Mission System](../gameplay/mission-system.md) for mission lifecycle and persistence.

Open `lab workbench open --instance <name>`, select **Mission X-ray**, enter an authored mission ID and press **Inspect**. The ID, but no evidence payload, survives a page reload for that browser session and instance. **Refresh mission** takes another read; **Clear** removes the saved ID. Switching IDs immediately hides the prior mission's definition and progress, and a late or failed response cannot restore it. The companion lists authored step and objective rows independently, including each step's `step_enabled` and each objective's `is_enabled`, hidden and optional flags, plus mission-scoped chain references. An objective query failure leaves that layer unknown without erasing a successful step read. Each layer shows its own source, age and gap reason. Displayed ages advance while the view remains open, using the response age plus elapsed local monotonic time. Samples over five seconds are marked stale; an old sample is not a current-state guarantee.

The persisted `sgw_mission` row, decoded packet evidence, client mission state and visible tracker occupy separate sections. Only the selected mission's bound server row can show an active step or objective IDs. A tracker title must pass the API's unique authored-title check before comparison; visible text alone never supplies a mission ID or persisted progress. A comparison is **unknown** when the bound server step or unique tracker observation is missing; if both exist, the page shows agreement or disagreement without changing either value. The current route still lacks the trusted player binding and live server, decoded packet and client mission-ID readers, so those sections show explicit unknown reasons. The view is read-only and takes no lab lease.
### Commands

`lab help` lists the commands and `lab help <command>` prints one command's page. The table gives each command's `--flag` forms; every flag also accepts its PowerShell spelling. The last column gives the exit codes: 0 is success, and 2 usually means a usage error (a mistyped flag, a missing argument).

| Command | What it does | Exit codes |
|---|---|---|
| `lab help [<command>]` | lists the commands by group, or prints one command's page | 0; 2 for an unknown command |
| `lab status` | daemon pid, uptime and version, then one row per instance: account, client pid, bridge port, lease (owner, purpose, time left; never an id) and whether its profile is seeded. On a terminal it prints a coloured table (`●` or `○` for the daemon, a `PROFILE` column reading `seeded` or `not seeded`); redirected, it prints the plain text the PowerShell command printed. It takes no flags | 0; 1 when the daemon is down (it still lists the `labd.env` instances with the seed column) |
| `lab workbench open [--instance p2]` | opens the local companion window for the selected instance (default if omitted). The CLI uses its daemon bearer token to obtain a one-use browser URL; it never prints that URL. The browser receives a scoped HttpOnly cookie and uses only `/workbench/api/v1/*`, never `/mcp`. The versioned session response supplies client and lease status, an explicit gap list, and a CSRF token for leased mutations; the dossier and mission views read without a lease; Lua probe runs and object reads require a current lab lease; palette and trace remain placeholders | 0 opened; 1 daemon, token, instance or browser error; 2 usage |
| `lab version` | the CLI's version line (`lab <version> (<sha>)`, `dev` for a build `lab install` did not stamp) and the daemon's version (`daemon <version>`, or `daemon: not running` when it does not answer) | 0 |
| `lab start`, `lab stop [--force]`, `lab restart [--force]` | the `CimmeriaLabDaemon` task, through `daemon.ps1`; `stop` and `restart` also close the lab clients (see [A new build](#run-it)) | `daemon.ps1`'s: 3 when a leased client refused the stop |
| `lab logs [--lines 50] [--instance p2] [--level warn] [--follow]` | the last lines of `labd.log`, filtered by instance and minimum level; a continuation line (a panic body, a backtrace) goes with its entry; bearer and 64-hex tokens print as `<redacted>`. `--follow` first prints the last `--lines` filtered lines (as without it; an unfinished last line waits for its newline), then polls the file every 500 ms for new lines and stops on Ctrl+C; the `-Lines`, `-Instance`, `-Level` and `-Follow` spellings still work. On a terminal the timestamp is dim and the level word coloured | 0 (also after Ctrl+C under `--follow`); 1 when there is no log |
| `lab env [get KEY \| set KEY VALUE \| unset KEY]` | reads or edits `labd.env`; see below | 0; 1 for `get` of an unset key or a missing `labd.env`; 2 for a bad verb, key or value |
| `lab install --from <worktree> [--skip-build]` | builds and installs the lab from that worktree, then refreshes the CLI copy with the worktree's own installer | 0; non-zero when the build, the install or the copy fails |
| `lab setup [--from <checkout>] [--no-path] [--yes]` | see [Set up the `lab` command](#set-up-the-lab-command) | 0; non-zero when the copy fails |
| `lab local-setup [--install-dir <folder>] [--patch-login-internal] [--worktree <checkout>]` | one-shot, idempotent setup for a lab against a local server (i686 target, tokens, `lab-account.json`, the `Local` login row); see [lab-contributor-setup.md](lab-contributor-setup.md). Never prints a secret | its script's: 0; non-zero when a step fails |
| `lab completions <powershell\|bash\|zsh\|fish> [--install]` | prints a shell completion script; `--install` adds the PowerShell line to your profile once; see [Help, flags and output](#help-flags-and-output) | 0; 1 when the script or the profile cannot be written; 2 for `--install` with another shell |
| `lab instances [status \| init [--install-dir <dir>] [--count <n>] [--force]]` | `instances.ps1` from the installed copy (see [Parallel clients](#parallel-clients-up-to-five)) | its own |
| `lab clients stop [<instance> \| all] [--force]` | closes lab clients; see below | 0 stopped or nothing to stop; 1 daemon down; 2 usage; 3 a leased client was refused; 4 a client could not be stopped, or was relaunched since the first status read |
| `lab doctor` | one `PASS`, `WARN` or `FAIL` line per check; on a terminal a ✓ / ! / ✗ list with a dim hint under each warning and failure, and a count line; see below | 0; 1 when any check fails |
| `lab uat <section> [--rows ...] [--leases 1-5] [--runs-per-lease 1-20] [--instance p2] [--specs-dir <dir>] [--server-version <sha>] [--fixtures auto\|always\|never] [--diff-golden] [--heal] [--plan-only] [--json] [--quiet]` | runs a UAT spec through `lab_uat_run` with no agent; see below | 0 every run passed; 1 a run failed; 2 usage (including `--heal` without `--leases 1`), or `--diff-golden` or `--chaos` with no golden or one that cannot be read; 3 the pre-flight or plan failed (nothing driven); 4 a lane stopped on its brake; 5 every run passed but `--diff-golden` did not match on one (under `--chaos`, only a run it could not compare); 8 `--heal` wrote a proposal, which wins over 5 and every other code; 130 a second Ctrl+C stopped the batch (its summary is still written) |
| `--chaos <profile[:level][:knobs]>` on `lab uat` | runs every row under the specs (`lab_uat_run` `chaos`): `cpu` loads the lab machine for the whole run; `net` and `flush` are set on the row's player session before its setup and cleared after its teardown, on failed rows too (they need a server built with `lab-chaos` and `DEVELOPER_MODE`). `burst` is refused until lab-chaos CH-13 lands. The header is the runner's own (`chaos=<spec> seed=<n>`, the seed being the run id's hash unless the spec gives one); quote a multi-knob spec, as its commas would split it elsewhere. A comma-separated list of profiles (`--chaos cpu,flush:pack`) is refused with exit 2: repeat `--chaos` for each profile. `--chaos` implies `--fingerprint` and `--diff-golden` (lab-chaos D-CH7): every passing run is compared with the section's golden, and the result is `chaos_divergence` in place of `golden` (in the summary and `--json`, the same `{match, diverged, first}` shape and grouping, present whenever a run was compared; the header is the `chaos` key, and `summary.md` names each divergence's runs with their seeds). `--plan-only` needs no golden; with no local spec folder the daemon's is used, and a missing golden there is a diff error (exit 5). A row that passed its own expects stays a pass, and a divergence alone exits 0, not 5. A chaos run is never recorded as a golden (`lab_golden_record` answers `cannot_record`, "chaos runs never become golden") | 2 when the local spec folder has no golden for the section (record one first with `lab golden record`); 3 when the plan call refuses a spec (an unknown profile or knob, `burst`, a value the server would refuse); 5 only when a diff could not be made |
| `lab watch [--batch <folder>] [--once] [--json] [--interval-seconds 2]` | a live, read-only view of a running `lab uat` batch; see below | 0; 1 daemon down and no batch; 2 usage; 3 read failed |
| `lab calibrate <section> <row> [--pose <id>] [--instance p2] [--prepare <rows>] [--budget-minutes 1-30] [--specs-dir <dir>] [--apply] [--json] [--quiet]` | recalibrates a row's poses by hover through `lab_uat_calibrate` and proposes a spec diff; see below | 0 every pose has a proposal or is unchanged; 1 a pose found none; 2 usage, or `--apply` refused or failed; 3 the pre-flight, a prepare row or the calibrate call failed |
| `lab golden record <section> [--rows ...] [--runs 5-20] [--leases 1-5] --server-version <sha> [--specs-dir <dir>] [--rebless] [--json]`, `lab golden show <section> [--specs-dir <dir>] [--json]` | records a section's golden fingerprint from fresh `lab uat` runs, or prints a committed one; see below | 0 recorded (or shown); 1 a run or row did not pass; 2 usage, a golden exists without `--rebless`, or `show` found no golden; 3 the `lab uat` pre-flight or plan failed (nothing driven); 6 the runs disagree; 7 the runs cannot be recorded as given, the daemon failed after the runs, or `show` cannot read the golden; 130 Ctrl+C stopped the runs (nothing recorded) |
| `lab record start <section> [--instance p2] [--character <name>] [--max-minutes 1-30] [--specs-dir <dir>] [--json]` | starts recording a person playing the instance by hand (`lab_record_start`); saves the recording id to `%LOCALAPPDATA%\cimmeria-lab\record-<instance>.json`; see below | 0; 1 the tool failed; 2 usage, or refused with nothing changed; 3 no daemon; 4 the instance is busy (the lab is leased, or a recording runs there) |
| `lab record status [--instance p2] [--json]` | the instance's recording: id, section, age, ticks, anchors (`lab_record_status`) | 0; 1; 2; 3 |
| `lab record stop [--instance p2] [--character-expr 'Px${run_id}'] [--profile <name>] [--no-draft] [--recording-id <id>] [--json]` | stops the saved recording and writes `<specs>\drafts\<section>-<yyyyMMdd-HHmm>.toml` (`lab_record_stop`); deletes the state file on success and keeps it on a failure, so stop can be retried | 0; 1 failed, the recording stays; 2 usage, no recording, or refused; 3 no daemon (the recording stays); 4 still finishing |
| `lab record transform <recording id or folder> [--section <id>] [--character-expr ...] [--profile ...] [--specs-dir <dir>] [--json]` | drafts a stopped recording already on disk again (`lab_record_transform`), as `<name>-2.toml`, `-3`, ... when the draft exists; needs the daemon, no lease, no client | 0; 1 failed (also: the log has no stop line yet); 2 usage or refused; 3 the daemon is not running |

An unknown command exits 2 and suggests the nearest names. Examples:

```powershell
lab status
lab logs --instance p2 --level warn --lines 20
lab logs --follow
lab env get CIMMERIA_LAB_INSTANCES
lab env set CIMMERIA_LAB_INSTANCES default,p2,p3
lab install --from C:\src\Cimmeria\.claude\worktrees\lab-fix
lab instances status
lab clients stop p2
lab doctor
lab help uat
lab completions powershell --install
```

**`lab uat`.** It runs spec rows (`docs/guides/uat-specs/`) on the lab with no agent: one `lab_uat_run` call per run, over the daemon's MCP endpoint.

- **Lanes.** `--leases N` starts N lanes at once, one per hosted instance in the daemon's order (`default`, `p2`, ...), skipping instances another session holds. Each lane runs the rows `--runs-per-lease` times, back to back.
- **Leases.** Every run takes and releases its own lease.
- **Pacing.** Lanes start `--stagger-seconds` apart (default 20). Run ids are time based, and two clients booting at once is where logins go wrong.
- **Pre-flight.** Before anything is driven: the daemon answers, the instances are free, no `SGW.exe` runs outside the lab, and a plan-only pass of the rows is ready.
- **Pre-flight before the daemon.** Argument errors exit 2 whatever state the daemon is in. A requested row the section doesn't have is a usage error too: row ids are exact and case sensitive.
- **`--plan-only`.** Does the whole pre-flight and the plan call, drives nothing and needs no free `SGW.exe` check, then prints `plan: <n> row(s) ready on <instances>: <rows>` (the runner's `chaos=<spec> seed=<n>` header on the line before, when `--chaos` was given) and exits 0. Under `--json` it prints `{"ok":true,"plan_only":true,"rows":[...],"lanes":[...]}` (plus `"chaos"`), under `--quiet` nothing. A real run does the same checks natively, then drives (see Native run below).
- **Brake.** A lane stops after `--max-consecutive-failures` failed runs in a row (default 3, 0 never). A lane that ran every run is not counted as stopped early. The other lanes carry on.
- **Timeouts.** Each run times out after `--run-timeout-minutes` (default 15). The lane then waits up to 10 minutes for that instance's lease to clear before its next run; a lease that never clears ends the lane.
- **Ctrl+C.** First press: no new run starts and the run under way finishes (the command waits for it, at most the run timeout); a `--heal` is skipped. Second press: stops at once, even in the middle of a run or heal call, still writes `batch.json` and `summary.md` from the runs that finished (both marked interrupted, as is the `--json` object, with `"interrupted":true`), prints the summary and exits 130. Third press: Windows ends the process. `batch.jsonl` keeps the finished runs, and a run given up on is listed as failed ("interrupted by the second Ctrl+C"). The run itself goes on in the daemon until it ends and releases its own lease, so a batch started right away may find that instance still leased. `lab golden record` waits for the `lab uat` it started: that child decides what the presses do, and when it was stopped no golden is recorded (exit 130).
- **`--diff-golden`** compares every passing run with the section's committed golden (`<specs>/golden/<section>.json`, from `lab golden record`). The runs are fingerprinted, and `lab_golden_diff` is called on each passing run's folder; a failed run is not compared and gets no `golden` value. Each passing run gets one: `match`, the first divergence as one line, or `error: <why>` when the diff could not be made (`cannot_diff` on one run is reported on that run; the batch goes on). Rows' verdicts don't change (README D-GD7 of the [lab-golden ledger](../analysis/lab-golden/README.md)): a divergence on passing runs exits 5, not 1, and nothing gates `ship.py` or CI on it. A diff error is never counted as a match, so it exits 5 too. A failed run (1) or a stopped lane (4) keeps its own code, and a heal proposal (8, SV-12) wins over all of them. With no golden for the section, or one that is not JSON with `schema`, `section` and `fingerprint`, the command exits 2 before the daemon is asked.
- **`--heal`** (needs `--leases 1`; exit 2 otherwise, before the daemon is asked). After the batch, each distinct `(row, pose)` of the failed runs' heal hints (a pose click, target or camera move that missed) is recalibrated by one `lab_uat_calibrate` call on the batch's instance, at the default 15-minute budget. A proposal is copied to `heal-<row>-<pose>.diff` in the batch folder and printed (its line, then the diff; neither under `--json` or `--quiet`, and only the line, on stderr, under `--progress-to-stderr`). `batch.json`, `summary.md` (under "Heal proposals (spec diffs to review; nothing was applied)") and the `--json` object gain `heal: [{row, pose, diff}]`, and the command exits 8. Under `--json`, `heal` holds at most 3 entries with `diff` as the file name in `batch`, then `more_heal: <n>`. The heal runs after the summary is written, so Ctrl+C during the batch skips it; Ctrl+C during the heal keeps the diffs already written. After a calibrate call that failed, it waits up to 10 minutes for the instance's lease to clear, and stops healing (naming the poses left) when it does not. The spec file is never written. See [Calibrate a row](automated-uat.md#calibrate-a-row).
- **Native run.** `lab uat` runs entirely in the Rust `lab.exe`: lanes, brake, timeouts, `batch.jsonl`, `batch.json`, `summary.md`, `--json`, `--diff-golden`, `--heal` and `--chaos`. No PowerShell is started.

Output:

- **Progress:** one line per run; under `--diff-golden` it ends with `; golden: <value>`. In a terminal, `lab uat` lays them out as `▶ <section> · <n> rows · <n> lanes × <n> runs · <batch>` then one line per run, `  <instance> <i>/<n>  ✓ pass  <p>/<n> rows  4m12s` or `  <instance> <i>/<n>  ✗ fail  <row>: <reason…>  [#1343]  1m02s`; piped, under `--quiet` or `--progress-to-stderr` the lines are the plain `[<instance> <i>/<n>] PASS (114s)` ones.
- **Summary:** the pass rate per row and per lane, and failures grouped by their first failing row. Under `--diff-golden`, a Golden block counts the runs that matched, diverged or could not be compared, then lists each line with its count and up to five runs. Known issues are tagged (`#1341` for FS-P2's "Corporal Frost is known", `#1343` for "the login password box read back empty"), so a new failure stands out. In a terminal the summary is a lane table and a row table with the pass rates coloured (100 % green, 0 % red, otherwise yellow) and the failure groups with their known-issue tags; piped, it is the Markdown that is written to `summary.md`. The terminal summary also carries the chaos header, the Golden and chaos-divergence blocks, the heal proposals and, after a second Ctrl+C, the Interrupted line, as `summary.md` does.
- **`--json`** prints only one compact JSON object, for agents and scripts. A clean 7-row, 10-run batch is about 340 characters; failure groups are capped at 8 and their reasons at 200 characters. Under `--diff-golden` it adds `golden: {match, diverged, first}` (`errors` when a run could not be compared; `first` is the most common divergence line, never an error; `error`, the most common error line, appears only when no run diverged; both are capped at 120 characters); a 5-run batch with two divergences stays under 500 characters. Failures print one too: `{"ok":false,"exit":N,"error":...}`. `--progress-to-stderr` still writes the per-run progress lines, to stderr (`lab golden` uses it). `--quiet` prints one line. Every `--json` line of every command is pure ASCII: a non-ASCII character is written as a `\uXXXX` escape (a surrogate pair above U+FFFF), so a PowerShell pipe reads it the same under any code page. A usage error (exit 2) of `uat`, `golden`, `calibrate`, `record` or `watch` given `--json` is also the one `{"ok":false,"exit":2,"error":...}` object on stdout, not clap's text.
- **Files.** Every batch writes `plan.json` first: the section, the rows, the lanes (lane and instance), the runs per lease, the start time (UTC) and the `lab uat` pid. Then `batch.jsonl` (one line per run, as each finishes) with `Started` and `Ended` (UTC) on each line, then `batch.json` and `summary.md`, under `uat-runs\batch-<time>\`, next to the runs' own evidence folders (`CIMMERIA_LAB_UAT_DIR` when set). A batch started in the same second as another gets `batch-<time>-2`, `-3`, ... and never reuses a folder. Lease ids are redacted from reasons.
- **Flags.** `--diff-golden`, `--heal`, `--json`, `--quiet`, `--progress-to-stderr` and the rest also accept their PowerShell forms (`-DiffGolden`, `-Heal`, `-Json`, ...), so agent commands written for the PowerShell tool keep working. `--diff-golden` and `--heal` run natively now (no PowerShell is started for any `lab uat` flag).

```powershell
lab uat first-session --rows FS-01,FS-02,FS-P1,FS-P2,FS-P3,FS-P4,FS-P5 --plan-only
lab uat first-session --rows FS-01,FS-02,FS-P1,FS-P2,FS-P3,FS-P4,FS-P5 --leases 2 --runs-per-lease 5
lab uat first-session --instance p2 --rows FS-01,FS-02,FS-P1 --json
lab uat first-session --rows FS-P4 --runs-per-lease 20
lab uat first-session --rows FS-P5,FS-P3,FS-P4 --fixtures always
lab uat first-session --rows FS-01,FS-02,FS-P1,FS-P2,FS-P3,FS-P4,FS-P5 --diff-golden
lab uat first-session --rows FS-01,FS-02,FS-P1,FS-P2,FS-P3 --heal
```

**`lab watch`.** It shows a `lab uat` batch while it runs: the newest `batch-*` folder under the UAT root, or the `--batch` folder, redrawn every `--interval-seconds` (default 2, 1 to 60) in the terminal's alternate screen until you press `q`, `Esc` or Ctrl+C, which puts the screen back. The frame is the batch line (with a state word: `live` green, `done`, `interrupted` red), a progress bar of runs done out of runs planned, the instance table, the last failure with its issue tag, and the footer; it is drawn in colour and cut to the window, with a last line `… <n> more lines` when it is too tall. The PowerShell spelling of every flag (`-Once`, `-IntervalSeconds`) still works. Run it in one terminal while the batch runs in another:

```powershell
lab uat first-session --rows FS-01,FS-02,FS-P1,FS-P2,FS-P3,FS-P4,FS-P5 --leases 2 --runs-per-lease 3   # terminal 1
lab watch                                                                                           # terminal 2
```

- **Batch line.** The batch's name, section, state, runs done of planned (lanes times runs per lease), passed, failed, and how many failures match a known issue; then the last failure (`<instance>#<run>`, its row, result and reason, cut to 72 characters) with its issue tag. It reads the batch folder's `plan.json` and `batch.jsonl`. The state is `live` while the `lab uat` that wrote `plan.json` still runs, `done` once `batch.json` is written, `interrupted` when that `lab uat` is gone without one, and `unknown` for a batch from before `plan.json` existed (its runs show as a bare count, and its progress lines as `<i>/?`). A lane-death record (run 0) brakes its lane and can be the last failure, but is not counted as a run.
- **Instance rows.** One per lab instance in the daemon's `/status` (per plan lane when the daemon is down). CLIENT is the client pid. LEASE is `free` or `<owner> (<purpose>)`, the purpose cut to 40 characters; never a lease id or the time left. RUN is the lane's run of its runs per lease (`3/3`), `<n>/3 braked` once its brake stopped it, or `-` for an instance outside the batch. ROW is the row under way and how long it has run (`FS-P3 42s`), from the `uat` field of `/status`; `-` between rows, `?` when the daemon predates that field (the footer then says `daemon has no run progress: lab install, then lab restart`). SHOT is the age of the newest screenshot under the run directory's `rows\` (the run under way, from `/status`, else the lane's last run): the first-session rows save only one `final.png` per row as it ends, so SHOT is the age of the last finished row, and `-` when there is none. Screenshots an agent takes outside a run carry no instance, so they never count. Under each row, indented, is the lane's last progress line as `lab uat` printed it, tagged with the known issue.
- **Footer.** `orphan SGW.exe: <pid> (#1342?)` for game clients no instance owns, client relaunches per instance and login retries (`#1343`) counted in `labd.log` since the batch started.
- **Known issues** are tagged by their signature with the same table `lab uat` uses: `#1341` (FS-P2's "Corporal Frost is known") and `#1343` (the login password box read back empty). `#1342` has no failure signature; it shows as an orphan `SGW.exe` and as relaunch counts.
- **`--once`** prints one snapshot and exits; with output redirected (a pipe or a file) the view prints one snapshot too, never the live loop. **`--json`** implies `--once` and prints one line for agents, under 500 characters for a two-lane batch and under 700 for five lanes, with empty, null and zero keys left out (except `passed` and `failed`):

```json
{"ok":true,"daemon":"up","batch":"batch-20261011-013906","state":"live","section":"first-session","runs":"3/6","passed":1,"failed":2,"known":2,"last_failure":{"run":"default#2","why":"FS-01 BLOCKED: setup failed: lab_login: Login_PasswordEdit holds 0 ch...","issue":"#1343"},"lanes":{"default":"3/3 FS-P3 42s shot 5s","p2":"2/3 FS-02 3s"},"orphans":[63904],"relaunches":1,"login_retries":1}
```

- **Read-only.** It takes no lease and asks the daemon only for `GET /status`, so it can run beside any batch or agent. Lease ids are redacted from everything it prints.
- **Exit codes.** 0 a snapshot was printed or `q`, `Esc` or Ctrl+C ended the view; 1 the daemon is down and there is no batch; 2 usage; 3 a `--once` read failed (a locked or denied batch folder or `labd.log`). Under `--json`, 2 and 3 print `{"ok":false,"exit":N,"error":"..."}`. A frame taller than the window is cut, with a last line `… <n> more lines`. With stdin redirected the view reads no keys (`q` and `Esc` do nothing): Ctrl+C is the shell's own and the exit is not 0; Ctrl+Break or closing the window leaves the alternate screen without restoring it.
- **Test seams.** `--status-file <path>` reads the `/status` JSON from a file instead of the daemon (a file without the daemon's shape reads as the daemon down), and `--log-file <path>` reads that file instead of `labd.log`. They exist for the tests in `crates/lab-cli/tests/` and for reading a saved snapshot; they are not in `lab help`.

**`lab calibrate`.** It finds a pose again on the live client and proposes it as a spec diff, through `lab_uat_calibrate`; the how-to, the sweep and its score are in [Calibrate a row](automated-uat.md#calibrate-a-row). The PowerShell spellings (`-Pose`, `-BudgetMinutes`, `-Apply`, `-Json`) still work: `lab` rewrites them to the `--flag` forms.

- **Poses.** With no `--pose`, every pose a `client_world_click` step of the row names, in step order.
- **Pre-flight** as `lab uat`: argument checks first (exit 2 whatever the daemon's state), then the daemon answers, the instance (`--instance`, else the first free hosted one) is free, and no `SGW.exe` runs outside the lab (exit 3).
- **`--prepare FS-01,FS-02,...`** runs those rows first, in one `lab_uat_run` on the same instance, so the client stands where the row starts. A prepare row that does not PASS stops with exit 3 (`prepare row FS-P2 FAIL: ...`).
- **`--budget-minutes`** bounds the whole sweep (default 15); the command's own call timeout is the budget plus 5 minutes.
- **`--specs-dir`** defaults to the checkout's `docs/guides/uat-specs`, as for `lab uat`.
- **Output.** One line per pose (`frost: score 8312, confirmed 3/3, bearing 322.5 -> 330.0; diff <path>`, `... unchanged`, or `frost: no proposal: <reason> (best score 5100, confirmed 1/3)`), then the diff text unless `--quiet`, then how to apply it. The field labels are `radius`, `bearing`, `pitch`, `yaw` and `zoom`, and an unset field reads `none`. The fields of a changed pose print in the order of the daemon's JSON (its keys sorted): bearing, pitch, radius, yaw, zoom. On a terminal the lines are coloured (`✓ frost  score 8312 · confirmed 3/3 · bearing 322.5 → 330.0`, `· frost  unchanged`, `✗ frost  no proposal: <reason>`) and the diff prints with `+` lines green and `-` lines red; piped, or with `NO_COLOR` set, it is the plain text above.
- **`--json`** prints one object under about 400 characters: `{ok, section, row, outcomes: [{pose, ok, score, confirmed, changed: {bearing: "322.5 -> 330.0"}, diff, reason}], applied}`, with `score`, `changed`, `diff`, `reason` (cut to 40 characters) and `applied` only when set. Errors are `{"ok":false,"exit":N,"error":"..."}`; a failed `--apply` adds `run_dir`, `diff` and the outcomes (under about 700 characters, then `outcomes_cut: <n>`). The candidate list is never printed: it is `calibrate.jsonl` in the run folder.
- **`--apply`** runs `git apply` with the proposed diff in this checkout, and nothing else: it never stages or commits. It is refused with exit 2 when the spec file has uncommitted changes, staged or not, or is not tracked. It checks before the sweep (so a dirty spec costs no lab time) and again just before applying, on the file the diff names. A diff for a file outside `docs/guides/uat-specs/` or naming more than one file is not applied. Every `--apply` error starts with the diff's path; the diff stays in the run folder. The checkout is the one whose `docs/guides/uat-specs` `lab.exe` finds from its own folder or the current directory; with none found the apply is refused (exit 2).

```powershell
lab calibrate first-session FS-P3
lab calibrate first-session FS-P3 --pose frost --prepare FS-01,FS-02,FS-P1,FS-P2
lab calibrate first-session FS-P3 --pose frost --budget-minutes 8 --apply
lab calibrate first-session FS-P3 --instance p2 --json
```

**`lab golden`.** `record` turns the owner's rule, "golden only when five runs agree", into one command. It runs the rows `--runs` times (5 to 20, default 5) through `lab uat` in fingerprint mode, one after another on one instance unless `--leases` splits the runs evenly over more lanes. The lane brake is one failed run, because every run must pass. It then reads the run folders from the batch's `batch.jsonl` and calls `lab_golden_record`, which writes `<specs>/golden/<section>.json` only when every row passed in every run and the fingerprints agree exactly. It starts the batch by running `lab.exe`'s own `lab uat` with the fingerprint options. The PowerShell spellings (`-Runs 10`, `-Rebless`) still work.

- **Build.** `--server-version` (the server build's commit, 7 to 40 hex characters) is required: the runs record it, and the tool refuses runs without one.
- **Spec folder.** `--specs-dir` works as in `lab uat` (default: the checkout's `docs/guides/uat-specs`). It goes to the runs and to the tool, so a draft spec folder can be blessed too.
- **Re-bless.** An existing golden is refused (exit 2) unless `--rebless` is given. A re-bless needs fresh runs (none the old golden names as evidence) and keeps every row the old golden held.
- **While recording, don't call `lab_timeline` on the lab character.** It reads and drains the same packet tap, and a run with a drained tap can't be recorded.
- **Output.** One line, `golden first-session: 7 rows, 312 events, 21456 bytes from 5 runs; <path>`, or under `--json` one compact object: `{"ok":true,"exit":0,"path":...,"rows":7,"events":312,"bytes":21456,"runs":5}` or `{"ok":false,"exit":N,"code":...,"error":...,"batch":...}`. A refusal after the runs names the batch folder (`batch` under `--json`), so the runs can be inspected. Each run's progress line from `lab uat` shows live on stderr, under `--json` too, so a 25-minute batch is not silent.
- **Ctrl+C.** `record` handles it too and waits for its `lab uat` child, so no run is left going without its parent. The first press lets the run under way finish and the child ends with fewer runs; the second stops the child at once. Either way `record` records nothing and exits 130 (`interrupted by Ctrl+C; no golden recorded`, with the batch folder named); a third press ends both processes.

`show` prints a committed golden (section, rows, total ordered events, server build, SGW.exe hash, recorded time and evidence run ids) and needs no daemon.

```powershell
lab golden record first-session --rows FS-01,FS-02,FS-P1,FS-P2,FS-P3,FS-P4,FS-P5 --server-version 1a2b3c4
lab golden record first-session --runs 10 --leases 2 --server-version 1a2b3c4 --rebless --json
lab golden show first-session
```

The `first-session` SGU rows are not calibrated yet, so name the Praxis rows as above.

**`lab record`.** A person plays one instance by hand while the daemon records it, and the stop turns the recording into a draft spec under `<specs>\drafts\`. The how-to, what a draft holds, the `# TODO` convention and how a draft becomes a spec are in [Recording a draft](automated-uat.md#recording-a-draft); the decisions are in the [lab-record ledger](../analysis/lab-record/README.md). The PowerShell spellings (`-Instance p2`) still work: `lab.exe` rewrites them.

- **The lease.** `start` takes a lease of its own on the instance (owner `lab_record`, purpose `recording a human: <section>`) and holds it until the recorder ends (the stop, `--max-minutes`, a write failure, the size cap, or a takeover), so no agent drives the client a person is playing. It is refused (exit 4) while anyone holds the lab or a recording already runs there. A forced takeover ends the recording (`lease_lost`), as does `--max-minutes`.
- **Don't call `lab_timeline` on a recording instance** (D-LR2). It reads and drains the player's packet tap, which the recorder owns, so the rows it took never reach the recording. Nothing refuses the call yet.
- **The state file.** `start` saves `{recording_id, instance, specs_dir}` to `%LOCALAPPDATA%\cimmeria-lab\record-<instance>.json`, so `stop` needs no id. A failed stop keeps it and the recording stays on the daemon, so run `stop` again (with other options if they were the problem). When the file is gone, `lab record status` shows the id and `stop --recording-id <id>` stops it.
- **Arguments** are checked before the daemon is asked (exit 2 whatever its state): the section is `^[a-z0-9][a-z0-9-]{0,47}$`, the instance `[A-Za-z0-9_-]`, `--character-expr` `^[A-Za-z0-9 _${}]{1,64}$`, `--max-minutes` 1 to 30. `transform` takes no `--instance`: it reads a folder on disk.
- **`--profile` and `--character-expr` exclude each other**, but that is the daemon's check, not the CLI's: the daemon refuses the pair when it transforms, so `stop` fails with exit 1 and the recording stays (stop again with one of them). `--profile` also needs a named section that defines it.
- **Output.** Without `--json`, `start` and `status` print one line on stdout. `stop` and `transform` print the draft's path, its counts and the raw log's path, plus an `ended` line when the recorder ended with an error; a `--no-draft` stop prints `stopped; N tick(s), no draft` and the raw log's path. A failure prints the error on stderr. `--json` prints one compact object under 400 characters with no nulls or empty values: `{ok, recording_id, instance, section}` for start; `{ok, recording, recording_id, instance, section, age_s, ticks, anchors}` for status; `{ok, draft, rows, steps, todo, dropped, raw}` for stop and transform, where `draft` is a file name and `raw` the recording id (no answer carries a path), plus `ended` when the recorder stopped early with an error; `{ok, recording_id, ticks, raw}` for a `--no-draft` stop. A failure is `{"ok":false,"exit":N,"error":"..."}`, printed as the daemon returned it. Lease ids never print.
- **Exit codes** (D-LR16, amended in review): 0 ok; 1 the tool failed; 2 usage, or refused with nothing changed; 3 no daemon; 4 the instance is busy. The tools answer 4 themselves, so the CLI passes it straight through rather than reading it from the text.

```powershell
lab record start first-session --instance p2
lab record status --instance p2
lab record stop --instance p2 --character-expr 'Px${run_id}'
lab record transform 20261012-143000-p2 --section first-session --json
```

**`lab env`.** With no verb it prints every line of `labd.env`. Values print
masked: a key containing `TOKEN`, `SECRET`, `PASS` (so `PASSWORD` too), `PWD`, `KEY`, `AUTH` or
`CREDENTIAL` shows `<redacted>`, so do bearer and 64-hex tokens, a URL's
user, password and host show as `<host>`, and a line that is neither
`KEY=VALUE` nor a comment shows `<unparsed line>`. The masking is display
only: `set` and `unset` write values back unchanged. Keys are upper case
(`^[A-Z][A-Z0-9_]*$`) and match existing lines ignoring case, as the daemon
reads them. `set` replaces the key's line in place or appends it; `unset`
removes it; comments and order stay. A `labd.env` that is not valid UTF-8 is not rewritten (nothing is changed), and a failed write leaves no `labd.env.tmp` behind. Before writing, `labd.env` is copied
to `labd.env.bak-<yyyyMMdd-HHmmss>`, and the new file replaces the old one
in a single move, and `set` and `unset` print the backup's path. The daemon reads `labd.env` only when it starts, so a
change needs `lab restart`. Two value rules:

- a value that starts with `-` must be written `--value=<value>`, or `lab`
  reads it as a flag: `lab env set SOME_FLAGS --value=-x` (`-Value:-x` works too);
- a value with leading or trailing spaces is refused, because `labd.env`
  lines are trimmed when read.

**`lab clients stop`.** It stops only clients whose instance holds no lease,
because a leased client belongs to the agent driving it (D-LC5). A leased one
is refused, naming the holder and purpose. `--force` (`-Force` works too)
stops it anyway, but only with a named instance: `lab clients stop all --force`
exits 2 before asking the daemon anything. The holder loses the client, and
its watchdog may relaunch it. The pid comes from the daemon's `/status`, and
only a process whose image is `SGW.exe` is touched: `lab.exe` posts
`WM_CLOSE` to its windows and force-stops it after 8 seconds. Instance names
match without regard to case. Right before each stop it reads `/status` again: a client relaunched with another pid since the first read is not stopped (exit 4), one a session leased in the meantime is refused (exit 3, unless `--force`), and a second read that fails stops nothing (exit 4). A lease whose `held` is not JSON `false` counts as held.

**`lab doctor`.** Read-only; the token is only ever reported as set or not.

| Check | Fails as |
|---|---|
| The scheduled task `CimmeriaLabDaemon` exists | FAIL |
| The daemon answers `/status` | FAIL |
| `CIMMERIA_LAB_DAEMON_TOKEN` is set | FAIL |
| `labd.env` has `CIMMERIA_LAB_INSTALL_DIR`, and `Binaries\SGW.exe` is under it | FAIL |
| The profile root is absolute and outside the install dir | FAIL |
| Each instance's account file exists | WARN (`lab instances init`) |
| Each instance's profile is seeded | WARN |
| No `SGW.exe` runs that `/status` doesn't list | WARN, naming the pids |
| `bin\cimmeria-lab.exe` and the daemon's `labd\cimmeria-lab.exe` are the same file, byte for byte | WARN (`lab restart`) |
| The copy's `VERSION` has the same `tools/lab` as `origin/main`, compared by content (`git diff --quiet <VERSION> origin/main -- tools/lab`); outside a Cimmeria checkout it is skipped and reported as WARN | WARN (`lab setup`) |
| `lab.exe` and the installed CLI scripts (`cli\cli\VERSION`) come from the same build commit (`lab install` stamps `lab.exe`; a dev build has no stamp) | WARN (`lab install`) |

The version check compares content, not ancestry: PRs are squash-merged, so
the commit of a worktree you installed from never becomes an ancestor of
`origin/main`, even after it merges. It uses your last fetch.

`lab doctor` is native in `lab.exe` and takes no flags; it runs eleven checks. The task check runs `schtasks /Query /TN CimmeriaLabDaemon`, and the `SGW.exe` check reads the process list directly.

**Where things live**, all under `%LOCALAPPDATA%\cimmeria-lab\`:

| Path | What it is |
|---|---|
| `bin\lab.exe` | the command: built and copied by `lab install` (or `tools/lab/install.ps1`) and found through your user `PATH`; there is no `lab.cmd` shim |
| `bin\installed-from.txt` | the source commit of the last install |
| `cli\cli\*.ps1` | the PowerShell behind `lab install`, `lab setup` and `lab local-setup` |
| `cli\daemon.ps1`, `cli\instances.ps1`, `cli\labd-lib.ps1` | the scripts `lab start`, `stop`, `restart` and `instances` run |
| `cli\cli\VERSION` | the commit the copy came from |

Every command is a subcommand of `lab.exe` ([`crates/lab-cli`](../../crates/lab-cli/)); `lab start`, `stop`, `restart`, `instances`, `install`, `setup` and `local-setup` run the scripts above with your flags in PowerShell form (`--force` becomes `-Force`) and return the script's exit code (255 when it has none; 1 with a message when `pwsh` or the script is missing). There is no generic fallback: a command that is not one of these seven never starts PowerShell, except `lab completions powershell --install`, which runs `pwsh` once to find `$PROFILE`. The script tests are `tools/lab/cli/test-*.ps1`, run with `pwsh -NoProfile -File`. `CIMMERIA_LAB_HOME` points `lab.exe` at another lab home for tests only: `daemon.ps1` ignores it, so with it set, `lab status` would read a different `labd.pid` than the one `lab restart` acts on. `CIMMERIA_LAB_CLI_DIR` (another scripts folder) and `CIMMERIA_LAB_TEST_SGW_PIDS` (a fixed `SGW.exe` list) are test seams too and count only while `CIMMERIA_LAB_HOME` is set; on their own they change nothing. When `lab.exe` runs a script it uses `%ProgramFiles%\PowerShell\7\pwsh.exe` if that file exists, else `pwsh` from the `PATH`.

`lab.exe` sends the bearer token only to a loopback address. The address comes from `bind` in `labd.pid`: `127.0.0.1:<port>`, `[::1]:<port>` or `localhost:<port>` is used, anything else (another IP, a host name, a URL with a user part, port 0) is ignored and the default `127.0.0.1:8779` is used. It uses no proxy and follows no redirects.

## The shared daemon (`cimmeria-lab --http`)

The daemon is the default and the supported setup. It is one `cimmeria-lab`
for the whole machine, so there is one supervisor, one watchdog and one
owner of the client, and every session reaches it over MCP streamable
HTTP. The older setup, a stdio `cimmeria-lab` per session, gave each
session its own heartbeat watchdog against the same `SGW.exe`. Three
sessions meant three watchdogs: one relaunched a client another session
had just closed, and a new build reached a session only when it
reconnected. A stdio entry still works, but only for a machine with one
session; [cut over](#cut-over-from-stdio-supervisors-to-the-daemon) when
you have one. A first-time setup on your own machine is
[lab-contributor-setup.md](lab-contributor-setup.md).

What the daemon refuses:

| Check | Refusal |
|---|---|
| `--http` is not a loopback address (`127.0.0.1`, `::1`) | exit 2 at start |
| `CIMMERIA_LAB_DAEMON_TOKEN` unset or under 32 bytes | exit 2 at start |
| another daemon holds the `Local\cimmeria-labd` mutex, or the port is taken | exit 3 at start; the log names the holder's pid from `labd.pid` |
| a request without `Authorization: Bearer <token>`, to `/mcp` or `/status` | `401`, before any MCP session |
| a `Host` header other than `localhost`, `127.0.0.1` or `::1` (DNS rebinding) | `403` on `/mcp` |
| any `Origin` header (no browser has a reason to call it) | `403` on `/mcp` |

### Run it

```powershell
pwsh tools/lab/daemon.ps1 install   # copy the exe, make the token, import env, register + start the task
pwsh tools/lab/daemon.ps1 status    # task state, pid, port, token present, last log lines
pwsh tools/lab/daemon.ps1 restart   # pick up a newer build (see below)
pwsh tools/lab/daemon.ps1 stop
pwsh tools/lab/daemon.ps1 start
pwsh tools/lab/daemon.ps1 uninstall
```

`lab start`, `lab stop` and `lab restart` run the same three commands.
`lab status` and `lab doctor` read the daemon's `GET /status`, a
read-only summary behind the same bearer token as `/mcp` (see
[The `lab` command](#the-lab-command)).

`install` registers the per-user scheduled task `CimmeriaLabDaemon`: it
starts at logon, in your interactive session (the client needs the
desktop), and restarts after a crash. Its files are in
`%LOCALAPPDATA%\cimmeria-lab`:

| File | What it is |
|---|---|
| `labd\cimmeria-lab.exe` | the daemon's own copy of the exe, so a rebuild or `tools/lab/install.ps1` is never blocked by the running daemon |
| `labd.env` | the supervisor's environment, `KEY=VALUE` per line ([the keys](#labdenv-keys)); edit it with `lab env set`. `install` writes it from its own parameters (`-InstallDir`, `-LabServerUrl`, `-Telemetry`), then the `env` block of a stdio `cimmeria-lab` entry in `.mcp.json` when one exists, then your environment and the defaults (`install -Force` rewrites it). Placeholders such as `<SGW_INSTALL_DIR>` are skipped, and no token is ever written to it: a legacy stdio entry's literal token is skipped with a warning, so keep the token in your user environment. `-Force` keeps keys added with `lab env set` |
| `labd.log` | the daemon log; rotates at 10 MiB, five old files kept (`labd.1.log` ...) |
| `labd-task.log` | the task wrapper's start and exit lines |
| `labd.pid` | pid and address of the running daemon |

The token is the user environment variable `CIMMERIA_LAB_DAEMON_TOKEN`,
which `install` generates when it is missing. Claude Code gets it from
`tools/lab/labd-headers.ps1`, the entry's `headersHelper`, which reads the
user environment directly, so the token never lands in `.mcp.json` and a
fresh token works without restarting Claude Code:

```json
"cimmeria-lab": {
  "type": "http",
  "url": "http://127.0.0.1:8779/mcp",
  "headersHelper": "pwsh -NoProfile -File <CIMMERIA_ROOT>\\tools\\lab\\labd-headers.ps1",
  "timeout": 1800000
}
```

**Keep the `timeout`.** For an HTTP server, Claude Code waits for the
first response byte for the larger of 60 seconds and the server's tool
timeout. Without the per-server `timeout` (milliseconds), a `lab_uat_run`
row that takes longer than a minute fails with "The operation timed out."
while the row is still running (#1243). Calls running past two minutes
move to a background task in Claude Code; the limit still applies. Source: Claude Code's MCP documentation, <https://code.claude.com/docs/en/mcp>.

`.mcp.json.example` carries this entry as `cimmeria-lab`, and the older stdio
entry under `_alternatives` as `cimmeria-lab-stdio`. Codex reaches the same daemon through
`bearer_token_env_var = "CIMMERIA_LAB_DAEMON_TOKEN"` in its TOML config;
[lab-contributor-setup.md § Register the MCP servers](lab-contributor-setup.md#8-register-the-mcp-servers)
has both recipes.

#### `labd.env` keys

The daemon reads `labd.env` once, at start, so a change needs
`lab restart`. Every key is optional unless the row says otherwise.

| Key | What it does |
|---|---|
| `CIMMERIA_LAB_INSTALL_DIR` | **Required.** The client install: the folder holding `Binaries\SGW.exe` |
| `CIMMERIA_LAB_START32` | The i686 `sgw-start32.exe` injector; default beside `cimmeria-lab.exe` |
| `CIMMERIA_LAB_DLL` | The bridge DLL to inject; default `<install>\Binaries\cimmeria-client-telemetry.dll` |
| `CIMMERIA_LAB_PATCHES_DLL` | The client patches DLL, injected as the launcher does; unset, bridge only |
| `CIMMERIA_LAB_SERVER_URL` | The server to mint the telemetry token from; default the login URL of the client's row in `LoginInternal.lua` ([Trust, audit, and the colo](#trust-audit-and-the-colo)) |
| `CIMMERIA_LAB_UPLOAD_ENDPOINT` | Overrides the telemetry upload endpoint the server returns |
| `CIMMERIA_LAB_TELEMETRY` | `optional` launches without uploads when the mint fails; default `required` |
| `CIMMERIA_LAB_MCP_URL` | The server's lab endpoint, for `lab_timeline` and the UAT runner's server and packet clauses; `install` defaults it to `http://127.0.0.1:8451/mcp`, a local server. Its token, `CIMMERIA_LAB_MCP_TOKEN`, comes from your user environment, not from this file |
| `CIMMERIA_LAB_UAT_SPECS` | The spec folder `lab_uat_run`, `lab_uat_calibrate` and `lab_golden_*` default to. The daemon runs from `%LOCALAPPDATA%\cimmeria-lab`, so it can't find a checkout's specs without this |
| `CIMMERIA_LAB_UAT_DIR` | Where run evidence goes; default `%LOCALAPPDATA%\cimmeria-lab\uat-runs\` |
| `CIMMERIA_LAB_OPERATOR` | The operator name a UAT or calibrate run's manifest records; default `lab agent` |
| `CIMMERIA_LAB_INSTANCES`, `CIMMERIA_LAB_BRIDGE_PORT` | The hosted instances and the base bridge port ([Parallel clients](#parallel-clients-up-to-five)) |
| `CIMMERIA_LAB_OTLP_ENDPOINT`, `CIMMERIA_LAB_OTLP_PROTOCOL` | Ship `labd.log` to an OTLP collector as `service.name = cimmeria-lab`, redacted; `http/protobuf` for an HTTP collector. Unset, nothing is exported. Not the standard `OTEL_*` variables, on purpose ([ADR](../architecture/live-research-lab.md)) |

The daemon's own token, `CIMMERIA_LAB_DAEMON_TOKEN`, is a user environment
variable, never a `labd.env` key.

**A new build.** `restart` copies
`%LOCALAPPDATA%\cimmeria-lab\bin\cimmeria-lab.exe` (what
`tools/lab/install.ps1` installs), else the repo's
`target\debug\cimmeria-lab.exe`, over the daemon's copy when it is newer
(`-Exe <path>` names one explicitly), then starts the task. Every session
gets the new build on its next call; a session whose MCP connection broke
reconnects with `/mcp`.

**Clients across a stop.** A new daemon does not adopt the clients the old
one launched. Before F-LC1 they ran on unlisted, with their bridges
unreachable. So `stop`, `restart`, `install` and `uninstall` read the
running daemon's `/status` first, stop the daemon, and then close every
client it listed (window close, force-stop after 8 seconds, only a process
named `SGW`). Leases live in the daemon's memory and end with it. If any
client is leased, the stop is refused before anything is touched: it names
the holder and purpose and exits 3. `-Force` closes the leased clients too.
If the live daemon answers `401` (the token is not its token), its leases
are unknown, so the stop is refused with exit 4; `-Force` stops the daemon
and leaves the clients open. When `/status` can't be read for another reason
(an older daemon), the stop warns and leaves the clients open; `lab doctor`
then lists them as unlisted `SGW.exe`. The clients are closed only once the
daemon that listed them has exited, so its watchdog can't relaunch them.

### The lab lease

One agent drives the lab client at a time, and the supervisor enforces it.
Take the lease before you drive, pass its id to every tool that drives, and
release it when you are done:

```text
lab_lease_acquire {owner: "session-name", purpose: "ability UAT AB-3"}
  -> {lease_id: "lease-...", expires_at, ttl_s: 600}
client_ui_click {window: "Login_LoginButton", lease_id: "lease-..."}
lab_lease_release {lease_id: "lease-..."}
```

| Rule | What happens |
|---|---|
| A tool that drives the client is called without `lease_id`, or with one that is not the current lease | refused: the message says to call `lab_lease_acquire`, names the holder if there is one, and says when and how a stale lease ended (released, expired, or taken over by whom and why) |
| `lab_lease_acquire` while someone holds the lease | refused, naming the holder, their purpose and since when |
| `lab_lease_acquire {force: true, reason}` | takes the lease over; logged at `WARN`; the new lease and `lab_lease_status` record the previous holder |
| any guarded call with the current lease | renews the lease for its `ttl_s` (a touch) |
| the lease is taken over, released or expires while a guarded tool is still running | the tool stops before its next bridge call, key or click press, or process launch, with an error starting `lease revoked`; key and button releases still go through, so nothing is left held |
| no call for `ttl_s` seconds (default 600, 30 to 3600) | the lease expires and is logged; `lab_lease_renew` extends it explicitly |
| the client dies while nobody holds a lease | the watchdog leaves it down and logs `watchdog_idle_no_lease`; with a lease it relaunches and logs back in as before, and stops if the last lease goes during the relaunch |

`lab_lease_status` shows the holder, purpose, since, expiry and the last few
leases with how they ended. It never shows a lease id: the id is what lets
a session drive, so only the acquirer gets it.

**Which tools need the lease.** A tool needs it when it changes the client,
drives its input or UI, runs Lua or native code the caller chooses, or
moves a shared read cursor. The list is `OPEN` / `LEASED` in
`crates/lab/src/lease/policy.rs`; a tool missing from both is guarded, and
a test fails until every routed tool is classified. Guarded tools list
`lease_id` as a required argument in `tools/list`.

| Open (no lease) | Leased |
|---|---|
| `lab_lease_*`, `lab_client_status`, `lab_crash_report`, `lab_timeline`, `lab_uat_report`, `lab_golden_record` (it writes only the golden file), `lab_golden_diff`, `lab_record_status`, `lab_record_stop` (gated by the recording id), `lab_record_transform` (it reads a folder on disk) | `lab_client_start` / `stop` / `restart` |
| `lab_screenshot`, `lab_screenshot_region`, `lab_pixel_probe` | `client_lua_eval`, `client_wait_for` (its predicate is Lua), `client_mem_write`, `client_call_native`, `client_console`, `client_hook_install` / `remove` |
| `client_module_info`, `client_mem_read`, `client_hook_list`, `client_input_status` | `client_events_read`, `client_wait_event`, `client_chat_log`, `client_combat_log` (shared cursors) |
| `client_entity_table`, `client_ui_state`, `client_window_read`, `client_player_state`, `client_hotbar`, `lab_characters` | `client_entity_find` (it pins the shared unit slots and the one projection slot), `client_inventory` (its `snapshot` writes a shared table); every input, click, drag, world, combat and item tool; the `lab_*` login, character, play, dialog and logout flows; the composites `lab_ensure_in_world`, `client_batch` (caller-chosen Lua and native calls) and `client_ui_sequence`; `lab_uat_attest`; `lab_uat_run` (see below) |

The four cursor reads are leased because they share one event store: two
sessions reading through the same named cursor take events from each other,
and the chat and combat logs install their client-side capture on first
use. A session that only watches uses screenshots, the UI readers,
`lab_timeline` and SigNoz.

**`lab_uat_run` and the lease.** Pass your `lease_id` and the run drives
under your lease. Omit it and the run takes a lease of its own (owner
`lab_uat_run`, purpose naming the sections and rows), which is refused
while someone else holds the lab and released when the run ends,
whatever the outcome. A keep-alive renews the lease every third of its
ttl for the whole run, so `wait_ms` steps (which call no tool) never let
it lapse. The moment the lease is taken over or released, the run stops:
the row being driven is cut off at its next await and BLOCKED, every
remaining row is BLOCKED without being driven (reason `lease revoked`),
and the run lets go of every held key and button. `plan_only: true`
drives nothing and needs no lease.

**Tools that take their own lease.** Three tools are `OWN_LEASE` in the
policy: `lab_uat_run` (above), `lab_uat_calibrate` (owner
`lab_uat_calibrate`) and `lab_record_start`. The recorder always takes its
own (owner `lab_record`, purpose `recording a human: <section>`) and takes
no `lease_id`: a session that holds the lab must release it first. It
holds the lease until the recorder ends (`lab_record_stop`,
`max_minutes`, a write failure, the size cap, or a takeover), so no
agent drives a client a person is playing; a forced takeover stops the
recording with `lease_lost`. See [`lab record`](#commands).

**Stdio mode has the same rules.** A stdio supervisor enforces the lease
too, so a tool behaves the same whichever transport reaches it. With one
stdio supervisor per session the lease only covers that session's own
supervisor, which is why the daemon is the supported setup.

**Telemetry.** Each acquire, renew, release, expire and forced takeover is
one event on target `lab.lease` (field `event`, plus `owner` and
`purpose`) in `labd.log`. The watchdog's refusal to relaunch is
`event = "watchdog_idle_no_lease"` on the same target. The touch on every
guarded call is `debug` only.

### Cut over from stdio supervisors to the daemon

Do this once per machine, at a quiet moment: it ends every session's own
supervisor. Nothing here touches the server or the game install.

1. **Quiesce.** Make sure no session is mid-run: `lab_lease_status` on any
   session (stdio supervisors each have their own book, so ask around), and
   look for `SGW.exe` with the owner query in
   [Before you drive the client](#before-you-drive-the-client-the-lab-lease).
   Have the owning session `lab_client_stop` its client.
2. **Install the build.** `pwsh tools/lab/install.ps1` from the checkout
   you want (it builds and installs to `%LOCALAPPDATA%\cimmeria-lab\bin\`).
   The daemon needs PR 1 to 3 of the shared-daemon work, so install from a
   `main` that has them.
3. **Install the daemon task.** `pwsh tools/lab/daemon.ps1 install`. It
   copies `bin\cimmeria-lab.exe` to `labd\`, generates
   `CIMMERIA_LAB_DAEMON_TOKEN` if it is missing, imports `labd.env` from
   the `env` block of the stdio `cimmeria-lab` entry in the repo's
   `.mcp.json`, registers `CimmeriaLabDaemon` and starts it. Check
   `labd.env`: it is the daemon's whole environment
   (`CIMMERIA_LAB_INSTALL_DIR`, `CIMMERIA_LAB_START32`,
   `CIMMERIA_LAB_PATCHES_DLL`, `CIMMERIA_LAB_SERVER_URL` and
   `CIMMERIA_LAB_MCP_URL`; `CIMMERIA_LAB_MCP_TOKEN` stays in your user
   environment), and paths into a
   target dir should point at `bin\` instead. Edit it, then
   `daemon.ps1 restart`.
4. **Check it runs.** `pwsh tools/lab/daemon.ps1 status`: task `Running`,
   a live pid, the port listening, the token set, and a
   `lab daemon listening` line in the log tail.
5. **Switch `.mcp.json`.** Replace the stdio `cimmeria-lab` entry with the
   http one (`.mcp.json.example`'s `cimmeria-lab` entry; keep that name so tool
   names stay `mcp__cimmeria-lab__*`):

   ```json
   "cimmeria-lab": {
     "type": "http",
     "url": "http://127.0.0.1:8779/mcp",
     "headersHelper": "pwsh -NoProfile -File <CIMMERIA_ROOT>\\tools\\lab\\labd-headers.ps1",
     "timeout": 1800000
   }
   ```

   Remove `cimmeria-lab-p2` too unless you drive the second client by
   hand. Two-player UAT rows drive p2 from inside the daemon (under the
   same lease); a stdio p2 supervisor is a second owner of that client,
   with its own watchdog and no view of the daemon's lease.
6. **Stop the stdio supervisors.** In every open session run `/mcp`
   reconnect for `cimmeria-lab` (it now reaches the daemon). Then stop any
   `cimmeria-lab.exe` still running from a target dir or `bin\`; only the
   daemon's copy in `labd\` should be left:

   ```powershell
   Get-Process cimmeria-lab | Select-Object Id, Path
   ```

7. **Verify.** From any session: `lab_lease_status` answers (`held:
   false`); `lab_uat_run {plan_only: true}` lists the routed tools and
   needs no lease; `lab_lease_acquire` from one session is refused from a
   second. Delete a leftover `%LOCALAPPDATA%\cimmeria-lab\live.lock`.

**Roll back:** restore the stdio entry in `.mcp.json`, reconnect, and
`pwsh tools/lab/daemon.ps1 uninstall`.

**New builds after the cut-over:** `pwsh tools/lab/install.ps1`, then
`pwsh tools/lab/daemon.ps1 restart` (the restart picks up the newer
`bin\cimmeria-lab.exe`). Sessions reconnect on their next call, or with
`/mcp`.
