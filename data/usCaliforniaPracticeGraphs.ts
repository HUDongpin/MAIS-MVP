import {
  arcPoints,
  array,
  baseTenBlocks,
  boxPlots,
  clock,
  counters,
  diceSumTable,
  dotPlot,
  fractionBars,
  geo,
  graph,
  histogram,
  lengthBars,
  normalCurve,
  numberBond,
  numberLine,
  ScenePen,
  sector,
  squareGrid,
  triangleFromAngles,
  twoWayTable,
  venn,
  type GraphCurve,
  type XY
} from "@/lib/figureScenes";
import type { DataDisplayQuestionDiagram, QuestionDiagram, SolidFigureQuestionDiagram, TenFrameCounterTone, TenFrameQuestionDiagram } from "@/types";

/**
 * Figures for the live California practice questions.
 *
 * A question gets one when it is about something with a picture: a shape, an
 * angle, coordinates, a graph, plotted data, a number-line position, a clock,
 * or a counting or fraction model. Plain arithmetic, algebraic manipulation
 * and vocabulary questions do not.
 *
 * Generated-bank figures read their numbers out of the prompt, so a figure
 * cannot disagree with its question. Unknown measures are drawn as "?"; a
 * figure never prints the answer. Figures are attached here rather than in the
 * question packs because the packs carry independent review digests.
 */

const text = (en: string) => ({ en, zh: en, zhHans: en });
const minus = (value: number) => String(value).replace("-", "−");
const pointName = ([x, y]: XY) => `(${minus(x)}, ${minus(y)})`;

// --- Shared figures ---------------------------------------------------------

function cuboid(width: number, depth: number, height: number, labels: [string, string, string]): SolidFigureQuestionDiagram {
  return { kind: "solid-figure", shape: "cuboid", width, depth, height, labels: { width: text(labels[0]), depth: text(labels[1]), height: text(labels[2]) } };
}

function round3d(shape: "cylinder" | "cone" | "sphere"): SolidFigureQuestionDiagram {
  return shape === "sphere"
    ? { kind: "solid-figure", shape, radius: 3, labels: { radius: text("r") } }
    : { kind: "solid-figure", shape, radius: 3, height: 6, labels: { radius: text("r"), height: text("h") } };
}

function tenFrame(...groups: [number, TenFrameCounterTone][]): TenFrameQuestionDiagram {
  const total = groups.reduce((sum, [count]) => sum + count, 0);
  return { kind: "ten-frame", frames: total > 10 ? 2 : 1, groups: groups.map(([count, tone]) => ({ count, tone })) };
}

function linePlot(values: number[], unit: string, title: string): DataDisplayQuestionDiagram {
  return { kind: "data-display", display: "line-plot", title: text(title), unit: text(unit), values, tickInterval: 1, range: [Math.min(...values) - 1, Math.max(...values) + 1] };
}

function pictureGraph(rows: [string, number][], unit: string, scale = 1): DataDisplayQuestionDiagram {
  return { kind: "data-display", display: "picture-graph", unit: text(unit), scale, categories: rows.map(([label, value]) => ({ label: text(label), value })) };
}

function rectangle(width: number, height: number, across: string, up: string, alt: string) {
  return geo({
    points: { A: [0, 0], B: [width, 0], C: [width, height], D: [0, height] },
    polygons: [{ ids: "ABCD", fill: "accent" }],
    segments: [{ ids: "AB", label: across }, { ids: "BC", label: up }],
    angles: [{ ids: "DAB", right: true }],
    alt
  });
}

/** Right triangle with the right angle at C and legs along the axes. */
function rightTriangle(options: { across: number; up: number; labels: [string, string, string?]; angle?: string; topAngle?: string; names?: boolean; alt: string }) {
  const [across, up, slant] = options.labels;
  return geo({
    points: { A: [0, 0], C: [options.across, 0], B: [options.across, options.up] },
    polygons: [{ ids: "ACB", fill: "accent" }],
    segments: [{ ids: "AC", label: across || undefined }, { ids: "CB", label: up || undefined }, { ids: "AB", label: slant }],
    angles: [
      { ids: "ACB", right: true },
      ...(options.angle ? [{ ids: "CAB", label: options.angle }] : []),
      ...(options.topAngle ? [{ ids: "CBA", label: options.topAngle }] : [])
    ],
    names: options.names ? { A: true, B: true, C: true } : undefined,
    alt: options.alt
  });
}

function heightTriangle(base: number, height: number, baseLabel: string, heightLabel: string, alt: string) {
  const foot = base * 0.36;
  return geo({
    points: { A: [0, 0], B: [base, 0], C: [foot, height], F: [foot, 0] },
    polygons: [{ ids: "ABC", fill: "accent" }],
    segments: [{ ids: "AB", label: baseLabel }, { ids: "FC", label: heightLabel, dashed: true }],
    angles: [{ ids: "BFC", right: true }],
    alt
  });
}

/** A narrow angle at C leaves AB too short for two angle labels, so the longest side becomes the base instead. */
function anglePoints(a: number, b: number): ReturnType<typeof triangleFromAngles> {
  const c = 180 - a - b;
  if (c >= 30) return triangleFromAngles(a, b);
  if (a > b) {
    const { A: B, B: C, C: A } = triangleFromAngles(b, c);
    return { A, B, C };
  }
  const { A: C, B: A, C: B } = triangleFromAngles(c, a);
  return { A, B, C };
}

function angleTriangle(a: number, b: number, labels: [string, string, string], alt: string) {
  return geo({
    points: anglePoints(a, b),
    polygons: [{ ids: "ABC", fill: "accent" }],
    angles: [{ ids: "BAC", label: labels[0] }, { ids: "ABC", label: labels[1] }, { ids: "ACB", label: labels[2] }],
    alt
  });
}

/** Two rays from O splitting `total` degrees at `first` degrees. */
function splitAngle(total: number, first: number, labels: [string, string], alt: string) {
  const ray = (angle: number): XY => [6 * Math.cos((angle * Math.PI) / 180), 6 * Math.sin((angle * Math.PI) / 180)];
  return geo({
    points: { O: [0, 0], A: ray(0), M: ray(first), B: ray(total) },
    segments: [{ ids: "OA", arrow: "end" }, { ids: "OM", arrow: "end" }, { ids: "OB", arrow: "end" }],
    angles: [{ ids: "AOM", label: labels[0] }, { ids: "MOB", label: labels[1], arcs: 2 }],
    alt
  });
}

function singleAngle(angle: number, label: string | undefined, alt: string, right = false) {
  const end: XY = [6 * Math.cos((angle * Math.PI) / 180), 6 * Math.sin((angle * Math.PI) / 180)];
  return geo({
    points: { O: [0, 0], A: [6, 0], B: end },
    segments: [{ ids: "OA", arrow: "end" }, { ids: "OB", arrow: "end" }],
    angles: [{ ids: "AOB", label, right }],
    alt
  });
}

function regularPolygon(sides: number, alt: string, turn = 90) {
  const ids = "ABCDEFGH".slice(0, sides);
  const points = Object.fromEntries(
    [...ids].map((id, index): [string, XY] => {
      const angle = ((turn + (360 * index) / sides) * Math.PI) / 180;
      return [id, [Math.cos(angle), Math.sin(angle)]];
    })
  );
  return geo({ points, polygons: [{ ids, fill: "accent" }], alt });
}

const crossingLines = (alt: string, angle = 50, marks = false) => {
  const [c, s] = [5 * Math.cos((angle * Math.PI) / 180), 5 * Math.sin((angle * Math.PI) / 180)];
  return geo({
    points: { A: [-5, 0], B: [5, 0], C: [-c, -s], D: [c, s], O: [0, 0] },
    segments: [{ ids: "AB", arrow: "both" }, { ids: "CD", arrow: "both" }],
    angles: marks ? [{ ids: "BOD", label: "1", tone: "blue" }, { ids: "AOC", label: "2", tone: "red" }] : undefined,
    alt
  });
};

const parallelLines = (alt: string) =>
  geo({
    points: { A: [0, 0], B: [10, 0], C: [0, 3], D: [10, 3] },
    segments: [{ ids: "AB", arrow: "both", chevron: true }, { ids: "CD", arrow: "both", chevron: true }],
    height: 140,
    alt
  });

/** Parallel lines cut at 70°; PQ is the transversal. */
function transversal(angles: { ids: string; label?: string; arcs?: number }[], alt: string) {
  const run = 4 / Math.tan((70 * Math.PI) / 180);
  return geo({
    points: { A: [0, 0], B: [10, 0], C: [0, 4], D: [10, 4], P: [4, 0], Q: [4 + run, 4], S: [4 - run / 2, -2], T: [4 + run * 1.5, 6] },
    segments: [{ ids: "AB", chevron: true, arrow: "both" }, { ids: "CD", chevron: true, arrow: "both" }, { ids: "ST", arrow: "both" }],
    angles,
    alt
  });
}

/** Two similar triangles side by side; the second is `scale` times the first. */
function trianglePair(options: { scale: number; first?: [string?, string?]; second?: [string?, string?]; sides?: [number, number]; arcs?: boolean; ticks?: boolean; turn?: boolean; alt: string }) {
  const [base, side] = options.sides ?? [5, 4];
  const apex: XY = [side * Math.cos(0.95), side * Math.sin(0.95)];
  const k = options.scale;
  const gap = Math.max(base * 0.45, 1.5);
  // A turned copy is rotated half a turn, so it is still congruent, not mirrored.
  const place = ([x, y]: XY): XY => (options.turn ? [base + gap + k * base - k * x, k * apex[1] - k * y] : [base + gap + k * x, k * y]);
  const mark = (index: number) => (options.ticks ? index : undefined);
  return geo({
    points: { A: [0, 0], B: [base, 0], C: apex, D: place([0, 0]), E: place([base, 0]), F: place(apex) },
    polygons: [{ ids: "ABC", fill: "blue" }, { ids: "DEF", fill: "orange" }],
    segments: [
      { ids: "AB", label: options.first?.[0], ticks: mark(1) },
      { ids: "AC", label: options.first?.[1], ticks: mark(2) },
      { ids: "BC", ticks: mark(3) },
      { ids: "DE", label: options.second?.[0], ticks: mark(1) },
      { ids: "DF", label: options.second?.[1], ticks: mark(2) },
      { ids: "EF", ticks: mark(3) }
    ],
    angles: options.arcs ? [{ ids: "BAC" }, { ids: "ABC", arcs: 2 }, { ids: "EDF" }, { ids: "DEF", arcs: 2 }] : undefined,
    alt: options.alt
  });
}

const fromTo = (values: number[], pad = 1): XY => [Math.min(0, ...values) - pad, Math.max(0, ...values) + pad];

function plane(points: { at: XY; label?: string }[], alt: string, options: { extra?: XY[]; curves?: GraphCurve[]; equal?: boolean; pad?: number } = {}) {
  const all = [...points.map((point) => point.at), ...(options.extra ?? [])];
  return graph({
    x: fromTo(all.map(([x]) => x), options.pad),
    y: fromTo(all.map(([, y]) => y), options.pad),
    equal: options.equal ?? true,
    dots: points,
    curves: options.curves,
    alt
  });
}

const quadrants = (points: { at: XY; label?: string }[], alt: string) => graph({ x: [-6, 6], y: [-6, 6], equal: true, dots: points, alt });

/**
 * Scatter data whose least-squares line is exactly y = slope·x + intercept:
 * each run of four equally spaced points carries residuals (r, −r, −r, r),
 * which sum to zero and are uncorrelated with x.
 */
export function scatterAround(slope: number, intercept: number, spread: number, spacing = 1): XY[] {
  return [1, -1, -1, 1, -0.6, 0.6, 0.6, -0.6].map((share, index) => {
    const x = (index + 1) * spacing;
    return [x, slope * x + intercept + share * spread] as const;
  });
}

function bestFitGraph(slope: number, intercept: number, at: number, equation: string) {
  const last = Math.max(9, at + 1);
  const spacing = Math.max(1, Math.floor((last - 1) / 8));
  const top = slope * last + intercept;
  const spread = Math.min(top * 0.07, (slope + intercept) * 0.8);
  return graph({
    x: [0, last],
    y: [0, top],
    curves: [{ f: (x) => slope * x + intercept, label: equation, labelAt: last * 0.45 }],
    dots: scatterAround(slope, intercept, spread, spacing).map((point) => ({ at: point })),
    alt: `Scatter plot with the line of best fit ${equation}.`
  });
}

function residualGraph(slope: number, intercept: number, at: number, observed: number, equation: string) {
  const predicted = slope * at + intercept;
  const reach = Math.max(slope * 1.2, Math.abs(observed - predicted) + 2);
  return graph({
    x: [at - 2, at + 2],
    xStep: 1,
    y: [Math.min(predicted, observed) - reach, Math.max(predicted, observed) + reach],
    curves: [
      { f: (x) => slope * x + intercept, label: equation, labelAt: at - 0.7 },
      { points: [[at, observed], [at, predicted]], dashed: true, tone: "red" }
    ],
    dots: [{ at: [at, observed], label: "observed" }],
    alt: `Graph of the model ${equation} near x = ${at}, with the observed point (${at}, ${observed}) and a dashed vertical segment from it to the line.`
  });
}

function sineGraph(amplitude: number, frequency: number, midline: number, alt: string, curves: GraphCurve[] = []) {
  return graph({
    x: [0, 360],
    xStep: frequency === 6 ? 60 : 45,
    y: [Math.min(0, midline - amplitude) - 1, midline + amplitude + 1],
    xName: "x (degrees)",
    curves: [{ f: (x) => midline + amplitude * Math.sin((frequency * x * Math.PI) / 180) }, ...curves],
    alt
  });
}

function parabola(a: number, h: number, k: number, equation: string, halfWidth: number, y: XY) {
  return graph({
    x: [Math.min(-1, h - halfWidth), Math.max(1, h + halfWidth)],
    y,
    curves: [{ f: (x) => a * (x - h) ** 2 + k }],
    alt: `Graph of the parabola ${equation}.`
  });
}

