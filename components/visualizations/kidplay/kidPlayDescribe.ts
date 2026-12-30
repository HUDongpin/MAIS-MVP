import type { LocalizedText } from "@/types";
import { fractionWords, quantity, spriteWords, type ShapeId, type SolidId, type SpriteId, type Visual } from "./kidPlayModel";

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

/** What a shape looks like. Its name is often the question, so it is not said here. */
const shapeLooks: Record<ShapeId, LocalizedText> = {
  circle: say("perfectly round flat shape", "圓圓的平面圖形", "圆圆的平面图形"),
  triangle: say("shape with 3 straight sides", "有 3 條直邊的圖形", "有 3 条直边的图形"),
  square: say("shape with 4 equal sides and 4 square corners", "4 條邊一樣長、4 個直角的圖形", "4 条边一样长、4 个直角的图形"),
  rectangle: say("shape with 2 long sides, 2 short sides and 4 square corners", "兩條長邊、兩條短邊、4 個直角的圖形", "两条长边、两条短边、4 个直角的图形"),
  pentagon: say("shape with 5 straight sides", "有 5 條直邊的圖形", "有 5 条直边的图形"),
  hexagon: say("shape with 6 straight sides", "有 6 條直邊的圖形", "有 6 条直边的图形"),
  oval: say("stretched round flat shape", "拉長了的圓圓圖形", "拉长了的圆圆图形"),
  rhombus: say("shape with 4 equal sides and no square corners", "4 條邊一樣長、沒有直角的圖形", "4 条边一样长、没有直角的图形"),
  trapezoid: say("shape with 4 sides, just one pair of them parallel", "有 4 條邊、只有一組對邊平行的圖形", "有 4 条边、只有一组对边平行的图形"),
  parallelogram: say("leaning shape with 4 sides, opposite sides the same length", "斜斜的、有 4 條邊、對邊一樣長的圖形", "斜斜的、有 4 条边、对边一样长的图形"),
  kite: say("shape with 4 sides, 2 short ones side by side and 2 long ones side by side", "有 4 條邊，兩條短邊相鄰，兩條長邊相鄰", "有 4 条边，两条短边相邻，两条长边相邻"),
  "right-triangle": say("shape with 3 straight sides and 1 square corner", "有 3 條直邊和 1 個直角的圖形", "有 3 条直边和 1 个直角的图形"),
  "half-circle": say("shape with 1 straight side and 1 curved side", "一條直邊、一條彎邊的圖形", "一条直边、一条弯边的图形")
};
const solidLooks: Record<SolidId, LocalizedText> = {
  cube: say("solid with 6 square faces", "有 6 個正方形面的立體", "有 6 个正方形面的立体"),
  sphere: say("solid, round like a ball", "像球一樣圓的立體", "像球一样圆的立体"),
  cone: say("solid with a round bottom and a pointed top", "底是圓的、頂是尖的立體", "底是圆的、顶是尖的立体"),
  cylinder: say("solid like a can, with 2 round ends", "像罐子、兩頭是圓的立體", "像罐子、两头是圆的立体")
};

/** Where the hands point, so that telling the time is still the child's job. */
function clockHands(hour: number, minute: number): LocalizedText {
  const next = (hour % 12) + 1;
  const [mark, past] = [Math.floor(minute / 5) || 12, minute % 5];
  const short = minute === 0 ? say(`short hand on ${hour}`, `短針指著 ${hour}`, `短针指着 ${hour}`) : say(`short hand between ${hour} and ${next}`, `短針在 ${hour} 和 ${next} 之間`, `短针在 ${hour} 和 ${next} 之间`);
  const long = past === 0 ? say(`long hand on ${mark}`, `長針指著 ${mark}`, `长针指着 ${mark}`) : say(`long hand ${past} small ${past === 1 ? "mark" : "marks"} past ${mark}`, `長針在 ${mark} 過 ${past} 小格`, `长针在 ${mark} 过 ${past} 小格`);
  return join([short, long]);
}

