# Otavelle-owned catalogue

The JSON files in this folder are Otavelle's own local catalogue data. They are loaded by the new frontend and are kept separate by content type.

## Files
- `anime.json`: anime series.
- `movies.json`: anime movies.

## Rules
1. Do not use AniList or another third-party anime catalogue API.
2. Do not bulk-copy or scrape another site's catalogue.
3. Verify factual information against reliable sources and record provenance in each entry.
4. Write descriptions in original wording; do not copy protected synopsis text.
5. Use artwork only when created by Otavelle, licensed, public domain, or supported by documented permission. A temporary third-party poster reference may be displayed only when explicitly approved by the project owner; it must be externally hosted and clearly marked as having unverified usage rights.
6. Do not host or stream copyrighted episodes or films.
7. Never invent episode totals. Leave unknown values as `null`.
8. Keep anime series and movies in separate files and sections. They may be combined only in the user's overall journey.
9. Manga is outside Version 1.

Artwork with unclear rights normally remains unpublished. If the project owner explicitly approves a temporary third-party poster reference, keep it externally hosted, record its source, and set `artwork.status` to `third_party_poster_reference` with `license` set to `Third-party artwork; usage rights not verified`. This status is not a licence or evidence of permission. Do not download or rehost that artwork. Otherwise, the interface displays an Otavelle star placeholder rather than a broken or unlicensed poster.

The frontend currently uses browser-local progress as a temporary prototype. The independent backend, database, and secure account system will be introduced in a later stage; no cloud sync or account login is claimed by this frontend.
