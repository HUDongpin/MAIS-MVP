import assert from "node:assert/strict";
import test from "node:test";

import { configuredFunctionModel } from "./configuredVisualizationLabModel";
import { sliderBoundsForThreeDTemplate } from "./three/configuredThreeDControls";
import { buildMathSceneSpecForThreeDFamily } from "./three/manim/mathSceneRegistry";
import { buildThreeDStateSummary } from "./three/threeDSceneMath";
import { threeDFamilyIds, type ThreeDFamilyId } from "./three/threeDSceneTypes";
import { sceneControlsForFamily } from "./threeDSceneControls";
import type { VisualizationTemplateId } from "./visualizationTemplateIds";

/**
 * The 3D scene and the control panel beside it describe one state. Several
 * scenes used to invent their own numbers from the sliders (a different
 * parabola, 18 degrees per step instead of 15, a polar complex number unrelated
 * to Re and Im). Each test reads the plotted geometry back into math
 * coordinates and compares it with an independently written closed form.
 */

type Point = [number, number, number];

function sceneFor(familyId: ThreeDFamilyId, templateId: VisualizationTemplateId, value: number, comparison: number, mode = 0) {
  const scene = buildMathSceneSpecForThreeDFamily({
    accent: "#22d3ee",
    state: buildThreeDStateSummary({ comparison, familyId, mode, templateId, value })
  });
  assert.ok(scene, familyId);
  const { mathRange, worldRange } = scene.coordinateSpace;
  const toMath = (world: Point): Point =>
    (["x", "y", "z"] as const).map((axis, index) => {
      const [m0, m1] = mathRange[axis];
      const [w0, w1] = worldRange[axis];
      return m0 + ((world[index] - w0) * (m1 - m0)) / (w1 - w0);
    }) as Point;
  const object = (id: string) => {
    const found = scene.objects.find((candidate) => candidate.id === id);
    assert.ok(found, `${familyId} must contain ${id}`);
    return found as unknown as { from: Point; samples: Point[]; to: Point };
  };

  return {
    curve: (id: string) => object(id).samples.map(toMath),
    latex: scene.formulas[0].latex,
    scene,
    vector: (id: string) => ({ from: toMath(object(id).from), to: toMath(object(id).to) }),
    worldVector: (id: string) => object(id)
  };
}

