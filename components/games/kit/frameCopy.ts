import type { LocalizedText } from "@/types";
import { text } from "./text";

export const frameCopy = {
  rounds: text("Rounds", "關卡", "关卡"),
  round: text("Round {n}", "第 {n} 關", "第 {n} 关"),
  finished: text("finished", "已完成", "已完成"),
  wayMissing: text("way not found yet", "還沒找到的方法", "还没找到的方法"),
  nextRound: text("Next round", "下一關", "下一关"),
  seeAll: text("See what you did", "看看你的成果", "看看你的成果"),
  playAgain: text("Play again", "再玩一次", "再玩一次"),
  /** Chinese needs no space after a full stop. */
  sentenceGap: text(" ", "\u200b", "\u200b"),
  music: text("Music", "音樂", "音乐"),
  sounds: text("Sounds", "音效", "音效"),
  on: text("on", "開", "开"),
  off: text("off", "關", "关"),
  saved: text("Progress saved on this device", "進度已儲存在這部裝置", "进度已保存在这台设备"),
  saveFailed: text("This device can’t save your progress, but you can still play.", "這部裝置無法儲存進度，但你仍可以玩。", "这台设备无法保存进度，但你仍可以玩。"),
  grownUps: text("For grown-ups", "給家長和老師", "给家长和老师"),
  recentMoves: text("Recent moves", "最近的嘗試", "最近的尝试"),
  noMoves: text("Nothing tried yet.", "還沒有嘗試。", "还没有尝试。"),
  worked: text("it worked", "成功", "成功"),
  missed: text("not yet", "還未成功", "还未成功")
} as const satisfies Record<string, LocalizedText>;
