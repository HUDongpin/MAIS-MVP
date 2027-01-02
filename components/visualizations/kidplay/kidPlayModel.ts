import type { KidPlayTopicId } from "@/data/kidPlayLabs";
import type { LocalizedText } from "@/types";

/**
 * The mathematics of the K–3 play labs, with no React and no pixels.
 *
 * A lab is a few games. A game makes five rounds, and every round has exactly
 * one right answer. `kidPlayModel.test.ts` re-derives those answers over many
 * seeds, so a generator can never hand a child an unsolvable round.
 */

// --- Words ----------------------------------------------------------------

/** `zhHans` may be left out only when both scripts write the words the same way. */
function L(en: string, zh: string, zhHans = zh): LocalizedText & { zhHans: string } {
  return { en, zh, zhHans };
}

export type SpriteId =
  | "apple" | "orange" | "poppy" | "shell" | "starfish" | "ladybug" | "duck" | "acorn" | "fish" | "cookie" | "leaf" | "pumpkin";

type SpriteWord = { one: string; many: string; zh: string; zhHans: string; unit: string; unitHans?: string };

export const spriteWords: Record<SpriteId, SpriteWord> = {
  apple: { one: "apple", many: "apples", zh: "蘋果", zhHans: "苹果", unit: "個", unitHans: "个" },
  orange: { one: "orange", many: "oranges", zh: "橙子", zhHans: "橙子", unit: "個", unitHans: "个" },
  poppy: { one: "flower", many: "flowers", zh: "花", zhHans: "花", unit: "朵" },
  shell: { one: "shell", many: "shells", zh: "貝殼", zhHans: "贝壳", unit: "個", unitHans: "个" },
  starfish: { one: "starfish", many: "starfish", zh: "海星", zhHans: "海星", unit: "個", unitHans: "个" },
  ladybug: { one: "ladybug", many: "ladybugs", zh: "瓢蟲", zhHans: "瓢虫", unit: "隻", unitHans: "只" },
  duck: { one: "duck", many: "ducks", zh: "鴨子", zhHans: "鸭子", unit: "隻", unitHans: "只" },
  acorn: { one: "acorn", many: "acorns", zh: "橡果", zhHans: "橡果", unit: "個", unitHans: "个" },
  fish: { one: "fish", many: "fish", zh: "魚", zhHans: "鱼", unit: "條", unitHans: "条" },
  cookie: { one: "cookie", many: "cookies", zh: "餅乾", zhHans: "饼干", unit: "塊", unitHans: "块" },
  leaf: { one: "leaf", many: "leaves", zh: "葉子", zhHans: "叶子", unit: "片" },
  pumpkin: { one: "pumpkin", many: "pumpkins", zh: "南瓜", zhHans: "南瓜", unit: "個", unitHans: "个" }
};

