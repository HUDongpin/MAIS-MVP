// Rules for Math Match Quest: link touching tiles that add up, or multiply, to the target.

export type MatchOperation = "+" | "x";
/** A whole number, or a fraction counted in eighths when the round uses them. */
export type MatchRound = {
  target: number;
  tiles: readonly number[];
  ways: 2 | 3;
  /** "either": the child chooses, and must find one way with each. */
  operation: MatchOperation | "either";
  /** Tiles and target are this many parts of a whole. */
  parts?: number;
};
export type MatchLink = { values: number[]; operation: MatchOperation };
export type MatchOutcome = "hit" | "under" | "over";

export const matchColumns = 5;
export const matchRows = 4;
export const matchCells = matchColumns * matchRows;
export const matchMaxLink = 5;

export const matchRounds: readonly MatchRound[] = [
  { target: 10, tiles: [1, 2, 3, 4, 5, 6, 7, 8, 9], ways: 3, operation: "+" },
  { target: 50, tiles: [5, 10, 15, 20, 25, 30, 35, 40], ways: 3, operation: "+" },
  { target: 24, tiles: [2, 3, 4, 6, 8, 12], ways: 3, operation: "x" },
  { target: 36, tiles: [2, 3, 4, 6, 9, 12], ways: 3, operation: "x" },
  { target: 8, tiles: [1, 2, 3, 4, 5, 6], ways: 3, operation: "+", parts: 8 },
  { target: 12, tiles: [2, 3, 4, 5, 6, 7, 8], ways: 2, operation: "either" }
];

export const matchResult = ({ values, operation }: MatchLink) =>
  values.reduce((total, value) => (operation === "+" ? total + value : total * value));

export function matchOutcome(round: number, link: MatchLink): MatchOutcome {
  const result = matchResult(link);
  return result === matchRounds[round].target ? "hit" : result < matchRounds[round].target ? "under" : "over";
}

/** The same tiles in another order are the same way. With a choice of sign, the sign is the way. */
export function matchWay(round: number, { values, operation }: MatchLink) {
  return matchRounds[round].operation === "either" ? operation : [...values].sort((a, b) => b - a).join(" ");
}

export function isMatchLink(value: unknown): value is MatchLink {
  const { values, operation } = (value ?? {}) as Partial<MatchLink>;
  return (operation === "+" || operation === "x") && Array.isArray(values)
    && values.length >= 2 && values.length <= matchMaxLink && values.every((tile) => Number.isInteger(tile) && tile >= 1 && tile <= 99);
}

export function matchNeighbors(cell: number): number[] {
  const column = cell % matchColumns;
  return [
    ...(column > 0 ? [cell - 1] : []),
    ...(column < matchColumns - 1 ? [cell + 1] : []),
    ...(cell >= matchColumns ? [cell - matchColumns] : []),
    ...(cell < matchCells - matchColumns ? [cell + matchColumns] : [])
  ];
}

/** A tile can join if it touches any linked tile. */
export const canJoinLink = (link: readonly number[], cell: number) =>
  !link.length || (!link.includes(cell) && link.length < matchMaxLink && matchNeighbors(cell).some((next) => link.includes(next)));

/** Finds linked tiles that make the target in a way not found yet. */
export function findMatch(round: number, board: readonly number[], found: readonly string[]): number[] | null {
  const { operation, target } = matchRounds[round];
  const operations: MatchOperation[] = operation === "either" ? ["+", "x"] : [operation];
  for (const sign of operations) {
    const seen = new Set<string>();
    const search = (link: number[]): number[] | null => {
      const key = [...link].sort((a, b) => a - b).join();
      if (seen.has(key)) return null;
      seen.add(key);
      const tiles = { values: link.map((cell) => board[cell]), operation: sign };
      const result = matchResult(tiles);
      if (link.length > 1 && result === target && !found.includes(matchWay(round, tiles))) return link;
      // Every tile is at least 1, so a link that has reached the target never comes back down.
      if (result >= target) return null;
      for (const cell of new Set(link.flatMap(matchNeighbors))) {
        const match = canJoinLink(link, cell) ? search([...link, cell]) : null;
        if (match) return match;
      }
      return null;
    };
    for (let cell = 0; cell < matchCells; cell += 1) {
      const match = search([cell]);
      if (match) return match;
    }
  }
  return null;
}

/** Fills empty cells so that a new way can always be found. */
function fillBoard(round: number, board: readonly (number | null)[], found: readonly string[], random: () => number): number[] {
  const { tiles, ways } = matchRounds[round];
  const draw = () => board.map((tile) => tile ?? tiles[Math.floor(random() * tiles.length)]);
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const filled = draw();
    if (found.length >= ways || findMatch(round, filled, found)) return filled;
  }
  // Almost never needed: deal the whole board again.
  return fillBoard(round, board.map(() => null), found, random);
}

export const dealMatchBoard = (round: number, found: readonly string[], random: () => number) =>
  fillBoard(round, Array.from({ length: matchCells }, () => null), found, random);

/** Matched tiles pop, the tiles above fall, and new ones drop in at the top. */
export function dropMatchTiles(round: number, board: readonly number[], popped: readonly number[], found: readonly string[], random: () => number): number[] {
  const next: (number | null)[] = Array.from({ length: matchCells }, () => null);
  for (let column = 0; column < matchColumns; column += 1) {
    let to = matchCells - matchColumns + column;
    for (let cell = to; cell >= 0; cell -= matchColumns) {
      if (popped.includes(cell)) continue;
      next[to] = board[cell];
      to -= matchColumns;
    }
  }
  return fillBoard(round, next, found, random);
}