function unitCircle(angles: { angle: number; label: string; tone?: "accent" | "orange"; labelAngle?: number }[], alt: string, legs = false) {
  const at = (angle: number): XY => [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
  return graph({
    x: [-1.35, 1.35],
    y: [-1.35, 1.35],
    equal: true,
    sketch: true,
    curves: [
      { points: Array.from({ length: 73 }, (_, index) => at(index * 5)), tone: "main" },
      ...angles.flatMap(({ angle, label, tone = "accent" }): GraphCurve[] => [
        { points: [[0, 0], at(angle)], tone },
        {
          points: Array.from({ length: 21 }, (_, index) => at((angle * index) / 20)).map(([x, y]): XY => [x * 0.24, y * 0.24]),
          tone
        },
      ]),
      ...(legs ? [{ points: [at(angles[0].angle), [at(angles[0].angle)[0], 0]] as XY[], dashed: true, tone: "purple" as const }] : [])
    ],
    dots: [...angles.map(({ angle }) => ({ at: at(angle) })), { at: [1, 0], label: "1", tone: "main" }],
    labels: angles.map(({ angle, label, tone = "accent", labelAngle = angle / 2 }) => {
      const reach = 0.36 + 0.025 * label.length;
      return { at: [reach * at(labelAngle)[0], reach * at(labelAngle)[1]] as XY, text: label, tone };
    }),
    alt
  });
}

function marbles(total: number, red: number) {
  const perRow = total > 10 ? Math.ceil(total / 2) : total;
  const pen = new ScenePen(280, total > 10 ? 96 : 62);
  const gap = Math.min(30, 250 / perRow);
  for (let index = 0; index < total; index += 1) {
    const [row, column] = [Math.floor(index / perRow), index % perRow];
    const tone = index < red ? "red" : "muted";
    pen.circle(140 + (column - (perRow - 1) / 2) * gap, 30 + row * 34, 10, { stroke: tone, width: 2, fill: { tone, style: index < red ? "solid" : "soft" } });
  }
  return pen.done(`${total} marbles: ${red} red and ${total - red} of other colors.`);
}

// --- Generated bank: one rule per template ----------------------------------

type Rule = [pattern: RegExp, build: (match: string[], prompt: string) => QuestionDiagram];

const signed = (sign: string, value: string) => (sign === "-" ? -Number(value) : Number(value));

const generatedRules: Rule[] = [
  [/^What is the value of \|(-?\d+)\|/, ([, value]) => {
    const reach = Math.max(10, Math.abs(Number(value)) + 1);
    return numberLine({ range: [-reach, reach], points: [{ value: Number(value), label: minus(Number(value)) }], alt: `Number line with a point at ${value}.` });
  }],
  [/number is the least: (.*)\?/, ([, list]) => {
    const values = (list.match(/-?\d+/g) ?? []).map(Number);
    const step = 5;
    return numberLine({
      range: [Math.floor((Math.min(...values) - 1) / step) * step, Math.ceil((Math.max(...values) + 1) / step) * step],
      step,
      alt: `Number line marked in fives, long enough to place ${values.join(", ")}.`
    });
  }],
  [/rectangular prism is (\d+) cm long, (\d+) cm wide, and (\d+) cm tall/, ([, l, w, h]) => cuboid(Number(l), Number(w), Number(h), [`${l} cm`, `${w} cm`, `${h} cm`])],
  [/^A triangle has a base of (\d+) cm and a height of (\d+) cm/, ([, b, h]) =>
    heightTriangle(Number(b), Number(h), `${b} cm`, `${h} cm`, `Triangle with base ${b} cm and perpendicular height ${h} cm.`)],
  [/(?:data values|data set) ([\d, ]+)\./, ([, list]) => {
    const values = list.split(",").map(Number);
    return dotPlot(values, `Dot plot of the data values ${values.join(", ")}.`);
  }],
  [/y is proportional to x, and y = (\d+) when x = (\d+)/, ([, y, x]) =>
    graph({
      x: [0, Number(x) + 2],
      y: [0, (Number(y) / Number(x)) * (Number(x) + 2)],
      curves: [{ f: (value) => (Number(y) / Number(x)) * value }],
      dots: [{ at: [Number(x), Number(y)], label: `(${x}, ${y})` }],
      alt: `Graph of the proportional relationship, a line through the origin and the point (${x}, ${y}).`
    })],
  [/^A circle has a diameter of (\d+) cm/, ([, d]) =>
    geo({
      points: { O: [0, 0], A: [-1, 0], B: [1, 0] },
      circles: [{ center: "O", r: 1 }],
      segments: [{ ids: "AB", label: `${d} cm` }],
      dots: "O",
      alt: `Circle with diameter ${d} cm.`
    })],
  [/scale 1 cm : (\d+) m\. The drawing is (\d+) cm long and (\d+) cm wide/, ([, , l, w]) =>
    rectangle(Number(l), Number(w), `${l} cm`, `${w} cm`, `Scale drawing of the garden: a rectangle ${l} cm by ${w} cm.`)],
  [/^A bag holds (\d+) marbles and (\d+) of them are red/, ([, total, red]) => marbles(Number(total), Number(red))],
  [/^A bag has (\d+) marbles, (\d+) of them red/, ([, total, red]) => marbles(Number(total), Number(red))],
  [/through the points \((-?\d+), (-?\d+)\) and \((-?\d+), (-?\d+)\)/, (match) => {
    const [x1, y1, x2, y2] = match.slice(1).map(Number);
    const slope = (y2 - y1) / (x2 - x1);
    return plane([{ at: [x1, y1], label: pointName([x1, y1]) }, { at: [x2, y2], label: pointName([x2, y2]) }], `Line through the points (${x1}, ${y1}) and (${x2}, ${y2}).`, {
      equal: false,
      curves: [{ f: (x) => y1 + slope * (x - x1) }]
    });
  }],
  [/^For the line y = (\d*)x(?: ([+-]) (\d+))?, what is the value of y when x = (\d+)/, ([, m, sign, b, at]) => {
    const [slope, intercept, last] = [Number(m || 1), b ? signed(sign, b) : 0, Number(at) + 2];
    const equation = `y = ${m}x${b ? ` ${sign === "-" ? "−" : "+"} ${b}` : ""}`;
    return graph({
      x: [0, last],
      y: [Math.min(0, intercept), slope * last + intercept],
      curves: [{ f: (x) => slope * x + intercept, label: equation, labelAt: last * 0.4 }],
      alt: `Graph of the line ${equation}.`
    });
  }],
  [/^The point \((-?\d+), (-?\d+)\) is reflected/, ([, x, y]) => {
    const reach = Math.max(5, Math.abs(Number(x)), Math.abs(Number(y))) + 1;
    return graph({
      x: [-reach, reach],
      y: [-reach, reach],
      equal: true,
      dots: [{ at: [Number(x), Number(y)], label: pointName([Number(x), Number(y)]) }],
      alt: `Coordinate plane with the point (${x}, ${y}) before the reflection.`
    });
  }],
  [/^The point \((-?\d+), (-?\d+)\) is translated (\d+) units? (left|right) and (\d+) units? (up|down)/, ([, x, y, dx, side, dy, way]) => {
    const start: XY = [Number(x), Number(y)];
    const end: XY = [start[0] + (side === "left" ? -1 : 1) * Number(dx), start[1] + (way === "down" ? -1 : 1) * Number(dy)];
    return plane([{ at: start, label: pointName(start) }], `Coordinate plane with the point (${x}, ${y}) before the translation.`, { extra: [end], pad: 2 });
  }],
  [/right triangle has legs of (\d+) cm and (\d+) cm/, ([, a, b]) =>
    rightTriangle({ across: Number(b), up: Number(a), labels: [`${b} cm`, `${a} cm`, "?"], alt: `Right triangle with legs ${a} cm and ${b} cm and an unknown hypotenuse.` })],
  [/distance between the points \((-?\d+), (-?\d+)\) and \((-?\d+), (-?\d+)\)/, (match) => segmentPlane(match)],
  [/midpoint of the segment from \((-?\d+), (-?\d+)\) to \((-?\d+), (-?\d+)\)/, (match) => segmentPlane(match)],
  [/^A line of best fit for a scatter plot is ŷ = (\d+)x \+ (\d+)\. .* x = (\d+)/, ([, m, b, at]) => bestFitGraph(Number(m), Number(b), Number(at), `ŷ = ${m}x + ${b}`)],
  [/^A model predicts ŷ = (\d+)x \+ (\d+)\. At x = (\d+) the observed value is (\d+)/, ([, m, b, at, observed]) =>
    residualGraph(Number(m), Number(b), Number(at), Number(observed), `ŷ = ${m}x + ${b}`)],
  [/^For the parabola y = (\d*)x² - (\d+)x/, ([, a, b]) => {
    const [lead, h] = [Number(a || 1), Number(b) / (2 * Number(a || 1))];
    const drop = lead * h * h;
    return parabola(lead, h, -drop, `y = ${a}x² − ${b}x`, h + 1, [-drop * 1.15, Math.max(1, drop * 0.3)]);
  }],
  [/^A line has slope (\S+)\. What is the slope of a line perpendicular/, ([, slope]) => {
    const [rise, run] = slope.split("/").map(Number);
    return graph({ x: [-5, 5], y: [-4, 4], equal: true, curves: [{ f: (x) => (rise / (run || 1)) * x }], alt: `Line through the origin with slope ${slope}.` });
  }],
  [/remote interior angles measure (\d+)° and (\d+)°/, ([, a, b]) => {
    const [alpha, beta] = [Number(a), Number(b)];
    // The exterior angle sits at B, so B's own angle is what remains.
    const triangle = triangleFromAngles(alpha, 180 - alpha - beta);
    return geo({
      points: { ...triangle, D: [15, 0] },
      polygons: [{ ids: "ABC", fill: "accent" }],
      segments: [{ ids: "BD", arrow: "end" }],
      angles: [{ ids: "BAC", label: `${a}°` }, { ids: "ACB", label: `${b}°` }, { ids: "DBC", label: "?", tone: "purple" }],
      alt: `Triangle with interior angles ${a}° and ${b}°. The side at the third vertex is extended to show the unknown exterior angle.`
    });
  }],
  [/^Two angles of a triangle measure (\d+)° and (\d+)°/, ([, a, b]) =>
    angleTriangle(Number(a), Number(b), [`${a}°`, `${b}°`, "?"], `Triangle with angles ${a}°, ${b}° and an unknown third angle.`)],
  [/side opposite angle A is (\d+) and the side adjacent to angle A is (\d+)/, ([, opposite, adjacent]) =>
    rightTriangle({
      across: Number(adjacent),
      up: Number(opposite),
      labels: [adjacent, opposite],
      names: true,
      alt: `Right triangle ABC with the right angle at C, BC = ${opposite} and AC = ${adjacent}.`
    })],
  [/^Triangle A has sides (\d+) cm and (\d+) cm\. .* side matching \d+ cm measures (\d+) cm/, ([, first, second, image]) =>
    trianglePair({
      sides: [Number(first), Number(second)],
      scale: Number(image) / Number(first),
      first: [`${first} cm`, `${second} cm`],
      second: [`${image} cm`, "?"],
      alt: `Two similar triangles. The first has sides ${first} cm and ${second} cm. On the second, the side matching ${first} cm is ${image} cm and the side matching ${second} cm is unknown.`
    })],
  [/^A circle has radius (\d+) cm\. .* area of a sector with a central angle of (\d+)°/, ([, r, angle]) =>
    sector({ angle: Number(angle), radius: `${r} cm`, angleLabel: `${angle}°`, shaded: true, alt: `Circle of radius ${r} cm with a shaded ${angle}° sector.` })],
  [/^A circle has radius (\d+) cm\. .* arc with a central angle of (\d+)°/, ([, r, angle]) =>
    sector({ angle: Number(angle), radius: `${r} cm`, angleLabel: `${angle}°`, arcLabel: "?", alt: `Circle of radius ${r} cm with the arc of a ${angle}° central angle highlighted.` })],
  [/^What is the amplitude of y = (\d+) sin\((\d*)x\)/, ([, a, b]) => {
    const equation = `y = ${a} sin(${b}x)`;
    return sineGraph(Number(a), Number(b || 1), 0, `Graph of ${equation} from 0° to 360°.`);
  }],
  [/^What is the period, in degrees, of y = sin\((\d*)x\)/, ([, b]) => {
    const equation = `y = sin(${b}x)`;
    return sineGraph(1, Number(b || 1), 0, `Graph of ${equation} from 0° to 360°.`);
  }],
  [/^A garden measures (\S+) m by (\S+) m\./, ([, l, w]) => rectangle(Number(l), Number(w), `${l} m`, `${w} m`, `Rectangular garden ${l} m by ${w} m.`)],
  [/^Scores have mean (\d+) and standard deviation (\d+)\. .* value of (\d+)/, ([, mean, sd, value]) => {
    const [centre, spread, score] = [Number(mean), Number(sd), Number(value)];
    const reach = Math.max(3, Math.ceil(Math.abs(score - centre) / spread) + 1);
    return numberLine({
      range: [centre - reach * spread, centre + reach * spread],
      step: spread,
      fromStart: true,
      tickLabel: (tick) => minus(tick),
      points: score === centre ? [{ value: centre, label: "mean, value" }] : [{ value: centre, label: "mean" }, { value: score, label: "value" }],
      alt: `Number line marked every ${sd} units, the standard deviation, with the mean ${mean} and the value ${value} marked.`
    });
  }],
  [/^For f\(x\) = x², what is the average rate of change from x = (\d+) to x = (\d+)/, ([, a, b]) => {
    const [first, last] = [Number(a), Number(b)];
    const slope = first + last;
    return graph({
      x: [0, last + 1],
      y: [0, (last + 0.6) ** 2],
      curves: [{ f: (x) => x * x, label: "f(x) = x²", labelAt: last * 0.45 }, { f: (x) => first * first + slope * (x - first), from: first, to: last, tone: "orange" }],
      dots: [{ at: [first, first * first] }, { at: [last, last * last] }],
      alt: `Graph of f(x) = x² with the points at x = ${a} and x = ${b} joined by a segment.`
    });
  }],
  [/^What is the maximum value of f\(x\) = -\(x ([+-]) (\d+)\)² ([+-]) (\d+)/, ([, side, h, sign, k]) => {
    const [centre, top] = [-signed(side, h), signed(sign, k)];
    return parabola(-1, centre, top, `f(x) = −(x ${side === "-" ? "−" : "+"} ${h})² ${sign === "-" ? "−" : "+"} ${k}`, Math.sqrt(Math.abs(top)) + 1, [Math.min(-1, top - 2), Math.max(1, top * 1.15)]);
  }],
  [/^For y = (x²(?: ([+-]) (\d*)x)?(?: ([+-]) (\d+))?), what is the value of y when x = (\d+)/, ([, rule, bSign, b, cSign, c, at]) => {
    const [linear, constant, last] = [bSign ? signed(bSign, b || "1") : 0, cSign ? signed(cSign, c) : 0, Number(at) + 1];
    const f = (x: number) => x * x + linear * x + constant;
    const vertex = -linear / 2;
    const left = Math.min(-1, Math.floor(vertex) - 1);
    return graph({
      x: [left, last],
      y: [Math.min(0, f(vertex)), Math.max(f(last), f(vertex) + 6)],
      curves: [{ f }],
      alt: `Graph of y = ${rule.replace(/-/g, "−")}.`
    });
  }],
  [/^Let f\(x\) = x² and g\(x\) = f\(x ([+-]) (\d+)\) ([+-]) (\d+)\. What is g\((-?\d+)\)/, ([, side, h, sign, k, at]) => {
    const [centre, lift] = [-signed(side, h), signed(sign, k)];
    const reach = Math.abs(Number(at) - centre) + 1;
    return graph({
      x: [Math.min(-3, centre - reach), Math.max(3, centre + reach)],
      y: [Math.min(0, lift), Math.max(9, reach * reach + lift)],
      curves: [
        { f: (x) => x * x, tone: "orange", dashed: true, label: "f", labelAt: -1.6 },
        { f: (x) => (x - centre) ** 2 + lift, label: "g", labelAt: centre + reach * 0.8 }
      ],
      alt: "Graphs of f(x) = x², dashed, and its shifted image g."
    });
  }],
  [/^Evaluate: (-?\d+) ([+-]) \((-?\d+)\) ([+-]) \((-?\d+)\)/, ([, first, sign2, second, sign3, third]) => {
    const start = Number(first);
    const middle = start + (sign2 === "-" ? -1 : 1) * Number(second);
    const end = middle + (sign3 === "-" ? -1 : 1) * Number(third);
    // Every value the student passes through fits, with room either side.
    const from = Math.floor((Math.min(0, start, middle, end) - 1) / 5) * 5;
    const to = Math.ceil((Math.max(0, start, middle, end) + 1) / 5) * 5;
    const long = to - from > 45;
    return numberLine({
      range: [from, to],
      step: long ? 5 : 1,
      tickLabel: (tick) => (tick % (long ? 10 : 5) ? "" : minus(tick)),
      points: [{ value: start, label: `start: ${minus(start)}` }],
      alt: `Number line from ${minus(from)} to ${to} with the start marked at ${minus(start)}.`
    });
  }],
  [/^In a survey, (\d+) students play a sport, and (\d+) of those also play music/, ([, sport, both]) =>
    venn({ overlap: true, names: [`Sport: ${sport}`, "Music"], labels: { both }, alt: `Venn diagram: ${sport} students play a sport, and ${both} of them are in the overlap with music.` })]
];

function segmentPlane(match: string[]) {
  const [x1, y1, x2, y2] = match.slice(1).map(Number);
  return plane([{ at: [x1, y1], label: pointName([x1, y1]) }, { at: [x2, y2], label: pointName([x2, y2]) }], `Segment from (${x1}, ${y1}) to (${x2}, ${y2}) on a coordinate plane.`, {
    curves: [{ points: [[x1, y1], [x2, y2]] }],
    pad: 2
  });
}

// --- Textbook items ---------------------------------------------------------

/** Isometric-style cube or prism outline with an optional cutting plane, for cross-sections. */
function slicedCube(cut: "level" | "corner", alt: string) {
  const pen = new ScenePen(280, 200);
  const at = (x: number, y: number, z: number): XY => [80 + 88 * x + 42 * y, 164 - 92 * z - 34 * y];
  const line = (from: XY, to: XY, dashed?: boolean) => pen.path([from, to], dashed ? { dashed, stroke: "muted" } : { width: 2 });
  if (cut === "level") pen.path([at(0, 0, 0.5), at(1, 0, 0.5), at(1, 1, 0.5), at(0, 1, 0.5)], { closed: true, fill: "orange", stroke: "orange", width: 2.4 });
  else pen.path([at(0.45, 0, 1), at(1, 0.6, 1), at(1, 0, 0.4)], { closed: true, fill: "orange", stroke: "orange", width: 2.4 });
  pen.path([at(0, 0, 0), at(1, 0, 0), at(1, 0, 1), at(0, 0, 1)], { closed: true, width: 2 });
  line(at(0, 0, 1), at(0, 1, 1));
  line(at(0, 1, 1), at(1, 1, 1));
  line(at(1, 1, 1), at(1, 0, 1));
  line(at(1, 1, 1), at(1, 1, 0));
  line(at(1, 1, 0), at(1, 0, 0));
  line(at(0, 0, 0), at(0, 1, 0), true);
  line(at(0, 1, 0), at(1, 1, 0), true);
  line(at(0, 1, 0), at(0, 1, 1), true);
  return pen.done(alt);
}

function triangularPrism(area: string, length: string, alt: string) {
  const pen = new ScenePen(280, 180);
  const [a, b, c]: XY[] = [[50, 146], [118, 146], [84, 78]];
  const back = ([x, y]: XY): XY => [x + 110, y - 34];
  pen.path([a, b, c], { closed: true, fill: "accent", width: 2 });
  pen.path([b, back(b), back(c), c], { width: 2 });
  pen.path([a, back(a), back(b)], { dashed: true, stroke: "muted" }).path([back(a), back(c)], { dashed: true, stroke: "muted" });
  if (area) pen.text(84, 128, area, { size: 10 });
  pen.label(173, 129, length, { towards: [0.3, 1] });
  return pen.done(alt);
}

function pyramid(alt: string) {
  const pen = new ScenePen(280, 190);
  const [a, b, c, d, top]: XY[] = [[70, 156], [168, 156], [214, 118], [116, 118], [142, 30]];
  pen.path([a, b, c, d], { closed: true, stroke: "none", fill: "accent" });
  pen.path([a, b, c], { width: 2 }).path([a, top, c], { width: 2 }).path([b, top], { width: 2 });
  pen.path([a, d, c], { dashed: true, stroke: "muted" }).path([d, top], { dashed: true, stroke: "muted" });
  pen.path([top, [142, 137]], { dashed: true, stroke: "purple" });
  pen.label(142, 95, "h", { towards: [1, 0], tone: "purple" });
  return pen.done(alt);
}

function cylinderPair(alt: string, slices = false) {
  const pen = new ScenePen(280, 180);
  for (const [x, lean] of [[72, 0], [180, 40]]) {
    const [bottom, top] = [148, 40];
    pen.path(arcPoints(x + lean, top, 34, 0, 360, 10), { closed: true, fill: "accent", width: 2 });
    pen.path([[x - 34, bottom], [x - 34 + lean, top]], { width: 2 }).path([[x + 34, bottom], [x + 34 + lean, top]], { width: 2 });
    pen.path(arcPoints(x, bottom, 34, 180, 360, 10), { width: 2 }).path(arcPoints(x, bottom, 34, 0, 180, 10), { dashed: true, stroke: "muted" });
    if (slices) for (const share of [0.33, 0.66]) pen.path(arcPoints(x + lean * share, bottom + (top - bottom) * share, 34, 0, 360, 10), { closed: true, stroke: "orange", fill: "orange" });
  }
  pen.path([[14, 40], [266, 40]], { dashed: true, stroke: "muted", width: 1 }).path([[14, 148], [266, 148]], { dashed: true, stroke: "muted", width: 1 });
  return pen.done(alt);
}

function slicedCone(alt: string) {
  const pen = new ScenePen(280, 190);
  pen.path(arcPoints(140, 152, 66, 180, 360, 16), { width: 2 }).path(arcPoints(140, 152, 66, 0, 180, 16), { dashed: true, stroke: "muted" });
  pen.path([[74, 152], [140, 24], [206, 152]], { width: 2 });
  pen.path([[62, 104], [186, 104], [218, 78], [94, 78]], { closed: true, stroke: "orange", fill: "orange" });
  return pen.done(alt);
}

function spinShape(shape: "rectangle" | "semicircle", alt: string) {
  const pen = new ScenePen(280, 180);
  pen.path([[120, 12], [120, 170]], { dashed: true, stroke: "purple", width: 2 });
  if (shape === "rectangle") pen.path([[120, 40], [180, 40], [180, 146], [120, 146]], { closed: true, fill: "accent", width: 2 });
  else pen.path(arcPoints(120, 92, 56, -90, 90), { closed: true, fill: "accent", width: 2 });
  pen.path(arcPoints(120, 22, 24, 200, 340, 7), { stroke: "purple", arrow: "end" });
  return pen.done(alt);
}

/** Double number line: two aligned scales. */
function doubleNumberLine(first: { name: string; ticks: string[] }, second: { name: string; ticks: string[] }, alt: string) {
  const pen = new ScenePen(280, 116);
  for (const [row, y] of [[first, 38], [second, 82]] as const) {
    pen.text(6, y, row.name, { anchor: "start", size: 10.5 });
    pen.path([[62, y], [272, y]], { arrow: "end" });
    row.ticks.forEach((label, index) => {
      const x = 76 + (index * 168) / (row.ticks.length - 1);
      pen.path([[x, y - 6], [x, y + 6]], { width: 1.5 });
      if (label) pen.text(x, y - 16, label, { size: 12, tone: label === "?" ? "purple" : "main" });
    });
  }
  return pen.done(alt);
}

function placed(first: string, second: string, how: "above" | "below" | "beside", alt: string) {
  const pen = new ScenePen(280, 150);
  const box = (x: number, y: number, w: number, h: number, name: string, tone: "orange" | "blue") => {
    pen.path([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { closed: true, stroke: tone, fill: tone, width: 2 });
    pen.text(x + w / 2, y + h / 2, name, { size: 12 });
  };
  if (how === "beside") {
    box(56, 50, 74, 64, first, "orange");
    box(142, 50, 84, 64, second, "blue");
  } else {
    box(104, how === "above" ? 18 : 96, 72, 36, first, "orange");
    box(66, how === "above" ? 56 : 40, 148, 44, second, "blue");
  }
  return pen.done(alt);
}

function shapeRow(shapes: { points: XY[]; fill?: "blue" | "orange" | "red" }[], alt: string, height = 130) {
  const pen = new ScenePen(280, height);
  for (const { points, fill = "blue" } of shapes) pen.path(points, { closed: true, fill, stroke: fill, width: 2.2 });
  return pen.done(alt);
}

/** Coins named, not valued: the value is what the question asks for. */
function coins(names: ("dime" | "quarter")[], alt: string) {
  const pen = new ScenePen(280, 90);
  const step = 74;
  names.forEach((name, index) => {
    const x = 140 + step * (index - (names.length - 1) / 2);
    const r = name === "quarter" ? 33 : 25;
    pen.circle(x, 45, r, { width: 2.2, fill: { tone: "orange", style: "soft" } }).circle(x, 45, r - 4, { stroke: "muted", width: 1 });
    pen.text(x, 45, name, { size: 11 });
  });
  return pen.done(alt);
}

/** A pencil lying beside a ruler that has not been lined up with it yet. */
function unalignedRuler() {
  const pen = new ScenePen(280, 110);
  pen.path([[24, 26], [128, 26], [144, 34], [128, 42], [24, 42]], { closed: true, stroke: "orange", fill: "orange", width: 2 });
  pen.path([[62, 62], [270, 62], [270, 98], [62, 98]], { closed: true, width: 2 });
  for (let half = 0; half <= 12; half += 1) pen.path([[70 + half * 16, 62], [70 + half * 16, half % 2 ? 68 : 74]], { width: 1.2 });
  for (let inch = 0; inch <= 6; inch += 1) pen.text(70 + inch * 32, 86, String(inch), { size: 12 });
  return pen.done("A pencil above a ruler numbered 0 to 6. The two are not lined up.");
}

function conic(kind: "parabola" | "ellipse" | "hyperbola", alt: string) {
  const pen = new ScenePen(280, 190);
  const dot = (x: number, y: number, name: string, towards: XY) => {
    pen.circle(x, y, 3.4, { stroke: "purple", fill: { tone: "purple", style: "solid" } });
    pen.label(x, y, name, { towards, tone: "purple" });
  };
  const point = (x: number, y: number) => pen.circle(x, y, 3.4, { stroke: "orange", fill: { tone: "orange", style: "solid" } });
  if (kind === "parabola") {
    // Focus 24 above the vertex and the line 24 below it: y = x²/96.
    pen.path(Array.from({ length: 61 }, (_, index): XY => [140 + (index - 30) * 3.8, 140 - ((index - 30) * 3.8) ** 2 / 96]), { stroke: "accent", width: 2.6 });
    pen.path([[20, 164], [260, 164]], { width: 2 });
    const [px, py] = [200, 140 - 60 ** 2 / 96];
    pen.path([[140, 116], [px, py]], { dashed: true, stroke: "orange" }).path([[px, py], [px, 164]], { dashed: true, stroke: "orange" });
    point(px, py);
    dot(140, 116, "focus", [-1, 0]);
  } else if (kind === "ellipse") {
    const focus = Math.sqrt(108 ** 2 - 66 ** 2);
    pen.path(arcPoints(140, 95, 108, 0, 360, 66), { closed: true, stroke: "accent", width: 2.6 });
    const [px, py] = arcPoints(140, 95, 108, 60, 60.001, 66)[0];
    pen.path([[140 - focus, 95], [px, py], [140 + focus, 95]], { dashed: true, stroke: "orange" });
    point(px, py);
    dot(140 - focus, 95, "F₁", [0, 1]);
    dot(140 + focus, 95, "F₂", [0, 1]);
  } else {
    const [a, b] = [42, 46];
    const focus = Math.hypot(a, b);
    for (const side of [-1, 1]) {
      pen.path(Array.from({ length: 41 }, (_, index): XY => {
        const y = (index - 20) * 4;
        return [140 + side * a * Math.sqrt(1 + (y / b) ** 2), 95 + y];
      }), { stroke: "accent", width: 2.6 });
    }
    const [px, py] = [140 + a * Math.sqrt(1 + (50 / b) ** 2), 45];
    pen.path([[140 - focus, 95], [px, py], [140 + focus, 95]], { dashed: true, stroke: "orange" });
    point(px, py);
    dot(140 - focus, 95, "F₁", [0, 1]);
    dot(140 + focus, 95, "F₂", [0, 1]);
  }
  return pen.done(alt);
}

const pets: [string, number][] = [["Dogs", 6], ["Cats", 4], ["Fish", 8]];
const fruit: [string, number][] = [["Apples", 5], ["Bananas", 3], ["Grapes", 4]];
const seedlings = [3, 4, 5, 5, 6, 6, 6, 6, 7];
const trianglePrismAlt = "Triangular prism with one triangular end shaded as its base.";
const labelledTriangle = (alt: string, angle = "C") =>
  geo({
    points: { C: [0, 0], B: [9, 0], A: [3, 6] },
    polygons: [{ ids: "CBA", fill: "accent" }],
    segments: [{ ids: "CB", label: "a" }, { ids: "CA", label: "b" }, { ids: "BA", label: "c" }],
    angles: angle ? [{ ids: "BCA" }] : undefined,
    names: { A: true, B: true, C: true },
    alt
  });
const parallelogram = (alt: string, diagonals = false) =>
  geo({
    points: { A: [0, 0], B: [8, 0], C: [11, 5], D: [3, 5] },
    polygons: [{ ids: "ABCD", fill: "accent" }],
    segments: diagonals ? [{ ids: "AC", tone: "orange" }, { ids: "BD", tone: "blue" }] : undefined,
    names: { A: true, B: true, C: true, D: true },
    alt
  });
const cutTriangle = (alt: string) =>
  geo({
    points: { A: [0, 0], B: [10, 0], C: [3.5, 7], D: [1.4, 2.8], E: [7.4, 2.8] },
    polygons: [{ ids: "ABC", fill: "accent" }],
    segments: [{ ids: "DE", tone: "orange", chevron: true }, { ids: "AB", chevron: true, tone: "main" }],
    names: { A: true, B: true, C: true, D: true, E: true },
    alt
  });
const twoCurves = (alt: string) =>
  graph({
    x: [-3, 4],
    y: [-3, 9],
    sketch: true,
    curves: [{ f: (x) => x * x - 1, label: "f", labelAt: -2.6, tone: "accent" }, { f: (x) => x + 1, label: "g", labelAt: 3.6, tone: "orange" }],
    alt
  });
const costGraph = (base: number, rate: number, last: number, names: [string, string], alt: string) =>
  graph({ x: [0, last], y: [0, base + rate * last], curves: [{ f: (x) => base + rate * x }], xName: names[0], yName: names[1], alt });
const quadrilateralOnGrid = (alt: string) =>
  graph({
    x: [0, 9],
    y: [0, 7],
    equal: true,
    regions: [{ points: [[1, 1], [7, 1], [8, 5], [3, 6]], stroke: "accent" }],
    dots: ([[1, 1], [7, 1], [8, 5], [3, 6]] as XY[]).map((at) => ({ at })),
    alt
  });
const outlierCloud: XY[] = [[1, 2], [2, 2.6], [3, 3.9], [4, 4.3], [5, 5.6], [6, 5.9], [7, 7.2]];

const textbookFigures: Record<string, () => QuestionDiagram> = {
  // Kindergarten
  "counting-ten-frame-q01": () => squareGrid(2, 5, "Ten-frame with 2 rows of 5 spaces and a blue counter in every space.", 0, true),
  "counting-ten-frame-q02": () => tenFrame([7, "blue"]),
  "counting-ten-frame-q03": () => counters([{ count: 5 }], "A row of blue counters to count."),
  "compare-groups-q01": () => counters([{ count: 7, name: "Group A" }, { count: 4, name: "Group B" }], "Group A has 7 counters and group B has 4, lined up from the left."),
  "compare-groups-q03": () => counters([{ count: 5, name: "Balls" }, { count: 5, name: "Blocks", shape: "square" }], "A row of 5 balls above a row of 5 blocks."),
  "number-bonds-q01": () => numberBond("5", "2", "?", "Number bond: 5 is the whole, 2 is one part and the other part is unknown."),
  "number-bonds-q02": () => tenFrame([6, "blue"]),
  "number-bonds-q03": () => tenFrame([3, "red"], [2, "green"]),
  "number-bonds-q04": () => counters([{ count: 4, crossed: 1 }], "A row of 4 counters with 1 crossed out."),
  "number-bonds-q05": () => counters([{ count: 6, crossed: 2 }], "A row of 6 counters, one for each duck, with 2 crossed out."),
  "number-bonds-q06": () => numberBond("7", "?", "?", "Number bond: 7 is the whole and both parts are unknown."),
  "number-bonds-q07": () => tenFrame([8, "blue"]),
  "number-bonds-q08": () => tenFrame([3, "red"], [4, "blue"]),
  "number-bonds-q09": () => counters([{ count: 8, crossed: 3 }], "A row of 8 counters, one for each child, with 3 crossed out."),
  "number-bonds-q10": () => numberBond("6", "?", "?", "Number bond: 6 is the whole and both parts are unknown."),
  "teen-numbers-q01": () => baseTenBlocks(0, 1, 4, "One ten rod and some single cubes, showing 14."),
  "teen-numbers-q02": () => baseTenBlocks(0, 1, 7, "One ten rod and some single cubes, showing 17."),
  "teen-numbers-q03": () => baseTenBlocks(0, 1, 8, "One ten rod and 8 single cubes."),
  "teen-numbers-q04": () => baseTenBlocks(0, 1, 3, "One ten rod and 3 single cubes."),
  "teen-numbers-q05": () => baseTenBlocks(0, 1, 5, "One ten rod and some single cubes, showing 15."),
  "teen-numbers-q06": () => tenFrame([10, "blue"], [1, "orange"]),
  "teen-numbers-q07": () => counters([{ count: 10, ring: true, tone: "orange" }, { count: 6, tone: "orange" }], "A box around 10 counters, with the other counters in a row below it."),
  "teen-numbers-q08": () => baseTenBlocks(0, 1, 9, "One ten rod and some single cubes, showing 19."),
  "teen-numbers-q09": () => tenFrame([10, "blue"], [2, "orange"]),
  "teen-numbers-q10": () => baseTenBlocks(0, 1, 7, "One ten rod and some single cubes, showing 17."),
  "compare-length-q01": () => lengthBars([{ length: 8, units: true, name: "Pencil A", label: "8 units" }, { length: 5, units: true, name: "Pencil B", label: "5 units" }], "Two pencils drawn as bars that start at the same line: one is 8 units, the other 5 units."),
  "sort-and-count-q01": () => pictureGraph(fruit, "piece of fruit"),
  "sort-and-count-q02": () => pictureGraph(fruit, "piece of fruit"),
  "flat-shapes-q01": () => regularPolygon(3, "A triangle."),
  "flat-shapes-q02": () => regularPolygon(4, "A shape with four equal sides and four right angles, standing on one corner."),
  "flat-shapes-q03": () => geo({ points: { O: [0, 0] }, circles: [{ center: "O", r: 1, fill: "accent" }], alt: "A circle drawn on paper." }),
  "compose-shapes-q01": () => shapeRow([{ points: [[70, 24], [70, 104], [150, 104]] }, { points: [[104, 18], [184, 18], [184, 98]], fill: "orange" }], "Two matching right triangles with their longest sides facing each other."),
  "compose-shapes-q02": () => shapeRow([{ points: [[66, 30], [136, 30], [136, 100], [66, 100]] }, { points: [[144, 30], [214, 30], [214, 100], [144, 100]], fill: "orange" }], "Two equal squares side by side."),
  "position-words-q01": () => placed("lamp", "table", "above", "A box named lamp resting on a box named table."),
  "position-words-q02": () => placed("shoes", "bed", "below", "A box named shoes under a box named bed."),
  "position-words-q03": () => placed("chair", "desk", "beside", "A box named chair next to a box named desk."),

  // Grade 1
  "make-ten-to-add-q01": () => tenFrame([8, "blue"]),
  "make-ten-to-add-q02": () => tenFrame([9, "blue"], [6, "orange"]),
  "make-ten-to-add-q03": () => tenFrame([7, "blue"], [5, "orange"]),
  "add-subtract-stories-q01": () => tenFrame([6, "blue"], [5, "orange"]),
  "add-subtract-stories-q02": () => counters([{ count: 8, tone: "orange", crossed: 3 }], "A row of 8 cookies with 3 crossed out."),
  "add-subtract-stories-q03": () => tenFrame([4, "red"], [2, "blue"], [3, "green"]),
  "count-on-count-back-q01": () => numberLine({ range: [0, 15], points: [{ value: 7, label: "start" }], step: 1, alt: "Number line from 0 to 15 with the start marked at 7." }),
  "count-on-count-back-q02": () => numberLine({ range: [0, 12], points: [{ value: 10, label: "start" }], step: 1, alt: "Number line from 0 to 12 with the start marked at 10." }),
  "count-on-count-back-q03": () => numberLine({ range: [0, 10], step: 1, alt: "Number line from 0 to 10." }),
  "missing-addend-q01": () => numberBond("8", "3", "?", "Number bond: 8 is the whole, 3 is one part and the other part is unknown."),
  "missing-addend-q02": () => numberBond("10", "6", "?", "Number bond: 10 is the whole, 6 is one part and the other part is unknown."),
  "tens-and-ones-q01": () => baseTenBlocks(0, 3, 4, "Three ten rods and some single cubes, showing 34."),
  "tens-and-ones-q02": () => baseTenBlocks(0, 4, 5, "Base-ten blocks showing 45."),
  "tens-and-ones-q03": () => baseTenBlocks(0, 6, 2, "Base-ten blocks showing 62."),
  "order-and-measure-q01": () => lengthBars([{ length: 6, tone: "orange" }, { length: 6, units: true, tone: "blue" }], "A strip above a row of same-size tiles that reaches from one end of the strip to the other."),
  "telling-time-q01": () => clock([4, 0], "Clock with the long minute hand pointing straight up to the 12."),
  "telling-time-q02": () => clock([4, 30], "Clock with the long minute hand pointing straight down to the 6."),
  "telling-time-q03": () => clock([3, 30], "Clock with the minute hand on the 6 and the hour hand halfway between the 3 and the 4."),
  "picture-graph-q03": () => pictureGraph(pets, "pet"),
  "shape-attributes-q02": () => shapeRow([{ points: [[40, 112], [160, 112], [100, 16]], fill: "red" }, { points: [[196, 112], [240, 112], [218, 76]], fill: "blue" }], "A big red shape and a small blue shape, each with three straight sides."),
  "compose-2d-q01": () => shapeRow([{ points: [[100, 66], [180, 66], [180, 146], [100, 146]] }, { points: [[100, 62], [180, 62], [140, 18]], fill: "orange" }], "A square with a triangle on top.", 160),
  "compose-2d-q02": () => shapeRow([{ points: [[100, 64], [180, 64], [220, 16], [60, 16]].map(([x, y]): XY => [x, 80 - y]) }, { points: [[60, 74], [220, 74], [180, 122], [100, 122]], fill: "orange" }], "Two matching trapezoids with their longer sides facing each other.", 140),
  "partition-shapes-q01": () => geo({ points: { O: [0, 0], A: [0, 1], B: [0, -1] }, circles: [{ center: "O", r: 1, fill: "accent" }], segments: [{ ids: "AB" }], alt: "A circle cut into two equal parts." }),
  "partition-shapes-q02": () => fractionBars([{ parts: 4, shaded: 1 }], "A rectangle cut into four equal parts with one part shaded."),
  "partition-shapes-q03": () => fractionBars([{ parts: 2, shaded: 1 }, { parts: 4, shaded: 1 }], "Two equal bars. The first has 1 of 2 equal parts shaded; the second has 1 of 4."),

  // Grade 2
  "odd-even-q01": () => counters([{ count: 5, tone: "blue" }, { count: 4, tone: "blue" }], "9 counters lined up in two rows to make pairs."),
  "odd-even-q02": () => counters([{ count: 7, tone: "blue" }, { count: 7, tone: "blue" }], "14 counters lined up in two rows to make pairs."),
  "arrays-repeated-addition-q01": () => array(3, 4, "Array with 3 rows of 4 counters."),
  "arrays-repeated-addition-q02": () => array(5, 2, "Array with 5 rows of 2 counters."),
  "arrays-repeated-addition-q03": () => array(3, 4, "Three equal rows of 4 counters."),
  "place-value-blocks-q01": () => baseTenBlocks(2, 4, 3, "2 hundred flats, 4 ten rods and 3 single cubes."),
  "measure-with-ruler-q02": () => lengthBars([{ length: 4, units: true }], "A bar marked off in 4 big units."),
  "estimate-compare-length-q01": () => lengthBars([{ length: 7, units: true, label: "7 units" }, { length: 4, units: true, label: "4 units" }], "A 7-unit bar above a 4-unit bar, starting at the same line."),
  "length-number-line-q01": () => lengthBars([{ length: 20, label: "?", parts: [{ length: 8, label: "8 cm" }, { length: 12, label: "12 cm" }] }], "A ribbon made of an 8 cm part and a 12 cm part; the total length is unknown."),
  "length-number-line-q02": () => lengthBars([{ length: 25, label: "25 cm", parts: [{ length: 15, label: "?" }, { length: 10, label: "10 cm" }] }], "A 25 cm ribbon with a 10 cm part marked off; the other part is unknown."),
  "time-five-minutes-q01": () => clock([2, 20], "Clock with the long minute hand pointing to the 4."),
  "time-five-minutes-q02": () => clock([9, 15], "Clock with the minute hand on the 3 and the hour hand just past the 9."),
  "time-five-minutes-q03": () => clock(null, "Clock face with the numbers 1 to 12 and a mark for every minute."),
  "line-plot-q01": () => linePlot(seedlings, "inches", "Lengths of leaves"),
  "line-plot-q02": () => linePlot(seedlings, "inches", "Lengths of leaves"),
  "line-plot-q03": () => linePlot(seedlings, "inches", "Lengths of leaves"),
  "bar-graph-q03": () => ({
    kind: "data-display",
    display: "bar-graph",
    title: text("Favorite Fruit Votes"),
    unit: text("votes"),
    categories: [["Apples", 6], ["Bananas", 9], ["Grapes", 3], ["Oranges", 5]].map(([label, value]) => ({ label: text(String(label)), value: Number(value) }))
  }),
  "shapes-by-attributes-q01": () => regularPolygon(5, "A closed shape with 5 straight sides."),
  "shapes-by-attributes-q02": () => regularPolygon(6, "A hexagon."),
  "shapes-by-attributes-q03": () => ({ kind: "solid-figure", shape: "cube", size: 3 }),
  "rows-and-columns-q01": () => squareGrid(3, 4, "Rectangle made of 3 rows and 4 columns of equal squares."),
  "rows-and-columns-q02": () => squareGrid(2, 5, "Rectangle made of 2 rows of 5 equal squares."),
  "rows-and-columns-q03": () => squareGrid(3, 5, "Rectangle filled with same-size squares."),
  "equal-shares-q01": () => fractionBars([{ parts: 3, shaded: 1 }], "Bar cut into 3 equal parts with one part shaded."),
  "equal-shares-q03": () => fractionBars([{ parts: 3, shaded: 3 }], "Bar cut into 3 equal parts with every part shaded."),

  // Grade 3
  "division-meaning-q01": () => counters([{ count: 12, tone: "blue" }], "A row of 12 counters to share among 3 groups."),
  "multiply-divide-words-q01": () => counters(Array.from({ length: 4 }, () => ({ count: 5, tone: "red" as const, ring: true })), "4 baskets with 5 apples in each."),
  "multiplication-properties-q01": () => array(4, 6, "Array of counters with 4 rows and 6 columns."),
  "multiplication-properties-q02": () => rectangleSplit(7, [5, 3], "7", ["5", "3"], ["7 × 5", "7 × 3"], "Rectangle with side 7 whose other side, 8, is split into 5 and 3."),
  "rounding-q01": () => numberLine({ range: [60, 70], step: 1, points: [{ value: 63, label: "63" }], tickLabel: (value) => (value % 10 ? "" : String(value)), alt: "Number line from 60 to 70 with 63 marked." }),
  "rounding-q02": () => numberLine({ range: [300, 400], step: 10, points: [{ value: 350, label: "350" }], tickLabel: (value) => (value % 100 ? "" : String(value)), alt: "Number line from 300 to 400 with 350 marked." }),
  "rounding-q03": () => numberLine({ range: [40, 50], step: 1, points: [{ value: 47, label: "47" }], tickLabel: (value) => (value % 10 ? "" : String(value)), alt: "Number line from 40 to 50 with 47 marked." }),
  "compare-fractions-q01": () => fractionBars([{ parts: 4, shaded: 3, name: "3/4" }, { parts: 4, shaded: 2, name: "2/4" }], "Two equal bars showing 3/4 and 2/4."),
  "compare-fractions-q02": () => fractionBars([{ parts: 2, shaded: 1, name: "1/2" }, { parts: 4, shaded: 1, name: "1/4" }], "Two equal bars showing 1/2 and 1/4."),
  "compare-fractions-q03": () => fractionBars([{ parts: 2, shaded: 1, name: "1/2" }, { parts: 4, shaded: 2, name: "2/4" }], "Two equal bars showing 1/2 and 2/4."),
  "time-to-minute-q01": () => clock([2, 47], "Clock showing 2:47."),
  "time-to-minute-q02": () => clock([4, 20], "Clock showing 4:20."),
  "time-to-minute-q03": () => clock(null, "Clock face with the numbers 1 to 12 and a mark for every minute."),
  "scaled-graphs-q01": () => counters([{ count: 4, name: "Books" }], "Picture graph row with 4 symbols; each symbol stands for 5 books."),
  "scaled-graphs-q02": () => counters([{ count: 6, name: "Room" }], "Picture graph row for one room with 6 symbols; each symbol stands for 10."),
  "measure-line-plot-q03": () => ({ kind: "data-display", display: "line-plot", title: text("Ribbon Lengths"), unit: text("inches"), values: [1, 1.25, 1.5, 1.5, 1.75, 2], range: [1, 2], tickInterval: 0.25 }),
  "area-count-q01": () => squareGrid(3, 5, "Shape covered by equal unit squares with no gaps."),
  "area-count-q02": () => squareGrid(3, 5, "5-by-3 rectangle covered by unit squares."),
  "perimeter-q01": () => rectangle(6, 3, "6", "3", "Rectangle 6 by 3."),
  "perimeter-q02": () => rectangle(5, 5, "5", "5", "Square with sides of 5."),
  "quadrilaterals-q01": () => geo({ points: { A: [0, 0], B: [8, 0.6], C: [6.4, 5], D: [1.4, 4] }, polygons: [{ ids: "ABCD", fill: "accent" }], alt: "A quadrilateral." }),
  "quadrilaterals-q02": () => geo({ points: { A: [0, 0], B: [4, 0], C: [4, 4], D: [0, 4] }, polygons: [{ ids: "ABCD", fill: "accent" }], angles: ["DAB", "ABC", "BCD", "CDA"].map((ids) => ({ ids, right: true })), alt: "A square with its four right angles marked." }),
  "partition-equal-areas-q01": () => squareGrid(2, 3, "Rectangle cut into 6 equal parts with one part shaded.", 1),
  "partition-equal-areas-q03": () => fractionBars([{ parts: 4, shaded: 1 }], "Shape cut into equal parts, each 1/4 of the whole, with one part shaded."),
  "fractions-number-line-q01": () => numberLine({ range: [0, 1], step: 0.25, tickLabel: (value) => (value === 0 || value === 1 ? String(value) : value === 0.75 ? "3/4" : ""), alt: "Number line from 0 to 1 split into 4 equal parts, with 3/4 labeled at the third mark." }),
  "fractions-number-line-q02": () => numberLine({ range: [0, 1.4], step: 0.2, tickLabel: (value) => (value === 0 || Math.abs(value - 1) < 1e-9 ? String(Math.round(value)) : Math.abs(value - 0.2) < 1e-9 ? "1/5" : ""), alt: "Number line with 0 to 1 split into 5 equal parts and the first mark labeled 1/5." }),
  "fractions-number-line-q03": () => numberLine({ range: [0, 1], step: 1, alt: "Number line showing only 0 and 1." }),
  "area-model-q01": () => squareGrid(4, 6, "Rectangle with 4 rows and 6 columns of unit squares."),
  "area-model-q02": () => rectangleSplit(6, [5, 2], "6", ["5", "2"], ["6 × 5", "6 × 2"], "Rectangle with side 6 whose other side, 7, is split into 5 and 2."),
  "area-model-q03": () => squareGrid(3, 8, "3-by-8 rectangle of unit squares."),

  // Grade 4
  "multiplicative-comparison-q01": () => lengthBars([{ length: 7, label: "7", tone: "orange" }, { length: 35, label: "35" }], "A bar for 7 above a longer bar for 35, drawn to the same scale."),
  "multiply-multidigit-q03": () => {
    const pen = new ScenePen(280, 170);
    pen.path([[60, 32], [250, 32], [250, 150], [60, 150]], { closed: true, fill: "accent", width: 2 });
    pen.path([[196, 32], [196, 150]], { width: 2 }).path([[60, 118], [250, 118]], { width: 2 });
    for (const [x, y, label] of [[128, 20, "40"], [223, 20, "5"], [42, 75, "20"], [42, 134, "3"], [128, 75, "800"], [223, 75, "100"], [128, 134, "120"], [223, 134, "15"]] as const) pen.text(x, y, label, { size: 13 });
    return pen.done("Area model for 23 × 45, split into 20 and 3 by 40 and 5, with partial products 800, 100, 120 and 15.");
  },
  "compare-fractions-4-q01": () => fractionBars([{ parts: 3, shaded: 2, name: "2/3" }, { parts: 5, shaded: 3, name: "3/5" }], "Two equal bars showing 2/3 and 3/5."),
  "decimals-fractions-q01": () => squareGrid(10, 10, "Hundred grid with 37 of 100 squares shaded.", 37),
  "decimals-fractions-q02": () => fractionBars([{ parts: 10, shaded: 3 }], "Bar cut into 10 equal parts with 3 parts shaded."),
  "area-perimeter-formulas-q01": () => rectangle(7, 4, "7", "4", "Rectangle 7 by 4."),
  "area-perimeter-formulas-q02": () => rectangle(7, 4, "7", "4", "Rectangle 7 by 4."),
  "area-perimeter-formulas-q03": () => rectangle(6, 4, "?", "4", "Rectangle with width 4 and an unknown length."),
  "angles-fraction-circle-q01": () => geo({ points: { O: [0, 0], A: [1, 0] }, circles: [{ center: "O", r: 1, fill: "accent" }], segments: [{ ids: "OA" }], dots: "O", alt: "A circle with one radius drawn; a full turn sweeps the radius all the way around." }),
  "angles-fraction-circle-q02": () => sector({ angle: 90, shaded: true, alt: "Circle with a quarter turn shaded." }),
  "angles-fraction-circle-q03": () => sector({ angle: 180, shaded: true, alt: "Circle with half of a full turn shaded." }),
  "protractor-q01": () => singleAngle(90, "90°", "Angle labeled 90°."),
  "protractor-q02": () => singleAngle(45, "45°", "Angle labeled 45°."),
  "protractor-q03": () => singleAngle(120, "120°", "Angle labeled 120°."),
  "add-angles-q01": () => splitAngle(90, 35, ["35°", "?"], "A right angle split into 35° and an unknown angle."),
  "add-angles-q02": () => splitAngle(180, 110, ["110°", "?"], "A straight angle split into 110° and an unknown angle."),
  "add-angles-q03": () => splitAngle(90, 40, ["40°", "50°"], "Two adjacent angles of 40° and 50°."),
  "lines-angles-q01": () => geo({ points: { A: [0, 0], B: [8, 2] }, segments: [{ ids: "AB", arrow: "end" }], dots: "A", height: 120, alt: "A ray." }),
  "lines-angles-q02": () => crossingLines("Two perpendicular lines crossing.", 90),
  "lines-angles-q03": () => parallelLines("Two parallel lines."),
  "classify-triangles-q01": () => rightTriangle({ across: 7, up: 5, labels: ["", ""], alt: "Triangle with one 90° angle marked." }),
  "classify-triangles-q02": () => angleTriangle(60, 70, ["60°", "70°", "50°"], "Triangle with angles 60°, 70° and 50°."),
  "classify-triangles-q03": () => angleTriangle(120, 32, ["120°", "32°", "28°"], "Triangle with angles 120°, 32° and 28°."),
  "symmetry-q01": () => regularPolygon(4, "A square.", 45),
  "symmetry-q02": () => geo({ points: { A: [0, 0], B: [8, 0], C: [8, 4.5], D: [0, 4.5] }, polygons: [{ ids: "ABCD", fill: "accent" }], alt: "A rectangle that is longer than it is wide." }),
  "symmetry-q03": () => regularPolygon(3, "An equilateral triangle."),
  "equivalent-fractions-q01": () => fractionBars([{ parts: 2, shaded: 1, name: "1/2" }], "Bar with 1/2 shaded."),
  "equivalent-fractions-q02": () => fractionBars([{ parts: 3, shaded: 1, name: "1/3" }, { parts: 12, shaded: 0, name: "?/12" }], "Bar with 1/3 shaded above an equal bar cut into twelfths."),

  // Grade 5
  "two-patterns-graph-q02": () => graph({ x: [0, 4], y: [0, 8], xName: "Pattern 1", yName: "Pattern 2", dots: ([[0, 0], [1, 2], [2, 4], [3, 6]] as XY[]).map((at) => ({ at })), alt: "Points pairing the two patterns: (0, 0), (1, 2), (2, 4) and (3, 6)." }),
  "two-patterns-graph-q03": () => graph({ x: [0, 4], y: [0, 7], dots: ([[0, 0], [1, 2], [2, 4], [3, 6]] as XY[]).map((at) => ({ at, label: pointName(at) })), alt: "The points (0, 0), (1, 2), (2, 4) and (3, 6) on a coordinate plane." }),
  "add-fractions-unlike-q01": () => fractionBars([{ parts: 2, shaded: 1, name: "1/2" }, { parts: 3, shaded: 1, name: "1/3" }], "Two equal bars showing 1/2 and 1/3."),
  "add-fractions-unlike-q02": () => fractionBars([{ parts: 2, shaded: 1, name: "1/2" }, { parts: 3, shaded: 1, name: "1/3" }, { parts: 6, shaded: 0, name: "?/6" }], "Bars showing 1/2 and 1/3 above an equal bar cut into sixths."),
  "divide-unit-fractions-q01": () => fractionBars([1, 2, 3, 4].map((name) => ({ parts: 2, shaded: 0, name: String(name) })), "4 whole bars, each cut into halves."),
  "divide-unit-fractions-q03": () => fractionBars([1, 2, 3].map((name) => ({ parts: 4, shaded: 0, name: String(name) })), "3 whole bars, each cut into fourths."),
  "shape-hierarchy-q01": () => regularPolygon(4, "A square.", 45),
  "shape-hierarchy-q02": () => geo({ points: { A: [0, 0], B: [8, 0], C: [8, 4], D: [0, 4] }, polygons: [{ ids: "ABCD", fill: "accent" }], alt: "A rectangle that is longer than it is wide." }),
  "shape-hierarchy-q03": () => geo({ points: { A: [0, 0], B: [5, 0], C: [8, 4], D: [3, 4] }, polygons: [{ ids: "ABCD", fill: "accent" }], segments: ["AB", "BC", "CD", "DA"].map((ids) => ({ ids, ticks: 1 })), alt: "A rhombus with its four equal sides marked." }),
  "volume-unit-cubes-q01": () => cuboid(3, 4, 2, ["3", "4", "2"]),
  "volume-unit-cubes-q02": () => cuboid(5, 3, 3, ["l", "w", "h"]),
  "volume-unit-cubes-q03": () => cuboid(4, 3, 5, ["4", "3", "5"]),
  "coordinate-plane-q01": () => graph({ x: [0, 7], y: [0, 7], equal: true, dots: [{ at: [3, 5], label: "(3, 5)" }], alt: "Coordinate plane with the point (3, 5) plotted." }),
  "coordinate-plane-q02": () => graph({ x: [0, 8], y: [0, 8], equal: true, alt: "Empty coordinate plane from 0 to 8 for plotting both points." }),
  "coordinate-plane-q03": () => graph({ x: [0, 6], y: [0, 5], equal: true, dots: [{ at: [0, 0], label: "origin" }], alt: "Coordinate plane with the origin marked." }),
  "multiply-fractions-q01": () => fractionArea(2, 3, 1, 1, "Unit square cut into halves one way and thirds the other way, with 1/2 of 1/3 shaded."),
  "multiply-fractions-q02": () => fractionArea(3, 4, 2, 3, "Unit square cut into thirds one way and fourths the other way, with 2/3 of 3/4 shaded."),

  // Grade 6
  "ratio-double-number-line-q02": () => doubleNumberLine({ name: "Flour", ticks: ["0", "2", "?"] }, { name: "Eggs", ticks: ["0", "3", "6"] }, "Double number line: 2 cups of flour line up with 3 eggs, and an unknown amount lines up with 6 eggs."),
  "ratio-double-number-line-q03": () => doubleNumberLine({ name: "Miles", ticks: ["0", "?", "", "12"] }, { name: "Hours", ticks: ["0", "1", "2", "3"] }, "Double number line: 12 miles lines up with 3 hours, and an unknown distance lines up with 1 hour."),
  "negative-numbers-q01": () => numberLine({ range: [-10, 10], alt: "Number line from −10 to 10." }),
  "negative-numbers-q02": () => numberLine({ range: [-10, 10], points: [{ value: -7, label: "−7" }], alt: "Number line from −10 to 10 with −7 marked." }),
  "absolute-value-q01": () => numberLine({ range: [-10, 10], points: [{ value: -8, label: "−8" }], alt: "Number line from −10 to 10 with −8 marked." }),
  "absolute-value-q02": () => numberLine({ range: [-8, 8], points: [{ value: -6, label: "−6" }, { value: -3, label: "−3" }], alt: "Number line with −6 and −3 marked." }),
  "absolute-value-q03": () => numberLine({ range: [-8, 8], points: [{ value: -6, label: "−6" }, { value: -3, label: "−3" }], alt: "Number line with −6 and −3 marked." }),
  "inequalities-q01": () => numberLine({ range: [-1, 8], ray: { from: 3, direction: 1, open: true }, alt: "Graph of x > 3: an open circle at 3 and an arrow to the right." }),
  "inequalities-q02": () => numberLine({ range: [-3, 6], alt: "Number line from −3 to 6 for graphing x ≥ 2." }),
  "inequalities-q03": () => numberLine({ range: [-3, 7], ray: { from: 4, direction: -1, open: true }, alt: "Graph of x < 4: an open circle at 4 and an arrow to the left." }),
  "area-triangles-q01": () => heightTriangle(6, 4, "6", "4", "Triangle with base 6 and height 4."),
  "area-triangles-q02": () => heightTriangle(8, 5, "base", "height", "Triangle with its base and perpendicular height labeled."),
  "area-triangles-q03": () => heightTriangle(10, 3, "10", "3", "Triangle with base 10 and height 3."),
  "volume-fractional-q01": () => cuboid(2, 3, 4, ["2", "3", "4"]),
  "volume-fractional-q02": () => cuboid(1.5, 2, 2, ["1½", "2", "2"]),
  "volume-fractional-q03": () => cuboid(5, 3, 3, ["l", "w", "h"]),
  "polygons-coordinate-q01": () => plane([{ at: [2, 3], label: "(2, 3)" }, { at: [8, 3], label: "(8, 3)" }], "Side from (2, 3) to (8, 3) on a coordinate plane.", { curves: [{ points: [[2, 3], [8, 3]] }] }),
  "polygons-coordinate-q02": () => gridRectangle(),
  "polygons-coordinate-q03": () => gridRectangle(),
  "surface-area-nets-q01": () => cuboid(3, 3, 3, ["3", "3", "3"]),
  "surface-area-nets-q02": () => cuboid(5, 3, 3, ["l", "w", "h"]),
  "surface-area-nets-q03": () => cuboid(2, 3, 4, ["2", "3", "4"]),
  "mean-median-q01": () => dotPlot([3, 5, 5, 6, 6], "Dot plot of 3, 5, 5, 6, 6."),
  "mean-median-q02": () => dotPlot([3, 5, 5, 6, 8], "Dot plot of 3, 5, 5, 6, 8."),
  "data-displays-q01": () => boxPlots([{ five: [4, 8, 11, 16, 20] }], [0, 24], "Box plot with a line inside the box."),
  "data-displays-q02": () => histogram([2, 5, 7, 4, 1], 0, 10, ["Minutes", "Number of students"], "Histogram of times in minutes with touching bars."),
  "four-quadrant-plane-q01": () => quadrants([{ at: [-3, 4], label: "(−3, 4)" }], "Four-quadrant coordinate plane with the point (−3, 4) plotted."),
  "four-quadrant-plane-q02": () => quadrants([{ at: [5, 2], label: "(5, 2)" }], "Four-quadrant coordinate plane with the point (5, 2) plotted."),
  "four-quadrant-plane-q03": () => quadrants([], "Four-quadrant coordinate plane."),

  // Grade 7
  "integer-arrows-q01": () => numberLine({ range: [-10, 10], points: [{ value: -8, label: "start" }], alt: "Number line from −10 to 10 with the start marked at −8." }),
  "integer-arrows-q02": () => numberLine({ range: [-10, 10], points: [{ value: 6, label: "start" }], alt: "Number line from −10 to 10 with the start marked at 6." }),
  "integer-arrows-q03": () => numberLine({ range: [-10, 10], alt: "Number line from −10 to 10." }),
  "proportional-relationships-q01": () => graph({ x: [0, 4], y: [0, 12], curves: [{ f: (x) => 3 * x, label: "y = 3x", labelAt: 1.6 }], alt: "Graph of y = 3x." }),
  "proportional-relationships-q02": () => graph({ x: [0, 6], y: [0, 9], curves: [{ f: (x) => 1.5 * x }], alt: "Graph of a proportional relationship." }),
  "scale-drawings-q01": () => lengthBars([{ length: 4, units: true, label: "4 units" }], "Scale drawing of a wall 4 units long."),
  "scale-drawings-q02": () => {
    const pen = new ScenePen(280, 170);
    pen.path([[40, 100], [80, 100], [80, 140], [40, 140]], { closed: true, fill: "blue", stroke: "blue", width: 2 });
    pen.path([[120, 20], [240, 20], [240, 140], [120, 140]], { closed: true, fill: "orange", stroke: "orange", width: 2 });
    pen.text(60, 154, "1").text(180, 154, "3");
    return pen.done("A square with side 1 next to a square with side 3.");
  },
  "scale-drawings-q03": () => lengthBars([{ length: 6, units: true, label: "6 cm" }], "Road on a map, 6 cm long."),
  "construct-triangles-q01": () => lengthBars([2, 3, 8].map((length) => ({ length, units: true, label: String(length) })), "Three lengths drawn to scale: 2, 3 and 8."),
  "construct-triangles-q02": () => lengthBars([5, 6, 7].map((length) => ({ length, units: true, label: String(length) })), "Three lengths drawn to scale: 5, 6 and 7."),
  "cross-sections-q01": () => slicedCube("level", "Cube, drawn at a slant, cut by a horizontal plane halfway up."),
  "cross-sections-q03": () => slicedCube("corner", "Cube with a plane slicing off one corner."),
  "angle-relationships-q01": () => splitAngle(90, 50, ["50°", "?"], "Two complementary angles: 50° and an unknown angle."),
  "angle-relationships-q02": () => splitAngle(180, 110, ["110°", "?"], "Two supplementary angles: 110° and an unknown angle."),
  "angle-relationships-q03": () => crossingLines("Two crossing lines with a pair of vertical angles marked 1 and 2.", 50, true),
  "area-volume-surface-q01": () => triangularPrism("B = 6", "5", "Triangular prism with base area 6 and length 5."),
  "area-volume-surface-q02": () => triangularPrism("B = 12", "4", "Prism with base area 12 and length 4."),
  "area-volume-surface-q03": () => triangularPrism("", "length", trianglePrismAlt),
  "compare-populations-q01": () => boxPlots([{ five: [2, 4, 6, 8, 11], name: "A" }, { five: [10, 13, 15, 17, 19], name: "B" }], [0, 20], "Box plots of groups A and B on the same scale; the plots barely overlap."),
  "compare-populations-q03": () => boxPlots([{ five: [2, 4, 5, 6, 8], name: "A" }, { five: [12, 14, 15, 16, 18], name: "B" }], [0, 20], "Box plots of groups A and B on the same scale, with centers far apart compared with their spreads."),
  "probability-models-q02": () => counters([{ count: 3, tone: "red", name: "Red" }, { count: 2, tone: "blue", name: "Blue" }, { count: 1, tone: "green", name: "Green" }], "The bag's contents: 3 red, 2 blue and 1 green."),
  "compound-events-q01": () => diceSumTable("Table of every pair of results for two dice, with the sum in each cell."),
  "compound-events-q02": () => diceSumTable("Table of every pair of results for two dice, with the sum in each cell."),
  "compound-events-q03": () => diceSumTable("Table of every pair of results for two dice, with the sum in each cell."),
  "circle-pi-q01": () => geo({ points: { O: [0, 0], A: [-1, 0], B: [1, 0] }, circles: [{ center: "O", r: 1 }], segments: [{ ids: "AB", label: "diameter" }], dots: "O", alt: "Circle with its diameter drawn." }),
  "circle-pi-q02": () => geo({ points: { O: [0, 0], A: [1, 0] }, circles: [{ center: "O", r: 1 }], segments: [{ ids: "OA", label: "5" }], dots: "O", alt: "Circle with radius 5." }),
  "circle-pi-q03": () => geo({ points: { O: [0, 0], A: [1, 0] }, circles: [{ center: "O", r: 1, fill: "accent" }], segments: [{ ids: "OA", label: "r" }], dots: "O", alt: "Shaded circle with radius r." }),

  // Grade 8
  "slope-explorer-q01": () => graph({ x: [0, 6], y: [0, 8], equal: true, curves: [{ f: (x) => 2 * x - 1 }, { points: [[1, 1], [4, 1], [4, 7]], dashed: true, tone: "orange" }], dots: [{ at: [1, 1] }, { at: [4, 7] }], alt: "A line with a dashed right triangle showing a run of 3 and a rise of 6." }),
  "slope-explorer-q02": () => graph({ x: [-2, 3], y: [-4, 10], curves: [{ f: (x) => 4 * x + 1, label: "y = 4x + 1", labelAt: 1.2 }], alt: "Graph of y = 4x + 1." }),
  "slope-explorer-q03": () => graph({ x: [-5, 5], y: [-4, 4], equal: true, curves: [{ points: [[2, -4], [2, 4]] }], alt: "A vertical line." }),
  "approximate-irrationals-q01": () => numberLine({ range: [0, 5], step: 1, alt: "Number line from 0 to 5." }),
  "approximate-irrationals-q02": () => numberLine({ range: [0, 12], step: 1, alt: "Number line from 0 to 12." }),
  "slope-unit-rate-q01": () => graph({ x: [0, 6], y: [0, 12], curves: [{ f: (x) => 3 * x, label: "A", labelAt: 3 }, { f: (x) => x, tone: "orange", label: "B", labelAt: 5 }], alt: "Two lines from the origin; line A is steeper than line B." }),
  "slope-unit-rate-q02": () => graph({ x: [0, 6], y: [0, 12], curves: [{ f: (x) => 2 * x }], alt: "Graph of a proportional relationship through the origin." }),
  "slope-unit-rate-q03": () => graph({ x: [0, 5], y: [0, 16], curves: [{ f: (x) => 4 * x }], dots: [{ at: [3, 12], label: "(3, 12)" }], alt: "Line through the origin and the point (3, 12)." }),
  "systems-of-equations-q01": () => graph({ x: [-1, 7], y: [-1, 6], equal: true, curves: [{ f: (x) => 0.5 * x + 1 }, { f: (x) => -x + 7, tone: "orange" }], alt: "Graph of two lines that form a system." }),
  "systems-of-equations-q02": () => graph({ x: [-5, 5], y: [-4, 4], equal: true, curves: [{ f: (x) => 0.5 * x + 2 }, { f: (x) => 0.5 * x - 2, tone: "orange" }], alt: "Graph of two parallel lines." }),
  "systems-of-equations-q03": () => graph({ x: [-1, 6], y: [-1, 6], equal: true, curves: [{ f: (x) => x + 1, label: "y = x + 1", labelAt: 4.4 }, { f: (x) => -x + 5, tone: "orange", label: "y = −x + 5", labelAt: 4.6 }], alt: "Graphs of y = x + 1 and y = −x + 5." }),
  "construct-linear-function-q02": () => graph({ x: [0, 6], y: [0, 25], xName: "Days", yName: "Height (cm)", curves: [{ f: (x) => 3 * x + 5 }], alt: "Line graph of the plant's height, starting at 5 cm and rising 3 cm each day." }),
  "graph-stories-q01": () => graph({ x: [0, 9], y: [0, 6], sketch: true, xName: "Time", yName: "Quantity", curves: [{ points: [[0, 0.5], [3, 4]], tone: "accent" }, { points: [[3, 4], [6, 4]], tone: "orange" }, { points: [[6, 4], [8.6, 5.7]], tone: "accent" }], alt: "Graph that rises, then has a flat part, then rises again." }),
  "graph-stories-q02": () => graph({ x: [0, 9], y: [0, 6], sketch: true, xName: "Time", yName: "Quantity", curves: [{ f: (x) => 0.3 + 0.075 * x * x, to: 8.5 }], alt: "A curved graph." }),
  "graph-stories-q03": () => graph({ x: [0, 9], y: [0, 6], sketch: true, xName: "Time", yName: "Quantity", curves: [{ points: [[0, 5.4], [8.5, 0.8]] }], alt: "A straight line sloping down from left to right." }),
  "transformations-q01": () => quadrants([{ at: [3, 5], label: "(3, 5)" }], "Coordinate plane with the point (3, 5) before the reflection."),
  "transformations-q03": () => quadrants([{ at: [2, 0], label: "(2, 0)" }], "Coordinate plane with the point (2, 0) before the rotation."),
  "congruence-q01": () => trianglePair({ scale: 1, turn: true, ticks: true, alt: "Two triangles with matching side marks, one turned relative to the other." }),
  "congruence-q02": () => trianglePair({ scale: 1, turn: true, alt: "Two congruent triangles, one turned relative to the other." }),
  "similarity-q01": () => trianglePair({ scale: 1.7, alt: "A triangle and its dilated image." }),
  "similarity-q02": () => trianglePair({ scale: 3, sides: [4, 3], first: ["4"], second: ["?"], alt: "A triangle with a side of 4 and its image under a dilation; the matching side is unknown." }),
  "similarity-q03": () => trianglePair({ scale: 1.7, alt: "Two similar triangles of different sizes." }),
  "triangle-angles-q01": () => angleTriangle(55, 60, ["55°", "60°", "?"], "Triangle with angles 55°, 60° and an unknown angle."),
  "triangle-angles-q02": () => angleTriangle(50, 65, ["a", "b", "c"], "Triangle with its angles labeled a, b and c."),
  "triangle-angles-q03": () => trianglePair({ scale: 1.6, arcs: true, alt: "Two triangles of different sizes with two pairs of equal angles marked." }),
  "pythagorean-theorem-q01": () => rightTriangle({ across: 4, up: 3, labels: ["4", "3", "?"], alt: "Right triangle with legs 3 and 4 and an unknown hypotenuse." }),
  "pythagorean-theorem-q02": () => rightTriangle({ across: 8, up: 6, labels: ["8", "6", "?"], alt: "Right triangle with legs 6 and 8 and an unknown hypotenuse." }),
  "pythagorean-theorem-q03": () => rightTriangle({ across: 8, up: 5, labels: ["b", "a", "c"], alt: "Right triangle with legs a and b and hypotenuse c." }),
  "distance-formula-q01": () => segmentPlane(["", "0", "0", "3", "4"]),
  "distance-formula-q02": () => segmentPlane(["", "1", "1", "4", "5"]),
  "distance-formula-q03": () => graph({ x: [0, 7], y: [0, 6], equal: true, curves: [{ points: [[1, 1], [5, 4]] }, { points: [[1, 1], [5, 1], [5, 4]], dashed: true, tone: "orange" }], dots: [{ at: [1, 1] }, { at: [5, 4] }], alt: "Segment between two points with dashed horizontal and vertical legs." }),
  "volume-3d-q01": () => round3d("cylinder"),
  "volume-3d-q02": () => round3d("cone"),
  "volume-3d-q03": () => round3d("sphere"),
  "scatter-plots-q01": () => graph({ x: [0, 9], y: [0, 12], dots: scatterAround(1.2, 0.8, 0.8).map((at) => ({ at })), alt: "Scatter plot in which points further right are generally higher." }),
  "scatter-plots-q02": () => graph({ x: [0, 9], y: [0, 9], dots: ([[1, 5], [2, 2], [2.5, 7.5], [4, 4.5], [5, 8], [5.5, 1.5], [7, 6], [8, 3], [8.4, 7]] as XY[]).map((at) => ({ at })), alt: "Scatter plot with points spread out in no particular direction." }),
  "scatter-plots-q03": () => graph({ x: [0, 9], y: [0, 9], dots: [...outlierCloud.map((at) => ({ at })), { at: [7, 1] as XY, tone: "red" as const }], alt: "Scatter plot of points close to a rising line, and one red point far below the others." }),
  "line-of-best-fit-q01": () => graph({ x: [0, 9], y: [0, 24], curves: [{ f: (x) => 2 * x + 4 }], dots: scatterAround(2, 4, 1.6).map((at) => ({ at })), alt: "Scatter plot with its line of best fit." }),
  "line-of-best-fit-q02": () => bestFitGraph(6, 50, 5, "y = 6x + 50"),
  "line-of-best-fit-q03": () => graph({ x: [0, 9], y: [0, 24], dots: scatterAround(2, 4, 1.6).map((at) => ({ at })), alt: "Scatter plot of points with a rising trend and no line drawn." }),

  // High school: algebra and functions
  "rewrite-expressions-q02": () => parabola(1, -3, -4, "y = x² + 6x + 5", 4, [-5, 6]),
  "solve-quadratics-q01": () => graph({ x: [-1, 6], y: [-2, 8], curves: [{ f: (x) => x * x - 5 * x + 6 }], alt: "Graph of y = x² − 5x + 6." }),
  "solve-quadratics-q02": () => graph({ x: [-4, 4], y: [-1, 8], curves: [{ f: (x) => x * x + 2 }], alt: "Parabola that opens up and stays above the x-axis." }),
  "create-equations-q02": () => costGraph(5, 3, 7, ["Miles", "Cost ($)"], "Line graph of cost = 5 + 3 × miles."),
  "linear-quadratic-systems-q01": () => lineAndParabola(),
  "linear-quadratic-systems-q03": () => lineAndParabola(),
  "graphs-and-solutions-q01": () => graph({ x: [-3, 5], y: [-3, 5], equal: true, curves: [{ f: (x) => 0.5 * x + 1 }], dots: [{ at: [2, 2] }], alt: "Graph of an equation with one point on it marked." }),
  "graphs-and-solutions-q02": () => twoCurves("Graphs of two functions f and g."),
  "graphs-and-solutions-q03": () => twoCurves("Graphs of two functions f and g that cross twice."),
  "graph-inequalities-q01": () => graph({ x: [-5, 5], y: [-4, 4], equal: true, regions: [{ points: clipBelow((x) => 0.5 * x + 1) }], curves: [{ f: (x) => 0.5 * x + 1 }], alt: "Boundary line with everything on one side of it shaded." }),
  "graph-inequalities-q03": () => graph({ x: [-5, 5], y: [-4, 4], equal: true, regions: [{ points: clipBelow((x) => 0.5 * x + 1), tone: "blue" }, { points: clipBelow((x) => -x + 2), tone: "orange" }], curves: [{ f: (x) => 0.5 * x + 1, tone: "blue" }, { f: (x) => -x + 2, tone: "orange" }], alt: "Two linear inequalities graphed together, each with its own shading." }),
  "interpret-function-graphs-q01": () => graph({ x: [-4, 4], y: [-4, 4], sketch: true, curves: [{ f: (x) => (x ** 3 - 9 * x) / 5, from: -3.7, to: 3.7 }], alt: "Graph of a function that rises, falls, then rises again." }),
  "interpret-function-graphs-q02": () => graph({ x: [0, 7], y: [0, 8], sketch: true, curves: [{ f: (x) => 1 + 0.14 * x * x }, { f: (x) => 1.14 + 0.98 * (x - 1), from: 1, to: 6, tone: "orange" }], dots: [{ at: [1, 1.14], label: "(a, f(a))" }, { at: [6, 6.04], label: "(b, f(b))" }], alt: "Curve with the points (a, f(a)) and (b, f(b)) joined by a straight segment." }),
  "inverse-functions-q02": () => graph({ x: [-6, 6], y: [-6, 6], equal: true, curves: [{ f: (x) => 2 * x + 3, label: "f", labelAt: 0.6 }, { f: (x) => (x - 3) / 2, tone: "orange", label: "f⁻¹", labelAt: 5 }, { f: (x) => x, dashed: true, tone: "muted" }], alt: "Graphs of f and f⁻¹ with a dashed line midway between them." }),
  "quadratic-vertex-form-q01": () => parabola(1, 3, 2, "y = (x − 3)² + 2", 4, [0, 11]),
  "quadratic-vertex-form-q03": () => parabola(1, -4, -1, "y = (x + 4)² − 1", 4, [-2, 9]),
  "exponential-vs-linear-q01": () => graph({ x: [0, 4], y: [0, 16], curves: [{ f: (x) => 2 ** x }], dots: ([[0, 1], [1, 2], [2, 4], [3, 8], [4, 16]] as XY[]).map((at) => ({ at })), alt: "Graph of y = 2^x with the points at x = 0, 1, 2, 3 and 4." }),
  "exponential-vs-linear-q03": () => graph({ x: [0, 5], y: [0, 32], curves: [{ f: (x) => 2 ** x, label: "exponential", labelAt: 4.2 }, { f: (x) => 3 * x + 2, tone: "orange", label: "linear", labelAt: 2.6 }], alt: "Graphs of an exponential function and a linear function on the same axes." }),

  // High school: complex numbers, vectors, matrices
  "complex-conjugates-q02": () => graph({ x: [-1, 5], y: [-1, 5], equal: true, xName: "Re", yName: "Im", curves: [{ points: [[0, 0], [3, 4]] }], dots: [{ at: [3, 4], label: "3 + 4i" }], alt: "Complex plane with 3 + 4i joined to the origin." }),
  "complex-plane-q01": () => graph({ x: [-4, 4], y: [-4, 4], equal: true, xName: "Re", yName: "Im", alt: "Empty complex plane with a real axis and an imaginary axis." }),
  "complex-plane-q02": () => graph({ x: [-1, 7], y: [-1, 6], equal: true, xName: "Re", yName: "Im", curves: [{ points: [[0, 0], [4, 1]], arrow: "end" }, { points: [[0, 0], [2, 4]], arrow: "end", tone: "orange" }], dots: [{ at: [4, 1], label: "z" }, { at: [2, 4], label: "w" }], alt: "Complex plane with arrows for z and w from the origin." }),
  "complex-plane-q03": () => graph({ x: [-1, 7], y: [-1, 6], equal: true, xName: "Re", yName: "Im", curves: [{ points: [[1, 1], [6, 4]] }], dots: [{ at: [1, 1], label: "z" }, { at: [6, 4], label: "w" }, { at: [3.5, 2.5], tone: "red" }], alt: "Complex plane with the segment from z to w and its midpoint marked." }),
  "vectors-q01": () => graph({ x: [0, 6], y: [0, 7], equal: true, curves: [{ points: [[1, 2], [4, 6]], arrow: "end" }], dots: [{ at: [1, 2], label: "(1, 2)" }, { at: [4, 6], label: "(4, 6)" }], alt: "Arrow from (1, 2) to (4, 6)." }),
  "vectors-q02": () => graph({ x: [-1, 5], y: [-1, 5], equal: true, curves: [{ points: [[0, 0], [3, 4]], arrow: "end", label: "⟨3, 4⟩" }], alt: "Arrow from the origin showing the vector ⟨3, 4⟩." }),
  "vector-operations-q01": () => graph({ x: [-1, 6], y: [-1, 6], equal: true, curves: [{ points: [[0, 0], [2, 1]], arrow: "end", label: "⟨2, 1⟩" }, { points: [[0, 0], [3, 4]], arrow: "end", tone: "orange", label: "⟨3, 4⟩" }], alt: "Arrows from the origin for ⟨2, 1⟩ and ⟨3, 4⟩." }),
  "vector-operations-q02": () => graph({ x: [-1, 7], y: [-4, 2], equal: true, curves: [{ points: [[0, 0], [2, -1]], arrow: "end", label: "⟨2, −1⟩" }], alt: "Arrow from the origin for ⟨2, −1⟩." }),
  "vector-operations-q03": () => graph({ x: [-4, 4], y: [-3, 3], equal: true, curves: [{ points: [[0, 0], [3, 2]], arrow: "end", label: "v" }], alt: "Arrow from the origin for a vector v." }),
  "matrix-transformations-q02": () => graph({ x: [-1, 4], y: [-1, 3], equal: true, regions: [{ points: [[0, 0], [2, 0], [2, 2], [0, 2]], tone: "orange", stroke: "orange" }, { points: [[0, 0], [1, 0], [1, 1], [0, 1]], tone: "blue", stroke: "blue" }], alt: "The unit square and its image under the matrix." }),

  // High school: trigonometry
  "special-angle-values-q01": () => rightTriangle({ across: Math.sqrt(3), up: 1, labels: ["√3", "1", "2"], angle: "30°", topAngle: "60°", alt: "30°-60°-90° triangle with sides 1, √3 and 2." }),
  "special-angle-values-q02": () => rightTriangle({ across: 1, up: 1, labels: ["1", "1", "√2"], angle: "45°", topAngle: "45°", alt: "45°-45°-90° triangle with legs 1 and 1 and hypotenuse √2." }),
  "special-angle-values-q03": () => rightTriangle({ across: 1, up: 1, labels: ["1", "1", "√2"], angle: "45°", topAngle: "45°", alt: "45°-45°-90° triangle with legs 1 and 1 and hypotenuse √2." }),
  "trig-symmetry-q01": () => unitCircle([{ angle: 40, label: "θ" }, { angle: -40, label: "−θ", tone: "orange" }], "Unit circle with the angles θ and −θ drawn from the positive x-axis."),
  "trig-symmetry-q02": () => graph({ x: [0, 4], xStep: 1, y: [-2, 2], xName: "θ ÷ π", curves: [{ f: (x) => Math.sin(Math.PI * x) }], alt: "Graph of sin θ from 0 to 4π, with the horizontal axis marked in multiples of π." }),
  "trig-symmetry-q03": () => unitCircle([{ angle: 40, label: "θ" }, { angle: 140, label: "180° − θ", tone: "orange", labelAngle: 102 }], "Unit circle with the angle θ and the angle 180° − θ drawn from the positive x-axis."),
  "periodic-models-q02": () => sineGraph(2, 1, 3, "Graph of y = 2 sin(x) + 3 from 0° to 360°."),
  "periodic-models-q03": () => sineGraph(2, 1, 3, "Graph of y = 2 sin(x) + 3 from 0° to 360°."),
  "inverse-trig-q01": () => sineGraph(1, 1, 0, "Graph of y = sin(x) with a dashed horizontal line crossing it at more than one point.", [{ f: () => 0.5, dashed: true, tone: "orange" }]),
  "trig-identities-q01": () => unitCircle([{ angle: 50, label: "θ" }], "Unit circle with a radius at angle θ and a dashed vertical segment from its end to the x-axis.", true),
  "unit-circle-q01": () => unitCircle([{ angle: 50, label: "θ" }], "Unit circle with a radius at angle θ and a dashed vertical segment from its end to the x-axis.", true),
  "unit-circle-q02": () => unitCircle([], "Unit circle with the point at 0° marked on the positive x-axis."),
  "unit-circle-q03": () => unitCircle([{ angle: 50, label: "θ" }], "Unit circle with a radius at angle θ and a dashed vertical segment from its end to the x-axis.", true),
  "trig-ratios-q01": () => rightTriangle({ across: 8, up: 5, labels: ["adjacent", "opposite", "hypotenuse"], angle: "θ", alt: "Right triangle with angle θ and its opposite, adjacent and hypotenuse sides labeled." }),
  "trig-ratios-q02": () => rightTriangle({ across: 5 / Math.tan((40 * Math.PI) / 180), up: 5, labels: ["", ""], angle: "40°", topAngle: "50°", alt: "Right triangle with acute angles 40° and 50°." }),
  "solve-right-triangles-q01": () => rightTriangle({ across: 8, up: 5, labels: ["adjacent", "?"], angle: "θ", alt: "Right triangle with angle θ, a known adjacent side and an unknown opposite side." }),
  "solve-right-triangles-q02": () => rightTriangle({ across: 4, up: 3, labels: ["4", "3", "?"], alt: "Right triangle with legs 3 and 4 and an unknown hypotenuse." }),
  "solve-right-triangles-q03": () => singleAngle(35, "angle of elevation", "A line of sight rising from an observer, with the angle of elevation marked."),
  "triangle-area-sine-q01": () => labelledTriangle("Triangle ABC with sides a, b and c, and angle C marked between sides a and b."),
  "triangle-area-sine-q02": () => rightTriangle({ across: 5, up: 4, labels: ["b = 5", "a = 4"], alt: "Triangle with sides 4 and 5 meeting at a right angle." }),
  "triangle-area-sine-q03": () => labelledTriangle("Triangle ABC with sides a, b and c, and angle C marked."),
  "laws-sines-cosines-q01": () => labelledTriangle("Triangle ABC with side a opposite A, side b opposite B and side c opposite C."),
  "laws-sines-cosines-q02": () => rightTriangle({ across: 8, up: 5, labels: ["b", "a", "c"], names: true, alt: "Triangle ABC with a right angle at C and sides a, b and c." }),
  "laws-sines-cosines-q03": () => labelledTriangle("Triangle ABC with side a opposite A, side b opposite B and side c opposite C.", ""),

  // High school: geometry
  "precise-definitions-q01": () => geo({ points: { O: [0, 0], A: [1, 0] }, circles: [{ center: "O", r: 1 }], segments: [{ ids: "OA" }], dots: "OA", alt: "A circle with its center and one radius drawn." }),
  "precise-definitions-q02": () => singleAngle(50, undefined, "An angle."),
  "precise-definitions-q03": () => crossingLines("Two perpendicular lines crossing.", 90),
  "transformations-as-functions-q01": () => graph({ x: [-6, 6], y: [-5, 5], equal: true, sketch: true, dots: [{ at: [4, 2.5], label: "(x, y)" }], alt: "Axes with a point labeled (x, y) before the reflection." }),
  "transformations-as-functions-q03": () => graph({ x: [-6, 6], y: [-5, 5], equal: true, sketch: true, curves: [{ points: [[0, 0], [4, 1.8]] }, { points: [[0, 0], [-1.8, 4]], tone: "orange" }], dots: [{ at: [4, 1.8], label: "(x, y)" }, { at: [-1.8, 4], label: "(−y, x)" }], alt: "Axes with the points (x, y) and (−y, x), each joined to the origin." }),
  "figure-symmetry-q01": () => regularPolygon(6, "A regular hexagon."),
  "figure-symmetry-q02": () => regularPolygon(4, "A square.", 45),
  "congruence-criteria-q02": () => trianglePair({ scale: 1, turn: true, alt: "Two congruent triangles, one turned relative to the other." }),
  "congruence-criteria-q03": () => trianglePair({ scale: 1, turn: true, ticks: true, alt: "Two congruent triangles with corresponding sides marked." }),
  "prove-angle-theorems-q01": () => crossingLines("Two crossing lines with a pair of vertical angles marked 1 and 2.", 50, true),
  "prove-angle-theorems-q02": () => transversal([{ ids: "BPQ", label: "70°" }, { ids: "DQP", label: "?", arcs: 2 }], "Two parallel lines cut by a transversal. One interior angle is 70°; its co-interior partner on the same side is unknown."),
  "prove-angle-theorems-q03": () => transversal([{ ids: "BPQ", label: "1" }, { ids: "CQP", label: "2", arcs: 2 }], "Two parallel lines cut by a transversal with alternate interior angles marked 1 and 2."),
  "prove-triangle-theorems-q01": () => angleTriangle(50, 65, ["a", "b", "c"], "Triangle with its interior angles labeled a, b and c."),
  "prove-triangle-theorems-q02": () => geo({ points: { A: [0, 0], B: [6, 0], C: [3, 6] }, polygons: [{ ids: "ABC", fill: "accent" }], segments: [{ ids: "AC", ticks: 1 }, { ids: "BC", ticks: 1 }], angles: [{ ids: "BAC", label: "1" }, { ids: "ABC", label: "2" }], alt: "Isosceles triangle with its two equal sides marked and its base angles labeled 1 and 2." }),
  "prove-triangle-theorems-q03": () => geo({ points: { A: [0, 0], B: [10, 0], C: [3, 7], M: [1.5, 3.5], N: [6.5, 3.5] }, polygons: [{ ids: "ABC", fill: "accent" }], segments: [{ ids: "MN", tone: "orange" }, { ids: "AM", ticks: 1 }, { ids: "MC", ticks: 1 }, { ids: "BN", ticks: 2 }, { ids: "NC", ticks: 2 }], alt: "Triangle with a segment joining the midpoints of two sides." }),
  "prove-parallelogram-theorems-q01": () => parallelogram("Parallelogram ABCD."),
  "prove-parallelogram-theorems-q02": () => parallelogram("Parallelogram ABCD with both diagonals drawn.", true),
  "prove-parallelogram-theorems-q03": () => parallelogram("Parallelogram ABCD."),
  "constructions-q01": () => geo({ points: { A: [0, 0], B: [6, 0], P: [3, Math.sqrt(16 - 9)], Q: [3, -Math.sqrt(16 - 9)] }, circles: [{ center: "A", r: 4, tone: "blue", dashed: true }, { center: "B", r: 4, tone: "orange", dashed: true }], segments: [{ ids: "AB" }], dots: "ABPQ", names: { A: true, B: true }, alt: "Segment AB with equal-radius circles centered at A and B, crossing at two points." }),
  "constructions-q02": () => geo({ points: { O: [0, 0], ...Object.fromEntries([..."ABCDEF"].map((id, index): [string, XY] => [id, [Math.cos((index * Math.PI) / 3), Math.sin((index * Math.PI) / 3)]])) }, circles: [{ center: "O", r: 1 }], segments: [{ ids: "OA", label: "r" }, { ids: "AB", label: "r", tone: "orange" }], dots: "OABCDEF", alt: "Circle with marks around it, each one radius away from the next." }),
  "dilations-q01": () => trianglePair({ scale: 3, sides: [4, 3], first: ["4"], second: ["?"], alt: "A triangle with a side of 4 and its image under a dilation; the matching side is unknown." }),
  "dilations-q02": () => trianglePair({ scale: 1.7, alt: "A triangle and its dilated image." }),
  "similarity-transformations-q01": () => trianglePair({ scale: 1.6, arcs: true, alt: "Two triangles of different sizes with two pairs of equal angles marked." }),
  "similarity-transformations-q02": () => trianglePair({ scale: 1.7, alt: "Two similar triangles of different sizes." }),
  "similarity-transformations-q03": () => trianglePair({ scale: 1.6, turn: true, alt: "A triangle and a larger, turned copy of it." }),
  "similarity-proofs-q01": () => cutTriangle("Triangle ABC with segment DE parallel to side AB, meeting the other two sides at D and E."),
  "similarity-proofs-q02": () => cutTriangle("Triangle ABC with segment DE parallel to side AB, cutting off a small triangle at C."),
  "similarity-proofs-q03": () => geo({ points: { A: [0, 0], B: [10, 0], C: [3.6, 4.8], D: [3.6, 0] }, polygons: [{ ids: "ABC", fill: "accent" }], segments: [{ ids: "CD", dashed: true, tone: "orange" }], angles: [{ ids: "ACB", right: true }, { ids: "BDC", right: true }], names: { A: true, B: true, C: true, D: true }, alt: "Right triangle ABC with the altitude CD drawn from the right angle to the hypotenuse." }),
  "circle-angles-q01": () => inscribed(80, "80°", "?", "Circle with an 80° central angle and an inscribed angle standing on the same arc."),
  "circle-angles-q02": () => geo({ points: { O: [0, 0], A: [-1, 0], B: [1, 0], C: [Math.cos(1.15), Math.sin(1.15)] }, circles: [{ center: "O", r: 1 }], segments: [{ ids: "AB" }, { ids: "AC" }, { ids: "BC" }], angles: [{ ids: "ACB", label: "?" }], dots: "O", names: { A: true, B: true }, alt: "Angle inscribed in a semicircle, with its sides ending at the diameter's endpoints A and B." }),
  "circle-angles-q03": () => geo({ points: { O: [0, 0], P: [3.4, 0] }, circles: [{ center: "O", r: 1, tone: "blue", fill: "blue" }, { center: "P", r: 1.9, tone: "orange", fill: "orange" }], dots: "OP", alt: "Two circles of different sizes." }),
  "circle-constructions-q01": () => triangleCentre("in", "Triangle with its inscribed circle and incenter I."),
  "circle-constructions-q02": () => triangleCentre("circum", "Triangle with the circle through its vertices and circumcenter O."),
  "circle-constructions-q03": () => geo({ points: { O: [0, 0], T: [0, -1], A: [-1.7, -1], B: [1.7, -1] }, circles: [{ center: "O", r: 1 }], segments: [{ ids: "OT", label: "radius" }, { ids: "AB", arrow: "both", tone: "orange" }], dots: "OT", alt: "Circle with a tangent line and the radius to the point of contact." }),
  "arc-length-sector-q01": () => sector({ angle: 90, angleLabel: "90°", shaded: true, alt: "Circle with a 90° sector shaded." }),
  "arc-length-sector-q02": () => sector({ angle: 70, angleLabel: "θ", radius: "r", arcLabel: "s", alt: "Circle with radius r, central angle θ and arc length s." }),
  "arc-length-sector-q03": () => sector({ angle: 70, angleLabel: "θ", radius: "r", shaded: true, alt: "Circle with radius r and a shaded sector of angle θ." }),
  "equation-of-circle-q01": () => graph({ x: [-1, 8], y: [-1, 6], equal: true, sketch: true, curves: [{ points: circlePoints(4, 3, 2.2), tone: "accent" }, { points: [[4, 3], [6.2, 3]], tone: "orange" }], dots: [{ at: [4, 3], label: "(h, k)" }, { at: [6.2, 3], tone: "orange" }], labels: [{ at: [5.2, 2.55], text: "r", tone: "orange" }], alt: "Circle on coordinate axes with center (h, k) and radius r." }),
  "equation-of-circle-q02": () => graph({ x: [-6, 6], y: [-6, 6], equal: true, curves: [{ points: circlePoints(0, 0, 5) }], alt: "Graph of the circle x² + y² = 25, centered at the origin." }),
  "conic-sections-q01": () => conic("parabola", "Parabola with its focus and a straight line below it. Dashed segments join a point on the curve to the focus and to the line."),
  "conic-sections-q02": () => conic("ellipse", "Ellipse with foci F₁ and F₂. Dashed segments join a point on the curve to each focus."),
  "conic-sections-q03": () => conic("hyperbola", "Hyperbola with foci F₁ and F₂. Dashed segments join a point on the curve to each focus."),
  "coordinate-proofs-q01": () => graph({ x: [-5, 5], y: [-4, 4], equal: true, curves: [{ f: (x) => 0.5 * x + 2 }, { f: (x) => 0.5 * x - 2, tone: "orange" }], alt: "Two parallel lines on a coordinate plane." }),
  "coordinate-proofs-q02": () => graph({ x: [-5, 5], y: [-4, 4], equal: true, curves: [{ f: (x) => 2 * x }, { f: (x) => -0.5 * x, tone: "orange" }], alt: "Two perpendicular lines on a coordinate plane." }),
  "coordinate-proofs-q03": () => graph({ x: [-5, 5], y: [-4, 4], equal: true, curves: [{ f: (x) => 2 * x }], alt: "Line through the origin with slope 2." }),
  "partition-segment-q01": () => partitioned(1 / 3, "Segment AB split into three equal parts, with P at the first mark from A."),
  "partition-segment-q02": () => partitioned(1 / 2, "Segment AB with its midpoint M marked."),
  "partition-segment-q03": () => segmentPlane(["", "0", "0", "8", "0"]),
  "coordinate-perimeter-area-q01": () => segmentPlane(["", "0", "0", "3", "4"]),
  "coordinate-perimeter-area-q02": () => quadrilateralOnGrid("Polygon on a coordinate plane with vertices (1, 1), (7, 1), (8, 5) and (3, 6)."),
  "coordinate-perimeter-area-q03": () => quadrilateralOnGrid("Polygon on a coordinate plane with vertices (1, 1), (7, 1), (8, 5) and (3, 6)."),
  "volume-arguments-q01": () => cylinderPair("An upright and a leaning solid of the same height with matching cross-sections shaded at the same levels.", true),
  "volume-arguments-q02": () => cylinderPair("An upright cylinder and an oblique cylinder with the same base and height."),
  "volume-arguments-q03": () => round3d("cylinder"),
  "volume-formulas-q01": () => round3d("cone"),
  "volume-formulas-q02": () => round3d("sphere"),
  "volume-formulas-q03": () => pyramid("Pyramid with its base shaded and its height h drawn as a dashed line."),
  "solids-cross-sections-q01": () => slicedCone("Cone cut by a plane parallel to its base."),
  "solids-cross-sections-q02": () => spinShape("rectangle", "Rectangle with a dashed axis along one edge and an arrow showing it spinning."),
  "solids-cross-sections-q03": () => spinShape("semicircle", "Semicircle with a dashed axis along its diameter and an arrow showing it spinning."),

  // High school: statistics and probability
  "statistical-displays-q02": () => boxPlots([{ five: [4, 8, 11, 16, 20] }], [0, 24], "A box plot."),
  "statistical-displays-q03": () => histogram([1, 3, 6, 8, 5, 2], 0, 10, ["Score", "Frequency"], "A histogram with six touching bars."),
  "normal-distribution-q01": () => normalCurve(1, "Bell curve with the region within 1 standard deviation of the mean shaded."),
  "normal-distribution-q02": () => normalCurve(2, "Bell curve with the region within 2 standard deviations of the mean shaded."),
  "fit-function-residuals-q01": () => graph({ x: [0, 8], y: [0, 10], sketch: true, curves: [{ f: (x) => x + 1 }, { points: [[5, 8.4], [5, 6]], dashed: true, tone: "red" }], dots: [{ at: [5, 8.4], label: "actual" }, { at: [5, 6], label: "predicted", tone: "accent" }], alt: "Fitted line with an actual data point above it and a dashed vertical gap down to the predicted value on the line." }),
  "fit-function-residuals-q02": () => graph({ x: [0, 9], y: [0, 24], curves: [{ f: (x) => 2 * x + 4 }, ...scatterAround(2, 4, 2.4).map(([x, y]): GraphCurve => ({ points: [[x, y], [x, 2 * x + 4]], dashed: true, tone: "red" }))], dots: scatterAround(2, 4, 2.4).map((at) => ({ at })), alt: "Scatter plot with its least-squares line and a dashed vertical segment from each point to the line." }),
  "fit-function-residuals-q03": () => graph({ x: [0, 9], y: [-4, 4], yName: "Residual", dots: [1, 2, 3, 4, 5, 6, 7, 8].map((x) => ({ at: [x, 0.42 * (x - 4.5) ** 2 - 0.42 * 5.25] as XY })), alt: "Residual plot in which the residuals follow a U-shaped curve." }),
  "linear-model-interpretation-q01": () => costGraph(20, 8, 6, ["GB", "Cost ($)"], "Line graph of cost = 20 + 8 × GB."),
  "linear-model-interpretation-q02": () => costGraph(20, 8, 6, ["GB", "Cost ($)"], "Line graph of cost = 20 + 8 × GB."),
  "linear-model-interpretation-q03": () => costGraph(20, 8, 6, ["GB", "Cost ($)"], "Line graph of cost = 20 + 8 × GB."),
  "correlation-q01": () => graph({ x: [0, 9], y: [0, 10], dots: strongNegative.map((at) => ({ at })), alt: "Scatter plot with r = −0.9." }),
  "set-operations-events-q01": () => venn({ overlap: true, alt: "Venn diagram of overlapping events A and B." }),
  "set-operations-events-q02": () => venn({ overlap: true, alt: "Venn diagram of overlapping events A and B." }),
  "set-operations-events-q03": () => venn({ overlap: false, single: true, alt: "Rectangle of all outcomes with event A as a circle inside it." }),
  "conditional-probability-q01": () => venn({ overlap: true, alt: "Venn diagram of overlapping events A and B." }),
  "conditional-probability-q03": () => venn({ overlap: true, alt: "Venn diagram of overlapping events A and B." }),
  "addition-rule-q01": () => venn({ overlap: true, alt: "Venn diagram of overlapping events A and B." }),
  "addition-rule-q02": () => venn({ overlap: false, alt: "Venn diagram of events A and B with no overlap." }),
  "addition-rule-q03": () => venn({ overlap: true, names: ["P(A) = 0.5", "P(B) = 0.4"], labels: { both: "0.2" }, alt: "Venn diagram with P(A) = 0.5, P(B) = 0.4 and 0.2 in the overlap." }),
  "random-variables-q02": () => diceSumTable("Table of every pair of results for two dice, with the sum in each cell."),
  // Same objects as the entries above, for the remaining questions about them
  "compare-groups-q02": () => counters([{ count: 3 }, { count: 8 }], "A row of 3 counters above a row of 8 counters."),
  "compose-shapes-q03": () => shapeRow([{ points: [[70, 24], [70, 104], [150, 104]] }, { points: [[104, 18], [184, 18], [184, 98]], fill: "orange" }], "Two small triangles about to be put together."),
  "shape-attributes-q01": () => regularPolygon(3, "A triangle."),
  "shape-attributes-q03": () => shapeRow([{ points: [[40, 112], [160, 112], [100, 16]], fill: "red" }, { points: [[196, 112], [240, 112], [218, 76]], fill: "blue" }], "A big red triangle and a small blue triangle."),
  "compose-2d-q03": () => shapeRow([{ points: [[100, 66], [180, 66], [180, 146], [100, 146]] }, { points: [[100, 62], [180, 62], [140, 18]], fill: "orange" }], "A shape built from a square and a triangle.", 160),
  "money-q01": () => coins(["dime", "dime", "dime"], "Three dimes."),
  "money-q02": () => coins(["quarter", "dime"], "One quarter and one dime."),
  "measure-with-ruler-q03": () => unalignedRuler(),
  "measure-with-ruler-q01": () => lengthBars([{ length: 8, units: false, parts: [2, 2, 2, 2].map((length) => ({ length, label: "" })) }, { length: 8, units: true }], "Two bars of the same length, one marked in large units and one in small units."),
  "length-number-line-q03": () => numberLine({ range: [0, 10], step: 1, alt: "Number line from 0 to 10." }),
  "scaled-graphs-q03": () => pictureGraph([["Mon", 15], ["Tue", 25], ["Wed", 10]], "books", 5),
  "perimeter-q03": () => geo({ points: { A: [0, 0], B: [8, 0], C: [8, 4.5], D: [0, 4.5] }, polygons: [{ ids: "ABCD", tone: "orange" }], alt: "A rectangle with its boundary highlighted." }),
  "rounding-multidigit-q01": () => roundingLine(3400, 3500, 3472, 10),
  "rounding-multidigit-q02": () => roundingLine(3000, 4000, 3472, 100),
  "rounding-multidigit-q03": () => roundingLine(8000, 9000, 8650, 100),
  "round-decimals-q01": () => roundingLine(3.4, 3.5, 3.472, 0.01),
  "round-decimals-q02": () => roundingLine(3, 4, 3.472, 0.1),
  "round-decimals-q03": () => roundingLine(3.47, 3.48, 3.472, 0.001),
  "compare-fractions-4-q02": () => fractionBars([{ parts: 3, shaded: 2, name: "2/3" }, { parts: 15, shaded: 0, name: "?/15" }], "Bar with 2/3 shaded above an equal bar cut into fifteenths."),
  "add-subtract-fractions-q01": () => fractionBars([{ parts: 5, shaded: 3, name: "3/5" }, { parts: 5, shaded: 4, name: "4/5" }], "Two equal bars showing 3/5 and 4/5."),
  "add-subtract-fractions-q02": () => fractionBars([{ parts: 5, shaded: 5 }, { parts: 5, shaded: 2 }], "Two whole bars cut into fifths, with 7 fifths shaded in all."),
  "add-subtract-fractions-q03": () => fractionBars([{ parts: 8, shaded: 6, name: "6/8" }], "Bar with 6/8 shaded."),
  "multiply-fraction-whole-q01": () => fractionBars([1, 2, 3].map(() => ({ parts: 5, shaded: 2, name: "2/5" })), "Three equal bars, each showing 2/5."),
  "multiply-fraction-whole-q02": () => fractionBars([{ parts: 5, shaded: 5 }, { parts: 5, shaded: 1 }], "Two whole bars cut into fifths, with 6 fifths shaded in all."),
  "multiply-fraction-whole-q03": () => fractionBars([1, 2, 3, 4].map(() => ({ parts: 3, shaded: 1, name: "1/3" })), "Four equal bars, each showing 1/3."),
  "fractions-10-100-q01": () => squareGrid(10, 10, "Hundred grid with 3 of its 10 columns shaded.", 30),
  "fractions-10-100-q02": () => squareGrid(10, 10, "Hundred grid with 3 full columns and 4 more squares shaded.", 34),
  "fractions-10-100-q03": () => squareGrid(10, 10, "Hundred grid with 6 of its 10 columns shaded.", 60),
  "decimals-fractions-q03": () => squareGrid(10, 10, "Hundred grid with half of it shaded.", 50),
  "compare-decimals-q01": () => tenthsLine(),
  "compare-decimals-q02": () => tenthsLine(),
  "line-plot-fractions-q01": () => fractionBars([{ parts: 8, shaded: 3, name: "3/8" }, { parts: 4, shaded: 1, name: "1/4" }], "Two equal bars showing 3/8 and 1/4."),
  "line-plot-fractions-q02": () => numberLine({ range: [0, 1], step: 0.25, tickLabel: (value) => ["0", "1/4", "2/4", "3/4", "1"][value * 4], points: [{ value: 0.25, label: "shortest" }, { value: 0.75, label: "longest" }], alt: "Number line from 0 to 1 inch in fourths, with the shortest length at 1/4 and the longest at 3/4." }),
  "line-plot-fractions-q03": () => numberLine({ range: [0, 1], step: 0.125, tickLabel: (value) => (value === 0 || value === 1 ? String(value) : `${value * 8}/8`), points: [{ value: 0.5 }], alt: "Number line from 0 to 1 in eighths with 4/8 marked." }),
  "add-fractions-unlike-q03": () => fractionBars([{ parts: 4, shaded: 3, name: "3/4" }, { parts: 2, shaded: 1, name: "1/2" }], "Two equal bars showing 3/4 and 1/2."),
  "divide-unit-fractions-q02": () => fractionBars([{ parts: 2, shaded: 1, name: "1/2" }], "Bar with 1/2 shaded, to be split into 3 equal parts."),
  "multiply-mixed-numbers-q01": () => fractionBars([{ parts: 4, shaded: 4 }, { parts: 4, shaded: 3 }], "Two whole bars cut into fourths: one full and one with 3/4 shaded."),
  "rational-operations-q02": () => numberLine({ range: [-20, 0], step: 1, points: [{ value: -10, label: "start" }], tickLabel: (value) => (value % 5 ? "" : minus(value)), alt: "Number line from −20 to 0 meters with the diver starting at −10." }),
  "rational-operations-q03": () => numberLine({ range: [-10, 10], points: [{ value: -4, label: "start" }], alt: "Number line from −10 to 10 with the temperature starting at −4." }),
  "proportional-relationships-q03": () => graph({ x: [0, 8], y: [0, 32], curves: [{ f: (x) => 4 * x, label: "y = 4x", labelAt: 3 }], alt: "Graph of y = 4x." }),
  "construct-triangles-q03": () => lengthBars([{ length: 4, label: "shorter" }, { length: 5, label: "shorter" }, { length: 7, label: "longest" }], "Three lengths drawn to scale: two shorter ones and the longest."),
  "cross-sections-q02": () => slicedCube("corner", "Cube with one possible slicing plane."),
  "approximate-irrationals-q03": () => numberLine({ range: [0, 10], step: 1, alt: "Number line from 0 to 10." }),
  "functions-intro-q02": () => graph({ x: [0, 5], y: [0, 15], curves: [{ f: (x) => 2 * x, label: "A", labelAt: 4 }, { f: (x) => 3 * x, tone: "orange", label: "B", labelAt: 4 }], alt: "Function A, y = 2x, and function B, with rate 3, drawn from the origin." }),
  "functions-intro-q03": () => graph({ x: [0, 6], y: [0, 14], curves: [{ f: (x) => 2 * x + 1, label: "y = 2x + 1", labelAt: 2.4 }], alt: "Graph of y = 2x + 1." }),
  "construct-linear-function-q01": () => graph({ x: [0, 7], y: [0, 6], sketch: true, curves: [{ f: (x) => 0.55 * x + 1.5, label: "y = mx + b", labelAt: 4 }], dots: [{ at: [0, 1.5], label: "initial value" }], alt: "Line y = mx + b with its starting point on the y-axis marked as the initial value." }),
  "construct-linear-function-q03": () => graph({ x: [-1, 4], y: [-2, 18], curves: [{ f: (x) => 4 * x + 2, label: "y = 4x + 2", labelAt: 1.6 }], alt: "Graph of y = 4x + 2." }),
  "transformations-q02": () => trianglePair({ scale: 1, turn: true, alt: "A triangle and its image after a rotation." }),
  "dilations-q03": () => trianglePair({ scale: 0.5, alt: "A triangle and its image under a dilation with 0 < k < 1." }),
  "transformations-as-functions-q02": () => trianglePair({ scale: 1, turn: true, alt: "A triangle and its image under a rigid motion." }),
  "trig-ratios-q03": () => geo({ points: { A: [0, 0], B: [4, 0], C: [4, 2.6], D: [8, 0], E: [8, 5.2] }, polygons: [{ ids: "ADE", fill: "orange" }, { ids: "ABC", fill: "blue" }], angles: [{ ids: "BAC", label: "θ" }, { ids: "ABC", right: true }, { ids: "ADE", right: true }], alt: "A small and a large right triangle sharing the same acute angle θ." }),
  "two-way-tables-q01": () => survey(),
  "two-way-tables-q02": () => survey(),
  "two-way-tables-q03": () => survey(),
  "two-way-frequencies-q01": () => survey(),
  "two-way-frequencies-q02": () => survey(),
  "two-way-frequencies-q03": () => survey(),
  "two-way-probability-q01": () => survey(),
  "two-way-probability-q02": () => survey(),
  "two-way-probability-q03": () => twoWayTable(["Has bike", "No bike"], ["Rides", "Does not"], [[24, 6], [8, 12]], "Two-way table: of 30 people with a bike, 24 ride; of 20 without a bike, 8 ride."),
  "conditional-probability-q02": () => venn({ overlap: true, alt: "Venn diagram of overlapping events A and B." }),
  "complex-conjugates-q01": () => graph({ x: [-1, 5], y: [-5, 5], equal: true, xName: "Re", yName: "Im", dots: [{ at: [3, 4], label: "3 + 4i" }], alt: "Complex plane with 3 + 4i plotted." }),
  "linear-quadratic-systems-q02": () => graph({ x: [-3, 3], y: [-2, 8], curves: [{ f: (x) => x * x }], alt: "Graph of a parabola on which to try different lines." }),
  "periodic-models-q01": () => graph({ x: [0, 13], y: [0, 6], sketch: true, curves: [{ f: (x) => 3 + 2 * Math.sin(x) }, { f: () => 3, dashed: true, tone: "orange", label: "y = D", labelAt: 9.4 }], alt: "Sine-shaped graph with its midline y = D drawn as a dashed line." }),
  "inverse-trig-q02": () => rightTriangle({ across: Math.sqrt(3), up: 1, labels: ["√3", "1", "2"], angle: "?", alt: "Right triangle with sides 1, √3 and 2. The angle opposite the side of length 1 is unknown." }),
  "compare-distributions-q03": () => dotPlot([10, 11, 11, 12, 12, 12, 13, 30], "Dot plot with values from 10 to 13 and one far away at 30."),
  "random-variables-q01": () => diceSumTable("Table of every pair of results for two dice, with the sum, a random variable, in each cell.")
};

const survey = () =>
  twoWayTable(["Sport", "No sport"], ["Music", "No music"], [[18, 12], [6, 14]], "Two-way table of 50 students. Sport: 18 play music, 12 do not. No sport: 6 play music, 14 do not.");

/** The rounding interval, its halfway mark, and the number to round. */
function roundingLine(from: number, to: number, value: number, step: number) {
  const isEnd = (tick: number) => Math.abs(tick - from) < step / 2 || Math.abs(tick - to) < step / 2;
  return numberLine({
    range: [from, to],
    step,
    points: [{ value, label: String(value) }],
    tickLabel: (tick) => (isEnd(tick) ? String(Number(tick.toFixed(3))) : ""),
    alt: `Number line from ${from} to ${to} in ten equal steps, with ${value} marked.`
  });
}

const tenthsLine = () =>
  numberLine({ range: [0, 1], step: 0.1, tickLabel: (value) => String(Number(value.toFixed(1))), alt: "Number line from 0 to 1 marked in tenths." });

const strongNegative: XY[] = [[1, 9], [2, 6.4], [3, 8.2], [4, 5], [5, 6.4], [6, 3.2], [7, 4.8], [8, 2.2]];

function rectangleSplit(side: number, parts: [number, number], sideLabel: string, partLabels: [string, string], areas: [string, string], alt: string) {
  const pen = new ScenePen(280, 160);
  const unit = Math.min(196 / (parts[0] + parts[1]), 112 / side);
  const [left, top, bottom] = [56, 30, 30 + side * unit];
  const middle = left + parts[0] * unit;
  const right = middle + parts[1] * unit;
  pen.path([[left, top], [middle, top], [middle, bottom], [left, bottom]], { closed: true, fill: "blue", stroke: "blue", width: 2 });
  pen.path([[middle, top], [right, top], [right, bottom], [middle, bottom]], { closed: true, fill: "orange", stroke: "orange", width: 2 });
  pen.text(left - 14, (top + bottom) / 2, sideLabel, { size: 13 });
  pen.text((left + middle) / 2, top - 13, partLabels[0], { size: 13 }).text((middle + right) / 2, top - 13, partLabels[1], { size: 13 });
  pen.text((left + middle) / 2, (top + bottom) / 2, areas[0]).text((middle + right) / 2, (top + bottom) / 2, areas[1], { size: 9 });
  return pen.done(alt);
}

/** Unit square cut `rows` by `columns`; the shaded block is a product of two fractions. */
function fractionArea(rows: number, columns: number, shadedRows: number, shadedColumns: number, alt: string) {
  const pen = new ScenePen(280, 180);
  const [left, top, size] = [80, 24, 132];
  const [w, h] = [size / columns, size / rows];
  pen.path([[left, top], [left + size, top], [left + size, top + shadedRows * h], [left, top + shadedRows * h]], { closed: true, stroke: "none", fill: "blue" });
  pen.path([[left, top], [left + shadedColumns * w, top], [left + shadedColumns * w, top + size], [left, top + size]], { closed: true, stroke: "none", fill: "orange" });
  for (let row = 1; row < rows; row += 1) pen.path([[left, top + row * h], [left + size, top + row * h]], { width: 1.3 });
  for (let column = 1; column < columns; column += 1) pen.path([[left + column * w, top], [left + column * w, top + size]], { width: 1.3 });
  pen.path([[left, top], [left + size, top], [left + size, top + size], [left, top + size]], { closed: true, width: 2 });
  pen.text(left - 20, top + (shadedRows * h) / 2, `${shadedRows}/${rows}`, { tone: "blue" });
  pen.text(left + (shadedColumns * w) / 2, top - 11, `${shadedColumns}/${columns}`, { tone: "orange" });
  return pen.done(alt);
}

function gridRectangle() {
  return graph({
    x: [0, 7],
    y: [0, 6],
    equal: true,
    regions: [{ points: [[1, 1], [5, 1], [5, 4], [1, 4]], stroke: "accent" }],
    dots: [{ at: [1, 1], label: "(1, 1)" }, { at: [5, 4], label: "(5, 4)" }],
    alt: "Rectangle on a coordinate plane with opposite corners (1, 1) and (5, 4)."
  });
}

function lineAndParabola() {
  return graph({
    x: [-3, 3],
    y: [-1, 8],
    curves: [{ f: (x) => x * x, label: "y = x²", labelAt: -2.4 }, { f: (x) => x + 2, tone: "orange", label: "y = x + 2", labelAt: 0.3 }],
    alt: "Graphs of y = x² and y = x + 2."
  });
}

/** The part of the 10-by-8 window under a line, as a polygon (window corners kept in order). */
function clipBelow(f: (x: number) => number): XY[] {
  const [left, right, bottom, top] = [-5.445, 5.445, -4, 4];
  const window: XY[] = [[left, bottom], [right, bottom], [right, top], [left, top]];
  const inside = ([x, y]: XY) => y <= f(x);
  return window.flatMap((corner, index): XY[] => {
    const next = window[(index + 1) % 4];
    const kept: XY[] = inside(corner) ? [corner] : [];
    if (inside(corner) === inside(next)) return kept;
    // The line is straight, so the crossing follows from the signed heights at both ends.
    const [here, there] = [corner[1] - f(corner[0]), next[1] - f(next[0])];
    const share = here / (here - there);
    return [...kept, [corner[0] + share * (next[0] - corner[0]), corner[1] + share * (next[1] - corner[1])]];
  });
}

function circlePoints(cx: number, cy: number, r: number): XY[] {
  return Array.from({ length: 73 }, (_, index) => [cx + r * Math.cos((index * Math.PI) / 36), cy + r * Math.sin((index * Math.PI) / 36)] as const);
}

function inscribed(central: number, centralLabel: string, inscribedLabel: string, alt: string) {
  const on = (angle: number): XY => [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
  return geo({
    points: { O: [0, 0], A: on(270 - central / 2), B: on(270 + central / 2), P: on(75) },
    circles: [{ center: "O", r: 1 }],
    segments: [{ ids: "OA" }, { ids: "OB" }, { ids: "PA", tone: "orange" }, { ids: "PB", tone: "orange" }],
    angles: [{ ids: "AOB", label: centralLabel }, { ids: "APB", label: inscribedLabel, tone: "purple" }],
    dots: "OABP",
    height: 210,
    alt
  });
}

function triangleCentre(kind: "in" | "circum", alt: string) {
  const [A, B, C]: XY[] = [[0, 0], [10, 0], [3.5, 7]];
  const side = (p: XY, q: XY) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const [a, b, c] = [side(B, C), side(C, A), side(A, B)];
  if (kind === "in") {
    const total = a + b + c;
    const centre: XY = [(a * A[0] + b * B[0] + c * C[0]) / total, (a * A[1] + b * B[1] + c * C[1]) / total];
    return geo({ points: { A, B, C, I: centre }, polygons: [{ ids: "ABC" }], circles: [{ center: "I", r: centre[1], tone: "accent" }], segments: ["AI", "BI", "CI"].map((ids) => ({ ids, dashed: true, tone: "orange" as const })), dots: "I", names: { A: true, B: true, C: true, I: true }, alt });
  }
  // AB lies on the x-axis, so the centre is on x = 5 at equal distance from A and C.
  const centre: XY = [5, (C[0] ** 2 + C[1] ** 2 - 2 * 5 * C[0]) / (2 * C[1])];
  const middle = (p: XY, q: XY): XY => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  return geo({
    points: { A, B, C, O: centre, M: middle(A, B), N: middle(B, C), K: middle(C, A) },
    polygons: [{ ids: "ABC" }],
    circles: [{ center: "O", r: side(A, centre), tone: "accent" }],
    segments: ["OM", "ON", "OK"].map((ids) => ({ ids, dashed: true, tone: "orange" as const })),
    dots: "O",
    names: { A: true, B: true, C: true, O: true },
    height: 210,
    alt
  });
}

function partitioned(share: number, alt: string) {
  const pen = new ScenePen(280, 90);
  const [from, to]: XY[] = [[40, 60], [240, 30]];
  const at = (t: number): XY => [from[0] + t * (to[0] - from[0]), from[1] + t * (to[1] - from[1])];
  pen.path([from, to], { width: 2.4 });
  const parts = Math.round(1 / share);
  for (let part = 0; part <= parts; part += 1) {
    const [x, y] = at(part / parts);
    const marked = part === 1;
    pen.circle(x, y, marked ? 4.6 : 3.4, { stroke: marked ? "red" : "main", fill: { tone: marked ? "red" : "main", style: "solid" } });
  }
  pen.label(...from, "A", { towards: [-1, 0] }).label(...to, "B", { towards: [1, 0] });
  pen.label(...at(share), parts === 2 ? "M" : "P", { towards: [0, -1], tone: "red" });
  return pen.done(alt);
}

// --- Lookup -----------------------------------------------------------------

const textbookIdPrefix = "ccss-textbook-practice-v1-";

/** Every textbook item with a figure here, for the coverage test. */
export const californiaTextbookFigureSlugs = Object.keys(textbookFigures);

export function californiaPracticeGraphFor(question: { id: string; prompt: string }): QuestionDiagram | undefined {
  if (question.id.startsWith(textbookIdPrefix)) return textbookFigures[question.id.slice(textbookIdPrefix.length)]?.();
  const prompt = question.prompt.replace(/−/g, "-");
  const product = /^Multiply and simplify: (\d+)\/(\d+) × (\d+)\/(\d+)\./.exec(prompt)?.slice(1).map(Number);
  if (product && product[0] < product[1] && product[2] < product[3]) {
    const [a, b, c, d] = product;
    return fractionArea(b, d, a, c, `Unit square with ${a}/${b} shaded one way and ${c}/${d} shaded the other way.`);
  }
  for (const [pattern, build] of generatedRules) {
    const match = pattern.exec(prompt);
    if (match) return build([...match], prompt);
  }
  return undefined;
}
