import { withPick, type Game, type Ratings, type Role, type Series } from "../rules";

export interface Entry {
  series: Series;
  /** What the coach did to get here, for the "what changed" line. */
  did: string | null;
}

export interface State {
  now: Entry;
  past: Entry[];
  ratings: Ratings;
}

export type Action =
  | { type: "opponent"; kind: "opponentTook" | "opponentBanned"; game: number; champion: string }
  | { type: "clear-opponent"; kind: "opponentTook" | "opponentBanned"; game: number; champion: string }
  | { type: "pick"; game: number; role: Role; champion: string }
  | { type: "backup"; game: number; role: Role; champion: string }
  | { type: "undo" }
  | { type: "reset"; series: Series };

const editGame = (series: Series, index: number, edit: (game: Game) => Game): Series => ({
  ...series,
  games: series.games.map((g, i) => (i === index ? edit(g) : g)),
});

export function reduce(state: State, action: Action): State {
  const { series } = state.now;
  const next = (changed: Series, did: string): State => ({
    ...state,
    now: { series: changed, did },
    past: [...state.past, state.now],
  });
  switch (action.type) {
    case "opponent": {
      const { kind, game, champion } = action;
      if (series.games[game]![kind].includes(champion)) return state;
      const verb = kind === "opponentTook" ? "took" : "banned";
      return next(
        editGame(series, game, (g) => ({ ...g, [kind]: [...g[kind], champion] })),
        `Opponent ${verb} ${champion} in Game ${game + 1}`,
      );
    }
    case "clear-opponent": {
      const { kind, game, champion } = action;
      return next(
        editGame(series, game, (g) => ({ ...g, [kind]: g[kind].filter((c) => c !== champion) })),
        `${champion} is back in Game ${game + 1}`,
      );
    }
    case "pick":
      return next(
        withPick(series, action.game, action.role, action.champion),
        `${action.champion} is now the ${action.role} pick in Game ${action.game + 1}`,
      );
    case "backup":
      return next(
        editGame(series, action.game, (g) => ({
          ...g,
          plan: { ...g.plan, [action.role]: { ...g.plan[action.role], backup: action.champion } },
        })),
        `${action.champion} is now the ${action.role} backup in Game ${action.game + 1}`,
      );
    case "undo": {
      const last = state.past.at(-1);
      return last ? { ...state, now: last, past: state.past.slice(0, -1) } : state;
    }
    case "reset":
      return { ...state, now: { series: action.series, did: null }, past: [] };
  }
}
