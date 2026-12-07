# NM-U00b coder report

Files: docs/analysis/npc-combat-master/worknotes/nm-u00b-dec7-log-pull-2.md (new, 128 lines, CRLF). No code, no lane (R3).
Queries: about 27 read-only ClickHouse queries via the colo ssh alias (slightly over the 25 budget; steps finished). SigNoz MCP was down; no writes, no process stopped.
Findings: 25 of 32 health hits carry -56 (max 56, min 6); Jaffa 584 launches 0.85-32.36 m by tick distance; Ashrak 211 leashes at 60.1 m (last chase tick 50.2 m), Ashrak variant at 52.8 m, walk 14 s, no re-aggro; entity 100608 STRONGLY INFERRED spawn 14030 (seed position match); no db-sync rows; Titan 100274 has no tick rows.
Open: source of 56, per-cast script/wire pairing, 584/710 ranges, sampled-out Ashrak ticks.
Checked: no names or IPs in the note (grep).