import { describe, expect, it } from "vitest";
import champions from "../src/data/champions.json";
import { sampleRatings, sampleSeries } from "../src/data/sample";
import { ROLES, candidateSwaps, changedSlots, evaluate } from "../src/rules";
import { reduce, type State } from "../src/web/state";
import { change, headline } from "../src/web/words";

const start: State = { now: { series: sampleSeries, did: null }, past: [], ratings: sampleRatings };
const check = (s: State) => evaluate(s.now.series, s.ratings);

describe("the sample series", () => {
  it("uses only champion names the board accepts", () => {
    const named = ROLES.flatMap((role) => [
      ...Object.keys(sampleRatings[role]),
      ...sampleSeries.games.flatMap((g) => [g.plan[role].pick, g.plan[role].backup!]),
    ]);
    expect(named.filter((name) => !champions.includes(name))).toEqual([]);
  });

  it("holds at first, breaks in Game 4 when the opponent takes Azir, and a swap repairs it", () => {
    expect(headline(check(start))).toBe("Every game holds, but 2 picks are shaky");

    const took = reduce(start, { type: "opponent", kind: "opponentTook", game: 1, champion: "Azir" });
    expect(headline(check(took))).toBe("Game 4 doesn't hold, and 3 picks are shaky");
    expect(changedSlots(check(start), check(took)).map(change)).toEqual([
      "Game 2 mid falls back to Viktor",
      "Game 4 mid has nobody left to play",
    ]);

    const [swap] = candidateSwaps(took.now.series, sampleRatings, 3, "mid");
    const fixed = reduce(took, { type: "pick", game: 3, role: "mid", champion: swap!.champion });
    expect(headline(check(fixed))).toBe("Every game holds, but 3 picks are shaky");

    const undone = reduce(reduce(fixed, { type: "undo" }), { type: "undo" });
    expect(undone.now.series).toEqual(sampleSeries);
  });
});
