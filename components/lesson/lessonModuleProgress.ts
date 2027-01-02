import type {
  CurriculumProfile,
  CurriculumTrack,
  GradeId,
  LessonSummary
} from "@/types";

type LessonModuleProgressCurriculumScope = {
  curriculumProfile: CurriculumProfile;
  curriculumTrack: CurriculumTrack;
  grade: GradeId;
};

type LessonModuleProgressRequestScope = LessonModuleProgressCurriculumScope & {
  slug: string;
  userId: string;
};

const lessonStatuses = new Set<LessonSummary["status"]>([
  "completed",
  "in-progress",
  "not-started"
]);
const lessonDifficulties = new Set<LessonSummary["difficulty"]>(["Low", "Medium", "High"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isLocalizedText(value: unknown) {
  return isRecord(value) && typeof value.en === "string" && typeof value.zh === "string";
}

function isLessonSummaryForGrade(value: unknown, expectedGrade: GradeId): value is LessonSummary {
  if (!isRecord(value)) return false;
  return (
    typeof value.slug === "string" &&
    value.slug.trim().length > 0 &&
    typeof value.topicId === "string" &&
    value.topicId.trim().length > 0 &&
    value.grade === expectedGrade &&
    isLocalizedText(value.title) &&
    isLocalizedText(value.description) &&
    lessonDifficulties.has(value.difficulty as LessonSummary["difficulty"]) &&
    typeof value.estimatedMinutes === "number" &&
    Number.isFinite(value.estimatedMinutes) &&
    lessonStatuses.has(value.status as LessonSummary["status"]) &&
    typeof value.mastery === "number" &&
    Number.isFinite(value.mastery)
  );
}

/** Parse only the small response surface LessonView consumes; malformed or
 * cross-grade data leaves the server-rendered directory untouched. */
export function readLessonModulesFromRoadmapResponse(
  value: unknown,
  expectedScope: LessonModuleProgressCurriculumScope & { slug: string }
): LessonSummary[] | null {
  if (!isRecord(value) || !isRecord(value.roadmap)) return null;
  if (
    value.roadmap.grade !== expectedScope.grade ||
    value.roadmap.curriculumTrack !== expectedScope.curriculumTrack ||
    !isRecord(value.roadmap.curriculumProfile) ||
    value.roadmap.curriculumProfile.region !== expectedScope.curriculumProfile.region ||
    value.roadmap.curriculumProfile.publisher !== expectedScope.curriculumProfile.publisher ||
    !Array.isArray(value.roadmap.lessons)
  ) return null;
  if (!value.roadmap.lessons.length) return null;
  if (!value.roadmap.lessons.every((lesson) => isLessonSummaryForGrade(lesson, expectedScope.grade))) return null;

  const lessons = value.roadmap.lessons as LessonSummary[];
  if (new Set(lessons.map((lesson) => lesson.slug)).size !== lessons.length) return null;
  if (!lessons.some((lesson) => lesson.slug === expectedScope.slug)) return null;
  return lessons;
}

export function lessonModuleProgressRequestScopeKey({
  curriculumProfile,
  curriculumTrack,
  grade,
  slug,
  userId
}: LessonModuleProgressRequestScope) {
  return JSON.stringify([
    userId,
    grade,
    curriculumTrack,
    curriculumProfile.region,
    curriculumProfile.publisher,
    slug
  ]);
}
