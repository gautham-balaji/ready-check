import { describe, expect, it } from "vitest";
import data from "../src/data/public-series.json";
import champions from "../src/data/champions.json";
import { sampleSeries } from "../src/data/sample";
import { habits, opponents, pickedBefore, seriesOf, threats, type PublicData, type PublicSeries } from "../src/habits";
import { ROLES, evaluate, type Game, type Ratings, type Slot } from "../src/rules";
import { game, series } from "./helpers";

const { series: real } = data as PublicData;

const side = (picks: string, bans = "") => ({ picks: picks.split(" "), bans: bans ? bans.split(" ") : [] });
const other = side("v w x y z");
const played = (id: string, date: string, teams: [string, string], games: PublicSeries["games"]): PublicSeries => ({
  id, date, teams, games, event: "Test", bestOf: 5,
});

const past: PublicSeries[] = [
  played("1", "2026-01-01", ["Rival", "Zed"], [
    [side("A B C D E", "K L"), other],
    [side("F G H I J"), other],
    [side("P Q R S T"), other],
  ]),
  // Here the rival is listed second.
  played("2", "2026-02-01", ["Alpha", "Rival"], [
    [other, side("A G H I J", "K")],
    [other, side("B C D E F")],
  ]),
  played("3", "2026-03-01", ["Alpha", "Zed"], [[side("A B C D E"), other]]),
];

describe("opponent habits", () => {
  it("counts only the chosen team, whichever side it is listed on", () => {
    const [first, second, third] = habits("Rival", past);
    expect(first!.played).toBe(2);
    expect(first!.picks[0]).toEqual({ champion: "A", role: "top", times: 2, outOf: 2 });
    expect(first!.bans).toEqual([
      { champion: "K", times: 2, outOf: 2 },
      { champion: "L", times: 1, outOf: 2 },
    ]);
    expect(second!.played).toBe(2);
    expect(third!.played).toBe(1);
  });

  it("keeps the same champion in two roles apart", () => {
    const [first] = habits("Rival", [
      played("1", "2026-01-01", ["Rival", "Zed"], [[side("A B C D E"), other]]),
      played("2", "2026-01-02", ["Rival", "Zed"], [[side("B A C D E"), other]]),
    ]);
    expect(first!.picks.filter((p) => p.champion === "A").map((p) => [p.role, p.times])).toEqual([["jungle", 1], ["top", 1]]);
  });

  it("compares only with series that reached the game", () => {
    const rival = seriesOf("Rival", past);
    expect(pickedBefore("A", 0, rival)).toEqual({ champion: "A", times: 0, outOf: 2 });
    expect(pickedBefore("A", 1, rival)).toEqual({ champion: "A", times: 2, outOf: 2 });
    expect(pickedBefore("F", 2, rival)).toEqual({ champion: "F", times: 1, outOf: 1 });
    expect(pickedBefore("P", 2, rival)).toEqual({ champion: "P", times: 0, outOf: 1 });
  });

  it("puts the planned champion the opponent most often takes earlier first", () => {
    const plan = series(game(1), game(2, { top: { pick: "G", backup: "A" } }), game(3, { mid: { pick: "Q" } }));
    expect(threats(plan, "Rival", past, 2)).toEqual([
      { champion: "A", times: 2, outOf: 2, game: 1, role: "top", backup: true, usually: 0 },
      { champion: "G", times: 1, outOf: 2, game: 1, role: "top", backup: false, usually: 0 },
    ]);
  });

  it("lists each champion once, and says when the opponent usually picks it", () => {
    const plan = series(game(1), game(2, { top: { pick: "Q", backup: "F" } }), game(3, { mid: { pick: "F" } }));
    expect(threats(plan, "Rival", past, 1)).toEqual([
      { champion: "F", times: 1, outOf: 1, game: 2, role: "mid", backup: false, usually: 1 },
    ]);
  });

  it("offers only teams with enough series, and never our own", () => {
    expect(opponents("Alpha", past, 2)).toEqual(["Rival", "Zed"]);
    expect(opponents("Alpha", past, 3)).toEqual([]);
  });

  it("leaves out games the opponent has reached fewer than five times", () => {
    const plan = series(game(1), game(2, { top: { pick: "A" } }));
    const four = Array.from({ length: 4 }, (_, i) => ({ ...past[0]!, id: String(i) }));
    expect(threats(plan, "Rival", four)).toEqual([]);
    expect(threats(plan, "Rival", [...four, past[0]!])).toHaveLength(1);
  });

  it("says nothing about a team it has no series for", () => {
    expect(habits("Nobody", past)).toEqual([]);
    expect(threats(sampleSeries, "Nobody", past)).toEqual([]);
  });
});

describe("the public series we ship", () => {
  it("credits its source and has enough series", () => {
    expect(data.licence).toBe("CC BY-SA 3.0");
    expect(real.length).toBeGreaterThanOrEqual(100);
  });

  it("has five known champions a side, and no more games than the format allows", () => {
    const known = new Set(champions);
    for (const s of real) {
      expect(s.games.length, s.id).toBeGreaterThan(s.bestOf / 2);
      expect(s.games.length, s.id).toBeLessThanOrEqual(s.bestOf);
      for (const { picks, bans } of s.games.flat()) {
        expect(picks, s.id).toHaveLength(5);
        expect(bans.length, s.id).toBeLessThanOrEqual(5);
        for (const champion of [...picks, ...bans]) expect(known.has(champion), `${s.id}: ${champion}`).toBe(true);
      }
    }
  });

  it("follows Fearless rules: the engine allows every pick by both teams", () => {
    const unrated = Object.fromEntries(ROLES.map((role) => [role, {}])) as Ratings;
    const broken: string[] = [];
    for (const s of real) {
      for (const us of [0, 1] as const) {
        const games = s.games.map((sides): Game => ({
          plan: Object.fromEntries(ROLES.map((r, i) => [r, { pick: sides[us].picks[i]! }])) as Record<string, Slot> as Game["plan"],
          bans: sides[us].bans,
          opponentTook: sides[1 - us]!.picks,
          opponentBanned: sides[1 - us]!.bans,
        }));
        for (const slot of evaluate({ us: "", opponent: "", games }, unrated)) {
          if (slot.pick.blocked) broken.push(`${s.id}, Game ${slot.game + 1}: ${slot.pick.champion} ${JSON.stringify(slot.pick.blocked)}`);
        }
      }
    }
    expect(broken).toEqual([]);
  });
});
