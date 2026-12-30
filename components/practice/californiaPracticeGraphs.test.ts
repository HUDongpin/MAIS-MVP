import assert from "node:assert/strict";
import test from "node:test";

import { californiaTextbookFigureSlugs } from "@/data/usCaliforniaPracticeGraphs";
import { usCaliforniaQuestions } from "@/data/usCaliforniaQuestions";
import { normalizeQuestionDiagram, questionDiagramAltText, validateQuestionDiagram } from "@/lib/questionFigure";
import type { Question, SceneElement, SceneQuestionDiagram } from "@/types";

/**
 * These tests measure the finished drawing: they read positions back out of
 * the SVG primitives and compare them with the numbers in the prompt, without
 * using the builders that drew them.
 */

const textbookPrefix = "ccss-textbook-practice-v1-";
const generated = usCaliforniaQuestions.filter((question) => !question.id.startsWith(textbookPrefix));
const ascii = (value: string) => value.replace(/−/g, "-");
const promptOf = (question: Question) => ascii(question.prompt.en);

type Path = Extract<SceneElement, { type: "path" }>;
type Circle = Extract<SceneElement, { type: "circle" }>;
type Label = Extract<SceneElement, { type: "text" }>;

function sceneOf(question: Question): SceneQuestionDiagram {
  assert.equal(question.diagram?.kind, "scene", `${question.id} should have a scene figure`);
  return question.diagram as SceneQuestionDiagram;
}
const paths = (scene: SceneQuestionDiagram) => scene.elements.filter((element): element is Path => element.type === "path");
const circles = (scene: SceneQuestionDiagram) => scene.elements.filter((element): element is Circle => element.type === "circle");
const labels = (scene: SceneQuestionDiagram) => scene.elements.filter((element): element is Label => element.type === "text");
const tickLabels = (scene: SceneQuestionDiagram) => labels(scene).filter((label) => label.tone === "muted");

/** Questions whose prompt matches, with the captured numbers. */
function matching(pattern: RegExp, minimum = 10) {
  const found = generated.flatMap((question) => {
    const match = pattern.exec(promptOf(question));
    return match ? [{ question, numbers: match.slice(1).map((value) => (value === "" ? 1 : Number(value))), match }] : [];
  });
  assert.ok(found.length >= minimum, `${pattern} matched only ${found.length} questions`);
  return found;
}

/** Straight-line fit; returns [slope, intercept]. */
function fit(points: [number, number][]) {
  const meanX = points.reduce((sum, [x]) => sum + x, 0) / points.length;
  const meanY = points.reduce((sum, [, y]) => sum + y, 0) / points.length;
  const slope = points.reduce((sum, [x, y]) => sum + (x - meanX) * (y - meanY), 0) / points.reduce((sum, [x]) => sum + (x - meanX) ** 2, 0);
  return [slope, meanY - slope * meanX] as const;
}

/** Recovers maths coordinates from the printed tick numbers alone. */
function axes(scene: SceneQuestionDiagram) {
  const ticks = tickLabels(scene).map((label) => ({ ...label, value: Number(ascii(label.text.en)) }));
  const across = fit(ticks.filter((tick) => tick.anchor !== "end").map((tick) => [tick.x, tick.value]));
  const upTicks = ticks.filter((tick) => tick.anchor === "end");
  const up = upTicks.length ? fit(upTicks.map((tick) => [tick.y, tick.value])) : ([0, 0] as const);
  return {
    x: (px: number) => across[0] * px + across[1],
    y: (py: number) => up[0] * py + up[1],
    // One tenth of a viewBox unit of rounding, plus tick-label rounding.
    slackX: Math.abs(across[0]) * 0.25,
    slackY: Math.abs(up[0]) * 0.25
  };
}

const near = (actual: number, expected: number, slack: number, message: string) =>
  assert.ok(Math.abs(actual - expected) <= slack, `${message}: drew ${actual}, expected ${expected}`);

function curveIs(question: Question, f: (x: number) => number, tone = "accent") {
  const scene = sceneOf(question);
  const { x, y, slackX, slackY } = axes(scene);
  const curves = paths(scene).filter((path) => path.stroke === tone);
  assert.ok(curves.length, `${question.id}: no curve`);
  for (const [px, py] of curves.flatMap((curve) => curve.points)) {
    const slope = Math.abs(f(x(px) + 0.01) - f(x(px) - 0.01)) / 0.02;
    near(y(py), f(x(px)), slackY + slope * slackX + 1e-6, `${question.id} curve at x = ${x(px).toFixed(2)}`);
  }
}

