import type { D1Database } from "@cloudflare/workers-types";
import type { CheckInView, CoachView, CreatedSeries } from "../checkin/api";
import { askedOf } from "../checkin/asked";
import { sampleSeries } from "../data/sample";
import { ROLES, type Role } from "../rules";
import { createSeries, readPlayer, readSeries, savePlan, saveRatings, type Player } from "./store";
import { playerToken } from "./tokens";
import { readGames, readRatings } from "./validate";

export interface Env {
  DB: D1Database;
}

const MAX_BODY = 20_000;

const reply = (body: unknown, status = 200): Response =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

// The same answer for every bad link, so it gives nothing away.
const badLink = () => reply({ error: "This link doesn't work. Ask your coach for a new one." }, 401);
const badBody = (error: string) => reply({ error }, 400);

function tokenOf(request: Request): string | null {
  const match = /^Bearer ([\w-]{22})$/.exec(request.headers.get("Authorization") ?? "");
  return match ? match[1]! : null;
}

async function bodyOf(request: Request): Promise<unknown> {
  const text = await request.text();
  if (text.length > MAX_BODY) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function coachView(env: Env, coach: string): Promise<CoachView | null> {
  const series = await readSeries(env.DB, coach);
  if (!series) return null;
  const links = await Promise.all(ROLES.map(async (role) => [role, await playerToken(coach, role)]));
  return { ...series, players: Object.fromEntries(links) as Record<Role, string> };
}

const playerView = (player: Player): CheckInView => ({
  us: sampleSeries.us,
  opponent: sampleSeries.opponent,
  role: player.role,
  asked: askedOf(player.games, player.role),
  ratings: player.ratings,
  answeredAt: player.answeredAt,
});

export async function handle(request: Request, env: Env): Promise<Response> {
  const route = `${request.method} ${new URL(request.url).pathname}`;
  const token = tokenOf(request);

  switch (route) {
    case "POST /api/series": {
      const games = readGames(await bodyOf(request));
      if (!games) return badBody("This plan can't be saved.");
      const coach = await createSeries(env.DB, games);
      if (!coach) return reply({ error: "Too many new check-ins today. Try again tomorrow." }, 429);
      return reply({ coach, ...(await coachView(env, coach))! } satisfies CreatedSeries, 201);
    }
    case "GET /api/coach": {
      const view = token && (await coachView(env, token));
      return view ? reply(view) : badLink();
    }
    case "PUT /api/coach": {
      if (!token) return badLink();
      const games = readGames(await bodyOf(request));
      if (!games) return badBody("This plan can't be saved.");
      return (await savePlan(env.DB, token, games)) ? reply(await coachView(env, token)) : badLink();
    }
    case "GET /api/checkin": {
      const player = token && (await readPlayer(env.DB, token));
      return player ? reply(playerView(player)) : badLink();
    }
    case "PUT /api/checkin": {
      if (!token) return badLink();
      const ratings = readRatings(await bodyOf(request));
      if (!ratings) return badBody("These answers can't be saved.");
      if (!(await saveRatings(env.DB, token, ratings))) return badLink();
      return reply(playerView((await readPlayer(env.DB, token))!));
    }
    default:
      return reply({ error: "Not found." }, 404);
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    try {
      return await handle(request, env);
    } catch (error) {
      console.error(error);
      return reply({ error: "Something went wrong on our side. Try again." }, 500);
    }
  },
};
