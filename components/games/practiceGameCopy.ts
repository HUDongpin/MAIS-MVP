import type { LocalizedText } from "@/types";
import { dolphinLeapCopy } from "./dolphinLeapCopy";
import { text } from "./kit/text";

type Lines = readonly LocalizedText[];
type Copy = Record<string, LocalizedText>;

/* ---------- Fishing Master ---------- */

export const fishingGoals: Lines = [
  text("Catch all 12 fish. Every hole in the net holds one fish.", "捉住全部 12 條魚。魚網每一格放一條魚。", "捉住全部 12 条鱼。渔网每一格放一条鱼。"),
  text("18 fish! Find two different nets that fit.", "有 18 條魚！找出兩種剛剛好的魚網。", "有 18 条鱼！找出两种刚刚好的渔网。"),
  text("28 fish. This net already has 4 rows. How long is each row?", "有 28 條魚。這張網已經有 4 行，每行要多少格？", "有 28 条鱼。这张网已经有 4 行，每行要多少格？"),
  text("11 fish. This is a tricky school!", "有 11 條魚，這群魚不容易捉！", "有 11 条鱼，这群鱼不容易捉！"),
  text("36 fish. Make a square net.", "有 36 條魚。做一張正方形的網。", "有 36 条鱼。做一张正方形的网。"),
  text("24 fish, and exactly 20 meters of rope to go around the net.", "有 24 條魚，還有剛好 20 米的繩子圍住魚網一圈。", "有 24 条鱼，还有刚好 20 米的绳子围住渔网一圈。")
];
export const fishingIntros: Lines = [
  text("Choose how many rows, and how many holes in each row. Then cast!", "選擇有多少行、每行多少格，然後撒網！", "选择有多少行、每行多少格，然后撒网！"),
  text("What shape could your net be?", "你的網可以是甚麼形狀？", "你的网可以是什么形状？"),
  text("The rows are ready. You choose the rest.", "行數已經定好了，其餘由你決定。", "行数已经定好了，其余由你决定。"),
  text("Which nets have you tried in your head?", "你在心裏試過哪些網？", "你在心里试过哪些网？"),
  text("A square has the same number of rows and columns.", "正方形的行數和每行的格數一樣。", "正方形的行数和每行的格数一样。"),
  text("Each hole is 1 meter wide. Many nets hold 24 fish, but the rope must fit too.", "每格邊長 1 米。很多網都能放 24 條魚，但繩子也要剛好。", "每格边长 1 米。很多网都能放 24 条鱼，但绳子也要刚好。")
];
export const fishingHints: Lines = [
  text("Count by rows: each row adds the same number of fish.", "一行一行地數：每行加上同樣多的魚。", "一行一行地数：每行加上同样多的鱼。"),
  text("Which numbers can you count by and land on 18?", "用哪些數跳着數，可以剛好數到 18？", "用哪些数跳着数，可以刚好数到 18？"),
  text("Share 28 fish equally between 4 rows.", "把 28 條魚平均分到 4 行。", "把 28 条鱼平均分到 4 行。"),
  text("Try 2 rows, then 3, then 4. Does 11 ever share equally?", "試試 2 行、3 行、4 行。11 可以平均分嗎？", "试试 2 行、3 行、4 行。11 可以平均分吗？"),
  text("Which number times itself makes 36?", "哪個數乘以自己等於 36？", "哪个数乘以自己等于 36？"),
  text("Long, thin nets need more rope. Try a net that is closer to a square.", "又長又窄的網要用更多繩子。試試更接近正方形的網。", "又长又窄的网要用更多绳子。试试更接近正方形的网。")
];
export const fishingWins: Lines = [
  text("Every fish has a place. Other nets fit 12 fish too!", "每條魚都有位置。還有別的網也能剛好放 12 條魚！", "每条鱼都有位置。还有别的网也能刚好放 12 条鱼！"),
  text("Two nets, one school. Both make 18.", "兩張不同的網，都是 18。", "两张不同的网，都是 18。"),
  text("28 fish in 4 equal rows: 28 ÷ 4 = 7.", "28 條魚平均分成 4 行：28 ÷ 4 = 7。", "28 条鱼平均分成 4 行：28 ÷ 4 = 7。"),
  text("One long row is the only way. Numbers like 11 are called prime.", "只有排成一長行才可以。像 11 這樣的數叫做質數。", "只有排成一长行才可以。像 11 这样的数叫做质数。"),
  text("6 rows of 6. That is why 36 is called a square number.", "6 行，每行 6 格。所以 36 叫做平方數。", "6 行，每行 6 格。所以 36 叫做平方数。"),
  text("The fish fit, and so does the rope: 4 + 6 + 4 + 6 = 20.", "魚剛好，繩子也剛好：4 + 6 + 4 + 6 = 20。", "鱼刚好，绳子也刚好：4 + 6 + 4 + 6 = 20。")
];
export const fishingCopy = {
  title: text("Fishing Master", "捕魚達人", "捕鱼达人"),
  rows: text("Rows", "行數", "行数"),
  rowsFixed: text("already tied", "已經綁好", "已经绑好"),
  columns: text("Holes in each row", "每行格數", "每行格数"),
  fewerRows: text("Fewer rows", "減少行數", "减少行数"),
  moreRows: text("More rows", "增加行數", "增加行数"),
  fewerColumns: text("Fewer holes", "減少格數", "减少格数"),
  moreColumns: text("More holes", "增加格數", "增加格数"),
  cast: text("Cast!", "撒網！", "撒网！"),
  detail: text("{rows} rows of {columns}", "{rows} 行，每行 {columns} 格", "{rows} 行，每行 {columns} 格"),
  detailOne: text("1 row of {columns}", "1 行，共 {columns} 格", "1 行，共 {columns} 格"),
  holds: text("{rows} rows of {columns} hold {holes} fish.", "{rows} 行、每行 {columns} 格，可以放 {holes} 條魚。", "{rows} 行、每行 {columns} 格，可以放 {holes} 条鱼。"),
  holdsOne: text("1 row of {columns} holds {holes} fish.", "1 行、每行 {columns} 格，可以放 {holes} 條魚。", "1 行、每行 {columns} 格，可以放 {holes} 条鱼。"),
  left: text("{left} fish are still swimming.", "還有 {left} 條魚在外面游。", "还有 {left} 条鱼在外面游。"),
  leftOne: text("1 fish is still swimming.", "還有 1 條魚在外面游。", "还有 1 条鱼在外面游。"),
  empty: text("{empty} holes are empty.", "有 {empty} 格是空的。", "有 {empty} 格是空的。"),
  emptyOne: text("1 hole is empty.", "有 1 格是空的。", "有 1 格是空的。"),
  notSquare: text("All the fish fit, but this net is longer one way than the other.", "魚全都放得下，但這張網一邊比另一邊長。", "鱼全都放得下，但这张网一边比另一边长。"),
  ropeLong: text("All the fish fit, but the edge needs {rope} meters of rope. You have {have}.", "魚全都放得下，但圍一圈要 {rope} 米繩子，你只有 {have} 米。", "鱼全都放得下，但围一圈要 {rope} 米绳子，你只有 {have} 米。"),
  ropeShort: text("All the fish fit, but the edge uses only {rope} of your {have} meters of rope.", "魚全都放得下，但圍一圈只用了 {rope} 米，你有 {have} 米繩子。", "鱼全都放得下，但围一圈只用了 {rope} 米，你有 {have} 米绳子。"),
  oneMore: text("Perfect fit! Now find a net with a different shape.", "剛剛好！再找一張形狀不同的網。", "刚刚好！再找一张形状不同的网。"),
  repeated: text("That fits, but it is a net you already made. Turning it around doesn’t make it new.", "剛剛好，不過這張網你已經做過了。轉個方向也還是同一張網。", "刚刚好，不过这张网你已经做过了。转个方向也还是同一张网。"),
  finaleGoal: text("Six schools caught. What a day at sea!", "捉到六群魚，真是豐收的一天！", "捉到六群鱼，真是丰收的一天！"),
  finale: text("11 fish only fit in one long row. Can you think of another number of fish like that?", "11 條魚只能排成一長行。你能想到另一個這樣的數嗎？", "11 条鱼只能排成一长行。你能想到另一个这样的数吗？"),
  scene: text("A school of {fish} fish and a net with {rows} rows and {columns} holes in each row.", "一群 {fish} 條魚，和一張 {rows} 行、每行 {columns} 格的網。", "一群 {fish} 条鱼，和一张 {rows} 行、每行 {columns} 格的网。"),
  sceneFinale: text("Six full nets that hold 12, 18, 28, 11, 36 and 24 fish.", "六張滿滿的網，分別有 12、18、28、11、36 和 24 條魚。", "六张满满的网，分别有 12、18、28、11、36 和 24 条鱼。"),
  about: text(
    "Fishing Master is for grades 3 to 4. It practices multiplication as equal rows (3.OA.A.1), division as a missing factor (3.OA.B.6), factor pairs and primes (4.OA.B.4), and shapes with the same area but a different perimeter (3.MD.D.8). Every round is open from the start, and misses cost nothing.",
    "捕魚達人適合三至四年級，練習把乘法看成相等的行（3.OA.A.1）、用除法找未知的因數（3.OA.B.6）、因數和質數（4.OA.B.4），以及面積相同但周長不同的圖形（3.MD.D.8）。所有關卡一開始就開放，捉錯也沒有損失。",
    "捕鱼达人适合三至四年级，练习把乘法看成相等的行（3.OA.A.1）、用除法找未知的因数（3.OA.B.6）、因数和质数（4.OA.B.4），以及面积相同但周长不同的图形（3.MD.D.8）。所有关卡一开始就开放，捉错也没有损失。"
  ),
  tip: text("After a miss, ask “How many are left over?” before you suggest a number.", "沒捉到的時候，先問「還剩多少條？」，再給提示。", "没捉到的时候，先问“还剩多少条？”，再给提示。")
} as const satisfies Copy;

