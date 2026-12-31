import type { LocalizedText } from "@/types";

// {target}, {landed}, {size}, {first} and {second} are drawn as stacked fractions.

const text = (en: string, zh: string, zhHans: string): LocalizedText => ({ en, zh, zhHans });

export const dolphinLeapRoundGoals: readonly LocalizedText[] = [
  text("Land on the fish at {target}.", "跳到 {target} 的小魚那裡。", "跳到 {target} 的小鱼那里。"),
  text("A new spot! Land on {target}.", "新位置！跳到 {target}。", "新位置！跳到 {target}。"),
  text("Two fish! Land on {target} in two different ways.", "有兩條魚！用兩種不同的方法跳到 {target}。", "有两条鱼！用两种不同的方法跳到 {target}。"),
  text("This fish swam past 1! Land on {target}.", "這條魚游過了 1！跳到 {target}。", "这条鱼游过了 1！跳到 {target}。"),
  text("Mystery fish! Where is it hiding?", "神秘小魚！牠藏在哪裡？", "神秘小鱼！它藏在哪里？"),
  text("Two fish! Land on {target} in two different ways.", "有兩條魚！用兩種不同的方法跳到 {target}。", "有两条鱼！用两种不同的方法跳到 {target}。")
];

export const dolphinLeapRoundIntros: readonly LocalizedText[] = [
  text("Cut the line into equal parts. Then choose how many parts to jump.", "先把數線分成相等的部分，再選擇跳多少份。", "先把数线分成相等的部分，再选择跳多少份。"),
  text("How will you get there?", "你會怎樣跳過去？", "你会怎样跳过去？"),
  text("How will you get there?", "你會怎樣跳過去？", "你会怎样跳过去？"),
  text("The line goes to 2 now. You can jump past 1.", "數線現在到 2，你可以跳到比 1 更遠的地方。", "数线现在到 2，你可以跳到比 1 更远的地方。"),
  text("No number on this fish. Use your marks to work out where it is.", "這條魚沒有數字。用刻度找出牠的位置。", "这条鱼没有数字。用刻度找出它的位置。"),
  text("How will you get there?", "你會怎樣跳過去？", "你会怎样跳过去？")
];

