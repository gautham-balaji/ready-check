import { expect, it } from "vitest";
import { DRAFT_ORDER } from "../src/rules";

it("gives each team five bans and five picks", () => {
  for (const team of ["first", "second"]) {
    for (const action of ["ban", "pick"]) {
      expect(DRAFT_ORDER.filter((s) => s.team === team && s.action === action)).toHaveLength(5);
    }
  }
});
