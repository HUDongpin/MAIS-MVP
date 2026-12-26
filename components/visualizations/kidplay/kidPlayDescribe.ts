import type { LocalizedText } from "@/types";
import { clockText, fractionWords, quantity, shapeWords, solidWords, spriteWords, type SpriteId, type Visual } from "./kidPlayModel";

const say = (en: string, zh: string, zhHans = zh): LocalizedText => ({ en, zh, zhHans });
const nameOf = (sprite: SpriteId) => {
  const word = spriteWords[sprite];
  return say(word.one, word.zh, word.zhHans);
};
const join = (items: LocalizedText[]): LocalizedText => ({
  en: items.map((item) => item.en).join(", "), zh: items.map((item) => item.zh).join("，"), zhHans: items.map((item) => item.zhHans ?? item.zh).join("，")
});
const blocks = (part: { hundreds?: number; tens: number; ones: number }) => say(
  `${part.hundreds ? `${part.hundreds} hundreds, ` : ""}${part.tens} tens, ${part.ones} ones`,
  `${part.hundreds ? `${part.hundreds} 個百，` : ""}${part.tens} 個十，${part.ones} 個一`,
  `${part.hundreds ? `${part.hundreds} 个百，` : ""}${part.tens} 个十，${part.ones} 个一`
);

const places = {
  above: say("bear above the box", "小熊在箱子上方"), below: say("bear below the box", "小熊在箱子下方"), beside: say("bear beside the box", "小熊在箱子旁邊", "小熊在箱子旁边"),
  front: say("bear in front of the box", "小熊在箱子前面"), behind: say("bear behind the box", "小熊在箱子後面", "小熊在箱子后面")
};

/** What a picture shows, for a child using a screen reader. */
export function describeVisual(visual: Visual): LocalizedText {
  switch (visual.v) {
    case "group": {
      const parts = [quantity(visual.count, visual.sprite)];
      if (visual.plus) parts.push(quantity(visual.plus.count, visual.plus.sprite));
      if (visual.away) parts.push(say(`${visual.away} crossed out`, `劃掉 ${visual.away}`, `划掉 ${visual.away}`));
      return join(parts);
    }
    case "text": return say(visual.text, visual.text);
    case "path": { const text = visual.values.map((value) => value ?? "?").join(", "); return say(text, text); }
    case "blocks": return visual.plus ? join([blocks(visual), blocks(visual.plus)]) : blocks(visual);
    case "versus": return say(`${visual.left} and ${visual.right}`, `${visual.left} 和 ${visual.right}`);
    case "shape": return shapeWords[visual.shape];
    case "solid": return solidWords[visual.solid];
    case "compose": return say("shapes joining together", "拼在一起的圖形", "拼在一起的图形");
    case "stick": return say(`ribbon ${visual.length} units long`, `長 ${visual.length} 格的絲帶`, `长 ${visual.length} 格的丝带`);
    case "seesaw": {
      const [down, up] = visual.heavier === "left" ? [visual.left, visual.right] : [visual.right, visual.left];
      return say(`seesaw: the ${nameOf(down).en} is down, the ${nameOf(up).en} is up`, `蹺蹺板：${nameOf(down).zh}在下，${nameOf(up).zh}在上`, `跷跷板：${nameOf(down).zhHans}在下，${nameOf(up).zhHans}在上`);
    }
    case "sprite": return nameOf(visual.sprite);
    case "place": return places[visual.place];
    case "clock": return say(`clock showing ${clockText(visual.hour, visual.minute)}`, `時鐘顯示 ${clockText(visual.hour, visual.minute)}`, `时钟显示 ${clockText(visual.hour, visual.minute)}`);
    case "coins": return join(visual.coins.map((coin) => say(`${coin} cents`, `${coin} 美分`)));
    case "chart": return join(visual.rows.map((row) => quantity(row.count, row.sprite)));
    case "array": case "tiles": return say(`${visual.rows} rows of ${visual.cols}`, `${visual.rows} 行，每行 ${visual.cols} 個`, `${visual.rows} 行，每行 ${visual.cols} 个`);
    case "plates": return visual.loose
      ? say(`${visual.plates * visual.each} to share on ${visual.plates} plates`, `${visual.plates * visual.each} 塊，平分到 ${visual.plates} 個盤子`, `${visual.plates * visual.each} 块，平分到 ${visual.plates} 个盘子`)
      : say(`${visual.plates} plates of ${visual.each}`, `${visual.plates} 個盤子，每盤 ${visual.each} 個`, `${visual.plates} 个盘子，每盘 ${visual.each} 个`);
    case "parts": return visual.equal
      ? say(`${visual.parts} equal parts, ${visual.shaded} painted`, `${visual.parts} 等份，塗了 ${visual.shaded} 份`, `${visual.parts} 等份，涂了 ${visual.shaded} 份`)
      : say(`${visual.parts} parts that are not equal`, `${visual.parts} 份，大小不一樣`, `${visual.parts} 份，大小不一样`);
    case "bars": return join(visual.rows.map((row) => row.shaded === 0 ? say("nothing painted", "沒有塗色", "没有涂色") : fractionWords(row.shaded, row.parts)));
    case "fraction-line": return say(`line from 0 to 1 in ${visual.parts} equal parts, frog on mark ${visual.at}`, `0 到 1 的數線，分成 ${visual.parts} 等份，青蛙在第 ${visual.at} 格`, `0 到 1 的数线，分成 ${visual.parts} 等份，青蛙在第 ${visual.at} 格`);
    case "ruler": return say(`pencil from 0 to ${visual.length} on a ruler`, `鉛筆在尺子上從 0 到 ${visual.length}`, `铅笔在尺子上从 0 到 ${visual.length}`);
    case "round-line": return say(`${visual.at} on a line from ${visual.from} to ${visual.to}`, `${visual.from} 到 ${visual.to} 的數線上，${visual.at} 的位置`, `${visual.from} 到 ${visual.to} 的数线上，${visual.at} 的位置`);
    case "balance": return say(`${visual.left} = ${visual.right}`, `${visual.left} = ${visual.right}`);
    case "beaker": return say(`water up to ${visual.liters} liters`, `水到 ${visual.liters} 公升`, `水到 ${visual.liters} 升`);
    case "ten-groups": return say(`${visual.groups} groups of ${visual.tens} tens`, `${visual.groups} 組，每組 ${visual.tens} 個十`, `${visual.groups} 组，每组 ${visual.tens} 个十`);
  }
}
