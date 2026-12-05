# Stealth and perception evidence register (NM-H10)

Type: reference. Audience: engineers and campaign packet authors. Companion: [historical-evidence.md](../registry/historical-evidence.md), where every row lives with its C18 class and source (section "Stealth and perception rows (NM-H10)").

## Scope

Stealth, disguise, reveal, perception, hearing, noise, NPC investigation and alert states, the Commando abilities that touch them, and the Suspicious colour. This is an evidence index only. No implementation, no player-stealth design and no packet is proposed.

## Index

| Rows | Items |
|---|---|
| H10-01 to H10-05 | `stealthRating`, `stealthMovement`, `revealRating`, `disguiseRating`, `disguiseDetection` |
| H10-06 | perception (defense QR and check bonuses) |
| H10-07 and H10-08 | Commando abilities (Stealth I and II, Reveal I and IV, Escape) and the other stealth, disguise and reveal abilities |
| H10-09 | `BSF_InStealth` and `EF_RemoveOnStealthZeroed` |
| H10-10 and H10-11 | `hearingRadius` and `onNoise` on the mob interface |
| H10-12 and H10-13 | NPC investigation state and `Entity_Alert` |
| H10-14 | Suspicious (aggression level 2) and its orange colour |
| H10-15 | stealth image `Y-C002` |

## Readings that must not be taken

- Orange is Suspicious, the aggression colour of the health bar and name plate. It is not a stealth warning. The client `Colors` table has five rows and no stealth row.
- The stealth image `Y-C002` is registered by id only. It is in the received evidence package and is never committed to git.
- Every stealth, perception and hearing value stays at CURRENT CIMMERIA IMPLEMENTATION or STRONGLY INFERRED until a C15 search of the client binary or packages is run.

## Open items

- `stealthRating` numbering conflict (NM-H10-OI-1 in the registry): the enumeration gives 46, and the game-data table lists the name beside 83.
- The client search for these names is not run (NM-H10-OI-2).
