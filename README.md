# Ready Check

**Will this draft plan hold?** Ready Check tests a Fearless Draft series plan against what your own players say they are ready to play.

In Fearless Draft, a champion picked by either team is gone for the rest of the series. Coaches plan five games ahead, and the plan can break in two ways that match history doesn't show: a player isn't ready for a champion they've been given, or the opponent takes one and the backup was needed later.

**Live:** https://ready-check.gautham-balaji.workers.dev. It's free and needs no account.

<!-- TODO: picture of the board after "Opponent took Azir" -->
<!-- TODO: link to the video -->

## Try it in two minutes

1. Open the site. The board says "Every game holds, but 2 picks are shaky".
2. Azir in Game 2 is already selected. Choose **Opponent took Azir**. Viktor steps in for Game 2, so he's gone by Game 4, where the only backup is a champion the player said no to. Game 4 breaks.
3. Choose the mid pick in Game 4, then the candidate swap **Hwei**. Every game holds again.
4. Under "Ask your players", choose **Make five links** and open one on your phone. Say no to something and save. The board changes within a few seconds.

## What it does

- Shows a best-of-five plan as one board, with a pick and a backup for every role in every game.
- Marks each slot that is shaky or broken, and says why in one sentence.
- Tests "the opponent took this" and shows every later game that changes.
- Offers candidate swaps: champions the player rated ready, tested against the whole series so no other game gets worse.
- Gives each player a private link to rate their own champions. The coach sees every answer, and players can't see each other's.
- Shows which champions a real opponent has picked before the game your plan saves them for, with counts.
- Turns the plan into a short practice list for each player.

It doesn't predict who will win or what the opponent will pick. The sample series, its opponent and its ratings are made up. A real answer replaces the made-up ratings for that player.

## How it works

| Part | What it is |
|---|---|
| [`src/rules`](src/rules) | The Fearless Draft engine, as plain TypeScript functions |
| [`src/web`](src/web) | The coach's board and the player's form, in React |
| [`src/server`](src/server) | A Cloudflare Worker with a D1 database that holds the plan and the answers |
| [`src/habits`](src/habits) | Counts of what each opponent picked and banned in 2026 |

The browser runs the engine itself, so the board updates at once when the coach tests something. The board asks the server for new answers every four seconds.

A link's secret part comes after the `#`, so it's never part of the address a browser requests. The database stores only hashes of the secrets, and a series is deleted after about 30 days.

More detail: [how the plan is checked and tested](docs/METHODOLOGY.md).

## Built with JetBrains tools

Junie in WebStorm built the player's check-in form from [a written brief](docs/JUNIE_CHECKIN.md). Its work is [one commit](https://github.com/gautham-balaji/ready-check/commit/e220d9e), unchanged. Claude Code wrote most of the rest. [How AI tools helped](docs/AI_SHOWCASE.md) says who did what, and what a review of Junie's form found.

## Run it

Needs Node.js 22 or newer.

```
npm install
npm run dev
```

This starts the site and a local copy of its server and database at http://localhost:5173. You don't need an account.

Tests: `npm test`. If you have the official GRID starter data, set `STL_DATA_DIR` to its folder and the tests also replay every real League of Legends series through the engine. That data is licensed for the hackathon only and is never included here.

## Credits

Match data comes from [Leaguepedia](https://lol.fandom.com) under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), and champion names from Riot's Data Dragon. See [src/data](src/data/README.md) for what we changed.

The code is MIT licensed. Ready Check isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.