const range = (min: number, max: number) => Array.from({ length: max - min + 1 }, (_, index) => min + index);
const close = (actual: number, expected: number, tolerance: number, message: string) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${message}: got ${actual}, expected ${expected}`);

function forEachState(templateId: VisualizationTemplateId, visit: (value: number, comparison: number) => void) {
  const bounds = sliderBoundsForThreeDTemplate(templateId);
  for (const value of range(bounds.valueMin, bounds.valueMax)) {
    for (const comparison of range(bounds.comparisonMin, bounds.comparisonMax)) visit(value, comparison);
  }
}

test("every scene has finite geometry and a defined formula at every slider position", () => {
  const templates: VisualizationTemplateId[] = ["vector-conic-3d/strategy-map", "complex-plane", "number-line"];
  for (const familyId of threeDFamilyIds) {
    for (const templateId of templates) {
      forEachState(templateId, (value, comparison) => {
        for (const mode of [0, 1, 2]) {
          const { scene } = sceneFor(familyId, templateId, value, comparison, mode);
          assert.doesNotMatch(scene.formulas[0].latex, /NaN|Infinity|undefined(?!;)/, `${familyId} ${value},${comparison},${mode}`);
          for (const object of scene.objects as unknown as Array<{ from?: Point; id: string; samples?: Point[] | Point[][]; to?: Point }>) {
            const numbers = [object.from, object.to, object.samples].flat(3).filter((entry) => entry !== undefined);
            assert.ok(numbers.every((entry) => Number.isFinite(entry)), `${familyId}/${object.id} at ${value},${comparison},${mode}`);
          }
        }
      });
    }
  }
});

test("function scenes plot the panel's function in every mode", () => {
  forEachState("function-graph", (value, comparison) => {
    const graph = sceneFor("three-function-graph", "function-graph", value, comparison);
    for (const [x, y] of graph.curve("function-curve")) {
      close(y, (value / 5) * x * x + comparison - 5, 0.05, `quadratic ${value},${comparison} at ${x}`);
    }
    const [y0, y1] = graph.scene.coordinateSpace.mathRange.y;
    assert.ok(graph.curve("function-curve").every(([, y]) => y >= y0 - 0.01 && y <= y1 + 0.01));

    const expected = [
      (x: number) => (value / 5) * x * x + comparison - 5,
      (x: number) => 0.8 * value * Math.sin(1.4 * x) + comparison - 5,
      (x: number) => 5 * Math.log((value / 5) * (x + 2.5) + 1) + comparison - 5,
      (x: number) => (value / 5) * 2 ** x + comparison - 5
    ];
    for (const mode of [0, 1, 2, 3]) {
      const family = sceneFor("three-function-family", "function-family", value, comparison, mode);
      for (const [x, y] of family.curve("primary-family-curve")) {
        close(y, expected[mode](x), 0.12, `family mode ${mode} ${value},${comparison} at ${x}`);
        close(configuredFunctionModel(value, comparison, mode).evaluate(x), expected[mode](x), 1e-9, "panel model");
      }
    }
  });
});

test("the function-graph sweep finishes on the learner's own coefficient", () => {
  const { scene } = sceneFor("three-function-graph", "function-graph", 7, 2);
  const sweep = scene.timeline.find((step) => step.type === "sweepParameter");
  assert.equal(sweep?.type === "sweepParameter" ? sweep.targetValue : null, 7);
});

test("the complex plane scene plots Re + Im i, its conjugate and its quarter turn to scale", () => {
  forEachState("complex-plane", (re, im) => {
    for (const mode of [0, 1, 2]) {
      const plane = sceneFor("three-complex-plane", "complex-plane", re, im, mode);
      const z = plane.vector("complex-vector").to;
      const image = plane.vector("product-vector").to;
      close(z[0], re, 0.02, "Re z");
      close(z[1], im, 0.02, "Im z");
      close(image[0], mode === 1 ? re : -im, 0.02, "Re image");
      close(image[1], mode === 1 ? -im : re, 0.02, "Im image");
      const orbitEnd = plane.curve("rotation-orbit").at(-1)!;
      close(orbitEnd[0], image[0], 0.03, "the orbit must end on the image");
      close(orbitEnd[1], image[1], 0.03, "the orbit must end on the image");
    }
  });
  const { mathRange, worldRange } = sceneFor("three-complex-plane", "complex-plane", 3, 4).scene.coordinateSpace;
  const unit = (axis: "x" | "y") => (worldRange[axis][1] - worldRange[axis][0]) / (mathRange[axis][1] - mathRange[axis][0]);
  close(unit("x"), unit("y"), 1e-9, "a quarter turn must look like 90 degrees");
});

test("angle, fraction, number-line, array and measurement scenes match the panel", () => {
  forEachState("angle-geometry", (value, comparison) => {
    const { from, to } = sceneFor("three-angle-geometry", "angle-geometry", value, comparison).worldVector("rotating-ray");
    close((Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI, value * 15, 0.2, "drawn angle A");
  });
  assert.match(sceneFor("three-angle-geometry", "angle-geometry", 6, 4).latex, /\\theta=90\^\\circ/);

  assert.match(sceneFor("three-fraction-slices", "fraction-bar", 5, 4).latex, /\\frac\{4\}\{6\}/);
  assert.match(sceneFor("three-fraction-slices", "fraction-bar", 3, 0).latex, /\\frac\{0\}\{4\}/);

  forEachState("number-line", (value, comparison) => {
    const ends = [[0, value], [value, value + comparison], [Math.min(value, comparison), Math.max(value, comparison)]];
    for (const mode of [0, 1, 2]) {
      const jump = sceneFor("three-number-line", "number-line", value, comparison, mode).curve("number-jump-path");
      close(jump[0][0], ends[mode][0], 0.02, `jump start, mode ${mode}`);
      close(jump.at(-1)![0], ends[mode][1], 0.02, `jump end, mode ${mode}`);
    }
  });

  assert.match(sceneFor("three-array-area-blocks", "array-area", 5, 4).latex, /A=4\\times5=20/);
  const measured = sceneFor("three-measurement-scale", "measurement-scale", 7, 3);
  close(measured.vector("measurement-vector").to[0], 7, 0.01, "object A");
  close(measured.curve("measurement-sweep-path").at(-1)![0], 3, 0.01, "object B");
});

test("the statistics scene centres on the panel mean and marks one standard deviation", () => {
  forEachState("statistics-distribution", (value, comparison) => {
    const stats = sceneFor("three-statistics-distribution", "statistics-distribution", value, comparison);
    const spread = stats.vector("spread-vector");
    close(stats.vector("mean-vector").to[0], value, 0.02, "mean");
    close(spread.from[0], value - comparison / 2, 0.02, "mean - s");
    close(spread.to[0], value + comparison / 2, 0.02, "mean + s");
    close(spread.to[1], Math.exp(-0.5), 0.01, "height of the curve at one s");
  });
});

test("coordinate scenes apply the panel's transformation to the panel's triangle", () => {
  const source = [[-2, -0.75], [-1, 0.9], [1, -0.75]];
  forEachState("coordinate-transform", (value, comparison) => {
    const image = [
      ([x, y]: number[]) => [x + value - 5, y + comparison - 5],
      ([x, y]: number[]) => [value - 5 - x, y],
      ([x, y]: number[]) => [x * (0.25 + value * 0.25), y * (0.25 + value * 0.25)]
    ];
    for (const mode of [0, 1, 2]) {
      const scene = sceneFor("three-coordinate-transform", "coordinate-transform", value, comparison, mode);
      const path = scene.curve("transform-path");
      const [x, y] = image[mode](source[0]);
      close(path.at(-1)![0], x, 0.03, `A' x, mode ${mode}`);
      close(path.at(-1)![1], y, 0.03, `A' y, mode ${mode}`);
    }
  });
});

