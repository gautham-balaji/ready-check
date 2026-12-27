import type { D1Database } from "@cloudflare/workers-types";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { CheckInView, CoachView, CreatedSeries } from "../src/checkin/api";
import { sampleSeries } from "../src/data/sample";
import { ROLES } from "../src/rules";
import { MAX_NEW_PER_DAY, createSeries, readPlayer } from "../src/server/store";
import { handle } from "../src/server/worker";

const { games } = sampleSeries;
let env: { DB: D1Database };
let local: Miniflare;

beforeAll(async () => {
  // Cloudflare's own local database, kept in memory and thrown away afterwards.
  const worker = "export default { fetch: () => new Response() }";
  local = new Miniflare(convertV4MiniflareOptions({ modules: true, script: worker, d1Databases: ["DB"] }));
  env = { DB: (await local.getD1Database("DB")) as unknown as D1Database };
}, 60_000);
afterAll(() => local.dispose());

async function call<T = { error: string }>(method: string, path: string, token?: string, body?: unknown) {
  const response = await handle(
    new Request(`https://ready.check${path}`, {
      method,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
    }),
    env,
  );
  return { status: response.status, body: (await response.json()) as T };
}

let made: CreatedSeries;
beforeEach(async () => {
  made = (await call<CreatedSeries>("POST", "/api/series", undefined, { games })).body;
});

const checkIn = (token: string) => call<CheckInView>("GET", "/api/checkin", token);
const answer = (token: string, ratings: unknown) => call<CheckInView>("PUT", "/api/checkin", token, { ratings });
const coach = () => call<CoachView>("GET", "/api/coach", made.coach);

describe("the player check-in", () => {
  it("gives the coach and every player a different link", () => {
    expect(new Set([made.coach, ...Object.values(made.players)]).size).toBe(6);
    expect(Object.values(made.answers)).toEqual([null, null, null, null, null]);
  });

  it("asks a player only about their own role, once per champion", async () => {
    const { body } = await checkIn(made.players.mid);
    expect(body.role).toBe("mid");
    expect(body.asked.find((a) => a.champion === "Viktor")!.uses).toEqual([
      { game: 1, backup: true },
      { game: 3, backup: false },
    ]);
    const planned = games.flatMap((g) => [g.plan.mid.pick, g.plan.mid.backup]);
    expect(new Set(body.asked.map((a) => a.champion))).toEqual(new Set(planned));
    expect(body.asked).toHaveLength(new Set(planned).size);
    expect(body.ratings).toEqual({});
    expect(body.answeredAt).toBeNull();
  });

  it("saves answers, and the coach sees them", async () => {
    const saved = await answer(made.players.mid, { Azir: "ready", Viktor: "practice", Hwei: "ready" });
    expect(saved.status).toBe(200);
    expect(saved.body.answeredAt).not.toBeNull();
    expect((await checkIn(made.players.mid)).body.ratings).toEqual({ Azir: "ready", Viktor: "practice", Hwei: "ready" });
    const { answers } = (await coach()).body;
    expect(answers.mid!.ratings).toEqual({ Azir: "ready", Viktor: "practice", Hwei: "ready" });
    expect(answers.top).toBeNull();
  });

  it("replaces earlier answers, so a removed champion is unrated again", async () => {
    await answer(made.players.mid, { Azir: "ready", Hwei: "ready" });
    await answer(made.players.mid, { Azir: "no" });
    expect((await coach()).body.answers.mid!.ratings).toEqual({ Azir: "no" });
  });

  it("shows players a plan the coach has changed, and keeps their answers", async () => {
    await answer(made.players.mid, { Azir: "ready" });
    const changed = structuredClone(games);
    changed[0]!.plan.mid = { pick: "Hwei" };
    expect((await call("PUT", "/api/coach", made.coach, { games: changed })).status).toBe(200);
    const { body } = await checkIn(made.players.mid);
    expect(body.asked[0]).toEqual({ champion: "Hwei", uses: [{ game: 0, backup: false }] });
    expect(body.ratings).toEqual({ Azir: "ready" });
  });
});

