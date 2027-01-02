import assert from "node:assert/strict";
import test from "node:test";
import { fishingMaxColumns, fishingMaxRows, fishingOutcome, fishingRounds, fishingWay, isFishingNet } from "@/lib/practiceGames/fishingMaster";
import { isTankTurn, tankMaxTurn, tankMaxTurnFor, tankOutcome, tankRobotsHit, tankRounds, tankStep, tankWay, type TankTurn } from "@/lib/practiceGames/tankBattle";
import { isIslandSpot, islandOutcome, islandRounds, islandWay } from "@/lib/practiceGames/adventureIsland";
import { isVirusBeams, resolveVirusBeams, virusAfter, virusMaxAmount, virusRounds, virusSize, virusWay, type VirusOperation, type VirusStep } from "@/lib/practiceGames/virusBlaster";
import {
  canJoinLink, dealMatchBoard, dropMatchTiles, findMatch, isMatchLink, matchCells, matchNeighbors, matchOutcome, matchRounds, matchWay,
  type MatchLink, type MatchOperation
} from "@/lib/practiceGames/matchQuest";
import { emptyProgress, gameLogLimit, mergeProgress, openRoundProgress, readProgress, settleMove, type GameRules } from "./kit/gameProgress";

const range = (from: number, to: number, step = 1) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, index) => from + index * step);
function seeded(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

test("Fishing Master: the winning nets are exactly the intended ones", () => {
  const winners = fishingRounds.map((definition, round) => range(1, fishingMaxRows).flatMap((rows) => range(1, fishingMaxColumns)
    .filter((columns) => (!definition.rows || definition.rows === rows) && fishingOutcome(round, { rows, columns }) === "hit")
    .map((columns) => fishingWay({ rows, columns }))));
  assert.deepEqual(winners.map((ways) => [...new Set(ways)].sort()), [
    ["1x12", "2x6", "3x4"], ["2x9", "3x6"], ["4x7"], ["1x11"], ["6x6"], ["4x6"]
  ]);
  winners.forEach((ways, round) => assert.ok(new Set(ways).size >= fishingRounds[round].ways));
  // No round is won by the net it opens with.
  fishingRounds.forEach(({ rows = 1 }, round) => assert.notEqual(fishingOutcome(round, { rows, columns: 1 }), "hit"));
  assert.equal(fishingOutcome(5, { rows: 3, columns: 8 }), "wrong-rope");
});

test("Fishing Master: every school has its own shape, and none gives a net away", () => {
  for (const { fish, school } of fishingRounds) {
    const spots = school.flatMap((row, y) => [...row].flatMap((spot, x) => (spot === "#" ? [`${x},${y}`] : [])));
    assert.equal(spots.length, fish);
    assert.ok(school.every((row) => row.length === school[0].length && row.includes("#")));
    assert.ok(school.length * school[0].length > fish, "a full rectangle would show a winning net");
    const joined = new Set([spots[0]]);
    for (const spot of joined) {
      const [x, y] = spot.split(",").map(Number);
      for (const next of [`${x + 1},${y}`, `${x - 1},${y}`, `${x},${y + 1}`, `${x},${y - 1}`]) if (spots.includes(next)) joined.add(next);
    }
    assert.equal(joined.size, fish, "the school swims as one group");
  }
  assert.equal(new Set(fishingRounds.map(({ school }) => school.join("/"))).size, fishingRounds.length);
});

test("Mighty Tank Battle: every turn is judged by where it points", () => {
  const winners = tankRounds.map((definition, round) => (["left", "right"] as const)
    .filter((direction) => direction === "left" || definition.bothDirections)
    .flatMap((direction) => range(tankStep, tankMaxTurnFor(round), tankStep).map((degrees): TankTurn => ({ degrees, direction })))
    .filter((turn) => tankOutcome(round, turn) === "hit"));
  assert.deepEqual(winners.map((turns) => turns.map(({ direction, degrees }) => `${direction} ${degrees}`)), [
    ["left 60"], ["left 135"], ["left 90"], ["left 145"], ["left 120", "right 240"],
    ["left 45", "left 135", "left 225", "left 315"]
  ]);
  winners.forEach((turns, round) => assert.ok(new Set(turns.map((turn) => tankWay(turn, round))).size >= tankRounds[round].ways));
  assert.equal(tankOutcome(2, { degrees: 130, direction: "left" }), "past", "the turret does not start at 0");
  // A half turn eight times only ever reaches two robots.
  assert.deepEqual(tankRobotsHit(5, { degrees: 180, direction: "left" }), [0, 180]);
  assert.equal(tankRounds[3].target + tankRounds[3].fogAngle!, 180);
});

test("Adventure Island: every clue leads to its treasure and nowhere else", () => {
  islandRounds.forEach(({ map, clue, treasures, landmarks, steps }, round) => {
    const spots = range(map.left, map.right).flatMap((x) => range(map.down, map.up).map((y) => ({ x, y })));
    const fits = spots.filter(({ x, y }) => {
      const [a, b] = landmarks;
      if (clue === "halfway") return x - a.x === b.x - x && y - a.y === b.y - y;
      if (clue === "mirror") return x === -a.x && y === a.y;
      if (clue === "same-row") return y === a.y && Math.abs(x - a.x) === steps;
      return x === treasures[0].x && y === treasures[0].y;
    });
    assert.deepEqual(fits.map(islandWay).sort(), treasures.map(islandWay).sort(), `round ${round + 1}`);
    assert.deepEqual(spots.filter((spot) => islandOutcome(round, spot) === "hit").map(islandWay).sort(), treasures.map(islandWay).sort());
    assert.ok(spots.every(isIslandSpot));
    assert.notEqual(islandOutcome(round, { x: 0, y: 0 }), "hit");
  });
  assert.equal(islandOutcome(1, { x: 5, y: 2 }), "swapped");
  assert.equal(islandOutcome(3, { x: 4, y: 2 }), "wrong-side");
});

test("Virus Blaster: only true undoing wins, and a lucky shot is called lucky", () => {
  const beams = (["+", "-", "x", "/"] as VirusOperation[]).flatMap((operation) => range(1, virusMaxAmount).map((amount): VirusStep => ({ operation, amount })));
  const winners = virusRounds.map(({ growth, start }, round) => {
    const size = virusSize(round);
    assert.ok(Number.isInteger(size) && size <= 40, "small enough to draw");
    const plans = growth.length === 1 ? beams.map((beam) => [beam]) : beams.flatMap((first) => beams.map((second) => [first, second]));
    return plans.filter((plan) => {
      const { outcome, sizes, check } = resolveVirusBeams(round, plan);
      if (outcome === "hit" || outcome === "lucky") {
        assert.equal(sizes.at(-1), start);
        assert.equal(check, size, "the check always grows back to the virus");
      }
      if (outcome === "wrong-size") assert.notEqual(check, size);
      return outcome === "hit";
    }).map(virusWay);
  });
  assert.deepEqual(winners, [["-5"], ["/4"], ["-2 /3"], ["-6 /3", "/3 -2"], ["-3 x2", "x2 -6"], ["+3 /5"]]);
  assert.equal(resolveVirusBeams(2, [{ operation: "/", amount: 3 }, { operation: "-", amount: 2 }]).outcome, "cannot-split");
  assert.equal(resolveVirusBeams(2, [{ operation: "-", amount: 9 }, { operation: "-", amount: 1 }]).outcome, "lucky");
  // Half of a virus with an odd number of cells is the only growth that a wrong guess can fail to repeat.
  for (const { growth } of virusRounds) for (let size = 1; size <= 300; size += 1) {
    let now = size;
    for (const step of growth) {
      const next = virusAfter(now, step);
      if (next === null) {
        assert.equal(step.operation, "/");
        break;
      }
      now = next;
    }
  }
  assert.equal(virusAfter(3, { operation: "-", amount: 3 }), null, "something is always left to catch");
});

test("Math Match Quest: a new way is always on the board", () => {
  matchRounds.forEach((definition, round) => {
    for (let game = 1; game <= 40; game += 1) {
      const random = seeded(game * 7919 + round);
      const found: string[] = [];
      let board = dealMatchBoard(round, found, random);
      while (found.length < definition.ways) {
        assert.equal(board.length, matchCells);
        assert.ok(board.every((tile) => definition.tiles.includes(tile)));
        const cells = findMatch(round, board, found);
        assert.ok(cells, `round ${round + 1}, game ${game}`);
        cells.forEach((cell, index) => assert.ok(canJoinLink(cells.slice(0, index), cell)));
        const values = cells.map((cell) => board[cell]);
        const links = (["+", "x"] as MatchOperation[])
          .filter((operation) => definition.operation === "either" || definition.operation === operation)
          .map((operation): MatchLink => ({ values, operation }))
          .filter((link) => matchOutcome(round, link) === "hit" && !found.includes(matchWay(round, link)));
        assert.ok(links.length && isMatchLink(links[0]));
        found.push(matchWay(round, links[0]));
        board = dropMatchTiles(round, board, cells, found, random);
      }
      assert.equal(new Set(found).size, definition.ways);
    }
  });
});

test("Math Match Quest: tiles fall straight down and edges do not wrap", () => {
  const board = range(0, matchCells - 1).map((cell) => matchRounds[0].tiles[cell % 9]);
  const next = dropMatchTiles(0, board, [10, 15], [], seeded(3));
  assert.equal(next[15], board[5]);
  assert.equal(next[10], board[0]);
  board.forEach((tile, cell) => { if (cell % 5) assert.equal(next[cell], tile); });
  assert.deepEqual(matchNeighbors(4).sort((a, b) => a - b), [3, 9]);
  assert.equal(canJoinLink([4], 5), false);
});

test("moves that the games cannot make are refused", () => {
  for (const value of [null, "12", {}, { rows: 0, columns: 3 }, { rows: 9, columns: 3 }, { rows: 1.5, columns: 2 }]) assert.equal(isFishingNet(value), false);
  for (const value of [null, { degrees: 62, direction: "left" }, { degrees: 60, direction: "up" }, { degrees: tankMaxTurn + 5, direction: "left" }]) assert.equal(isTankTurn(value), false);
  for (const value of [null, { x: 10, y: 0 }, { x: 1 }]) assert.equal(isIslandSpot(value), false);
  for (const value of [null, [], [{ operation: "^", amount: 2 }], [{ operation: "+", amount: 0 }]]) assert.equal(isVirusBeams(value), false);
  for (const value of [null, { values: [3], operation: "+" }, { values: [3, 4], operation: "-" }]) assert.equal(isMatchLink(value), false);
});

const rules: GameRules<number> = { id: "test", ways: [1, 2], isMove: (value): value is number => typeof value === "number" };

test("progress: ways count once, finished rounds stay finished, damage is ignored", () => {
  let progress = emptyProgress(rules);
  let result = settleMove(rules, progress, 1, 5, "a");
  assert.deepEqual([result.fresh, result.roundDone, result.left], [true, false, 1]);
  progress = result.next;
  result = settleMove(rules, progress, 1, 5, "a");
  assert.deepEqual([result.fresh, result.repeated, result.roundDone], [false, true, false]);
  assert.deepEqual(readProgress(rules, JSON.stringify(result.next)).ways, [[], ["a"]], "an unfinished round is kept");
  result = settleMove(rules, result.next, 1, 6, "b");
  assert.deepEqual([result.roundDone, result.next.done], [true, [1]]);

  const replay = openRoundProgress(result.next, 1);
  assert.deepEqual([replay.done, replay.ways], [[1], [[], []]]);
  assert.deepEqual(mergeProgress(result.next, emptyProgress(rules)).done, [1], "playing again forgets nothing");

  for (const damaged of [null, "", "{", "null", "[]", '{"done":[9,"1"],"ways":[["x"]],"log":[{"round":7},null,3]}']) {
    assert.deepEqual(readProgress(rules, damaged), emptyProgress(rules));
  }
  let long = emptyProgress(rules);
  for (let move = 0; move < gameLogLimit + 5; move += 1) long = settleMove(rules, long, 0, move, null).next;
  assert.equal(long.log.length, gameLogLimit);
});
