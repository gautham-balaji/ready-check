import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import type { Asked } from "../checkin/api";
import champions from "../data/champions.json";
import type { Rating } from "../rules";
import { RiotNotice } from "./RiotNotice";
import { ApiError, getCheckIn, saveCheckIn } from "./api";
import {
  addChampion,
  beginSave,
  changeRating,
  finishSave,
  formFrom,
  isDirty,
  ratedCount,
  removeChampion,
  saveFailed,
  type FormState,
} from "./checkin-form";
import { gameName, list, roleName } from "./words";

const choices: { value: Rating; label: string }[] = [
  { value: "ready", label: "Ready" },
  { value: "practice", label: "Needs practice" },
  { value: "no", label: "No" },
];

function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : "Something went wrong. Try again.";
}

function ratingName(rating: Rating): string {
  return choices.find((choice) => choice.value === rating)!.label;
}

function locationText(asked: Asked): string {
  const locations = asked.uses.map(({ game, backup }) =>
    backup ? `backup in ${gameName(game)}` : gameName(game),
  );
  return `Plan uses ${list(locations)}.`;
}

function savedText(answeredAt: string): string {
  const time = new Date(answeredAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return `Saved at ${time}. Your coach can see it now.`;
}

export function CheckIn({ token }: { token: string }) {
  const id = useId();
  const activeToken = useRef(token);
  activeToken.current = token;
  const [view, setView] = useState<Awaited<ReturnType<typeof getCheckIn>> | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [loadedToken, setLoadedToken] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<{ token: string; message: string } | null>(null);
  const [championName, setChampionName] = useState("");
  const [addError, setAddError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoadedToken(null);
    setView(null);
    setForm(null);
    setLoadError(null);
    setChampionName("");
    setAddError(null);
    void getCheckIn(token)
      .then((loaded) => {
        if (active) {
          setView(loaded);
          setForm(formFrom(loaded));
          setLoadedToken(token);
        }
      })
      .catch((error: unknown) => {
        if (active) setLoadError({ token, message: errorMessage(error) });
      });
    return () => {
      active = false;
    };
  }, [token]);

  if (loadError?.token === token) {
    return (
      <main className="checkin">
        <p className="checkin-error" role="alert">
          {loadError.message}
        </p>
      </main>
    );
  }

  if (loadedToken !== token || !view || !form) {
    return (
      <main className="checkin">
        <p role="status">Loading your check-in.</p>
      </main>
    );
  }

  const currentForm = form;
  const askedNames = view.asked.map((asked) => asked.champion);
  const askedSet = new Set(askedNames);
  const extras = Object.entries(currentForm.ratings).filter(([champion]) => !askedSet.has(champion));

  async function save() {
    const snapshot = { ...currentForm.ratings };
    const submittedToken = token;
    setForm((current) => (current ? beginSave(current) : current));
    try {
      const saved = await saveCheckIn(submittedToken, snapshot);
      const answeredAt = saved.answeredAt;
      if (answeredAt === null) throw new ApiError("Something went wrong on our side. Try again.");
      if (activeToken.current !== submittedToken) return;
      setForm((current) => (current ? finishSave(current, snapshot, answeredAt) : current));
    } catch (error) {
      if (activeToken.current !== submittedToken) return;
      setForm((current) => (current ? saveFailed(current, errorMessage(error)) : current));
    }
  }

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = addChampion(currentForm.ratings, championName, askedNames);
    setAddError(result.error);
    if (!result.error) {
      setForm((current) => (current ? { ...current, ratings: result.ratings, error: null } : current));
      setChampionName("");
    }
  }

  return (
    <>
      <main className="checkin">
        <h1>Player check-in</h1>
        <p className="checkin-match">
          Playing for {view.us} as {roleName[view.role]} against {view.opponent}.
        </p>
        <p className="checkin-private">Your coach sees your answers. Other players don't.</p>

        <section className="checkin-section" aria-labelledby={`${id}-ratings-heading`}>
          <h2 id={`${id}-ratings-heading`}>Champions to rate</h2>
          <p className="checkin-count">
            {ratedCount(view.asked, form.ratings)} of {view.asked.length} rated
          </p>
          <div className="checkin-ratings">
            {view.asked.map((asked, index) => (
              <fieldset className="checkin-rating" key={asked.champion}>
                <legend>
                  {asked.champion}
                  <small>{locationText(asked)}</small>
                </legend>
                <div className="checkin-choices">
                  {choices.map((choice) => (
                    <label className="checkin-choice" key={choice.value}>
                      <input
                        type="radio"
                        name={`${id}-rating-${index}`}
                        value={choice.value}
                        checked={form.ratings[asked.champion] === choice.value}
                        onChange={() =>
                          setForm((current) =>
                            current ? changeRating(current, asked.champion, choice.value) : current,
                          )
                        }
                      />
                      <span>{choice.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
        </section>

        <section className="checkin-section" aria-labelledby={`${id}-extras-heading`}>
          <h2 id={`${id}-extras-heading`}>What else are you ready to play?</h2>
          <form className="checkin-add" onSubmit={add}>
            <label htmlFor={`${id}-champion`}>Champion name</label>
            <div className="checkin-add-controls">
              <input
                id={`${id}-champion`}
                list={`${id}-champions`}
                value={championName}
                onChange={(event) => {
                  setChampionName(event.target.value);
                  setAddError(null);
                }}
                autoComplete="off"
                required
              />
              <datalist id={`${id}-champions`}>
                {champions.map((champion) => (
                  <option key={champion} value={champion} />
                ))}
              </datalist>
              <button type="submit">Add</button>
            </div>
            {addError && (
              <p className="checkin-error" role="alert">
                {addError}
              </p>
            )}
          </form>
          {extras.length > 0 && (
            <ul className="checkin-extras">
              {extras.map(([champion, rating]) => (
                <li className="checkin-extra" key={champion}>
                  <span>
                    {champion}: {ratingName(rating)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((current) =>
                        current
                          ? { ...current, ratings: removeChampion(current.ratings, champion), error: null }
                          : current,
                      )
                    }
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="checkin-save">
          <button type="button" className="primary" disabled={form.saving} onClick={() => void save()}>
            {form.saving ? "Saving…" : "Save answers"}
          </button>
        </div>
        {form.error && (
          <p className="checkin-error" role="alert">
            {form.error}
          </p>
        )}
        <p className="checkin-status" role="status" aria-live="polite">
          {isDirty(form)
            ? "Unsaved changes."
            : form.answeredAt
              ? savedText(form.answeredAt)
              : "Not saved yet."}
        </p>
        <p className="checkin-sample">Sample plan, made up for this demo</p>
      </main>
      <RiotNotice />
    </>
  );
}
