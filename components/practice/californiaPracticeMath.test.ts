import assert from "node:assert/strict";
import test from "node:test";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { MathText } from "@/components/math/MathText";
import { formatPracticeOptionDisplayText } from "@/components/practice/practiceOptionDisplayText";
import { usCaliforniaQuestions } from "@/data/usCaliforniaQuestions";
import { countingDotCardQuantitiesFor } from "@/lib/countingDotCards";
import { questionAnswerMatches } from "@/lib/server/answerMatching";

// The direct tsx runner uses classic JSX for this Next.js source module.
(globalThis as typeof globalThis & { React?: typeof React }).React = React;

/** Value of a plain arithmetic expression, or null when the text is anything else. */
function arithmeticValue(source: string) {
  const expression = source
    .replace(/[−–]/g, "-")
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/²/g, "**2")
    .replace(/³/g, "**3")
    .replace(/\^/g, "**")
    .replace(/°/g, "")
    .trim()
    .replace(/[.,;]$/, "");
  if (!/\d/.test(expression) || !/^[\d.+\-*/() ]+$/.test(expression)) return null;
  try {
    const value: unknown = Function(`"use strict"; return (${expression});`)();
    return typeof value === "number" && Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

test("every arithmetic equation in a California practice explanation is true", () => {
  let compared = 0;
  for (const question of usCaliforniaQuestions) {
    for (const clause of question.explanation.en.split(/[;:,]|\. |\bso\b|\band\b|\bthen\b/)) {
      const sides = clause.split("=").map(arithmeticValue);
      for (let index = 1; index < sides.length; index += 1) {
        const [left, right] = [sides[index - 1], sides[index]];
        if (left === null || right === null) continue;
        compared += 1;
        assert.ok(Math.abs(left - right) < 1e-9, `${question.id}: "${clause.trim()}"`);
      }
    }
  }
  assert.ok(compared > 1400, `only ${compared} equations were compared`);
});

test("every California multiple-choice question has exactly one option that grades correct", () => {
  for (const question of usCaliforniaQuestions) {
    if (question.type !== "multiple-choice") continue;
    const graded = { answer: question.answer, accepted_answers: question.acceptedAnswers, options: question.options };
    const correct = (question.options ?? []).filter((option) => questionAnswerMatches(graded, option.en));
    assert.equal(correct.length, 1, question.id);
  }
});

test("prices in California practice text are never rendered as math", () => {
  for (const question of usCaliforniaQuestions) {
    for (const text of [question.prompt.en, question.explanation.en]) {
      if (!text.includes("$")) continue;
      const visible = renderToStaticMarkup(React.createElement(MathText, { text })).replace(/<[^>]+>/g, "");
      assert.equal(visible.split("$").length, text.split("$").length, `${question.id}: ${visible}`);
    }
  }
});

test("California options keep the case of variables and functions", () => {
  const symbols = /(?<![A-Za-z])(?:[b-zB-Z]|a(?! [a-z]{2})|sin|cos|tan)(?![A-Za-z'])/g;
  for (const question of usCaliforniaQuestions) {
    for (const option of question.options ?? []) {
      const shown = formatPracticeOptionDisplayText(option.en);
      assert.deepEqual(shown.match(symbols), option.en.match(symbols), `${question.id}: ${shown}`);
    }
  }
});

test("dot cards on California questions show every quantity in the prompt", () => {
  for (const question of usCaliforniaQuestions) {
    const quantities = countingDotCardQuantitiesFor({ ...question, questionAssets: undefined });
    if (quantities.length) assert.deepEqual(quantities, (question.prompt.en.match(/\d+/g) ?? []).map(Number), question.id);
  }
});

test("California equations are written without 1x, 0x or + 0 terms", () => {
  for (const question of usCaliforniaQuestions) {
    if (!question.id.startsWith("us-ca-g6-g12")) continue;
    assert.doesNotMatch(question.prompt.en, /(?<![\d.])[01][a-z]\b|[a-z²] [+−-] 0(?![\d.]\d|\d)/, question.id);
  }
});
