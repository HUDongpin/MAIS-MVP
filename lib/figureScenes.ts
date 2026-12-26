import { pointInRect, rectContains, rectsOverlap, sceneTextRect, type SvgPoint, type SvgRect } from "./questionFigure";
import type { LocalizedText, SceneElement, SceneQuestionDiagram, SceneTone } from "../types";

/**
 * Builders for `scene` figures. Callers pass the question's own numbers in
 * maths units; everything in viewBox units is computed here, and labels are
 * placed clear of the drawing automatically.
 */

export type XY = readonly [number, number];
type PathOptions = Omit<Extract<SceneElement, { type: "path" }>, "type" | "points">;
type CircleOptions = Omit<Extract<SceneElement, { type: "circle" }>, "type" | "cx" | "cy" | "r">;
type TextOptions = { size?: number; tone?: SceneTone; anchor?: "start" | "middle" | "end" };
type LabelOptions = TextOptions & { towards?: XY; distance?: number };

const round = (value: number) => Math.round(value * 10) / 10;
const same = (en: string): LocalizedText => ({ en, zh: en, zhHans: en });
const degrees = (value: number) => (value * Math.PI) / 180;

/** Collects primitives, then places every free label against the finished drawing. */
export class ScenePen {
  private readonly elements: SceneElement[] = [];
  private readonly pending: { text: string; x: number; y: number; options: LabelOptions }[] = [];
  private readonly samples: SvgPoint[] = [];

  constructor(readonly width: number, readonly height: number) {}

  path(points: readonly XY[], options: PathOptions = {}) {
    const rounded = points.map(([x, y]): [number, number] => [round(x), round(y)]);
    this.elements.push({ type: "path", points: rounded, ...options });
    if (options.stroke === "grid" || options.stroke === "none") return this;
    const loop = options.closed ? [...rounded, rounded[0]] : rounded;
    for (let index = 1; index < loop.length; index += 1) this.sampleSegment(loop[index - 1], loop[index]);
    return this;
  }

  circle(cx: number, cy: number, r: number, options: CircleOptions = {}) {
    this.elements.push({ type: "circle", cx: round(cx), cy: round(cy), r: round(r), ...options });
    const steps = Math.max(8, Math.ceil(r));
    for (let step = 0; step < steps; step += 1) {
      const angle = (2 * Math.PI * step) / steps;
      this.samples.push({ x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) });
    }
    return this;
  }

  text(x: number, y: number, text: string, options: TextOptions = {}) {
    this.elements.push({ type: "text", x: round(x), y: round(y), text: same(text), ...options });
    return this;
  }

  /** A label that moves around (x, y) until it is clear of strokes and other labels. */
  label(x: number, y: number, text: string, options: LabelOptions = {}) {
    this.pending.push({ text, x, y, options });
    return this;
  }

  done(alt: string): SceneQuestionDiagram {
    const placed = this.elements.flatMap((element) => (element.type === "text" ? [sceneTextRect(element)] : []));
    const bounds: SvgRect = { left: 2, top: 2, right: this.width - 2, bottom: this.height - 2 };

    for (const { text, x, y, options } of this.pending) {
      const { towards, distance = 13, ...textOptions } = options;
      const preferred = towards ? Math.atan2(towards[1], towards[0]) : -Math.PI / 4;
      let best: { score: number; element: Extract<SceneElement, { type: "text" }>; rect: SvgRect } | null = null;

      for (let ring = 0; ring < 5; ring += 1) {
        for (let turn = 0; turn < 16; turn += 1) {
          const offset = (Math.ceil(turn / 2) * (turn % 2 ? 1 : -1) * Math.PI) / 8;
          const angle = preferred + offset;
          const halfWidth = (text.length * (options.size ?? 11) * 0.6) / 2;
          const reach = distance + ring * 7;
          const element: Extract<SceneElement, { type: "text" }> = {
            type: "text",
            x: round(x + (reach + Math.max(0, halfWidth - 5)) * Math.cos(angle)),
            y: round(y + reach * Math.sin(angle)),
            text: same(text),
            ...textOptions
          };
          const rect = sceneTextRect(element);
          const padded = { left: rect.left - 2, right: rect.right + 2, top: rect.top - 2, bottom: rect.bottom + 2 };
          const score =
            (rectContains(bounds, rect) ? 0 : 1000) +
            (placed.some((other) => rectsOverlap(padded, other)) ? 500 : 0) +
            20 * Math.min(10, this.samples.filter((sample) => pointInRect(sample, padded)).length) +
            ring * 6 +
            Math.abs(offset) * 4;
          if (!best || score < best.score) best = { score, element, rect };
        }
      }
      if (best) {
        this.elements.push(best.element);
        placed.push(best.rect);
      }
    }
    return { kind: "scene", width: this.width, height: this.height, alt: same(alt), elements: this.elements };
  }

  private sampleSegment(from: XY, to: XY) {
    const steps = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 3));
    for (let step = 0; step <= steps; step += 1) {
      this.samples.push({ x: from[0] + ((to[0] - from[0]) * step) / steps, y: from[1] + ((to[1] - from[1]) * step) / steps });
    }
  }
}

// --- Graphs on axes ---------------------------------------------------------

