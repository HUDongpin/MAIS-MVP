import assert from "node:assert/strict";
import { test } from "node:test";
import { getSignatureLabAssignment } from "@/data/signatureLabAssignments";
import { hasKidPlayLab, kidPlayLabs, kidPlayTopicIds } from "@/data/kidPlayLabs";
import { visualizationLabCatalog } from "@/data/visualizationLabs";
import { simplifyChineseText } from "@/lib/i18n";
import { describeVisual } from "./kidPlayDescribe";
import {
  changeBlocks, clockText, createRng, handsOnGamesFirst, isHandsOnGame, kidPlayGames, plateTotals, questionKey, roundsPerGame, shapeWords, solidWords, speakable, spriteWords, straightSides,
  type Choice, type ChooseRound, type KidGame, type Round, type Visual
} from "./kidPlayModel";

const seeds = Array.from({ length: 150 }, (_, index) => index * 7919 + 1);
const games = kidPlayTopicIds.flatMap((topicId) => kidPlayGames[topicId].map((game) => ({ topicId, game })));

function everyRound(visit: (round: Round, where: string, game: KidGame, topicId: string) => void) {
  for (const { topicId, game } of games) {
    for (const seed of seeds) {
      game.make(createRng(seed)).forEach((round, index) => visit(round, `${topicId}/${game.id} seed ${seed} round ${index + 1}`, game, topicId));
    }
  }
}

const blockValue = (part: { hundreds?: number; tens: number; ones: number }) => 100 * (part.hundreds ?? 0) + 10 * part.tens + part.ones;
const evaluate = (side: string, x: number) => side.replace("?", String(x)).split("+").reduce((sum, term) => sum + Number(term.trim()), 0);
/** "K.OA.A.3" -> "K.OA.3", the short form used on the game cards. */
const withoutCluster = (id: string) => id.split(".").filter((part, index) => index !== 2 || !/^[A-Z]$/.test(part)).join(".");
const close = (a: number, b: number) => Math.abs(a - b) < 1e-9;

/** The number of things a picture shows, or null when it is not a counting picture. */
function amount(visual: Visual): number | null {
  switch (visual.v) {
    case "group": return visual.count - (visual.away ?? 0) + (visual.plus?.count ?? 0);
    case "blocks": return blockValue(visual) + (visual.plus ? blockValue(visual.plus) : 0);
    case "tiles": return visual.walk ? 2 * (visual.rows + visual.cols) : visual.rows * visual.cols;
    case "plates": return visual.loose ? visual.each : visual.plates * visual.each - (visual.away ?? 0);
    case "ten-groups": return visual.groups * visual.tens * 10;
    case "ruler": return visual.length;
    case "beaker": return visual.liters;
    default: return null;
  }
}