function dotsAt(question: Question, expected: [number, number][]) {
  const scene = sceneOf(question);
  const { x, y, slackX, slackY } = axes(scene);
  for (const [wantX, wantY] of expected) {
    assert.ok(
      circles(scene).some((dot) => Math.abs(x(dot.cx) - wantX) <= slackX && Math.abs(y(dot.cy) - wantY) <= slackY),
      `${question.id}: no dot at (${wantX}, ${wantY})`
    );
  }
}

function polygonAngles(points: [number, number][]) {
  return points.map((vertex, index) => {
    const [a, b] = [points[(index + 1) % points.length], points[(index + points.length - 1) % points.length]];
    const turn = Math.atan2(a[1] - vertex[1], a[0] - vertex[0]) - Math.atan2(b[1] - vertex[1], b[0] - vertex[0]);
    const angle = Math.abs((turn * 180) / Math.PI) % 360;
    return Math.min(angle, 360 - angle);
  });
}
const shapes = (question: Question) => paths(sceneOf(question)).filter((path) => path.closed && path.fill);
const side = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);

test("every California practice figure is valid and has no clipped or colliding labels", () => {
  const figured = usCaliforniaQuestions.filter((question) => question.diagram);
  assert.ok(figured.length > 1100, `only ${figured.length} questions have a figure`);
  for (const question of figured) {
    const normalized = normalizeQuestionDiagram(question.diagram);
    assert.ok(normalized, `${question.id}: invalid figure`);
    assert.deepEqual(validateQuestionDiagram(normalized), [], question.id);
    assert.ok(questionDiagramAltText(normalized).en.length > 4, `${question.id}: no text alternative`);
  }
});

test("every textbook figure belongs to a live question", () => {
  const ids = new Set(usCaliforniaQuestions.map((question) => question.id));
  for (const slug of californiaTextbookFigureSlugs) assert.ok(ids.has(textbookPrefix + slug), slug);
});

