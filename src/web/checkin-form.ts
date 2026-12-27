import { MAX_RATINGS, type Asked, type CheckInView } from "../checkin/api";
import champions from "../data/champions.json";
import type { Rating } from "../rules";
import { gameName, list } from "./words";

export type FormRatings = Record<string, Rating>;

export interface FormState {
  ratings: FormRatings;
  savedRatings: FormRatings;
  answeredAt: string | null;
  saving: boolean;
  error: string | null;
}

export function formFrom(view: Pick<CheckInView, "ratings" | "answeredAt">): FormState {
  return {
    ratings: { ...view.ratings },
    savedRatings: { ...view.ratings },
    answeredAt: view.answeredAt,
    saving: false,
    error: null,
  };
}

/** Picks come first, so "backup" can't seem to cover them too. */
export function whereUsed({ uses }: Asked): string {
  const games = (backup: boolean) =>
    list(uses.filter((use) => use.backup === backup).map((use) => gameName(use.game)));
  const picks = games(false);
  const backups = games(true);
  if (!picks) return `Backup in ${backups}`;
  return backups ? `${picks}, and backup in ${backups}` : picks;
}

export function ratedCount(asked: Asked[], ratings: FormRatings): number {
  return asked.filter(({ champion }) => ratings[champion] !== undefined).length;
}

export function addChampion(
  ratings: FormRatings,
  input: string,
  alreadyAsked: string[] = [],
): { ratings: FormRatings; error: string | null } {
  const name = input.trim().toLowerCase();
  const champion = champions.find((candidate) => candidate.toLowerCase() === name);
  if (!champion) return { ratings, error: "That isn't a champion." };

  const alreadyListed = [...Object.keys(ratings), ...alreadyAsked].some(
    (existing) => existing.toLowerCase() === name,
  );
  if (alreadyListed) return { ratings, error: "Already on your list." };
  if (Object.keys(ratings).length >= MAX_RATINGS) {
    return { ratings, error: `You can save up to ${MAX_RATINGS} champions.` };
  }

  return { ratings: { ...ratings, [champion]: "ready" }, error: null };
}

export function removeChampion(ratings: FormRatings, champion: string): FormRatings {
  const remaining = { ...ratings };
  delete remaining[champion];
  return remaining;
}

export function changeRating(state: FormState, champion: string, rating: Rating): FormState {
  return { ...state, ratings: { ...state.ratings, [champion]: rating }, error: null };
}

export function beginSave(state: FormState): FormState {
  return { ...state, saving: true, error: null };
}

export function finishSave(
  state: FormState,
  submittedRatings: FormRatings,
  answeredAt: string,
): FormState {
  return {
    ...state,
    savedRatings: { ...submittedRatings },
    answeredAt,
    saving: false,
    error: null,
  };
}

export function saveFailed(state: FormState, error: string): FormState {
  return { ...state, saving: false, error };
}

export function isDirty(state: FormState): boolean {
  const current = Object.entries(state.ratings);
  if (current.length !== Object.keys(state.savedRatings).length) return true;
  return current.some(([champion, rating]) => state.savedRatings[champion] !== rating);
}
