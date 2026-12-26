import assert from "node:assert/strict";
import test from "node:test";
import { formatPracticeOptionDisplayText } from "./practiceOptionDisplayText";

test("practice multiple-choice text options start with a capital letter", () => {
  assert.equal(formatPracticeOptionDisplayText("yes"), "Yes");
  assert.equal(formatPracticeOptionDisplayText("no"), "No");
  assert.equal(formatPracticeOptionDisplayText("always"), "Always");
  assert.equal(formatPracticeOptionDisplayText("not enough information"), "Not enough information");
});

test("practice option display casing leaves math expressions unchanged", () => {
  assert.equal(formatPracticeOptionDisplayText("x + 2"), "x + 2");
  assert.equal(formatPracticeOptionDisplayText("3/4"), "3/4");
  assert.equal(formatPracticeOptionDisplayText("\\frac{1}{2}"), "\\frac{1}{2}");
});

test("practice option display casing keeps variables, functions and units as written", () => {
  for (const option of [
    "x", "f", "i", "−i", "r²", "πr²", "πr²h", "⅓πr²h", "x⁷", "arⁿ", "rθ", "a² − b²", "z − w", "l × w × h",
    "½·a·b·sin C", "½ × base × height", "cos θ", "−sin θ", "cos A cos B", "x is largest", "ft and s cancel", "¾ inch"
  ]) {
    assert.equal(formatPracticeOptionDisplayText(option), option);
  }
  assert.equal(formatPracticeOptionDisplayText("a circle"), "A circle");
  assert.equal(formatPracticeOptionDisplayText("it's undefined"), "It's undefined");
  assert.equal(formatPracticeOptionDisplayText("always πr²"), "Always πr²");
});
