import { describe, expect, it } from "vitest";
import type { Asked } from "../src/checkin/api";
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
  whereUsed,
} from "../src/web/checkin-form";

const asked: Asked[] = [
  { champion: "Ahri", uses: [{ game: 0, backup: false }] },
  { champion: "Akali", uses: [{ game: 1, backup: true }] },
  { champion: "Azir", uses: [{ game: 2, backup: false }] },
];

describe("player check-in form", () => {
  it("never makes a planned pick read like a backup", () => {
    const where = (...uses: Asked["uses"]) => whereUsed({ champion: "Viktor", uses });
    const pick = (game: number) => ({ game, backup: false });
    const backup = (game: number) => ({ game, backup: true });
    expect(where(backup(1), pick(3))).toBe("Game 4, and backup in Game 2");
    expect(where(pick(0))).toBe("Game 1");
    expect(where(backup(0), backup(2))).toBe("Backup in Game 1 and Game 3");
  });

  it("leaves unanswered champions unselected and counts only asked ratings", () => {
    const form = formFrom({ ratings: { Shen: "practice" }, answeredAt: null });

    expect(form.ratings.Ahri).toBeUndefined();
    expect(ratedCount(asked, form.ratings)).toBe(0);
    expect(ratedCount(asked, { Ahri: "ready", Shen: "practice" })).toBe(1);
  });

  it("adds a canonical champion once and rejects duplicates", () => {
    const first = addChampion({}, "  ahRI ");
    expect(first).toEqual({ ratings: { Ahri: "ready" }, error: null });
    expect(addChampion(first.ratings, "Ahri")).toEqual({
      ratings: first.ratings,
      error: "Already on your list.",
    });
  });

  it("rejects unknown champions and champions already in the plan", () => {
    expect(addChampion({}, "Not a champion").error).toBe("That isn't a champion.");
    expect(addChampion({}, "Ahri", ["Ahri"]).error).toBe("Already on your list.");
  });

  it("enforces the rating limit", () => {
    const ratings = Object.fromEntries(
      Array.from({ length: 60 }, (_, index): [string, "ready"] => [`Champion ${index}`, "ready"]),
    );
    expect(addChampion(ratings, "Ahri").error).toBe("You can save up to 60 champions.");
  });

  it("removes an extra champion without changing other saved answers", () => {
    expect(removeChampion({ Ahri: "ready", Shen: "practice" }, "Shen")).toEqual({ Ahri: "ready" });
  });

  it("keeps ratings for champions that left the plan", () => {
    const form = formFrom({ ratings: { Ahri: "ready", Shen: "no" }, answeredAt: null });
    expect(form.ratings).toEqual({ Ahri: "ready", Shen: "no" });
  });

  it("keeps edits made while a save is in flight as unsaved", () => {
    const initial = formFrom({ ratings: { Ahri: "ready" }, answeredAt: null });
    const submitted = { ...initial.ratings };
    const saving = beginSave(initial);
    const edited = changeRating(saving, "Ahri", "no");
    const finished = finishSave(edited, submitted, "2026-12-27T18:00:00.000Z");

    expect(finished.ratings.Ahri).toBe("no");
    expect(finished.savedRatings.Ahri).toBe("ready");
    expect(isDirty(finished)).toBe(true);
    expect(finished.saving).toBe(false);
  });

  it("keeps the player's choices when saving fails", () => {
    const initial = formFrom({ ratings: { Ahri: "ready" }, answeredAt: null });
    const changed = changeRating(beginSave(initial), "Ahri", "no");
    const failed = saveFailed(changed, "No connection. Try again.");

    expect(failed.ratings.Ahri).toBe("no");
    expect(failed.savedRatings.Ahri).toBe("ready");
    expect(failed.error).toBe("No connection. Try again.");
    expect(isDirty(failed)).toBe(true);
  });
});
