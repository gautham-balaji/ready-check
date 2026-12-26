import {
  LEVELS,
  ROLES,
  type Blocked,
  type ChampionState,
  type Game,
  type Level,
  type Ratings,
  type Role,
  type Series,
  type SlotReport,
} from "./types";

type Gone = Extract<Blocked, { why: "used" | "taken" }>;

const usable = (state: ChampionState | null): state is ChampionState =>
  state !== null && state.blocked === null && state.rating !== "no";

const isReady = (state: ChampionState | null): boolean =>
  usable(state) && state.rating === "ready";

export const worse = (a: Level, b: Level): boolean => LEVELS.indexOf(a) > LEVELS.indexOf(b);

/**
 * Checks every slot of the plan, game by game.
 *
 * Fearless Draft: a champion picked by either team is gone for the rest of the
 * series. Bans last one game. When a planned pick can't be played, the backup
 * steps in and is used up instead, which can break a later game that was
 * counting on it.
 */
export function evaluate(series: Series, ratings: Ratings): SlotReport[] {
  const gone = new Map<string, Gone>();
  return series.games.flatMap((game, index) => {
    const reports = evaluateGame(game, index, ratings, gone);
    for (const report of reports) {
      if (report.playing) {
        const asBackup = report.playing !== report.pick.champion;
        gone.set(report.playing, { why: "used", game: index, role: report.role, asBackup });
      }
    }
    for (const champion of game.opponentTook) {
      if (!gone.has(champion)) gone.set(champion, { why: "taken", game: index });
    }
    return reports;
  });
}

function evaluateGame(
  game: Game,
  index: number,
  ratings: Ratings,
  gone: ReadonlyMap<string, Gone>,
): SlotReport[] {
  const claimed = new Map<string, Role>();

  const stateOf = (champion: string, role: Role): ChampionState => {
    const claimedBy = claimed.get(champion);
    let blocked: Blocked | null = gone.get(champion) ?? null;
    if (!blocked && game.opponentTook.includes(champion)) blocked = { why: "taken", game: index };
    if (!blocked && game.bans.includes(champion)) blocked = { why: "banned", by: "us" };
    if (!blocked && game.opponentBanned.includes(champion)) blocked = { why: "banned", by: "them" };
    if (!blocked && claimedBy && claimedBy !== role) blocked = { why: "double", role: claimedBy };
    return { champion, blocked, rating: ratings[role][champion] ?? null };
  };

  // Planned picks claim their champions before any backup does.
  const picks = new Map<Role, ChampionState>();
  for (const role of ROLES) {
    const pick = stateOf(game.plan[role].pick, role);
    picks.set(role, pick);
    if (usable(pick)) claimed.set(pick.champion, role);
  }

  return ROLES.map((role) => {
    const pick = picks.get(role)!;
    const name = game.plan[role].backup;
    const backup = name && name !== pick.champion ? stateOf(name, role) : null;

    const pickHolds = usable(pick);
    const playing = pickHolds ? pick.champion : usable(backup) ? backup.champion : null;
    if (playing) claimed.set(playing, role);

    const base: Level = !pickHolds ? "broken" : pick.rating === "ready" ? "ready" : "shaky";
    const covered = isReady(backup);
    const level = covered ? LEVELS[Math.max(0, LEVELS.indexOf(base) - 1)]! : base;

    return { game: index, role, level, pick, backup, playing, thin: pickHolds && !covered };
  });
}

/** Slots that differ between two checks of the same series. */
export function changedSlots(before: SlotReport[], after: SlotReport[]): SlotReport[] {
  return after.filter((slot, i) => {
    const old = before[i]!;
    return slot.level !== old.level || slot.playing !== old.playing;
  });
}