test("vector scenes draw the panel vector, and the space line really meets its plane", () => {
  forEachState("vector-conic-3d/strategy-map", (value, comparison) => {
    const vector = sceneFor("three-vector-conic-strategy", "vector-conic-3d/strategy-map", value, comparison).vector("strategy-vector");
    close(vector.to[0], value - 5, 0.02, "x component");
    close(vector.to[1], comparison - 5, 0.02, "y component");

    const space = sceneFor("three-space-vectors-lines-planes", "vector-conic-3d/strategy-map", value, comparison);
    const normal = space.vector("normal-vector");
    const n = normal.to.map((entry, index) => entry - normal.from[index]);
    for (const point of space.curve("plane-boundary")) close(point.reduce((sum, entry, index) => sum + entry * n[index], 0), 0, 0.05, "plane is perpendicular to n");
    const heights = space.curve("space-line").map(([, y]) => y);
    assert.ok(Math.min(...heights) <= 0.02 && Math.max(...heights) >= -0.02, "the line must reach the plane");
  });

  forEachState("vector-conic-3d/strategy-map", (value, comparison) => {
    const ellipse = sceneFor("three-vector-conic-strategy", "vector-conic-3d/strategy-map", value, comparison, 1);
    const a = 52 + 8 * value;
    const b = 22 + 3 * comparison;
    for (const [x, y] of ellipse.curve("conic-locus")) close((x / a) ** 2 + (y / b) ** 2, 1, 0.02, "ellipse equation");
  });
});

test("the deep conic lies on both the cone and the plane, with a true focus", () => {
  forEachState("vector-conic-3d/strategy-map", (value, comparison) => {
    for (const mode of [0, 1, 2]) {
      const conic = sceneFor("three-conic-sections-deep", "vector-conic-3d/strategy-map", value, comparison, mode);
      const plane = conic.curve("slicing-plane");
      const [p, q] = [plane[0], plane.reduce((best, point) => (Math.abs(point[0] - plane[0][0]) > Math.abs(best[0] - plane[0][0]) ? point : best))];
      const slope = (q[1] - p[1]) / (q[0] - p[0]);
      const locus = conic.curve("conic-section-locus");
      for (const [x, y, z] of locus) {
        close(x * x + z * z, y * y, 0.06, `on the cone, mode ${mode}`);
        close(y, p[1] + slope * (x - p[0]), 0.03, `on the plane, mode ${mode}`);
      }
      if (mode === 0) assert.ok(slope < 1);
      if (mode === 1) close(slope, 1, 0.01, "parabola plane is parallel to a generator");
      if (mode === 2) assert.ok(slope > 1);
    }
    // Focus test on the ellipse: distances to the two foci add up to a constant.
    const ellipse = sceneFor("three-conic-sections-deep", "vector-conic-3d/strategy-map", value, comparison, 0);
    const { from: centre, to: focus } = ellipse.vector("focus-vector");
    const other = centre.map((entry, index) => 2 * entry - focus[index]) as Point;
    const distance = (u: Point, v: Point) => Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]);
    const sums = ellipse.curve("conic-section-locus").map((point) => distance(point, focus) + distance(point, other));
    assert.ok(Math.max(...sums) - Math.min(...sums) < 0.04, "focal sum must be constant");
  });
});

