export type Step = { team: "first" | "second"; action: "ban" | "pick" };

const order = (teams: string, action: Step["action"]): Step[] =>
  [...teams].map((t) => ({ team: t === "A" ? "first" : "second", action }));

/**
 * The 20 steps of a tournament draft. "first" is the team that drafts first,
 * which since 2026 can be on either side of the map.
 */
export const DRAFT_ORDER: readonly Step[] = [
  ...order("ABABAB", "ban"),
  ...order("ABBAAB", "pick"),
  ...order("BABA", "ban"),
  ...order("BAAB", "pick"),
];
