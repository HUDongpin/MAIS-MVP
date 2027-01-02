import assert from "node:assert/strict";
import { test } from "node:test";
import { readdirSync } from "node:fs";
import path from "node:path";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { equalsText, factorText, fitToBox, fractionText, indexesOfMax, isExactTo, joinNames, roundTo } from "./lessonMath";

/**
 * Mathematical regressions found by the December 2026 audit of the California
 * lesson pages (coordination/content-qa/2026-12-25-us-ca-lesson-math-audit.md).
 *
 * Each lesson is rendered at the control settings that used to show something
 * false. A lesson body keeps its settings in `useState`, so the harness answers
 * those calls, in order, with the settings under test.
 */
// The lesson bodies rely on the app's automatic JSX runtime; this runner compiles JSX to React.createElement.
(globalThis as { React?: typeof React }).React = React;
const react = React as unknown as { useState: unknown; default?: { useState: unknown } };

async function page(slug: string, states: unknown[] = []): Promise<{ html: string; text: string }> {
  const lessonModule = await import(`./lessons/${slug}`);
  const Lesson = lessonModule.default?.default ?? lessonModule.default;
  const target = (react.default ?? react) as { useState: unknown };
  const original = target.useState;
  let call = 0;
  target.useState = (initial: unknown) => {
    const index = call++;
    const value = index < states.length && states[index] !== undefined ? states[index] : typeof initial === "function" ? (initial as () => unknown)() : initial;
    return [value, () => undefined];
  };
  try {
    const html = renderToStaticMarkup(React.createElement(Lesson));
    const text = html
      .replace(/<svg[\s\S]*?<\/svg>/gu, " ")
      .replace(/<[^>]+>/gu, "")
      .replace(/&#x27;/gu, "'").replace(/&quot;/gu, '"').replace(/&lt;/gu, "<").replace(/&gt;/gu, ">").replace(/&amp;/gu, "&")
      .replace(/\s+/gu, " ");
    return { html, text };
  } finally {
    target.useState = original;
  }
}

async function shows(slug: string, states: unknown[], present: string[], absent: string[] = []) {
  const { text } = await page(slug, states);
  for (const part of present) assert.ok(text.includes(part), `${slug} ${JSON.stringify(states)} should show "${part}"\n${text}`);
  for (const part of absent) assert.ok(!text.includes(part), `${slug} ${JSON.stringify(states)} must not show "${part}"`);
}

const points = (html: string, tag = "polygon") => {
  const match = new RegExp(`<${tag}[^>]*points="([^"]+)"`, "u").exec(html);
  assert.ok(match, `no ${tag} found`);
  return match[1].trim().split(/\s+/u).map((pair) => pair.split(",").map(Number));
};
const angleAt = (v: number[], p: number[], q: number[]) => {
  const a = Math.atan2(p[1] - v[1], p[0] - v[0]) - Math.atan2(q[1] - v[1], q[0] - v[0]);
  const deg = Math.abs((a * 180) / Math.PI);
  return deg > 180 ? 360 - deg : deg;
};

test("shared helpers mark rounding, ties, signs and fractions truthfully", () => {
  assert.equal(equalsText(1 / 3, 2), "≈ 0.33");
  assert.equal(equalsText(0.5, 2), "= 0.5");
  assert.equal(roundTo(39 / 40, 2), 0.98);
  assert.equal(roundTo(-1.005, 2), -1.01);
  assert.ok(Object.is(roundTo(-0.001, 2), 0), "a value rounding to zero must not print -0");
  assert.equal(isExactTo(0.1 + 0.2, 1), true);
  assert.equal(fractionText(4, 3), "4/3");
  assert.equal(fractionText(-6, 4), "−3/2");
  assert.equal(fractionText(6, -3), "−2");
  assert.equal(fractionText(0, -5), "0");
  assert.equal(factorText(-5), "(−5)");
  assert.deepEqual(indexesOfMax([2, 5, 5]), [1, 2]);
  assert.equal(joinNames(["a", "b", "c"]), "a, b, and c");
  const [a, b, c] = fitToBox([{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 0, y: 4 }], { x: 0, y: 0, w: 100, h: 100 });
  assert.ok(Math.abs(angleAt([a.x, a.y], [b.x, b.y], [c.x, c.y]) - 90) < 0.1);
});

test("K-2: sums, differences and comparisons are true at every reachable setting", async () => {
  const { maxAmount } = await import("./lessons/add-within-100");
  for (let base = 10; base <= 89; base += 1) {
    for (const mode of ["ones", "tens", "subtens"] as const) {
      for (let amount = 1; amount <= maxAmount(mode, base); amount += 1) {
        const result = mode === "ones" ? base + amount : mode === "tens" ? base + 10 * amount : base - 10 * amount;
        assert.ok(result >= 0 && result <= 99, `${base} ${mode} ${amount}`);
      }
      assert.ok(maxAmount(mode, base) >= 1);
    }
  }
  await shows("add-within-100", [89, 1, "tens"], ["89 + 10 = 99"]);
  await shows("tens-and-ones", [95], ["10 more than 95 is 105"], ["is 99 and"]);
  await shows("tens-and-ones", [5], ["10 more than 5 is 15"], ["10 less is 0"]);
  await shows("add-subtract-stories", ["separate", 3, 5, 3], ["3 − 3 = 0"], ["-2"]);
  await shows("make-ten-to-add", [5, 2, false], ["5 + 2 = 7"], ["10 + 0"]);
  await shows("compare-length", [6, 6], ["the two pencils are the same length"], ["pencil is longer"]);
  await shows("sort-and-count", [true, [5, 5, 4]], ["Tied for the most: 🍎 apples and 🍌 bananas (5 each)"]);
  await shows("picture-graph", [[4, 4, 4]], ["all tied"], ["0 more dogs"]);
  await shows("estimate-compare-length", [5, 5, true], ["The two bars are the same length."], ["0 units longer"]);
  await shows("line-plot", [[1, 3, 4, 2, 1]], ["The most common length is 5 cm"], ["Most were"]);
  await shows("line-plot", [[0, 0, 0, 0, 0]], ["No pencils measured yet."]);
  await shows("add-subtract-1000", [899, 101, "add"], ["899 + 101 = 1000"]);
  await shows("mental-10-100", [406, [0, 1]], ["the hundreds digit changed too"]);

  const { orderSentence } = await import("./lessons/order-and-measure");
  assert.match(orderSentence([{ name: "a", len: 3 }, { name: "b", len: 3 }, { name: "c", len: 5 }]), /a and b strips are the same length/u);
  assert.match(orderSentence([{ name: "a", len: 3 }, { name: "b", len: 3 }, { name: "c", len: 3 }]), /All three strips are the same length/u);
  const { maxJump } = await import("./lessons/length-number-line");
  for (let start = 0; start <= 30; start += 1) {
    assert.ok(start + maxJump("add", start) <= 30 && start - maxJump("sub", start) >= 0);
  }
  const { barHeight } = await import("./lessons/bar-graph");
  assert.equal(barHeight(9) / barHeight(3), 3);
});

test("grades 3-5: words, units and arithmetic agree", async () => {
  await shows("perimeter", [6, 3], ["The numbers happen to match"], ["two different numbers"]);
  await shows("two-step-problems", [1, 6, 5], ["1 × 6 − 5 = 1", "happen to give the same number"]);
  await shows("measurement-conversion", [1, 3], ["Because 1 foot = 12 inches"], ["1 fee "]);
  await shows("line-plot-fractions", [[0, 0, 0, 0, 0]], ["no ribbons yet"]);
  await shows("add-subtract-fractions", [3, 4, 4, "add"], ["3 fourths plus 4 fourths is 7 fourths"], ["fifths"]);
  await shows("add-subtract-fractions", [1, 2, 5, "add"], ["Here 3/5 is less than one whole"], ["0 3/5"]);
  await shows("multiply-fraction-whole", [], ["Every piece is still 1/5 of a whole", "(3 × 2)/5 = 6/5"], ["(n ×", "2-5ths"]);
  await shows("multistep-problems", [48, 8], ["nothing is left over"], ["the leftover means"]);
  await shows("growing-patterns", [2, 3], ["even, odd, even, odd"]);
  await shows("metric-conversion", [3, 3, 0], ["3 mm = 0.000003 km"], ["= 0 km"]);
  await shows("metric-conversion", [3, 1, 1], ["the number stays the same"], ["divide by"]);
  await shows("line-plot-operations", [[0, 0, 0, 0]], ["Add a beaker"], ["÷ 0 ="]);
  await shows("powers-of-ten", [4.5, -2], ["102 = 100", "4.5 ÷ 102 = 0.045"], ["= 0.01"]);
  await shows("divide-two-digit", [433, 16], ["(16 × 27 + 1 = 433) confirms it"]);
  await shows("add-fractions-unlike", [1, 3, 1, 2, "sub"], ["1/2 = 3/6−1/3 = 2/6", "3/6 − 2/6 = 1/6"], ["2/6 − 3/6"]);
  await shows("fraction-as-division", [1, 3], ["1 ÷ 3 = 1/3 ≈ 0.333"]);
  await shows("order-of-operations", [4, 3, 1, 2], ["the answers match here"], ["different answers —"]);
  await shows("two-patterns-graph", [3, 4], ["y = 4/3 × x"], ["1.33"]);
  await shows("multiply-divide-words", [4, 5, "product"], ["4 × 5 = 20"], ["= ="]);
  const { fmt } = await import("./lessons/metric-conversion");
  for (let value = 1; value <= 100; value += 1) for (const shift of [-6, -5, -3, -2, -1, 0, 1, 2, 3, 5, 6]) {
    const text = fmt(value * 10 ** shift);
    assert.ok(text.replace(/^0\./u, "").length <= 9, `${value} × 10^${shift} prints as ${text}`);
    assert.ok(Math.abs(Number(text) / (value * 10 ** shift) - 1) < 1e-11);
  }
  const { angleType } = await import("./lessons/protractor");
  assert.match(angleType(0), /zero angle/u);
  assert.equal(angleType(5), "an acute angle");
});

test("grades 6-8: exact values, zero cases and drawn lines", async () => {
  await shows("decimal-arithmetic", [100, 30, "div"], ["≈ 3.3333"], ["= 3.3333"]);
  await shows("exponents", [2, 2], ["happens to match"], ["is actually 4"]);
  await shows("equivalent-expressions", ["combine", 3, 2, 4], ["3(4) + 2(4)"], ["2x= 20"]);
  await shows("volume-fractional", [], ["This box holds 72 of them, and 72 × ⅛ = 9"]);
  await shows("mean-median", [], ["MAD1.28"], ["MAD1.3"]);
  await shows("multiply-divide-integers", [-3, 0, "mul"], ["Zero times any number is 0"], ["Same signs →"]);
  await shows("multiply-divide-integers", [-5, 3, "div"], ["−5/3 ≈ −1.67"]);
  await shows("approximate-irrationals", [4], ["√4 = 2"], ["4 < 4"]);
  await shows("linear-equations", [3, 2, 0, 6], ["x = 4/3"], ["1.33"]);
  await shows("systems-of-equations", [3, 0, 0, 5], ["Solution: (5/3, 5)"], ["5.01"]);
  await shows("two-way-tables", [[[0, 6], [7, 9]]], ["(0%) much less than non-owners (44%)"], ["much more"]);
  await shows("two-way-tables", [[[0, 0], [7, 9]]], ["at least one person"], ["NaN"]);
  await shows("roots", [7, "sq"], ["√7 ≈ 2.646"], ["2.646…"]);

  const { multiplesTo } = await import("./lessons/gcf-lcm");
  for (let a = 2; a <= 30; a += 1) for (let b = 2; b <= 30; b += 1) {
    const lcm = Array.from({ length: b }, (_, i) => a * (i + 1)).find((n) => n % b === 0)!;
    assert.ok(multiplesTo(a, lcm).includes(lcm) && multiplesTo(b, lcm).includes(lcm), `${a}, ${b}`);
  }
  const { balanceSentence } = await import("./lessons/rational-operations");
  assert.match(balanceSentence(-10, 5), /overdrawn after the first/u);
  assert.match(balanceSentence(0, 0), /exactly zero/u);

  for (const k of [1, 2, 3]) {
    const { html } = await page("proportional-relationships", [k]);
    const line = [...html.matchAll(/<line x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)"[^>]*stroke-width="2.5"/gu)].at(-1)!.slice(1).map(Number);
    assert.ok(Math.abs((line[1] - line[3]) / (line[2] - line[0]) - k) < 1e-9, `y = ${k}x is drawn with the wrong slope`);
  }
  const vertical = (await page("angle-relationships", ["vert", 50])).html;
  const [slanted, level] = [...vertical.matchAll(/<line x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)"/gu)].map((m) => m.slice(1).map(Number));
  assert.equal(level[1], level[3]);
  assert.ok(Math.abs((Math.atan2(slanted[3] - slanted[1], slanted[0] - slanted[2]) * 180) / Math.PI - 50) < 0.5);
});

test("high school algebra: values, signs and degenerate cases", async () => {
  await shows("interpret-expressions", [], ["$1157.63"], ["1160"]);
  await shows("solve-quadratics", [], ["(−5)² − 4·1·6 = 1", "(−(−5) ± √1) / 2"], ["-5²", "(−-5"]);
  await shows("graphs-and-solutions", [-1, 5], ["same line — every x is a solution"], ["no solution"]);
  await shows("graphs-and-solutions", [2, 1], ["x = 4/3"]);
  await shows("rational-exponents", [27, 4, 4], ["= 27"], ["27.0"]);
  await shows("create-equations", [15, 3, 5], ["No trip costs $5"], ["-3.33"]);
  await shows("quadratic-vertex-form", [0, 1, 2], ["it has no vertex"], ["Vertex at"]);
  await shows("solve-equations-steps", [2, 2, 2, 10], ["never true", "no solution"], ["divide both sides by 0"]);
  await shows("rewrite-expressions", [6, 9], ["touches the x-axis"], ["crosses it twice"]);
  await shows("complex-solutions", [2, -3], ["x = −3 or x = 1"], ["± 2i"]);
  await shows("complex-plane", [0, 0], ["arg zundefined"], ["0°undefined"]);
  await shows("complex-conjugates", [0, 0], ["undefined (z = 0)"], ["/ 0"]);
  await shows("complex-conjugates", [-3, 4], ["(−3)² + 4² = 25"], ["-3²"]);
  await shows("vectors", [{ x: 1, y: 1 }, { x: 1, y: 1 }], ["directionundefined"]);
  await shows("matrix-equations", [2, 1, 1, 1, 5, 4], ["x = 1, y = 3"]);

  const { classify } = await import("./lessons/real-number-closure");
  const root = { label: "√2", kind: "irrational" } as const, pi = { label: "π", kind: "irrational" } as const;
  assert.equal(classify(root, root, "×").kind, "rational");
  for (const [x, y, op] of [[root, root, "+"], [root, pi, "+"], [root, pi, "×"], [pi, pi, "+"], [pi, pi, "×"]] as const) {
    assert.equal(classify(x, y, op).kind, "irrational", `${x.label} ${op} ${y.label}`);
  }
  const { scaleSentence } = await import("./lessons/vector-operations");
  assert.equal(scaleSentence(1, { x: 2, y: 1 }), "the very same arrow");
});

test("high school probability, statistics and trigonometry", async () => {
  await shows("independence", [45, 45, 20], ["0.2025", "Not independent"], ["Independent —"]);
  await shows("independence", [50, 40, 20], ["Independent — P(A and B) = P(A)·P(B) ✓"]);
  for (const slug of ["addition-rule", "independence"] as const) {
    const { overlapRange } = await import(`./lessons/${slug}`);
    for (let a = 10; a <= 90; a += 5) for (let b = 10; b <= 90; b += 5) {
      const { min, max } = overlapRange(a, b);
      assert.ok(min <= max && a + b - min <= 100 && max <= Math.min(a, b));
    }
  }
  const { correlationOf, strengthWord } = await import("./lessons/correlation");
  assert.equal(strengthWord(correlationOf([[1, 3], [2, 5], [3, 2], [4, 6], [5, 3], [6, 6], [7, 5]])), "weak");
  assert.ok(Math.abs(correlationOf([[0, 0], [1, 2], [2, 4]]) - 1) < 1e-12);
  await shows("compare-treatments", [5], ["not significant"]);
  await shows("inverse-trig", [10], ["arcsin(sin 10°) = 10°"], ["9.79"]);
  await shows("trig-symmetry", [35], ["(≈ 0.82, ≈ 0.57)"]);
  await shows("trig-identities", [45], ["(sin 45°)² + (cos 45°)² = 1"], ["1.01"]);
  await shows("exponential-vs-linear", [1, 2], ["above the line the whole way", "The gap can shrink at first"], ["has already passed", "gap keeps growing"]);
  await shows("random-variables", [7], ["6/36 ≈ 0.167"]);
});

test("formulas never print a doubled relation or an ambiguous root index", async () => {
  const root = (await page("rational-exponents", [8, 2, 3])).html;
  assert.ok(root.includes("<sup>3</sup>√8") && !/\(3√8\)/u.test(root));
  for (const slug of ["multiply-divide-words", "ca-g11-ch02-exponential-logarithmic-models", "rational-exponents"]) {
    assert.doesNotMatch((await page(slug)).text, /= ?[=≈]|≈ ?[=≈]/u, slug);
  }
});

test("figures have the shape their labels claim", async () => {
  // Interior angles, measured on the drawing itself.
  for (const [a1, a2] of [[40, 70], [60, 60], [20, 110], [110, 40]]) {
    const { trianglePicture } = await import("./lessons/similarity-transformations");
    for (const size of [1, 1.4]) {
      const [l, r, top] = trianglePicture(a1, a2, 100 * size, 72 * size, 190, 150).points.split(" ").map((p: string) => p.split(",").map(Number));
      assert.ok(Math.abs(angleAt(l, r, top) - a1) < 0.5 && Math.abs(angleAt(r, l, top) - a2) < 0.5, `${a1}, ${a2}`);
    }
  }
  const [t1, t2, t3] = points((await page("prove-triangle-theorems", [1])).html);
  assert.ok(Math.abs(Math.hypot(t1[0] - t3[0], t1[1] - t3[1]) - Math.hypot(t2[0] - t3[0], t2[1] - t3[1])) < 1e-9, "isosceles sides differ");
  for (const theta of [15, 37, 75]) {
    const [right, end, top] = points((await page("trig-ratios", [theta])).html);
    assert.ok(Math.abs(angleAt(end, right, top) - theta) < 0.5, `θ = ${theta}`);
  }
  for (const C of [20, 60, 90, 140]) {
    const [pc, pb, pa] = points((await page("laws-sines-cosines", [7, 9, C])).html);
    assert.ok(Math.abs(angleAt(pc, pb, pa) - C) < 0.5, `C = ${C}`);
    assert.ok(Math.abs(Math.hypot(pa[0] - pc[0], pa[1] - pc[1]) / Math.hypot(pb[0] - pc[0], pb[1] - pc[1]) - 9 / 7) < 0.01);
  }

  const { TRIANGLE, MODES } = await import("./lessons/circle-constructions");
  const dist = (p: number[], q: number[]) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const [incircle, circumcircle] = MODES;
  for (const corner of TRIANGLE) assert.ok(Math.abs(dist(corner, circumcircle.center) - circumcircle.r) < 0.05, "circumcircle misses a vertex");
  TRIANGLE.forEach((p: number[], i: number) => {
    const q = TRIANGLE[(i + 1) % 3], [cx, cy] = incircle.center;
    const gap = Math.abs((q[0] - p[0]) * (p[1] - cy) - (p[0] - cx) * (q[1] - p[1])) / dist(p, q);
    assert.ok(Math.abs(gap - incircle.r) < 0.05, "incircle is not tangent to a side");
  });

  // Transversal: the angle drawn between it and the parallels is the labelled one.
  for (const angle of [30, 50, 75]) {
    const { html } = await page("prove-angle-theorems", [angle]);
    const line = [...html.matchAll(/<line x1="([\d.-]+)" y1="([\d.-]+)" x2="([\d.-]+)" y2="([\d.-]+)"/gu)][2].slice(1).map(Number);
    assert.ok(Math.abs((Math.atan2(line[1] - line[3], line[2] - line[0]) * 180) / Math.PI - angle) < 0.5, `transversal ${angle}`);
  }
  const conics = (await page("conic-sections", [1])).html;
  assert.ok(conics.includes('cx="53.86"') && Math.abs(120 - 53.86 - Math.sqrt(80 ** 2 - 45 ** 2)) < 0.01);
});

test("lines leave a graph by being cut off, never by bending", async () => {
  const fit = (await page("line-of-best-fit", [9, 60])).html;
  const [x1, y1, x2, y2] = /<line x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)" stroke="var\(--band-upper\)"/u.exec(fit)!.slice(1).map(Number);
  const flat = (await page("line-of-best-fit", [6, 50])).html;
  const [fx1, fy1, fx2, fy2] = /<line x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)" stroke="var\(--band-upper\)"/u.exec(flat)!.slice(1).map(Number);
  assert.ok(Math.abs((y1 - y2) / (x2 - x1) / ((fy1 - fy2) / (fx2 - fx1)) - 9 / 6) < 1e-6);
  assert.match((await page("graphs-and-solutions")).html, /clip-path="url\(#graphs-and-solutions-grid\)"/u);
  assert.match((await page("remainder-theorem", [[-4, 0, 4]])).html, /clip-path="url\(#remainder-theorem-window\)"/u);
});

test("no lesson prints NaN, Infinity or a raw long decimal when it first opens", async () => {
  const slugs = readdirSync(path.join(process.cwd(), "components/lesson/ccss/lessons")).filter((file) => file.endsWith(".tsx") && !file.includes(".test.")).map((file) => file.slice(0, -4));
  assert.ok(slugs.length >= 305);
  for (const slug of slugs) {
    const { text } = await page(slug);
    assert.doesNotMatch(text, /\bNaN\b|Infinity|\[object/u, slug);
    assert.doesNotMatch(text, /\d\.\d{9,}/u, `${slug} prints an unrounded decimal`);
  }
});

test("Grade 1 figures do not open on a practice question's numbers", async () => {
  await shows("add-subtract-stories", [], ["There are 7", "= 10"], ["6 + 5"]);
  await shows("add-subtract-stories", ["separate"], ["7 − 3 = 4"], ["8 − 3"]);
  await shows("add-subtract-stories", ["three"], ["7 + 3 + 2 = 12"]);
  await shows("count-on-count-back", [], ["9 + 4 = 13"], ["7 + 5"]);
  await shows("count-on-count-back", [undefined, undefined, "sub"], ["9 − 4 = 5"], ["10 − 4"]);
});
