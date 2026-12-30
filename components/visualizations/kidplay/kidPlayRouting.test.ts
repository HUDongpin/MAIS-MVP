import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const page = readFileSync("components/visualizations/VisualizationLabPage.tsx", "utf8");
const lesson = readFileSync("components/visualizations/LessonSignatureLab.tsx", "utf8");
const card = readFileSync("components/visualizations/VisualizationCard.tsx", "utf8");
const lab = readFileSync("components/visualizations/kidplay/KidPlayLab.tsx", "utf8");
const info = readFileSync("data/kidPlayLabs.ts", "utf8");
const practiceStep = readFileSync("components/practice/PracticePlayStep.tsx", "utf8");

test("a K–3 lab opens on its games, with the bench only in the grown-ups drawer", () => {
  assert.match(page, /activeKidPlayLab \? \(\s*<KidPlayLab[\s\S]*?\) : activeSignatureAssignment \? \(\s*<SignatureBenchSwitcher/);
  assert.match(page, /activeKidPlayLab \? \(\s*<GrownUpsDrawer[\s\S]*?<SignatureBenchSwitcher/);
  assert.match(page, /\{open \? <div[\s\S]{0,160}\{children\}/, "benches must not load until the drawer is opened");
});

test("lessons show the same play lab as the lab page", () => {
  assert.match(lesson, /if \(hasKidPlayLab\(resolvedTopicId\)\) return <KidPlayLab/);
});

test("games and artwork stay out of the page, lesson and data bundles", () => {
  for (const source of [page, lesson, info, practiceStep]) assert.doesNotMatch(source, /^import .*kidplay\//m);
});

test("the play lab keeps the host contract: surface, mark, reset, learning events", () => {
  for (const attribute of ["data-viz-surface", "data-viz-mark", "data-viz-reset-model"]) assert.ok(lab.includes(attribute), attribute);
  assert.match(lab, /type: "visualization-probe", source: analyticsSource/);
  assert.match(lab, /type: "visualization-reset", source: analyticsSource/);
});

test("saving and loading explored labs names the signed-in account", () => {
  // Without this header /api/visualization-sessions answers 409 and no progress is kept.
  assert.match(card, /"X-MAIS-Expected-User-Id": currentUser\.id/);
  assert.match(page, /fetch\("\/api\/visualization-sessions", \{[\s\S]{0,120}"X-MAIS-Expected-User-Id": currentUser\.id/);
});

test("a play lab's title is dark on the white phone panel, even in the dark theme", () => {
  assert.match(card, /compact \? "[^"]*text-slate-950 dark:sm:text-white"/);
});

test("only Practice reorders the games and sends the child on to questions", () => {
  assert.match(practiceStep, /<KidPlayLab topicId=\{topicId\} handsOnFirst analyticsSource="practice" finish=/);
  for (const source of [page, lesson]) assert.doesNotMatch(source, /handsOnFirst|finish=\{/);
});
