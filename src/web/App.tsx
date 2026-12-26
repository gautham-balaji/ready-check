import { useMemo, useReducer, useState } from "react";
import { sampleRatings, sampleSeries } from "../data/sample";
import { changedSlots, evaluate, practiceList, type Role } from "../rules";
import { Board } from "./Board";
import { Practice } from "./Practice";
import { SlotPanel } from "./SlotPanel";
import { reduce } from "./state";
import { change, headline, list } from "./words";

export function App() {
  const [state, dispatch] = useReducer(reduce, {
    now: { series: sampleSeries, did: null },
    past: [],
    ratings: sampleRatings,
  });
  const [selected, setSelected] = useState<{ game: number; role: Role }>({ game: 1, role: "mid" });

  const { ratings } = state;
  const { series, did } = state.now;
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
        <span className="sample">Sample plan and sample ratings, made up for this demo</span>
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

        <Practice lists={practice} />
      </main>

      <footer>
        Ready Check isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or
        anyone officially involved in producing or managing Riot Games properties. Riot Games, and all
        associated properties are trademarks or registered trademarks of Riot Games, Inc.
      </footer>
    </>
  );
}
