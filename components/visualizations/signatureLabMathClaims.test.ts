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
  ["Composition", /first operation where/, "subtraction and division came earlier"],
  ["CoordinateMethods", /readout says 17\/2|no square fits/, "the area is 42 and whole squares do fit"],
  ["AbsoluteValue", /the V never dips/, "at slope 0 the graph is a flat line"],
  ["BoxPlot", /half the values fall below it/, "tied values can equal the median"],
  ["Derivative", /without crossing it there/, "tangents cross at inflection points"],
  ["Hyperbola", /diagonals of the a-by-b/, "the box is 2a by 2b"],
  ["LineFunction", /x-intercept \(3, 0\)/, "(3, 0) is not on every such line"],
  ["Median", /[Hh]alf below|sit below the median|lie below it/, "tied values can equal the median"],
  ["PercentChange", /ten dollars short/, "400 − 375 = 25"],
  ["PlaceJump", /The nines cascaded|undoes both\. Every other/, "every +10 from 9 tens and −10 from 0 tens changes two digits"],
  ["PolynomialArithmetic", /6 in slot/, "at a = 3 slot 3 totals 9"],
  ["PrimeFactorization", />\s*Every whole number is built/, "1 is not a product of primes"],
  ["Revolution", /half-turn of sweep already reaches/, "a half-disc needs a full turn"],
  ["SamplingDistribution", /18 of the 20/, "all 20 even totals miss 21"],
  ["Shapes", /4 a square/, "four sides make a quadrilateral"],
  ["StandardDeviation", /makes every value/, "a value at the mean squares to 0"],
  ["TangentFunction", /steepest slope/, "tangent is gentlest at its centre points"],
  ["Transversal", /every rule except the vertical|Only the vertical equalities|vertical equality is free|'Four numbers now|'four'\} distinct/, "linear pairs also survive a tilt"],
  ["TriangleBuild", /flip-free/, "mirror images need a flip"],
  ["Triangle", /RIGHT_TOL = 0\.5/, "89.6 degrees is not a right angle"],
  ["UnitConversion", /never larger than the factor/, "a remainder is strictly smaller"],
  ["Variance", /4, 0, and 8/, "deviations of three values cannot be 2, 0 and the root of 8"]
];

test("retired false claims stay out of the California benches", () => {
  for (const [name, claim, reason] of retiredClaims) assert.doesNotMatch(bench(name), claim, `${name}: ${reason}`);
});

