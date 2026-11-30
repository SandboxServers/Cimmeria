# Id-block check for the contract C3 seed blocks

Evidence class: CURRENT CIMMERIA IMPLEMENTATION (seed SQL and Rust source read with `git show`). Status label: Not tested. TEST ONLY / NOT TESTED LIVE. This is a static read of tracked files; it says nothing about the running server.

## Result

No collision. Every C3 block (event sets and sequences, packets NM-D13 to NM-E15) is `free` on every ref checked. The nearest used ids are event sets 1614 and sequences 3124 (`db/resources/Events/Seed/creature_v2_events.sql`, existing rows), one below the first block of NM-D13 (1615 and 3125). Those rows are not in any C3 block, so nothing is reported to the architect.

## Refs and SHAs checked

| Ref | SHA (short or full) |
|---|---|
| `HEAD` (worktree `nm-c02`, branch `npc-combat-master/NM-C02`) | `db93bfe4158ef3370b809e636eef7593528296c3` |
| `origin/main` | `db93bfe4158ef3370b809e636eef7593528296c3` (same as HEAD) |
| `npc-combat-master/a1-integration` | `2a3a67f60` |
| `npc-combat-master/a2-integration` | `4ab549d29` |
| `npc-combat-master/b1-integration` | `f87ea0a5e` |
| `npc-combat-master/c1-integration` | `e8e74b6f7` |
| `npc-combat-master/d1-integration` | `be308744b` |
| `npc-combat-master/f1-integration` | `d234db0c7` |
| `npc-combat-master/wave1-integration` | `ef8666eff` |

The list came from `git for-each-ref --format='%(refname:short)' 'refs/heads/npc-combat-master/*-integration'`, which returned these seven branches (no e3, v3 or k1a integration branch existed at the time of the check).

The scan parsed 6763 `INSERT INTO` rows of the four tables per ref (the same count on every ref checked), from the tracked `.sql` files under `db/resources/` and `db/sgw/`.

## Schema check (columns used)

Verified against `db/resources/Events/Tables/*.sql` on HEAD before the scan:

- `event_sets (event_set_id integer, name)`: event set id is `event_set_id`.
- `event_sets_sequences (event_set_id integer, sequence_id integer)`: both columns are ids.
- `sequences (sequence_id integer, event_id, kismet_script_name)`: sequence id is `sequence_id`.
- `sequences_nvp (sequence_id integer, name, value)`: no event-set column.

The seed rows use the same shapes (`INSERT INTO event_sets (event_set_id, name) VALUES (...)`, etc.).

## Ranges

- Event sets: C3 blocks cover 1615-1699. Used on HEAD: 1600 (`scavdog_events.sql`) and 1610-1614 (`creature_v2_events.sql`). None in 1615-1699.
- Sequences: C3 blocks cover 3125-3299 (NM-D18 from 3200 included). Used on HEAD: 3100 (`scavdog_events.sql`) and 3120-3124 (`creature_v2_events.sql`). None in 3125-3299.
- `crates/resources/src/base/sequence_overrides.rs` (identical on HEAD, d1, f1 and wave1): literal ids 3030-3034, 3100, 3120-3124, 10187, 10188, plus the computed 10189 + 2n + (event_id - 8000) ids. Only 3100 and 3120-3124 are near the C3 blocks, and none is inside 3125-3299.
- Seed sequence ids on HEAD reach 10206 (`debug_area_ring_events.sql`); event set ids reach 13818. Both are outside the C3 blocks.

## Command (PowerShell, run from the worktree)

This is the scan that was run (PowerShell, from the worktree). It parses ids with a regex; it does not grep numbers. The run printed the status per block and ref. Its summary column printed `System.Object[]` instead of the range (a formatting slip in that column only); the status column came from the same comparison, and a second query on HEAD confirmed it (`HEAD rows in C3 ranges: 0`; `origin/main` also 0).

