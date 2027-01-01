// Winning moves wait here, on the device, until the server has paid for them.
// The server pays for each find once, so sending a move twice is harmless.
import { findForMove, rewardMaxMoves, type RewardAward, type RewardGame, type RewardMove, type RewardResult } from "@/lib/practiceGames/rewards";

export type RewardSendResult = RewardResult | "retry" | "signed-out";
export type RewardQueueState = { collection?: string[]; awards?: RewardAward[]; problem: "none" | "retry" | "signed-out" };

export function readPendingMoves(game: RewardGame, stored: string | null): RewardMove[] {
  try {
    const value: unknown = JSON.parse(stored ?? "[]");
    return Array.isArray(value)
      ? value.filter((move): move is RewardMove => typeof move === "object" && move !== null && findForMove(game, move as RewardMove) !== null)
      : [];
  } catch {
    return [];
  }
}

export function createRewardQueue({ game, load, store, send, onState, retryMilliseconds = 8000 }: {
  game: RewardGame;
  load: () => string | null;
  store: (pending: string) => void;
  send: (moves: RewardMove[]) => Promise<RewardSendResult>;
  onState: (state: RewardQueueState) => void;
  retryMilliseconds?: number;
}) {
  let pending = readPendingMoves(game, load());
  let sending = false;
  let changed = false;
  let closed = false;
  let retry: ReturnType<typeof setTimeout> | undefined;
  const findOf = (move: RewardMove) => findForMove(game, move);
  const keep = (next: RewardMove[]) => {
    pending = next;
    store(JSON.stringify(pending));
  };

  async function flush(): Promise<void> {
    if (closed || !pending.length) return;
    if (sending) {
      changed = true;
      return;
    }
    clearTimeout(retry);
    sending = true;
    do {
      changed = false;
      const batch = pending.slice(0, rewardMaxMoves);
      const result = await send(batch).catch((): RewardSendResult => "retry");
      if (result === "retry" || result === "signed-out") {
        if (!closed) {
          onState({ problem: result });
          if (result === "retry") retry = setTimeout(() => void flush(), retryMilliseconds);
        }
        break;
      }
      // A reward held back by today's limit stays here and is asked for again next time.
      const waiting = new Set(result.awards.filter((award) => award.waiting).map((award) => award.find));
      keep(pending.filter((move) => !batch.includes(move) || waiting.has(findOf(move)!)));
      if (!closed) onState({ ...result, problem: "none" });
    } while (changed && !closed);
    sending = false;
  }

  return {
    claim(move: RewardMove) {
      const find = findOf(move);
      if (find === null) return;
      if (!pending.some((other) => findOf(other) === find)) keep([...pending, move]);
      void flush();
    },
    flush,
    open() { closed = false; },
    close() {
      closed = true;
      clearTimeout(retry);
    }
  };
}
