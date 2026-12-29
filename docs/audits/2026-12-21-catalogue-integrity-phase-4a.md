# Otavelle Catalogue Integrity Audit — Phase 4A

**Audit date:** 2026-12-21  
**Baseline:** `main` at `fa0fdb4c7633424f268a2c7f7cd646b24cc1e055`  
**Scope:** Anime and anime movies only. Manga is out of launch scope.

## 1. Structural baseline

| Check | Result |
|---|---:|
| Anime entries | 153 |
| Movie entries | 259 |
| Duplicate anime IDs | 0 |
| Duplicate movie IDs | 0 |
| Exact duplicate anime titles (case/whitespace normalized) | 0 |
| Exact duplicate movie titles (case/whitespace normalized) | 0 |
| Anime entries without a top-level poster URL | 0 |
| Movie entries without a top-level poster URL | 0 |
| Anime entries without a source list | 0 |
| Movie entries without a source list | 0 |

Poster presence is a structural check only. It does **not** prove that every remote image URL still loads or that the artwork is correctly matched.

## 2. Verification metadata

| Catalogue | Verified | Partially verified | Officially announced |
|---|---:|---:|---:|
| Anime | 134 | 19 | 0 |
| Movies | 141 | 112 | 6 |

The 19 partially verified anime and 112 partially verified movies remain priority targets for field-by-field source review. Having a source URL in a record is not the same as confirming every field against that source.

## 3. Episode-count reconciliation queue

A first-pass comparison of each series-level `episodes` value against released, non-extra season counts identified these 11 entries. The differences appear to coincide with OVA/special material in several records, but each must be checked against its source and the intended meaning of the series-level field before editing.

| Anime | Series-level count | Released non-extra season sum | Difference |
|---|---:|---:|---:|
| Gintama | 369 | 367 | 2 |
| My Hero Academia | 171 | 170 | 1 |
| Attack on Titan | 89 | 87 | 2 |
| Haikyu!! | 90 | 85 | 5 |
| Tokyo Ghoul | 50 | 48 | 2 |
| Code Geass | 67 | 62 | 5 |
| Your Lie in April | 23 | 22 | 1 |
| Mob Psycho 100 | 39 | 37 | 2 |
| Dr. STONE | 95 | 94 | 1 |
| Bungo Stray Dogs | 61 | 60 | 1 |
| The Irregular at Magic High School | 53 | 52 | 1 |

**Required rule:** keep OVAs, specials, recap episodes, and other extras separate from main-season completion and title-unlock calculations. Do not silently delete them or fold them into the main-season count. Confirm the app's use of the top-level `episodes` field before changing it.

Some existing records already model extras explicitly (for example, Hyouka, Durarara!!, and 86 EIGHTY-SIX). These are not automatically count errors: their extra rows must remain excluded from main-season totals.

Pokémon is intentionally excluded from the sequential-season-start check because its season episode numbers restart locally. Do not apply One Piece-style continuous numbering to Pokémon seasons.

## 4. Release-status semantics

Series-level `releaseStatus` can describe a franchise with future announced content even when all currently released seasons are complete. Examples include Frieren and SPY x FAMILY. Do not change a series-level status solely because all currently released seasons are complete; check the official announcement and preserve the distinction between released seasons and upcoming seasons.

Current official references checked during this pass:
- Frieren official anime coverage: https://frieren-anime.jp/
- SPY x FAMILY official TV series page: https://spy-family.net/tvseries/

## 5. Existing open PR review — do not merge blindly

### PR #33 — Show full verified episode lists and support season-ready tracking
The PR is based on an older implementation. Its diff reintroduces the configurable 12-episode fallback and range UI that the current `main` implementation has since replaced with a complete list when a verified count exists. Treat this PR as stale/superseded; do not merge it over current `main`.

### PR #184 — Make selecting an episode mark all previous episodes watched
The proposed handler calls `markAnimeWatchedUpTo(item, number)` even when the clicked button belongs to a season-specific picker. That helper interprets the number as a series-wide episode number. For example, clicking episode 3 in a later season could mark episodes 1–3 of the series instead of the intended episodes in that season. This is a progress-integrity risk; fix and test season-local behavior before considering merge.

Avatar PRs #155 and #159 are outside this catalogue audit and remain untouched.

## 6. Safety and next audit work

- This PR adds this audit report only.
- No anime/movie catalogue records, IDs, episode counts, posters, unlock mappings, account data, or watch progress are modified.
- No catalogue entries are removed.
- No live browser/account-progress test is claimed.
- No merge is performed by this audit PR.

### Next phase
1. Verify the 11 episode-count reconciliation entries against official episode listings and define the exact main-season vs extras rule.
2. Review the 19 partially verified anime records field by field.
3. Review the 112 partially verified movie records field by field, including franchise association and duplicate checks across alternate titles.
4. Verify all release-status and upcoming-content claims against official announcements.
5. Check remote poster URLs for actual loadability and correct artwork match.
6. Only then prepare narrow catalogue correction PRs with source links and validation results.

**Audit conclusion:** the catalogue passes the basic structural checks above, but it is not yet fully internet-verified. This report deliberately records the remaining work instead of claiming that all 412 entries have been independently confirmed.
