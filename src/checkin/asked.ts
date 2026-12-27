import type { Game, Role } from "../rules";
import type { Asked } from "./api";

/** The champions one role has to rate, in the order the plan needs them. */
export function askedOf(games: readonly Game[], role: Role): Asked[] {
  const asked = new Map<string, Asked>();
  const add = (champion: string, game: number, backup: boolean) => {
    const entry = asked.get(champion) ?? { champion, uses: [] };
    entry.uses.push({ game, backup });
    asked.set(champion, entry);
  };
  games.forEach((game, index) => {
    const { pick, backup } = game.plan[role];
    add(pick, index, false);
    if (backup && backup !== pick) add(backup, index, true);
  });
  return [...asked.values()];
}
