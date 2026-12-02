---
name: organic-binding-registry-c15
description: NM-C03 organic binding registry; C15 name-table sweep recipe; AMBRat attack/hit and Rhinolion hit absent-verified; Lenny test Kismet in KIS-abilities_tests.upk
metadata:
  type: project
---

NM-C03 (2026-11-30) wrote `docs/analysis/npc-combat-master/registry/bindings-organic.md`.

- **C15 sweep recipe that works:** cooked AnimSequence exports are all named `AnimSequence`, so filtering exports by name finds nothing. Scan each package's **name table** (FNames hold the clip names) with `tools/upk_parser.py` `PackageReader(p).parse(); r.names`, over every `.upk/.umap/.u` under `SGWGame` (5,503 files, 0 parse failures, a few minutes), plus raw-byte regex over every member of the 24 `.pak` zips. Also list a package's `Package` imports to rule out an external AnimSet.
- **Absent-verified:** AMBRat attack and hit (only `MOB_AMBRat.upk` and `GLB_Components.upk` name the body; no attack/bite/hit FName); Rhinolion hit (only `MOB-Hit*` hook names). `.pak` hits for Rhinolion are text only.
- **New find:** `KIS-abilities_tests.upk` (4181 exports, 0-based) holds `KIS-test_mob_lenny_attack1` (2107) and `KIS-test_mob_lenny_death` (2108), PlayOneShot 1016 (`AnimationName` decoded `O`) and 1017 (`sDeath`, not a Lenny clip); no `.pak` names them. Treat as 2009 test scaffolding, not a route.
- **Export bases:** NM-C01 `re/oneshot-route.md` and NM-C06 are 1-based (`#N`); NR-05/NR-06/NC-05/Twilla docs are 0-based. Playback nodes 0-based: ScavDog 171, Carnosaur 303, Rhinolion 165, Lenny 342, AMBRat 26.
- No pet (350-353) or child (140/141) template uses an organic body.

Related: [[organic-creature-assets-nr05]], [[npc-hit-sequence-names-nm-c05]], [[twilla-top-tree-nm-d22]].
