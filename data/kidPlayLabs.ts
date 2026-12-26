import type { LocalizedText } from "@/types";

/**
 * California K–3 topics whose lab is a "play lab": a set of short tap-to-play
 * games for five- to nine-year-olds, instead of a signature bench.
 *
 * This module is the light half — titles and routing only — so the directory
 * and the lesson embed can ask "is this a play lab?" without downloading any
 * game. The games live in `components/visualizations/kidplay/`.
 *
 * The signature benches are still assigned in `signatureLabAssignments.ts` and
 * stay reachable from the lab page's grown-ups drawer.
 */
export type KidPlayLabInfo = {
  /** What a child would call it. Replaces the standards-style catalog title. */
  title: LocalizedText;
  /** One short line about what you do. */
  blurb: LocalizedText;
};

export const kidPlayLabs = {
  "us-ca-math-k-k-cc-count-sequence": {
    title: { en: "Counting Bubbles", zh: "數數泡泡", zhHans: "数数泡泡" },
    blurb: { en: "Pop the numbers in order.", zh: "按順序戳破數字泡泡。", zhHans: "按顺序戳破数字泡泡。" }
  },
  "us-ca-math-k-k-cc-cardinality-compare": {
    title: { en: "How Many?", zh: "有多少？", zhHans: "有多少？" },
    blurb: { en: "Tap, count, and find who has more.", zh: "點一點、數一數，看誰比較多。", zhHans: "点一点、数一数，看谁比较多。" }
  },
  "us-ca-math-k-k-oa-compose-decompose": {
    title: { en: "Make Ten", zh: "湊成十", zhHans: "凑成十" },
    blurb: { en: "Put together and take away.", zh: "合起來，拿走一些。", zhHans: "合起来，拿走一些。" }
  },
  "us-ca-math-k-k-nbt-teen-numbers": {
    title: { en: "Ten and More", zh: "十和幾", zhHans: "十和几" },
    blurb: { en: "Build the numbers 11 to 19.", zh: "拼出 11 到 19。", zhHans: "拼出 11 到 19。" }
  },
  "us-ca-math-k-k-md-attributes-data": {
    title: { en: "Long, Heavy, Sort!", zh: "長短、輕重、分類", zhHans: "长短、轻重、分类" },
    blurb: { en: "Compare things and sort them.", zh: "比一比，分一分。", zhHans: "比一比，分一分。" }
  },
  "us-ca-math-k-k-g-shapes-position": {
    title: { en: "Shape Hunt", zh: "尋找圖形", zhHans: "寻找图形" },
    blurb: { en: "Find shapes. Find Sunny!", zh: "找圖形，也找小熊陽陽！", zhHans: "找图形，也找小熊阳阳！" }
  },
  "us-ca-math-p1-1-oa-add-subtract": {
    title: { en: "Frog Hops", zh: "青蛙跳跳", zhHans: "青蛙跳跳" },
    blurb: { en: "Hop to add. Hop back to subtract.", zh: "向前跳是加，向後跳是減。", zhHans: "向前跳是加，向后跳是减。" }
  },
  "us-ca-math-p1-1-nbt-place-value": {
    title: { en: "Tens and Ones", zh: "十位和個位", zhHans: "十位和个位" },
    blurb: { en: "Build big numbers with blocks.", zh: "用積木拼出大數字。", zhHans: "用积木拼出大数字。" }
  },
  "us-ca-math-p1-1-md-measure-data": {
    title: { en: "Cubes and Clocks", zh: "方塊和時鐘", zhHans: "方块和时钟" },
    blurb: { en: "Measure, tell time, read charts.", zh: "量長度、看時鐘、讀圖表。", zhHans: "量长度、看时钟、读图表。" }
  },
  "us-ca-math-p1-1-g-shape-reasoning": {
    title: { en: "Shape Builders", zh: "圖形小工匠", zhHans: "图形小工匠" },
    blurb: { en: "Join shapes and share them fairly.", zh: "拼圖形，也公平地分。", zhHans: "拼图形，也公平地分。" }
  },
  "us-ca-math-p2-2-oa-fluency-arrays": {
    title: { en: "Pairs and Rows", zh: "一對對、一行行", zhHans: "一对对、一行行" },
    blurb: { en: "Find partners. Count in rows.", zh: "找朋友，一行行地數。", zhHans: "找朋友，一行行地数。" }
  },
  "us-ca-math-p2-2-nbt-three-digit-place-value": {
    title: { en: "Hundreds Builder", zh: "百位建築師", zhHans: "百位建筑师" },
    blurb: { en: "Build, compare, and skip count.", zh: "拼數、比數、跳著數。", zhHans: "拼数、比数、跳着数。" }
  },
  "us-ca-math-p2-2-md-measure-data-money-time": {
    title: { en: "Coins, Clocks, Rulers", zh: "硬幣、時鐘、尺子", zhHans: "硬币、时钟、尺子" },
    blurb: { en: "Pay, tell time, and measure.", zh: "付錢、看時間、量長度。", zhHans: "付钱、看时间、量长度。" }
  },
  "us-ca-math-p2-2-g-partition-shapes": {
    title: { en: "Fair Shares", zh: "公平分一分", zhHans: "公平分一分" },
    blurb: { en: "Cut shapes into equal parts.", zh: "把圖形平均分開。", zhHans: "把图形平均分开。" }
  },
  "us-ca-math-p3-3-oa-mult-div": {
    title: { en: "Groups and Shares", zh: "分組和平分", zhHans: "分组和平分" },
    blurb: { en: "Multiply groups. Share cookies.", zh: "一組組地乘，把餅乾平分。", zhHans: "一组组地乘，把饼干平分。" }
  },
  "us-ca-math-p3-3-nbt-arithmetic": {
    title: { en: "Round and Add", zh: "四捨五入和加減", zhHans: "四舍五入和加减" },
    blurb: { en: "Find the nearest ten. Add big numbers.", zh: "找最近的整十，加大數。", zhHans: "找最近的整十，加大数。" }
  },
  "us-ca-math-p3-3-nf-fraction-meaning": {
    title: { en: "Fraction Paint", zh: "分數塗色", zhHans: "分数涂色" },
    blurb: { en: "Paint parts and compare them.", zh: "塗一塗，比一比。", zhHans: "涂一涂，比一比。" }
  },
  "us-ca-math-p3-3-md-time-data-area-perimeter": {
    title: { en: "Tiles and Time", zh: "方磚和時間", zhHans: "方砖和时间" },
    blurb: { en: "Cover it, walk around it, time it.", zh: "鋪一鋪、走一圈、看時間。", zhHans: "铺一铺、走一圈、看时间。" }
  },
  "us-ca-math-p3-3-g-categories": {
    title: { en: "Shape Families", zh: "圖形家族", zhHans: "图形家族" },
    blurb: { en: "Which shapes belong together?", zh: "哪些圖形是一家人？", zhHans: "哪些图形是一家人？" }
  }
} satisfies Record<string, KidPlayLabInfo>;

export type KidPlayTopicId = keyof typeof kidPlayLabs;

export const kidPlayTopicIds = Object.keys(kidPlayLabs) as KidPlayTopicId[];

export function hasKidPlayLab(topicId: string | null | undefined): topicId is KidPlayTopicId {
  return Boolean(topicId && Object.prototype.hasOwnProperty.call(kidPlayLabs, topicId));
}

export function getKidPlayLab(topicId: string | null | undefined): KidPlayLabInfo | null {
  return hasKidPlayLab(topicId) ? kidPlayLabs[topicId] : null;
}

/** Position in the K–3 teaching order the table above is written in. */
export function kidPlayTopicOrder(topicId: string) {
  return (kidPlayTopicIds as string[]).indexOf(topicId);
}
