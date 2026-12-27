import { useCallback, useMemo, useReducer, useState } from "react";
import { sampleRatings, sampleSeries } from "../data/sample";
import { ROLES, changedSlots, evaluate, practiceList, type Game, type Ratings, type Role } from "../rules";
import { AskPlayers } from "./AskPlayers";
import { Board } from "./Board";
import { Opponent } from "./Opponent";
import { Practice } from "./Practice";
import { RiotNotice } from "./RiotNotice";
import { SlotPanel } from "./SlotPanel";
import { reduce } from "./state";
import { useCheckIns } from "./useCheckIns";
import { change, headline, list, sampleNote } from "./words";

export function App() {
  const [state, dispatch] = useReducer(reduce, {
    now: { series: sampleSeries, did: null },
    past: [],
  });
  const [selected, setSelected] = useState<{ game: number; role: Role }>({ game: 1, role: "mid" });

  const { series, did } = state.now;
  const load = useCallback(
    (games: Game[]) => dispatch({ type: "reset", series: { ...sampleSeries, games } }),
    [],
  );
  const { checkIns, problem, busy, start } = useCheckIns(series.games, load);

  // A real answer replaces the sample ratings for that player.
  const answered = ROLES.filter((role) => checkIns?.answers[role]);
  const ratings = useMemo(
    () =>
      Object.fromEntries(
        ROLES.map((role) => [role, checkIns?.answers[role]?.ratings ?? sampleRatings[role]]),
      ) as Ratings,
    [checkIns],
  );
  const reports = useMemo(() => evaluate(series, ratings), [series, ratings]);
  const practice = useMemo(() => practiceList(series, ratings), [series, ratings]);
  const changed = useMemo(() => {
    const before = state.past.at(-1);
    return did && before ? changedSlots(evaluate(before.series, ratings), reports) : [];
  }, [did, state.past, ratings, reports]);

  const slot = reports.find((r) => r.game === selected.game && r.role === selected.role)!;

  return (
    <>
      <header className="top">
        <strong>Ready Check</strong>
        <span>
          {series.us} vs {series.opponent}, best of five
        </span>
        <span className="sample">{sampleNote(answered)}</span>
      </header>

      <main>
        <h1>{headline(reports)}</h1>

        <div className="did" role="status">
          {did ? (
            <>
              <p>
                <strong>{did}.</strong>{" "}
                {changed.length ? `${list(changed.map(change))}.` : "Nothing else in the plan changes."}
              </p>
              <button type="button" onClick={() => dispatch({ type: "undo" })}>
                Undo
              </button>
            </>
          ) : (
            <p>Choose a pick to see why it holds, then test what happens if the opponent takes it.</p>
          )}
        </div>

        <div className="work">
          <Board
            series={series}
            reports={reports}
            changed={changed}
            selected={selected}
            onSelect={setSelected}
          />
          <SlotPanel series={series} ratings={ratings} slot={slot} dispatch={dispatch} />
        </div>

        <Opponent series={series} dispatch={dispatch} />

        <AskPlayers checkIns={checkIns} problem={problem} busy={busy} onStart={start} />

        <Practice lists={practice} />
      </main>

      <RiotNotice />
    </>
  );
}
