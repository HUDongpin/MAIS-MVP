/**
 * The mathematical model behind `ConfiguredVisualizationLab`.
 *
 * These are pure functions of the two slider values and the mode index, kept out
 * of the client component so they can be executed by a test rather than only
 * grepped as source text. `ConfiguredVisualizationLab.tsx` compiles to `.jsx`
 * under `jsx: "preserve"`, so anything that needs a behavioural proof has to
 * live here.
 *
 * Slider bounds for each template are in `three/configuredThreeDControls.ts`;
 * every reachable slider position must produce a distinct, honest state.
 */
import { clamp, formatNumber } from "@/lib/math";

/** Value range the statistics mean dial addresses. */
export const statisticsValueRange = {
  xMax: 10,
  xMin: 0
};

/** Plot geometry the coordinate-transform model maps its points through. */
export const coordinateTransformGeometry = {
  origin: { x: 320, y: 200 },
  xScale: 32,
  yScale: 21
};

/** Both the SVG area strips and the 3D accumulation use this lower limit. */
export const calculusAreaLowerLimit = -3.6;

/** The probe slider spans comparisons 1..9, corresponding to x = -3.2..3.2. */
export function calculusProbeX(comparison: number) {
  return (comparison - 5) / 1.25;
}

export function trigState(value: number, comparison: number, mode: number) {
  const phase = mode * (Math.PI / 4);
  const theta = ((value - 1) / 8) * Math.PI * 2 + phase;
  const thetaDegrees = (((value - 1) / 8) * 360 + mode * 45) % 360;

  return {
    // Tenths over a 1..10 slider: every reachable amplitude is exact at one
    // decimal place and A = 1 is reachable. The former `comparison / 9` made 8
    // of 9 amplitudes repeating decimals that were displayed rounded ("A =
    // 0.11") while the curve was plotted from the unrounded value.
    amplitude: clamp(comparison / 10, 0.1, 1),
    phase,
    theta,
    thetaDegrees
  };
}

export function fractionState(value: number, comparison: number) {
  const denominator = clamp(Math.round(value + 1), 2, 10);
  const numerator = clamp(Math.round(comparison), 0, denominator);

  return {
    denominator,
    equivalentDenominator: denominator * 2,
    equivalentNumerator: numerator * 2,
    numerator,
    value: numerator / denominator,
    zeroFraction: numerator === 0
  };
}

/**
 * Three place columns from two dials: the value slider carries the hundreds and
 * tens digits as one 0..99 reading (34 -> 3 hundreds, 4 tens) and the comparison
 * slider carries the ones.
 *
 * The model used to be `tens * 10 + ones` with both digits clamped to 0..9, so
 * its maximum was 99 even for grade 2 and later three-digit lessons. The
 * component applies grade-specific slider bounds, keeping K and P1 within
 * their taught ranges while letting P2 and later reach hundreds.
 */
export function baseTenState(value: number, comparison: number) {
  const placeReading = clamp(Math.round(value), 0, 99);
  const hundreds = Math.floor(placeReading / 10);
  const tens = placeReading % 10;
  const ones = clamp(Math.round(comparison), 0, 9);

  return {
    hundreds,
    ones,
    placeReading,
    tens,
    total: hundreds * 100 + tens * 10 + ones,
    zeroHundreds: hundreds === 0,
    zeroOnes: ones === 0,
    zeroTens: tens === 0,
    zeroTotal: hundreds === 0 && tens === 0 && ones === 0
  };
}

// 15 degrees per step over a 0..12 slider reaches every angle school geometry is
// built on — 30, 45, 60, 90, 120, 135, 150 — and still lands exactly on 0 and
// 180. The previous 18-degree step could express none of 30/45/60.
export const angleGeometryStepDegrees = 15;

export function angleGeometryState(value: number, comparison: number) {
  const angleA = clamp(Math.round(value) * angleGeometryStepDegrees, 0, 180);
  const angleB = clamp(Math.round(comparison) * angleGeometryStepDegrees, 0, 180);
  const sum = angleA + angleB;

  return {
    angleA,
    angleB,
    complementary: sum === 90,
    difference: Math.abs(angleA - angleB),
    sum,
    supplementary: sum === 180
  };
}

export function probabilityState(value: number, comparison: number) {
  const success = clamp(Math.round(value), 0, 9);
  const failure = clamp(Math.round(comparison), 0, 9);
  const trials = success + failure;
  const probabilityDefined = trials > 0;
  const probability = probabilityDefined ? success / trials : 0;

  return {
    failure,
    probability,
    probabilityDefined,
    success,
    trials
  };
}

export function statisticsState(value: number, comparison: number) {
  const mean = clamp(Math.round(value), statisticsValueRange.xMin, statisticsValueRange.xMax);
  const spread = clamp(comparison / 2, 0.5, 4.5);

  return {
    mean,
    spread
  };
}

