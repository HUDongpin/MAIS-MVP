import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const bench = (name: string) => fs.readFileSync(`components/visualizations/signature/${name}Lab.jsx`, "utf8");

/**
 * False statements that shipped in California bench copy. The per-bench audits
 * check the models; these check the sentences beside them.
 */
const retiredClaims: Array<[string, RegExp, string]> = [
  ["BestFit", /outweighs nine misses of 1/, "3 squared equals nine 1s"],
  ["Composition", /makes both outputs equal for THAT/, "at x = 0 the outputs are b and c·b"],
  ["Derivative", /without crossing it there/, "tangents cross at inflection points"],
  ["Hyperbola", /diagonals of the a-by-b/, "the box is 2a by 2b"],
  ["LineFunction", /x-intercept \(3, 0\)/, "(3, 0) is not on every such line"],
  ["PercentChange", /ten dollars short/, "400 − 375 = 25"],
  ["PolynomialArithmetic", /6 in slot/, "at a = 3 slot 3 totals 9"],
  ["Revolution", /half-turn of sweep already reaches/, "a half-disc needs a full turn"],
  ["SamplingDistribution", /18 of the 20/, "all 20 even totals miss 21"],
  ["Shapes", /4 a square/, "four sides make a quadrilateral"],
  ["TangentFunction", /steepest slope/, "tangent is gentlest at its centre points"],
  ["TriangleBuild", /flip-free/, "mirror images need a flip"],
  ["Triangle", /RIGHT_TOL = 0\.5/, "89.6 degrees is not a right angle"],
  ["UnitConversion", /never larger than the factor/, "a remainder is strictly smaller"]
];

test("retired false claims stay out of the California benches", () => {
  for (const [name, claim, reason] of retiredClaims) assert.doesNotMatch(bench(name), claim, `${name}: ${reason}`);
});

test("measured readouts choose between = and ≈ from the value they show", () => {
  for (const name of ["Cone", "Cube", "Derivative", "Distance", "Parallelogram", "Quadrilateral", "Rectangle", "Sphere", "Triangle", "Trapezoid"]) {
    assert.match(bench(name), /function rel\(v/, `${name} must mark rounded values`);
  }
});

test("fraction and root bars drawn by helper components are styled globally", () => {
  // styled-jsx scopes plain selectors to the component that owns the <style>.
  // A helper such as Frac never received them, so x²/25 rendered as "x²25".
  const bars: Array<[string, string[]]> = [
    ["Ellipse", [".elab .frac", ".elab .frac-num"]],
    ["Hyperbola", [".hlab .frac", ".hlab .frac .num"]],
    ["NormalDistribution", [".nlab .frac", ".nlab .fr-n", ".nlab .rad"]],
    ["Distance", [".dlab .root", ".dlab .root-body"]]
  ];
  for (const [name, selectors] of bars) {
    for (const selector of selectors) assert.ok(bench(name).includes(`:global(${selector}`), `${name} must style ${selector}`);
  }
});