/** Which choices are right, worked out from the picture and the question alone. */
function rightAnswers(round: ChooseRound, game: KidGame): string[] {
  const { visual, choices } = round;
  const prompt = round.prompt.en;
  const numeric = (test: (value: number) => boolean) => choices.filter((choice) => test(Number(choice.id))).map((choice) => choice.id);
  const best = (score: (choice: Choice) => number, most: boolean) => {
    const target = Math[most ? "max" : "min"](...choices.map(score));
    return choices.filter((choice) => score(choice) === target).map((choice) => choice.id);
  };
  const pictures = (test: (picture: Visual) => boolean) => choices.filter((choice) => choice.visual && test(choice.visual)).map((choice) => choice.id);
  const named = (text: string) => choices.filter((choice) => choice.label?.en === text).map((choice) => choice.id);

  if (game.id === "who-has-more") {
    const [a, b] = choices.slice(0, 2).map((choice) => amount(choice.visual!)!);
    return [a === b ? "same" : (a > b) === prompt.includes("more") ? "a" : "b"];
  }
  if (game.id === "bigger-number") return best((choice) => Number(choice.id), prompt.includes("greater"));
  if (game.id === "which-makes" || game.id === "find-teens") {
    const wanted = Number(prompt.match(/\d+/)![0]);
    return pictures((picture) => amount(picture) === wanted);
  }
  if (game.id === "long-or-short" || game.id === "which-is-longest") {
    return best((choice) => (choice.visual as Extract<Visual, { v: "stick" }>).length, /long/.test(prompt));
  }
  if (game.id === "where-is-sunny") {
    const place = prompt.includes("in front of") ? "front" : prompt.match(/above|below|beside|behind/)![0];
    return pictures((picture) => picture.v === "place" && picture.place === place);
  }
  if (/^Find the shape with (\d) sides/.test(prompt)) {
    const sides = Number(prompt.match(/\d/)![0]);
    return pictures((picture) => picture.v === "shape" && straightSides[picture.shape] === sides);
  }
  if (/^Find the /.test(prompt)) {
    const word = prompt.replace("Find the ", "").replace("!", "");
    // Every square is also a rectangle, so a square may never be a wrong "rectangle".
    return pictures((picture) => (picture.v === "solid" && picture.solid === word) ||
      (picture.v === "shape" && (picture.shape === word || (word === "rectangle" && picture.shape === "square"))));
  }
  if (prompt.startsWith("Which one has")) {
    const parts = Number(prompt.match(/\d/)![0]);
    return pictures((picture) => picture.v === "parts" && picture.equal && picture.parts === parts);
  }
  if (!visual) throw new Error(`no picture to check: ${prompt}`);

  switch (visual.v) {
    case "path": {
      const [first, second, third] = visual.values as number[];
      assert.equal(third - second, second - first, "a path keeps one step");
      return numeric((value) => value === third + (second - first));
    }
    case "seesaw": {
      const heavy = visual[visual.heavier];
      const light = visual.heavier === "left" ? visual.right : visual.left;
      return [prompt.includes("heavier") ? heavy : light];
    }
    case "versus": return [visual.left < visual.right ? "<" : visual.left > visual.right ? ">" : "="];
    case "balance": return numeric((value) => evaluate(visual.left, value) === evaluate(visual.right, value));
    case "clock": return named(clockText(visual.hour, visual.minute));
    case "chart": {
      const count = (id: string) => visual.rows.find((row) => row.sprite === id)!.count;
      if (/most|fewest/.test(prompt)) return best((choice) => count(choice.id), prompt.includes("most"));
      if (prompt.startsWith("How many more")) {
        const [, more, , other] = prompt.match(/^How many more (\w+)( than (\w+))?\?$/)!;
        const named = (word: string) => visual.rows.find((row) => spriteWords[row.sprite].many === word)!.count;
        const rest = other ? named(other) : visual.rows.find((row) => spriteWords[row.sprite].many !== more)!.count;
        return numeric((value) => value === named(more) - rest);
      }
      const row = visual.rows.find((item) => prompt === `How many ${spriteWords[item.sprite].many}?`)!;
      return numeric((value) => value === row.count);
    }
    case "array": return numeric((value) => value === (prompt.includes("?") && prompt.includes("×") ? visual.cols : visual.rows * visual.cols));
    case "compose": {
      const makes = { "two-triangles": "square", "two-squares": "rectangle", "two-half-circles": "circle", "six-triangles": "hexagon", "two-trapezoids": "hexagon" }[visual.recipe];
      return pictures((picture) => picture.v === "shape" && picture.shape === makes);
    }
    case "shape": return named(visual.shape);
    case "parts": return choices.filter((choice) => { const [n, d] = choice.id.split("/").map(Number); return close(n / d, visual.shaded / visual.parts); }).map((choice) => choice.id);
    case "fraction-line": return choices.filter((choice) => { const [n, d] = choice.id.split("/").map(Number); return close(n / d, visual.at / visual.parts); }).map((choice) => choice.id);
    case "bars": {
      if (prompt.includes("greater")) return best((choice) => { const [n, d] = choice.id.split("/").map(Number); return n / d; }, true);
      const wanted = visual.rows[0].shaded / visual.rows[0].parts;
      return pictures((picture) => picture.v === "bars" && close(picture.rows[0].shaded / picture.rows[0].parts, wanted));
    }
    case "round-line": {
      const gap = (value: number) => Math.abs(value - visual.at);
      const nearest = Math.min(gap(visual.from), gap(visual.to));
      return gap(visual.from) === gap(visual.to) ? [String(visual.to)] : numeric((value) => gap(value) === nearest);
    }
    case "group": if (visual.frame === "pairs") return [visual.count % 2 === 0 ? "even" : "odd"];
  }
  // 485 − 125 shows only the starting blocks; the question carries the rest.
  const minus = prompt.match(/(\d+) − (\d+)/);
  const total = minus && visual.v === "blocks" ? Number(minus[1]) - Number(minus[2]) : amount(visual);
  if (game.id === "ten-more") return numeric((value) => value === total! + (prompt.includes("more") ? 10 : -10));
  return numeric((value) => value === total);
}

