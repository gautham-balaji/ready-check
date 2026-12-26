export interface PublicSide {
  /** In role order: top, jungle, mid, bot, support. */
  picks: string[];
  bans: string[];
}

/** The two sides in the same order as the series' teams, whichever side of the map they played. */
export type PublicGame = [PublicSide, PublicSide];

export interface PublicSeries {
  id: string;
  event: string;
  date: string;
  bestOf: number;
  teams: [string, string];
  games: PublicGame[];
}

export interface PublicData {
  source: string;
  sourceUrl: string;
  licence: string;
  licenceUrl: string;
  fetched: string;
  series: PublicSeries[];
}
