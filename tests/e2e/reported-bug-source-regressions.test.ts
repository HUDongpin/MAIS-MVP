import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";

import { safeChangePasswordTarget, safeWorkspaceTarget } from "@/lib/loginRedirect";

// These assertions pin source text, so a purely cosmetic reflow — Prettier
// wrapping a long declaration across two lines — used to fail them even though
// behaviour was identical (see PR #172, where wrapping `const comparisonDisabled`
// broke a passing assertion). Joining wrapped lines makes every regex in this
// file tolerant of line breaks while leaving intra-line spacing untouched, so
// class strings like "bg-white text-slate-950" still match exactly.
//
// This is a mitigation, not a fix: source-text assertions cannot check
// behaviour at all. PR #199 introduces a real render harness; assertions here
// should migrate to mounting as that lands.
function joinWrappedLines(text: string) {
  return text.replace(/[ \t]*\r?\n[ \t]*/g, " ");
}

async function source(path: string) {
  return joinWrappedLines(await readFile(join(process.cwd(), path), "utf8"));
}

async function rawSource(path: string) {
  return readFile(join(process.cwd(), path), "utf8");
}

test("login native select options keep explicit contrast in dark mode dropdowns", async () => {
  const page = await source("app/login/page.tsx");

  assert.match(page, /loginSelectOptionClassName/);
  assert.match(page, /<option key=\{publisher\} value=\{publisher\} className=\{loginSelectOptionClassName\}>/);
  assert.match(page, /<option key=\{grade\.id\} value=\{grade\.id\} className=\{loginSelectOptionClassName\}>/);
  assert.match(page, /bg-white text-slate-950/);
  assert.match(page, /dark:bg-slate-950 dark:text-white/);
});

