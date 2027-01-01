import test from "node:test";
import assert from "node:assert/strict";
import { foreverEmpty } from "../../lib/wow/gear/foreverOutcome.ts";

test("only suggest narrowing a quick search with multiple submitted slots", () => {
  const job = { mode: "quick", scored: 2, domainSize: "10" };
  for (const lang of ["en", "ru"] as const) {
    const narrow = lang === "ru" ? /сузьте/i : /narrow/i;
    const full = lang === "ru" ? /полный поиск/i : /full search/i;
    for (const slots of [[0], undefined]) {
      const result = foreverEmpty({ ...job, slots }, lang);
      assert.match(result, full);
      assert.doesNotMatch(result, narrow);
    }
    assert.match(foreverEmpty({ ...job, slots: [0, 1] }, lang), narrow);
    assert.doesNotMatch(foreverEmpty({ ...job, slots: [0], domainExhausted: true }, lang), full);
    assert.doesNotMatch(foreverEmpty({ ...job, slots: [0], domainSize: "1" }, lang), full);
  }
});
