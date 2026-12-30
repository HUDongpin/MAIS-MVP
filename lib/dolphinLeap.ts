// Rules for Dolphin Leap, shared by the game and the server. The server keeps
// the leaps a child made and works out finished rounds itself.

export type DolphinLeapFraction = readonly [numerator: number, denominator: number];

export type DolphinLeapRound = {
  target: DolphinLeapFraction;
  /** Where the number line ends: 1 or 2 wholes. */
  wholes: 1 | 2;
  /** How many different ways the child must land here. Each way feeds one fish. */
  ways: 1 | 2;
  /** The fish shows "?" until it is eaten. */
  mystery?: true;
};

export const dolphinLeapRounds: readonly DolphinLeapRound[] = [
  { target: [3, 4], wholes: 1, ways: 1 },
  { target: [2, 3], wholes: 1, ways: 1 },
  { target: [1, 2], wholes: 1, ways: 2 },
  { target: [5, 4], wholes: 2, ways: 1 },
  { target: [2, 5], wholes: 1, ways: 1, mystery: true },
  { target: [4, 3], wholes: 2, ways: 2 }
];

export const dolphinLeapMaxParts = 12;
/** How many recent leaps are kept for the grown-up. */
export const dolphinLeapRecentLimit = 40;
export const dolphinLeapMaxLeapsPerSave = 40;

export type DolphinLeapOutcome = "hit" | "before" | "past";
export type DolphinLeapLeap = { round: number; jumps: number; parts: number };
export type DolphinLeapProgress = {
  completedRounds: number[];
  /** For each round, the numbers of parts that have reached the fish. */
  foundParts: number[][];
  recentLeaps: DolphinLeapLeap[];
};

export function isDolphinLeapLeap(value: unknown): value is DolphinLeapLeap {
  if (typeof value !== "object" || value === null) return false;
  const { round, jumps, parts } = value as Record<string, unknown>;
  if (!Number.isInteger(round) || !Number.isInteger(jumps) || !Number.isInteger(parts)) return false;
  const definition = dolphinLeapRounds[round as number];
  return Boolean(definition)
    && (parts as number) >= 1
    && (parts as number) <= dolphinLeapMaxParts
    && (jumps as number) >= 1
    && (jumps as number) <= (parts as number) * definition.wholes;
}

/** Compares with whole numbers, so 2/6 and 1/3 are exactly equal. */
export function dolphinLeapOutcome({ round, jumps, parts }: DolphinLeapLeap): DolphinLeapOutcome {
  const [numerator, denominator] = dolphinLeapRounds[round].target;
  const difference = jumps * denominator - numerator * parts;
  return difference === 0 ? "hit" : difference > 0 ? "past" : "before";
}

/** True when a mark sits on the fish, so only the number of jumps is wrong. */
export function dolphinLeapMarksReachFish(round: number, parts: number) {
  const [numerator, denominator] = dolphinLeapRounds[round].target;
  return (numerator * parts) % denominator === 0;
}

export function isDolphinLeapRoundComplete(round: number, foundParts: readonly number[]) {
  const definition = dolphinLeapRounds[round];
  return Boolean(definition) && new Set(foundParts).size >= definition.ways;
}