test("a crafted next link cannot send a user off-site after login or a password change", async () => {
  for (const next of ["/\\evil.example", "/\t/evil.example", "/%2e//evil.example", "/%2e//mais.invalid/x", "//evil.example", "https://evil.example", "dashboard"]) {
    assert.equal(safeWorkspaceTarget(next, "student"), "/dashboard", JSON.stringify(next));
    assert.equal(safeChangePasswordTarget(next, "student"), "/dashboard", JSON.stringify(next));
  }
  assert.equal(safeWorkspaceTarget("/progress?tab=week#top", "student"), "/progress?tab=week#top");
  assert.equal(safeWorkspaceTarget("/teacher/gradebook", "student"), "/dashboard");
  assert.equal(safeChangePasswordTarget("/login?next=/progress", "student"), "/dashboard");

  // The pages must keep routing `next` through the guards tested above.
  assert.match(await source("app/login/page.tsx"), /const targetPath = safeWorkspaceTarget\(nextPath, result\.role\)/);
  assert.match(await source("app/change-password/page.tsx"), /router\.push\(safeChangePasswordTarget\(nextPath,/);
});

test("legacy Visualization Lab route still activates the Visualization Lab nav item", async () => {
  const navbar = await source("components/layout/Navbar.tsx");

  assert.match(navbar, /activePaths: \[studentVisualizationToolsPath, "\/visualization-lab"\]/);
});

test("teacher class creation form keeps compact labels on one line", async () => {
  const view = await source("components/teacher/TeacherManagementViews.tsx");

  assert.match(view, /lg:grid-cols-\[minmax\(180px,1\.2fr\)_120px_180px_minmax\(220px,1fr\)_auto\]/);
  assert.match(view, /whitespace-nowrap/);
});

test("teacher workspace parameters bypass the redirecting route root", async () => {
  const shell = await source("components/teacher/TeacherShell.tsx");
  const navigationStart = shell.indexOf("function navigateWithParam");
  const navigationEnd = shell.indexOf("function warmTeacherRoute", navigationStart);

  assert.ok(navigationStart >= 0 && navigationEnd > navigationStart, "workspace parameter navigation must remain in TeacherShell");
  const navigation = shell.slice(navigationStart, navigationEnd);

  assert.match(
    navigation,
    /const targetPathname = pathname === "\/teacher" \? "\/teacher\/dashboard" : pathname;/,
    "parameter changes made while /teacher redirects must target the canonical dashboard"
  );
  assert.match(navigation, /`\$\{targetPathname\}\?\$\{params\.toString\(\)\}` : targetPathname/);
  assert.doesNotMatch(navigation, /`\$\{pathname\}\?\$\{params\.toString\(\)\}` : pathname/);
});

test("teacher mastery-target controls stack before cramped desktop widths", async () => {
  const view = await source("components/teacher/TeacherManagementViews.tsx");

  assert.match(view, /2xl:grid-cols-\[minmax\(0,1\.4fr\)_minmax\(0,0\.8fr\)\]/);
  assert.match(view, /className="focus-ring min-h-11 w-full min-w-0 rounded-2xl/);
  assert.doesNotMatch(view, /lg:grid-cols-\[minmax\(0,1\.4fr\)_minmax\(180px,0\.8fr\)\]/);
});

test("adaptive knowledge galaxy avoids horizontal overflow on personalized learning", async () => {
  const galaxy = await source("components/dashboard/AdaptiveKnowledgeGalaxy.tsx");

  assert.match(galaxy, /className="mt-7 min-w-0 overflow-hidden pb-2"/);
  assert.match(galaxy, /className="relative h-\[28rem\] min-w-0 sm:h-\[31rem\]"/);
  assert.doesNotMatch(galaxy, /mt-7 overflow-x-auto pb-2/);
  assert.doesNotMatch(galaxy, /sm:min-w-\[58rem\]/);
});

test("about Mission Setup renders a five-question preview from real question data", async () => {
  // The preview now flows through buildPracticeMissionPreviewSample (a small
  // grade-stratified sample instead of the full question bank in the RSC
  // payload); the sample builder is where the answer field must stay omitted.
  const aboutPage = await source("app/about/page.tsx");
  const setup = await source("components/practice/PracticeMissionSetupControls.tsx");
  const sample = await source("lib/practiceMissionPreviewSample.ts");

  assert.match(aboutPage, /buildPracticeMissionPreviewSample\(questions\)/);
  assert.match(aboutPage, /questionPreviewItems=\{practiceMissionPreviewItems\}/);
  assert.match(setup, /data-practice-mission-preview-card/);
  assert.match(setup, /\.slice\(0, 5\)/);
  assert.doesNotMatch(sample, /answer: question\.answer/);
  assert.doesNotMatch(aboutPage, /answer: question\.answer/);
});

test("public practice mission showcase does not present a logged-out checkpoint as in progress", async () => {
  const showcase = await source("components/practice/PersonalizedPracticeMissionShowcase.tsx");

  assert.match(showcase, /Personalized Practice Mission/);
  assert.match(showcase, /Start/);
  assert.match(showcase, /Ready/);
  assert.doesNotMatch(showcase, /In progress/);
  assert.doesNotMatch(showcase, /Round progress|Personalized set progress|aria-valuenow/);
});

test("student assignments route exposes the final heading while assignments load", async () => {
  // The heading-while-loading state now lives ONLY in StudentAssignmentsView's
  // isLoading branch (initial state, so SSR emits it directly). The former
  // route-level loading.tsx duplicated the same copy and was removed because a
  // segment-level loading file carries the hidden-segment streaming race (see
  // the loading-file test below).
  const assignmentsView = await source("components/dashboard/StudentAssignmentsView.tsx");

  const loadingStart = assignmentsView.indexOf("if (isLoading)");
  const nextBranch = assignmentsView.indexOf("if (!currentUser", loadingStart);
  assert.ok(loadingStart >= 0 && nextBranch > loadingStart);
  const loadingBranch = assignmentsView.slice(loadingStart, nextBranch);

  assert.match(loadingBranch, /My assignments/);
  assert.match(loadingBranch, /Loading assignments/);
});

test("parent navigation provides hydrated loading feedback without a racy segment boundary", async () => {
  const parentShell = await source("components/parent/ParentShell.tsx");

  assert.match(parentShell, /const \[isNavigating, startNavigation\] = useTransition\(\)/u);
  assert.match(parentShell, /role="status"/u);
  assert.match(parentShell, /Loading family view/u);
  assert.match(parentShell, /aria-busy=\{isNavigating\}/u);
});

test("known routes affected by the hidden-segment race carry no segment-level loading file", () => {
  // Any segment-level loading.tsx makes Next 15.5 stream the page into a
  // hidden segment (<div hidden id="S:N"> parked at body level) and the
  // vendored React defers the visible swap: $RC only marks the boundary "$~"
  // and queues $RV behind rAF/setTimeout (~300ms nominal, seconds under CPU
  // load). Hydration plus provider updates client-render the boundary first,
  // so the document transiently holds TWO full copies of the page — Playwright
  // strict-mode "resolved to 2 elements" flakes and duplicate-id bugs.
  // Most routes below await no server data (they SSR client shells that fetch
  // after hydration, or are pure redirects), so a route-level skeleton buys
  // nothing and only carries the race. Parent does await its foundation, but a
  // production trace on 2026-08-24 reproduced React #418 during the same hidden
  // segment swap, while the fallback was never observably useful. Verified the
  // original route group 2026-07-26 against a prod
  // build: with these files present every route below served '<template
  // id="B:' + '<div hidden id="S:' markers; without them, none did. Only
  // reintroduce a loading.tsx where the route genuinely awaits slow server
  // data, and document why next to it. app/student/lessons was the originally
  // root-caused route (PR #69); its served-HTML marker guard lives at the end
  // of the free-selection test in practice-pager.spec.ts.
  const racyLoadingFiles = [
    "app/adaptive-learning/loading.tsx",
    "app/lesson/loading.tsx",
    "app/personalized-learning/loading.tsx",
    // Production zero-retry loops reproduced React #418 while Next swapped the
    // parent fallback and its hidden resolved segment. Keep parent loading
    // feedback inside the hydrated console instead of a route-level boundary.
    "app/parent/loading.tsx",
    "app/practice/loading.tsx",
    "app/resource/loading.tsx",
    "app/student/assignments/loading.tsx",
    "app/student/lessons/loading.tsx",
    "app/student/resources/loading.tsx",
    "app/student/tools/visualizations/loading.tsx",
    "app/visualization-lab/loading.tsx"
  ];

  for (const file of racyLoadingFiles) {
    assert.ok(
      !existsSync(join(process.cwd(), file)),
      `${file} reintroduces the hidden-segment streaming race on a route with no slow server data.`
    );
  }
});

test("the retired personalized learning routes land on the learning roadmap", async () => {
  for (const route of ["personalized-learning", "adaptive-learning"]) {
    assert.match(await source(`app/${route}/page.tsx`), /permanentRedirect\(studentRoadmapPath\)/);
  }
  const dashboard = await source("app/dashboard/page.tsx");
  const progress = await source("app/progress/page.tsx");
  const roadmap = await source("components/learning/StudentRoadmapPage.tsx");
  assert.match(dashboard, /<StudentLearningPathsView \/>/);
  assert.match(progress, /<LearningAnalyticsReport/);
  assert.match(progress, /<DashboardProgressDetails/);
  assert.match(roadmap, /<RoadmapKnowledgeGalaxy \/>/);
});

test("teacher add-student mutation returns refreshed detail for immediate count updates", async () => {
  const route = await source("app/api/teacher/classes/[classId]/students/route.ts");
  const view = await source("components/teacher/TeacherManagementViews.tsx");

  assert.match(route, /getTeacherClassDetailData/);
  assert.match(route, /return NextResponse\.json\(\{ ok: true, detail \}, \{ status: 201 \}\)/);
  assert.match(view, /const \[currentDetail, setCurrentDetail\] = useState\(detail\)/);
  assert.match(view, /if \(payload\?\.detail\) setCurrentDetail\(payload\.detail\)/);
  assert.match(view, /currentDetail\.class\.studentCount/);
});

test("completed lesson progress stores full completion mastery", async () => {
  const persistence = await source("lib/server/userStore/studentActivityPersistence.ts");
  const persistenceTest = await source("lib/server/userStoreStudentActivityPersistence.test.ts");

  assert.match(persistence, /status === "completed"[\s\S]{0,120}Math\.max\(existing\?\.mastery \?\? 0, 100\)/);
  assert.match(persistenceTest, /status: "completed",\s+mastery: 100/);
  assert.doesNotMatch(persistence, /Math\.max\(existing\?\.mastery \?\? 0, 85\)/);
});

test("lesson place-value illustration derives tens and ones from the focus number", async () => {
  const illustration = await source("components/lesson/WorkedExampleIllustration.tsx");

  assert.match(illustration, /const numberMatch = focusText\.match\(\/\\d\+\/\)/);
  assert.match(illustration, /const focusNumber = numberMatch \? Math\.min\(99, Math\.max\(0, Number\(numberMatch\[0\]\)\)\) : 38/);
  assert.match(illustration, /const tens = Math\.floor\(focusNumber \/ 10\)/);
  assert.match(illustration, /const ones = focusNumber % 10/);
  assert.match(illustration, /Array\.from\(\{ length: tens \}/);
  assert.match(illustration, /Array\.from\(\{ length: ones \}/);
});

test("practice answer submissions persist attached work photos, not just accept them", async () => {
  const card = await source("components/practice/PracticeQuestionCard.tsx");
  const route = await source("app/api/attempts/route.ts");
  const store = await source("lib/server/practiceAttemptStore.ts");

  // The original version of this gate asserted only that the client SENT
  // `answerWorkPhotos` and that the route READ them. Both were true while the
  // route dropped the parsed value on the floor and nothing in lib/ ever stored
  // it — the gate was green for months against a feature that did nothing.
  // Assert the effect instead: the value has to reach the store and the column.
  assert.match(card, /answerWorkPhotos:/);
  assert.match(route, /submitQuestionAttemptFast\(\{[\s\S]{0,400}answerWorkPhotos/);
  assert.match(store, /answer_work_photos/);
  assert.match(store, /persistQuestionAttempt\(\{[\s\S]{0,400}answerWorkPhotos/);

  // Photo bytes belong in the governed media-object store (scanned, encrypted,
  // retention-bounded); practice_attempts holds references only.
  assert.match(route, /practice-work-photo\//);
  assert.doesNotMatch(store, /dataUrl/);
});

test("practice photo attachment control is localized in Chinese modes", async () => {
  const card = await source("components/practice/PracticeQuestionCard.tsx");

  assert.match(card, /photoAttachmentCopy/);
  assert.match(card, /zh: "加入相片"/);
  assert.match(card, /zhHans: "添加照片"/);
  assert.match(card, /<span>\{t\(photoAttachmentCopy\.addPhotos\)\}<\/span>/);
  assert.match(card, /aria-label=\{t\(photoAttachmentCopy\.addPhotos\)\}/);
  assert.doesNotMatch(card, /<span>Add photos<\/span>/);
  assert.doesNotMatch(card, /aria-label="Add photos"/);
});

test("number-line count mode disables Number B instead of exposing an inert slider", async () => {
  const lab = await source("components/visualizations/ConfiguredVisualizationLab.tsx");

  assert.match(lab, /const comparisonDisabled = templateId === "number-line" && mode === 0/);
  assert.match(lab, /disabled=\{comparisonDisabled\}/);
});

test("equation-balance tokens declare a pan-contained fit contract", async () => {
  const lab = await source("components/visualizations/ConfiguredVisualizationLab.tsx");

  assert.match(lab, /data-viz-fit-contract="pan-contained"/);
  assert.match(lab, /width="12"/);
  assert.match(lab, /r="6"/);
});

test("student dashboard Lesson shortcut waits for a resolved lesson target", async () => {
  const dashboard = await source("app/dashboard/page.tsx");

  assert.doesNotMatch(dashboard, /studentLessonHref \?\? studentLessonsPath/);
  assert.match(dashboard, /const lessonShortcutReady = currentUser\?\.role !== "student" \|\| Boolean\(studentLessonHref\)/);
  assert.match(dashboard, /disabled=\{!lessonShortcutReady\}/);
});

test("student roadmap uses the personalized current-grade path only for signed-in learners", async () => {
  const roadmap = await source("components/learning/LearningRoadmap.tsx");
  const studentModeIndex = roadmap.indexOf('const isStudentMode = mode === "student" && Boolean(currentUser)');
  const visibleGradesIndex = roadmap.indexOf("const visibleGrades = useMemo");
  const personalizedBranchIndex = roadmap.indexOf("if (isStudentMode)");

  assert.notEqual(studentModeIndex, -1, "Student mode should be gated by a real currentUser.");
  assert.ok(
    studentModeIndex < visibleGradesIndex && visibleGradesIndex < personalizedBranchIndex,
    "The signed-in gate should be applied before grade visibility and personalized path rendering."
  );
  assert.doesNotMatch(roadmap, /const isStudentMode = mode === "student";/);
});

test("student roadmap route shell renders roadmap pages through normal SSR and client boundaries", async () => {
  const shell = await source("components/learning/RoadmapRouteShell.tsx");
  const primaryRoute = await source("app/student/roadmap/primary/page.tsx");

  assert.doesNotMatch(shell, /^"use client";/);
  assert.doesNotMatch(shell, /next\/dynamic/);
  assert.doesNotMatch(shell, /ssr:\s*false/);
  assert.match(shell, /import \{ PrimaryRoadmapPage \} from "@\/components\/learning\/PrimaryRoadmapPage"/);
  assert.match(primaryRoute, /<RoadmapRouteShell kind="primary" \/>/);
});

test("AI Tutor voice uses the Node WebSocket client with explicit provider headers", async () => {
  const voiceRoute = await source("app/api/ai-tutor/voice/route.ts");

  assert.match(voiceRoute, /import WebSocket from "ws"/);
  assert.match(voiceRoute, /import type \{ RawData \} from "ws"/);
  assert.doesNotMatch(voiceRoute, /WebSocket as unknown/);
  assert.match(voiceRoute, /headers: \{[\s\S]*Authorization: `Bearer \$\{apiKey\}`/);
  assert.match(voiceRoute, /socket\.on\("message"/);
  assert.match(voiceRoute, /socket\.once\("error"/);
  assert.match(voiceRoute, /socket\.terminate\(\)/);
  assert.match(voiceRoute, /resolveStudentAiTutorPolicy/);
  assert.match(voiceRoute, /consumeAiCapabilityRateLimit/);
});

test("AI Tutor voice gates client-supplied text before speaking it", async () => {
  const voiceRoute = await source("app/api/ai-tutor/voice/route.ts");

  // The body text only claims to be a tutor reply that cleared /resolve. Without
  // this gate an authenticated student can have arbitrary text read aloud in
  // Professor Nova's voice, bypassing content-safety and tutor moderation.
  assert.match(voiceRoute, /import \{ resolveTutorVoiceModeration \} from "@\/lib\/server\/tutorVoiceModeration"/);
  assert.match(voiceRoute, /await resolveTutorVoiceModeration\(\{/);
  assert.match(voiceRoute, /role: authenticated\.user\.role/);
  assert.match(voiceRoute, /if \(!voiceModeration\.allowed\)/);
  assert.match(voiceRoute, /recordContentSafetyFlag/);
  assert.match(voiceRoute, /capability: "ai-tutor-voice"[\s\S]*?action: event\.action/);

  // The refusal must come before the model is ever asked to speak.
  const gateIndex = voiceRoute.indexOf("if (!voiceModeration.allowed)");
  const synthesizeIndex = voiceRoute.indexOf("await synthesizeQwenRealtimeVoice(");
  assert.ok(gateIndex > 0, "voice moderation gate is missing");
  assert.ok(synthesizeIndex > gateIndex, "the gate must refuse before synthesis");
});

test("AI Tutor voice keeps unconfigured-provider text local while preserving duty of care", async () => {
  const voiceRoute = await source("app/api/ai-tutor/voice/route.ts");

  assert.match(voiceRoute, /const providerAllowed = isAiProviderAllowedForRegion\(providerRegion, providerConfig\.apiUrl\)/);
  assert.match(voiceRoute, /voiceProviderConfigured: providerAllowed && Boolean\(providerConfig\.apiKey\)/);
  assert.match(
    voiceRoute,
    /code: "AI_TUTOR_VOICE_NOT_CONFIGURED"[\s\S]*?status: 503/
  );

  const moderationIndex = voiceRoute.indexOf("await resolveTutorVoiceModeration({");
  const safetyFlagIndex = voiceRoute.indexOf("if (voiceModeration.safetyFlag)");
  const unavailableIndex = voiceRoute.indexOf("if (!providerConfig.apiKey)");
  const regionalUnavailableIndex = voiceRoute.indexOf("if (!providerAllowed)");
  const refusalIndex = voiceRoute.indexOf("if (!voiceModeration.allowed)");

  assert.ok(moderationIndex > 0, "voice duty-of-care preflight is missing");
  assert.ok(safetyFlagIndex > moderationIndex, "safety alerts must follow the local preflight");
  assert.ok(regionalUnavailableIndex > safetyFlagIndex, "regional refusal must preserve local safety alerts");
  assert.ok(unavailableIndex > regionalUnavailableIndex, "regional permission is checked before key readiness");
  assert.ok(unavailableIndex > safetyFlagIndex, "voice 503 must follow safety alert recording");
  assert.ok(refusalIndex > unavailableIndex, "voice 503 must win after duty of care is preserved");
});

test("student /resource index exists so Resources nav does not 404", async () => {
  assert.ok(existsSync(join(process.cwd(), "app/resource/page.tsx")), "app/resource/page.tsx must exist");
  assert.ok(existsSync(join(process.cwd(), "app/resource/[resourceId]/page.tsx")), "detail route must remain");

  const listPage = await source("app/resource/page.tsx");
  const dashboard = await source("app/dashboard/page.tsx");
  const learningPath = await source("lib/server/userStore/teacherOpsLearningPathPersistence.ts");
  const legacyIndex = await source("app/student/resources/page.tsx");
  const legacyDetail = await source("app/student/resources/[resourceId]/page.tsx");

  assert.match(listPage, /My resources/);
  assert.match(listPage, /No assigned resources yet/);
  assert.match(dashboard, /href: studentResourcesPath, label: t\(\{ en: "Resources"/);
  assert.match(learningPath, /return trimmed \? studentResourceHref\(trimmed\) : studentResourcesPath;/);
  assert.doesNotMatch(learningPath, /\/student\/resources\//);
  assert.match(legacyIndex, /redirect\(studentResourcesPath\)/);
  assert.match(legacyDetail, /redirect\(studentResourceHref\(resourceId\)\)/);
});
