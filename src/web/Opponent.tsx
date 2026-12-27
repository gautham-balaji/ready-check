import { useEffect, useMemo, useState, type Dispatch } from "react";
import { MIN_SERIES, habits, opponents, threats, type Count, type PublicData, type Threat } from "../habits";
import type { Series } from "../rules";
import type { Action } from "./state";
import { gameName, roleName } from "./words";

const SHOWN = 5;
const FIRST = "Team Liquid";

/** Leaguepedia adds a note in brackets to some team names. */
const short = (team: string) => team.replace(/ \(.*\)$/, "");

export function Opponent({ series, dispatch }: { series: Series; dispatch: Dispatch<Action> }) {
  const [data, setData] = useState<PublicData | null>(null);
  const [team, setTeam] = useState(FIRST);

  // Loaded after the board, because the board doesn't need it.
  useEffect(() => {
    import("../data/public-series.json").then((file) => setData(file.default as PublicData), () => setData(null));
  }, []);

  const teams = useMemo(() => (data ? opponents(series.us, data.series) : []), [data, series.us]);
  const risks = useMemo(() => {
    // Once isn't a habit.
    const habitual = data ? threats(series, team, data.series).filter((risk) => risk.times > 1) : [];
    return habitual.slice(0, SHOWN);
  }, [data, series, team]);
  const byGame = useMemo(
    () => (data ? habits(team, data.series).filter(({ played }) => played >= MIN_SERIES) : []),
    [data, team],
  );
  if (!data) return null;

  const test = ({ champion, usually }: Threat) => {
    dispatch({ type: "opponent", kind: "opponentTook", game: usually, champion });
    // The board shows what changed.
    scrollTo({ top: 0 });
  };

  const name = short(team);
  const taken = new Set(series.games.flatMap((game) => game.opponentTook));

  return (
    <section className="opponent">
      <h2>What a real opponent might take first</h2>
      <label className="team">
        Opponent
        <select value={team} onChange={(e) => setTeam(e.target.value)}>
          {teams.map((t) => (
            <option key={t} value={t}>
              {short(t)}
            </option>
          ))}
        </select>
      </label>

      {risks.length ? (
        <>
          <p>In 2026, {name} picked these champions in earlier games than this plan saves them for.</p>
          <ul>
            {risks.map((risk) => (
              <li key={risk.champion}>
                <div>
                  <strong>{risk.champion}</strong>, our {roleName[risk.role].toLowerCase()}{" "}
                  {risk.backup ? "backup" : "pick"} in {gameName(risk.game)}
                  <span className="none">
                    Picked earlier in {risk.times} of {risk.outOf} series that reached {gameName(risk.game)}
                  </span>
                </div>
                {taken.has(risk.champion) ? (
                  <span className="none">On the board</span>
                ) : (
                  <button type="button" onClick={() => test(risk)}>
                    Test in {gameName(risk.usually)}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p>Nothing this plan saves for later is a champion {name} has picked early more than once.</p>
      )}

      <details>
        <summary>What {name} picks and bans, game by game</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Game</th>
              <th scope="col">Picks most</th>
              <th scope="col">Bans most</th>
            </tr>
          </thead>
          <tbody>
            {byGame.map(({ game, played, picks, bans }) => (
              <tr key={game}>
                <th scope="row">
                  {gameName(game)}
                  <span className="none">{played} series</span>
                </th>
                <td>
                  <Top counts={picks} />
                </td>
                <td>
                  <Top counts={bans} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>

      <p className="none">
        These are counts from {data.series.length} series in 2026, not a prediction. Data from{" "}
        <a href={data.sourceUrl}>{data.source}</a>, <a href={data.licenceUrl}>{data.licence}</a>.
      </p>
    </section>
  );
}

function Top({ counts }: { counts: Count[] }) {
  return (
    <ul>
      {counts.slice(0, 3).map((count, i) => (
        <li key={i}>
          <strong>{count.champion}</strong> {count.times}
        </li>
      ))}
    </ul>
  );
}
