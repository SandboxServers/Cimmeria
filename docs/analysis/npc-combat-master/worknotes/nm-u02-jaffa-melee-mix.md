# NM-U02 Jaffa melee mix harness (worknote)

TEST ONLY / NOT TESTED LIVE. No client was run; nothing below is a client-visible claim.

## What was added

`jaffa_melee_casts.rs`: `run` takes a template; `count_sequence` helper plus unit test; `live_db_jaffa_melee_mix_at_2m_per_template` (templates 34, 1380, 1381; 2 m; 30 s). It asserts harness facts only (each template launched; every launch within 4.0 m). No gameplay code changed (CURRENT CIMMERIA IMPLEMENTATION measured as is).

## Measured rows (CURRENT CIMMERIA IMPLEMENTATION, server-side, TEST ONLY)

```
NM-U02 template=34 launches_710=1 launches_584=6 first=710 seq1845=0 seq3154=0 max_dist=2.00
NM-U02 template=1380 launches_710=1 launches_584=6 first=710 seq1845=0 seq3154=0 max_dist=2.00
NM-U02 template=1381 launches_710=1 launches_584=6 first=710 seq1845=0 seq3154=0 max_dist=2.00
```

Launch list for each: 710 once, then 584 six times, all at 2.00 m.

## Reading

- All three templates behave identically at 2 m: one staff melee launch (710), then ranged 584 repeatedly inside melee reach while 710 cools (the D-NC4 fall-through, class (a)). STRONGLY INFERRED link to H1/H2; this harness does not separate them.
- seq1845 and seq3154 counted 0 in this harness, although 584 launched six times. The existing test asserts 584 sends carry a nonzero sequence, so the sequence ids those casts use were not 1845/3154 here. UNRESOLVED which ids; not investigated (out of scope).

## Not tested

Client rendering, animation, FX, sound; any other distance; old-commit comparison (no bisect run); templates other than the three.