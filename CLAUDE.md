# Ready Check

Checks a Fearless Draft series plan against what the players say they are ready to play. Entry for Cloud9 x JetBrains "Sky's The Limit" 2026, Category 2 (League of Legends). Solo entry by Gautham. Submissions close on Jan 13, 2027 at 12:30 AM IST; aim for 10 PM IST on Jan 12.

## The decision it supports

"Is each game of our series plan something our five players can actually play, and what happens if the opponent takes a champion?"

Rivals already plan drafts from match history. The new part is that players privately rate this series' plan, and the plan is checked against their answers.

## Scope

One preloaded Cloud9 best-of-five, a phone check-in, the rules, "opponent took this", candidate swaps and a practice list for each player.

Out of scope: win prediction, pick prediction, an AI opponent, VALORANT, accounts, best-of-three. The AI brief is only for spare time.

## Commands

```
npm install
npm run dev          # the site and its server at http://localhost:5173
npm test             # all tests
npm run build        # type check and build
STL_DATA_DIR=../stl-hackathon-2026-grid-starter npm test    # also replays real GRID series
```

## Where things are

- `src/rules/` is the engine. Plain functions with no framework, so the browser and the server run the same code.
- `src/web/` is the coach board, and the player's form at `/checkin`. Junie builds the form from `docs/JUNIE_CHECKIN.md`.
- `src/checkin/api.ts` describes every message between the pages and the server.
- `src/server/` is the server: a Cloudflare Worker with a D1 database, set up in `cloudflare.config.ts`.
- `src/habits/` counts what an opponent picked and banned in past public series.
- `src/data/` is the made-up sample series, the champion list and the public match data. `node tools/fetch-public.ts` rebuilds the last two.
- `tools/` holds local analysis scripts. They read GRID data and print totals only.

## Rules of the game

- A champion picked by either team is gone for the rest of the series. A ban lasts one game.
- When a pick can't be played, the backup steps in and is used up instead. That can break a later game.
- Side and draft order are separate since 2026. Never assume that blue drafts first.
- Broken: the pick is gone or the player said no. Shaky: it needs practice or isn't rated. A ready backup lowers the risk by one level.
- A missing rating means unknown. Never show it as ready.

## Data and licence rules

Breaking these can disqualify the entry.

- GRID data stays in `../stl-hackathon-2026-grid-starter`, outside this repo. Never commit, upload or paste it, or anything built from it that contains it. Totals are fine.
- Before every commit, read the staged file list. Don't use `git add -A` when data might be around.
- Never send GRID data to the Gemini free tier. Its terms let Google use inputs to improve products.
- Sample ratings are invented. Label them on every screen, and never attach one to a real player's name.
- Leaguepedia data is CC BY-SA 3.0. Keep its credit and licence link wherever the data is shown.
- No Riot artwork and no Cloud9, Riot or JetBrains logos. Keep the "isn't endorsed by Riot Games" text.

## Private links

- A link's secret part sits after the `#`, so browsers never send it in an address. Pages pass it to the server in a header.
- The database stores only hashes of the secrets. The token alone decides whose answers are read or changed. Never take a role from the request.
- Players' answers go to their coach only. Don't log them.

## Commits

- No "Co-authored-by" line, session line or claude.ai link in any commit. Leave commits unsigned.
- Before every push, `git log --format=%B | grep -iE "co-authored-by|claude-session|claude\.ai"` must print nothing.
- Describe AI use openly in `docs/AI_SHOWCASE.md` instead, with only things that really happened.

## Style

- TypeScript, strict. Small functions, names from the game, comments only for reasons.
- Text on screen is plain and short. Colour only marks problems, and always comes with a word.
- Never invent numbers, users or quotes. Mark gaps as TODO.