export type GraphCurve = {
  f?: (x: number) => number;
  points?: readonly XY[];
  from?: number;
  to?: number;
  label?: string;
  /** x-value the label sits beside. */
  labelAt?: number;
  tone?: SceneTone;
  dashed?: boolean;
  arrow?: "end";
};
export type GraphDot = { at: XY; label?: string; tone?: SceneTone; open?: boolean };
export type GraphRegion = { points: readonly XY[]; tone?: SceneTone; stroke?: SceneTone | "none" };
export type GraphOptions = {
  x: XY;
  y: XY;
  alt: string;
  xStep?: number;
  yStep?: number;
  /** One unit is the same length on both axes, so slopes, angles and circles look true. */
  equal?: boolean;
  xName?: string;
  yName?: string;
  curves?: GraphCurve[];
  dots?: GraphDot[];
  regions?: GraphRegion[];
  /** Free labels, placed exactly at a point. */
  labels?: { at: XY; text: string; tone?: SceneTone }[];
  /** Axes without numbers, for sketches of a general case. */
  sketch?: boolean;
};

export function niceStep(span: number, maxTicks: number) {
  for (let power = 0.1; ; power *= 10) {
    for (const base of [1, 2, 5]) {
      const step = Number((base * power).toPrecision(1));
      if (step >= 1 && span / step <= maxTicks) return step;
    }
  }
}

function ticksBetween([min, max]: XY, step: number) {
  const ticks: number[] = [];
  for (let index = Math.ceil(min / step - 1e-9); index * step <= max + 1e-9; index += 1) ticks.push(index * step);
  return ticks;
}

export function graph(options: GraphOptions): SceneQuestionDiagram {
  const box = { left: 36, right: 262, top: 20, bottom: 186 };
  const boxWidth = box.right - box.left;
  const boxHeight = box.bottom - box.top;
  let [xMin, xMax] = options.x;
  let [yMin, yMax] = options.y;
  let step: number | undefined;

  if (options.equal) {
    const unit = Math.min(boxWidth / (xMax - xMin), boxHeight / (yMax - yMin));
    const growX = boxWidth / unit - (xMax - xMin);
    const growY = boxHeight / unit - (yMax - yMin);
    xMin -= growX / 2;
    xMax += growX / 2;
    yMin -= growY / 2;
    yMax += growY / 2;
    step = niceStep(Math.max(xMax - xMin, yMax - yMin), 16);
  }
  const xStep = options.xStep ?? step ?? niceStep(xMax - xMin, 11);
  const yStep = options.yStep ?? step ?? niceStep(yMax - yMin, 11);
  if (!options.equal && !options.sketch) {
    yMin = Math.floor(yMin / yStep + 1e-9) * yStep;
    yMax = Math.ceil(yMax / yStep - 1e-9) * yStep;
  }

  const px = (x: number) => box.left + ((x - xMin) / (xMax - xMin)) * boxWidth;
  const py = (y: number) => box.bottom - ((y - yMin) / (yMax - yMin)) * boxHeight;
  const at = ([x, y]: XY): XY => [px(x), py(y)];
  const hasLongName = (options.xName?.length ?? 0) > 2;
  const pen = new ScenePen(280, hasLongName ? 220 : 210);
  const show = (value: number) => String(Number(value.toFixed(2))).replace("-", "−");

  if (!options.sketch) {
    // With a tick every 2 units, odd coordinates still need a gridline to sit on.
    if (xStep === 2) for (const tick of ticksBetween([xMin, xMax], 1)) pen.path([[px(tick), box.top], [px(tick), box.bottom]], { stroke: "grid", width: 0.4 });
    if (yStep === 2) for (const tick of ticksBetween([yMin, yMax], 1)) pen.path([[box.left, py(tick)], [box.right, py(tick)]], { stroke: "grid", width: 0.4 });
    for (const tick of ticksBetween([xMin, xMax], xStep)) {
      pen.path([[px(tick), box.top], [px(tick), box.bottom]], { stroke: "grid", width: 0.8 });
      pen.text(px(tick), box.bottom + 10, show(tick), { size: 9, tone: "muted" });
    }
    for (const tick of ticksBetween([yMin, yMax], yStep)) {
      pen.path([[box.left, py(tick)], [box.right, py(tick)]], { stroke: "grid", width: 0.8 });
      pen.text(box.left - 5, py(tick), show(tick), { size: 9, tone: "muted", anchor: "end" });
    }
  }
  for (const region of options.regions ?? []) {
    pen.path(region.points.map(at), { closed: true, stroke: region.stroke ?? "none", fill: region.tone ?? "accent" });
  }

  const axisY = yMin <= 0 && yMax >= 0 ? py(0) : box.bottom;
  const axisX = xMin <= 0 && xMax >= 0 ? px(0) : box.left;
  pen.path([[box.left, axisY], [box.right, axisY]], { width: 1.6 });
  pen.path([[axisX, box.bottom], [axisX, box.top]], { width: 1.6 });
  pen.text(box.right + 9, axisY, hasLongName ? "" : options.xName ?? "x", { size: 11 });
  pen.text(axisX, box.top - 10, options.yName && options.yName.length > 2 ? "" : options.yName ?? "y", { size: 11 });
  if (options.xName && hasLongName) pen.text((box.left + box.right) / 2, 210, options.xName, { size: 9.5 });
  if (options.yName && options.yName.length > 2) pen.text(box.left - 12, 9, options.yName, { size: 9.5, anchor: "start" });

  for (const curve of options.curves ?? []) {
    const style = { stroke: curve.tone ?? "accent", width: 2.6, dashed: curve.dashed, arrow: curve.arrow } as const;
    if (curve.points) {
      pen.path(curve.points.map(at), clean(style));
    } else if (curve.f) {
      const from = Math.max(xMin, curve.from ?? xMin);
      const to = Math.min(xMax, curve.to ?? xMax);
      visibleRuns(curve.f, from, to, yMin, yMax).forEach((run) => pen.path(run.map(at), clean(style)));
    }
    if (curve.label) {
      const x = curve.labelAt ?? curve.to ?? xMax;
      const y = curve.f ? curve.f(x) : (curve.points ?? [[0, 0]])[(curve.points?.length ?? 1) - 1][1];
      pen.label(px(curve.f ? x : (curve.points ?? [[0, 0]])[(curve.points?.length ?? 1) - 1][0]), py(y), curve.label, {
        tone: curve.tone ?? "accent"
      });
    }
  }
  for (const dot of options.dots ?? []) {
    const [x, y] = at(dot.at);
    const tone = dot.tone ?? "purple";
    pen.circle(x, y, 4, { stroke: tone, width: 1.6, fill: dot.open ? "open" : { tone, style: "solid" } });
    if (dot.label) pen.label(x, y, dot.label, {});
  }
  for (const { at: spot, text, tone } of options.labels ?? []) pen.text(...at(spot), text, clean({ tone }));
  return withoutEmptyText(pen.done(options.alt));
}

