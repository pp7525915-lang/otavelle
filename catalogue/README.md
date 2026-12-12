# Otavelle-owned catalogue

These files are the beginning of Otavelle's independent catalogue. They are intentionally separate from the website prototype until the data model has been reviewed.

## Files

- `anime.json`: anime series and their seasons, arcs, and episodes.
- `movies.json`: anime films.

## Entry format

Each entry should use a stable Otavelle ID (for example, `one-piece`) and include:

- `title`: display title.
- `alternateTitles`: verified alternate titles, if useful.
- `franchiseId`: stable franchise ID, or `null`.
- `description`: original wording written for Otavelle.
- `seasons`: anime seasons; each season can contain arcs and episode-number records.
- `sources`: factual sources used to verify the entry.
- `artwork`: rights and provenance information. The website displays `artwork.url` only when `status` is `original`, `licensed`, or `permission_granted`. Record the creator, licence, source URL, and permission evidence; otherwise leave the URL absent.
- `verificationStatus`: `pending`, `verified`, or `needs_review`.

## Data and rights rules

1. Do not connect to AniList or another external catalogue API.
2. Do not bulk-copy or scrape another site's catalogue.
3. Verify factual information against reliable sources and record the source and date checked.
4. Write descriptions in our own words; do not copy synopsis text.
5. Use only artwork made by Otavelle, licensed for this use, in the public domain, or used with documented permission.
6. Do not store, host, or distribute copyrighted episodes or films.
7. If a fact or artwork's rights are uncertain, leave it pending and do not publish it.
8. Never invent episode counts. Use `null` until verified.

## Example entry shape

This is a structural example only, not a verified title record:

```json
{
  "id": "example-series",
  "title": "Example Series",
  "alternateTitles": [],
  "franchiseId": null,
  "description": "",
  "seasons": [
    {
      "id": "example-series-season-1",
      "name": "Season 1",
      "arcs": [],
      "episodes": {
        "count": null,
        "numbers": []
      }
    }
  ],
  "sources": [],
  "artwork": {
    "status": "not_used",
    "creator": null,
    "license": null,
    "sourceUrl": null,
    "permissionEvidence": null
  },
  "verificationStatus": "pending",
  "lastVerified": null
}
```

The website loads these two static JSON files directly and keeps anime and movie entries in separate collections. This is a local-file workflow, not a third-party catalogue API. Existing watch progress is stored separately in the browser and is retained when catalogue entries keep their stable IDs.

Artwork is intentionally pending until rights are documented. A missing poster is shown as an Otavelle-styled placeholder rather than a broken image. We will add real artwork only when it is original, licensed, public domain, or permission is documented.