test("generated questions about something drawable all have a figure", () => {
  // The only templates without one: arithmetic, algebra and probability facts with nothing to draw.
  const nothingToDraw =
    /^(A car travels|What is \d+% of|Evaluate the expression|Evaluate log|Evaluate p|Solve|Multiply and simplify: (?:.*÷|.*−|.*\(-|\d+\/\d+ × \d+\/\d+)|The probability that it rains|Two numbers have|The sum of three|Tickets cost|Given f|What is the discriminant|Let f\(x\) = \d*x(?: [+−-]|\.)|A bacteria|Model f has|A population has mean|In a random sample|Convert|The polynomial|A raffle|A product sells|Profit is)/;
  for (const question of generated) {
    if (!question.diagram) assert.match(question.prompt.en, nothingToDraw, question.id);
  }
});

test("figures do not print or describe a numeric answer", () => {
  for (const question of generated) {
    if (!question.diagram) continue;
    const answer = ascii(question.answer);
    const numbers = (value: string): string[] => ascii(value).match(/-?\d+(?:\.\d+)?/g) ?? [];
    const given = numbers(promptOf(question));
    // An answer that is also a number in the prompt gives nothing away.
    if (given.includes(answer) || given.includes(`-${answer}`)) continue;
    const alt = questionDiagramAltText(question.diagram).en;
    assert.ok(!numbers(alt.replace(/\d+ of other colors|from 0° to 360°/, "")).includes(answer), `${question.id}: text alternative says ${answer}`);
    if (question.diagram.kind !== "scene") continue;
    for (const label of labels(question.diagram)) {
      if (label.tone !== "muted") assert.ok(!numbers(label.text.en).includes(answer), `${question.id}: figure prints ${answer}`);
    }
  }
});

test("lines and curves pass through the values their equations give", () => {
  for (const { question, match } of matching(/^For the line y = (\d*)x(?: ([+-]) (\d+))?,/)) {
    const [m, b] = [Number(match[1] || 1), match[3] ? Number(match[2] + match[3]) : 0];
    curveIs(question, (x) => m * x + b);
  }
  for (const { question, numbers: [m, b] } of matching(/^A line of best fit .* ŷ = (\d+)x \+ (\d+)/)) curveIs(question, (x) => m * x + b);
  for (const { question, numbers: [m, b, at, observed] } of matching(/^A model predicts ŷ = (\d+)x \+ (\d+)\. At x = (\d+) the observed value is (\d+)/)) {
    curveIs(question, (x) => m * x + b);
    dotsAt(question, [[at, observed]]);
  }
  for (const { question, numbers: [a, b] } of matching(/^For the parabola y = (\d*)x² - (\d+)x/)) curveIs(question, (x) => a * x * x - b * x);
  for (const { question, match } of matching(/maximum value of f\(x\) = -\(x ([+-]) (\d+)\)² ([+-]) (\d+)/)) {
    const [h, k] = [Number(match[1] + match[2]), Number(match[3] + match[4])];
    curveIs(question, (x) => -((x + h) ** 2) + k);
  }
  for (const { question, match } of matching(/^For y = x²(?: ([+-]) (\d*)x)?(?: ([+-]) (\d+))?,/)) {
    const [b, c] = [match[1] ? Number(match[1] + (match[2] || "1")) : 0, match[4] ? Number(match[3] + match[4]) : 0];
    curveIs(question, (x) => x * x + b * x + c);
  }
  for (const { question, match } of matching(/^Let f\(x\) = x² and g\(x\) = f\(x ([+-]) (\d+)\) ([+-]) (\d+)/)) {
    const [h, k] = [Number(match[1] + match[2]), Number(match[3] + match[4])];
    curveIs(question, (x) => (x + h) ** 2 + k);
  }
  for (const { question, numbers: [a, b] } of matching(/amplitude of y = (\d+) sin\((\d*)x\)/)) curveIs(question, (x) => a * Math.sin((b * x * Math.PI) / 180));
  for (const { question, numbers: [b] } of matching(/period, in degrees, of y = sin\((\d*)x\)/)) curveIs(question, (x) => Math.sin((b * x * Math.PI) / 180));
  for (const { question, match } of matching(/^A line has slope (\S+)\. What/)) {
    const [rise, run] = match[1].split("/").map(Number);
    curveIs(question, (x) => (rise * x) / (run || 1));
  }
  for (const { question, numbers: [y, x] } of matching(/proportional to x, and y = (\d+) when x = (\d+)/)) {
    curveIs(question, (value) => (y / x) * value);
    dotsAt(question, [[x, y]]);
  }
  for (const { question, numbers: [a, b] } of matching(/^For f\(x\) = x², .* from x = (\d+) to x = (\d+)/)) {
    curveIs(question, (x) => x * x);
    dotsAt(question, [[a, a * a], [b, b * b]]);
  }
});

test("scatter plots really have the stated line as their line of best fit", () => {
  for (const { question, numbers: [m, b] } of matching(/^A line of best fit .* ŷ = (\d+)x \+ (\d+)/)) {
    const scene = sceneOf(question);
    const { x, y, slackY } = axes(scene);
    const [slope, intercept] = fit(circles(scene).map((dot) => [x(dot.cx), y(dot.cy)]));
    near(slope, m, slackY, `${question.id} slope`);
    near(intercept, b, slackY * 2, `${question.id} intercept`);
  }
  const correlation = usCaliforniaQuestions.find((question) => question.id === `${textbookPrefix}correlation-q01`);
  assert.ok(correlation);
  const scene = sceneOf(correlation);
  const { x, y } = axes(scene);
  const points = circles(scene).map((dot): [number, number] => [x(dot.cx), y(dot.cy)]);
  const r = fit(points)[0] * Math.sqrt(variance(points.map(([value]) => value)) / variance(points.map(([, value]) => value)));
  near(r, -0.9, 0.05, "correlation-q01 r");
});

function variance(values: number[]) {
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  return values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length;
}

test("points sit at their coordinates and the plane leaves room for the image", () => {
  for (const { question, numbers: [a, b, c, d] } of matching(/points? \((-?\d+), (-?\d+)\) and \((-?\d+), (-?\d+)\)/)) dotsAt(question, [[a, b], [c, d]]);
  for (const { question, numbers: [a, b, c, d] } of matching(/segment from \((-?\d+), (-?\d+)\) to \((-?\d+), (-?\d+)\)/)) dotsAt(question, [[a, b], [c, d]]);
  for (const { question, numbers: [a, b] } of matching(/^The point \((-?\d+), (-?\d+)\) is/)) {
    dotsAt(question, [[a, b]]);
    const ticks = tickLabels(sceneOf(question)).filter((label) => label.anchor === "end").map((label) => Number(ascii(label.text.en)));
    if (/y-coordinate/.test(question.prompt.en)) {
      const image = Number(ascii(question.answer));
      assert.ok(Math.min(...ticks) - 2 <= image && image <= Math.max(...ticks) + 2, `${question.id}: image falls off the plane`);
    }
  }
});

test("triangles, rectangles and sectors are drawn to scale", () => {
  for (const { question, numbers: [a, b] } of matching(/^Two angles of a triangle measure (\d+)° and (\d+)°/)) {
    const angles = polygonAngles(shapes(question)[0].points);
    [a, b, 180 - a - b].forEach((want, index) => near(angles[index], want, 1, `${question.id} angle ${index}`));
  }
  for (const { question, numbers: [a, b] } of matching(/remote interior angles measure (\d+)° and (\d+)°/)) {
    const angles = polygonAngles(shapes(question)[0].points);
    [a, 180 - a - b, b].forEach((want, index) => near(angles[index], want, 1, `${question.id} angle ${index}`));
  }
  const ratio = (question: Question, first: number, second: number) => {
    const [p, q, r] = shapes(question)[0].points;
    near(side(p, q) / side(q, r), first / second, 0.02 * (first / second), `${question.id} side ratio`);
  };
  for (const { question, numbers: [a, b] } of matching(/right triangle has legs of (\d+) cm and (\d+) cm/)) ratio(question, b, a);
  for (const { question, numbers: [opposite, adjacent] } of matching(/opposite angle A is (\d+) and the side adjacent to angle A is (\d+)/)) ratio(question, adjacent, opposite);
  for (const { question, numbers: [l, w] } of matching(/drawing is (\d+) cm long and (\d+) cm wide/)) ratio(question, l, w);
  for (const { question, numbers: [l, w] } of matching(/^A garden measures (\S+) m by (\S+) m/)) ratio(question, l, w);
  for (const { question, numbers: [base, height] } of matching(/triangle has a base of (\d+) cm and a height of (\d+) cm/)) {
    const [a, b, c] = shapes(question)[0].points;
    near((a[1] - c[1]) / (b[0] - a[0]), height / base, 0.02 * (height / base), `${question.id} height to base`);
  }
  for (const { question, numbers: [first, second, factor] } of matching(/^Triangle A has sides (\d+) cm and (\d+) cm\. .* scale factor of (\d+)/)) {
    const [small, large] = shapes(question).map((shape) => shape.points);
    near(side(small[0], small[1]) / side(small[0], small[2]), first / second, 0.05 * (first / second), `${question.id} sides`);
    near(side(large[0], large[1]) / side(small[0], small[1]), factor, 0.03 * factor, `${question.id} scale factor`);
  }
  for (const { question, numbers: [angle] } of matching(/central angle of (\d+)°/)) {
    const radii = paths(sceneOf(question)).find((path) => path.points.length === 3);
    assert.ok(radii, question.id);
    const [start, centre, end] = radii.points;
    const drawn = polygonAngles([start, centre, end])[1];
    near(angle === 180 ? 180 - drawn : drawn, angle === 180 ? 0 : angle, 1, `${question.id} central angle`);
  }
});

test("a triangle's angle labels sit beside the angles they name", () => {
  for (const { question, numbers } of matching(/^Two angles of a triangle measure (\d+)° and (\d+)°/)) {
    const triangle = shapes(question)[0].points;
    numbers.forEach((angle, index) => {
      // Narrower angles are labeled further out, where the label fits between the rays.
      if (angle < 45) return;
      const [vertex, next, previous] = [0, 1, 2].map((step) => triangle[(index + step) % 3]);
      const towards = [next, previous].map((end) => [(end[0] - vertex[0]) / side(end, vertex), (end[1] - vertex[1]) / side(end, vertex)]);
      const inward = [towards[0][0] + towards[1][0], towards[0][1] + towards[1][1]];
      const length = Math.hypot(inward[0], inward[1]);
      const beside: [number, number] = [vertex[0] + (28 * inward[0]) / length, vertex[1] + (28 * inward[1]) / length];
      const gaps = labels(sceneOf(question)).filter((label) => label.text.en === `${angle}°`).map((label) => side([label.x, label.y], beside));
      assert.ok(Math.min(...gaps) <= 7, `${question.id}: the ${angle}° label is ${Math.min(...gaps).toFixed(1)} from its angle`);
    });
  }
});

test("plotted data and number lines show the prompt's values", () => {
  for (const { question, match } of matching(/(?:data values|data set) ([\d, ]+)\./)) {
    const scene = sceneOf(question);
    const { x, slackX } = axes(scene);
    const drawn = circles(scene).map((dot) => x(dot.cx)).sort((a, b) => a - b);
    const wanted = match[1].split(",").map(Number).sort((a, b) => a - b);
    assert.equal(drawn.length, wanted.length, question.id);
    wanted.forEach((value, index) => near(drawn[index], value, slackX, question.id));
  }
  for (const { question, numbers: [mean, sd, value] } of matching(/^Scores have mean (\d+) and standard deviation (\d+)\. .* value of (\d+)/)) {
    const scene = sceneOf(question);
    const { x, slackX } = axes(scene);
    const ticks = tickLabels(scene).map((label) => Number(ascii(label.text.en)));
    assert.ok(ticks.every((tick) => Number.isInteger((tick - mean) / sd)), `${question.id}: ticks are not whole deviations from the mean`);
    for (const want of [mean, value]) assert.ok(circles(scene).some((dot) => Math.abs(x(dot.cx) - want) <= slackX), `${question.id}: ${want} not marked`);
  }
  for (const { question, numbers: [value] } of matching(/value of \|(-?\d+)\|/)) {
    const scene = sceneOf(question);
    const { x, slackX } = axes(scene);
    near(x(circles(scene)[0].cx), value, slackX, question.id);
  }
  for (const { question, numbers: [start] } of matching(/^Evaluate: (-?\d+) [+-] \(/)) {
    const scene = sceneOf(question);
    const { x, slackX } = axes(scene);
    near(x(circles(scene)[0].cx), start, slackX, question.id);
    const ends = tickLabels(scene).map((label) => Number(ascii(label.text.en)));
    const answer = Number(ascii(question.answer));
    assert.ok(Math.min(...ends) - 5 <= answer && answer <= Math.max(...ends) + 5, question.id);
  }
  for (const { question, numbers: [total, red] } of matching(/^A bag (?:holds|has) (\d+) marbles(?: and|,) (\d+) of them/)) {
    const marbles = circles(sceneOf(question));
    assert.equal(marbles.length, total, question.id);
    assert.equal(marbles.filter((marble) => marble.stroke === "red").length, red, question.id);
  }
});

test("prisms carry the prompt's dimensions", () => {
  for (const { question, numbers: [l, w, h] } of matching(/prism is (\d+) cm long, (\d+) cm wide, and (\d+) cm tall/)) {
    const solid = question.diagram;
    assert.ok(solid?.kind === "solid-figure", question.id);
    assert.deepEqual([solid.width, solid.depth, solid.height], [l, w, h], question.id);
    assert.deepEqual([solid.labels?.width?.en, solid.labels?.depth?.en, solid.labels?.height?.en], [`${l} cm`, `${w} cm`, `${h} cm`], question.id);
  }
});

test("clock hands show the stated time", () => {
  const times: Record<string, [number, number]> = {
    "telling-time-q03": [3, 30],
    "time-five-minutes-q02": [9, 15],
    "time-to-minute-q01": [2, 47],
    "time-to-minute-q02": [4, 20]
  };
  for (const [slug, [hour, minute]] of Object.entries(times)) {
    const question = usCaliforniaQuestions.find((candidate) => candidate.id === textbookPrefix + slug);
    assert.ok(question, slug);
    const hand = (tone: string) => {
      const path = paths(sceneOf(question)).find((candidate) => candidate.stroke === tone);
      assert.ok(path, slug);
      const [[x0, y0], [x1, y1]] = path.points;
      return ((Math.atan2(x1 - x0, y0 - y1) * 180) / Math.PI + 360) % 360;
    };
    near(hand("blue"), minute * 6, 0.5, `${slug} minute hand`);
    near(hand("red"), hour * 30 + minute / 2, 0.5, `${slug} hour hand`);
  }
});

test("counting figures describe what to count, not the total", () => {
  for (const [slug, counters] of [["counting-ten-frame-q01", 10], ["scaled-graphs-q01", 4]] as const) {
    const question = usCaliforniaQuestions.find((candidate) => candidate.id === textbookPrefix + slug);
    assert.ok(question, slug);
    const scene = sceneOf(question);
    assert.equal(circles(scene).length, counters, slug);
    assert.doesNotMatch(scene.alt.en, new RegExp(`\\b${question.answer}\\b`), slug);
  }
});

test("a scene label in one language is completed, not left to crash the page", () => {
  for (const text of [{ en: "Books" }, { zh: "Books" }, { zhHans: "Books" }]) {
    const scene = normalizeQuestionDiagram({
      kind: "scene", width: 100, height: 60, alt: { en: "A label.", zh: "A label." },
      elements: [{ type: "text", x: 50, y: 30, text }]
    });
    assert.ok(scene?.kind === "scene");
    assert.deepEqual(labels(scene)[0].text, { en: "Books", zh: "Books", zhHans: "Books" });
    assert.deepEqual(validateQuestionDiagram(scene), []);
  }
});
