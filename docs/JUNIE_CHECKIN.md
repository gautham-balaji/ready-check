# The player's check-in form

The part of Ready Check that Junie builds. The server, its tests and the coach's side already work.

## Goal

A player opens their private link on a phone and rates each champion the plan gives them, in under a minute.

## Where

- Replace the placeholder in `src/web/CheckIn.tsx`. Keep its name and its `token` prop.
- Put anything that isn't display in `src/web/checkin-form.ts`, with tests in `tests/checkin-form.test.ts`.
- Add styles at the end of `src/web/style.css`, under a `.checkin` class. Use the colours and sizes that are already there.
- Leave `src/rules`, `src/server`, `src/checkin` and `src/web/api.ts` as they are.

## What you can use

- `getCheckIn(token)` and `saveCheckIn(token, ratings)` from `src/web/api.ts`. A failed call throws an `ApiError`, and its message is written for the player.
- `CheckInView` and `MAX_RATINGS` from `src/checkin/api.ts`.
- `roleName`, `gameName` and `list` from `src/web/words.ts`, and the names in `src/data/champions.json`.
- `RiotNotice` from `src/web/RiotNotice.tsx`.

## What it does

1. Shows who is playing, the player's role, and this sentence: "Your coach sees your answers. Other players don't."
2. Lists every champion in `asked`, in that order. Each one says where the plan uses it, for example "Game 4, and backup in Game 2".
3. Gives each champion three choices: Ready, Needs practice, No. The values are `ready`, `practice` and `no`. Nothing is chosen until the player chooses.
4. Says how many are rated, for example "3 of 8 rated". The player can save before rating them all.
5. Asks "What else are you ready to play?" with a champion field. An added champion is saved as `ready` and can be removed. A name that isn't a champion gets a short error.
6. Saves everything with one button. A save replaces all earlier answers, so always send every rating, including ones for champions that have left the plan.
7. Afterwards says "Saved at 5:32 PM. Your coach can see it now." When something changes after that, it says there are unsaved changes.
8. Keeps the player's choices when saving fails, and shows the error's message.
9. Shows saved answers when the link is opened again.
10. Shows only the error's message when the link is bad.
11. Ends with the line "Sample plan, made up for this demo" and the `RiotNotice` component.

## How it should feel

- Made for a thumb: every choice is at least 44 pixels high, and the save button stays easy to reach.
- Real radio buttons in a `fieldset` for each champion, so the keyboard and screen readers work.
- One plain list. No icons, badges, shadows or animations.

## Done when

- `npm test` and `npm run build` pass.
- Tests cover: nothing is preselected, the rated count, adding a champion twice, an unknown name, removing an added champion, and keeping ratings for champions that left the plan.
- Nothing scrolls sideways at 320 pixels wide.
- Mid's answers show up on the coach's board within a few seconds.

## The prompt

> Read `.junie/AGENTS.md` and `docs/JUNIE_CHECKIN.md`, then build the player's check-in form. Show me your plan before you change any files. When you're done, run the tests and the build, and tell me what you couldn't check. Don't commit.