```powershell
$refs = @('HEAD','origin/main') + @(git for-each-ref --format='%(refname:short)' 'refs/heads/npc-combat-master/*-integration')
$rx = '^INSERT INTO (?:public\.)?(event_sets|sequences|event_sets_sequences|sequences_nvp) \(([^)]*)\) VALUES \((\d+)(?:,\s*(\d+))?'
$rows = New-Object System.Collections.Generic.List[object]
foreach ($r in $refs) {
  $files = git ls-tree -r --name-only $r -- db/resources db/sgw | Where-Object { $_ -like '*.sql' }
  foreach ($f in $files) {
    $lines = git show "${r}:$f"
    foreach ($l in $lines) {
      if ($l -match $rx) {
        $t = $Matches[1]
        if ($t -eq 'event_sets') { $rows.Add([pscustomobject]@{ref=$r;file=$f;table=$t;ev=[int]$Matches[3];seq=$null}) }
        elseif ($t -eq 'sequences') { $rows.Add([pscustomobject]@{ref=$r;file=$f;table=$t;ev=$null;seq=[int]$Matches[3]}) }
        elseif ($t -eq 'event_sets_sequences') { $rows.Add([pscustomobject]@{ref=$r;file=$f;table=$t;ev=[int]$Matches[3];seq=[int]$Matches[4]}) }
        else { $rows.Add([pscustomobject]@{ref=$r;file=$f;table=$t;ev=$null;seq=[int]$Matches[3]}) }
      }
    }
  }
}
$blocks = @(
 @('NM-D13',1615,1615,3125,3125),@('NM-D12',1616,1617,3126,3127),@('NM-C13',1618,1623,3128,3133),@('NM-C14',1624,1631,3134,3141),@('NM-D07',1632,1635,3142,3145),@('NM-D08',1636,1639,3146,3149),@('NM-D09',1640,1643,3150,3153),@('NM-D10',1644,1647,3154,3157),@('NM-D15',1648,1651,3158,3161),@('NM-D17',1652,1655,3162,3165),@('NM-D16',1656,1659,3166,3169),@('NM-D18',1660,1669,3200,3299),@('NM-K02',1670,1673,3170,3173),@('NM-K03',1674,1675,3174,3175),@('NM-K04',1676,1677,3176,3177),@('NM-K09',1678,1679,3178,3179),@('NM-E11',1680,1683,3180,3183),@('NM-E12',1684,1687,3184,3187),@('NM-E13',1688,1691,3188,3191),@('NM-E14',1692,1695,3192,3195),@('NM-E15',1696,1699,3196,3199)
)
$out = New-Object System.Collections.Generic.List[string]
foreach ($b in $blocks) {
  foreach ($r in $refs) {
    $hits = @()
    foreach ($x in ($rows | Where-Object { $_.ref -eq $r })) {
      if ($x.ev -ne $null -and $x.ev -ge $b[1] -and $x.ev -le $b[2] -and $x.table -in @('event_sets','event_sets_sequences')) { $hits += "$($x.table) $($x.file) ev=$($x.ev)" }
      if ($x.seq -ne $null -and $x.seq -ge $b[3] -and $x.seq -le $b[4] -and $x.table -in @('sequences','event_sets_sequences','sequences_nvp')) { $hits += "$($x.table) $($x.file) seq=$($x.seq)" }
    }
    $hits = $hits | Sort-Object -Unique
    $out.Add(("{0}|{1}|{2}" -f $b[0], $r, $(if($hits){'collides: ' + ($hits -join '; ')}else{'free'})))
  }
}
$out
foreach ($r in $refs) { git show "${r}:crates/resources/src/base/sequence_overrides.rs" | Select-String 'sequence_id:\s*(\d+)' | ForEach-Object { [int]$_.Matches[0].Groups[1].Value } | Where-Object { $_ -ge 3125 -and $_ -le 3299 } | ForEach-Object { "override collides: $r $_" } }
```

The status is `free` when no seed row of that ref falls in the block and no "override collides" line prints; otherwise `collides: <file> <id>`. NM-C13 re-runs this command at its own start, on the then-current `origin/main` and the integration refs, and records the result in its own report.

Template 1397 and spawn 14365 (NM-D11) are not event-set or sequence ids and are not checked here.

## Per-packet status

| Packet | Event sets | Sequences | HEAD | origin/main | a1 | a2 | b1 | c1 | d1 | f1 | wave1 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| NM-D13 | 1615 | 3125 | free | free | free | free | free | free | free | free | free |
| NM-D12 | 1616-1617 | 3126-3127 | free | free | free | free | free | free | free | free | free |
| NM-C13 | 1618-1623 | 3128-3133 | free | free | free | free | free | free | free | free | free |
| NM-C14 | 1624-1631 | 3134-3141 | free | free | free | free | free | free | free | free | free |
| NM-D07 | 1632-1635 | 3142-3145 | free | free | free | free | free | free | free | free | free |
| NM-D08 | 1636-1639 | 3146-3149 | free | free | free | free | free | free | free | free | free |
| NM-D09 | 1640-1643 | 3150-3153 | free | free | free | free | free | free | free | free | free |
| NM-D10 | 1644-1647 | 3154-3157 | free | free | free | free | free | free | free | free | free |
| NM-D15 | 1648-1651 | 3158-3161 | free | free | free | free | free | free | free | free | free |
| NM-D17 | 1652-1655 | 3162-3165 | free | free | free | free | free | free | free | free | free |
| NM-D16 | 1656-1659 | 3166-3169 | free | free | free | free | free | free | free | free | free |
| NM-D18 | 1660-1669 | 3200-3299 (gate assigns) | free | free | free | free | free | free | free | free | free |
| NM-K02 | 1670-1673 | 3170-3173 | free | free | free | free | free | free | free | free | free |
| NM-K03 | 1674-1675 | 3174-3175 | free | free | free | free | free | free | free | free | free |
| NM-K04 | 1676-1677 | 3176-3177 | free | free | free | free | free | free | free | free | free |
| NM-K09 | 1678-1679 | 3178-3179 | free | free | free | free | free | free | free | free | free |
| NM-E11 | 1680-1683 | 3180-3183 | free | free | free | free | free | free | free | free | free |
| NM-E12 | 1684-1687 | 3184-3187 | free | free | free | free | free | free | free | free | free |
| NM-E13 | 1688-1691 | 3188-3191 | free | free | free | free | free | free | free | free | free |
| NM-E14 | 1692-1695 | 3192-3195 | free | free | free | free | free | free | free | free | free |
| NM-E15 | 1696-1699 | 3196-3199 | free | free | free | free | free | free | free | free | free |

The integration-branch columns are per ref (a1 = `npc-combat-master/a1-integration`, and so on). Every cell is `free`.

## Notes

- NM-C13 re-runs this command at its own start. This file is the record of the run on `db93bfe41` and the integration refs above.
- The check covers the tracked seed `.sql` files only (`db/resources/`, `db/sgw/`) and the override ids in `sequence_overrides.rs`. It does not check unmerged work outside those refs.
- Nearest neighbours to note for the architect: scavdog and creature_v2 rows at event sets 1600 and 1610-1614, and sequences 3100 and 3120-3124. The C3 blocks start directly after them; they are not in the blocks.
