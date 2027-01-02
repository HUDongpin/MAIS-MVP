import { NextResponse } from "next/server";
import { isValidGradeId } from "@/data/grades";
import { curriculumProfileForPublisher, curriculumProfileForTrack, isTextbookPublisher } from "@/lib/curriculumProfile";
import { isValidLanguage } from "@/lib/i18n";
import { parentalConsentErrorMessages, parseParentalConsent } from "@/lib/legal/parentalConsent";
import { authRateLimitRules, consumeAuthRateLimit, withAuthRouteJsonBoundary } from "@/lib/server/authRouteGuards";
import { durableStorageRegistrationBlockResponse } from "@/lib/server/registrationStorageGate";
import { buildGoogleOAuthAuthorization, type GoogleOAuthRole } from "@/lib/server/googleOAuth";
import type { CurriculumTrack, ThemeMode } from "@/types";

export const runtime = "nodejs";

const validThemes = new Set<ThemeMode>(["dark", "light"]);
const validCurriculumTracks = new Set<CurriculumTrack>(["HK", "MAINLAND_PEP_HIGH", "US_CA_MATH", "US_NC_MATH"]);

function errorRedirect(request: Request, error: string) {
  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("googleError", error);
  return NextResponse.redirect(loginUrl);
}

function googleRole(value: string | null): GoogleOAuthRole {
  return value === "parent" || value === "teacher" || value === "student" ? value : "student";
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const requestedCurriculumTrack = url.searchParams.get("curriculumTrack");
  const requestedGrade = url.searchParams.get("grade");
  const requestedLanguage = url.searchParams.get("language");
  const requestedTheme = url.searchParams.get("theme");
  const curriculumTrack = validCurriculumTracks.has(requestedCurriculumTrack as CurriculumTrack)
    ? (requestedCurriculumTrack as CurriculumTrack)
    : undefined;
  const result = await buildGoogleOAuthAuthorization({
    requestUrl: request.url,
    input: {
      next: url.searchParams.get("next") ?? undefined,
      role: googleRole(url.searchParams.get("role")),
      grade: isValidGradeId(requestedGrade) ? requestedGrade : undefined,
      curriculumProfile: curriculumTrack ? curriculumProfileForTrack(curriculumTrack) : undefined,
      language: isValidLanguage(requestedLanguage) ? requestedLanguage : undefined,
      theme: validThemes.has(requestedTheme as ThemeMode) ? (requestedTheme as ThemeMode) : undefined
    }
  });

  if (result.status !== "redirect") return errorRedirect(request, "setup");

  const response = NextResponse.redirect(result.authorizationUrl);
  response.cookies.set(result.cookie.name, result.cookie.value, result.cookie.options);
  return response;
}

/**
 * Starts Google sign-up for a new student. Guardian consent arrives in the
 * request body and leaves in the signed state cookie, so it never enters a URL.
 */
export async function POST(request: Request) {
  return withAuthRouteJsonBoundary("auth-google-start", () => startStudentSignUp(request));
}

async function startStudentSignUp(request: Request) {
  const rateLimit = consumeAuthRateLimit({ request, scope: "register-ip", rule: authRateLimitRules.registerIp });
  if (rateLimit) return rateLimit;

  const parsed: unknown = await request.json().catch(() => null);
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return NextResponse.json({ error: "Request body must be a JSON object." }, { status: 400 });
  }
  const body = parsed as Record<string, unknown>;

  const publisher = typeof body.publisher === "string" && isTextbookPublisher(body.publisher) ? body.publisher : null;
  if (!isValidGradeId(body.grade) || !publisher) {
    return NextResponse.json({ code: "grade-and-course-required", error: "Grade and course are required." }, { status: 400 });
  }

  const consent = parseParentalConsent(body.parentalConsent, new Date().toISOString());
  if (consent.status !== "ok") {
    return NextResponse.json(
      { code: "parental-consent-required", reason: consent.reason, error: parentalConsentErrorMessages[consent.reason] },
      { status: 400 }
    );
  }

  const storageBlock = await durableStorageRegistrationBlockResponse();
  if (storageBlock) return storageBlock;

  const result = await buildGoogleOAuthAuthorization({
    requestUrl: request.url,
    input: {
      next: typeof body.next === "string" ? body.next : undefined,
      role: "student",
      grade: body.grade,
      curriculumProfile: curriculumProfileForPublisher(publisher),
      language: isValidLanguage(body.language) ? body.language : undefined,
      theme: validThemes.has(body.theme as ThemeMode) ? (body.theme as ThemeMode) : undefined,
      parentalConsent: consent.consent
    }
  });
  if (result.status !== "redirect") {
    return NextResponse.json(
      { code: "google-setup-missing", error: "Google sign-in is not configured for this environment yet." },
      { status: 503 }
    );
  }

  const response = NextResponse.json({ authorizationUrl: result.authorizationUrl });
  response.cookies.set(result.cookie.name, result.cookie.value, result.cookie.options);
  return response;
}