test("every California K–3 lab, and nothing else, is a play lab", () => {
  const california = visualizationLabCatalog.filter((lab) => /^us-ca-math-(k|p1|p2|p3)-/.test(lab.topicId)).map((lab) => lab.topicId).sort();
  assert.deepEqual([...kidPlayTopicIds].sort(), california);
  assert.equal(hasKidPlayLab("us-ca-math-p4-4-oa-factors-patterns"), false);
  assert.equal(hasKidPlayLab("toString"), false);
  for (const topicId of kidPlayTopicIds) {
    assert.ok(getSignatureLabAssignment(topicId), `${topicId} still needs its signature bench for the grown-ups drawer`);
    assert.ok(kidPlayGames[topicId].length >= 2 && kidPlayGames[topicId].length <= 5, topicId);
    assert.equal(new Set(kidPlayGames[topicId].map((game) => game.id)).size, kidPlayGames[topicId].length, `${topicId} repeats a game`);
  }
});

test("each game practises standards from its own grade and topic", () => {
  for (const { topicId, game } of games) {
    const lab = visualizationLabCatalog.find((item) => item.topicId === topicId)!;
    const standards = lab.californiaAlignment?.standardIds ?? [];
    for (const standard of game.standards) {
      assert.ok(standards.some((id) => withoutCluster(id) === standard), `${topicId}/${game.id}: ${standard} is not in ${standards.join(", ")}`);
    }
  }
});

test("every choice round has exactly one right answer, and it is the marked one", () => {
  let checked = 0;
  everyRound((round, where, game) => {
    if (round.kind !== "choose") return;
    checked += 1;
    const ids = round.choices.map((choice) => choice.id);
    assert.equal(new Set(ids).size, ids.length, `${where}: repeated choice`);
    assert.ok(ids.length >= 2 && ids.length <= (round.visual?.v === "chart" ? 4 : 3), `${where}: ${ids.length} choices`);
    assert.deepEqual(rightAnswers(round, game), [round.answer], `${where}: ${round.prompt.en}`);
  });
  assert.ok(checked > 20_000, `only ${checked} rounds checked`);
});

test("no card is a safe guess: the right answer moves around in every game", () => {
  for (const { topicId, game } of games) {
    const places = new Map<number, number[]>();
    for (let seed = 0; seed < 400; seed += 1) {
      for (const round of game.make(createRng(seed * 7919 + 1))) {
        if (round.kind !== "choose") continue;
        const size = round.choices.length;
        const counts = places.get(size) ?? Array<number>(size).fill(0);
        counts[round.choices.findIndex((choice) => choice.id === round.answer)] += 1;
        places.set(size, counts);
      }
    }
    for (const [size, counts] of places) {
      const share = Math.max(...counts) / counts.reduce((sum, count) => sum + count, 0);
      assert.ok(share <= (size === 2 ? 0.65 : 0.5), `${topicId}/${game.id}: one of ${size} cards is right ${Math.round(share * 100)}% of the time`);
    }
  }
});

test("no turn has a safe guess: the answer to each round changes from game to game", () => {
  for (const { topicId, game } of games) {
    const turns = Array.from({ length: roundsPerGame }, () => new Map<number, number>());
    for (let seed = 0; seed < 400; seed += 1) {
      game.make(createRng(seed * 7919 + 1)).forEach((round, index) => {
        if (round.kind !== "choose") return;
        const place = round.choices.findIndex((choice) => choice.id === round.answer);
        turns[index].set(place, (turns[index].get(place) ?? 0) + 1);
      });
    }
    turns.forEach((places, index) => {
      if (game.id === "round-it" && index === 2) return; // The halfway turn teaches "round up": always the higher ten.
      const counts = [...places.values()];
      const share = Math.max(0, ...counts) / Math.max(1, counts.reduce((sum, count) => sum + count, 0));
      assert.ok(share <= 0.65, `${topicId}/${game.id} round ${index + 1}: one card is right ${Math.round(share * 100)}% of the time`);
    });
  }
});