function clean<T extends Record<string, unknown>>(value: T): T {
  return Object.fromEntries(Object.entries(value).filter(([, entry]) => typeof entry !== "undefined")) as T;
}

function withoutEmptyText(diagram: SceneQuestionDiagram): SceneQuestionDiagram {
  return { ...diagram, elements: diagram.elements.filter((element) => element.type !== "text" || element.text.en) };
}

/** Samples f and keeps the parts inside the plot, ending exactly on its edge. */
function visibleRuns(f: (x: number) => number, from: number, to: number, yMin: number, yMax: number) {
  const steps = 160;
  const runs: XY[][] = [];
  let run: XY[] = [];
  const inside = (y: number) => y >= yMin - 1e-9 && y <= yMax + 1e-9;
  const edge = (insideX: number, outsideX: number): XY => {
    let near = insideX;
    let far = outsideX;
    for (let index = 0; index < 30; index += 1) {
      const middle = (near + far) / 2;
      if (inside(f(middle))) near = middle;
      else far = middle;
    }
    return [near, f(near)];
  };

  for (let index = 0; index <= steps; index += 1) {
    const x = from + ((to - from) * index) / steps;
    const previous = from + ((to - from) * (index - 1)) / steps;
    if (inside(f(x))) {
      if (!run.length && index > 0) run.push(edge(x, previous));
      run.push([x, f(x)]);
    } else if (run.length) {
      run.push(edge(previous, x));
      runs.push(run);
      run = [];
    }
  }
  if (run.length) runs.push(run);
  return runs.filter((points) => points.length > 1).map(straighten);
}

/** A straight run needs only its two ends. */
function straighten(points: XY[]) {
  const [first, last] = [points[0], points[points.length - 1]];
  const slope = (last[1] - first[1]) / (last[0] - first[0] || 1);
  const isStraight = points.every(([x, y]) => Math.abs(first[1] + slope * (x - first[0]) - y) < 1e-6 * (1 + Math.abs(y)));
  return isStraight ? [first, last] : points;
}

// --- Geometry ---------------------------------------------------------------

export type GeoOptions = {
  points: Record<string, XY>;
  alt: string;
  polygons?: { ids: string; fill?: SceneTone; tone?: SceneTone }[];
  segments?: { ids: string; label?: string; dashed?: boolean; ticks?: number; arrow?: "end" | "both"; tone?: SceneTone; labelTone?: SceneTone; chevron?: boolean }[];
  angles?: { ids: string; label?: string; right?: boolean; arcs?: number; tone?: SceneTone }[];
  circles?: { center: string; r: number; fill?: SceneTone; tone?: SceneTone; dashed?: boolean }[];
  /** Point ids to name in the figure. `true` uses the id itself. */
  names?: Record<string, string | true>;
  /** Point ids to mark with a dot. */
  dots?: string;
  height?: number;
};

