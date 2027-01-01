import assert from "node:assert/strict";
import test from "node:test";
import { fishingMaxColumns, fishingMaxRows, fishingRounds } from "@/lib/practiceGames/fishingMaster";
import { islandRounds } from "@/lib/practiceGames/adventureIsland";
import { findForMove, fishingCreatures, islandTreasures, type RewardMove, type RewardResult } from "@/lib/practiceGames/rewards";
import { creatureRarities } from "@/lib/practiceGameJuice";
import { recordPracticeGameMoves } from "@/lib/server/userStore/practiceGameRewardsPersistence";
import type { GamificationGamePersistenceDatabase } from "@/lib/server/userStore/gamificationGamePersistence";
import { createRewardQueue, readPendingMoves, type RewardQueueState } from "./kit/rewardQueue";
import { rewardCopy, rewardNames } from "./kit/rewardCopy";

const nets: RewardMove[] = [[0, 3, 4], [1, 2, 9], [1, 6, 3], [2, 4, 7], [3, 1, 11], [4, 6, 6], [5, 4, 6]]
  .map(([round, rows, columns]) => ({ round, move: { rows, columns } }));
const digs: RewardMove[] = islandRounds.flatMap(({ treasures }, round) => treasures.map((move) => ({ round, move })));
const day = (date: string) => ({ now: new Date(`${date}T04:00:00.000Z`), createId: (() => { let id = 0; return () => `${date}-${id += 1}`; })() });
const database = (): GamificationGamePersistenceDatabase => ({ users: [{ id: "a", role: "student" }, { id: "b", role: "student" }] });
const points = (db: GamificationGamePersistenceDatabase, studentId = "a") =>
  (db.reward_point_ledger ?? []).filter((row) => row.student_id === studentId).reduce((total, row) => total + row.amount, 0);
const xp = (db: GamificationGamePersistenceDatabase) => (db.gamification_events ?? []).reduce((total, event) => total + (event.xp ?? 0), 0);

test("the seven ways to win at each game match its seven collectibles, and nothing else does", () => {
  assert.deepEqual([...fishingCreatures].sort(), Object.keys(creatureRarities).sort());
  const found = new Set<string>();
  fishingRounds.forEach((_, round) => {
    for (let rows = 1; rows <= fishingMaxRows; rows += 1) for (let columns = 1; columns <= fishingMaxColumns; columns += 1) {
      const find = findForMove("fishing-master", { round, move: { rows, columns } });
      if (find) found.add(find);
    }
  });
  assert.deepEqual([...found].sort(), [...fishingCreatures].sort());
  assert.deepEqual(nets.map((move) => findForMove("fishing-master", move)), [...fishingCreatures]);
  assert.deepEqual(digs.map((move) => findForMove("adventure-island", move)), [...islandTreasures]);
  assert.equal(new Set(islandTreasures).size, 7);
  for (const find of [...fishingCreatures, ...islandTreasures]) assert.ok(rewardNames[find]?.zhHans, find);
  for (const line of Object.values(rewardCopy)) {
    const blanks = (value = "") => (value.match(/\{\w+\}/g) ?? []).sort();
    assert.deepEqual(blanks(line.zh), blanks(line.en));
    assert.deepEqual(blanks(line.zhHans), blanks(line.en));
  }
});

test("wrong, impossible and damaged moves win nothing", () => {
  for (const move of [{ round: 0, move: { rows: 3, columns: 5 } }, { round: 2, move: { rows: 7, columns: 4 } }, { round: 9, move: { rows: 3, columns: 4 } }, { round: -1, move: {} }, { round: 0, move: null }, { round: 5, move: { rows: 3, columns: 8 } }]) {
    assert.equal(findForMove("fishing-master", move), null);
  }
  assert.equal(findForMove("adventure-island", { round: 1, move: { x: 5, y: 2 } }), null);
  const db = database();
  assert.deepEqual(recordPracticeGameMoves(db, { studentId: "a", game: "fishing-master", moves: [{ round: 0, move: { rows: 9, columns: 9 } }] }, day("2027-01-01")), { collection: [], awards: [] });
  assert.equal(points(db), 0);
});

test("Fishing Master pays 3 to 5 for each creature, once, and keeps children apart", () => {
  const db = database();
  const first = recordPracticeGameMoves(db, { studentId: "a", game: "fishing-master", moves: nets }, day("2027-01-01"));
  assert.deepEqual(first.awards.map((award) => award.rewardPoints), [3, 3, 4, 4, 4, 5, 5]);
  assert.deepEqual([points(db), xp(db), first.collection.length], [28, 28, 7]);
  const again = recordPracticeGameMoves(db, { studentId: "a", game: "fishing-master", moves: [...nets, ...nets] }, day("2027-01-02"));
  assert.ok(again.awards.every((award) => !award.isNew && !award.xp && !award.waiting));
  // Another net for the same round is the same creature.
  recordPracticeGameMoves(db, { studentId: "a", game: "fishing-master", moves: [{ round: 0, move: { rows: 2, columns: 6 } }] }, day("2027-01-03"));
  assert.equal(points(db), 28);
  assert.equal(points(db, "b"), 0);
  assert.ok(db.fishing_dex?.every((row) => row.student_id === "a" && row.catch_count === 1));
});

