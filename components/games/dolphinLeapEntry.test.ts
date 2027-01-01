import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { dolphinLeapRounds } from "@/lib/dolphinLeap";
import { dolphinLeapCopy, dolphinLeapRoundGoals, dolphinLeapRoundIntros } from "./dolphinLeapCopy";

const read = (file: string) => readFileSync(file, "utf8");

test("the practice page always shows the game, with no score to unlock it", () => {
  // The card may wait for the page to settle, but never for a score.
  const gate = /const showGameCards =([\s\S]*?);/.exec(read("app/practice/page.tsx"))?.[1] ?? "";
  assert.match(read("app/practice/page.tsx"), /\{showGameCards \? \(\s*<>\s*<DolphinLeapEntry \/>/);
  assert.match(gate, /unitMissionStatus/);
  assert.doesNotMatch(gate, /score|accuracy|correct|star|unlock/i);
  const entry = read("components/games/DolphinLeapEntry.tsx");
  assert.match(entry, /studentPracticeGameHrefs\.dolphinLeap/);
  for (const file of ["DolphinLeapEntry.tsx", "DolphinLeapGame.tsx"]) {
    assert.doesNotMatch(read(`components/games/${file}`), /accuracyPercent|islandGameLockedHint|practiceAdventureRoundStorageKey/);
  }
});

test("every line is written in all three languages with the same blanks", () => {
  assert.equal(dolphinLeapRoundGoals.length, dolphinLeapRounds.length);
  assert.equal(dolphinLeapRoundIntros.length, dolphinLeapRounds.length);
  const blanks = (line: string) => (line.match(/\{\w+\}/g) ?? []).sort();
  for (const line of [...Object.values(dolphinLeapCopy), ...dolphinLeapRoundGoals, ...dolphinLeapRoundIntros]) {
    assert.ok(line.en && line.zh && line.zhHans);
    assert.deepEqual(blanks(line.zh), blanks(line.en), line.en);
    assert.deepEqual(blanks(line.zhHans ?? ""), blanks(line.en), line.en);
  }
});

test("the closing question matches the number line: two pairs are the same distance from 1", () => {
  const spots = dolphinLeapRounds.map(({ target: [top, bottom] }) => ({ top, bottom }));
  const pairs = spots.flatMap((a, index) => spots.slice(index + 1).filter((b) =>
    Math.abs(a.top - a.bottom) * b.bottom === Math.abs(b.top - b.bottom) * a.bottom));
  assert.equal(pairs.length, 2);
  assert.match(dolphinLeapCopy.finale.en, /Two pairs/);
  assert.match(dolphinLeapCopy.finale.zh, /兩對/);
  assert.match(dolphinLeapCopy.finale.zhHans ?? "", /两对/);
});
