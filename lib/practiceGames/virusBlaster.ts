// Rules for Virus Blaster: a virus grew in known steps, and the child undoes them.
// Undoing 3x + 2 = 14 in the game is solving it.

export type VirusOperation = "+" | "-" | "x" | "/";
export type VirusStep = { operation: VirusOperation; amount: number };
export type VirusRound = { start: number; growth: readonly VirusStep[]; ways: 1 | 2 };

export const virusMaxAmount = 12;

export const virusRounds: readonly VirusRound[] = [
  { start: 7, growth: [{ operation: "+", amount: 5 }], ways: 1 },
  { start: 5, growth: [{ operation: "x", amount: 4 }], ways: 1 },
  { start: 4, growth: [{ operation: "x", amount: 3 }, { operation: "+", amount: 2 }], ways: 1 },
  { start: 4, growth: [{ operation: "+", amount: 2 }, { operation: "x", amount: 3 }], ways: 2 },
  { start: 12, growth: [{ operation: "/", amount: 2 }, { operation: "+", amount: 3 }], ways: 1 },
  { start: 7, growth: [{ operation: "x", amount: 5 }, { operation: "-", amount: 3 }], ways: 1 }
];

const exact = (value: number, { operation, amount }: VirusStep) =>
  operation === "+" ? value + amount : operation === "-" ? value - amount : operation === "x" ? value * amount : value / amount;

/** Cells can't be cut, and a beam can't take away more than there are. */
export function virusAfter(value: number, step: VirusStep): number | null {
  const next = exact(value, step);
  return next >= 1 && Math.abs(next - Math.round(next)) < 1e-9 ? Math.round(next) : null;
}

export const virusSize = (round: number) => virusRounds[round].growth.reduce(exact, virusRounds[round].start);

export type VirusResult = {
  /** The size after each beam that worked. */
  sizes: number[];
  outcome:
    | "hit"
    /** Right for this virus by luck, but not the undoing of how it grew. */
    | "lucky"
    | "wrong-size"
    /** The beam would cut cells, or take away too many. */
    | "cannot-split" | "too-many";
  /** What the virus becomes if the answer grows the same way again. */
  check: number | null;
};

export function resolveVirusBeams(round: number, beams: readonly VirusStep[]): VirusResult {
  const { start, growth } = virusRounds[round];
  const sizes: number[] = [];
  let size = virusSize(round);
  for (const beam of beams) {
    const next = virusAfter(size, beam);
    if (next === null) return { sizes, outcome: beam.operation === "/" ? "cannot-split" : "too-many", check: null };
    sizes.push(size = next);
  }
  const check = growth.reduce(exact, size);
  if (size !== start) return { sizes, outcome: "wrong-size", check };
  // True undoing works for a virus of any size, so try some others.
  const undoes = [1, 2, 5, 10].every((other) => Math.abs([...growth, ...beams].reduce(exact, other) - other) < 1e-9);
  return { sizes, outcome: undoes ? "hit" : "lucky", check };
}

export function isVirusBeams(value: unknown): value is VirusStep[] {
  return Array.isArray(value) && value.length >= 1 && value.length <= 2 && value.every((beam) => {
    const { operation, amount } = (beam ?? {}) as Partial<VirusStep>;
    return ["+", "-", "x", "/"].includes(operation as string) && Number.isInteger(amount) && amount! >= 1 && amount! <= virusMaxAmount;
  });
}

export const virusWay = (beams: readonly VirusStep[]) => beams.map(({ operation, amount }) => `${operation}${amount}`).join(" ");
