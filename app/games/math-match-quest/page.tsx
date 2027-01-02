import { GamePracticeBackLink } from "@/components/gamification/GamePracticeBackLink";
import { MathMatchQuestGame } from "@/components/games/MathMatchQuestGame";

export const metadata = {
  title: "Math Match Quest | MAIS Practice Game",
  description: "Link touching tiles that make the target by adding or multiplying."
};

export default function MathMatchQuestPage() {
  return (
    <div className="page-container min-h-dvh py-4 sm:py-12">
      <div className="mb-4"><GamePracticeBackLink /></div>
      <MathMatchQuestGame />
    </div>
  );
}
