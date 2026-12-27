# Ready Check

**Will this draft plan hold?** Ready Check tests a Fearless Draft series plan against what your own players say they are ready to play.

In Fearless Draft, a champion picked by either team is gone for the rest of the series. Coaches plan five games ahead, and the plan can break in two ways that match history doesn't show: a player isn't ready for a champion they've been given, or the opponent takes one and the backup was needed later.

**Try it:** https://ready-check.gautham-balaji.workers.dev

## What it does

- Shows a best-of-five plan as one board, with a pick and a backup for every role in every game.
- Marks each slot that is shaky or broken, and says why in one sentence.
- Tests "the opponent took this" and shows every later game that changes.
- Shows which champions a real opponent has picked before the game your plan saves them for, with counts.
- Offers candidate swaps: champions the player rated ready, tested against the whole series so no other game gets worse.
- Gives each player a private link to rate their own champions. The coach sees every answer, and players can't see each other's.
- Turns the plan into a short practice list for each player.

The sample series, its opponent and its ratings are made up. A real answer replaces the made-up ratings for that player.

## Run it

Needs Node.js 22 or newer.

```
npm install
npm run dev
```

This starts the site and a local copy of its server and database. You don't need an account.

Tests: `npm test`. If you have the official GRID starter data next to this folder, the tests also replay every real League of Legends series through the engine. That data is licensed for the hackathon only and is never included here.

## Status

In progress. See [PLAN.md](PLAN.md).

## Credits

Match data comes from [Leaguepedia](https://lol.fandom.com) under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), and champion names from Riot's Data Dragon. See [src/data](src/data/README.md) for what we changed.

The code is MIT licensed. Ready Check isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.