test("new colours, wrong cards or order do not make a new question", () => {
  const card = (id: string, visual: Visual): Choice => ({ id, visual });
  const cone = (tone: number, wrong: "cube" | "sphere"): Round => ({
    kind: "choose", prompt: { en: "Find the cone!", zh: "", zhHans: "" }, praise: { en: "", zh: "", zhHans: "" }, answer: "yes",
    choices: [card("no-1", { v: "solid", solid: wrong, tone }), card("yes", { v: "solid", solid: "cone", tone })]
  });
  assert.equal(questionKey(cone(1, "cube")), questionKey(cone(3, "sphere")));
  // Checked without questionKey, so a mistake in it cannot hide a repeat.
  for (const { topicId, game } of games) for (const seed of seeds) {
    const shown = game.make(createRng(seed)).flatMap((round) => (round.kind === "choose" && round.visual ? [round.prompt.en + describeVisual(round.visual).en.split(/, | and /).sort()] : []));
    assert.equal(new Set(shown).size, shown.length, `${topicId}/${game.id} seed ${seed}: the same words and picture twice, in some order`);
  }
  const facts = kidPlayGames["us-ca-math-p2-2-oa-fluency-arrays"].find((game) => game.id === "quick-facts")!;
  for (let seed = 0; seed < 3000; seed += 1) {
    const asked = facts.make(createRng(seed)).map((round) => round.prompt.en);
    assert.equal(new Set(asked).size, asked.length, `seed ${seed}: ${asked.join(" ")}`);
  }
});

test("a game never asks the same question twice", () => {
  for (const { topicId, game } of games) {
    for (const seed of seeds) {
      const asked = game.make(createRng(seed)).map(questionKey);
      assert.equal(new Set(asked).size, asked.length, `${topicId}/${game.id} seed ${seed} repeats a question`);
    }
  }
});

test("any tap on the blocks can be taken back with one tap", () => {
  assert.deepEqual(changeBlocks([1, 9], 1, 1), { counts: [2, 0], trade: true });
  assert.deepEqual(changeBlocks([2, 0], 1, -1), { counts: [1, 9], trade: false });
  assert.deepEqual(changeBlocks([1, 0, 0], 2, -1), { counts: [0, 9, 9], trade: false });
  assert.deepEqual(changeBlocks([0, 0], 1, -1).counts, [0, 0]);
  for (let hundreds = 0; hundreds < 3; hundreds += 1) for (let tens = 0; tens < 10; tens += 1) for (let ones = 0; ones < 10; ones += 1) {
    for (const index of [0, 1, 2]) assert.deepEqual(changeBlocks(changeBlocks([hundreds, tens, ones], index, 1).counts, index, -1).counts, [hundreds, tens, ones]);
  }
});

test("the help on the plates counts only what is left, and ends on the answer", () => {
  assert.deepEqual(plateTotals({ plates: 2, each: 3, away: 2 }), [3, 4]);
  everyRound((round, where) => {
    if (round.kind !== "choose" || round.visual?.v !== "plates" || round.visual.loose) return;
    assert.equal(String(plateTotals(round.visual).at(-1)), round.answer, where);
  });
});

