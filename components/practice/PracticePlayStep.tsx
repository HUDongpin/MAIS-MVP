"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import { useSettings } from "@/components/providers/AppProviders";
import { getKidPlayLab } from "@/data/kidPlayLabs";
import type { LocalizedText } from "@/types";

const KidPlayLab = dynamic(
  () => import("@/components/visualizations/kidplay/KidPlayLab").then((module) => module.KidPlayLab),
  { loading: () => <div aria-hidden="true" className="min-h-[660px] animate-pulse rounded-[2rem] bg-sky-100" />, ssr: false }
);

const copy = {
  playFirst: { en: "Play first", zh: "先玩遊戲", zhHans: "先玩游戏" },
  justQuestions: { en: "Just the questions", zh: "直接做題目", zhHans: "直接做题目" },
  nowQuestions: { en: "Now 5 questions", zh: "現在做 5 題", zhHans: "现在做 5 题" },
  backToGames: { en: "Back to the games", zh: "回到遊戲", zhHans: "回到游戏" }
} satisfies Record<string, LocalizedText>;

type PracticePlayStepProps = {
  topicId: string;
  /** Returning from the questions moves focus here; the first visit leaves it alone. */
  takeFocus: boolean;
  onPlayStarted: () => void;
  onQuestions: () => void;
};

/**
 * The first step of a California K–3 round: the topic's games, hands-on ones
 * first. Nothing here is scored or locked, and the questions are one tap away.
 */
export function PracticePlayStep({ topicId, takeFocus, onPlayStarted, onQuestions }: PracticePlayStepProps) {
  const { t, text } = useSettings();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const lab = getKidPlayLab(topicId);

  useEffect(() => {
    if (!takeFocus) return;
    titleRef.current?.focus({ preventScroll: true });
    titleRef.current?.scrollIntoView({ block: "center" });
    // Only on arrival: a later change must not pull a child out of a game.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!lab) return null;

  return (
    <section
      data-practice-play-step={topicId}
      aria-labelledby="practice-play-title"
      className="mt-2 rounded-[28px] border border-white/80 bg-white/95 p-2.5 shadow-[0_22px_46px_rgba(15,23,42,0.12)] sm:p-5"
    >
      <div data-tour="student-practice-play" className="mx-auto mb-4 flex max-w-5xl flex-wrap items-center justify-between gap-3 px-1.5 pt-1.5">
        <div className="min-w-0">
          <p className="text-sm font-black text-blue-700">{t(copy.playFirst)}</p>
          <h2 id="practice-play-title" ref={titleRef} tabIndex={-1} className="scroll-mt-28 text-2xl font-black leading-tight text-blue-950 focus:outline-none sm:text-3xl">
            {text(lab.title)}
          </h2>
          <p className="mt-1 text-base font-semibold text-slate-600">{text(lab.blurb)}</p>
        </div>
        <button
          type="button"
          onClick={onQuestions}
          data-practice-just-questions
          className="focus-ring min-h-12 rounded-full border border-blue-200 bg-white px-5 py-2 text-base font-black text-blue-700 shadow-sm transition hover:-translate-y-0.5"
        >
          {t(copy.justQuestions)}
        </button>
      </div>
      <div className="mx-auto max-w-5xl" onPointerDownCapture={onPlayStarted} onKeyDownCapture={onPlayStarted}>
        <KidPlayLab topicId={topicId} handsOnFirst analyticsSource="practice" finish={{ label: copy.nowQuestions, onSelect: onQuestions }} />
      </div>
    </section>
  );
}

export function BackToGamesButton({ onClick }: { onClick: () => void }) {
  const { t } = useSettings();
  return (
    <button
      type="button"
      onClick={onClick}
      data-practice-back-to-games
      className="focus-ring mt-2 min-h-12 rounded-full bg-white px-5 py-2 text-base font-black text-blue-700 shadow-sm transition hover:-translate-y-0.5"
    >
      <span aria-hidden="true">◀ </span>{t(copy.backToGames)}
    </button>
  );
}
