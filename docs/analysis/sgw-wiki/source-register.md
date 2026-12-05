# SGW wiki: source register

> **Type:** Reference (what each source is, where it is kept, and whether it may be imported)
> **Audience:** The owner, the architect, and the import bot's author
> **Last updated:** 2026-12-05
> **Builds on:** [information-architecture.md § 2.9](information-architecture.md#29-source-registration) (the pointer) and [data-provenance-and-credits.md](data-provenance-and-credits.md) (the five provenance fields)

Every source the wiki may draw on is listed once here. The register is the gate between a source and the public wiki: nothing is imported, quoted in bulk or hosted until its row says it may be.

## Rules

- **No client files are rehosted.** No game binary, PAK entry, model, texture, sound or client data file goes into the wiki repo, a page or an attachment. This is the standing rule and D-W7 (screenshots and small icons only, under the fair-use file policy).
- **Transcripts and historical assets get a rights review before any public import.** That covers full dialogue transcripts, recovered NPC workbooks, recordings, screenshots and concept art. The review is recorded in the row's rights tier before its import status changes. The takedown process of launch gate 8 covers what is imported after the review.
- **Hash, not copy.** A source marked *Not hosted: yes* is referenced by its SHA-256 only. The wiki cites the hash and the row, never the content.
- **Historical SGW material is labelled as evidence.** A page built from a row carries the row's state from [information-architecture.md § 2.0](information-architecture.md#20-page-status-labels), so a 2009 artefact is never presented as current behaviour.

## Rights tiers

| Tier | Meaning | Public import allowed? |
|---|---|---|
| **Own work** | Written or made by the project. Text is CC BY-SA 4.0 (D-W23) | Yes, after the page review |
| **Archive, attributed** | Archived SGW Fandom text, importable with attribution (D-W23) | Yes, with attribution, after the review |
| **Client-derived** | Taken from the game client or its data. Screenshots and icons only, reduced, under the fair-use subset (D-W7, R5-6) | Screenshots and icons only; never the data itself. Transcripts are hosted only under D-IA2, as non-free pages ([security-design.md § 10.2](security-design.md#102-legal)) |
| **Rights unknown** | Origin or licence not established | No, until the rights review records a tier |

## The register

*Hashes are pending: each SHA-256 is computed from the file at import, and each entry is then 64 hex characters. The dossier does not record the local paths of the owner's archives; "Where kept" names the store, and the import packet records the path. The count of 23 research revisions is the third review's count, not verified in this repo; correct at import.*

| Item | Where kept | Public or private | Rights tier | Import status | SHA-256 | Not hosted |
|---|---|---|---|---|---|---|
| Research library (one row per item) | Owner's local research store | Private | Rights unknown | Not imported; itemised at import | Pending, per item | Yes |
| Research revision 01 of 23 | Owner's local research store | Private | Rights unknown | Not imported | Pending | Yes |
| Research revision 02 of 23 | Owner's local research store | Private | Rights unknown | Not imported | Pending | Yes |
| Research revision 03 of 23 | Owner's local research store | Private | Rights unknown | Not imported | Pending | Yes |
| Research revision 04 of 23 | Owner's local research store | Private | Rights unknown | Not imported | Pending | Yes |
| Research revision 05 of 23 | Owner's local research store | Private | Rights unknown | Not imported | Pending | Yes |
| Research revision 06 of 23 | Owner's local research store | Private | Rights unknown | Not imported | Pending | Yes |
| Research revision 07 of 23 | Owner's local research store | Private | Rights unknown | Not imported | Pending | Yes |
| Research revision 08 of 23 | Owner's local research store | Private | Rights unknown | Not imported | Pending | Yes |
| Research revision 09 of 23 | Owner's local research store | Private | Rights unknown | Not imported | Pending | Yes |
| Research revision 10 of 23 | Owner's local research store | Private | Rights unknown | Not imported | Pending | Yes |
| Research revision 11 of 23 | Owner's local research store | Private | Rights unknown | Not imported | Pending | Yes |
| Research revision 12 of 23 | Owner's local research store | Private | Rights unknown | Not imported | Pending | Yes |
| Research revision 13 of 23 | Owner's local research store | Private | Rights unknown | Not imported | Pending | Yes |
| Research revision 14 of 23 | Owner's local research store | Private | Rights unknown | Not imported | Pending | Yes |
| Research revision 15 of 23 | Owner's local research store | Private | Rights unknown | Not imported | Pending | Yes |
| Research revision 16 of 23 | Owner's local research store | Private | Rights unknown | Not imported | Pending | Yes |
| Research revision 17 of 23 | Owner's local research store | Private | Rights unknown | Not imported | Pending | Yes |
| Research revision 18 of 23 | Owner's local research store | Private | Rights unknown | Not imported | Pending | Yes |
| Research revision 19 of 23 | Owner's local research store | Private | Rights unknown | Not imported | Pending | Yes |
| Research revision 20 of 23 | Owner's local research store | Private | Rights unknown | Not imported | Pending | Yes |
| Research revision 21 of 23 | Owner's local research store | Private | Rights unknown | Not imported | Pending | Yes |
| Research revision 22 of 23 | Owner's local research store | Private | Rights unknown | Not imported | Pending | Yes |
| Research revision 23 of 23 | Owner's local research store | Private | Rights unknown | Not imported | Pending | Yes |
| Recovered NPC workbooks | Owner's local store | Private | Rights unknown (may hold client-derived data) | Not imported; rights review required | Pending | Yes |
| Interview log, rounds 1, 2, 4, 6, 7, 8 and 9 (one row per round) | This dossier ([interview-log.md](interview-log.md)) | Public once the dossier is published | Own work | Text is in the dossier; no import needed | Pending | No |
| Recordings | Owner's local store | Private | Rights unknown | Not imported; rights review required | Pending | Yes |
| Screenshots | Owner's local store, captured from the client | Private | Client-derived | Not imported; reduced fair-use subset only, after review | Pending | Yes, except the reduced subset |
| Concept art | Owner's local store | Private | Rights unknown | Not imported; rights review required | Pending | Yes |
| Dialogue transcripts (for `Transcript:`) | Generated by the import bot from the dialogue data | Private until reviewed | Client-derived | Not imported; the rights review is recorded here before any public import, and the takedown process (launch gate 8) applies | Pending | No, after review (D-IA2) |

Interview rounds 3 and 5 have no table of their own: round 8 closed them ([interview-log.md § Round 8](interview-log.md#round-8-every-open-decision-2026-12-05)).
