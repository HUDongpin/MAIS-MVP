import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import type { LocalizedText } from "@/types";
import { frameCopy } from "./kit/frameCopy";
import { fillText, signed } from "./kit/text";
import * as gameCopy from "./practiceGameCopy";
import { practiceGameHrefs } from "@/lib/gameBasedLearning";
import { fishingRounds } from "@/lib/practiceGames/fishingMaster";
import { islandRounds } from "@/lib/practiceGames/adventureIsland";
import { matchRounds } from "@/lib/practiceGames/matchQuest";
import { tankRounds } from "@/lib/practiceGames/tankBattle";
import { virusRounds } from "@/lib/practiceGames/virusBlaster";

const read = (file: string) => readFileSync(file, "utf8");
const screens = ["FishingMasterGame", "MightyTankBattleGame", "AdventureIslandGame", "MathVirusBlasterGame", "MathMatchQuestGame"];

test("every line is written in all three languages with the same blanks", () => {
  const lines: LocalizedText[] = [frameCopy, ...Object.values(gameCopy)].flatMap((group) => Object.values(group));
  assert.ok(lines.length > 200);
  const blanks = (line: string) => (line.match(/\{\w+\}/g) ?? []).sort();
  for (const line of lines) {
    assert.ok(line.en && line.zh && line.zhHans, line.en);
    assert.deepEqual(blanks(line.zh), blanks(line.en), line.en);
    assert.deepEqual(blanks(line.zhHans!), blanks(line.en), line.en);
  }
});

test("every round has its goal, its opening line and its hint", () => {
  const { fishingGoals, fishingIntros, fishingHints, fishingWins, tankGoals, tankIntros, tankHints, tankWins, islandGoals, islandIntros, islandHints, islandWins, virusGoals, virusIntros, virusHints, matchGoals, matchIntros, matchHints } = gameCopy;
  for (const [rounds, ...lines] of [
    [fishingRounds, fishingGoals, fishingIntros, fishingHints, fishingWins],
    [tankRounds, tankGoals, tankIntros, tankHints, tankWins],
    [islandRounds, islandGoals, islandIntros, islandHints, islandWins],
    [virusRounds, virusGoals, virusIntros, virusHints],
    [matchRounds, matchGoals, matchIntros, matchHints]
  ] as const) for (const group of lines) assert.equal(group.length, rounds.length);
});

test("the closing puzzles are true", () => {
  const treasures = islandRounds.flatMap((round) => round.treasures);
  const rows = new Map<number, number>();
  for (const { y } of treasures) rows.set(y, (rows.get(y) ?? 0) + 1);
  assert.equal(treasures.length, 7);
  assert.deepEqual([...rows.values()].filter((count) => count === 3).length, 1, "exactly one row holds three treasures");
  assert.deepEqual(fishingRounds.map(({ fish }) => fish), [12, 18, 28, 11, 36, 24], "the finale nets are drawn from these");
});

test("no game locks, times or punishes a child, and none is a picture with hidden buttons", () => {
  for (const screen of screens) {
    const source = read(`components/games/${screen}.tsx`);
    assert.match(source, /<GameFrame/);
    assert.doesNotMatch(source, /accuracyPercent|timeLimit|lives|setInterval|<Image|<img|backgroundImage/, screen);
  }
  const entries = read("components/games/PracticeGameEntries.tsx");
  for (const game of Object.keys(practiceGameHrefs)) assert.ok(entries.includes(`practiceGameHrefs.${game},`), `${game} has no card on the Practice page`);
});

test("blanks and negative numbers are written out", () => {
  assert.equal(fillText("{a} and {a}, {b}", { a: 1, b: signed(-3) }), "1 and 1, −3");
  assert.equal(signed(4), "4");
});
