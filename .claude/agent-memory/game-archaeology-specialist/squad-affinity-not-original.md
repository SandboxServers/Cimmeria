---
name: squad-affinity-not-original
description: cell-cover squad_affinity term (0.2 per ally within 2 u) has no counterpart in the original six GM cover weights; RECONSTRUCTED (NA22), D-NM45 item O-12
metadata:
  type: project
---

The cover scorer's `squad_affinity_penalty_per_ally` / `SQUAD_AFFINITY_RADIUS` (crates/cell-cover scoring.rs) is a Cimmeria addition (NA22), not original. The original GM hooks `ChangeCoverWeight` 0x00c87430 and `ChangeCoverStanceWeight` 0x00c87d00 expose exactly six weights (distance, def-cover, off-cover, move, cross-path, cover), none an ally term. The "allies" set is every reservation holder of any faction.

**Why:** the code comment "Defaults from the V5 RE notes" makes the seventh field look recovered; NM-H04c (2026-12-01) found it is not.

**How to apply:** the only data-supported "two NPCs take different positions" rule is SGWCoverSet slot exclusivity. Treat any spread or group positioning as RECONSTRUCTED and owner-gated (D-NM45). Spec: docs/analysis/npc-combat-master/re/group-tactics-spec.md. Related: [[remote-yaw-filter-sgw-avatar]].
