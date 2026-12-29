# Methodology

Category 2 asks for tools that make match preparation easier for League of Legends coaches. Ready Check takes one decision from that work: is each game of our series plan something our five players can actually play, and what happens if the opponent takes a champion?

Under Fearless Draft those two questions are linked. A champion picked by either team is gone for the rest of the series, so one lost pick in Game 2 can break Game 4. Checking that by hand means going through every pick, backup and later game again after each change.

The approach has three parts:

1. **Ask the players.** Each player privately rates the champions in this plan as ready, needs practice or no. Match history can't answer that.
2. **Check the whole series at once.** A rule engine plays the plan from Game 1 to Game 5 and marks what doesn't hold.
3. **Test the repair the same way.** A swap is offered only after the whole series has been checked with it in place.

The checking is fixed rules, not a language model, so the same plan always gives the same answer and every mark has a reason in words.

## How the plan is checked

The engine goes through the games in order and keeps a list of champions that are gone.

- A pick can't be played if either team has used it in an earlier game, if either team bans it in this game, if the opponent has it in this game, or if another of our players has it in this game.
- If the pick can't be played, or the player said no to it, the backup steps in. The backup is then used up too, so a later game that needed it can break.
- A ban lasts for one game. A pick lasts for the series.

Each slot starts with a level for its pick. A backup that can be played and is rated ready then improves it by one step.

| The pick | On its own | With a ready backup |
|---|---|---|
| Can be played, rated ready | Holds | Holds |
| Can be played, but needs practice or isn't rated | Shaky | Holds |
| Is gone, or the player said no | Broken | Shaky |

A champion nobody has rated counts as unknown. It is never treated as ready.

**An example from the sample plan.** The opponent takes Azir in Game 2. Viktor steps in as the backup, so he's gone when Game 4 needs him. The Game 4 backup is Syndra, and the player said no to Syndra. The board reports that Game 4 has nobody left to play mid.

## How swaps are tested

For a weak slot, the engine tries every champion that player rated ready. It puts each one into the plan and checks all five games again. A champion is offered only if this slot gets better and no other slot gets worse. If the swap uses up another game's only ready backup, the board says so next to it.

The coach decides. The tool never changes the plan by itself.

## What the opponent tends to do

The opponent data is public. It covers 153 series and 453 games from the 2026 LCS and the 2026 international events, taken from Leaguepedia on Dec 26, 2026. Best-of-one games are left out, because Fearless Draft needs a series.

These are plain counts. For each game number the board shows what a team picked and banned, and out of how many series. For a champion that the plan saves for a later game, it counts the series that reached that game in which the opponent had already picked it.

**Limits.** Late games are rare: Team Liquid played 33 of these series, but only 5 reached Game 4 and 1 reached Game 5. A game is left out when the opponent reached it in fewer than five series, and so is a champion that it picked early only once. The counts span a whole year of patches and roster changes, so they show habits and don't predict a draft.

## Is there a problem worth solving?

The official GRID starter set shows how often a player picked a champion they had played fewer than two times before that series began.

To compare like with like, both rows use the same series: the 81 series from 2026 that reached Game 3 and have players with at least 15 earlier games.

| Games | Picks the player had made fewer than 2 times | Share |
|---|---|---|
| 1 and 2 | 300 of 1,462 | 20.5% |
| 3 to 5 | 253 of 962 | 26.3% |

The gap is about 6 points. Resampling whole series gives a 95% range of 2 to 9 points.

About one late pick in four was a champion that the player's record in this data barely shows. A tool that reads only match history can't tell whether the player is ready for it. The player can.

**Limits.** The data starts in January 2025 and leaves out scrims and international events, so it understates what players can play. The count shows how often this happens. It doesn't show that unfamiliar picks lose games, and Ready Check doesn't claim that.

`tools/late_picks.py` reproduces these numbers from a local copy of the data.

## How we know it works

**The rules match real drafts.** The engine agrees that every pick in the 728 valid series in the GRID data was still allowed: 8,485 picks for the team it followed, against everything both teams had already picked. The same check passes on the 153 public series in this repository: 4,530 picks in 453 games, each one checked from its own team's side.

**Swaps keep their promise.** A test makes 500 random series and checks that a swap never uses a champion that is gone, isn't rated ready, or makes another game worse.

**Answers stay private.** `tests/server.test.ts` runs the real server code on a local copy of the database. One player's link never shows or changes another player's ratings, even when the request names the other role. It doesn't open the coach's board, and the database holds nothing that would open a link. Breaking the server on purpose in six different ways made these tests fail each time.

**The public data agrees with the official data.** The 94 LCS series were compared with a private copy of the GRID data, which is in neither this repository nor the live site. 67 of them are in both sources, and all 188 of their games match: the same ten champions, split between the teams the same way, with the same game number. The other 27, all from the summer split, aren't in the GRID starter set, so they couldn't be checked.

## What hasn't been tested

- No coach or professional player has used Ready Check yet.
- The levels are a simple rule chosen for clarity. They aren't fitted to results.
- Players may rate themselves too high or too low, and the tool takes their word for it.
- It handles one best-of-five, starting from a sample plan that the coach edits slot by slot.
