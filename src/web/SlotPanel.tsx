import { useEffect, useMemo, useState, type Dispatch, type FormEvent } from "react";
import champions from "../data/champions.json";
import { candidateSwaps, type Ratings, type Series, type SlotReport } from "../rules";
import type { Action } from "./state";
import { describe, gameName, list, roleName } from "./words";

interface Props {
  series: Series;
  ratings: Ratings;
  slot: SlotReport;
  dispatch: Dispatch<Action>;
}

const verdict = { ready: "holds", shaky: "is shaky", broken: "doesn't hold" } as const;

export function SlotPanel({ series, ratings, slot, dispatch }: Props) {
  const { game, role } = slot;
  const swaps = useMemo(() => candidateSwaps(series, ratings, game, role), [series, ratings, game, role]);
  const { opponentTook, opponentBanned } = series.games[game]!;

  const canTest = slot.playing;

  return (
    <aside className="panel" aria-label="Selected pick">
      <h2>
        {gameName(game)} {roleName[role].toLowerCase()} {verdict[slot.level]}
      </h2>
      <p>{describe(slot.pick)}</p>
      {slot.backup ? <p>{describe(slot.backup)}</p> : <p>There is no backup.</p>}
      {slot.thin && <p>If {slot.pick.champion} goes, nothing ready stands behind it.</p>}

      {canTest && (
        <div className="actions">
          <button
            type="button"
            className="primary"
            onClick={() => dispatch({ type: "opponent", kind: "opponentTook", game, champion: canTest })}
          >
            Opponent took {canTest}
          </button>
          <button
            type="button"
            onClick={() => dispatch({ type: "opponent", kind: "opponentBanned", game, champion: canTest })}
          >
            Opponent banned it
          </button>
        </div>
      )}

      {slot.level !== "ready" && (
        <section>
          <h3>Candidate swaps</h3>
          {swaps.length ? (
            <ul className="swaps">
              {swaps.map((swap) => (
                <li key={swap.champion}>
                  <button
                    type="button"
                    onClick={() => dispatch({ type: "pick", game, role, champion: swap.champion })}
                  >
                    {swap.champion}
                  </button>
                  <span>
                    {swap.thins.length
                      ? `Leaves ${list(swap.thins.map((t) => gameName(t.game)))} without a ready backup`
                      : "Rated ready, and no other game gets worse"}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p>No champion this player rated ready fits here without hurting another game.</p>
          )}
        </section>
      )}

      <section>
        <h3>Change {gameName(game)}</h3>
        <ChampionField
          key={`pick-${game}-${role}-${slot.pick.champion}`}
          label={`${roleName[role]} pick`}
          initial={slot.pick.champion}
          button="Set"
          onSubmit={(champion) => dispatch({ type: "pick", game, role, champion })}
        />
        <ChampionField
          key={`backup-${game}-${role}-${slot.backup?.champion}`}
          label={`${roleName[role]} backup`}
          initial={slot.backup?.champion ?? ""}
          button="Set"
          onSubmit={(champion) => dispatch({ type: "backup", game, role, champion })}
        />
        <ChampionField
          key={`took-${game}-${opponentTook.length}`}
          label="Opponent picked"
          initial=""
          button="Add"
          onSubmit={(champion) => dispatch({ type: "opponent", kind: "opponentTook", game, champion })}
        />
        {[
          ["opponentTook", "took", opponentTook] as const,
          ["opponentBanned", "banned", opponentBanned] as const,
        ].map(([kind, word, names]) =>
          names.map((champion) => (
            <p key={kind + champion} className="taken">
              They {word} {champion}
              <button
                type="button"
                aria-label={`Remove: they ${word} ${champion}`}
                onClick={() => dispatch({ type: "clear-opponent", kind, game, champion })}
              >
                Remove
              </button>
            </p>
          )),
        )}
      </section>
      <datalist id="champions">
        {champions.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
    </aside>
  );
}

function ChampionField(props: {
  label: string;
  initial: string;
  button: string;
  onSubmit: (champion: string) => void;
}) {
  const [value, setValue] = useState(props.initial);
  const [error, setError] = useState(false);
  useEffect(() => setError(false), [value]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const typed = value.trim().toLowerCase();
    const champion = champions.find((name) => name.toLowerCase() === typed);
    if (!champion) return setError(true);
    if (champion !== props.initial) props.onSubmit(champion);
  };

  return (
    <form className="field" onSubmit={submit}>
      <label>
        {props.label}
        <input
          list="champions"
          value={value}
          autoComplete="off"
          aria-invalid={error}
          onChange={(e) => setValue(e.target.value)}
          onFocus={(e) => e.target.select()}
        />
      </label>
      <button type="submit">{props.button}</button>
      {error && <p className="error">That isn't a champion name. Pick one from the list.</p>}
    </form>
  );
}