test("Adventure Island pays 35 and the badge once, when the last treasure is found", () => {
  const db = database();
  for (const [index, move] of digs.entries()) {
    const { awards: [award], collection } = recordPracticeGameMoves(db, { studentId: "a", game: "adventure-island", moves: [move] }, day("2027-01-01"));
    assert.equal(collection.length, index + 1);
    assert.deepEqual([award.isNew, award.xp, award.rewardPoints, award.badge], [true, ...(index === 6 ? [35, 35, true] : [0, 0, false])]);
  }
  recordPracticeGameMoves(db, { studentId: "a", game: "adventure-island", moves: digs }, day("2027-01-05"));
  assert.deepEqual([points(db), xp(db)], [35, 35]);
});

test("rewards from the earlier games stay, and do not count as new finds", () => {
  const db = database();
  db.adventure_relics = [{ student_id: "a", topic_id: "quadratic-patterns", first_cleared_at: "2026-08-01", clear_count: 2, best_stars: 3, updated_at: "2026-08-01" }];
  db.fishing_dex = [{ student_id: "a", species: "shark", first_caught_at: "2026-08-01", catch_count: 4, updated_at: "2026-08-01" }];
  const island = recordPracticeGameMoves(db, { studentId: "a", game: "adventure-island", moves: [digs[0]] }, day("2027-01-01"));
  assert.deepEqual(island.collection, ["4,3"]);
  assert.equal(db.adventure_relics[0].best_stars, 3);
  const { awards: [shark], collection } = recordPracticeGameMoves(db, { studentId: "a", game: "fishing-master", moves: [nets[5]] }, day("2027-01-01"));
  assert.deepEqual([shark.find, shark.isNew, shark.xp, collection], ["shark", false, 5, ["shark"]]);
});

test("the daily limit delays a reward and never shrinks it", () => {
  const db = database();
  // 130 of today's 160 points are already earned, so 35 more do not fit.
  db.gamification_events = [{ student_id: "a", xp: 130, reward_points: 130, source: "lesson-complete", source_key: "x", status: "awarded", created_at: "2027-01-01T03:00:00.000Z" }];
  const today = recordPracticeGameMoves(db, { studentId: "a", game: "adventure-island", moves: digs }, day("2027-01-01"));
  assert.deepEqual([today.awards.at(-1)!.waiting, points(db), today.collection.length], [true, 0, 7]);
  assert.equal(db.gamification_events.length, 1, "nothing is used up");
  const tomorrow = recordPracticeGameMoves(db, { studentId: "a", game: "adventure-island", moves: [digs[6]] }, day("2027-01-02"));
  assert.deepEqual([tomorrow.awards[0].xp, tomorrow.awards[0].badge, points(db)], [35, true, 35]);
});

const settle = () => new Promise((resolve) => setTimeout(resolve, 5));
function queueFor(send: (moves: RewardMove[]) => Promise<RewardResult | "retry" | "signed-out">, stored: string | null = null, retryMilliseconds = 10_000) {
  const box = { stored, states: [] as RewardQueueState[] };
  const queue = createRewardQueue({ game: "fishing-master", load: () => box.stored, store: (next) => { box.stored = next; }, send, onState: (state) => box.states.push(state), retryMilliseconds });
  return { box, queue };
}
const paid = (moves: RewardMove[], waiting = false): RewardResult => ({
  collection: [], awards: moves.map((move) => ({ find: findForMove("fishing-master", move)!, isNew: true, xp: 3, rewardPoints: 3, badge: false, waiting }))
});

test("a win is kept on the device until the server has it", async () => {
  let online = false;
  const { box, queue } = queueFor(async (moves) => (online ? paid(moves) : "retry"), null, 15);
  queue.claim(nets[0]);
  await settle();
  assert.equal(readPendingMoves("fishing-master", box.stored).length, 1);
  assert.equal(box.states.at(-1)!.problem, "retry");
  online = true;
  await new Promise((resolve) => setTimeout(resolve, 40));
  assert.equal(box.stored, "[]");
  queue.close();
});

test("a win made during a save is sent next, and a held-back reward is asked for again", async () => {
  const sent: number[] = [];
  const { box, queue } = queueFor(async (moves) => { sent.push(moves.length); await settle(); return paid(moves, moves[0].round === 5); });
  queue.claim(nets[0]);
  queue.claim(nets[1]);
  await new Promise((resolve) => setTimeout(resolve, 40));
  assert.deepEqual([sent, box.stored], [[1, 1], "[]"]);
  queue.claim(nets[6]);
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.deepEqual(readPendingMoves("fishing-master", box.stored), [nets[6]]);
  queue.claim({ round: 0, move: { rows: 5, columns: 5 } });
  assert.equal(readPendingMoves("fishing-master", box.stored).length, 1, "a miss is never kept");
  queue.close();
  for (const damaged of ["{", "null", "{}", "[null,4,{\"round\":0}]"]) assert.deepEqual(readPendingMoves("fishing-master", damaged), []);
});
