# SGW wiki: game-data provenance and credits

> **Type:** Reference (basis for the wiki's "Data sources" and credits pages)
> **Audience:** Wiki editors, the import bot's author, anyone writing credits
> **Last updated:** 2026-12-05 (main at `2019922fe`)
> **Method:** A read-only Python comparison of the Project Giza dump (`deprecated/db-monolithic-sql/db-deprecated/resources.sql`), today's seed (`db/resources/**/*.sql`) and the ZIP central directories of `data/cache/*.pak`. The script is kept out of the repo; the method is below so anyone can rerun it.

The owner asked for this so the wiki gives Project Giza credit for exactly what they contributed. It is not a judgement of their work.

## 1. What the client receives

| Fact | Evidence | Confidence |
|---|---|---|
| The cooked data the client caches (texts, items, abilities, missions, dialogs, effects and the rest) is served from the 21 PAK files in `data/cache/`, as they are. Cimmeria does not cook PAKs. | [cooked-data-pak-format.md § What Is Actually Committed](../../engine/cooked-data-pak-format.md#what-is-actually-committed-to-datacache); `crates/base-session/src/base/cooked_data.rs` | high |
| 17 of the 21 PAKs are CME's QA-build cook (ZIP entries dated 2008-12-11), untouched. 3 merge the QA build with the Server Build PAKs that came with the C++ server source, re-packed by Cimmeria in 2026-03. 1 (`CookedBehaviorEvents.pak`) is an empty community stub. | same document, ZIP-timestamp table | high |

So the content and IDs the client gets back are **CME's own cooked data**. Giza's database is what the *server* reasons with.

## 2. Where the Giza dump's rows came from

The dump holds 112,626 rows in 64 tables.

| Source | Tables | Rows | Share | Confidence |
|---|--:|--:|--:|---|
| **Decoded from the client's cooked PAKs.** Texts, items, abilities, missions with their steps, tasks and objectives, dialogs with screens and buttons, effects, Kismet sequences and event sets, blueprints, worlds, stargates, disciplines, error texts and others | 30 | 96,238 | 85.4% | high that each table mirrors a PAK category (row counts match entry counts: abilities 1,886, items 6,059, missions 1,040, effects 3,216, texts 29,126; child tables match the PAK XML elements `Steps`, `Tasks`, `Objectives`, `Screens`, `Buttons`). Field values were **not** compared one by one. |
| **Probably also from the PAKs.** Speakers, dialog sets, effect name-value pairs | 3 | 1,797 | 1.6% | medium |
| **Extracted from the client's UE3 art packages.** Static and skeletal meshes, body components and their visuals, body sets. Rows are named by package path (for example `BS_Asgard.BS_Asgard`) | 5 | 13,305 | 11.8% | medium (inferred from the naming; the extractor was not found) |
| **Reconstructed server-side data the client never shipped.** Spawn list 167, entity templates 153, trainer abilities 169, archetype ability tree 169, point sets and points 177, generic and ring-transport regions 56, character-creation rows 47, monikers 53, loot, item lists, respawners, mission rewards, ability sets | 24 | 1,040 | 0.9% | high that the client has no source for these |
| Cache bookkeeping (`resource_types`, `resource_versions`) | 2 | 246 | 0.2% | high |

Giza also has a few rows beyond the PAKs: 6 more dialogs than `CookedDataDialogs.pak` (5,411 vs 5,405) and 2 more error texts than `ErrorStrings.pak` (218 vs 216; ids 20001 and 20002). *High (counts).*

What Giza could not have: CME's server database. The links between data (which ability plays which event set, NPC kits, spawns, weapon bindings, loot) were thin in their seed. For example it had 35 ability-to-event-set links, and Cimmeria has added about 220 more in labelled tiers. *High (project docs and memory).*

## 3. What Cimmeria changed since taking over (2026-03-02 split, commit `4b8dea9f2`)

Today's seed holds 133,383 rows.

| Group | Rows | Share of today | Confidence |
|---|--:|--:|---|
| Giza rows unchanged | 111,805 | 83.8% | medium (see method caveats) |
| Giza rows edited by Cimmeria (largest: abilities 228, effects 177, ability tree 136, trainer abilities 75) | 702 | 0.5% | medium |
| Giza rows removed (mostly a rebuilt `char_creation_abilities` and 60 dialog buttons) | 119 | n/a | medium |
| New rows in Giza's tables (largest: spawn list 631, effect name-value pairs 608, entity templates 406, ability tree 303, trainer abilities 276) | 2,916 | 2.2% | medium |
| Rows in 19 tables Giza never had (largest: cover nodes 10,348; content-engine chains, triggers, conditions and actions about 6,000; cover sets 1,245) | 17,960 | 13.5% | high |

## 4. Credit line for the wiki

> Game data decoded from CME's cooked client data and partly reconstructed by **Project Giza**; extended and corrected by **Cimmeria**. The cooked data files the game client caches are CME's own 2008 cook; the import bot will compare the server's values with them field by field, and a page says a value matches only where that field is marked `matched` (not yet done for any table).

What the credits page should say Giza did:

1. Decoded CME's cooked XML into a working relational schema: about 98,000 rows in 33 tables. Every server system that reasons about abilities, items, missions and dialogs stands on this.
2. Extracted about 13,000 art-registry rows from the client's packages, which NPC and item appearance depend on.
3. Rebuilt about 1,000 rows of server-only data (spawns, NPC templates, trainers, the ability tree, character creation) with no client source to copy. Small in volume, and the only part that required design guesswork.

## 5. What this means for wiki pages

*Revised 2026-12-05 after the [design review](design-review.md).* An earlier version said a page generated from a PAK-mirrored table "is CME's shipped content". That overclaimed: § 2 matched tables to PAK categories by row count, not field by field, Cimmeria has since edited 702 Giza rows (§ 3), the match keyed on a first column that is not always unique, and floats were normalised. A table that mirrors a PAK category can still hold values that differ from the PAK.

Provenance is therefore not one label but five fields, recorded per record and, where a value was edited, per field:

| Field | Values | Example |
|---|---|---|
| **Origin** | `CME` / `Giza` / `Cimmeria` | An ability's damage edited by Cimmeria: origin `Cimmeria` for that field, `CME` for its name |
| **Evidence** | PAK entry (file and entry name), SQL key at a commit, binary observation (address), test (name) | `CookedDataAbilities.pak:1234.xml`; `db/resources/...sql` at `abc1234` |
| **Verification** | `matched` (the value was compared with the evidence and agrees) / `inferred` (the table matches, the value was not compared) / `unresolved` | Everything in § 2 today is `inferred` until the import bot compares values with the PAK entries |
| **Applicability** | Client build, server release, content revision | QA client 2008-12-11; Cimmeria release; seed commit |
| **Playability** | The S8 states ([repo-slimming.md § 5](repo-slimming.md#5-order-of-work)): `defined` / `implemented` / `tested` / `released` / `deployed` / `observed in play`; present in the client files is `defined` | Present in the PAKs is not playable; implemented on `main` is not deployed |

Rules for pages:

- The import bot compares each generated value with its PAK entry where one exists, and writes `matched` only when they agree. A mismatch marks the field `Cimmeria` or `unresolved`, never `CME`.
- A page may say a value "matches CME's cooked client data" only for `matched` fields. It never says "original", "retail" or "2009".
- History pages keep three separate states that the playability field alone does not cover: **present in the client files**, **playable in the 2009 beta** (only with an archive source), and **cut** (in the files, with evidence it never shipped).
- The import bot writes all five fields with every generated block, so the label follows the data rather than an editor's memory; the "why this value?" panel ([design-review.md § 3](design-review.md#3-what-the-review-added)) reads them.

## Method and caveats

- Rows were parsed from `INSERT ... VALUES` statements (quote-aware). Floats were normalised (`1.646` and `1.64600003` compare equal); whitespace collapsed.
- Rows were matched on each table's **first column** and compared on the columns both versions share. Where the first column is not unique, the split between "edited" and "added" can be off; the totals are not affected. New columns Cimmeria added (for example `move_speed`, `use_cover` on entity templates) do not count as edits.
- PAK entry counts exclude the `MetaData` entry.
- The source classification (section 2) is per table, by matching the table to a PAK category and its XML element names. It was not checked row by row.