/** "3 apples" / "3 個蘋果" */
export function quantity(count: number, sprite: SpriteId): LocalizedText {
  const word = spriteWords[sprite];
  return {
    en: `${count} ${count === 1 ? word.one : word.many}`,
    zh: `${count} ${word.unit}${word.zh}`,
    zhHans: `${count} ${word.unitHans ?? word.unit}${word.zhHans}`
  };
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const hans = (text: LocalizedText) => text.zhHans ?? text.zh;

const fractionNames: Record<number, [string, string]> = {
  2: ["half", "halves"], 3: ["third", "thirds"], 4: ["fourth", "fourths"], 6: ["sixth", "sixths"], 8: ["eighth", "eighths"]
};
const zhDigits = ["零", "一", "二", "三", "四", "五", "六", "七", "八"];

/** The words a child should hear for a fraction: "three fourths", "四分之三". */
export function fractionWords(numerator: number, denominator: number): LocalizedText {
  const numberWord = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight"][numerator];
  const [one, many] = fractionNames[denominator];
  const zh = `${zhDigits[denominator]}分之${zhDigits[numerator]}`;
  return { en: `${numberWord} ${numerator === 1 ? one : many}`, zh, zhHans: zh };
}

export function clockText(hour: number, minute: number) {
  return `${hour}:${String(minute).padStart(2, "0")}`;
}

// --- Pictures -------------------------------------------------------------

export type ShapeId =
  | "circle" | "triangle" | "square" | "rectangle" | "pentagon" | "hexagon" | "oval"
  | "rhombus" | "trapezoid" | "parallelogram" | "kite" | "right-triangle" | "half-circle";
export type SolidId = "cube" | "sphere" | "cone" | "cylinder";
export type PlaceId = "above" | "below" | "beside" | "front" | "behind";
export type PartShape = "circle" | "square" | "bar";
export type CoinValue = 1 | 5 | 10 | 25;
export type ComposeId = "two-triangles" | "two-squares" | "two-half-circles" | "six-triangles" | "two-trapezoids";

export type Visual =
  | { v: "group"; sprite: SpriteId; count: number; away?: number; plus?: { sprite: SpriteId; count: number }; frame?: "ten" | "pairs" }
  | { v: "text"; text: string }
  | { v: "path"; values: Array<number | null> }
  | { v: "blocks"; hundreds?: number; tens: number; ones: number; plus?: { hundreds?: number; tens: number; ones: number } }
  | { v: "versus"; left: number; right: number; blocks: boolean }
  | { v: "shape"; shape: ShapeId; tone: number; turn?: number; scale?: number }
  | { v: "solid"; solid: SolidId; tone: number }
  | { v: "compose"; recipe: ComposeId }
  | { v: "stick"; length: number; tone: number }
  | { v: "seesaw"; left: SpriteId; right: SpriteId; heavier: "left" | "right" }
  | { v: "sprite"; sprite: SpriteId }
  | { v: "place"; place: PlaceId }
  | { v: "clock"; hour: number; minute: number }
  | { v: "coins"; coins: CoinValue[] }
  | { v: "chart"; rows: Array<{ sprite: SpriteId; count: number }>; each: number }
  | { v: "array"; rows: number; cols: number; sprite: SpriteId }
  | { v: "plates"; plates: number; each: number; sprite: SpriteId; loose?: boolean; away?: number }
  | { v: "parts"; shape: PartShape; parts: number; shaded: number; equal: boolean }
  | { v: "bars"; rows: Array<{ parts: number; shaded: number }>; thin?: boolean }
  | { v: "fraction-line"; parts: number; at: number }
  | { v: "tiles"; rows: number; cols: number; walk?: boolean }
  | { v: "ruler"; length: number; unit: "in" | "cm" }
  | { v: "round-line"; from: number; to: number; at: number }
  | { v: "balance"; left: string; right: string }
  | { v: "beaker"; liters: number }
  | { v: "ten-groups"; groups: number; tens: number };

// --- Rounds ---------------------------------------------------------------

export type Choice = { id: string; label?: LocalizedText; visual?: Visual };
type RoundBase = { prompt: LocalizedText; praise: LocalizedText };

export type ChooseRound = RoundBase & {
  kind: "choose";
  visual?: Visual;
  choices: Choice[];
  answer: string;
  /** Sticks read best one above another, lined up at the left. */
  stacked?: boolean;
};
export type CountRound = RoundBase & { kind: "count"; sprite: SpriteId; count: number; scatter: boolean; choices: Choice[]; answer: string };
export type FillBoard =
  | { type: "ten-frame"; filled: number }
  | { type: "grid"; rows: number; cols: number }
  | { type: "parts"; shape: PartShape; parts: number };
export type FillRound = RoundBase & { kind: "fill"; board: FillBoard; target: number };
export type BuildRound = RoundBase & { kind: "build"; units: "blocks" | "coins"; values: number[]; target: number };
export type SortRound = RoundBase & {
  kind: "sort";
  bins: Array<{ id: string; label: LocalizedText; visual?: Visual }>;
  items: Array<{ bin: string; visual: Visual }>;
};
export type OrderRound = RoundBase & { kind: "order"; sequence: number[]; given: number };
export type HopRound = RoundBase & { kind: "hop"; start: number; target: number; from: number; to: number };
export type MeasureRound = RoundBase & { kind: "measure"; length: number; tone: number };

export type Round =
  | ChooseRound | CountRound | FillRound | BuildRound | SortRound | OrderRound | HopRound | MeasureRound;

export type KidGame = {
  id: string;
  name: LocalizedText;
  /** The picture on the game's button. Most players cannot read yet. */
  icon: Visual;
  /** California CCSSM standards the game practises, for the grown-ups drawer. */
  standards: string[];
  make: (random: Rng) => Round[];
};

export const roundsPerGame = 5;

// --- Chance ---------------------------------------------------------------

export type Rng = () => number;

export function createRng(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

const between = (random: Rng, low: number, high: number) => low + Math.floor(random() * (high - low + 1));
const pick = <T,>(random: Rng, items: readonly T[]) => items[Math.floor(random() * items.length)];

export function shuffle<T>(random: Rng, items: readonly T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

function range(low: number, high: number, step = 1) {
  const values: number[] = [];
  for (let value = low; value <= high; value += step) values.push(value);
  return values;
}

/** Five different numbers, smallest first, so each game starts easy. */
function climb(random: Rng, low: number, high: number, step = 1) {
  return shuffle(random, range(low, high, step)).slice(0, roundsPerGame).sort((a, b) => a - b);
}

const sprites = (random: Rng) => shuffle(random, Object.keys(spriteWords) as SpriteId[]);

const numberLabel = (value: number | string) => L(String(value), String(value), String(value));

/**
 * Three number answers in counting order. The place of the right one is drawn
 * first, then wrong ones are found on each side of it (likely mistakes in `near`
 * come first), so no card is a safe guess.
 */
function numberChoices(random: Rng, answer: number, { min = 0, max = Infinity, step = 1, near = [] as number[] } = {}): Choice[] {
  const nearby = [-3, -2, -1, 1, 2, 3].map((offset) => answer + offset * step);
  const candidates = [...new Set([...shuffle(random, near), ...shuffle(random, nearby)])]
    .filter((value) => value !== answer && value >= min && value <= max);
  const [below, above] = [candidates.filter((value) => value < answer), candidates.filter((value) => value > answer)];
  const place = pick(random, [0, 1, 2].filter((lower) => lower <= below.length && 2 - lower <= above.length));
  return [...below.slice(0, place), answer, ...above.slice(0, 2 - place)]
    .sort((a, b) => a - b)
    .map((value) => ({ id: String(value), label: numberLabel(value) }));
}

function ask(prompt: LocalizedText, answer: number, praise: LocalizedText, choices: Choice[], visual?: Visual): ChooseRound {
  return { kind: "choose", prompt, visual, choices, answer: String(answer), praise };
}

/** Picture answers in a random order. The first one passed in is the right one. */
function pictureRound(random: Rng, prompt: LocalizedText, praise: LocalizedText, options: Visual[], visual?: Visual): ChooseRound {
  const choices = options.map((option, index) => ({ id: index === 0 ? "yes" : `no-${index}`, visual: option }));
  return { kind: "choose", prompt, praise, visual, choices: shuffle(random, choices), answer: "yes" };
}

// --- Shape words ----------------------------------------------------------

export const shapeWords: Record<ShapeId, LocalizedText> = {
  circle: L("circle", "圓形", "圆形"),
  triangle: L("triangle", "三角形"),
  square: L("square", "正方形"),
  rectangle: L("rectangle", "長方形", "长方形"),
  pentagon: L("pentagon", "五邊形", "五边形"),
  hexagon: L("hexagon", "六邊形", "六边形"),
  oval: L("oval", "橢圓形", "椭圆形"),
  rhombus: L("rhombus", "菱形"),
  trapezoid: L("trapezoid", "梯形"),
  parallelogram: L("parallelogram", "平行四邊形", "平行四边形"),
  kite: L("kite", "鳶形", "筝形"),
  "right-triangle": L("triangle", "三角形"),
  "half-circle": L("half circle", "半圓形", "半圆形")
};

export const solidWords: Record<SolidId, LocalizedText> = {
  cube: L("cube", "正方體", "正方体"),
  sphere: L("sphere", "球體", "球体"),
  cone: L("cone", "圓錐體", "圆锥体"),
  cylinder: L("cylinder", "圓柱體", "圆柱体")
};

/** Straight sides on each flat shape; curved outlines have none to count. */
export const straightSides: Record<ShapeId, number> = {
  circle: 0, oval: 0, "half-circle": 1, triangle: 3, "right-triangle": 3, square: 4, rectangle: 4,
  rhombus: 4, trapezoid: 4, parallelogram: 4, kite: 4, pentagon: 5, hexagon: 6
};

const shapePicture = (random: Rng, shape: ShapeId, turned = true): Visual => ({
  v: "shape", shape, tone: between(random, 0, 4), scale: pick(random, [0.85, 1, 1.1]),
  turn: turned ? pick(random, [0, 15, -20, 35]) : 0
});

const an = (word: string) => (/^[aeiou]/.test(word) ? "an" : "a");

// --- Kindergarten ---------------------------------------------------------

function popRound(sequence: number[], given = 0): OrderRound {
  const first = sequence[given];
  const last = sequence[sequence.length - 1];
  return {
    kind: "order", sequence, given,
    prompt: L(`Pop in order. Start at ${first}!`, `按順序戳泡泡，從 ${first} 開始！`, `按顺序戳泡泡，从 ${first} 开始！`),
    praise: L(`You counted to ${last}!`, `你數到 ${last} 了！`, `你数到 ${last} 了！`)
  };
}

const popInOrder: KidGame = {
  id: "pop-in-order", name: L("Pop", "戳泡泡"), icon: { v: "path", values: [1, 2, 3] }, standards: ["K.CC.1", "K.CC.2"],
  make: (random) => [1, between(random, 3, 5), between(random, 7, 9), between(random, 12, 15), between(random, 21, 94)]
    .map((start) => popRound(range(start, start + 4)))
};

const popTens: KidGame = {
  id: "pop-tens", name: L("Tens", "十個十個數", "十个十个数"), icon: { v: "path", values: [10, 20] }, standards: ["K.CC.1"],
  make: (random) => [10, 10, pick(random, [20, 30]), pick(random, [30, 40, 50]), pick(random, [40, 50, 60])]
    .map((start, index) => popRound(range(start, start + (index === 0 ? 30 : index === 1 ? 50 : 40), 10)))
};

function nextRound(random: Rng, first: number): ChooseRound {
  const answer = first + 3;
  return ask(
    L("What comes next?", "下一個是什麼數？", "下一个是什么数？"), answer,
    L(`Yes! ${answer} comes next.`, `對！下一個是 ${answer}。`, `对！下一个是 ${answer}。`),
    numberChoices(random, answer, { min: 1, max: 120 }),
    { v: "path", values: [first, first + 1, first + 2, null] }
  );
}

const nextNumber: KidGame = {
  id: "next-number", name: L("What's next?", "下一個", "下一个"), icon: { v: "path", values: [3, null] }, standards: ["K.CC.2"],
  make: (random) => [between(random, 1, 3), between(random, 4, 7), between(random, 8, 11), between(random, 12, 16), between(random, 21, 90)]
    .map((first) => nextRound(random, first))
};

const tapToCount: KidGame = {
  id: "tap-to-count", name: L("Count", "數一數", "数一数"), icon: { v: "group", sprite: "apple", count: 3 },
  standards: ["K.CC.4", "K.CC.5"],
  make: (random) => {
    const things = sprites(random);
    return [between(random, 2, 3), between(random, 4, 5), between(random, 6, 7), between(random, 8, 10), between(random, 11, 15)].map((count, index) => {
      const words = quantity(count, things[index]);
      const thing = spriteWords[things[index]];
      return {
        kind: "count", sprite: things[index], count,
        // K.CC.5 asks for scattered sets only up to ten.
        scatter: count <= 10 && index % 2 === 1,
        prompt: L(`Tap each ${thing.one}. Count!`, `點一點每${thing.unit}${thing.zh}，數一數！`, `点一点每${thing.unitHans ?? thing.unit}${thing.zhHans}，数一数！`),
        choices: numberChoices(random, count, { min: 1, max: 20 }), answer: String(count),
        praise: L(`Yes! ${words.en}.`, `對！有 ${words.zh}。`, `对！有 ${hans(words)}。`)
      } satisfies CountRound;
    });
  }
};

const whoHasMore: KidGame = {
  id: "who-has-more", name: L("Who has more?", "誰比較多？", "谁比较多？"), icon: { v: "group", sprite: "ladybug", count: 2, plus: { sprite: "duck", count: 1 } },
  standards: ["K.CC.6"],
  make: (random) => {
    const things = sprites(random);
    const asks: Array<"more" | "fewer" | "same"> = ["more", "fewer", "more", "fewer"];
    asks.splice(between(random, 1, 4), 0, "same"); // Not always the same turn, or its place gives it away.
    return asks.map((question, index) => {
      const small = between(random, 2 + Math.floor(index / 2), 5);
      const large = small + (index < 2 ? 3 : between(random, 1, 3));
      const a = things[index * 2];
      const b = things[index * 2 + 1];
      const [countA, countB] = question === "same" ? [small, small] : random() < 0.5 ? [small, large] : [large, small];
      const moreIsA = countA > countB;
      const answer = question === "same" ? "same" : (question === "more") === moreIsA ? "a" : "b";
      const winner = quantity(answer === "a" ? countA : countB, answer === "a" ? a : b);
      const loser = quantity(answer === "a" ? countB : countA, answer === "a" ? b : a);
      return {
        kind: "choose", answer,
        prompt: question === "fewer"
          ? L("Which group has fewer?", "哪一組比較少？", "哪一组比较少？")
          : L("Which group has more?", "哪一組比較多？", "哪一组比较多？"),
        choices: [
          { id: "a", visual: { v: "group", sprite: a, count: countA } },
          { id: "b", visual: { v: "group", sprite: b, count: countB } },
          { id: "same", label: L("Same", "一樣多", "一样多") }
        ],
        praise: question === "same"
          ? L(`Yes! Both have ${small}.`, `對！兩邊都有 ${small}。`, `对！两边都有 ${small}。`)
          : question === "more"
            ? L(`${winner.en} are more than ${loser.en}.`, `${winner.zh}比${loser.zh}多。`, `${hans(winner)}比${hans(loser)}多。`)
            : L(`${winner.en} are fewer than ${loser.en}.`, `${winner.zh}比${loser.zh}少。`, `${hans(winner)}比${hans(loser)}少。`)
      } satisfies ChooseRound;
    });
  }
};

const biggerNumber: KidGame = {
  id: "bigger-number", name: L("Bigger number", "大數字", "大数字"), icon: { v: "text", text: "8 3" }, standards: ["K.CC.7"],
  make: (random) => {
    // Far apart first, then close together; never the same pair twice.
    const pairs = (gaps: number[]) => shuffle(random, range(1, 7).flatMap((small) => gaps.map((gap) => [small, small + gap])).filter(([, large]) => large <= 10));
    const [far, near] = [pairs([3, 4, 5]).slice(0, 2), pairs([1, 2]).slice(0, 3)];
    return [...far, ...near].map(([small, large], index) => {
      const round = index + 1;
      const wantsLess = round === 3 || round === 5;
      const answer = wantsLess ? small : large;
      return ask(
        wantsLess ? L("Which number is less?", "哪個數比較小？", "哪个数比较小？") : L("Which number is greater?", "哪個數比較大？", "哪个数比较大？"),
        answer,
        wantsLess
          ? L(`Yes! ${small} is less than ${large}.`, `對！${small} 比 ${large} 小。`, `对！${small} 比 ${large} 小。`)
          : L(`Yes! ${large} is greater than ${small}.`, `對！${large} 比 ${small} 大。`, `对！${large} 比 ${small} 大。`),
        shuffle(random, [small, large]).map((value) => ({ id: String(value), label: numberLabel(value) }))
      );
    });
  }
};

const fillTheTen: KidGame = {
  id: "fill-the-ten", name: L("Fill to 10", "填滿十格", "填满十格"), icon: { v: "group", sprite: "orange", count: 7, frame: "ten" }, standards: ["K.OA.4"],
  make: (random) => shuffle(random, range(1, 9)).slice(0, roundsPerGame).sort((a, b) => b - a).map((filled) => ({
    kind: "fill", board: { type: "ten-frame", filled }, target: 10 - filled,
    prompt: L(`There are ${filled}. Make 10!`, `這裡有 ${filled} 個，湊成 10！`, `这里有 ${filled} 个，凑成 10！`),
    praise: L(`${filled} and ${10 - filled} make 10!`, `${filled} 和 ${10 - filled} 合起來是 10！`, `${filled} 和 ${10 - filled} 合起来是 10！`)
  }))
};

const putTogether: KidGame = {
  id: "put-together", name: L("Put together", "合起來", "合起来"), icon: { v: "group", sprite: "apple", count: 2, plus: { sprite: "leaf", count: 1 } },
  standards: ["K.OA.1", "K.OA.2", "K.OA.5"],
  make: (random) => {
    const things = sprites(random);
    return climb(random, 3, 10).map((whole, index) => {
      const a = between(random, 1, whole - 1);
      const b = whole - a;
      const first = quantity(a, things[index * 2]);
      const second = quantity(b, things[index * 2 + 1]);
      return ask(
        L(`${first.en} and ${second.en}. How many in all?`, `${first.zh}和${second.zh}，一共有多少？`, `${hans(first)}和${hans(second)}，一共有多少？`),
        whole, L(`${a} and ${b} make ${whole}!`, `${a} 和 ${b} 合起來是 ${whole}！`, `${a} 和 ${b} 合起来是 ${whole}！`),
        // A little past 10, or a whole of 10 would always be the last card.
        numberChoices(random, whole, { min: 1, max: 12 }),
        { v: "group", sprite: things[index * 2], count: a, plus: { sprite: things[index * 2 + 1], count: b } }
      );
    });
  }
};

function awayRound(random: Rng, sprite: SpriteId, whole: number, away: number, max: number): ChooseRound {
  const start = quantity(whole, sprite);
  const left = whole - away;
  const unit = spriteWords[sprite].unit;
  const unitHans = spriteWords[sprite].unitHans ?? unit;
  return ask(
    L(`${start.en}. ${away} ${away === 1 ? "goes" : "go"} away. How many are left?`, `${start.zh}，走了 ${away} ${unit}，還剩多少？`, `${hans(start)}，走了 ${away} ${unitHans}，还剩多少？`),
    left, L(`${whole} take away ${away} is ${left}!`, `${whole} 減 ${away} 是 ${left}！`, `${whole} 减 ${away} 是 ${left}！`),
    numberChoices(random, left, { min: 0, max }), { v: "group", sprite, count: whole, away }
  );
}

const takeAway: KidGame = {
  id: "take-away", name: L("Take away", "拿走"), icon: { v: "group", sprite: "duck", count: 3, away: 1 }, standards: ["K.OA.1", "K.OA.2", "K.OA.5"],
  make: (random) => climb(random, 3, 10).map((whole, index) =>
    awayRound(random, pick(random, ["duck", "ladybug", "fish"] as const), whole, between(random, 1, Math.min(whole - 1, index + 2)), 10))
};

const whichMakes: KidGame = {
  id: "which-makes", name: L("Which makes it?", "哪個合起來是？", "哪个合起来是？"), icon: { v: "group", sprite: "acorn", count: 2, plus: { sprite: "poppy", count: 3 } },
  standards: ["K.OA.3"],
  make: (random) => climb(random, 4, 10).map((whole) => {
    const pair = sprites(random);
    const split = (total: number): Visual => {
      const a = between(random, 1, total - 1);
      return { v: "group", sprite: pair[0], count: a, plus: { sprite: pair[1], count: total - a } };
    };
    const wrong = shuffle(random, [whole - 2, whole - 1, whole + 1, whole + 2].filter((total) => total >= 2 && total <= 10)).slice(0, 2);
    return pictureRound(random,
      L(`Which one makes ${whole}?`, `哪一張合起來是 ${whole}？`, `哪一张合起来是 ${whole}？`),
      L(`Yes! That makes ${whole}.`, `對！合起來是 ${whole}。`, `对！合起来是 ${whole}。`),
      [split(whole), ...wrong.map(split)]);
  })
};

const buildRound = (target: number, values: number[], praise: LocalizedText): BuildRound => ({
  kind: "build", units: "blocks", values, target, praise, prompt: L(`Build ${target}!`, `拼出 ${target}！`)
});

const buildTeens: KidGame = {
  id: "build-teens", name: L("Build it", "拼一拼"), icon: { v: "blocks", tens: 1, ones: 3 }, standards: ["K.NBT.1"],
  make: (random) => climb(random, 11, 19).map((target) => buildRound(target, [10, 1],
    L(`${target} is 10 and ${target - 10}!`, `${target} 是 10 和 ${target - 10}！`)))
};

const tenAndMore: KidGame = {
  id: "ten-and-more", name: L("Ten and more", "十和幾", "十和几"), icon: { v: "group", sprite: "orange", count: 12, frame: "ten" }, standards: ["K.NBT.1"],
  make: (random) => {
    const things = sprites(random);
    return climb(random, 11, 19).map((total, index) => ask(
      L(`10 and ${total - 10} more. How many?`, `10 個，再加 ${total - 10} 個，是多少？`, `10 个，再加 ${total - 10} 个，是多少？`), total,
      L(`10 and ${total - 10} make ${total}!`, `10 和 ${total - 10} 合起來是 ${total}！`, `10 和 ${total - 10} 合起来是 ${total}！`),
      numberChoices(random, total, { min: 10, max: 20 }), { v: "group", sprite: things[index], count: total, frame: "ten" }
    ));
  }
};

const findTeens: KidGame = {
  id: "find-teens", name: L("Find it", "找一找"), icon: { v: "text", text: "14" }, standards: ["K.NBT.1"],
  make: (random) => climb(random, 11, 19).map((target) => {
    const wrong = shuffle(random, range(11, 19).filter((value) => value !== target)).slice(0, 2);
    return pictureRound(random, L(`Which one shows ${target}?`, `哪一張是 ${target}？`, `哪一张是 ${target}？`),
      L(`Yes! 1 ten and ${plural(target - 10, "one")}.`, `對！1 個十和 ${target - 10} 個一。`, `对！1 个十和 ${target - 10} 个一。`),
      [target, ...wrong].map((value): Visual => ({ v: "blocks", tens: 1, ones: value - 10 })));
  })
};

function lengthRound(random: Rng, lengths: number[], longest: boolean): ChooseRound {
  const answer = longest ? Math.max(...lengths) : Math.min(...lengths);
  const tones = shuffle(random, [0, 1, 2, 3, 4]);
  const superlative = lengths.length > 2;
  return {
    kind: "choose", stacked: true, answer: String(answer),
    prompt: longest
      ? superlative ? L("Which is longest?", "哪一條最長？", "哪一条最长？") : L("Which is longer?", "哪一條比較長？", "哪一条比较长？")
      : superlative ? L("Which is shortest?", "哪一條最短？", "哪一条最短？") : L("Which is shorter?", "哪一條比較短？", "哪一条比较短？"),
    praise: superlative
      ? longest ? L("Yes! That one is longest.", "對！這條最長。", "对！这条最长。") : L("Yes! That one is shortest.", "對！這條最短。", "对！这条最短。")
      : longest ? L("Yes! That one is longer.", "對！這條比較長。", "对！这条比较长。") : L("Yes! That one is shorter.", "對！這條比較短。", "对！这条比较短。"),
    choices: shuffle(random, lengths).map((length, index) => ({ id: String(length), visual: { v: "stick", length, tone: tones[index] } }))
  };
}

const longOrShort: KidGame = {
  id: "long-or-short", name: L("Long or short", "長和短", "长和短"), icon: { v: "stick", length: 9, tone: 1 }, standards: ["K.MD.1", "K.MD.2"],
  make: (random) => [5, 4, 3, 2, 2].map((gap, index) => {
    const small = between(random, 3, 10 - gap);
    return lengthRound(random, [small, small + gap], index % 2 === 0);
  })
};

/** Everyday weights, far enough apart that no child should have to argue. */
const weights: Array<[SpriteId, number]> = [["leaf", 1], ["ladybug", 1], ["acorn", 2], ["apple", 3], ["duck", 4], ["pumpkin", 5]];

const heavyOrLight: KidGame = {
  id: "heavy-or-light", name: L("Heavy or light", "輕和重", "轻和重"), icon: { v: "seesaw", left: "pumpkin", right: "leaf", heavier: "left" }, standards: ["K.MD.1", "K.MD.2"],
  make: (random) => {
    const pairs = weights.flatMap(([heavy, a]) => weights.filter(([, b]) => a - b >= 2).map(([light]) => [heavy, light] as const));
    return shuffle(random, pairs).slice(0, roundsPerGame).map(([heavy, light], index) => {
      const heavier: "left" | "right" = random() < 0.5 ? "left" : "right";
      const left = heavier === "left" ? heavy : light;
      const right = heavier === "left" ? light : heavy;
      const wantsHeavy = index % 2 === 0;
      const answer = wantsHeavy ? heavy : light;
      const word = spriteWords[answer];
      return {
        kind: "choose", answer, visual: { v: "seesaw", left, right, heavier },
        prompt: wantsHeavy ? L("Which is heavier?", "哪個比較重？", "哪个比较重？") : L("Which is lighter?", "哪個比較輕？", "哪个比较轻？"),
        praise: wantsHeavy
          ? L(`Yes! The ${word.one} is heavier. It goes down.`, `對！${word.zh}比較重，會往下沉。`, `对！${word.zhHans}比较重，会往下沉。`)
          : L(`Yes! The ${word.one} is lighter. It goes up.`, `對！${word.zh}比較輕，會往上升。`, `对！${word.zhHans}比较轻，会往上升。`),
        choices: [left, right].map((sprite) => ({ id: sprite, visual: { v: "sprite", sprite } }))
      } satisfies ChooseRound;
    });
  }
};

const sortBaskets: KidGame = {
  id: "sort-baskets", name: L("Sort", "分一分"), icon: { v: "chart", rows: [{ sprite: "shell", count: 2 }, { sprite: "starfish", count: 3 }], each: 1 }, standards: ["K.MD.3"],
  make: (random) => {
    const things = sprites(random);
    const sortOf = (kinds: SpriteId[], total: number): SortRound => {
      const items = shuffle(random, [...kinds, ...range(1, total - kinds.length).map(() => pick(random, kinds))]);
      return {
        kind: "sort", prompt: L("Which basket does it go in?", "它要放進哪個籃子？", "它要放进哪个篮子？"),
        praise: L("All sorted!", "全部分好了！"),
        bins: kinds.map((sprite) => {
          const word = spriteWords[sprite];
          return { id: sprite, label: { en: word.many, zh: word.zh, zhHans: word.zhHans }, visual: { v: "sprite", sprite } };
        }),
        items: items.map((sprite) => ({ bin: sprite, visual: { v: "sprite", sprite } }))
      };
    };
    const mostRound = (kinds: SpriteId[], wantsMost: boolean): ChooseRound => {
      const counts = shuffle(random, range(1, 6)).slice(0, kinds.length);
      const wanted = wantsMost ? Math.max(...counts) : Math.min(...counts);
      const answer = kinds[counts.indexOf(wanted)];
      const word = quantity(wanted, answer);
      return {
        kind: "choose", answer, visual: { v: "chart", each: 1, rows: kinds.map((sprite, index) => ({ sprite, count: counts[index] })) },
        prompt: wantsMost ? L("Which has the most?", "哪一種最多？", "哪一种最多？") : L("Which has the fewest?", "哪一種最少？", "哪一种最少？"),
        praise: L(`Yes! ${word.en}.`, `對！${word.zh}。`, `对！${hans(word)}。`),
        choices: kinds.map((sprite) => ({ id: sprite, visual: { v: "sprite", sprite } }))
      };
    };
    return [
      sortOf(things.slice(0, 2), 4), mostRound(things.slice(2, 5), true), sortOf(things.slice(5, 7), 5),
      mostRound(things.slice(7, 10), false), sortOf(things.slice(9, 12), 6)
    ];
  }
};

const findShapes: KidGame = {
  id: "find-shapes", name: L("Find the shape", "找圖形", "找图形"), icon: { v: "shape", shape: "triangle", tone: 0 }, standards: ["K.G.2"],
  make: (random) => shuffle(random, ["circle", "triangle", "square", "rectangle", "hexagon"] as ShapeId[]).map((target) => {
    // A square IS a rectangle, so the two never compete in one round.
    const clash: ShapeId[] = target === "rectangle" ? ["square"] : target === "square" ? ["rectangle"] : [];
    const wrong = shuffle(random, (["circle", "triangle", "square", "rectangle", "hexagon"] as ShapeId[])
      .filter((shape) => shape !== target && !clash.includes(shape))).slice(0, 2);
    const word = shapeWords[target];
    return pictureRound(random, L(`Find the ${word.en}!`, `找出${word.zh}！`, `找出${hans(word)}！`),
      L(`Yes! That is a ${word.en}.`, `對！這是${word.zh}。`, `对！这是${hans(word)}。`),
      [target, ...wrong].map((shape) => shapePicture(random, shape)));
  })
};

const placeWords: Record<PlaceId, { prompt: LocalizedText; praise: LocalizedText }> = {
  above: { prompt: L("Find Sunny above the box!", "找出在箱子上方的陽陽！", "找出在箱子上方的阳阳！"), praise: L("Yes! Above the box.", "對！在箱子上方。", "对！在箱子上方。") },
  below: { prompt: L("Find Sunny below the box!", "找出在箱子下方的陽陽！", "找出在箱子下方的阳阳！"), praise: L("Yes! Below the box.", "對！在箱子下方。", "对！在箱子下方。") },
  beside: { prompt: L("Find Sunny beside the box!", "找出在箱子旁邊的陽陽！", "找出在箱子旁边的阳阳！"), praise: L("Yes! Beside the box.", "對！在箱子旁邊。", "对！在箱子旁边。") },
  front: { prompt: L("Find Sunny in front of the box!", "找出在箱子前面的陽陽！", "找出在箱子前面的阳阳！"), praise: L("Yes! In front of the box.", "對！在箱子前面。", "对！在箱子前面。") },
  behind: { prompt: L("Find Sunny behind the box!", "找出在箱子後面的陽陽！", "找出在箱子后面的阳阳！"), praise: L("Yes! Behind the box.", "對！在箱子後面。", "对！在箱子后面。") }
};

const whereIsSunny: KidGame = {
  id: "where-is-sunny", name: L("Where is Sunny?", "陽陽在哪裡？", "阳阳在哪里？"), icon: { v: "place", place: "behind" }, standards: ["K.G.1"],
  make: (random) => {
    const places = Object.keys(placeWords) as PlaceId[];
    return shuffle(random, places).map((place) => pictureRound(random, placeWords[place].prompt, placeWords[place].praise,
      [place, ...shuffle(random, places.filter((other) => other !== place)).slice(0, 2)].map((id): Visual => ({ v: "place", place: id }))));
  }
};

const flatOrSolid: KidGame = {
  id: "flat-or-solid", name: L("Flat or solid", "平面和立體", "平面和立体"), icon: { v: "solid", solid: "cube", tone: 2 }, standards: ["K.G.3"],
  make: (random) => range(1, roundsPerGame).map((round) => {
    const flats = shuffle(random, ["circle", "triangle", "square", "rectangle", "hexagon"] as ShapeId[]).slice(0, 2);
    const solids = shuffle(random, ["cube", "sphere", "cone", "cylinder"] as SolidId[]);
    const tone = (round + 1) % 5;
    if (round % 2 === 1) {
      return {
        kind: "sort", prompt: L("Flat or solid?", "平面還是立體？", "平面还是立体？"), praise: L("You know flat and solid!", "你會分平面和立體了！", "你会分平面和立体了！"),
        bins: [
          { id: "flat", label: L("Flat", "平面"), visual: { v: "shape", shape: "square", tone: 1 } },
          { id: "solid", label: L("Solid", "立體", "立体"), visual: { v: "solid", solid: "cube", tone: 1 } }
        ],
        items: shuffle(random, [
          ...flats.map((shape) => ({ bin: "flat", visual: { v: "shape", shape, tone } as Visual })),
          ...solids.slice(0, 2).map((solid) => ({ bin: "solid", visual: { v: "solid", solid, tone } as Visual }))
        ])
      } satisfies SortRound;
    }
    const word = solidWords[solids[0]];
    return pictureRound(random, L(`Find the ${word.en}!`, `找出${word.zh}！`, `找出${hans(word)}！`),
      L(`Yes! That is a ${word.en}.`, `對！這是${word.zh}。`, `对！这是${hans(word)}。`),
      solids.slice(0, 3).map((solid): Visual => ({ v: "solid", solid, tone: between(random, 0, 4) })));
  })
};

// --- Grade 1 --------------------------------------------------------------

const frogHops: KidGame = {
  id: "frog-hops", name: L("Frog hops", "青蛙跳"), icon: { v: "text", text: "+ −" }, standards: ["1.OA.5", "1.OA.6"],
  make: (random) => [false, true, false, true, random() < 0.5].map((back, index) => {
    const hops = between(random, 2, 3 + Math.ceil(index / 2));
    const start = back ? between(random, hops + 2, index < 2 ? 10 : 19) : between(random, 2, (index < 2 ? 10 : 19) - hops);
    const target = back ? start - hops : start + hops;
    const from = Math.max(0, Math.min(10, Math.min(start, target) - 2));
    const sentence = `${start} ${back ? "−" : "+"} ${hops}`;
    return {
      kind: "hop", start, target, from, to: from + 10,
      prompt: L(`${sentence}. Hop to the answer!`, `${sentence}，跳到答案！`),
      praise: L(`${sentence} = ${target}!`, `${sentence} = ${target}！`)
    };
  })
};

const storyTime: KidGame = {
  id: "story-time", name: L("Story time", "故事題", "故事题"), icon: { v: "group", sprite: "fish", count: 2, plus: { sprite: "fish", count: 2 } }, standards: ["1.OA.1"],
  make: (random) => {
    const [first, second, ...rest] = sprites(random);
    const addA = between(random, 5, 9);
    const addB = between(random, 2, 6);
    const joined = (sprite: SpriteId, a: number, b: number) => {
      const start = quantity(a, sprite);
      return ask(
        L(`${start.en}. You find ${b} more. How many now?`, `${start.zh}，又找到 ${b} ${spriteWords[sprite].unit}，現在有多少？`, `${hans(start)}，又找到 ${b} ${spriteWords[sprite].unitHans ?? spriteWords[sprite].unit}，现在有多少？`),
        a + b, L(`${a} + ${b} = ${a + b}!`, `${a} + ${b} = ${a + b}！`), numberChoices(random, a + b, { min: 1, max: 20 }),
        { v: "group", sprite, count: a, plus: { sprite, count: b } });
    };
    const compare = (a: SpriteId, b: SpriteId): ChooseRound => {
      const less = between(random, 3, 7);
      const gap = between(random, 2, 4);
      const [word, other] = [spriteWords[a], spriteWords[b]];
      return ask(
        L(`How many more ${word.many} than ${other.many}?`, `${word.zh}比${other.zh}多多少？`, `${word.zhHans}比${other.zhHans}多多少？`), gap,
        L(`${less + gap} − ${less} = ${gap}!`, `${less + gap} − ${less} = ${gap}！`), numberChoices(random, gap, { min: 1, max: 12 }),
        { v: "chart", each: 1, rows: [{ sprite: a, count: less + gap }, { sprite: b, count: less }] });
    };
    return [
      joined(first, addA, addB), awayRound(random, "duck", between(random, 9, 12), between(random, 2, 4), 20), compare(second, rest[0]),
      joined(rest[1], between(random, 8, 11), between(random, 4, 8)), awayRound(random, "fish", between(random, 13, 18), between(random, 4, 8), 20)
    ];
  }
};

const makeItEqual: KidGame = {
  id: "make-it-equal", name: L("Make it equal", "變成一樣", "变成一样"), icon: { v: "balance", left: "2+?", right: "5" }, standards: ["1.OA.7", "1.OA.8"],
  make: (random) => climb(random, 5, 18).map((total, index) => {
    const missing = between(random, 1, Math.min(9, total - 1));
    const known = total - missing;
    const [left, right] = [
      [`${known} + ?`, `${total}`], [`? + ${known}`, `${total}`], [`${total}`, `${known} + ?`]
    ][index % 3];
    return ask(L("What number makes both sides equal?", "填什麼數，兩邊才一樣？", "填什么数，两边才一样？"), missing,
      L(`Yes! ${known} + ${missing} = ${total}.`, `對！${known} + ${missing} = ${total}。`, `对！${known} + ${missing} = ${total}。`),
      numberChoices(random, missing, { min: 0, max: 20 }), { v: "balance", left, right });
  })
};

const buildTens: KidGame = {
  id: "build-tens", name: L("Build it", "拼一拼"), icon: { v: "blocks", tens: 2, ones: 4 }, standards: ["1.NBT.2"],
  make: (random) => [between(random, 12, 19), 20 + between(random, 1, 9), 10 * between(random, 3, 6), between(random, 41, 69), between(random, 71, 99)]
    .map((target) => {
      const tens = Math.floor(target / 10);
      const ones = target % 10;
      return buildRound(target, [10, 1], L(
        `${target} is ${plural(tens, "ten")} and ${plural(ones, "one")}!`,
        `${target} 是 ${tens} 個十和 ${ones} 個一！`, `${target} 是 ${tens} 个十和 ${ones} 个一！`));
    })
};

function compareRound(left: number, right: number, blocks: boolean): ChooseRound {
  const answer = left < right ? "<" : left > right ? ">" : "=";
  const words = left < right ? ["is less than", "小於", "小于"] : left > right ? ["is greater than", "大於", "大于"] : ["is equal to", "等於", "等于"];
  return {
    kind: "choose", answer, visual: { v: "versus", left, right, blocks },
    prompt: L("Which sign goes in the middle?", "中間要放哪個符號？", "中间要放哪个符号？"),
    choices: ["<", "=", ">"].map((sign) => ({ id: sign, label: numberLabel(sign) })),
    praise: L(`Yes! ${left} ${words[0]} ${right}.`, `對！${left} ${words[1]} ${right}。`, `对！${left} ${words[2]} ${right}。`)
  };
}

const compareTens: KidGame = {
  id: "compare-tens", name: L("Which is more?", "比大小"), icon: { v: "text", text: "< >" }, standards: ["1.NBT.3"],
  make: (random) => {
    const tens = between(random, 2, 7);
    const same = between(random, 21, 69);
    const swapA = between(random, 2, 5);
    const swapB = between(random, swapA + 1, 8);
    const pairs = [
      [10 * tens + 3, 10 * (tens + 2) + 3],
      [10 * tens + between(random, 6, 9), 10 * tens + between(random, 1, 4)],
      // Reversed digits: the tens decide, not the ones.
      [10 * swapB + swapA, 10 * swapA + swapB],
      [10 * swapA + 9, 10 * (swapA + 1)]
    ].map((pair) => shuffle(random, pair));
    pairs.splice(between(random, 1, 4), 0, [same, same]);
    return pairs.map(([left, right]) => compareRound(left, right, true));
  }
};

const tenMore: KidGame = {
  id: "ten-more", name: L("Ten more", "多十個", "多十个"), icon: { v: "text", text: "+10" }, standards: ["1.NBT.5"],
  make: (random) => climb(random, 21, 79).map((start, index) => {
    const more = index % 2 === 0;
    const answer = more ? start + 10 : start - 10;
    return ask(
      more ? L(`What is 10 more than ${start}?`, `比 ${start} 多 10 是多少？`) : L(`What is 10 less than ${start}?`, `比 ${start} 少 10 是多少？`),
      answer, more ? L(`${start} + 10 = ${answer}!`, `${start} + 10 = ${answer}！`) : L(`${start} − 10 = ${answer}!`, `${start} − 10 = ${answer}！`),
      numberChoices(random, answer, { min: 1, max: 100, near: [more ? start + 1 : start - 1, more ? start - 10 : start + 10] }),
      { v: "blocks", tens: Math.floor(start / 10), ones: start % 10 });
  })
};

const countTo120: KidGame = {
  id: "count-to-120", name: L("What's next?", "下一個", "下一个"), icon: { v: "path", values: [99, null] }, standards: ["1.NBT.1"],
  make: (random) => [between(random, 27, 29), between(random, 47, 58), 97, between(random, 100, 106), between(random, 108, 117)]
    .map((first) => nextRound(random, first))
};

const cubeTrain: KidGame = {
  id: "cube-train", name: L("Measure", "量一量"), icon: { v: "stick", length: 8, tone: 2 }, standards: ["1.MD.2"],
  make: (random) => climb(random, 3, 10).map((length) => ({
    kind: "measure", length, tone: between(random, 0, 4),
    prompt: L("Add cubes. Make the train just as long!", "加上方塊，跟它一樣長！", "加上方块，跟它一样长！"),
    praise: L(`It is ${length} cubes long!`, `它有 ${length} 個方塊長！`, `它有 ${length} 个方块长！`)
  }))
};

function clockRound(random: Rng, hour: number, minute: number, step: number): ChooseRound {
  const text = clockText(hour, minute);
  const wrap = (value: number) => ((value + 11) % 12) + 1;
  // Typical slips: the next hour, and reading the minute hand's number wrongly.
  const wrong = [
    clockText(wrap(hour + 1), minute), clockText(wrap(hour - 1), minute),
    ...(step === 30 ? [clockText(hour, minute === 0 ? 30 : 0)] : [clockText(hour, (minute + step) % 60), clockText(hour, (minute + 60 - step) % 60)])
  ].filter((value) => value !== text);
  const choices = shuffle(random, [text, ...shuffle(random, [...new Set(wrong)]).slice(0, 2)]);
  return {
    kind: "choose", answer: text, visual: { v: "clock", hour, minute },
    prompt: L("What time is it?", "現在是幾點？", "现在是几点？"),
    praise: L(`Yes! It is ${text}.`, `對！現在是 ${text}。`, `对！现在是 ${text}。`),
    choices: choices.map((value) => ({ id: value, label: numberLabel(value) }))
  };
}

const clockGame = (grade: 1 | 2 | 3): KidGame => ({
  id: `clock-${grade}`, name: L("Clock", "時鐘", "时钟"), icon: { v: "clock", hour: 3, minute: grade === 1 ? 0 : 15 },
  standards: [grade === 1 ? "1.MD.3" : grade === 2 ? "2.MD.7" : "3.MD.1"],
  make: (random) => shuffle(random, range(1, 12)).slice(0, roundsPerGame).map((hour, index) => {
    if (grade === 1) return clockRound(random, hour, index < 2 ? 0 : index === 3 ? 0 : 30, 30);
    if (grade === 2) return clockRound(random, hour, index === 0 ? 30 : index === 1 ? 15 : 5 * between(random, 1, 11), 5);
    return clockRound(random, hour, index === 0 ? 45 : 5 * between(random, 1, 10) + between(random, 1, 4), index === 0 ? 15 : 1);
  })
});

const whichIsLongest: KidGame = {
  id: "which-is-longest", name: L("Longest", "最長", "最长"), icon: { v: "stick", length: 10, tone: 0 }, standards: ["1.MD.1"],
  make: (random) => range(1, roundsPerGame).map((round) => {
    const start = between(random, 2, 4);
    const gaps = round <= 2 ? [3, 3] : shuffle(random, [1, 2]);
    return lengthRound(random, [start, start + gaps[0], start + gaps[0] + gaps[1]], round % 2 === 1);
  })
};

function chartRounds(random: Rng, each: number, rowCount: number, maxPictures: number, compareToo: boolean): ChooseRound[] {
  return range(1, roundsPerGame).map((round) => {
    const things = sprites(random).slice(0, rowCount);
    const pictures = shuffle(random, range(1, maxPictures)).slice(0, rowCount);
    const rows = things.map((sprite, index) => ({ sprite, count: pictures[index] * each }));
    const visual: Visual = { v: "chart", rows, each };
    const options = { min: 0, step: each };
    if (round === 2) {
      const best = rows.reduce((top, row) => (row.count > top.count ? row : top));
      const words = quantity(best.count, best.sprite);
      return {
        kind: "choose", visual, answer: best.sprite, prompt: L("Which has the most?", "哪一種最多？", "哪一种最多？"),
        praise: L(`Yes! ${words.en}.`, `對！${words.zh}。`, `对！${hans(words)}。`),
        choices: rows.map((row) => ({ id: row.sprite, visual: { v: "sprite", sprite: row.sprite } }))
      };
    }
    if (compareToo && round >= 3) {
      const [high, low] = [...rows].sort((a, b) => b.count - a.count);
      const word = spriteWords[high.sprite];
      const other = spriteWords[low.sprite];
      return ask(
        L(`How many more ${word.many} than ${other.many}?`, `${word.zh}比${other.zh}多多少？`, `${word.zhHans}比${other.zhHans}多多少？`),
        high.count - low.count, L(`${high.count} − ${low.count} = ${high.count - low.count}!`, `${high.count} − ${low.count} = ${high.count - low.count}！`),
        numberChoices(random, high.count - low.count, options), visual);
    }
    const asked = rows[between(random, 0, rows.length - 1)];
    const word = spriteWords[asked.sprite];
    const words = quantity(asked.count, asked.sprite);
    return ask(L(`How many ${word.many}?`, `有多少${word.unit}${word.zh}？`, `有多少${word.unitHans ?? word.unit}${word.zhHans}？`), asked.count,
      L(`Yes! ${words.en}.`, `對！${words.zh}。`, `对！${hans(words)}。`), numberChoices(random, asked.count, options), visual);
  });
}

const chartGame = (grade: 1 | 2 | 3): KidGame => ({
  id: `chart-${grade}`, name: L("Chart", "圖表", "图表"), icon: { v: "chart", rows: [{ sprite: "apple", count: 3 }, { sprite: "orange", count: 2 }], each: 1 },
  standards: [grade === 1 ? "1.MD.4" : grade === 2 ? "2.MD.10" : "3.MD.3"],
  make: (random) => grade === 1 ? chartRounds(random, 1, 3, 6, false) : grade === 2 ? chartRounds(random, 1, 4, 9, true) : chartRounds(random, pick(random, [2, 5, 10]), 3, 6, true)
});

function sidesRound(random: Rng, target: ShapeId, wrong: ShapeId[]): ChooseRound {
  const sides = straightSides[target];
  const word = shapeWords[target];
  return pictureRound(random,
    L(`Find the shape with ${sides} sides!`, `找出有 ${sides} 條邊的圖形！`, `找出有 ${sides} 条边的图形！`),
    L(`Yes! ${sides} sides: ${an(word.en)} ${word.en}.`, `對！${sides} 條邊，是${word.zh}。`, `对！${sides} 条边，是${hans(word)}。`),
    [target, ...wrong].map((shape) => shapePicture(random, shape)));
}

const shapeDetective: KidGame = {
  id: "shape-detective", name: L("Detective", "小偵探", "小侦探"), icon: { v: "shape", shape: "hexagon", tone: 3 }, standards: ["1.G.1"],
  make: (random) => [
    sidesRound(random, "triangle", ["square", "circle"]), sidesRound(random, "rectangle", ["triangle", "oval"]),
    sidesRound(random, "right-triangle", ["trapezoid", "hexagon"]), sidesRound(random, "trapezoid", ["triangle", "hexagon"]),
    sidesRound(random, "hexagon", ["square", "triangle"])
  ]
};

const recipes: Array<{ recipe: ComposeId; makes: ShapeId; wrong: ShapeId[]; prompt: LocalizedText }> = [
  { recipe: "two-squares", makes: "rectangle", wrong: ["circle", "triangle"], prompt: L("2 squares. What do they make?", "2 個正方形可以拼成什麼？", "2 个正方形可以拼成什么？") },
  { recipe: "two-triangles", makes: "square", wrong: ["circle", "hexagon"], prompt: L("2 triangles. What do they make?", "2 個三角形可以拼成什麼？", "2 个三角形可以拼成什么？") },
  { recipe: "two-half-circles", makes: "circle", wrong: ["square", "triangle"], prompt: L("2 half circles. What do they make?", "2 個半圓形可以拼成什麼？", "2 个半圆形可以拼成什么？") },
  { recipe: "two-trapezoids", makes: "hexagon", wrong: ["circle", "triangle"], prompt: L("2 trapezoids. What do they make?", "2 個梯形可以拼成什麼？", "2 个梯形可以拼成什么？") },
  { recipe: "six-triangles", makes: "hexagon", wrong: ["square", "circle"], prompt: L("6 triangles. What do they make?", "6 個三角形可以拼成什麼？", "6 个三角形可以拼成什么？") }
];

const joinShapes: KidGame = {
  id: "join-shapes", name: L("Join shapes", "拼圖形", "拼图形"), icon: { v: "compose", recipe: "two-triangles" }, standards: ["1.G.2"],
  make: (random) => recipes.map(({ recipe, makes, wrong, prompt }) => {
    const word = shapeWords[makes];
    return pictureRound(random, prompt, L(`Yes! They make a ${word.en}.`, `對！拼成${word.zh}。`, `对！拼成${hans(word)}。`),
      [makes, ...wrong].map((shape) => ({ v: "shape", shape, tone: between(random, 0, 4) })), { v: "compose", recipe });
  })
};

const partWords: Record<number, LocalizedText> = {
  2: L("2 equal parts", "2 等份"), 3: L("3 equal parts", "3 等份"), 4: L("4 equal parts", "4 等份")
};

function equalPartsRound(random: Rng, shape: PartShape, parts: number): ChooseRound {
  const other = parts === 2 ? 4 : 2;
  return pictureRound(random,
    L(`Which one has ${partWords[parts].en}?`, `哪一個分成 ${partWords[parts].zh}？`, `哪一个分成 ${partWords[parts].zh}？`),
    L(`Yes! ${parts} equal ${fractionNames[parts][1]}.`, `對！每份一樣大。`, `对！每份一样大。`),
    [
      { v: "parts", shape, parts, shaded: 0, equal: true }, { v: "parts", shape, parts, shaded: 0, equal: false },
      { v: "parts", shape, parts: other, shaded: 0, equal: true }
    ]);
}

/** Grade 3 meets the written fraction; younger grades see and hear the words. */
function paintRound(shape: PartShape, parts: number, target: number, written = false): FillRound {
  const words = fractionWords(target, parts);
  const asked = written ? L(`${target}/${parts}`, `${target}/${parts}`, `${target}/${parts}`) : words;
  return {
    kind: "fill", board: { type: "parts", shape, parts }, target,
    prompt: L(`Paint ${asked.en}!`, `把 ${asked.zh} 塗上顏色！`, `把 ${asked.zh} 涂上颜色！`),
    praise: L(`Yes! You painted ${words.en}.`, `對！你塗了${words.zh}。`, `对！你涂了${words.zh}。`)
  };
}

const fairShares = (grade: 1 | 2): KidGame => ({
  id: `fair-shares-${grade}`, name: L("Fair shares", "公平分"), icon: { v: "parts", shape: "circle", parts: grade === 1 ? 2 : 3, shaded: 1, equal: true },
  standards: [grade === 1 ? "1.G.3" : "2.G.3"],
  make: (random) => grade === 1
    ? [equalPartsRound(random, "circle", 2), paintRound("circle", 2, 1), equalPartsRound(random, "square", 4), paintRound("square", 4, 1), paintRound("circle", 4, 1)]
    : [equalPartsRound(random, "circle", 3), paintRound("bar", 3, 1), equalPartsRound(random, "bar", 4), paintRound("circle", 3, 2), paintRound("square", 4, 3)]
});

// --- Grade 2 --------------------------------------------------------------

const partners: KidGame = {
  id: "partners", name: L("Partners", "找朋友"), icon: { v: "group", sprite: "ladybug", count: 4, frame: "pairs" }, standards: ["2.OA.3"],
  make: (random) => {
    const things = sprites(random);
    return climb(random, 3, 20).map((count, index) => {
      const even = count % 2 === 0;
      const word = spriteWords[things[index]];
      return {
        kind: "choose", answer: even ? "even" : "odd", visual: { v: "group", sprite: things[index], count, frame: "pairs" },
        prompt: L(`Does every ${word.one} have a partner?`, `每${word.unit}${word.zh}都有伴嗎？`, `每${word.unitHans ?? word.unit}${word.zhHans}都有伴吗？`),
        choices: [{ id: "even", label: L("Yes. Even!", "有，是雙數！", "有，是双数！") }, { id: "odd", label: L("No. Odd!", "沒有，是單數！", "没有，是单数！") }],
        praise: even ? L(`Yes! ${count} is even.`, `對！${count} 是雙數。`, `对！${count} 是双数。`) : L(`Yes! ${count} is odd. One is alone.`, `對！${count} 是單數，剩下一個。`, `对！${count} 是单数，剩下一个。`)
      } satisfies ChooseRound;
    });
  }
};

function arrayRound(random: Rng, rows: number, cols: number, sprite: SpriteId, times: boolean): ChooseRound {
  const total = rows * cols;
  const sum = times ? `${rows} × ${cols}` : range(1, rows).map(() => cols).join(" + ");
  return ask(
    L(`${rows} rows of ${cols}. How many in all?`, `${rows} 行，每行 ${cols} 個，一共多少？`, `${rows} 行，每行 ${cols} 个，一共多少？`), total,
    L(`${sum} = ${total}!`, `${sum} = ${total}！`), numberChoices(random, total, { min: 1, near: [total + cols, total - cols, rows + cols] }),
    { v: "array", rows, cols, sprite });
}

const rowsAndRows: KidGame = {
  id: "rows-and-rows", name: L("Rows", "一行行"), icon: { v: "array", rows: 2, cols: 3, sprite: "cookie" }, standards: ["2.OA.4"],
  make: (random) => {
    const things = sprites(random);
    return ([[2, 3], [3, between(random, 2, 3)], [3, between(random, 4, 5)], [4, between(random, 3, 4)], [between(random, 4, 5), 5]] as const)
      .map(([rows, cols], index) => arrayRound(random, rows, cols, things[index], false));
  }
};

const quickFacts: KidGame = {
  id: "quick-facts", name: L("Quick facts", "快快算"), icon: { v: "text", text: "8+7" }, standards: ["2.OA.2"],
  make: (random) => range(1, roundsPerGame).map((round) => {
    const a = between(random, 5, 9);
    const b = between(random, 4, 9);
    const minus = round % 2 === 0;
    const sentence = minus ? `${a + b} − ${b}` : `${a} + ${b}`;
    const answer = minus ? a : a + b;
    return ask(L(`What is ${sentence}?`, `${sentence} 是多少？`), answer, L(`${sentence} = ${answer}!`, `${sentence} = ${answer}！`),
      numberChoices(random, answer, { min: 0, max: 20 }),
      minus ? { v: "group", sprite: "orange", count: a + b, away: b, frame: "ten" } : { v: "group", sprite: "apple", count: a, plus: { sprite: "orange", count: b }, frame: "ten" });
  })
};

const buildHundreds: KidGame = {
  id: "build-hundreds", name: L("Build it", "拼一拼"), icon: { v: "blocks", hundreds: 1, tens: 2, ones: 1 }, standards: ["2.NBT.1", "2.NBT.3"],
  make: (random) => [
    100 * between(random, 1, 3) + 10 * between(random, 1, 4), 100 + 10 * between(random, 1, 5) + between(random, 1, 5),
    100 * between(random, 2, 4) + between(random, 1, 9), 100 * between(random, 2, 4) + between(random, 21, 59), 100 * between(random, 3, 5) + between(random, 11, 69)
  ].map((target) => {
    const [hundreds, tens, ones] = [Math.floor(target / 100), Math.floor(target / 10) % 10, target % 10];
    return buildRound(target, [100, 10, 1], L(`${target} is ${plural(hundreds, "hundred")}, ${plural(tens, "ten")}, ${plural(ones, "one")}!`, `${target} 是 ${hundreds} 個百、${tens} 個十、${ones} 個一！`, `${target} 是 ${hundreds} 个百、${tens} 个十、${ones} 个一！`)
    );
  })
};

const compareHundreds: KidGame = {
  id: "compare-hundreds", name: L("Which is more?", "比大小"), icon: { v: "text", text: "< >" }, standards: ["2.NBT.4"],
  make: (random) => {
    const h = between(random, 2, 7);
    const t = between(random, 2, 6);
    const o = between(random, 1, 7);
    const base = 100 * h + 10 * t + o;
    return shuffle(random, [
      compareRound(base, base + 200, false), compareRound(base + 20, base, false), compareRound(base, base, false),
      compareRound(100 * h + 9, 100 * h + 90, false), compareRound(100 * (h + 1) + 1, 100 * h + 99, false)
    ]);
  }
};

const skipCount: KidGame = {
  id: "skip-count", name: L("Skip count", "跳著數", "跳着数"), icon: { v: "path", values: [5, 10] }, standards: ["2.NBT.2"],
  make: (random) => [
    popRound(range(5, 30, 5)), popRound(range(10, 60, 10)), popRound(range(100, 500, 100)),
    popRound(range(5 * between(random, 7, 15), 200, 5).slice(0, 5)), popRound(range(10 * between(random, 7, 9), 200, 10).slice(0, 5))
  ]
};

const addWithBlocks: KidGame = {
  id: "add-with-blocks", name: L("Add blocks", "加積木", "加积木"), icon: { v: "blocks", tens: 1, ones: 2, plus: { tens: 1, ones: 3 } }, standards: ["2.NBT.5"],
  make: (random) => range(1, roundsPerGame).map((round) => {
    const carry = round >= 4;
    const [aTens, bTens] = [between(random, 1, 4), between(random, 1, 4)];
    const aOnes = carry ? between(random, 5, 9) : between(random, 1, 4);
    const bOnes = carry ? between(random, 11 - aOnes, 9) : between(random, 1, 5);
    const [a, b] = [10 * aTens + aOnes, 10 * bTens + bOnes];
    return ask(L(`What is ${a} + ${b}?`, `${a} + ${b} 是多少？`), a + b, L(`${a} + ${b} = ${a + b}!`, `${a} + ${b} = ${a + b}！`),
      numberChoices(random, a + b, { min: 1, max: 110, near: [a + b + 10, a + b - 10] }),
      { v: "blocks", tens: aTens, ones: aOnes, plus: { tens: bTens, ones: bOnes } });
  })
};

const rulerGame: KidGame = {
  id: "ruler", name: L("Ruler", "尺子"), icon: { v: "ruler", length: 3, unit: "in" }, standards: ["2.MD.1"],
  make: (random) => shuffle(random, range(2, 9)).slice(0, roundsPerGame).map((length, index) => {
    const unit = index % 2 === 0 ? "in" : "cm";
    const word = unit === "in" ? L("inches", "吋", "英寸") : L("centimeters", "厘米", "厘米");
    return ask(L(`How many ${word.en} long?`, `有多少${word.zh}長？`, `有多少${hans(word)}长？`), length,
      L(`Yes! ${length} ${word.en}.`, `對！${length} ${word.zh}。`, `对！${length} ${hans(word)}。`),
      numberChoices(random, length, { min: 1, max: 10 }), { v: "ruler", length, unit });
  })
};

const coinShop: KidGame = {
  id: "coin-shop", name: L("Coin shop", "硬幣小店", "硬币小店"), icon: { v: "coins", coins: [10, 5] }, standards: ["2.MD.8"],
  make: (random) => [between(random, 6, 9), 5 * between(random, 3, 4), between(random, 26, 29), 5 * between(random, 7, 9), between(random, 51, 69)].map((target) => ({
    kind: "build", units: "coins", values: [25, 10, 5, 1], target,
    prompt: L(`Pay ${target} cents!`, `付 ${target} 美分！`), praise: L(`${target} cents. Thank you!`, `${target} 美分，謝謝！`, `${target} 美分，谢谢！`)
  }))
};

const nameTheShape: KidGame = {
  id: "name-the-shape", name: L("Name it", "叫什麼", "叫什么"), icon: { v: "shape", shape: "pentagon", tone: 2 }, standards: ["2.G.1"],
  make: (random) => shuffle(random, [
    sidesRound(random, "pentagon", ["square", "hexagon"]), sidesRound(random, "hexagon", ["pentagon", "triangle"]), sidesRound(random, "kite", ["pentagon", "triangle"]),
    ...(["pentagon", "hexagon"] as ShapeId[]).map((target): ChooseRound => {
      const names: ShapeId[] = ["triangle", "pentagon", "hexagon"];
      const word = shapeWords[target];
      return {
        kind: "choose", answer: target, visual: shapePicture(random, target), prompt: L("What shape is this?", "這是什麼圖形？", "这是什么图形？"),
        choices: shuffle(random, names).map((shape) => ({ id: shape, label: shapeWords[shape] })),
        praise: L(`Yes! A ${word.en} has ${straightSides[target]} sides.`, `對！${word.zh}有 ${straightSides[target]} 條邊。`, `对！${hans(word)}有 ${straightSides[target]} 条边。`)
      };
    })
  ])
};

const tileRows: KidGame = {
  id: "tile-rows", name: L("Square rows", "方格行"), icon: { v: "tiles", rows: 2, cols: 3 }, standards: ["2.G.2"],
  make: (random) => ([[2, 2], [2, between(random, 3, 5)], [3, between(random, 2, 3)], [3, between(random, 4, 5)], [4, between(random, 4, 5)]] as const).map(([rows, cols]) =>
    ask(L("How many squares fill it?", "一共有多少個方格？", "一共有多少个方格？"), rows * cols,
      L(`Yes! ${rows} rows of ${cols} is ${rows * cols}.`, `對！${rows} 行，每行 ${cols} 個，是 ${rows * cols}。`, `对！${rows} 行，每行 ${cols} 个，是 ${rows * cols}。`),
      numberChoices(random, rows * cols, { min: 1, near: [rows * cols + cols, rows * cols - cols] }), { v: "tiles", rows, cols }))
};

// --- Grade 3 --------------------------------------------------------------

const equalGroups: KidGame = {
  id: "equal-groups", name: L("Equal groups", "分組乘", "分组乘"), icon: { v: "plates", plates: 2, each: 3, sprite: "cookie" }, standards: ["3.OA.1", "3.OA.7"],
  make: (random) => {
    const things = shuffle(random, ["cookie", "apple", "orange", "acorn", "shell"] as SpriteId[]);
    return ([[2, 3], [3, between(random, 2, 4)], [4, between(random, 3, 5)], [5, between(random, 4, 6)], [6, between(random, 3, 6)]] as const).map(([plates, each], index) => {
      const word = spriteWords[things[index]];
      return ask(
        L(`${plates} plates. ${each} ${word.many} on each. How many?`, `${plates} 個盤子，每盤 ${each} ${word.unit}${word.zh}，一共多少？`, `${plates} 个盘子，每盘 ${each} ${word.unitHans ?? word.unit}${word.zhHans}，一共多少？`),
        plates * each, L(`${plates} × ${each} = ${plates * each}!`, `${plates} × ${each} = ${plates * each}！`),
        numberChoices(random, plates * each, { min: 1, near: [plates * each + each, plates * each - each, plates + each] }), { v: "plates", plates, each, sprite: things[index] });
    });
  }
};

const shareCookies: KidGame = {
  id: "share-cookies", name: L("Share", "平分"), icon: { v: "plates", plates: 2, each: 2, sprite: "cookie", loose: true }, standards: ["3.OA.2", "3.OA.7"],
  make: (random) => ([[2, between(random, 2, 4)], [3, between(random, 2, 4)], [4, between(random, 2, 4)], [5, between(random, 3, 4)], [3, between(random, 6, 8)]] as const).map(([plates, each]) => {
    const total = plates * each;
    return ask(L(`Share ${total} cookies on ${plates} plates. How many on each?`, `把 ${total} 塊餅乾平分到 ${plates} 個盤子，每盤多少塊？`, `把 ${total} 块饼干平分到 ${plates} 个盘子，每盘多少块？`),
      each, L(`${total} ÷ ${plates} = ${each}!`, `${total} ÷ ${plates} = ${each}！`), numberChoices(random, each, { min: 1 }), { v: "plates", plates, each, sprite: "cookie", loose: true });
  })
};

const missingFactor: KidGame = {
  id: "missing-factor", name: L("Missing number", "找出數字", "找出数字"), icon: { v: "text", text: "3×?" }, standards: ["3.OA.4", "3.OA.6"],
  make: (random) => ([2, 3, 4, 5, between(random, 6, 8)]).map((rows, index) => {
    const cols = between(random, 3, index < 3 ? 5 : 8);
    return ask(L(`${rows} × ? = ${rows * cols}`, `${rows} × ? = ${rows * cols}`), cols, L(`${rows} × ${cols} = ${rows * cols}!`, `${rows} × ${cols} = ${rows * cols}！`),
      numberChoices(random, cols, { min: 1 }), { v: "array", rows, cols, sprite: "orange" });
  })
};

const twoSteps: KidGame = {
  id: "two-steps", name: L("Two steps", "兩步題", "两步题"), icon: { v: "plates", plates: 2, each: 3, sprite: "apple", away: 1 }, standards: ["3.OA.8"],
  make: (random) => ([[2, 3], [2, between(random, 4, 5)], [3, between(random, 3, 4)], [4, between(random, 3, 5)], [5, between(random, 3, 5)]] as const).map(([plates, each], index) => {
    const away = between(random, 1, Math.min(index + 2, each));
    const total = plates * each;
    return ask(
      L(`${plates} plates of ${each} apples. Then ${away} ${away === 1 ? "is" : "are"} eaten. How many are left?`, `${plates} 盤蘋果，每盤 ${each} 個。吃掉 ${away} 個，還剩多少？`, `${plates} 盘苹果，每盘 ${each} 个。吃掉 ${away} 个，还剩多少？`),
      total - away, L(`${plates} × ${each} − ${away} = ${total - away}!`, `${plates} × ${each} − ${away} = ${total - away}！`),
      numberChoices(random, total - away, { min: 0, near: [total, total + away] }), { v: "plates", plates, each, sprite: "apple", away });
  })
};

const roundIt: KidGame = {
  id: "round-it", name: L("Round it", "四捨五入", "四舍五入"), icon: { v: "round-line", from: 20, to: 30, at: 27 }, standards: ["3.NBT.1"],
  make: (random) => range(1, roundsPerGame).map((round) => {
    const unit = round <= 3 ? 10 : 100;
    const from = unit === 10 ? 10 * between(random, 2, 9) : 100 * between(random, 1, 8);
    const at = from + (round === 3 ? 5 : (unit / 10) * pick(random, [1, 2, 3, 4, 6, 7, 8, 9]));
    const to = from + unit;
    const answer = at - from >= unit / 2 ? to : from;
    const place = unit === 10 ? "十" : "百";
    return ask(round === 3
      ? L(`${at} is halfway, so round up. Which ten?`, `${at} 在正中間，要往上。是哪個整十？`, `${at} 在正中间，要往上。是哪个整十？`)
      : L(`Which ${unit === 10 ? "ten" : "hundred"} is ${at} nearest?`, `${at} 最接近哪個整${place}？`, `${at} 最接近哪个整${place}？`),
      answer, L(`Yes! ${at} rounds to ${answer}.`, `對！${at} 四捨五入到${place}位是 ${answer}。`, `对！${at} 四舍五入到${place}位是 ${answer}。`),
      [from, to].map((value) => ({ id: String(value), label: numberLabel(value) })), { v: "round-line", from, to, at });
  })
};

const bigAdd: KidGame = {
  id: "big-add", name: L("Add big", "加大數", "加大数"), icon: { v: "blocks", hundreds: 1, tens: 1, ones: 1 }, standards: ["3.NBT.2"],
  make: (random) => range(1, roundsPerGame).map((round) => {
    const minus = round === 3 || round === 5;
    const carry = round >= 4;
    const a = 100 * between(random, 2, 4) + 10 * between(random, 5, 6) + (carry ? (minus ? 2 : 7) : 5);
    const b = 100 + 10 * between(random, 1, 3) + (carry ? 5 : between(random, 1, 4));
    const answer = minus ? a - b : a + b;
    const sentence = `${a} ${minus ? "−" : "+"} ${b}`;
    const digits = (value: number) => ({ hundreds: Math.floor(value / 100), tens: Math.floor(value / 10) % 10, ones: value % 10 });
    return ask(L(`What is ${sentence}?`, `${sentence} 是多少？`), answer, L(`${sentence} = ${answer}!`, `${sentence} = ${answer}！`),
      numberChoices(random, answer, { min: 1, near: [answer + 10, answer - 10, answer + 100, answer - 100] }),
      minus ? { v: "blocks", ...digits(a) } : { v: "blocks", ...digits(a), plus: digits(b) });
  })
};

const timesTens: KidGame = {
  id: "times-tens", name: L("Times tens", "乘整十"), icon: { v: "text", text: "3×20" }, standards: ["3.NBT.3"],
  make: (random) => ([[2, 20], [2, 10 * between(random, 3, 4)], [3, 10 * between(random, 2, 4)], [4, 10 * between(random, 2, 5)], [5, 10 * between(random, 3, 6)]] as const).map(([groups, tens]) =>
    ask(L(`What is ${groups} × ${tens}?`, `${groups} × ${tens} 是多少？`), groups * tens, L(`${groups} × ${tens} = ${groups * tens}!`, `${groups} × ${tens} = ${groups * tens}！`),
      numberChoices(random, groups * tens, { min: 10, step: 10, near: [groups * tens + tens, groups * tens - tens, groups + tens] }), { v: "ten-groups", groups, tens: tens / 10 }))
};

const paintFractions: KidGame = {
  id: "paint-fractions", name: L("Paint", "塗色", "涂色"), icon: { v: "parts", shape: "circle", parts: 4, shaded: 3, equal: true }, standards: ["3.NF.1"],
  make: (random) => [
    paintRound("circle", 4, 3, true), paintRound("bar", 3, 2, true), paintRound("circle", 6, between(random, 2, 5), true),
    paintRound("bar", 6, between(random, 2, 5), true), paintRound("circle", 8, between(random, 3, 7), true)
  ]
};

const fractionText = (n: number, d: number) => `${n}/${d}`;
const fractionChoice = (n: number, d: number): Choice => ({ id: fractionText(n, d), label: numberLabel(fractionText(n, d)) });

const fractionLine: KidGame = {
  id: "fraction-line", name: L("On the line", "數線上", "数线上"), icon: { v: "fraction-line", parts: 4, at: 1 }, standards: ["3.NF.2"],
  make: (random) => {
    const fourths = shuffle(random, [1, 2, 3]);
    return ([3, 4, 4, 6, 8]).map((parts, index) => {
      const at = parts === 4 ? fourths[index] : between(random, 1, parts - 1);
      const words = fractionWords(at, parts);
      const wrong = shuffle(random, [fractionChoice(at, parts + 1), ...range(1, parts - 1).filter((n) => n !== at).map((n) => fractionChoice(n, parts))]).slice(0, 2);
      return {
        kind: "choose", answer: fractionText(at, parts), visual: { v: "fraction-line", parts, at },
        prompt: index === 0 ? L("Where did the frog stop?", "青蛙停在哪裡？", "青蛙停在哪里？") : L("Which fraction is the frog on?", "青蛙在哪個分數上？", "青蛙在哪个分数上？"),
        choices: shuffle(random, [fractionChoice(at, parts), ...wrong]),
        praise: L(`Yes! ${capital(words.en)}.`, `對！是${words.zh}。`, `对！是${words.zh}。`)
      };
    });
  }
};

const sameAmount: KidGame = {
  id: "same-amount", name: L("Same amount", "一樣多", "一样多"), icon: { v: "bars", rows: [{ parts: 2, shaded: 1 }, { parts: 4, shaded: 2 }] }, standards: ["3.NF.3"],
  // Five different fractions; one half has three partners, so it takes turns with them.
  make: (random) => shuffle(random, [pick(random, [[1, 2, 2, 4], [1, 2, 3, 6], [1, 2, 4, 8]] as const), [1, 3, 2, 6], [2, 3, 4, 6], [1, 4, 2, 8], [3, 4, 6, 8]] as const).map(([n, d, m, e]) => {
    const words = fractionWords(n, d);
    const same = fractionWords(m, e);
    const wrong = shuffle(random, range(1, e - 1).filter((value) => value !== m)).slice(0, 2);
    return {
      ...pictureRound(random, L(`Which bar is the same as ${n}/${d}?`, `哪一條和 ${n}/${d} 一樣多？`, `哪一条和 ${n}/${d} 一样多？`),
        L(`${capital(words.en)} is the same as ${same.en}!`, `${words.zh}和${same.zh}一樣多！`, `${words.zh}和${same.zh}一样多！`),
        [m, ...wrong].map((shaded): Visual => ({ v: "bars", rows: [{ parts: e, shaded }], thin: true })), { v: "bars", rows: [{ parts: d, shaded: n }], thin: true }),
      stacked: true
    };
  })
};

const biggerFraction: KidGame = {
  id: "bigger-fraction", name: L("Which is more?", "比大小"), icon: { v: "bars", rows: [{ parts: 3, shaded: 1 }, { parts: 3, shaded: 2 }] }, standards: ["3.NF.3"],
  make: (random) => range(1, roundsPerGame).map((round) => {
    let a: [number, number];
    let b: [number, number];
    if (round % 2 === 1) {
      const d = pick(random, [4, 6, 8]);
      const n = between(random, 1, d - 2);
      [a, b] = [[n + 1, d], [n, d]];
    } else {
      const [small, large] = pick(random, [[2, 4], [3, 6], [4, 8], [3, 4], [2, 6]] as const);
      const n = between(random, 1, small - 1);
      [a, b] = [[n, small], [n, large]];
    }
    const [wordsA, wordsB] = [fractionWords(...a), fractionWords(...b)];
    const rows = shuffle(random, [a, b]);
    return {
      kind: "choose", answer: fractionText(...a), prompt: L("Which fraction is greater?", "哪個分數比較大？", "哪个分数比较大？"),
      visual: { v: "bars", rows: rows.map(([shaded, parts]) => ({ parts, shaded })) }, choices: rows.map(([n, d]) => fractionChoice(n, d)),
      praise: L(`Yes! ${capital(wordsA.en)} is greater than ${wordsB.en}.`, `對！${wordsA.zh}比${wordsB.zh}大。`, `对！${wordsA.zh}比${wordsB.zh}大。`)
    };
  })
};

const areaTiles: KidGame = {
  id: "area-tiles", name: L("Area", "面積", "面积"), icon: { v: "tiles", rows: 2, cols: 2 }, standards: ["3.MD.6", "3.MD.7"],
  make: (random) => ([[2, 3], [3, between(random, 3, 4)], [3, between(random, 5, 6)], [4, between(random, 4, 6)], [5, between(random, 5, 7)]] as const).map(([rows, cols], index) => index === 0
    ? {
        kind: "fill", board: { type: "grid", rows, cols }, target: rows * cols,
        prompt: L("Cover the floor with tiles!", "用方磚鋪滿地板！", "用方砖铺满地板！"),
        praise: L(`${rows * cols} tiles cover it. The area is ${rows * cols} square units!`, `鋪了 ${rows * cols} 塊，面積是 ${rows * cols} 平方單位！`, `铺了 ${rows * cols} 块，面积是 ${rows * cols} 平方单位！`)
      }
    : ask(L(`${rows} rows of ${cols} tiles. What is the area?`, `${rows} 行，每行 ${cols} 塊方磚，面積是多少？`, `${rows} 行，每行 ${cols} 块方砖，面积是多少？`), rows * cols,
        L(`${rows} × ${cols} = ${rows * cols} square units!`, `${rows} × ${cols} = ${rows * cols} 平方單位！`, `${rows} × ${cols} = ${rows * cols} 平方单位！`),
        numberChoices(random, rows * cols, { min: 1, near: [rows * cols + cols, rows * cols - cols, 2 * (rows + cols)] }), { v: "tiles", rows, cols }))
};

const walkAround: KidGame = {
  id: "walk-around", name: L("Walk around", "走一圈"), icon: { v: "tiles", rows: 2, cols: 3, walk: true }, standards: ["3.MD.8"],
  make: (random) => ([[1, 2], [2, 3], [2, between(random, 4, 5)], [3, between(random, 4, 6)], [4, between(random, 5, 7)]] as const).map(([rows, cols]) => {
    const around = 2 * (rows + cols);
    return ask(L("Walk all the way around. How many steps?", "沿著邊走一圈，要走多少步？", "沿着边走一圈，要走多少步？"), around,
      L(`${cols} + ${rows} + ${cols} + ${rows} = ${around}!`, `${cols} + ${rows} + ${cols} + ${rows} = ${around}！`),
      numberChoices(random, around, { min: 1, near: [rows * cols, rows + cols] }), { v: "tiles", rows, cols, walk: true });
  })
};

const waterLevel: KidGame = {
  id: "water-level", name: L("Liters", "公升", "升"), icon: { v: "beaker", liters: 6 }, standards: ["3.MD.2"],
  make: (random) => shuffle(random, range(1, 10)).slice(0, roundsPerGame).map((liters) => ask(
    L("How many liters of water?", "有多少公升水？", "有多少升水？"), liters,
    L(`Yes! ${liters} ${liters === 1 ? "liter" : "liters"}.`, `對！${liters} 公升。`, `对！${liters} 升。`), numberChoices(random, liters, { min: 0, max: 10 }), { v: "beaker", liters }))
};

const shapeFamilies: KidGame = {
  id: "shape-families", name: L("Families", "圖形家族", "图形家族"), icon: { v: "shape", shape: "rhombus", tone: 4 }, standards: ["3.G.1"],
  make: (random) => {
    const family = (yes: ShapeId[], no: ShapeId[], prompt: LocalizedText, praise: LocalizedText): SortRound => ({
      kind: "sort", prompt, praise, bins: [{ id: "yes", label: L("Yes", "是") }, { id: "no", label: L("No", "不是") }],
      items: shuffle(random, [
        ...shuffle(random, yes).slice(0, 3).map((shape) => ({ bin: "yes", visual: { v: "shape", shape, tone: between(random, 0, 4) } as Visual })),
        ...shuffle(random, no).slice(0, 2).map((shape) => ({ bin: "no", visual: { v: "shape", shape, tone: between(random, 0, 4) } as Visual }))
      ])
    });
    const four: ShapeId[] = ["square", "rectangle", "rhombus", "trapezoid", "parallelogram", "kite"];
    return [
      family(four, ["triangle", "pentagon", "hexagon"], L("Does it have 4 sides?", "它有 4 條邊嗎？", "它有 4 条边吗？"), L("4 sides: they are all quadrilaterals!", "4 條邊的都是四邊形！", "4 条边的都是四边形！")),
      family(["square", "rectangle"], ["rhombus", "trapezoid", "parallelogram"], L("Does it have 4 square corners?", "它有 4 個直角嗎？", "它有 4 个直角吗？"), L("4 square corners: they are all rectangles!", "有 4 個直角的都是長方形！", "有 4 个直角的都是长方形！")),
      family(["square", "rhombus"], ["rectangle", "parallelogram", "trapezoid"], L("Are all 4 sides the same length?", "4 條邊都一樣長嗎？", "4 条边都一样长吗？"), L("4 equal sides: they are all rhombuses!", "4 條邊一樣長的都是菱形！", "4 条边一样长的都是菱形！")),
      family(four, ["circle", "oval", "right-triangle"], L("Is it a quadrilateral?", "它是四邊形嗎？", "它是四边形吗？"), L("You found the quadrilaterals!", "你找出四邊形了！", "你找出四边形了！")),
      sidesRound(random, "parallelogram", ["pentagon", "right-triangle"])
    ];
  }
};

const equalPieces: KidGame = {
  id: "equal-pieces", name: L("Equal pieces", "平均分"), icon: { v: "parts", shape: "square", parts: 4, shaded: 1, equal: true }, standards: ["3.G.2"],
  make: (random) => shuffle(random, [["square", 2], ["circle", 3], ["square", 4], ["circle", 6], ["bar", 8]] as Array<[PartShape, number]>).map(([shape, parts]) => {
    const words = fractionWords(1, parts);
    const wrong = shuffle(random, [2, 3, 4, 6, 8].filter((other) => other !== parts)).slice(0, 2);
    return {
      kind: "choose", answer: fractionText(1, parts), visual: { v: "parts", shape, parts, shaded: 1, equal: true },
      prompt: L("What part is painted?", "塗了幾分之幾？", "涂了几分之几？"),
      choices: [parts, ...wrong].sort((a, b) => a - b).map((d) => fractionChoice(1, d)),
      praise: L(`Yes! Each piece is ${words.en}.`, `對！每份是${words.zh}。`, `对！每份是${words.zh}。`)
    };
  })
};

// --- The table ------------------------------------------------------------

/**
 * What is really being asked: the words and the picture, or the words and the
 * right card when there is no picture. Other wrong cards, new colours and tilts,
 * or the same bars, rows or numbers in another order do not make a new question.
 */
export function questionKey(round: Round) {
  const plain = (value: unknown): string => JSON.stringify(value, (key, part) => {
    if (["tone", "turn", "scale"].includes(key)) return undefined;
    if (key === "rows" && Array.isArray(part)) return part.map((row) => JSON.stringify(row)).sort();
    return part?.v === "versus" ? [part.left, part.right].sort() : part;
  });
  if (round.kind === "sort") return plain({ ...round, items: round.items.map(plain).sort() });
  if (!("choices" in round)) return plain(round);
  const right = round.choices.find((choice) => choice.id === round.answer);
  const picture = round.kind === "choose" ? round.visual : undefined;
  return plain({ prompt: round.prompt, asked: picture ?? [right?.label, right?.visual] });
}

/** Draws the five rounds again if chance asked one question twice. */
const withoutRepeats = (game: KidGame): KidGame => ({
  ...game,
  make: (random) => {
    let rounds = game.make(random);
    for (let tries = 0; tries < 30 && new Set(rounds.map(questionKey)).size < rounds.length; tries += 1) rounds = game.make(random);
    return rounds;
  }
});

const gameTable: Record<KidPlayTopicId, KidGame[]> = {
  "us-ca-math-k-k-cc-count-sequence": [popInOrder, nextNumber, popTens],
  "us-ca-math-k-k-cc-cardinality-compare": [tapToCount, whoHasMore, biggerNumber],
  "us-ca-math-k-k-oa-compose-decompose": [fillTheTen, putTogether, takeAway, whichMakes],
  "us-ca-math-k-k-nbt-teen-numbers": [buildTeens, tenAndMore, findTeens],
  "us-ca-math-k-k-md-attributes-data": [longOrShort, heavyOrLight, sortBaskets],
  "us-ca-math-k-k-g-shapes-position": [findShapes, whereIsSunny, flatOrSolid],
  "us-ca-math-p1-1-oa-add-subtract": [frogHops, storyTime, makeItEqual],
  "us-ca-math-p1-1-nbt-place-value": [buildTens, compareTens, tenMore, countTo120],
  "us-ca-math-p1-1-md-measure-data": [cubeTrain, whichIsLongest, clockGame(1), chartGame(1)],
  "us-ca-math-p1-1-g-shape-reasoning": [shapeDetective, joinShapes, fairShares(1)],
  "us-ca-math-p2-2-oa-fluency-arrays": [partners, rowsAndRows, quickFacts],
  "us-ca-math-p2-2-nbt-three-digit-place-value": [buildHundreds, compareHundreds, skipCount, addWithBlocks],
  "us-ca-math-p2-2-md-measure-data-money-time": [coinShop, clockGame(2), rulerGame, chartGame(2)],
  "us-ca-math-p2-2-g-partition-shapes": [fairShares(2), nameTheShape, tileRows],
  "us-ca-math-p3-3-oa-mult-div": [equalGroups, shareCookies, missingFactor, twoSteps],
  "us-ca-math-p3-3-nbt-arithmetic": [roundIt, bigAdd, timesTens],
  "us-ca-math-p3-3-nf-fraction-meaning": [paintFractions, fractionLine, sameAmount, biggerFraction],
  "us-ca-math-p3-3-md-time-data-area-perimeter": [areaTiles, walkAround, clockGame(3), chartGame(3), waterLevel],
  "us-ca-math-p3-3-g-categories": [shapeFamilies, equalPieces]
};

export const kidPlayGames = Object.fromEntries(
  Object.entries(gameTable).map(([topicId, games]) => [topicId, games.map(withoutRepeats)])
) as Record<KidPlayTopicId, KidGame[]>;

/** In every kind of round except `choose`, the child builds, hops, fills, counts, orders, sorts or measures. */
export function isHandsOnGame(game: KidGame) {
  return game.make(createRng(1)).some((round) => round.kind !== "choose");
}

/** Hands-on games before picture cards; otherwise the order the topic was given. */
export function handsOnGamesFirst(games: readonly KidGame[]): KidGame[] {
  return [...games.filter(isHandsOnGame), ...games.filter((game) => !isHandsOnGame(game))];
}

/** What the coins are called; a U.S. second grader learns them by name. */
export const coinWords: Record<CoinValue, LocalizedText> = {
  1: L("penny", "1 美分"), 5: L("nickel", "5 美分"), 10: L("dime", "10 美分"), 25: L("quarter", "25 美分")
};

/**
 * One tap on the place-value blocks, biggest size first. Ten of a size snap into
 * the next one up. Taking one off when none are left breaks a bigger block, so
 * one tap too many can always be taken straight back.
 */
export function changeBlocks(counts: readonly number[], index: number, by: 1 | -1) {
  const next = [...counts];
  let trade = false;
  if (by < 0 && next[index] === 0) {
    let bigger = index - 1;
    while (bigger >= 0 && next[bigger] === 0) bigger -= 1;
    if (bigger < 0) return { counts: next, trade };
    next[bigger] -= 1;
    for (let place = bigger + 1; place < index; place += 1) next[place] = 9;
    next[index] = 10;
  }
  next[index] += by;
  for (let place = next.length - 1; place > 0; place -= 1) {
    if (next[place] === 10) { next[place] = 0; next[place - 1] += 1; trade = true; }
  }
  return { counts: next, trade };
}

/** Running totals for the help on the plates: only what is still there is counted. */
export function plateTotals({ plates, each, away = 0 }: { plates: number; each: number; away?: number }) {
  return range(1, plates).map((plate) => plate * each - (plate === plates ? away : 0));
}

/** Mathematical signs read aloud as words, not skipped by the voice. */
export function speakable(value: string, language: "en" | "zh" | "zh-Hans") {
  const words = language === "en"
    ? { "+": "plus", "−": "minus", "×": "times", "÷": "divided by", "=": "equals", "?": "what number" }
    : language === "zh"
      ? { "+": "加", "−": "減", "×": "乘", "÷": "除以", "=": "等於", "?": "多少" }
      : { "+": "加", "−": "减", "×": "乘", "÷": "除以", "=": "等于", "?": "多少" };
  return value.replace(/\b(\d)\/(\d)\b/g, (written, top: string, bottom: string) => {
    if (!fractionNames[Number(bottom)]) return written;
    const spoken = fractionWords(Number(top), Number(bottom));
    return language === "en" ? spoken.en : spoken.zh;
  }).replace(/ ([+−×÷=]) /g, (_, sign: "+") => ` ${words[sign]} `).replace(/ \?(?= |$)/g, ` ${words["?"]}`);
}
