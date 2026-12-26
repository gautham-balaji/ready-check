import { ROLES, type Game, type Ratings, type Role, type Series, type Slot } from "../src/rules";

/** A game whose five picks are unique to it, so tests only state what matters. */
export function game(n: number, plan: Partial<Record<Role, Slot>> = {}, rest: Partial<Game> = {}): Game {
  const base = Object.fromEntries(
    ROLES.map((role) => [role, { pick: `${role}-${n}` }]),
  ) as Record<Role, Slot>;
  return { plan: { ...base, ...plan }, bans: [], opponentTook: [], opponentBanned: [], ...rest };
}

export const series = (...games: Game[]): Series => ({ us: "Us", opponent: "Them", games });

/** Everything named in the plan is rated ready, unless a test says otherwise. */
export function allReady(s: Series, changes: Partial<Record<Role, Ratings[Role]>> = {}): Ratings {
  return Object.fromEntries(
    ROLES.map((role) => {
      const ratings: Ratings[Role] = {};
      for (const g of s.games) {
        ratings[g.plan[role].pick] = "ready";
        if (g.plan[role].backup) ratings[g.plan[role].backup] = "ready";
      }
      return [role, { ...ratings, ...changes[role] }];
    }),
  ) as Ratings;
}
