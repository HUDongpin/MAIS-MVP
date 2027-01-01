import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ok } from "node:assert/strict";
import { test } from "node:test";

const cardSource = readFileSync(join(process.cwd(), "components/practice/PracticeQuestionCard.tsx"), "utf8");

test("Practice Arena question cards omit item metadata badges", () => {
  for (const metadataExpression of [
    "formatGradeLabel(question.grade",
    "t(questionTypeLabels[question.type])",
    "localizedPracticeText(question.topic)"
  ]) {
    ok(!cardSource.includes(metadataExpression), `Expected PracticeQuestionCard to omit ${metadataExpression}`);
  }
});

test("guests get a login link that returns them to the page, not a disabled check button", () => {
  ok(cardSource.includes("const loginHref = `/login?next=${encodeURIComponent(returnPath)}`;"));
  ok(!cardSource.includes('href="/login"'), "Every login link on the card must bring the learner back.");
  ok(
    /\) : \(\s*<Link\s+href=\{loginHref\}[\s\S]{0,300}\{t\(dictionary\.practice\.loginAction\)\}\s*<\/Link>/.test(cardSource),
    "The guest action must be a link, so it works before an answer is chosen."
  );
});
