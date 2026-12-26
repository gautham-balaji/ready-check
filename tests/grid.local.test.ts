/**
 * Replays real series from the licensed GRID data, which stays on this machine.
 * Skipped when the data isn't there, so it never runs in public CI.
 * Prints totals only.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { zstdDecompressSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { DRAFT_ORDER, ROLES, evaluate, type Game, type Ratings, type Slot } from "../src/rules";

const DATA = process.env.STL_DATA_DIR ?? "../stl-hackathon-2026-grid-starter";
const hasData = existsSync(join(DATA, "meta/rosters.csv"));

type Row = Record<string, string>;
function csv(path: string): Row[] {
  const [head, ...lines] = readFileSync(join(DATA, path), "utf8").trim().split(/\r?\n/).map(cells);
  return lines.map((line) => Object.fromEntries(head!.map((key, i) => [key, line[i] ?? ""])));
}
function cells(line: string): string[] {
  return [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map((m) =>
    m[1] !== undefined ? m[1].replaceAll('""', '"') : m[2]!,
  );
}

describe.skipIf(!hasData)("real series from the local GRID data", () => {
  const games = hasData
    ? csv("meta/games.csv").filter((g) => g.title === "lol" && g.session_valid === "True" && g.winner_team_id)
    : [];
  const picks = new Map<string, Row[]>();
  if (hasData) {
    for (const row of csv("meta/rosters.csv")) {
      if (row.title !== "lol" || !row.character_name) continue;
      const key = `${row.series_id}/${row.game_id}`;
      picks.set(key, [...(picks.get(key) ?? []), row]);
    }
  }

  it("agrees that every pick in a real series was still allowed", () => {
    const bySeries = Map.groupBy(games, (g) => g.series_id!);
    let checked = 0;
    for (const list of bySeries.values()) {
      list.sort((a, b) => Number(a.game_number) - Number(b.game_number));
      const us = list[0]!.team1_id;
      const ratings = Object.fromEntries(ROLES.map((r) => [r, {}])) as Ratings;
      const plan: Game[] = [];
      for (const g of list) {
        const rows = picks.get(`${g.series_id}/${g.game_id}`) ?? [];
        const ours = rows.filter((r) => r.team_id === us);
        if (ours.length !== 5) continue;
        plan.push({
          plan: Object.fromEntries(ROLES.map((r, i) => [r, { pick: ours[i]!.character_name! }])) as Record<string, Slot> as Game["plan"],
          opponentTook: rows.filter((r) => r.team_id !== us).map((r) => r.character_name!),
          bans: [],
          opponentBanned: [],
        });
      }
      for (const slot of evaluate({ us: "", opponent: "", games: plan }, ratings)) {
        expect(slot.pick.blocked).toBeNull();
        checked++;
      }
    }
    console.log(`checked ${checked} picks in ${bySeries.size} series`);
    expect(checked).toBeGreaterThan(8000);
  });

  it("follows the 20-step order whichever side drafts first", () => {
    const sample = csv("lol/series.csv").filter((s) => s.scheduled_start! >= "2026").slice(0, 60);
    const valid = new Map(games.map((g) => [g.game_id!, g]));
    let complete = 0;
    let matching = 0;
    const firstSides = new Set<string>();
    for (const s of sample) {
      const drafts = new Map<string, { team: string; action: string }[]>();
      for (const line of zstdDecompressSync(readFileSync(join(DATA, s.file!))).toString().split("\n")) {
        if (!line.includes("team-picked-character") && !line.includes("team-banned-character")) continue;
        for (const e of JSON.parse(line).events) {
          if (e.type !== "team-picked-character" && e.type !== "team-banned-character") continue;
          const id = (e.seriesState?.games ?? e.seriesStateDelta?.games)?.at(-1)?.id;
          drafts.set(id, [...(drafts.get(id) ?? []), { team: e.actor.id, action: e.action === "picked" ? "pick" : "ban" }]);
        }
      }
      for (const [id, steps] of drafts) {
        const g = valid.get(id);
        if (!g || steps.length !== 20) continue;
        complete++;
        const first = steps[0]!.team;
        firstSides.add(first === g.team1_id ? g.team1_side! : g.team2_side!);
        const same = steps.every(
          (step, i) => step.action === DRAFT_ORDER[i]!.action && (step.team === first) === (DRAFT_ORDER[i]!.team === "first"),
        );
        if (same) matching++;
      }
    }
    console.log(`${matching} of ${complete} complete drafts match`);
    expect(complete).toBeGreaterThan(50);
    expect(matching / complete).toBeGreaterThan(0.98);
    expect(firstSides.size).toBe(2);
  }, 60_000);
});
