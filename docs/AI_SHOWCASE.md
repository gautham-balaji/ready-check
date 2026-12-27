# How AI tools helped build this

A log of what really happened, kept as the build goes on.

| Date (IST) | Tool | What it did |
|---|---|---|
| Dec 27, 2026 | Claude Code, in a cloud session | Wrote the rule engine, its tests and the first coach board |
| Dec 27, 2026 | Claude Code, in a cloud session | Wrote the public data download, checked it against the GRID data, and added the opponent habit counts |
| Dec 27, 2026 | Claude Code, in a cloud session | Wrote the check-in server, its privacy tests, the players' links on the board, and the brief for Junie |
| Dec 27, 2026 | Junie in WebStorm, on JetBrains AI Ultimate | Built the player's check-in form, its logic and 8 tests from [our brief](JUNIE_CHECKIN.md) in 5 minutes. All 55 tests passed when it finished |
| Dec 27, 2026 | Claude Code, in a cloud session | Reviewed Junie's form in a real browser, which Junie couldn't do, and fixed what it found |
| Dec 27, 2026 | Claude Code, in a cloud session | Put the opponent's habits on the board |

## What the review of Junie's form found

Junie's commit went in unchanged, and the fixes are a separate commit, so both can be read.

- "Plan uses backup in Game 2 and Game 4" was wrong: Game 4 was a pick, not a backup. It now reads "Game 4, and backup in Game 2", with a test.
- After a save, the result appeared below the last champion, out of sight. It now sits next to the save button.
- On a 320-pixel phone, "Needs practice" broke in the middle of a word.
- The save button could cover the choice that the keyboard had reached.
