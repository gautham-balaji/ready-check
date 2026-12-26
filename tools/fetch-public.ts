/**
 * Rebuilds the public data the demo is allowed to ship:
 * - src/data/champions.json, from Riot's Data Dragon
 * - src/data/public-series.json, from Leaguepedia (CC BY-SA 3.0)
 *
 *     node tools/fetch-public.ts
 */
import { writeFile } from "node:fs/promises";
import { setTimeout as wait } from "node:timers/promises";
import type { PublicData, PublicGame, PublicSeries } from "../src/habits/types.ts";

const EVENTS = [
  "LCS/2026 Season/Lock-In",
  "2026 First Stand",
  "LCS/2026 Season/Spring Season",
  "LCS/2026 Season/Spring Playoffs",
  "2026 Mid-Season Invitational",
  "LCS/2026 Season/Summer Season",
  "LCS/2026 Season/Summer Playoffs",
  "2026 Season World Championship/Play-In",
  "2026 Season World Championship/Main Event",
];

/** Leaguepedia's short names for champions that Riot spells out. */
const RIOT_NAMES: Record<string, string> = { Nunu: "Nunu & Willump", Renata: "Renata Glasc" };

const API = "https://lol.fandom.com/api.php";
const DDRAGON = "https://ddragon.leagueoflegends.com";
const HEADERS = { "User-Agent": "ready-check/0.1 (non-commercial hackathon project)" };
const PAGE = 500;
const PAUSE_MS = 4000;

type Row = Record<string, string | null>;

async function getJson(url: string): Promise<any> {
  const response = await fetch(url, { headers: HEADERS });
  if (!response.ok) throw new Error(`${response.status} from ${new URL(url).host}`);
  return response.json();
}

async function cargo(query: Record<string, string>): Promise<Row[]> {
  const rows: Row[] = [];
  for (;;) {
    const params = new URLSearchParams({
      action: "cargoquery", format: "json", limit: String(PAGE), offset: String(rows.length), ...query,
    });
    const body = await getJson(`${API}?${params}`);
    if (body.error) throw new Error(`Leaguepedia: ${body.error.info}`);
    const page: Row[] = body.cargoquery.map((entry: { title: Row }) => entry.title);
    rows.push(...page);
    if (page.length < PAGE) return rows;
    await wait(PAUSE_MS);
  }
}

async function fetchChampions(): Promise<{ version: string; names: string[] }> {
  const [version] = await getJson(`${DDRAGON}/api/versions.json`);
  const { data } = await getJson(`${DDRAGON}/cdn/${version}/data/en_US/champion.json`);
  const names = Object.values<{ name: string }>(data).map((champion) => champion.name);
  return { version, names: names.sort((a, b) => a.localeCompare(b, "en")) };
}

async function fetchSeries(known: ReadonlySet<string>): Promise<PublicSeries[]> {
  const steps = [1, 2, 3, 4, 5];
  const rows = await cargo({
    tables: "PicksAndBansS7=P,MatchSchedule=M",
    join_on: "P.MatchId=M.MatchId",
    fields: [
      "M.MatchId=id", "M.OverviewPage=event", "M.DateTime_UTC=date", "M.BestOf=bestOf",
      "P.N_GameInMatch=game", "P.Team1=blue", "P.Team2=red",
      "P.Team1PicksByRoleOrder=bluePicks", "P.Team2PicksByRoleOrder=redPicks",
      ...steps.map((n) => `P.Team1Ban${n}=blueBan${n}`), ...steps.map((n) => `P.Team2Ban${n}=redBan${n}`),
    ].join(","),
    where: `M.OverviewPage IN (${EVENTS.map((e) => `"${e}"`).join(",")}) AND M.BestOf >= 3`,
    order_by: "M.DateTime_UTC,M.MatchId,P.N_GameInMatch",
  });

  const champion = (name: string): string => {
    const official = RIOT_NAMES[name] ?? name;
    if (!known.has(official)) throw new Error(`Unknown champion "${name}"`);
    return official;
  };
  const picks = (list: string | null | undefined): string[] => (list ? list.split(",").map((n) => champion(n.trim())) : []);
  // A missed ban is stored as "None" or left empty.
  const bans = (row: Row, side: string): string[] =>
    steps.map((n) => row[`${side}Ban${n}`]).filter((n): n is string => !!n && n !== "None").map(champion);

  const series: PublicSeries[] = [];
  const skipped: string[] = [];
  for (const [id, list] of Map.groupBy(rows, (row) => row.id!)) {
    const first = list[0]!;
    const teams: [string, string] = [first.blue!, first.red!].sort() as [string, string];
    const games = list.map((row): PublicGame => {
      const blue = { picks: picks(row.bluePicks), bans: bans(row, "blue") };
      const red = { picks: picks(row.redPicks), bans: bans(row, "red") };
      return row.blue === teams[0] ? [blue, red] : [red, blue];
    });
    const numbered = list.every((row, i) => Number(row.game) === i + 1);
    const sameTeams = list.every((row) => teams.includes(row.blue!) && teams.includes(row.red!));
    const complete = games.every((sides) => sides.every((side) => side.picks.length === 5));
    if (!numbered || !sameTeams || !complete) {
      skipped.push(id);
      continue;
    }
    series.push({ id, event: first.event!, date: first.date!.slice(0, 10), bestOf: Number(first.bestOf), teams, games });
  }
  if (skipped.length) console.log(`Skipped ${skipped.length} incomplete series:\n  ${skipped.join("\n  ")}`);
  return series;
}

const champions = await fetchChampions();
const series = await fetchSeries(new Set(champions.names));
const data: PublicData = {
  source: "Leaguepedia",
  sourceUrl: "https://lol.fandom.com",
  licence: "CC BY-SA 3.0",
  licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
  fetched: new Date().toISOString().slice(0, 10),
  series,
};

const out = new URL("../src/data/", import.meta.url);
await writeFile(new URL("champions.json", out), `[\n${champions.names.map((name) => JSON.stringify(name)).join(",\n")}\n]\n`);
await writeFile(
  new URL("public-series.json", out),
  // One series per line, so a refresh gives a readable diff.
  JSON.stringify({ ...data, series: [] }).replace('"series":[]}', `"series":[\n${series.map((s) => JSON.stringify(s)).join(",\n")}\n]}\n`),
);

const games = series.reduce((total, s) => total + s.games.length, 0);
console.log(`${champions.names.length} champions from Data Dragon ${champions.version}`);
console.log(`${series.length} series and ${games} games from Leaguepedia`);
