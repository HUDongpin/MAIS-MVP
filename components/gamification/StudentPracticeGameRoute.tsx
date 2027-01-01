"use client";

import dynamic from "next/dynamic";
import { DolphinLeapGame } from "@/components/games/DolphinLeapGame";
import { GamePracticeBackLink } from "@/components/gamification/GamePracticeBackLink";
import type { StudentPracticeGameSlug } from "@/lib/gameBasedLearning";

const games = {
  "dolphin-leap": DolphinLeapGame,
  "fishing-master": dynamic(() => import("@/components/games/FishingMasterGame").then((module) => module.FishingMasterGame)),
  "adventure-island": dynamic(() => import("@/components/games/AdventureIslandGame").then((module) => module.AdventureIslandGame))
} satisfies Record<StudentPracticeGameSlug, React.ComponentType>;

export function StudentPracticeGameRoute({ gameSlug }: { gameSlug: StudentPracticeGameSlug }) {
  const Game = games[gameSlug];
  return (
    <div className="page-container min-h-dvh py-4 sm:py-12">
      <div className="mb-4 flex items-center justify-between">
        <GamePracticeBackLink />
      </div>
      <Game />
    </div>
  );
}
