import { evaluate } from "./evaluate";
import { LEVELS, ROLES, type Level, type Ratings, type Role, type Series } from "./types";

export interface PracticeItem {
  champion: string;
  /** "practise": the player asked for practice. "ask": they haven't rated it yet. */
  todo: "practise" | "ask";
  /** Games that count on it, counted from 0. */
  games: number[];
  /** True when at least one game has it as the planned pick, not only as a backup. */
  isPick: boolean;
  /** The worst level among the games that count on it. */
  level: Level;
}

/**
 * What each player should work on before the series, most pressing first.
 * Champions that are already gone by the game they're planned for are left out,
 * because practising them can't help.
 */
export function practiceList(series: Series, ratings: Ratings): Record<Role, PracticeItem[]> {
  const lists = Object.fromEntries(ROLES.map((r) => [r, [] as PracticeItem[]])) as Record<
    Role,
    PracticeItem[]
  >;
  for (const slot of evaluate(series, ratings)) {
    for (const state of [slot.pick, slot.backup]) {
      if (!state || state.blocked || state.rating === "ready" || state.rating === "no") continue;
      const isPick = state === slot.pick;
      const list = lists[slot.role];
      const known = list.find((item) => item.champion === state.champion);
      if (known) {
        known.games.push(slot.game);
        known.isPick ||= isPick;
        if (LEVELS.indexOf(slot.level) > LEVELS.indexOf(known.level)) known.level = slot.level;
      } else {
        list.push({
          champion: state.champion,
          todo: state.rating === "practice" ? "practise" : "ask",
          games: [slot.game],
          isPick,
          level: slot.level,
        });
      }
    }
  }
  for (const role of ROLES) {
    lists[role].sort(
      (a, b) =>
        LEVELS.indexOf(b.level) - LEVELS.indexOf(a.level) ||
        Number(b.isPick) - Number(a.isPick) ||
        a.games[0]! - b.games[0]!,
    );
  }
  return lists;
}
