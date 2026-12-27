import { useCallback, useEffect, useRef, useState } from "react";
import type { CoachView } from "../checkin/api";
import type { Game } from "../rules";
import { ApiError, createSeries, getCoach, savePlan } from "./api";

const POLL_MS = 4000;
const SAVE_MS = 600;

export interface CheckIns {
  players: CoachView["players"];
  answers: CoachView["answers"];
}

const message = (error: unknown) =>
  error instanceof ApiError ? error.message : "Something went wrong. Reload the page and try again.";

/** The coach's link to the players: makes the links, collects answers, keeps the forms up to date. */
export function useCheckIns(games: Game[], onLoad: (games: Game[]) => void) {
  const [coach, setCoach] = useState<string | null>(null);
  const [checkIns, setCheckIns] = useState<CheckIns | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const saved = useRef("");

  // The coach's own link reopens the same series.
  useEffect(() => {
    const token = location.hash.slice(1);
    if (!token) return;
    let current = true;
    getCoach(token).then(
      (view) => {
        if (!current) return;
        saved.current = JSON.stringify(view.games);
        onLoad(view.games);
        setCheckIns(view);
        setCoach(token);
      },
      (error) => current && setProblem(message(error)),
    );
    return () => {
      current = false;
    };
  }, [onLoad]);

  const start = useCallback(async () => {
    setBusy(true);
    setProblem(null);
    try {
      const made = await createSeries(games);
      saved.current = JSON.stringify(made.games);
      history.replaceState(null, "", `#${made.coach}`);
      setCheckIns(made);
      setCoach(made.coach);
    } catch (error) {
      setProblem(message(error));
    } finally {
      setBusy(false);
    }
  }, [games]);

  useEffect(() => {
    if (!coach) return;
    const timer = setInterval(() => {
      if (document.hidden) return;
      getCoach(coach).then(
        (view) => {
          setCheckIns(view);
          setProblem(null);
        },
        (error) => setProblem(message(error)),
      );
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [coach]);

  useEffect(() => {
    const next = JSON.stringify(games);
    if (!coach || next === saved.current) return;
    const timer = setTimeout(() => {
      savePlan(coach, games).then(
        () => {
          saved.current = next;
          setProblem(null);
        },
        (error) => setProblem(message(error)),
      );
    }, SAVE_MS);
    return () => clearTimeout(timer);
  }, [coach, games]);

  return { checkIns, problem, busy, start };
}
