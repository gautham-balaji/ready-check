import type { Game, Ratings, Role, Series, Slot } from "../rules";

/**
 * A made-up series for the demo. The plan, the opponent's name and every rating
 * are invented. Ratings belong to roles, never to real players.
 */
type Row = [pick: string, backup: string];

const plan: Record<Role, Row[]> = {
  top: [["Rumble", "Renekton"], ["Ambessa", "Gnar"], ["Jax", "Sion"], ["Gnar", "Ornn"], ["K'Sante", "Sion"]],
  jungle: [["Xin Zhao", "Vi"], ["Wukong", "Maokai"], ["Vi", "Maokai"], ["Sejuani", "Trundle"], ["Nocturne", "Skarner"]],
  mid: [["Orianna", "Taliyah"], ["Azir", "Viktor"], ["Ahri", "Taliyah"], ["Viktor", "Syndra"], ["Galio", "Sylas"]],
  bot: [["Corki", "Ezreal"], ["Kai'Sa", "Jinx"], ["Jhin", "Ashe"], ["Jinx", "Ashe"], ["Xayah", "Ezreal"]],
  support: [["Nautilus", "Rell"], ["Rakan", "Alistar"], ["Leona", "Braum"], ["Rell", "Braum"], ["Alistar", "Bard"]],
};

const ratings: Ratings = {
  top: {
    Rumble: "ready", Renekton: "ready", Ambessa: "ready", Gnar: "ready", Jax: "practice", Sion: "ready",
    Ornn: "practice", "K'Sante": "ready", Aatrox: "ready",
  },
  jungle: {
    "Xin Zhao": "ready", Vi: "ready", Wukong: "ready", Maokai: "practice", Sejuani: "no", Trundle: "ready",
    Nocturne: "ready", Pantheon: "ready",
  },
  mid: {
    Orianna: "ready", Taliyah: "ready", Azir: "ready", Viktor: "ready", Ahri: "ready", Syndra: "no",
    Galio: "practice", Hwei: "ready",
  },
  bot: {
    Corki: "ready", Ezreal: "ready", "Kai'Sa": "ready", Jinx: "ready", Jhin: "ready", Ashe: "ready",
    Xayah: "practice",
  },
  support: {
    Nautilus: "ready", Rell: "ready", Rakan: "ready", Alistar: "ready", Leona: "ready", Braum: "ready",
  },
};

const roles = Object.keys(plan) as Role[];

const games: Game[] = [0, 1, 2, 3, 4].map((n) => ({
  plan: Object.fromEntries(
    roles.map((role) => [role, { pick: plan[role][n]![0], backup: plan[role][n]![1] } satisfies Slot]),
  ) as Game["plan"],
  bans: [],
  opponentTook: [],
  opponentBanned: [],
}));

export const sampleSeries: Series = { us: "Cloud9", opponent: "Sample opponent", games };
export const sampleRatings = ratings;
