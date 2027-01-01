import assert from "node:assert/strict";
import test from "node:test";
import {
  completedPracticeRoundStorageKey,
  completedPracticeRoundStoragePrefix,
  isImmersiveStudentPracticeGamePath,
  isStudentPracticeGameSlug,
  practiceAdventureRoundStorageKey,
  studentPracticeGameHrefs
} from "./gameBasedLearning";

test("every game page gets the same quiet layout", () => {
  for (const path of [...Object.values(studentPracticeGameHrefs), "/games/math-match-quest", "/games/math-virus-blaster", "/games/mighty-tank-battle"]) {
    assert.equal(isImmersiveStudentPracticeGamePath(path), true, path);
  }
  assert.equal(isImmersiveStudentPracticeGamePath("/practice"), false);
});

test("Dolphin Leap has its own open game route", () => {
  assert.equal(studentPracticeGameHrefs.dolphinLeap, "/student/practice/games/dolphin-leap");
  assert.equal(isStudentPracticeGameSlug("dolphin-leap"), true);
  assert.equal(isStudentPracticeGameSlug("not-a-game"), false);
});

test("practice game storage keys are stable and scoped per user", () => {
  assert.equal(practiceAdventureRoundStorageKey, "hk-math-practice-adventure-round");
  assert.equal(completedPracticeRoundStoragePrefix, "hk-math-practice-completed-round");
  assert.equal(completedPracticeRoundStorageKey("student-123"), "hk-math-practice-completed-round:student-123");
  assert.equal(completedPracticeRoundStorageKey(undefined), "hk-math-practice-completed-round:guest");
});
