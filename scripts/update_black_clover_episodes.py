#!/usr/bin/env python3
"""Refresh Black Clover 2nd Season episode count from its official story listing.

This intentionally reads only the official season-2 story index. It fails closed
if the page format changes, episode numbering is not contiguous, or page numbers
do not align with the known 1st Season ending at Page 170.
"""
from __future__ import annotations

import json
import re
from pathlib import Path
from urllib.request import Request, urlopen

CATALOGUE = Path("catalogue/anime.json")
SOURCE_URL = "https://bclover.jp/story/index.php"
FIRST_SEASON_TOTAL = 170
SEASON_ID = "black-clover-season-2"
EPISODE_PATTERN = re.compile(r"第\s*(\d+)\s*話\s*[（(]\s*ページ\s*(\d+)\s*[）)]")


def fetch_episode_numbers() -> list[int]:
    request = Request(
        SOURCE_URL,
        headers={"User-Agent": "OtavelleEpisodeChecker/1.0 (+https://github.com/pp7525915-lang/otavelle)"},
    )
    with urlopen(request, timeout=30) as response:
        html = response.read().decode("utf-8", errors="replace")

    found = EPISODE_PATTERN.findall(html)
    if not found:
        raise RuntimeError("Official Black Clover story page returned no recognizable episode entries.")

    season_numbers: set[int] = set()
    for season_number, overall_page in found:
        season_number = int(season_number)
        overall_page = int(overall_page)
        if overall_page != FIRST_SEASON_TOTAL + season_number:
            raise RuntimeError(
                f"Unexpected Black Clover numbering: Season 2 episode {season_number} "
                f"maps to Page {overall_page}."
            )
        season_numbers.add(season_number)

    ordered = sorted(season_numbers)
    expected = list(range(1, ordered[-1] + 1))
    if ordered != expected:
        raise RuntimeError(f"Official episode list is not contiguous: {ordered}")
    return ordered


def main() -> None:
    episodes = fetch_episode_numbers()
    data = json.loads(CATALOGUE.read_text(encoding="utf-8"))
    if data.get("catalogueType") != "anime" or not isinstance(data.get("entries"), list):
        raise RuntimeError("Anime catalogue schema is not recognized.")

    anime = next((entry for entry in data["entries"] if entry.get("id") == "local-anime-blackclover"), None)
    if anime is None:
        raise RuntimeError("Black Clover entry is missing from the anime catalogue.")

    seasons = anime.get("seasons")
    if not isinstance(seasons, list):
        raise RuntimeError("Black Clover season list is missing.")

    season = next((entry for entry in seasons if entry.get("id") == SEASON_ID), None)
    if season is None:
        raise RuntimeError("Black Clover Season 2 entry is missing.")

    latest_count = episodes[-1]
    current_count = int(season.get("episodeCount") or 0)
    if latest_count < current_count:
        raise RuntimeError(
            f"Official page reports fewer episodes ({latest_count}) than the catalogue ({current_count}); "
            "refusing to reduce the catalogue."
        )

    season["episodeCount"] = latest_count
    season["releaseStatus"] = "airing"
    anime["episodes"] = FIRST_SEASON_TOTAL + latest_count
    anime["releaseStatus"] = "airing"

    CATALOGUE.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(
        f"Black Clover Season 2: {latest_count} confirmed episodes; "
        f"series total: {anime['episodes']}."
    )


if __name__ == "__main__":
    main()
