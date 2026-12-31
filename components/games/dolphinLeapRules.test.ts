import assert from "node:assert/strict";
import test from "node:test";
import {
  dolphinLeapMarksReachFish,
  dolphinLeapMaxParts,
  dolphinLeapOutcome,
  dolphinLeapRounds,
  isDolphinLeapLeap,
  isDolphinLeapRoundComplete
} from "@/lib/dolphinLeap";

test("every possible leap is judged by where it lands", () => {
  dolphinLeapRounds.forEach(({ target: [top, bottom], wholes }, round) => {
    for (let parts = 1; parts <= dolphinLeapMaxParts; parts += 1) {
      for (let jumps = 1; jumps <= parts * wholes; jumps += 1) {
        const distance = jumps / parts - top / bottom;
        const expected = Math.abs(distance) < 1e-9 ? "hit" : distance > 0 ? "past" : "before";
        assert.equal(dolphinLeapOutcome({ round, jumps, parts }), expected, `round ${round + 1}: ${jumps}/${parts}`);
      }
    }
  });
});

test("every round can be finished, and the hint about marks is always true", () => {
  dolphinLeapRounds.forEach(({ wholes }, round) => {
    const solutions: number[] = [];
    for (let parts = 1; parts <= dolphinLeapMaxParts; parts += 1) {
      const reachable = Array.from({ length: parts * wholes }, (_, index) => index + 1)
        .some((jumps) => dolphinLeapOutcome({ round, jumps, parts }) === "hit");
      assert.equal(dolphinLeapMarksReachFish(round, parts), reachable);
      if (reachable) solutions.push(parts);
    }
    assert.equal(isDolphinLeapRoundComplete(round, solutions), true);
  });
});

test("a two-fish round needs two different ways", () => {
  assert.equal(isDolphinLeapRoundComplete(2, [2]), false);
  assert.equal(isDolphinLeapRoundComplete(2, [2, 2]), false);
  assert.equal(isDolphinLeapRoundComplete(2, [2, 4]), true);
});

test("impossible leaps are refused", () => {
  assert.equal(isDolphinLeapLeap({ round: 0, jumps: 3, parts: 4 }), true);
  for (const leap of [
    null, "3/4", {}, { round: 6, jumps: 1, parts: 1 }, { round: -1, jumps: 1, parts: 1 },
    { round: 0, jumps: 5, parts: 4 }, { round: 0, jumps: 0, parts: 4 }, { round: 3, jumps: 1, parts: 13 }, { round: 0, jumps: 1.5, parts: 2 }
  ]) assert.equal(isDolphinLeapLeap(leap), false, JSON.stringify(leap));
});
