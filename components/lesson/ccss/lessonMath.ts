/**
 * Small pure helpers shared by the CCSS lesson bodies, so that what a lesson
 * states stays true at every control setting: ties are named as ties, and a
 * rounded decimal is never written after an equals sign.
 */

const EPS = 1e-9;

/** Rounds half away from zero, without the binary half-rounding slips of `toFixed`. */
export function roundTo(value: number, places: number): number {
  const scale = 10 ** places;
  const rounded = (Math.sign(value) * Math.floor(Math.abs(value) * scale + 0.5 + EPS)) / scale;
  return rounded === 0 ? 0 : rounded;
}

/** True when `value` is exactly a decimal with at most `places` digits. */
export function isExactTo(value: number, places: number): boolean {
  const scaled = value * 10 ** places;
  return Math.abs(scaled - Math.round(scaled)) < EPS * Math.max(1, Math.abs(scaled));
}

/** "=" when the rounded decimal is the exact value, "≈" when it is not. */
export function relationTo(value: number, places: number): "=" | "≈" {
  return isExactTo(value, places) ? "=" : "≈";
}

/** The relation and the rounded decimal together: "= 0.5" or "≈ 0.33". */
export function equalsText(value: number, places: number): string {
  return `${relationTo(value, places)} ${roundTo(value, places)}`;
}

/** The rounded decimal, marked "≈" only when it is not exact: "0.5" or "≈ 0.33". */
export function approxText(value: number, places: number): string {
  return `${isExactTo(value, places) ? "" : "≈ "}${roundTo(value, places)}`;
}

export function gcd(a: number, b: number): number {
  return b === 0 ? Math.abs(a) : gcd(b, a % b);
}

/** The exact quotient of two integers in lowest terms: "4/3", "−1/2", "5". */
export function fractionText(num: number, den: number): string {
  const g = gcd(num, den) || 1;
  const n = Math.abs(num) / g, d = Math.abs(den) / g;
  const sign = num !== 0 && (num < 0) !== (den < 0) ? "−" : "";
  return d === 1 ? `${sign}${n}` : `${sign}${n}/${d}`;
}

/** A number written with a true minus sign. */
export function signed(value: number): string {
  return value < 0 ? `−${Math.abs(value)}` : `${value}`;
}

/** A number ready to be squared or multiplied: negatives keep their parentheses. */
export function factorText(value: number): string {
  return value < 0 ? `(−${Math.abs(value)})` : `${value}`;
}

/** Every index that shares the largest value, so a tie is never reported as one winner. */
export function indexesOfMax(values: readonly number[]): number[] {
  const max = Math.max(...values);
  return values.flatMap((value, index) => (value === max ? [index] : []));
}

/** "a", "a and b", "a, b, and c". */
export function joinNames(names: readonly string[]): string {
  if (names.length <= 2) return names.join(" and ");
  return `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`;
}

export type PlanePoint = { x: number; y: number };

/**
 * Places a figure given in ordinary coordinates (y up) inside an SVG box, using
 * one scale for both directions so angles and side ratios stay true.
 */
export function fitToBox(points: readonly PlanePoint[], box: { x: number; y: number; w: number; h: number }): PlanePoint[] {
  const xs = points.map((p) => p.x), ys = points.map((p) => p.y);
  const minX = Math.min(...xs), minY = Math.min(...ys);
  const width = Math.max(...xs) - minX, height = Math.max(...ys) - minY;
  const k = Math.min(box.w / width, box.h / height);
  const x0 = box.x + (box.w - width * k) / 2, yBase = box.y + box.h;
  const r2 = (n: number) => Math.round(n * 100) / 100;
  return points.map((p) => ({ x: r2(x0 + (p.x - minX) * k), y: r2(yBase - (p.y - minY) * k) }));
}
