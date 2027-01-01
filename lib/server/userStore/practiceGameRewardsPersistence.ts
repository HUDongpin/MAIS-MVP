import { randomUUID } from "node:crypto";
import { evaluateAntiAbuseEvent, gamificationRewardForSource } from "@/lib/gamification";
import {
  findForMove, fishingPoints, rewardCollection,
  type RewardAward, type RewardGame, type RewardMove, type RewardResult
} from "@/lib/practiceGames/rewards";
import { recordAdventureRelicInPersistence, recordFishingDexCatchesInPersistence } from "./gamificationCollectionsPersistence";
import { createGamificationRecordId, gamificationEventsForStudent, recordGamificationEventOnce } from "./gamificationEventPersistence";
import type { GamificationGamePersistenceDatabase } from "./gamificationGamePersistence";
import type { LocalizedText } from "@/types";

// Treasures share the relic shelf with relics from the earlier Adventure Island,
// which are filed by topic. This prefix keeps the two apart.
const treasurePrefix = "adventure-map:";

const labels: Record<RewardGame, LocalizedText> = {
  "fishing-master": { en: "Fishing Master", zh: "捕魚達人" },
  "adventure-island": { en: "Adventure Island", zh: "探險島" }
};

export function practiceGameCollection(database: GamificationGamePersistenceDatabase, studentId: string, game: RewardGame): string[] {
  const owned = new Set(game === "fishing-master"
    ? (database.fishing_dex ?? []).filter((row) => row.student_id === studentId).map((row) => row.species)
    : (database.adventure_relics ?? []).filter((row) => row.student_id === studentId).map((row) => row.topic_id.replace(treasurePrefix, "")));
  return rewardCollection(game).filter((find) => owned.has(find));
}

/** Pays in full or not at all, so the daily limit can only delay a reward, never shrink it. */
function pay(
  database: GamificationGamePersistenceDatabase,
  { studentId, game, key, points, note }: { studentId: string; game: RewardGame; key: string; points: number; note: string },
  createId: () => string,
  createdAt: string
) {
  const source = game === "fishing-master" ? "fishing-game-complete" : "adventure-island-complete";
  const sourceKey = `${source}:${studentId}:${key}`;
  const reward = gamificationRewardForSource(source, points);
  const { status } = evaluateAntiAbuseEvent({
    source,
    sourceKey,
    requestedXp: reward.xp,
    requestedRewardPoints: reward.rewardPoints,
    existingEvents: gamificationEventsForStudent(database, studentId),
    now: createdAt
  });
  if (status !== "awarded") return { xp: 0, rewardPoints: 0, waiting: status === "capped" };

  const label = labels[game];
  recordGamificationEventOnce(database, createId, { studentId, source, sourceKey, label, rewardPoints: points, createdAt });
  database.reward_point_ledger ??= [];
  database.reward_point_ledger.unshift({
    id: createGamificationRecordId("reward-ledger", createId),
    student_id: studentId,
    amount: reward.rewardPoints,
    reason: source,
    label_en: label.en,
    label_zh: label.zh,
    note,
    source_key: sourceKey,
    created_at: createdAt
  });
  return { xp: reward.xp, rewardPoints: reward.rewardPoints, waiting: false };
}

export function recordPracticeGameMoves(
  database: GamificationGamePersistenceDatabase,
  { studentId, game, moves }: { studentId: string; game: RewardGame; moves: readonly RewardMove[] },
  { createId = randomUUID, now = new Date() }: { createId?: () => string; now?: Date } = {}
): RewardResult {
  const createdAt = now.toISOString();
  const awards: RewardAward[] = [];
  const finds = new Set(moves.map((move) => findForMove(game, move)).filter((find): find is string => find !== null));

  for (const find of finds) {
    const isNew = !practiceGameCollection(database, studentId, game).includes(find);
    if (game === "fishing-master") {
      if (isNew) recordFishingDexCatchesInPersistence(database, { studentId, species: [find] }, { createId, now: createdAt });
      awards.push({
        find, isNew, badge: false,
        ...pay(database, { studentId, game, key: `net:${find}`, points: fishingPoints(find), note: `Built the net that catches: ${find}.` }, createId, createdAt)
      });
      continue;
    }
    if (isNew) recordAdventureRelicInPersistence(database, { studentId, topicId: treasurePrefix + find, stars: 1 }, { createId, now: createdAt });
    const complete = practiceGameCollection(database, studentId, game).length === rewardCollection(game).length;
    const hadBadge = (database.gamification_events ?? []).some((event) =>
      event.student_id === studentId && event.source === "adventure-island-complete" && event.status === "awarded");
    const paid = complete
      ? pay(database, { studentId, game, key: "map:all-treasures", points: gamificationRewardForSource("adventure-island-complete").rewardPoints, note: "Found every treasure on the map." }, createId, createdAt)
      : { xp: 0, rewardPoints: 0, waiting: false };
    awards.push({ find, isNew, badge: paid.xp > 0 && !hadBadge, ...paid });
  }
  return { collection: practiceGameCollection(database, studentId, game), awards };
}

export function createPracticeGameRewardsStore({ now = () => new Date(), readDatabase, mutateDatabase }: {
  now?: () => Date;
  readDatabase: () => Promise<GamificationGamePersistenceDatabase>;
  mutateDatabase: <T>(mutator: (database: GamificationGamePersistenceDatabase) => T | Promise<T>) => Promise<T>;
}) {
  const isStudent = (database: GamificationGamePersistenceDatabase, studentId: string) =>
    database.users.some((user) => user.id === studentId && user.role === "student");

  return {
    async getPracticeGameCollection(studentId: string, game: RewardGame): Promise<RewardResult | null> {
      const database = await readDatabase();
      return isStudent(database, studentId) ? { collection: practiceGameCollection(database, studentId, game), awards: [] } : null;
    },
    async claimPracticeGameRewards(studentId: string, game: RewardGame, moves: readonly RewardMove[]): Promise<RewardResult | null> {
      return mutateDatabase((database) => isStudent(database, studentId)
        ? recordPracticeGameMoves(database, { studentId, game, moves }, { now: now() })
        : null);
    }
  };
}