/* ---------- Mighty Tank Battle ---------- */

export const tankGoals: Lines = [
  text("Turn the turret to the robot, then splat it with paint!", "把炮塔轉向機械人，再用顏料射中它！", "把炮塔转向机器人，再用颜料射中它！"),
  text("This robot is farther around.", "這個機械人在更遠的方向。", "这个机器人在更远的方向。"),
  text("The turret already points at 40°. How far must it turn?", "炮塔已經指着 40°。還要轉多少度？", "炮塔已经指着 40°。还要转多少度？"),
  text("Fog! The dial is hidden. Work out the turn from the 35° you can see.", "起霧了！刻度看不見。用看到的 35° 算出要轉多少度。", "起雾了！刻度看不见。用看到的 35° 算出要转多少度。"),
  text("You can turn left or right. Hit the robot both ways.", "你可以向左或向右轉。用兩種方向都射中它。", "你可以向左或向右转。用两种方向都射中它。"),
  text("Eight robots! Repeat one turn eight times and hit them all. Find two turns that work.", "八個機械人！把同一個角度重複轉八次，全部射中。找出兩個可行的角度。", "八个机器人！把同一个角度重复转八次，全部射中。找出两个可行的角度。")
];
export const tankIntros: Lines = [
  text("The turret starts at 0°. Each small mark on the dial is 10°.", "炮塔由 0° 開始。刻度每一小格是 10°。", "炮塔从 0° 开始。刻度每一小格是 10°。"),
  text("Is it more or less than a square corner?", "它比直角大還是小？", "它比直角大还是小？"),
  text("Turning is not the same as where you end up.", "轉了多少，和最後指着哪裏，是兩回事。", "转了多少，和最后指着哪里，是两回事。"),
  text("The dashed line is straight across.", "虛線是一條直線，由一邊到另一邊。", "虚线是一条直线，从一边到另一边。"),
  text("The turret starts at 0° again. Pick a direction, then a turn.", "炮塔又回到 0°。先選方向，再選角度。", "炮塔又回到 0°。先选方向，再选角度。"),
  text("The turret fires after every turn. All the way around is 360°.", "炮塔每轉一次就發射一次。轉一整圈是 360°。", "炮塔每转一次就发射一次。转一整圈是 360°。")
];
export const tankHints: Lines = [
  text("Count the marks from 0° to the robot by tens.", "由 0° 開始，十度十度地數到機械人那裏。", "从 0° 开始，十度十度地数到机器人那里。"),
  text("The robot sits exactly between two marks.", "機械人剛好在兩個刻度的中間。", "机器人刚好在两个刻度的中间。"),
  text("The robot is at 130°. The turret already did the first 40°.", "機械人在 130°，而炮塔已經在 40°。", "机器人在 130°，而炮塔已经在 40°。"),
  text("A straight line is 180°. The robot is 35° short of it.", "一條直線是 180°，機械人離它還差 35°。", "一条直线是 180°，机器人离它还差 35°。"),
  text("A left turn and a right turn to the same place add up to 360°.", "向左轉和向右轉到同一個位置，兩個角度加起來是 360°。", "向左转和向右转到同一个位置，两个角度加起来是 360°。"),
  text("How big is each gap when 360° is shared by 8 robots? You may also skip some robots and come back to them.", "360° 平均分給 8 個機械人，每個間隔多大？你也可以先跳過一些，之後再回來射中。", "360° 平均分给 8 个机器人，每个间隔多大？你也可以先跳过一些，之后再回来射中。")
];
export const tankWins: Lines = [
  text("Splat! 60° is two thirds of a square corner.", "啪！60° 是直角的三分之二。", "啪！60° 是直角的三分之二。"),
  text("Splat! 135° is a square corner and half of another.", "啪！135° 是一個直角再加半個直角。", "啪！135° 是一个直角再加半个直角。"),
  text("Splat! 40° and 90° more make 130°.", "啪！40° 再加 90° 就是 130°。", "啪！40° 再加 90° 就是 130°。"),
  text("Splat through the fog! 145° + 35° = 180°, a straight line.", "穿過大霧射中了！145° + 35° = 180°，是一條直線。", "穿过大雾射中了！145° + 35° = 180°，是一条直线。"),
  text("Both ways! 120° + 240° = 360°, all the way around.", "兩種方向都成功！120° + 240° = 360°，剛好一整圈。", "两种方向都成功！120° + 240° = 360°，刚好一整圈。"),
  text("All eight, in two different orders!", "八個全中，而且有兩種不同的次序！", "八个全中，而且有两种不同的次序！")
];
export const tankCopy = {
  title: text("Mighty Tank Battle", "威猛坦克大戰", "威猛坦克大战"),
  turn: text("Turn the turret", "轉動炮塔", "转动炮塔"),
  less: text("Turn 5° less", "少轉 5°", "少转 5°"),
  more: text("Turn 5° more", "多轉 5°", "多转 5°"),
  direction: text("Direction", "方向", "方向"),
  left: text("↺ Left", "↺ 向左", "↺ 向左"),
  right: text("Right ↻", "向右 ↻", "向右 ↻"),
  fire: text("Fire!", "發射！", "发射！"),
  detailLeft: text("turn left {degrees}°", "向左轉 {degrees}°", "向左转 {degrees}°"),
  detailRight: text("turn right {degrees}°", "向右轉 {degrees}°", "向右转 {degrees}°"),
  detailRepeat: text("turn {degrees}°, {robots} times", "轉 {degrees}°，重複 {robots} 次", "转 {degrees}°，重复 {robots} 次"),
  pointsAt: text("Now the turret points at {angle}°.", "現在炮塔指着 {angle}°。", "现在炮塔指着 {angle}°。"),
  before: text("It stopped before the robot.", "還沒轉到機械人那裏。", "还没转到机器人那里。"),
  past: text("It went past the robot.", "轉過頭了，超過了機械人。", "转过头了，超过了机器人。"),
  some: text("{degrees}° hit {hit} of the 8 robots.", "{degrees}° 射中了 8 個之中的 {hit} 個。", "{degrees}° 射中了 8 个之中的 {hit} 个。"),
  oneMoreWay: text("Splat! Now wash off the paint and come from the other side.", "啪！洗掉顏料，再從另一邊轉過來。", "啪！洗掉颜料，再从另一边转过来。"),
  oneMoreTurn: text("All eight! Now find a different turn that also hits them all.", "八個全中！再找另一個也能全部射中的角度。", "八个全中！再找另一个也能全部射中的角度。"),
  repeated: text("That works, and you already found it. Turning the other way around hits them in the same order, backward.", "這樣可以，不過你已經找到過了。反方向轉，次序只是倒過來。", "这样可以，不过你已经找到过了。反方向转，次序只是倒过来。"),
  repeatedWay: text("That works, and you already found it. Try the other direction.", "這樣可以，不過你已經找到過了。試試另一個方向。", "这样可以，不过你已经找到过了。试试另一个方向。"),
  finaleGoal: text("Every robot is covered in paint. They love it!", "所有機械人都沾滿顏料，它們可開心了！", "所有机器人都沾满颜料，它们可开心了！"),
  finale: text("45° hits 8 robots that stand evenly around you. What turn would hit 5 robots?", "45° 可以射中平均圍着你的 8 個機械人。如果只有 5 個，要轉多少度？", "45° 可以射中平均围着你的 8 个机器人。如果只有 5 个，要转多少度？"),
  scene: text("A paint tank on a dial. The turret starts at {start}°. A robot stands at {target}°.", "刻度盤上有一輛顏料坦克。炮塔由 {start}° 開始，機械人在 {target}°。", "刻度盘上有一辆颜料坦克。炮塔从 {start}° 开始，机器人在 {target}°。"),
  sceneUnread: text("A paint tank on a dial marked every 10°. The turret starts at {start}°. A robot stands about {marks} marks around.", "刻度盤每 10° 有一個刻度，上面有一輛顏料坦克。炮塔由 {start}° 開始，機械人大約在第 {marks} 個刻度。", "刻度盘每 10° 有一个刻度，上面有一辆颜料坦克。炮塔从 {start}° 开始，机器人大约在第 {marks} 个刻度。"),
  sceneFog: text("A paint tank in fog. The angle between the robot and the far end of the straight line is {fog}°.", "大霧中的顏料坦克。機械人和直線另一端之間的角是 {fog}°。", "大雾中的颜料坦克。机器人和直线另一端之间的角是 {fog}°。"),
  sceneRobots: text("A paint tank with eight robots standing evenly all the way around it.", "一輛顏料坦克，八個機械人平均圍成一圈。", "一辆颜料坦克，八个机器人平均围成一圈。"),
  about: text(
    "Mighty Tank Battle is for grades 4 to 7. It practices angles as turns (4.MD.C.5), reading a dial (4.MD.C.6), adding angles (4.MD.C.7), and angles that make a straight line or a full circle (7.G.B.5). The tank only fires paint. Every round is open from the start, and misses cost nothing.",
    "威猛坦克大戰適合四至七年級，練習把角看成轉動（4.MD.C.5）、讀刻度（4.MD.C.6）、角的加法（4.MD.C.7），以及組成直線或一整圈的角（7.G.B.5）。坦克只會發射顏料。所有關卡一開始就開放，射偏也沒有損失。",
    "威猛坦克大战适合四至七年级，练习把角看成转动（4.MD.C.5）、读刻度（4.MD.C.6）、角的加法（4.MD.C.7），以及组成直线或一整圈的角（7.G.B.5）。坦克只会发射颜料。所有关卡一开始就开放，射偏也没有损失。"
  ),
  tip: text("Ask “Is that more or less than a square corner?” before the child picks a number.", "孩子選數字之前，先問：「這個角比直角大還是小？」", "孩子选数字之前，先问：“这个角比直角大还是小？”")
} as const satisfies Copy;

