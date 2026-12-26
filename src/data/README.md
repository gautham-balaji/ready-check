# Data in this folder

- `sample.ts` is a made-up series with made-up ratings.
- `champions.json` lists champion names from Riot's Data Dragon.
- `public-series.json` holds picks and bans from 2026 LCS and international series with at least a best-of-three format. It comes from [Leaguepedia](https://lol.fandom.com), written by its contributors, under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). We changed it: we kept only teams, dates, picks and bans, and grouped the games by series. This file stays under CC BY-SA 3.0. The MIT licence covers the code only.

Rebuild both JSON files with `node tools/fetch-public.ts`.

GRID match data never goes in this folder.