/** What a picture shows, for a child using a screen reader. */
export function describeVisual(visual: Visual): LocalizedText {
  switch (visual.v) {
    case "group": {
      // A full ten frame and some more: adding them up is the question.
      if (visual.frame === "ten" && visual.count > 10 && !visual.plus && !visual.away) {
        const more = quantity(visual.count - 10, visual.sprite);
        return join([say("a full frame of 10", "填滿的十格", "填满的十格"), say(`${more.en} outside it`, `外面還有 ${more.zh}`, `外面还有 ${more.zhHans ?? more.zh}`)]);
      }
      const parts = [quantity(visual.count, visual.sprite)];
      if (visual.plus) parts.push(quantity(visual.plus.count, visual.plus.sprite));
      if (visual.away) parts.push(say(`${visual.away} crossed out`, `劃掉 ${visual.away}`, `划掉 ${visual.away}`));
      return join(parts);
    }
    case "text": return say(visual.text, visual.text);
    case "path": { const text = visual.values.map((value) => value ?? "?").join(", "); return say(text, text); }
    case "blocks": return visual.plus ? join([blocks(visual), blocks(visual.plus)]) : blocks(visual);
    case "versus": return say(`${visual.left} and ${visual.right}`, `${visual.left} 和 ${visual.right}`);
    case "shape": return shapeLooks[visual.shape];
    case "solid": return solidLooks[visual.solid];
    case "compose": return say("shapes joining together", "拼在一起的圖形", "拼在一起的图形");
    case "stick": return say(`ribbon ${visual.length} units long`, `長 ${visual.length} 格的絲帶`, `长 ${visual.length} 格的丝带`);
    case "seesaw": {
      const [down, up] = visual.heavier === "left" ? [visual.left, visual.right] : [visual.right, visual.left];
      return say(`seesaw: the ${nameOf(down).en} is down, the ${nameOf(up).en} is up`, `蹺蹺板：${nameOf(down).zh}在下，${nameOf(up).zh}在上`, `跷跷板：${nameOf(down).zhHans}在下，${nameOf(up).zhHans}在上`);
    }
    case "sprite": return nameOf(visual.sprite);
    case "place": return places[visual.place];
    case "clock": return clockHands(visual.hour, visual.minute);
    case "coins": return join(visual.coins.map((coin) => say(`${coin} cents`, `${coin} 美分`)));
    // When a circle stands for more than one, working out the total is the child's job.
    case "chart": return visual.each === 1 ? join(visual.rows.map((row) => quantity(row.count, row.sprite))) : join([
      say(`each circle is ${visual.each}`, `每個圓代表 ${visual.each}`, `每个圆代表 ${visual.each}`),
      ...visual.rows.map((row) => {
        const [word, circles] = [spriteWords[row.sprite], row.count / visual.each];
        return say(`${word.many}: ${circles} ${circles === 1 ? "circle" : "circles"}`, `${word.zh}：${circles} 個圓`, `${word.zhHans}：${circles} 个圆`);
      })
    ]);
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
    case "beaker": {
      // Only 0, 5 and 10 are written on the jug. The rest are told from the 5,
      // never from the 0: "3 lines above the 0" would be the answer.
      if (visual.liters % 5 === 0) return say(`water up to the line marked ${visual.liters}`, `水到標著 ${visual.liters} 的線`, `水到标着 ${visual.liters} 的线`);
      const [lines, above] = [Math.abs(visual.liters - 5), visual.liters > 5];
      return join([
        say("each line is one liter", "每條線是一公升", "每条线是一升"),
        say(`water ${lines} ${lines === 1 ? "line" : "lines"} ${above ? "above" : "below"} the 5`, `水在 5 ${above ? "上面" : "下面"} ${lines} 條線`, `水在 5 ${above ? "上面" : "下面"} ${lines} 条线`)
      ]);
    }
    case "ten-groups": return say(`${visual.groups} groups of ${visual.tens} tens`, `${visual.groups} 組，每組 ${visual.tens} 個十`, `${visual.groups} 组，每组 ${visual.tens} 个十`);
  }
}