export function coordinateTransformState(value: number, comparison: number, mode: number) {
  const origin = coordinateTransformGeometry.origin;
  const scale = { x: coordinateTransformGeometry.xScale, y: coordinateTransformGeometry.yScale };
  const dx = value - 5;
  // Every slider position must be a distinct state. `comparison` spans 0..10, so
  // dy spans -5..+5; the former clamp to +/-3 made 6 of 11 positions duplicates
  // while the thumb kept moving. Points that leave the grid are already handled
  // by clampPointToDiagramBounds plus an explicit overflow indicator.
  const dy = comparison - 5;
  const reflectionLineX = (value - 5) / 2;
  // Quarter steps over 0..10 give 11 distinct scale factors (0.25 .. 2.75) and
  // land exactly on k = 1 at value = 3. The former `clamp(value / 5, 0.2, 1.8)`
  // collapsed values 0/1 onto 0.2 and 9/10 onto 1.8.
  const dilationScale = 0.25 + Math.round(clamp(value, 0, 10)) * 0.25;
  const source = [
    { label: "A", x: -2, y: -0.75 },
    { label: "B", x: -1, y: 0.9 },
    { label: "C", x: 1, y: -0.75 }
  ];
  // Each mode is the transformation it is named after, and nothing else.
  // A reflection in x = L fixes every point of that line, and a dilation of
  // factor k about the origin fixes the origin; the vertical shift that used to
  // be added here broke both defining properties (and turned k = 1 into a pure
  // translation still labelled "Dilation"). The vertical slider is disabled in
  // these two modes because the transformation genuinely has one parameter.
  const transformPoint = (point: { x: number; y: number }) => {
    if (mode === 0) return { x: point.x + dx, y: point.y + dy };
    if (mode === 1) return { x: 2 * reflectionLineX - point.x, y: point.y };
    return { x: point.x * dilationScale, y: point.y * dilationScale };
  };
  const toSvg = (point: { x: number; y: number }) => ({
    x: origin.x + point.x * scale.x,
    y: origin.y - point.y * scale.y
  });

  return {
    dilationScale,
    dx,
    dy,
    origin,
    reflectionLineX,
    scale,
    source,
    sourceSvg: source.map(toSvg),
    transformed: source.map(transformPoint),
    // Exposed so a test can assert the defining property of each transformation
    // on points of its own (the mirror line, the centre of dilation) rather than
    // only on the three triangle vertices.
    transformPoint,
    transformedSvg: source.map((point) => toSvg(transformPoint(point)))
  };
}

export type ConfiguredFunctionModeKey = "quadratic" | "wave" | "log-growth" | "exponential";

/** The x-window of the function plots; the log-growth model is anchored to its left edge. */
export const configuredFunctionDomain = { xMax: 2.5, xMin: -2.5 };

/** "+ 3", "- 3" — a signed term to append after another one. */
export function signedFormulaTerm(value: number, decimals = 0) {
  return `${value >= 0 ? "+" : "-"} ${formatNumber(Math.abs(value), decimals)}`;
}

/**
 * The one function model behind the 2D plot, the slider read-outs and the 3D
 * scene. Every coefficient is a whole number of fifths, so the coefficient that
 * is printed is exactly the coefficient that is plotted; the former value / 6
 * printed "0.83x^2" beside a curve drawn with 5/6.
 */
export function configuredFunctionModel(value: number, comparison: number, mode: number) {
  const verticalShift = comparison - 5;
  const shift = signedFormulaTerm(verticalShift);
  const modeKey: ConfiguredFunctionModeKey =
    mode === 0 ? "quadratic" : mode === 1 ? "wave" : mode === 3 ? "exponential" : "log-growth";
  const scaleParameter = mode === 1 ? (value * 4) / 5 : value / 5;
  const scale = formatNumber(scaleParameter, 1);
  const { xMin } = configuredFunctionDomain;

  if (modeKey === "quadratic") {
    return {
      evaluate: (x: number) => scaleParameter * x * x + verticalShift,
      formula: `y = ${scale === "1" ? "" : scale}x^2 ${shift}`,
      modeKey,
      scaleParameter,
      scaleSymbol: "a",
      verticalShift
    };
  }
  if (modeKey === "wave") {
    return {
      evaluate: (x: number) => scaleParameter * Math.sin(1.4 * x) + verticalShift,
      formula: `y = ${scale} sin(1.4x) ${shift}`,
      modeKey,
      scaleParameter,
      scaleSymbol: "A",
      verticalShift
    };
  }
  if (modeKey === "exponential") {
    return {
      evaluate: (x: number) => scaleParameter * Math.pow(2, x) + verticalShift,
      formula: `y = ${scale}·2^x ${shift}`,
      modeKey,
      scaleParameter,
      scaleSymbol: "k",
      verticalShift
    };
  }
  return {
    evaluate: (x: number) => 5 * Math.log(scaleParameter * (x - xMin) + 1) + verticalShift,
    formula: `y = 5 ln(${scale === "1" ? "" : scale}(x + 2.5) + 1) ${shift}`,
    modeKey,
    scaleParameter,
    scaleSymbol: "k",
    verticalShift
  };
}

