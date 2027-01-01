// Rules for Adventure Island: walk across, then up or down, and dig at a point on the map.

export type IslandSpot = { x: number; y: number };
export type IslandClue = "shown" | "numbers" | "halfway" | "mirror" | "same-row";
export type IslandRound = {
  /** Maps with negative numbers put the camp in the middle. */
  map: { left: number; right: number; down: number; up: number };
  clue: IslandClue;
  treasures: readonly IslandSpot[];
  /** Palms or a totem that the clue talks about. */
  landmarks: readonly IslandSpot[];
  /** For "same-row": how many steps the treasure is from the totem. */
  steps?: number;
};

const corner = { left: 0, right: 9, down: 0, up: 6 };
const middle = { left: -6, right: 6, down: -4, up: 4 };

export const islandRounds: readonly IslandRound[] = [
  { map: corner, clue: "shown", treasures: [{ x: 4, y: 3 }], landmarks: [] },
  { map: corner, clue: "numbers", treasures: [{ x: 2, y: 5 }], landmarks: [] },
  { map: corner, clue: "halfway", treasures: [{ x: 5, y: 3 }], landmarks: [{ x: 2, y: 5 }, { x: 8, y: 1 }] },
  { map: middle, clue: "numbers", treasures: [{ x: -4, y: 2 }], landmarks: [] },
  { map: middle, clue: "mirror", treasures: [{ x: -3, y: -2 }], landmarks: [{ x: 3, y: -2 }] },
  { map: middle, clue: "same-row", treasures: [{ x: 3, y: 2 }, { x: -5, y: 2 }], landmarks: [{ x: -1, y: 2 }], steps: 4 }
];

export type IslandOutcome =
  | "hit"
  /** Across and up were swapped. */
  | "swapped"
  /** The right number of steps, but the wrong side of the camp. */
  | "wrong-side"
  | "off-row"
  | "off";

export const islandWay = ({ x, y }: IslandSpot) => `${x},${y}`;
const same = (a: IslandSpot, b: IslandSpot) => a.x === b.x && a.y === b.y;

export function isIslandSpot(value: unknown): value is IslandSpot {
  const { x, y } = (value ?? {}) as Partial<IslandSpot>;
  return Number.isInteger(x) && Number.isInteger(y) && Math.abs(x!) <= 9 && Math.abs(y!) <= 6;
}

export function islandOutcome(round: number, spot: IslandSpot): IslandOutcome {
  const { clue, treasures, landmarks } = islandRounds[round];
  if (treasures.some((treasure) => same(treasure, spot))) return "hit";
  const [treasure] = treasures;
  if (clue === "numbers") {
    if (spot.x === treasure.y && spot.y === treasure.x) return "swapped";
    if (Math.abs(spot.x) === Math.abs(treasure.x) && Math.abs(spot.y) === Math.abs(treasure.y)) return "wrong-side";
  }
  if ((clue === "mirror" || clue === "same-row") && spot.y !== landmarks[0].y) return "off-row";
  return "off";
}

/** Every treasure on the island, named by its place. No two rounds share one. */
export const adventureIslandFinds = islandRounds.flatMap(({ treasures }) => treasures.map(islandWay));
