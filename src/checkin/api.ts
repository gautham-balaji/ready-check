/** The messages between the web pages and the server. Both sides import these. */
import type { Game, Rating, Role } from "../rules";

export interface Asked {
  champion: string;
  /** Where the plan uses the champion. Games are counted from 0. */
  uses: { game: number; backup: boolean }[];
}

/** GET and PUT /api/checkin, with a player's token. One player only ever sees this. */
export interface CheckInView {
  us: string;
  opponent: string;
  role: Role;
  /** The champions this player should rate, in the order the plan needs them. */
  asked: Asked[];
  /** What this player has answered, including champions that aren't in the plan. */
  ratings: Record<string, Rating>;
  /** ISO time of the last save, or null before the first one. */
  answeredAt: string | null;
}

/** Body of PUT /api/checkin. Replaces all of this player's answers. */
export interface CheckInAnswers {
  ratings: Record<string, Rating>;
}

export interface Answer {
  ratings: Record<string, Rating>;
  answeredAt: string;
}

/** GET and PUT /api/coach, and POST /api/series. */
export interface CoachView {
  games: Game[];
  /** The secret part of each player's link. */
  players: Record<Role, string>;
  /** Null until the player answers. */
  answers: Record<Role, Answer | null>;
}

export interface CreatedSeries extends CoachView {
  /** The secret part of the coach's own link. */
  coach: string;
}

/** Body of POST /api/series and PUT /api/coach. */
export interface PlanBody {
  games: Game[];
}

/** The most champions one player can rate. */
export const MAX_RATINGS = 60;