/* ---------- Adventure Island ---------- */

export const islandGoals: Lines = [
  text("X marks the spot! Walk there, then dig.", "X 就是寶藏的位置！走過去，然後挖。", "X 就是宝藏的位置！走过去，然后挖。"),
  text("No X this time. The map says (2, 5).", "這次沒有 X。地圖上寫着 (2, 5)。", "这次没有 X。地图上写着 (2, 5)。"),
  text("The treasure is exactly halfway between the two palm trees.", "寶藏就在兩棵棕櫚樹的正中間。", "宝藏就在两棵棕榈树的正中间。"),
  text("Your camp is in the middle now. The map says (−4, 2).", "現在營地在正中央。地圖上寫着 (−4, 2)。", "现在营地在正中央。地图上写着 (−4, 2)。"),
  text("The river is a mirror. Dig where the totem’s reflection would be.", "河流像一面鏡子。在圖騰倒影的位置挖。", "河流像一面镜子。在图腾倒影的位置挖。"),
  text("Two chests! Each is in the totem’s row, 4 steps from the totem.", "有兩個寶箱！它們都和圖騰在同一行，離圖騰 4 步。", "有两个宝箱！它们都和图腾在同一行，离图腾 4 步。")
];
export const islandIntros: Lines = [
  text("Start at camp. Walk across first, then up.", "由營地出發，先橫着走，再向上走。", "从营地出发，先横着走，再向上走。"),
  text("The first number is how far across. The second is how far up.", "第一個數是橫着走多遠，第二個數是向上走多遠。", "第一个数是横着走多远，第二个数是向上走多远。"),
  text("No numbers on the map. What can you count?", "地圖上沒有數字。你可以數甚麼？", "地图上没有数字。你可以数什么？"),
  text("Now you can walk left and down too.", "現在你也可以向左和向下走。", "现在你也可以向左和向下走。"),
  text("How far is the totem from the river?", "圖騰離河流有多遠？", "图腾离河流有多远？"),
  text("Find one chest, then the other.", "先找一個寶箱，再找另一個。", "先找一个宝箱，再找另一个。")
];
export const islandHints: Lines = [
  text("Follow the grid line down from the X to read how far across it is.", "由 X 沿着格線向下看，就知道要橫着走多遠。", "从 X 沿着格线向下看，就知道要横着走多远。"),
  text("2 across, then 5 up.", "橫着走 2，再向上走 5。", "横着走 2，再向上走 5。"),
  text("Going from one palm to the other is 6 across and 4 down. What is half of each?", "由一棵樹到另一棵樹，橫着 6 步、向下 4 步。各取一半是多少？", "从一棵树到另一棵树，横着 6 步、向下 4 步。各取一半是多少？"),
  text("The minus sign means the other side of camp: left, not right.", "負號表示在營地的另一邊：向左，不是向右。", "负号表示在营地的另一边：向左，不是向右。"),
  text("A reflection stays in the same row, just as far from the river on the other side.", "倒影和圖騰在同一行，在河的另一邊，離河一樣遠。", "倒影和图腾在同一行，在河的另一边，离河一样远。"),
  text("Count 4 steps from the totem, not from camp.", "由圖騰開始數 4 步，不是由營地開始。", "从图腾开始数 4 步，不是从营地开始。")
];
export const islandWins: Lines = [
  text("Treasure! On a map, this place is called (4, 3).", "找到寶藏了！在地圖上，這個位置叫做 (4, 3)。", "找到宝藏了！在地图上，这个位置叫做 (4, 3)。"),
  text("Treasure! Across comes first, up comes second.", "找到寶藏了！先橫後直。", "找到宝藏了！先横后竖。"),
  text("Treasure! 5 is halfway from 2 to 8, and 3 is halfway from 5 to 1.", "找到寶藏了！5 在 2 和 8 的中間，3 在 5 和 1 的中間。", "找到宝藏了！5 在 2 和 8 的中间，3 在 5 和 1 的中间。"),
  text("Treasure! −4 means 4 steps to the left of camp.", "找到寶藏了！−4 就是營地左邊 4 步。", "找到宝藏了！−4 就是营地左边 4 步。"),
  text("Treasure! (3, −2) and (−3, −2) are mirror images across the river.", "找到寶藏了！(3, −2) 和 (−3, −2) 在河的兩邊互為倒影。", "找到宝藏了！(3, −2) 和 (−3, −2) 在河的两边互为倒影。"),
  text("Both chests! −1 + 4 = 3 and −1 − 4 = −5.", "兩個寶箱都找到了！−1 + 4 = 3，−1 − 4 = −5。", "两个宝箱都找到了！−1 + 4 = 3，−1 − 4 = −5。")
];
export const islandCopy = {
  title: text("Adventure Island", "探險島", "探险岛"),
  across: text("Walk across", "橫着走", "横着走"),
  up: text("Walk up or down", "向上或向下走", "向上或向下走"),
  upOnly: text("Walk up", "向上走", "向上走"),
  stepsRight: text("steps right", "步，向右", "步，向右"),
  stepsLeft: text("steps left", "步，向左", "步，向左"),
  stepsUp: text("steps up", "步，向上", "步，向上"),
  stepsDown: text("steps down", "步，向下", "步，向下"),
  goLeft: text("One step left", "向左一步", "向左一步"),
  goRight: text("One step right", "向右一步", "向右一步"),
  goDown: text("One step down", "向下一步", "向下一步"),
  goUp: text("One step up", "向上一步", "向上一步"),
  dig: text("Dig!", "挖！", "挖！"),
  spot: text("at ({x}, {y})", "在 ({x}, {y})", "在 ({x}, {y})"),
  dugAt: text("You dug at ({x}, {y}).", "你在 ({x}, {y}) 挖了一個洞。", "你在 ({x}, {y}) 挖了一个洞。"),
  swapped: text("Right numbers, other way around! Across comes first.", "數字對了，但次序反了！橫的在前面。", "数字对了，但次序反了！横的在前面。"),
  wrongSide: text("The right number of steps, but on the wrong side of camp.", "步數對了，但走到營地的另一邊去了。", "步数对了，但走到营地的另一边去了。"),
  farRight: text("The treasure is farther right.", "寶藏在更右邊。", "宝藏在更右边。"),
  farLeft: text("The treasure is farther left.", "寶藏在更左邊。", "宝藏在更左边。"),
  farUp: text("The treasure is farther up.", "寶藏在更上面。", "宝藏在更上面。"),
  farDown: text("The treasure is farther down.", "寶藏在更下面。", "宝藏在更下面。"),
  halfway: text(
    "From here the palms are {a} and {b} steps across, and {c} and {d} steps up or down. Halfway makes each pair match.",
    "由這裏到兩棵樹，橫着是 {a} 步和 {b} 步，直着是 {c} 步和 {d} 步。正中間的話，每一對數都會一樣。",
    "从这里到两棵树，横着是 {a} 步和 {b} 步，竖着是 {c} 步和 {d} 步。正中间的话，每一对数都会一样。"
  ),
  mirrorRow: text("A reflection straight across the river stays in the totem’s row.", "河對面的倒影，應該和圖騰在同一行。", "河对面的倒影，应该和图腾在同一行。"),
  mirrorSame: text("This is the totem’s own side of the river.", "這裏和圖騰在河的同一邊。", "这里和图腾在河的同一边。"),
  mirrorFar: text("The totem is {a} steps from the river. This hole is {b} steps from it.", "圖騰離河 {a} 步，這個洞離河 {b} 步。", "图腾离河 {a} 步，这个洞离河 {b} 步。"),
  rowOff: text("That is not in the totem’s row.", "這裏和圖騰不在同一行。", "这里和图腾不在同一行。"),
  rowFar: text("That is {a} steps from the totem. The chests are 4 steps away.", "這裏離圖騰 {a} 步，寶箱離圖騰 4 步。", "这里离图腾 {a} 步，宝箱离图腾 4 步。"),
  rowTotem: text("That is the totem itself! The chests are 4 steps away.", "這裏就是圖騰！寶箱離它 4 步。", "这里就是图腾！宝箱离它 4 步。"),
  oneMore: text("Treasure! The other chest is just as far from the totem.", "找到一個了！另一個寶箱離圖騰一樣遠。", "找到一个了！另一个宝箱离图腾一样远。"),
  repeated: text("You already emptied this chest. Where could the other one be?", "這個寶箱已經空了。另一個會在哪裏？", "这个宝箱已经空了。另一个会在哪里？"),
  finaleGoal: text("Seven treasures found. The island has no secrets left!", "找到七個寶藏，島上再沒有秘密了！", "找到七个宝藏，岛上再没有秘密了！"),
  finale: text("All your treasures on one map. Three of them share a row. What do their map numbers have in common?", "這是你找到的所有寶藏。其中三個在同一行，它們的座標有甚麼共同點？", "这是你找到的所有宝藏。其中三个在同一行，它们的坐标有什么共同点？"),
  scene: text("An island map with a grid. It goes from {left} to {right} across and from {down} to {up} up. Camp is at (0, 0).", "一張有方格的海島地圖，橫向由 {left} 到 {right}，直向由 {down} 到 {up}。營地在 (0, 0)。", "一张有方格的海岛地图，横向从 {left} 到 {right}，竖向从 {down} 到 {up}。营地在 (0, 0)。"),
  sceneX: text("An X is {x} across and {y} up.", "有一個 X，橫 {x}、上 {y}。", "有一个 X，横 {x}、上 {y}。"),
  scenePalms: text("Palm trees stand at {spots}.", "棕櫚樹在 {spots}。", "棕榈树在 {spots}。"),
  sceneTotem: text("The totem stands at {spots}.", "圖騰在 {spots}。", "图腾在 {spots}。"),
  sceneRiver: text("A river runs up and down through camp.", "一條河由上至下流過營地。", "一条河从上到下流过营地。"),
  sceneFinale: text("Seven treasure chests on one map: {spots}.", "一張地圖上有七個寶箱：{spots}。", "一张地图上有七个宝箱：{spots}。"),
  about: text(
    "Adventure Island is for grades 5 to 6. It practices finding points on a grid (5.G.A.1 and 5.G.A.2), negative coordinates and reflections (6.NS.C.6), and distances along a row (6.NS.C.8). Every round is open from the start, and misses cost nothing.",
    "探險島適合五至六年級，練習在方格上找點（5.G.A.1 和 5.G.A.2）、負數座標和反射（6.NS.C.6），以及同一行上的距離（6.NS.C.8）。所有關卡一開始就開放，挖錯也沒有損失。",
    "探险岛适合五至六年级，练习在方格上找点（5.G.A.1 和 5.G.A.2）、负数坐标和反射（6.NS.C.6），以及同一行上的距离（6.NS.C.8）。所有关卡一开始就开放，挖错也没有损失。"
  ),
  tip: text("Ask the child to point to the spot on the map before choosing any numbers.", "孩子選數字之前，請他們先在地圖上指出位置。", "孩子选数字之前，请他们先在地图上指出位置。")
} as const satisfies Copy;

