import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { dolphinLeapRounds } from "@/lib/dolphinLeap";
import { dolphinLeapCopy, dolphinLeapRoundGoals, dolphinLeapRoundIntros } from "./dolphinLeapCopy";

const read = (file: string) => readFileSync(file, "utf8");

test("the practice page always shows the game, with no score to unlock it", () => {
  assert.match(read("app/practice/page.tsx"), /\n {6}<DolphinLeapEntry \/>\n/);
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
