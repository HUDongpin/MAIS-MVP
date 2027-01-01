"use client";

import { AdaptiveKnowledgeGalaxy } from "@/components/dashboard/AdaptiveKnowledgeGalaxy";
import { useAdaptiveDecision } from "@/components/dashboard/useAdaptiveDecision";
import { useSettings } from "@/components/providers/AppProviders";

/** The signed-in student's skills as a star map. Learner state stays student-only. */
export function RoadmapKnowledgeGalaxy() {
  const { currentUser, t } = useSettings();
  const { contentUnavailable, decision, hasError, isLoading } = useAdaptiveDecision();

  if (currentUser?.role !== "student") return null;

  return (
    <div id="knowledge-galaxy" data-tour="student-galaxy" className="mt-10 scroll-mt-24">
      <AdaptiveKnowledgeGalaxy
        contentUnavailable={contentUnavailable}
        decision={decision}
        isLoading={isLoading}
        loadError={hasError ? t({ en: "Could not load your star map. Please try again later.", zh: "暫時無法載入你的星圖，請稍後再試。", zhHans: "暂时无法加载你的星图，请稍后再试。" }) : ""}
      />
    </div>
  );
}