/** Point ids are single letters, so "ABC" is a polygon and the angle ABC has its vertex at B. */
export function geo(options: GeoOptions): SceneQuestionDiagram {
  const width = 280;
  const height = options.height ?? 190;
  const margin = 32;
  const all: XY[] = [
    ...Object.values(options.points),
    ...(options.circles ?? []).flatMap(({ center, r }): XY[] => {
      const [x, y] = options.points[center];
      return [[x - r, y - r], [x + r, y + r]];
    })
  ];
  const xs = all.map(([x]) => x);
  const ys = all.map(([, y]) => y);
  const spanX = Math.max(...xs) - Math.min(...xs);
  const spanY = Math.max(...ys) - Math.min(...ys);
  const scale = Math.min((width - 2 * margin) / (spanX || 1e-9), (height - 2 * margin) / (spanY || 1e-9));
  const midX = (Math.max(...xs) + Math.min(...xs)) / 2;
  const midY = (Math.max(...ys) + Math.min(...ys)) / 2;
  const at = (id: string): XY => {
    const point = options.points[id];
    if (!point) throw new Error(`geo: unknown point ${id}`);
    return [width / 2 + (point[0] - midX) * scale, height / 2 - (point[1] - midY) * scale];
  };
  const pen = new ScenePen(width, height);

  for (const { center, r, fill, tone, dashed } of options.circles ?? []) {
    const [x, y] = at(center);
    if (dashed) pen.path(arcPoints(x, y, r * scale, 0, 360), { closed: true, dashed, stroke: tone ?? "main" });
    else pen.circle(x, y, r * scale, clean({ stroke: tone ?? "main", fill: fill ? ({ tone: fill, style: "soft" } as const) : undefined }));
  }
  for (const { ids, fill, tone } of options.polygons ?? []) {
    pen.path([...ids].map(at), clean({ closed: true, fill, stroke: tone ?? "main", width: 2 }));
  }

  // Side labels go on the outer side of the shape that owns the side.
  const centreFor = (ids: string): XY => {
    const owner = (options.polygons ?? []).find((polygon) => [...ids].every((id) => polygon.ids.includes(id)));
    const members = owner ? [...owner.ids].map(at) : Object.keys(options.points).map(at);
    return [members.reduce((sum, [x]) => sum + x, 0) / members.length, members.reduce((sum, [, y]) => sum + y, 0) / members.length];
  };
  const drawnByPolygon = (ids: string) =>
    (options.polygons ?? []).some(({ ids: ring }) =>
      [...ring].some((id, index) => {
        const next = ring[(index + 1) % ring.length];
        return (id === ids[0] && next === ids[1]) || (id === ids[1] && next === ids[0]);
      })
    );

  for (const { ids, label, dashed, ticks = 0, arrow, tone, labelTone, chevron } of options.segments ?? []) {
    const [from, to] = [at(ids[0]), at(ids[1])];
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const along: XY = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
    const across: XY = [-along[1], along[0]];
    const middle: XY = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
    if (dashed || arrow || tone || !drawnByPolygon(ids)) pen.path([from, to], clean({ dashed, arrow, stroke: tone ?? "main", width: 2 }));
    for (let tick = 0; tick < ticks; tick += 1) {
      const shift = (tick - (ticks - 1) / 2) * 4.5;
      const centre: XY = [middle[0] + shift * along[0], middle[1] + shift * along[1]];
      pen.path(
        [[centre[0] - 5 * across[0], centre[1] - 5 * across[1]], [centre[0] + 5 * across[0], centre[1] + 5 * across[1]]],
        { stroke: "accent", width: 1.6 }
      );
    }
    if (chevron) {
      const spot: XY = [from[0] + 0.3 * (to[0] - from[0]), from[1] + 0.3 * (to[1] - from[1])];
      const wing = (side: number): XY => [spot[0] - 6 * along[0] + side * 5 * across[0], spot[1] - 6 * along[1] + side * 5 * across[1]];
      pen.path([wing(1), spot, wing(-1)], { stroke: "accent", width: 1.8 });
    }
    if (label) {
      const centre = centreFor(ids);
      const side = (middle[0] - centre[0]) * across[0] + (middle[1] - centre[1]) * across[1] >= 0 ? 1 : -1;
      pen.label(middle[0], middle[1], label, clean({ towards: [across[0] * side, across[1] * side] as XY, distance: 12, tone: labelTone }));
    }
  }

  for (const { ids, label, right, arcs = 1, tone } of options.angles ?? []) {
    const [from, vertex, to] = [...ids].map(at);
    const start = Math.atan2(from[1] - vertex[1], from[0] - vertex[0]);
    let sweep = Math.atan2(to[1] - vertex[1], to[0] - vertex[0]) - start;
    while (sweep <= -Math.PI) sweep += 2 * Math.PI;
    while (sweep > Math.PI) sweep -= 2 * Math.PI;
    const ray = (angle: number, r: number): XY => [vertex[0] + r * Math.cos(angle), vertex[1] + r * Math.sin(angle)];
    if (right) {
      const corner = ray(start + sweep / 2, 11 * Math.SQRT2);
      pen.path([ray(start, 11), corner, ray(start + sweep, 11)], { stroke: tone ?? "accent", width: 1.6 });
    } else {
      for (let arc = 0; arc < arcs; arc += 1) {
        const r = 17 + 4 * arc;
        pen.path(Array.from({ length: 17 }, (_, index) => ray(start + (sweep * index) / 16, r)), { stroke: tone ?? "accent", width: 1.8 });
      }
    }
    if (label) {
      const bisector = start + sweep / 2;
      // A narrow angle needs its label further out to fit between the rays.
      const reach = Math.min(58, Math.max(right ? 22 : 24 + 4 * arcs, 11 / Math.max(0.15, Math.sin(Math.abs(sweep) / 2))));
      const spot = ray(bisector, reach - 13);
      pen.label(spot[0], spot[1], label, clean({ towards: [Math.cos(bisector), Math.sin(bisector)] as XY, distance: 13, tone }));
    }
  }

  for (const id of options.dots ?? "") {
    const [x, y] = at(id);
    pen.circle(x, y, 3.2, { stroke: "purple", fill: { tone: "purple", style: "solid" } });
  }
  const middleOfAll = centreFor("");
  for (const [id, name] of Object.entries(options.names ?? {})) {
    const [x, y] = at(id);
    pen.label(x, y, name === true ? id : name, { towards: [x - middleOfAll[0] || 0.01, y - middleOfAll[1]], tone: "purple" });
  }
  return pen.done(options.alt);
}

export function arcPoints(cx: number, cy: number, r: number, fromDegrees: number, toDegrees: number, ry = r): XY[] {
  const steps = Math.max(8, Math.ceil(Math.abs(toDegrees - fromDegrees) / 5));
  return Array.from({ length: steps + 1 }, (_, index) => {
    const angle = degrees(fromDegrees + ((toDegrees - fromDegrees) * index) / steps);
    return [cx + r * Math.cos(angle), cy - ry * Math.sin(angle)] as const;
  });
}