test("spoken text and fact boxes stay true at the ends of the dials", () => {
  // Each of these was right in the opening state and false at an extreme one.
  assert.match(bench("AbsoluteValue"), /: c\s*\? 'It is a V opening upward\. '\s*: ''/); // slope 0 is flat
  assert.match(bench("Transversal"), /const distinctNow = new Set\(/); // θ = 80°, φ = 100° has two values
  assert.match(bench("PrimeFactorization"), /nIsPrime\s*\? 'There is nothing to split\.'/);
  assert.match(bench("ExponentialFunction"), /The graph is the flat line y =/); // b = 1
  assert.match(bench("Logarithm"), /a === 0 \? `only y = /);
  assert.match(bench("Logarithm"), /if \(q\.a === 0\) return 'none/); // no division by 0 in the inverse
  assert.match(bench("ExponentRules"), /' under the bar'/);
  assert.match(bench("ExponentRules"), /m < 0 \? 'one over ' : ''/); // 2⁻³ is not three factors of 2
  assert.match(bench("Rounding"), /info\.distLower === 0\s*\? 'already there/);
  assert.match(bench("Sphere"), /only touches the sphere, at one point/);
});

test("measured readouts choose between = and ≈ from the value they show", () => {
  // Having the helper is not enough: every readout of a measured length, area or
  // angle must go through it. "a=7.62" for √58 survived while only the canvas
  // label beside it was corrected.
  const measured = ["Area", "Cone", "Cube", "Distance", "Parallelogram", "Quadrilateral", "QuadraticFunction", "Rectangle", "Sphere", "Triangle", "Trapezoid"];
  const roundedAfterEquals = /=(?:\s|\{' '\}|\{' = '\}|<b>|' ?\+ ?)*\$?\{?trim\((?:geo|dg|g|gg|m|mm|geometry\([^)]*\)|Math)\.(?:sides|angles|A[BCD]|B[CD]|diagonal|perimeter|area|areaFormula|b1|b2|h|mid|l|volume|total|lateral|circumference|sectorDeg|hypot|dist)\b/;
  for (const name of measured) {
    assert.match(bench(name), /function rel\(v/, `${name} must mark rounded values`);
    assert.doesNotMatch(bench(name), roundedAfterEquals, `${name} prints a rounded value after =`);
  }
  assert.match("a=${trim(geo.sides.a)}", roundedAfterEquals);
  assert.match("'l = ' + trim(Math.hypot(rr, hh))", roundedAfterEquals);
  assert.doesNotMatch(bench("Cylinder"), /= ?\$?\{dec\(/, "every decimal on the cylinder bench is a rounded multiple of π");
});

test("hyperbola slopes are fractions and quadratic roots mark rounding", () => {
  assert.match(bench("Hyperbola"), /function slopeText\(p\)/);
  assert.doesNotMatch(bench("Hyperbola"), /trim\(g\.slope\)/);
  assert.match(bench("QuadraticFunction"), /x \$\{rel\(h - r\)\}/);
});

test("a rounded operand never sits inside an = chain, and one readout never contradicts another", () => {
  // "½ · 7.62 · h = 28" hid a rounded √58; "√6.25 ≈ 2.50" sat beside "√6.25 = 2.5".
  assert.match(bench("Triangle"), /base \{rel\(baseLength\)\} \{trim\(baseLength\)\} · A = ½ · base · h/);
  assert.match(bench("Distance"), /= √\$\{trim\(g\.sum\)\} \$\{distStr\(g\.dist\)\}/);
  // r = h = 1.5 gives 3.375π, which was printed "= 3.38π".
  const source = bench("Cylinder").match(/function piExact\(coef\) \{[\s\S]*?\n\}/)![0];
  const piExact = new Function(`${source}; return piExact;`)() as (coef: number) => string;
  for (let r = 1; r <= 5; r += 0.5) {
    for (let h = 1; h <= 8; h += 0.5) assert.equal(Number(piExact(r * r * h).replace("π", "")), r * r * h);
  }
  // Screen-reader text must not say "equals" before a rounded value either.
  assert.match(bench("QuadraticEquation"), /I\.exact \? 'equals' : 'is about'/);
  assert.match(bench("Cube"), /s times root 3, about/);
  assert.match(bench("Sphere"), /'equal to' : 'about'/);
});

test("readouts found by driving every bench stay marked", () => {
  // A runtime sweep logged each rounded string and looked for it after "=".
  const marked: Array<[string, RegExp]> = [
    ["NormalDistribution", /`area ≈ \$\{pct1\(area\)\}`/],
    ["Parallelogram", /b × h \{\[geo\.base, geo\.height\]\.every/],
    ["UnitCircle", /`cos t \$\{c\.exact \? '=' : '≈'\}/],
    ["StandardDeviation", /\{S\.varApprox \? '≈' : '='\} √/],
    ["CosineFunction", /d <= 48/],
    ["Rectangle", /room \$\{near\(cl\) && near\(cw\) \? '=' : '≈'\}/],
    ["Sphere", /const y = Math\.max\(-r, Math\.min\(r, yDial\)\)/]
  ];
  for (const [name, pattern] of marked) assert.match(bench(name), pattern, name);

  const helper = (name: string, fn: string) =>
    new Function(`${bench(name).match(new RegExp(`function ${fn}\\([\\s\\S]*?\\n\\}`))![0]}; return ${fn};`)() as (...args: number[]) => string;
  const probeDecimal = helper("RationalFunction", "probeDecimal");
  assert.deepEqual([probeDecimal(-10, 1, 2), probeDecimal(19, 10, 2), probeDecimal(1, 3, 2)], ["", " = 1.9", " ≈ 0.33"]);
});

test("displayed equations are true in every state, not only the opening one", () => {
  // 3 × 250 was printed with whatever the beaker read; 947 + 100 was printed "= 999".
  assert.match(bench("GramsAndLiters"), /S\.mul && S\.reading === MUL\.n \* MUL\.cup/);
  assert.match(bench("PlaceJump"), /if \(j\.blocked\) \{ setLast\(\{ \.\.\.j, to: n \}\); return; \}/);
  assert.match(bench("PlaceJump"), /S\.last\.blocked\s*\? `[^`=]*no jump`/);
  // −3² is −9, so a squared negative component needs brackets.
  assert.match(bench("Vector"), /squared reach: \$\{squareOf\(S\.v\[0\]\)\} \+ \$\{squareOf\(S\.v\[1\]\)\}/);
  assert.match(bench("SystemsOfEquations"), /xN \* sys\.xD < 0 \? `\(\$\{xStr\}\)`/);
  // Shading piece 4 and then cutting the cake in halves used to crash the bench.
  assert.match(bench("EqualShares"), /shade: liveShade/);
});

test("lesson statements agree with the picture beside them", () => {
  // "Middle angles fly farthest" sat beside a U-shaped plot with 0 in the middle.
  assert.match(bench("ScatterPlot"), /\[6, 9\], \[8, 8\], \[10, 5\], \[12, 0\]/);
  assert.match(bench("PrimeNumbers"), /can hold a prime above \{w\}/); // 2 and 3 are primes too
  assert.match(bench("Irrational"), /capB\.exact \? `\$\{sp\.sym\} = /); // never 3 < √9
  assert.doesNotMatch(bench("Decimal"), /LEFT of a whole/); // the 0 in 30 is on the right
  assert.doesNotMatch(bench("CoordinateMethods"), /a rounding of it/); // 8.5 is 17/2 exactly
  assert.match(bench("Composition"), /order === 'add-first' \? `\+\$\{b\} · ×\$\{c\}`/);
  for (const name of ["Fraction", "Ratio", "EquivalentFractions"]) assert.doesNotMatch(bench(name), /1000\) \/ 1000\)? \+ '…'/); // 1/11 is 0.0909…, not 0.091…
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