test("the optimization scene stops at the maximum on the constraint, normal to it", () => {
  forEachState("calculus-rate-area", (value, comparison) => {
    const scene = sceneFor("three-optimization-modeling", "calculus-rate-area", value, comparison);
    const constraint = scene.curve("constraint-curve");
    const best = Math.max(...constraint.map(([, height]) => height));
    const { from, to } = scene.vector("gradient-vector");
    close(from[1], best, 0.01, "optimum height");
    const slope = (constraint.at(-1)![2] - constraint[0][2]) / (constraint.at(-1)![0] - constraint[0][0]);
    close(to[0] - from[0] + slope * (to[2] - from[2]), 0, 0.02, "gradient must be normal to the constraint");
  });
});

test("the optimization dial shows the signed coefficient of the drawn dome", () => {
  for (const value of range(0, 10)) {
    // At comparison 5 the constraint is level, so the curve is a slice at fixed y.
    const curve = sceneFor("three-optimization-modeling", "calculus-rate-area", value, 5).curve("constraint-curve");
    const [a, b, c] = [curve[0], curve[Math.floor(curve.length / 2)], curve.at(-1)!];
    const slope = (p: Point, q: Point) => (q[1] - p[1]) / (q[0] - p[0]);
    const coefficient = (slope(b, c) - slope(a, b)) / (c[0] - a[0]);
    const shown = Number(sceneControlsForFamily("three-optimization-modeling", value, 5, 0)!.valueDisplay);
    close(shown, coefficient, 0.01, `x-squared coefficient at ${value}`);
  }
});

test("scenes assigned over a template name and print their own parameters", () => {
  const net = sceneControlsForFamily("three-solid-nets-folding", 5, 4, 0);
  assert.equal(net?.valueDisplay, "50 deg");
  assert.match(sceneFor("three-solid-nets-folding", "clock-money-data", 5, 4, 0).latex, /\\theta=50\^\\circ/);
  assert.match(sceneFor("three-solid-nets-folding", "clock-money-data", 5, 4, 2).latex, /\\theta=90\^\\circ/);

  const conic = sceneControlsForFamily("three-conic-sections-deep", 5, 5, 0);
  assert.equal(conic?.comparisonDisplay, "m=0.4");
  assert.deepEqual(conic?.modeLabels.map((label) => label.en), ["Ellipse", "Parabola", "Hyperbola"]);
  assert.match(sceneFor("three-conic-sections-deep", "vector-conic-3d/strategy-map", 5, 5, 0).latex, /0\.40x/);

  // Families that are the 3D form of their own template keep the template's names.
  for (const familyId of ["three-function-graph", "three-complex-plane", "three-number-line"] as const) {
    assert.equal(sceneControlsForFamily(familyId, 5, 4, 0), null);
  }
});

test("attention animations never move a plotted curve or point off its coordinates", () => {
  for (const familyId of threeDFamilyIds) {
    const { scene } = sceneFor(familyId, "function-graph", 5, 4);
    for (const plan of scene.animationPlans ?? []) {
      for (const operation of plan.operations) {
        if (operation.type !== "shift") continue;
        assert.deepEqual(operation.vector.slice(0, 2), [0, 0], `${familyId}/${plan.id} must keep x and y`);
      }
    }
  }
});

test("the capstone scenes plot the formulas they print", () => {
  forEachState("function-family", (value, comparison) => {
    const exam = sceneFor("three-exam-strategy-capstone", "function-family", value, comparison);
    const score = (value / 10) * (comparison / 10);
    for (const [c, s, t] of exam.curve("time-allocation-path")) close(s, c * (comparison / 10) * t, 0.005, "S = c a t");
    close(exam.vector("score-vector").to[1], score, 0.005, "score");
    close(exam.vector("risk-vector").to[1] - exam.vector("risk-vector").from[1], (value / 10) * (1 - comparison / 10), 0.005, "marks at risk");
    assert.ok(exam.latex.includes(`risk=c(1-a)=${Number(((value * (10 - comparison)) / 100).toFixed(2))}`), exam.latex);

    const crosswalk = sceneFor("three-curriculum-crosswalk-map", "vector-conic-3d/strategy-map", value, comparison);
    for (const [x, readiness] of crosswalk.curve("topic-bridge-path")) {
      close(readiness, value / 10 + (comparison / 20) * ((x + 1.7) / 3.4), 0.005, "readiness bridge");
    }
    const gap = crosswalk.vector("gap-vector");
    close(gap.to[1] - gap.from[1], comparison / 20, 0.005, "gap");
  });
});
