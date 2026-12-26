export const ROLES = ["top", "jungle", "mid", "bot", "support"] as const;
export type Role = (typeof ROLES)[number];

/** What a player said about a champion. A missing rating means they haven't answered. */
export type Rating = "ready" | "practice" | "no";
export type Ratings = Record<Role, Record<string, Rating>>;

export interface Slot {
  pick: string;
  backup?: string;
}

export interface Game {
  plan: Record<Role, Slot>;
  /** Champions we plan to ban. A ban lasts one game. */
  bans: string[];
  /** Champions the opponent picks, or that the coach wants to test. Gone for the rest of the series. */
  opponentTook: string[];
  /** Champions the opponent bans. A ban lasts one game. */
  opponentBanned: string[];
}

export interface Series {
  us: string;
  opponent: string;
  games: Game[];
}

/** From best to worst, so levels can be compared by index. */
export const LEVELS = ["ready", "shaky", "broken"] as const;
export type Level = (typeof LEVELS)[number];

/** Why a champion can't be played in a game. */
export type Blocked =
  | { why: "used"; game: number; role: Role; asBackup: boolean }
  | { why: "taken"; game: number }
  | { why: "banned"; by: "us" | "them" }
  | { why: "double"; role: Role };

export interface ChampionState {
  champion: string;
  blocked: Blocked | null;
  rating: Rating | null;
}

export interface SlotReport {
  /** Counted from 0. */
  game: number;
  role: Role;
  level: Level;
  pick: ChampionState;
  backup: ChampionState | null;
  /** The champion this slot ends up on, or null when neither can be played. */
  playing: string | null;
  /** True when the pick holds but nothing ready stands behind it. */
  thin: boolean;
}
