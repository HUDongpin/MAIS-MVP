// Winning moves wait here, on the device, until the server has paid for them.
// The server pays for each find once, so sending a move twice is harmless.
import {
  findForMove, rewardCollection, rewardMaxMoves,
  type RewardAward, type RewardGame, type RewardMove, type RewardResult
} from "@/lib/practiceGames/rewards";

export type RewardSendResult = RewardResult | "retry" | "signed-out";
export type RewardQueueState = {
  collection?: string[];
  awards?: RewardAward[];
  problem: "none" | "retry" | "signed-out";
  /** True when every waiting win is written to the device. */
  safe: boolean;
};

/** Wins kept by find. Each has its own place, so two open tabs can never overwrite each other. */
export type RewardShelf = {
  read: () => Map<string, RewardMove>;
  /** False when the device refuses to store it. */
  put: (find: string, move: RewardMove) => boolean;
  remove: (find: string) => void;
};

function readMove(game: RewardGame, value: unknown): [string, RewardMove] | null {
  if (typeof value !== "object" || value === null) return null;
  const find = findForMove(game, value as RewardMove);
  return find === null ? null : [find, value as RewardMove];
}

export function deviceShelf(game: RewardGame, studentId: string, storage: () => Pick<Storage, "getItem" | "setItem" | "removeItem">): RewardShelf {
  const keyFor = (find: string) => `mais-practice-game-reward:${game}:${studentId}:${find}`;
  const parse = (stored: string | null): unknown => {
    try {
      return JSON.parse(stored ?? "null");
    } catch {
      return null;
    }
  };
  const put = (find: string, move: RewardMove) => {
    try {
      storage().setItem(keyFor(find), JSON.stringify(move));
      return true;
    } catch {
      return false;
    }
  };
  /** The first version kept every win in one list. Any still waiting there are moved over. */
  const moveOldList = () => {
    const oldKey = `mais-practice-game-rewards:${game}:${studentId}`;
    const old = storage().getItem(oldKey);
    if (old === null) return;
    const list = parse(old);
    const moved = (Array.isArray(list) ? list : []).every((value) => {
      const entry = readMove(game, value);
      return !entry || put(...entry);
    });
    if (moved) storage().removeItem(oldKey);
  };

  return {
    read() {
      try {
        moveOldList();
        return new Map(rewardCollection(game).flatMap((find) => {
          const entry = readMove(game, parse(storage().getItem(keyFor(find))));
          return entry && entry[0] === find ? [entry] : [];
        }));
      } catch {
        return new Map();
      }
    },
    put,
    remove(find) {
      try {
        storage().removeItem(keyFor(find));
      } catch {
        // It is sent once more next time, and pays nothing twice.
      }
    }
  };
}

export function createRewardQueue({ game, shelf, send, onState, retryMilliseconds = 8000 }: {
  game: RewardGame;
  shelf: RewardShelf;
  send: (moves: RewardMove[]) => Promise<RewardSendResult>;
  onState: (state: RewardQueueState) => void;
  retryMilliseconds?: number;
}) {
  /** Wins that the device would not store. They last until the page closes. */
  const unsaved = new Map<string, RewardMove>();
  let sending = false;
  let changed = false;
  let closed = false;
  let retry: ReturnType<typeof setTimeout> | undefined;

  async function flush(): Promise<void> {
    if (closed) return;
    if (sending) {
      changed = true;
      return;
    }
    clearTimeout(retry);
    sending = true;
    do {
      changed = false;
      // Read again each time: another tab may have added a win.
      const batch = [...new Map([...shelf.read(), ...unsaved])].slice(0, rewardMaxMoves);
      if (!batch.length) break;
      const result = await send(batch.map(([, move]) => move)).catch((): RewardSendResult => "retry");
      if (result === "retry" || result === "signed-out") {
        if (!closed) {
          onState({ problem: result, safe: !unsaved.size });
          if (result === "retry") retry = setTimeout(() => void flush(), retryMilliseconds);
        }
        break;
      }
      // A reward held back by today's limit stays here and is asked for again next time.
      const waiting = new Set(result.awards.filter((award) => award.waiting).map((award) => award.find));
      for (const [find] of batch) {
        if (waiting.has(find)) continue;
        shelf.remove(find);
        unsaved.delete(find);
      }
      if (!closed) onState({ ...result, problem: "none", safe: !unsaved.size });
    } while (changed && !closed);
    sending = false;
  }

  return {
    claim(move: RewardMove) {
      const find = findForMove(game, move);
      if (find === null) return;
      if (shelf.put(find, move)) unsaved.delete(find);
      else unsaved.set(find, move);
      void flush();
    },
    flush,
    close() {
      closed = true;
      clearTimeout(retry);
    }
  };
}
