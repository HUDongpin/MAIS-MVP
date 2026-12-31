import assert from "node:assert/strict";
import test from "node:test";
import { dolphinLeapMaxLeapsPerSave, type DolphinLeapLeap } from "@/lib/dolphinLeap";
import { createDolphinLeapQueue, type DolphinLeapSaveState, type DolphinLeapSendResult } from "@/lib/dolphinLeapQueue";

const leap = (jumps: number): DolphinLeapLeap => ({ round: 5, jumps, parts: 12 });
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

function setup(retryMilliseconds = 5) {
  const sent: DolphinLeapLeap[][] = [];
  const answers: Array<(result: DolphinLeapSendResult) => void> = [];
  const states: DolphinLeapSaveState[] = [];
  const queue = createDolphinLeapQueue({
    send: (leaps) => { sent.push(leaps); return new Promise((resolve) => answers.push(resolve)); },
    onState: (state) => states.push(state),
    retryMilliseconds
  });
  return { answers, queue, sent, states };
}

test("a win during another save is sent before the page says saved", async () => {
  const { answers, queue, sent, states } = setup();
  queue.add(leap(1));
  void queue.save();
  queue.add(leap(2));
  void queue.save();
  assert.deepEqual(sent, [[leap(1)]]);
  answers[0]("saved");
  await settle();
  assert.deepEqual(sent, [[leap(1)], [leap(2)]]);
  assert.deepEqual(states, ["saving"]);
  answers[1]("saved");
  await settle();
  assert.deepEqual(states, ["saving", "saved"]);
});

test("leaving during a save sends only the leaps not already on their way", async () => {
  const { answers, queue, sent } = setup();
  queue.add(leap(1));
  void queue.save();
  await queue.leave();
  assert.equal(sent.length, 1);
  queue.add(leap(2));
  void queue.leave();
  assert.deepEqual(sent, [[leap(1)], [leap(2)]]);
  answers.forEach((answer) => answer("saved"));
  await settle();
  assert.equal(sent.length, 2);
});

test("leaving with a long list sends every leap, including a win at the end", async () => {
  const { answers, queue, sent } = setup();
  const misses = Array.from({ length: 2 * dolphinLeapMaxLeapsPerSave }, () => leap(1));
  for (const miss of [...misses, leap(16)]) queue.add(miss);
  const left = queue.leave();
  assert.deepEqual(sent.map((batch) => batch.length), [dolphinLeapMaxLeapsPerSave, dolphinLeapMaxLeapsPerSave, 1]);
  assert.deepEqual(sent.flat(), [...misses, leap(16)]);
  answers[0]("saved");
  answers[1]("retry");
  answers[2]("saved");
  await left;
  void queue.save();
  assert.deepEqual(sent[3], misses.slice(dolphinLeapMaxLeapsPerSave));
});

test("a failed save keeps its order and is tried again", async () => {
  const { answers, queue, sent, states } = setup();
  queue.add(leap(1));
  void queue.save();
  queue.add(leap(2));
  answers[0]("retry");
  await new Promise((resolve) => setTimeout(resolve, 30));
  assert.deepEqual(sent[1], [leap(1), leap(2)]);
  assert.deepEqual(states, ["saving", "failed", "saving"]);
});

test("a refused save waits for the child's next win, and a closed game stops trying", async () => {
  for (const result of ["refused", "retry"] as const) {
    const { answers, queue, sent, states } = setup();
    queue.add(leap(1));
    void queue.save();
    if (result === "retry") queue.close();
    answers[0](result);
    await new Promise((resolve) => setTimeout(resolve, 30));
    assert.equal(sent.length, 1);
    // A refusal, such as another child signing in, must not promise a retry.
    assert.deepEqual(states, result === "refused" ? ["saving", "refused"] : ["saving"]);
  }
});

test("a long list goes out in batches the server accepts", async () => {
  const sizes: number[] = [];
  const queue = createDolphinLeapQueue({ send: async (leaps) => { sizes.push(leaps.length); return "saved"; }, onState: () => undefined });
  for (let index = 0; index < dolphinLeapMaxLeapsPerSave + 5; index += 1) queue.add(leap(1));
  await queue.save();
  assert.deepEqual(sizes, [dolphinLeapMaxLeapsPerSave, 5]);
});
