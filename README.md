# Otavelle

**Your Journey. Your Worlds. Your Story.**

Otavelle is a personal watch-journey platform for **anime series and anime films**.

## Version 1 scope
- Anime series, including episode-by-episode watch progress.
- Anime films only (not live-action films).
- Personal library, watch statuses, and journey statistics.
- Responsive desktop and mobile experience.

**Manga is intentionally out of scope for Version 1.** It may be considered in a later phase.

## Current prototype
The first foundation is a static, responsive HTML prototype in `index.html`. It includes:
- Home dashboard and Anime / Anime Movies / My Journey navigation.
- Sample titles to demonstrate the layout.
- Search and status filtering.
- Episode progress controls for anime and watched status for films.
- Browser-local storage for prototype progress.

The displayed catalogue is sample data, not a complete catalogue. No external catalogue API, account system, or cloud sync is connected yet. Those will be added in later development steps with careful data deduplication and reliable episode counts.

## Development principles
- Keep anime series and anime films distinct, while combining them in the overall journey.
- Never invent episode totals when reliable data is unavailable.
- Do not host or stream copyrighted episodes or films.
- Prioritize accessibility, mobile usability, data safety, and maintainable code.
