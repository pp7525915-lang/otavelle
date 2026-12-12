# Otavelle

**Your Journey. Your Worlds. Your Story.**

Otavelle is being rebuilt as an independent anime and anime-movie journey platform. The visual identity stays dark and cosmic: deep navy, purple, blue and pink, with the existing star mark.

## Version 1
- Anime series and anime movies in separate catalogue sections.
- One combined personal journey.
- Search and watch statuses: Plan to Watch, Watching, Completed, On Hold and Dropped.
- Anime and movie detail pages with poster-ready artwork fields and optional verified information (year, format, genres, studio and duration).
- Visual episode-number picker: tap numbers to mark episodes watched or unwatched; expand the displayed range up to 2,000.
- Keep the quick action to mark episodes 1 through a chosen number as watched.
- Season-aware catalogue support: each season can have its own title, poster, episode count and separately saved watch progress.
- Artwork URLs are displayed only when the catalogue record supplies them; placeholders remain when no rights-cleared image is available.
- Episode progress and status remain in the current browser's local storage; cloud accounts and cross-device sync are not implemented.
- Mobile-first responsive interface.

Manga is not part of Version 1.

## Architecture (rebuild)
- `index.html`: semantic application shell.
- `assets/css/styles.css`: visual system and responsive layout.
- `assets/js/app.js`: navigation, catalogue loading and prototype progress.
- `catalogue/anime.json` and `catalogue/movies.json`: Otavelle-owned data files.

The current branch is a frontend foundation. Progress is temporarily stored in this browser only. It is not a user account or cloud backup. The next stage will introduce the independently operated backend, database and secure account system before enabling cross-device sync.

## Data and rights principles
- No AniList or third-party anime catalogue API.
- Keep series and films separate; combine them only in My Journey.
- Never guess episode totals or copy protected synopsis text.
- Only use artwork created by Otavelle, licensed, public domain or explicitly permitted.
- Do not host or stream copyrighted episodes or films.
- Keep source and artwork-rights provenance with catalogue records.

## Local preview
Serve this folder with any static HTTP server (for example, `python -m http.server 8000`) and open the local address. Catalogue JSON is fetched as files, so opening `index.html` directly with a file URL may not work.