/* ---------- Virus Blaster ---------- */

export const virusGoals: Lines = [
  text("This virus grew by 5. Blast it back to the size it started.", "這隻病毒增加了 5 個細胞。把它變回原來的大小。", "这只病毒增加了 5 个细胞。把它变回原来的大小。"),
  text("This one grew to 4 times its size.", "這隻病毒變成了原來的 4 倍。", "这只病毒变成了原来的 4 倍。"),
  text("It grew in two steps. Undo them both.", "它分兩步長大。把兩步都還原。", "它分两步长大。把两步都还原。"),
  text("Same steps, other order! Find two ways to undo it.", "一樣的步驟，次序不同！找出兩種還原的方法。", "一样的步骤，次序不同！找出两种还原的方法。"),
  text("This one was cut in half first. What undoes that?", "這隻先被分成一半。怎樣還原？", "这只先被分成一半。怎样还原？"),
  text("The last virus. It grew a lot, then lost a little.", "最後一隻病毒。它先長大很多，再減少一點。", "最后一只病毒。它先长大很多，再减少一点。")
];
export const virusIntros: Lines = [
  text("Pick a beam and a number, then blast.", "選一種光束和一個數字，然後發射。", "选一种光束和一个数字，然后发射。"),
  text("Which beam undoes multiplying?", "哪種光束可以還原乘法？", "哪种光束可以还原乘法？"),
  text("Which step happened last?", "最後發生的是哪一步？", "最后发生的是哪一步？"),
  text("Look at the order this time.", "這次要留意次序。", "这次要留意次序。"),
  text("Beams can make a virus bigger too.", "光束也可以把病毒變大。", "光束也可以把病毒变大。"),
  text("You have all the beams you need.", "你需要的光束都有了。", "你需要的光束都有了。")
];
export const virusHints: Lines = [
  text("It added 5 cells. Take the same number away.", "它增加了 5 個細胞，就拿走同樣多的細胞。", "它增加了 5 个细胞，就拿走同样多的细胞。"),
  text("There are 4 equal groups. You only want one of them.", "這裏有 4 個相等的組，你只要其中一組。", "这里有 4 个相等的组，你只要其中一组。"),
  text("You put on socks, then shoes. Which comes off first?", "你先穿襪子，再穿鞋。脫的時候先脫哪一樣？", "你先穿袜子，再穿鞋。脱的时候先脱哪一样？"),
  text("Split it into 3 groups first, and there are 2 extra in each. Or take all the extras away first. How many is that?", "先分成 3 組，每組多了 2 個；或者先把多出來的全部拿走，一共是多少？", "先分成 3 组，每组多了 2 个；或者先把多出来的全部拿走，一共是多少？"),
  text("Undo the last step first. Then put two halves together.", "先還原最後一步，再把兩半合起來。", "先还原最后一步，再把两半合起来。"),
  text("It lost 3 cells last. Give them back first.", "它最後少了 3 個細胞，先還給它。", "它最后少了 3 个细胞，先还给它。")
];
export const virusCopy = {
  title: text("Virus Blaster", "數學達人除病毒", "数学达人除病毒"),
  beam: text("Beam", "光束", "光束"),
  firstBeam: text("First beam", "第一道光束", "第一道光束"),
  secondBeam: text("Second beam", "第二道光束", "第二道光束"),
  add: text("add", "加", "加"),
  subtract: text("take away", "減", "减"),
  multiply: text("multiply by", "乘以", "乘以"),
  divide: text("divide by", "除以", "除以"),
  less: text("Smaller number", "數字減 1", "数字减 1"),
  more: text("Bigger number", "數字加 1", "数字加 1"),
  blast: text("Blast!", "發射！", "发射！"),
  then: text("{first}, then {second}", "先 {first}，再 {second}", "先 {first}，再 {second}"),
  sumSoFar: text("{line}.", "{line}。", "{line}。"),
  cannotSplit: text("{size} cells can’t be split into {amount} equal groups. The beam bounced off!", "{size} 個細胞不能平均分成 {amount} 組，光束彈開了！", "{size} 个细胞不能平均分成 {amount} 组，光束弹开了！"),
  tooMany: text("There are only {size} cells. Taking away {amount} would leave nothing to catch.", "只有 {size} 個細胞。減 {amount} 就甚麼都不剩了。", "只有 {size} 个细胞。减 {amount} 就什么都不剩了。"),
  reached: text("{line}. So it started with {size}?", "{line}。所以它原來有 {size} 個？", "{line}。所以它原来有 {size} 个？"),
  checkWrong: text("Let it grow again: {check}. But this virus has {virus}.", "讓它再長大一次：{check}。但這隻病毒有 {virus} 個。", "让它再长大一次：{check}。但这只病毒有 {virus} 个。"),
  cannotGrow: text("But {size} cells can’t be cut into {amount} equal parts, so it can’t have grown that way.", "但是 {size} 個細胞不能平均分成 {amount} 份，所以它不可能這樣長大。", "但是 {size} 个细胞不能平均分成 {amount} 份，所以它不可能这样长大。"),
  checkRight: text("Let it grow again: {check}. That’s our virus! Caught.", "讓它再長大一次：{check}。就是它！捉到了。", "让它再长大一次：{check}。就是它！捉到了。"),
  lucky: text("You found the right size, but by luck. Those beams would miss any other virus that grew this way. Undo each step instead.", "大小對了，但只是碰巧。換一隻同樣長大的病毒，這些光束就不行了。試試把每一步還原。", "大小对了，但只是碰巧。换一只同样长大的病毒，这些光束就不行了。试试把每一步还原。"),
  oneMore: text("Now undo it in a different order.", "現在用另一個次序還原它。", "现在用另一个次序还原它。"),
  repeated: text("That works, and you already found it. Try starting with the other kind of beam.", "這樣可以，不過你已經找到過了。試試先用另一種光束。", "这样可以，不过你已经找到过了。试试先用另一种光束。"),
  finaleGoal: text("Six viruses, all safely in jars!", "六隻病毒，全部安全裝進瓶子裏！", "六只病毒，全部安全装进瓶子里！"),
  finale: text("Two viruses start with 10 cells. One grows × 3, then + 2. The other grows + 2, then × 3. Which ends up bigger, and by how much?", "兩隻病毒都由 10 個細胞開始。一隻先 × 3 再 + 2，另一隻先 + 2 再 × 3。哪一隻比較大？大多少？", "两只病毒都从 10 个细胞开始。一只先 × 3 再 + 2，另一只先 + 2 再 × 3。哪一只比较大？大多少？"),
  scene: text("A virus with {size} cells. It grew like this: {growth}.", "一隻有 {size} 個細胞的病毒。它這樣長大：{growth}。", "一只有 {size} 个细胞的病毒。它这样长大：{growth}。"),
  unknownStart: text("unknown start", "未知的開始", "未知的开始"),
  sceneFinale: text("Six small viruses smiling in glass jars.", "六隻小病毒在玻璃瓶裏微笑。", "六只小病毒在玻璃瓶里微笑。"),
  about: text(
    "Virus Blaster is for grades 6 to 7. Undoing how a virus grew is solving an equation: round 3 is 3x + 2 = 14, and round 4 is 3(x + 2) = 18. It practices one-step equations (6.EE.B.7), two-step equations (7.EE.B.4a) and checking by substitution (6.EE.B.5). Every round is open from the start, and misses cost nothing.",
    "數學達人除病毒適合六至七年級。還原病毒怎樣長大，就是解方程：第 3 關是 3x + 2 = 14，第 4 關是 3(x + 2) = 18。遊戲練習一步方程（6.EE.B.7）、兩步方程（7.EE.B.4a）和代入檢驗（6.EE.B.5）。所有關卡一開始就開放，射錯也沒有損失。",
    "数学达人除病毒适合六至七年级。还原病毒怎样长大，就是解方程：第 3 关是 3x + 2 = 14，第 4 关是 3(x + 2) = 18。游戏练习一步方程（6.EE.B.7）、两步方程（7.EE.B.4a）和代入检验（6.EE.B.5）。所有关卡一开始就开放，射错也没有损失。"
  ),
  tip: text("When a beam bounces off, ask “Why couldn’t it split?” That question leads to undoing the last step first.", "光束彈開時，問「為甚麼不能分？」。這個問題會引導孩子先還原最後一步。", "光束弹开时，问“为什么不能分？”。这个问题会引导孩子先还原最后一步。")
} as const satisfies Copy;