/** Triangle ABC with base AB on the x-axis, from the angles at A and B. */
export function triangleFromAngles(angleA: number, angleB: number, base = 10): Record<"A" | "B" | "C", XY> {
  const side = (base * Math.sin(degrees(angleB))) / Math.sin(degrees(180 - angleA - angleB));
  return { A: [0, 0], B: [base, 0], C: [side * Math.cos(degrees(angleA)), side * Math.sin(degrees(angleA))] };
}

/** A circle cut by a central angle, measured anticlockwise from the right. */
export function sector(options: { angle: number; radius?: string; angleLabel?: string; arcLabel?: string; shaded?: boolean; alt: string }) {
  const pen = new ScenePen(280, 190);
  const [cx, cy, r] = [140, 95, 74];
  const arc = arcPoints(cx, cy, r, 0, options.angle);
  pen.circle(cx, cy, r, { stroke: "main" });
  if (options.shaded) pen.path([[cx, cy], ...arc], { closed: true, stroke: "none", fill: "accent" });
  pen.path([[cx + r, cy], [cx, cy], arc[arc.length - 1]], { width: 2 });
  pen.path(arc, { stroke: "accent", width: 3.4 });
  if (options.angle < 180) pen.path(arcPoints(cx, cy, 16, 0, options.angle), { stroke: "purple", width: 1.6 });
  pen.circle(cx, cy, 2.4, { fill: { tone: "main", style: "solid" } });
  const half = degrees(options.angle / 2);
  if (options.angleLabel) pen.label(cx, cy, options.angleLabel, { towards: [Math.cos(half), -Math.sin(half)], distance: 30, tone: "purple" });
  if (options.radius) pen.label(cx + r / 2, cy, options.radius, { towards: [0, 1], distance: 11 });
  if (options.arcLabel) pen.label(cx + r * Math.cos(half), cy - r * Math.sin(half), options.arcLabel, { towards: [Math.cos(half), -Math.sin(half)], tone: "accent" });
  return pen.done(options.alt);
}

// --- Number lines and data --------------------------------------------------

export function numberLine(options: {
  range: XY;
  step?: number;
  /** Count ticks from the left end instead of from zero. */
  fromStart?: boolean;
  /** Text for a tick; return "" to leave it bare. */
  tickLabel?: (value: number) => string;
  points?: { value: number; label?: string; open?: boolean }[];
  ray?: { from: number; direction: 1 | -1; open: boolean };
  alt: string;
}) {
  const [min, max] = options.range;
  const step = options.step ?? niceStep(max - min, 21);
  const px = (value: number) => 24 + ((value - min) / (max - min)) * 232;
  const pen = new ScenePen(280, 84);
  const y = 48;
  pen.path([[8, y], [272, y]], { arrow: "both", width: 1.8 });
  const ticks = options.fromStart ? ticksBetween([0, max - min], step).map((tick) => min + tick) : ticksBetween([min, max], step);
  // Label every tick when there is room, otherwise every other one, counted from zero.
  const every = ticks.length > 13 ? 2 : 1;
  for (const tick of ticks) {
    pen.path([[px(tick), y - 6], [px(tick), y + 6]], { width: 1.4 });
    const label = options.tickLabel
      ? options.tickLabel(tick)
      : Math.round(tick / step) % every === 0
        ? String(Number(tick.toFixed(4))).replace("-", "−")
        : "";
    if (label) pen.text(px(tick), y + 17, label, { size: 9.5, tone: "muted" });
  }
  if (options.ray) {
    const { from, direction, open } = options.ray;
    pen.path([[px(from), y], [direction > 0 ? 270 : 10, y]], { stroke: "accent", width: 4, arrow: "end" });
    pen.circle(px(from), y, 5, { stroke: "accent", width: 2.2, fill: open ? "open" : { tone: "accent", style: "solid" } });
  }
  for (const { value, label, open } of options.points ?? []) {
    pen.circle(px(value), y, 4.6, { stroke: "purple", width: 2, fill: open ? "open" : { tone: "purple", style: "solid" } });
    if (label) pen.label(px(value), y, label, { towards: [0, -1], distance: 16, tone: "purple" });
  }
  return pen.done(options.alt);
}

export function dotPlot(values: number[], alt: string, step?: number) {
  const tickStep = step ?? niceStep(Math.max(...values) - Math.min(...values) + 2, 12);
  const min = Math.floor((Math.min(...values) - 0.5) / tickStep) * tickStep;
  const max = Math.ceil((Math.max(...values) + 0.5) / tickStep) * tickStep;
  const px = (value: number) => 24 + ((value - min) / (max - min)) * 232;
  const pen = new ScenePen(280, 100);
  const y = 70;
  pen.path([[10, y], [270, y]], { width: 1.8 });
  for (const tick of ticksBetween([min, max], tickStep)) {
    pen.path([[px(tick), y - 4], [px(tick), y + 4]], { width: 1.3 });
    pen.text(px(tick), y + 15, String(Number(tick.toFixed(4))), { size: 9.5, tone: "muted" });
  }
  const seen = new Map<number, number>();
  for (const value of values) {
    const level = seen.get(value) ?? 0;
    seen.set(value, level + 1);
    pen.circle(px(value), y - 11 - level * 12, 4.6, { stroke: "accent", fill: { tone: "accent", style: "solid" } });
  }
  return pen.done(alt);
}