/** Start and end of the number-line jump for the Count, Add and Compare modes. */
export function numberLineRange(value: number, comparison: number, mode: number) {
  const start = mode === 0 ? 0 : mode === 1 ? value : Math.min(value, comparison);
  const end = mode === 0 ? value : mode === 1 ? value + comparison : Math.max(value, comparison);

  return { end: clamp(end, 0, 18), start: clamp(start, 0, 18) };
}

export function arrayAreaCounts(value: number, comparison: number) {
  const columns = clamp(Math.round(value), 0, 9);
  const rows = clamp(Math.round(comparison), 0, 9);

  return { area: rows * columns, columns, rows };
}

export function measurementUnits(value: number, comparison: number) {
  const objectAUnits = clamp(Math.round(value), 0, 9);
  const objectBUnits = clamp(Math.round(comparison), 0, 9);

  return { difference: Math.abs(objectAUnits - objectBUnits), objectAUnits, objectBUnits };
}

export function equationBalanceSides(value: number, comparison: number) {
  const leftValue = clamp(Math.round(value), 0, 9);
  const rightValue = clamp(Math.round(comparison), 0, 9);

  return { difference: leftValue - rightValue, leftValue, rightValue };
}

/** A whole number is printed exactly; any other root as "√41 ≈ 6.4". */
export function squareRootLabel(squared: number, decimals = 2) {
  const root = Math.sqrt(squared);
  if (Number.isInteger(root)) return `${root}`;
  return `√${formatNumber(squared, 0)} ≈ ${formatNumber(root, decimals)}`;
}

/** "=" or "≈" for a rendered decimal; 0.4 * 0.7 is exactly 0.28 despite binary noise. */
export function relationTo(value: number, rendered: string) {
  return Math.abs(value - Number(rendered)) < 1e-9 ? "=" : "≈";
}

/** "= 2.5" when the rendered decimal is exact, "≈ 2.57" when it was rounded. */
export function relationAndNumber(value: number, decimals = 2) {
  const rendered = formatNumber(value, decimals);
  return `${relationTo(value, rendered)} ${rendered}`;
}

export function rightTriangleSides(value: number, comparison: number) {
  const legA = clamp(Math.round(value), 1, 9);
  const legB = clamp(Math.round(comparison), 1, 9);
  const hypotenuseSquared = legA * legA + legB * legB;

  return {
    hypotenuse: Math.sqrt(hypotenuseSquared),
    hypotenuseLabel: squareRootLabel(hypotenuseSquared),
    hypotenuseSquared,
    legA,
    legB
  };
}

/** Money accrues at 12 per hour, so each 5-minute step is worth exactly 1. */
export const clockMoneyHourlyRate = 12;

export function clockMoneyValue(value: number, comparison: number) {
  const hour = clamp(Math.round(value), 1, 12);
  const minuteStep = clamp(Math.round(comparison), 0, 11);
  const minute = minuteStep * 5;
  const total = hour * clockMoneyHourlyRate + (minute * clockMoneyHourlyRate) / 60;

  return { hour, minute, minuteStep, onesCoins: total % 10, tensCoins: Math.floor(total / 10), total };
}

export function vectorComponents(value: number, comparison: number) {
  const x = value - 5;
  const y = comparison - 5;
  const zero = x === 0 && y === 0;

  return {
    // The zero vector has no direction, so it must not be reported as 0 degrees.
    angleDegrees: zero ? null : ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360,
    magnitude: Math.hypot(x, y),
    magnitudeLabel: squareRootLabel(x * x + y * y),
    x,
    y
  };
}

/** Each dial drives its own axis: a = 52..132 never drops below b = 22..52. */
export function ellipseAxes(value: number, comparison: number) {
  const semiMajor = 52 + value * 8;
  const semiMinor = 22 + comparison * 3;

  return { focalDistance: Math.sqrt(semiMajor ** 2 - semiMinor ** 2), semiMajor, semiMinor };
}

/** Normal density divided by its own peak, so 1 is the height above the mean. */
export function relativeNormalDensity(x: number, mean: number, spread: number) {
  return Math.exp(-(((x - mean) / spread) ** 2) / 2);
}

/** f(x) = (a/2)x^2 + 0.35, so f'(x) = ax and a is the constant second derivative. */
export function calculusModel(value: number, comparison: number) {
  const a = value / 10;

  return {
    a,
    f: (x: number) => (a * x * x) / 2 + 0.35,
    slope: (x: number) => a * x,
    x0: calculusProbeX(comparison)
  };
}
