import type { D1Database } from "@cloudflare/workers-types";
import type { Answer } from "../checkin/api";
import { ROLES, type Game, type Rating, type Role } from "../rules";
import { hash, newToken, playerToken } from "./tokens";

const DAY = 24 * 60 * 60 * 1000;
const KEEP_DAYS = 30;
/** Keeps a public demo inside the free plan. */
export const MAX_NEW_PER_DAY = 300;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS series (
    coach_hash TEXT PRIMARY KEY,
    games TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  "CREATE INDEX IF NOT EXISTS series_created ON series (created_at)",
  `CREATE TABLE IF NOT EXISTS players (
    token_hash TEXT PRIMARY KEY,
    coach_hash TEXT NOT NULL,
    role TEXT NOT NULL,
    ratings TEXT,
    answered_at INTEGER
  )`,
  "CREATE INDEX IF NOT EXISTS players_series ON players (coach_hash)",
];

const ready = new WeakMap<D1Database, Promise<unknown>>();

/** Creates the tables the first time each running copy of the server needs them. */
function prepare(db: D1Database): Promise<unknown> {
  let done = ready.get(db);
  if (!done) {
    done = db.batch(SCHEMA.map((sql) => db.prepare(sql)));
    done.catch(() => ready.delete(db));
    ready.set(db, done);
  }
  return done;
}

export interface Player {
  games: Game[];
  role: Role;
  ratings: Record<string, Rating>;
  answeredAt: string | null;
}

interface PlayerRow {
  role: Role;
  ratings: string | null;
  answered_at: number | null;
}

const time = (ms: number) => new Date(ms).toISOString();

/** Returns the coach's token, or null when today's limit is reached. */
export async function createSeries(db: D1Database, games: Game[], now = Date.now()): Promise<string | null> {
  await prepare(db);
  const today = await db
    .prepare("SELECT COUNT(*) AS n FROM series WHERE created_at > ?")
    .bind(now - DAY)
    .first<{ n: number }>();
  if (today!.n >= MAX_NEW_PER_DAY) return null;

  const coach = newToken();
  const coachHash = await hash(coach);
  const old = now - KEEP_DAYS * DAY;
  const players = await Promise.all(ROLES.map(async (role) => [await hash(await playerToken(coach, role)), role] as const));
  await db.batch([
    db.prepare("DELETE FROM players WHERE coach_hash IN (SELECT coach_hash FROM series WHERE created_at < ?)").bind(old),
    db.prepare("DELETE FROM series WHERE created_at < ?").bind(old),
    db.prepare("INSERT INTO series (coach_hash, games, created_at) VALUES (?, ?, ?)").bind(coachHash, JSON.stringify(games), now),
    ...players.map(([tokenHash, role]) =>
      db.prepare("INSERT INTO players (token_hash, coach_hash, role) VALUES (?, ?, ?)").bind(tokenHash, coachHash, role),
    ),
  ]);
  return coach;
}

export async function readSeries(
  db: D1Database,
  coach: string,
): Promise<{ games: Game[]; answers: Record<Role, Answer | null> } | null> {
  await prepare(db);
  const coachHash = await hash(coach);
  const series = await db.prepare("SELECT games FROM series WHERE coach_hash = ?").bind(coachHash).first<{ games: string }>();
  if (!series) return null;
  const { results } = await db
    .prepare("SELECT role, ratings, answered_at FROM players WHERE coach_hash = ?")
    .bind(coachHash)
    .all<PlayerRow>();
  const answers = Object.fromEntries(
    results.map((row) => [
      row.role,
      row.ratings && row.answered_at ? { ratings: JSON.parse(row.ratings), answeredAt: time(row.answered_at) } : null,
    ]),
  ) as Record<Role, Answer | null>;
  return { games: JSON.parse(series.games), answers };
}

export async function savePlan(db: D1Database, coach: string, games: Game[]): Promise<boolean> {
  await prepare(db);
  const { meta } = await db
    .prepare("UPDATE series SET games = ? WHERE coach_hash = ?")
    .bind(JSON.stringify(games), await hash(coach))
    .run();
  return meta.changes > 0;
}

export async function readPlayer(db: D1Database, token: string): Promise<Player | null> {
  await prepare(db);
  const row = await db
    .prepare(
      `SELECT players.role, players.ratings, players.answered_at, series.games
       FROM players JOIN series ON series.coach_hash = players.coach_hash
       WHERE players.token_hash = ?`,
    )
    .bind(await hash(token))
    .first<PlayerRow & { games: string }>();
  return (
    row && {
      games: JSON.parse(row.games),
      role: row.role,
      ratings: row.ratings ? JSON.parse(row.ratings) : {},
      answeredAt: row.answered_at ? time(row.answered_at) : null,
    }
  );
}

/** The token alone decides whose answers change. */
export async function saveRatings(
  db: D1Database,
  token: string,
  ratings: Record<string, Rating>,
  now = Date.now(),
): Promise<boolean> {
  await prepare(db);
  const { meta } = await db
    .prepare("UPDATE players SET ratings = ?, answered_at = ? WHERE token_hash = ?")
    .bind(JSON.stringify(ratings), now, await hash(token))
    .run();
  return meta.changes > 0;
}