export const dolphinLeapCopy = {
  title: text("Dolphin Leap", "海豚跳跳", "海豚跳跳"),
  /** Chinese needs no space after a full stop. */
  sentenceGap: text(" ", "\u200b", "\u200b"),
  rounds: text("Rounds", "關卡", "关卡"),
  round: text("Round {n}", "第 {n} 關", "第 {n} 关"),
  fishEaten: text("fish eaten", "已吃掉小魚", "已吃掉小鱼"),
  wayMissing: text("way not found yet", "還沒找到的方法", "还没找到的方法"),
  cut: text("Cut each whole into", "把每個 1 分成", "把每个 1 分成"),
  part: text("part", "份", "份"),
  equalParts: text("equal parts", "等份", "等份"),
  jump: text("Jump over", "向前跳", "向前跳"),
  parts: text("parts", "份", "份"),
  fewerParts: text("Fewer parts", "減少份數", "减少份数"),
  moreParts: text("More parts", "增加份數", "增加份数"),
  fewerJumps: text("Fewer jumps", "少跳一次", "少跳一次"),
  moreJumps: text("More jumps", "多跳一次", "多跳一次"),
  leap: text("Leap!", "跳！", "跳！"),
  wholeSize: text("1 whole", "1", "1"),
  oneJump: text("1 jump of {size}", "跳 1 次，每次 {size}", "跳 1 次，每次 {size}"),
  manyJumps: text("{jumps} jumps of {size}", "跳 {jumps} 次，每次 {size}", "跳 {jumps} 次，每次 {size}"),
  nextFish: text("Next fish", "下一條魚", "下一条鱼"),
  seeAll: text("See all six spots", "看看全部六個位置", "看看全部六个位置"),
  playAgain: text("Play again", "再玩一次", "再玩一次"),
  finaleGoal: text("Six spots found, and one very full dolphin!", "找到六個位置，海豚吃得飽飽的！", "找到六个位置，海豚吃得饱饱的！"),
  finale: text(
    "Look how they line up on one number line. Two pairs of spots are the same distance from 1. Can you find both pairs?",
    "看看它們在同一條數線上的位置。有兩對位置，每一對的兩個位置離 1 一樣遠。你能找出這兩對嗎？",
    "看看它们在同一条数线上的位置。有两对位置，每一对的两个位置离 1 一样远。你能找出这两对吗？"
  ),
  landedOne: text("1 jump of {size} lands on {landed}.", "跳 1 次、每次 {size}，會到 {landed}。", "跳 1 次、每次 {size}，会到 {landed}。"),
  landedMany: text("{jumps} jumps of {size} land on {landed}.", "跳 {jumps} 次、每次 {size}，會到 {landed}。", "跳 {jumps} 次、每次 {size}，会到 {landed}。"),
  sameWay: text("That works, and you already found it. Now cut the wholes a different way.", "這樣可以，不過你已經找到過了。試試把 1 分成不同的份數。", "这样可以，不过你已经找到过了。试试把 1 分成不同的份数。"),
  sameSpot: text("That is the same spot as {target}!", "這和 {target} 是同一個位置！", "这和 {target} 是同一个位置！"),
  mysterySolved: text("Mystery solved!", "謎題解開了！", "谜题解开了！"),
  gulp: text("Gulp! The dolphin ate the fish.", "咕嚕！海豚吃掉了小魚。", "咕噜！海豚吃掉了小鱼。"),
  gulpTwoNames: text("Gulp! {first} and {second} are two names for one place.", "咕嚕！{first} 和 {second} 是同一個位置的兩個名字。", "咕噜！{first} 和 {second} 是同一个位置的两个名字。"),
  gulpOneLeft: text("Gulp! One fish left. Can you cut the wholes differently and still land here?", "咕嚕！還有一條魚。你能把 1 分成不同的份數，又跳到這裡嗎？", "咕噜！还有一条鱼。你能把 1 分成不同的份数，又跳到这里吗？"),
  past: text("Whoosh, that is past the fish.", "嘩，跳得太遠了，超過了小魚。", "哗，跳得太远了，超过了小鱼。"),
  before: text("That is before the fish.", "還沒到小魚那裡。", "还没到小鱼那里。"),
  whatChange: text("What could you change?", "你可以改變甚麼？", "你可以改变什么？"),
  hintParts: text("Look at the marks: none of them line up with the fish. Try a different number of parts.", "看看刻度：沒有一個對準小魚。試試分成另一個份數。", "看看刻度：没有一个对准小鱼。试试分成另一个份数。"),
  hintJumps: text("One of your marks lines up with the fish. Count the jumps from 0 to that mark.", "有一個刻度對準了小魚。從 0 數一數要跳多少次。", "有一个刻度对准了小鱼。从 0 数一数要跳多少次。"),
  hintNewWay: text("You already used that many parts. Try cutting the wholes a different way.", "你已經用過這個份數了。試試把 1 分成不同的份數。", "你已经用过这个份数了。试试把 1 分成不同的份数。"),
  music: text("Music", "音樂", "音乐"),
  sounds: text("Sounds", "音效", "音效"),
  on: text("on", "開", "开"),
  off: text("off", "關", "关"),
  saved: text("Progress saved", "進度已儲存", "进度已保存"),
  loading: text("Getting your fish ready…", "正在載入你的進度…", "正在载入你的进度…"),
  saving: text("Saving…", "儲存中…", "保存中…"),
  saveFailed: text("Not saved yet. Keep playing and we will try again.", "尚未儲存。繼續玩，我們會再試。", "尚未保存。继续玩，我们会再试。"),
  saveRefused: text("Not saved. Please reload the page and sign in again.", "未能儲存。請重新載入頁面並再次登入。", "未能保存。请重新加载页面并再次登录。"),
  loadFailed: text("We could not load your earlier fish. You can still play.", "未能載入之前的進度，但你仍可以玩。", "未能载入之前的进度，但你仍可以玩。"),
  signIn: text("Sign in as a student to save your fish.", "以學生身份登入即可儲存進度。", "以学生身份登录即可保存进度。"),
  grownUps: text("For grown-ups", "給家長和老師", "给家长和老师"),
  grownUpsAbout: text(
    "Dolphin Leap is for grades 3 to 5. It practices fractions as places on a number line (3.NF.A.2) and equivalent fractions (3.NF.A.3 and part of 4.NF.A.1). Round 5 uses fifths, which many children first meet in grade 4. Every round is open from the start, and misses cost nothing.",
    "海豚跳跳適合三至五年級，練習數線上的分數（3.NF.A.2）和等值分數（3.NF.A.3 和部分 4.NF.A.1）。第 5 關用到五分之幾，不少孩子四年級才學到。所有關卡一開始就開放，跳錯也沒有損失。",
    "海豚跳跳适合三至五年级，练习数线上的分数（3.NF.A.2）和等值分数（3.NF.A.3 和部分 4.NF.A.1）。第 5 关用到五分之几，不少孩子四年级才学到。所有关卡一开始就开放，跳错也没有损失。"
  ),
  grownUpsTip: text(
    "Let the child play before you explain. Watch whether they look at the marks before changing a number.",
    "先讓孩子玩，再作解釋。留意孩子改變數字之前有沒有看刻度。",
    "先让孩子玩，再作解释。留意孩子改变数字之前有没有看刻度。"
  ),
  recentLeaps: text("Recent leaps", "最近的跳躍", "最近的跳跃"),
  noLeaps: text("No leaps yet.", "還沒有跳躍。", "还没有跳跃。"),
  logHit: text("reached the fish", "到達小魚", "到达小鱼"),
  logPast: text("landed past it", "超過了小魚", "超过了小鱼"),
  logBefore: text("landed before it", "未到小魚", "未到小鱼"),
  sceneFinale: text("All six landing spots on one number line from 0 to 2", "六個位置都在一條由 0 到 2 的數線上", "六个位置都在一条由 0 到 2 的数线上"),
  sceneLine: text("Number line from 0 to {wholes}. Each whole is cut into {parts}.", "由 0 到 {wholes} 的數線。每個 1 分成 {parts} 份。", "由 0 到 {wholes} 的数线。每个 1 分成 {parts} 份。"),
  sceneMystery: text("A mystery fish waits between 0 and 1.", "一條神秘小魚在 0 和 1 之間。", "一条神秘小鱼在 0 和 1 之间。"),
  sceneFish: text("Fish left at {spot}: {count}.", "{spot} 還有 {count} 條魚。", "{spot} 还有 {count} 条鱼。"),
  sceneEaten: text("The dolphin ate the fish at {spot}.", "海豚吃掉了 {spot} 的小魚。", "海豚吃掉了 {spot} 的小鱼。"),
  fraction: text("{top} over {bottom}", "{bottom} 分之 {top}", "{bottom} 分之 {top}"),
  entryTitle: text("Play Dolphin Leap", "玩海豚跳跳", "玩海豚跳跳"),
  entryBody: text("Leap to the fish on a fraction number line. Grades 3–5, no unlocking needed.", "在分數數線上跳到小魚那裡。適合三至五年級，無須解鎖。", "在分数数线上跳到小鱼那里。适合三至五年级，无须解锁。"),
  entryAction: text("Play", "開始玩", "开始玩")
} as const satisfies Record<string, LocalizedText>;
