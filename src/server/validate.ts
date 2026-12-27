import champions from "../data/champions.json";
import { MAX_RATINGS } from "../checkin/api";
import { ROLES, type Game, type Rating, type Role, type Slot } from "../rules";

const known = new Set(champions);
const RATINGS: ReadonlySet<unknown> = new Set<Rating>(["ready", "practice", "no"]);

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isChampion = (value: unknown): value is string => typeof value === "string" && known.has(value);

/** Returns a clean copy, so nothing unexpected is ever stored, or null when it isn't valid. */
export function readRatings(body: unknown): Record<string, Rating> | null {
  if (!isObject(body) || !isObject(body.ratings)) return null;
  const entries = Object.entries(body.ratings);
  if (entries.length > MAX_RATINGS) return null;
  if (!entries.every(([champion, rating]) => isChampion(champion) && RATINGS.has(rating))) return null;
  return Object.fromEntries(entries) as Record<string, Rating>;
}

export function readGames(body: unknown): Game[] | null {
  if (!isObject(body) || !Array.isArray(body.games)) return null;
  if (body.games.length < 1 || body.games.length > 5) return null;
  const games = body.games.map(readGame);
  return games.every((game) => game !== null) ? games : null;
}

function readGame(game: unknown): Game | null {
  if (!isObject(game) || !isObject(game.plan)) return null;
  const slots = ROLES.map((role) => readSlot((game.plan as Record<string, unknown>)[role]));
  if (!slots.every((slot) => slot !== null)) return null;
  const bans = readList(game.bans, 5);
  const opponentTook = readList(game.opponentTook, 20);
  const opponentBanned = readList(game.opponentBanned, 20);
  if (!bans || !opponentTook || !opponentBanned) return null;
  const plan = Object.fromEntries(ROLES.map((role, i) => [role, slots[i]])) as Record<Role, Slot>;
  return { plan, bans, opponentTook, opponentBanned };
}

function readSlot(slot: unknown): Slot | null {
  if (!isObject(slot) || !isChampion(slot.pick)) return null;
  if (slot.backup === undefined) return { pick: slot.pick };
  return isChampion(slot.backup) ? { pick: slot.pick, backup: slot.backup } : null;
}

const readList = (list: unknown, most: number): string[] | null =>
  Array.isArray(list) && list.length <= most && list.every(isChampion) ? list : null;
