# Otavelle Catalogue Integrity Audit — 21 December 2026

## Scope

Read-only structural audit of the current `main` catalogue files:

- `catalogue/anime.json` — 153 entries
- `catalogue/movies.json` — 259 entries

This report deliberately does not change catalogue records, episode totals, artwork URLs, release states, account data, or watch progress. Findings that require interpretation or external confirmation are recorded for a follow-up fix rather than silently changed.

## Automated integrity checks

| Check | Result |
| --- | --- |
| Anime duplicate IDs | 0 |
| Movie duplicate IDs | 0 |
| Normalized duplicate anime titles | 0 |
| Normalized duplicate movie titles | 1 similar-title pair; reviewed below |
| Anime entries without a top-level poster URL | 0 |
| Movie entries without a top-level poster URL | 0 |

### Similar movie titles are not duplicates

The normalized-title check flags these two entries:

- `The Quintessential Quintuplets∽` (2023) — a two-part TV special adapting omitted stories.
- `The Quintessential Quintuplets＊` (2024) — a separate later TV special.

They have different years, IDs, titles, and descriptions. Keep both; do not deduplicate them.

A poster URL being present in JSON does not prove that the remote image still loads. Network reachability and visual correctness were not tested in this structural pass.

## Findings requiring follow-up

### 1. Main-episode totals include extra-episode rows in season arrays

Three records have a parent `episodes` value that differs from the sum of all season rows because OVA/special rows are included in `seasons`:

| Anime | Parent main-episode count | Sum of season rows | Extra row(s) |
| --- | ---: | ---: | --- |
| 86 EIGHTY-SIX | 23 | 26 | 3 specials/recap episodes |
| Hyouka | 22 | 23 | 1 OVA |
| Durarara!! | 60 | 65 | 5 specials/OVA episodes |

These extras should be reviewed against the existing OVA/special presentation and title-unlock rules. Do not simply add the extra episodes to the main-series total: that could prevent or prematurely grant an Ultimate Title. A follow-up implementation should first confirm the supported extras schema and verify the UI keeps extras outside main-episode completion.

### 2. Series-level release status needs a consistent roll-up rule

Several records have `releaseStatus: "upcoming"` at the series level while one or more season rows are already marked completed. Examples include Frieren: Beyond Journey’s End, Solo Leveling, SPY x FAMILY, JoJo’s Bizarre Adventure, Jujutsu Kaisen, One-Punch Man, and SAKAMOTO DAYS.

Some of these have a future season announced, so this is not automatically a factual error. The catalogue needs an explicit rule for whether the series-level status means “any future season exists,” “the next episode is upcoming,” or “the overall franchise is still ongoing.” Until that rule is agreed, do not mass-rewrite these statuses.

### 3. Pokémon uses season-local episode numbering

The Pokémon entry intentionally starts each season at episode 1. This is appropriate for season-local episode selection and must not be treated as a duplicate or overlapping global episode range. Any cross-season “mark through episode N” control must map the selected season and episode to the correct ordered progress representation; a bare number such as 80 is ambiguous without the season context.

## Checks not claimed by this audit

- No full title-by-title comparison against official episode guides or distributor schedules.
- No verification that every poster URL returns the correct image.
- No full franchise/movie completeness audit.
- No live browser regression test of episode selection, OVA placement, or Ultimate Title unlocking.
- No user account, cloud-sync, Supabase, or watch-progress data was read or modified.

## Recommended follow-up order

1. Review and correct OVA/special separation for 86 EIGHTY-SIX, Hyouka, and Durarara!! without changing main-episode unlock thresholds.
2. Define and test the series-level release-status roll-up rule, then audit all affected entries.
3. Continue the source-backed anime and movie completeness audit in small batches, recording official sources and checking duplicates before each addition.
4. Separately test episode selection and Ultimate Title unlocking in the browser, including season-local Pokémon numbering.

## Validation method

The catalogue JSON files were parsed and checked for duplicate IDs, normalized title collisions, missing poster fields, and season-count arithmetic. The checks were intentionally conservative: they identify review candidates and do not infer that all season rows represent main-series episodes.
