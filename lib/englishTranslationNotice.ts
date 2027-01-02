/**
 * Shown to English readers in front of question-bank text that has no real translation yet, so the
 * Chinese original is presented honestly instead of as a word-for-word gloss.
 */
export const englishTranslationPendingNotice = {
  prompt: "English translation not available yet. Original question in Chinese: ",
  explanation: "English translation not available yet. Original explanation in Chinese: "
} as const;

export function isAwaitingEnglishTranslation(text: string) {
  return text.startsWith(englishTranslationPendingNotice.prompt)
    || text.startsWith(englishTranslationPendingNotice.explanation);
}
