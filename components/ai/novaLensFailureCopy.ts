// What a student sees when a Nova Lens run does not return a reply.
export function novaLensFailureCopy(status?: number, retryAfter?: string | null) {
  if (status === 429) {
    const seconds = Number(retryAfter);
    const minutes = Number.isFinite(seconds) ? Math.max(1, Math.ceil(seconds / 60)) : 1;
    return {
      en: `You have asked AI Tutor a lot of questions in a short time. Please try again in about ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`,
      zh: `你在短時間內向 AI Tutor 問了很多問題。請大約 ${minutes} 分鐘後再試。`,
      zhHans: `你在短时间内向 AI Tutor 问了很多问题。请大约 ${minutes} 分钟后再试。`
    };
  }
  if (status === 503) {
    return {
      en: "AI Tutor is not available right now. Please try again in a moment.",
      zh: "AI Tutor 暫時無法使用，請稍後再試。",
      zhHans: "AI Tutor 暂时无法使用，请稍后再试。"
    };
  }
  return {
    en: "AI Tutor could not complete this agent run. Please try again with a shorter math excerpt.",
    zh: "AI Tutor 暫時未能完成這次 agent run。請改選較短的數學文字再試。",
    zhHans: "AI Tutor 暂时未能完成这次 agent run。请改选较短的数学文字再试。"
  };
}
