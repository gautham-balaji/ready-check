"""How often do players pick champions their record barely shows, early and late in a series?

Reads a local copy of the licensed GRID starter data and prints totals only.

    python tools/late_picks.py ../stl-hackathon-2026-grid-starter
"""

import csv
import random
import sys
from collections import Counter, defaultdict
from pathlib import Path

SEASON = "2026"
MIN_HISTORY = 15  # games a player needs before we judge what is unfamiliar
FAMILIAR = 2  # earlier games on a champion that make it familiar


def rows(path: Path):
    with path.open(encoding="utf-8", newline="") as f:
        yield from (r for r in csv.DictReader(f) if r["title"] == "lol")


def main(data: Path) -> None:
    games = {
        (g["series_id"], g["game_id"]): g
        for g in rows(data / "meta/games.csv")
        if g["session_valid"] == "True" and g["finished"] == "True" and g["winner_team_id"]
    }
    picks, series = defaultdict(list), defaultdict(list)
    for r in rows(data / "meta/rosters.csv"):
        key = (r["series_id"], r["game_id"])
        if key in games and r["character_name"]:
            picks[key].append((r["player_id"], r["character_name"]))
    for key, g in games.items():
        series[key[0]].append((g["started_at"], int(g["game_number"]), key))

    history: dict[str, Counter] = defaultdict(Counter)
    counts = []  # per series: unfamiliar early, all early, unfamiliar late, all late
    for played in sorted(series.values(), key=min):
        # History is only added after the series, so it holds what was known before it began.
        if max(n for _, n, _ in played) >= 3 and min(played)[0].startswith(SEASON):
            c = [0, 0, 0, 0]
            for _, n, key in played:
                late = 2 if n >= 3 else 0
                for player, champion in picks[key]:
                    if history[player].total() >= MIN_HISTORY:
                        c[late] += history[player][champion] < FAMILIAR
                        c[late + 1] += 1
            if c[1] and c[3]:
                counts.append(c)
        for _, _, key in played:
            for player, champion in picks[key]:
                history[player][champion] += 1

    def shares(sample):
        a, b, c, d = map(sum, zip(*sample))
        return a, b, c, d, c / d - a / b

    a, b, c, d, gap = shares(counts)
    rng = random.Random(1)
    gaps = sorted(shares(rng.choices(counts, k=len(counts)))[4] for _ in range(4000))
    print(f"{SEASON} series that reached Game 3: {len(counts)}")
    print(f"Games 1 and 2: {a} of {b} = {a / b:.1%}")
    print(f"Games 3 to 5:  {c} of {d} = {c / d:.1%}")
    print(f"Gap: {gap * 100:.1f} points, 95% range {gaps[100] * 100:.1f} to {gaps[3899] * 100:.1f}")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
