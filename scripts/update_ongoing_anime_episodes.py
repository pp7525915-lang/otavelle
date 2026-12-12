#!/usr/bin/env python3
"""Refresh ongoing anime episode counts from their official story indexes.

The checker deliberately uses only official episode pages, validates contiguous
season numbering, and refuses to reduce any existing episode total.
"""
from __future__ import annotations

import json
import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.request import Request, urlopen

CATALOGUE = Path("catalogue/anime.json")
USER_AGENT = "OtavelleEpisodeChecker/1.0 (+https://github.com/pp7525915-lang/otavelle)"
BLACK_CLOVER_URL = "https://bclover.jp/story/index.php"
JOJO_SBR_URL = "https://jojo-portal.com/en/anime/sbr/story/"
BLACK_CLOVER_FIRST_SEASON_TOTAL = 170
JOJO_PRE_SBR_TOTAL = 190


def fetch_html(url: str) -> str:
    request = Request(url, headers={"User-Agent": USER_AGENT})
    with urlopen(request, timeout=30) as response:
        return response.read().decode("utf-8", errors="replace")


def validate_contiguous(numbers: set[int], label: str) -> list[int]:
    if not numbers:
        raise RuntimeError(f"Official {label} page returned no recognizable episode entries.")
    ordered = sorted(numbers)
    expected = list(range(1, ordered[-1] + 1))
    if ordered != expected:
        raise RuntimeError(f"Official {label} episode list is not contiguous: {ordered}")
    return ordered


def fetch_black_clover_episode_numbers() -> list[int]:
    html = fetch_html(BLACK_CLOVER_URL)
    found = re.findall(r"第\s*(\d+)\s*話\s*[（(]\s*ページ\s*(\d+)\s*[）)]", html)
    numbers: set[int] = set()
    for season_number, overall_page in found:
        season_number = int(season_number)
        overall_page = int(overall_page)
        if overall_page != BLACK_CLOVER_FIRST_SEASON_TOTAL + season_number:
            raise RuntimeError(
                f"Unexpected Black Clover numbering: Season 2 episode {season_number} "
                f"maps to Page {overall_page}."
            )
        numbers.add(season_number)
    return validate_contiguous(numbers, "Black Clover Season 2")


class VisibleText(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.parts: list[str] = []

    def handle_data(self, data: str) -> None:
        text = " ".join(data.split())
        if text:
            self.parts.append(text)


def fetch_jojo_sbr_episode_numbers() -> list[int]:
    parser = VisibleText()
    parser.feed(fetch_html(JOJO_SBR_URL))
    visible_text = "\n".join(parser.parts)
    # The official page labels each episode with #01, #02, ... and may repeat
    # the number in the Japanese/English headings; a set safely deduplicates it.
    found = re.findall(r"^#\s*0?(\d{1,2})$", visible_text, flags=re.MULTILINE)
    numbers = {int(number) for number in found}
    return validate_contiguous(numbers, "JoJo Steel Ball Run")


def update_season(anime: dict, season_id: str, latest_count: int, label: str) -> None:
    seasons = anime.get("seasons")
    if not isinstance(seasons, list):
        raise RuntimeError(f"{label} season list is missing.")
    season = next((entry for entry in seasons if entry.get("id") == season_id), None)
    if season is None:
        raise RuntimeError(f"{label} season entry is missing.")
    current_count = int(season.get("episodeCount") or 0)
    if latest_count < current_count:
        raise RuntimeError(
            f"Official page reports fewer episodes ({latest_count}) than the catalogue "
            f"({current_count}) for {label}; refusing to reduce the catalogue."
        )
    season["episodeCount"] = latest_count


def main() -> None:
    data = json.loads(CATALOGUE.read_text(encoding="utf-8"))
    if data.get("catalogueType") != "anime" or not isinstance(data.get("entries"), list):
        raise RuntimeError("Anime catalogue schema is not recognized.")

    black_clover = next(
        (entry for entry in data["entries"] if entry.get("id") == "local-anime-blackclover"), None
    )
    jojo = next(
        (entry for entry in data["entries"] if entry.get("id") == "local-anime-jojosbizarreadventure"), None
    )
    if black_clover is None or jojo is None:
        raise RuntimeError("An automatically tracked anime entry is missing.")

    black_clover_numbers = fetch_black_clover_episode_numbers()
    black_clover_count = black_clover_numbers[-1]
    update_season(
        black_clover,
        "black-clover-season-2",
        black_clover_count,
        "Black Clover Season 2",
    )
    black_clover["episodes"] = BLACK_CLOVER_FIRST_SEASON_TOTAL + black_clover_count
    black_clover["releaseStatus"] = "airing"

    jojo_numbers = fetch_jojo_sbr_episode_numbers()
    jojo_count = jojo_numbers[-1]
    update_season(jojo, "jojo-season-6", jojo_count, "JoJo Steel Ball Run")
    jojo["episodes"] = JOJO_PRE_SBR_TOTAL + jojo_count
    jojo["releaseStatus"] = "airing" if jojo_count > 12 else "upcoming"
    sbr_season = next(entry for entry in jojo["seasons"] if entry.get("id") == "jojo-season-6")
    sbr_season["releaseStatus"] = jojo["releaseStatus"]

    CATALOGUE.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(
        f"Black Clover Season 2: {black_clover_count} confirmed episodes "
        f"(series total {black_clover['episodes']})."
    )
    print(
        f"JoJo Steel Ball Run: {jojo_count} confirmed episodes "
        f"(series total {jojo['episodes']}; status {jojo['releaseStatus']})."
    )


if __name__ == "__main__":
    main()
