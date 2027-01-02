// Rules for Fishing Master: a net of rows and columns must hold the whole school exactly.

export type FishingNet = { rows: number; columns: number };
export type FishingRound = {
  fish: number;
  /** How the school swims before the throw: one `#` per fish. Never a rectangle, so it cannot give a net away. */
  school: readonly string[];
  ways: 1 | 2;
  /** The net already has this many rows. */
  rows?: number;
  /** Rows and columns must be equal. */
  square?: true;
  /** Meters of rope, which must go around the edge exactly. */
  rope?: number;
};
export type FishingOutcome = "hit" | "left-over" | "empty-holes" | "not-square" | "wrong-rope";

export const fishingMaxRows = 8;
export const fishingMaxColumns = 12;

export const fishingRounds: readonly FishingRound[] = [
  { fish: 12, ways: 1, school: ["##....", "##....", "##....", "######"] },
  { fish: 18, ways: 2, school: ["###...", "####..", "#####.", "######"] },
  { fish: 28, ways: 1, rows: 4, school: ["..####..", "########", "########", "..####..", "..####.."] },
  { fish: 11, ways: 1, school: [".###.", "#####", ".###."] },
  { fish: 36, ways: 1, square: true, school: ["#######", "#######", "##...##", "##...##", "#######", "#######"] },
  { fish: 24, ways: 1, rope: 20, school: ["##....##", "##....##", "########", "########"] }
];

export const ropeAround = ({ rows, columns }: FishingNet) => 2 * (rows + columns);

export function isFishingNet(value: unknown): value is FishingNet {
  const { rows, columns } = (value ?? {}) as Partial<FishingNet>;
  return Number.isInteger(rows) && Number.isInteger(columns)
    && rows! >= 1 && rows! <= fishingMaxRows && columns! >= 1 && columns! <= fishingMaxColumns;
}

export function fishingOutcome(round: number, net: FishingNet): FishingOutcome {
  const { fish, square, rope } = fishingRounds[round];
  const holes = net.rows * net.columns;
  if (holes < fish) return "left-over";
  if (holes > fish) return "empty-holes";
  if (square && net.rows !== net.columns) return "not-square";
  if (rope && ropeAround(net) !== rope) return "wrong-rope";
  return "hit";
}

/** 3 rows of 6 and 6 rows of 3 are one net, turned around. */
export const fishingWay = ({ rows, columns }: FishingNet) => `${Math.min(rows, columns)}x${Math.max(rows, columns)}`;