describe("one player's link can't reach another player's ratings", () => {
  const secret = { Rumble: "no" };
  beforeEach(async () => {
    await answer(made.players.top, secret);
  });

  it("never shows them", async () => {
    for (const role of ROLES.filter((r) => r !== "top")) {
      const { body } = await checkIn(made.players[role]);
      expect(body.role).toBe(role);
      expect(body.ratings).toEqual({});
      expect(JSON.stringify(body)).not.toContain("Rumble");
      expect(JSON.stringify(body)).not.toContain(made.players.top);
    }
  });

  it("never changes them, even when the request names the other role", async () => {
    const tricks = [
      { ratings: { Rumble: "ready" }, role: "top" },
      { ratings: { Rumble: "ready" }, token: made.players.top },
    ];
    for (const body of tricks) await call("PUT", "/api/checkin?role=top", made.players.mid, body);
    const { answers } = (await coach()).body;
    expect(answers.top!.ratings).toEqual(secret);
    expect(answers.mid!.ratings).toEqual({ Rumble: "ready" });
  });

  it("doesn't open the coach's board", async () => {
    expect((await call("GET", "/api/coach", made.players.mid)).status).toBe(401);
    expect((await call("PUT", "/api/coach", made.players.mid, { games })).status).toBe(401);
  });

  it("keeps two series apart", async () => {
    const other = (await call<CreatedSeries>("POST", "/api/series", undefined, { games })).body;
    expect((await checkIn(other.players.top)).body.ratings).toEqual({});
    expect((await call<CoachView>("GET", "/api/coach", other.coach)).body.answers.top).toBeNull();
  });
});

describe("bad links and bad data", () => {
  it("gives every bad link the same answer", async () => {
    const replies = await Promise.all([
      call("GET", "/api/checkin"),
      call("GET", "/api/checkin", "short"),
      call("GET", "/api/checkin", "A".repeat(22)),
      call("GET", "/api/checkin", made.coach),
      call("GET", "/api/coach", "A".repeat(22)),
      call("PUT", "/api/checkin", "A".repeat(22), { ratings: {} }),
    ]);
    for (const reply of replies) expect(reply).toEqual({ status: 401, body: replies[0]!.body });
  });

  it("refuses answers it doesn't understand and keeps the old ones", async () => {
    await answer(made.players.mid, { Azir: "ready" });
    const tooMany = Object.fromEntries(Array.from({ length: 61 }, (_, i) => [`Champion ${i}`, "ready"]));
    for (const ratings of [{ Azir: "maybe" }, { "<b>Azir</b>": "ready" }, ["Azir"], null, "ready", tooMany]) {
      expect((await answer(made.players.mid, ratings)).status).toBe(400);
    }
    expect((await call("PUT", "/api/checkin", made.players.mid, "{not json")).status).toBe(400);
    expect((await checkIn(made.players.mid)).body.ratings).toEqual({ Azir: "ready" });
  });

  it("refuses a plan it doesn't understand", async () => {
    const unknown = structuredClone(games);
    unknown[0]!.plan.top.pick = "Not A Champion";
    for (const bad of [[], [...games, ...games], unknown, [{}], "x"]) {
      expect((await call("POST", "/api/series", undefined, { games: bad })).status).toBe(400);
    }
  });

  it("stores no link that would open anything", async () => {
    const rows = await env.DB.prepare("SELECT * FROM series, players").all();
    const stored = JSON.stringify(rows.results);
    for (const token of [made.coach, ...Object.values(made.players)]) expect(stored).not.toContain(token);
  });
});

describe("keeping the demo tidy", () => {
  it("deletes series after 30 days", async () => {
    const day = 24 * 60 * 60 * 1000;
    const start = Date.parse("2020-01-01");
    await createSeries(env.DB, games, start);
    const count = async () =>
      (await env.DB.prepare("SELECT COUNT(*) AS n FROM series WHERE created_at = ?").bind(start).first<{ n: number }>())!.n;
    await createSeries(env.DB, games, start + 29 * day);
    expect(await count()).toBe(1);
    await createSeries(env.DB, games, start + 31 * day);
    expect(await count()).toBe(0);
    expect(await readPlayer(env.DB, made.players.top)).not.toBeNull();
  });

  it("stops making new ones when a day's limit is reached", async () => {
    const now = Date.parse("2040-01-01");
    await env.DB.batch(
      Array.from({ length: MAX_NEW_PER_DAY }, (_, i) =>
        env.DB.prepare("INSERT INTO series (coach_hash, games, created_at) VALUES (?, '[]', ?)").bind(`full-${i}`, now),
      ),
    );
    expect(await createSeries(env.DB, games, now)).toBeNull();
  });
});
