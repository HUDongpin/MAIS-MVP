"use client";

import { useEffect, useState } from "react";
import { useSettings } from "@/components/providers/AppProviders";
import type { AdaptiveLearningDecision, LocalizedText } from "@/types";

function readDecision(value: unknown) {
  const response = value as { decision?: unknown } | null;
  const decision = response?.decision as Partial<AdaptiveLearningDecision> | undefined;
  if (
    typeof decision?.action !== "string" ||
    typeof decision.skill?.id !== "string" ||
    typeof decision.topic?.id !== "string" ||
    typeof decision.engine?.llmStatus !== "string" ||
    !Array.isArray(decision.skillMap) ||
    !Array.isArray(decision.questions) ||
    !Array.isArray(decision.dueReviews)
  ) {
    return null;
  }

  return decision as AdaptiveLearningDecision;
}

function isLocalizedText(value: unknown): value is LocalizedText {
  const record = value as Partial<LocalizedText> | null;
  return typeof record?.en === "string" && typeof record.zh === "string";
}

function readContentUnavailable(value: unknown) {
  const response = value as { reason?: unknown; contentUnavailable?: unknown } | null;
  if (response?.reason !== "content-unavailable" || !isLocalizedText(response.contentUnavailable)) return null;
  return response.contentUnavailable;
}

/**
 * The signed-in student's recommended next step for the selected grade. Shows the
 * rule-based answer at once, then swaps in the AI-reviewed one when it is pending.
 */
export function useAdaptiveDecision() {
  const { currentUser, selectedGrade, settingsReady } = useSettings();
  const [decision, setDecision] = useState<AdaptiveLearningDecision | null>(null);
  const [contentUnavailable, setContentUnavailable] = useState<LocalizedText | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const isStudent = currentUser?.role === "student";
  const currentUserRequestKey = currentUser
    ? `${currentUser.id}:${currentUser.role}:${currentUser.curriculumTrack}:${currentUser.curriculumProfile.region}:${currentUser.curriculumProfile.publisher ?? ""}`
    : "";

  useEffect(() => {
    if (!settingsReady) return;

    const controller = new AbortController();

    async function refreshPendingDecision() {
      const response = await fetch("/api/adaptive-learning/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ grade: selectedGrade }),
        signal: controller.signal
      });
      const payload = await response.json().catch(() => null) as unknown;
      if (controller.signal.aborted) return;
      const unavailable = readContentUnavailable(payload);
      if (unavailable) {
        setDecision(null);
        setContentUnavailable(unavailable);
        return;
      }
      const refreshed = response.ok ? readDecision(payload) : null;
      if (refreshed) setDecision(refreshed);
    }

    async function loadDecision() {
      setDecision(null);
      setContentUnavailable(null);
      setHasError(false);
      if (!isStudent) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);

      try {
        const response = await fetch(`/api/adaptive-learning/next?grade=${selectedGrade}`, {
          cache: "no-store",
          signal: controller.signal
        });
        const payload = await response.json().catch(() => null) as unknown;
        if (controller.signal.aborted) return;
        const unavailable = readContentUnavailable(payload);
        const nextDecision = unavailable ? null : readDecision(payload);
        setContentUnavailable(unavailable);
        setDecision(nextDecision);
        setHasError(!response.ok && !unavailable);
        if (nextDecision?.engine.llmStatus === "pending") void refreshPendingDecision().catch(() => undefined);
      } catch {
        if (!controller.signal.aborted) setHasError(true);
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    void loadDecision();

    return () => controller.abort();
  }, [currentUserRequestKey, isStudent, selectedGrade, settingsReady]);

  return { contentUnavailable, decision, hasError, isLoading };
}
