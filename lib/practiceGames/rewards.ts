// What a correct move earns, shared by the games and the server. The server works
// out every reward from the move itself, and pays for each find only once.
import { adventureIslandFinds, islandOutcome, islandRounds, islandWay, isIslandSpot } from "./adventureIsland";
import { fishingOutcome, fishingRounds, fishingWay, isFishingNet } from "./fishingMaster";
import { rarityBonusForSpecies } from "@/lib/practiceGameJuice";

export const rewardGames = ["fishing-master", "adventure-island"] as const;
export type RewardGame = (typeof rewardGames)[number];
export type RewardMove = { round: number; move: unknown };

export type RewardAward = {
  /** The creature or treasure. */
  find: string;
  /** First time in this child's collection. */
  isNew: boolean;
  xp: number;
  rewardPoints: number;
  badge: boolean;
  /** Today's limit was reached. Nothing is lost: send the move again another day. */
  waiting: boolean;
};
export type RewardResult = { collection: string[]; awards: RewardAward[] };

export const rewardMaxMoves = 20;
export const fishingPointsPerNet = 3;
/** Each correct net brings its own creature. Round 2 has two nets, so there are seven. */
export const fishingCreatures = ["smallFish", "blueFish", "octopus", "lobster", "stingray", "shark", "goldFish"] as const;
export const islandTreasures: readonly string[] = adventureIslandFinds;

export const fishingPoints = (creature: string) => fishingPointsPerNet + rarityBonusForSpecies(creature);

/** The creature or treasure that a move wins, or null if the move does not win one. */
export function findForMove(game: RewardGame, { round, move }: RewardMove): string | null {
  if (!Number.isInteger(round) || round < 0) return null;
  if (game === "fishing-master") {
    const definition = fishingRounds[round];
    if (!definition || !isFishingNet(move) || (definition.rows && move.rows !== definition.rows)) return null;
    if (fishingOutcome(round, move) !== "hit") return null;
    if (round === 1) return fishingWay(move) === "3x6" ? "octopus" : "blueFish";
    return round === 0 ? "smallFish" : fishingCreatures[round + 1];
  }
  return islandRounds[round] && isIslandSpot(move) && islandOutcome(round, move) === "hit" ? islandWay(move) : null;
}

export const rewardCollection = (game: RewardGame): readonly string[] =>
  game === "fishing-master" ? fishingCreatures : islandTreasures;

export const isRewardGame = (value: unknown): value is RewardGame => rewardGames.includes(value as RewardGame);
