import { NextResponse } from "next/server";
import { dolphinLeapMaxLeapsPerSave, isDolphinLeapLeap } from "@/lib/dolphinLeap";
import { expectedUserConstraintsFromRequest, guardExpectedAuthenticatedUser, requireAuthenticatedUser } from "@/lib/server/auth";
import { getStudentDolphinLeapProgress, recordStudentDolphinLeaps } from "@/lib/server/userStore";

export const runtime = "nodejs";

// The page names the child it is saving for. On a shared computer, a tab left
// open by one child must never read or write another child's progress.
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

  const progress = await getStudentDolphinLeapProgress(studentId);
  if (!progress) return NextResponse.json({ error: "Progress unavailable." }, { status: 404 });
  return NextResponse.json(progress);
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

  const leaps = (body as { leaps?: unknown } | null)?.leaps;
  if (!Array.isArray(leaps) || !leaps.length || leaps.length > dolphinLeapMaxLeapsPerSave || !leaps.every(isDolphinLeapLeap)) {
    return NextResponse.json({ error: "leaps must be a short list of possible leaps." }, { status: 422 });
  }

  const progress = await recordStudentDolphinLeaps(studentId, leaps);
  if (!progress) return NextResponse.json({ error: "Progress unavailable." }, { status: 404 });
  return NextResponse.json(progress);
}
