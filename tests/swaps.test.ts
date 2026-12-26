import { describe, expect, it } from "vitest";
import {
  LEVELS,
  ROLES,
  candidateSwaps,
  evaluate,
  practiceList,
  withPick,
  type Ratings,
  type Role,
  type Series,
} from "../src/rules";
import { allReady, game, series } from "./helpers";

describe("candidate swaps", () => {
  const s = series(
    game(1, { mid: { pick: "Azir" } }),
    game(2, { mid: { pick: "Azir" } }),
    game(3, { mid: { pick: "Viktor" } }),
  );
  const swapsWith = (mid: Ratings["mid"]) =>
    candidateSwaps(s, { ...allReady(s), mid: { Azir: "ready", Viktor: "ready", ...mid } }, 1, "mid");

  it("offers a ready champion that is still free", () => {
    expect(swapsWith({ Ahri: "ready" }).map((x) => x.champion)).toEqual(["Ahri"]);
  });

  it("does not offer one that needs practice, is refused, is gone, or is needed later", () => {
    expect(swapsWith({ Ahri: "practice", Syndra: "no" })).toEqual([]);
  });

  it("offers nothing for a slot that already holds", () => {
    expect(candidateSwaps(s, allReady(s), 0, "mid")).toEqual([]);
  });

  it("says when a swap uses up another game's only ready backup", () => {
    const t = series(
      game(1, { mid: { pick: "Azir" } }, { opponentTook: ["Azir"] }),
      game(2, { mid: { pick: "Viktor", backup: "Ahri" } }),
    );
    const ratings = { ...allReady(t), mid: { Azir: "ready", Viktor: "ready", Ahri: "ready", Syndra: "ready" } } as Ratings;
    expect(candidateSwaps(t, ratings, 0, "mid")).toEqual([
      { champion: "Syndra", thins: [] },
      { champion: "Ahri", thins: [{ game: 1, role: "mid" }] },
    ]);
  });

  it("keeps its promises on 500 random series", () => {
    let seed = 7;
    const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    const champions = Array.from({ length: 14 }, (_, i) => `C${i}`);
    const any = () => champions[random(champions.length)]!;
    let offered = 0;
    for (let round = 0; round < 500; round++) {
      const s: Series = series(
        ...Array.from({ length: 5 }, (_, n) =>
          game(
            n,
            Object.fromEntries(ROLES.map((r) => [r, { pick: any(), backup: any() }])),
            { opponentTook: [any()], opponentBanned: [any()], bans: [any()] },
          ),
        ),
      );
      const ratings = Object.fromEntries(
        ROLES.map((r) => [
          r,
          Object.fromEntries(champions.flatMap((c) => {
            const roll = random(4);
            return roll === 3 ? [] : [[c, (["ready", "practice", "no"] as const)[roll]!]];
          })),
        ]),
      ) as Ratings;
      const before = evaluate(s, ratings);
      const played = before.flatMap((r) => r.playing ?? []);
      expect(new Set(played).size).toBe(played.length);
      for (const slot of before.filter((r) => r.level !== "ready")) {
        for (const swap of candidateSwaps(s, ratings, slot.game, slot.role as Role)) {
          offered++;
          expect(ratings[slot.role][swap.champion]).toBe("ready");
          const after = evaluate(withPick(s, slot.game, slot.role, swap.champion), ratings);
          after.forEach((r, i) =>
            expect(LEVELS.indexOf(r.level)).toBeLessThanOrEqual(LEVELS.indexOf(before[i]!.level)),
          );
          const earlier = after.filter((r) => r.game < slot.game).map((r) => r.playing);
          expect(earlier).not.toContain(swap.champion);
        }
      }
    }
    expect(offered).toBeGreaterThan(100);
  });
});

describe("practice list", () => {
  it("puts weak planned picks first, then backups, and separates unrated champions", () => {
    const s = series(
      game(1, { top: { pick: "Gnar", backup: "Jax" } }),
      game(2, { top: { pick: "Rumble" } }),
      game(3, { top: { pick: "Ambessa" } }),
    );
    const list = practiceList(s, { ...allReady(s), top: { Gnar: "ready", Jax: "practice", Rumble: "practice" } }).top;
    expect(list.map((i) => [i.champion, i.todo, i.games, i.isPick])).toEqual([
      ["Rumble", "practise", [1], true],
      ["Ambessa", "ask", [2], true],
      ["Jax", "practise", [0], false],
    ]);
  });

  it("leaves out champions that are already gone or refused", () => {
    const s = series(
      game(1, {}, { opponentTook: ["Jax"] }),
      game(2, { top: { pick: "Jax", backup: "Sion" } }),
    );
    expect(practiceList(s, { ...allReady(s), top: { Jax: "practice", Sion: "no", "top-1": "ready" } }).top).toEqual([]);
  });
});
