// What a child has finished in one game, kept apart from React so it can be tested.

export type GameRules<M> = {
  id: string;
  /** For each round, how many different ways the child must find. */
  ways: readonly number[];
  isMove: (value: unknown) => value is M;
};
export type LoggedMove<M> = { round: number; move: M; hit: boolean };
export type GameProgress<M> = {
  done: number[];
  /** For each round, the ways found so far. An unfinished round keeps them. */
  ways: string[][];
  log: LoggedMove<M>[];
};

/** How many recent moves are kept for the grown-up. */
export const gameLogLimit = 40;

export const emptyProgress = <M>(rules: GameRules<M>): GameProgress<M> => ({
  done: [], ways: rules.ways.map(() => []), log: []
});

/** Reads saved progress. Anything damaged or unknown is dropped. */
export function readProgress<M>(rules: GameRules<M>, stored: string | null): GameProgress<M> {
  let value: Partial<GameProgress<unknown>> | null = null;
  try {
    value = JSON.parse(stored ?? "null") as Partial<GameProgress<unknown>> | null;
  } catch {
    // Damaged progress starts again.
  }
  const list = (items: unknown): unknown[] => (Array.isArray(items) ? items : []);
  const done = rules.ways.flatMap((_, round) => (list(value?.done).includes(round) ? [round] : []));
  return {
    done,
    ways: rules.ways.map((needed, round) => done.includes(round) ? [] :
      [...new Set(list(list(value?.ways)[round]).filter((way): way is string => typeof way === "string"))].slice(0, needed - 1)),
    log: list(value?.log).filter((entry): entry is LoggedMove<M> => {
      const { round, move, hit } = (entry ?? {}) as Partial<LoggedMove<unknown>>;
      return Number.isInteger(round) && rules.ways[round as number] !== undefined && typeof hit === "boolean" && rules.isMove(move);
    }).slice(-gameLogLimit)
  };
}

/** A finished round stays finished, even when the child plays the game again. */
export function mergeProgress<M>(stored: GameProgress<M>, next: GameProgress<M>): GameProgress<M> {
  const done = [...new Set([...stored.done, ...next.done])].sort((a, b) => a - b);
  return { ...next, done, ways: next.ways.map((ways, round) => (done.includes(round) ? [] : ways)) };
}

/** Opening a finished round lets the child play it from the start. */
export function openRoundProgress<M>(progress: GameProgress<M>, round: number): GameProgress<M> {
  return progress.done.includes(round)
    ? { ...progress, ways: progress.ways.map((ways, index) => (index === round ? [] : ways)) }
    : progress;
}

export function settleMove<M>(rules: GameRules<M>, progress: GameProgress<M>, round: number, move: M, way: string | null) {
  const found = progress.ways[round];
  const repeated = way !== null && found.includes(way);
  const fresh = way !== null && !repeated;
  const ways = fresh ? [...found, way] : found;
  const roundDone = ways.length >= rules.ways[round];
  return {
    fresh,
    repeated,
    roundDone,
    left: Math.max(0, rules.ways[round] - ways.length),
    next: {
      done: roundDone && !progress.done.includes(round) ? [...progress.done, round] : progress.done,
      ways: progress.ways.map((current, index) => (index === round ? ways : current)),
      log: [...progress.log, { round, move, hit: way !== null }].slice(-gameLogLimit)
    } satisfies GameProgress<M>
  };
}
