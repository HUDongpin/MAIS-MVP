import type { LearningAnalyticsEventSource, LearningAnalyticsEventType, LocalizedText } from "@/types";

/** Names a learner would recognize for where a recorded activity happened. */
export const learningActivitySourceLabels: Record<LearningAnalyticsEventSource, LocalizedText> = {
  "adaptive-learning": { en: "Learning Roadmap", zh: "學習路線圖", zhHans: "学习路线图" },
  dashboard: { en: "Dashboard", zh: "儀表板", zhHans: "仪表盘" },
  practice: { en: "Practice Arena", zh: "練習場", zhHans: "练习场" },
  progress: { en: "Progress", zh: "學習進度", zhHans: "学习进度" },
  lesson: { en: "Lesson", zh: "課時", zhHans: "课时" },
  "ai-tutor": { en: "Nova Tutor", zh: "Nova 導師", zhHans: "Nova 导师" },
  "mistake-book": { en: "Mistake Book", zh: "錯題簿", zhHans: "错题簿" },
  "visualization-lab": { en: "Visualization Lab", zh: "可視化實驗室", zhHans: "可视化实验室" },
  "function-graph": { en: "Function graph", zh: "函數圖像", zhHans: "函数图象" },
  "function-model": { en: "Function model", zh: "函數模型", zhHans: "函数模型" },
  geometry: { en: "Geometry", zh: "幾何", zhHans: "几何" },
  probability: { en: "Probability", zh: "概率", zhHans: "概率" },
  "coordinate-plane": { en: "Coordinate plane", zh: "坐標平面", zhHans: "坐标平面" },
  "trig-wave": { en: "Trigonometric waves", zh: "三角函數波形", zhHans: "三角函数波形" },
  "calculus-stats": { en: "Calculus and statistics", zh: "微積分與統計", zhHans: "微积分与统计" },
  "learning-path": { en: "Learning Roadmap", zh: "學習路線圖", zhHans: "学习路线图" },
  navigation: { en: "MAIS", zh: "MAIS", zhHans: "MAIS" }
};

/** What the learner did, in plain words. */
export const learningActivityTypeLabels: Record<LearningAnalyticsEventType, LocalizedText> = {
  "mouse-click": { en: "Worked on the page", zh: "在頁面上操作", zhHans: "在页面上操作" },
  keyboard: { en: "Typed an answer", zh: "輸入答案", zhHans: "输入答案" },
  "answer-correct": { en: "Answered correctly", zh: "答對題目", zhHans: "答对题目" },
  "answer-wrong": { en: "Answer needs another look", zh: "答案需要再看一看", zhHans: "答案需要再看一看" },
  "hint-request": { en: "Asked for a hint", zh: "查看提示", zhHans: "查看提示" },
  "visualization-slider": { en: "Moved a slider", zh: "拖動滑桿", zhHans: "拖动滑块" },
  "visualization-drag": { en: "Moved part of a model", zh: "拖動模型", zhHans: "拖动模型" },
  "visualization-probe": { en: "Explored a model", zh: "探索模型", zhHans: "探索模型" },
  "visualization-simulate": { en: "Ran a simulation", zh: "執行模擬", zhHans: "运行模拟" },
  "visualization-reset": { en: "Reset a model", zh: "重設模型", zhHans: "重置模型" },
  "visualization-complete": { en: "Finished an exploration", zh: "完成探索", zhHans: "完成探索" },
  "page-view": { en: "Opened the page", zh: "開啟頁面", zhHans: "打开页面" },
  "mistake-review": { en: "Reviewed a mistake", zh: "重溫錯題", zhHans: "重温错题" }
};