/* ---------- Math Match Quest ---------- */

export const matchGoals: Lines = [
  text("The whale wants 10. Link tiles that add up to it, in three ways.", "鯨魚想要 10。連起加起來是 10 的方塊，找三種方法。", "鲸鱼想要 10。连起加起来是 10 的方块，找三种方法。"),
  text("Bigger bites! Add up to 50 in three ways.", "大口吃！用三種方法加到 50。", "大口吃！用三种方法加到 50。"),
  text("Now multiply! Make 24 in three ways.", "現在用乘法！用三種方法得到 24。", "现在用乘法！用三种方法得到 24。"),
  text("Multiply to make 36 in three ways.", "用乘法得到 36，找三種方法。", "用乘法得到 36，找三种方法。"),
  text("One whole fish cake, please! Add fractions to make 1, in three ways.", "要一整個魚餅！用分數加到 1，找三種方法。", "要一整个鱼饼！用分数加到 1，找三种方法。"),
  text("Make 12 by adding, then make 12 by multiplying.", "用加法得到 12，再用乘法得到 12。", "用加法得到 12，再用乘法得到 12。")
];
export const matchIntros: Lines = [
  text("Tap tiles that touch, up, down or sideways. Tap a linked tile again to take it out.", "點選上下左右相連的方塊。再點一次就可以取消。", "点选上下左右相连的方块。再点一次就可以取消。"),
  text("You can link up to five tiles.", "最多可以連五個方塊。", "最多可以连五个方块。"),
  text("The sign is × now. Watch how fast it grows!", "現在是 ×。看看數字長得多快！", "现在是 ×。看看数字长得多快！"),
  text("Three small numbers can work as well as two big ones.", "三個小的數，也可以和兩個大的數一樣。", "三个小的数，也可以和两个大的数一样。"),
  text("How many eighths are in each piece?", "每一份裏有多少個八分之一？", "每一份里有多少个八分之一？"),
  text("Choose + or × before you match.", "配對之前，先選 + 或 ×。", "配对之前，先选 + 或 ×。")
];
export const matchHints: Lines = [
  text("Start with a big tile. How much more does it need?", "由大的數開始。還差多少？", "从大的数开始。还差多少？"),
  text("Look for two tiles that make a friendly number, such as 20 or 40.", "先找兩個方塊湊成整十數，例如 20 或 40。", "先找两个方块凑成整十数，例如 20 或 40。"),
  text("Pick one tile. What would you multiply it by to get 24?", "先選一個方塊。它乘以多少等於 24？", "先选一个方块。它乘以多少等于 24？"),
  text("Pick one tile. Does 36 split into groups of that size?", "先選一個方塊。36 可以平均分成這樣大小的組嗎？", "先选一个方块。36 可以平均分成这样大小的组吗？"),
  text("One half is the same as four eighths.", "二分之一等於八分之四。", "二分之一等于八分之四。"),
  text("Adding needs bigger numbers. Multiplying gets there with small ones.", "加法要用較大的數，乘法用較小的數就夠了。", "加法要用较大的数，乘法用较小的数就够了。")
];
export const matchCopy = {
  title: text("Math Match Quest", "數學消消樂", "数学消消乐"),
  tile: text("{value}, row {row}, column {column}", "{value}，第 {row} 行，第 {column} 列", "{value}，第 {row} 行，第 {column} 列"),
  over: text("{top} over {bottom}", "{bottom} 分之 {top}", "{bottom} 分之 {top}"),
  board: text("Number tiles", "數字方塊", "数字方块"),
  link: text("Your link", "你連起的方塊", "你连起的方块"),
  empty: text("Tap a tile to start", "點一個方塊開始", "点一个方块开始"),
  sign: text("Add or multiply", "加或乘", "加或乘"),
  adding: text("Add", "加法", "加法"),
  multiplying: text("Multiply", "乘法", "乘法"),
  match: text("Match!", "配對！", "配对！"),
  needTwo: text("link 2 or more tiles", "連起 2 個或以上的方塊", "连起 2 个或以上的方块"),
  tiles: text("{count} tiles", "{count} 個方塊", "{count} 个方块"),
  notTouching: text("That tile doesn’t touch your link. Pick one next to it, above it or below it.", "這個方塊沒有碰到你連起的方塊。選旁邊、上面或下面的。", "这个方块没有碰到你连起的方块。选旁边、上面或下面的。"),
  full: text("Five tiles is the longest link. Take one out first.", "最多連五個方塊。先取消一個。", "最多连五个方块。先取消一个。"),
  makes: text("That makes {result}.", "結果是 {result}。", "结果是 {result}。"),
  under: text("The whale needs {gap} more.", "鯨魚還差 {gap}。", "鲸鱼还差 {gap}。"),
  tooMuch: text("That is {gap} too much for the whale.", "比鯨魚想要的多了 {gap}。", "比鲸鱼想要的多了 {gap}。"),
  fixLink: text("Add a tile, or take one out.", "加一個方塊，或者取消一個。", "加一个方块，或者取消一个。"),
  gulp: text("Gulp! What else makes {target}?", "咕嚕！還有甚麼可以得到 {target}？", "咕噜！还有什么可以得到 {target}？"),
  gulpSign: text("Gulp! Now use the other sign.", "咕嚕！現在用另一個符號。", "咕噜！现在用另一个符号。"),
  repeated: text("That works, and you already found it. Look for different numbers.", "這樣可以，不過你已經找到過了。找找不同的數。", "这样可以，不过你已经找到过了。找找不同的数。"),
  repeatedSign: text("That works, but you already used this sign. Try the other one.", "這樣可以，不過這個符號已經用過了。試試另一個。", "这样可以，不过这个符号已经用过了。试试另一个。"),
  win: text("Gulp! The whale is full. You found {count} ways to make {target}.", "咕嚕！鯨魚吃飽了。你找到 {count} 種方法得到 {target}。", "咕噜！鲸鱼吃饱了。你找到 {count} 种方法得到 {target}。"),
  finaleGoal: text("Six happy meals, and one very full whale!", "六頓大餐，鯨魚吃得飽飽的！", "六顿大餐，鲸鱼吃得饱饱的！"),
  finale: text("You made 12 by adding and by multiplying. Can you find two numbers that give the same answer both ways?", "你用加法和乘法都得到了 12。你能找到兩個數，相加和相乘的答案一樣嗎？", "你用加法和乘法都得到了 12。你能找到两个数，相加和相乘的答案一样吗？"),
  about: text(
    "Math Match Quest is for grades 1 to 5. Early rounds practice making 10 (1.OA.C.6) and adding tens and fives (2.NBT.B.5). Later rounds practice multiplication facts (3.OA.C.7), factors (4.OA.B.4) and adding fractions (5.NF.A.1). Skip any round that is too hard or too easy: every round is open, and misses cost nothing.",
    "數學消消樂適合一至五年級。前面的關卡練習湊十（1.OA.C.6）和加整十、整五的數（2.NBT.B.5），後面的關卡練習乘法（3.OA.C.7）、因數（4.OA.B.4）和分數加法（5.NF.A.1）。太難或太易的關卡可以跳過：所有關卡都開放，配錯也沒有損失。",
    "数学消消乐适合一至五年级。前面的关卡练习凑十（1.OA.C.6）和加整十、整五的数（2.NBT.B.5），后面的关卡练习乘法（3.OA.C.7）、因数（4.OA.B.4）和分数加法（5.NF.A.1）。太难或太易的关卡可以跳过：所有关卡都开放，配错也没有损失。"
  ),
  tip: text("Ask the child to say the sum out loud before pressing Match.", "按「配對」之前，請孩子先把算式說出來。", "按“配对”之前，请孩子先把算式说出来。")
} as const satisfies Copy;

