import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

async function providerSource() {
  return readFile(path.join(process.cwd(), "components/providers/AppProviders.tsx"), "utf8");
}

test("identity uncertainty remains fail-closed without treating ordinary foreground changes as an identity change", async () => {
  const source = await providerSource();
  const quarantineStart = source.indexOf("const quarantineForSessionCheck");
  const quarantineEnd = source.indexOf("const appendLearningEventsToQueues", quarantineStart);
  const quarantineSource = source.slice(quarantineStart, quarantineEnd);
  const blurStart = source.indexOf("const handleBlur");
  const blurEnd = source.indexOf("const validateAfterForegroundReturn", blurStart);
  const blurSource = source.slice(blurStart, blurEnd);
  const foregroundReturnStart = blurEnd;
  const foregroundReturnEnd = source.indexOf("const handleVisibility", foregroundReturnStart);
  const foregroundReturnSource = source.slice(foregroundReturnStart, foregroundReturnEnd);
  const visibilityStart = foregroundReturnEnd;
  const visibilityEnd = source.indexOf("const handlePageHide", visibilityStart);
  const visibilitySource = source.slice(visibilityStart, visibilityEnd);
  const pageHideStart = visibilityEnd;
  const pageHideEnd = source.indexOf("const handlePageShow", pageHideStart);
  const pageHideSource = source.slice(pageHideStart, pageHideEnd);
  const pageShowStart = pageHideEnd;
  const pageShowEnd = source.indexOf("window.addEventListener", pageShowStart);
  const pageShowSource = source.slice(pageShowStart, pageShowEnd);

  assert.match(source, /type SessionVerificationMode = "none" \| "initial" \| "identity" \| "signing-in"/u);
  assert.doesNotMatch(source, /SessionVerificationMode = [^\n]*"foreground"/u);
  assert.match(source, /sessionVerificationTargetRef/u);
  assert.match(source, /sessionVerificationPending/u);
  assert.match(source, /accountWorkBlockedRef\.current = true/u);
  assert.match(source, /quarantineForSessionCheck/u);
  assert.match(source, /sameAccountBoundary/u);
  // An RSC refresh cannot clear the gate, so a rejected request must start an
  // authoritative recheck instead of leaving the gate up.
  assert.doesNotMatch(source, /router\.refresh\(\)/u);
  assert.match(source, /const recheckAfterRejectedRequest[\s\S]*?quarantineForSessionCheck\([\s\S]*?revalidateSessionRef\.current\?\.\(\)/u);
  assert.match(source, /window\.location\.replace\(`/u);
  assert.match(source, /expectedUserId/u);
  assert.match(source, /X-MAIS-Expected-User-Id/u);
  assert.match(source, /account-updated-session-refresh-required/u);
  assert.match(source, /password-updated-sign-in-required/u);
  assert.match(source, /event\.persisted/u);
  assert.match(source, /window\.addEventListener\("blur", handleBlur\)/u);
  assert.match(source, /data-session-verification-gate="true"/u);
  assert.doesNotMatch(source, /data-session-verification-content/u);
  assert.match(
    quarantineSource,
    /setMistakeRecords\(\[\]\)[\s\S]*?analyticsFlushGenerationRef\.current \+= 1/u
  );
  assert.match(source, /role="status"/u);
  assert.match(source, /className="fixed inset-0[^"]*?w-full[^"]*?bg-slate-50/u);
  assert.doesNotMatch(source, /className="page-container fixed inset-0/u);
  assert.match(source, /const reconcileSignalledIdentity[\s\S]*?quarantineForSessionCheck\(\)[\s\S]*?revalidateSession/u);
  assert.match(source, /const handleStorage[\s\S]*?reconcileSignalledIdentity\(readSessionSyncIdentity\(event\.newValue\), true\)/u);
  assert.match(source, /new BroadcastChannel\(sessionSyncStorageKey\)/u);
  assert.match(source, /sourceDocumentId: sessionSyncDocumentId/u);
  assert.match(source, /event\.data\.sourceDocumentId === sessionSyncDocumentId/u);
  assert.match(source, /const handleBroadcastMessage/u);
  assert.match(source, /persistedSessionSignal[\s\S]*?reconcileSignalledIdentity\(readSessionSyncIdentity\(persistedSessionSignal\), false\)/u);
  assert.match(blurSource, /needsForegroundValidation = true/u);
  assert.doesNotMatch(blurSource, /quarantineForSessionCheck|setSessionVerification/u);
  assert.match(foregroundReturnSource, /revalidateSession\(previousUser, false\)/u);
  assert.doesNotMatch(foregroundReturnSource, /quarantineForSessionCheck/u);
  assert.match(visibilitySource, /document\.visibilityState === "hidden"[\s\S]*?needsForegroundValidation = true/u);
  assert.doesNotMatch(visibilitySource, /quarantineForSessionCheck/u);
  assert.match(
    pageHideSource,
    /sessionRevalidationGenerationRef\.current \+= 1[\s\S]*?sessionRevalidationAbortRef\.current\?\.abort\(\)[\s\S]*?flushSync\(\(\) => quarantineForSessionCheck\("initial"\)\)/u
  );
  assert.match(source, /window\.addEventListener\("pagehide", handlePageHide\)/u);
  assert.match(source, /let needsForegroundValidation = document\.visibilityState === "hidden"/u);
  assert.match(pageShowSource, /quarantineForSessionCheck\("initial"\)[\s\S]*?revalidateSession\(previousUser, true\)/u);
  assert.match(
    source,
    /if \(!acceptedBootstrapMatchesSession\) \{[\s\S]*?quarantineForSessionCheck\(\)/u
  );
  assert.match(
    source,
    /if \(pendingVerificationMode !== "none"\) \{[\s\S]*?return;[\s\S]*?\}/u
  );
  assert.match(source, /acceptedBootstrapIdentityRef/u);
  assert.match(source, /bootstrapBoundaryMismatch/u);
  assert.match(source, /displayedSessionVerificationMode/u);
  assert.match(source, /const acceptedBootstrapMatchesSession/u);
  assert.match(
    source,
    /keepVerificationGate:\s*!acceptedBootstrapMatchesSession/u
  );
  assert.match(source, /else if \(!acceptedBootstrapMatchesSession\) \{/u);
  assert.match(
    source,
    /else if \(!acceptedBootstrapMatchesSession\) \{[\s\S]*?window\.location\.reload\(\)/u
  );
  assert.match(source, /<Fragment key=\{accountTreeKey\}>\{children\}<\/Fragment>/u);
  assert.doesNotMatch(
    source,
    /const coreStateRef = useRef\(coreState\);\s*coreStateRef\.current = coreState;/u
  );
  assert.doesNotMatch(
    source,
    /const currentUserRef = useRef<AppShellUserSafe \| null>\(currentUser\);\s*currentUserRef\.current = currentUser;/u
  );
  assert.match(
    source,
    /useLayoutEffect\(\(\) => \{\s*coreStateRef\.current = coreState;\s*currentUserRef\.current = currentUser;/u
  );
  assert.match(source, /user === null[\s\S]*?broadcastSessionChange\(null\)[\s\S]*?clearLocalSession\(\)/u);
  assert.match(source, /if \(isRoleProtectedPath\(currentPathname\)\)[\s\S]*?window\.location\.reload\(\)/u);
  assert.match(source, /if \(sameUser\) \{[\s\S]*?refreshMistakeRecords\(\)[\s\S]*?setPendingLearningEvents/u);
  assert.match(
    source,
    /responseCode === "account-updated-session-refresh-required"[\s\S]*?broadcastSessionChange\(null\)[\s\S]*?window\.location\.replace/u
  );
  assert.doesNotMatch(source, /let lastCheckAt = Date\.now\(\)/u);
  assert.match(
    source,
    /const initialSessionVerificationMode[\s\S]*initialBootstrap\.kind === "authenticated"[\s\S]*\? "initial"[\s\S]*: "none"/u
  );
  assert.match(source, /Loading your workspace/u);
  assert.match(source, /Preparing your account and learning space/u);
  assert.match(source, /Refreshing your session/u);
  assert.match(source, /Your sign-in may have changed/u);
  assert.match(source, /displayedSessionVerificationMode === "identity"[\s\S]*?Try again/u);
  assert.match(source, /const \[sessionVerificationRetryVisible, setSessionVerificationRetryVisible\] = useState\(false\)/u);
  assert.match(source, /let requestTimedOut = false[\s\S]*?window\.setTimeout\([\s\S]*?requestTimedOut = true[\s\S]*?controller\.abort\(\)[\s\S]*?10_000/u);
  assert.match(source, /!response\.ok && response\.status !== 401[\s\S]*?setSessionVerificationRetryVisible\(true\)/u);
  assert.match(source, /!requestTimedOut[\s\S]*?AbortError[\s\S]*?return;[\s\S]*?setSessionVerificationRetryVisible\(true\)/u);
  assert.match(source, /retry: sessionVerificationRetryVisible[\s\S]*?Try again/u);
  assert.doesNotMatch(source, /Verifying your account|For your privacy|Check again/u);
  assert.doesNotMatch(source, /Array\.from\(document\.body\.children\)\.forEach\(isolateBodyChild\)/u);
  assert.doesNotMatch(source, /new MutationObserver/u);
  assert.match(
    source,
    /displayedSessionVerificationPending \? sessionVerificationGate :[\s\S]*?<Fragment key=\{accountTreeKey\}>\{children\}<\/Fragment>/u
  );
});

test("per-user mistake and lesson-entry reads cannot repopulate a replacement identity", async () => {
  const source = await providerSource();

  assert.match(source, /mistakeReadGenerationRef/u);
  assert.match(source, /mistakeReadAbortRef/u);
  assert.match(source, /lessonEntryReadGenerationRef/u);
  assert.match(source, /lessonEntryReadAbortRef/u);
  assert.match(source, /requestedUserRole/u);
  assert.match(
    source,
    /sameAccountBoundary\(currentUserRef\.current, \{ id: requestedUserId, role: requestedUserRole \}\)/u
  );
  assert.match(source, /setMistakeRecords\(\[\]\)/u);
});

test("same-account settings remain ordered, dirty-aware, and retryable", async () => {
  const source = await providerSource();

  assert.match(source, /settingsDirtyRef/u);
  assert.match(source, /settingsRetryNonce/u);
  assert.match(source, /pendingSettingsKeyRef\.current !== null \|\|\s*settingsDirtyRef\.current/u);
  assert.doesNotMatch(source, /window\.setTimeout\(\(\) => controller\.abort\(\), 10_000\)/u);
  assert.doesNotMatch(
    source,
    /pendingSettingsKeyRef\.current !== nextSettingsKey\s*\) \{\s*settingsWriteAbortRef\.current\?\.abort\(\)/u
  );
});

test("identity-changing auth responses remain gated until a full document replacement", async () => {
  const [provider, loginPage, registerPage, resetPage, navbar] = await Promise.all([
    providerSource(),
    readFile(path.join(process.cwd(), "app/login/page.tsx"), "utf8"),
    readFile(path.join(process.cwd(), "app/register/page.tsx"), "utf8"),
    readFile(path.join(process.cwd(), "app/reset-password/page.tsx"), "utf8"),
    readFile(path.join(process.cwd(), "components/layout/Navbar.tsx"), "utf8")
  ]);

  assert.match(provider, /const beginAuthenticatedDocumentTransition/u);
  assert.match(
    provider,
    /beginAuthenticatedDocumentTransition[\s\S]*?flushSync\(\(\) => quarantineForSessionCheck\("signing-in"\)\)[\s\S]*?authEpochRef\.current \+= 1[\s\S]*?broadcastSessionChange/u
  );
  assert.equal(
    provider.match(/beginAuthenticatedDocumentTransition\(session\)/gu)?.length,
    3,
    "login, register and reset confirmation must all use the document transition"
  );
  assert.doesNotMatch(provider, /locallyAuthorizedBootstrapTargetRef/u);
  assert.doesNotMatch(provider, /locallyAuthorizedTarget/u);
  assert.match(loginPage, /window\.location\.replace\(routeTarget\)/u);
  assert.doesNotMatch(loginPage, /router\.(?:replace|push)\(routeTarget\)/u);
  assert.match(registerPage, /window\.location\.replace\(successRedirect\)/u);
  assert.match(resetPage, /window\.location\.replace\(workspaceForRole\(result\.role\)\)/u);
  // A stalled sign-in must resume its destination, not reload the sign-in page.
  for (const page of [loginPage, registerPage, resetPage]) {
    assert.match(page, /rememberSignInDestination\([^\n]+\);\s*window\.location\.replace\(/u);
  }
  assert.match(provider, /window\.location\.replace\(signInDestination\)/u);
  assert.match(navbar, /const handleLogout[\s\S]*?await logout\(\);/u);
  assert.doesNotMatch(
    navbar,
    /const handleLogout[\s\S]*?await logout\(\);[\s\S]*?router\.(?:replace|push)\("\/login"\)/u
  );
});

test("authenticated root documents remain React-gated until authoritative mount validation", async () => {
  const [layout, provider] = await Promise.all([
    readFile(path.join(process.cwd(), "app/layout.tsx"), "utf8"),
    providerSource()
  ]);

  assert.doesNotMatch(layout, /preHydrationSessionGuardScript/u);
  assert.doesNotMatch(layout, /import Script from "next\/script"/u);
  assert.doesNotMatch(layout, /data-mais-prehydrate-privacy-cover/u);
  assert.match(provider, /const initialSessionVerificationMode[\s\S]*initialBootstrap\.kind === "authenticated"[\s\S]*\? "initial"[\s\S]*: "none"/u);
  assert.match(provider, /const initialSessionVerificationPending = initialSessionVerificationMode !== "none"/u);
  assert.match(provider, /accountWorkBlockedRef = useRef\(initialSessionVerificationPending\)/u);
  assert.match(provider, /void revalidateSession\(mountedIdentity, true\)/u);
  assert.doesNotMatch(provider, /appShellPreHydrationBlockAttribute/u);
});