/** Five-number summaries, one box per row, on a shared unnumbered or numbered axis. */
export function boxPlots(rows: { five: [number, number, number, number, number]; name?: string }[], range: XY, alt: string) {
  const height = 46 + rows.length * 44;
  const pen = new ScenePen(280, height);
  const px = (value: number) => 44 + ((value - range[0]) / (range[1] - range[0])) * 216;
  rows.forEach(({ five, name }, index) => {
    const y = 30 + index * 44;
    const [low, q1, median, q3, high] = five.map(px);
    pen.path([[low, y], [q1, y]]).path([[q3, y], [high, y]]);
    pen.path([[low, y - 7], [low, y + 7]]).path([[high, y - 7], [high, y + 7]]);
    pen.path([[q1, y - 13], [q3, y - 13], [q3, y + 13], [q1, y + 13]], { closed: true, fill: index ? "orange" : "accent", stroke: index ? "orange" : "accent" });
    pen.path([[median, y - 13], [median, y + 13]], { stroke: "purple", width: 3 });
    if (name) pen.text(18, y, name, { size: 11 });
  });
  const axis = height - 24;
  pen.path([[36, axis], [268, axis]]);
  for (const tick of ticksBetween(range, niceStep(range[1] - range[0], 11))) {
    pen.path([[px(tick), axis - 4], [px(tick), axis + 4]], { width: 1.3 });
    pen.text(px(tick), axis + 13, String(tick), { size: 9.5, tone: "muted" });
  }
  return pen.done(alt);
}

export function histogram(counts: number[], firstEdge: number, binWidth: number, names: [string, string], alt: string) {
  const top = Math.max(...counts);
  const bars = counts.map((count, index): GraphRegion => {
    const left = firstEdge + index * binWidth;
    return { points: [[left, 0], [left, count], [left + binWidth, count], [left + binWidth, 0]], stroke: "accent" };
  });
  return graph({ x: [firstEdge, firstEdge + counts.length * binWidth], xStep: binWidth, y: [0, top + 1], regions: bars, xName: names[0], yName: names[1], alt });
}

export function normalCurve(deviations: number, alt: string) {
  const pen = new ScenePen(280, 160);
  const px = (z: number) => 140 + z * 36;
  const py = (z: number) => 128 - 104 * Math.exp((-z * z) / 2);
  const run = (from: number, to: number): XY[] =>
    Array.from({ length: 81 }, (_, index) => from + ((to - from) * index) / 80).map((z) => [px(z), py(z)] as const);
  pen.path([[px(-deviations), 128], ...run(-deviations, deviations), [px(deviations), 128]], { closed: true, stroke: "none", fill: "accent" });
  pen.path(run(-3.5, 3.5), { stroke: "accent", width: 2.6 });
  pen.path([[10, 128], [270, 128]]);
  for (let z = -3; z <= 3; z += 1) {
    pen.path([[px(z), 124], [px(z), 132]], { width: 1.3 });
    pen.text(px(z), 144, z ? `${z > 0 ? "+" : "−"}${Math.abs(z)} SD` : "mean", { size: 8.5, tone: "muted" });
  }
  return pen.done(alt);
}

// --- Counting, place value and fractions ------------------------------------

const toneCycle: SceneTone[] = ["blue", "red", "green", "orange"];

/** Rows of counters; `crossed` strikes out that many from the end of the row. */
export function counters(rows: { count: number; tone?: SceneTone; shape?: "circle" | "square"; name?: string; crossed?: number; ring?: boolean }[], alt: string) {
  const most = Math.max(...rows.map((row) => row.count));
  const named = rows.some((row) => row.name) ? 56 : 0;
  const gap = Math.min(26, (252 - named) / most);
  const rowGap = Math.max(gap, rows.some((row) => row.ring) ? 30 : gap);
  const pen = new ScenePen(280, Math.max(48, 24 + rows.length * rowGap));
  const left = named + (280 - named - most * gap) / 2;
  rows.forEach((row, rowIndex) => {
    const y = 12 + rowGap * (rowIndex + 0.5);
    const tone = row.tone ?? toneCycle[rowIndex % toneCycle.length];
    if (row.name) pen.text(8, y, row.name, { anchor: "start", size: 11 });
    if (row.ring) {
      const [x1, x2] = [left - 3, left + row.count * gap + 3];
      pen.path([[x1, y - 13], [x2, y - 13], [x2, y + 13], [x1, y + 13]], { closed: true, stroke: "muted" });
    }
    for (let index = 0; index < row.count; index += 1) {
      const x = left + gap * (index + 0.5);
      const r = gap * 0.36;
      if (row.shape === "square") pen.path([[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]], { closed: true, stroke: tone, fill: tone });
      else pen.circle(x, y, r, { stroke: tone, fill: { tone, style: "solid" } });
      if (row.crossed && index >= row.count - row.crossed) {
        pen.path([[x - r - 2, y - r - 2], [x + r + 2, y + r + 2]], { stroke: "main", width: 2.4 });
        pen.path([[x - r - 2, y + r + 2], [x + r + 2, y - r - 2]], { stroke: "main", width: 2.4 });
      }
    }
  });
  return pen.done(alt);
}

export function array(rows: number, columns: number, alt: string, tone: SceneTone = "blue") {
  return counters(Array.from({ length: rows }, () => ({ count: columns, tone })), alt);
}

