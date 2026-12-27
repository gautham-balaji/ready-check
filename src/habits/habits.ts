import { ROLES, type Role, type Series } from "../rules";
import type { PublicSeries, PublicSide } from "./types";

/** How often something happened, always kept with how often it could have. */
export interface Count {
  champion: string;
  times: number;
  outOf: number;
}

export interface GameHabits {
  /** Counted from 0. */
  game: number;
  /** How many of the team's series reached this game. */
  played: number;
  picks: (Count & { role: Role })[];
  bans: Count[];
}

export interface Threat extends Count {
  /** The game of our plan that wants this champion, counted from 0. */
  game: number;
  role: Role;
  backup: boolean;
  /** The earlier game in which the opponent picked it most often, counted from 0. */
  usually: number;
}

/** With fewer series than this, a share says more about luck than about the team. */
export const MIN_SERIES = 5;

/** One team's own picks and bans, game by game, for each series it played. Newest first. */
export function seriesOf(team: string, all: readonly PublicSeries[]): PublicSide[][] {
  return all
    .filter((s) => s.teams.includes(team))
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((s) => s.games.map((sides) => sides[s.teams[0] === team ? 0 : 1]));
}

const byCount = (a: Count, b: Count) => b.times - a.times || a.champion.localeCompare(b.champion);

/** What a team picks and bans in Game 1, Game 2 and so on. Counts only, never a prediction. */
export function habits(team: string, all: readonly PublicSeries[]): GameHabits[] {
  const series = seriesOf(team, all);
  const longest = Math.max(0, ...series.map((games) => games.length));

  return Array.from({ length: longest }, (_, game) => {
    const sides = series.flatMap((games) => games[game] ?? []);
    const outOf = sides.length;
    const picks = new Map<string, Count & { role: Role }>();
    const bans = new Map<string, Count>();
    for (const side of sides) {
      side.picks.forEach((champion, i) => {
        // The same champion in two roles is two habits.
        const role = ROLES[i]!;
        const key = `${role}/${champion}`;
        picks.set(key, { champion, role, outOf, times: (picks.get(key)?.times ?? 0) + 1 });
      });
      for (const champion of side.bans) {
        bans.set(champion, { champion, outOf, times: (bans.get(champion)?.times ?? 0) + 1 });
      }
    }
    return { game, played: outOf, picks: [...picks.values()].sort(byCount), bans: [...bans.values()].sort(byCount) };
  });
}

/**
 * In how many of the team's series that reached this game had it already picked
 * the champion? Under Fearless rules, that champion was gone for both teams.
 */
export function pickedBefore(champion: string, game: number, series: readonly PublicSide[][]): Count {
  const reached = series.filter((games) => games.length > game);
  const times = reached.filter((games) => games.slice(0, game).some((side) => side.picks.includes(champion))).length;
  return { champion, times, outOf: reached.length };
}

/**
 * Champions our plan is saving for a later game that this opponent tends to
 * pick earlier, most often first and each champion once. These are the ones worth testing with
 * "opponent took this". Games the opponent rarely reached are left out.
 */
export function threats(
  plan: Series,
  opponent: string,
  all: readonly PublicSeries[],
  minSeries = MIN_SERIES,
): Threat[] {
  const series = seriesOf(opponent, all);
  const found = plan.games.flatMap((game, index) =>
    ROLES.flatMap((role) => {
      const { pick, backup } = game.plan[role];
      return [pick, backup].flatMap((champion, i): Threat[] => {
        if (!champion) return [];
        const count = pickedBefore(champion, index, series);
        if (count.times === 0 || count.outOf < minSeries) return [];
        return [{ ...count, game: index, role, backup: i === 1, usually: usualGame(champion, index, series) }];
      });
    }),
  );
  found.sort((a, b) => b.times / b.outOf - a.times / a.outOf || b.outOf - a.outOf || a.game - b.game);
  return found.filter((threat, i) => found.findIndex((t) => t.champion === threat.champion) === i);
}

function usualGame(champion: string, before: number, series: readonly PublicSide[][]): number {
  const times = Array.from(
    { length: before },
    (_, game) => series.filter((games) => games.length > before && games[game]!.picks.includes(champion)).length,
  );
  return times.indexOf(Math.max(...times));
}

/** Teams with enough series to say something about, apart from our own. */
export function opponents(us: string, all: readonly PublicSeries[], minSeries = MIN_SERIES): string[] {
  const played = Map.groupBy(all.flatMap((s) => s.teams), (team) => team);
  return [...played]
    .filter(([team, times]) => team !== us && times.length >= minSeries)
    .map(([team]) => team)
    .sort((a, b) => a.localeCompare(b));
}
