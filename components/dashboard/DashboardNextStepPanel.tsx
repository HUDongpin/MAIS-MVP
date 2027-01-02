"use client";

import Link from "next/link";
import { useAdaptiveDecision } from "@/components/dashboard/useAdaptiveDecision";
import { useSettings } from "@/components/providers/AppProviders";
import { localeForLanguage } from "@/lib/i18n";
import { lessonHrefForSlug, lessonHrefForTopicId } from "@/lib/lessonLinks";
import { studentRoadmapPath } from "@/lib/roadmapRoutes";
import type { AdaptiveActionType, AdaptiveConfidence, AdaptiveLearningDecision, LocalizedText } from "@/types";

const adaptiveActionLabels: Record<AdaptiveActionType, LocalizedText> = {
  review: { en: "Review", zh: "複習", zhHans: "复习" },
  repair: { en: "Repair a gap", zh: "修補弱項", zhHans: "修补弱项" },
  practice: { en: "Practice", zh: "練習", zhHans: "练习" },
  lesson: { en: "New lesson", zh: "新課時", zhHans: "新课时" },
  challenge: { en: "Challenge", zh: "挑戰", zhHans: "挑战" }
};

const adaptiveActionReasons: Record<AdaptiveActionType, LocalizedText> = {
  review: {
    en: "This skill is due for spaced review, so a short revisit keeps it secure.",
    zh: "這項技能已到間隔複習時間，短暫重溫可以保持穩固。",
    zhHans: "这项技能已到间隔复习时间，短暂重温可以保持稳固。"
  },
  repair: {
    en: "Recent attempts show a gap here, so this step rebuilds the idea first.",
    zh: "最近的作答顯示這裡有落差，這一步會先重建概念。",
    zhHans: "最近的作答显示这里有落差，这一步会先重建概念。"
  },
  practice: {
    en: "You are close to mastery here, so focused practice locks it in.",
    zh: "你在這裡接近掌握，集中練習可以鞏固成果。",
    zhHans: "你在这里接近掌握，集中练习可以巩固成果。"
  },
  lesson: {
    en: "Your prerequisites are ready, so this new lesson is the next step.",
    zh: "你的先備知識已準備好，這節新課時就是下一步。",
    zhHans: "你的先备知识已准备好，这节新课时就是下一步。"
  },
  challenge: {
    en: "This skill is secure, so a harder challenge extends it.",
    zh: "這項技能已穩固，更高難度的挑戰可以再進一步。",
    zhHans: "这项技能已稳固，更高难度的挑战可以再进一步。"
  }
};

const confidenceLabels: Record<AdaptiveConfidence, LocalizedText> = {
  thin: { en: "A first guess. It gets better as you do more questions.", zh: "這是初步建議，你做的題目越多就越準確。", zhHans: "这是初步建议，你做的题目越多就越准确。" },
  developing: { en: "Based on a few of your answers so far.", zh: "根據你目前的幾次作答。", zhHans: "根据你目前的几次作答。" },
  strong: { en: "Based on plenty of your answers.", zh: "根據你大量的作答。", zhHans: "根据你大量的作答。" }
};

const panelHeadingId = "dashboard-next-step-heading";
const primaryActionClassName = "focus-ring inline-flex items-center justify-center rounded-full bg-slate-950 px-5 py-3 text-sm font-black text-white transition hover:-translate-y-0.5 dark:bg-white dark:text-slate-950";
const secondaryActionClassName = "focus-ring inline-flex items-center justify-center rounded-full border border-cyan-200/80 bg-cyan-50 px-5 py-3 text-sm font-black text-cyan-800 transition hover:-translate-y-0.5 dark:border-cyan-200/25 dark:bg-cyan-300/[0.12] dark:text-cyan-100";

