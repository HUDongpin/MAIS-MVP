import { GamePracticeBackLink } from "@/components/gamification/GamePracticeBackLink";
import { MathVirusBlasterGame } from "@/components/games/MathVirusBlasterGame";

export const metadata = {
  title: "Virus Blaster | MAIS Practice Game",
  description: "Undo how a virus grew, one step at a time."
};

export default function MathMasterBlasterPage() {
  return (
    <div className="page-container min-h-dvh py-4 sm:py-12">
      <div className="mb-4"><GamePracticeBackLink /></div>
      <MathVirusBlasterGame />
    </div>
  );
}
