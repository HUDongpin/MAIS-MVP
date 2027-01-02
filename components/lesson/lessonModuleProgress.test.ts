import assert from "node:assert/strict";
import test from "node:test";
import type { CurriculumProfile, CurriculumTrack, GradeId, LessonSummary } from "@/types";
import {
  lessonModuleProgressRequestScopeKey,
  readLessonModulesFromRoadmapResponse
} from "./lessonModuleProgress";

function lessonSummary(
  slug: string,
  grade: GradeId,
  status: LessonSummary["status"] = "not-started"
): LessonSummary {
  return {
    slug,
    topicId: `${slug}-topic`,
    grade,
    title: { en: slug, zh: slug },
    description: { en: `${slug} description`, zh: `${slug} description` },
    difficulty: "Low",
    estimatedMinutes: 20,
    status,
    mastery: status === "completed" ? 100 : 0
  };
}

const californiaProfile: CurriculumProfile = { region: "US", publisher: "US_CA_MATH" };
const californiaScope = {
  curriculumProfile: californiaProfile,
  curriculumTrack: "US_CA_MATH" as CurriculumTrack,
  grade: "P1" as GradeId,
  slug: "unit-2"
};

function roadmapResponse(lessons: LessonSummary[]) {
  return {
    roadmap: {
      curriculumProfile: californiaProfile,
      curriculumTrack: "US_CA_MATH",
      grade: "P1",
      lessons
    }
  };
}

test("roadmap lesson parsing accepts only the requested profile, current slug, and complete lesson-summary shape", () => {
  const p1Lessons = [lessonSummary("unit-1", "P1"), lessonSummary("unit-2", "P1")];
  assert.deepEqual(
    readLessonModulesFromRoadmapResponse(roadmapResponse(p1Lessons), californiaScope),
    p1Lessons
  );

  for (const malformed of [
    null,
    {},
    { roadmap: null },
    { roadmap: { ...roadmapResponse(p1Lessons).roadmap, grade: "P2" } },
    { roadmap: { ...roadmapResponse(p1Lessons).roadmap, curriculumTrack: "US_NC_MATH" } },
    { roadmap: { ...roadmapResponse(p1Lessons).roadmap, curriculumProfile: { region: "US", publisher: "US_NC_MATH" } } },
    { roadmap: { ...roadmapResponse(p1Lessons).roadmap, lessons: "not-an-array" } },
    roadmapResponse([lessonSummary("unit-1", "P1")]),
    roadmapResponse([{ ...p1Lessons[0], grade: "P2" }]),
    roadmapResponse([{ ...p1Lessons[0], status: "locked" } as unknown as LessonSummary]),
    roadmapResponse([{ ...p1Lessons[0], title: null } as unknown as LessonSummary])
  ]) {
    assert.equal(readLessonModulesFromRoadmapResponse(malformed, californiaScope), null);
  }
});

test("request scopes distinguish user, grade, slug, curriculum track, and profile", () => {
  const requestScope = {
    curriculumProfile: californiaProfile,
    curriculumTrack: "US_CA_MATH" as CurriculumTrack,
    grade: "P1" as GradeId,
    slug: "unit-1",
    userId: "student-a"
  };
  assert.notEqual(
    lessonModuleProgressRequestScopeKey(requestScope),
    lessonModuleProgressRequestScopeKey({ ...requestScope, userId: "student-b" })
  );
  assert.notEqual(
    lessonModuleProgressRequestScopeKey(requestScope),
    lessonModuleProgressRequestScopeKey({ ...requestScope, grade: "P2" })
  );
  assert.notEqual(
    lessonModuleProgressRequestScopeKey(requestScope),
    lessonModuleProgressRequestScopeKey({ ...requestScope, slug: "unit-2" })
  );
  assert.notEqual(
    lessonModuleProgressRequestScopeKey(requestScope),
    lessonModuleProgressRequestScopeKey({ ...requestScope, curriculumTrack: "US_NC_MATH" })
  );
  assert.notEqual(
    lessonModuleProgressRequestScopeKey(requestScope),
    lessonModuleProgressRequestScopeKey({
      ...requestScope,
      curriculumProfile: { region: "US", publisher: "US_NC_MATH" }
    })
  );
});
