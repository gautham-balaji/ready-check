import { ROLES, type ChampionState, type Role, type SlotReport } from "../rules";

export const roleName: Record<Role, string> = {
  top: "Top",
  jungle: "Jungle",
  mid: "Mid",
  bot: "Bot",
  support: "Support",
};

export const gameName = (index: number) => `Game ${index + 1}`;

export function list(items: string[]): string {
  if (items.length < 2) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

/** Says which ratings are made up, on every screen that uses them. */
export function sampleNote(answered: Role[]): string {
  if (!answered.length) return "Sample plan and sample ratings, made up for this demo";
  if (answered.length === ROLES.length) return "Sample plan, rated through the players' links";
  const who = list(answered.map((role) => roleName[role].toLowerCase()));
  return `Sample plan. Ratings are made up, except for ${who}`;
}

/** One plain sentence on where a champion stands in this slot. */
export function describe(state: ChampionState): string {
  const { champion, blocked, rating } = state;
  if (blocked) {
    switch (blocked.why) {
      case "used":
        return blocked.asBackup
          ? `${champion} is gone: it stepped in as the ${roleName[blocked.role].toLowerCase()} backup in ${gameName(blocked.game)}.`
          : `${champion} is gone: we play it ${roleName[blocked.role].toLowerCase()} in ${gameName(blocked.game)}.`;
      case "taken":
        return `${champion} is gone: the opponent took it in ${gameName(blocked.game)}.`;
      case "banned":
        return blocked.by === "us" ? `We ban ${champion} this game.` : `The opponent bans ${champion} this game.`;
      case "double":
        return `${champion} is already our ${roleName[blocked.role].toLowerCase()} pick this game.`;
    }
  }
  switch (rating) {
    case "ready":
      return `The player rated ${champion} ready.`;
    case "practice":
      return `The player wants more practice on ${champion}.`;
    case "no":
      return `The player said no to ${champion}.`;
    case null:
      return `The player hasn't rated ${champion} yet.`;
  }
}

/** The board's opening line: the worst news first. */
export function headline(reports: SlotReport[]): string {
  const games = (level: SlotReport["level"]) => [
    ...new Set(reports.filter((r) => r.level === level).map((r) => r.game)),
  ];
  const broken = games("broken");
  const shaky = reports.filter((r) => r.level === "shaky").length;
  const picks = `${shaky} ${shaky === 1 ? "pick is" : "picks are"} shaky`;
  if (broken.length) {
    const which = list(broken.map((g) => gameName(g)));
    const fails = broken.length === 1 ? "doesn't hold" : "don't hold";
    return shaky ? `${which} ${fails}, and ${picks}` : `${which} ${fails}`;
  }
  return shaky ? `Every game holds, but ${picks}` : "Every game in this plan holds";
}

export function change(slot: SlotReport): string {
  const where = `${gameName(slot.game)} ${roleName[slot.role].toLowerCase()}`;
  if (!slot.playing) return `${where} has nobody left to play`;
  if (slot.playing !== slot.pick.champion) return `${where} falls back to ${slot.playing}`;
  if (slot.level === "ready") return `${where} holds with ${slot.playing}`;
  return `${where} is ${slot.level} on ${slot.playing}`;
}