test("screen-reader text for a question's picture does not say the answer's name", () => {
  let checked = 0;
  everyRound((round, where) => {
    if (round.kind !== "choose" || !round.visual || !["shape", "solid", "clock"].includes(round.visual.v)) return;
    checked += 1;
    const spoken = describeVisual(round.visual);
    const label = round.choices.find((choice) => choice.id === round.answer)!.label!;
    assert.ok(!spoken.en.includes(label.en) && !spoken.zh.includes(label.zh), `${where}: ${spoken.en}`);
  });
  assert.ok(checked > 1_000, `only ${checked} pictures checked`);
  // Totals stay the child's job too, unless the number itself is printed on the picture.
  everyRound((round, where, game) => {
    if (round.kind !== "choose" || !round.visual) return;
    if (game.id !== "ten-and-more" && !(round.visual.v === "beaker" && round.visual.liters % 5 !== 0)) return;
    const spoken = describeVisual(round.visual);
    for (const said of [spoken.en, spoken.zh, spoken.zhHans ?? ""]) assert.ok(!said.split(/\D+/).includes(round.answer), `${where}: ${said}`);
  });
  assert.equal(describeVisual({ v: "beaker", liters: 7 }).en, "each line is one liter, water 2 lines above the 5");
  assert.equal(describeVisual({ v: "beaker", liters: 4 }).en, "each line is one liter, water 1 line below the 5");
  assert.equal(describeVisual({ v: "beaker", liters: 10 }).en, "water up to the line marked 10");
  assert.equal(describeVisual({ v: "group", sprite: "apple", count: 13, frame: "ten" }).en, "a full frame of 10, 3 apples outside it");
  assert.equal(describeVisual({ v: "chart", each: 5, rows: [{ sprite: "apple", count: 15 }, { sprite: "duck", count: 5 }] }).en, "each circle is 5, apples: 3 circles, ducks: 1 circle");
  // Looks must also tell the choices apart.
  const looks = [...Object.keys(shapeWords).map((shape) => ({ v: "shape", shape, tone: 0 })), ...Object.keys(solidWords).map((solid) => ({ v: "solid", solid, tone: 0 }))] as Visual[];
  assert.equal(new Set(looks.map((visual) => describeVisual(visual).en)).size, looks.length);
  assert.equal(describeVisual({ v: "clock", hour: 12, minute: 37 }).en, "short hand between 12 and 1, long hand 2 small marks past 7");
});

test("hands-on rounds can always be finished", () => {
  everyRound((round, where) => {
    if (round.kind === "count") {
      assert.equal(round.answer, String(round.count), where);
      assert.equal(round.choices.filter((choice) => choice.id === round.answer).length, 1, where);
      assert.equal(new Set(round.choices.map((choice) => choice.id)).size, 3, where);
      assert.ok(round.count <= 20 && (!round.scatter || round.count <= 10), `${where}: outside K.CC.5`);
    } else if (round.kind === "fill") {
      const room = round.board.type === "ten-frame" ? 10 - round.board.filled : round.board.type === "grid" ? round.board.rows * round.board.cols : round.board.parts;
      assert.ok(round.target >= 1 && round.target <= room, where);
    } else if (round.kind === "build") {
      assert.ok(round.target >= round.values[round.values.length - 1] && round.values.includes(1), where);
    } else if (round.kind === "sort") {
      const bins = new Set(round.bins.map((bin) => bin.id));
      assert.ok(round.items.length >= 4 && round.items.length <= 6, where);
      for (const item of round.items) assert.ok(bins.has(item.bin), where);
      for (const bin of bins) assert.ok(round.items.some((item) => item.bin === bin), `${where}: empty ${bin}`);
    } else if (round.kind === "order") {
      const steps = round.sequence.slice(1).map((value, index) => value - round.sequence[index]);
      assert.equal(new Set(steps).size, 1, `${where}: uneven steps ${round.sequence}`);
      assert.ok(round.sequence.length >= 4 && round.sequence.length <= 6, where);
    } else if (round.kind === "hop") {
      assert.ok(round.from >= 0 && round.to <= 20 && round.to - round.from === 10, where);
      for (const spot of [round.start, round.target]) assert.ok(spot >= round.from && spot <= round.to, `${where}: ${spot} is off the line`);
      const [, a, sign, b] = round.prompt.en.match(/(\d+) ([+−]) (\d+)/)!;
      assert.equal(round.target, Number(a) + (sign === "+" ? 1 : -1) * Number(b), where);
    } else if (round.kind === "measure") {
      assert.ok(round.length >= 3 && round.length <= 10, where);
    }
  });
});