function NextStepEvidence({
  decision,
  language,
  t
}: {
  decision: AdaptiveLearningDecision;
  language: ReturnType<typeof useSettings>["language"];
  t: ReturnType<typeof useSettings>["t"];
}) {
  const state = decision.skillMap.find((summary) => summary.skill.id === decision.skill.id)?.state ?? null;
  const attemptCount = state?.attemptCount ?? 0;
  const mastery = state && attemptCount > 0
    ? `${Math.round(state.pMastery * 100)}%`
    : t({ en: "Not started", zh: "未開始", zhHans: "未开始" });
  const facts = [
    { label: t({ en: "Mastery", zh: "掌握度", zhHans: "掌握度" }), value: mastery },
    { label: t({ en: "Questions tried", zh: "已作答題數", zhHans: "已作答题数" }), value: String(attemptCount) },
    { label: t({ en: "Questions ready", zh: "已準備題目", zhHans: "已准备题目" }), value: String(decision.questions.length) }
  ];

  return (
    <details className="mt-3 max-w-2xl rounded-2xl border border-cyan-200/70 bg-white/70 px-4 py-3 dark:border-cyan-200/20 dark:bg-white/[0.05]">
      <summary className="focus-ring cursor-pointer rounded-lg text-sm font-black text-cyan-800 dark:text-cyan-100">
        {t({ en: "Why this step?", zh: "為甚麼是這一步？", zhHans: "为什么是这一步？" })}
      </summary>
      <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-3">
        {facts.map((fact) => (
          <div key={fact.label}>
            <dt className="text-xs font-bold text-slate-500 dark:text-slate-400">{fact.label}</dt>
            <dd className="mt-1 text-sm font-black text-slate-950 dark:text-white">{fact.value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">{t(confidenceLabels[decision.confidence])}</p>
      <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">
        {decision.engine.mode === "llm-assisted"
          ? t({ en: "AI helped choose this step, and MAIS checked it against your learning record.", zh: "這一步由 AI 協助挑選，並由 MAIS 按你的學習紀錄核對。", zhHans: "这一步由 AI 协助挑选，并由 MAIS 按你的学习记录核对。" })
          : t({ en: "MAIS chose this step from your learning record.", zh: "這一步由 MAIS 按你的學習紀錄挑選。", zhHans: "这一步由 MAIS 按你的学习记录挑选。" })}
      </p>
      {decision.dueReviews.length ? (
        <ul className="mt-3 grid gap-1 text-sm font-bold text-slate-700 dark:text-slate-200">
          {decision.dueReviews.slice(0, 2).map((summary) => (
            <li key={summary.skill.id}>
              {t({ en: "Review", zh: "複習", zhHans: "复习" })}: {t(summary.skill.title)}
              {summary.state.nextReviewAt
                ? ` · ${new Intl.DateTimeFormat(localeForLanguage(language), { month: "short", day: "numeric" }).format(new Date(summary.state.nextReviewAt))}`
                : ""}
            </li>
          ))}
        </ul>
      ) : null}
    </details>
  );
}

export function DashboardNextStepPanel() {
  const { currentUser, language, t, text } = useSettings();
  const { contentUnavailable, decision, isLoading } = useAdaptiveDecision();

  if (!currentUser || currentUser.role !== "student") return null;

  const lessonHref = decision
    ? decision.lesson
      ? lessonHrefForSlug(decision.lesson.slug)
      : lessonHrefForTopicId(decision.topic.id)
    : "";
  const dueReviewCount = decision?.dueReviews.length ?? 0;

  return (
    <section className="glass-panel mt-6 p-5 sm:p-6" aria-labelledby={panelHeadingId}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-black uppercase tracking-[0.2em] text-cyan-600 dark:text-cyan-300">
            {t({ en: "Made for you", zh: "為你而設", zhHans: "为你而设" })}
          </p>
          <h2 id={panelHeadingId} className="mt-2 text-2xl font-black text-slate-950 dark:text-white">
            {t({ en: "Recommended next step", zh: "建議下一步", zhHans: "建议下一步" })}
          </h2>
        </div>
        <Link href={studentRoadmapPath} className={secondaryActionClassName}>
          {t({ en: "Open learning roadmap", zh: "開啟學習路線圖", zhHans: "打开学习路线图" })}
        </Link>
      </div>

      {isLoading ? (
        <p className="mt-5 rounded-3xl border border-slate-200/70 bg-white/70 px-5 py-4 text-sm font-bold text-slate-600 dark:border-white/10 dark:bg-white/[0.055] dark:text-slate-300">
          {t({ en: "Reading your recent work to pick the next step.", zh: "正在讀取你的近期作答以挑選下一步。", zhHans: "正在读取你的近期作答以挑选下一步。" })}
        </p>
      ) : contentUnavailable ? (
        <p className="mt-5 rounded-3xl border border-amber-300/55 bg-amber-400/10 px-5 py-4 text-sm font-bold text-amber-800 dark:text-amber-100">
          {text(contentUnavailable)}
        </p>
      ) : decision ? (
        <div className="mt-5 grid gap-4 rounded-3xl border border-cyan-200/70 bg-cyan-50/60 p-5 dark:border-cyan-200/20 dark:bg-cyan-300/[0.08] lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-cyan-200/80 bg-white/85 px-3 py-1 text-xs font-black uppercase tracking-[0.12em] text-cyan-800 dark:border-cyan-200/30 dark:bg-white/10 dark:text-cyan-100">
                {t(adaptiveActionLabels[decision.action])}
              </span>
              <span className="text-xs font-black text-slate-600 dark:text-slate-300">{text(decision.topic.title)}</span>
            </div>
            <p className="mt-3 break-words text-xl font-black text-slate-950 [overflow-wrap:anywhere] dark:text-white">
              {text(decision.skill.title)}
            </p>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300">
              {decision.engine.mode === "llm-assisted" && decision.explanation ? text(decision.explanation) : t(adaptiveActionReasons[decision.action])}
            </p>
            <NextStepEvidence decision={decision} language={language} t={t} />
            {dueReviewCount ? (
              <p className="mt-3 text-xs font-black uppercase tracking-[0.12em] text-cyan-700 dark:text-cyan-200">
                {t({
                  en: `${dueReviewCount} skill${dueReviewCount === 1 ? "" : "s"} ready for review`,
                  zh: `${dueReviewCount} 項技能可以複習`,
                  zhHans: `${dueReviewCount} 项技能可以复习`
                })}
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2 lg:justify-end">
            <Link href={lessonHref} className={primaryActionClassName}>
              {t({ en: "Start this step", zh: "開始這一步", zhHans: "开始这一步" })}
            </Link>
            <Link href="/practice" data-tour="student-practice" className={secondaryActionClassName}>
              {t({ en: "Practice instead", zh: "改為練習", zhHans: "改为练习" })}
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-5 grid gap-3 rounded-3xl border border-dashed border-cyan-300/70 bg-cyan-50/60 px-5 py-6 dark:border-cyan-200/25 dark:bg-cyan-300/[0.08]">
          <p className="text-base font-black text-slate-950 dark:text-white">
            {t({ en: "No recommendation yet", zh: "暫時未有建議", zhHans: "暂时未有建议" })}
          </p>
          <p className="max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300">
            {t({
              en: "Finish a lesson or a few practice questions and your personalized next step appears here.",
              zh: "完成一節課時或幾道練習題後，這裡就會顯示你的個人化下一步。",
              zhHans: "完成一节课时或几道练习题后，这里就会显示你的个性化下一步。"
            })}
          </p>
          <div className="flex flex-wrap gap-2">
            <Link href="/practice" data-tour="student-practice" className={primaryActionClassName}>
              {t({ en: "Open practice", zh: "開啟練習場", zhHans: "打开练习场" })}
            </Link>
            <Link href={studentRoadmapPath} className={secondaryActionClassName}>
              {t({ en: "See learning roadmap", zh: "查看學習路線圖", zhHans: "查看学习路线图" })}
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
