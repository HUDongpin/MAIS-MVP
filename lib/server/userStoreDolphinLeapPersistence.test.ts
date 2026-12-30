import assert from "node:assert/strict";
import test from "node:test";
import { dolphinLeapRecentLimit } from "@/lib/dolphinLeap";
import {
  createDolphinLeapPersistenceStore,
  normalizeDolphinLeapRecords,
  type DolphinLeapPersistenceDatabase
} from "@/lib/server/userStore/dolphinLeapPersistence";

function setup() {
  const database: DolphinLeapPersistenceDatabase = {
    users: [{ id: "a", role: "student" }, { id: "b", role: "student" }, { id: "t", role: "teacher" }]
  };
  const store = createDolphinLeapPersistenceStore({
    now: () => new Date("2026-12-31T00:00:00.000Z"),
    readDatabase: async () => database,
    mutateDatabase: async (mutator) => mutator(database)
  });
  return { database, store };
}

test("rounds are finished by the leaps, and each child sees only their own", async () => {
  const { store } = setup();
  const nothing = { completedRounds: [], foundParts: [[], [], [], [], [], []], recentLeaps: [] };
  assert.deepEqual(await store.getDolphinLeapProgress("a"), nothing);
  const progress = await store.recordDolphinLeaps("a", [{ round: 0, jumps: 1, parts: 4 }, { round: 0, jumps: 3, parts: 4 }]);
  assert.deepEqual(progress?.completedRounds, [0]);
  assert.equal(progress?.recentLeaps.length, 2);
  assert.deepEqual(await store.getDolphinLeapProgress("b"), nothing);
});

test("two ways may come from two visits, but one way twice is not enough", async () => {
  const { store } = setup();
  const half = { round: 2, jumps: 1, parts: 2 };
  assert.deepEqual((await store.recordDolphinLeaps("a", [half, half]))?.completedRounds, []);
  assert.deepEqual((await store.getDolphinLeapProgress("a"))?.foundParts[2], [2]);
  assert.deepEqual((await store.recordDolphinLeaps("a", [{ round: 2, jumps: 2, parts: 4 }]))?.completedRounds, [2]);
});

test("old leaps drop off the list, but finished rounds stay finished", async () => {
  const { store } = setup();
  await store.recordDolphinLeaps("a", [{ round: 0, jumps: 3, parts: 4 }]);
  const progress = await store.recordDolphinLeaps("a", Array.from({ length: dolphinLeapRecentLimit }, () => ({ round: 1, jumps: 1, parts: 5 })));
  assert.equal(progress?.recentLeaps.length, dolphinLeapRecentLimit);
  assert.deepEqual(progress?.completedRounds, [0]);
});

test("only students are saved, and nothing is written for anyone else", async () => {
  const { database, store } = setup();
  assert.equal(await store.recordDolphinLeaps("t", [{ round: 0, jumps: 3, parts: 4 }]), null);
  assert.equal(await store.getDolphinLeapProgress("missing"), null);
  assert.equal(database.dolphin_leap_progress, undefined);
});

test("damaged saved data is cleaned instead of counted", () => {
  const [record, ...rest] = normalizeDolphinLeapRecords([
    { student_id: "a", found_parts: [[4, 5, 99]], recent_leaps: [{ round: 0, jumps: 9, parts: 4 }, { round: 0, jumps: 3, parts: 4 }], updated_at: "" },
    { student_id: "a", found_parts: [[], [3]], recent_leaps: [], updated_at: "x" },
    { student_id: "", found_parts: [], recent_leaps: [], updated_at: "x" }
  ], "now");
  assert.equal(rest.length, 0);
  assert.deepEqual(record.found_parts, [[4], [3], [], [], [], []]);
  assert.deepEqual(record.recent_leaps, [{ round: 0, jumps: 3, parts: 4 }]);
  assert.deepEqual(normalizeDolphinLeapRecords(undefined, "now"), []);
});