test("numbers stay inside the grade's range", () => {
  const limits: Array<[RegExp, number]> = [[/^us-ca-math-k-/, 100], [/^us-ca-math-p1-/, 120], [/^us-ca-math-p2-/, 1000], [/^us-ca-math-p3-/, 1000]];
  everyRound((round, where, _game, topicId) => {
    const limit = limits.find(([pattern]) => pattern.test(topicId))![1];
    const text = `${round.prompt.en} ${round.praise.en} ${"choices" in round ? round.choices.map((choice) => choice.label?.en ?? "").join(" ") : ""}`;
    assert.ok(!/NaN|undefined|Infinity|-\d/.test(text), `${where}: ${text}`);
    for (const number of text.match(/\d+/g) ?? []) assert.ok(Number(number) <= limit, `${where}: ${number} in "${text}"`);
  });
});

test("prompts are short enough for the grade, in every language", () => {
  everyRound((round, where, _game, topicId) => {
    const words = round.prompt.en.split(/\s+/).length;
    const limit = topicId.includes("-math-k-") ? 11 : topicId.includes("-p3-") ? 14 : 12;
    assert.ok(words <= limit, `${where}: ${words} words in "${round.prompt.en}"`);
    for (const text of [round.prompt, round.praise]) assert.ok(text.zh.trim() && (text.zhHans ?? text.zh).trim(), where);
  });
});

test("Simplified Chinese copy has no Traditional characters left in it", () => {
  const check = (text: { zh: string; zhHans?: string }, where: string) => {
    const shown = text.zhHans ?? simplifyChineseText(text.zh, "zh-Hans");
    assert.equal(simplifyChineseText(shown, "zh-Hans"), shown, `${where}: ${shown}`);
  };
  for (const topicId of kidPlayTopicIds) { check(kidPlayLabs[topicId].title, topicId); check(kidPlayLabs[topicId].blurb, topicId); }
  for (const { game } of games) check(game.name, game.id);
  everyRound((round, where) => { check(round.prompt, where); check(round.praise, where); });
});

test("a game always has five rounds, and a new seed gives a new game", () => {
  for (const { topicId, game } of games) {
    for (const seed of seeds.slice(0, 20)) assert.equal(game.make(createRng(seed)).length, roundsPerGame, `${topicId}/${game.id}`);
    assert.deepEqual(game.make(createRng(5)), game.make(createRng(5)), `${game.id} is not repeatable`);
    const variety = new Set(seeds.slice(0, 20).map((seed) => JSON.stringify(game.make(createRng(seed)))));
    assert.ok(variety.size >= 8, `${topicId}/${game.id} only has ${variety.size} different games`);
  }
});

test("signs are spoken as words", () => {
  assert.equal(speakable("8 + 5. Hop to the answer!", "en"), "8 plus 5. Hop to the answer!");
  assert.equal(speakable("4 × ? = 20", "en"), "4 times what number equals 20");
  assert.equal(speakable("What is 9 − 2?", "en"), "What is 9 minus 2?");
  assert.equal(speakable("Paint 5/8!", "en"), "Paint five eighths!");
  assert.equal(speakable("把 5/8 塗上顏色！", "zh"), "把 八分之五 塗上顏色！");
});

test("a game is hands-on or picture cards for every child, not by the luck of the seed", () => {
  for (const { topicId, game } of games) {
    for (const seed of seeds) {
      const handsOn = game.make(createRng(seed)).some((round) => round.kind !== "choose");
      assert.equal(handsOn, isHandsOnGame(game), `${topicId}/${game.id} seed ${seed}`);
    }
  }
});

test("Practice puts hands-on games first and keeps every game", () => {
  for (const topicId of kidPlayTopicIds) {
    const original = kidPlayGames[topicId];
    const ordered = handsOnGamesFirst(original);
    assert.deepEqual(ordered.map((game) => game.id).sort(), original.map((game) => game.id).sort(), topicId);
    const firstCards = ordered.findIndex((game) => !isHandsOnGame(game));
    if (firstCards >= 0) assert.ok(ordered.slice(firstCards).every((game) => !isHandsOnGame(game)), topicId);
  }
});

test("only these three topics still have no hands-on game", () => {
  assert.deepEqual(kidPlayTopicIds.filter((topicId) => !kidPlayGames[topicId].some(isHandsOnGame)), [
    "us-ca-math-p2-2-oa-fluency-arrays",
    "us-ca-math-p3-3-oa-mult-div",
    "us-ca-math-p3-3-nbt-arithmetic"
  ]);
});
