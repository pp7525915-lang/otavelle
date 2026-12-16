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
- Signed-in watch progress and statuses are backed up to the user's private Otavelle account; guest progress remains in this browser until sign-in.
- Mobile-first responsive interface.

Manga is not part of Version 1.

## Architecture (rebuild)
- `index.html`: semantic application shell.
- `assets/css/styles.css`: visual system and responsive layout.
- `assets/js/app.js`: navigation, catalogue loading and prototype progress.
- `catalogue/anime.json` and `catalogue/movies.json`: Otavelle-owned data files.
- Supabase Auth, a private `profiles` table and a row-secured `user_collections` table provide account identity, profile sync and collection backup.

## Data and rights principles
- No AniList or third-party anime catalogue API.
- Keep series and films separate; combine them only in My Journey.
- Never guess episode totals or copy protected synopsis text.
- Only use artwork created by Otavelle, licensed, public domain or explicitly permitted.
- Do not host or stream copyrighted episodes or films.
- Keep source and artwork-rights provenance with catalogue records.

## Local preview
Serve this folder with any static HTTP server (for example, `python -m http.server 8000`) and open the local address. Catalogue JSON is fetched as files, so opening `index.html` directly with a file URL may not work.

## Secure account foundation
The account interface supports email/password registration, email or username sign-in, email verification, password reset and sign-out. The Supabase project and `public.profiles` table are provisioned; Row Level Security is enabled and the username-login Edge Function is deployed. Existing `otavelle-v2-progress` and `otavelle-v2-profile` browser data are not modified by authentication.

Before opening registration to users:
1. In Supabase Authentication URL Configuration, set the Site URL to `https://pp7525915-lang.github.io/otavelle/` and add that exact URL to the Redirect URLs allow list.
2. Ensure email confirmations are enabled and configure the confirmation and password-recovery email templates to redirect back to the Otavelle site.
3. Test a new account with an email address you control, verify it, and test both email and username sign-in plus password recovery.

The username-login Edge Function resolves usernames server-side and does not return private email addresses. The service-role key is used only in the Edge Function environment and must never be placed in website files. This first stage does not upload or sync watch progress; cloud backup will be a separate migration with an explicit local-to-cloud import flow.


## Account profile sync (Phase 1)

Signed-in users have their profile details synced through the row-secured `public.profiles` row: display name, bio, profile icon, favourite anime ID, and up to three equipped anime titles. The username shown in the account identity is read from the protected profile row.

The browser can only read and update the authenticated user's own profile. The private email field is not selected by the profile UI. Existing local profile data is used to seed an empty cloud profile on first sign-in; an already-populated cloud profile is restored to the device.

The initial profile-sync phase left anime/movie watch progress in browser storage. The account collection backup added in Phase 2 below now imports and syncs `otavelle-v2-progress` for signed-in users.


## Account collection backup (Phase 2)

Signed-in users' anime and movie statuses, watched episode numbers and season-level progress are stored in `public.user_collections`, separately from their profile. Row Level Security restricts each row to its owning authenticated user. The app imports the current browser collection when an account has no cloud collection yet, then restores and merges local episode progress on later sign-ins. Collection changes are automatically backed up after edits. Guest collections remain local until the user signs in.

If a user has cleared browser storage before cloud backup was enabled, the deleted local data cannot be reconstructed by this feature. Once cloud backup is active, clearing browser storage or changing devices will no longer erase the account's cloud copy.
