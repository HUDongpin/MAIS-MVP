import { NextResponse } from "next/server";
import { findForMove, isRewardGame, rewardMaxMoves, type RewardMove } from "@/lib/practiceGames/rewards";
import { expectedUserConstraintsFromRequest, guardExpectedAuthenticatedUser, requireAuthenticatedUser } from "@/lib/server/auth";
import { claimStudentPracticeGameRewards, getStudentPracticeGameCollection } from "@/lib/server/userStore";

export const runtime = "nodejs";

// Like Dolphin Leap, the page names the child it is playing for, so a tab left
// open by one child can never collect rewards for another.
async function authorizeStudent(request: Request) {
  const authenticated = await requireAuthenticatedUser(request);
  if (!authenticated) return { denied: NextResponse.json({ error: "Not authenticated." }, { status: 401 }) };
  const conflict = guardExpectedAuthenticatedUser(authenticated, expectedUserConstraintsFromRequest(request), { requireConstraint: true });
  if (conflict) return { denied: conflict };
  if (authenticated.user.role !== "student") {
    return { denied: NextResponse.json({ error: "Student access required." }, { status: 403 }) };
  }
  return { studentId: authenticated.user.id };
}

export async function GET(request: Request) {
  const { denied, studentId } = await authorizeStudent(request);
  if (denied) return denied;

  const game = new URL(request.url).searchParams.get("game");
  if (!isRewardGame(game)) return NextResponse.json({ error: "Unknown game." }, { status: 422 });
  const result = await getStudentPracticeGameCollection(studentId, game);
  return result ? NextResponse.json(result) : NextResponse.json({ error: "Rewards unavailable." }, { status: 404 });
}

export async function POST(request: Request) {
  const { denied, studentId } = await authorizeStudent(request);
  if (denied) return denied;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const { game, moves } = (body ?? {}) as { game?: unknown; moves?: unknown };
  if (!isRewardGame(game) || !Array.isArray(moves) || !moves.length || moves.length > rewardMaxMoves
    || !moves.every((move) => typeof move === "object" && move !== null && findForMove(game, move as RewardMove) !== null)) {
    return NextResponse.json({ error: "moves must be a short list of winning moves." }, { status: 422 });
  }

  const result = await claimStudentPracticeGameRewards(studentId, game, moves as RewardMove[]);
  return result ? NextResponse.json(result) : NextResponse.json({ error: "Rewards unavailable." }, { status: 404 });
}
