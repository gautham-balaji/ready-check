import { describe, expect, it } from "vitest";
import { changedSlots, evaluate, type Role, type Series } from "../src/rules";
import { allReady, game, series } from "./helpers";

const slot = (s: Series, n: number, role: Role, ratings = allReady(s)) =>
  evaluate(s, ratings).find((r) => r.game === n && r.role === role)!;

describe("picks are gone for the rest of the series", () => {
  it("blocks our own champion after we play it", () => {
    const s = series(game(1, { mid: { pick: "Azir" } }), game(2), game(3, { mid: { pick: "Azir" } }));
    expect(slot(s, 2, "mid")).toMatchObject({
      level: "broken",
      playing: null,
      pick: { blocked: { why: "used", game: 0, role: "mid", asBackup: false } },
    });
  });

  it("blocks a champion the opponent took, in that game and later ones, but not before", () => {
    const azir = { mid: { pick: "Azir" } };
    const took = { opponentTook: ["Azir"] };
    expect(slot(series(game(1, azir), game(2, {}, took)), 0, "mid").level).toBe("ready");
    expect(slot(series(game(1, azir, took)), 0, "mid").pick.blocked).toEqual({ why: "taken", game: 0 });
    expect(slot(series(game(1, {}, took), game(2), game(3, azir)), 2, "mid").pick.blocked).toEqual({
      why: "taken",
      game: 0,
    });
  });

  it("does not free a champion by moving it to another role", () => {
    const s = series(game(1, { top: { pick: "Rumble" } }), game(2, { mid: { pick: "Rumble" } }));
    expect(slot(s, 1, "mid").level).toBe("broken");
  });

  it("allows a champion only once in a game, and a planned pick beats a backup", () => {
    const s = series(
      game(1, { top: { pick: "Gnar", backup: "Rumble" }, mid: { pick: "Rumble" } }, { opponentTook: ["Gnar"] }),
    );
    expect(slot(s, 0, "mid").playing).toBe("Rumble");
    expect(slot(s, 0, "top").backup?.blocked).toEqual({ why: "double", role: "mid" });
  });
});

describe("bans last one game", () => {
  it.each(["bans", "opponentBanned"] as const)("%s blocks only the game it happens in", (kind) => {
    const s = series(
      game(1, { bot: { pick: "Jinx", backup: "Ashe" } }, { [kind]: ["Jinx"] }),
      game(2, { bot: { pick: "Jinx" } }),
    );
    expect(slot(s, 0, "bot")).toMatchObject({ level: "shaky", playing: "Ashe" });
    expect(slot(s, 1, "bot").level).toBe("ready");
  });
});

describe("when the opponent takes a champion", () => {
  const plan = series(
    game(1),
    game(2, { mid: { pick: "Azir", backup: "Orianna" } }),
    game(3),
    game(4, { mid: { pick: "Orianna" } }),
  );
  const after = structuredClone(plan);
  after.games[1]!.opponentTook.push("Azir");

  it("plays the backup, which uses it up and breaks the later game that needed it", () => {
    const changed = changedSlots(evaluate(plan, allReady(plan)), evaluate(after, allReady(plan)));
    expect(changed.map((c) => [c.game, c.role, c.level, c.playing])).toEqual([
      [1, "mid", "shaky", "Orianna"],
      [3, "mid", "broken", null],
    ]);
    expect(changed[1]!.pick.blocked).toEqual({ why: "used", game: 1, role: "mid", asBackup: true });
  });

  it("restores the plan when the test is undone", () => {
    const undone = structuredClone(after);
    undone.games[1]!.opponentTook = [];
    expect(changedSlots(evaluate(plan, allReady(plan)), evaluate(undone, allReady(plan)))).toEqual([]);
  });
});

describe("ratings", () => {
  const s = series(game(1, { support: { pick: "Rakan", backup: "Nautilus" } }));
  const level = (support: Record<string, "ready" | "practice" | "no">) =>
    slot(s, 0, "support", { ...allReady(s), support });

  it("never treats a champion nobody rated as ready", () => {
    expect(level({})).toMatchObject({ level: "shaky", pick: { rating: null }, thin: true });
    expect(level({ Rakan: "no" })).toMatchObject({ level: "broken", backup: { rating: null } });
  });

  it("lowers the risk by one level only when the backup is ready", () => {
    expect(level({ Rakan: "no", Nautilus: "ready" })).toMatchObject({ level: "shaky", playing: "Nautilus" });
    expect(level({ Rakan: "no", Nautilus: "practice" })).toMatchObject({ level: "broken", playing: "Nautilus" });
    expect(level({ Rakan: "practice", Nautilus: "ready" }).level).toBe("ready");
  });

  it("points out a ready pick with nothing ready behind it", () => {
    expect(level({ Rakan: "ready", Nautilus: "practice" })).toMatchObject({ level: "ready", thin: true });
    expect(level({ Rakan: "ready", Nautilus: "ready" }).thin).toBe(false);
  });
});
