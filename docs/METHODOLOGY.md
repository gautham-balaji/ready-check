# Methodology (draft)

## Is there a problem worth solving?

We counted how often a player picked a champion they had played fewer than two times before that series began. The data is the official GRID starter set.

To compare like with like, both rows use the same series: the 81 series from 2026 that reached Game 3 and have players with at least 15 earlier games.

| Games | Picks the player had made fewer than 2 times | Share |
|---|---|---|
| 1 and 2 | 300 of 1,462 | 20.5% |
| 3 to 5 | 253 of 962 | 26.3% |

The gap is about 6 points. Resampling whole series gives a 95% range of 2 to 9 points.

About one late pick in four was a champion that the player's record in this data barely shows. A tool that reads only match history can't tell whether the player is ready for it. The player can.

**Limits.** The data starts in January 2025 and leaves out scrims and international events, so it understates what players can play. The count shows how often this happens. It doesn't show that unfamiliar picks lose games, and we don't claim that.

`tools/late_picks.py` reproduces these numbers from a local copy of the data.

## How the plan is checked

TODO: describe the levels, the backup rule and the swap test once the check-in is final.

## How we know the rules are right

- Every pick in the 728 valid series in the GRID data was still allowed according to the engine: 8,485 picks for the team we followed, against everything both teams had already picked.
- 500 random series check that a swap never uses a champion that is gone, isn't rated ready, or makes another game worse.

## What the opponent tends to do

TODO: Leaguepedia data, with sample sizes.