/** Unit squares in a rectangle; the first `shaded` squares are filled, column by column. `countered` puts a counter in every square. */
export function squareGrid(rows: number, columns: number, alt: string, shaded = 0, countered = false) {
  const cell = Math.min(236 / columns, 156 / rows, 34);
  const pen = new ScenePen(280, rows * cell + 28);
  const [left, top] = [(280 - columns * cell) / 2, 14];
  const [right, bottom] = [left + columns * cell, top + rows * cell];
  const full = Math.floor(shaded / rows);
  if (full) pen.path([[left, top], [left + full * cell, top], [left + full * cell, bottom], [left, bottom]], { closed: true, stroke: "none", fill: "accent" });
  if (shaded % rows) {
    const x = left + full * cell;
    pen.path([[x, top], [x + cell, top], [x + cell, top + (shaded % rows) * cell], [x, top + (shaded % rows) * cell]], { closed: true, stroke: "none", fill: "accent" });
  }
  for (let row = 1; row < rows; row += 1) pen.path([[left, top + row * cell], [right, top + row * cell]], { width: 1 });
  for (let column = 1; column < columns; column += 1) pen.path([[left + column * cell, top], [left + column * cell, bottom]], { width: 1 });
  pen.path([[left, top], [right, top], [right, bottom], [left, bottom]], { closed: true, width: 2 });
  for (let index = 0; countered && index < rows * columns; index += 1) {
    const [row, column] = [Math.floor(index / columns), index % columns];
    pen.circle(left + (column + 0.5) * cell, top + (row + 0.5) * cell, cell * 0.36, { stroke: "blue", fill: { tone: "blue", style: "solid" } });
  }
  return pen.done(alt);
}

export function baseTenBlocks(hundreds: number, tens: number, ones: number, alt: string) {
  const cell = hundreds ? 7 : 11;
  const width = hundreds * (10 * cell + 10) + tens * (cell + 5) + (ones ? 2 * (cell + 5) + 6 : 0);
  const pen = new ScenePen(280, 10 * cell + 32);
  let x = (280 - width) / 2;
  const block = (left: number, columns: number, rows: number, top: number, tone: SceneTone) => {
    for (let row = 1; row < rows; row += 1) pen.path([[left, top + row * cell], [left + columns * cell, top + row * cell]], { stroke: tone, width: 0.7 });
    for (let column = 1; column < columns; column += 1) pen.path([[left + column * cell, top], [left + column * cell, top + rows * cell]], { stroke: tone, width: 0.7 });
    pen.path([[left, top], [left + columns * cell, top], [left + columns * cell, top + rows * cell], [left, top + rows * cell]], { closed: true, stroke: tone, fill: tone, width: 1.4 });
  };
  for (let index = 0; index < hundreds; index += 1, x += 10 * cell + 10) block(x, 10, 10, 16, "green");
  for (let index = 0; index < tens; index += 1, x += cell + 5) block(x, 1, 10, 16, "blue");
  for (let index = 0; index < ones; index += 1) block(x + 6 + (index % 2) * (cell + 5), 1, 1, 16 + 9 * cell - Math.floor(index / 2) * (cell + 5), "orange");
  return pen.done(alt);
}

/** Equal-length bars cut into equal parts, one per fraction. */
export function fractionBars(bars: { parts: number; shaded: number; name?: string }[], alt: string) {
  const pen = new ScenePen(280, 20 + bars.length * 40);
  const left = bars.some((bar) => bar.name) ? 44 : 32;
  bars.forEach(({ parts, shaded, name }, index) => {
    const y = 14 + index * 40;
    const [width, tone] = [216, index % 2 ? "orange" : "accent"] as const;
    if (shaded) pen.path([[left, y], [left + (width * shaded) / parts, y], [left + (width * shaded) / parts, y + 28], [left, y + 28]], { closed: true, stroke: "none", fill: tone });
    for (let part = 1; part < parts; part += 1) pen.path([[left + (width * part) / parts, y], [left + (width * part) / parts, y + 28]], { width: 1.3 });
    pen.path([[left, y], [left + width, y], [left + width, y + 28], [left, y + 28]], { closed: true, width: 2 });
    if (name) pen.text(22, y + 14, name, { size: 13 });
  });
  return pen.done(alt);
}

/** Lengths drawn to one scale. `units` marks off each whole unit. */
export function lengthBars(bars: { length: number; name?: string; label?: string; tone?: SceneTone; units?: boolean; parts?: { length: number; label: string }[] }[], alt: string) {
  const named = bars.some((bar) => bar.name) ? 64 : 14;
  const scale = (266 - named) / Math.max(...bars.map((bar) => bar.length));
  const pen = new ScenePen(280, 22 + bars.length * 46);
  bars.forEach((bar, index) => {
    const y = 28 + index * 46;
    const tone = bar.tone ?? toneCycle[index % toneCycle.length];
    const right = named + bar.length * scale;
    pen.path([[named, y], [right, y], [right, y + 20], [named, y + 20]], { closed: true, stroke: tone, fill: tone, width: 2 });
    if (bar.units) for (let unit = 1; unit < bar.length; unit += 1) pen.path([[named + unit * scale, y], [named + unit * scale, y + 20]], { stroke: tone, width: 1.2 });
    let start = named;
    for (const part of bar.parts ?? []) {
      if (part.label) pen.text(start + (part.length * scale) / 2, y + 10, part.label, { size: 11 });
      start += part.length * scale;
      if (start < right - 1) pen.path([[start, y], [start, y + 20]], { stroke: tone, width: 2 });
    }
    if (bar.name) pen.text(6, y + 10, bar.name, { anchor: "start", size: 11 });
    if (bar.label) pen.text((named + right) / 2, y - 10, bar.label, { size: 11 });
  });
  return pen.done(alt);
}

