import type { CheckInAnswers, CheckInView, CoachView, CreatedSeries, PlanBody } from "../checkin/api";
import type { Game, Rating } from "../rules";

/** Its message is written for the person using the page, so show it as it is. */
export class ApiError extends Error {}

async function call<T>(method: string, path: string, token?: string, body?: object): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(body && { "Content-Type": "application/json" }),
      },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new ApiError("No connection. Check your internet and try again.");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new ApiError(data?.error ?? "Something went wrong on our side. Try again.");
  return data as T;
}

/** For the player's form. The token is the part of the link after the #. */
export const getCheckIn = (token: string) => call<CheckInView>("GET", "/api/checkin", token);
/** Replaces all of this player's answers, so send every rating each time. */
export const saveCheckIn = (token: string, ratings: Record<string, Rating>) =>
  call<CheckInView>("PUT", "/api/checkin", token, { ratings } satisfies CheckInAnswers);

/** For the coach's board. */
export const createSeries = (games: Game[]) =>
  call<CreatedSeries>("POST", "/api/series", undefined, { games } satisfies PlanBody);
export const getCoach = (token: string) => call<CoachView>("GET", "/api/coach", token);
export const savePlan = (token: string, games: Game[]) =>
  call<CoachView>("PUT", "/api/coach", token, { games } satisfies PlanBody);