/* ---------- Cards on the Practice page ---------- */

export const entryCopy = {
  heading: text("Math games", "數學遊戲", "数学游戏"),
  intro: text("Pick any game. Every round is open, and misses cost nothing.", "隨意選一個遊戲。所有關卡都已開放，做錯也沒有損失。", "随意选一个游戏。所有关卡都已开放，做错也没有损失。"),
  matchTitle: matchCopy.title,
  matchBody: text("Link tiles that make the target.", "連起方塊，湊成目標數。", "连起方块，凑成目标数。"),
  matchGrades: text("Grades 1–5", "一至五年級", "一至五年级"),
  fishingTitle: fishingCopy.title,
  fishingBody: text("Build a net that fits the whole school.", "做一張剛好裝下整群魚的網。", "做一张刚好装下整群鱼的网。"),
  fishingGrades: text("Grades 3–4", "三至四年級", "三至四年级"),
  dolphinTitle: dolphinLeapCopy.title,
  dolphinBody: text("Leap to the fish on a fraction number line.", "在分數數線上跳到小魚那裡。", "在分数数线上跳到小鱼那里。"),
  dolphinGrades: text("Grades 3–5", "三至五年級", "三至五年级"),
  tankTitle: tankCopy.title,
  tankBody: text("Turn the turret to the correct angle and fire paint.", "把炮塔轉到正確的角度，發射顏料。", "把炮塔转到正确的角度，发射颜料。"),
  tankGrades: text("Grades 4–7", "四至七年級", "四至七年级"),
  islandTitle: islandCopy.title,
  islandBody: text("Walk the map and dig for treasure.", "在地圖上找寶藏。", "在地图上找宝藏。"),
  islandGrades: text("Grades 5–6", "五至六年級", "五至六年级"),
  virusTitle: virusCopy.title,
  virusBody: text("Undo how a virus grew, one step at a time.", "一步一步還原病毒怎樣長大。", "一步一步还原病毒怎样长大。"),
  virusGrades: text("Grades 6–7", "六至七年級", "六至七年级"),
  play: text("Play", "開始玩", "开始玩")
} as const satisfies Copy;
