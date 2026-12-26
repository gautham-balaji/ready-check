import { evaluate, worse } from "./evaluate";
import type { Ratings, Role, Series, SlotReport } from "./types";

export interface Swap {
  champion: string;
  /** Slots that hold but lose their only ready backup because of this swap. */
  thins: { game: number; role: Role }[];
}

export function withPick(series: Series, game: number, role: Role, pick: string): Series {
  return {
    ...series,
    games: series.games.map((g, i) =>
      i === game ? { ...g, plan: { ...g.plan, [role]: { ...g.plan[role], pick } } } : g,
    ),
  };
}

/**
 * Champions that could replace a weak pick. Each one is tested by putting it in
 * the plan and checking the whole series again, so a swap is offered only when
 * this slot gets better and no other slot gets worse.
 */
export function candidateSwaps(
  series: Series,
  ratings: Ratings,
  game: number,
  role: Role,
): Swap[] {
  const before = evaluate(series, ratings);
  const at = (reports: SlotReport[]) => reports.find((r) => r.game === game && r.role === role)!;
  const current = at(before);
  if (current.level === "ready") return [];

  const swaps: Swap[] = [];
  for (const [champion, rating] of Object.entries(ratings[role])) {
    if (rating !== "ready" || champion === current.pick.champion) continue;
    const after = evaluate(withPick(series, game, role, champion), ratings);
    const slot = at(after);
    const plays = slot.playing === champion;
    const better = worse(current.level, slot.level);
    const harmless = after.every((r, i) => !worse(r.level, before[i]!.level));
    if (!plays || !better || !harmless) continue;
    const thins = after
      .filter((r, i) => r !== slot && r.thin && !before[i]!.thin)
      .map((r) => ({ game: r.game, role: r.role }));
    swaps.push({ champion, thins });
  }
  return swaps.sort(
    (a, b) => a.thins.length - b.thins.length || a.champion.localeCompare(b.champion),
  );
}
