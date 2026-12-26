import { ROLES, type ChampionState, type Role, type Series, type SlotReport } from "../rules";
import { gameName, roleName } from "./words";

interface Props {
  series: Series;
  reports: SlotReport[];
  changed: SlotReport[];
  selected: { game: number; role: Role };
  onSelect: (slot: { game: number; role: Role }) => void;
}

const levelWord = { ready: "", shaky: "Shaky", broken: "Broken" } as const;

export function Board({ series, reports, changed, selected, onSelect }: Props) {
  const current = reports.find((r) => r.game === selected.game && r.role === selected.role)!;
  const watched = [current.pick.champion, current.backup?.champion];
  const usesWatched = (r: SlotReport) =>
    r !== current && [r.pick.champion, r.backup?.champion].some((c) => c && watched.includes(c));

  return (
    <div className="board" tabIndex={0} role="region" aria-label="Series plan">
      <table>
        <thead>
          <tr>
            <td />
            {series.games.map((game, i) => (
              <th key={i} scope="col">
                {gameName(i)}
                {game.opponentTook.length + game.opponentBanned.length > 0 && (
                  <small>
                    {game.opponentTook.length > 0 && <span>They took {game.opponentTook.join(", ")}</span>}
                    {game.opponentBanned.length > 0 && <span>They banned {game.opponentBanned.join(", ")}</span>}
                  </small>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROLES.map((role) => (
            <tr key={role}>
              <th scope="row">{roleName[role]}</th>
              {series.games.map((_, game) => {
                const slot = reports.find((r) => r.game === game && r.role === role)!;
                return (
                  <td key={game}>
                    <button
                      type="button"
                      className="slot"
                      data-level={slot.level}
                      data-changed={changed.includes(slot) || undefined}
                      data-related={usesWatched(slot) || undefined}
                      aria-pressed={slot === current}
                      onClick={() => onSelect({ game, role })}
                    >
                      <Champion state={slot.pick} playing={slot.playing} />
                      {slot.backup && <Champion state={slot.backup} playing={slot.playing} backup />}
                      <span className="level">{levelWord[slot.level]}</span>
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Champion({ state, playing, backup }: { state: ChampionState; playing: string | null; backup?: boolean }) {
  const out = state.blocked !== null || state.rating === "no";
  const name = out ? <s>{state.champion}</s> : state.champion;
  return (
    <span className={backup ? "backup" : "pick"} data-playing={playing === state.champion || undefined}>
      {backup && <span className="or">or </span>}
      {name}
    </span>
  );
}
