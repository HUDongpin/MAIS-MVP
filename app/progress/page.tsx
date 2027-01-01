"use client";

import { useEffect, useState } from "react";
import { ProgressCard } from "@/components/cards/ProgressCard";
import { DashboardProgressDetails } from "@/components/dashboard/DashboardProgressDetails";
import { LearningAnalyticsReport } from "@/components/dashboard/LearningAnalyticsReport";
import { dictionary, useSettings } from "@/components/providers/AppProviders";
import { SectionHeader } from "@/components/ui/SectionHeader";
import type { ProgressData } from "@/types";

type ProgressResponse = {
  progress?: ProgressData;
};

export default function ProgressPage() {
  const { selectedGrade, t, text } = useSettings();
  const [progress, setProgress] = useState<ProgressData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const progressMetrics = progress?.progressMetrics ?? [];
  const copy = {
    eyebrow: { en: "Live analytics", zh: "即時學習分析" },
    unavailable: { en: "Progress data is unavailable right now.", zh: "暫時無法載入學習進度。" }
  };

  useEffect(() => {
    let cancelled = false;

    async function loadProgress() {
      setIsLoading(true);
      setHasError(false);

      try {
        const response = await fetch(`/api/progress?grade=${selectedGrade}&window=7d`, { cache: "no-store" });
        if (!response.ok) throw new Error("Could not load progress data.");
        const body = (await response.json()) as ProgressResponse;
        if (!cancelled) setProgress(body.progress ?? null);
      } catch {
        if (!cancelled) setHasError(true);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void loadProgress();

    return () => {
      cancelled = true;
    };
  }, [selectedGrade]);

  return (
    <div className="page-container py-10 sm:py-12">
      <SectionHeader title={t(dictionary.pages.progressTitle)} description={t(dictionary.pages.progressDesc)} eyebrow={t(copy.eyebrow)} />

      {hasError ? (
        <div className="mt-6 rounded-2xl border border-amber-300/60 bg-amber-400/10 px-4 py-3 text-sm font-semibold text-amber-700 dark:text-amber-100">
          {t(copy.unavailable)}
        </div>
      ) : null}
      {progress?.contentUnavailable ? (
        <div className="mt-6 rounded-2xl border border-amber-300/60 bg-amber-400/10 px-4 py-3 text-sm font-semibold text-amber-700 dark:text-amber-100">
          {t(progress.contentUnavailable)}
        </div>
      ) : null}

      <section className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {progressMetrics.length
          ? progressMetrics.map((metric, index) => <ProgressCard key={text(metric.label)} metric={metric} index={index} />)
          : Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="glass-panel min-h-40 animate-pulse p-5">
                <div className="h-4 w-32 rounded-full bg-slate-200 dark:bg-white/10" />
                <div className="mt-5 h-10 w-20 rounded-full bg-slate-200 dark:bg-white/10" />
                <div className="mt-4 h-3 w-full rounded-full bg-slate-200 dark:bg-white/10" />
              </div>
            ))}
      </section>

      <DashboardProgressDetails isLoading={isLoading} progress={progress} />
      <LearningAnalyticsReport focusTopic={progress?.weakTopics[0]} />
    </div>
  );
}
