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

- The same check runs on the 153 public series in this repository: 4,530 picks in 453 games, each one checked from its own team's side.

## How we know answers stay private

`tests/server.test.ts` runs the real server code on a local copy of the database. It checks that one player's link never shows or changes another player's ratings, even when the request names the other role, that it doesn't open the coach's board, and that the database holds nothing that would open a link.

## What the opponent tends to do

The opponent data is public. It covers 153 series and 453 games from the 2026 LCS and the 2026 international events, taken from Leaguepedia on Dec 26, 2026. Best-of-one games are left out, because Fearless Draft needs a series.

We only count. For each game number we show what a team picked and banned, and out of how many series. For a champion that the plan saves for a later game, we count the series that reached that game in which the opponent had already picked it.

**Limits.** Late games are rare: Team Liquid played 33 of these series, but only 5 reached Game 4 and 1 reached Game 5. We leave a game out when the opponent reached it in fewer than five series, and we leave out a champion that it picked early only once. The counts span a whole year of patches and roster changes, so they show habits and don't predict a draft.

As a check, we compared the 94 LCS series with the official GRID data on our own machine. 67 of them are in both sources, and all 188 of their games match: the same ten champions, split between the teams the same way, with the same game number. The other 27, all from the summer split, aren't in the GRID starter set, so we couldn't check them.
