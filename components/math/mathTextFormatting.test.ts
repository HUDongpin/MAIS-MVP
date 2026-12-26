import assert from "node:assert/strict";
import test from "node:test";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { MathText, toPlainMathText } from "./MathText";
import { normalizeMathTextForDisplay } from "./mathTextFormatting";

// The direct tsx runner uses classic JSX for this Next.js source module.
(globalThis as typeof globalThis & { React?: typeof React }).React = React;

const reply = "First step\n\nSecond step: \\(x \\neq y\\), \\(\\nabla f\\)";

test("math display normalization preserves paragraph breaks", () => {
  assert.equal(normalizeMathTextForDisplay(reply), reply);
});

test("MathText renders paragraphs alongside LaTeX without errors", () => {
  const html = renderToStaticMarkup(React.createElement(MathText, { text: reply }));
  assert.ok(html.includes("First step\n\nSecond step"));
  assert.equal((html.match(/class="katex"/g) ?? []).length, 2);
  assert.ok(!html.includes("katex-error"));
});

test("several prices in one sentence stay text", () => {
  for (const text of [
    "Tickets cost $8 each plus a one-time $10 booking fee. A group paid $34 in total.",
    "Balance $50, then −$30, then +$15. What is the final balance?",
    "Win $10 with prob 0.5, $0 with prob 0.5."
  ]) {
    assert.equal(renderToStaticMarkup(React.createElement(MathText, { text })), `<span class="math-text">${text}</span>`);
    assert.equal(toPlainMathText(text), text);
  }
});

test("dollar-delimited math still renders as math", () => {
  const html = renderToStaticMarkup(React.createElement(MathText, { text: "If $a=3$, find $2a-1$." }));
  assert.equal((html.match(/class="katex"/g) ?? []).length, 2);
});
