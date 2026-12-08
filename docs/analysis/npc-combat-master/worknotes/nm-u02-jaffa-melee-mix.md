# NM-U02 Jaffa melee mix harness (worknote)

TEST ONLY / NOT TESTED LIVE. No client was run; nothing below is a client-visible claim.

## What was added

`jaffa_melee_casts.rs`: `run` takes a template; `run` also loads `ability_presentation` (`load_npc_ability_presentation`) and the `NpcAggroPresentation` resource (`load_npc_aggro_presentation`), as production startup does. `count_sequence` helper plus unit test; `live_db_jaffa_melee_mix_at_2m_per_template` (templates 34, 1380, 1381; 2 m; 30 s). It asserts harness facts only (each template launched; every launch within 4.0 m; a 3154 send per template, so an unwired presentation fails). No gameplay code changed (CURRENT CIMMERIA IMPLEMENTATION measured as is).

## Measured rows (CURRENT CIMMERIA IMPLEMENTATION, server-side, TEST ONLY, presentation loaded)

```
NM-U02 template=34 launches_710=1 launches_584=6 first=710 seq1845=1 seq3154=11 max_dist=2.00
NM-U02 template=1380 launches_710=1 launches_584=6 first=710 seq1845=1 seq3154=11 max_dist=2.00
NM-U02 template=1381 launches_710=1 launches_584=6 first=710 seq1845=1 seq3154=11 max_dist=2.00
```

Launch list for each: 710 once, then 584 six times, all at 2.00 m (the same as the run without presentation, so loading it did not change launch timing in these runs).

> **Correction (review a7-owner-1, 2026-12-08):** `launches_710=1` is a harness undercount, not a measurement. `run` saw a launch only as an off-to-on cooldown edge, and a wake at the 710 expiry relaunches 710 in the same pass. The 584 counts stand. NM-U03 step 0 re-measures both with expiry counting.

## Reading

- All three templates behave identically at 2 m: one staff melee launch (710), then ranged 584 repeatedly inside melee reach while 710 cools (the D-NC4 fall-through, class (a)). STRONGLY INFERRED link to H1/H2; this harness does not separate them.
- STRONGLY INFERRED from the rows: the server sends set 3154 (the ability presentation bound to the 584 casts) 11 times per template across the six 584 launches, so the 584 casts at 2 m do carry their presentation sequence on the server send. Set 1845 (the aggro cue) is sent once per template, once per combat entry. These are server sends only; what the client plays is not measured here.

## Not tested

Client rendering, animation, FX, sound; any other distance; old-commit comparison (no bisect run); templates other than the three.
