# Plan

- [x] 1. Read the official rules, Submission Specifics and the GRID docs. Write CLAUDE.md and this plan.
- [x] 2. Rule engine with tests: picks, bans, backups, "opponent took this", candidate swaps, practice list.
- [x] 3. Public data: Leaguepedia series (100 or more), opponent habits by game number, champion list from Data Dragon.
- [x] 4. Coach board on the sample series, with weak-spot flags.
- [x] 5. Player check-in on a phone.
  - [x] The server behind it, and the links on the coach's board
  - [x] The form, built with Junie from `docs/JUNIE_CHECKIN.md`
- [x] 6. Opponent habits on the board. (AI brief only if there is time.)
- [ ] 7. Deploy and test.
  - [x] Put it online and test both links in a browser: https://ready-check.gautham-balaji.workers.dev
  - [ ] Test the coach link and one player link on a real phone
- [ ] 8. Everything the submission needs.
  - [x] First drafts of the README, the methodology and the AI workflow story
  - [ ] Pictures, the video link, and Gautham's own words in the AI workflow story
  - [ ] Submission text on Devpost
  - [ ] Video under 3 minutes, public on YouTube

## Test groups

- [x] Picks burn for both teams, bans last one game, moving role frees nothing
- [x] The 20-step order holds whichever side drafts first
- [x] A swap is never gone, never unready and never hurts another game
- [x] A champion nobody rated is never ready
- [x] One player's link can't read or change another player's ratings
- [x] Real GRID series replay through the engine (local only)

## Cut first

AI brief, then opponent habits on the board.
