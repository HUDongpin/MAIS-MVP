export const studentPracticeGamesPath = "/student/practice/games" as const;
/** Three practice games keep the address they had as drafts. */
export const standaloneGamesPath = "/games" as const;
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

/** Every game on the Practice page. */
export const practiceGameHrefs = {
  ...studentPracticeGameHrefs,
  mathMatchQuest: `${standaloneGamesPath}/math-match-quest`,
  virusBlaster: `${standaloneGamesPath}/math-virus-blaster`,
  mightyTankBattle: `${standaloneGamesPath}/mighty-tank-battle`
} as const;

const studentPracticeGameSlugSet = new Set<string>(Object.values(studentPracticeGameSlugs));

export function isStudentPracticeGameSlug(value: string): value is StudentPracticeGameSlug {
  return studentPracticeGameSlugSet.has(value);
}

export function isImmersiveStudentPracticeGamePath(pathname: string) {
  return (
    pathname.startsWith(`${standaloneGamesPath}/`) ||
    pathname === studentPracticeGamesPath ||
    pathname.startsWith(`${studentPracticeGamesPath}/`)
  );
}
