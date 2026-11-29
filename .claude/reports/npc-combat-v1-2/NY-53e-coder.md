# NY-53e report

Docs-only audit: docs/analysis/npc-combat-v1-2/worknotes/ny-53e-death-audit.md.

Key finding: death does NOT use the template event set. send_death_sequence hardcodes set 1025 (side_effects.rs:38) -> sequence 2140 (KIS-abilities_human.Death); set 570 would send the same script (seq 1104). No NVPs. Every creature gets an identical packet, so causes are client-side or ordering. Corpse persists to respawn_at (20 s; Horden 30 s), longer than every anim (max Titan 10.97 s): no early despawn.

Causes (see doc section 5): C2 Horden has no anim assets (STRONGLY INFERRED); C3 Titan Death not in tree (STRONGLY INFERRED); C4 whether the generic human Death script reaches the body MOB-Death hook (UNRESOLVED, needs upk graph dump); C5 BSF_InCombat clear re-filters AnimSets before the onSequence (UNRESOLVED, lab beat); C6 early despawn ruled out. Humanoid templates' death anims not extracted (UNRESOLVED).

Proposed NY-53i rows: doc fix, RE dump, lab beat, conditional server reorder in a new file, owner decision for Horden/Titan.

No tests or lane (docs only). Merge ff-only: already up to date. Commit local, not pushed.
