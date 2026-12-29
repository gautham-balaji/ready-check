# How AI tools helped build this

Ready Check was built with two AI coding tools that never worked on the same part at the same time. Junie, in WebStorm, built the page that players see. Claude Code built the rules, the server and the coach's board, wrote Junie's brief, and reviewed the result.

The most useful thing in the whole workflow was one sentence in Junie's prompt: **"tell me what you couldn't check."**

## The brief

The check-in form was a good first job for Junie. The server and its tests already worked, so the form had a fixed set of messages to use and a clear edge.

[The brief](JUNIE_CHECKIN.md) is one page. It says which files to change and which to leave alone, what the form does in 11 numbered points, how it should feel on a phone, and what counts as done. [`.junie/AGENTS.md`](../.junie/AGENTS.md) repeats the few project rules that matter most, so they reach Junie every time.

The prompt was three sentences and "Don't commit":

> Read `.junie/AGENTS.md` and `docs/JUNIE_CHECKIN.md`, then build the player's check-in form. Show me your plan before you change any files. When you're done, run the tests and the build, and tell me what you couldn't check. Don't commit.

## What Junie did

Junie ran in WebStorm on JetBrains AI Ultimate, with GPT-6.1 Terra as the model. WebStorm showed "Worked for 5m 0s".

- It read the brief and the project's rules, and made a plan first.
- It changed the four files the brief asked for and left the server, the messages and the coach's side alone.
- It wrote 8 tests of its own. All 55 tests and the build passed when it finished.
- It handled a case the brief didn't list: a player who keeps editing while a save is still on its way. Those edits stay marked as unsaved, and there's a test for it.
- It ended with this note: "Could not verify the rendered page at 320px or interact with the form in a browser; no browser-based check was available."

<!-- TODO: cropped picture of Junie's finished work in WebStorm -->

Junie's code is [one commit](https://github.com/gautham-balaji/ready-check/commit/e220d9e), exactly as it wrote it.

## What the review found

Junie's note said where to look, so the review opened the form in a real browser and used it at phone sizes and with only a keyboard. All four problems were things that passing tests hadn't shown:

- "Plan uses backup in Game 2 and Game 4" was wrong: Game 4 was a pick, not a backup. It now reads "Game 4, and backup in Game 2", with a test.
- After a save, the result appeared below the last champion, out of sight. It now sits next to the save button.
- On a 320-pixel phone, "Needs practice" broke in the middle of a word.
- The save button could cover the choice that the keyboard had reached.

The fixes are [a separate commit](https://github.com/gautham-balaji/ready-check/commit/27acfce), so both can be read side by side.

## What this showed

- **Finish the edges first.** Junie could work alone because the server, the message types and the tests were already there.
- **Say what to leave alone.** The brief named the folders that weren't part of the job, and none of them changed.
- **Ask what wasn't checked.** "All tests pass" and "I couldn't open it in a browser" were both true. The second one led to four fixes.
- **Keep the tool's commit untouched.** It keeps the record honest about who wrote what.

<!-- TODO (Gautham): two or three sentences in your own words. What was it like to hand the form to Junie? What would you do differently next time? -->

## The log

What really happened, kept as the build goes on.

| Date (IST) | Tool | What it did |
|---|---|---|
| Dec 27, 2026 | Claude Code, in a cloud session | Wrote the rule engine, its tests and the first coach board |
| Dec 27, 2026 | Claude Code, in a cloud session | Wrote the public data download, checked it against the GRID data, and added the opponent habit counts |
| Dec 27, 2026 | Claude Code, in a cloud session | Wrote the check-in server, its privacy tests, the players' links on the board, and the brief for Junie |
| Dec 27, 2026 | Junie in WebStorm, on JetBrains AI Ultimate | Built the player's check-in form, its logic and 8 tests from the brief in 5 minutes |
| Dec 27, 2026 | Claude Code, in a cloud session | Reviewed Junie's form in a real browser, which Junie couldn't do, and fixed what it found |
| Dec 27, 2026 | Claude Code, in a cloud session | Put the opponent's habits on the board |
| Dec 27 and 28, 2026 | Claude Code, on Gautham's laptop | Put the site online after Gautham approved it |
| Dec 29, 2026 | Claude Code, in a cloud session | Drafted this page, the README and the methodology for Gautham to edit |
