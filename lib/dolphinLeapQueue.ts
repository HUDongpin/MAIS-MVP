import { dolphinLeapMaxLeapsPerSave, type DolphinLeapLeap } from "@/lib/dolphinLeap";

export type DolphinLeapSaveState = "saving" | "saved" | "failed" | "refused";
/** "retry" is for problems that may pass, such as a lost connection. */
export type DolphinLeapSendResult = "saved" | "retry" | "refused";

/**
 * Sends each leap once. Leaps leave the list before they are sent and return
 * only if that fails, so leaving the page never sends the same leap twice.
 */
export function createDolphinLeapQueue({ send, onState, retryMilliseconds = 8000 }: {
  send: (leaps: DolphinLeapLeap[]) => Promise<DolphinLeapSendResult>;
  onState: (state: DolphinLeapSaveState) => void;
  retryMilliseconds?: number;
}) {
  let waiting: DolphinLeapLeap[] = [];
  let sending = false;
  let closed = false;
  let retry: ReturnType<typeof setTimeout> | undefined;

  const take = () => waiting.splice(0, dolphinLeapMaxLeapsPerSave);
  const trySend = (batch: DolphinLeapLeap[]) => send(batch).catch((): DolphinLeapSendResult => "retry");

  async function save(): Promise<void> {
    if (sending || !waiting.length) return;
    clearTimeout(retry);
    sending = true;
    onState("saving");
    let result: DolphinLeapSendResult = "saved";
    // Leaps made while a save was on its way go out in the next batch.
    while (result === "saved" && waiting.length) {
      const batch = take();
      result = await trySend(batch);
      if (result !== "saved") waiting = [...batch, ...waiting];
    }
    sending = false;
    if (closed) return;
    onState(result === "retry" ? "failed" : result);
    if (result === "retry") retry = setTimeout(() => void save(), retryMilliseconds);
  }

  return {
    add(leap: DolphinLeapLeap) {
      waiting.push(leap);
    },
    save,
    /** Sends everything still waiting at once, because the page may be about to close. */
    async leave() {
      const batches: DolphinLeapLeap[][] = [];
      while (waiting.length) batches.push(take());
      const results = await Promise.all(batches.map(trySend));
      waiting = [...batches.filter((_, index) => results[index] !== "saved").flat(), ...waiting];
    },
    open() {
      closed = false;
    },
    close() {
      closed = true;
      clearTimeout(retry);
    }
  };
}
