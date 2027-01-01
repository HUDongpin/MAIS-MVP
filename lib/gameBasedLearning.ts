export const studentPracticeGamesPath = "/student/practice/games" as const;
/** Games that are not linked from the Practice page yet. */
export const draftGamesPath = "/games" as const;
export const practiceAdventureRoundStorageKey = "hk-math-practice-adventure-round" as const;
export const completedPracticeRoundStoragePrefix = "hk-math-practice-completed-round" as const;

export function completedPracticeRoundStorageKey(userId: string | null | undefined) {
  return `${completedPracticeRoundStoragePrefix}:${userId ?? "guest"}`;
}

export const studentPracticeGameSlugs = {
  adventureIsland: "adventure-island",
  fishingMaster: "fishing-master",
  dolphinLeap: "dolphin-leap"
} as const;

export type StudentPracticeGameSlug = typeof studentPracticeGameSlugs[keyof typeof studentPracticeGameSlugs];

export const studentPracticeGameHrefs = {
  adventureIsland: `${studentPracticeGamesPath}/${studentPracticeGameSlugs.adventureIsland}`,
  fishingMaster: `${studentPracticeGamesPath}/${studentPracticeGameSlugs.fishingMaster}`,
  dolphinLeap: `${studentPracticeGamesPath}/${studentPracticeGameSlugs.dolphinLeap}`
} as const;

const studentPracticeGameSlugSet = new Set<string>(Object.values(studentPracticeGameSlugs));

export function isStudentPracticeGameSlug(value: string): value is StudentPracticeGameSlug {
  return studentPracticeGameSlugSet.has(value);
}

export function isImmersiveStudentPracticeGamePath(pathname: string) {
  return (
    pathname.startsWith(`${draftGamesPath}/`) ||
    pathname === studentPracticeGamesPath ||
    pathname.startsWith(`${studentPracticeGamesPath}/`)
  );
}
