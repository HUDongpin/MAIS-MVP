import type { LocalizedText } from "@/types";
import { text } from "./text";

export const rewardNames: Record<string, LocalizedText> = {
  smallFish: text("Small fish", "小魚", "小鱼"),
  blueFish: text("Blue fish", "藍魚", "蓝鱼"),
  octopus: text("Octopus", "章魚", "章鱼"),
  lobster: text("Lobster", "龍蝦", "龙虾"),
  stingray: text("Stingray", "魟魚", "魟鱼"),
  shark: text("Shark", "鯊魚", "鲨鱼"),
  goldFish: text("Golden fish", "金魚", "金鱼"),
  "4,3": text("Brass compass", "黃銅指南針", "黄铜指南针"),
  "2,5": text("Pearl shell", "珍珠貝殼", "珍珠贝壳"),
  "5,3": text("Gold crown", "金皇冠", "金皇冠"),
  "-4,2": text("Green gem", "綠寶石", "绿宝石"),
  "-3,-2": text("Bag of coins", "一袋金幣", "一袋金币"),
  "3,2": text("Old key", "古老鑰匙", "古老钥匙"),
  "-5,2": text("Secret map", "秘密地圖", "秘密地图")
};

export const rewardCopy = {
  fishTitle: text("Fish album", "魚兒圖鑑", "鱼儿图鉴"),
  islandTitle: text("Treasure shelf", "寶藏架", "宝藏架"),
  count: text("{have} of {all}", "{have} / {all}", "{have} / {all}"),
  notYet: text("not found yet", "還沒找到", "还没找到"),
  signIn: text("Sign in as a student to collect these and earn XP.", "以學生身份登入即可收集並獲得經驗值。", "以学生身份登录即可收集并获得经验值。"),
  added: text("New: {find}!", "新收藏：{find}！", "新收藏：{find}！"),
  paid: text("+{xp} XP and +{points} points.", "+{xp} 經驗值，+{points} 積分。", "+{xp} 经验值，+{points} 积分。"),
  badge: text("You earned the Practice Quest Clear badge!", "你獲得了「練習勇者」徽章！", "你获得了“练习勇者”徽章！"),
  waiting: text("You reached today’s XP limit. Come back another day and the XP will be added.", "你今天的經驗值已達上限。改天再來玩，就會補上。", "你今天的经验值已达上限。改天再来玩，就会补上。"),
  retry: text("Your reward is safe on this device. We will try again soon.", "獎勵已安全保存在這部裝置，我們稍後會再試。", "奖励已安全保存在这台设备，我们稍后会再试。"),
  unsaved: text("Your reward has not been saved yet. Keep this page open and we will try again.", "獎勵還沒有儲存。請不要關閉這個頁面，我們會再試。", "奖励还没有保存。请不要关闭这个页面，我们会再试。"),
  unsavedSignedOut: text("Your reward has not been saved. Please sign in again, then win this round once more.", "獎勵沒有儲存。請再次登入，然後重玩這一關。", "奖励没有保存。请再次登录，然后重玩这一关。"),
  signedOut: text("Your reward is safe on this device. Please reload the page and sign in again.", "獎勵已安全保存在這部裝置。請重新載入頁面並再次登入。", "奖励已安全保存在这台设备。请重新加载页面并再次登录。"),
  /** Chinese needs no space after a full stop. */
  gap: text(" ", "\u200b", "\u200b"),
  aboutFishing: text(
    "Rewards: each of the seven correct nets adds a sea creature to the album and pays 3 to 5 XP and points, once. Misses and replays cost nothing, and speed doesn’t matter.",
    "獎勵：七張正確的網，每張都會為圖鑑加入一種海洋生物，並獲得 3 至 5 經驗值和積分，只計一次。捉錯或重玩都沒有損失，也不用比速度。",
    "奖励：七张正确的网，每张都会为图鉴加入一种海洋生物，并获得 3 至 5 经验值和积分，只计一次。捉错或重玩都没有损失，也不用比速度。"
  ),
  aboutIsland: text(
    "Rewards: each of the seven treasures joins the shelf. Finding them all pays 35 XP and 35 points, once, and earns the Practice Quest Clear badge. Misses and replays cost nothing, and speed doesn’t matter.",
    "獎勵：七個寶藏都會放上寶藏架。全部找到可獲得 35 經驗值和 35 積分（只計一次），以及「練習勇者」徽章。挖錯或重玩都沒有損失，也不用比速度。",
    "奖励：七个宝藏都会放上宝藏架。全部找到可获得 35 经验值和 35 积分（只计一次），以及“练习勇者”徽章。挖错或重玩都没有损失，也不用比速度。"
  )
} as const satisfies Record<string, LocalizedText>;
