import { GamePracticeBackLink } from "@/components/gamification/GamePracticeBackLink";
import { MightyTankBattleGame } from "@/components/games/MightyTankBattleGame";

export const metadata = {
  title: "Mighty Tank Battle | MAIS Practice Game",
  description: "Turn a paint tank through the right angle."
};

export default function MightyTankBattlePage() {
  return (
    <div className="page-container min-h-dvh py-4 sm:py-12">
      <div className="mb-4"><GamePracticeBackLink /></div>
      <MightyTankBattleGame />
    </div>
  );
}