/** Part–whole bond: the whole above its two parts. */
export function numberBond(whole: string, first: string, second: string, alt: string) {
  const pen = new ScenePen(280, 140);
  pen.path([[140, 36], [90, 104]]).path([[140, 36], [190, 104]]);
  for (const [x, y, text, tone] of [[140, 34, whole, "purple"], [90, 106, first, "blue"], [190, 106, second, "red"]] as const) {
    pen.circle(x, y, 22, { stroke: tone, width: 2.2, fill: "open" });
    pen.text(x, y, text, { size: 16 });
  }
  return pen.done(alt);
}

/** Analogue clock. Omit the time for a blank face. */
export function clock(time: [number, number] | null, alt: string) {
  const pen = new ScenePen(200, 200);
  pen.circle(100, 100, 88, { width: 3, fill: "open" });
  const spot = (minutes: number, r: number): XY => [100 + r * Math.sin(degrees(minutes * 6)), 100 - r * Math.cos(degrees(minutes * 6))];
  for (let minute = 0; minute < 60; minute += 1) pen.path([spot(minute, minute % 5 ? 84 : 80), spot(minute, 88)], { width: minute % 5 ? 0.9 : 2 });
  for (let hour = 1; hour <= 12; hour += 1) pen.text(...spot(hour * 5, 69), String(hour), { size: 15 });
  if (time) {
    const [hour, minute] = time;
    pen.path([[100, 100], spot((hour % 12) * 5 + minute / 12, 40)], { stroke: "red", width: 5 });
    pen.path([[100, 100], spot(minute, 62)], { stroke: "blue", width: 3.2 });
  }
  pen.circle(100, 100, 4, { fill: { tone: "main", style: "solid" } });
  return pen.done(alt);
}

// --- Probability ------------------------------------------------------------

export function venn(options: { overlap: boolean; single?: boolean; labels?: { a?: string; both?: string; b?: string }; names?: [string, string]; alt: string }) {
  const pen = new ScenePen(280, 160);
  pen.path([[12, 10], [268, 10], [268, 150], [12, 150]], { closed: true, stroke: "muted" });
  const [nameA, nameB] = options.names ?? ["A", "B"];
  const [a, b] = options.single ? [140, 0] : options.overlap ? [110, 170] : [84, 196];
  const r = 48;
  pen.circle(a, 86, r, { stroke: "blue", width: 2, fill: { tone: "blue", style: "soft" } });
  pen.text(a - 30, 28, nameA, { tone: "blue", size: 13 });
  if (!options.single) {
    pen.circle(b, 86, r, { stroke: "orange", width: 2, fill: { tone: "orange", style: "soft" } });
    pen.text(b + 30, 28, nameB, { tone: "orange", size: 13 });
  }
  if (options.labels?.a) pen.text(a - 20, 86, options.labels.a);
  if (options.labels?.both) pen.text(140, 86, options.labels.both);
  if (options.labels?.b) pen.text(b + 20, 86, options.labels.b);
  return pen.done(options.alt);
}

export function diceSumTable(alt: string) {
  const pen = new ScenePen(280, 200);
  const cell = 26;
  const [left, top] = [62, 34];
  pen.text(left + 3 * cell, 9, "First die", { size: 10 });
  pen.text(6, top + 3 * cell, "Second", { size: 10, anchor: "start" });
  pen.text(6, top + 3 * cell + 13, "die", { size: 10, anchor: "start" });
  for (let index = 0; index <= 6; index += 1) {
    pen.path([[left, top + index * cell], [left + 6 * cell, top + index * cell]], { width: 1, stroke: "muted" });
    pen.path([[left + index * cell, top], [left + index * cell, top + 6 * cell]], { width: 1, stroke: "muted" });
  }
  for (let first = 1; first <= 6; first += 1) {
    pen.text(left + (first - 0.5) * cell, top - 9, String(first), { tone: "blue" });
    pen.text(left - 9, top + (first - 0.5) * cell, String(first), { tone: "blue" });
    for (let second = 1; second <= 6; second += 1) pen.text(left + (first - 0.5) * cell, top + (second - 0.5) * cell, String(first + second), { size: 12 });
  }
  return pen.done(alt);
}

/** Two-way frequency table with row, column and grand totals worked out from the four cells. */
export function twoWayTable(rows: [string, string], columns: [string, string], cells: [[number, number], [number, number]], alt: string) {
  const pen = new ScenePen(280, 150);
  const [left, top, nameWidth, cellWidth, rowHeight] = [14, 14, 72, 60, 30];
  const edges = [left, left + nameWidth, left + nameWidth + cellWidth, left + nameWidth + 2 * cellWidth, left + nameWidth + 3 * cellWidth];
  for (let row = 0; row <= 4; row += 1) pen.path([[edges[0], top + row * rowHeight], [edges[4], top + row * rowHeight]], { width: row === 0 || row === 4 ? 2 : 1.2 });
  edges.forEach((x, index) => pen.path([[x, top], [x, top + 4 * rowHeight]], { width: index === 0 || index === 4 ? 2 : 1.2 }));
  const sums = cells.map(([first, second]) => first + second);
  const table = [
    ["", ...columns, "Total"],
    [rows[0], ...cells[0], sums[0]],
    [rows[1], ...cells[1], sums[1]],
    ["Total", cells[0][0] + cells[1][0], cells[0][1] + cells[1][1], sums[0] + sums[1]]
  ];
  table.forEach((line, row) =>
    line.forEach((value, column) => {
      const x = (edges[column] + edges[column + 1]) / 2;
      if (value !== "") pen.text(x, top + (row + 0.5) * rowHeight, String(value), { size: 11, tone: row === 0 || column === 0 ? "accent" : "main" });
    })
  );
  return pen.done(alt);
}
