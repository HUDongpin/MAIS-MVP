import {
  retainRecordsUnlessNewDemoSeed,
  shouldBackfillDemoSeed
} from "@/lib/server/demoSeedBackfill";
import { mediaStoreRoot, mediaOwnerHash, readMediaOwnerErasure, admitMediaOwnerErasure, commitMediaOwnerErasure, rollbackMediaOwnerErasure, purgeMediaObjects, MediaErasureBusyError, type MediaErasureAdmission, type MediaPurgeResult } from "@/lib/server/mediaOwnerErasure";
import { captureServerError } from "@/lib/server/errorMonitor";
import { canTeacherReadMediaObject } from "@/lib/server/teacherMediaAccess";
import type { StoredMediaObjectMetadata } from "@/lib/server/mediaObjectStore";
import { classifyObservedError } from "@/lib/observability/errorPolicy";
import { createHash, randomBytes, randomUUID } from "crypto";
import { mkdir, readFile, writeFile } from "fs/promises";
import { DatabaseSync } from "node:sqlite";
import { isDeepStrictEqual } from "node:util";
import { AsyncLocalStorage } from "node:async_hooks";
import { hasAuthorityInstallation, installLearnerAuthoritySchema, lockLearnerAuthority, assertLearnerAuthoritySchema, learnerAuthorityGuardBody, learnerAuthorityRetiredProjectionTables } from "@/lib/server/learnerAuthoritySchema";
import { bindLearnerAuthorityContent, captureLearnerAuthorityBaseline, overlayLearnerAuthorities, refreshLearnerAuthority, readLearnerAuthorityContent, readLearnerAuthorityIdentity, readLearnerAuthorityView, runLearnerAuthorityTransaction, type LearnerAuthorityBaseline } from "@/lib/server/learnerAuthority";
import { authorityComponents, extractLearnerAuthorityState, LearnerAuthorityError } from "@/lib/server/learnerAuthorityState";
import { gamificationEconomy } from "@/data/gamification";
import { automaticRewardAuthorityRules } from "@/lib/server/userStore/gamificationRewardRedemptionPersistence";
import type { AuthPasswordResetResult } from "@/lib/server/userStore/authSessionPersistence";
import { requestMutationActor, runAccountErasureRecovery } from "@/lib/server/requestMutationActor";
import { tmpdir } from "os";
import path from "path";
import postgres from "postgres";
import { overlayPostgresStudentActivity, syncPostgresStudentActivity } from "@/lib/server/studentActivityPostgres";
import { configurePostgresAccountWriteTransaction, erasePostgresAccountData, lockExistingPostgresAccountData, lockPostgresAccountData, postgresAccountDataLockQuery, postgresAccountExistsQuery, postgresStudentActivitySharedLockQuery, postgresStudentActivityExclusiveLockQuery, resetPostgresLearningEventsInTransaction } from "@/lib/server/accountDataPostgres";
import { hasCcssLessonAssignment } from "@/data/ccssLessonAssignments";
import { forumSeedThreads } from "@/data/forum";
import { gradeIds, validGradeSet } from "@/data/grades";
import { translateHjbHighDisplayTextEn } from "@/lib/hjbHighDisplayText";
import { productionLessonByTopicId, type ProductionLessonSeed } from "@/data/lessons";
import { questions as seedQuestions } from "@/data/questions";
import { topics as seedTopics } from "@/data/topics";
import {
  isActiveDifficulty,
  mapDifficultyToActive
} from "@/lib/difficulty";
import { formatGradeLabel } from "@/lib/i18n";
import { buildTeacherGradebook, gradebookToCsv } from "@/lib/teacherGradebook";
import { lessonHrefForSlug } from "@/lib/lessonLinks";
import { buildHongKongMathEvidencePack } from "@/lib/rag/hongKongMath";
import { buildMainlandHjbHighEvidencePack } from "@/lib/rag/mainlandHjbHigh";
import {
  buildMainlandHjbJuniorEvidencePack,
  isMainlandHjbHighGrade,
  isMainlandHjbJuniorGrade
} from "@/lib/rag/mainlandHjbJunior";
import { getMainlandPepEvidencePack } from "@/lib/rag/mainlandPep";
import { buildUnitedStatesMathEvidencePack } from "@/lib/rag/usMath";
import { analyticsWindowDays, summarizeLearningAnalytics } from "@/lib/learningAnalytics";
import {
  type ForumAuditEvent,
  type ForumNotification,
  type ForumReport,
  type ForumThread
} from "@/lib/forum";
import {
  curriculumProfileForTrack,
  curriculumTrackForProfile,
  defaultCurriculumProfile,
  normalizeStoredCurriculumProfile,
  publisherLabels
} from "@/lib/curriculumProfile";
import {
  adaptiveContentUnavailableFor,
  contentUnavailableFor,
  curriculumContentMatchesScope as curriculumContentMatchesScopeFromAvailability,
  curriculumContentEnabledFor,
  curriculumProfileForScope,
  curriculumTrackForScope,
  getAdaptiveContentUnavailableForCurriculum as getAdaptiveContentUnavailableForCurriculumFromAvailability,
  getContentUnavailableForCurriculum as getContentUnavailableForCurriculumFromAvailability,
  isGradeAllowedForCurriculumProfile as isGradeAllowedForCurriculumProfileFromAvailability,
  normalizeCurriculumTrackFromScope as normalizeCurriculumTrackFromAvailability,
  validCurriculumTrackSet as validCurriculumTracksFromAvailability,
  type CurriculumScope
} from "@/lib/server/userStore/curriculumAvailability";
import {
  isValidQuestionFilter as isValidQuestionFilterFromQuestionFilter
} from "@/lib/server/userStore/questionFilter";
import {
  createPostgresSchemaReadinessGate,
  normalizePostgresSchemaBootstrapError,
  PostgresAdvisoryBootstrapContentionError,
  PostgresAdvisoryMarkerContentionError,
  runPostgresBootstrapWithContentionRecovery
} from "@/lib/server/userStore/postgresSchemaReadiness";
import {
  assessAccountDeletion,
  buildAccountDataExport,
  deleteUserFromDatabase,
  type AccountDataExport,
  type AccountDeletionBlocker,
  type AccountDeletionSummary
} from "@/lib/server/userStore/accountDeletionPersistence";
import {
  buildKnowledgeComponents,
  classifyAdaptiveLLMError,
  composeAdaptiveDecisionFromCandidate,
  createInitialAdaptiveSkillState,
  generateAdaptiveCandidates,
  isMasteryConfirmed,
  selectNextAdaptiveAction,
  updateAdaptiveState,
  validateLLMAdaptiveRecommendation
} from "@/lib/adaptiveLearning";
import { prerequisiteGradesForGrade } from "@/data/ccssCoherenceMap";
import { buildPlacementBlueprint, seedStatesFromPlacement } from "@/lib/diagnosticPlacement";
import type { PlacementProbe, PlacementResponse } from "@/lib/diagnosticPlacement";
import {
  boundedLLMNumber,
  buildLLMProviderRequestBody,
  extractLLMProviderFinishReason,
  extractLLMProviderReply,
  extractLLMProviderUsage,
  readLLMProviderConfig,
  type LLMProviderMessage
} from "@/lib/server/llmProvider";
import {
  evaluateAiCapabilityRateLimit,
  maxClassAiTutorPerStudentHourLimit,
  maxClassAiTutorPerStudentMinuteLimit,
  minClassAiTutorPerStudentHourLimit,
  minClassAiTutorPerStudentMinuteLimit,
  type AiCapability,
  type AiCapabilityRateLimitDecision,
  type AiCapabilityRateLimitRule,
  type AiGovernanceAuditAction
} from "@/lib/server/aiGovernance";
import {
  aiTutorDatabaseContextResult as aiTutorDatabaseContextResultFromAiGovernancePersistence,
  aiTutorDatabaseContextSubject as aiTutorDatabaseContextSubjectFromAiGovernancePersistence,
  aiTutorContextScopeAccess as aiTutorContextScopeAccessFromAiGovernancePersistence,
  aiTutorLessonContextInput as aiTutorLessonContextInputFromAiGovernancePersistence,
  aiTutorRecentAttemptContextInputs as aiTutorRecentAttemptContextInputsFromAiGovernancePersistence,
  aiTutorRecentMessageContextInputs as aiTutorRecentMessageContextInputsFromAiGovernancePersistence,
  aiTutorRecentMistakeContextInputs as aiTutorRecentMistakeContextInputsFromAiGovernancePersistence,
  aiTutorRequestedCurriculumContext as aiTutorRequestedCurriculumContextFromAiGovernancePersistence,
  aiTutorRequestedDatabaseRecords as aiTutorRequestedDatabaseRecordsFromAiGovernancePersistence,
  aiTutorRequestedScopeSet as aiTutorRequestedScopeSetFromAiGovernancePersistence,
  aiTutorStudentDashboardScopeContext as aiTutorStudentDashboardScopeContextFromAiGovernancePersistence,
  aiTutorTeacherDashboardScopeContext as aiTutorTeacherDashboardScopeContextFromAiGovernancePersistence,
  aiTutorTeacherStudentProfileScopeContext as aiTutorTeacherStudentProfileScopeContextFromAiGovernancePersistence,
  aiGovernanceParentSafeDraftsForPilot as parentSafeDraftsForPilotFromAiGovernancePersistence,
  aiTutorAdaptiveEngineScopeContext as aiTutorAdaptiveEngineScopeContextFromAiGovernancePersistence,
  aiTutorCurrentQuestionContextLines as tutorCurrentQuestionContextLinesFromAiGovernancePersistence,
  aiTutorCurriculumPolicyLines as tutorCurriculumPolicyLinesFromAiGovernancePersistence,
  aiTutorDashboardSummaryLines as tutorDashboardSummaryLinesFromAiGovernancePersistence,
  aiTutorLessonProgressContextLines as tutorLessonProgressContextLinesFromAiGovernancePersistence,
  aiTutorRecentAttemptContextLines as tutorRecentAttemptContextLinesFromAiGovernancePersistence,
  aiTutorRecentMistakeContextLines as tutorRecentMistakeContextLinesFromAiGovernancePersistence,
  aiTutorRecentTutorMessageContextLines as tutorRecentTutorMessageContextLinesFromAiGovernancePersistence,
  aiGovernanceTeacherReviewQueueForPilot as teacherReviewQueueForPilotFromAiGovernancePersistence,
  createAiGovernancePilotPlatformLoopDataBuilder as pilotPlatformLoopDataBuilderFromAiGovernancePersistence,
  createAiGovernancePersistenceStore,
  mergeAiTutorScopeContextResult as mergeAiTutorScopeContextResultFromAiGovernancePersistence,
  normalizeClassAiTutorPolicyRecords as normalizeClassAiTutorPolicyRecordsFromAiGovernancePersistence,
  normalizeAiGovernanceAdaptiveRecommendationCacheRecords as normalizeAdaptiveRecommendationCacheRecordsFromAiGovernancePersistence,
  normalizeAiGovernanceEventRecords as normalizeAiGovernanceEventRecordsFromPersistence,
  normalizeAiGovernanceTutorMessageRecords as normalizeTutorMessageRecordsFromAiGovernancePersistence,
  normalizeAiGovernanceTutorUsageRecords as normalizeTutorUsageRecordsFromAiGovernancePersistence,
  type AITutorDatabaseContextOptions,
  type AITutorDatabaseContextResult,
  type AITutorDataScope,
  type AITutorMessageRecord as AiGovernanceTutorMessageRecord,
  type AITutorUsageRecord as AiGovernanceTutorUsageRecord,
  type ClassAiTutorPolicyRecord,
  type AiGovernancePersistenceDatabase
} from "@/lib/server/userStore/aiGovernancePersistence";
import { createAiGovernanceUserStore } from "@/lib/server/userStore/aiGovernanceStore";
import {
  authDemoAccountSeedLanguage as demoAccountSeedLanguageFromAuthSessionPersistence,
  authDemoAccountSeedProfile as demoAccountSeedProfileFromAuthSessionPersistence,
  authBootstrapAdminInput as bootstrapAdminInputFromAuthSessionPersistence,
  authBootstrapAdminNeedsSync as bootstrapAdminNeedsSyncFromAuthSessionPersistence,
  authCurriculumProfileFromRecord as profileForRecordFromAuthSessionPersistence,
  authCurriculumProfileForClass as curriculumProfileForClassFromAuthSessionPersistence,
  authCurriculumProfileForUser as curriculumProfileForUserFromAuthSessionPersistence,
  authFixedExampleAccountScopeForUserId as fixedExampleAccountScopeForUserIdFromAuthSessionPersistence,
  authFixedExampleAccountLocksSelectedGrade as fixedExampleAccountLocksSelectedGradeFromAuthSessionPersistence,
  authInternalExampleAccountSeedForUserId as internalExampleAccountSeedForUserIdFromAuthSessionPersistence,
  authSelectedGradeForSettingsUpdate as selectedGradeForSettingsUpdateFromAuthSessionPersistence,
  authPasswordMatches as passwordMatchesFromAuthSessionPersistence,
  authUserIsDisabled as userIsDisabledFromAuthSessionPersistence,
  authStudentProfileFor as studentProfileForFromAuthSessionPersistence,
  cleanAuthStudentProfileName as cleanStudentProfileNameFromAuthSessionPersistence,
  authenticatedLoginResultFromAuthDatabase as authenticatedLoginResultFromAuthDatabaseFromAuthSessionPersistence,
  authenticatedUserFromAuthDatabase as authenticatedUserFromAuthDatabaseFromAuthSessionPersistence,
  authenticatedUserFromAuthRecords as authenticatedUserFromAuthRecordsFromAuthSessionPersistence,
  authenticatedUserForAuthHotRows,
  authenticatedUserForAuthHotRowsAsync,
  authPasswordMatchesAsync as authPasswordMatchesAsyncFromAuthSessionPersistence,
  applyAuthFixedExampleAccountScope as applyFixedExampleAccountScopeFromAuthSessionPersistence,
  createAuthSessionHotTableTestHooks as createAuthHotTableTestHooksFromAuthSessionPersistence,
  createAuthSessionPersistenceStore,
  defaultAuthUserSettingsRecord as defaultSettingsFromAuthSessionPersistence,
  defaultAuthStudentAvatarId as defaultStudentAvatarIdFromAuthSessionPersistence,
  hashAuthPassword as hashPasswordFromAuthSessionPersistence,
  hashAuthPasswordResetToken as hashPasswordResetTokenFromAuthSessionPersistence,
  isLikelyAuthEmail as isLikelyEmailFromAuthSessionPersistence,
  isValidAuthStudentAvatarId as isValidStudentAvatarIdFromAuthSessionPersistence,
  normalizeAuthEmail as normalizeEmailFromAuthSessionPersistence,
  normalizeAuthPasswordResetTokenRecords as normalizePasswordResetTokenRecordsFromAuthSessionPersistence,
  normalizeAuthUserRecord as normalizeUserRecordFromAuthSessionPersistence,
  normalizeAuthUserSettingsRecords as normalizeUserSettingsRecordsFromAuthSessionPersistence,
  normalizeAuthStudentProfileRecord as normalizeStudentProfileRecordFromAuthSessionPersistence,
  normalizeAuthStudentAvatarImageDataUrl as normalizeStudentAvatarImageDataUrlFromAuthSessionPersistence,
  normalizeAuthUsername as normalizeUsernameFromAuthSessionPersistence,
  overlayAuthSessionDatabaseWithHotAuthRows,
  projectedPasswordResetTokenRecord as projectedPasswordResetTokenRecordFromAuthSessionPersistence,
  projectedStudentProfileRecord as projectedStudentProfileRecordFromAuthSessionPersistence,
  projectedUserRecord as projectedUserRecordFromAuthSessionPersistence,
  projectedUserSettingsRecord as projectedUserSettingsRecordFromAuthSessionPersistence,
  authStorageSeedExampleAccountSeeds as storageSeedExampleAccountSeedsFromAuthSessionPersistence,
  authStorageFreeExampleAccountRecords as storageFreeExampleAccountRecordsFromAuthSessionPersistence,
  authStorageFreeExampleDatabase as storageFreeExampleDatabaseFromAuthSessionPersistence,
  authStorageFreeExampleAuthenticatedUser as storageFreeExampleAuthenticatedUserFromAuthSessionPersistence,
  type AuthStudentSelectedGradePolicy,
  type AuthDemoAccountSeed,
  type AuthHotRows,
  type AuthSessionPersistenceDatabase,
  authDemoRecordsNeedSync as demoRecordsNeedSyncFromAuthSessionPersistence,
  syncAuthDemoAccounts as syncDemoAccountsFromAuthSessionPersistence,
  syncAuthBootstrapAdmin as syncBootstrapAdminFromAuthSessionPersistence
} from "@/lib/server/userStore/authSessionPersistence";
import {
  createAbortableAuthAdmissionSlot,
  mapAuthAdmissionJoinedRow,
  runCancellableAuthAdmissionQuery,
  type AuthAdmissionJoinedRow
} from "@/lib/server/userStore/authAdmissionPersistence";
import {
  runCancellableAiTutorAdmissionQuery,
  runAiTutorPolicyAdmissionQuery,
  type AiTutorPolicyAdmissionRow
} from "@/lib/server/userStore/aiTutorPolicyAdmissionPersistence";
import {
  aiTutorJournalRecordsFromValue,
  createAiTutorPersistenceLane,
  mergeAiTutorJournalRecords
} from "@/lib/server/userStore/aiTutorJournalPersistence";
import {
  createAiTutorAdmissionConnectionPrimer,
  runAbortBoundedAiTutorPostgresOperation
} from "@/lib/server/userStore/aiTutorAdmissionConnectionPrimer";
import {
  addAuthSchoolMembershipRecord as addSchoolMembershipFromAuthProvisioning,
  createAuthProvisioningPersistenceStore,
  createAuthTemporaryPassword as createTemporaryPasswordFromAuthProvisioning,
  normalizeAuthProvisioningBatchRecord as normalizeProvisioningBatchRecordFromAuthProvisioning,
  normalizeAuthProvisioningClassCode as normalizeClassCodeFromAuthProvisioning,
  normalizeAuthProvisioningRowAction as normalizeProvisioningRowActionFromAuthProvisioning,
  normalizeAuthProvisioningRowResultRecord as normalizeProvisioningRowResultRecordFromAuthProvisioning,
  normalizeAuthProvisioningRowStatus as normalizeProvisioningRowStatusFromAuthProvisioning,
  normalizeAuthProvisioningSchoolCode as normalizeSchoolCodeFromAuthProvisioning,
  normalizeAuthProvisioningSchoolRecord as normalizeSchoolRecordFromAuthProvisioning,
  normalizeAuthProvisioningSchoolMembershipRecord as normalizeSchoolMembershipRecordFromAuthProvisioning,
  normalizeAuthProvisioningTotals as normalizeProvisioningTotalsFromAuthProvisioning,
  type AuthProvisioningPersistenceDatabase
} from "@/lib/server/userStore/authProvisioningPersistence";
import {
  authAdminStorageHotAuthSourceCounts as hotAuthSourceCountsFromAuthAdminStoragePersistence,
  authAdminStorageHotAuthPasswordResetTokenRows as hotAuthPasswordResetTokenRowsFromAuthAdminStoragePersistence,
  authAdminStorageHotAuthRowsFromDatabase as hotAuthRowsFromDatabaseFromAuthAdminStoragePersistence,
  authAdminStorageHotAuthStudentProfileRows as hotAuthStudentProfileRowsFromAuthAdminStoragePersistence,
  authAdminStorageHotAuthUserRows as hotAuthUserRowsFromAuthAdminStoragePersistence,
  authAdminStorageHotAuthUserSettingRows as hotAuthUserSettingRowsFromAuthAdminStoragePersistence,
  buildAuthAdminStorageHotAuthDataLayerSummary as buildHotAuthDataLayerSummaryFromAuthAdminStoragePersistence,
  buildUnavailableAuthAdminStorageHotAuthReadinessSnapshot as unavailableHotAuthReadinessSnapshotFromAuthAdminStoragePersistence,
  createAuthAdminStoragePersistenceStore,
  type AuthAdminStorageHotAuthCounts,
  type AuthAdminStoragePersistenceDatabase
} from "@/lib/server/userStore/authAdminStoragePersistence";
import { createAuthUserStore } from "@/lib/server/userStore/authStore";
import {
  createLearnerProfilePersistenceStore,
  normalizeLearnerProfileRecord as normalizeLearnerProfileRecordFromLearnerProfilePersistence,
  type LearnerProfilePersistenceDatabase
} from "@/lib/server/userStore/learnerProfilePersistence";
import {
  canViewNovaLensRun as canViewNovaLensRunFromNovaLensPersistence,
  createNovaLensPersistenceStore,
  defaultNovaLensPolicyRecord as defaultNovaLensPolicyRecordFromNovaLensPersistence,
  normalizeNovaLensPolicyEventRecords as normalizeNovaLensPolicyEventRecordsFromNovaLensPersistence,
  normalizeNovaLensPolicyRecord as normalizeNovaLensPolicyRecordFromNovaLensPersistence,
  normalizeNovaLensRunRecord as normalizeNovaLensRunRecordFromNovaLensPersistence,
  novaLensRunNeedsPersistenceSync as novaLensRunNeedsPersistenceSyncFromNovaLensPersistence,
  type NovaLensPersistenceDatabase
} from "@/lib/server/userStore/novaLensPersistence";
import {
  createAiTutorTranscriptAccessPersistenceStore,
  normalizeAiTutorTranscriptAccessRecords as normalizeAiTutorTranscriptAccessRecordsFromPersistence,
  type AITutorTranscriptAccessRecord,
  type AITutorTranscriptAccessPersistenceDatabase
} from "@/lib/server/userStore/aiTutorTranscriptAccessPersistence";
import {
  createContentSafetyPersistenceStore,
  normalizeContentSafetyFlagRecords as normalizeContentSafetyFlagRecordsFromPersistence,
  type ContentSafetyFlagRecord,
  type ContentSafetyPersistenceDatabase
} from "@/lib/server/userStore/contentSafetyPersistence";
import {
  canUseParentArea as canUseParentAreaFromParentAccess,
  createParentAccessPersistenceStore,
  guardianInvitationRecordsNeedPersistenceSync as guardianInvitationRecordsNeedPersistenceSyncFromParentAccess,
  isValidGuardianLinkStatus as isValidGuardianLinkStatusFromParentAccess,
  normalizeGuardianInvitationRecords as normalizeGuardianInvitationRecordsFromParentAccess,
  normalizeGuardianLinkStatus as normalizeGuardianLinkStatusFromParentAccess,
  normalizeGuardianRelationship as normalizeGuardianRelationshipFromParentAccess,
  normalizeParentAccessGuardianLinkRecord as normalizeGuardianLinkRecordFromParentAccess,
  normalizeParentAccessGuardianLinkRecords as normalizeGuardianLinkRecordsFromParentAccess,
  parentAccessSeedGuardianLinks as seedGuardianLinksFromParentAccess,
  toGuardianLink as toGuardianLinkFromParentAccess,
  type GuardianInvitationRecord,
  type ParentAccessPersistenceDatabase
} from "@/lib/server/userStore/parentAccessPersistence";
import {
  createParentNoticePersistenceStore,
  parentSafeDraftForReviewLesson as parentSafeDraftForReviewLessonFromParentNotice,
  parentSafeTeacherDraftFromNotice as parentSafeTeacherDraftFromNoticeFromParentNotice,
  type ParentNoticePersistenceDatabase
} from "@/lib/server/userStore/parentNoticePersistence";
import {
  createParentMessagePersistenceStore,
  isValidParentMessageCategory as isValidParentMessageCategoryFromParentMessage,
  normalizeParentMessageCategory as normalizeParentMessageCategoryFromParentMessage,
  type ParentMessagePersistenceDatabase
} from "@/lib/server/userStore/parentMessagePersistence";
import {
  createParentPostgresScopedMutationAdapter,
  type ParentPostgresClient
} from "@/lib/server/userStore/parentPostgresScopedMutations";
import {
  createParentReportPersistenceStore,
  parentReportsForStudent as parentReportsForStudentFromParentReport,
  type ParentReportPersistenceDatabase
} from "@/lib/server/userStore/parentReportPersistence";
import {
  buildParentWeeklyActivity as buildParentWeeklyActivityFromParentFoundation,
  createParentChildSummaryBuilder as createParentChildSummaryBuilderFromParentFoundation,
  createParentFoundationPersistenceStore,
  parentAssignmentItemsForStudent as parentAssignmentItemsForStudentFromParentFoundation,
  parentChildSummariesFor as parentChildSummariesForFromParentFoundation,
  parentTopicIdsForStudent as parentTopicIdsForStudentFromParentFoundation,
  teacherClassesForStudent as teacherClassesForStudentFromParentFoundation,
  type ParentFoundationPersistenceDatabase,
  type ParentFoundationUserRecord
} from "@/lib/server/userStore/parentFoundationPersistence";
import { scopeParentPostgresCollections } from "@/lib/server/userStore/parentPostgresScopedCollections";
import { createParentUserStore } from "@/lib/server/userStore/parentStore";
import {
  completeStudentActivityMatchingAssignments as completeMatchingAssignmentsFromStudentActivityPersistence,
  createStudentActivityPersistenceStore,
  durationFallbackSeconds as durationFallbackSecondsFromStudentActivityPersistence,
  eventRecordToAnalyticsEvent as eventRecordToAnalyticsEventFromStudentActivityPersistence,
  hasRecordedDuration as hasRecordedDurationFromStudentActivityPersistence,
  isDurationlessStudyEvent as isDurationlessStudyEventFromStudentActivityPersistence,
  latestStudentActivityAt as latestStudentActivityAtFromStudentActivity,
  normalizeAdaptiveSkillStateRecords as normalizeAdaptiveSkillStateRecordsFromStudentActivityPersistence,
  normalizeStudentActivityAttemptRecords as normalizeAttemptRecordsFromStudentActivityPersistence,
  normalizeStudentActivityLessonProgressRecords as normalizeLessonProgressRecordsFromStudentActivityPersistence,
  normalizeStudentActivityMistakeRecords as normalizeMistakeRecordsFromStudentActivityPersistence,
  studentActivityAdaptiveSkillStateFromRecord as adaptiveSkillStateFromRecordFromStudentActivityPersistence,
  studentActivityAdaptiveSkillStateToRecord as adaptiveSkillStateToRecordFromStudentActivityPersistence,
  studentActivityAccountCreatedAt,
  studentActivityEmptyLessonProgressRecords as emptyLessonProgressRecordsFromStudentActivityPersistence,
  studentActivityLessonForTopic as lessonForTopicFromStudentActivity,
  studentActivityLessonProgressFor as lessonProgressForFromStudentActivity,
  studentActivityLessonSummaryForDatabase as lessonSummaryForFromStudentActivity,
  studentActivityLocalizedTopicTitleForRecord as localizedTopicTitleForRecordFromStudentActivity,
  studentActivityQuestionRecordForId as questionForIdFromStudentActivity,
  studentActivitySeedLessonProgressRecords as seedLessonProgressRecordsFromStudentActivityPersistence,
  studentActivityDashboardDataForDatabase as dashboardDataForStudentActivityDatabase,
  studentActivityProgressDataForDatabase as progressDataForStudentActivityDatabase,
  studentActivityUpdateLessonProgressFromAttempts as updateLessonProgressFromAttemptsFromStudentActivity,
  studentActivityToMistakeBookItem as toMistakeBookItemFromStudentActivity,
  studentActivityToPublicQuestion as toPublicQuestionFromStudentActivity,
  studentActivityTopicLabelForQuestion as topicLabelForFromStudentActivity,
  studentActivityTopicRecordForId as topicRecordForIdFromStudentActivity,
  secondsToDisplayMinutes as secondsToDisplayMinutesFromStudentActivityPersistence,
  studentAverageMastery as studentAverageMasteryFromStudentActivity,
  studentActivityMediaObjectUrlFromKey as mediaObjectUrlFromKeyFromStudentActivityPersistence,
  studentActivityNormalizeStoredMediaObjectKey as normalizeStoredMediaObjectKeyFromStudentActivityPersistence,
  type StudentActivityPersistenceDatabase,
  type StudentActivityUpdateLessonProgressInput,
  withoutUntouchedStudentActivityLessonProgressRecords
} from "@/lib/server/userStore/studentActivityPersistence";
import { createStudentActivityUserStore } from "@/lib/server/userStore/studentActivityStore";
import {
  buildGamificationSummaryForDatabase as buildGamificationSummaryForDatabaseFromPersistence,
  buildTeacherGamificationDataForUser,
  createGamificationSummaryPersistenceStore,
  type GamificationSummaryPersistenceDatabase
} from "@/lib/server/userStore/gamificationSummaryPersistence";
import {
  createGamificationCampaignPersistenceStore,
  type GamificationCampaignPersistenceDatabase
} from "@/lib/server/userStore/gamificationCampaignPersistence";
import {
  awardLessonCompletionReward,
  awardMistakeReviewReward,
  awardVisualizationCompletionReward,
  createGamificationRewardRedemptionPersistenceStore,
  maybeAwardLearningStreakReward,
  maybeAwardPracticeAccuracyReward,
  rewardSummaryForStudent as rewardSummaryForStudentFromPersistence,
  teacherRewardDashboardSummary as teacherRewardDashboardSummaryFromPersistence,
  type GamificationRewardRedemptionPersistenceDatabase
} from "@/lib/server/userStore/gamificationRewardRedemptionPersistence";
import {
  createGamificationGamePersistenceStore,
  type GamificationGamePersistenceDatabase
} from "@/lib/server/userStore/gamificationGamePersistence";
import {
  createGamificationIslandPersistenceStore,
  normalizePracticeIslandStarRecords,
  type PracticeIslandPersistenceDatabase,
  type PracticeIslandStarPersistenceRecord
} from "@/lib/server/userStore/gamificationIslandPersistence";
import {
  createDolphinLeapPersistenceStore,
  normalizeDolphinLeapRecords,
  type DolphinLeapPersistenceDatabase,
  type DolphinLeapPersistenceRecord
} from "@/lib/server/userStore/dolphinLeapPersistence";
import { createPracticeGameRewardsStore } from "@/lib/server/userStore/practiceGameRewardsPersistence";
import {
  createGamificationCollectionsPersistenceStore,
  normalizeAdventureRelicRecords,
  normalizeFishingDexRecords,
  type AdventureRelicPersistenceRecord,
  type FishingDexPersistenceRecord,
  type GameCollectionsPersistenceDatabase
} from "@/lib/server/userStore/gamificationCollectionsPersistence";
import {
  isValidGamificationEventSource,
  isValidGamificationEventStatus,
  isValidRewardCampaignStatus,
  isValidRewardCatalogCategory,
  isValidRewardPointReason,
  isValidRewardRedemptionStatus as isValidRewardRedemptionStatusFromGamificationSeedRecords,
  normalizeGamificationEventRecords as normalizeGamificationEventRecordsFromGamificationSeedRecords,
  normalizeRewardCatalogRecord as normalizeRewardCatalogRecordFromGamificationSeedRecords,
  normalizeRewardCatalogRecords as normalizeRewardCatalogRecordsFromGamificationSeedRecords,
  normalizeRewardCampaignRecords as normalizeRewardCampaignRecordsFromGamificationSeedRecords,
  normalizeRewardPointLedgerRecords as normalizeRewardPointLedgerRecordsFromGamificationSeedRecords,
  normalizeRewardRedemptionRecords as normalizeRewardRedemptionRecordsFromGamificationSeedRecords,
  rewardCatalogPointCostsNeedSync,
  seedGamificationEventRecords as seedGamificationEventRecordsFromGamificationSeedRecords,
  seedRewardCampaignRecords as seedRewardCampaignRecordsFromGamificationSeedRecords,
  seedRewardCatalogRecords,
  seedRewardPointLedgerRecords as seedRewardPointLedgerRecordsFromGamificationSeedRecords,
  seedRewardRedemptionRecords as seedRewardRedemptionRecordsFromGamificationSeedRecords
} from "@/lib/server/userStore/gamificationSeedRecords";
import { createGamificationUserStore } from "@/lib/server/userStore/gamificationStore";
import {
  teacherReportPreviewToCsv as teacherReportPreviewToCsvFromTeacherOps,
  teacherReportPreviewToPdf as teacherReportPreviewToPdfFromTeacherOps
} from "@/lib/server/userStore/teacherOpsReportExport";
import { createTeacherOpsUserStore } from "@/lib/server/userStore/teacherOpsStore";
import {
  createTeacherOpsReportPersistenceStore,
  normalizeTeacherOpsReportCollections as normalizeTeacherReportCollectionsFromTeacherOpsReport,
  teacherOpsReportAverage as averageFromTeacherOpsReport,
  teacherOpsReportClassStudentPairs as teacherClassStudentPairsFromTeacherOpsReport,
  teacherOpsSeedTeacherReportRecords as seedTeacherReportsFromTeacherOpsReport,
  type TeacherOpsReportPersistenceDatabase
} from "@/lib/server/userStore/teacherOpsReportPersistence";
import {
  createTeacherOpsAnalyticsDataBuilder,
  createTeacherOpsDashboardDataBuilder,
  createTeacherOpsOperationsPersistenceStore,
  teacherCanMutateOperationsClass as teacherCanMutateOperationsClassFromTeacherOpsOperations,
  teacherOperationClassRecordsFor as teacherOperationClassRecordsForFromTeacherOpsOperations,
  teacherOpsMergeAnalyticsRecordsBy as mergeTeacherAnalyticsRecordsByFromTeacherOpsOperations,
  teacherOpsOperationsTimestampOf as timestampOfFromTeacherOpsOperations,
  teacherOpsOverlayAnalyticsHotActivityRows as overlayTeacherAnalyticsHotActivityRowsFromTeacherOpsOperations,
  teacherOpsUpsertAnalyticsLessonProgressFromAttempts as upsertTeacherAnalyticsLessonProgressFromAttemptsFromTeacherOpsOperations,
  type TeacherOpsOperationsPersistenceDatabase
} from "@/lib/server/userStore/teacherOpsOperationsPersistence";
import {
  createTeacherOpsForumPersistenceStore,
  normalizeTeacherOpsForumCollections as normalizeForumCollectionsFromTeacherOpsForum,
  teacherOpsSeedForumThreadRecords as seedForumThreadRecordsFromTeacherOpsForum,
  type TeacherOpsForumPersistenceDatabase
} from "@/lib/server/userStore/teacherOpsForumPersistence";
import {
  createTeacherOpsTermArchivePersistenceStore,
  toTeacherOpsTermArchive as toTermArchiveFromTeacherOpsTermArchive,
  type TeacherOpsTermArchivePersistenceDatabase
} from "@/lib/server/userStore/teacherOpsTermArchivePersistence";
import {
  createTeacherOpsMasteryTargetPersistenceStore,
  normalizeTeacherMasteryTargetRecords as normalizeTeacherMasteryTargetRecordsFromTeacherOpsMasteryTarget,
  toTeacherOpsStudentMasteryTarget as toTeacherStudentMasteryTargetFromTeacherOpsMasteryTarget,
  type TeacherOpsMasteryTargetPersistenceDatabase
} from "@/lib/server/userStore/teacherOpsMasteryTargetPersistence";
import {
  createAccommodationsPersistenceStore,
  normalizeStudentAccommodationsRecords,
  type AccommodationsPersistenceDatabase,
  type StudentAccommodationsRecord
} from "@/lib/server/userStore/accommodationsPersistence";
import {
  createTeacherOpsStudentGroupPersistenceStore,
  listTeacherStudentGroupsForClass as listTeacherStudentGroupsForClassFromTeacherOpsStudentGroup,
  normalizeTeacherStudentGroupRecords as normalizeTeacherStudentGroupRecordsFromTeacherOpsStudentGroup,
  type TeacherOpsStudentGroupPersistenceDatabase,
  type TeacherOpsStudentGroupRecord
} from "@/lib/server/userStore/teacherOpsStudentGroupPersistence";
import {
  createTeacherOpsLearningPathPersistenceStore,
  listTeacherLearningPathsForClass as listTeacherLearningPathsForClassFromTeacherOpsLearningPath,
  normalizeLearningPathProgressRecords as normalizeLearningPathProgressRecordsFromTeacherOpsLearningPath,
  normalizeTeacherLearningPathRecords as normalizeTeacherLearningPathRecordsFromTeacherOpsLearningPath,
  type TeacherOpsLearningPathPersistenceDatabase,
  type TeacherOpsLearningPathProgressRecord,
  type TeacherOpsLearningPathRecord
} from "@/lib/server/userStore/teacherOpsLearningPathPersistence";
import {
  createTeacherOpsStudentProfilePersistenceStore,
  type TeacherOpsStudentProfilePersistenceDatabase
} from "@/lib/server/userStore/teacherOpsStudentProfilePersistence";
import {
  createTeacherOpsClassCollaboratorPersistenceStore,
  teacherOpsClassCollaboratorsForClass as collaboratorsForClassFromTeacherOpsClassCollaborator,
  type TeacherOpsClassCollaboratorPersistenceDatabase
} from "@/lib/server/userStore/teacherOpsClassCollaboratorPersistence";
import {
  createTeacherOpsPrepTeamPersistenceStore,
  toTeacherOpsPrepTeam as toPrepTeamFromTeacherOpsPrepTeam,
  type TeacherOpsPrepTeamPersistenceDatabase
} from "@/lib/server/userStore/teacherOpsPrepTeamPersistence";
import {
  createTeacherOpsReminderPersistenceStore,
  teacherOpsMissingWorkItemsForClasses as missingWorkItemsForClassesFromTeacherOpsReminder,
  toTeacherOpsReminderRun as toTeacherReminderRunFromTeacherOpsReminder,
  type TeacherOpsReminderPersistenceDatabase
} from "@/lib/server/userStore/teacherOpsReminderPersistence";
import {
  createTeacherOpsRosterProfilePersistenceStore,
  teacherOpsRosterProfilesForClass as rosterProfilesForClassFromTeacherOpsRosterProfile,
  type TeacherOpsRosterProfilePersistenceDatabase
} from "@/lib/server/userStore/teacherOpsRosterProfilePersistence";
import {
  createTeacherOpsRosterImportPersistenceStore,
  type TeacherOpsRosterImportPersistenceDatabase
} from "@/lib/server/userStore/teacherOpsRosterImportPersistence";
import {
  createTeacherOpsFoundationPersistenceStore,
  teacherOpsCanUseTeacherArea as canUseTeacherAreaFromTeacherOpsFoundation,
  teacherCanAccessClass as teacherCanAccessClassFromTeacherOpsFoundation,
  teacherClassRecordsFor as teacherClassRecordsForFromTeacherOpsFoundation,
  teacherOpsProjectionArray as projectionArrayFromTeacherOpsFoundation,
  teacherOpsProjectedClassesFromRecords as teacherClassesFromProjectedRecordsFromTeacherOpsFoundation,
  teacherOpsTeacherDisplayName as teacherDisplayNameFromTeacherOpsFoundation,
  type TeacherOpsFoundationPersistenceDatabase
} from "@/lib/server/userStore/teacherOpsFoundationPersistence";
import {
  createTeacherOpsAssignmentPersistenceStore,
  isTeacherOpsSubmissionComplete as isSubmissionCompleteFromTeacherOpsAssignment,
  normalizeTeacherOpsAssignmentCollections as normalizeAssignmentCollectionsFromTeacherOpsAssignment,
  normalizeTeacherOpsAssignmentGradingRunRecord as normalizeAssignmentGradingRunRecordFromTeacherOpsAssignment,
  normalizeTeacherOpsAssignmentSubmissionAttemptRecord as normalizeAssignmentSubmissionAttemptRecordFromTeacherOpsAssignment,
  normalizeTeacherOpsAssignmentTeacherReviewRecord as normalizeAssignmentTeacherReviewRecordFromTeacherOpsAssignment,
  teacherOpsAssignmentSubmissionCounts as assignmentSubmissionCountsFromTeacherOpsAssignment,
  teacherOpsDeletedAssignmentIdSet as deletedAssignmentIdSetFromTeacherOpsAssignment,
  teacherOpsDeletedAssignmentSubmissionIdSet as deletedAssignmentSubmissionIdSetFromTeacherOpsAssignment,
  teacherOpsSeedAssignmentRecords as seedAssignmentsFromTeacherOpsAssignment,
  teacherOpsSeedSubmissionRecords as seedSubmissionsFromTeacherOpsAssignment,
  latestTeacherOpsAssignmentReviewRecord as latestTeacherReviewRecordFromTeacherOpsAssignment,
  teacherOpsSubmissionNeedsCorrectionReview as needsCorrectionReviewFromTeacherOpsAssignment,
  teacherOpsSubmissionNeedsTeacherGrading as needsTeacherGradingFromTeacherOpsAssignment,
  toTeacherOpsAssignment as toAssignmentFromTeacherOpsAssignment,
  toTeacherOpsAssignmentGradingRun as toAssignmentGradingRunFromTeacherOpsAssignment,
  toTeacherOpsAssignmentSubmission as toSubmissionFromTeacherOpsAssignment,
  toTeacherOpsAssignmentSubmissionAttempt as toAssignmentSubmissionAttemptFromTeacherOpsAssignment,
  toTeacherOpsAssignmentTeacherReview as toAssignmentTeacherReviewFromTeacherOpsAssignment,
  type TeacherOpsAssignmentPersistenceDatabase
} from "@/lib/server/userStore/teacherOpsAssignmentPersistence";
import {
  createTeacherOpsClassPersistenceStore,
  ensureTeacherOpsClassStudentWorkRecords as ensureClassStudentWorkRecordsFromTeacherOpsClass,
  normalizeTeacherOpsClassCollections as normalizeTeacherClassCollectionsFromTeacherOpsClass,
  teacherOpsClassRiskTagsForStudent as riskTagsForStudentFromTeacherOpsClass,
  teacherOpsSeedClassEnrollmentRecords as seedClassEnrollmentsFromTeacherOpsClass,
  teacherOpsSeedTeacherClassRecords as seedTeacherClassesFromTeacherOpsClass,
  teacherOpsClassStudentSummary as classStudentSummaryFromTeacherOpsClass,
  teacherOpsClassTopicIdsForClass as topicIdsForClassFromTeacherOpsClass,
  teacherOpsTeacherStudentIdsForClass as teacherStudentIdsForClassFromTeacherOpsClass,
  toTeacherOpsClassEnrollment as toClassEnrollmentFromTeacherOpsClass,
  toTeacherOpsClass as toTeacherClassFromTeacherOpsClass,
  type TeacherOpsClassPersistenceDatabase
} from "@/lib/server/userStore/teacherOpsClassPersistence";
import {
  createTeacherOpsClassroomWorkSamplePersistenceStore,
  normalizeClassroomWorkSampleStatus as normalizeClassroomWorkSampleStatusFromTeacherOpsClassroomWorkSample,
  normalizeTeacherOpsClassroomWorkSampleRecord as normalizeClassroomWorkSampleRecordFromTeacherOpsClassroomWorkSample,
  type TeacherOpsClassroomWorkSamplePersistenceDatabase
} from "@/lib/server/userStore/teacherOpsClassroomWorkSamplePersistence";
import {
  createTeacherOpsLiveSessionPersistenceStore,
  defaultTeacherOpsLivePromptOptions as defaultLivePromptOptionsFromTeacherOpsLiveSession,
  defaultTeacherOpsLiveToolStateRecordForSession as defaultToolStateRecordForSessionFromTeacherOpsLiveSession,
  defaultTeacherOpsMathWorkbenchState as defaultMathWorkbenchStateFromTeacherOpsLiveSession,
  defaultTeacherOpsRandomCallState as defaultRandomCallStateFromTeacherOpsLiveSession,
  defaultTeacherOpsScreenSyncState as defaultScreenSyncStateFromTeacherOpsLiveSession,
  generateTeacherOpsLiveJoinCode as generateLiveJoinCodeFromTeacherOpsLiveSession,
  normalizeAttendanceStatus as normalizeAttendanceStatusFromTeacherOpsLiveSession,
  normalizeTeacherOpsLiveSessionCollections as normalizeTeacherLiveSessionCollectionsFromTeacherOpsLiveSession,
  teacherOpsClassroomLiveSessionFromTeacherSession as classroomLiveSessionFromTeacherOpsLiveSession,
  teacherOpsEnsureLiveToolStateRecord as ensureLiveToolStateRecordFromTeacherOpsLiveSession,
  teacherOpsLivePromptFromRecord as livePromptFromTeacherOpsLiveSession,
  teacherOpsLiveResponseSummaryForPrompt as liveResponseSummaryFromTeacherOpsLiveSession,
  teacherOpsSeedTeacherLivePromptRecords as seedTeacherLivePromptsFromTeacherOpsLiveSession,
  teacherOpsSeedTeacherLiveResponseRecords as seedTeacherLiveResponsesFromTeacherOpsLiveSession,
  teacherOpsSeedTeacherLiveSessionRecords as seedTeacherLiveSessionsFromTeacherOpsLiveSession,
  teacherOpsTeacherLiveSessionFromRecord as teacherLiveSessionFromTeacherOpsLiveSession,
  teacherOpsTimerForClient as timerForClientFromTeacherOpsLiveSession,
  normalizeTeacherOpsLiveAttendanceEntry as normalizeAttendanceEntryFromTeacherOpsLiveSession,
  normalizeTeacherOpsWhiteboardStroke as normalizeWhiteboardStrokeFromTeacherOpsLiveSession,
  normalizeTeacherOpsLiveToolStateRecord as normalizeTeacherLiveToolStateRecordFromTeacherOpsLiveSession,
  normalizeTeacherLiveEventType as normalizeTeacherLiveEventTypeFromTeacherOpsLiveSession,
  normalizeTeacherLiveToolType as normalizeTeacherLiveToolTypeFromTeacherOpsLiveSession,
  teacherOpsClassroomWorkSamplesForSession as classroomWorkSamplesForSessionFromTeacherOpsLiveSession,
  teacherOpsLiveStudentIdsForClass as liveStudentIdsForClassFromTeacherOpsLiveSession,
  teacherOpsLiveStudentNameFor as liveStudentNameFromTeacherOpsLiveSession,
  type TeacherOpsLiveSessionPersistenceDatabase
} from "@/lib/server/userStore/teacherOpsLiveSessionPersistence";
import {
  createTeacherOpsSubmissionPersistenceStore,
  normalizeTeacherOpsAssignmentOcrResult as normalizeAssignmentOcrResultFromTeacherOpsSubmission,
  teacherOpsDeterministicAssignmentGradingRun as deterministicAssignmentGradingRunFromTeacherOpsSubmission,
  teacherOpsParseAssignmentGradingJson as parseAssignmentGradingJsonFromTeacherOpsSubmission,
  teacherOpsVisibleAttemptText as visibleAttemptTextFromTeacherOpsSubmission,
  type TeacherOpsSubmissionPersistenceDatabase
} from "@/lib/server/userStore/teacherOpsSubmissionPersistence";
import {
  createTeacherOpsInboxPersistenceStore,
  teacherOpsInboxCurriculumProfileForThread as curriculumProfileForThreadFromTeacherOpsInbox,
  teacherOpsInboxMessagesFor as teacherMessagesForFromTeacherOpsInbox,
  normalizeTeacherOpsInboxCollections as normalizeTeacherInboxCollectionsFromTeacherOpsInbox,
  teacherOpsSeedTeacherMessageEntryRecords as seedTeacherMessageEntriesFromTeacherOpsInbox,
  teacherOpsSeedTeacherMessageRecords as seedTeacherMessagesFromTeacherOpsInbox,
  toTeacherOpsMessageEntry as toTeacherMessageEntryFromTeacherOpsInbox,
  toTeacherOpsMessage as toTeacherMessageFromTeacherOpsInbox,
  type TeacherOpsInboxPersistenceDatabase
} from "@/lib/server/userStore/teacherOpsInboxPersistence";
import {
  createTeacherOpsLessonKitPersistenceStore,
  isValidTeacherLessonKitStatus as isValidTeacherLessonKitStatusFromTeacherOpsLessonKit,
  normalizeTeacherOpsLessonKitRecord as normalizeTeacherLessonKitRecordFromTeacherOpsLessonKit,
  normalizeTeacherOpsLessonKitSections as normalizeLessonKitSectionsFromTeacherOpsLessonKit,
  teacherOpsIsMainlandLessonKitTopic as isMainlandLessonKitTopicFromTeacherOpsLessonKit,
  teacherOpsLessonKitTopicOptionFor as topicOptionForFromTeacherOpsLessonKit,
  teacherOpsMainlandLessonKitTopicOptions as mainlandLessonKitTopicOptionsFromTeacherOpsLessonKit,
  type TeacherOpsLessonKitPersistenceDatabase
} from "@/lib/server/userStore/teacherOpsLessonKitPersistence";
import {
  createTeacherOpsNoticeRecord as createNoticeRecordFromTeacherOpsNotice,
  createTeacherOpsNoticePersistenceStore,
  isValidTeacherNoticeSourceKind as isValidTeacherNoticeSourceKindFromTeacherOpsNotice,
  normalizeTeacherOpsNoticeRecord as normalizeTeacherNoticeRecordFromTeacherOpsNotice,
  normalizeTeacherNoticeSourceKind as normalizeTeacherNoticeSourceKindFromTeacherOpsNotice,
  toTeacherOpsNotice as toTeacherNoticeFromTeacherOpsNotice,
  type TeacherOpsNoticePersistenceDatabase
} from "@/lib/server/userStore/teacherOpsNoticePersistence";
import { deliverTeacherNoticeEmail } from "@/lib/server/teacherNoticeEmailDelivery";
import {
  attestTeacherNoticeEmailOutboxPostgresCatalog,
  attestTeacherNoticeEmailOutboxSqliteSchema,
  createContinuousTeacherNoticeEmailOutboxReadiness,
  createTeacherNoticeEmailOutboxWorker,
  isTeacherNoticeEmailOutboxIdentifier,
  isTeacherNoticeEmailOutboxProviderMessageId,
  isTeacherNoticeEmailOutboxRfc3339Timestamp,
  prepareTeacherNoticeEmailPublication,
  resolveTeacherNoticeEmailOutboxRecovery,
  runTeacherNoticeEmailOutboxAtomicMigration,
  runTeacherNoticeEmailOutboxAttestedTransaction,
  runTeacherNoticeEmailOutboxStorageAttestedTransaction,
  teacherNoticeEmailOutboxCutoffMs,
  teacherNoticeEmailOutboxDeadlineHasAnyTime,
  teacherNoticeEmailOutboxDeadlineHasClaimReserve,
  teacherNoticeEmailOutboxDeadlineStatementTimeoutMs,
  teacherNoticeEmailOutboxInvalidQuarantineLimit,
  teacherNoticeEmailOutboxLeaseMs,
  teacherNoticeEmailOutboxMaxAttempts,
  teacherNoticeEmailOutboxPostgresAdvisoryKey,
  teacherNoticeEmailOutboxProviderMappingAdvisoryPrefix,
  teacherNoticeEmailOutboxPostgresTransactionSettings,
  teacherNoticeEmailOutboxPostgresSchemaStatements,
  teacherNoticeEmailOutboxWebhookPostgresAdvisoryKey,
  teacherNoticeEmailOutboxPiiRetentionMs,
  teacherNoticeEmailOutboxSqliteNoContactReleaseSql,
  teacherNoticeEmailOutboxSqliteSchema,
  teacherNoticeEmailOutboxTerminalRetention,
  teacherNoticeEmailOutboxTombstoneRetentionMs,
  TeacherNoticeEmailOutboxDeadlineError,
  validateTeacherNoticeEmailOutboxCompletion,
  validateTeacherNoticeEmailOutboxClaim,
  validateTeacherNoticeEmailOutboxRow,
  type TeacherNoticeEmailOutboxClaim,
  type TeacherNoticeEmailOutboxCompletion,
  type TeacherNoticeEmailOutboxDeadline,
  type TeacherNoticeEmailOutboxRow
} from "@/lib/server/userStore/teacherNoticeEmailOutboxPersistence";
import {
  attestTeacherNoticeEmailCronHeartbeatSqliteSchema,
  migrateTeacherNoticeEmailCronHeartbeatPostgresSchema,
  migrateTeacherNoticeEmailCronHeartbeatSqliteSchema,
  recordTeacherNoticeEmailCronHeartbeatFailedPostgres,
  recordTeacherNoticeEmailCronHeartbeatFailedSqlite,
  recordTeacherNoticeEmailCronHeartbeatStartedPostgres,
  recordTeacherNoticeEmailCronHeartbeatStartedSqlite,
  recordTeacherNoticeEmailCronHeartbeatSucceededPostgres,
  recordTeacherNoticeEmailCronHeartbeatSucceededSqlite,
  type TeacherNoticeEmailCronHeartbeatIdentity
} from "@/lib/server/userStore/teacherNoticeEmailCronHeartbeatPersistence";
import {
  createTeacherOpsResourcePersistenceStore,
  normalizeTeacherOpsResourceCollections as normalizeTeachingResourceCollectionsFromTeacherOpsResource,
  safeUploadFileName as safeUploadFileNameFromTeacherOpsResource,
  teacherOpsSeedTeachingResourceRecords as seedTeachingResourcesFromTeacherOpsResource,
  toTeacherOpsTeachingResource as toTeachingResourceFromTeacherOpsResource,
  type TeacherOpsResourcePersistenceDatabase
} from "@/lib/server/userStore/teacherOpsResourcePersistence";
import {
  createTeacherOpsAssessmentPersistenceStore,
  isValidTeacherReviewLessonStatus as isValidTeacherReviewLessonStatusFromTeacherOpsAssessment,
  teacherOpsAssessmentAnalysisItems as assessmentAnalysisItemsFromTeacherOpsAssessment,
  teacherOpsAssessmentPaperSectionsForRecord as assessmentPaperSectionsFromTeacherOpsAssessment,
  teacherOpsAssessmentSubmittedCount as assessmentSubmittedCountFromTeacherOpsAssessment,
  teacherOpsSeedAssessmentRecords as seedAssessmentsFromTeacherOpsAssessment,
  teacherOpsSeedAssessmentSubmissionRecords as seedAssessmentSubmissionsFromTeacherOpsAssessment,
  toTeacherOpsAssessment as toAssessmentFromTeacherOpsAssessment,
  normalizeTeacherOpsAssessmentCollections as normalizeAssessmentCollectionsFromTeacherOpsAssessment,
  normalizeTeacherOpsReviewLessonRecord as normalizeTeacherReviewLessonRecordFromTeacherOpsAssessment,
  type TeacherOpsAssessmentPersistenceDatabase
} from "@/lib/server/userStore/teacherOpsAssessmentPersistence";
import {
  mediaObjectAccessUrl,
  mediaObjectReferenceFromUnknown,
  type StoredMediaObjectReference
} from "@/lib/server/mediaObjectStore";
import { maybeEnrichTeacherReviewLessonPlanWithLLM } from "@/lib/server/teacherReviewLessonLLM";
import { classProviderRegion, storedUserProviderRegion, trustedTutorProviderHistory } from "@/lib/server/aiProviderPolicyContext";
import { combineProviderPolicyRegions, fetchCompanyAllowedProvider, providerPolicyRegionFromProfile, type ProviderPolicyRegion } from "@/lib/aiProviderCompanyPolicy";
import { readRegionScopedGeneralProviderConfig } from "@/lib/server/regionScopedProviders";
import {
  buildDeterministicTeacherLessonKitSections,
  buildTeacherLessonKitLLMPrompt,
  parseTeacherLessonKitSectionsFromLLM,
  type TeacherLessonKitGenerationContext,
  type TeacherLessonKitGenerationQuestion
} from "@/lib/teacherLessonKitGenerator";
import {
  buildTeacherReviewLessonDraft,
  renderTeacherReviewLessonMarkdown
} from "@/lib/teacherReviewLesson";
import { renderTeacherReviewLessonPptx } from "@/lib/teacherReviewLessonPptx";
import { questionAnswerMatches } from "@/lib/server/answerGrading";
import {
  ensurePostgresStudentActivityTables,
  useSharedPostgresStudentActivityClient,
  readLearningEventsFastForUsers
} from "@/lib/server/practiceAttemptStore";
import { getWeComNotificationSummary, sendWeComGroupNotification } from "@/lib/server/wecomNotifications";
import type {
  AdaptiveLearningCandidate,
  AdaptiveLearningDecision,
  AdaptiveEngineErrorKind,
  AdaptiveLLMRecommendation,
  AdaptiveLLMStatus,
  AdaptiveSkillSummary,
  AdaptiveSkillState,
  Assignment,
  AssignmentContentType,
  AssignmentGradingRun,
  AssignmentGradingRunStatus,
  AssignmentStatus,
  AssignmentOcrProvider,
  AssignmentSubmissionAttempt,
  AssignmentSubmissionAttemptKind,
  AssignmentSubmissionInputType,
  AssignmentSubmissionOcrResult,
  AssignmentTeacherReview,
  AssignmentTeacherReviewAction,
  Assessment,
  AssessmentAnalysisSettings,
  AssessmentManualQuestion,
  AssessmentPaperSection,
  AssessmentSourceType,
  AssessmentStatus,
  AssessmentSubmissionAnswer,
  AssessmentSubmissionStatus,
  AssessmentType,
  ClassroomWorkSample,
  ClassroomWorkSampleStatus,
  ClassroomLiveSession,
  ClassEnrollment,
  ClassAiTutorPolicy,
  CurriculumProfile,
  CurriculumRegion,
  CurriculumTrack,
  DashboardData,
  Difficulty,
  GamificationEventSource,
  GamificationEventStatus,
  GamificationSummary,
  GradeId,
  Language,
  LearnerProfile,
  LearnerProfileOnboardingStatus,
  LearnerStartSetupAnswers,
  LearningAnalyticsEvent,
  LearningAnalyticsSummary,
  LessonBlock,
  LessonBlockType,
  LessonDetail,
  LessonEntryTarget,
  LessonSummary,
  LocalizedText,
  MistakeBookItem,
  NovaLensAction,
  NovaLensPolicyEvent,
  NovaLensRunStatus,
  NovaLensSurface,
  GuardianLink,
  GuardianLinkStatus,
  GuardianRelationship,
  ParentChildSummary,
  ParentFoundationData,
  ParentMessageCategory,
  ParentNoticeData,
  ParentReportData,
  PrepTeam,
  PrepTeamShare,
  PrepTeamShareKind,
  ProvisioningRowAction,
  ProvisioningRowStatus,
  ProvisioningRowType,
  ProvisioningTotals,
  ProgressData,
  PublicQuestion,
  QuestionAsset,
  QuestionDiagram,
  QuestionType,
  RewardCatalogCategory,
  RewardCampaignStatus,
  RewardPointReason,
  RewardRedemptionStatus,
  RoadmapData,
  School,
  SchoolMembership,
  SchoolMembershipRole,
  WeeklyActivity,
  StudentSession,
  StudentAssessmentDetailData,
  Submission,
  SubmissionStatus,
  StudentMessagesData,
  StudentMessageThread,
  TeacherAnalyticsData,
  TeacherAnalyticsFrequentMistake,
  TeacherAnalyticsInterventionGroup,
  TeacherAnalyticsStudentRisk,
  TeacherAnalyticsTopicCell,
  TeacherAnalyticsTrendPoint,
  TeacherClass,
  TeacherClassDetailData,
  TeacherClassStudentSummary,
  TeacherClassTopicOption,
  TeacherDashboardData,
  TeacherFoundationData,
  TeacherGamificationData,
  TeacherGradebookData,
  TeacherInboxData,
  TeacherInboxThread,
  TeacherInterventionAction,
  TeacherClassCollaborator,
  TeacherClassCollaboratorRole,
  TeacherLessonKit,
  TeacherLessonKitCreateData,
  TeacherLessonKitListData,
  TeacherLessonKitReviewStatus,
  TeacherLessonKitSection,
  TeacherLessonKitSectionQuestion,
  TeacherLessonKitSource,
  TeacherLessonKitStatus,
  BuzzerRound,
  MathWorkbenchState,
  TeacherLiveData,
  TeacherLiveAttendanceEntry,
  TeacherLiveEvent,
  TeacherLivePromptOption,
  TeacherLivePromptType,
  TeacherLiveProjectionState,
  TeacherLiveRandomCallState,
  TeacherLiveSession,
  TeacherLiveSessionStatus,
  TeacherLiveScreenSyncState,
  TeacherLiveToolType,
  TeamScoreState,
  TimerState,
  WhiteboardStroke,
  TeacherMessageAttachment,
  TeacherMessage,
  TeacherMessagePriority,
  TeacherMessageSenderRole,
  TeacherMessageStatus,
  TeacherNotice,
  TeacherNoticeAudience,
  TeacherNoticeDeliveryAttempt,
  TeacherNoticeDeliveryStatus,
  TeacherNoticeRecipient,
  TeacherNoticeRecipientStatus,
  TeacherNoticeSourceKind,
  TeacherNoticeStatus,
  TeacherOperationsData,
  TeacherReminderPolicy,
  TeacherReminderRun,
  TeacherReminderThreshold,
  TeacherReport,
  TeacherReportLanguage,
  TeacherReportPreview,
  TeacherReportsData,
  TeacherReportTarget,
  TeacherReportType,
  TeacherAssignmentDetailData,
  TeacherAssessmentCreateData,
  TeacherAssessmentDetailData,
  TeacherAssessmentListData,
  TeacherReviewLessonBoardColumn,
  TeacherReviewLessonDetailData,
  TeacherReviewLessonIndividualGroup,
  TeacherReviewLessonItem,
  TeacherReviewLessonPlan,
  TeacherReviewLessonPracticeQuestion,
  TeacherReviewLessonSlide,
  TeacherReviewLessonSource,
  ParentalConsentRecord,
  SchoolProvisioningAuthorizationRecord,
  TeacherReviewLessonStatus,
  TeacherStudentProfileData,
  TeacherStudentRiskTag,
  TeacherResourceLibraryData,
  TermArchive,
  TeachingResource,
  TeachingResourceType,
  TextbookPublisher,
  StudentAssignmentItem,
  StudentAvatarId,
  ThemeMode,
  KnowledgeComponent,
  Topic,
  TopicStatus
} from "@/types";

export type {
  AuthAdminStorageExportTenantSummary as AdminStorageExportTenantSummary,
  AuthAdminStorageExportUserSummary as AdminStorageExportUserSummary
} from "@/lib/server/userStore/authAdminStoragePersistence";

export type UserRole = "student" | "teacher" | "parent" | "admin";

export type UserRecord = {
  id: string;
  username: string;
  normalized_username: string;
  email?: string;
  normalized_email?: string;
  password_hash: string;
  password_salt: string;
  school_id?: string;
  password_must_change?: boolean;
  session_revision: number;
  disabled_at: string | null;
  role: UserRole;
  created_at: string;
  /** Guardian permission captured at student registration. Absent for adults. */
  parental_consent?: ParentalConsentRecord;
  /** School permission recorded before an administrator's student batch. */
  school_authorization?: SchoolProvisioningAuthorizationRecord;
};

export type AuthIdentityRecord = {
  provider: "google";
  provider_subject: string;
  user_id: string;
  email_at_link: string;
  created_at: string;
  last_login_at: string;
};

export type StudentProfileRecord = {
  user_id: string;
  name: string;
  grade: GradeId;
  curriculum_track?: CurriculumTrack;
  curriculum_region?: CurriculumRegion;
  textbook_publisher?: TextbookPublisher;
  parent_invite_code?: string;
  avatar_id?: StudentAvatarId;
  avatar_image_data_url?: string;
  avatar_media_object_key?: string;
};

export type UserSettingsRecord = {
  user_id: string;
  language: Language;
  theme: ThemeMode;
  selected_grade: GradeId;
  updated_at: string;
};

type LearnerProfileRecord = {
  user_id: string;
  questionnaire_version: LearnerProfile["questionnaireVersion"];
  status: LearnerProfileOnboardingStatus;
  answers?: LearnerStartSetupAnswers;
  initialized_from: LearnerProfile["initializedFrom"];
  completed_at?: string;
  skipped_at?: string;
  updated_at: string;
};

export type GuardianLinkRecord = {
  id: string;
  parent_id: string;
  student_id: string;
  relationship: GuardianRelationship;
  status: GuardianLinkStatus;
  invite_code: string;
  created_by: string;
  created_at: string;
  updated_at: string;
};

export type PasswordResetTokenRecord = {
  id: string;
  user_id: string;
  token_hash: string;
  expires_at: string;
  used_at: string | null;
  created_at: string;
};

export type QuestionRecord = {
  id: string;
  curriculum_track: CurriculumTrack;
  curriculum_region?: CurriculumRegion;
  textbook_publisher?: TextbookPublisher;
  canonical_topic_id?: string;
  grade: GradeId;
  topic_id: string;
  topic_title_en?: string;
  topic_title_zh?: string;
  difficulty: Difficulty;
  type: QuestionType;
  prompt_en: string;
  prompt_zh: string;
  options: LocalizedText[] | null;
  answer: string;
  accepted_answers?: string[] | null;
  explanation_en: string;
  explanation_zh: string;
  diagram?: QuestionDiagram | null;
  question_assets?: QuestionAsset[] | null;
};

export type TopicRecord = {
  id: string;
  curriculum_track: CurriculumTrack;
  curriculum_region?: CurriculumRegion;
  textbook_publisher?: TextbookPublisher;
  canonical_topic_id?: string;
  grade: GradeId;
  course_id?: string;
  course_label_en?: string;
  course_label_zh?: string;
  course_label_zh_hans?: string;
  title_en: string;
  title_zh: string;
  description_en: string;
  description_zh: string;
  difficulty: Difficulty;
  minutes: number;
  sort_order: number;
};

export type LessonRecord = {
  slug: string;
  topic_id: string;
  canonical_topic_id?: string;
  curriculum_region?: CurriculumRegion;
  textbook_publisher?: TextbookPublisher;
  grade: GradeId;
  title_en: string;
  title_zh: string;
  description_en: string;
  description_zh: string;
  difficulty: Difficulty;
  estimated_minutes: number;
};

export type LessonBlockRecord = {
  id: string;
  lesson_slug: string;
  type: LessonBlockType;
  title_en: string;
  title_zh: string;
  content_en?: string;
  content_zh?: string;
  items?: LocalizedText[];
  visualization_config?: LessonBlock["visualizationConfig"];
  interactive_lesson_config?: LessonBlock["interactiveLessonConfig"];
  practice_question_ids?: string[];
  sort_order: number;
};

export type AttemptRecord = {
  id: string;
  user_id: string;
  question_id: string;
  selected_answer: string;
  is_correct: boolean;
  duration_seconds: number | null;
  created_at: string;
};

export type MistakeRecordRow = {
  user_id: string;
  question_id: string;
  last_selected_answer: string;
  correct_answer: string;
  wrong_attempts: number;
  first_wrong_at: string;
  last_attempt_at: string;
  mastered: boolean;
};

export type LessonProgressRecord = {
  user_id: string;
  topic_id: string;
  lesson_slug?: string;
  status: TopicStatus;
  mastery: number;
  started_at?: string | null;
  completed_at: string | null;
  duration_seconds?: number | null;
  checklist_state?: Record<string, boolean>;
  updated_at: string;
};

export type TeacherMasteryTargetRecord = {
  id: string;
  teacher_id: string;
  student_id: string;
  topic_id: string;
  mastery: number;
  note: string;
  updated_at: string;
  source_group_id?: string;
};

export type AdaptiveSkillStateRecord = {
  user_id: string;
  skill_id: string;
  p_mastery: number;
  attempt_count: number;
  correct_streak: number;
  wrong_streak: number;
  last_practiced_at: string | null;
  next_review_at: string | null;
  hint_count: number;
  misconception_tags: string[];
  updated_at: string;
};

export type AdaptiveRecommendationCacheRecord = {
  id: string;
  user_id: string;
  grade: GradeId;
  topic_id: string | null;
  candidate_signature: string;
  status: AdaptiveLLMStatus;
  selected_candidate_id: string | null;
  question_ids: string[];
  recommendation_json: AdaptiveLLMRecommendation | null;
  provider: string | null;
  model: string | null;
  prompt_tokens: number | null;
  completion_tokens: number | null;
  total_tokens: number | null;
  error: string | null;
  error_kind: AdaptiveEngineErrorKind | null;
  finish_reason: string | null;
  created_at: string;
  updated_at: string;
};

export type VisualizationEventRecord = {
  id: string;
  user_id: string;
  topic_id: string;
  source: string;
  created_at: string;
};

export type LearningEventRecord = {
  id: string;
  user_id: string;
  type: LearningAnalyticsEvent["type"];
  source: LearningAnalyticsEvent["source"];
  grade: GradeId;
  topic_id: string;
  question_id?: string;
  duration_seconds?: number;
  created_at: string;
};

export type LearningEventClearRecord = {
  user_id: string;
  cleared_at: string;
};

export type VisualizationSessionRecord = {
  user_id: string;
  module_id: string;
  topic_id: string;
  source: LearningAnalyticsEvent["source"];
  explored: boolean;
  completed_at: string | null;
  updated_at: string;
};

export type AITutorMessageRecord = {
  id: string;
  user_id: string;
  role: "student" | "tutor";
  content: string;
  context_json: Record<string, unknown> | null;
  created_at: string;
};

export type AITutorUsageRecord = {
  id: string;
  user_id: string;
  model: string;
  prompt_tokens: number | null;
  completion_tokens: number | null;
  total_tokens: number | null;
  error: string | null;
  created_at: string;
};

export type AIGovernanceEventRecord = {
  id: string;
  user_id: string;
  capability: AiCapability;
  action: AiGovernanceAuditAction;
  reason: string;
  metadata_json: Record<string, unknown> | null;
  created_at: string;
};

export type NovaLensRunRecord = {
  id: string;
  user_id: string;
  user_name: string;
  role: UserRole;
  surface: NovaLensSurface;
  action: NovaLensAction;
  status: NovaLensRunStatus;
  selected_text_preview: string;
  selected_text_hash: string;
  page: string;
  topic_id?: string;
  question_id?: string;
  lesson_slug?: string;
  block_id?: string;
  block_type?: string;
  policy_flags: string[];
  allowed_scopes: string[];
  denied_scopes: string[];
  model?: string;
  prompt_tokens: number | null;
  completion_tokens: number | null;
  total_tokens: number | null;
  latency_ms: number | null;
  created_at: string;
};

export type NovaLensPolicyRecord = {
  enabled: boolean;
  allowed_roles: UserRole[];
  enabled_surfaces: NovaLensSurface[];
  max_selection_length: number;
  retention_days: number;
  blocked_patterns: string[];
  updated_at: string;
  updated_by?: string;
};

export type NovaLensPolicyEventRecord = {
  id: string;
  actor_id: string;
  changed_fields: NovaLensPolicyEvent["changedFields"];
  previous_policy: NovaLensPolicyRecord;
  next_policy: NovaLensPolicyRecord;
  created_at: string;
};

export type TeacherClassRecord = {
  id: string;
  teacher_id: string;
  school_id?: string;
  class_code?: string;
  name: string;
  grade: GradeId;
  academic_year: string;
  description_en: string;
  description_zh: string;
  invite_code: string;
  created_at: string;
  updated_at: string;
};

export type ClassEnrollmentRecord = {
  id: string;
  class_id: string;
  student_id: string;
  joined_at: string;
};

export type ClassRosterProfileRecord = {
  enrollment_id: string;
  student_no?: string;
  seat_label?: string;
  seat_row?: number | null;
  seat_column?: number | null;
  display_order: number;
  updated_at: string;
};

export type SchoolRecord = {
  id: string;
  code: string;
  normalized_code: string;
  name: string;
  academic_year: string;
  contact_name?: string;
  contact_email?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
};

export type SchoolMembershipRecord = {
  id: string;
  school_id: string;
  user_id: string;
  role: SchoolMembershipRole;
  class_id?: string;
  created_at: string;
};

export type ProvisioningBatchRecord = {
  id: string;
  school_id: string;
  status: "created" | "failed";
  requested_by: string;
  totals: ProvisioningTotals;
  row_result_ids: string[];
  created_at: string;
  updated_at: string;
};

export type ProvisioningRowResultRecord = {
  id: string;
  batch_id?: string;
  type: ProvisioningRowType;
  row_index: number;
  status: ProvisioningRowStatus;
  action: ProvisioningRowAction;
  errors: string[];
  warnings: string[];
  school_id?: string;
  class_id?: string;
  user_id?: string;
  class_code?: string;
  username?: string;
  name?: string;
  role?: SchoolMembershipRole;
  temporary_password?: string;
};

export type AssignmentRecord = {
  id: string;
  class_id: string;
  title_en: string;
  title_zh: string;
  title_zh_hans?: string;
  description_en: string;
  description_zh: string;
  description_zh_hans?: string;
  content_type: AssignmentContentType;
  target_id?: string;
  status: AssignmentStatus;
  due_at: string | null;
  allow_retake: boolean;
  show_answers: boolean;
  count_towards_grade: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
};

export type SubmissionRecord = {
  id: string;
  assignment_id: string;
  student_id: string;
  status: SubmissionStatus;
  score: number | null;
  submitted_at: string | null;
  graded_at: string | null;
  feedback_en?: string;
  feedback_zh?: string;
  updated_at: string;
};

export type AssignmentSubmissionAttemptRecord = {
  id: string;
  submission_id: string;
  student_id: string;
  attempt_number: number;
  kind: AssignmentSubmissionAttemptKind;
  input_type: AssignmentSubmissionInputType;
  answer_text: string;
  image_data_url?: string;
  image_object_key?: string;
  image_file_name?: string;
  ocr_result: AssignmentSubmissionOcrResult | null;
  submitted_at: string;
};

export type AssignmentGradingRunRecord = {
  id: string;
  submission_id: string;
  attempt_id: string | null;
  status: AssignmentGradingRunStatus;
  provider: AssignmentOcrProvider | "llm" | "manual";
  model: string;
  suggested_score: number | null;
  confidence: number | null;
  feedback_en?: string;
  feedback_zh?: string;
  correction_request_en?: string;
  correction_request_zh?: string;
  error_code?: string;
  usage?: AssignmentGradingRun["usage"];
  created_at: string;
};

export type AssignmentTeacherReviewRecord = {
  id: string;
  submission_id: string;
  action: AssignmentTeacherReviewAction;
  final_score: number | null;
  feedback_en?: string;
  feedback_zh?: string;
  correction_request_en?: string;
  correction_request_zh?: string;
  correction_due_at: string | null;
  reviewed_by: string;
  created_at: string;
};

export type TeacherMessageRecord = {
  id: string;
  class_id?: string;
  student_id: string;
  teacher_id: string;
  guardian_id?: string;
  assignment_id?: string;
  topic_id?: string;
  report_id?: string;
  parent_category?: ParentMessageCategory;
  subject_en: string;
  subject_zh: string;
  latest_message: string;
  status: TeacherMessageStatus;
  priority: TeacherMessagePriority;
  starred: boolean;
  last_message_at: string;
  created_at: string;
  parent_idempotency_key_hash?: string;
  parent_idempotency_request_hash?: string;
};

export type TeacherMessageEntryRecord = {
  id: string;
  thread_id: string;
  sender_id: string;
  sender_role: TeacherMessageSenderRole;
  recipient_id: string;
  body: string;
  attachments: TeacherMessageAttachment[];
  created_at: string;
  parent_idempotency_key_hash?: string;
  parent_idempotency_request_hash?: string;
};

export type TeacherNoticeRecord = {
  id: string;
  teacher_id: string;
  class_id: string;
  audience: TeacherNoticeAudience;
  channel_id: string;
  channel_name: string;
  subject_en: string;
  subject_zh: string;
  body_en: string;
  body_zh: string;
  status: TeacherNoticeStatus;
  assignment_id?: string;
  source_kind?: TeacherNoticeSourceKind;
  source_id?: string;
  due_at: string | null;
  created_at: string;
  updated_at: string;
  sent_at: string | null;
};

export type TeacherNoticeRecipientRecord = {
  id: string;
  notice_id: string;
  student_id: string;
  guardian_id?: string;
  status: TeacherNoticeRecipientStatus;
  acknowledged_by?: string;
  acknowledged_at: string | null;
  created_at: string;
};

export type TeacherNoticeDeliveryAttemptRecord = {
  id: string;
  notice_id: string;
  channel_id: string;
  channel_name: string;
  status: TeacherNoticeDeliveryStatus;
  provider_message_id?: string;
  error_code?: string;
  error_message?: string;
  attempted_at: string;
  request_idempotency_key_hash?: string;
  request_idempotency_request_hash?: string;
  queued_by_id?: string;
  provider_contact_started_at?: string;
};

export type TeacherReminderRunRecord = {
  id: string;
  teacher_id: string;
  class_id: string;
  assignment_id: string;
  student_id: string;
  notice_id?: string;
  threshold: TeacherReminderThreshold;
  status: TeacherNoticeDeliveryStatus | "skipped";
  reason: string;
  created_at: string;
  request_idempotency_key_hash?: string;
  request_idempotency_request_hash?: string;
  request_next_cursor?: string | null;
};

export type TeachingResourceRecord = {
  id: string;
  title_en: string;
  title_zh: string;
  type: TeachingResourceType;
  file_name: string;
  file_type: string;
  mime_type: string;
  file_size_bytes: number;
  storage_path?: string;
  grade: GradeId;
  topic_id?: string;
  difficulty?: Difficulty;
  uploaded_by: string;
  created_at: string;
};

export type TeacherLessonKitRecord = {
  id: string;
  teacher_id: string;
  class_id: string;
  grade: GradeId;
  curriculum_region: "MAINLAND";
  textbook_publisher: TextbookPublisher;
  topic_id: string;
  topic_title_en: string;
  topic_title_zh: string;
  lesson_slug?: string;
  lesson_title_en: string;
  lesson_title_zh: string;
  chapter_title_en: string;
  chapter_title_zh: string;
  lesson_period: number;
  lesson_type: TeacherLessonKit["lessonType"];
  duration_minutes: number;
  status: TeacherLessonKitStatus;
  source: TeacherLessonKitSource;
  review_status: TeacherLessonKitReviewStatus;
  generation_notes_en: string;
  generation_notes_zh: string;
  sections: TeacherLessonKitSection[];
  published_resource_ids: string[];
  assignment_id?: string;
  assessment_id?: string;
  live_session_id?: string;
  created_at: string;
  updated_at: string;
  generated_at: string | null;
  reviewed_at: string | null;
  published_at: string | null;
};

export type TeacherReviewLessonRecord = {
  id: string;
  teacher_id: string;
  class_id: string;
  assessment_id: string;
  title_en: string;
  title_zh: string;
  language: Language;
  duration_minutes: number;
  status: TeacherReviewLessonStatus;
  source: TeacherReviewLessonSource;
  source_snapshot: TeacherReviewLessonPlan["sourceSnapshot"];
  objectives: LocalizedText[];
  timeline: TeacherReviewLessonPlan["timeline"];
  items: TeacherReviewLessonItem[];
  slides: TeacherReviewLessonSlide[];
  board_columns: TeacherReviewLessonBoardColumn[];
  variation_questions: TeacherReviewLessonPracticeQuestion[];
  remediation_questions: TeacherReviewLessonPracticeQuestion[];
  individual_groups: TeacherReviewLessonIndividualGroup[];
  generation_notes_en: string;
  generation_notes_zh: string;
  remediation_assessment_id?: string;
  created_at: string;
  updated_at: string;
  generated_at: string;
  reviewed_at: string | null;
};

export type TeacherClassCollaboratorRecord = {
  id: string;
  class_id: string;
  teacher_id: string;
  role: TeacherClassCollaboratorRole;
  status: "active" | "revoked";
  invited_by: string;
  created_at: string;
  updated_at: string;
};

export type PrepTeamRecord = {
  id: string;
  school_id?: string;
  name_en: string;
  name_zh: string;
  description_en: string;
  description_zh: string;
  grade?: GradeId;
  teacher_ids: string[];
  created_by: string;
  created_at: string;
  updated_at: string;
};

export type PrepTeamShareRecord = {
  id: string;
  prep_team_id: string;
  kind: PrepTeamShareKind;
  title_en: string;
  title_zh: string;
  target_id?: string;
  created_by: string;
  created_at: string;
};

export type AssessmentRecord = {
  assigned_student_ids?: string[];
  id: string;
  class_id: string;
  title_en: string;
  title_zh: string;
  type: AssessmentType;
  status: AssessmentStatus;
  source_type: AssessmentSourceType;
  source_resource_id?: string;
  analysis_settings?: AssessmentAnalysisSettings;
  exam_group_id?: string;
  exam_group_name_en?: string;
  exam_group_name_zh?: string;
  question_ids: string[];
  manual_questions: AssessmentManualQuestion[];
  paper_sections?: AssessmentPaperSection[];
  opens_at: string | null;
  closes_at: string | null;
  time_limit_minutes: number | null;
  max_attempts: number;
  randomize_question_order: boolean;
  show_answers_immediately: boolean;
  grade_weight: number;
  created_by: string;
  created_at: string;
  updated_at: string;
};

export type AssessmentSubmissionRecord = {
  id: string;
  assessment_id: string;
  student_id: string;
  status: AssessmentSubmissionStatus;
  attempt_number: number;
  score: number | null;
  max_score: number;
  submitted_at: string | null;
  graded_at: string | null;
  answers: AssessmentSubmissionAnswer[];
  updated_at: string;
};

export type TeacherReportRecord = {
  id: string;
  type: TeacherReportType;
  title_en: string;
  title_zh: string;
  class_id?: string;
  student_id?: string;
  generated_by: string;
  generated_at: string;
  summary_en: string;
  summary_zh: string;
  preview_json?: string;
};

export type TermArchiveRecord = {
  id: string;
  class_id: string;
  class_name: string;
  term_label: string;
  created_by: string;
  created_at: string;
  snapshot_json: string;
};

export type TeacherLiveSessionRecord = {
  id: string;
  class_id: string;
  teacher_id: string;
  status: TeacherLiveSessionStatus;
  title_en: string;
  title_zh: string;
  lesson_slug?: string;
  lesson_title_en: string;
  lesson_title_zh: string;
  topic_id?: string;
  topic_title_en?: string;
  topic_title_zh?: string;
  visualization_title_en: string;
  visualization_title_zh: string;
  join_code: string;
  current_prompt_id: string;
  lesson_kit_id?: string;
  started_at: string;
  ended_at: string | null;
  created_at: string;
  updated_at: string;
};

export type TeacherLivePromptRecord = {
  id: string;
  session_id: string;
  type: TeacherLivePromptType;
  question_en: string;
  question_zh: string;
  options: TeacherLivePromptOption[];
  correct_option_id?: string;
  created_at: string;
};

export type TeacherLiveResponseRecord = {
  id: string;
  session_id: string;
  prompt_id: string;
  student_id: string;
  answer: string;
  is_correct: boolean | null;
  submitted_at: string;
};

export type ClassroomWorkSampleRecord = {
  id: string;
  session_id: string;
  student_id: string;
  image_data_url?: string;
  image_object_key?: string;
  caption: string;
  status: ClassroomWorkSampleStatus;
  created_at: string;
  selected_at: string | null;
};

export type TeacherLiveToolStateRecord = {
  session_id: string;
  active_tool: TeacherLiveToolType;
  attendance: TeacherLiveAttendanceEntry[];
  random_call: TeacherLiveRandomCallState;
  buzzer: BuzzerRound;
  timer: TimerState;
  teams: TeamScoreState;
  projection: TeacherLiveProjectionState;
  screen_sync: TeacherLiveScreenSyncState;
  whiteboard_strokes: WhiteboardStroke[];
  math_workbench: MathWorkbenchState;
  events: TeacherLiveEvent[];
  updated_at: string;
};

export type RewardCatalogRecord = {
  id: string;
  name_en: string;
  name_zh: string;
  description_en: string;
  description_zh: string;
  category: RewardCatalogCategory;
  points_cost: number;
  available: boolean;
  accent: string;
  thumbnail_label: string;
  sort_order: number;
};

export type RewardPointLedgerRecord = {
  id: string;
  student_id: string;
  amount: number;
  reason: RewardPointReason;
  label_en: string;
  label_zh: string;
  note?: string;
  awarded_by?: string;
  redemption_id?: string;
  source_key?: string;
  created_at: string;
};

export type RewardRedemptionRecord = {
  id: string;
  student_id: string;
  item_id: string;
  points_cost: number;
  status: RewardRedemptionStatus;
  requested_at: string;
  decided_at: string | null;
  fulfilled_at: string | null;
  decided_by?: string;
  teacher_note?: string;
};

export type GamificationEventRecord = {
  id: string;
  student_id: string;
  xp: number;
  reward_points: number;
  source: GamificationEventSource;
  source_key: string;
  label_en: string;
  label_zh: string;
  status: GamificationEventStatus;
  anti_abuse_flags: string[];
  economy_version: string;
  campaign_id?: string;
  created_at: string;
};

export type RewardCampaignRecord = {
  id: string;
  teacher_id: string;
  class_id: string;
  title_en: string;
  title_zh: string;
  description_en: string;
  description_zh: string;
  status: RewardCampaignStatus;
  budget_points: number;
  awarded_points: number;
  quest_ids: string[];
  starts_at: string;
  ends_at: string;
  created_at: string;
  updated_at: string;
};

type ForumThreadRecord = ForumThread;
type ForumReportRecord = ForumReport;
type ForumAuditEventRecord = ForumAuditEvent;
type ForumNotificationRecord = ForumNotification;

type Database = {
  users: UserRecord[];
  auth_identities: AuthIdentityRecord[];
  student_profiles: StudentProfileRecord[];
  user_settings: UserSettingsRecord[];
  learner_profiles: LearnerProfileRecord[];
  schools: SchoolRecord[];
  school_memberships: SchoolMembershipRecord[];
  provisioning_batches: ProvisioningBatchRecord[];
  provisioning_row_results: ProvisioningRowResultRecord[];
  guardian_invitations: GuardianInvitationRecord[];
  guardian_links: GuardianLinkRecord[];
  password_reset_tokens: PasswordResetTokenRecord[];
  topics: TopicRecord[];
  lessons: LessonRecord[];
  lesson_blocks: LessonBlockRecord[];
  questions: QuestionRecord[];
  attempts: AttemptRecord[];
  mistakes: MistakeRecordRow[];
  lesson_progress: LessonProgressRecord[];
  teacher_mastery_targets: TeacherMasteryTargetRecord[];
  student_accommodations: StudentAccommodationsRecord[];
  teacher_student_groups: TeacherOpsStudentGroupRecord[];
  teacher_learning_paths: TeacherOpsLearningPathRecord[];
  learning_path_step_progress: TeacherOpsLearningPathProgressRecord[];
  adaptive_skill_state: AdaptiveSkillStateRecord[];
  adaptive_recommendation_cache: AdaptiveRecommendationCacheRecord[];
  visualization_events: VisualizationEventRecord[];
  learning_events: LearningEventRecord[];
  learning_event_clears: LearningEventClearRecord[];
  visualization_sessions: VisualizationSessionRecord[];
  ai_tutor_messages: AITutorMessageRecord[];
  ai_tutor_usage: AITutorUsageRecord[];
  ai_governance_events: AIGovernanceEventRecord[];
  content_safety_flags: ContentSafetyFlagRecord[];
  class_ai_tutor_policies: ClassAiTutorPolicyRecord[];
  nova_lens_runs: NovaLensRunRecord[];
  nova_lens_policy: NovaLensPolicyRecord;
  nova_lens_policy_events: NovaLensPolicyEventRecord[];
  ai_tutor_transcript_access_events: AITutorTranscriptAccessRecord[];
  teacher_classes: TeacherClassRecord[];
  class_enrollments: ClassEnrollmentRecord[];
  class_roster_profiles: ClassRosterProfileRecord[];
  assignments: AssignmentRecord[];
  deleted_assignment_ids: string[];
  submissions: SubmissionRecord[];
  assignment_submission_attempts: AssignmentSubmissionAttemptRecord[];
  assignment_grading_runs: AssignmentGradingRunRecord[];
  assignment_teacher_reviews: AssignmentTeacherReviewRecord[];
  teacher_messages: TeacherMessageRecord[];
  teacher_message_entries: TeacherMessageEntryRecord[];
  teacher_notices: TeacherNoticeRecord[];
  teacher_notice_recipients: TeacherNoticeRecipientRecord[];
  teacher_notice_delivery_attempts: TeacherNoticeDeliveryAttemptRecord[];
  teacher_reminder_runs: TeacherReminderRunRecord[];
  teaching_resources: TeachingResourceRecord[];
  teacher_lesson_kits: TeacherLessonKitRecord[];
  teacher_review_lessons: TeacherReviewLessonRecord[];
  teacher_class_collaborators: TeacherClassCollaboratorRecord[];
  prep_teams: PrepTeamRecord[];
  prep_team_shares: PrepTeamShareRecord[];
  assessments: AssessmentRecord[];
  assessment_submissions: AssessmentSubmissionRecord[];
  teacher_reports: TeacherReportRecord[];
  term_archives: TermArchiveRecord[];
  teacher_live_sessions: TeacherLiveSessionRecord[];
  teacher_live_prompts: TeacherLivePromptRecord[];
  teacher_live_responses: TeacherLiveResponseRecord[];
  classroom_work_samples: ClassroomWorkSampleRecord[];
  teacher_live_tool_states: TeacherLiveToolStateRecord[];
  reward_catalog: RewardCatalogRecord[];
  reward_point_ledger: RewardPointLedgerRecord[];
  reward_redemptions: RewardRedemptionRecord[];
  gamification_events: GamificationEventRecord[];
  practice_island_stars?: PracticeIslandStarPersistenceRecord[];
  fishing_dex?: FishingDexPersistenceRecord[];
  adventure_relics?: AdventureRelicPersistenceRecord[];
  dolphin_leap_progress?: DolphinLeapPersistenceRecord[];
  reward_campaigns: RewardCampaignRecord[];
  forum_threads: ForumThreadRecord[];
  forum_reports: ForumReportRecord[];
  forum_audit_events: ForumAuditEventRecord[];
  forum_notifications: ForumNotificationRecord[];
};

type DatabaseIndexes = {
  topicById: Map<string, TopicRecord>;
  questionById: Map<string, QuestionRecord>;
  lessonBySlug: Map<string, LessonRecord>;
  lessonByTopicId: Map<string, LessonRecord>;
  lessonsByCanonicalTopicId: Map<string, LessonRecord[]>;
  lessonBlocksBySlug: Map<string, LessonBlockRecord[]>;
  lessonProgressByUserTopicId: Map<string, LessonProgressRecord>;
  lessonProgressByUserSlug: Map<string, LessonProgressRecord>;
};

export type UserSettings = {
  language: Language;
  theme: ThemeMode;
  selectedGrade: GradeId;
};

export type AuthenticatedUser = {
  user: StudentSession;
  settings: UserSettings;
};

type AuthenticatedLoginResult = {
  status: "authenticated";
  session: AuthenticatedUser;
  sessionRevision: number;
  accountGeneration?: string;
  database?: Database;
};

type LoginAuthResult =
  | AuthenticatedLoginResult
  | { status: "invalid" }
  | {
      status: "requires-curriculum-track";
      role: StudentSession["role"];
      user: {
        id: string;
        name: string;
        username: string;
        grade: GradeId;
      };
    };

function defaultDbDirectory() {
  if (process.env.VERCEL || process.env.VERCEL_ENV) {
    return path.join(tmpdir(), "hk-math-lab");
  }

  return path.join(process.cwd(), ".local");
}

const configuredDbPath = process.env.HK_MATH_DB_PATH ? path.resolve(process.env.HK_MATH_DB_PATH) : null;
const configuredStorageProvider = process.env.HK_MATH_STORAGE_PROVIDER?.trim().toLowerCase();
const storageProvider = configuredStorageProvider === "postgres" ? "postgres" : "sqlite";
const postgresUrl = process.env.POSTGRES_URL?.trim() || null;
const configuredPostgresMaxConnections = Number.parseInt(process.env.POSTGRES_MAX_CONNECTIONS ?? "", 10);
const postgresMaxConnections = Number.isFinite(configuredPostgresMaxConnections)
  ? Math.min(10, Math.max(1, configuredPostgresMaxConnections))
  : 2;
const postgresGeneralMaxConnections = Math.min(postgresMaxConnections, 2);
// General (including one serialized journal writer) + isolated auth, policy, and
// rate admission connections. Governance handshake priming warms those existing
// one-slot pools and does not add another persistent connection.
const aiTutorPostgresWarmConnectionBudget = postgresGeneralMaxConnections + 3;
if (aiTutorPostgresWarmConnectionBudget > 5) {
  throw new Error("AI Tutor Postgres warm connection budget exceeds the reviewed maximum.");
}
const dbDirectory = configuredDbPath
  ? path.dirname(configuredDbPath)
  : path.resolve(process.env.HK_MATH_DB_DIR ?? defaultDbDirectory());
const dbPath = configuredDbPath ?? path.join(dbDirectory, "hk-math-db.sqlite");
const legacyJsonDbPath = path.join(dbDirectory, "hk-math-db.json");
const stateRecordId = "primary";
const stateTenantId = "platform";
const stateKind = "app-snapshot";
const schemaVersion = 1;
// Increment when the canonical hot-auth schema changes. Storage-readiness
// attestation has its own contract version below.
const hotAuthSchemaVersion = 4;
const hotAuthTableNames = [
  "auth_users",
  "auth_student_profiles",
  "auth_user_settings",
  "auth_password_reset_tokens"
] as const;
const postgresProjectionTableNames = [
  "projection_users",
  "projection_student_profiles",
  "projection_user_settings",
  "projection_topics",
  "projection_questions",
  "projection_attempts",
  "projection_mistake_book_items",
  "projection_learning_events",
  "projection_lesson_progress",
  "projection_visualization_events",
  "projection_visualization_sessions",
  "projection_school_memberships",
  "projection_teacher_classes",
  "projection_class_enrollments",
  "projection_class_ai_tutor_policies",
  "projection_assignments",
  "projection_submissions",
  "projection_assignment_teacher_reviews",
  "projection_teacher_messages",
  "projection_ai_tutor_messages",
  "ai_tutor_message_journal",
  "ai_tutor_usage_journal",
  "projection_reward_point_ledger",
  "projection_reward_redemptions",
  "projection_gamification_events"
] as const;
const hotAuthDataLayerSummary = () => buildHotAuthDataLayerSummaryFromAuthAdminStoragePersistence({
  readEnabled: postgresHotAuthTablesEnabled(),
  tables: hotAuthTableNames
});
const demoUserId = "student-peter";
const mainlandDemoUserId = "student-li-mainland";
const unitedStatesDemoUserId = "student-shirleen-us";
const demoTeacherId = "teacher-ms-chan";
const mainlandDemoTeacherId = "teacher-mainland-phoebe";
const unitedStatesDemoTeacherId = "teacher-scott-us";
const internalCaliforniaSuperStudentId = "student-jon-us-ca-super";
const internalCaliforniaSuperTeacherId = "teacher-rhi-us-ca-super";
const demoParentId = "parent-peter-family";
const displayedDemoPassword = "12345";

const canPersistStudentSelectedGrade: AuthStudentSelectedGradePolicy = ({
  curriculumProfile,
  grade,
  userId
}) =>
  userId === internalCaliforniaSuperStudentId &&
  curriculumProfile.region === "US" &&
  curriculumProfile.publisher === "US_CA_MATH" &&
  authGradeAllowedForCurriculumProfile(grade, curriculumProfile);

type DemoAccountSeed = AuthDemoAccountSeed;

const demoAccountSeeds: DemoAccountSeed[] = [
  {
    id: demoUserId,
    username: "HK Student Peter",
    email: "student.peter@example.edu.hk",
    role: "student",
    grade: "S4",
    curriculumTrack: "HK",
    avatarId: "delta"
  },
  {
    id: mainlandDemoUserId,
    username: "Student Peter",
    email: "student.ludwig@example.edu.cn",
    role: "student",
    grade: "S4",
    curriculumTrack: "MAINLAND_PEP_HIGH",
    avatarId: "delta"
  },
  {
    id: unitedStatesDemoUserId,
    username: "Student Shirleen",
    email: "student.shirleen@example.edu",
    role: "student",
    grade: "P1",
    curriculumTrack: "US_CA_MATH",
    avatarId: "pi"
  },
  {
    id: demoTeacherId,
    username: "HK Teacher Chan",
    email: "teacher.chan@example.edu.hk",
    role: "teacher",
    grade: "S4",
    curriculumTrack: "HK",
    avatarId: "sigma"
  },
  {
    id: mainlandDemoTeacherId,
    username: "Teacher Phoebe",
    email: "teacher.phoebe@example.edu.cn",
    role: "teacher",
    grade: "S4",
    curriculumTrack: "MAINLAND_PEP_HIGH",
    avatarId: "sigma"
  },
  {
    id: unitedStatesDemoTeacherId,
    username: "Teacher Scott",
    email: "teacher.scott@example.edu",
    role: "teacher",
    grade: "P1",
    curriculumTrack: "US_CA_MATH",
    avatarId: "sigma"
  },
  {
    id: demoParentId,
    username: "Peter's Parent",
    email: "parent.peter@example.edu.hk",
    role: "parent",
    grade: "S3",
    curriculumTrack: "HK",
    avatarId: "theta"
  }
];

const internalExampleAccountSeeds: DemoAccountSeed[] = [
  {
    id: internalCaliforniaSuperStudentId,
    username: "Student Jon",
    email: "student.jon.internal@example.edu",
    role: "student",
    grade: "P1",
    curriculumTrack: "US_CA_MATH",
    avatarId: "pi"
  },
  {
    id: internalCaliforniaSuperTeacherId,
    username: "Teacher Rhi",
    email: "teacher.rhi.internal@example.edu",
    role: "teacher",
    grade: "P1",
    curriculumTrack: "US_CA_MATH",
    avatarId: "sigma"
  }
];

const seededExampleAccountSeeds = [...demoAccountSeeds, ...internalExampleAccountSeeds] as const;

const storageSeedExampleAccountSeeds = () =>
  storageSeedExampleAccountSeedsFromAuthSessionPersistence({
    demoAccountSeeds,
    internalExampleAccountSeeds,
    shouldSeedDemoUser: shouldSeedDemoUser()
  });

const internalExampleAccountSeedForUserId = (userId: string) =>
  internalExampleAccountSeedForUserIdFromAuthSessionPersistence(internalExampleAccountSeeds, userId);

const fixedExampleAccountScopes: Record<string, { grade: GradeId; curriculumProfile: CurriculumProfile; language: Language }> = {
  [demoUserId]: {
    grade: "S4",
    curriculumProfile: { region: "HK", publisher: "HK_UNITED_PRIME_MIA" },
    language: "en"
  },
  [demoTeacherId]: {
    grade: "S4",
    curriculumProfile: { region: "HK", publisher: "HK_UNITED_PRIME_MIA" },
    language: "en"
  },
  [mainlandDemoUserId]: {
    grade: "S4",
    curriculumProfile: { region: "MAINLAND", publisher: "MAINLAND_PEP" },
    language: "zh-Hans"
  },
  [mainlandDemoTeacherId]: {
    grade: "S4",
    curriculumProfile: { region: "MAINLAND", publisher: "MAINLAND_PEP" },
    language: "zh-Hans"
  },
  [unitedStatesDemoUserId]: {
    grade: "P1",
    curriculumProfile: { region: "US", publisher: "US_CA_MATH" },
    language: "en"
  },
  [unitedStatesDemoTeacherId]: {
    grade: "P1",
    curriculumProfile: { region: "US", publisher: "US_CA_MATH" },
    language: "en"
  }
};

const fixedExampleAccountScopeForUserId = (userId: string) =>
  fixedExampleAccountScopeForUserIdFromAuthSessionPersistence(fixedExampleAccountScopes, userId);

const validGrades = validGradeSet;
const validLanguages = new Set<Language>(["en", "zh", "zh-Hans"]);
const validThemes = new Set<ThemeMode>(["dark", "light"]);
const validCurriculumTracks = validCurriculumTracksFromAvailability;
const defaultCurriculumTrack: CurriculumTrack = "HK";
const normalizeCurriculumTrack = normalizeCurriculumTrackFromAvailability;

const normalizeStoredMediaObjectKey = normalizeStoredMediaObjectKeyFromStudentActivityPersistence;
const mediaObjectUrlFromKey = mediaObjectUrlFromKeyFromStudentActivityPersistence;

const authGradeAllowedForCurriculumProfile = isGradeAllowedForCurriculumProfileFromAvailability;

const profileForRecord: (record: {
  curriculum_track?: unknown;
  curriculum_region?: unknown;
  textbook_publisher?: unknown;
}) => CurriculumProfile = profileForRecordFromAuthSessionPersistence;

const questionForId: (database: Database, questionId: string) => QuestionRecord | undefined =
  questionForIdFromStudentActivity as (database: Database, questionId: string) => QuestionRecord | undefined;

const topicRecordForId: (database: Database, topicId: string) => TopicRecord | undefined =
  topicRecordForIdFromStudentActivity as (database: Database, topicId: string) => TopicRecord | undefined;

const curriculumProfileForUser: (database: Database, userId?: string | null) => CurriculumProfile =
  curriculumProfileForUserFromAuthSessionPersistence as (database: Database, userId?: string | null) => CurriculumProfile;

const curriculumProfileForClass: (database: Database, teacherClass: TeacherClassRecord) => CurriculumProfile =
  curriculumProfileForClassFromAuthSessionPersistence as (database: Database, teacherClass: TeacherClassRecord) => CurriculumProfile;

const curriculumProfileForThread = (database: Database, thread: TeacherMessageRecord): CurriculumProfile =>
  curriculumProfileForThreadFromTeacherOpsInbox(database, thread, {
    curriculumProfileForClass: (sourceDatabase, teacherClass) =>
      curriculumProfileForClass(sourceDatabase as Database, teacherClass as TeacherClassRecord),
    curriculumProfileForUser: (sourceDatabase, userId) =>
      curriculumProfileForUser(sourceDatabase as Database, userId)
  });

const studentContentUnavailableForCurriculum = getContentUnavailableForCurriculumFromAvailability;
const studentAdaptiveContentUnavailableForCurriculum = getAdaptiveContentUnavailableForCurriculumFromAvailability;
const teacherResourceUploadDirectory = path.join(dbDirectory, "teacher-resources");
const dayMs = 24 * 60 * 60 * 1000;
const passwordResetTokenMaxAgeMs = 1000 * 60 * 30;

const math = (expression: string) => `\\(${expression}\\)`;

function answerLooksLikeMathExpression(value: string) {
  const trimmed = value.trim();
  if (!trimmed || /^[IVX]+$/i.test(trimmed)) return false;
  if (/^(mean|at the mean|known facts and target|shared quantities)$/i.test(trimmed)) return false;
  return (
    /[=^/()+\-,:°]|\\/.test(trimmed) ||
    /\d/.test(trimmed) ||
    /\b(?:sin|cos|tan|log|ln|sqrt|frac|theta|pi|P)\b/i.test(trimmed) ||
    /[θπ]/.test(trimmed)
  );
}

function formatWorkedExampleAnswer(answer: string) {
  return answerLooksLikeMathExpression(answer) ? math(answer) : answer;
}

function shouldSeedDemoUser() {
  return process.env.HK_MATH_ENABLE_DEMO_USER !== "false";
}

function getDemoPassword() {
  return displayedDemoPassword;
}

const emptyLessonProgressRecords = (userId: string, now: string): LessonProgressRecord[] =>
  emptyLessonProgressRecordsFromStudentActivityPersistence({
    userId,
    now,
    lessonSlugForTopic,
    seedTopics
  });

function seedQuestionRecords(): QuestionRecord[] {
  return seedQuestions.map((question) => {
    const profile = normalizeStoredCurriculumProfile({
      curriculumTrack: question.curriculumTrack ?? defaultCurriculumTrack,
      region: question.region ?? question.curriculumProfile?.region,
      publisher: question.publisher ?? question.curriculumProfile?.publisher
    });

    return {
      id: question.id,
      curriculum_track: question.curriculumTrack ?? curriculumTrackForProfile(profile),
      curriculum_region: profile.region,
      textbook_publisher: question.publisher
        ?? question.curriculumProfile?.publisher
        ?? (question.curriculumTrack === "MAINLAND_PEP_HIGH" ? profile.publisher : undefined),
      canonical_topic_id: question.canonicalTopicId ?? question.topicId,
      grade: question.grade,
      topic_id: question.topicId,
      topic_title_en: question.topic.en,
      topic_title_zh: question.topic.zh,
      difficulty: question.difficulty,
      type: question.type,
      prompt_en: question.prompt.en,
      prompt_zh: question.prompt.zh,
      options: question.options ?? null,
      answer: question.answer,
      accepted_answers: question.acceptedAnswers ?? null,
      explanation_en: question.explanation.en,
      explanation_zh: question.explanation.zh,
      diagram: question.diagram ?? null,
      question_assets: question.questionAssets ?? null
    };
  });
}

function isGeneratedCoverageQuestionRecord(question: QuestionRecord) {
  return (
    question.id.startsWith("coverage-") ||
    question.id.startsWith("pep-junior-candidate-") ||
    question.id.startsWith("pep-junior-v2-")
  );
}

function lessonSlugForTopic(topicId: string) {
  return topicId === "quadratic-patterns" ? "quadratic-functions" : topicId;
}

function curriculumProfileForSeedTopic(topic: Topic) {
  return normalizeStoredCurriculumProfile({
    curriculumTrack: topic.curriculumTrack ?? defaultCurriculumTrack,
    region: topic.region ?? topic.curriculumProfile?.region,
    publisher: topic.publisher ?? topic.curriculumProfile?.publisher
  });
}

function publisherForSeedTopic(topic: Topic): TextbookPublisher | undefined {
  return topic.publisher
    ?? topic.curriculumProfile?.publisher
    ?? (topic.curriculumTrack === "MAINLAND_PEP_HIGH" ? curriculumProfileForSeedTopic(topic).publisher : undefined);
}

function seedTopicRecords(): TopicRecord[] {
  return seedTopics.map((topic, index) => {
    const profile = curriculumProfileForSeedTopic(topic);
    return {
      id: topic.id,
      curriculum_track: topic.curriculumTrack ?? curriculumTrackForProfile(profile),
      curriculum_region: profile.region,
      textbook_publisher: publisherForSeedTopic(topic),
      canonical_topic_id: topic.canonicalTopicId ?? topic.id,
      grade: topic.grade,
      ...(topic.courseId && topic.courseLabel ? {
        course_id: topic.courseId,
        course_label_en: topic.courseLabel.en,
        course_label_zh: topic.courseLabel.zh,
        ...(topic.courseLabel.zhHans ? { course_label_zh_hans: topic.courseLabel.zhHans } : {})
      } : {}),
      title_en: topic.title.en,
      title_zh: topic.title.zh,
      description_en: topic.description.en,
      description_zh: topic.description.zh,
      difficulty: topic.difficulty,
      minutes: topic.minutes,
      sort_order: index
    };
  });
}

function shouldSeedLessonForTopic(topic: Topic) {
  if (topic.curriculumTrack === "US_CA_MATH") return productionLessonByTopicId.has(topic.id);
  return true;
}

function seedLessonRecords(): LessonRecord[] {
  return seedTopics.flatMap((topic) => {
    if (!shouldSeedLessonForTopic(topic)) return [];

    const isQuadratic = topic.id === "quadratic-patterns";
    const productionLesson = productionLessonByTopicId.get(topic.id);
    const profile = curriculumProfileForSeedTopic(topic);
    return [{
      slug: lessonSlugForTopic(topic.id),
      topic_id: topic.id,
      canonical_topic_id: topic.canonicalTopicId ?? topic.id,
      curriculum_region: profile.region,
      textbook_publisher: publisherForSeedTopic(topic),
      grade: topic.grade,
      title_en: productionLesson?.title.en ?? (isQuadratic
        ? "Quadratic Functions: Shape, Vertex, and Intercepts"
        : `${topic.title.en}: Concept, Model, and Practice`),
      title_zh: productionLesson?.title.zh ?? (isQuadratic
        ? "二次函數：形狀、頂點與截距"
        : `${topic.title.zh}：概念、模型與練習`),
      description_en: productionLesson?.description.en ?? (isQuadratic
        ? "Connect tables, graphs, vertex form, symmetry, and intercepts using a live function explorer."
        : `Build ${topic.title.en.toLowerCase()} through concept explanation, a visual model, worked examples, and practice feedback.`),
      description_zh: productionLesson?.description.zh ?? (isQuadratic
        ? "透過即時函數圖像工具，連繫數表、圖像、頂點式、對稱和截距。"
        : `透過概念講解、視覺模型、例題和練習回饋建立${topic.title.zh}能力。`),
      difficulty: topic.difficulty,
      estimated_minutes: productionLesson?.estimatedMinutes ?? topic.minutes
    }];
  });
}

function seedProductionLessonBlockRecords(
  topic: Topic,
  lessonSeed: ProductionLessonSeed,
  topicQuestions: string[]
): LessonBlockRecord[] {
  const slug = lessonSlugForTopic(topic.id);
  const practiceQuestionIds = lessonSeed.practiceQuestionIds ?? topicQuestions;
  const records: Omit<LessonBlockRecord, "sort_order">[] = [];
  let practiceAdded = false;

  function addPracticeBlock() {
    if (practiceAdded) return;
    records.push({
      id: `${slug}-practice`,
      lesson_slug: slug,
      type: "practice",
      title_en: "Practice checkpoint",
      title_zh: "練習檢查點",
      practice_question_ids: practiceQuestionIds
    });
    practiceAdded = true;
  }

  lessonSeed.blocks.forEach((block) => {
    if (block.type === "extension") addPracticeBlock();
    records.push({
      id: `${slug}-${block.idSuffix}`,
      lesson_slug: slug,
      type: block.type,
      title_en: block.title.en,
      title_zh: block.title.zh,
      content_en: block.content?.en,
      content_zh: block.content?.zh,
      items: block.items,
      visualization_config: block.visualizationConfig,
      interactive_lesson_config: block.interactiveLessonConfig
    });
  });

  addPracticeBlock();

  return records.map((record, sortOrder) => ({
    ...record,
    sort_order: sortOrder
  }));
}

function seedLessonBlockRecords(): LessonBlockRecord[] {
  const questionsByTopic = new Map<string, typeof seedQuestions>();
  for (const question of seedQuestions) {
    const topicId = question.topicId;
    const topicQuestions = questionsByTopic.get(topicId);
    if (topicQuestions) topicQuestions.push(question);
    else questionsByTopic.set(topicId, [question]);
  }

  return seedTopics.flatMap((topic, topicIndex) => {
    if (!shouldSeedLessonForTopic(topic)) return [];

    const slug = lessonSlugForTopic(topic.id);
    const questions = questionsByTopic.get(topic.id) ?? [];
    const topicQuestions = questions.map((question) => question.id);
    const anchorQuestion = questions[0];
	    const workedExampleAnswer = anchorQuestion ? formatWorkedExampleAnswer(anchorQuestion.answer) : "";
	    const workedExampleEn = anchorQuestion
	      ? `${anchorQuestion.prompt.en} Answer: ${workedExampleAnswer}. ${anchorQuestion.explanation.en}`
	      : `Use a focused ${topic.title.en.toLowerCase()} example. Identify what is given, choose the relevant rule, substitute carefully, and check whether the answer matches the context.`;
	    const workedExampleZh = anchorQuestion
	      ? `${anchorQuestion.prompt.zh} 答案：${workedExampleAnswer}。${anchorQuestion.explanation.zh}`
	      : `使用一個聚焦的${topic.title.zh}例子：辨認已知資料、選擇相關規則、小心代入，並檢查答案是否符合情境。`;

    const productionLesson = productionLessonByTopicId.get(topic.id);
    if (productionLesson) {
      return seedProductionLessonBlockRecords(topic, productionLesson, topicQuestions);
    }

    if (topic.id === "quadratic-patterns") {
      return [
        {
          id: `${slug}-concept`,
          lesson_slug: slug,
          type: "concept",
          title_en: "Concept explanation",
          title_zh: "概念講解",
          content_en:
            `A quadratic function can be written as ${math("y = ax^2 + bx + c")}. The sign of ${math("a")} controls whether the parabola opens upward or downward, while the vertex marks the turning point. The axis of symmetry is ${math(String.raw`x = -\frac{b}{2a}`)}, and the ${math("x")}-intercepts are the roots of ${math("ax^2 + bx + c = 0")}.`,
          content_zh:
            `二次函數可寫成 ${math("y = ax^2 + bx + c")}。${math("a")} 的正負決定拋物線向上或向下開口，頂點是轉折點。對稱軸是 ${math(String.raw`x = -\frac{b}{2a}`)}，${math("x")} 截距則是 ${math("ax^2 + bx + c = 0")} 的根。`,
          sort_order: 0
        },
        {
          id: `${slug}-worked-example`,
          lesson_slug: slug,
          type: "worked-example",
          title_en: "Worked example",
          title_zh: "例題",
          content_en:
            `For ${math("y = x^2 - 4x + 3")}, the axis of symmetry is ${math(String.raw`x = -\frac{-4}{2\cdot1} = 2`)}. Substitute ${math("x = 2")} into the function: ${math("y = 4 - 8 + 3 = -1")}. So the vertex is ${math("(2, -1)")}. The roots are ${math("x = 1")} and ${math("x = 3")}, which are symmetric around ${math("x = 2")}.`,
          content_zh:
            `對於 ${math("y = x^2 - 4x + 3")}，對稱軸是 ${math(String.raw`x = -\frac{-4}{2\cdot1} = 2`)}。代入 ${math("x = 2")} 得 ${math("y = 4 - 8 + 3 = -1")}，所以頂點是 ${math("(2, -1)")}。根為 ${math("x = 1")} 和 ${math("x = 3")}，並以 ${math("x = 2")} 對稱。`,
          sort_order: 1
        },
        {
          id: `${slug}-checklist`,
          lesson_slug: slug,
          type: "checklist",
          title_en: "Lesson checklist",
          title_zh: "課節清單",
          items: [
	            { en: "Identify a, b, and c", zh: "辨認三個係數" },
            { en: "Predict graph opening direction", zh: "預測圖像開口方向" },
            { en: "Find vertex and symmetry axis", zh: "找出頂點和對稱軸" },
            { en: "Interpret intercepts visually", zh: "用圖像解讀截距" }
          ],
          sort_order: 2
        },
        {
          id: `${slug}-visualization`,
          lesson_slug: slug,
          type: "visualization",
          title_en: "Change the parameters and explain the motion",
          title_zh: "調整參數並解釋圖像變化",
          content_en:
            "Use the graph explorer to adjust a, b, and c. Describe how the vertex, axis of symmetry, and intercepts respond.",
          content_zh:
	            "使用圖像工具調整三個係數，描述頂點、對稱軸和截距如何改變。",
          visualization_config: {
            moduleId: "function-graph-explorer",
            source: "function-graph",
            topicId: topic.id
          },
          sort_order: 3
        },
        {
          id: `${slug}-practice`,
          lesson_slug: slug,
          type: "practice",
          title_en: "Practice checkpoint",
          title_zh: "練習檢查點",
          practice_question_ids: topicQuestions,
          sort_order: 4
        },
        {
          id: `${slug}-extension`,
          lesson_slug: slug,
          type: "extension",
          title_en: "Extension ideas",
          title_zh: "延伸方向",
          items: [
            { en: "Compare table patterns with graph features.", zh: "比較數表規律和圖像特徵。" },
            { en: "Use the same model for S4 functions and S5 advanced functions.", zh: "把同一模型延伸到中四函數和中五進階函數。" },
            { en: "Review mistakes before unlocking the next challenge topic.", zh: "解鎖下一個挑戰課題前先重溫錯題。" }
          ],
          sort_order: 5
        }
      ];
    }

    return [
	      {
	        id: `${slug}-concept`,
	        lesson_slug: slug,
	        type: "concept",
	        title_en: "Concept explanation",
	        title_zh: "概念講解",
	        content_en: `${topic.title.en} in ${topic.grade} focuses on this goal: ${topic.description.en} Start by naming the quantities, the representation, and the rule that links them. Then check the answer against the original context.`,
		        content_zh: `${formatGradeLabel(topic.grade, "zh")}的${topic.title.zh}重點是：${topic.description.zh} 先說出涉及的數量、表示方式，以及連繫它們的規則，再把答案放回原題情境檢查。`,
	        sort_order: 0
	      },
      {
        id: `${slug}-worked-example`,
        lesson_slug: slug,
	        type: "worked-example",
	        title_en: "Worked example",
	        title_zh: "例題",
	        content_en: workedExampleEn,
	        content_zh: workedExampleZh,
        sort_order: 1
      },
      {
        id: `${slug}-checklist`,
        lesson_slug: slug,
        type: "checklist",
        title_en: "Lesson checklist",
        title_zh: "課節清單",
        items: [
          { en: "State the key vocabulary", zh: "說出關鍵詞彙" },
          { en: "Connect the visual and algebraic forms", zh: "連繫圖像和代數表示" },
          { en: "Solve one guided example", zh: "完成一道引導例題" },
          { en: "Explain one common mistake", zh: "解釋一個常見錯誤" }
        ],
        sort_order: 2
      },
      {
        id: `${slug}-practice`,
        lesson_slug: slug,
        type: "practice",
        title_en: "Practice checkpoint",
        title_zh: "練習檢查點",
        practice_question_ids: topicQuestions,
        sort_order: 3
      }
    ];
  });
}

const seedLessonProgressRecords = (userId: string, now: string): LessonProgressRecord[] =>
  seedLessonProgressRecordsFromStudentActivityPersistence({
    userId,
    now,
    lessonSlugForTopic,
    seedTopics
  });

function isLocalizedRecord(value: unknown): value is LocalizedText {
  const text = value as Partial<LocalizedText> | null;
  return typeof text?.en === "string" && text.en.trim().length > 0 && typeof text.zh === "string" && text.zh.trim().length > 0;
}

const seedTeacherClasses = (now: string): TeacherClassRecord[] =>
  seedTeacherClassesFromTeacherOpsClass(now, {
    demoTeacherId,
    gradeIds,
    internalCaliforniaSuperTeacherId,
    mainlandDemoTeacherId,
    unitedStatesDemoTeacherId
  });

const seedClassEnrollments = (now: string): ClassEnrollmentRecord[] =>
  seedClassEnrollmentsFromTeacherOpsClass(now, {
    demoUserId,
    mainlandDemoUserId,
    shouldSeedDemoUser,
    unitedStatesDemoUserId
  });

/**
 * Demo safety alerts, so `/teacher/safety` has something to triage.
 *
 * Without these the page renders All/New/Acknowledged/Resolved all at (0) and the triage flow
 * cannot be exercised at all — it is indistinguishable from a broken surface (see S11 in
 * coordination/ff-ledger.md). One `new` flag makes acknowledge/resolve drivable; one already
 * `acknowledged` makes the filter tabs discriminate.
 *
 * Gated on `shouldSeedDemoUser()` exactly like the other demo seeds: a deployment with
 * HK_MATH_ENABLE_DEMO_USER=false must never show fabricated child-safety alerts, which would be
 * alarming and could mask a real one.
 *
 * The copy is deliberately the mildest category and obviously synthetic. This is demo data in a
 * K-12 product; it needs to exercise the workflow, not depict distress.
 */
export const seedContentSafetyFlags = (now: string): ContentSafetyFlagRecord[] => {
  if (!shouldSeedDemoUser()) return [];
  const base = {
    student_id: demoUserId,
    student_name: "HK Student Peter",
    category: "harassment" as const,
    source: "student-input" as const,
    matched_terms: ["demo-term"],
    page: "/practice",
    topic_id: null,
    lesson_slug: null,
    language: "en",
    blocked_reply: false,
    resolved_by: null,
    resolved_by_name: null,
    resolved_at: null,
    resolution_note: null
  };
  return [
    {
      ...base,
      id: "safety-flag-demo-new",
      severity: "medium",
      status: "new",
      excerpt: "Sample flagged message used for the safety triage demo.",
      created_at: now,
      acknowledged_by: null,
      acknowledged_by_name: null,
      acknowledged_at: null
    },
    {
      ...base,
      id: "safety-flag-demo-acknowledged",
      severity: "medium",
      status: "acknowledged",
      excerpt: "Sample flagged message that a teacher has already reviewed.",
      created_at: now,
      acknowledged_by: demoTeacherId,
      acknowledged_by_name: "HK Teacher Chan",
      acknowledged_at: now
    }
  ];
};

const seedForumThreadRecords = (now: string): ForumThreadRecord[] =>
  seedForumThreadRecordsFromTeacherOpsForum(now, {
    shouldSeedDemoUser,
    seedThreads: forumSeedThreads
  });

const seedAssignments = (now: string): AssignmentRecord[] =>
  seedAssignmentsFromTeacherOpsAssignment(now, {
    demoTeacherId
  });

const seedSubmissions = (now: string): SubmissionRecord[] =>
  seedSubmissionsFromTeacherOpsAssignment(now, {
    demoUserId,
    shouldSeedDemoUser
  });

const seedTeacherMessages = (now: string): TeacherMessageRecord[] =>
  seedTeacherMessagesFromTeacherOpsInbox(now, {
    demoTeacherId,
    demoUserId,
    shouldSeedDemoUser
  });

const seedTeacherMessageEntries = (now: string): TeacherMessageEntryRecord[] =>
  seedTeacherMessageEntriesFromTeacherOpsInbox(now, {
    demoTeacherId,
    demoUserId,
    shouldSeedDemoUser
  });

const seedTeachingResources = (now: string): TeachingResourceRecord[] =>
  seedTeachingResourcesFromTeacherOpsResource(now, {
    demoTeacherId
  });

const seedAssessments = (now: string): AssessmentRecord[] =>
  seedAssessmentsFromTeacherOpsAssessment(now, {
    demoTeacherId,
    questionExists: (questionId) => seedQuestions.some((question) => question.id === questionId)
  });

const seedAssessmentSubmissions = (now: string): AssessmentSubmissionRecord[] =>
  seedAssessmentSubmissionsFromTeacherOpsAssessment(now, {
    demoUserId,
    shouldSeedDemoUser
  });

const seedTeacherReports = (now: string): TeacherReportRecord[] =>
  seedTeacherReportsFromTeacherOpsReport(now, {
    demoTeacherId,
    demoUserId,
    shouldSeedDemoUser
  });

const seedGuardianLinks = (now: string): GuardianLinkRecord[] =>
  seedGuardianLinksFromParentAccess(now, {
    shouldSeedDemoUser,
    demoParentId,
    demoUserId,
    demoTeacherId
  });

const seedTeacherLiveSessions = (now: string): TeacherLiveSessionRecord[] =>
  seedTeacherLiveSessionsFromTeacherOpsLiveSession(now, {
    demoTeacherId,
    shouldSeedDemoUser
  });

const seedTeacherLivePrompts = (now: string): TeacherLivePromptRecord[] =>
  seedTeacherLivePromptsFromTeacherOpsLiveSession(now, {
    shouldSeedDemoUser
  });

const seedTeacherLiveResponses = (now: string): TeacherLiveResponseRecord[] =>
  seedTeacherLiveResponsesFromTeacherOpsLiveSession(now, {
    demoUserId,
    shouldSeedDemoUser
  });

function createInitialDatabase(): Database {
  const now = new Date().toISOString();
  const allowDemoSeedBackfill = shouldBackfillDemoSeed();
  const exampleAccountSeeds = allowDemoSeedBackfill ? storageSeedExampleAccountSeeds() : [];
  const password = exampleAccountSeeds.length > 0
    ? hashPasswordFromAuthSessionPersistence(getDemoPassword())
    : { hash: "", salt: "" };
  const demoUser = exampleAccountSeeds.map((seed): UserRecord => ({
    id: seed.id,
    username: seed.username,
    normalized_username: normalizeUsernameFromAuthSessionPersistence(seed.username),
    email: seed.email,
    normalized_email: normalizeEmailFromAuthSessionPersistence(seed.email),
    password_hash: password.hash,
    password_salt: password.salt,
    password_must_change: false,
    session_revision: 1,
    disabled_at: null,
    role: seed.role,
    created_at: now
  }));
  const demoProfile = exampleAccountSeeds.map((seed): StudentProfileRecord => {
    const profile = demoAccountSeedProfileFromAuthSessionPersistence(seed, fixedExampleAccountScopeForUserId);
    return {
      user_id: seed.id,
      name: seed.username,
      grade: seed.grade,
      curriculum_track: curriculumTrackForProfile(profile),
      curriculum_region: profile.region,
      textbook_publisher: profile.publisher,
      avatar_id: seed.avatarId
    };
  });
  const demoSettings = exampleAccountSeeds.map((seed): UserSettingsRecord => ({
    user_id: seed.id,
    language: demoAccountSeedLanguageFromAuthSessionPersistence(seed, fixedExampleAccountScopeForUserId),
    theme: "dark",
    selected_grade: seed.grade,
    updated_at: now
  }));
  syncBootstrapAdminFromAuthSessionPersistence(
    demoUser,
    demoProfile,
    demoSettings,
    now,
    bootstrapAdminInputFromAuthSessionPersistence(),
    {
      defaultCurriculumTrack,
      hashPassword: hashPasswordFromAuthSessionPersistence
    }
  );

  return {
    users: demoUser,
    auth_identities: [],
    student_profiles: demoProfile,
    user_settings: demoSettings,
    learner_profiles: [],
    schools: [],
    school_memberships: [],
    provisioning_batches: [],
    provisioning_row_results: [],
    guardian_invitations: [],
    guardian_links: allowDemoSeedBackfill ? seedGuardianLinks(now) : [],
    password_reset_tokens: [],
    topics: seedTopicRecords(),
    lessons: seedLessonRecords(),
    lesson_blocks: seedLessonBlockRecords(),
    questions: seedQuestionRecords(),
    attempts: [],
    mistakes: [],
    lesson_progress: allowDemoSeedBackfill ? seedLessonProgressRecords(demoUserId, now) : [],
    teacher_mastery_targets: [],
    student_accommodations: [],
    teacher_student_groups: [],
    teacher_learning_paths: [],
    learning_path_step_progress: [],
    adaptive_skill_state: [],
    adaptive_recommendation_cache: [],
    visualization_events: [],
    learning_events: [],
    learning_event_clears: [],
    visualization_sessions: [],
    ai_tutor_messages: [],
    ai_tutor_usage: [],
    ai_governance_events: [],
    content_safety_flags: allowDemoSeedBackfill ? seedContentSafetyFlags(now) : [],
    class_ai_tutor_policies: [],
    nova_lens_runs: [],
    nova_lens_policy: defaultNovaLensPolicyRecordFromNovaLensPersistence(now),
    nova_lens_policy_events: [],
    ai_tutor_transcript_access_events: [],
    teacher_classes: allowDemoSeedBackfill ? seedTeacherClasses(now) : [],
    class_enrollments: allowDemoSeedBackfill ? seedClassEnrollments(now) : [],
    class_roster_profiles: [],
    assignments: allowDemoSeedBackfill ? seedAssignments(now) : [],
    deleted_assignment_ids: [],
    submissions: allowDemoSeedBackfill ? seedSubmissions(now) : [],
    assignment_submission_attempts: [],
    assignment_grading_runs: [],
    assignment_teacher_reviews: [],
    teacher_messages: allowDemoSeedBackfill ? seedTeacherMessages(now) : [],
    teacher_message_entries: allowDemoSeedBackfill ? seedTeacherMessageEntries(now) : [],
    teacher_notices: [],
    teacher_notice_recipients: [],
    teacher_notice_delivery_attempts: [],
    teacher_reminder_runs: [],
    teaching_resources: allowDemoSeedBackfill ? seedTeachingResources(now) : [],
    teacher_lesson_kits: [],
    teacher_review_lessons: [],
    teacher_class_collaborators: [],
    prep_teams: [],
    prep_team_shares: [],
    assessments: allowDemoSeedBackfill ? seedAssessments(now) : [],
    assessment_submissions: allowDemoSeedBackfill ? seedAssessmentSubmissions(now) : [],
    teacher_reports: allowDemoSeedBackfill ? seedTeacherReports(now) : [],
    term_archives: [],
    teacher_live_sessions: allowDemoSeedBackfill ? seedTeacherLiveSessions(now) : [],
    teacher_live_prompts: allowDemoSeedBackfill ? seedTeacherLivePrompts(now) : [],
    teacher_live_responses: allowDemoSeedBackfill ? seedTeacherLiveResponses(now) : [],
    classroom_work_samples: [],
    teacher_live_tool_states: [],
    reward_catalog: seedRewardCatalogRecords(),
    reward_point_ledger: allowDemoSeedBackfill ? seedRewardPointLedgerRecordsFromGamificationSeedRecords(now, { shouldSeedDemoUser, demoUserId, demoTeacherId }) : [],
    reward_redemptions: allowDemoSeedBackfill ? seedRewardRedemptionRecordsFromGamificationSeedRecords(now, { shouldSeedDemoUser, demoUserId, demoTeacherId }) : [],
    gamification_events: allowDemoSeedBackfill ? seedGamificationEventRecordsFromGamificationSeedRecords(now, { shouldSeedDemoUser, demoUserId, demoTeacherId }) : [],
    reward_campaigns: allowDemoSeedBackfill ? seedRewardCampaignRecordsFromGamificationSeedRecords(now, { shouldSeedDemoUser, demoUserId, demoTeacherId }) : [],
    forum_threads: allowDemoSeedBackfill ? seedForumThreadRecords(now) : [],
    forum_reports: [],
    forum_audit_events: [],
    forum_notifications: []
  };
}

let publicContentDatabase: Database | null = null;

function readPublicContentDatabase() {
  if (!publicContentDatabase) {
    publicContentDatabase = createInitialDatabase();
  }
  return publicContentDatabase;
}

function hasCoreTables(value: unknown): value is Partial<Database> {
  const database = value as Partial<Database> | null;
  return (
    Array.isArray(database?.users) &&
    Array.isArray(database?.student_profiles) &&
    Array.isArray(database?.user_settings)
  );
}

type StateRow = {
  ai_tutor_message_records?: unknown;
  ai_tutor_usage_records?: unknown;
  payload: unknown;
  updated_at?: unknown;
  tenant_id?: unknown;
  state_kind?: unknown;
  revision?: unknown;
};

type PostgresExecutor = postgres.Sql | postgres.TransactionSql;

type PostgresReadinessRows = Array<Record<string, unknown>>;

type PostgresReadinessTransaction = (
  strings: TemplateStringsArray,
  ...values: unknown[]
) => PromiseLike<PostgresReadinessRows>;

type PostgresReadinessClient = PostgresReadinessTransaction & {
  begin<T>(operation: (sql: PostgresReadinessTransaction) => Promise<T>): PromiseLike<T>;
};

type PostgresReadinessDestroyableClient = PostgresReadinessClient & {
  end(options: { timeout: number }): PromiseLike<void>;
};

type PostgresStorageReadinessState = {
  id: string;
  tenantId: string;
  stateKind: string;
  schemaVersion: number;
};

const postgresStorageReadinessContractVersion = 1;
const postgresStorageContractAdvisoryLockKey = "mais-postgres-storage-contract-v1";
const postgresCapabilityIntegrationBarrierKey = "mais-test-postgres-capability-barrier-v1";
const productionPostgresMutationLockTimeoutMs = 1_000;
const productionPostgresMutationStatementTimeoutMs = 5_000;
const postgresReadinessOperationDeadlineMs = 7_500;

function postgresMutationTransactionTimeouts(
  environment: Record<string, string | undefined> = process.env
) {
  const productionTimeouts = {
    lockTimeoutMs: productionPostgresMutationLockTimeoutMs,
    statementTimeoutMs: productionPostgresMutationStatementTimeoutMs
  };
  if (environment.NODE_ENV !== "test") return productionTimeouts;
  const rawLockTimeout = environment.MAIS_TEST_POSTGRES_MUTATION_LOCK_TIMEOUT_MS?.trim() ?? "";
  const rawStatementTimeout = environment.MAIS_TEST_POSTGRES_MUTATION_STATEMENT_TIMEOUT_MS?.trim() ?? "";
  if (!/^\d+$/u.test(rawLockTimeout) || !/^\d+$/u.test(rawStatementTimeout)) {
    return productionTimeouts;
  }
  const lockTimeoutMs = Number(rawLockTimeout);
  const statementTimeoutMs = Number(rawStatementTimeout);
  return Number.isSafeInteger(lockTimeoutMs)
    && lockTimeoutMs >= productionPostgresMutationLockTimeoutMs
    && lockTimeoutMs <= 30_000
    && Number.isSafeInteger(statementTimeoutMs)
    && statementTimeoutMs >= productionPostgresMutationStatementTimeoutMs
    && statementTimeoutMs <= 60_000
    && statementTimeoutMs > lockTimeoutMs
    ? { lockTimeoutMs, statementTimeoutMs }
    : productionTimeouts;
}
const postgresStorageReadinessRequiredColumns = [
  { table: "app_state", column: "id", type: "text", nullable: false, primaryKey: ["id"] },
  { table: "app_state", column: "tenant_id", type: "text", nullable: false, primaryKey: ["id"] },
  { table: "app_state", column: "state_kind", type: "text", nullable: false, primaryKey: ["id"] },
  { table: "app_state", column: "schema_version", type: "int4", nullable: false, primaryKey: ["id"] },
  { table: "app_state", column: "revision", type: "int8", nullable: false, primaryKey: ["id"] },
  { table: "app_state", column: "payload", type: "jsonb", nullable: false, primaryKey: ["id"] },
  { table: "app_state", column: "updated_at", type: "timestamptz", nullable: false, primaryKey: ["id"] },
  { table: "app_state_readiness_markers", column: "state_id", type: "text", nullable: false, primaryKey: ["state_id", "tenant_id", "state_kind", "schema_version"] },
  { table: "app_state_readiness_markers", column: "tenant_id", type: "text", nullable: false, primaryKey: ["state_id", "tenant_id", "state_kind", "schema_version"] },
  { table: "app_state_readiness_markers", column: "state_kind", type: "text", nullable: false, primaryKey: ["state_id", "tenant_id", "state_kind", "schema_version"] },
  { table: "app_state_readiness_markers", column: "schema_version", type: "int4", nullable: false, primaryKey: ["state_id", "tenant_id", "state_kind", "schema_version"] },
  { table: "app_state_readiness_markers", column: "state_revision", type: "int8", nullable: false, primaryKey: ["state_id", "tenant_id", "state_kind", "schema_version"] },
  { table: "app_state_readiness_markers", column: "contract_version", type: "int4", nullable: false, primaryKey: ["state_id", "tenant_id", "state_kind", "schema_version"] },
  { table: "app_state_readiness_markers", column: "attested_at", type: "timestamptz", nullable: false, primaryKey: ["state_id", "tenant_id", "state_kind", "schema_version"] },
  { table: "auth_schema_migrations", column: "version", type: "int4", nullable: false, primaryKey: ["version"] },
  { table: "auth_schema_migrations", column: "applied_at", type: "timestamptz", nullable: false, primaryKey: ["version"] },
  { table: "ai_tutor_message_journal", column: "id", type: "text", nullable: false, primaryKey: ["id"] },
  { table: "ai_tutor_message_journal", column: "user_id", type: "text", nullable: false, primaryKey: ["id"] },
  { table: "ai_tutor_message_journal", column: "created_at", type: "text", nullable: false, primaryKey: ["id"] },
  { table: "ai_tutor_message_journal", column: "record", type: "jsonb", nullable: false, primaryKey: ["id"] },
  { table: "ai_tutor_usage_journal", column: "id", type: "text", nullable: false, primaryKey: ["id"] },
  { table: "ai_tutor_usage_journal", column: "user_id", type: "text", nullable: false, primaryKey: ["id"] },
  { table: "ai_tutor_usage_journal", column: "created_at", type: "text", nullable: false, primaryKey: ["id"] },
  { table: "ai_tutor_usage_journal", column: "accounted_tokens", type: "float8", nullable: false, primaryKey: ["id"] },
  { table: "ai_tutor_usage_journal", column: "record", type: "jsonb", nullable: false, primaryKey: ["id"] }
] as const;

const postgresStorageCanonicalRelationNames = [
  "app_state",
  "app_state_readiness_markers",
  "auth_schema_migrations",
  "ai_tutor_message_journal",
  "ai_tutor_usage_journal",
  ...hotAuthTableNames
] as const;

type PostgresStorageReadinessRequiredColumn =
  (typeof postgresStorageReadinessRequiredColumns)[number];

const postgresStorageLegacyNoReadinessMarkerRequiredColumns =
  postgresStorageReadinessRequiredColumns.filter(
    (entry) => entry.table !== "app_state_readiness_markers"
  );

const postgresStorageLegacyNoReadinessMarkerRelationNames =
  postgresStorageCanonicalRelationNames.filter(
    (relationName) => relationName !== "app_state_readiness_markers"
  );

type PostgresStorageReadinessCatalogRow = {
  relation_name: unknown;
  column_name: unknown;
  relation_kind: unknown;
  relation_persistence: unknown;
  relation_row_security: unknown;
  relation_force_row_security: unknown;
  actual_column_name: unknown;
  actual_type_kind: unknown;
  actual_type_name: unknown;
  actual_type_namespace: unknown;
  actual_type_oid: unknown;
  actual_is_nullable: unknown;
  primary_key_columns: unknown;
  primary_key_constraint_count: unknown;
  primary_key_deferrable: unknown;
  primary_key_deferred: unknown;
  primary_key_index_dependency_exact: unknown;
  primary_key_index_exact: unknown;
  primary_key_validated: unknown;
};

type PostgresStorageInvalidationCatalogRow = {
  function_dependency_exact: unknown;
  function_config: unknown;
  function_language: unknown;
  function_name: unknown;
  function_owner_matches_relation: unknown;
  function_result_type: unknown;
  function_schema: unknown;
  function_security_definer: unknown;
  function_source: unknown;
  function_volatility: unknown;
  relation_kind: unknown;
  relation_dependency_exact: unknown;
  rewrite_rule_count: unknown;
  trigger_enabled: unknown;
  trigger_argument_count: unknown;
  trigger_arguments_empty: unknown;
  trigger_definition: unknown;
  trigger_name: unknown;
  trigger_type: unknown;
  trigger_update_columns: unknown;
};

const postgresStorageInvalidationTriggerName = "app_state_readiness_invalidate";
const postgresStorageInvalidationFunctionName = "invalidate_app_state_readiness_marker";
const postgresStorageCompatibilityTriggerName = "app_state_ai_tutor_compatibility";
const postgresStorageCompatibilityFunctionName = "sync_ai_tutor_compatibility_from_state";
const postgresStorageCompatibilityFunctionSourceSha256 =
  "1306f5dabdda23815ef8f255f8c70f5aa72a8395fa0cdf985cd723245510bede";
const postgresStorageLegacyV1CompatibilityFunctionSourceSha256 =
  "0e7449b917d004feb44700d9e003a72e1bf958c57bf9804739a3c9a0ad9830ea";
const postgresStorageInvalidationTriggerDefinition =
  "CREATE TRIGGER app_state_readiness_invalidate AFTER INSERT OR UPDATE OF id, payload, revision, tenant_id, state_kind, schema_version ON public.app_state FOR EACH ROW EXECUTE FUNCTION invalidate_app_state_readiness_marker()";
const postgresStorageCompatibilityTriggerDefinition =
  "CREATE TRIGGER app_state_ai_tutor_compatibility BEFORE INSERT OR UPDATE OF payload ON public.app_state FOR EACH ROW WHEN ((new.id = 'primary'::text)) EXECUTE FUNCTION sync_ai_tutor_compatibility_from_state()";
const postgresStorageInvalidationUpdateColumns = [
  "id",
  "payload",
  "revision",
  "tenant_id",
  "state_kind",
  "schema_version"
] as const;
const postgresStorageCompatibilityUpdateColumns = ["payload"] as const;
const postgresStorageInvalidationFunctionSource = `
  BEGIN
    IF TG_OP = 'UPDATE' THEN
      DELETE FROM public.app_state_readiness_markers
      WHERE state_id IN (OLD.id, NEW.id);
    ELSE
      DELETE FROM public.app_state_readiness_markers
      WHERE state_id = NEW.id;
    END IF;
    RETURN NEW;
  END
`;

const postgresBuiltinTypeOids = {
  bool: 16,
  int8: 20,
  int4: 23,
  float8: 701,
  text: 25,
  timestamptz: 1184,
  jsonb: 3802
} as const;

const postgresHotAuthRequiredColumns = [
  { table: "auth_users", column: "id", type: "text", nullable: false },
  { table: "auth_users", column: "username", type: "text", nullable: false },
  { table: "auth_users", column: "normalized_username", type: "text", nullable: false },
  { table: "auth_users", column: "email", type: "text", nullable: true },
  { table: "auth_users", column: "normalized_email", type: "text", nullable: true },
  { table: "auth_users", column: "password_hash", type: "text", nullable: false },
  { table: "auth_users", column: "password_salt", type: "text", nullable: false },
  { table: "auth_users", column: "school_id", type: "text", nullable: true },
  { table: "auth_users", column: "password_must_change", type: "bool", nullable: false },
  { table: "auth_users", column: "session_revision", type: "int4", nullable: false },
  { table: "auth_users", column: "disabled_at", type: "text", nullable: true },
  { table: "auth_users", column: "role", type: "text", nullable: false },
  { table: "auth_users", column: "created_at", type: "text", nullable: false },
  { table: "auth_student_profiles", column: "user_id", type: "text", nullable: false },
  { table: "auth_student_profiles", column: "name", type: "text", nullable: false },
  { table: "auth_student_profiles", column: "grade", type: "text", nullable: false },
  { table: "auth_student_profiles", column: "curriculum_track", type: "text", nullable: true },
  { table: "auth_student_profiles", column: "curriculum_region", type: "text", nullable: true },
  { table: "auth_student_profiles", column: "textbook_publisher", type: "text", nullable: true },
  { table: "auth_student_profiles", column: "parent_invite_code", type: "text", nullable: true },
  { table: "auth_student_profiles", column: "avatar_id", type: "text", nullable: true },
  { table: "auth_student_profiles", column: "avatar_image_data_url", type: "text", nullable: true },
  { table: "auth_student_profiles", column: "avatar_media_object_key", type: "text", nullable: true },
  { table: "auth_user_settings", column: "user_id", type: "text", nullable: false },
  { table: "auth_user_settings", column: "language", type: "text", nullable: false },
  { table: "auth_user_settings", column: "theme", type: "text", nullable: false },
  { table: "auth_user_settings", column: "selected_grade", type: "text", nullable: false },
  { table: "auth_user_settings", column: "updated_at", type: "text", nullable: false },
  { table: "auth_password_reset_tokens", column: "id", type: "text", nullable: false },
  { table: "auth_password_reset_tokens", column: "user_id", type: "text", nullable: false },
  { table: "auth_password_reset_tokens", column: "token_hash", type: "text", nullable: false },
  { table: "auth_password_reset_tokens", column: "expires_at", type: "text", nullable: false },
  { table: "auth_password_reset_tokens", column: "used_at", type: "text", nullable: true },
  { table: "auth_password_reset_tokens", column: "created_at", type: "text", nullable: false }
] as const;

const postgresHotAuthPrimaryKeys = [
  { table: "auth_users", columns: ["id"] },
  { table: "auth_student_profiles", columns: ["user_id"] },
  { table: "auth_user_settings", columns: ["user_id"] },
  { table: "auth_password_reset_tokens", columns: ["id"] }
] as const;

type PostgresHotAuthPrimaryKeyContract = {
  table: string;
  columns: readonly string[];
};

function serializePostgresHotAuthPrimaryKeyAllowlist(
  primaryKeys: readonly PostgresHotAuthPrimaryKeyContract[]
) {
  const tableNames = new Set<string>();
  const normalized: Array<{ table: string; columns: string[] }> = [];
  for (const entry of primaryKeys) {
    if (
      !/^[a-z][a-z0-9_]*$/u.test(entry.table) ||
      tableNames.has(entry.table) ||
      !Array.isArray(entry.columns) ||
      entry.columns.length === 0 ||
      entry.columns.some((column) => !/^[a-z][a-z0-9_]*$/u.test(column)) ||
      new Set(entry.columns).size !== entry.columns.length
    ) {
      return null;
    }
    tableNames.add(entry.table);
    normalized.push({ table: entry.table, columns: [...entry.columns] });
  }
  return normalized.length > 0 ? JSON.stringify(normalized) : null;
}

function currentPostgresStorageReadinessState(): PostgresStorageReadinessState {
  return {
    id: stateRecordId,
    tenantId: stateTenantId,
    stateKind,
    schemaVersion
  };
}

async function acquirePostgresStorageContractSharedAdvisoryLock(
  sql: PostgresReadinessTransaction,
  markerProbeContentionIsRetryable = false
) {
  try {
    await sql`
      /* postgres_storage_contract_shared_advisory_lock */
      SELECT pg_catalog.pg_advisory_xact_lock_shared(
        pg_catalog.hashtextextended(${postgresStorageContractAdvisoryLockKey}, 0)
      )
    `;
  } catch (error) {
    if (
      markerProbeContentionIsRetryable
      && typeof error === "object"
      && error !== null
      && "code" in error
      && (error as { code?: unknown }).code === "55P03"
    ) {
      throw new PostgresAdvisoryMarkerContentionError(error);
    }
    throw error;
  }
}

async function withBoundedPostgresReadinessTransaction<T>(
  client: PostgresReadinessClient,
  operation: (sql: PostgresReadinessTransaction) => Promise<T>,
  markerProbeContentionIsRetryable = false
) {
  return client.begin(async (sql) => {
    await sql`SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY`;
    await sql`
      SELECT
        pg_catalog.set_config('search_path', 'pg_catalog, public', true),
        pg_catalog.set_config('lock_timeout', '1000ms', true),
        pg_catalog.set_config('statement_timeout', '5000ms', true)
    `;
    await acquirePostgresStorageContractSharedAdvisoryLock(
      sql,
      markerProbeContentionIsRetryable
    );
    await sql`
      /* postgres_storage_readiness_relation_observation_lock */
      LOCK TABLE
        public.app_state,
        public.app_state_readiness_markers,
        public.auth_schema_migrations,
        public.ai_tutor_message_journal,
        public.ai_tutor_usage_journal,
        public.auth_users,
        public.auth_student_profiles,
        public.auth_user_settings,
        public.auth_password_reset_tokens
      IN ACCESS SHARE MODE NOWAIT
    `;
    const testObservationLockHoldMs = process.env.NODE_ENV === "test"
      ? Number.parseInt(process.env.MAIS_TEST_POSTGRES_READINESS_OBSERVATION_LOCK_HOLD_MS ?? "0", 10)
      : 0;
    if (
      Number.isInteger(testObservationLockHoldMs)
      && testObservationLockHoldMs >= 1_000
      && testObservationLockHoldMs <= 2_000
    ) {
      await sql`SELECT pg_catalog.pg_sleep(${testObservationLockHoldMs / 1_000})`;
    }
    return operation(sql);
  });
}

async function postgresStorageReadinessCatalogIsComplete(
  sql: PostgresReadinessTransaction,
  requiredColumns: readonly PostgresStorageReadinessRequiredColumn[] =
    postgresStorageReadinessRequiredColumns
) {
  const rows = await sql`
    /* postgres_storage_readiness_catalog_probe */
    WITH required_columns(relation_name, column_name, ordinality) AS (
      SELECT required.relation_name, required.column_name, required.ordinality
      FROM unnest(
        ${requiredColumns.map((entry) => entry.table)}::text[],
        ${requiredColumns.map((entry) => entry.column)}::text[]
      ) WITH ORDINALITY AS required(relation_name, column_name, ordinality)
    )
    SELECT
      required.relation_name,
      required.column_name,
      relation.relkind::text AS relation_kind,
      relation.relpersistence::text AS relation_persistence,
      relation.relrowsecurity AS relation_row_security,
      relation.relforcerowsecurity AS relation_force_row_security,
      attribute.attname::text AS actual_column_name,
      column_type.typtype::text AS actual_type_kind,
      column_type.typname::text AS actual_type_name,
      type_namespace.nspname::text AS actual_type_namespace,
      attribute.atttypid::integer AS actual_type_oid,
      CASE
        WHEN attribute.attname IS NULL THEN NULL
        ELSE NOT attribute.attnotnull
      END AS actual_is_nullable,
      primary_key.primary_key_columns,
      primary_key.primary_key_constraint_count,
      primary_key.primary_key_deferrable,
      primary_key.primary_key_deferred,
      primary_key.primary_key_index_dependency_exact,
      primary_key.primary_key_index_exact,
      primary_key.primary_key_validated
    FROM required_columns AS required
    LEFT JOIN pg_catalog.pg_namespace AS namespace
      ON namespace.nspname = 'public'
    LEFT JOIN pg_catalog.pg_class AS relation
      ON relation.relnamespace = namespace.oid
     AND relation.relname::text = required.relation_name
    LEFT JOIN pg_catalog.pg_attribute AS attribute
      ON attribute.attrelid = relation.oid
     AND attribute.attname::text = required.column_name
     AND attribute.attnum > 0
     AND NOT attribute.attisdropped
    LEFT JOIN pg_catalog.pg_type AS column_type
      ON column_type.oid = attribute.atttypid
    LEFT JOIN pg_catalog.pg_namespace AS type_namespace
      ON type_namespace.oid = column_type.typnamespace
    LEFT JOIN LATERAL (
      SELECT
        array_agg(
          primary_key_attribute.attname::text
          ORDER BY primary_key_column.ordinality
        ) AS primary_key_columns,
        COUNT(DISTINCT primary_constraint.oid)::integer AS primary_key_constraint_count,
        bool_or(primary_constraint.condeferrable) AS primary_key_deferrable,
        bool_or(primary_constraint.condeferred) AS primary_key_deferred,
        bool_and((
          SELECT COUNT(*) = 1
          FROM pg_catalog.pg_depend AS index_dependency
          WHERE index_dependency.classid = 'pg_catalog.pg_class'::pg_catalog.regclass
            AND index_dependency.objid = primary_constraint.conindid
            AND index_dependency.refclassid = 'pg_catalog.pg_constraint'::pg_catalog.regclass
            AND index_dependency.refobjid = primary_constraint.oid
            AND index_dependency.deptype = 'i'
        )) AS primary_key_index_dependency_exact,
        bool_and(
          primary_constraint.conindid = primary_index.indexrelid
          AND primary_index.indrelid = relation.oid
          AND primary_index.indisprimary
          AND primary_index.indisunique
          AND primary_index.indimmediate
          AND primary_index.indisvalid
          AND primary_index.indisready
          AND primary_index.indislive
          AND primary_index.indpred IS NULL
          AND primary_index.indexprs IS NULL
          AND primary_index_relation.relkind = 'i'
          AND primary_index_relation.relnamespace = relation.relnamespace
          AND primary_index_access_method.amname = 'btree'
        ) AS primary_key_index_exact,
        bool_and(primary_constraint.convalidated) AS primary_key_validated
      FROM pg_catalog.pg_constraint AS primary_constraint
      LEFT JOIN pg_catalog.pg_index AS primary_index
        ON primary_index.indexrelid = primary_constraint.conindid
      LEFT JOIN pg_catalog.pg_class AS primary_index_relation
        ON primary_index_relation.oid = primary_constraint.conindid
      LEFT JOIN pg_catalog.pg_am AS primary_index_access_method
        ON primary_index_access_method.oid = primary_index_relation.relam
      CROSS JOIN LATERAL unnest(primary_constraint.conkey) WITH ORDINALITY
        AS primary_key_column(attribute_number, ordinality)
      INNER JOIN pg_catalog.pg_attribute AS primary_key_attribute
        ON primary_key_attribute.attrelid = primary_constraint.conrelid
       AND primary_key_attribute.attnum = primary_key_column.attribute_number
       AND primary_key_attribute.attnum > 0
       AND NOT primary_key_attribute.attisdropped
      WHERE primary_constraint.conrelid = relation.oid
        AND primary_constraint.contype = 'p'
    ) AS primary_key ON TRUE
    ORDER BY required.ordinality
  ` as PostgresStorageReadinessCatalogRow[];

  if (rows.length !== requiredColumns.length) return false;
  const rowsByColumn = new Map<string, PostgresStorageReadinessCatalogRow>();
  for (const row of rows) {
    if (typeof row.relation_name !== "string" || typeof row.column_name !== "string") return false;
    const key = `${row.relation_name}\u0000${row.column_name}`;
    if (rowsByColumn.has(key)) return false;
    rowsByColumn.set(key, row);
  }

  return requiredColumns.every((required) => {
    const row = rowsByColumn.get(`${required.table}\u0000${required.column}`);
    return Boolean(
      row
      && row.relation_kind === "r"
      && row.relation_persistence === "p"
      && row.relation_row_security === false
      && row.relation_force_row_security === false
      && row.actual_column_name === required.column
      && row.actual_type_name === required.type
      && row.actual_type_oid === postgresBuiltinTypeOids[required.type]
      && row.actual_type_namespace === "pg_catalog"
      && row.actual_type_kind === "b"
      && row.actual_is_nullable === required.nullable
      && Array.isArray(row.primary_key_columns)
      && row.primary_key_constraint_count === 1
      && row.primary_key_deferrable === false
      && row.primary_key_deferred === false
      && row.primary_key_index_dependency_exact === true
      && row.primary_key_index_exact === true
      && row.primary_key_columns.length === required.primaryKey.length
      && row.primary_key_columns.every((column, index) =>
        typeof column === "string" && column === required.primaryKey[index]
      )
      && row.primary_key_validated === true
    );
  });
}

async function postgresStoragePhysicalRelationsAreCanonical(
  sql: PostgresReadinessTransaction,
  expectedRelationNames: readonly string[] = postgresStorageCanonicalRelationNames
) {
  const rows = await sql`
    /* postgres_storage_bootstrap_physical_relation_probe */
    SELECT
      relation.relname::text AS relation_name,
      relation.relkind::text AS relation_kind,
      relation.relpersistence::text AS relation_persistence,
      relation.relrowsecurity AS relation_row_security,
      relation.relforcerowsecurity AS relation_force_row_security
    FROM pg_catalog.pg_namespace AS namespace
    INNER JOIN pg_catalog.pg_class AS relation
      ON relation.relnamespace = namespace.oid
    WHERE namespace.nspname = 'public'
      AND relation.relname::text = ANY(${[...postgresStorageCanonicalRelationNames]}::text[])
  ` as Array<{
    relation_name: unknown;
    relation_kind: unknown;
    relation_persistence: unknown;
    relation_row_security: unknown;
    relation_force_row_security: unknown;
  }>;
  if (rows.length !== expectedRelationNames.length) return false;
  const rowsByName = new Map(rows.map((row) => [row.relation_name, row]));
  return expectedRelationNames.every((relationName) => {
    const row = rowsByName.get(relationName);
    return Boolean(
      row
      && row.relation_kind === "r"
      && row.relation_persistence === "p"
      && row.relation_row_security === false
      && row.relation_force_row_security === false
    );
  });
}

function normalizedPostgresDefinition(value: unknown) {
  return typeof value === "string" ? value.replace(/\s+/gu, " ").trim() : null;
}

async function postgresStorageTriggerContractsAreComplete(
  sql: PostgresReadinessTransaction,
  includeReadinessInvalidation: boolean,
  compatibilityVersion: "canonical" | "legacy-v1" = "canonical"
) {
  let rows = await sql`
    /* postgres_storage_readiness_invalidation_probe */
    SELECT
      relation.relkind::text AS relation_kind,
      (
        SELECT COUNT(*)::integer
        FROM pg_catalog.pg_rewrite AS rewrite_rule
        WHERE rewrite_rule.ev_class = relation.oid
      ) AS rewrite_rule_count,
      trigger.tgname::text AS trigger_name,
      trigger.tgenabled::text AS trigger_enabled,
      trigger.tgtype::integer AS trigger_type,
      pg_catalog.pg_get_triggerdef(trigger.oid, false) AS trigger_definition,
      trigger.tgnargs::integer AS trigger_argument_count,
      pg_catalog.octet_length(trigger.tgargs) = 0 AS trigger_arguments_empty,
      ARRAY(
        SELECT trigger_attribute.attname::text
        FROM unnest(trigger.tgattr::smallint[]) WITH ORDINALITY
          AS trigger_column(attribute_number, ordinality)
        INNER JOIN pg_catalog.pg_attribute AS trigger_attribute
          ON trigger_attribute.attrelid = relation.oid
         AND trigger_attribute.attnum = trigger_column.attribute_number
         AND trigger_attribute.attnum > 0
         AND NOT trigger_attribute.attisdropped
        ORDER BY trigger_column.ordinality
      ) AS trigger_update_columns,
      function_namespace.nspname::text AS function_schema,
      trigger_function.proname::text AS function_name,
      pg_catalog.format_type(trigger_function.prorettype, NULL) AS function_result_type,
      function_language.lanname::text AS function_language,
      trigger_function.prosecdef AS function_security_definer,
      trigger_function.provolatile::text AS function_volatility,
      trigger_function.proconfig AS function_config,
      trigger_function.prosrc AS function_source,
      trigger_function.proowner = relation.relowner AS function_owner_matches_relation,
      (
        SELECT COUNT(*) = 1
        FROM pg_catalog.pg_depend AS function_dependency
        WHERE function_dependency.classid = 'pg_catalog.pg_trigger'::pg_catalog.regclass
          AND function_dependency.objid = trigger.oid
          AND function_dependency.refclassid = 'pg_catalog.pg_proc'::pg_catalog.regclass
          AND function_dependency.refobjid = trigger.tgfoid
          AND function_dependency.deptype = 'n'
      ) AS function_dependency_exact,
      (
        SELECT COUNT(*) = 1
        FROM pg_catalog.pg_depend AS relation_dependency
        WHERE relation_dependency.classid = 'pg_catalog.pg_trigger'::pg_catalog.regclass
          AND relation_dependency.objid = trigger.oid
          AND relation_dependency.refclassid = 'pg_catalog.pg_class'::pg_catalog.regclass
          AND relation_dependency.refobjid = relation.oid
          AND relation_dependency.deptype = 'a'
      ) AS relation_dependency_exact
    FROM pg_catalog.pg_namespace AS namespace
    INNER JOIN pg_catalog.pg_class AS relation
      ON relation.relnamespace = namespace.oid
     AND relation.relname = 'app_state'
    LEFT JOIN pg_catalog.pg_trigger AS trigger
      ON trigger.tgrelid = relation.oid
     AND NOT trigger.tgisinternal
    LEFT JOIN pg_catalog.pg_proc AS trigger_function
      ON trigger_function.oid = trigger.tgfoid
    LEFT JOIN pg_catalog.pg_namespace AS function_namespace
      ON function_namespace.oid = trigger_function.pronamespace
    LEFT JOIN pg_catalog.pg_language AS function_language
      ON function_language.oid = trigger_function.prolang
    WHERE namespace.nspname = 'public'
  ` as PostgresStorageInvalidationCatalogRow[];

  const authorityGuards = rows.filter(row => row.trigger_name === "learner_authority_source_guard");
  if (authorityGuards.length) {
    const guard = authorityGuards[0];
    if (authorityGuards.length !== 1 || guard.relation_kind !== "r" || guard.rewrite_rule_count !== 0
      || guard.trigger_enabled !== "A" || guard.trigger_type !== 62 || guard.trigger_argument_count !== 0
      || guard.trigger_arguments_empty !== true || !Array.isArray(guard.trigger_update_columns) || guard.trigger_update_columns.length !== 0
      || guard.function_schema !== "learner_authority" || guard.function_name !== "guard_write"
      || guard.function_result_type !== "trigger" || guard.function_language !== "plpgsql" || guard.function_security_definer !== false
      || guard.function_volatility !== "v" || !isDeepStrictEqual(guard.function_config, ["search_path=pg_catalog, learner_authority"])
      || guard.function_source !== learnerAuthorityGuardBody || guard.function_owner_matches_relation !== true
      || guard.function_dependency_exact !== true || guard.relation_dependency_exact !== true
      || normalizedPostgresDefinition(guard.trigger_definition) !== "CREATE TRIGGER learner_authority_source_guard BEFORE INSERT OR DELETE OR UPDATE OR TRUNCATE ON public.app_state FOR EACH STATEMENT EXECUTE FUNCTION learner_authority.guard_write()") return false;
    rows = rows.filter(row => row !== guard);
  }
  if (rows.length !== (includeReadinessInvalidation ? 2 : 1)) return false;
  const rowsByTrigger = new Map<string, PostgresStorageInvalidationCatalogRow>();
  for (const row of rows) {
    if (typeof row.trigger_name !== "string" || rowsByTrigger.has(row.trigger_name)) return false;
    rowsByTrigger.set(row.trigger_name, row);
  }
  const invalidation = rowsByTrigger.get(postgresStorageInvalidationTriggerName);
  const compatibility = rowsByTrigger.get(postgresStorageCompatibilityTriggerName);
  const commonTriggerContractIsComplete = (
    row: PostgresStorageInvalidationCatalogRow | undefined,
    requireCanonicalSearchPath = true
  ) => Boolean(
    row
    && (row.relation_kind === "r" || row.relation_kind === "p")
    && row.rewrite_rule_count === 0
    && row.trigger_enabled === "O"
    && row.trigger_argument_count === 0
    && row.trigger_arguments_empty === true
    && row.function_schema === "public"
    && row.function_result_type === "trigger"
    && row.function_language === "plpgsql"
    && row.function_security_definer === false
    && row.function_volatility === "v"
    && row.function_owner_matches_relation === true
    && row.function_dependency_exact === true
    && row.relation_dependency_exact === true
    && (
      requireCanonicalSearchPath
        ? Array.isArray(row.function_config)
          && row.function_config.length === 1
          && row.function_config[0] === "search_path=pg_catalog, public"
        : row.function_config === null
    )
  );
  if (!commonTriggerContractIsComplete(
    compatibility,
    compatibilityVersion === "canonical"
  )) return false;
  const compatibilityIsComplete = Boolean(
    compatibility
    && compatibility.trigger_name === postgresStorageCompatibilityTriggerName
    && compatibility.trigger_type === 23
    && normalizedPostgresDefinition(compatibility.trigger_definition)
      === postgresStorageCompatibilityTriggerDefinition
    && Array.isArray(compatibility.trigger_update_columns)
    && compatibility.trigger_update_columns.length === postgresStorageCompatibilityUpdateColumns.length
    && compatibility.trigger_update_columns.every((column, index) =>
      column === postgresStorageCompatibilityUpdateColumns[index]
    )
    && compatibility.function_name === postgresStorageCompatibilityFunctionName
    && typeof compatibility.function_source === "string"
    && createHash("sha256")
      .update(normalizedPostgresDefinition(compatibility.function_source) ?? "")
      .digest("hex") === (
        compatibilityVersion === "canonical"
          ? postgresStorageCompatibilityFunctionSourceSha256
          : postgresStorageLegacyV1CompatibilityFunctionSourceSha256
      )
  );
  if (!compatibilityIsComplete || !includeReadinessInvalidation) {
    return compatibilityIsComplete && invalidation === undefined;
  }
  if (!commonTriggerContractIsComplete(invalidation)) return false;
  return Boolean(
    invalidation
    && invalidation.trigger_name === postgresStorageInvalidationTriggerName
    && invalidation.trigger_type === 21
    && normalizedPostgresDefinition(invalidation.trigger_definition)
      === postgresStorageInvalidationTriggerDefinition
    && Array.isArray(invalidation.trigger_update_columns)
    && invalidation.trigger_update_columns.length === postgresStorageInvalidationUpdateColumns.length
    && invalidation.trigger_update_columns.every((column, index) =>
      column === postgresStorageInvalidationUpdateColumns[index]
    )
    && invalidation.function_name === postgresStorageInvalidationFunctionName
    && normalizedPostgresDefinition(invalidation.function_source)
      === normalizedPostgresDefinition(postgresStorageInvalidationFunctionSource)
  );
}

async function postgresStorageReadinessInvalidationIsComplete(
  sql: PostgresReadinessTransaction
) {
  return postgresStorageTriggerContractsAreComplete(sql, true);
}

async function postgresStorageCanonicalCompatibilityTriggerIsComplete(
  sql: PostgresReadinessTransaction
) {
  return postgresStorageTriggerContractsAreComplete(sql, false);
}

async function postgresStorageLegacyV1CompatibilityTriggerIsComplete(
  sql: PostgresReadinessTransaction
) {
  return postgresStorageTriggerContractsAreComplete(sql, false, "legacy-v1");
}

function postgresStorageLegacySnapshotIsComplete(
  rows: Array<{ payload: unknown; revision: unknown }>
) {
  if (rows.length !== 1 || safePostgresRevision(rows[0]?.revision) === null) {
    return false;
  }
  try {
    validateCompletePostgresStorageSnapshot(rows[0]?.payload);
    return true;
  } catch {
    return false;
  }
}

async function postgresStorageNoReadinessMarkerIsComplete(
  sql: PostgresReadinessTransaction,
  compatibilityVersion: "canonical" | "legacy-v1"
) {
  if (!await postgresStoragePhysicalRelationsAreCanonical(
    sql,
    postgresStorageLegacyNoReadinessMarkerRelationNames
  )) return false;
  if (!await postgresStorageReadinessCatalogIsComplete(
    sql,
    postgresStorageLegacyNoReadinessMarkerRequiredColumns
  )) return false;
  if (!await (
    compatibilityVersion === "canonical"
      ? postgresStorageCanonicalCompatibilityTriggerIsComplete(sql)
      : postgresStorageLegacyV1CompatibilityTriggerIsComplete(sql)
  )) return false;
  if (!await postgresHotAuthReadinessCatalogIsComplete(sql)) return false;

  const orphanRows = await sql`
    /* postgres_storage_legacy_readiness_artifact_probe */
    SELECT NOT EXISTS (
      SELECT 1
      FROM pg_catalog.pg_proc AS routine
      INNER JOIN pg_catalog.pg_namespace AS namespace
        ON namespace.oid = routine.pronamespace
      WHERE namespace.nspname = 'public'
        AND routine.proname::text = ${postgresStorageInvalidationFunctionName}
    ) AS invalidation_function_absent
  ` as Array<{ invalidation_function_absent: boolean }>;
  if (
    orphanRows.length !== 1
    || orphanRows[0]?.invalidation_function_absent !== true
  ) return false;

  const snapshotRows = await sql`
    /* postgres_storage_legacy_snapshot_probe */
    SELECT state.payload, state.revision
    FROM public.app_state AS state
    WHERE state.id = ${stateRecordId}
      AND state.tenant_id = ${stateTenantId}
      AND state.state_kind = ${stateKind}
      AND state.schema_version = ${schemaVersion}
      AND (
        SELECT pg_catalog.count(*)
        FROM public.app_state AS counted_state
      ) = 1
  ` as Array<{ payload: unknown; revision: unknown }>;
  return postgresStorageLegacySnapshotIsComplete(snapshotRows);
}

async function postgresStorageLegacyNoReadinessMarkerIsComplete(
  sql: PostgresReadinessTransaction
) {
  return postgresStorageNoReadinessMarkerIsComplete(sql, "canonical");
}

async function postgresStorageLegacyV1NoReadinessMarkerIsComplete(
  sql: PostgresReadinessTransaction
) {
  return postgresStorageNoReadinessMarkerIsComplete(sql, "legacy-v1");
}

async function postgresStorageReadinessMarkerIsCurrent(
  sql: PostgresReadinessTransaction,
  state: PostgresStorageReadinessState
) {
  const rows = await sql`
    /* postgres_storage_readiness_marker_probe */
    SELECT EXISTS (
      SELECT 1
      FROM public.app_state AS state
      INNER JOIN public.app_state_readiness_markers AS marker
        ON marker.state_id = state.id
       AND marker.tenant_id = state.tenant_id
       AND marker.state_kind = state.state_kind
       AND marker.schema_version = state.schema_version
       AND marker.state_revision = state.revision
      WHERE state.id = ${state.id}
        AND state.tenant_id = ${state.tenantId}
        AND state.state_kind = ${state.stateKind}
        AND state.schema_version = ${state.schemaVersion}
        AND marker.contract_version = ${postgresStorageReadinessContractVersion}
        AND EXISTS (
          SELECT 1
          FROM public.auth_schema_migrations
          WHERE version = ${hotAuthSchemaVersion}
        )
    ) AS ready
  ` as Array<{ ready: boolean }>;
  return rows[0]?.ready === true;
}

export async function probePostgresStorageReadinessStrict(
  client: PostgresReadinessClient,
  state: PostgresStorageReadinessState,
  markerProbeContentionIsRetryable = false
) {
  return withBoundedPostgresReadinessTransaction(client, async (sql) => {
    if (!await postgresStorageReadinessCatalogIsComplete(sql)) return false;
    if (!await postgresStorageReadinessInvalidationIsComplete(sql)) return false;
    return postgresStorageReadinessMarkerIsCurrent(sql, state);
  }, markerProbeContentionIsRetryable);
}

export async function probePostgresStorageReadiness(
  client: PostgresReadinessClient,
  state: PostgresStorageReadinessState
) {
  try {
    return await probePostgresStorageReadinessStrict(client, state);
  } catch {
    return false;
  }
}

type SqliteStateMetadata = {
  revision: number;
  updatedAt: string;
};

let sqlite: DatabaseSync | null = null;
let postgresClient: postgres.Sql | null = null;
let postgresReadinessClient: postgres.Sql | null = null;
let aiTutorAuthAdmissionPostgresClient: postgres.Sql | null = null;
let aiTutorPolicyAdmissionPostgresClient: postgres.Sql | null = null;
let aiTutorRateAdmissionPostgresClient: postgres.Sql | null = null;
const aiTutorAuthAdmissionSlot = createAbortableAuthAdmissionSlot();
const aiTutorPolicyAdmissionSlot = createAbortableAuthAdmissionSlot();
const aiTutorRateAdmissionSlot = createAbortableAuthAdmissionSlot();
const postgresReadinessSlot = createAbortableAuthAdmissionSlot();
const aiTutorPersistenceLane = createAiTutorPersistenceLane();
let sqliteReadCache: Database | null = null;
let sqliteReadCacheUpdatedAt: string | null = null;
let sqliteReadCacheRevision: number | null = null;
let sqliteReadPromise: Promise<Database> | null = null;
const databaseIndexCache = new WeakMap<Database, DatabaseIndexes>();
const sqliteBusyTimeoutMs = 5_000;

function lessonPerfDebugEnabled() {
  const configured = process.env.LESSON_PERF_DEBUG?.trim().toLowerCase();
  return configured === "true" || configured === "1" || configured === "yes" || configured === "on";
}

function sqliteReadCacheDisabled() {
  const configured = process.env.HK_MATH_DISABLE_SQLITE_READ_CACHE?.trim().toLowerCase();
  return configured === "true" || configured === "1" || configured === "yes" || configured === "on";
}

function postgresHotAuthTablesEnabled() {
  if (storageProvider !== "postgres") return false;
  const configured = process.env.HK_MATH_POSTGRES_HOT_AUTH_TABLES?.trim().toLowerCase();
  return configured === "true" || configured === "1" || configured === "yes" || configured === "on";
}

function postgresHotAuthTablesShadowSyncEnabled() {
  return storageProvider === "postgres";
}

function postgresProjectionTablesShadowSyncEnabled() {
  return storageProvider === "postgres";
}

function logLessonPerf(label: string, startedAt: number) {
  if (!lessonPerfDebugEnabled()) return;
  console.info(`[lesson-perf] ${label}: ${Date.now() - startedAt}ms`);
}

function readCachedSqliteDatabase() {
  if (sqliteReadCacheDisabled()) return null;
  if (!sqliteReadCache) return null;
  const currentMetadata = currentSqliteStateMetadata();
  if (
    !currentMetadata ||
    currentMetadata.updatedAt !== sqliteReadCacheUpdatedAt ||
    currentMetadata.revision !== sqliteReadCacheRevision
  ) {
    clearSqliteReadCache();
    return null;
  }
  return sqliteReadCache;
}

function cacheSqliteDatabase(database: Database, metadata?: SqliteStateMetadata | null) {
  if (sqliteReadCacheDisabled()) {
    clearSqliteReadCache();
    return;
  }
  const currentMetadata = metadata ?? currentSqliteStateMetadata();
  if (!currentMetadata) {
    clearSqliteReadCache();
    return;
  }
  sqliteReadCache = database;
  sqliteReadCacheUpdatedAt = currentMetadata.updatedAt;
  sqliteReadCacheRevision = currentMetadata.revision;
}

function clearSqliteReadCache() {
  sqliteReadCache = null;
  sqliteReadCacheUpdatedAt = null;
  sqliteReadCacheRevision = null;
  sqliteReadPromise = null;
}

function sqliteStateMetadataFromRow(row?: StateRow): SqliteStateMetadata | null {
  if (
    typeof row?.updated_at !== "string" ||
    !Number.isSafeInteger(row.revision) ||
    (row.revision as number) < 1
  ) {
    return null;
  }
  return {
    revision: row.revision as number,
    updatedAt: row.updated_at
  };
}

function currentSqliteStateMetadata() {
  try {
    const row = getSqliteDatabase()
      .prepare("SELECT revision, updated_at FROM app_state WHERE id = ?")
      .get(stateRecordId) as StateRow | undefined;
    return sqliteStateMetadataFromRow(row);
  } catch {
    return null;
  }
}

function userTopicProgressKey(userId: string, topicId: string) {
  return `${userId}\u0000${topicId}`;
}

function userSlugProgressKey(userId: string, slug: string) {
  return `${userId}\u0000${slug}`;
}

function indexesForDatabase(database: Database) {
  const cached = databaseIndexCache.get(database);
  if (cached) return cached;

  const topicById = new Map(database.topics.map((topic) => [topic.id, topic]));
  const questionById = new Map(database.questions.map((question) => [question.id, question]));
  const lessonBySlug = new Map(database.lessons.map((lesson) => [lesson.slug, lesson]));
  const lessonByTopicId = new Map<string, LessonRecord>();
  const lessonsByCanonicalTopicId = new Map<string, LessonRecord[]>();
  const lessonBlocksBySlug = new Map<string, LessonBlockRecord[]>();
  const lessonProgressByUserTopicId = new Map<string, LessonProgressRecord>();
  const lessonProgressByUserSlug = new Map<string, LessonProgressRecord>();

  database.lessons.forEach((lesson) => {
    if (!lessonByTopicId.has(lesson.topic_id)) lessonByTopicId.set(lesson.topic_id, lesson);
    const topic = topicById.get(lesson.topic_id);
    const canonicalTopicId = lesson.canonical_topic_id ?? topic?.canonical_topic_id ?? lesson.topic_id;
    const canonicalLessons = lessonsByCanonicalTopicId.get(canonicalTopicId) ?? [];
    canonicalLessons.push(lesson);
    lessonsByCanonicalTopicId.set(canonicalTopicId, canonicalLessons);
  });

  database.lesson_blocks.forEach((block) => {
    const blocks = lessonBlocksBySlug.get(block.lesson_slug) ?? [];
    blocks.push(block);
    lessonBlocksBySlug.set(block.lesson_slug, blocks);
  });
  lessonBlocksBySlug.forEach((blocks) => blocks.sort((a, b) => a.sort_order - b.sort_order));

  database.lesson_progress.forEach((progress) => {
    lessonProgressByUserTopicId.set(userTopicProgressKey(progress.user_id, progress.topic_id), progress);
    if (progress.lesson_slug) {
      lessonProgressByUserSlug.set(userSlugProgressKey(progress.user_id, progress.lesson_slug), progress);
    }
  });

  const indexes = {
    topicById,
    questionById,
    lessonBySlug,
    lessonByTopicId,
    lessonsByCanonicalTopicId,
    lessonBlocksBySlug,
    lessonProgressByUserTopicId,
    lessonProgressByUserSlug
  };
  databaseIndexCache.set(database, indexes);
  return indexes;
}

function ensureSqliteAppStateMetadataColumns(storage: DatabaseSync) {
  const columns = new Set(
    (storage.prepare("PRAGMA table_info(app_state)").all() as Array<{ name?: unknown }>)
      .map((column) => (typeof column.name === "string" ? column.name : ""))
      .filter(Boolean)
  );

  if (!columns.has("tenant_id")) {
    storage.exec(`ALTER TABLE app_state ADD COLUMN tenant_id TEXT NOT NULL DEFAULT '${stateTenantId}'`);
  }
  if (!columns.has("state_kind")) {
    storage.exec(`ALTER TABLE app_state ADD COLUMN state_kind TEXT NOT NULL DEFAULT '${stateKind}'`);
  }
  if (!columns.has("revision")) {
    storage.exec("ALTER TABLE app_state ADD COLUMN revision INTEGER NOT NULL DEFAULT 0");
  }
}

function getSqliteDatabase() {
  if (sqlite) {
    if (
      !attestTeacherNoticeEmailOutboxSqliteSchema(sqlite) ||
      !attestTeacherNoticeEmailCronHeartbeatSqliteSchema(sqlite)
    ) {
      throw new Error("Teacher notice email outbox SQLite schema could not be attested.");
    }
    return sqlite;
  }

  sqlite = new DatabaseSync(dbPath);
  // Arm busy_timeout before WAL: journal conversion needs an exclusive lock,
  // and parallel workers should retry instead of failing immediately with SQLITE_BUSY.
  sqlite.exec(`
    PRAGMA busy_timeout = ${sqliteBusyTimeoutMs};
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      applied_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_state (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL DEFAULT '${stateTenantId}',
      state_kind TEXT NOT NULL DEFAULT '${stateKind}',
      schema_version INTEGER NOT NULL,
      revision INTEGER NOT NULL DEFAULT 0,
      payload TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS app_state_updated_at_idx
      ON app_state(updated_at);
  `);
  ensureSqliteAppStateMetadataColumns(sqlite);
  sqlite.exec(`
    CREATE INDEX IF NOT EXISTS app_state_tenant_kind_updated_at_idx
      ON app_state(tenant_id, state_kind, updated_at);
  `);
  sqlite.exec("BEGIN IMMEDIATE");
  try {
    sqlite.exec(teacherNoticeEmailOutboxSqliteSchema);
    if (!attestTeacherNoticeEmailOutboxSqliteSchema(sqlite)) {
      throw new Error("Teacher notice email outbox SQLite schema could not be attested.");
    }
    sqlite.exec("COMMIT");
  } catch (error) {
    try {
      sqlite.exec("ROLLBACK");
    } catch {
      // Preserve the exact migration or attestation failure.
    }
    throw error;
  }

  migrateTeacherNoticeEmailCronHeartbeatSqliteSchema(sqlite);

  // Idempotent on purpose: `node --test` runs test files in parallel processes that all open the
  // same .local/hk-math-db.sqlite, so a check-then-insert here loses the race on a fresh database
  // (both workers see no row, both INSERT, the loser dies with UNIQUE constraint failed).
  sqlite
    .prepare("INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?) ON CONFLICT(version) DO NOTHING")
    .run(schemaVersion, new Date().toISOString());

  return sqlite;
}

function openDedicatedSqliteTransactionConnection() {
  const storage = new DatabaseSync(dbPath);
  storage.exec(`
    PRAGMA busy_timeout = ${sqliteBusyTimeoutMs};
    PRAGMA foreign_keys = ON;
  `);
  return storage;
}

async function withSqliteImmediateTransaction<T>(
  operation: (storage: DatabaseSync) => T | Promise<T>
) {
  await mkdir(dbDirectory, { recursive: true });
  // Schema setup happens before the dedicated transaction is opened. Every
  // read-modify-write below then uses one connection from BEGIN through COMMIT.
  getSqliteDatabase();
  const storage = openDedicatedSqliteTransactionConnection();
  let transactionOpen = false;
  let operationFailed = false;
  try {
    storage.exec("BEGIN IMMEDIATE");
    transactionOpen = true;
    if (!attestTeacherNoticeEmailOutboxSqliteSchema(storage)) {
      throw new Error("Teacher notice email outbox SQLite schema could not be attested.");
    }
    const result = await operation(storage);
    storage.exec("COMMIT");
    transactionOpen = false;
    return result;
  } catch (error) {
    operationFailed = true;
    if (transactionOpen) {
      try {
        storage.exec("ROLLBACK");
      } catch {
        // SQLite may already have rolled the transaction back after an error.
      }
    }
    throw error;
  } finally {
    try {
      storage.close();
    } catch (closeError) {
      // Preserve the original mutation/rollback error. On a successful
      // transaction, failure to close the dedicated handle must still surface.
      if (!operationFailed) throw closeError;
    }
  }
}

function getPostgresClient() {
  if (postgresClient) return postgresClient;
  if (!postgresUrl) {
    throw new Error("POSTGRES_URL is required when HK_MATH_STORAGE_PROVIDER=postgres.");
  }

  // Reused across serverless invocations via the module-level `postgresClient` singleton
  // so warm instances skip the TCP+TLS handshake. On Neon, POSTGRES_URL should point at the
  // POOLED endpoint (the `-pooler` host) so connections go through PgBouncer; `prepare: false`
  // is required in that mode (transaction pooling does not support prepared statements) and a
  // small `max` keeps each instance within the pooler's per-connection budget.
  postgresClient = postgres(postgresUrl, {
    max: postgresGeneralMaxConnections,
    idle_timeout: 20,
    connect_timeout: 10,
    prepare: false
  });
  return postgresClient;
}

function createPostgresReadinessClient() {
  if (!postgresUrl) {
    throw new Error("POSTGRES_URL is required for Postgres storage readiness.");
  }
  const readinessUrl = new URL(postgresUrl);
  readinessUrl.searchParams.delete("statement_timeout");
  return postgres(readinessUrl.toString(), {
    max: 1,
    idle_timeout: 20,
    connect_timeout: 5,
    prepare: false,
    connection: {
      application_name: "mais-storage-readiness"
    }
  });
}

function getPostgresReadinessClient() {
  postgresReadinessClient ??= createPostgresReadinessClient();
  return postgresReadinessClient;
}

async function destroyPostgresReadinessClient(
  client: PostgresReadinessDestroyableClient
) {
  if (postgresReadinessClient === client) {
    postgresReadinessClient = null;
  }
  await client.end({ timeout: 0 });
}

function postgresReadinessAbortError() {
  return new DOMException("Postgres storage readiness exceeded its deadline.", "AbortError");
}

async function runAbortBoundedPostgresReadinessOperation<Result>({
  abortOperation,
  operation,
  signal
}: {
  abortOperation: () => Promise<unknown> | unknown;
  operation: () => Promise<Result>;
  signal: AbortSignal;
}): Promise<Result> {
  if (signal.aborted) throw postgresReadinessAbortError();

  let abortRequested = false;
  let rejectForAbort!: (error: DOMException) => void;
  const aborted = new Promise<never>((_resolve, reject) => {
    rejectForAbort = reject;
  });
  const onAbort = () => {
    if (abortRequested) return;
    abortRequested = true;
    void Promise.resolve()
      .then(abortOperation)
      .catch(() => undefined)
      .then(() => rejectForAbort(postgresReadinessAbortError()));
  };
  signal.addEventListener("abort", onAbort, { once: true });
  if (signal.aborted) onAbort();

  let operationResult: Promise<Result>;
  try {
    operationResult = Promise.resolve(operation());
  } catch (error) {
    signal.removeEventListener("abort", onAbort);
    if (signal.aborted) return aborted;
    throw error;
  }
  void operationResult.catch(() => undefined);

  try {
    const result = await Promise.race([operationResult, aborted]);
    if (signal.aborted) return aborted;
    return result;
  } catch (error) {
    if (signal.aborted) return aborted;
    throw error;
  } finally {
    signal.removeEventListener("abort", onAbort);
  }
}

async function runPostgresDurableReadinessWithinDeadline(
  includeDiagnosticsCounts = false
) {
  const signal = AbortSignal.timeout(postgresReadinessOperationDeadlineMs);
  return postgresReadinessSlot.run(signal, async () => {
    const client = getPostgresReadinessClient() as unknown as PostgresReadinessDestroyableClient;
    return runAbortBoundedPostgresReadinessOperation({
      abortOperation: () => destroyPostgresReadinessClient(client),
      operation: async () => {
        const durableReady = await probePostgresDurableReadinessStrict(
          client,
          currentPostgresStorageReadinessState()
        );
        if (!durableReady) return { counts: null, durableReady: false as const };
        return {
          counts: includeDiagnosticsCounts
            ? await countPostgresHotAuthRowsForAdminDiagnostics(client)
            : null,
          durableReady: true as const
        };
      },
      signal
    });
  });
}

async function hasCurrentPostgresSchemaMarker() {
  return (await probePostgresDurableReadinessStrict(
    getPostgresClient() as unknown as PostgresReadinessClient,
    currentPostgresStorageReadinessState(),
    true
  )) === true;
}

async function installPostgresStorageCompatibilityContract(
  sql: PostgresReadinessTransaction
) {
  await sql`
    CREATE OR REPLACE FUNCTION public.sync_ai_tutor_compatibility_from_state()
    RETURNS trigger
    LANGUAGE plpgsql
    SECURITY INVOKER
    SET search_path = pg_catalog, public
    AS $function$
    DECLARE
      class_enrollments_changed BOOLEAN := TRUE;
      old_state_payload JSONB := '{}'::jsonb;
      new_state_payload JSONB;
      teacher_classes_changed BOOLEAN := TRUE;
      policies_changed BOOLEAN := TRUE;
      tutor_messages_changed BOOLEAN := TRUE;
      tutor_usage_changed BOOLEAN := TRUE;
    BEGIN
      IF NEW.id <> 'primary' THEN
        RETURN NEW;
      END IF;

      new_state_payload := NEW.payload;
      IF pg_catalog.jsonb_typeof(new_state_payload) IS DISTINCT FROM 'object' THEN
        RAISE EXCEPTION 'Primary app state payload must be a JSON object.'
          USING ERRCODE = '22023';
      END IF;
      NEW.payload := new_state_payload;

      IF TG_OP = 'UPDATE' THEN
        old_state_payload := CASE
          WHEN pg_catalog.jsonb_typeof(OLD.payload) = 'string'
            THEN (OLD.payload #>> '{}')::pg_catalog.jsonb
          ELSE OLD.payload
        END;
        class_enrollments_changed := old_state_payload->'class_enrollments'
          IS DISTINCT FROM new_state_payload->'class_enrollments';
        teacher_classes_changed := old_state_payload->'teacher_classes'
          IS DISTINCT FROM new_state_payload->'teacher_classes';
        policies_changed := old_state_payload->'class_ai_tutor_policies'
          IS DISTINCT FROM new_state_payload->'class_ai_tutor_policies';
        tutor_messages_changed := old_state_payload->'ai_tutor_messages'
          IS DISTINCT FROM new_state_payload->'ai_tutor_messages';
        tutor_usage_changed := old_state_payload->'ai_tutor_usage'
          IS DISTINCT FROM new_state_payload->'ai_tutor_usage';
      END IF;

      IF teacher_classes_changed THEN
        WITH normalized_classes AS (
          SELECT DISTINCT ON (class_record->>'id')
            class_record->>'id' AS id,
            class_record->>'teacher_id' AS teacher_id,
            NULLIF(class_record->>'school_id', '') AS school_id,
            class_record->>'grade' AS grade,
            class_record->>'updated_at' AS updated_at,
            class_record
          FROM jsonb_array_elements(
            CASE WHEN jsonb_typeof(new_state_payload->'teacher_classes') = 'array'
              THEN new_state_payload->'teacher_classes' ELSE '[]'::jsonb END
          ) WITH ORDINALITY AS class_items(class_record, ordinality)
          WHERE COALESCE(class_record->>'id', '') <> ''
            AND COALESCE(class_record->>'teacher_id', '') <> ''
            AND COALESCE(class_record->>'grade', '') <> ''
            AND COALESCE(class_record->>'updated_at', '') <> ''
          ORDER BY class_record->>'id', ordinality DESC
        )
        INSERT INTO projection_teacher_classes (id, teacher_id, school_id, grade, updated_at, record)
        SELECT id, teacher_id, school_id, grade, updated_at, class_record
        FROM normalized_classes
        ON CONFLICT (id) DO UPDATE SET
          teacher_id = excluded.teacher_id,
          school_id = excluded.school_id,
          grade = excluded.grade,
          updated_at = excluded.updated_at,
          record = excluded.record;

        DELETE FROM projection_teacher_classes AS teacher_class
        WHERE NOT EXISTS (
          SELECT 1
          FROM jsonb_array_elements(
            CASE WHEN jsonb_typeof(new_state_payload->'teacher_classes') = 'array'
              THEN new_state_payload->'teacher_classes' ELSE '[]'::jsonb END
          ) AS class_items(class_record)
          WHERE class_record->>'id' = teacher_class.id
            AND COALESCE(class_record->>'teacher_id', '') <> ''
            AND COALESCE(class_record->>'grade', '') <> ''
            AND COALESCE(class_record->>'updated_at', '') <> ''
        );
      END IF;

      IF class_enrollments_changed THEN
        WITH normalized_enrollments AS (
          SELECT DISTINCT ON (enrollment_record->>'id')
            enrollment_record->>'id' AS id,
            enrollment_record->>'class_id' AS class_id,
            enrollment_record->>'student_id' AS student_id,
            enrollment_record
          FROM jsonb_array_elements(
            CASE WHEN jsonb_typeof(new_state_payload->'class_enrollments') = 'array'
              THEN new_state_payload->'class_enrollments' ELSE '[]'::jsonb END
          ) WITH ORDINALITY AS enrollment_items(enrollment_record, ordinality)
          WHERE COALESCE(enrollment_record->>'id', '') <> ''
            AND COALESCE(enrollment_record->>'class_id', '') <> ''
            AND COALESCE(enrollment_record->>'student_id', '') <> ''
          ORDER BY enrollment_record->>'id', ordinality DESC
        )
        INSERT INTO projection_class_enrollments (id, class_id, student_id, record)
        SELECT id, class_id, student_id, enrollment_record
        FROM normalized_enrollments
        ON CONFLICT (id) DO UPDATE SET
          class_id = excluded.class_id,
          student_id = excluded.student_id,
          record = excluded.record;

        DELETE FROM projection_class_enrollments AS enrollment
        WHERE NOT EXISTS (
          SELECT 1
          FROM jsonb_array_elements(
            CASE WHEN jsonb_typeof(new_state_payload->'class_enrollments') = 'array'
              THEN new_state_payload->'class_enrollments' ELSE '[]'::jsonb END
          ) AS enrollment_items(enrollment_record)
          WHERE enrollment_record->>'id' = enrollment.id
            AND COALESCE(enrollment_record->>'class_id', '') <> ''
            AND COALESCE(enrollment_record->>'student_id', '') <> ''
        );
      END IF;

      IF policies_changed THEN
        WITH normalized_policies AS (
          SELECT DISTINCT ON (policy_record->>'class_id')
            policy_record->>'class_id' AS class_id,
            policy_record
          FROM jsonb_array_elements(
            CASE WHEN jsonb_typeof(new_state_payload->'class_ai_tutor_policies') = 'array'
              THEN new_state_payload->'class_ai_tutor_policies' ELSE '[]'::jsonb END
          ) WITH ORDINALITY AS policy_items(policy_record, ordinality)
          WHERE COALESCE(policy_record->>'class_id', '') <> ''
          ORDER BY policy_record->>'class_id', ordinality DESC
        )
        INSERT INTO projection_class_ai_tutor_policies (class_id, record)
        SELECT class_id, policy_record
        FROM normalized_policies
        ON CONFLICT (class_id) DO UPDATE SET record = excluded.record;

        DELETE FROM projection_class_ai_tutor_policies AS policy
        WHERE NOT EXISTS (
          SELECT 1
          FROM jsonb_array_elements(
            CASE WHEN jsonb_typeof(new_state_payload->'class_ai_tutor_policies') = 'array'
              THEN new_state_payload->'class_ai_tutor_policies' ELSE '[]'::jsonb END
          ) AS policy_items(policy_record)
          WHERE policy_record->>'class_id' = policy.class_id
        );
      END IF;

      IF tutor_messages_changed THEN
        INSERT INTO projection_ai_tutor_messages (id, user_id, created_at, record)
        SELECT id, user_id, created_at, message_record
        FROM (
          SELECT DISTINCT ON (message_record->>'id')
            message_record->>'id' AS id,
            message_record->>'user_id' AS user_id,
            message_record->>'created_at' AS created_at,
            message_record,
            ordinality
          FROM jsonb_array_elements(
            CASE WHEN jsonb_typeof(new_state_payload->'ai_tutor_messages') = 'array'
              THEN new_state_payload->'ai_tutor_messages' ELSE '[]'::jsonb END
          ) WITH ORDINALITY AS message_items(message_record, ordinality)
          WHERE COALESCE(message_record->>'id', '') <> ''
            AND COALESCE(message_record->>'user_id', '') <> ''
            AND COALESCE(message_record->>'created_at', '') <> ''
          ORDER BY message_record->>'id', ordinality DESC
        ) AS normalized_messages
        ON CONFLICT (id) DO UPDATE SET
          user_id = excluded.user_id,
          created_at = excluded.created_at,
          record = excluded.record;

        DELETE FROM projection_ai_tutor_messages AS projected_message
        WHERE NOT EXISTS (
          SELECT 1
          FROM jsonb_array_elements(
            CASE WHEN jsonb_typeof(new_state_payload->'ai_tutor_messages') = 'array'
              THEN new_state_payload->'ai_tutor_messages' ELSE '[]'::jsonb END
          ) AS message_items(message_record)
          WHERE message_record->>'id' = projected_message.id
            AND COALESCE(message_record->>'user_id', '') <> ''
            AND COALESCE(message_record->>'created_at', '') <> ''
        );

        INSERT INTO ai_tutor_message_journal (id, user_id, created_at, record)
        SELECT
          message_record->>'id',
          message_record->>'user_id',
          message_record->>'created_at',
          message_record
        FROM jsonb_array_elements(
          CASE WHEN jsonb_typeof(new_state_payload->'ai_tutor_messages') = 'array'
            THEN new_state_payload->'ai_tutor_messages' ELSE '[]'::jsonb END
        ) AS message_items(message_record)
        WHERE COALESCE(message_record->>'id', '') <> ''
          AND COALESCE(message_record->>'user_id', '') <> ''
          AND COALESCE(message_record->>'created_at', '') <> ''
        ON CONFLICT (id) DO NOTHING;

        IF EXISTS (
          SELECT 1
          FROM jsonb_array_elements(
            CASE WHEN jsonb_typeof(new_state_payload->'ai_tutor_messages') = 'array'
              THEN new_state_payload->'ai_tutor_messages' ELSE '[]'::jsonb END
          ) AS message_items(message_record)
          JOIN ai_tutor_message_journal AS journal
            ON journal.id = message_record->>'id'
          WHERE journal.user_id IS DISTINCT FROM message_record->>'user_id'
            OR journal.created_at IS DISTINCT FROM message_record->>'created_at'
            OR journal.record IS DISTINCT FROM message_record
        ) THEN
          RAISE EXCEPTION 'AI Tutor message journal conflict during legacy compatibility sync.'
            USING ERRCODE = '23505';
        END IF;
      END IF;

      IF tutor_usage_changed THEN
        INSERT INTO ai_tutor_usage_journal (id, user_id, created_at, accounted_tokens, record)
        SELECT
          usage_record->>'id',
          usage_record->>'user_id',
          usage_record->>'created_at',
          CASE WHEN jsonb_typeof(usage_record->'total_tokens') = 'number'
            THEN (usage_record->>'total_tokens')::double precision
            ELSE
              CASE WHEN jsonb_typeof(usage_record->'prompt_tokens') = 'number'
                THEN (usage_record->>'prompt_tokens')::double precision ELSE 0 END
              + CASE WHEN jsonb_typeof(usage_record->'completion_tokens') = 'number'
                THEN (usage_record->>'completion_tokens')::double precision ELSE 0 END
          END,
          usage_record
        FROM jsonb_array_elements(
          CASE WHEN jsonb_typeof(new_state_payload->'ai_tutor_usage') = 'array'
            THEN new_state_payload->'ai_tutor_usage' ELSE '[]'::jsonb END
        ) AS usage_items(usage_record)
        WHERE COALESCE(usage_record->>'id', '') <> ''
          AND COALESCE(usage_record->>'user_id', '') <> ''
          AND COALESCE(usage_record->>'created_at', '') <> ''
        ON CONFLICT (id) DO NOTHING;

        IF EXISTS (
          SELECT 1
          FROM jsonb_array_elements(
            CASE WHEN jsonb_typeof(new_state_payload->'ai_tutor_usage') = 'array'
              THEN new_state_payload->'ai_tutor_usage' ELSE '[]'::jsonb END
          ) AS usage_items(usage_record)
          JOIN ai_tutor_usage_journal AS journal
            ON journal.id = usage_record->>'id'
          WHERE journal.user_id IS DISTINCT FROM usage_record->>'user_id'
            OR journal.created_at IS DISTINCT FROM usage_record->>'created_at'
            OR journal.accounted_tokens IS DISTINCT FROM (
              CASE WHEN jsonb_typeof(usage_record->'total_tokens') = 'number'
                THEN (usage_record->>'total_tokens')::double precision
                ELSE
                  CASE WHEN jsonb_typeof(usage_record->'prompt_tokens') = 'number'
                    THEN (usage_record->>'prompt_tokens')::double precision ELSE 0 END
                  + CASE WHEN jsonb_typeof(usage_record->'completion_tokens') = 'number'
                    THEN (usage_record->>'completion_tokens')::double precision ELSE 0 END
              END
            )
            OR journal.record IS DISTINCT FROM usage_record
        ) THEN
          RAISE EXCEPTION 'AI Tutor usage journal conflict during legacy compatibility sync.'
            USING ERRCODE = '23505';
        END IF;
      END IF;

      RETURN NEW;
    END;
    $function$
  `;
  await sql`
    CREATE OR REPLACE TRIGGER app_state_ai_tutor_compatibility
    BEFORE INSERT OR UPDATE OF payload ON public.app_state
    FOR EACH ROW
    WHEN (NEW.id = 'primary')
    EXECUTE FUNCTION public.sync_ai_tutor_compatibility_from_state()
  `;
}

async function installPostgresStorageReadinessMarkerContract(
  sql: PostgresReadinessTransaction
) {
  await sql`
    CREATE TABLE IF NOT EXISTS public.app_state_readiness_markers (
      state_id TEXT NOT NULL,
      tenant_id TEXT NOT NULL,
      state_kind TEXT NOT NULL,
      schema_version INTEGER NOT NULL,
      state_revision BIGINT NOT NULL,
      contract_version INTEGER NOT NULL,
      attested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (state_id, tenant_id, state_kind, schema_version)
    )
  `;
  await sql`
    CREATE OR REPLACE FUNCTION public.invalidate_app_state_readiness_marker()
    RETURNS trigger
    LANGUAGE plpgsql
    VOLATILE
    SECURITY INVOKER
    SET search_path = pg_catalog, public
    AS $mais_readiness$
    BEGIN
      IF TG_OP = 'UPDATE' THEN
        DELETE FROM public.app_state_readiness_markers
        WHERE state_id IN (OLD.id, NEW.id);
      ELSE
        DELETE FROM public.app_state_readiness_markers
        WHERE state_id = NEW.id;
      END IF;
      RETURN NEW;
    END
    $mais_readiness$
  `;
  await sql`
    DROP TRIGGER IF EXISTS app_state_readiness_invalidate ON public.app_state
  `;
  await sql`
    CREATE TRIGGER app_state_readiness_invalidate
    AFTER INSERT OR UPDATE OF id, payload, revision, tenant_id, state_kind, schema_version
    ON public.app_state
    FOR EACH ROW
    EXECUTE FUNCTION public.invalidate_app_state_readiness_marker()
  `;
}

type PostgresStorageBootstrapExpectedState = "any" | "empty";

async function bootstrapPostgresStateTables() {
  return bootstrapPostgresStateTablesOnClient(getPostgresClient(), {
    expectedState: "any",
    lockTimeout: "1000ms",
    statementTimeout: "5000ms"
  });
}

async function bootstrapPostgresStateTablesOnClient(
  sql: postgres.Sql,
  {
    expectedState,
    lockTimeout,
    statementTimeout
  }: {
    expectedState: PostgresStorageBootstrapExpectedState;
    lockTimeout: "1000ms" | "5000ms";
    statementTimeout: "5000ms" | "60000ms";
  }
) {
  return sql.begin(async (migrationSql) => {
    await migrationSql`
      SELECT
        pg_catalog.set_config('search_path', 'pg_catalog, public', true),
        pg_catalog.set_config('lock_timeout', ${lockTimeout}, true),
        pg_catalog.set_config('statement_timeout', ${statementTimeout}, true)
    `;
    try {
      await migrationSql`
        /* postgres_storage_contract_exclusive_advisory_lock */
        SELECT pg_catalog.pg_advisory_xact_lock(
          pg_catalog.hashtextextended(${postgresStorageContractAdvisoryLockKey}, 0)
        )
      `;
    } catch (error) {
      if (
        typeof error === "object"
        && error !== null
        && "code" in error
        && (error as { code?: unknown }).code === "55P03"
      ) {
        throw new PostgresAdvisoryBootstrapContentionError(error);
      }
      throw error;
    }
    if (expectedState === "empty") {
      const relationRows = await migrationSql<Array<{ relation_count: number }>>`
        /* postgres_storage_production_gate_empty_check */
        SELECT pg_catalog.count(*)::pg_catalog.int4 AS relation_count
        FROM pg_catalog.pg_class AS relation
        INNER JOIN pg_catalog.pg_namespace AS namespace
          ON namespace.oid = relation.relnamespace
        WHERE namespace.nspname = 'public'
          AND relation.relname::text = ANY(${[...postgresStorageCanonicalRelationNames]}::text[])
      `;
      if (relationRows.length !== 1 || relationRows[0]?.relation_count !== 0) {
        throw new Error("Postgres production schema operation plan changed.");
      }
    }
    const testLockHoldMs = process.env.NODE_ENV === "test"
      ? Number.parseInt(process.env.MAIS_TEST_POSTGRES_BOOTSTRAP_LOCK_HOLD_MS ?? "0", 10)
      : 0;
    if (Number.isInteger(testLockHoldMs) && testLockHoldMs >= 1_000 && testLockHoldMs <= 2_000) {
      // Integration-only contention hook. The harness observes pg_locks before
      // starting the competing process, so this is a deliberate hold rather
      // than timing-based coordination.
      await migrationSql`SELECT pg_catalog.pg_sleep(${testLockHoldMs / 1_000})`;
    }
      await migrationSql`
        CREATE TABLE IF NOT EXISTS public.app_state (
          id TEXT PRIMARY KEY,
          tenant_id TEXT NOT NULL DEFAULT 'platform',
          state_kind TEXT NOT NULL DEFAULT 'app-snapshot',
          schema_version INTEGER NOT NULL,
          revision BIGINT NOT NULL DEFAULT 0,
          payload JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL
        )
      `;
      await migrationSql`ALTER TABLE public.app_state ADD COLUMN IF NOT EXISTS tenant_id TEXT NOT NULL DEFAULT 'platform'`;
      await migrationSql`ALTER TABLE public.app_state ADD COLUMN IF NOT EXISTS state_kind TEXT NOT NULL DEFAULT 'app-snapshot'`;
      await migrationSql`ALTER TABLE public.app_state ADD COLUMN IF NOT EXISTS revision BIGINT NOT NULL DEFAULT 0`;
      await migrationSql`
        CREATE INDEX IF NOT EXISTS app_state_updated_at_idx
          ON public.app_state(updated_at)
      `;
      await migrationSql`
        CREATE INDEX IF NOT EXISTS app_state_tenant_kind_updated_at_idx
          ON public.app_state(tenant_id, state_kind, updated_at)
      `;
      await migrationSql`
        CREATE TABLE IF NOT EXISTS public.auth_schema_migrations (
          version INTEGER PRIMARY KEY,
          applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await installPostgresStorageReadinessMarkerContract(
        migrationSql as unknown as PostgresReadinessTransaction
      );
      await migrationSql`
        CREATE TABLE IF NOT EXISTS public.auth_users (
          id TEXT PRIMARY KEY,
          username TEXT NOT NULL,
          normalized_username TEXT NOT NULL,
          email TEXT,
          normalized_email TEXT,
          password_hash TEXT NOT NULL,
          password_salt TEXT NOT NULL,
          school_id TEXT,
          password_must_change BOOLEAN NOT NULL DEFAULT FALSE,
          session_revision INTEGER NOT NULL DEFAULT 1,
          disabled_at TEXT,
          role TEXT NOT NULL,
          created_at TEXT NOT NULL
        )
      `;
      await migrationSql`ALTER TABLE public.auth_users ADD COLUMN IF NOT EXISTS session_revision INTEGER NOT NULL DEFAULT 1`;
      await migrationSql`ALTER TABLE public.auth_users ADD COLUMN IF NOT EXISTS disabled_at TEXT`;
      await migrationSql`
        CREATE TABLE IF NOT EXISTS public.auth_student_profiles (
          user_id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          grade TEXT NOT NULL,
          curriculum_track TEXT,
          curriculum_region TEXT,
          textbook_publisher TEXT,
          parent_invite_code TEXT,
          avatar_id TEXT,
          avatar_image_data_url TEXT,
          avatar_media_object_key TEXT
        )
      `;
      await migrationSql`
        CREATE TABLE IF NOT EXISTS public.auth_user_settings (
          user_id TEXT PRIMARY KEY,
          language TEXT NOT NULL,
          theme TEXT NOT NULL,
          selected_grade TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )
      `;
      await migrationSql`
        CREATE TABLE IF NOT EXISTS public.auth_password_reset_tokens (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          token_hash TEXT NOT NULL,
          expires_at TEXT NOT NULL,
          used_at TEXT,
          created_at TEXT NOT NULL
        )
      `;
      await migrationSql`
        CREATE INDEX IF NOT EXISTS auth_users_normalized_username_idx
          ON public.auth_users(normalized_username)
      `;
      await migrationSql`
        CREATE INDEX IF NOT EXISTS auth_users_normalized_email_idx
          ON public.auth_users(normalized_email)
      `;
      await migrationSql`
        CREATE INDEX IF NOT EXISTS auth_student_profiles_user_id_idx
          ON public.auth_student_profiles(user_id)
      `;
      await migrationSql`
        CREATE INDEX IF NOT EXISTS auth_user_settings_user_id_idx
          ON public.auth_user_settings(user_id)
      `;
      await migrationSql`
        CREATE INDEX IF NOT EXISTS auth_password_reset_tokens_token_hash_idx
          ON public.auth_password_reset_tokens(token_hash)
      `;
      await migrationSql`
        CREATE INDEX IF NOT EXISTS auth_password_reset_tokens_expiry_idx
          ON public.auth_password_reset_tokens(expires_at, used_at)
      `;
      await migrationSql`
        CREATE TABLE IF NOT EXISTS public.projection_users (
          id TEXT PRIMARY KEY,
          role TEXT NOT NULL,
          record JSONB NOT NULL
        )
      `;
      await migrationSql`
        CREATE TABLE IF NOT EXISTS public.projection_student_profiles (
          user_id TEXT PRIMARY KEY,
          grade TEXT NOT NULL,
          curriculum_track TEXT,
          curriculum_region TEXT,
          textbook_publisher TEXT,
          record JSONB NOT NULL
        )
      `;
      await migrationSql`
        CREATE TABLE IF NOT EXISTS public.projection_user_settings (
          user_id TEXT PRIMARY KEY,
          selected_grade TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          record JSONB NOT NULL
        )
      `;
      await migrationSql`
        CREATE TABLE IF NOT EXISTS public.projection_topics (
          id TEXT PRIMARY KEY,
          grade TEXT NOT NULL,
          curriculum_track TEXT NOT NULL,
          curriculum_region TEXT,
          textbook_publisher TEXT,
          sort_order INTEGER NOT NULL DEFAULT 0,
          record JSONB NOT NULL
        )
      `;
      await migrationSql`
        CREATE TABLE IF NOT EXISTS public.projection_questions (
          id TEXT PRIMARY KEY,
          grade TEXT NOT NULL,
          topic_id TEXT NOT NULL,
          curriculum_track TEXT NOT NULL,
          curriculum_region TEXT,
          textbook_publisher TEXT,
          record JSONB NOT NULL
        )
      `;
      await migrationSql`
        CREATE TABLE IF NOT EXISTS public.projection_attempts (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          question_id TEXT NOT NULL,
          created_at TEXT NOT NULL,
          record JSONB NOT NULL
        )
      `;
      await migrationSql`
        CREATE TABLE IF NOT EXISTS public.projection_mistake_book_items (
          user_id TEXT NOT NULL,
          question_id TEXT NOT NULL,
          mastered BOOLEAN NOT NULL DEFAULT FALSE,
          last_attempt_at TEXT NOT NULL,
          record JSONB NOT NULL,
          PRIMARY KEY (user_id, question_id)
        )
      `;
      await migrationSql`
        CREATE TABLE IF NOT EXISTS public.projection_learning_events (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          type TEXT NOT NULL,
          source TEXT NOT NULL,
          grade TEXT NOT NULL,
          topic_id TEXT NOT NULL,
          question_id TEXT,
          created_at TEXT NOT NULL,
          record JSONB NOT NULL
        )
      `;
      await migrationSql`
        CREATE TABLE IF NOT EXISTS public.projection_lesson_progress (
          user_id TEXT NOT NULL,
          topic_id TEXT NOT NULL,
          lesson_slug TEXT,
          status TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          record JSONB NOT NULL,
          PRIMARY KEY (user_id, topic_id)
        )
      `;
      await migrationSql`
        CREATE TABLE IF NOT EXISTS public.projection_visualization_events (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          topic_id TEXT NOT NULL,
          source TEXT NOT NULL,
          created_at TEXT NOT NULL,
          record JSONB NOT NULL
        )
      `;
      await migrationSql`
        CREATE TABLE IF NOT EXISTS public.projection_visualization_sessions (
          user_id TEXT NOT NULL,
          module_id TEXT NOT NULL,
          topic_id TEXT NOT NULL,
          source TEXT NOT NULL,
          explored BOOLEAN NOT NULL DEFAULT FALSE,
          completed_at TEXT,
          updated_at TEXT NOT NULL,
          record JSONB NOT NULL,
          PRIMARY KEY (user_id, module_id, topic_id)
        )
      `;
      await migrationSql`
        CREATE TABLE IF NOT EXISTS public.projection_school_memberships (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          class_id TEXT,
          role TEXT NOT NULL,
          record JSONB NOT NULL
        )
      `;
      await migrationSql`
        CREATE TABLE IF NOT EXISTS public.projection_teacher_classes (
          id TEXT PRIMARY KEY,
          teacher_id TEXT NOT NULL,
          school_id TEXT,
          grade TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          record JSONB NOT NULL
        )
      `;
      await migrationSql`
        CREATE TABLE IF NOT EXISTS public.projection_class_enrollments (
          id TEXT PRIMARY KEY,
          class_id TEXT NOT NULL,
          student_id TEXT NOT NULL,
          record JSONB NOT NULL
        )
      `;
      await migrationSql`
        CREATE TABLE IF NOT EXISTS public.projection_class_ai_tutor_policies (
          class_id TEXT PRIMARY KEY,
          record JSONB NOT NULL
        )
      `;
      await migrationSql`
        CREATE TABLE IF NOT EXISTS public.projection_assignments (
          id TEXT PRIMARY KEY,
          class_id TEXT NOT NULL,
          target_id TEXT,
          status TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          record JSONB NOT NULL
        )
      `;
      await migrationSql`
        CREATE TABLE IF NOT EXISTS public.projection_submissions (
          id TEXT PRIMARY KEY,
          assignment_id TEXT NOT NULL,
          student_id TEXT NOT NULL,
          status TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          record JSONB NOT NULL
        )
      `;
      await migrationSql`
        CREATE TABLE IF NOT EXISTS public.projection_assignment_teacher_reviews (
          id TEXT PRIMARY KEY,
          submission_id TEXT NOT NULL,
          reviewed_by TEXT NOT NULL,
          created_at TEXT NOT NULL,
          record JSONB NOT NULL
        )
      `;
      await migrationSql`
        CREATE TABLE IF NOT EXISTS public.projection_teacher_messages (
          id TEXT PRIMARY KEY,
          teacher_id TEXT NOT NULL,
          class_id TEXT,
          student_id TEXT NOT NULL,
          status TEXT NOT NULL,
          priority TEXT NOT NULL,
          last_message_at TEXT NOT NULL,
          record JSONB NOT NULL
        )
      `;
      await migrationSql`
        CREATE TABLE IF NOT EXISTS public.projection_ai_tutor_messages (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          created_at TEXT NOT NULL,
          record JSONB NOT NULL
        )
      `;
      await migrationSql`
        CREATE TABLE IF NOT EXISTS public.ai_tutor_message_journal (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          created_at TEXT NOT NULL,
          record JSONB NOT NULL
        )
      `;
      await migrationSql`
        CREATE TABLE IF NOT EXISTS public.ai_tutor_usage_journal (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          created_at TEXT NOT NULL,
          accounted_tokens DOUBLE PRECISION NOT NULL DEFAULT 0,
          record JSONB NOT NULL
        )
      `;
      await migrationSql`
        /* postgres_storage_bootstrap_final_relation_lock */
        LOCK TABLE
          public.app_state,
          public.app_state_readiness_markers,
          public.auth_schema_migrations,
          public.ai_tutor_message_journal,
          public.ai_tutor_usage_journal,
          public.auth_users,
          public.auth_student_profiles,
          public.auth_user_settings,
          public.auth_password_reset_tokens
        IN SHARE ROW EXCLUSIVE MODE
      `;
      if (!await postgresStoragePhysicalRelationsAreCanonical(
        migrationSql as unknown as PostgresReadinessTransaction
      )) {
        throw new Error("Postgres storage readiness is unavailable.");
      }
      await installPostgresStorageCompatibilityContract(
        migrationSql as unknown as PostgresReadinessTransaction
      );
      await migrationSql`
        CREATE TABLE IF NOT EXISTS public.ai_governance_rate_limit_events (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          capability TEXT NOT NULL,
          action TEXT NOT NULL CHECK (action IN ('request-admitted', 'rate-limit-blocked')),
          reason TEXT NOT NULL,
          metadata_json JSONB,
          created_at TEXT NOT NULL
        )
      `;
      await migrationSql`
        CREATE TABLE IF NOT EXISTS public.projection_reward_point_ledger (
          id TEXT PRIMARY KEY,
          student_id TEXT NOT NULL,
          created_at TEXT NOT NULL,
          record JSONB NOT NULL
        )
      `;
      await migrationSql`
        CREATE TABLE IF NOT EXISTS public.projection_reward_redemptions (
          id TEXT PRIMARY KEY,
          student_id TEXT NOT NULL,
          status TEXT NOT NULL,
          requested_at TEXT NOT NULL,
          record JSONB NOT NULL
        )
      `;
      await migrationSql`
        CREATE TABLE IF NOT EXISTS public.projection_gamification_events (
          id TEXT PRIMARY KEY,
          student_id TEXT NOT NULL,
          source TEXT NOT NULL,
          source_key TEXT NOT NULL,
          created_at TEXT NOT NULL,
          record JSONB NOT NULL
        )
      `;
      await migrationSql`CREATE INDEX IF NOT EXISTS projection_users_role_idx ON public.projection_users(role)`;
      await migrationSql`CREATE INDEX IF NOT EXISTS projection_student_profiles_grade_idx ON public.projection_student_profiles(grade)`;
      await migrationSql`CREATE INDEX IF NOT EXISTS projection_topics_grade_idx ON public.projection_topics(grade, sort_order)`;
      await migrationSql`CREATE INDEX IF NOT EXISTS projection_topics_curriculum_idx ON public.projection_topics(curriculum_track, curriculum_region, textbook_publisher, grade, sort_order)`;
      await migrationSql`CREATE INDEX IF NOT EXISTS projection_questions_topic_idx ON public.projection_questions(topic_id)`;
      await migrationSql`CREATE INDEX IF NOT EXISTS projection_questions_grade_idx ON public.projection_questions(grade)`;
      await migrationSql`CREATE INDEX IF NOT EXISTS projection_attempts_user_created_at_idx ON public.projection_attempts(user_id, created_at DESC)`;
      await migrationSql`CREATE INDEX IF NOT EXISTS projection_attempts_question_idx ON public.projection_attempts(question_id)`;
      await migrationSql`CREATE INDEX IF NOT EXISTS projection_mistake_book_user_last_attempt_idx ON public.projection_mistake_book_items(user_id, mastered, last_attempt_at DESC)`;
      await migrationSql`CREATE INDEX IF NOT EXISTS projection_learning_events_user_created_at_idx ON public.projection_learning_events(user_id, created_at DESC)`;
      await migrationSql`CREATE INDEX IF NOT EXISTS projection_learning_events_user_topic_created_at_idx ON public.projection_learning_events(user_id, topic_id, created_at DESC)`;
      await migrationSql`CREATE INDEX IF NOT EXISTS projection_lesson_progress_user_topic_idx ON public.projection_lesson_progress(user_id, topic_id)`;
      await migrationSql`CREATE INDEX IF NOT EXISTS projection_visualization_events_user_topic_idx ON public.projection_visualization_events(user_id, topic_id, created_at DESC)`;
      await migrationSql`CREATE INDEX IF NOT EXISTS projection_visualization_sessions_user_topic_idx ON public.projection_visualization_sessions(user_id, topic_id, updated_at DESC)`;
      await migrationSql`CREATE INDEX IF NOT EXISTS projection_school_memberships_user_class_idx ON public.projection_school_memberships(user_id, class_id, role)`;
      await migrationSql`CREATE INDEX IF NOT EXISTS projection_teacher_classes_teacher_idx ON public.projection_teacher_classes(teacher_id, updated_at DESC)`;
      await migrationSql`CREATE INDEX IF NOT EXISTS projection_class_enrollments_class_idx ON public.projection_class_enrollments(class_id, student_id)`;
      await migrationSql`CREATE INDEX IF NOT EXISTS projection_class_enrollments_student_idx ON public.projection_class_enrollments(student_id, class_id)`;
      await migrationSql`CREATE INDEX IF NOT EXISTS projection_class_ai_tutor_policies_class_idx ON public.projection_class_ai_tutor_policies(class_id)`;
      await migrationSql`CREATE INDEX IF NOT EXISTS projection_assignments_class_idx ON public.projection_assignments(class_id, updated_at DESC)`;
      await migrationSql`CREATE INDEX IF NOT EXISTS projection_submissions_assignment_idx ON public.projection_submissions(assignment_id, updated_at DESC)`;
      await migrationSql`CREATE INDEX IF NOT EXISTS projection_submissions_student_idx ON public.projection_submissions(student_id, updated_at DESC)`;
      await migrationSql`CREATE INDEX IF NOT EXISTS projection_assignment_teacher_reviews_submission_idx ON public.projection_assignment_teacher_reviews(submission_id, created_at DESC)`;
      await migrationSql`CREATE INDEX IF NOT EXISTS projection_teacher_messages_teacher_idx ON public.projection_teacher_messages(teacher_id, last_message_at DESC)`;
      await migrationSql`CREATE INDEX IF NOT EXISTS projection_teacher_messages_class_idx ON public.projection_teacher_messages(class_id, last_message_at DESC)`;
      await migrationSql`CREATE INDEX IF NOT EXISTS projection_ai_tutor_messages_user_idx ON public.projection_ai_tutor_messages(user_id, created_at DESC)`;
      await migrationSql`CREATE INDEX IF NOT EXISTS ai_tutor_message_journal_user_idx ON public.ai_tutor_message_journal(user_id, created_at DESC)`;
      await migrationSql`CREATE INDEX IF NOT EXISTS ai_tutor_usage_journal_user_idx ON public.ai_tutor_usage_journal(user_id, created_at DESC)`;
      await migrationSql`
        CREATE INDEX IF NOT EXISTS ai_governance_rate_limit_events_user_capability_idx
          ON public.ai_governance_rate_limit_events(user_id, capability, action, created_at ASC)
      `;
      await migrationSql`CREATE INDEX IF NOT EXISTS projection_reward_point_ledger_student_idx ON public.projection_reward_point_ledger(student_id, created_at DESC)`;
      await migrationSql`CREATE INDEX IF NOT EXISTS projection_reward_redemptions_student_idx ON public.projection_reward_redemptions(student_id, requested_at DESC)`;
      await migrationSql`CREATE INDEX IF NOT EXISTS projection_gamification_events_student_idx ON public.projection_gamification_events(student_id, created_at DESC)`;
      await ensureInitialPostgresState(migrationSql);
        await migrationSql`
          UPDATE public.app_state
          SET payload = (payload #>> '{}')::pg_catalog.jsonb
          WHERE id = ${stateRecordId}
            AND pg_catalog.jsonb_typeof(payload) = 'string'
            AND NOT EXISTS (
              SELECT 1
              FROM public.auth_schema_migrations
              WHERE version = ${hotAuthSchemaVersion}
            )
        `;
        await migrationSql`
          SELECT payload
          FROM public.app_state
          WHERE id = ${stateRecordId}
          FOR UPDATE OF app_state
        `;
        const classroomSourceRows = await migrationSql<Array<{
          class_ids_unique: boolean;
          class_records_valid: boolean;
          enrollments_array_valid: boolean;
          enrollment_ids_unique: boolean;
          enrollment_records_valid: boolean;
          enrollments_resolve: boolean;
          policies_array_valid: boolean;
          policies_resolve: boolean;
          policy_ids_unique: boolean;
          policy_records_valid: boolean;
          teacher_classes_array_valid: boolean;
        }>>`
        WITH snapshot AS (
          SELECT payload
          FROM app_state
          WHERE id = ${stateRecordId}
        ), class_items AS (
          SELECT class_record
          FROM snapshot
          CROSS JOIN LATERAL jsonb_array_elements(
            CASE WHEN jsonb_typeof(payload->'teacher_classes') = 'array'
              THEN payload->'teacher_classes' ELSE '[]'::jsonb END
          )
            AS items(class_record)
        ), enrollment_items AS (
          SELECT enrollment_record
          FROM snapshot
          CROSS JOIN LATERAL jsonb_array_elements(
            CASE WHEN jsonb_typeof(payload->'class_enrollments') = 'array'
              THEN payload->'class_enrollments' ELSE '[]'::jsonb END
          )
            AS items(enrollment_record)
        ), policy_items AS (
          SELECT policy_record
          FROM snapshot
          CROSS JOIN LATERAL jsonb_array_elements(
            CASE WHEN jsonb_typeof(payload->'class_ai_tutor_policies') = 'array'
              THEN payload->'class_ai_tutor_policies' ELSE '[]'::jsonb END
          )
            AS items(policy_record)
        )
        SELECT
          jsonb_typeof(payload->'teacher_classes') = 'array' AS teacher_classes_array_valid,
          jsonb_typeof(payload->'class_enrollments') = 'array' AS enrollments_array_valid,
          jsonb_typeof(payload->'class_ai_tutor_policies') = 'array' AS policies_array_valid,
          (SELECT COUNT(*) FROM class_items) = (
            SELECT COUNT(*) FROM class_items
            WHERE COALESCE(class_record->>'id', '') <> ''
              AND COALESCE(class_record->>'teacher_id', '') <> ''
              AND COALESCE(class_record->>'grade', '') <> ''
              AND COALESCE(class_record->>'updated_at', '') <> ''
          ) AS class_records_valid,
          (SELECT COUNT(*) FROM class_items) = (
            SELECT COUNT(DISTINCT class_record->>'id') FROM class_items
          ) AS class_ids_unique,
          (SELECT COUNT(*) FROM enrollment_items) = (
            SELECT COUNT(*) FROM enrollment_items
            WHERE COALESCE(enrollment_record->>'id', '') <> ''
              AND COALESCE(enrollment_record->>'class_id', '') <> ''
              AND COALESCE(enrollment_record->>'student_id', '') <> ''
          ) AS enrollment_records_valid,
          (SELECT COUNT(*) FROM enrollment_items) = (
            SELECT COUNT(DISTINCT enrollment_record->>'id') FROM enrollment_items
          ) AS enrollment_ids_unique,
          NOT EXISTS (
            SELECT 1
            FROM enrollment_items AS enrollment
            WHERE NOT EXISTS (
              SELECT 1 FROM class_items AS teacher_class
              WHERE teacher_class.class_record->>'id' = enrollment.enrollment_record->>'class_id'
            )
          ) AS enrollments_resolve,
          (SELECT COUNT(*) FROM policy_items) = (
            SELECT COUNT(*) FROM policy_items
            WHERE COALESCE(policy_record->>'class_id', '') <> ''
              AND policy_record->>'mode' IN ('open', 'limited', 'fallback-only')
              AND CASE
                WHEN jsonb_typeof(policy_record->'per_student_minute_limit') = 'number'
                THEN (policy_record->>'per_student_minute_limit')::numeric
                  BETWEEN ${minClassAiTutorPerStudentMinuteLimit}
                    AND ${maxClassAiTutorPerStudentMinuteLimit}
                  AND trunc((policy_record->>'per_student_minute_limit')::numeric)
                    = (policy_record->>'per_student_minute_limit')::numeric
                ELSE FALSE
              END
              AND CASE
                WHEN jsonb_typeof(policy_record->'per_student_hour_limit') = 'number'
                THEN (policy_record->>'per_student_hour_limit')::numeric
                  BETWEEN ${minClassAiTutorPerStudentHourLimit}
                    AND ${maxClassAiTutorPerStudentHourLimit}
                  AND trunc((policy_record->>'per_student_hour_limit')::numeric)
                    = (policy_record->>'per_student_hour_limit')::numeric
                ELSE FALSE
              END
              AND (
                NOT (policy_record ? 'previous_live_mode')
                OR policy_record->'previous_live_mode' = 'null'::jsonb
                OR policy_record->>'previous_live_mode' IN ('open', 'limited')
              )
          ) AS policy_records_valid,
          (SELECT COUNT(*) FROM policy_items) = (
            SELECT COUNT(DISTINCT policy_record->>'class_id') FROM policy_items
          ) AS policy_ids_unique,
          NOT EXISTS (
            SELECT 1
            FROM policy_items AS policy
            WHERE NOT EXISTS (
              SELECT 1 FROM class_items AS teacher_class
              WHERE teacher_class.class_record->>'id' = policy.policy_record->>'class_id'
            )
          ) AS policies_resolve
        FROM snapshot
        `;
        const classroomSource = classroomSourceRows[0];
        const failedClassroomChecks = classroomSource
          ? Object.entries(classroomSource)
            .filter(([, value]) => value !== true)
            .map(([key]) => key)
          : ["snapshot_missing"];
        if (failedClassroomChecks.length) {
          throw new Error(
            `AI Tutor classroom source data failed migration validation (${failedClassroomChecks.join(",")}).`
          );
        }
        await migrationSql`
        INSERT INTO projection_teacher_classes (id, teacher_id, school_id, grade, updated_at, record)
        SELECT id, teacher_id, school_id, grade, updated_at, class_record
        FROM (
          SELECT DISTINCT ON (class_record->>'id')
            class_record->>'id' AS id,
            class_record->>'teacher_id' AS teacher_id,
            NULLIF(class_record->>'school_id', '') AS school_id,
            class_record->>'grade' AS grade,
            class_record->>'updated_at' AS updated_at,
            class_record
          FROM app_state AS state
          CROSS JOIN LATERAL jsonb_array_elements(
            CASE WHEN jsonb_typeof(state.payload->'teacher_classes') = 'array'
              THEN state.payload->'teacher_classes' ELSE '[]'::jsonb END
          ) WITH ORDINALITY AS class_items(class_record, ordinality)
          WHERE state.id = ${stateRecordId}
            AND COALESCE(class_record->>'id', '') <> ''
            AND COALESCE(class_record->>'teacher_id', '') <> ''
            AND COALESCE(class_record->>'grade', '') <> ''
            AND COALESCE(class_record->>'updated_at', '') <> ''
          ORDER BY class_record->>'id', ordinality DESC
        ) AS normalized_classes
        ON CONFLICT (id) DO UPDATE SET
          teacher_id = excluded.teacher_id,
          school_id = excluded.school_id,
          grade = excluded.grade,
          updated_at = excluded.updated_at,
          record = excluded.record
        `;
        await migrationSql`
        DELETE FROM projection_teacher_classes AS teacher_class
        WHERE NOT EXISTS (
          SELECT 1
          FROM app_state AS state
          CROSS JOIN LATERAL jsonb_array_elements(
            CASE WHEN jsonb_typeof(state.payload->'teacher_classes') = 'array'
              THEN state.payload->'teacher_classes' ELSE '[]'::jsonb END
          ) AS class_items(class_record)
          WHERE state.id = ${stateRecordId}
            AND class_record->>'id' = teacher_class.id
            AND COALESCE(class_record->>'teacher_id', '') <> ''
            AND COALESCE(class_record->>'grade', '') <> ''
            AND COALESCE(class_record->>'updated_at', '') <> ''
        )
        `;
        await migrationSql`
        INSERT INTO projection_class_enrollments (id, class_id, student_id, record)
        SELECT id, class_id, student_id, enrollment_record
        FROM (
          SELECT DISTINCT ON (enrollment_record->>'id')
            enrollment_record->>'id' AS id,
            enrollment_record->>'class_id' AS class_id,
            enrollment_record->>'student_id' AS student_id,
            enrollment_record
          FROM app_state AS state
          CROSS JOIN LATERAL jsonb_array_elements(
            CASE WHEN jsonb_typeof(state.payload->'class_enrollments') = 'array'
              THEN state.payload->'class_enrollments' ELSE '[]'::jsonb END
          ) WITH ORDINALITY AS enrollment_items(enrollment_record, ordinality)
          WHERE state.id = ${stateRecordId}
            AND COALESCE(enrollment_record->>'id', '') <> ''
            AND COALESCE(enrollment_record->>'class_id', '') <> ''
            AND COALESCE(enrollment_record->>'student_id', '') <> ''
          ORDER BY enrollment_record->>'id', ordinality DESC
        ) AS normalized_enrollments
        ON CONFLICT (id) DO UPDATE SET
          class_id = excluded.class_id,
          student_id = excluded.student_id,
          record = excluded.record
        `;
        await migrationSql`
        DELETE FROM projection_class_enrollments AS enrollment
        WHERE NOT EXISTS (
          SELECT 1
          FROM app_state AS state
          CROSS JOIN LATERAL jsonb_array_elements(
            CASE WHEN jsonb_typeof(state.payload->'class_enrollments') = 'array'
              THEN state.payload->'class_enrollments' ELSE '[]'::jsonb END
          ) AS enrollment_items(enrollment_record)
          WHERE state.id = ${stateRecordId}
            AND enrollment_record->>'id' = enrollment.id
            AND COALESCE(enrollment_record->>'class_id', '') <> ''
            AND COALESCE(enrollment_record->>'student_id', '') <> ''
        )
        `;
        await migrationSql`
        INSERT INTO projection_class_ai_tutor_policies (class_id, record)
        SELECT class_id, policy_record
        FROM (
          SELECT DISTINCT ON (policy_record->>'class_id')
            policy_record->>'class_id' AS class_id,
            policy_record
          FROM app_state AS state
          CROSS JOIN LATERAL jsonb_array_elements(
            CASE
              WHEN jsonb_typeof(state.payload->'class_ai_tutor_policies') = 'array'
                THEN state.payload->'class_ai_tutor_policies'
              ELSE '[]'::jsonb
            END
          ) WITH ORDINALITY AS policy_items(policy_record, ordinality)
          WHERE state.id = ${stateRecordId}
            AND COALESCE(policy_record->>'class_id', '') <> ''
          ORDER BY policy_record->>'class_id', ordinality DESC
        ) AS normalized_policies
        ON CONFLICT (class_id) DO UPDATE SET record = excluded.record
        `;
        await migrationSql`
        DELETE FROM projection_class_ai_tutor_policies AS policy
        WHERE NOT EXISTS (
          SELECT 1
          FROM app_state AS state
          CROSS JOIN LATERAL jsonb_array_elements(
            CASE WHEN jsonb_typeof(state.payload->'class_ai_tutor_policies') = 'array'
              THEN state.payload->'class_ai_tutor_policies' ELSE '[]'::jsonb END
          ) AS policy_items(policy_record)
          WHERE state.id = ${stateRecordId}
            AND policy_record->>'class_id' = policy.class_id
            AND COALESCE(policy_record->>'class_id', '') <> ''
        )
        `;
        const classroomProjectionRows = await migrationSql<Array<{ classroom_projection_ready: boolean }>>`
        WITH snapshot AS (
          SELECT payload
          FROM app_state
          WHERE id = ${stateRecordId}
        ), expected_classes AS (
          SELECT DISTINCT ON (class_record->>'id')
            class_record->>'id' AS id,
            class_record->>'teacher_id' AS teacher_id,
            NULLIF(class_record->>'school_id', '') AS school_id,
            class_record->>'grade' AS grade,
            class_record->>'updated_at' AS updated_at,
            class_record
          FROM snapshot
          CROSS JOIN LATERAL jsonb_array_elements(
            CASE WHEN jsonb_typeof(payload->'teacher_classes') = 'array'
              THEN payload->'teacher_classes' ELSE '[]'::jsonb END
          ) WITH ORDINALITY AS class_items(class_record, ordinality)
          WHERE COALESCE(class_record->>'id', '') <> ''
            AND COALESCE(class_record->>'teacher_id', '') <> ''
            AND COALESCE(class_record->>'grade', '') <> ''
            AND COALESCE(class_record->>'updated_at', '') <> ''
          ORDER BY class_record->>'id', ordinality DESC
        ), expected_enrollments AS (
          SELECT DISTINCT ON (enrollment_record->>'id')
            enrollment_record->>'id' AS id,
            enrollment_record->>'class_id' AS class_id,
            enrollment_record->>'student_id' AS student_id,
            enrollment_record
          FROM snapshot
          CROSS JOIN LATERAL jsonb_array_elements(
            CASE WHEN jsonb_typeof(payload->'class_enrollments') = 'array'
              THEN payload->'class_enrollments' ELSE '[]'::jsonb END
          ) WITH ORDINALITY AS enrollment_items(enrollment_record, ordinality)
          WHERE COALESCE(enrollment_record->>'id', '') <> ''
            AND COALESCE(enrollment_record->>'class_id', '') <> ''
            AND COALESCE(enrollment_record->>'student_id', '') <> ''
          ORDER BY enrollment_record->>'id', ordinality DESC
        ), expected_policies AS (
          SELECT DISTINCT ON (policy_record->>'class_id')
            policy_record->>'class_id' AS class_id,
            policy_record
          FROM snapshot
          CROSS JOIN LATERAL jsonb_array_elements(
            CASE WHEN jsonb_typeof(payload->'class_ai_tutor_policies') = 'array'
              THEN payload->'class_ai_tutor_policies' ELSE '[]'::jsonb END
          ) WITH ORDINALITY AS policy_items(policy_record, ordinality)
          WHERE COALESCE(policy_record->>'class_id', '') <> ''
          ORDER BY policy_record->>'class_id', ordinality DESC
        ), class_diff AS (
          (SELECT id, teacher_id, school_id, grade, updated_at, class_record AS record FROM expected_classes
            EXCEPT SELECT id, teacher_id, school_id, grade, updated_at, record FROM projection_teacher_classes)
          UNION ALL
          (SELECT id, teacher_id, school_id, grade, updated_at, record FROM projection_teacher_classes
            EXCEPT SELECT id, teacher_id, school_id, grade, updated_at, class_record AS record FROM expected_classes)
        ), enrollment_diff AS (
          (SELECT id, class_id, student_id, enrollment_record AS record FROM expected_enrollments
            EXCEPT SELECT id, class_id, student_id, record FROM projection_class_enrollments)
          UNION ALL
          (SELECT id, class_id, student_id, record FROM projection_class_enrollments
            EXCEPT SELECT id, class_id, student_id, enrollment_record AS record FROM expected_enrollments)
        ), policy_diff AS (
          (SELECT class_id, policy_record AS record FROM expected_policies
            EXCEPT SELECT class_id, record FROM projection_class_ai_tutor_policies)
          UNION ALL
          (SELECT class_id, record FROM projection_class_ai_tutor_policies
            EXCEPT SELECT class_id, policy_record AS record FROM expected_policies)
        )
        SELECT NOT EXISTS (SELECT 1 FROM class_diff)
          AND NOT EXISTS (SELECT 1 FROM enrollment_diff)
          AND NOT EXISTS (SELECT 1 FROM policy_diff)
          AS classroom_projection_ready
        `;
        if (classroomProjectionRows[0]?.classroom_projection_ready !== true) {
          throw new Error("AI Tutor classroom projections failed migration attestation.");
        }
        await migrationSql`
        INSERT INTO ai_tutor_message_journal (id, user_id, created_at, record)
        SELECT
          message_record->>'id',
          message_record->>'user_id',
          message_record->>'created_at',
          message_record
        FROM app_state AS state
        CROSS JOIN LATERAL jsonb_array_elements(
          CASE
            WHEN jsonb_typeof(state.payload->'ai_tutor_messages') = 'array'
              THEN state.payload->'ai_tutor_messages'
            ELSE '[]'::jsonb
          END
        ) AS message_items(message_record)
        WHERE state.id = ${stateRecordId}
          AND COALESCE(message_record->>'id', '') <> ''
          AND COALESCE(message_record->>'user_id', '') <> ''
          AND COALESCE(message_record->>'created_at', '') <> ''
        ON CONFLICT (id) DO NOTHING
        `;
        await migrationSql`
        INSERT INTO ai_tutor_usage_journal (id, user_id, created_at, accounted_tokens, record)
        SELECT
          usage_record->>'id',
          usage_record->>'user_id',
          usage_record->>'created_at',
          CASE
            WHEN jsonb_typeof(usage_record->'total_tokens') = 'number'
              THEN (usage_record->>'total_tokens')::double precision
            ELSE
              CASE WHEN jsonb_typeof(usage_record->'prompt_tokens') = 'number'
                THEN (usage_record->>'prompt_tokens')::double precision ELSE 0 END
              + CASE WHEN jsonb_typeof(usage_record->'completion_tokens') = 'number'
                THEN (usage_record->>'completion_tokens')::double precision ELSE 0 END
          END,
          usage_record
        FROM app_state AS state
        CROSS JOIN LATERAL jsonb_array_elements(
          CASE
            WHEN jsonb_typeof(state.payload->'ai_tutor_usage') = 'array'
              THEN state.payload->'ai_tutor_usage'
            ELSE '[]'::jsonb
          END
        ) AS usage_items(usage_record)
        WHERE state.id = ${stateRecordId}
          AND COALESCE(usage_record->>'id', '') <> ''
          AND COALESCE(usage_record->>'user_id', '') <> ''
          AND COALESCE(usage_record->>'created_at', '') <> ''
        ON CONFLICT (id) DO NOTHING
        `;
        await migrationSql`
        INSERT INTO ai_governance_rate_limit_events (
          id,
          user_id,
          capability,
          action,
          reason,
          metadata_json,
          created_at
        )
        SELECT
          event_record->>'id',
          event_record->>'user_id',
          event_record->>'capability',
          event_record->>'action',
          COALESCE(NULLIF(event_record->>'reason', ''), 'legacy-backfill'),
          event_record->'metadata_json',
          event_record->>'created_at'
        FROM app_state AS state
        CROSS JOIN LATERAL jsonb_array_elements(
          CASE
            WHEN jsonb_typeof(state.payload->'ai_governance_events') = 'array'
              THEN state.payload->'ai_governance_events'
            ELSE '[]'::jsonb
          END
        ) AS event_items(event_record)
        WHERE state.id = ${stateRecordId}
          AND event_record->>'action' IN ('request-admitted', 'rate-limit-blocked')
          AND event_record->>'capability' = 'ai-tutor-chat'
          AND COALESCE(event_record->>'id', '') <> ''
          AND COALESCE(event_record->>'user_id', '') <> ''
          AND COALESCE(event_record->>'capability', '') <> ''
          AND COALESCE(event_record->>'created_at', '') <> ''
        ON CONFLICT (id) DO NOTHING
        `;
        const readinessSnapshotRows = await migrationSql<Array<{ payload: unknown; revision: unknown }>>`
          SELECT payload, revision
          FROM app_state
          WHERE id = ${stateRecordId}
            AND tenant_id = ${stateTenantId}
            AND state_kind = ${stateKind}
            AND schema_version = ${schemaVersion}
          FOR UPDATE OF app_state
        `;
        const readinessSnapshot = readinessSnapshotRows[0]?.payload;
        const readinessRevision = safePostgresRevision(readinessSnapshotRows[0]?.revision);
        const validatedSnapshot = validateCompletePostgresStorageSnapshot(readinessSnapshot);
        if (readinessSnapshotRows.length !== 1 || readinessRevision === null) {
          throw new Error("Postgres storage readiness is unavailable.");
        }
        await migrationSql`
        INSERT INTO auth_schema_migrations (version, applied_at)
        VALUES (${hotAuthSchemaVersion}, NOW())
        ON CONFLICT (version) DO NOTHING
        `;
        if (!await postgresStorageReadinessCatalogIsComplete(
          migrationSql as unknown as PostgresReadinessTransaction
        )) {
          throw new Error("Postgres storage readiness is unavailable.");
        }
        if (!await postgresStorageReadinessInvalidationIsComplete(
          migrationSql as unknown as PostgresReadinessTransaction
        )) {
          throw new Error("Postgres storage readiness is unavailable.");
        }
        if (!await postgresHotAuthReadinessCatalogIsComplete(
          migrationSql as unknown as PostgresReadinessTransaction
        )) {
          throw new Error("Postgres storage readiness is unavailable.");
        }
        await attestValidatedPostgresStorageSnapshot(
          migrationSql as unknown as PostgresReadinessTransaction,
          validatedSnapshot,
          currentPostgresStorageReadinessState(),
          readinessRevision
        );
  }).catch((error) => {
    throw normalizePostgresSchemaBootstrapError(error);
  });
}

async function completePostgresStorageReadinessMarkerOnClient(
  sql: postgres.Sql,
  expectedState:
    | "legacy-no-readiness-marker"
    | "legacy-v1-compatibility-no-readiness-marker"
) {
  return sql.begin(async (migrationSql) => {
    const transactionSql = migrationSql as unknown as PostgresReadinessTransaction;
    await migrationSql`
      SELECT
        pg_catalog.set_config('search_path', 'pg_catalog, public', true),
        pg_catalog.set_config('lock_timeout', '5000ms', true),
        pg_catalog.set_config('statement_timeout', '60000ms', true),
        pg_catalog.set_config('idle_in_transaction_session_timeout', '60000ms', true)
    `;
    await migrationSql`
      /* postgres_storage_contract_exclusive_advisory_lock */
      SELECT pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(${postgresStorageContractAdvisoryLockKey}, 0)
      )
    `;
    await migrationSql`
      LOCK TABLE
        public.app_state,
        public.auth_schema_migrations,
        public.ai_tutor_message_journal,
        public.ai_tutor_usage_journal,
        public.auth_users,
        public.auth_student_profiles,
        public.auth_user_settings,
        public.auth_password_reset_tokens
      IN SHARE ROW EXCLUSIVE MODE
    `;

    /* postgres_storage_production_gate_legacy_readiness_check */
    const legacyContractIsComplete = expectedState === "legacy-no-readiness-marker"
      ? await postgresStorageLegacyNoReadinessMarkerIsComplete(transactionSql)
      : await postgresStorageLegacyV1NoReadinessMarkerIsComplete(transactionSql);
    if (!legacyContractIsComplete) {
      throw new Error("Postgres production schema operation plan changed.");
    }
    const snapshotRows = await migrationSql<Array<{
      payload: unknown;
      revision: unknown;
    }>>`
      SELECT state.payload, state.revision
      FROM public.app_state AS state
      WHERE state.id = ${stateRecordId}
        AND state.tenant_id = ${stateTenantId}
        AND state.state_kind = ${stateKind}
        AND state.schema_version = ${schemaVersion}
        AND (
          SELECT pg_catalog.count(*)
          FROM public.app_state AS counted_state
        ) = 1
      FOR UPDATE OF state
    `;
    if (!postgresStorageLegacySnapshotIsComplete(snapshotRows)) {
      throw new Error("Postgres production schema operation plan changed.");
    }
    const readinessRevision = safePostgresRevision(snapshotRows[0]?.revision);
    const validatedSnapshot = validateCompletePostgresStorageSnapshot(
      snapshotRows[0]?.payload
    );
    if (readinessRevision === null) {
      throw new Error("Postgres production schema operation plan changed.");
    }

    if (expectedState === "legacy-v1-compatibility-no-readiness-marker") {
      await installPostgresStorageCompatibilityContract(transactionSql);
    }
    await installPostgresStorageReadinessMarkerContract(transactionSql);
    if (!await postgresStoragePhysicalRelationsAreCanonical(transactionSql)) {
      throw new Error("Postgres production schema postflight was rejected.");
    }
    if (!await postgresStorageReadinessCatalogIsComplete(transactionSql)) {
      throw new Error("Postgres production schema postflight was rejected.");
    }
    if (!await postgresStorageReadinessInvalidationIsComplete(transactionSql)) {
      throw new Error("Postgres production schema postflight was rejected.");
    }
    if (!await postgresHotAuthReadinessCatalogIsComplete(transactionSql)) {
      throw new Error("Postgres production schema postflight was rejected.");
    }
    await attestValidatedPostgresStorageSnapshot(
      transactionSql,
      validatedSnapshot,
      currentPostgresStorageReadinessState(),
      readinessRevision
    );
  }).catch((error) => {
    throw normalizePostgresSchemaBootstrapError(error);
  });
}

const ensureLegacyPostgresStateTable = createPostgresSchemaReadinessGate({
  readCurrentMarker: hasCurrentPostgresSchemaMarker,
  bootstrap: () => runPostgresBootstrapWithContentionRecovery({
    bootstrap: bootstrapPostgresStateTables,
    readCurrentMarker: hasCurrentPostgresSchemaMarker
  })
});

function independentLearnerWritesEnabled() {
  return storageProvider === "postgres" && process.env.HK_MATH_LEARNER_AUTHORITY === "independent";
}
let learnerAuthorityInitialization: Promise<void> | undefined;
let learnerAuthorityContent: object | undefined;
function currentLearnerAuthorityContent() {
  if (!learnerAuthorityContent) {
    const { topics, questions, lessons, lesson_blocks } = normalizedSeedOnlyLessonContent();
    learnerAuthorityContent = bindLearnerAuthorityContent({ topics, questions, lessons, lesson_blocks,
      reward_rules: automaticRewardAuthorityRules(), gamification_economy: gamificationEconomy });
  }
  return learnerAuthorityContent;
}
async function ensurePostgresStateTable() {
  await ensureLegacyPostgresStateTable();
  if (!independentLearnerWritesEnabled() && !await hasAuthorityInstallation(getPostgresClient())) return;
  if (!learnerAuthorityInitialization) {
    const attempt = (async () => {
      useSharedPostgresStudentActivityClient(getPostgresClient());
      await ensurePostgresStudentActivityTables();
      await installLearnerAuthoritySchema(getPostgresClient(), async sql => {
        await configurePostgresAccountWriteTransaction(sql);
        const { database, storageCapability } = await readPostgresDatabaseForMutation(sql, true, true);
        await syncPostgresProjectionTablesWith(sql, database);
        if (!await postgresLessonContentProjectionsMatchByRecord(sql, database)) throw new LearnerAuthorityError("authority-content-unavailable");
        await refreshLearnerAuthority(sql, cloneLessonValue(database) as unknown as Record<string, unknown>, currentLearnerAuthorityContent(), storageCapability.previousRevision, { activate: independentLearnerWritesEnabled() });
      });
    })();
    learnerAuthorityInitialization = attempt;
    void attempt.catch(() => { if (learnerAuthorityInitialization === attempt) learnerAuthorityInitialization = undefined; });
  }
  await learnerAuthorityInitialization;
}

export async function learnerAuthorityIsInstalled() {
  if (storageProvider !== "postgres") return false;
  await ensurePostgresStateTable();
  return hasAuthorityInstallation(getPostgresClient());
}

export async function getLearnerAuthoritySessionGeneration(userId: string): Promise<string | null> {
  if (storageProvider !== "postgres") return null;
  await ensurePostgresStateTable();
  return getPostgresClient().begin(async sql => {
    if (!await lockLearnerAuthority(sql, "shared")) return null;
    await assertLearnerAuthoritySchema(sql);
    const [row] = await sql<Array<{ generation: string }>>`SELECT generation FROM learner_authority.accounts WHERE user_id=${userId} AND mode<>'erased'`;
    if (!row) throw new LearnerAuthorityError("authority-actor-rejected", 401);
    return row.generation;
  });
}

export async function getLearnerAuthoritySaveIdentity(userId: string) {
  if (storageProvider !== "postgres") return null;
  await ensurePostgresStateTable();
  return getPostgresClient().begin(async sql => {
    if (!await lockLearnerAuthority(sql, "shared")) return null;
    return readLearnerAuthorityIdentity(sql, userId);
  });
}

export type PostgresStorageProductionSchemaState =
  | "empty"
  | "legacy-no-readiness-marker"
  | "legacy-v1-compatibility-no-readiness-marker"
  | "exact"
  | "partial";

export async function inspectPostgresStorageSchemaForProductionGate(
  client: postgres.Sql
): Promise<PostgresStorageProductionSchemaState> {
  if (!client || typeof client.begin !== "function") {
    throw new Error("Postgres production schema client was rejected.");
  }
  return client.begin(async (transactionSql) => {
    const sql = transactionSql as unknown as PostgresReadinessTransaction;
    await sql`SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY`;
    await sql`
      SELECT
        pg_catalog.set_config('search_path', 'pg_catalog, public', true),
        pg_catalog.set_config('lock_timeout', '2000ms', true),
        pg_catalog.set_config('statement_timeout', '15000ms', true),
        pg_catalog.set_config('idle_in_transaction_session_timeout', '15000ms', true)
    `;
    await acquirePostgresStorageContractSharedAdvisoryLock(sql);
    const relationRows = await sql`
      /* postgres_storage_production_gate_relation_probe */
      SELECT pg_catalog.count(*)::pg_catalog.int4 AS relation_count
      FROM pg_catalog.pg_class AS relation
      INNER JOIN pg_catalog.pg_namespace AS namespace
        ON namespace.oid = relation.relnamespace
      WHERE namespace.nspname = 'public'
        AND relation.relkind IN ('r', 'p')
        AND relation.relname::text = ANY(${[...postgresStorageCanonicalRelationNames]}::text[])
    ` as Array<{ relation_count: number }>;
    if (relationRows.length !== 1) {
      throw new Error("Postgres production schema inspection was rejected.");
    }
    const relationCount = relationRows[0]?.relation_count;
    if (relationCount === 0) return "empty";
    if (
      relationCount === postgresStorageLegacyNoReadinessMarkerRelationNames.length
      && await postgresStorageLegacyNoReadinessMarkerIsComplete(sql)
    ) return "legacy-no-readiness-marker";
    if (
      relationCount === postgresStorageLegacyNoReadinessMarkerRelationNames.length
      && await postgresStorageLegacyV1NoReadinessMarkerIsComplete(sql)
    ) return "legacy-v1-compatibility-no-readiness-marker";
    if (relationCount !== postgresStorageCanonicalRelationNames.length) return "partial";
    if (!await postgresStorageReadinessCatalogIsComplete(sql)) return "partial";
    if (!await postgresStorageReadinessInvalidationIsComplete(sql)) return "partial";
    if (!await postgresStorageReadinessMarkerIsCurrent(
      sql,
      currentPostgresStorageReadinessState()
    )) return "partial";
    if (!await postgresHotAuthReadinessCatalogIsComplete(sql)) return "partial";
    return "exact";
  });
}

function assertPostgresStorageProductionSchemaGateContext(
  environment: NodeJS.ProcessEnv = process.env
) {
  if (
    environment.CI !== "true"
    || environment.GITHUB_ACTIONS !== "true"
    || environment.GITHUB_EVENT_NAME !== "workflow_dispatch"
    || environment.GITHUB_REF !== "refs/heads/main"
    || environment.GITHUB_REF_PROTECTED !== "true"
    || environment.GITHUB_REPOSITORY !== "HUDongpin/MAIS-MVP"
    || !/^[a-f0-9]{40}$/u.test(String(environment.GITHUB_SHA ?? ""))
    || environment.GITHUB_WORKFLOW_REF
      !== "HUDongpin/MAIS-MVP/.github/workflows/production-deploy.yml@refs/heads/main"
    || environment.MAIS_PRODUCTION_APP_STORAGE_SCHEMA_GATE
      !== "github-actions-serialized-v1"
    || environment.NODE_ENV === "test"
  ) {
    throw new Error("Postgres production schema execution context was rejected.");
  }
}

export async function applyPostgresStorageSchemaForProductionGate(
  client: postgres.Sql,
  expectedState:
    | "empty"
    | "legacy-no-readiness-marker"
    | "legacy-v1-compatibility-no-readiness-marker" = "empty"
) {
  assertPostgresStorageProductionSchemaGateContext();
  if (
    expectedState !== "empty"
    && expectedState !== "legacy-no-readiness-marker"
    && expectedState !== "legacy-v1-compatibility-no-readiness-marker"
  ) {
    throw new Error("Postgres production schema operation plan changed.");
  }
  const preflightState = await inspectPostgresStorageSchemaForProductionGate(client);
  if (preflightState !== expectedState) {
    throw new Error("Postgres production schema operation plan changed.");
  }
  if (expectedState === "empty") {
    await bootstrapPostgresStateTablesOnClient(client, {
      expectedState: "empty",
      lockTimeout: "5000ms",
      statementTimeout: "60000ms"
    });
  } else {
    await completePostgresStorageReadinessMarkerOnClient(client, expectedState);
  }
  const postflightState = await inspectPostgresStorageSchemaForProductionGate(client);
  if (postflightState !== "exact") {
    throw new Error("Postgres production schema postflight was rejected.");
  }
  return Object.freeze({
    appStorageState: postflightState,
    hotAuthSchemaVersion,
    schemaVersion
  });
}

async function configureTeacherNoticeEmailOutboxPostgresTransaction(
  sql: PostgresExecutor,
  {
    lockTimeout,
    statementTimeout,
    idleTransactionTimeout = statementTimeout
  }: {
    lockTimeout: string;
    statementTimeout: string;
    idleTransactionTimeout?: string;
  }
) {
  const settings = teacherNoticeEmailOutboxPostgresTransactionSettings({
    lockTimeout,
    statementTimeout,
    idleTransactionTimeout
  });
  await sql`
    SELECT
      pg_catalog.set_config('search_path', ${settings.searchPath}, true),
      pg_catalog.set_config('lock_timeout', ${settings.lockTimeout}, true),
      pg_catalog.set_config('statement_timeout', ${settings.statementTimeout}, true),
      pg_catalog.set_config('idle_in_transaction_session_timeout', ${settings.idleTransactionTimeout}, true)
  `;
}

async function runTeacherNoticeEmailOutboxPostgresAttestedTransaction<T>(
  sql: postgres.TransactionSql,
  {
    lockTimeout,
    statementTimeout,
    idleTransactionTimeout = statementTimeout
  }: {
    lockTimeout: string;
    statementTimeout: string;
    idleTransactionTimeout?: string;
  },
  operation: (sql: postgres.TransactionSql) => Promise<T>,
  providerMessageId: string | null = null
) {
  return runTeacherNoticeEmailOutboxAttestedTransaction({
    sql,
    configure: (transactionSql) => configureTeacherNoticeEmailOutboxPostgresTransaction(transactionSql, {
      lockTimeout,
      statementTimeout,
      idleTransactionTimeout
    }),
    acquireCooperativeAdvisoryLock: async (transactionSql) => {
      await transactionSql`
        SELECT pg_catalog.pg_advisory_xact_lock_shared(
          pg_catalog.hashtextextended(${teacherNoticeEmailOutboxPostgresAdvisoryKey}, 0)
        )
      `;
    },
    acquireWebhookSchemaAdvisoryLock: providerMessageId ? async (transactionSql) => {
      await transactionSql`
        SELECT pg_catalog.pg_advisory_xact_lock_shared(
          pg_catalog.hashtextextended(${teacherNoticeEmailOutboxWebhookPostgresAdvisoryKey}, 0)
        )
      `;
    } : undefined,
    acquireProviderMessageAdvisoryLock: providerMessageId ? async (transactionSql) => {
      await transactionSql`
        SELECT pg_catalog.pg_advisory_xact_lock(
          pg_catalog.hashtextextended(
            ${`${teacherNoticeEmailOutboxProviderMappingAdvisoryPrefix}${providerMessageId}`}, 0
          )
        )
      `;
    } : undefined,
    lockOutbox: async (transactionSql) => {
      await transactionSql`LOCK TABLE public.teacher_notice_email_outbox IN ROW EXCLUSIVE MODE`;
    },
    lockMigrationMarker: async (transactionSql) => {
      await transactionSql`LOCK TABLE public.teacher_notice_email_outbox_schema_migrations IN SHARE MODE`;
    },
    attest: (transactionSql) => hasTeacherNoticeEmailOutboxPostgresSchema(transactionSql, {
      lockTimeout,
      statementTimeout,
      transactionConfigured: true
    }),
    operation
  });
}

async function runTeacherNoticeEmailOutboxPostgresPublicationTransaction<T>(
  sql: postgres.TransactionSql,
  {
    lockTimeout,
    statementTimeout,
    idleTransactionTimeout = statementTimeout
  }: {
    lockTimeout: string;
    statementTimeout: string;
    idleTransactionTimeout?: string;
  },
  operation: (
    sql: postgres.TransactionSql,
    storageCapability: PostgresStorageMutationCapability
  ) => Promise<T>,
  operationKind: "publication" | "claim" = "publication"
) {
  return runTeacherNoticeEmailOutboxStorageAttestedTransaction({
    sql,
    configure: (transactionSql) => configureTeacherNoticeEmailOutboxPostgresTransaction(transactionSql, {
      lockTimeout,
      statementTimeout,
      idleTransactionTimeout
    }),
    acquireStorageCooperativeAdvisoryLock: async (transactionSql) => {
      await acquirePostgresStorageContractSharedAdvisoryLock(
        transactionSql as unknown as PostgresReadinessTransaction
      );
      if (await lockLearnerAuthority(transactionSql, "exclusive")) await assertLearnerAuthoritySchema(transactionSql);
    },
    acquireOutboxCooperativeAdvisoryLock: async (transactionSql) => {
      await transactionSql`
        SELECT pg_catalog.pg_advisory_xact_lock_shared(
          pg_catalog.hashtextextended(${teacherNoticeEmailOutboxPostgresAdvisoryKey}, 0)
        )
      `;
    },
    lockStorageRelations: async (transactionSql) => {
      if (process.env.NODE_ENV === "test") {
        const beforeStorageRelationLock = __userStoreTeacherNoticeEmailOutboxPostgresTestHooks
          .beforeStorageRelationLock;
        if (beforeStorageRelationLock) {
          const backendRows = await transactionSql<Array<{ backend_pid: number }>>`
            SELECT pg_catalog.pg_backend_pid()::pg_catalog.int4 AS backend_pid
          `;
          const backendPid = backendRows[0]?.backend_pid;
          if (!Number.isInteger(backendPid) || backendPid <= 0) {
            throw new Error("Teacher notice email outbox test backend identity is unavailable.");
          }
          await beforeStorageRelationLock(operationKind, backendPid);
        }
      }
      await lockPostgresStorageMutationRelations(
        transactionSql as unknown as PostgresReadinessTransaction
      );
    },
    lockOutbox: async (transactionSql) => {
      await transactionSql`LOCK TABLE public.teacher_notice_email_outbox IN ROW EXCLUSIVE MODE`;
    },
    lockMigrationMarker: async (transactionSql) => {
      await transactionSql`LOCK TABLE public.teacher_notice_email_outbox_schema_migrations IN SHARE MODE`;
    },
    attestOutbox: (transactionSql) => hasTeacherNoticeEmailOutboxPostgresSchema(transactionSql, {
      lockTimeout,
      statementTimeout,
      transactionConfigured: true
    }),
    acquireStorageCapability: async (transactionSql) => {
      const capability = await acquirePostgresStorageMutationCapabilityAfterLocks(
        transactionSql as unknown as PostgresReadinessTransaction,
        currentPostgresStorageReadinessState()
      );
      if (process.env.NODE_ENV === "test") {
        const afterStorageCapability = __userStoreTeacherNoticeEmailOutboxPostgresTestHooks
          .afterStorageCapability;
        if (afterStorageCapability) {
          const backendRows = await transactionSql<Array<{ backend_pid: number }>>`
            SELECT pg_catalog.pg_backend_pid()::pg_catalog.int4 AS backend_pid
          `;
          const backendPid = backendRows[0]?.backend_pid;
          if (!Number.isInteger(backendPid) || backendPid <= 0) {
            throw new Error("Teacher notice email outbox test backend identity is unavailable.");
          }
          await afterStorageCapability(operationKind, backendPid);
        }
      }
      return capability;
    },
    operation
  });
}

async function hasTeacherNoticeEmailOutboxPostgresSchema(
  providedSql?: PostgresExecutor,
  timeouts: {
    lockTimeout?: string;
    statementTimeout?: string;
    transactionConfigured?: boolean;
  } = {}
) {
  const inspect = async (sql: PostgresExecutor) => {
    const lockTimeout = timeouts.lockTimeout ?? "1000ms";
    const statementTimeout = timeouts.statementTimeout ?? "5000ms";
    if (!timeouts.transactionConfigured) {
      await configureTeacherNoticeEmailOutboxPostgresTransaction(sql, {
        lockTimeout,
        statementTimeout
      });
    }
    const relationRows = await sql<Array<{ relation_count: number }>>`
      SELECT pg_catalog.count(*)::pg_catalog.int4 AS relation_count
      FROM pg_catalog.pg_class AS relation
      JOIN pg_catalog.pg_namespace AS relation_namespace ON relation_namespace.oid = relation.relnamespace
      WHERE relation_namespace.nspname = 'public'
        AND relation.relname IN (
          'teacher_notice_email_outbox',
          'teacher_notice_email_outbox_schema_migrations'
        )
    `;
    if (relationRows[0]?.relation_count !== 2) return false;
    const rows = await sql<Array<{ catalog: unknown }>>`
      WITH catalog_relations AS (
        SELECT relation.oid,
          relation.relname AS name,
          relation.relkind::pg_catalog.text AS kind,
          relation.relpersistence::pg_catalog.text AS persistence,
          relation.relrowsecurity AS "rowSecurity",
          relation.relforcerowsecurity AS "forceRowSecurity"
        FROM pg_catalog.pg_class AS relation
        JOIN pg_catalog.pg_namespace AS relation_namespace ON relation_namespace.oid = relation.relnamespace
        WHERE relation_namespace.nspname = 'public'
          AND relation.relname IN (
            'teacher_notice_email_outbox',
            'teacher_notice_email_outbox_schema_migrations'
          )
      ),
      catalog_columns AS (
        SELECT
          relation.relname AS relation,
          attribute.attname AS name,
          attribute.attnum::pg_catalog.int4 AS position,
          pg_catalog.format_type(attribute.atttypid, attribute.atttypmod) AS type,
          attribute.attnotnull AS "notNull",
          pg_catalog.pg_get_expr(attribute_default.adbin, attribute_default.adrelid, false) AS "defaultExpression"
        FROM pg_catalog.pg_class AS relation
        JOIN pg_catalog.pg_namespace AS relation_namespace ON relation_namespace.oid = relation.relnamespace
        JOIN pg_catalog.pg_attribute AS attribute ON attribute.attrelid = relation.oid
        LEFT JOIN pg_catalog.pg_attrdef AS attribute_default
          ON attribute_default.adrelid = relation.oid AND attribute_default.adnum = attribute.attnum
        WHERE relation_namespace.nspname = 'public'
          AND relation.relname IN (
            'teacher_notice_email_outbox',
            'teacher_notice_email_outbox_schema_migrations'
          )
          AND attribute.attnum > 0
          AND NOT attribute.attisdropped
      ),
      catalog_constraints AS (
        SELECT
          relation.relname AS relation,
          constraint_record.conname AS name,
          constraint_record.contype::pg_catalog.text AS type,
          constraint_record.convalidated AS validated,
          constraint_record.condeferrable AS "deferrable",
          constraint_record.condeferred AS "initiallyDeferred",
          backing_index.relname AS "backingIndexName",
          constraint_record.conrelid = relation.oid AS "relationOidMatches",
          CASE
            WHEN constraint_record.contype IN ('p', 'u') THEN
              constraint_record.conindid <> 0
              AND backing_index.oid = constraint_record.conindid
              AND backing_index_record.indrelid = relation.oid
            ELSE constraint_record.conindid = 0
          END AS "backingIndexOidMatches",
          CASE WHEN constraint_record.contype IN ('p', 'u') THEN COALESCE((
            SELECT pg_catalog.jsonb_agg(attribute.attname ORDER BY key_record.position)
            FROM pg_catalog.unnest(constraint_record.conkey) WITH ORDINALITY AS key_record(attnum, position)
            JOIN pg_catalog.pg_attribute AS attribute
              ON attribute.attrelid = relation.oid AND attribute.attnum = key_record.attnum
          ), '[]'::pg_catalog.jsonb) ELSE '[]'::pg_catalog.jsonb END AS "keyColumns",
          CASE WHEN constraint_record.contype = 'c'
            THEN pg_catalog.pg_get_expr(constraint_record.conbin, constraint_record.conrelid, false)
            ELSE NULL
          END AS expression
        FROM pg_catalog.pg_constraint AS constraint_record
        JOIN pg_catalog.pg_class AS relation ON relation.oid = constraint_record.conrelid
        JOIN pg_catalog.pg_namespace AS relation_namespace ON relation_namespace.oid = relation.relnamespace
        LEFT JOIN pg_catalog.pg_class AS backing_index ON backing_index.oid = constraint_record.conindid
        LEFT JOIN pg_catalog.pg_index AS backing_index_record ON backing_index_record.indexrelid = constraint_record.conindid
        WHERE relation_namespace.nspname = 'public'
          AND relation.relname IN (
            'teacher_notice_email_outbox',
            'teacher_notice_email_outbox_schema_migrations'
          )
      ),
      catalog_indexes AS (
        SELECT
          table_class.relname AS relation,
          index_class.relname AS name,
          access_method.amname AS "accessMethod",
          index_record.indisvalid AS valid,
          index_record.indisready AS ready,
          index_record.indislive AS live,
          index_record.indisunique AS "unique",
          index_record.indisprimary AS "primary",
          index_record.indimmediate AS immediate,
          index_record.indpred IS NOT NULL AS partial,
          pg_catalog.pg_get_expr(index_record.indpred, index_record.indrelid, false) AS predicate,
          index_record.indnkeyatts::pg_catalog.int4 AS "keyCount",
          index_record.indnatts::pg_catalog.int4 AS "attributeCount",
          COALESCE((
            SELECT pg_catalog.jsonb_agg(attribute.attname ORDER BY index_key.position)
            FROM pg_catalog.unnest(index_record.indkey) WITH ORDINALITY AS index_key(attnum, position)
            JOIN pg_catalog.pg_attribute AS attribute
              ON attribute.attrelid = table_class.oid AND attribute.attnum = index_key.attnum
          ), '[]'::pg_catalog.jsonb) AS "keyColumns",
          COALESCE((
            SELECT pg_catalog.jsonb_agg(index_option.option_value ORDER BY index_option.position)
            FROM pg_catalog.unnest(index_record.indoption) WITH ORDINALITY AS index_option(option_value, position)
          ), '[]'::pg_catalog.jsonb) AS "indOptions",
          COALESCE((
            SELECT pg_catalog.jsonb_agg(
              pg_catalog.jsonb_build_object(
                'schema', operator_namespace.nspname,
                'name', operator_class.opcname,
                'inputType', pg_catalog.format_type(operator_class.opcintype, NULL),
                'accessMethod', operator_access_method.amname,
                'isDefault', operator_class.opcdefault
              ) ORDER BY operator_record.position
            )
            FROM pg_catalog.unnest(index_record.indclass) WITH ORDINALITY AS operator_record(opclass_oid, position)
            JOIN pg_catalog.pg_opclass AS operator_class ON operator_class.oid = operator_record.opclass_oid
            JOIN pg_catalog.pg_namespace AS operator_namespace ON operator_namespace.oid = operator_class.opcnamespace
            JOIN pg_catalog.pg_am AS operator_access_method ON operator_access_method.oid = operator_class.opcmethod
          ), '[]'::pg_catalog.jsonb) AS opclasses,
          COALESCE((
            SELECT pg_catalog.jsonb_agg(
              CASE WHEN collation_record.collation_oid = 0 THEN NULL ELSE pg_catalog.jsonb_build_object(
                'schema', collation_namespace.nspname,
                'name', index_collation.collname
              ) END ORDER BY collation_record.position
            )
            FROM pg_catalog.unnest(index_record.indcollation) WITH ORDINALITY AS collation_record(collation_oid, position)
            LEFT JOIN pg_catalog.pg_collation AS index_collation
              ON index_collation.oid = collation_record.collation_oid
            LEFT JOIN pg_catalog.pg_namespace AS collation_namespace
              ON collation_namespace.oid = index_collation.collnamespace
          ), '[]'::pg_catalog.jsonb) AS collations
        FROM pg_catalog.pg_class AS table_class
        JOIN pg_catalog.pg_namespace AS table_namespace ON table_namespace.oid = table_class.relnamespace
        JOIN pg_catalog.pg_index AS index_record ON index_record.indrelid = table_class.oid
        JOIN pg_catalog.pg_class AS index_class ON index_class.oid = index_record.indexrelid
        JOIN pg_catalog.pg_am AS access_method ON access_method.oid = index_class.relam
        WHERE table_namespace.nspname = 'public'
          AND table_class.relname = 'teacher_notice_email_outbox'
          AND index_class.relname IN (
            'teacher_notice_email_outbox_eligible_idx',
            'teacher_notice_email_outbox_provider_message_uq'
          )
      ),
      catalog_integrity AS (
        SELECT
          (SELECT pg_catalog.count(DISTINCT oid)::pg_catalog.int4 FROM catalog_relations) AS "relationOidCount",
          (SELECT pg_catalog.count(*)::pg_catalog.int4 FROM catalog_columns) AS "columnCount",
          (SELECT pg_catalog.count(*)::pg_catalog.int4 FROM catalog_constraints) AS "constraintCount",
          (SELECT pg_catalog.count(*)::pg_catalog.int4
            FROM pg_catalog.pg_index AS any_index
            JOIN pg_catalog.pg_class AS indexed_relation ON indexed_relation.oid = any_index.indrelid
            JOIN pg_catalog.pg_namespace AS indexed_namespace ON indexed_namespace.oid = indexed_relation.relnamespace
            WHERE indexed_namespace.nspname = 'public'
              AND indexed_relation.relname IN (
                'teacher_notice_email_outbox',
                'teacher_notice_email_outbox_schema_migrations'
              )) AS "indexCount",
          (SELECT pg_catalog.count(*)::pg_catalog.int4
            FROM pg_catalog.pg_index AS any_index
            JOIN pg_catalog.pg_class AS indexed_relation ON indexed_relation.oid = any_index.indrelid
            JOIN pg_catalog.pg_namespace AS indexed_namespace ON indexed_namespace.oid = indexed_relation.relnamespace
            JOIN pg_catalog.pg_class AS any_index_class ON any_index_class.oid = any_index.indexrelid
            WHERE indexed_namespace.nspname = 'public'
              AND indexed_relation.relname IN (
                'teacher_notice_email_outbox',
                'teacher_notice_email_outbox_schema_migrations'
              )
              AND any_index_class.relname NOT IN (
                'teacher_notice_email_outbox_pkey',
                'teacher_notice_email_outbox_delivery_revision_uq',
                'teacher_notice_email_outbox_eligible_idx',
                'teacher_notice_email_outbox_provider_message_uq',
                'teacher_notice_email_outbox_schema_migrations_pkey'
              )) AS "unexpectedIndexCount",
          (SELECT pg_catalog.count(*)::pg_catalog.int4
            FROM pg_catalog.pg_trigger AS trigger_record
            JOIN catalog_relations AS trigger_relation ON trigger_relation.oid = trigger_record.tgrelid
            WHERE NOT trigger_record.tgisinternal) AS "userTriggerCount",
          (SELECT pg_catalog.count(*)::pg_catalog.int4
            FROM pg_catalog.pg_rewrite AS rule_record
            JOIN catalog_relations AS rule_relation ON rule_relation.oid = rule_record.ev_class) AS "ruleCount",
          (SELECT pg_catalog.count(*)::pg_catalog.int4
            FROM pg_catalog.pg_inherits AS inheritance_record
            WHERE inheritance_record.inhrelid IN (SELECT oid FROM catalog_relations)
              OR inheritance_record.inhparent IN (SELECT oid FROM catalog_relations)) AS "inheritanceCount",
          COALESCE((SELECT pg_catalog.bool_and("relationOidMatches") FROM catalog_constraints), FALSE)
            AS "constraintRelationOidsMatch",
          COALESCE((SELECT pg_catalog.bool_and("backingIndexOidMatches") FROM catalog_constraints), FALSE)
            AS "constraintBackingIndexOidsMatch",
          COALESCE((SELECT pg_catalog.bool_and(index_record.indrelid = relation_record.oid)
            FROM pg_catalog.pg_index AS index_record
            JOIN pg_catalog.pg_class AS index_record_class ON index_record_class.oid = index_record.indexrelid
            JOIN pg_catalog.pg_class AS relation_record ON relation_record.oid = index_record.indrelid
            JOIN pg_catalog.pg_namespace AS relation_record_namespace ON relation_record_namespace.oid = relation_record.relnamespace
            WHERE relation_record_namespace.nspname = 'public'
              AND relation_record.relname = 'teacher_notice_email_outbox'
              AND index_record_class.relname IN (
                'teacher_notice_email_outbox_eligible_idx',
                'teacher_notice_email_outbox_provider_message_uq'
              )), FALSE)
            AS "indexRelationOidsMatch"
      )
      SELECT pg_catalog.jsonb_build_object(
        'relations', COALESCE((
          SELECT pg_catalog.jsonb_agg(
            pg_catalog.jsonb_build_object(
              'name', name,
              'kind', kind,
              'persistence', persistence,
              'rowSecurity', "rowSecurity",
              'forceRowSecurity', "forceRowSecurity"
            )
            ORDER BY CASE name
              WHEN 'teacher_notice_email_outbox' THEN 1
              ELSE 2
            END
          )
          FROM catalog_relations
        ), '[]'::pg_catalog.jsonb),
        'columns', COALESCE((
          SELECT pg_catalog.jsonb_agg(
            pg_catalog.jsonb_build_object(
              'relation', relation,
              'name', name,
              'position', position,
              'type', type,
              'notNull', "notNull",
              'defaultExpression', "defaultExpression"
            )
            ORDER BY CASE relation
              WHEN 'teacher_notice_email_outbox' THEN 1
              ELSE 2
            END, position
          )
          FROM catalog_columns
        ), '[]'::pg_catalog.jsonb),
        'constraints', COALESCE((
          SELECT pg_catalog.jsonb_agg(
            pg_catalog.jsonb_build_object(
              'relation', relation,
              'name', name,
              'type', type,
              'validated', validated,
              'deferrable', "deferrable",
              'initiallyDeferred', "initiallyDeferred",
              'backingIndexName', "backingIndexName",
              'relationOidMatches', "relationOidMatches",
              'backingIndexOidMatches', "backingIndexOidMatches",
              'keyColumns', "keyColumns",
              'expression', expression
            )
            ORDER BY CASE relation
              WHEN 'teacher_notice_email_outbox' THEN 1
              ELSE 2
            END, name
          )
          FROM catalog_constraints
        ), '[]'::pg_catalog.jsonb),
        'indexes', COALESCE((
          SELECT pg_catalog.jsonb_agg(
            pg_catalog.jsonb_build_object(
              'relation', relation,
              'name', name,
              'accessMethod', "accessMethod",
              'valid', valid,
              'ready', ready,
              'live', live,
              'unique', "unique",
              'primary', "primary",
              'immediate', immediate,
              'partial', partial,
              'predicate', predicate,
              'keyCount', "keyCount",
              'attributeCount', "attributeCount",
              'keyColumns', "keyColumns",
              'indOptions', "indOptions",
              'opclasses', opclasses,
              'collations', collations
            ) ORDER BY name
          )
          FROM catalog_indexes
        ), '[]'::pg_catalog.jsonb),
        'integrity', (SELECT pg_catalog.to_jsonb(catalog_integrity) FROM catalog_integrity),
        'markerComment', pg_catalog.obj_description(
          pg_catalog.to_regclass('public.teacher_notice_email_outbox_schema_migrations'),
          'pg_class'
        ),
        'markerRows', COALESCE((
          SELECT pg_catalog.jsonb_agg(
            pg_catalog.jsonb_build_object('singleton', singleton, 'version', version)
            ORDER BY singleton, version
          )
          FROM public.teacher_notice_email_outbox_schema_migrations
        ), '[]'::pg_catalog.jsonb)
      ) AS catalog
    `;
    return attestTeacherNoticeEmailOutboxPostgresCatalog(rows[0]?.catalog);
  };
  return providedSql ? inspect(providedSql) : getPostgresClient().begin(inspect);
}

export async function migrateTeacherNoticeEmailOutboxPostgresSchema() {
  await runTeacherNoticeEmailOutboxAtomicMigration<postgres.TransactionSql>({
    begin: async (operation) => {
      await getPostgresClient().begin(async (migrationSql) => operation(migrationSql));
    },
    migrate: async (migrationSql) => {
      await configureTeacherNoticeEmailOutboxPostgresTransaction(migrationSql, {
        lockTimeout: "1000ms",
        statementTimeout: "5000ms"
      });
      await migrationSql`
        SELECT pg_catalog.pg_advisory_xact_lock(
          pg_catalog.hashtextextended(${teacherNoticeEmailOutboxPostgresAdvisoryKey}, 0)
        )
      `;
      for (const statement of teacherNoticeEmailOutboxPostgresSchemaStatements) {
        await migrationSql.unsafe(statement);
      }
    },
    attest: (migrationSql) => hasTeacherNoticeEmailOutboxPostgresSchema(migrationSql, {
      transactionConfigured: true
    })
  });
}

export async function preflightTeacherNoticeEmailOutboxPostgresSchema() {
  return hasTeacherNoticeEmailOutboxPostgresSchema();
}

const ensureTeacherNoticeEmailOutboxPostgresSchema = createContinuousTeacherNoticeEmailOutboxReadiness({
  attest: hasTeacherNoticeEmailOutboxPostgresSchema
});

function parseStoredStatePayload(value: unknown) {
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as unknown;
    } catch {
      return null;
    }
  }

  return value;
}

function overlayPostgresAiTutorJournals(database: Database, row?: StateRow) {
  const messageRecords = aiTutorJournalRecordsFromValue<AITutorMessageRecord>(
    row?.ai_tutor_message_records
  );
  const usageRecords = aiTutorJournalRecordsFromValue<AITutorUsageRecord>(
    row?.ai_tutor_usage_records
  );
  return {
    ...database,
    ai_tutor_messages: mergeAiTutorJournalRecords(database.ai_tutor_messages, messageRecords),
    ai_tutor_usage: mergeAiTutorJournalRecords(database.ai_tutor_usage, usageRecords)
  };
}

const hotAuthUserRows = hotAuthUserRowsFromAuthAdminStoragePersistence as (users: UserRecord[]) => Array<Record<string, unknown>>;
const hotAuthStudentProfileRows = hotAuthStudentProfileRowsFromAuthAdminStoragePersistence as (
  profiles: StudentProfileRecord[]
) => Array<Record<string, unknown>>;
const hotAuthUserSettingRows = hotAuthUserSettingRowsFromAuthAdminStoragePersistence as (
  settings: UserSettingsRecord[]
) => Array<Record<string, unknown>>;
const hotAuthPasswordResetTokenRows = hotAuthPasswordResetTokenRowsFromAuthAdminStoragePersistence as (
  tokens: PasswordResetTokenRecord[]
) => Array<Record<string, unknown>>;

const hotAuthRowsFromDatabase = (
  database: Pick<Database, "users" | "student_profiles" | "user_settings" | "password_reset_tokens">
): HotAuthRows => hotAuthRowsFromDatabaseFromAuthAdminStoragePersistence(database);

async function deleteMissingPostgresHotAuthRows(sql: PostgresExecutor, hotRows: HotAuthRows) {
  const userIds = hotRows.users.map((user) => user.id);
  const resetTokenIds = hotRows.passwordResetTokens.map((token) => token.id);

  if (resetTokenIds.length) {
    await sql`DELETE FROM auth_password_reset_tokens WHERE NOT (id = ANY(${resetTokenIds}))`;
  } else {
    await sql`DELETE FROM auth_password_reset_tokens`;
  }

  if (userIds.length) {
    await sql`DELETE FROM auth_user_settings WHERE NOT (user_id = ANY(${userIds}))`;
    await sql`DELETE FROM auth_student_profiles WHERE NOT (user_id = ANY(${userIds}))`;
    await sql`DELETE FROM auth_users WHERE NOT (id = ANY(${userIds}))`;
  } else {
    await sql`DELETE FROM auth_user_settings`;
    await sql`DELETE FROM auth_student_profiles`;
    await sql`DELETE FROM auth_users`;
  }
}

async function syncPostgresHotAuthTablesWith(sql: PostgresExecutor, database: Database) {
  if (!postgresHotAuthTablesShadowSyncEnabled()) return;

  const hotRows = hotAuthRowsFromDatabase(database);
  await deleteMissingPostgresHotAuthRows(sql, hotRows);

  const users = hotAuthUserRows(hotRows.users);
  if (users.length) {
    await sql`
      INSERT INTO auth_users ${sql(users, "id", "username", "normalized_username", "email", "normalized_email", "password_hash", "password_salt", "school_id", "password_must_change", "session_revision", "disabled_at", "role", "created_at")}
      ON CONFLICT (id) DO UPDATE SET
        username = excluded.username,
        normalized_username = excluded.normalized_username,
        email = excluded.email,
        normalized_email = excluded.normalized_email,
        password_hash = excluded.password_hash,
        password_salt = excluded.password_salt,
        school_id = excluded.school_id,
        password_must_change = excluded.password_must_change,
        session_revision = excluded.session_revision,
        disabled_at = excluded.disabled_at,
        role = excluded.role,
        created_at = excluded.created_at
    `;
  }

  const profiles = hotAuthStudentProfileRows(hotRows.studentProfiles);
  if (profiles.length) {
    await sql`
      INSERT INTO auth_student_profiles ${sql(profiles, "user_id", "name", "grade", "curriculum_track", "curriculum_region", "textbook_publisher", "parent_invite_code", "avatar_id", "avatar_image_data_url", "avatar_media_object_key")}
      ON CONFLICT (user_id) DO UPDATE SET
        name = excluded.name,
        grade = excluded.grade,
        curriculum_track = excluded.curriculum_track,
        curriculum_region = excluded.curriculum_region,
        textbook_publisher = excluded.textbook_publisher,
        parent_invite_code = excluded.parent_invite_code,
        avatar_id = excluded.avatar_id,
        avatar_image_data_url = excluded.avatar_image_data_url,
        avatar_media_object_key = excluded.avatar_media_object_key
    `;
  }

  const settings = hotAuthUserSettingRows(hotRows.userSettings);
  if (settings.length) {
    await sql`
      INSERT INTO auth_user_settings ${sql(settings, "user_id", "language", "theme", "selected_grade", "updated_at")}
      ON CONFLICT (user_id) DO UPDATE SET
        language = excluded.language,
        theme = excluded.theme,
        selected_grade = excluded.selected_grade,
        updated_at = excluded.updated_at
    `;
  }

  const tokens = hotAuthPasswordResetTokenRows(hotRows.passwordResetTokens);
  if (tokens.length) {
    await sql`
      INSERT INTO auth_password_reset_tokens ${sql(tokens, "id", "user_id", "token_hash", "expires_at", "used_at", "created_at")}
      ON CONFLICT (id) DO UPDATE SET
        user_id = excluded.user_id,
        token_hash = excluded.token_hash,
        expires_at = excluded.expires_at,
        used_at = excluded.used_at,
      created_at = excluded.created_at
    `;
  }
}

function postgresProjectionRecord(sql: PostgresExecutor, record: unknown) {
  return sql.json(record as Parameters<postgres.Sql["json"]>[0]);
}

const maxPostgresParametersPerStatement = 65000;
const authorityProjectionTransactions = new WeakSet<object>();
function retiredAuthorityProjection(sql: PostgresExecutor, table: string) {
  return authorityProjectionTransactions.has(sql) && (learnerAuthorityRetiredProjectionTables as readonly string[]).includes(table);
}

function postgresBulkInsertBatchSize(columnCount: number) {
  if (!Number.isInteger(columnCount) || columnCount < 1) {
    throw new Error(`Invalid Postgres bulk insert column count: ${columnCount}`);
  }

  return Math.max(1, Math.floor(maxPostgresParametersPerStatement / columnCount));
}

async function upsertPostgresProjectionRows<Row>(
  sql: PostgresExecutor,
  table: typeof postgresProjectionTableNames[number],
  rows: Row[],
  columns: readonly string[],
  upsertBatch: (rows: Row[]) => Promise<void>
) {
  if (retiredAuthorityProjection(sql, table)) return;
  if (!rows.length) return;

  const batchSize = postgresBulkInsertBatchSize(columns.length);
  for (let index = 0; index < rows.length; index += batchSize) {
    const batch = rows.slice(index, index + batchSize);
    if (batch.length > batchSize) {
      throw new Error(`Postgres projection batch for ${table} exceeded ${batchSize} rows.`);
    }
    await upsertBatch(batch);
  }
}

async function deleteMissingPostgresProjectionRows(
  sql: PostgresExecutor,
  table: typeof postgresProjectionTableNames[number],
  keyColumn: string,
  keys: string[]
) {
  if (retiredAuthorityProjection(sql, table)) { await sql.unsafe(`DELETE FROM public.${table}`); return; }
  if (keys.length) {
    await sql.unsafe(`DELETE FROM ${table} WHERE NOT (${keyColumn} = ANY($1))`, [keys]);
    return;
  }

  await sql.unsafe(`DELETE FROM ${table}`);
}

async function deleteMissingPostgresProjectionCompositeRows(
  sql: PostgresExecutor,
  table: typeof postgresProjectionTableNames[number],
  keyExpression: string,
  keys: string[]
) {
  if (retiredAuthorityProjection(sql, table)) { await sql.unsafe(`DELETE FROM public.${table}`); return; }
  if (keys.length) {
    await sql.unsafe(`DELETE FROM ${table} WHERE NOT (${keyExpression} = ANY($1))`, [keys]);
    return;
  }

  await sql.unsafe(`DELETE FROM ${table}`);
}

const projectionCompositeKey = (...parts: string[]) => parts.join("\x1f");

async function syncPostgresProjectionTablesWith(sql: PostgresExecutor, database: Database, unchangedContent = false) {
  if (!postgresProjectionTablesShadowSyncEnabled()) return;
  // These unique-key projections cannot represent ordered duplicate history.
  // All installed-mode readers consume the canonical authority overlay. Retire
  // their obsolete copies atomically with backfill/full writes, including PII.
  if (await hasAuthorityInstallation(sql)) authorityProjectionTransactions.add(sql);

  const users = database.users.map((record) => ({
    id: record.id,
    role: record.role,
    record: postgresProjectionRecord(sql, record)
  }));
  if (users.length) {
    const userColumns = ["id", "role", "record"] as const;
    await upsertPostgresProjectionRows(sql, "projection_users", users, userColumns, async (batch) => {
      await sql`
        INSERT INTO projection_users ${sql(batch, ...userColumns)}
        ON CONFLICT (id) DO UPDATE SET
          role = excluded.role,
          record = excluded.record
      `;
    });
  }
  await deleteMissingPostgresProjectionRows(sql, "projection_users", "id", users.map((row) => row.id));

  const studentProfiles = database.student_profiles.map((record) => ({
    user_id: record.user_id,
    grade: record.grade,
    curriculum_track: record.curriculum_track ?? null,
    curriculum_region: record.curriculum_region ?? null,
    textbook_publisher: record.textbook_publisher ?? null,
    record: postgresProjectionRecord(sql, record)
  }));
  if (studentProfiles.length) {
    const studentProfileColumns = ["user_id", "grade", "curriculum_track", "curriculum_region", "textbook_publisher", "record"] as const;
    await upsertPostgresProjectionRows(sql, "projection_student_profiles", studentProfiles, studentProfileColumns, async (batch) => {
      await sql`
        INSERT INTO projection_student_profiles ${sql(batch, ...studentProfileColumns)}
        ON CONFLICT (user_id) DO UPDATE SET
          grade = excluded.grade,
          curriculum_track = excluded.curriculum_track,
          curriculum_region = excluded.curriculum_region,
          textbook_publisher = excluded.textbook_publisher,
          record = excluded.record
      `;
    });
  }
  await deleteMissingPostgresProjectionRows(sql, "projection_student_profiles", "user_id", studentProfiles.map((row) => row.user_id));

  const userSettings = database.user_settings.map((record) => ({
    user_id: record.user_id,
    selected_grade: record.selected_grade,
    updated_at: record.updated_at,
    record: postgresProjectionRecord(sql, record)
  }));
  if (userSettings.length) {
    const userSettingColumns = ["user_id", "selected_grade", "updated_at", "record"] as const;
    await upsertPostgresProjectionRows(sql, "projection_user_settings", userSettings, userSettingColumns, async (batch) => {
      await sql`
        INSERT INTO projection_user_settings ${sql(batch, ...userSettingColumns)}
        ON CONFLICT (user_id) DO UPDATE SET
          selected_grade = excluded.selected_grade,
          updated_at = excluded.updated_at,
          record = excluded.record
      `;
    });
  }
  await deleteMissingPostgresProjectionRows(sql, "projection_user_settings", "user_id", userSettings.map((row) => row.user_id));

  if (!unchangedContent) {
    const topics = database.topics.map((record) => ({
      id: record.id,
      grade: record.grade,
      curriculum_track: record.curriculum_track,
      curriculum_region: record.curriculum_region ?? null,
      textbook_publisher: record.textbook_publisher ?? null,
      sort_order: record.sort_order,
      record: postgresProjectionRecord(sql, record)
    }));
    if (topics.length) {
      const topicColumns = ["id", "grade", "curriculum_track", "curriculum_region", "textbook_publisher", "sort_order", "record"] as const;
      await upsertPostgresProjectionRows(sql, "projection_topics", topics, topicColumns, async (batch) => {
        await sql`
          INSERT INTO projection_topics ${sql(batch, ...topicColumns)}
          ON CONFLICT (id) DO UPDATE SET
            grade = excluded.grade,
            curriculum_track = excluded.curriculum_track,
            curriculum_region = excluded.curriculum_region,
            textbook_publisher = excluded.textbook_publisher,
            sort_order = excluded.sort_order,
            record = excluded.record
        `;
      });
    }
    await deleteMissingPostgresProjectionRows(sql, "projection_topics", "id", topics.map((row) => row.id));

    const questions = database.questions.map((record) => ({
      id: record.id,
      grade: record.grade,
      topic_id: record.topic_id,
      curriculum_track: record.curriculum_track,
      curriculum_region: record.curriculum_region ?? null,
      textbook_publisher: record.textbook_publisher ?? null,
      record: postgresProjectionRecord(sql, record)
    }));
    if (questions.length) {
      const questionColumns = ["id", "grade", "topic_id", "curriculum_track", "curriculum_region", "textbook_publisher", "record"] as const;
      await upsertPostgresProjectionRows(sql, "projection_questions", questions, questionColumns, async (batch) => {
        await sql`
          INSERT INTO projection_questions ${sql(batch, ...questionColumns)}
          ON CONFLICT (id) DO UPDATE SET
            grade = excluded.grade,
            topic_id = excluded.topic_id,
            curriculum_track = excluded.curriculum_track,
            curriculum_region = excluded.curriculum_region,
            textbook_publisher = excluded.textbook_publisher,
            record = excluded.record
          WHERE (
            projection_questions.grade,
            projection_questions.topic_id,
            projection_questions.curriculum_track,
            projection_questions.curriculum_region,
            projection_questions.textbook_publisher,
            projection_questions.record
          ) IS DISTINCT FROM (
            excluded.grade,
            excluded.topic_id,
            excluded.curriculum_track,
            excluded.curriculum_region,
            excluded.textbook_publisher,
            excluded.record
          )
        `;
      });
    }
    await deleteMissingPostgresProjectionRows(sql, "projection_questions", "id", questions.map((row) => row.id));
  }

  const attempts = database.attempts.map((record) => ({
    id: record.id,
    user_id: record.user_id,
    question_id: record.question_id,
    created_at: record.created_at,
    record: postgresProjectionRecord(sql, record)
  }));
  if (attempts.length) {
    const attemptColumns = ["id", "user_id", "question_id", "created_at", "record"] as const;
    await upsertPostgresProjectionRows(sql, "projection_attempts", attempts, attemptColumns, async (batch) => {
      await sql`
        INSERT INTO projection_attempts ${sql(batch, ...attemptColumns)}
        ON CONFLICT (id) DO UPDATE SET
          user_id = excluded.user_id,
          question_id = excluded.question_id,
          created_at = excluded.created_at,
          record = excluded.record
      `;
    });
  }
  await deleteMissingPostgresProjectionRows(sql, "projection_attempts", "id", attempts.map((row) => row.id));

  const mistakes = database.mistakes.map((record) => ({
    user_id: record.user_id,
    question_id: record.question_id,
    mastered: record.mastered,
    last_attempt_at: record.last_attempt_at,
    record: postgresProjectionRecord(sql, record)
  }));
  if (mistakes.length) {
    const mistakeColumns = ["user_id", "question_id", "mastered", "last_attempt_at", "record"] as const;
    await upsertPostgresProjectionRows(sql, "projection_mistake_book_items", mistakes, mistakeColumns, async (batch) => {
      await sql`
        INSERT INTO projection_mistake_book_items ${sql(batch, ...mistakeColumns)}
        ON CONFLICT (user_id, question_id) DO UPDATE SET
          mastered = excluded.mastered,
          last_attempt_at = excluded.last_attempt_at,
          record = excluded.record
      `;
    });
  }
  await deleteMissingPostgresProjectionCompositeRows(
    sql,
    "projection_mistake_book_items",
    "user_id || chr(31) || question_id",
    mistakes.map((row) => projectionCompositeKey(row.user_id, row.question_id))
  );

  const learningEvents = database.learning_events.map((record) => ({
    id: record.id,
    user_id: record.user_id,
    type: record.type,
    source: record.source,
    grade: record.grade,
    topic_id: record.topic_id,
    question_id: record.question_id ?? null,
    created_at: record.created_at,
    record: postgresProjectionRecord(sql, record)
  }));
  if (learningEvents.length) {
    const learningEventColumns = ["id", "user_id", "type", "source", "grade", "topic_id", "question_id", "created_at", "record"] as const;
    await upsertPostgresProjectionRows(sql, "projection_learning_events", learningEvents, learningEventColumns, async (batch) => {
      await sql`
        INSERT INTO projection_learning_events ${sql(batch, ...learningEventColumns)}
        ON CONFLICT (id) DO UPDATE SET
          user_id = excluded.user_id,
          type = excluded.type,
          source = excluded.source,
          grade = excluded.grade,
          topic_id = excluded.topic_id,
          question_id = excluded.question_id,
          created_at = excluded.created_at,
          record = excluded.record
      `;
    });
  }
  await deleteMissingPostgresProjectionRows(sql, "projection_learning_events", "id", learningEvents.map((row) => row.id));

  const lessonProgress = database.lesson_progress.map((record) => ({
    user_id: record.user_id,
    topic_id: record.topic_id,
    lesson_slug: record.lesson_slug ?? null,
    status: record.status,
    updated_at: record.updated_at,
    record: postgresProjectionRecord(sql, record)
  }));
  if (lessonProgress.length) {
    const lessonProgressColumns = ["user_id", "topic_id", "lesson_slug", "status", "updated_at", "record"] as const;
    await upsertPostgresProjectionRows(sql, "projection_lesson_progress", lessonProgress, lessonProgressColumns, async (batch) => {
      await sql`
        INSERT INTO projection_lesson_progress ${sql(batch, ...lessonProgressColumns)}
        ON CONFLICT (user_id, topic_id) DO UPDATE SET
          lesson_slug = excluded.lesson_slug,
          status = excluded.status,
          updated_at = excluded.updated_at,
          record = excluded.record
        WHERE (
          projection_lesson_progress.lesson_slug,
          projection_lesson_progress.status,
          projection_lesson_progress.updated_at,
          projection_lesson_progress.record
        ) IS DISTINCT FROM (
          excluded.lesson_slug,
          excluded.status,
          excluded.updated_at,
          excluded.record
        )
      `;
    });
  }
  await deleteMissingPostgresProjectionCompositeRows(
    sql,
    "projection_lesson_progress",
    "user_id || chr(31) || topic_id",
    lessonProgress.map((row) => projectionCompositeKey(row.user_id, row.topic_id))
  );

  const visualizationEvents = database.visualization_events.map((record) => ({
    id: record.id,
    user_id: record.user_id,
    topic_id: record.topic_id,
    source: record.source,
    created_at: record.created_at,
    record: postgresProjectionRecord(sql, record)
  }));
  if (visualizationEvents.length) {
    const visualizationEventColumns = ["id", "user_id", "topic_id", "source", "created_at", "record"] as const;
    await upsertPostgresProjectionRows(sql, "projection_visualization_events", visualizationEvents, visualizationEventColumns, async (batch) => {
      await sql`
        INSERT INTO projection_visualization_events ${sql(batch, ...visualizationEventColumns)}
        ON CONFLICT (id) DO UPDATE SET
          user_id = excluded.user_id,
          topic_id = excluded.topic_id,
          source = excluded.source,
          created_at = excluded.created_at,
          record = excluded.record
      `;
    });
  }
  await deleteMissingPostgresProjectionRows(sql, "projection_visualization_events", "id", visualizationEvents.map((row) => row.id));

  const visualizationSessions = database.visualization_sessions.map((record) => ({
    user_id: record.user_id,
    module_id: record.module_id,
    topic_id: record.topic_id,
    source: record.source,
    explored: record.explored,
    completed_at: record.completed_at ?? null,
    updated_at: record.updated_at,
    record: postgresProjectionRecord(sql, record)
  }));
  if (visualizationSessions.length) {
    const visualizationSessionColumns = ["user_id", "module_id", "topic_id", "source", "explored", "completed_at", "updated_at", "record"] as const;
    await upsertPostgresProjectionRows(sql, "projection_visualization_sessions", visualizationSessions, visualizationSessionColumns, async (batch) => {
      await sql`
        INSERT INTO projection_visualization_sessions ${sql(batch, ...visualizationSessionColumns)}
        ON CONFLICT (user_id, module_id, topic_id) DO UPDATE SET
          source = excluded.source,
          explored = excluded.explored,
          completed_at = excluded.completed_at,
          updated_at = excluded.updated_at,
          record = excluded.record
      `;
    });
  }
  await deleteMissingPostgresProjectionCompositeRows(
    sql,
    "projection_visualization_sessions",
    "user_id || chr(31) || module_id || chr(31) || topic_id",
    visualizationSessions.map((row) => projectionCompositeKey(row.user_id, row.module_id, row.topic_id))
  );

  const schoolMemberships = database.school_memberships.map((record) => ({
    id: record.id,
    user_id: record.user_id,
    class_id: record.class_id ?? null,
    role: record.role,
    record: postgresProjectionRecord(sql, record)
  }));
  if (schoolMemberships.length) {
    const schoolMembershipColumns = ["id", "user_id", "class_id", "role", "record"] as const;
    await upsertPostgresProjectionRows(sql, "projection_school_memberships", schoolMemberships, schoolMembershipColumns, async (batch) => {
      await sql`
        INSERT INTO projection_school_memberships ${sql(batch, ...schoolMembershipColumns)}
        ON CONFLICT (id) DO UPDATE SET
          user_id = excluded.user_id,
          class_id = excluded.class_id,
          role = excluded.role,
          record = excluded.record
      `;
    });
  }
  await deleteMissingPostgresProjectionRows(sql, "projection_school_memberships", "id", schoolMemberships.map((row) => row.id));

  const teacherClasses = database.teacher_classes.map((record) => ({
    id: record.id,
    teacher_id: record.teacher_id,
    school_id: record.school_id ?? null,
    grade: record.grade,
    updated_at: record.updated_at,
    record: postgresProjectionRecord(sql, record)
  }));
  if (teacherClasses.length) {
    const teacherClassColumns = ["id", "teacher_id", "school_id", "grade", "updated_at", "record"] as const;
    await upsertPostgresProjectionRows(sql, "projection_teacher_classes", teacherClasses, teacherClassColumns, async (batch) => {
      await sql`
        INSERT INTO projection_teacher_classes ${sql(batch, ...teacherClassColumns)}
        ON CONFLICT (id) DO UPDATE SET
          teacher_id = excluded.teacher_id,
          school_id = excluded.school_id,
          grade = excluded.grade,
          updated_at = excluded.updated_at,
          record = excluded.record
      `;
    });
  }
  await deleteMissingPostgresProjectionRows(sql, "projection_teacher_classes", "id", teacherClasses.map((row) => row.id));

  const classEnrollments = database.class_enrollments.map((record) => ({
    id: record.id,
    class_id: record.class_id,
    student_id: record.student_id,
    record: postgresProjectionRecord(sql, record)
  }));
  if (classEnrollments.length) {
    const classEnrollmentColumns = ["id", "class_id", "student_id", "record"] as const;
    await upsertPostgresProjectionRows(sql, "projection_class_enrollments", classEnrollments, classEnrollmentColumns, async (batch) => {
      await sql`
        INSERT INTO projection_class_enrollments ${sql(batch, ...classEnrollmentColumns)}
        ON CONFLICT (id) DO UPDATE SET
          class_id = excluded.class_id,
          student_id = excluded.student_id,
          record = excluded.record
      `;
    });
  }
  await deleteMissingPostgresProjectionRows(sql, "projection_class_enrollments", "id", classEnrollments.map((row) => row.id));

  const classAiTutorPolicies = (database.class_ai_tutor_policies ?? []).map((record) => ({
    class_id: record.class_id,
    record: postgresProjectionRecord(sql, record)
  }));
  if (classAiTutorPolicies.length) {
    const classAiTutorPolicyColumns = ["class_id", "record"] as const;
    await upsertPostgresProjectionRows(sql, "projection_class_ai_tutor_policies", classAiTutorPolicies, classAiTutorPolicyColumns, async (batch) => {
      await sql`
        INSERT INTO projection_class_ai_tutor_policies ${sql(batch, ...classAiTutorPolicyColumns)}
        ON CONFLICT (class_id) DO UPDATE SET record = excluded.record
      `;
    });
  }
  await deleteMissingPostgresProjectionRows(
    sql,
    "projection_class_ai_tutor_policies",
    "class_id",
    classAiTutorPolicies.map((row) => row.class_id)
  );

  const assignments = database.assignments.map((record) => ({
    id: record.id,
    class_id: record.class_id,
    target_id: record.target_id ?? null,
    status: record.status,
    updated_at: record.updated_at,
    record: postgresProjectionRecord(sql, record)
  }));
  if (assignments.length) {
    const assignmentColumns = ["id", "class_id", "target_id", "status", "updated_at", "record"] as const;
    await upsertPostgresProjectionRows(sql, "projection_assignments", assignments, assignmentColumns, async (batch) => {
      await sql`
        INSERT INTO projection_assignments ${sql(batch, ...assignmentColumns)}
        ON CONFLICT (id) DO UPDATE SET
          class_id = excluded.class_id,
          target_id = excluded.target_id,
          status = excluded.status,
          updated_at = excluded.updated_at,
          record = excluded.record
      `;
    });
  }
  await deleteMissingPostgresProjectionRows(sql, "projection_assignments", "id", assignments.map((row) => row.id));

  const submissions = database.submissions.map((record) => ({
    id: record.id,
    assignment_id: record.assignment_id,
    student_id: record.student_id,
    status: record.status,
    updated_at: record.updated_at,
    record: postgresProjectionRecord(sql, record)
  }));
  if (submissions.length) {
    const submissionColumns = ["id", "assignment_id", "student_id", "status", "updated_at", "record"] as const;
    await upsertPostgresProjectionRows(sql, "projection_submissions", submissions, submissionColumns, async (batch) => {
      await sql`
        INSERT INTO projection_submissions ${sql(batch, ...submissionColumns)}
        ON CONFLICT (id) DO UPDATE SET
          assignment_id = excluded.assignment_id,
          student_id = excluded.student_id,
          status = excluded.status,
          updated_at = excluded.updated_at,
          record = excluded.record
      `;
    });
  }
  await deleteMissingPostgresProjectionRows(sql, "projection_submissions", "id", submissions.map((row) => row.id));

  const teacherReviews = database.assignment_teacher_reviews.map((record) => ({
    id: record.id,
    submission_id: record.submission_id,
    reviewed_by: record.reviewed_by,
    created_at: record.created_at,
    record: postgresProjectionRecord(sql, record)
  }));
  if (teacherReviews.length) {
    const teacherReviewColumns = ["id", "submission_id", "reviewed_by", "created_at", "record"] as const;
    await upsertPostgresProjectionRows(sql, "projection_assignment_teacher_reviews", teacherReviews, teacherReviewColumns, async (batch) => {
      await sql`
        INSERT INTO projection_assignment_teacher_reviews ${sql(batch, ...teacherReviewColumns)}
        ON CONFLICT (id) DO UPDATE SET
          submission_id = excluded.submission_id,
          reviewed_by = excluded.reviewed_by,
          created_at = excluded.created_at,
          record = excluded.record
      `;
    });
  }
  await deleteMissingPostgresProjectionRows(sql, "projection_assignment_teacher_reviews", "id", teacherReviews.map((row) => row.id));

  const teacherMessages = database.teacher_messages.map((record) => ({
    id: record.id,
    teacher_id: record.teacher_id,
    class_id: record.class_id ?? null,
    student_id: record.student_id,
    status: record.status,
    priority: record.priority,
    last_message_at: record.last_message_at,
    record: postgresProjectionRecord(sql, record)
  }));
  if (teacherMessages.length) {
    const teacherMessageColumns = ["id", "teacher_id", "class_id", "student_id", "status", "priority", "last_message_at", "record"] as const;
    await upsertPostgresProjectionRows(sql, "projection_teacher_messages", teacherMessages, teacherMessageColumns, async (batch) => {
      await sql`
        INSERT INTO projection_teacher_messages ${sql(batch, ...teacherMessageColumns)}
        ON CONFLICT (id) DO UPDATE SET
          teacher_id = excluded.teacher_id,
          class_id = excluded.class_id,
          student_id = excluded.student_id,
          status = excluded.status,
          priority = excluded.priority,
          last_message_at = excluded.last_message_at,
          record = excluded.record
      `;
    });
  }
  await deleteMissingPostgresProjectionRows(sql, "projection_teacher_messages", "id", teacherMessages.map((row) => row.id));

  const aiTutorMessages = database.ai_tutor_messages.map((record) => ({
    id: record.id,
    user_id: record.user_id,
    created_at: record.created_at,
    record: postgresProjectionRecord(sql, record)
  }));
  if (aiTutorMessages.length) {
    const aiTutorMessageColumns = ["id", "user_id", "created_at", "record"] as const;
    await upsertPostgresProjectionRows(sql, "projection_ai_tutor_messages", aiTutorMessages, aiTutorMessageColumns, async (batch) => {
      await sql`
        INSERT INTO projection_ai_tutor_messages ${sql(batch, ...aiTutorMessageColumns)}
        ON CONFLICT (id) DO UPDATE SET
          user_id = excluded.user_id,
          created_at = excluded.created_at,
          record = excluded.record
      `;
    });
  }
  await deleteMissingPostgresProjectionRows(sql, "projection_ai_tutor_messages", "id", aiTutorMessages.map((row) => row.id));

  if (aiTutorMessages.length) {
    const aiTutorMessageJournalColumns = ["id", "user_id", "created_at", "record"] as const;
    await upsertPostgresProjectionRows(sql, "ai_tutor_message_journal", aiTutorMessages, aiTutorMessageJournalColumns, async (batch) => {
      await sql`
        INSERT INTO ai_tutor_message_journal ${sql(batch, ...aiTutorMessageJournalColumns)}
        ON CONFLICT (id) DO NOTHING
      `;
    });
  }

  const aiTutorUsage = database.ai_tutor_usage.map((record) => ({
    id: record.id,
    user_id: record.user_id,
    created_at: record.created_at,
    accounted_tokens: record.total_tokens ?? (record.prompt_tokens ?? 0) + (record.completion_tokens ?? 0),
    record: postgresProjectionRecord(sql, record)
  }));
  if (aiTutorUsage.length) {
    const aiTutorUsageColumns = ["id", "user_id", "created_at", "accounted_tokens", "record"] as const;
    await upsertPostgresProjectionRows(sql, "ai_tutor_usage_journal", aiTutorUsage, aiTutorUsageColumns, async (batch) => {
      await sql`
        INSERT INTO ai_tutor_usage_journal ${sql(batch, ...aiTutorUsageColumns)}
        ON CONFLICT (id) DO NOTHING
      `;
    });
  }

  const rewardPointLedger = database.reward_point_ledger.map((record) => ({
    id: record.id,
    student_id: record.student_id,
    created_at: record.created_at,
    record: postgresProjectionRecord(sql, record)
  }));
  if (rewardPointLedger.length) {
    const rewardPointLedgerColumns = ["id", "student_id", "created_at", "record"] as const;
    await upsertPostgresProjectionRows(sql, "projection_reward_point_ledger", rewardPointLedger, rewardPointLedgerColumns, async (batch) => {
      await sql`
        INSERT INTO projection_reward_point_ledger ${sql(batch, ...rewardPointLedgerColumns)}
        ON CONFLICT (id) DO UPDATE SET
          student_id = excluded.student_id,
          created_at = excluded.created_at,
          record = excluded.record
      `;
    });
  }
  await deleteMissingPostgresProjectionRows(sql, "projection_reward_point_ledger", "id", rewardPointLedger.map((row) => row.id));

  const rewardRedemptions = database.reward_redemptions.map((record) => ({
    id: record.id,
    student_id: record.student_id,
    status: record.status,
    requested_at: record.requested_at,
    record: postgresProjectionRecord(sql, record)
  }));
  if (rewardRedemptions.length) {
    const rewardRedemptionColumns = ["id", "student_id", "status", "requested_at", "record"] as const;
    await upsertPostgresProjectionRows(sql, "projection_reward_redemptions", rewardRedemptions, rewardRedemptionColumns, async (batch) => {
      await sql`
        INSERT INTO projection_reward_redemptions ${sql(batch, ...rewardRedemptionColumns)}
        ON CONFLICT (id) DO UPDATE SET
          student_id = excluded.student_id,
          status = excluded.status,
          requested_at = excluded.requested_at,
          record = excluded.record
      `;
    });
  }
  await deleteMissingPostgresProjectionRows(sql, "projection_reward_redemptions", "id", rewardRedemptions.map((row) => row.id));

  const gamificationEvents = database.gamification_events.map((record) => ({
    id: record.id,
    student_id: record.student_id,
    source: record.source,
    source_key: record.source_key,
    created_at: record.created_at,
    record: postgresProjectionRecord(sql, record)
  }));
  if (gamificationEvents.length) {
    const gamificationEventColumns = ["id", "student_id", "source", "source_key", "created_at", "record"] as const;
    await upsertPostgresProjectionRows(sql, "projection_gamification_events", gamificationEvents, gamificationEventColumns, async (batch) => {
      await sql`
        INSERT INTO projection_gamification_events ${sql(batch, ...gamificationEventColumns)}
        ON CONFLICT (id) DO UPDATE SET
          student_id = excluded.student_id,
          source = excluded.source,
          source_key = excluded.source_key,
          created_at = excluded.created_at,
          record = excluded.record
      `;
    });
  }
  await deleteMissingPostgresProjectionRows(sql, "projection_gamification_events", "id", gamificationEvents.map((row) => row.id));
}

// The projection rows lesson saves can change, for the accounts that saved. Attempts,
// mistakes and events are left out: every reader of those projections also reads
// the live activity tables, and the next full write refreshes the copies.
async function syncPostgresLessonAccountProjectionsWith(sql: PostgresExecutor, database: Database, accountIds: string[]) {
  if (!postgresProjectionTablesShadowSyncEnabled()) return;
  const accounts = new Set(accountIds);
  const progress = database.lesson_progress.filter(record => accounts.has(record.user_id)).map(record => ({
    user_id: record.user_id, topic_id: record.topic_id, lesson_slug: record.lesson_slug ?? null,
    status: record.status, updated_at: record.updated_at, record: postgresProjectionRecord(sql, record)
  }));
  const progressColumns = ["user_id", "topic_id", "lesson_slug", "status", "updated_at", "record"] as const;
  await upsertPostgresProjectionRows(sql, "projection_lesson_progress", progress, progressColumns, async (batch) => {
    await sql`
      INSERT INTO projection_lesson_progress ${sql(batch, ...progressColumns)}
      ON CONFLICT (user_id, topic_id) DO UPDATE SET
        lesson_slug = excluded.lesson_slug, status = excluded.status,
        updated_at = excluded.updated_at, record = excluded.record
      WHERE (projection_lesson_progress.lesson_slug, projection_lesson_progress.status,
        projection_lesson_progress.updated_at, projection_lesson_progress.record)
        IS DISTINCT FROM (excluded.lesson_slug, excluded.status, excluded.updated_at, excluded.record)
    `;
  });
  const submissions = database.submissions.filter(record => accounts.has(record.student_id)).map(record => ({
    id: record.id, assignment_id: record.assignment_id, student_id: record.student_id,
    status: record.status, updated_at: record.updated_at, record: postgresProjectionRecord(sql, record)
  }));
  const submissionColumns = ["id", "assignment_id", "student_id", "status", "updated_at", "record"] as const;
  await upsertPostgresProjectionRows(sql, "projection_submissions", submissions, submissionColumns, async (batch) => {
    await sql`
      INSERT INTO projection_submissions ${sql(batch, ...submissionColumns)}
      ON CONFLICT (id) DO UPDATE SET
        assignment_id = excluded.assignment_id, student_id = excluded.student_id, status = excluded.status,
        updated_at = excluded.updated_at, record = excluded.record
    `;
  });
  const rewards = database.reward_point_ledger.filter(record => accounts.has(record.student_id)).map(record => ({
    id: record.id, student_id: record.student_id, created_at: record.created_at, record: postgresProjectionRecord(sql, record)
  }));
  const rewardColumns = ["id", "student_id", "created_at", "record"] as const;
  await upsertPostgresProjectionRows(sql, "projection_reward_point_ledger", rewards, rewardColumns, async (batch) => {
    await sql`
      INSERT INTO projection_reward_point_ledger ${sql(batch, ...rewardColumns)}
      ON CONFLICT (id) DO UPDATE SET
        student_id = excluded.student_id, created_at = excluded.created_at, record = excluded.record
    `;
  });
  await sql`DELETE FROM projection_reward_point_ledger WHERE student_id = ANY(${accountIds}::text[]) AND NOT (id = ANY(${rewards.map(row => row.id)}::text[]))`;
  const events = database.gamification_events.filter(record => accounts.has(record.student_id)).map(record => ({
    id: record.id, student_id: record.student_id, source: record.source, source_key: record.source_key,
    created_at: record.created_at, record: postgresProjectionRecord(sql, record)
  }));
  const eventColumns = ["id", "student_id", "source", "source_key", "created_at", "record"] as const;
  await upsertPostgresProjectionRows(sql, "projection_gamification_events", events, eventColumns, async (batch) => {
    await sql`
      INSERT INTO projection_gamification_events ${sql(batch, ...eventColumns)}
      ON CONFLICT (id) DO UPDATE SET
        student_id = excluded.student_id, source = excluded.source, source_key = excluded.source_key,
        created_at = excluded.created_at, record = excluded.record
    `;
  });
}

async function readPostgresHotAuthRows(sql: PostgresExecutor): Promise<HotAuthRows> {
  const userRows = await sql<Record<string, unknown>[]>`SELECT * FROM auth_users`;
  const profileRows = await sql<Record<string, unknown>[]>`SELECT * FROM auth_student_profiles`;
  const settingRows = await sql<Record<string, unknown>[]>`SELECT * FROM auth_user_settings`;
  const resetRows = await sql<Record<string, unknown>[]>`SELECT * FROM auth_password_reset_tokens`;

  return {
    users: userRows.map(projectedUserRecordFromAuthSessionPersistence).filter((row): row is UserRecord => Boolean(row)),
    studentProfiles: profileRows.map(projectedStudentProfileRecordFromAuthSessionPersistence).filter((row): row is StudentProfileRecord => Boolean(row)),
    userSettings: settingRows.map(projectedUserSettingsRecordFromAuthSessionPersistence).filter((row): row is UserSettingsRecord => Boolean(row)),
    passwordResetTokens: resetRows.map(projectedPasswordResetTokenRecordFromAuthSessionPersistence).filter((row): row is PasswordResetTokenRecord => Boolean(row))
  };
}

async function readPostgresHotAuthRowsForUserIds(sql: PostgresExecutor, userIds: string[]): Promise<Pick<HotAuthRows, "users" | "studentProfiles" | "userSettings">> {
  if (!userIds.length) return { users: [], studentProfiles: [], userSettings: [] };
  const userRows = await sql<Record<string, unknown>[]>`SELECT * FROM auth_users WHERE id = ANY(${userIds})`;
  const profileRows = await sql<Record<string, unknown>[]>`SELECT * FROM auth_student_profiles WHERE user_id = ANY(${userIds})`;
  const settingRows = await sql<Record<string, unknown>[]>`SELECT * FROM auth_user_settings WHERE user_id = ANY(${userIds})`;

  return {
    users: userRows.map(projectedUserRecordFromAuthSessionPersistence).filter((row): row is UserRecord => Boolean(row)),
    studentProfiles: profileRows.map(projectedStudentProfileRecordFromAuthSessionPersistence).filter((row): row is StudentProfileRecord => Boolean(row)),
    userSettings: settingRows.map(projectedUserSettingsRecordFromAuthSessionPersistence).filter((row): row is UserSettingsRecord => Boolean(row))
  };
}

async function overlayPostgresHotAuthRowsIfEnabled(sql: PostgresExecutor, database: Database) {
  if (!postgresHotAuthTablesEnabled()) return database;

  let hotRows = await readPostgresHotAuthRows(sql);
  if (!hotRows.users.length && database.users.length) {
    await syncPostgresHotAuthTablesWith(sql, database);
    hotRows = await readPostgresHotAuthRows(sql);
  }

  return hotRows.users.length ? overlayAuthSessionDatabaseWithHotAuthRows(database, hotRows) as Database : database;
}

function mergeSeedRecords<T>(existingRecords: T[] | undefined, seedRecords: T[], keyFor: (record: T) => string) {
  const seedKeys = new Set(seedRecords.map(keyFor));
  const extraRecords = (existingRecords ?? []).filter((record) => !seedKeys.has(keyFor(record)));
  return [...seedRecords, ...extraRecords];
}

function mergeSeedRecordsPreservingExisting<T>(
  existingRecords: T[] | undefined,
  seedRecords: T[],
  keyFor: (record: T) => string
) {
  const existingByKey = new Map((existingRecords ?? []).map((record) => [keyFor(record), record]));
  const seedKeys = new Set(seedRecords.map(keyFor));
  const seedOrExistingRecords = seedRecords.map((record) => existingByKey.get(keyFor(record)) ?? record);
  const extraRecords = (existingRecords ?? []).filter((record) => !seedKeys.has(keyFor(record)));
  return [...seedOrExistingRecords, ...extraRecords];
}

function removeSeedRecords<T>(records: T[], seedRecords: T[], keyFor: (record: T) => string) {
  const seedKeys = new Set(seedRecords.map(keyFor));
  return records.filter((record) => !seedKeys.has(keyFor(record)));
}

function storedLessonProgressRecords(database: Database) {
  return withoutUntouchedStudentActivityLessonProgressRecords(database.lesson_progress, database.student_profiles, {
    accountCreatedAt: studentActivityAccountCreatedAt(database.users),
    lessonSlugForTopic,
    seededUserIds: demoSeedRecordIdentity().userIds,
    seedTopics
  });
}

function compactDatabaseForPostgres(database: Database): Database {
  return {
    ...database,
    lesson_progress: storedLessonProgressRecords(database),
    topics: removeSeedRecords(database.topics, seedTopicRecords(), (topic) => topic.id),
    lessons: removeSeedRecords(database.lessons, seedLessonRecords(), (lesson) => lesson.slug),
    lesson_blocks: removeSeedRecords(database.lesson_blocks, seedLessonBlockRecords(), (block) => block.id),
    questions: removeSeedRecords(database.questions, seedQuestionRecords(), (question) => question.id)
  };
}

function postgresDatabasePayload(database: Database): postgres.JSONValue {
  return compactDatabaseForPostgres(database) as unknown as postgres.JSONValue;
}

function localizedFromUnknown(value: unknown, fallback: LocalizedText): LocalizedText {
  const candidate = value as Partial<LocalizedText> | null;
  if (!candidate || typeof candidate !== "object") return fallback;
  const en = typeof candidate.en === "string" && candidate.en.trim() ? candidate.en.trim() : fallback.en;
  const zh = typeof candidate.zh === "string" && candidate.zh.trim() ? candidate.zh.trim() : en;
  return { en, zh };
}

const demoSafetyFlagIds = new Set(["safety-flag-demo-new", "safety-flag-demo-acknowledged"]);

type DemoSeedRecordIdentity = {
  assessmentIds: ReadonlySet<string>;
  assessmentSubmissionIds: ReadonlySet<string>;
  assignmentIds: ReadonlySet<string>;
  enrollmentIds: ReadonlySet<string>;
  forumThreadIds: ReadonlySet<string>;
  gamificationEventIds: ReadonlySet<string>;
  guardianLinkIds: ReadonlySet<string>;
  lessonProgressKeys: ReadonlySet<string>;
  livePromptIds: ReadonlySet<string>;
  liveResponseIds: ReadonlySet<string>;
  liveSessionIds: ReadonlySet<string>;
  messageEntryIds: ReadonlySet<string>;
  messageIds: ReadonlySet<string>;
  reportIds: ReadonlySet<string>;
  resourceIds: ReadonlySet<string>;
  rewardCampaignIds: ReadonlySet<string>;
  rewardLedgerIds: ReadonlySet<string>;
  rewardRedemptionIds: ReadonlySet<string>;
  safetyFlagIds: ReadonlySet<string>;
  submissionIds: ReadonlySet<string>;
  teacherClassIds: ReadonlySet<string>;
  userIds: ReadonlySet<string>;
};

let cachedDemoSeedRecordIdentity: DemoSeedRecordIdentity | null = null;

function recordIds<T>(records: readonly T[], key: (record: T) => string) {
  return new Set(records.map(key));
}

function demoSeedRecordIdentity(): DemoSeedRecordIdentity {
  if (cachedDemoSeedRecordIdentity) return cachedDemoSeedRecordIdentity;
  const now = "1970-01-01T00:00:00.000Z";
  const seedEveryDemoUser = () => true;
  const rewardSeedOptions = {
    demoTeacherId,
    demoUserId,
    shouldSeedDemoUser: seedEveryDemoUser
  };
  cachedDemoSeedRecordIdentity = {
    assessmentIds: recordIds(seedAssessments(now), (row) => row.id),
    assessmentSubmissionIds: recordIds(seedAssessmentSubmissionsFromTeacherOpsAssessment(now, {
      demoUserId,
      shouldSeedDemoUser: seedEveryDemoUser
    }), (row) => row.id),
    assignmentIds: recordIds(seedAssignments(now), (row) => row.id),
    enrollmentIds: recordIds(seedClassEnrollmentsFromTeacherOpsClass(now, {
      demoUserId,
      mainlandDemoUserId,
      shouldSeedDemoUser: seedEveryDemoUser,
      unitedStatesDemoUserId
    }), (row) => row.id),
    forumThreadIds: recordIds(seedForumThreadRecordsFromTeacherOpsForum(now, {
      seedThreads: forumSeedThreads,
      shouldSeedDemoUser: seedEveryDemoUser
    }), (thread) => thread.threadId),
    gamificationEventIds: recordIds(
      seedGamificationEventRecordsFromGamificationSeedRecords(now, rewardSeedOptions),
      (row) => row.id
    ),
    guardianLinkIds: recordIds(seedGuardianLinksFromParentAccess(now, {
      demoParentId,
      demoTeacherId,
      demoUserId,
      shouldSeedDemoUser: seedEveryDemoUser
    }), (link) => link.id),
    lessonProgressKeys: new Set(seededExampleAccountSeeds.flatMap((seed) =>
      seedTopics.map((topic) => `${seed.id}:${topic.id}`)
    )),
    livePromptIds: recordIds(seedTeacherLivePromptsFromTeacherOpsLiveSession(now, {
      shouldSeedDemoUser: seedEveryDemoUser
    }), (row) => row.id),
    liveResponseIds: recordIds(seedTeacherLiveResponsesFromTeacherOpsLiveSession(now, {
      demoUserId,
      shouldSeedDemoUser: seedEveryDemoUser
    }), (row) => row.id),
    liveSessionIds: recordIds(seedTeacherLiveSessionsFromTeacherOpsLiveSession(now, {
      demoTeacherId,
      shouldSeedDemoUser: seedEveryDemoUser
    }), (row) => row.id),
    messageEntryIds: recordIds(seedTeacherMessageEntriesFromTeacherOpsInbox(now, {
      demoTeacherId,
      demoUserId,
      shouldSeedDemoUser: seedEveryDemoUser
    }), (row) => row.id),
    messageIds: recordIds(seedTeacherMessagesFromTeacherOpsInbox(now, {
      demoTeacherId,
      demoUserId,
      shouldSeedDemoUser: seedEveryDemoUser
    }), (row) => row.id),
    reportIds: recordIds(seedTeacherReportsFromTeacherOpsReport(now, {
      demoTeacherId,
      demoUserId,
      shouldSeedDemoUser: seedEveryDemoUser
    }), (row) => row.id),
    resourceIds: recordIds(seedTeachingResources(now), (row) => row.id),
    rewardCampaignIds: recordIds(
      seedRewardCampaignRecordsFromGamificationSeedRecords(now, rewardSeedOptions),
      (row) => row.id
    ),
    rewardLedgerIds: recordIds(
      seedRewardPointLedgerRecordsFromGamificationSeedRecords(now, rewardSeedOptions),
      (row) => row.id
    ),
    rewardRedemptionIds: recordIds(
      seedRewardRedemptionRecordsFromGamificationSeedRecords(now, rewardSeedOptions),
      (row) => row.id
    ),
    safetyFlagIds: demoSafetyFlagIds,
    submissionIds: recordIds(seedSubmissionsFromTeacherOpsAssignment(now, {
      demoUserId,
      shouldSeedDemoUser: seedEveryDemoUser
    }), (row) => row.id),
    teacherClassIds: recordIds(seedTeacherClasses(now), (row) => row.id),
    userIds: new Set(seededExampleAccountSeeds.map((seed) => seed.id))
  };
  return cachedDemoSeedRecordIdentity;
}

function omitUnstoredDemoSeedRecords(existing: Partial<Database>, normalized: Database): Database {
  const seed = demoSeedRecordIdentity();
  const kept = <T>(
    prior: readonly T[] | undefined,
    records: readonly T[],
    identity: (record: T) => string,
    seedIds: ReadonlySet<string>
  ) => retainRecordsUnlessNewDemoSeed(prior, records, identity, seedIds, false);

  return {
    ...normalized,
    users: kept(existing.users, normalized.users, (user) => user.id, seed.userIds),
    student_profiles: kept(existing.student_profiles, normalized.student_profiles, (profile) => profile.user_id, seed.userIds),
    user_settings: kept(existing.user_settings, normalized.user_settings, (settings) => settings.user_id, seed.userIds),
    guardian_links: kept(existing.guardian_links, normalized.guardian_links, (link) => link.id, seed.guardianLinkIds),
    lesson_progress: kept(
      existing.lesson_progress,
      normalized.lesson_progress,
      (progress) => `${progress.user_id}:${progress.topic_id}`,
      seed.lessonProgressKeys
    ),
    content_safety_flags: kept(
      existing.content_safety_flags,
      normalized.content_safety_flags,
      (flag) => flag.id,
      seed.safetyFlagIds
    ),
    teacher_classes: kept(existing.teacher_classes, normalized.teacher_classes, (row) => row.id, seed.teacherClassIds),
    class_enrollments: kept(existing.class_enrollments, normalized.class_enrollments, (row) => row.id, seed.enrollmentIds),
    assignments: kept(existing.assignments, normalized.assignments, (row) => row.id, seed.assignmentIds),
    submissions: kept(existing.submissions, normalized.submissions, (row) => row.id, seed.submissionIds),
    teacher_messages: kept(existing.teacher_messages, normalized.teacher_messages, (row) => row.id, seed.messageIds),
    teacher_message_entries: kept(
      existing.teacher_message_entries,
      normalized.teacher_message_entries,
      (row) => row.id,
      seed.messageEntryIds
    ),
    teaching_resources: kept(existing.teaching_resources, normalized.teaching_resources, (row) => row.id, seed.resourceIds),
    assessments: kept(existing.assessments, normalized.assessments, (row) => row.id, seed.assessmentIds),
    assessment_submissions: kept(
      existing.assessment_submissions,
      normalized.assessment_submissions,
      (row) => row.id,
      seed.assessmentSubmissionIds
    ),
    teacher_reports: kept(existing.teacher_reports, normalized.teacher_reports, (row) => row.id, seed.reportIds),
    teacher_live_sessions: kept(
      existing.teacher_live_sessions,
      normalized.teacher_live_sessions,
      (row) => row.id,
      seed.liveSessionIds
    ),
    teacher_live_prompts: kept(existing.teacher_live_prompts, normalized.teacher_live_prompts, (row) => row.id, seed.livePromptIds),
    teacher_live_responses: kept(
      existing.teacher_live_responses,
      normalized.teacher_live_responses,
      (row) => row.id,
      seed.liveResponseIds
    ),
    reward_point_ledger: kept(existing.reward_point_ledger, normalized.reward_point_ledger, (row) => row.id, seed.rewardLedgerIds),
    reward_redemptions: kept(existing.reward_redemptions, normalized.reward_redemptions, (row) => row.id, seed.rewardRedemptionIds),
    gamification_events: kept(existing.gamification_events, normalized.gamification_events, (row) => row.id, seed.gamificationEventIds),
    reward_campaigns: kept(existing.reward_campaigns, normalized.reward_campaigns, (row) => row.id, seed.rewardCampaignIds),
    forum_threads: kept(existing.forum_threads, normalized.forum_threads, (thread) => thread.threadId, seed.forumThreadIds)
  };
}

const seedOnlyLessonContentBrand = Symbol("seed-only-lesson-content");
type SeedOnlyLessonContent = Pick<Database, "topics" | "questions" | "lessons" | "lesson_blocks"> & {
  readonly [seedOnlyLessonContentBrand]: true;
};
let seedOnlyLessonContent: SeedOnlyLessonContent | undefined;

function freezeLessonContextValue<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freezeLessonContextValue(child);
    Object.freeze(value);
  }
  return value;
}

function storedLessonContentIsEmpty(database: Partial<Database>) {
  return (["topics", "questions", "lessons", "lesson_blocks"] as const)
    .every(key => Array.isArray(database[key]) && database[key]!.length === 0);
}

function normalizedSeedOnlyLessonContent(): SeedOnlyLessonContent {
  if (!seedOnlyLessonContent) {
    // Copy before freezing: imported source records are also used by other paths.
    const database = normalizeDatabase({ users: [], student_profiles: [], user_settings: [] });
    const content = JSON.parse(JSON.stringify({ topics: database.topics, questions: database.questions,
      lessons: database.lessons, lesson_blocks: database.lesson_blocks })) as SeedOnlyLessonContent;
    Object.defineProperty(content, seedOnlyLessonContentBrand, { value: true });
    seedOnlyLessonContent = freezeLessonContextValue(content);
  }
  return seedOnlyLessonContent;
}

function compactSeedOnlyLessonDatabase(database: Database, content: SeedOnlyLessonContent): Database {
  if (content !== seedOnlyLessonContent || content[seedOnlyLessonContentBrand] !== true
    || database.topics !== content.topics || database.questions !== content.questions
    || database.lessons !== content.lessons || database.lesson_blocks !== content.lesson_blocks) {
    throw new Error("Invalid seed-only lesson context.");
  }
  return { ...database, lesson_progress: storedLessonProgressRecords(database),
    topics: [], questions: [], lessons: [], lesson_blocks: [] };
}

function normalizeDatabase(database: Partial<Database>, lessonContent?: SeedOnlyLessonContent) {
  if (lessonContent && (lessonContent !== seedOnlyLessonContent
    || lessonContent[seedOnlyLessonContentBrand] !== true || !storedLessonContentIsEmpty(database))) {
    throw new Error("Invalid seed-only lesson context.");
  }
  const now = new Date().toISOString();
  const allowDemoSeedBackfill = shouldBackfillDemoSeed();
  const persistedShouldSeedDemoUser = () => allowDemoSeedBackfill && shouldSeedDemoUser();
  const canonicalTopics = lessonContent?.topics ?? seedTopicRecords();
  const canonicalTopicById = new Map(canonicalTopics.map((topic) => [topic.id, topic]));
  const canonicalLessons = lessonContent?.lessons ?? seedLessonRecords();
  const canonicalLessonBlocks = lessonContent?.lesson_blocks ?? seedLessonBlockRecords();
  const canonicalLessonBlockIds = new Set(canonicalLessonBlocks.map((block) => block.id));
  const bnuJuniorLessonSlugs = new Set(
    canonicalLessons
      .filter((lesson) => lesson.textbook_publisher === "MAINLAND_BNU" && ["S1", "S2", "S3"].includes(lesson.grade))
      .map((lesson) => lesson.slug)
  );
  // Topics whose lesson core switched to ported CCSS interactive lessons: drop
  // any persisted block the seed no longer produces (the retired generated
  // concept/worked-example rows), or they would survive the merge as extras
  // and render alongside the interactive lessons. Same pattern as the BNU
  // junior filter above.
  const ccssAssignedLessonSlugs = new Set(
    canonicalLessons
      .filter((lesson) => hasCcssLessonAssignment(lesson.topic_id))
      .map((lesson) => lesson.slug)
  );
  const existingLessonBlocks = (database.lesson_blocks ?? []).filter((block) =>
    (!bnuJuniorLessonSlugs.has(block.lesson_slug) && !ccssAssignedLessonSlugs.has(block.lesson_slug)) ||
    canonicalLessonBlockIds.has(block.id)
  );
  const users: UserRecord[] = (database.users ?? []).map((user) => normalizeUserRecordFromAuthSessionPersistence(user));
  const authIdentities = (database.auth_identities ?? [])
    .filter((identity): identity is AuthIdentityRecord =>
      identity?.provider === "google" &&
      typeof identity.provider_subject === "string" &&
      Boolean(identity.provider_subject.trim()) &&
      typeof identity.user_id === "string" &&
      Boolean(identity.user_id.trim())
    )
    .map((identity): AuthIdentityRecord => ({
      provider: "google",
      provider_subject: identity.provider_subject.trim(),
      user_id: identity.user_id,
      email_at_link: typeof identity.email_at_link === "string" ? identity.email_at_link.trim().toLowerCase() : "",
      created_at: identity.created_at ?? now,
      last_login_at: identity.last_login_at ?? identity.created_at ?? now
    }));
  const studentProfiles = (database.student_profiles ?? []).map((profile): StudentProfileRecord =>
    normalizeStudentProfileRecordFromAuthSessionPersistence(profile)
  );
  const userSettings = normalizeUserSettingsRecordsFromAuthSessionPersistence(database.user_settings);
  const learnerProfiles = (database.learner_profiles ?? [])
    .map((record) => normalizeLearnerProfileRecordFromLearnerProfilePersistence(record, now))
    .filter((record): record is LearnerProfileRecord => Boolean(record));
  const deletedAssignmentIds = deletedAssignmentIdSetFromTeacherOpsAssignment(database.deleted_assignment_ids);
  const deletedAssignmentSubmissionIds = deletedAssignmentSubmissionIdSetFromTeacherOpsAssignment(
    database.submissions ?? [],
    deletedAssignmentIds
  );
  const normalizedForumCollections = normalizeForumCollectionsFromTeacherOpsForum({
    forum_threads: database.forum_threads,
    forum_reports: database.forum_reports,
    forum_audit_events: database.forum_audit_events,
    forum_notifications: database.forum_notifications
  }, now, {
    shouldSeedDemoUser: persistedShouldSeedDemoUser,
    seedThreads: forumSeedThreads
  });
  const normalizedTeacherClassCollections = normalizeTeacherClassCollectionsFromTeacherOpsClass({
    teacher_classes: database.teacher_classes,
    class_enrollments: database.class_enrollments
  }, now, {
    demoTeacherId,
    demoUserId,
    gradeIds,
    internalCaliforniaSuperTeacherId,
    mainlandDemoTeacherId,
    mainlandDemoUserId,
    normalizeClassCode: normalizeClassCodeFromAuthProvisioning,
    shouldSeedDemoUser: persistedShouldSeedDemoUser,
    unitedStatesDemoTeacherId,
    unitedStatesDemoUserId
  });
  const normalizedAssignmentCollections = normalizeAssignmentCollectionsFromTeacherOpsAssignment({
    assignments: database.assignments,
    submissions: database.submissions
  }, now, {
    deletedAssignmentIds,
    demoTeacherId,
    demoUserId,
    shouldSeedDemoUser: persistedShouldSeedDemoUser
  });
  const normalizedTeacherInboxCollections = normalizeTeacherInboxCollectionsFromTeacherOpsInbox({
    teacher_message_entries: database.teacher_message_entries,
    teacher_messages: database.teacher_messages
  }, now, {
    deletedAssignmentIds,
    demoTeacherId,
    demoUserId,
    isValidParentMessageCategory: isValidParentMessageCategoryFromParentMessage,
    shouldSeedDemoUser: persistedShouldSeedDemoUser
  });
  const normalizedTeachingResourceCollections = normalizeTeachingResourceCollectionsFromTeacherOpsResource({
    teaching_resources: database.teaching_resources
  }, now, {
    demoTeacherId
  });
  const normalizedAssessmentCollections = normalizeAssessmentCollectionsFromTeacherOpsAssessment({
    assessment_submissions: database.assessment_submissions,
    assessments: database.assessments
  }, now, {
    demoTeacherId,
    demoUserId,
    questionExists: (questionId) => seedQuestions.some((question) => question.id === questionId),
    shouldSeedDemoUser: persistedShouldSeedDemoUser
  });
  const normalizedTeacherReportCollections = normalizeTeacherReportCollectionsFromTeacherOpsReport({
    teacher_reports: database.teacher_reports
  }, now, {
    demoTeacherId,
    demoUserId,
    shouldSeedDemoUser: persistedShouldSeedDemoUser
  });
  const normalizedTeacherLiveSessionCollections = normalizeTeacherLiveSessionCollectionsFromTeacherOpsLiveSession({
    teacher_live_prompts: database.teacher_live_prompts,
    teacher_live_responses: database.teacher_live_responses,
    teacher_live_sessions: database.teacher_live_sessions
  }, now, {
    demoTeacherId,
    demoUserId,
    shouldSeedDemoUser: persistedShouldSeedDemoUser
  });

  if (allowDemoSeedBackfill) {
    syncDemoAccountsFromAuthSessionPersistence(users, studentProfiles, userSettings, now, {
      demoAccountSeeds: storageSeedExampleAccountSeeds(),
      demoPassword: getDemoPassword(),
      fixedExampleScopeForUserId: fixedExampleAccountScopeForUserId,
      hashPassword: hashPasswordFromAuthSessionPersistence,
      internalExampleAccountSeedForUserId
    });
  }
  syncBootstrapAdminFromAuthSessionPersistence(
    users,
    studentProfiles,
    userSettings,
    now,
    bootstrapAdminInputFromAuthSessionPersistence(),
    {
      defaultCurriculumTrack,
      hashPassword: hashPasswordFromAuthSessionPersistence
    }
  );

  const topics = lessonContent?.topics ?? mergeSeedRecordsPreservingExisting(database.topics, canonicalTopics, (topic) => topic.id)
    .map((topic, index) => {
      const canonical = canonicalTopicById.get(topic.id);
      const topicWithoutOldCourse = { ...topic };
      if (canonical) {
        delete topicWithoutOldCourse.course_id;
        delete topicWithoutOldCourse.course_label_en;
        delete topicWithoutOldCourse.course_label_zh;
        delete topicWithoutOldCourse.course_label_zh_hans;
      }
      const approvedCourse = canonical?.course_id && canonical.course_label_en && canonical.course_label_zh
        ? {
            course_id: canonical.course_id,
            course_label_en: canonical.course_label_en,
            course_label_zh: canonical.course_label_zh,
            course_label_zh_hans: canonical.course_label_zh_hans
          }
        : {};
      return {
        ...topicWithoutOldCourse,
        ...approvedCourse,
        curriculum_track: validCurriculumTracks.has(topic.curriculum_track) ? topic.curriculum_track : defaultCurriculumTrack,
        curriculum_region: profileForRecord(topic).region,
        textbook_publisher: topic.curriculum_track === "MAINLAND_PEP_HIGH"
          ? profileForRecord(topic).publisher
          : topic.textbook_publisher,
        canonical_topic_id: topic.canonical_topic_id ?? topic.id,
        sort_order: typeof topic.sort_order === "number" ? topic.sort_order : index
      };
    });

  const normalizedDatabase = {
    users,
    auth_identities: authIdentities,
    student_profiles: studentProfiles,
    user_settings: userSettings,
    learner_profiles: learnerProfiles,
    schools: (database.schools ?? []).map((school): SchoolRecord => normalizeSchoolRecordFromAuthProvisioning(school, now)),
    school_memberships: (database.school_memberships ?? []).map((membership): SchoolMembershipRecord =>
      normalizeSchoolMembershipRecordFromAuthProvisioning(membership, now)
    ),
    provisioning_batches: (database.provisioning_batches ?? []).map((batch): ProvisioningBatchRecord =>
      normalizeProvisioningBatchRecordFromAuthProvisioning(batch, now)
    ),
    provisioning_row_results: (database.provisioning_row_results ?? []).map((row): ProvisioningRowResultRecord =>
      normalizeProvisioningRowResultRecordFromAuthProvisioning(row)
    ),
    guardian_invitations: normalizeGuardianInvitationRecordsFromParentAccess(database.guardian_invitations, now),
    guardian_links: normalizeGuardianLinkRecordsFromParentAccess(database.guardian_links, now, {
      shouldSeedDemoUser: persistedShouldSeedDemoUser,
      demoParentId,
      demoUserId,
      demoTeacherId
    }),
    password_reset_tokens: normalizePasswordResetTokenRecordsFromAuthSessionPersistence(database.password_reset_tokens),
    topics,
    lessons: lessonContent?.lessons ?? mergeSeedRecords(database.lessons, canonicalLessons, (lesson) => lesson.slug).map((lesson) => {
      const topic = topics.find((candidate) => candidate.id === lesson.topic_id);
      return {
        ...lesson,
        canonical_topic_id: lesson.canonical_topic_id ?? topic?.canonical_topic_id ?? lesson.topic_id,
        curriculum_region: lesson.curriculum_region ?? topic?.curriculum_region ?? profileForRecord(topic ?? { curriculum_track: defaultCurriculumTrack }).region,
        textbook_publisher: lesson.textbook_publisher ?? topic?.textbook_publisher
      };
    }),
    lesson_blocks: lessonContent?.lesson_blocks ?? mergeSeedRecords(existingLessonBlocks, canonicalLessonBlocks, (block) => block.id),
    questions: lessonContent?.questions ?? mergeSeedRecords(
      (database.questions ?? []).filter((question) => !isGeneratedCoverageQuestionRecord(question)),
      seedQuestionRecords(),
      (question) => question.id
    ).map((question) => ({
      ...question,
      curriculum_track: validCurriculumTracks.has(question.curriculum_track) ? question.curriculum_track : defaultCurriculumTrack,
      curriculum_region: profileForRecord(question).region,
      textbook_publisher: question.curriculum_track === "MAINLAND_PEP_HIGH"
        ? profileForRecord(question).publisher
        : question.textbook_publisher,
      canonical_topic_id: question.canonical_topic_id ?? question.topic_id
    })),
    attempts: normalizeAttemptRecordsFromStudentActivityPersistence(database.attempts),
    mistakes: normalizeMistakeRecordsFromStudentActivityPersistence(database.mistakes),
    lesson_progress: normalizeLessonProgressRecordsFromStudentActivityPersistence(
      database.lesson_progress?.length
        ? database.lesson_progress
        : allowDemoSeedBackfill && shouldSeedDemoUser()
          ? seedLessonProgressRecords(demoUserId, now)
          : [],
      studentProfiles,
      now,
      {
        accountCreatedAt: studentActivityAccountCreatedAt(users),
        demoUserId,
        lessonSlugForTopic,
        seedTopics
      }
    ),
    teacher_mastery_targets: normalizeTeacherMasteryTargetRecordsFromTeacherOpsMasteryTarget(database.teacher_mastery_targets ?? [], now),
    student_accommodations: normalizeStudentAccommodationsRecords(database.student_accommodations ?? [], now),
    teacher_student_groups: normalizeTeacherStudentGroupRecordsFromTeacherOpsStudentGroup(database.teacher_student_groups ?? [], now),
    teacher_learning_paths: normalizeTeacherLearningPathRecordsFromTeacherOpsLearningPath(database.teacher_learning_paths ?? [], now),
    learning_path_step_progress: normalizeLearningPathProgressRecordsFromTeacherOpsLearningPath(database.learning_path_step_progress ?? [], now),
    adaptive_skill_state: normalizeAdaptiveSkillStateRecordsFromStudentActivityPersistence(database.adaptive_skill_state ?? [], now),
    adaptive_recommendation_cache: normalizeAdaptiveRecommendationCacheRecordsFromAiGovernancePersistence(database.adaptive_recommendation_cache ?? [], now),
    visualization_events: database.visualization_events ?? [],
    learning_events: database.learning_events ?? [],
    learning_event_clears: database.learning_event_clears ?? [],
    visualization_sessions: database.visualization_sessions ?? [],
    ai_tutor_messages: normalizeTutorMessageRecordsFromAiGovernancePersistence(database.ai_tutor_messages),
    ai_tutor_usage: normalizeTutorUsageRecordsFromAiGovernancePersistence(database.ai_tutor_usage),
    ai_governance_events: normalizeAiGovernanceEventRecordsFromPersistence(database.ai_governance_events, now),
    content_safety_flags: normalizeContentSafetyFlagRecordsFromPersistence(database.content_safety_flags, now),
    class_ai_tutor_policies: normalizeClassAiTutorPolicyRecordsFromAiGovernancePersistence(database.class_ai_tutor_policies, now),
    nova_lens_runs: (database.nova_lens_runs ?? []).map((record) => normalizeNovaLensRunRecordFromNovaLensPersistence(record as NovaLensRunRecord)),
    nova_lens_policy: normalizeNovaLensPolicyRecordFromNovaLensPersistence(database.nova_lens_policy, now),
    nova_lens_policy_events: normalizeNovaLensPolicyEventRecordsFromNovaLensPersistence(database.nova_lens_policy_events, now),
    ai_tutor_transcript_access_events: normalizeAiTutorTranscriptAccessRecordsFromPersistence(database.ai_tutor_transcript_access_events, now),
    teacher_classes: normalizedTeacherClassCollections.teacher_classes,
    class_enrollments: normalizedTeacherClassCollections.class_enrollments,
    class_roster_profiles: database.class_roster_profiles ?? [],
    assignments: normalizedAssignmentCollections.assignments,
    deleted_assignment_ids: Array.from(deletedAssignmentIds),
    submissions: normalizedAssignmentCollections.submissions,
    assignment_submission_attempts: (database.assignment_submission_attempts ?? [])
      .filter((attempt) => !deletedAssignmentSubmissionIds.has(attempt.submission_id))
      .map((attempt): AssignmentSubmissionAttemptRecord =>
        normalizeAssignmentSubmissionAttemptRecordFromTeacherOpsAssignment(attempt, {
          now,
          normalizeStoredMediaObjectKey,
          normalizeAssignmentOcrResult: normalizeAssignmentOcrResultFromTeacherOpsSubmission
        })
      ),
    assignment_grading_runs: (database.assignment_grading_runs ?? [])
      .filter((run) => !deletedAssignmentSubmissionIds.has(run.submission_id))
      .map((run): AssignmentGradingRunRecord => normalizeAssignmentGradingRunRecordFromTeacherOpsAssignment(run, now)),
    assignment_teacher_reviews: (database.assignment_teacher_reviews ?? [])
      .filter((review) => !deletedAssignmentSubmissionIds.has(review.submission_id))
      .map((review): AssignmentTeacherReviewRecord => normalizeAssignmentTeacherReviewRecordFromTeacherOpsAssignment(review, now)),
    teacher_messages: normalizedTeacherInboxCollections.teacher_messages,
    teacher_message_entries: normalizedTeacherInboxCollections.teacher_message_entries,
    teacher_notices: (database.teacher_notices ?? []).map((notice): TeacherNoticeRecord =>
      normalizeTeacherNoticeRecordFromTeacherOpsNotice(notice, { deletedAssignmentIds })
    ),
    teacher_notice_recipients: database.teacher_notice_recipients ?? [],
    teacher_notice_delivery_attempts: database.teacher_notice_delivery_attempts ?? [],
    teacher_reminder_runs: (database.teacher_reminder_runs ?? []).filter((run) => !deletedAssignmentIds.has(run.assignment_id)),
    teaching_resources: normalizedTeachingResourceCollections.teaching_resources,
    teacher_lesson_kits: (database.teacher_lesson_kits ?? []).map((kit) => normalizeTeacherLessonKitRecordFromTeacherOpsLessonKit(kit, now)),
    teacher_review_lessons: (database.teacher_review_lessons ?? []).map((reviewLesson) => normalizeTeacherReviewLessonRecordFromTeacherOpsAssessment(reviewLesson, now)),
    teacher_class_collaborators: database.teacher_class_collaborators ?? [],
    prep_teams: database.prep_teams ?? [],
    prep_team_shares: database.prep_team_shares ?? [],
    assessments: normalizedAssessmentCollections.assessments,
    assessment_submissions: normalizedAssessmentCollections.assessment_submissions,
    teacher_reports: normalizedTeacherReportCollections.teacher_reports,
    term_archives: database.term_archives ?? [],
    teacher_live_sessions: normalizedTeacherLiveSessionCollections.teacher_live_sessions,
    teacher_live_prompts: normalizedTeacherLiveSessionCollections.teacher_live_prompts,
    teacher_live_responses: normalizedTeacherLiveSessionCollections.teacher_live_responses,
    classroom_work_samples: (database.classroom_work_samples ?? []).map((sample) =>
      normalizeClassroomWorkSampleRecordFromTeacherOpsClassroomWorkSample(sample, now, normalizeStoredMediaObjectKey)
    ),
    teacher_live_tool_states: (database.teacher_live_tool_states ?? [])
      .map((record) => normalizeTeacherLiveToolStateRecordFromTeacherOpsLiveSession(record, now))
      .filter((record): record is TeacherLiveToolStateRecord => Boolean(record)),
    reward_catalog: normalizeRewardCatalogRecordsFromGamificationSeedRecords(database.reward_catalog),
    reward_point_ledger: normalizeRewardPointLedgerRecordsFromGamificationSeedRecords(
      database.reward_point_ledger,
      now,
      { shouldSeedDemoUser: persistedShouldSeedDemoUser, demoUserId, demoTeacherId }
    ),
    reward_redemptions: normalizeRewardRedemptionRecordsFromGamificationSeedRecords(
      database.reward_redemptions,
      now,
      { shouldSeedDemoUser: persistedShouldSeedDemoUser, demoUserId, demoTeacherId }
    ),
    gamification_events: normalizeGamificationEventRecordsFromGamificationSeedRecords(
      database.gamification_events,
      database.reward_point_ledger,
      now,
      { shouldSeedDemoUser: persistedShouldSeedDemoUser, demoUserId, demoTeacherId }
    ),
    practice_island_stars: normalizePracticeIslandStarRecords(database.practice_island_stars, now),
    fishing_dex: normalizeFishingDexRecords(database.fishing_dex, now),
    adventure_relics: normalizeAdventureRelicRecords(database.adventure_relics, now),
    dolphin_leap_progress: normalizeDolphinLeapRecords(database.dolphin_leap_progress, now),
    reward_campaigns: normalizeRewardCampaignRecordsFromGamificationSeedRecords(
      database.reward_campaigns,
      now,
      { shouldSeedDemoUser: persistedShouldSeedDemoUser, demoUserId, demoTeacherId }
    ),
    forum_threads: normalizedForumCollections.forum_threads,
    forum_reports: normalizedForumCollections.forum_reports,
    forum_audit_events: normalizedForumCollections.forum_audit_events,
    forum_notifications: normalizedForumCollections.forum_notifications
  } satisfies Database;
  return allowDemoSeedBackfill
    ? normalizedDatabase
    : omitUnstoredDemoSeedRecords(database, normalizedDatabase);
}

async function readLegacyDatabase() {
  try {
    const raw = await readFile(legacyJsonDbPath, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    return hasCoreTables(parsed) ? normalizeDatabase(parsed) : null;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      console.warn("Could not read legacy JSON database.", error);
    }
    return null;
  }
}

export const postgresStorageCriticalReadinessCollections = [
  "guardian_links",
  "teacher_classes",
  "teacher_messages",
  "teacher_message_entries",
  "teacher_notices",
  "teacher_notice_recipients"
] as const satisfies readonly (keyof Database)[];

function databaseNeedsPersistenceSync(
  parsed: Partial<Database>,
  database: Database,
  { allowGuardianInvitationSanitization = false, includeSeedCourseDrift = false }: {
    allowGuardianInvitationSanitization?: boolean;
    includeSeedCourseDrift?: boolean;
  } = {}
) {
  return (
    (includeSeedCourseDrift && seedTopicCourseMetadataDiffers(parsed, database)) ||
    !Array.isArray(parsed.questions) ||
    !Array.isArray(parsed.auth_identities) ||
    !Array.isArray(parsed.learner_profiles) ||
    !Array.isArray(parsed.schools) ||
    !Array.isArray(parsed.school_memberships) ||
    !Array.isArray(parsed.provisioning_batches) ||
    !Array.isArray(parsed.provisioning_row_results) ||
    guardianInvitationRecordsNeedPersistenceSyncFromParentAccess(
      parsed.guardian_invitations,
      database.guardian_invitations,
      { allowSafeSanitization: allowGuardianInvitationSanitization }
    ) ||
    !Array.isArray(parsed.guardian_links) ||
    !Array.isArray(parsed.password_reset_tokens) ||
    !Array.isArray(parsed.topics) ||
    !Array.isArray(parsed.lessons) ||
    !Array.isArray(parsed.lesson_blocks) ||
    !Array.isArray(parsed.attempts) ||
    !Array.isArray(parsed.mistakes) ||
    !Array.isArray(parsed.lesson_progress) ||
    !Array.isArray(parsed.teacher_mastery_targets) ||
    (parsed.teacher_student_groups !== undefined && !Array.isArray(parsed.teacher_student_groups)) ||
    (parsed.teacher_learning_paths !== undefined && !Array.isArray(parsed.teacher_learning_paths)) ||
    (parsed.learning_path_step_progress !== undefined && !Array.isArray(parsed.learning_path_step_progress)) ||
    !Array.isArray(parsed.adaptive_skill_state) ||
    !Array.isArray(parsed.adaptive_recommendation_cache) ||
    !Array.isArray(parsed.visualization_events) ||
    !Array.isArray(parsed.learning_events) ||
    !Array.isArray(parsed.learning_event_clears) ||
    !Array.isArray(parsed.visualization_sessions) ||
    !Array.isArray(parsed.ai_tutor_messages) ||
    !Array.isArray(parsed.ai_tutor_usage) ||
    !Array.isArray(parsed.ai_governance_events) ||
    (parsed.content_safety_flags !== undefined && !Array.isArray(parsed.content_safety_flags)) ||
    (parsed.class_ai_tutor_policies !== undefined && !Array.isArray(parsed.class_ai_tutor_policies)) ||
    (parsed.student_accommodations !== undefined && !Array.isArray(parsed.student_accommodations)) ||
    !Array.isArray(parsed.nova_lens_runs) ||
    typeof parsed.nova_lens_policy !== "object" ||
    parsed.nova_lens_policy === null ||
    !Array.isArray(parsed.nova_lens_policy_events) ||
    (parsed.ai_tutor_transcript_access_events !== undefined && !Array.isArray(parsed.ai_tutor_transcript_access_events)) ||
    !Array.isArray(parsed.teacher_classes) ||
    !Array.isArray(parsed.class_enrollments) ||
    !Array.isArray(parsed.class_roster_profiles) ||
    !Array.isArray(parsed.assignments) ||
    !Array.isArray(parsed.submissions) ||
    !Array.isArray(parsed.assignment_submission_attempts) ||
    !Array.isArray(parsed.assignment_grading_runs) ||
    !Array.isArray(parsed.assignment_teacher_reviews) ||
    !Array.isArray(parsed.teacher_messages) ||
    !Array.isArray(parsed.teacher_message_entries) ||
    !Array.isArray(parsed.teacher_notices) ||
    !Array.isArray(parsed.teacher_notice_recipients) ||
    !Array.isArray(parsed.teacher_notice_delivery_attempts) ||
    !Array.isArray(parsed.teacher_reminder_runs) ||
    !Array.isArray(parsed.teaching_resources) ||
    !Array.isArray(parsed.teacher_lesson_kits) ||
    !Array.isArray(parsed.teacher_review_lessons) ||
    !Array.isArray(parsed.teacher_class_collaborators) ||
    !Array.isArray(parsed.prep_teams) ||
    !Array.isArray(parsed.prep_team_shares) ||
    !Array.isArray(parsed.assessments) ||
    !Array.isArray(parsed.assessment_submissions) ||
    !Array.isArray(parsed.teacher_reports) ||
    !Array.isArray(parsed.term_archives) ||
    !Array.isArray(parsed.teacher_live_sessions) ||
    !Array.isArray(parsed.teacher_live_prompts) ||
    !Array.isArray(parsed.teacher_live_responses) ||
    !Array.isArray(parsed.classroom_work_samples) ||
    !Array.isArray(parsed.teacher_live_tool_states) ||
    !Array.isArray(parsed.reward_catalog) ||
    !Array.isArray(parsed.reward_point_ledger) ||
    !Array.isArray(parsed.reward_redemptions) ||
    !Array.isArray(parsed.gamification_events) ||
    !Array.isArray(parsed.reward_campaigns) ||
    !Array.isArray(parsed.forum_threads) ||
    !Array.isArray(parsed.forum_reports) ||
    !Array.isArray(parsed.forum_audit_events) ||
    !Array.isArray(parsed.forum_notifications) ||
    (parsed.users ?? []).some((user) => (
      !Object.prototype.hasOwnProperty.call(user, "session_revision")
      || !Object.prototype.hasOwnProperty.call(user, "disabled_at")
    )) ||
    database.users.some((user) => user.email && !user.normalized_email) ||
    database.users.some((user) => typeof user.password_must_change !== "boolean") ||
    database.student_profiles.some((profile) => !isValidStudentAvatarIdFromAuthSessionPersistence(profile.avatar_id)) ||
    database.teacher_classes.some((teacherClass) => !teacherClass.invite_code) ||
    database.assignments.some((assignment) => typeof assignment.count_towards_grade !== "boolean") ||
    database.teacher_messages.some((message) => typeof message.starred !== "boolean") ||
    (Array.isArray(parsed.teacher_notices) && parsed.teacher_notices.some((notice) => notice.source_kind && !isValidTeacherNoticeSourceKindFromTeacherOpsNotice(notice.source_kind))) ||
    database.guardian_links.some((link) => !isValidGuardianLinkStatusFromParentAccess(link.status)) ||
    (parsed.student_profiles ?? []).some((profile) => Boolean(profile.parent_invite_code)) ||
    (parsed.guardian_links ?? []).some((link) => Boolean(link.invite_code)) ||
	    database.teaching_resources.some((resource) => typeof resource.file_size_bytes !== "number") ||
	    database.teacher_lesson_kits.some((kit) => !isValidTeacherLessonKitStatusFromTeacherOpsLessonKit(kit.status) || !Array.isArray(kit.sections)) ||
	    database.teacher_review_lessons.some((reviewLesson) => !isValidTeacherReviewLessonStatusFromTeacherOpsAssessment(reviewLesson.status) || !Array.isArray(reviewLesson.items)) ||
	    database.assessments.some((assessment) => !assessment.source_type || !Array.isArray(assessment.question_ids)) ||
    database.reward_catalog.some((item) => !isValidRewardCatalogCategory(item.category) || typeof item.available !== "boolean") ||
    rewardCatalogPointCostsNeedSync(parsed.reward_catalog) ||
    database.reward_point_ledger.some((entry) => !isValidRewardPointReason(entry.reason) || typeof entry.amount !== "number") ||
    database.reward_redemptions.some((redemption) => !isValidRewardRedemptionStatusFromGamificationSeedRecords(redemption.status)) ||
    database.gamification_events.some((event) => !isValidGamificationEventSource(event.source) || !isValidGamificationEventStatus(event.status)) ||
    database.reward_campaigns.some((campaign) => !isValidRewardCampaignStatus(campaign.status)) ||
    database.nova_lens_runs.some((run) => novaLensRunNeedsPersistenceSyncFromNovaLensPersistence(run)) ||
    (shouldBackfillDemoSeed() && demoRecordsNeedSyncFromAuthSessionPersistence(parsed, {
      demoAccountSeeds: storageSeedExampleAccountSeeds(),
      demoPassword: getDemoPassword(),
      fixedExampleScopeForUserId: fixedExampleAccountScopeForUserId,
      internalExampleAccountSeedForUserId
    })) ||
    bootstrapAdminNeedsSyncFromAuthSessionPersistence(
      parsed,
      bootstrapAdminInputFromAuthSessionPersistence()
    )
  );
}

function seedTopicCourseMetadataDiffers(parsed: Partial<Database>, database: Database) {
  const canonicalIds = new Set(seedTopics.map((topic) => topic.id));
  const storedTopicsById = new Map((parsed.topics ?? []).map((topic) => [topic.id, topic]));
  const courseFields = ["course_id", "course_label_en", "course_label_zh", "course_label_zh_hans"] as const;
  return database.topics.some((topic) => {
    if (!canonicalIds.has(topic.id)) return false;
    const stored = storedTopicsById.get(topic.id);
    return courseFields.some((field) => (stored?.[field] ?? null) !== (topic[field] ?? null));
  });
}

export function postgresStorageSnapshotContractIsComplete(value: unknown) {
  return postgresStorageSnapshotContractIsCompleteWithContent(value);
}

function postgresStorageSnapshotContractIsCompleteWithContent(value: unknown, lessonContent?: SeedOnlyLessonContent) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const parsed = value;
  if (!hasCoreTables(parsed)) return false;
  if (postgresStorageCriticalReadinessCollections.some((collection) => !Array.isArray(parsed[collection]))) {
    return false;
  }
  try {
    const database = normalizeDatabase(parsed, lessonContent);
    return !databaseNeedsPersistenceSync(parsed, database, { allowGuardianInvitationSanitization: true });
  } catch {
    return false;
  }
}

const validatedPostgresStorageSnapshotBrand = Symbol("validated-postgres-storage-snapshot");
const postgresStorageMutationCapabilityBrand = Symbol("postgres-storage-mutation-capability");

type ValidatedPostgresStorageSnapshot = Readonly<{
  [validatedPostgresStorageSnapshotBrand]: true;
}>;

export type PostgresStorageMutationCapability = Readonly<{
  [postgresStorageMutationCapabilityBrand]: true;
  previousRevision: number;
  state: PostgresStorageReadinessState;
}>;

function validateCompletePostgresStorageSnapshot(
  snapshot: unknown,
  lessonContent?: SeedOnlyLessonContent
): ValidatedPostgresStorageSnapshot {
  if (!(lessonContent ? postgresStorageSnapshotContractIsCompleteWithContent(snapshot, lessonContent)
    : postgresStorageSnapshotContractIsComplete(snapshot))) {
    throw new Error("Postgres storage snapshot is incomplete.");
  }
  return Object.freeze({
    [validatedPostgresStorageSnapshotBrand]: true as const
  });
}

function safePostgresRevision(value: unknown) {
  const revision = Number(value);
  return Number.isSafeInteger(revision) && revision >= 1 ? revision : null;
}

async function restorePostgresStorageReadinessMarkerAtRevision(
  sql: PostgresReadinessTransaction,
  state: PostgresStorageReadinessState,
  expectedRevision: number
) {
  await sql`
    DELETE FROM public.app_state_readiness_markers
    WHERE state_id = ${state.id}
  `;
  const rows = await sql`
    /* postgres_storage_readiness_marker_attestation */
    INSERT INTO public.app_state_readiness_markers (
      state_id,
      tenant_id,
      state_kind,
      schema_version,
      state_revision,
      contract_version,
      attested_at
    )
    SELECT
      current_state.id,
      current_state.tenant_id,
      current_state.state_kind,
      current_state.schema_version,
      current_state.revision,
      ${postgresStorageReadinessContractVersion},
      NOW()
    FROM public.app_state AS current_state
    WHERE current_state.id = ${state.id}
      AND current_state.tenant_id = ${state.tenantId}
      AND current_state.state_kind = ${state.stateKind}
      AND current_state.schema_version = ${state.schemaVersion}
      AND current_state.revision = ${expectedRevision}
    ON CONFLICT (state_id, tenant_id, state_kind, schema_version) DO UPDATE SET
      state_revision = excluded.state_revision,
      contract_version = excluded.contract_version,
      attested_at = excluded.attested_at
    RETURNING state_revision
  ` as Array<{ state_revision: unknown }>;
  if (safePostgresRevision(rows[0]?.state_revision) !== expectedRevision) {
    throw new Error("Postgres storage readiness is unavailable.");
  }
}

async function attestValidatedPostgresStorageSnapshot(
  sql: PostgresReadinessTransaction,
  validatedSnapshot: ValidatedPostgresStorageSnapshot,
  state: PostgresStorageReadinessState,
  revision: number
) {
  if (validatedSnapshot[validatedPostgresStorageSnapshotBrand] !== true) {
    throw new Error("Postgres storage readiness is unavailable.");
  }
  await restorePostgresStorageReadinessMarkerAtRevision(sql, state, revision);
}

export async function attestCompletePostgresStorageSnapshot(
  sql: PostgresReadinessTransaction,
  snapshot: unknown,
  state: PostgresStorageReadinessState
) {
  const validatedSnapshot = validateCompletePostgresStorageSnapshot(snapshot);
  const rows = await sql`
    /* postgres_storage_readiness_complete_snapshot_revision */
    SELECT current_state.revision
    FROM public.app_state AS current_state
    WHERE current_state.id = ${state.id}
      AND current_state.tenant_id = ${state.tenantId}
      AND current_state.state_kind = ${state.stateKind}
      AND current_state.schema_version = ${state.schemaVersion}
    FOR UPDATE OF current_state
  ` as Array<{ revision: unknown }>;
  const revision = safePostgresRevision(rows[0]?.revision);
  if (rows.length !== 1 || revision === null) {
    throw new Error("Postgres storage readiness is unavailable.");
  }
  await attestValidatedPostgresStorageSnapshot(sql, validatedSnapshot, state, revision);
}

async function lockPostgresStorageMutationRelations(
  sql: PostgresReadinessTransaction
) {
  await sql`
    /* postgres_storage_readiness_relation_lock */
    LOCK TABLE
      public.app_state,
      public.app_state_readiness_markers,
      public.auth_schema_migrations,
      public.ai_tutor_message_journal,
      public.ai_tutor_usage_journal,
      public.auth_users,
      public.auth_student_profiles,
      public.auth_user_settings,
      public.auth_password_reset_tokens
    IN SHARE ROW EXCLUSIVE MODE
  `;
}

async function acquirePostgresStorageMutationCapabilityAfterLocks(
  sql: PostgresReadinessTransaction,
  state: PostgresStorageReadinessState
) : Promise<PostgresStorageMutationCapability> {
  const lockedRows = await sql`
    /* postgres_storage_readiness_state_lock */
    SELECT current_state.revision
    FROM public.app_state AS current_state
    WHERE current_state.id = ${state.id}
      AND current_state.tenant_id = ${state.tenantId}
      AND current_state.state_kind = ${state.stateKind}
      AND current_state.schema_version = ${state.schemaVersion}
    FOR UPDATE OF current_state
  ` as Array<{ revision: unknown }>;
  const previousRevision = safePostgresRevision(lockedRows[0]?.revision);
  if (lockedRows.length !== 1 || previousRevision === null) {
    throw new Error("Postgres storage readiness is unavailable.");
  }
  const testStateLockHoldMs = process.env.NODE_ENV === "test"
    ? Number.parseInt(process.env.MAIS_TEST_POSTGRES_CAPABILITY_STATE_LOCK_HOLD_MS ?? "0", 10)
    : 0;
  if (
    Number.isInteger(testStateLockHoldMs)
    && testStateLockHoldMs >= 1_000
    && testStateLockHoldMs <= 2_000
  ) {
    await sql`SELECT pg_catalog.pg_sleep(${testStateLockHoldMs / 1_000})`;
  }
  if (
    process.env.NODE_ENV === "test"
    && process.env.MAIS_TEST_POSTGRES_CAPABILITY_BARRIER === "true"
  ) {
    await sql`
      /* postgres_storage_capability_integration_barrier */
      SELECT pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(${postgresCapabilityIntegrationBarrierKey}, 0)
      )
    `;
  }
  if (!await postgresStorageReadinessCatalogIsComplete(sql)) {
    throw new Error("Postgres storage readiness is unavailable.");
  }
  if (!await postgresStorageReadinessInvalidationIsComplete(sql)) {
    throw new Error("Postgres storage readiness is unavailable.");
  }
  if (!await postgresHotAuthReadinessCatalogIsComplete(sql)) {
    throw new Error("Postgres storage readiness is unavailable.");
  }
  const rows = await sql`
    /* postgres_storage_readiness_mutation_capability */
    SELECT marker.state_revision AS revision
    FROM public.app_state_readiness_markers AS marker
    INNER JOIN public.auth_schema_migrations AS migration
      ON migration.version = ${hotAuthSchemaVersion}
    WHERE marker.state_id = ${state.id}
      AND marker.tenant_id = ${state.tenantId}
      AND marker.state_kind = ${state.stateKind}
      AND marker.schema_version = ${state.schemaVersion}
      AND marker.state_revision = ${previousRevision}
      AND marker.contract_version = ${postgresStorageReadinessContractVersion}
    FOR KEY SHARE OF marker, migration
  ` as Array<{ revision: unknown }>;
  if (rows.length !== 1 || safePostgresRevision(rows[0]?.revision) !== previousRevision) {
    throw new Error("Postgres storage readiness is unavailable.");
  }
  return Object.freeze({
    [postgresStorageMutationCapabilityBrand]: true as const,
    previousRevision,
    state: Object.freeze({ ...state })
  });
}

export async function acquirePostgresStorageMutationCapability(
  sql: PostgresReadinessTransaction,
  state: PostgresStorageReadinessState,
  relationLockWaitMs?: number
) : Promise<PostgresStorageMutationCapability> {
  await sql`
    SELECT pg_catalog.set_config('search_path', 'pg_catalog, public', true)
  `;
  await acquirePostgresStorageContractSharedAdvisoryLock(sql);
  if (await lockLearnerAuthority(sql as unknown as postgres.TransactionSql, "exclusive")) {
    await assertLearnerAuthoritySchema(sql as unknown as postgres.TransactionSql);
  }
  if (relationLockWaitMs !== undefined) await sql`SELECT pg_catalog.set_config('lock_timeout', ${`${relationLockWaitMs}ms`}, true)`;
  await lockPostgresStorageMutationRelations(sql);
  if (relationLockWaitMs !== undefined) await sql`SELECT pg_catalog.set_config('lock_timeout', '1000ms', true)`;
  return acquirePostgresStorageMutationCapabilityAfterLocks(sql, state);
}

export async function advancePostgresStorageReadinessAfterMutation(
  sql: PostgresReadinessTransaction,
  capability: PostgresStorageMutationCapability,
  currentRevision: number,
  authorityDatabase?: Database,
  authorityBaseline?: LearnerAuthorityBaseline
) {
  if (
    !capability
    || capability[postgresStorageMutationCapabilityBrand] !== true
    || !Number.isSafeInteger(capability.previousRevision)
  ) {
    throw new Error("Postgres storage readiness is unavailable.");
  }
  if (currentRevision === capability.previousRevision) return;
  if (currentRevision !== capability.previousRevision + 1) {
    throw new Error("Postgres storage readiness is unavailable.");
  }
  const transaction = sql as unknown as postgres.TransactionSql;
  if (await hasAuthorityInstallation(transaction)) {
    const database = authorityDatabase ?? await readPostgresDatabaseFrom(transaction, true, true);
    if (!await postgresLessonContentProjectionsMatchByRecord(transaction, database)) throw new LearnerAuthorityError("authority-content-unavailable");
    const [reset] = await transaction<Array<{ user_id: string | null }>>`SELECT current_setting('mais.learner_authority_reset_user',true) AS user_id`;
    await refreshLearnerAuthority(transaction, cloneLessonValue(database) as unknown as Record<string, unknown>, currentLearnerAuthorityContent(), currentRevision,
      { activate: independentLearnerWritesEnabled(), resetSubjects: reset?.user_id ? [reset.user_id] : [], baseline: authorityBaseline });
  }
  await restorePostgresStorageReadinessMarkerAtRevision(
    sql,
    capability.state,
    currentRevision
  );
}

async function reattestCurrentPostgresStorageSnapshotForIntegrationTest() {
  if (process.env.NODE_ENV !== "test") {
    throw new Error("Postgres storage re-attestation is available only to integration tests.");
  }
  await getPostgresClient().begin(async (sql) => {
    await sql`
      SELECT
        pg_catalog.set_config('search_path', 'pg_catalog, public', true),
        pg_catalog.set_config('lock_timeout', '1000ms', true),
        pg_catalog.set_config('statement_timeout', '5000ms', true)
    `;
    const rows = await sql<Array<{ payload: unknown; revision: unknown }>>`
      SELECT payload, revision
      FROM public.app_state
      WHERE id = ${stateRecordId}
        AND tenant_id = ${stateTenantId}
        AND state_kind = ${stateKind}
        AND schema_version = ${schemaVersion}
      FOR UPDATE OF app_state
    `;
    const revision = safePostgresRevision(rows[0]?.revision);
    if (rows.length !== 1 || revision === null) {
      throw new Error("Postgres storage readiness is unavailable.");
    }
    const validatedSnapshot = validateCompletePostgresStorageSnapshot(rows[0]?.payload);
    await attestValidatedPostgresStorageSnapshot(
      sql as unknown as PostgresReadinessTransaction,
      validatedSnapshot,
      currentPostgresStorageReadinessState(),
      revision
    );
  });
}

export const __userStorePostgresStorageReadinessTestHooks = {
  attestHotAuthPrimaryKeyAllowlist: (
    sql: PostgresReadinessTransaction,
    primaryKeys: Array<{ table: string; columns: string[] }>
  ) => postgresHotAuthReadinessCatalogIsComplete(sql, primaryKeys),
  clearFullWriterFault: () => {
    postgresFullWriterFaultModeForIntegrationTest = null;
    postgresFullWriterStageObserverForIntegrationTest = null;
  },
  configureFullWriterFault: ({
    mode,
    observeStage
  }: {
    mode: PostgresFullWriterFaultMode;
    observeStage: (stage: PostgresFullWriterTestStage) => void;
  }) => {
    if (process.env.NODE_ENV !== "test") {
      throw new Error("Postgres full-writer fault injection is available only to integration tests.");
    }
    if (![
      "suppress-returning",
      "rewrite-returning",
      "post-returning-drift"
    ].includes(mode)) {
      throw new Error("Postgres full-writer fault mode is invalid.");
    }
    postgresFullWriterFaultModeForIntegrationTest = mode;
    postgresFullWriterStageObserverForIntegrationTest = observeStage;
  },
  completeLegacyReadinessMarker: async (client: postgres.Sql) => {
    if (process.env.NODE_ENV !== "test") {
      throw new Error("Postgres legacy readiness completion is available only to integration tests.");
    }
    await completePostgresStorageReadinessMarkerOnClient(
      client,
      "legacy-no-readiness-marker"
    );
  },
  upgradeLegacyV1CompatibilityAndReadiness: async (client: postgres.Sql) => {
    if (process.env.NODE_ENV !== "test") {
      throw new Error("Postgres legacy v1 compatibility upgrade is available only to integration tests.");
    }
    await completePostgresStorageReadinessMarkerOnClient(
      client,
      "legacy-v1-compatibility-no-readiness-marker"
    );
  },
  createDeadlineHarness: () => {
    const slot = createAbortableAuthAdmissionSlot();
    return {
      run: ({
        client,
        deadlineMs
      }: {
        client: {
          begin: () => Promise<never>;
          end: (options: { timeout: number }) => Promise<void>;
        };
        deadlineMs: number;
      }) => {
        const signal = AbortSignal.timeout(deadlineMs);
        return slot.run(signal, () => runAbortBoundedPostgresReadinessOperation({
          abortOperation: () => client.end({ timeout: 0 }),
          operation: () => client.begin(),
          signal
        }));
      }
    };
  },
  createCompleteSnapshot: () => postgresDatabasePayload(createInitialDatabase()),
  resolveMutationTransactionTimeouts: (
    environment: Record<string, string | undefined>
  ) => postgresMutationTransactionTimeouts(environment),
  failPasswordResetBeforeStateWrite: null as null | (() => void | Promise<void>),
  runDeadlineHarness: ({
    client,
    deadlineMs
  }: {
    client: {
      begin: () => Promise<never>;
      end: (options: { timeout: number }) => Promise<void>;
    };
    deadlineMs: number;
  }) => {
    const signal = AbortSignal.timeout(deadlineMs);
    const slot = createAbortableAuthAdmissionSlot();
    return slot.run(signal, () => runAbortBoundedPostgresReadinessOperation({
      abortOperation: () => client.end({ timeout: 0 }),
      operation: () => client.begin(),
      signal
    }));
  },
  readCurrentSnapshot: async () => {
    await readPostgresDatabase();
    return true as const;
  },
  readGuardianInvitationProjection: async () => {
    if (process.env.NODE_ENV !== "test") {
      throw new Error("Guardian invitation projection is available only to integration tests.");
    }
    const database = await readPostgresDatabase();
    return database.guardian_invitations.map((invitation) => ({
      id: invitation.id,
      studentId: invitation.student_id,
      version: invitation.version
    }));
  },
  reattestCurrentSnapshot: reattestCurrentPostgresStorageSnapshotForIntegrationTest,
  rewriteCurrentSnapshot: rewriteCurrentPostgresStorageSnapshotForIntegrationTest
};

type NormalizedSqliteState = {
  database: Database;
  metadata: SqliteStateMetadata | null;
  parsed: Partial<Database>;
};

function readNormalizedSqliteState(storage: DatabaseSync): NormalizedSqliteState | null {
  const row = storage
    .prepare("SELECT payload, revision, updated_at FROM app_state WHERE id = ?")
    .get(stateRecordId) as StateRow | undefined;
  const parsed = row ? parseStoredStatePayload(row.payload) : null;
  if (!hasCoreTables(parsed)) return null;
  return {
    database: normalizeDatabase(parsed),
    metadata: sqliteStateMetadataFromRow(row),
    parsed
  };
}

async function readAndNormalizeSqliteStateUnderLock(storage: DatabaseSync) {
  const latest = readNormalizedSqliteState(storage);
  if (latest) {
    const metadata = databaseNeedsPersistenceSync(latest.parsed, latest.database, { includeSeedCourseDrift: true }) || !latest.metadata
      ? writeSqliteDatabaseWithConnection(storage, latest.database)
      : latest.metadata;
    return { database: latest.database, metadata };
  }

  const database = await readLegacyDatabase() ?? createInitialDatabase();
  return {
    database,
    metadata: writeSqliteDatabaseWithConnection(storage, database)
  };
}

async function loadSqliteDatabase() {
  const startedAt = Date.now();
  await mkdir(dbDirectory, { recursive: true });
  const storage = getSqliteDatabase();

  try {
    const current = readNormalizedSqliteState(storage);
    if (current && current.metadata && !databaseNeedsPersistenceSync(current.parsed, current.database, { includeSeedCourseDrift: true })) {
      cacheSqliteDatabase(current.database, current.metadata);
      logLessonPerf("readDatabase(sqlite)", startedAt);
      return current.database;
    }
  } catch (error) {
    console.warn("Could not read SQLite application state without normalization. Retrying under a write lock.", error);
  }

  // The optimistic read above may be stale by the time normalization writes.
  // Re-read after BEGIN IMMEDIATE so read-triggered migrations never overwrite a
  // password change, revocation, or any other newer snapshot from another process.
  const locked = await withSqliteImmediateTransaction((lockedStorage) =>
    readAndNormalizeSqliteStateUnderLock(lockedStorage)
  );
  cacheSqliteDatabase(locked.database, locked.metadata);
  logLessonPerf("readDatabase(sqlite:locked)", startedAt);
  return locked.database;
}

async function readSqliteDatabase() {
  const cached = readCachedSqliteDatabase();
  if (cached) return cached;
  if (sqliteReadPromise) return sqliteReadPromise;

  const readPromise = loadSqliteDatabase().finally(() => {
    if (sqliteReadPromise === readPromise) {
      sqliteReadPromise = null;
    }
  });
  sqliteReadPromise = readPromise;
  return readPromise;
}

async function ensureInitialPostgresState(sql: PostgresExecutor) {
  const database = createInitialDatabase();
  await sql`
    INSERT INTO public.app_state (id, tenant_id, state_kind, schema_version, revision, payload, updated_at)
    VALUES (${stateRecordId}, ${stateTenantId}, ${stateKind}, ${schemaVersion}, 1, ${sql.json(postgresDatabasePayload(database))}::pg_catalog.jsonb, ${new Date().toISOString()})
    ON CONFLICT (id) DO NOTHING
  `;
}

async function selectPostgresStateRows(sql: PostgresExecutor, lockForUpdate = false) {
  if (lockForUpdate) {
    return sql<StateRow[]>`
      SELECT
        payload,
        COALESCE((
          SELECT pg_catalog.jsonb_agg(record ORDER BY created_at, id)
          FROM public.ai_tutor_message_journal
        ), '[]'::pg_catalog.jsonb) AS ai_tutor_message_records,
        COALESCE((
          SELECT pg_catalog.jsonb_agg(record ORDER BY created_at, id)
          FROM public.ai_tutor_usage_journal
        ), '[]'::pg_catalog.jsonb) AS ai_tutor_usage_records
      FROM public.app_state AS state
      WHERE state.id = ${stateRecordId}
        AND state.tenant_id = ${stateTenantId}
        AND state.state_kind = ${stateKind}
        AND state.schema_version = ${schemaVersion}
      FOR UPDATE OF state
    `;
  }

  return sql<StateRow[]>`
    SELECT
      payload,
      COALESCE((
        SELECT pg_catalog.jsonb_agg(record ORDER BY created_at, id)
        FROM public.ai_tutor_message_journal
      ), '[]'::pg_catalog.jsonb) AS ai_tutor_message_records,
      COALESCE((
        SELECT pg_catalog.jsonb_agg(record ORDER BY created_at, id)
        FROM public.ai_tutor_usage_journal
      ), '[]'::pg_catalog.jsonb) AS ai_tutor_usage_records
    FROM public.app_state AS state
    WHERE state.id = ${stateRecordId}
      AND state.tenant_id = ${stateTenantId}
      AND state.state_kind = ${stateKind}
      AND state.schema_version = ${schemaVersion}
  `;
}

async function normalizeLockedPostgresState(
  sql: PostgresExecutor,
  deferProjectionSync = false,
  capturePayload?: (payload: unknown) => void
) {
  const rows = await selectPostgresStateRows(sql, true);
  if (
    rows.length !== 1
    || !postgresStorageSnapshotContractIsComplete(rows[0]?.payload)
  ) {
    throw new Error("Postgres storage snapshot is incomplete.");
  }
  const parsed = rows[0] ? parseStoredStatePayload(rows[0].payload) : null;
  if (!hasCoreTables(parsed)) {
    throw new Error("Postgres storage snapshot is incomplete.");
  }
  capturePayload?.(rows[0].payload);
  const authorityInstalled = await hasAuthorityInstallation(sql);
  if (authorityInstalled && Object.keys(authorityComponents).some(component => !Array.isArray((parsed as unknown as Record<string, unknown>)[component]))) {
    throw new LearnerAuthorityError("malformed-authority-component");
  }
  const snapshotDatabase = overlayPostgresAiTutorJournals(normalizeDatabase(parsed), rows[0]);
  const database = await overlayPostgresStudentActivity(sql, await overlayPostgresHotAuthRowsIfEnabled(sql, snapshotDatabase), { lossless: authorityInstalled });
  if (!authorityInstalled) await syncPostgresHotAuthTablesWith(sql, database);
  if (!deferProjectionSync) await syncPostgresProjectionTablesWith(sql, database);
  return authorityInstalled
    ? await overlayLearnerAuthorities(sql, database as unknown as Record<string, unknown>) as unknown as Database
    : database;
}

async function readPostgresDatabaseForMutation(sql: PostgresExecutor, tableReady = false, deferProjectionSync = false) {
  if (!tableReady) await ensurePostgresStateTable();
  const storageCapability = await acquirePostgresStorageMutationCapability(
    sql as unknown as PostgresReadinessTransaction,
    currentPostgresStorageReadinessState()
  );
  await postgresStudentActivityExclusiveLockQuery(sql);
  const database = await normalizeLockedPostgresState(sql, deferProjectionSync);
  return { database, storageCapability };
}

const authoritySeedContentMatches = new WeakMap<object, boolean>();
async function readPostgresDatabaseFrom(sql: PostgresExecutor, tableReady = false, refreshingAuthority = false) {
  if (!tableReady) await ensurePostgresStateTable();
  const rows = await selectPostgresStateRows(sql);
  if (
    rows.length !== 1
    || !postgresStorageSnapshotContractIsComplete(rows[0]?.payload)
  ) {
    throw new Error("Postgres storage snapshot is incomplete.");
  }
  const parsed = rows[0] ? parseStoredStatePayload(rows[0].payload) : null;
  if (!hasCoreTables(parsed)) {
    throw new Error("Postgres storage snapshot is incomplete.");
  }
  const authorityInstalled = await hasAuthorityInstallation(sql);
  let readContent: SeedOnlyLessonContent | undefined;
  if (authorityInstalled && !refreshingAuthority) {
    const canonical = await readLearnerAuthorityContent(sql, currentLearnerAuthorityContent());
    if (storedLessonContentIsEmpty(parsed)) {
      const seed = normalizedSeedOnlyLessonContent();
      let matches = authoritySeedContentMatches.get(canonical);
      if (matches === undefined) {
        matches = isDeepStrictEqual(canonical, { topics: seed.topics, questions: seed.questions, lessons: seed.lessons, lesson_blocks: seed.lesson_blocks });
        authoritySeedContentMatches.set(canonical, matches);
      }
      if (matches) readContent = seed;
    }
  }
  const database = await overlayPostgresStudentActivity(sql, await overlayPostgresHotAuthRowsIfEnabled(
    sql,
    overlayPostgresAiTutorJournals(normalizeDatabase(parsed, readContent), rows[0])
  ), { lossless: authorityInstalled });
  return authorityInstalled
    ? await overlayLearnerAuthorities(sql, database as unknown as Record<string, unknown>) as unknown as Database
    : database;
}

async function readPostgresDatabase() {
  await ensurePostgresStateTable();
  return getPostgresClient().begin("isolation level repeatable read", async (sql) => {
    await configurePostgresAccountWriteTransaction(sql);
    await lockLearnerAuthority(sql, "shared");
    await postgresStudentActivitySharedLockQuery(sql);
    const database = await readPostgresDatabaseFrom(sql, true);
    await validateMutationActor(database, sql);
    return database;
  });
}

type PostgresFullWriterFaultMode =
  | "suppress-returning"
  | "rewrite-returning"
  | "post-returning-drift";

type PostgresFullWriterTestStage =
  | "capability-acquired"
  | "update-executing"
  | "returning-received"
  | "returning-validated"
  | "final-reread-executing"
  | "final-reread-received";

let postgresFullWriterFaultModeForIntegrationTest: PostgresFullWriterFaultMode | null = null;
let postgresFullWriterStageObserverForIntegrationTest:
  | ((stage: PostgresFullWriterTestStage) => void)
  | null = null;

function recordPostgresFullWriterTestStage(stage: PostgresFullWriterTestStage) {
  if (process.env.NODE_ENV !== "test") return;
  postgresFullWriterStageObserverForIntegrationTest?.(stage);
}

async function installPostgresFullWriterFaultForIntegrationTest(sql: PostgresExecutor) {
  const mode = postgresFullWriterFaultModeForIntegrationTest;
  if (!mode) return;
  if (process.env.NODE_ENV !== "test") {
    throw new Error("Postgres full-writer fault injection is available only to integration tests.");
  }

  if (mode === "suppress-returning") {
    await sql`
      CREATE FUNCTION public.integration_full_writer_suppress_returning()
      RETURNS trigger
      LANGUAGE plpgsql
      SECURITY INVOKER
      SET search_path = pg_catalog, public
      AS $fixture$
      BEGIN
        RETURN NULL;
      END
      $fixture$
    `;
    await sql`
      CREATE TRIGGER integration_full_writer_suppress_returning
      BEFORE UPDATE ON public.app_state
      FOR EACH ROW
      EXECUTE FUNCTION public.integration_full_writer_suppress_returning()
    `;
    return;
  }

  if (mode === "rewrite-returning") {
    await sql`
      CREATE FUNCTION public.integration_full_writer_rewrite_returning()
      RETURNS trigger
      LANGUAGE plpgsql
      SECURITY INVOKER
      SET search_path = pg_catalog, public
      AS $fixture$
      BEGIN
        NEW.tenant_id := 'fixture-rewritten-tenant';
        NEW.revision := NEW.revision + 10;
        RETURN NEW;
      END
      $fixture$
    `;
    await sql`
      CREATE TRIGGER integration_full_writer_rewrite_returning
      BEFORE UPDATE ON public.app_state
      FOR EACH ROW
      EXECUTE FUNCTION public.integration_full_writer_rewrite_returning()
    `;
    return;
  }

  if (mode === "post-returning-drift") {
    return;
  }

  throw new Error("Postgres full-writer fault mode is invalid.");
}

async function applyPostgresFullWriterPostReturningDriftForIntegrationTest(
  sql: PostgresExecutor
) {
  const mode = postgresFullWriterFaultModeForIntegrationTest;
  if (mode !== "post-returning-drift") return;
  if (process.env.NODE_ENV !== "test") {
    throw new Error("Postgres full-writer fault injection is available only to integration tests.");
  }

  await sql`
    UPDATE public.app_state AS state
    SET payload = state.payload || pg_catalog.jsonb_build_object(
      'integration_post_returning_drift',
      true
    )
    WHERE state.id = ${stateRecordId}
      AND state.tenant_id = ${stateTenantId}
      AND state.state_kind = ${stateKind}
      AND state.schema_version = ${schemaVersion}
  `;
}

async function writePostgresDatabaseWith(
  sql: PostgresExecutor,
  database: Database,
  storageCapability: PostgresStorageMutationCapability,
  lessonPatch?: Record<string, postgres.JSONValue>,
  lessonContent?: SeedOnlyLessonContent,
  lessonSnapshot?: { payload: postgres.JSONValue; serialized: string },
  // Set only by account lesson saves, which have proved that no other account's
  // rows and no sign-in rows change.
  lessonAccountIds?: string[]
) {
  const startedAt = Date.now();
  try {
    const authorityBaseline = await hasAuthorityInstallation(sql) ? await captureLearnerAuthorityBaseline(sql) : undefined;
    const [publicationState] = authorityBaseline ? await sql<Array<{ sealed: boolean }>>`SELECT attested_epoch=content_epoch
      AND state_revision=(SELECT revision FROM public.app_state WHERE id='primary') AS sealed FROM learner_authority.control WHERE id='primary'` : [];
    // Maintenance callers may already have invalidated source attestation. They
    // keep the original full synchronization and reseal path; proof errors are
    // never caught or treated as permission to skip validation.
    const unchangedAuthorityContent = publicationState?.sealed === true ? isDeepStrictEqual(
      await readLearnerAuthorityContent(sql, currentLearnerAuthorityContent()),
      cloneLessonValue({ topics: database.topics, questions: database.questions, lessons: database.lessons, lesson_blocks: database.lesson_blocks })
    ) : false;
    recordPostgresFullWriterTestStage("capability-acquired");
    await installPostgresFullWriterFaultForIntegrationTest(sql);
    databaseIndexCache.delete(database);
    if (lessonContent && !lessonSnapshot) throw new Error("Postgres lesson snapshot is required.");
    const payload = lessonContent
      ? lessonSnapshot!.payload
      : postgresDatabasePayload(database);
    // The payload is tens of megabytes in production, and each extra copy in one
    // statement can exhaust the database's memory. Serialize it once, bind it
    // once, and never read it back. The same immutable value is stored, compared
    // with the stored row by Postgres, and validated here.
    if (lessonContent) validateCompletePostgresStorageSnapshot(payload, lessonContent);
    const serializedPayload = lessonContent ? lessonSnapshot!.serialized : JSON.stringify(payload);
    recordPostgresFullWriterTestStage("update-executing");
    const stateRows = await sql<Array<{
      payload_matches: boolean;
      revision: unknown;
      revision_matches: boolean;
      row_version: string;
      state_identity_matches: boolean;
    }>>`
      WITH incoming AS MATERIALIZED (
        SELECT ${serializedPayload}::pg_catalog.text::pg_catalog.jsonb AS payload
      )
      UPDATE public.app_state AS state
      SET
        revision = state.revision + 1,
        payload = incoming.payload,
        updated_at = ${new Date().toISOString()}
      FROM incoming
      WHERE state.id = ${stateRecordId}
        AND state.tenant_id = ${stateTenantId}
        AND state.state_kind = ${stateKind}
        AND state.schema_version = ${schemaVersion}
        AND state.revision = ${storageCapability.previousRevision}
      RETURNING
        state.revision,
        state.ctid::pg_catalog.text AS row_version,
        state.id = ${stateRecordId}
          AND state.tenant_id = ${stateTenantId}
          AND state.state_kind = ${stateKind}
          AND state.schema_version = ${schemaVersion} AS state_identity_matches,
        state.payload = incoming.payload AS payload_matches,
        state.revision = ${storageCapability.previousRevision + 1} AS revision_matches
    `;
    recordPostgresFullWriterTestStage("returning-received");
    const writtenState = stateRows[0];
    const revision = safePostgresRevision(writtenState?.revision);
    if (
      !writtenState
      || stateRows.length !== 1
      || revision === null
      || writtenState.state_identity_matches !== true
      || writtenState.payload_matches !== true
      || writtenState.revision_matches !== true
      || !writtenState.row_version
    ) {
      throw new Error("Postgres storage readiness is unavailable.");
    }
    // Postgres confirmed that the stored row equals this value, so validating it
    // validates the stored row.
    if (!lessonContent) validateCompletePostgresStorageSnapshot(JSON.parse(serializedPayload));
    recordPostgresFullWriterTestStage("returning-validated");
    await applyPostgresFullWriterPostReturningDriftForIntegrationTest(sql);
    if (lessonAccountIds !== undefined) {
      if (authorityBaseline || !lessonContent) throw new Error("Unsupported account lesson write.");
      await syncPostgresStudentActivity(sql, database, lessonAccountIds);
      await syncPostgresLessonAccountProjectionsWith(sql, database, lessonAccountIds);
    } else {
      await syncPostgresHotAuthTablesWith(sql, database);
      await syncPostgresStudentActivity(sql, database);
      // The final readiness step still compares every source record against the
      // database; equality here only avoids re-upserting an unchanged publication.
      await syncPostgresProjectionTablesWith(sql, database, lessonPatch !== undefined || unchangedAuthorityContent);
    }
    await advancePostgresStorageReadinessAfterMutation(
      sql as unknown as PostgresReadinessTransaction, storageCapability, revision, database, authorityBaseline
    );
    recordPostgresFullWriterTestStage("final-reread-executing");
    // Every UPDATE of a row writes a new physical version. This transaction holds
    // the row lock and cannot reuse the versions it replaces, so after any later
    // UPDATE here the ctid differs from the row whose payload was compared above.
    const finalStateRows = await sql<Array<{
      revision: unknown;
      row_version: string;
    }>>`
      /* postgres_storage_full_writer_final_state */
      SELECT
        current_state.revision,
        current_state.ctid::pg_catalog.text AS row_version
      FROM public.app_state AS current_state
      WHERE current_state.id = ${stateRecordId}
        AND current_state.tenant_id = ${stateTenantId}
        AND current_state.state_kind = ${stateKind}
        AND current_state.schema_version = ${schemaVersion}
        AND current_state.revision = ${revision}
      FOR UPDATE OF current_state
    `;
    recordPostgresFullWriterTestStage("final-reread-received");
    if (
      finalStateRows.length !== 1
      || safePostgresRevision(finalStateRows[0]?.revision) !== revision
      || finalStateRows[0]?.row_version !== writtenState.row_version
    ) {
      throw new Error("Postgres storage readiness is unavailable.");
    }
  } catch (error) {
    try {
      captureServerError(error, {
        scope: "datastore", route: "userStore.writePostgresDatabase",
        kind: classifyObservedError(error), tags: { storage: "postgres" },
        extra: { operation: "app_state-update", durationMs: Date.now() - startedAt }
      });
    } catch { /* Keep the original failure and transaction rollback semantics. */ }
    throw error;
  }
}

async function rewriteCurrentPostgresStorageSnapshotForIntegrationTest() {
  if (process.env.NODE_ENV !== "test") {
    throw new Error("Postgres full snapshot rewrite is available only to integration tests.");
  }
  const transactionTimeouts = postgresMutationTransactionTimeouts();
  await getPostgresClient().begin(async (sql) => {
    await sql`
      SELECT
        pg_catalog.set_config('search_path', 'pg_catalog, public', true),
        pg_catalog.set_config(
          'lock_timeout',
          ${`${transactionTimeouts.lockTimeoutMs}ms`},
          true
        ),
        pg_catalog.set_config(
          'statement_timeout',
          ${`${transactionTimeouts.statementTimeoutMs}ms`},
          true
        )
    `;
    const { database, storageCapability } = await readPostgresDatabaseForMutation(sql, true);
    await writePostgresDatabaseWith(sql, database, storageCapability);
  });
}

async function readDatabase() {
  return storageProvider === "postgres" ? readPostgresDatabase() : readSqliteDatabase();
}

function writeSqliteDatabaseWithConnection(storage: DatabaseSync, database: Database) {
  const now = new Date().toISOString();
  databaseIndexCache.delete(database);
  storage
    .prepare(`
      INSERT INTO app_state (id, tenant_id, state_kind, schema_version, revision, payload, updated_at)
      VALUES (?, ?, ?, ?, 1, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        tenant_id = excluded.tenant_id,
        state_kind = excluded.state_kind,
        schema_version = excluded.schema_version,
        revision = app_state.revision + 1,
        payload = excluded.payload,
        updated_at = excluded.updated_at
    `)
    .run(stateRecordId, stateTenantId, stateKind, schemaVersion, JSON.stringify(database), now);
  const metadata = sqliteStateMetadataFromRow(
    storage
      .prepare("SELECT revision, updated_at FROM app_state WHERE id = ?")
      .get(stateRecordId) as StateRow | undefined
  );
  if (!metadata) {
    throw new Error("SQLite application state write did not produce valid revision metadata.");
  }
  return metadata;
}

let mutationQueue: Promise<void> = Promise.resolve();
const mutationActorContext = new AsyncLocalStorage<{ userId: string; sessionRevision: number; generation?: string; role: UserRole;
  expiresAt?: number; subjects?: Map<string,string|null> }>();
export async function withAuthenticatedMutation<T>(authenticated: { user: { id: string; role: UserRole }; sessionRevision?: number; accountGeneration?: string },
  operation: () => Promise<T>, subjectIds: string[] = [], resource?: { kind: "submission" | "redemption"; id: string }) {
  const expiresAt = Date.now() + 120_000;
  let subjects: Map<string,string|null> | undefined;
  if ((subjectIds.length || resource) && await learnerAuthorityIsInstalled()) {
    const accounts = await getPostgresClient()<Array<{ user_id: string; generation: string }>>`
      SELECT user_id,generation FROM learner_authority.accounts WHERE user_id=ANY(${subjectIds}::text[]) AND mode<>'erased'`;
    subjects = new Map(subjectIds.map(id => [id, accounts.find(row => row.user_id === id)?.generation ?? null]));
    if (resource) {
      const owners = resource.kind === "submission"
        ? await getPostgresClient()<Array<{ user_id: string; generation: string }>>`SELECT DISTINCT owner AS user_id,generation FROM learner_authority.claims
            WHERE component='submissions' AND id_key=${resource.id}`
        : await getPostgresClient()<Array<{ user_id: string; generation: string }>>`SELECT account.user_id,account.generation
            FROM learner_authority.control control CROSS JOIN LATERAL jsonb_array_elements(control.shared_payload->'reward_redemptions') item
            JOIN learner_authority.accounts account ON account.user_id=item->>'student_id'
            WHERE control.id='primary' AND item->>'id'=${resource.id} AND account.mode<>'erased'`;
      if (owners.length > 1) throw new LearnerAuthorityError("authority-resource-ambiguous", 409);
      for (const owner of owners) subjects.set(owner.user_id, owner.generation);
    }
  }
  return mutationActorContext.run({ userId: authenticated.user.id, role: authenticated.user.role,
    sessionRevision: authenticated.sessionRevision ?? 0, generation: authenticated.accountGeneration, expiresAt, subjects }, operation);
}
async function validateMutationActor(database: Database, sql?: PostgresExecutor) {
  let actor = mutationActorContext.getStore();
  if (!actor && sql && await hasAuthorityInstallation(sql)) actor = await requestMutationActor();
  if (!actor) return;
  if (actor.expiresAt !== undefined && Date.now() > actor.expiresAt) throw new LearnerAuthorityError("authority-intent-expired", 409);
  const user = database.users.find(user => user.id === actor.userId);
  if (!user || user.disabled_at !== null || user.role !== actor.role || user.session_revision !== actor.sessionRevision) throw new LearnerAuthorityError("authority-actor-rejected", 401);
  if (sql && await hasAuthorityInstallation(sql)) {
    const [account] = await sql<Array<{ generation: string }>>`SELECT generation FROM learner_authority.accounts WHERE user_id=${actor.userId} AND mode<>'erased'`;
    if (!account || account.generation !== actor.generation) throw new LearnerAuthorityError("authority-actor-rejected", 401);
    for (const [userId, generation] of actor.subjects ?? []) {
      const [subject] = await sql<Array<{ generation: string }>>`SELECT generation FROM learner_authority.accounts WHERE user_id=${userId} AND mode<>'erased'`;
      if ((subject?.generation ?? null) !== generation) throw new LearnerAuthorityError("authority-subject-changed", 409);
    }
  }
  return actor;
}
function validateMutationDeadline(actor = mutationActorContext.getStore()) {
  const expiresAt = actor?.expiresAt;
  if (expiresAt !== undefined && Date.now() > expiresAt) throw new LearnerAuthorityError("authority-intent-expired", 409);
}

async function bindCommittedSessionGeneration<T>(sql: PostgresExecutor, result: T) {
  if (!result || typeof result !== "object" || !await hasAuthorityInstallation(sql)) return;
  const value = result as { status?: string; session?: { user?: { id?: string } }; sessionRevision?: number; accountGeneration?: string };
  if (!["created", "authenticated", "linked", "updated", "reset"].includes(value.status ?? "")
    || !value.session?.user?.id || !Number.isSafeInteger(value.sessionRevision)) return;
  const [account] = await sql<Array<{ generation: string }>>`SELECT account.generation FROM learner_authority.accounts account
    JOIN public.auth_users actor ON actor.id=account.user_id
    WHERE account.user_id=${value.session.user.id} AND account.mode<>'erased' AND actor.session_revision=${value.sessionRevision!} AND actor.disabled_at IS NULL`;
  if (!account) throw new LearnerAuthorityError("authority-actor-rejected", 401);
  value.accountGeneration = account.generation;
}

async function mutateDatabase<T>(mutator: (database: Database) => T | Promise<T>) {
  if (storageProvider === "postgres") {
    await ensurePostgresStateTable();
    return getPostgresClient().begin(async (sql) => {
      await sql`
        SELECT
          pg_catalog.set_config('search_path', 'pg_catalog, public', true),
          pg_catalog.set_config('lock_timeout', '1000ms', true),
          pg_catalog.set_config('statement_timeout', '5000ms', true)
      `;
      // This callback receives only the in-memory database. The final full
      // writer synchronizes projections in this same guarded transaction.
      const deferProjectionSync = true;
      const { database, storageCapability } = await readPostgresDatabaseForMutation(sql, true, deferProjectionSync);
      const actor = await validateMutationActor(database, sql);
      const result = await mutator(database);
      validateMutationDeadline(actor);
      databaseIndexCache.delete(database);
      await writePostgresDatabaseWith(sql, database, storageCapability);
      await bindCommittedSessionGeneration(sql, result);
      validateMutationDeadline(actor);
      return result;
    });
  }

  const run = mutationQueue.then(async () => {
    clearSqliteReadCache();
    try {
      const committed = await withSqliteImmediateTransaction(async (storage) => {
        // BEGIN IMMEDIATE is acquired before this read. A second process cannot
        // observe the old snapshot and later overwrite this mutation. The
        // mutator is deliberately never replayed: several callers perform
        // non-idempotent provider or file-system work while it runs.
        const latest = readNormalizedSqliteState(storage);
        const database = latest?.database ?? await readLegacyDatabase() ?? createInitialDatabase();
        await validateMutationActor(database);
        const result = await mutator(database);
        databaseIndexCache.delete(database);
        const metadata = writeSqliteDatabaseWithConnection(storage, database);
        return { database, metadata, result };
      });
      cacheSqliteDatabase(committed.database, committed.metadata);
      return committed.result;
    } catch (error) {
      clearSqliteReadCache();
      throw error;
    }
  });

  mutationQueue = run.then(
    () => undefined,
    () => undefined
  );

  return run;
}

// A lesson patch still uses the full writer's CAS, exact payload readbacks and
// readiness advancement. Unknown or removed fields retain the full writer.
function postgresLessonPayloadPatch(previous: postgres.JSONValue, next: postgres.JSONValue) {
  if (!previous || !next || Array.isArray(previous) || Array.isArray(next)
    || typeof previous !== "object" || typeof next !== "object") return undefined;
  const previousRecord = previous as Record<string, postgres.JSONValue>;
  const nextRecord = next as Record<string, postgres.JSONValue>;
  const allowed = new Set([
    "lesson_progress", "adaptive_skill_state", "adaptive_recommendation_cache", "submissions",
    "reward_point_ledger", "gamification_events", "attempts", "mistakes", "learning_events", "learning_event_clears"
  ]);
  const patch: Record<string, postgres.JSONValue> = {};
  for (const key of Object.keys(previousRecord)) {
    if (!Object.prototype.hasOwnProperty.call(nextRecord, key)) return undefined;
  }
  for (const [key, value] of Object.entries(nextRecord)) {
    if (Object.prototype.hasOwnProperty.call(previousRecord, key) && isDeepStrictEqual(previousRecord[key], value)) continue;
    if (!allowed.has(key)) return undefined;
    patch[key] = value;
  }
  return patch;
}

function postgresLessonContentSnapshot(database: Database) {
  // Deep JSON capture also catches changes to seed records omitted by compaction.
  return JSON.stringify([database.topics, database.questions, database.lessons, database.lesson_blocks]);
}

// Reference for the integration tests of the batched comparison below. It sends
// and aggregates the whole content at once, so requests must not use it.
async function postgresLessonContentProjectionsMatch(sql: PostgresExecutor, database: Database) {
  if (new Set(database.topics.map(record => record.id)).size !== database.topics.length
    || new Set(database.questions.map(record => record.id)).size !== database.questions.length) return false;
  const topics = Object.fromEntries(database.topics.map(record => [record.id, [
    record.grade, record.curriculum_track, record.curriculum_region ?? null,
    record.textbook_publisher ?? null, record.sort_order, record
  ]]));
  const questions = Object.fromEntries(database.questions.map(record => [record.id, [
    record.grade, record.topic_id, record.curriculum_track, record.curriculum_region ?? null,
    record.textbook_publisher ?? null, record
  ]]));
  const rows = await sql<Array<{ topics_match: boolean; questions_match: boolean }>>`
    /* postgres_lesson_current_content_projection_comparison */
    SELECT
      (SELECT pg_catalog.count(*) = ${database.topics.length}
        AND COALESCE(pg_catalog.jsonb_object_agg(id, pg_catalog.jsonb_build_array(
          grade, curriculum_track, curriculum_region, textbook_publisher, sort_order, record
        )), '{}'::pg_catalog.jsonb) = ${sql.json(topics)}::pg_catalog.jsonb
        FROM public.projection_topics) AS topics_match,
      (SELECT pg_catalog.count(*) = ${database.questions.length}
        AND COALESCE(pg_catalog.jsonb_object_agg(id, pg_catalog.jsonb_build_array(
          grade, topic_id, curriculum_track, curriculum_region, textbook_publisher, record
        )), '{}'::pg_catalog.jsonb) = ${sql.json(questions)}::pg_catalog.jsonb
        FROM public.projection_questions) AS questions_match
  `;
  return rows.length === 1 && rows[0]?.topics_match === true && rows[0]?.questions_match === true;
}

// The curriculum content is tens of megabytes. Comparing it in one statement can
// exhaust the database's memory, so no statement receives much more than this.
const lessonProjectionBatchCharacters = 2_000_000;

function lessonProjectionBatches(records: Array<{ id: string }>) {
  const batches: string[] = [];
  let entries: string[] = [], size = 0;
  for (const record of records) {
    const entry = `${JSON.stringify(record.id)}:${JSON.stringify(record)}`;
    if (entries.length && size + entry.length > lessonProjectionBatchCharacters) {
      batches.push(`{${entries.join(",")}}`);
      entries = []; size = 0;
    }
    entries.push(entry); size += entry.length;
  }
  if (entries.length) batches.push(`{${entries.join(",")}}`);
  return batches;
}

let seedOnlyLessonProjectionBatches: { topics: string[]; questions: string[] } | undefined;

// Equal row counts, unique expected IDs and an exact match for every expected
// record together prove that both tables hold exactly the expected content.
// Callers hold the exclusive app_state locks that every content writer takes
// first, so the tables cannot change between batches.
async function postgresLessonContentProjectionsMatchByRecord(sql: PostgresExecutor, database: Database) {
  if (new Set(database.topics.map(record => record.id)).size !== database.topics.length
    || new Set(database.questions.map(record => record.id)).size !== database.questions.length) return false;
  const counts = await sql<Array<{ counts_match: boolean }>>`
    /* postgres_lesson_current_content_record_counts */
    SELECT (SELECT pg_catalog.count(*) = ${database.topics.length} FROM public.projection_topics)
      AND (SELECT pg_catalog.count(*) = ${database.questions.length} FROM public.projection_questions) AS counts_match
  `;
  if (counts.length !== 1 || counts[0]?.counts_match !== true) return false;
  const sourceOnly = seedOnlyLessonContent && database.topics === seedOnlyLessonContent.topics
    && database.questions === seedOnlyLessonContent.questions;
  const expected = sourceOnly && seedOnlyLessonProjectionBatches ? seedOnlyLessonProjectionBatches : {
    topics: lessonProjectionBatches(database.topics),
    questions: lessonProjectionBatches(database.questions)
  };
  if (sourceOnly) seedOnlyLessonProjectionBatches = expected;
  // The ordinary equality permits primary-key lookups; the C equality still
  // requires exact IDs even when the column collation treats variants as equal.
  for (const batch of expected.topics) {
    const rows = await sql<Array<{ records_match: boolean }>>`
      /* postgres_lesson_current_content_record_comparison */
      SELECT NOT EXISTS (
        SELECT 1 FROM pg_catalog.jsonb_each(${batch}::pg_catalog.text::pg_catalog.jsonb) AS expected(id, record)
        LEFT JOIN public.projection_topics AS actual
          ON actual.id = expected.id
          AND actual.id COLLATE pg_catalog."C" = expected.id COLLATE pg_catalog."C"
        WHERE actual.id IS NULL OR actual.record IS DISTINCT FROM expected.record
          OR COALESCE(pg_catalog.to_jsonb(actual.grade), 'null'::pg_catalog.jsonb) IS DISTINCT FROM COALESCE(expected.record->'grade', 'null'::pg_catalog.jsonb)
          OR COALESCE(pg_catalog.to_jsonb(actual.curriculum_track), 'null'::pg_catalog.jsonb) IS DISTINCT FROM COALESCE(expected.record->'curriculum_track', 'null'::pg_catalog.jsonb)
          OR COALESCE(pg_catalog.to_jsonb(actual.curriculum_region), 'null'::pg_catalog.jsonb) IS DISTINCT FROM COALESCE(expected.record->'curriculum_region', 'null'::pg_catalog.jsonb)
          OR COALESCE(pg_catalog.to_jsonb(actual.textbook_publisher), 'null'::pg_catalog.jsonb) IS DISTINCT FROM COALESCE(expected.record->'textbook_publisher', 'null'::pg_catalog.jsonb)
          OR COALESCE(pg_catalog.to_jsonb(actual.sort_order), 'null'::pg_catalog.jsonb) IS DISTINCT FROM COALESCE(expected.record->'sort_order', 'null'::pg_catalog.jsonb)
      ) AS records_match
    `;
    if (rows.length !== 1 || rows[0]?.records_match !== true) return false;
  }
  for (const batch of expected.questions) {
    const rows = await sql<Array<{ records_match: boolean }>>`
      /* postgres_lesson_current_content_record_comparison */
      SELECT NOT EXISTS (
        SELECT 1 FROM pg_catalog.jsonb_each(${batch}::pg_catalog.text::pg_catalog.jsonb) AS expected(id, record)
        LEFT JOIN public.projection_questions AS actual
          ON actual.id = expected.id
          AND actual.id COLLATE pg_catalog."C" = expected.id COLLATE pg_catalog."C"
        WHERE actual.id IS NULL OR actual.record IS DISTINCT FROM expected.record
          OR COALESCE(pg_catalog.to_jsonb(actual.grade), 'null'::pg_catalog.jsonb) IS DISTINCT FROM COALESCE(expected.record->'grade', 'null'::pg_catalog.jsonb)
          OR COALESCE(pg_catalog.to_jsonb(actual.topic_id), 'null'::pg_catalog.jsonb) IS DISTINCT FROM COALESCE(expected.record->'topic_id', 'null'::pg_catalog.jsonb)
          OR COALESCE(pg_catalog.to_jsonb(actual.curriculum_track), 'null'::pg_catalog.jsonb) IS DISTINCT FROM COALESCE(expected.record->'curriculum_track', 'null'::pg_catalog.jsonb)
          OR COALESCE(pg_catalog.to_jsonb(actual.curriculum_region), 'null'::pg_catalog.jsonb) IS DISTINCT FROM COALESCE(expected.record->'curriculum_region', 'null'::pg_catalog.jsonb)
          OR COALESCE(pg_catalog.to_jsonb(actual.textbook_publisher), 'null'::pg_catalog.jsonb) IS DISTINCT FROM COALESCE(expected.record->'textbook_publisher', 'null'::pg_catalog.jsonb)
      ) AS records_match
    `;
    if (rows.length !== 1 || rows[0]?.records_match !== true) return false;
  }
  return true;
}

type ScopedLessonContext = {
  baseline: Database;
  database: Database;
  before: Database;
  input: StudentActivityUpdateLessonProgressInput;
  lesson: LessonRecord;
};

function cloneLessonValue<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function createScopedLessonContext(baseline: Database, input: StudentActivityUpdateLessonProgressInput): ScopedLessonContext | null {
  const lesson = baseline.lessons.find(record => record.slug === input.slug);
  const user = baseline.users.find(record => record.id === input.userId);
  if (!lesson || !user) return null;
  // Keep the original relative order and every owned row. The legacy callback
  // deliberately has different slug-first lookup and OR-first replacement rules.
  const enrollments = baseline.class_enrollments.filter(record => record.student_id === input.userId);
  const classIds = new Set(enrollments.map(record => record.class_id));
  const readonly = <T>(value: T) => freezeLessonContextValue(cloneLessonValue(value));
  const database = {
    users: readonly([user]),
    student_profiles: readonly(baseline.student_profiles.filter(record => record.user_id === input.userId)),
    topics: baseline.topics,
    questions: baseline.questions,
    lessons: Object.freeze([lesson]),
    lesson_blocks: Object.freeze(baseline.lesson_blocks.filter(record => record.lesson_slug === lesson.slug)),
    attempts: readonly(baseline.attempts.filter(record => record.user_id === input.userId)),
    class_enrollments: readonly(enrollments),
    assignments: readonly(baseline.assignments.filter(record => classIds.has(record.class_id))),
    lesson_progress: cloneLessonValue(baseline.lesson_progress.filter(record => record.user_id === input.userId)),
    adaptive_skill_state: cloneLessonValue(baseline.adaptive_skill_state.filter(record => record.user_id === input.userId)),
    adaptive_recommendation_cache: cloneLessonValue(baseline.adaptive_recommendation_cache.filter(record => record.user_id === input.userId)),
    submissions: cloneLessonValue(baseline.submissions.filter(record => record.student_id === input.userId)),
    gamification_events: cloneLessonValue(baseline.gamification_events.filter(record => record.student_id === input.userId)),
    // Automatic reward source-key collisions are checked across ALL learners.
    reward_point_ledger: cloneLessonValue(baseline.reward_point_ledger)
  } as unknown as Database;
  const before = { ...database,
    lesson_progress: cloneLessonValue(database.lesson_progress),
    adaptive_skill_state: cloneLessonValue(database.adaptive_skill_state),
    adaptive_recommendation_cache: cloneLessonValue(database.adaptive_recommendation_cache),
    submissions: cloneLessonValue(database.submissions),
    gamification_events: cloneLessonValue(database.gamification_events),
    reward_point_ledger: cloneLessonValue(database.reward_point_ledger)
  };
  return { baseline, database, before, input, lesson };
}

function rejectUnsupportedLessonContext(): never {
  throw new Error("Unsupported scoped lesson mutation.");
}

function mergeLessonRecordSlots<T>(baseline: T[], before: T[], after: T[], owns: (record: T) => boolean,
  canChange: (previous: T, next: T, ownedIndex: number) => boolean, canAppend: (record: T) => boolean) {
  if (!Array.isArray(after) || after.length < before.length) rejectUnsupportedLessonContext();
  let ownedIndex = 0;
  const merged = baseline.map(record => {
    if (!owns(record)) return record;
    const index = ownedIndex++, previous = before[index], next = after[index];
    if (!previous || !next) rejectUnsupportedLessonContext();
    if (isDeepStrictEqual(previous, next)) return record;
    if (!canChange(previous, next, index)) rejectUnsupportedLessonContext();
    return next;
  });
  if (ownedIndex !== before.length) rejectUnsupportedLessonContext();
  for (const record of after.slice(before.length)) {
    if (!canAppend(record)) rejectUnsupportedLessonContext();
    merged.push(record);
  }
  return merged;
}

function mergeLessonPrependedRecords<T>(baseline: T[], before: T[], after: T[], accepts: (record: T) => boolean) {
  if (!Array.isArray(after) || after.length < before.length || after.length > before.length + 1
    || !isDeepStrictEqual(after.slice(after.length - before.length), before)) {
    rejectUnsupportedLessonContext();
  }
  const added = after.slice(0, after.length - before.length);
  if (added.some(record => !accepts(record))) rejectUnsupportedLessonContext();
  return [...added, ...baseline];
}

function mergeScopedLessonContext({ baseline, database, before, input, lesson }: ScopedLessonContext): Database {
  const writable = new Set(["lesson_progress", "adaptive_skill_state", "adaptive_recommendation_cache",
    "submissions", "gamification_events", "reward_point_ledger"]);
  if (!isDeepStrictEqual(Object.keys(database).sort(), Object.keys(before).sort())) rejectUnsupportedLessonContext();
  for (const key of Object.keys(before) as Array<keyof Database>) {
    if (!writable.has(key) && !isDeepStrictEqual(database[key], before[key])) rejectUnsupportedLessonContext();
  }
  const ownProgress = (record: LessonProgressRecord) => record.user_id === input.userId;
  const replacementIndex = before.lesson_progress.findIndex(record => record.lesson_slug === lesson.slug || record.topic_id === lesson.topic_id);
  const selectedProgress = (record: LessonProgressRecord) => ownProgress(record) && record.lesson_slug === lesson.slug && record.topic_id === lesson.topic_id;
  if (database.lesson_progress.length > before.lesson_progress.length + (replacementIndex < 0 ? 1 : 0)) rejectUnsupportedLessonContext();
  const lesson_progress = mergeLessonRecordSlots(baseline.lesson_progress, before.lesson_progress, database.lesson_progress,
    ownProgress, (_, next, index) => index === replacementIndex && selectedProgress(next),
    record => replacementIndex < 0 && selectedProgress(record));
  const topic = baseline.topics.find(record => record.id === lesson.topic_id);
  const skillIds = new Set(knowledgeComponentsForDatabase(baseline, lesson.grade, topic?.curriculum_track ?? defaultCurriculumTrack)
    .filter(record => record.topicId === lesson.topic_id).map(record => record.id));
  const ownsSkill = (record: AdaptiveSkillStateRecord) => record.user_id === input.userId;
  const previousSkillIds = new Set(before.adaptive_skill_state.map(record => record.skill_id));
  const addedSkillIds = new Set<string>();
  const adaptive_skill_state = mergeLessonRecordSlots(baseline.adaptive_skill_state, before.adaptive_skill_state,
    database.adaptive_skill_state, ownsSkill,
    (previous, next) => ownsSkill(next) && next.skill_id === previous.skill_id && skillIds.has(next.skill_id),
    record => {
      if (!ownsSkill(record) || !skillIds.has(record.skill_id) || previousSkillIds.has(record.skill_id) || addedSkillIds.has(record.skill_id)) return false;
      addedSkillIds.add(record.skill_id); return true;
    });
  const enrolledClasses = new Set(before.class_enrollments.map(record => record.class_id));
  const assignments = before.assignments.filter(record => record.status === "active" && record.content_type === "lesson"
    && enrolledClasses.has(record.class_id) && (!record.target_id
      || record.target_id === lesson.slug || record.target_id === lesson.topic_id));
  const writableSubmissionSlots = new Set(assignments.map(assignment => before.submissions.findIndex(record => record.assignment_id === assignment.id)));
  const submissions = mergeLessonRecordSlots(baseline.submissions, before.submissions, database.submissions,
    record => record.student_id === input.userId,
    (previous, next, index) => writableSubmissionSlots.has(index) && next.student_id === input.userId
      && next.id === previous.id && next.assignment_id === previous.assignment_id,
    () => false);
  if (!Array.isArray(database.adaptive_recommendation_cache)) rejectUnsupportedLessonContext();
  let cacheIndex = 0;
  const remainingOwnedCache = [...database.adaptive_recommendation_cache];
  const adaptive_recommendation_cache = baseline.adaptive_recommendation_cache.filter(record => {
    if (record.user_id !== input.userId) return true;
    const previous = before.adaptive_recommendation_cache[cacheIndex++];
    if (remainingOwnedCache.length && isDeepStrictEqual(previous, remainingOwnedCache[0])) {
      remainingOwnedCache.shift(); return true;
    }
    if (record.grade !== lesson.grade || (record.topic_id !== null && record.topic_id !== lesson.topic_id)) rejectUnsupportedLessonContext();
    return false;
  });
  if (remainingOwnedCache.length) rejectUnsupportedLessonContext();
  const sourceKey = `lesson-complete:${input.userId}:${lesson.slug}`.trim().replace(/\s+/g, "-").slice(0, 240);
  const reward_point_ledger = mergeLessonPrependedRecords(baseline.reward_point_ledger, before.reward_point_ledger,
    database.reward_point_ledger, record => record.student_id === input.userId && record.reason === "lesson-complete"
      && record.source_key === sourceKey && !baseline.reward_point_ledger.some(previous => previous.id === record.id || previous.source_key === record.source_key));
  const gamification_events = mergeLessonPrependedRecords(baseline.gamification_events, before.gamification_events,
    database.gamification_events, record => record.student_id === input.userId && record.source === "lesson-complete"
      && record.source_key === sourceKey && !baseline.gamification_events.some(previous => previous.id === record.id));
  return { ...baseline, lesson_progress, adaptive_skill_state, adaptive_recommendation_cache, submissions,
    reward_point_ledger, gamification_events };
}

function scopedPostgresLessonPayloadPatch(previous: postgres.JSONValue, next: postgres.JSONValue) {
  const before = previous as Record<string, postgres.JSONValue>, after = next as Record<string, postgres.JSONValue>;
  const allowed = new Set(["lesson_progress", "adaptive_skill_state", "adaptive_recommendation_cache", "submissions",
    "gamification_events", "reward_point_ledger", "attempts", "mistakes", "learning_events", "learning_event_clears", "visualization_events"]);
  if (!isDeepStrictEqual(Object.keys(before).sort(), Object.keys(after).sort())) rejectUnsupportedLessonContext();
  const patch: Record<string, postgres.JSONValue> = {};
  for (const [key, value] of Object.entries(after)) {
    if (isDeepStrictEqual(before[key], value)) continue;
    if (!allowed.has(key)) rejectUnsupportedLessonContext();
    patch[key] = value;
  }
  return patch;
}

function scopedLessonNormalizationMatches(previous: Database, normalized: Database) {
  if (!isDeepStrictEqual(Object.keys(previous).sort(), Object.keys(normalized).sort())) return false;
  // The full path normalizes rewards into seed order before reconciling hot
  // ledger IDs. Completion prepends new rewards, so these two global arrays
  // legitimately change again on the next save. Keep their full normalization
  // and synchronization while requiring every other canonical field to match.
  return isDeepStrictEqual({ ...previous,
    reward_point_ledger: normalized.reward_point_ledger,
    gamification_events: normalized.gamification_events
  }, normalized);
}

// Every INSERT or UPDATE gives a row a new xmin or ctid, so an equal value proves
// that no content row changed since this process compared all of them. It moves no
// content. A rewrite by maintenance only causes one more full comparison.
let verifiedLessonContentVersion: string | undefined;

async function postgresLessonContentIsVerified(sql: PostgresExecutor, database: Database) {
  const rows = await sql<Array<{ version: string }>>`
    /* postgres_lesson_content_row_versions */
    SELECT pg_catalog.jsonb_build_array(
      (SELECT pg_catalog.jsonb_build_array(pg_catalog.count(*), pg_catalog.sum(pg_catalog.hashtextextended(
        pg_catalog.concat_ws(':', xmin::pg_catalog.text, ctid::pg_catalog.text, id), 0))::pg_catalog.text) FROM public.projection_topics),
      (SELECT pg_catalog.jsonb_build_array(pg_catalog.count(*), pg_catalog.sum(pg_catalog.hashtextextended(
        pg_catalog.concat_ws(':', xmin::pg_catalog.text, ctid::pg_catalog.text, id), 0))::pg_catalog.text) FROM public.projection_questions)
    )::pg_catalog.text AS version
  `;
  const version = rows[0]?.version;
  if (rows.length !== 1 || !version) return false;
  if (version === verifiedLessonContentVersion) return true;
  if (!await postgresLessonContentProjectionsMatchByRecord(sql, database)) return false;
  verifiedLessonContentVersion = version;
  return true;
}

const lessonRewardCollections = ["reward_point_ledger", "gamification_events"] as const;

// Normalization reorders these two arrays and fills in optional fields of old
// records. An account save may not write other accounts' rows, so it puts their
// stored records back. That is possible only if normalization added or removed none.
function lessonRewardRecordsCanBeRestored(previous: Database, normalized: Database) {
  return lessonRewardCollections.every(key => {
    const before = new Set((previous[key] as Array<{ id: string }>).map(record => record.id));
    const after = new Set((normalized[key] as Array<{ id: string }>).map(record => record.id));
    return before.size === previous[key].length && after.size === normalized[key].length
      && before.size === after.size && [...before].every(id => after.has(id));
  });
}

function restoreOtherAccountsLessonRewards(database: Database, previous: Database, accountIds: string[]): Database {
  const accounts = new Set(accountIds);
  const restore = <T extends { id: string; student_id: string }>(records: T[], stored: T[]) => {
    const byId = new Map(stored.map(record => [record.id, record]));
    return records.map(record => {
      const original = byId.get(record.id);
      if (accounts.has(record.student_id) && (!original || accounts.has(original.student_id))) return record;
      if (!original) return rejectUnsupportedLessonContext();
      return original;
    });
  };
  return { ...database,
    reward_point_ledger: restore(database.reward_point_ledger, previous.reward_point_ledger),
    gamification_events: restore(database.gamification_events, previous.gamification_events)
  };
}

async function readScopedPostgresLessonContext(sql: PostgresExecutor, input: StudentActivityUpdateLessonProgressInput) {
  const scoped = await readScopedPostgresLessonBaseline(sql);
  const context = scoped && createScopedLessonContext(scoped.baseline, input);
  return context ? { original: scoped.original, content: scoped.content, context } : null;
}

// Always logged, without any account data: such a save blocks answers meanwhile.
function logCompleteLessonPath(reason: string) {
  console.info(`[lesson-save] complete path needed: ${reason}`);
}

// With `accountIds`, only those accounts' live activity is read.
async function readScopedPostgresLessonBaseline(sql: PostgresExecutor, accountIds?: string[]) {
  const accountOnly = accountIds !== undefined;
  const startedAt = Date.now();
  const fallback = (reason: string) => {
    logLessonPerf(`lesson-save(${accountOnly ? "account" : "full"}-fallback:${reason})`, startedAt);
    if (accountOnly) logCompleteLessonPath(reason);
    return null;
  };
  if (await hasAuthorityInstallation(sql)) return fallback("authority-compatibility");
  if (!postgresHotAuthTablesEnabled()) return fallback("hot-auth-disabled");
  const rows = await selectPostgresStateRows(sql, true);
  const raw = rows[0]?.payload;
  if (rows.length !== 1 || !hasCoreTables(raw) || !storedLessonContentIsEmpty(raw)) return fallback("stored-content");
  const content = normalizedSeedOnlyLessonContent();
  if (!postgresStorageSnapshotContractIsCompleteWithContent(raw, content)) return fallback("incomplete");
  const original = cloneLessonValue(raw) as unknown as postgres.JSONValue;
  const normalized = normalizeDatabase(raw, content);
  const normalizedSnapshot = cloneLessonValue(compactSeedOnlyLessonDatabase(normalized, content));
  if (!scopedLessonNormalizationMatches(original as unknown as Database, normalizedSnapshot)) return fallback("normalization");
  if (accountOnly && !lessonRewardRecordsCanBeRestored(original as unknown as Database, normalizedSnapshot)) return fallback("reward-normalization");
  // New tutor messages and usage live in their journals, and every reader merges
  // those. An account save leaves the stored copies alone, so they may lag behind.
  const journalDatabase = accountOnly ? normalized : overlayPostgresAiTutorJournals(normalized, rows[0]);
  if (!isDeepStrictEqual(journalDatabase.ai_tutor_messages, normalized.ai_tutor_messages)
    || !isDeepStrictEqual(journalDatabase.ai_tutor_usage, normalized.ai_tutor_usage)) return fallback("journal");
  const authenticated = await overlayPostgresHotAuthRowsIfEnabled(sql, journalDatabase);
  if (!isDeepStrictEqual(cloneLessonValue(compactSeedOnlyLessonDatabase(authenticated, content)), normalizedSnapshot)) return fallback("hot-auth-drift");
  const baseline = await overlayPostgresStudentActivity(sql, authenticated, { accountIds });
  if (!await (accountOnly ? postgresLessonContentIsVerified : postgresLessonContentProjectionsMatchByRecord)(sql, baseline)) return fallback("content-projection");
  // All fallback decisions above precede the callback. Complete global snapshots
  // alone reach synchronizers; the callback view is never a storage snapshot.
  logLessonPerf("lesson-save(scoped-context-ready)", startedAt);
  return { original, content, baseline };
}

function lessonProgressActorIsCurrent(user: UserRecord | undefined, input: StudentActivityUpdateLessonProgressInput) {
  return Boolean(user && user.role === "student" && user.disabled_at === null
    && (input.expectedSessionRevision === undefined || (
      Number.isSafeInteger(input.expectedSessionRevision) && input.expectedSessionRevision >= 1
      && user.session_revision === input.expectedSessionRevision
    )));
}

const lessonProgressActorRejected = Symbol("lesson-progress-actor-rejected");

// Admit only one lesson snapshot writer before taking a general-pool connection.
// A second writer waiting on the global SQL lock must not occupy the other
// connection while dashboards wait to read an acknowledged lesson.
let postgresLessonMutationQueue: Promise<void> = Promise.resolve();

function runPostgresLessonProgressTransaction<T>(operation: () => Promise<T>): Promise<T> {
  const run = postgresLessonMutationQueue.then(operation);
  postgresLessonMutationQueue = run.then(() => undefined, () => undefined);
  return run;
}

type AccountLessonSave = {
  input: StudentActivityUpdateLessonProgressInput;
  mutator: (database: Database) => Promise<LessonSummary | null>;
};

// A failure that belongs to particular saves, so the others may still succeed.
class AccountLessonSaveFault extends Error {
  constructor(readonly concerns: (save: AccountLessonSave) => boolean, readonly reason: unknown) {
    super("An account lesson save failed.");
  }
}

// PostgreSQL cannot store these characters in JSON. Such a save fails, so it must
// never share a write with another student's save.
function lessonSaveIsStorable(value: unknown): boolean {
  if (typeof value === "string") return !value.includes("\u0000") && !/[\uD800-\uDFFF]/u.test(value);
  if (!value || typeof value !== "object") return true;
  return Object.entries(value).every(([key, entry]) => lessonSaveIsStorable(key) && lessonSaveIsStorable(entry));
}

// A busy, stopping or lost database fails every save alike, so trying the saves of
// a group separately would only add waiting. These are SQLSTATE classes 08, 40, 53,
// 55, 57 and 58, and the client's own connection errors.
function postgresIsUnavailable(error: unknown) {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" && /^(?:(?:08|40|53|55|57|58)[0-9A-Z]{3}|CONNECT.*|E[A-Z]+)$/u.test(code);
}

// A lesson save waits only behind other complete snapshot writers, and holds no
// lock that answers need. Stay below the five-second statement timeout.
const accountLessonLockWaitMs = 4_000;
const maxAccountLessonSavesPerTransaction = 30;

// Saves lessons without reading or writing other accounts' activity, so it needs
// only the shared activity lock and answers keep saving meanwhile. Several saves
// share one snapshot write and commit or roll back together. Returns undefined,
// before any callback or write, when all of them need the complete path. One
// undefined result means that only that save needs it.
async function mutateAccountLessonProgress(saves: AccountLessonSave[]): Promise<Array<LessonSummary | null | undefined> | undefined> {
  // One lock order for every process, so two groups cannot deadlock.
  const accountIds = [...new Set(saves.map(save => save.input.userId))].sort();
  return getPostgresClient().begin(async (sql) => {
    await configurePostgresAccountWriteTransaction(sql);
    const storageCapability = await acquirePostgresStorageMutationCapability(
      sql as unknown as PostgresReadinessTransaction, currentPostgresStorageReadinessState(), accountLessonLockWaitMs
    );
    for (const accountId of accountIds) {
      try {
        await lockPostgresAccountData(sql, accountId);
      } catch (error) { throw new AccountLessonSaveFault(save => save.input.userId === accountId, error); }
    }
    if (await hasAuthorityInstallation(sql)) { logCompleteLessonPath("authority"); return undefined; }
    const actors = new Map((await sql<Array<{ id: string; role: string; disabled_at: string | null; session_revision: number }>>`
      SELECT id, role, disabled_at, session_revision FROM public.auth_users WHERE id = ANY(${accountIds}::text[])
    `).map(row => [row.id, row as unknown as UserRecord]));
    const current = saves.map(save => lessonProgressActorIsCurrent(actors.get(save.input.userId), save.input));
    if (!current.includes(true)) return saves.map(() => null);
    const scoped = await readScopedPostgresLessonBaseline(sql, accountIds);
    if (!scoped) return undefined;
    const results: Array<LessonSummary | null | undefined> = [];
    let merged = scoped.baseline;
    for (const [index, save] of saves.entries()) {
      if (!current[index]) { results.push(null); continue; }
      const context = createScopedLessonContext(merged, save.input);
      if (!context) { logCompleteLessonPath("lesson-not-found"); results.push(undefined); continue; }
      if (process.env.NODE_ENV === "test") scopedLessonContextObserverForIntegrationTest?.();
      try {
        results.push(await save.mutator(context.database));
        merged = mergeScopedLessonContext(context);
      } catch (error) { throw new AccountLessonSaveFault(candidate => candidate === save, error); }
    }
    if (results.every((result, index) => result === undefined || !current[index])) return results;
    const database = restoreOtherAccountsLessonRewards(merged, scoped.original as unknown as Database, accountIds);
    const serialized = JSON.stringify(compactSeedOnlyLessonDatabase(database, scoped.content));
    const expected = JSON.parse(serialized) as postgres.JSONValue;
    const patch = scopedPostgresLessonPayloadPatch(scoped.original, expected);
    await writePostgresDatabaseWith(sql, database, storageCapability, patch, scoped.content, { payload: expected, serialized }, accountIds);
    return results;
  });
}

// The complete path: it reads, normalizes and writes every account's records under
// the exclusive activity lock. Callers hold this process's turn in the queue.
async function completeLessonProgressSave({ input, mutator }: AccountLessonSave): Promise<LessonSummary | null> {
  await ensurePostgresStateTable();
  const committed = await getPostgresClient().begin(async (sql) => {
    await configurePostgresAccountWriteTransaction(sql);
    const storageCapability = await acquirePostgresStorageMutationCapability(
      sql as unknown as PostgresReadinessTransaction, currentPostgresStorageReadinessState()
    );
    await postgresStudentActivityExclusiveLockQuery(sql);
    await lockPostgresAccountData(sql, input.userId);
    if (await hasAuthorityInstallation(sql)) {
      const [account] = await sql<Array<{ generation: string; mode: string }>>`SELECT generation,mode FROM learner_authority.accounts WHERE user_id=${input.userId}`;
      if (!account || account.mode !== "legacy" || account.generation !== input.expectedAccountGeneration) throw new LearnerAuthorityError("authority-intent-stale", 409);
    }
    const actors = await sql<Array<{ role: string; disabled_at: string | null; session_revision: number }>>`
      SELECT role, disabled_at, session_revision FROM public.auth_users WHERE id = ${input.userId}
    `;
    if (actors.length !== 1 || !lessonProgressActorIsCurrent(actors[0] as UserRecord, input)) return null;
    const scoped = await readScopedPostgresLessonContext(sql, input);
    if (scoped) {
      if (process.env.NODE_ENV === "test") scopedLessonContextObserverForIntegrationTest?.();
      const updated = await mutator(scoped.context.database);
      const database = mergeScopedLessonContext(scoped.context);
      const serialized = JSON.stringify(compactSeedOnlyLessonDatabase(database, scoped.content));
      const expected = JSON.parse(serialized) as postgres.JSONValue;
      const patch = scopedPostgresLessonPayloadPatch(scoped.original, expected);
      await writePostgresDatabaseWith(sql, database, storageCapability, patch, scoped.content, { payload: expected, serialized });
      return updated;
    }
    let original: postgres.JSONValue = null;
    const database = await normalizeLockedPostgresState(sql, true, payload => {
      // Normalization intentionally retains some array references from raw
      // state. Capture before it can change or the callback can mutate them.
      original = JSON.parse(JSON.stringify(payload)) as postgres.JSONValue;
    });
    const contentBefore = postgresLessonContentSnapshot(database);
    const updated = await mutator(database);
    const expected = JSON.parse(JSON.stringify(postgresDatabasePayload(database))) as postgres.JSONValue;
    const patch = postgresLessonPayloadPatch(original, expected);
    const canPatch = postgresHotAuthTablesEnabled() && patch !== undefined
      && contentBefore === postgresLessonContentSnapshot(database)
      && await postgresLessonContentProjectionsMatchByRecord(sql, database);
    await writePostgresDatabaseWith(sql, database, storageCapability, canPatch ? patch : undefined);
    return updated;
  });
  // Keep admission until commit and cache retirement both settle.
  if (committed) clearStudentDashboardCacheForUser(input.userId);
  return committed;
}

type WaitingAccountLessonSave = AccountLessonSave & {
  resolve: (updated: LessonSummary | null) => void;
  reject: (error: unknown) => void;
};
const waitingAccountLessonSaves: WaitingAccountLessonSave[] = [];

// Settles every entry of one group within the caller's turn of the queue.
async function settleAccountLessonSaves(group: WaitingAccountLessonSave[]): Promise<void> {
  const settle = (entry: WaitingAccountLessonSave, updated: LessonSummary | null) => {
    if (updated) clearStudentDashboardCacheForUser(entry.input.userId);
    entry.resolve(updated);
  };
  const complete = async (entry: WaitingAccountLessonSave) => {
    try { entry.resolve(await completeLessonProgressSave(entry)); } catch (error) { entry.reject(error); }
  };
  while (group.length) {
    try {
      const results = await mutateAccountLessonProgress(group);
      if (!results) {
        // The complete path of one save usually repairs what this path could not
        // prove. Run it now, before any other save, then try the others again.
        await complete(group[0]);
        group = group.slice(1);
        continue;
      }
      const incomplete: WaitingAccountLessonSave[] = [];
      group.forEach((entry, index) => {
        const updated = results[index];
        if (updated === undefined) incomplete.push(entry); else settle(entry, updated);
      });
      for (const entry of incomplete) await complete(entry);
      return;
    } catch (error) {
      // The whole group rolled back.
      const fault = error instanceof AccountLessonSaveFault ? error : undefined;
      const failed = fault ? group.filter(entry => fault.concerns(entry)) : [];
      if (failed.length) {
        for (const entry of failed) entry.reject(fault!.reason);
        group = group.filter(entry => !failed.includes(entry));
      } else if (group.length === 1 || postgresIsUnavailable(error)) {
        for (const entry of group) entry.reject(fault ? fault.reason : error);
        return;
      } else {
        // The error does not say whose save caused it: halve the group to find it.
        const middle = Math.ceil(group.length / 2);
        await settleAccountLessonSaves(group.slice(0, middle));
        group = group.slice(middle);
      }
    }
  }
}

// Saves that arrive while another lesson save runs go together in the next one.
function saveAccountLessonProgress(save: AccountLessonSave): Promise<LessonSummary | null> {
  return new Promise((resolve, reject) => {
    waitingAccountLessonSaves.push({ ...save, resolve, reject });
    void runPostgresLessonProgressTransaction(async () => {
      const unstorable = waitingAccountLessonSaves.findIndex(entry => !lessonSaveIsStorable(entry.input));
      const size = unstorable < 0 ? maxAccountLessonSavesPerTransaction : Math.min(Math.max(unstorable, 1), maxAccountLessonSavesPerTransaction);
      await settleAccountLessonSaves(waitingAccountLessonSaves.splice(0, size));
    });
  });
}

async function mutateLessonProgressDatabase(
  input: StudentActivityUpdateLessonProgressInput,
  mutator: (database: Database) => Promise<LessonSummary | null>
) {
  if (storageProvider === "postgres") {
    await ensurePostgresStateTable();
    if (await hasAuthorityInstallation(getPostgresClient()) && await getLearnerAuthoritySaveIdentity(input.userId)) {
      const identity = input.authority;
      if (!identity) throw new LearnerAuthorityError("authority-intent-required", 409);
      const ids = [randomUUID(), randomUUID()];
      let compatibilityDatabase: Database | undefined;
      let compatibilityMerged: Database | undefined;
      let compatibilityCapability: PostgresStorageMutationCapability | undefined;
      const source = `lesson-complete:${input.userId}:${input.slug}`.trim().replace(/\s+/g, "-").slice(0, 240);
      const result = await runLearnerAuthorityTransaction(getPostgresClient(), {
        userId: input.userId, sessionRevision: input.expectedSessionRevision ?? 0,
        generation: identity.generation, resetEpoch: identity.resetEpoch, expiresAt: identity.expiresAt,
        publicationId: identity.publicationId, definitionEpoch: identity.definitionEpoch,
        operationId: identity.operationId, request: cloneLessonValue({ slug: input.slug, action: input.action,
          durationSeconds: input.durationSeconds, checklistState: input.checklistState, curriculumTrack: input.curriculumTrack,
          publicationId: identity.publicationId, definitionEpoch: identity.definitionEpoch }),
        content: currentLearnerAuthorityContent(), resources: [`source:${source}`,
          `id:gamification_events:gamification-event-${ids[0]}`, `id:reward_point_ledger:reward-ledger-${ids[1]}`]
      }, async context => {
        const baseline = compatibilityDatabase ?? { ...context.shared, ...context.content, ...context.state } as unknown as Database;
        const profile = baseline.student_profiles.find(record => record.user_id === input.userId);
        if (!profile || !isDeepStrictEqual(profileForRecord(profile), curriculumProfileForScope(input.curriculumTrack))) {
          throw new LearnerAuthorityError("authority-actor-scope-changed", 409);
        }
        baseline.reward_point_ledger = [...baseline.reward_point_ledger,
          ...(!compatibilityDatabase ? context.claims.filter(claim => claim.component === "reward_point_ledger"
            && (claim.owner !== input.userId || claim.generation !== context.generation)).map(claim => claim.record) : [])] as RewardPointLedgerRecord[];
        const scoped = createScopedLessonContext(baseline, input);
        if (!scoped) return null;
        const updated = await lessonAuthorityIds.run([...ids], () => mutator(scoped.database));
        const merged = mergeScopedLessonContext(scoped);
        compatibilityMerged = merged;
        Object.assign(context.state, extractLearnerAuthorityState(cloneLessonValue(merged) as unknown as Record<string, unknown>, input.userId));
        return cloneLessonValue(updated);
      }, independentLearnerWritesEnabled() ? undefined : {
        prepare: async sql => {
          compatibilityCapability = await acquirePostgresStorageMutationCapability(sql as unknown as PostgresReadinessTransaction, currentPostgresStorageReadinessState());
          await postgresStudentActivityExclusiveLockQuery(sql);
          compatibilityDatabase = await readPostgresDatabaseFrom(sql, true);
        },
        write: async sql => {
          if (!compatibilityMerged || !compatibilityCapability) throw new LearnerAuthorityError("authority-compatibility-unavailable");
          await writePostgresDatabaseWith(sql, compatibilityMerged, compatibilityCapability);
        }
      });
      if (result) clearStudentDashboardCacheForUser(input.userId);
      return result;
    }
  }
  let result: LessonSummary | null;
  if (storageProvider !== "postgres") {
    try {
      result = await mutateDatabase(database => {
        if (!lessonProgressActorIsCurrent(database.users.find(user => user.id === input.userId), input)) {
          throw lessonProgressActorRejected;
        }
        return mutator(database);
      });
    } catch (error) {
      if (error === lessonProgressActorRejected) return null;
      throw error;
    }
  } else {
    return saveAccountLessonProgress({ input, mutator });
  }
  // Invalidation inside the callback precedes commit. Also retire any old
  // snapshot cached during that window before acknowledging any lesson action.
  if (result) clearStudentDashboardCacheForUser(input.userId);
  return result;
}

// Snapshot capability always precedes the account lock. Hot-only writers take
// the account lock and never acquire the snapshot capability afterwards.
async function mutatePostgresAccountData<T>(
  userId: string,
  mutator: (database: Database, sql: PostgresExecutor) => T | Promise<T>
) {
  await ensurePostgresStateTable();
  return getPostgresClient().begin("isolation level read committed", async (sql) => {
    await configurePostgresAccountWriteTransaction(sql);
    const { database, storageCapability } = await readPostgresDatabaseForMutation(sql, true, true);
    await lockPostgresAccountData(sql, userId);
    const actor = await validateMutationActor(database, sql);
    const result = await mutator(database, sql);
    validateMutationDeadline(actor);
    databaseIndexCache.delete(database);
    await writePostgresDatabaseWith(sql, database, storageCapability);
    validateMutationDeadline(actor);
    return result;
  });
}

type TeacherNoticeEmailOutboxMutation<T> = {
  result: T;
  noticeIds: string[];
  noEligibleResult?: T;
  commitWithoutEligibleRows?: boolean;
};

type TeacherNoticeEmailOutboxMutationResult<T> = {
  result: T;
  outbox: {
    queued: number;
    reused: number;
    recovered: number;
    skipped: number;
  };
};

const teacherNoticeEmailOutboxStatuses = new Set([
  "pending",
  "leased",
  "retryable",
  "provider-accepted",
  "blocked",
  "dead-letter"
]);

function teacherNoticeEmailOutboxTimestamp(value: unknown, label: string) {
  if (value instanceof Date && Number.isFinite(value.getTime())) return value.toISOString();
  if (isTeacherNoticeEmailOutboxRfc3339Timestamp(value)) return value;
  throw new Error(`Teacher notice email outbox contains an invalid ${label}.`);
}

function teacherNoticeEmailOutboxNullableString(value: unknown, label: string) {
  if (value === null) return null;
  if (typeof value === "string") return value;
  throw new Error(`Teacher notice email outbox contains an invalid ${label}.`);
}

function teacherNoticeEmailOutboxNullableTimestamp(value: unknown, label: string) {
  return value === null ? null : teacherNoticeEmailOutboxTimestamp(value, label);
}

function teacherNoticeEmailOutboxRowFromStorage(value: unknown): TeacherNoticeEmailOutboxRow {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Teacher notice email outbox contains an invalid row.");
  }
  const row = value as Record<string, unknown>;
  const requiredStrings = [
    "id", "notice_id", "recipient_fingerprint", "queued_by_fingerprint",
    "durable_delivery_key", "content_revision"
  ] as const;
  for (const key of requiredStrings) {
    if (typeof row[key] !== "string" || !row[key]) {
      throw new Error(`Teacher notice email outbox contains an invalid ${key}.`);
    }
  }
  if (row.locale !== null && row.locale !== "en" && row.locale !== "zh-Hant" && row.locale !== "zh-Hans") {
    throw new Error("Teacher notice email outbox contains an invalid locale.");
  }
  if (typeof row.status !== "string" || !teacherNoticeEmailOutboxStatuses.has(row.status)) {
    throw new Error("Teacher notice email outbox contains an invalid status.");
  }
  const attemptCount = row.attempt_count;
  if (typeof attemptCount !== "number" || !Number.isInteger(attemptCount) || attemptCount < 0) {
    throw new Error("Teacher notice email outbox contains an invalid attempt count.");
  }
  const completedAt = teacherNoticeEmailOutboxNullableTimestamp(row.completed_at, "completion time");
  const leaseExpiresAt = teacherNoticeEmailOutboxNullableTimestamp(row.lease_expires_at, "lease expiry");
  const id = row.id as string;
  const noticeId = row.notice_id as string;
  const recipientId = teacherNoticeEmailOutboxNullableString(row.recipient_id, "recipient identifier");
  const studentId = teacherNoticeEmailOutboxNullableString(row.student_id, "student identifier");
  const guardianId = teacherNoticeEmailOutboxNullableString(row.guardian_id, "guardian identifier");
  const teacherId = teacherNoticeEmailOutboxNullableString(row.teacher_id, "teacher identifier");
  const queuedById = teacherNoticeEmailOutboxNullableString(row.queued_by_id, "queue actor identifier");
  const classId = teacherNoticeEmailOutboxNullableString(row.class_id, "class identifier");
  const email = teacherNoticeEmailOutboxNullableString(row.email, "email");
  const locale = row.locale;
  const durableDeliveryKey = row.durable_delivery_key as string;
  const contentRevision = row.content_revision as string;
  const parsed: TeacherNoticeEmailOutboxRow = {
    id,
    notice_id: noticeId,
    recipient_id: recipientId,
    recipient_fingerprint: row.recipient_fingerprint as string,
    student_id: studentId,
    guardian_id: guardianId,
    teacher_id: teacherId,
    queued_by_id: queuedById,
    queued_by_fingerprint: row.queued_by_fingerprint as string,
    class_id: classId,
    email,
    locale,
    durable_delivery_key: durableDeliveryKey,
    content_revision: contentRevision,
    status: row.status as TeacherNoticeEmailOutboxRow["status"],
    attempt_count: attemptCount as number,
    first_enqueued_at: teacherNoticeEmailOutboxTimestamp(row.first_enqueued_at, "first enqueue time"),
    next_attempt_at: teacherNoticeEmailOutboxTimestamp(row.next_attempt_at, "next attempt time"),
    lease_token: teacherNoticeEmailOutboxNullableString(row.lease_token, "lease token"),
    lease_expires_at: leaseExpiresAt,
    provider_message_id: teacherNoticeEmailOutboxNullableString(row.provider_message_id, "provider message identifier"),
    last_error_code: teacherNoticeEmailOutboxNullableString(row.last_error_code, "error code"),
    last_http_status: row.last_http_status === null || typeof row.last_http_status === "number"
      ? row.last_http_status
      : Number.NaN,
    completed_at: completedAt,
    created_at: teacherNoticeEmailOutboxTimestamp(row.created_at, "creation time"),
    updated_at: teacherNoticeEmailOutboxTimestamp(row.updated_at, "update time"),
    pii_expires_at: teacherNoticeEmailOutboxNullableTimestamp(row.pii_expires_at, "PII expiry"),
    pii_purged_at: teacherNoticeEmailOutboxNullableTimestamp(row.pii_purged_at, "PII purge time"),
    tombstone_expires_at: teacherNoticeEmailOutboxNullableTimestamp(row.tombstone_expires_at, "tombstone expiry"),
    delivery: recipientId && email && locale
      ? { recipientId, email, locale, durableDeliveryKey, contentRevision }
      : null
  };
  if (!validateTeacherNoticeEmailOutboxRow(parsed)) {
    throw new Error("Teacher notice email outbox contains an invalid state combination.");
  }
  return parsed;
}

function attestTeacherNoticeEmailOutboxRow(
  actual: TeacherNoticeEmailOutboxRow,
  expected: TeacherNoticeEmailOutboxRow
) {
  const immutableMatches =
    actual.id === expected.id &&
    actual.notice_id === expected.notice_id &&
    actual.recipient_fingerprint === expected.recipient_fingerprint &&
    actual.queued_by_fingerprint === expected.queued_by_fingerprint &&
    actual.durable_delivery_key === expected.durable_delivery_key &&
    actual.content_revision === expected.content_revision;
  const retainedPiiMatches = actual.pii_purged_at !== null || (
    actual.recipient_id === expected.recipient_id &&
    actual.student_id === expected.student_id &&
    actual.guardian_id === expected.guardian_id &&
    actual.teacher_id === expected.teacher_id &&
    actual.queued_by_id === expected.queued_by_id &&
    actual.class_id === expected.class_id &&
    actual.email === expected.email &&
    actual.locale === expected.locale
  );
  if (!immutableMatches || !retainedPiiMatches) {
    throw new Error("Teacher notice email outbox contains a conflicting immutable row.");
  }
}

function teacherNoticeEmailOutboxInsertValues(row: TeacherNoticeEmailOutboxRow) {
  return [
    row.id, row.notice_id, row.recipient_id, row.recipient_fingerprint, row.student_id, row.guardian_id,
    row.teacher_id, row.queued_by_id, row.queued_by_fingerprint, row.class_id, row.email, row.locale,
    row.durable_delivery_key, row.content_revision, row.status,
    row.attempt_count, row.first_enqueued_at, row.next_attempt_at, row.lease_token,
    row.lease_expires_at, row.provider_message_id, row.last_error_code, row.last_http_status,
    row.completed_at, row.created_at, row.updated_at, row.pii_expires_at, row.pii_purged_at,
    row.tombstone_expires_at
  ] as const;
}

function insertTeacherNoticeEmailOutboxRowsSqlite(
  storage: DatabaseSync,
  rows: TeacherNoticeEmailOutboxRow[]
) {
  let queued = 0;
  let reused = 0;
  let recovered = 0;
  const insert = storage.prepare(`
    INSERT INTO teacher_notice_email_outbox (
      id, notice_id, recipient_id, recipient_fingerprint, student_id, guardian_id, teacher_id,
      queued_by_id, queued_by_fingerprint, class_id, email, locale,
      durable_delivery_key, content_revision, status, attempt_count, first_enqueued_at,
      next_attempt_at, lease_token, lease_expires_at, provider_message_id, last_error_code,
      last_http_status, completed_at, created_at, updated_at, pii_expires_at, pii_purged_at,
      tombstone_expires_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (notice_id, recipient_fingerprint, content_revision) DO NOTHING
  `);
  const read = storage.prepare(`
    SELECT * FROM teacher_notice_email_outbox
    WHERE notice_id = ? AND recipient_fingerprint = ? AND content_revision = ?
  `);
  for (const row of rows) {
    if (!validateTeacherNoticeEmailOutboxRow(row)) {
      throw new Error("Teacher notice email outbox refused an invalid row.");
    }
    const inserted = insert.run(...teacherNoticeEmailOutboxInsertValues(row));
    if (Number(inserted.changes) === 1) queued += 1;
    let persisted = teacherNoticeEmailOutboxRowFromStorage(
      read.get(row.notice_id, row.recipient_fingerprint, row.content_revision)
    );
    attestTeacherNoticeEmailOutboxRow(persisted, row);
    if (Number(inserted.changes) !== 1) {
      const recovery = resolveTeacherNoticeEmailOutboxRecovery({ row: persisted, now: row.first_enqueued_at });
      if (recovery.recover) {
        const reset = storage.prepare(`
          UPDATE teacher_notice_email_outbox
          SET status = 'pending',
              completed_at = NULL,
              pii_expires_at = NULL,
              pii_purged_at = NULL,
              tombstone_expires_at = NULL,
              updated_at = ?
          WHERE id = ?
            AND status = 'blocked'
            AND provider_message_id IS NULL
            AND last_error_code = ?
        `).run(
          row.updated_at,
          persisted.id,
          persisted.last_error_code
        );
        if (Number(reset.changes) !== 1) {
          throw new Error("Teacher notice email outbox recovery could not be atomically attested.");
        }
        persisted = teacherNoticeEmailOutboxRowFromStorage(
          read.get(row.notice_id, row.recipient_fingerprint, row.content_revision)
        );
        attestTeacherNoticeEmailOutboxRow(persisted, row);
        recovered += 1;
      } else {
        reused += 1;
      }
    }
  }
  return { queued, reused, recovered };
}

async function insertTeacherNoticeEmailOutboxRowsPostgres(
  sql: PostgresExecutor,
  rows: TeacherNoticeEmailOutboxRow[]
) {
  let queued = 0;
  let reused = 0;
  let recovered = 0;
  for (const row of rows) {
    if (!validateTeacherNoticeEmailOutboxRow(row)) {
      throw new Error("Teacher notice email outbox refused an invalid row.");
    }
    const inserted = await sql<Array<{ id: string }>>`
      INSERT INTO public.teacher_notice_email_outbox (
        id, notice_id, recipient_id, recipient_fingerprint, student_id, guardian_id, teacher_id,
        queued_by_id, queued_by_fingerprint, class_id, email, locale,
        durable_delivery_key, content_revision, status, attempt_count, first_enqueued_at,
        next_attempt_at, lease_token, lease_expires_at, provider_message_id, last_error_code,
        last_http_status, completed_at, created_at, updated_at, pii_expires_at, pii_purged_at,
        tombstone_expires_at
      ) VALUES (
        ${row.id}, ${row.notice_id}, ${row.recipient_id}, ${row.recipient_fingerprint}, ${row.student_id},
        ${row.guardian_id}, ${row.teacher_id}, ${row.queued_by_id}, ${row.queued_by_fingerprint},
        ${row.class_id}, ${row.email}, ${row.locale}, ${row.durable_delivery_key},
        ${row.content_revision}, ${row.status}, ${row.attempt_count}, ${row.first_enqueued_at},
        ${row.next_attempt_at}, ${row.lease_token}, ${row.lease_expires_at}, ${row.provider_message_id},
        ${row.last_error_code}, ${row.last_http_status}, ${row.completed_at}, ${row.created_at}, ${row.updated_at},
        ${row.pii_expires_at}, ${row.pii_purged_at}, ${row.tombstone_expires_at}
      )
      ON CONFLICT (notice_id, recipient_fingerprint, content_revision) DO NOTHING
      RETURNING id
    `;
    if (inserted.length === 1) queued += 1;
    const persistedRows = await sql<Array<Record<string, unknown>>>`
      SELECT * FROM public.teacher_notice_email_outbox
      WHERE notice_id = ${row.notice_id}
        AND recipient_fingerprint = ${row.recipient_fingerprint}
        AND content_revision = ${row.content_revision}
      FOR UPDATE
    `;
    if (persistedRows.length !== 1) {
      throw new Error("Teacher notice email outbox row could not be uniquely attested.");
    }
    const persisted = teacherNoticeEmailOutboxRowFromStorage(persistedRows[0]);
    attestTeacherNoticeEmailOutboxRow(persisted, row);
    if (inserted.length !== 1) {
      const recovery = resolveTeacherNoticeEmailOutboxRecovery({ row: persisted, now: row.first_enqueued_at });
      if (recovery.recover) {
        const recoveredRows = await sql<Array<{ id: string }>>`
          UPDATE public.teacher_notice_email_outbox
          SET status = 'pending',
              completed_at = NULL,
              pii_expires_at = NULL,
              pii_purged_at = NULL,
              tombstone_expires_at = NULL,
              updated_at = ${row.updated_at}
          WHERE id = ${persisted.id}
            AND status = 'blocked'
            AND provider_message_id IS NULL
            AND last_error_code = ${persisted.last_error_code}
          RETURNING id
        `;
        if (recoveredRows.length !== 1) {
          throw new Error("Teacher notice email outbox recovery could not be atomically attested.");
        }
        recovered += 1;
      } else {
        reused += 1;
      }
    }
  }
  return { queued, reused, recovered };
}

function prepareTeacherNoticeEmailOutboxRows<T>(
  database: Database,
  teacherId: string,
  mutation: TeacherNoticeEmailOutboxMutation<T>,
  now: string
) {
  const rows: TeacherNoticeEmailOutboxRow[] = [];
  let skipped = 0;
  for (const noticeId of Array.from(new Set(mutation.noticeIds))) {
    const publication = prepareTeacherNoticeEmailPublication({
      database,
      teacherId,
      noticeId,
      now
    });
    if (publication.status === "not-found") {
      throw new Error("Teacher notice email publication authorization changed before commit.");
    }
    rows.push(...publication.rows);
    skipped += publication.skipped;
  }
  return { rows, skipped, noEligible: mutation.noticeIds.length > 0 && rows.length === 0 };
}

async function mutateDatabaseWithTeacherNoticeEmailOutbox<T>(
  teacherId: string,
  mutator: (database: Database) => TeacherNoticeEmailOutboxMutation<T> | Promise<TeacherNoticeEmailOutboxMutation<T>>
): Promise<TeacherNoticeEmailOutboxMutationResult<T>> {
  if (storageProvider === "postgres") {
    await ensurePostgresStateTable();
    const transactionTimeouts = postgresMutationTransactionTimeouts();
    return getPostgresClient().begin(async (sql) => runTeacherNoticeEmailOutboxPostgresPublicationTransaction(
      sql,
      {
        lockTimeout: `${transactionTimeouts.lockTimeoutMs}ms`,
        statementTimeout: `${transactionTimeouts.statementTimeoutMs}ms`,
        idleTransactionTimeout: `${transactionTimeouts.statementTimeoutMs}ms`
      },
      async (sql, storageCapability) => {
        // A no-recipient result must commit no source writes or callback edits.
        // The final full writer performs synchronization only when publishing.
        const database = await normalizeLockedPostgresState(sql, true);
        const actor = await validateMutationActor(database, sql);
        const mutation = await mutator(database);
        validateMutationDeadline(actor);
        const prepared = prepareTeacherNoticeEmailOutboxRows(database, teacherId, mutation, new Date().toISOString());
        if (prepared.noEligible && !mutation.commitWithoutEligibleRows) {
          if (mutation.noEligibleResult === undefined) {
            throw new Error("Teacher notice email publication has no eligible family recipients.");
          }
          return {
            result: mutation.noEligibleResult,
            outbox: { queued: 0, reused: 0, recovered: 0, skipped: prepared.skipped }
          };
        }
        databaseIndexCache.delete(database);
        await writePostgresDatabaseWith(sql, database, storageCapability);
        if (process.env.NODE_ENV === "test") {
          await __userStoreTeacherNoticeEmailOutboxPostgresTestHooks
            .beforePublicationOutboxDml?.();
        }
        const inserted = await insertTeacherNoticeEmailOutboxRowsPostgres(sql, prepared.rows);
        if (process.env.NODE_ENV === "test") {
          await __userStoreTeacherNoticeEmailOutboxPostgresTestHooks
            .failAfterPublicationOutboxInsert?.();
        }
        validateMutationDeadline(actor);
        return { result: mutation.result, outbox: { ...inserted, skipped: prepared.skipped } };
      }
    ));
  }

  const run = mutationQueue.then(async () => {
    clearSqliteReadCache();
    try {
      const committed = await withSqliteImmediateTransaction(async (storage) => {
        const latest = readNormalizedSqliteState(storage);
        const database = latest?.database ?? await readLegacyDatabase() ?? createInitialDatabase();
        const mutation = await mutator(database);
        const prepared = prepareTeacherNoticeEmailOutboxRows(database, teacherId, mutation, new Date().toISOString());
        if (prepared.noEligible && !mutation.commitWithoutEligibleRows) {
          if (mutation.noEligibleResult === undefined) {
            throw new Error("Teacher notice email publication has no eligible family recipients.");
          }
          return {
            database: latest?.database ?? database,
            metadata: latest?.metadata ?? null,
            result: mutation.noEligibleResult,
            outbox: { queued: 0, reused: 0, recovered: 0, skipped: prepared.skipped },
            skippedWrite: true
          };
        }
        databaseIndexCache.delete(database);
        const metadata = writeSqliteDatabaseWithConnection(storage, database);
        const inserted = insertTeacherNoticeEmailOutboxRowsSqlite(storage, prepared.rows);
        return {
          database,
          metadata,
          result: mutation.result,
          outbox: { ...inserted, skipped: prepared.skipped },
          skippedWrite: false
        };
      });
      if (!committed.skippedWrite && committed.metadata) {
        cacheSqliteDatabase(committed.database, committed.metadata);
      }
      return { result: committed.result, outbox: committed.outbox };
    } catch (error) {
      clearSqliteReadCache();
      throw error;
    }
  });
  mutationQueue = run.then(() => undefined, () => undefined);
  return run;
}

async function queueTeacherNoticeEmail({
  teacherId,
  noticeId
}: {
  teacherId: string;
  noticeId: string;
}): Promise<
  | { status: "queued"; queued: number; reused: number; recovered: number; skipped: number }
  | { status: "no-eligible"; skipped: number }
  | { status: "not-found" }
> {
  type QueueResult = { status: "queued" } | { status: "no-eligible" } | { status: "not-found" };
  const publication = await mutateDatabaseWithTeacherNoticeEmailOutbox<QueueResult>(
    teacherId,
    (database) => {
      const teachers = database.users.filter((candidate) => candidate.id === teacherId);
      const notices = database.teacher_notices.filter((candidate) => candidate.id === noticeId);
      if (teachers.length > 1 || notices.length > 1) {
        throw new Error("Teacher notice email publication contains a conflicting business identifier.");
      }
      const teacher = teachers[0];
      const notice = notices[0];
      if (
        !teacher || teacher.role !== "teacher" || teacher.disabled_at !== null ||
        !notice
      ) {
        return { result: { status: "not-found" as const }, noticeIds: [] };
      }
      const classes = database.teacher_classes.filter((candidate) => candidate.id === notice.class_id);
      if (classes.length > 1) {
        throw new Error("Teacher notice email publication contains a conflicting class identifier.");
      }
      if (!classes[0] || !teacherCanMutateOperationsClassFromTeacherOpsOperations(database, teacher, notice.class_id)) {
        return { result: { status: "not-found" as const }, noticeIds: [] };
      }
      return {
        result: { status: "queued" as const },
        noEligibleResult: { status: "no-eligible" as const },
        noticeIds: [noticeId]
      };
    }
  );
  if (publication.result.status === "not-found") return publication.result;
  if (publication.result.status === "no-eligible") {
    return { status: "no-eligible", skipped: publication.outbox.skipped };
  }
  return { status: "queued" as const, ...publication.outbox };
}

async function postgresTeacherNoticeEmailClaimDatabase(
  sql: PostgresExecutor,
  row: TeacherNoticeEmailOutboxRow
) {
  const scopeRows = await sql<Array<{ global_ids_unique: boolean; scoped_payload: unknown }>>`
    SELECT
      pg_catalog.jsonb_build_object(
        'users', COALESCE((
          SELECT pg_catalog.jsonb_agg(user_record)
          FROM pg_catalog.jsonb_array_elements(app_state.payload->'users') AS user_items(user_record)
          WHERE user_record->>'id' IN (${row.teacher_id}, ${row.queued_by_id}, ${row.student_id}, ${row.guardian_id})
            OR user_record->>'id' IN (
              SELECT class_record->>'teacher_id'
              FROM pg_catalog.jsonb_array_elements(app_state.payload->'teacher_classes') AS authority_classes(class_record)
              WHERE class_record->>'id' = ${row.class_id}
              UNION
              SELECT collaborator_record->>'teacher_id'
              FROM pg_catalog.jsonb_array_elements(app_state.payload->'teacher_class_collaborators') AS authority_collaborators(collaborator_record)
              WHERE collaborator_record->>'class_id' = ${row.class_id}
                AND collaborator_record->>'role' = 'co-teacher'
                AND collaborator_record->>'status' = 'active'
              UNION
              SELECT membership_record->>'user_id'
              FROM pg_catalog.jsonb_array_elements(app_state.payload->'school_memberships') AS authority_memberships(membership_record)
              WHERE membership_record->>'class_id' = ${row.class_id}
                AND membership_record->>'role' IN ('teacher', 'admin')
            )
        ), '[]'::pg_catalog.jsonb),
        'user_settings', COALESCE((
          SELECT pg_catalog.jsonb_agg(setting_record)
          FROM pg_catalog.jsonb_array_elements(app_state.payload->'user_settings') AS setting_items(setting_record)
          WHERE setting_record->>'user_id' = ${row.guardian_id}
        ), '[]'::pg_catalog.jsonb),
        'teacher_classes', COALESCE((
          SELECT pg_catalog.jsonb_agg(class_record)
          FROM pg_catalog.jsonb_array_elements(app_state.payload->'teacher_classes') AS class_items(class_record)
          WHERE class_record->>'id' = ${row.class_id}
        ), '[]'::pg_catalog.jsonb),
        'teacher_class_collaborators', COALESCE((
          SELECT pg_catalog.jsonb_agg(collaborator_record)
          FROM pg_catalog.jsonb_array_elements(app_state.payload->'teacher_class_collaborators') AS collaborator_items(collaborator_record)
          WHERE collaborator_record->>'class_id' = ${row.class_id}
        ), '[]'::pg_catalog.jsonb),
        'school_memberships', COALESCE((
          SELECT pg_catalog.jsonb_agg(membership_record)
          FROM pg_catalog.jsonb_array_elements(app_state.payload->'school_memberships') AS membership_items(membership_record)
          WHERE membership_record->>'class_id' = ${row.class_id}
        ), '[]'::pg_catalog.jsonb),
        'class_enrollments', COALESCE((
          SELECT pg_catalog.jsonb_agg(enrollment_record)
          FROM pg_catalog.jsonb_array_elements(app_state.payload->'class_enrollments') AS enrollment_items(enrollment_record)
          WHERE enrollment_record->>'class_id' = ${row.class_id}
            AND enrollment_record->>'student_id' = ${row.student_id}
        ), '[]'::pg_catalog.jsonb),
        'guardian_links', COALESCE((
          SELECT pg_catalog.jsonb_agg(link_record)
          FROM pg_catalog.jsonb_array_elements(app_state.payload->'guardian_links') AS link_items(link_record)
          WHERE link_record->>'parent_id' = ${row.guardian_id}
            AND link_record->>'student_id' = ${row.student_id}
        ), '[]'::pg_catalog.jsonb),
        'teacher_notices', COALESCE((
          SELECT pg_catalog.jsonb_agg(notice_record)
          FROM pg_catalog.jsonb_array_elements(app_state.payload->'teacher_notices') AS notice_items(notice_record)
          WHERE notice_record->>'id' = ${row.notice_id}
        ), '[]'::pg_catalog.jsonb),
        'teacher_notice_recipients', COALESCE((
          SELECT pg_catalog.jsonb_agg(recipient_record)
          FROM pg_catalog.jsonb_array_elements(app_state.payload->'teacher_notice_recipients') AS recipient_items(recipient_record)
          WHERE recipient_record->>'id' = ${row.recipient_id}
            OR (
              recipient_record->>'notice_id' = ${row.notice_id}
              AND recipient_record->>'student_id' = ${row.student_id}
              AND recipient_record->>'guardian_id' = ${row.guardian_id}
            )
        ), '[]'::pg_catalog.jsonb)
      ) AS scoped_payload,
      (
        (SELECT COALESCE(pg_catalog.bool_and(item_id IS NOT NULL AND item_id <> ''), TRUE)
            AND pg_catalog.count(*) = pg_catalog.count(DISTINCT item_id)
          FROM (SELECT user_record->>'id' AS item_id
            FROM pg_catalog.jsonb_array_elements(app_state.payload->'users') AS u(user_record)) AS user_ids)
        AND (SELECT COALESCE(pg_catalog.bool_and(item_id IS NOT NULL AND item_id <> ''), TRUE)
            AND pg_catalog.count(*) = pg_catalog.count(DISTINCT item_id)
          FROM (SELECT class_record->>'id' AS item_id
            FROM pg_catalog.jsonb_array_elements(app_state.payload->'teacher_classes') AS c(class_record)) AS class_ids)
        AND (SELECT COALESCE(pg_catalog.bool_and(item_id IS NOT NULL AND item_id <> ''), TRUE)
            AND pg_catalog.count(*) = pg_catalog.count(DISTINCT item_id)
          FROM (SELECT collaborator_record->>'id' AS item_id
            FROM pg_catalog.jsonb_array_elements(app_state.payload->'teacher_class_collaborators') AS c(collaborator_record)) AS collaborator_ids)
        AND (SELECT COALESCE(pg_catalog.bool_and(item_id IS NOT NULL AND item_id <> ''), TRUE)
            AND pg_catalog.count(*) = pg_catalog.count(DISTINCT item_id)
          FROM (SELECT membership_record->>'id' AS item_id
            FROM pg_catalog.jsonb_array_elements(app_state.payload->'school_memberships') AS m(membership_record)) AS membership_ids)
        AND (SELECT COALESCE(pg_catalog.bool_and(item_id IS NOT NULL AND item_id <> ''), TRUE)
            AND pg_catalog.count(*) = pg_catalog.count(DISTINCT item_id)
          FROM (SELECT enrollment_record->>'id' AS item_id
            FROM pg_catalog.jsonb_array_elements(app_state.payload->'class_enrollments') AS e(enrollment_record)) AS enrollment_ids)
        AND (SELECT COALESCE(pg_catalog.bool_and(item_id IS NOT NULL AND item_id <> ''), TRUE)
            AND pg_catalog.count(*) = pg_catalog.count(DISTINCT item_id)
          FROM (SELECT link_record->>'id' AS item_id
            FROM pg_catalog.jsonb_array_elements(app_state.payload->'guardian_links') AS g(link_record)) AS guardian_link_ids)
        AND (SELECT COALESCE(pg_catalog.bool_and(item_id IS NOT NULL AND item_id <> ''), TRUE)
            AND pg_catalog.count(*) = pg_catalog.count(DISTINCT item_id)
          FROM (SELECT notice_record->>'id' AS item_id
            FROM pg_catalog.jsonb_array_elements(app_state.payload->'teacher_notices') AS n(notice_record)) AS notice_ids)
        AND (SELECT COALESCE(pg_catalog.bool_and(item_id IS NOT NULL AND item_id <> ''), TRUE)
            AND pg_catalog.count(*) = pg_catalog.count(DISTINCT item_id)
          FROM (SELECT recipient_record->>'id' AS item_id
            FROM pg_catalog.jsonb_array_elements(app_state.payload->'teacher_notice_recipients') AS r(recipient_record)) AS recipient_ids)
      ) AS global_ids_unique
    FROM public.app_state AS app_state
    WHERE id = ${stateRecordId}
  `;
  const scoped = scopeRows[0];
  if (scoped?.global_ids_unique !== true) return null;
  const payload = parseStoredStatePayload(scoped.scoped_payload);
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return null;
  return payload as Parameters<typeof validateTeacherNoticeEmailOutboxClaim>[0]["database"];
}

type TeacherNoticeEmailOutboxPostgresClaimOperationWrapper<Sql> = <T>(
  sql: Sql,
  operation: () => Promise<T>
) => Promise<T>;

async function runTeacherNoticeEmailOutboxPostgresClaimOperationWithTestWrapper<Sql, T>({
  environment,
  sql,
  wrapper,
  operation,
  reattest
}: {
  environment: { NODE_ENV?: string };
  sql: Sql;
  wrapper: TeacherNoticeEmailOutboxPostgresClaimOperationWrapper<Sql> | null;
  operation: () => Promise<T>;
  reattest: (sql: Sql) => Promise<boolean>;
}): Promise<T> {
  if (environment.NODE_ENV !== "test" || !wrapper) return operation();

  type OperationOutcome =
    | { status: "fulfilled"; value: T }
    | { status: "rejected"; error: unknown };

  let invocationCount = 0;
  let closed = false;
  let contractError: Error | null = null;
  let operationOutcomePromise: Promise<OperationOutcome> | null = null;

  const rejectContract = () => {
    contractError ??= new Error(
      "Teacher notice email outbox claim test wrapper must invoke its operation exactly once."
    );
    const rejected = Promise.reject<T>(contractError);
    void rejected.catch(() => undefined);
    return rejected;
  };

  const runOperation = () => {
    invocationCount += 1;
    if (closed || operationOutcomePromise) {
      return rejectContract();
    }

    // Defer invocation by one microtask so the observed outcome is installed
    // before a synchronous throw can escape from a test operation.
    const startedOperation = Promise.resolve().then(operation);
    operationOutcomePromise = startedOperation.then(
      (value): OperationOutcome => ({ status: "fulfilled", value }),
      (error): OperationOutcome => ({ status: "rejected", error })
    );
    return startedOperation;
  };

  let wrapperRejected = false;
  let wrapperError: unknown;
  try {
    await wrapper(sql, runOperation);
  } catch (error) {
    wrapperRejected = true;
    wrapperError = error;
  }
  closed = true;

  if (invocationCount !== 1) {
    contractError ??= new Error(
      "Teacher notice email outbox claim test wrapper must invoke its operation exactly once."
    );
  }
  // TypeScript does not model assignments made through the wrapper callback,
  // so take an explicitly widened snapshot after that callback has settled.
  const observedOperationOutcomePromise = operationOutcomePromise as Promise<OperationOutcome> | null;
  const operationOutcome = observedOperationOutcomePromise
    ? await observedOperationOutcomePromise
    : null;

  if (operationOutcome && operationOutcome.status === "rejected") throw operationOutcome.error;
  if (wrapperRejected && !observedOperationOutcomePromise) throw wrapperError;
  if (contractError) throw contractError;
  if (wrapperRejected) throw wrapperError;
  if (!operationOutcome || operationOutcome.status !== "fulfilled") {
    throw new Error("Teacher notice email outbox claim test wrapper must invoke its operation exactly once.");
  }
  if (!await reattest(sql)) {
    throw new Error("Teacher notice email outbox PostgreSQL schema could not be re-attested.");
  }
  return operationOutcome.value;
}

async function withTeacherNoticeEmailOutboxPostgresDeadline<T>(
  deadline: TeacherNoticeEmailOutboxDeadline,
  preserveClaimReserve: boolean,
  operation: (sql: postgres.TransactionSql) => Promise<T>,
  {
    providerMessageId = null,
    storageCapabilityRequired = false
  }: {
    providerMessageId?: string | null;
    storageCapabilityRequired?: boolean;
  } = {}
): Promise<T> {
  if (!postgresUrl) {
    throw new Error("POSTGRES_URL is required when HK_MATH_STORAGE_PROVIDER=postgres.");
  }
  const statementTimeoutMs = teacherNoticeEmailOutboxDeadlineStatementTimeoutMs(
    deadline,
    preserveClaimReserve
  );
  if (statementTimeoutMs <= 0) throw new TeacherNoticeEmailOutboxDeadlineError();
  const closeTimeoutSeconds = Math.max(0.01, Math.min(5, statementTimeoutMs / 1_000));
  const lane = postgres(postgresUrl, {
    max: 1,
    connect_timeout: closeTimeoutSeconds,
    idle_timeout: Math.max(1, Math.ceil(closeTimeoutSeconds)),
    prepare: false
  });
  const storageCapabilityTimeouts = storageCapabilityRequired && process.env.NODE_ENV === "test"
    ? postgresMutationTransactionTimeouts()
    : {
        lockTimeoutMs: productionPostgresMutationLockTimeoutMs,
        statementTimeoutMs: productionPostgresMutationStatementTimeoutMs
      };
  const usesExtendedTestTimeouts =
    storageCapabilityRequired &&
    process.env.NODE_ENV === "test" &&
    statementTimeoutMs === productionPostgresMutationStatementTimeoutMs &&
    (
      storageCapabilityTimeouts.lockTimeoutMs !== productionPostgresMutationLockTimeoutMs ||
      storageCapabilityTimeouts.statementTimeoutMs !== productionPostgresMutationStatementTimeoutMs
    );
  const lockTimeout = `${usesExtendedTestTimeouts
    ? storageCapabilityTimeouts.lockTimeoutMs
    : Math.min(productionPostgresMutationLockTimeoutMs, statementTimeoutMs)}ms`;
  const statementTimeout = `${usesExtendedTestTimeouts
    ? storageCapabilityTimeouts.statementTimeoutMs
    : statementTimeoutMs}ms`;
  try {
    return (await lane.begin(async (sql) => {
      const transactionSettings = {
        lockTimeout,
        statementTimeout,
        idleTransactionTimeout: statementTimeout
      };
      const deadlineBoundOperation = async (transactionSql: postgres.TransactionSql) => {
        const result = await operation(transactionSql);
        const withinDeadline = preserveClaimReserve
          ? teacherNoticeEmailOutboxDeadlineHasClaimReserve(deadline)
          : teacherNoticeEmailOutboxDeadlineHasAnyTime(deadline);
        if (!withinDeadline) throw new TeacherNoticeEmailOutboxDeadlineError();
        return result;
      };
      if (storageCapabilityRequired) {
        if (providerMessageId) {
          throw new Error("Teacher notice email outbox storage claim cannot bind a provider mapping.");
        }
        return runTeacherNoticeEmailOutboxPostgresPublicationTransaction(
          sql,
          transactionSettings,
          async (transactionSql) => runTeacherNoticeEmailOutboxPostgresClaimOperationWithTestWrapper({
            environment: process.env,
            sql: transactionSql,
            wrapper: __userStoreTeacherNoticeEmailOutboxPostgresTestHooks.claimOperationWrapper,
            operation: () => deadlineBoundOperation(transactionSql),
            reattest: (reattestSql) => hasTeacherNoticeEmailOutboxPostgresSchema(reattestSql, {
              lockTimeout,
              statementTimeout,
              transactionConfigured: true
            })
          }),
          "claim"
        );
      }
      return runTeacherNoticeEmailOutboxPostgresAttestedTransaction(
        sql,
        transactionSettings,
        deadlineBoundOperation,
        providerMessageId
      );
    })) as T;
  } finally {
    await lane.end({ timeout: closeTimeoutSeconds });
  }
}

export const __userStoreTeacherNoticeEmailOutboxPostgresTestHooks = {
  migrateSchema: migrateTeacherNoticeEmailOutboxPostgresSchema,
  attestSchema: preflightTeacherNoticeEmailOutboxPostgresSchema,
  failAfterPublicationOutboxInsert: null as null | (() => void | Promise<void>),
  beforePublicationOutboxDml: null as null | (() => void | Promise<void>),
  beforeStorageRelationLock: null as null | ((
    kind: "publication" | "claim",
    backendPid: number
  ) => void | Promise<void>),
  afterStorageCapability: null as null | ((
    kind: "publication" | "claim",
    backendPid: number
  ) => void | Promise<void>),
  claimOperationWrapper: null as null | TeacherNoticeEmailOutboxPostgresClaimOperationWrapper<
    postgres.TransactionSql
  >,
  runClaimOperationWrapperContractProbe: runTeacherNoticeEmailOutboxPostgresClaimOperationWithTestWrapper,
  async queueNoticeEmailForAtomicityProbe({
    teacherId,
    noticeId
  }: {
    teacherId: string;
    noticeId: string;
  }) {
    if (process.env.NODE_ENV !== "test" || storageProvider !== "postgres") {
      throw new Error("Teacher notice email outbox atomicity probe is unavailable.");
    }
    return queueTeacherNoticeEmail({ teacherId, noticeId });
  },
  async claimNextForLockOrderProbe() {
    if (process.env.NODE_ENV !== "test" || storageProvider !== "postgres") {
      throw new Error("Teacher notice email outbox claim lock-order probe is unavailable.");
    }
    const startedAt = performance.now();
    return claimTeacherNoticeEmailOutboxItem(new Date().toISOString(), {
      deadlineAtMs: startedAt + 50_000,
      claimReserveMs: 0,
      monotonicNow: () => performance.now()
    });
  },
  async runLegacyTerminalMaintenanceLockOrderProbe({
    noticeId,
    onTerminalTupleLocked
  }: {
    noticeId: string;
    onTerminalTupleLocked: (backendPid: number) => Promise<void>;
  }) {
    if (
      process.env.NODE_ENV !== "test" ||
      storageProvider !== "postgres" ||
      !isTeacherNoticeEmailOutboxIdentifier(noticeId) ||
      typeof onTerminalTupleLocked !== "function"
    ) {
      throw new Error("Teacher notice email outbox legacy lock-order probe is unavailable.");
    }
    const startedAt = performance.now();
    const transactionTimeouts = postgresMutationTransactionTimeouts();
    return withTeacherNoticeEmailOutboxPostgresDeadline({
      deadlineAtMs: startedAt + 50_000,
      claimReserveMs: 0,
      monotonicNow: () => performance.now()
    }, false, async (sql) => {
      await configureTeacherNoticeEmailOutboxPostgresTransaction(sql, {
        lockTimeout: `${transactionTimeouts.lockTimeoutMs}ms`,
        statementTimeout: `${transactionTimeouts.statementTimeoutMs}ms`,
        idleTransactionTimeout: `${transactionTimeouts.statementTimeoutMs}ms`
      });
      const purgedRows = await sql<Array<{ id: string }>>`
        UPDATE public.teacher_notice_email_outbox
        SET recipient_id = NULL, student_id = NULL, guardian_id = NULL, teacher_id = NULL,
            queued_by_id = NULL, class_id = NULL, email = NULL, locale = NULL,
            pii_purged_at = pg_catalog.clock_timestamp(), updated_at = pg_catalog.clock_timestamp()
        WHERE notice_id = ${noticeId}
          AND status IN ('provider-accepted', 'blocked', 'dead-letter')
          AND pii_purged_at IS NULL
          AND pii_expires_at <= pg_catalog.clock_timestamp()
          AND tombstone_expires_at > pg_catalog.clock_timestamp()
        RETURNING id
      `;
      if (purgedRows.length !== 1 || !isTeacherNoticeEmailOutboxIdentifier(purgedRows[0]?.id)) {
        throw new Error("Teacher notice email outbox legacy probe could not lock the terminal tuple.");
      }
      const backendRows = await sql<Array<{ backend_pid: number }>>`
        SELECT pg_catalog.pg_backend_pid()::pg_catalog.int4 AS backend_pid
      `;
      const backendPid = backendRows[0]?.backend_pid;
      if (!Number.isInteger(backendPid) || backendPid <= 0) {
        throw new Error("Teacher notice email outbox legacy probe backend identity is unavailable.");
      }
      await onTerminalTupleLocked(backendPid);
      await sql`SET LOCAL lock_timeout = '250ms'`;
      const stateRows = await sql<Array<{ id: string }>>`
        SELECT app_state.id
        FROM public.app_state AS app_state
        WHERE app_state.id = ${stateRecordId}
          AND app_state.tenant_id = ${stateTenantId}
          AND app_state.state_kind = ${stateKind}
          AND app_state.schema_version = ${schemaVersion}
        FOR UPDATE OF app_state
      `;
      if (stateRows.length !== 1 || stateRows[0]?.id !== stateRecordId) {
        throw new Error("Teacher notice email outbox legacy probe storage row is unavailable.");
      }
      return true;
    });
  },
  async runAlterTableBarrierProbe({
    onLocked
  }: {
    onLocked: () => Promise<void>;
  }) {
    if (process.env.NODE_ENV !== "test" || typeof onLocked !== "function") {
      throw new Error("Teacher notice email outbox ALTER TABLE barrier probe is unavailable.");
    }
    const startedAt = performance.now();
    return withTeacherNoticeEmailOutboxPostgresDeadline({
      deadlineAtMs: startedAt + 5_000,
      claimReserveMs: 0,
      monotonicNow: () => performance.now()
    }, false, async (sql) => {
      await sql`
        UPDATE public.teacher_notice_email_outbox
        SET updated_at = updated_at
        WHERE FALSE
      `;
      await onLocked();
      return true;
    });
  },
  async runProviderMappingBarrierProbe({
    providerMessageId,
    onLocked
  }: {
    providerMessageId: string;
    onLocked: () => Promise<void>;
  }) {
    if (
      process.env.NODE_ENV !== "test" ||
      !isTeacherNoticeEmailOutboxProviderMessageId(providerMessageId) ||
      typeof onLocked !== "function"
    ) {
      throw new Error("Teacher notice email outbox provider mapping barrier probe is unavailable.");
    }
    const startedAt = performance.now();
    return withTeacherNoticeEmailOutboxPostgresDeadline({
      deadlineAtMs: startedAt + 5_000,
      claimReserveMs: 0,
      monotonicNow: () => performance.now()
    }, false, async (sql) => {
      await sql`
        UPDATE public.teacher_notice_email_outbox
        SET updated_at = updated_at
        WHERE FALSE
      `;
      await onLocked();
      return true;
    }, { providerMessageId });
  },
  async runDeadlineRollbackProbe({
    probeId,
    budgetMs,
    pauseMs
  }: {
    probeId: string;
    budgetMs: number;
    pauseMs: number;
  }) {
    if (
      process.env.NODE_ENV !== "test" ||
      !isTeacherNoticeEmailOutboxIdentifier(probeId) ||
      !Number.isInteger(budgetMs) || budgetMs < 10 || budgetMs > 5_000 ||
      !Number.isInteger(pauseMs) || pauseMs < 1 || pauseMs > 10_000
    ) {
      throw new Error("Teacher notice email outbox deadline probe is unavailable.");
    }
    const startedAt = performance.now();
    return withTeacherNoticeEmailOutboxPostgresDeadline({
      deadlineAtMs: startedAt + budgetMs,
      claimReserveMs: 0,
      monotonicNow: () => performance.now()
    }, false, async (sql) => {
      await sql`
        INSERT INTO public.teacher_notice_email_outbox_deadline_probe (id, phase)
        VALUES (${probeId}, 'started')
      `;
      await sql`SELECT pg_catalog.pg_sleep(${pauseMs / 1_000})`;
      await sql`
        UPDATE public.teacher_notice_email_outbox_deadline_probe
        SET phase = 'committed'
        WHERE id = ${probeId}
      `;
      return true;
    });
  }
};

async function claimTeacherNoticeEmailOutboxItem(
  now: string,
  deadline: TeacherNoticeEmailOutboxDeadline
): Promise<TeacherNoticeEmailOutboxClaim | null> {
  if (!isTeacherNoticeEmailOutboxRfc3339Timestamp(now)) {
    throw new Error("Teacher notice email outbox claim time is invalid.");
  }
  if (!teacherNoticeEmailOutboxDeadlineHasClaimReserve(deadline)) return null;
  if (storageProvider === "postgres") {
    return withTeacherNoticeEmailOutboxPostgresDeadline(deadline, true, async (sql) => {
      if (!teacherNoticeEmailOutboxDeadlineHasClaimReserve(deadline)) return null;
      const lockedState = await sql<Array<{ locked: boolean }>>`
        /* teacher_notice_email_outbox_claim_authority_shape */
        SELECT TRUE AS locked
        FROM public.app_state AS app_state
        WHERE id = ${stateRecordId}
          AND tenant_id = ${stateTenantId}
          AND state_kind = ${stateKind}
          AND schema_version = ${schemaVersion}
          AND pg_catalog.jsonb_typeof(payload) = 'object'
          AND pg_catalog.jsonb_typeof(payload->'users') = 'array'
          AND pg_catalog.jsonb_typeof(payload->'user_settings') = 'array'
          AND pg_catalog.jsonb_typeof(payload->'teacher_classes') = 'array'
          AND pg_catalog.jsonb_typeof(payload->'teacher_class_collaborators') = 'array'
          AND pg_catalog.jsonb_typeof(payload->'school_memberships') = 'array'
          AND pg_catalog.jsonb_typeof(payload->'class_enrollments') = 'array'
          AND pg_catalog.jsonb_typeof(payload->'guardian_links') = 'array'
          AND pg_catalog.jsonb_typeof(payload->'teacher_notices') = 'array'
          AND pg_catalog.jsonb_typeof(payload->'teacher_notice_recipients') = 'array'
        FOR UPDATE OF app_state
      `;
      if (lockedState[0]?.locked !== true) {
        throw new Error("Teacher notice email outbox authority snapshot is unavailable.");
      }
      if (!teacherNoticeEmailOutboxDeadlineHasClaimReserve(deadline)) return null;
      await sql`
        DELETE FROM public.teacher_notice_email_outbox
        WHERE status IN ('provider-accepted', 'blocked', 'dead-letter')
          AND tombstone_expires_at <= pg_catalog.clock_timestamp()
      `;
      await sql`
        UPDATE public.teacher_notice_email_outbox
        SET recipient_id = NULL, student_id = NULL, guardian_id = NULL, teacher_id = NULL,
            queued_by_id = NULL, class_id = NULL, email = NULL, locale = NULL,
            pii_purged_at = pg_catalog.clock_timestamp(), updated_at = pg_catalog.clock_timestamp()
        WHERE status IN ('provider-accepted', 'blocked', 'dead-letter')
          AND pii_purged_at IS NULL
          AND pii_expires_at <= pg_catalog.clock_timestamp()
          AND tombstone_expires_at > pg_catalog.clock_timestamp()
      `;
      if (!teacherNoticeEmailOutboxDeadlineHasClaimReserve(deadline)) return null;
      let remainingQuarantine = teacherNoticeEmailOutboxInvalidQuarantineLimit;
      const invalidExpiredLeaseRows = await sql<Array<{ id: string }>>`
        WITH invalid_expired_leases AS (
          SELECT id
          FROM public.teacher_notice_email_outbox
          WHERE status = 'leased' AND lease_expires_at <= pg_catalog.clock_timestamp()
            AND (
              lease_token IS NULL OR lease_token = '' OR lease_expires_at IS NULL
              OR provider_message_id IS NOT NULL OR completed_at IS NOT NULL
            )
          ORDER BY first_enqueued_at, id
          FOR UPDATE SKIP LOCKED
          LIMIT ${remainingQuarantine}
        )
        UPDATE public.teacher_notice_email_outbox AS outbox
        SET status = 'dead-letter', last_error_code = 'quarantined-invalid-row',
            completed_at = COALESCE(outbox.completed_at, pg_catalog.clock_timestamp()),
            lease_token = NULL, lease_expires_at = NULL, updated_at = pg_catalog.clock_timestamp(),
            pii_expires_at = pg_catalog.clock_timestamp() + pg_catalog.make_interval(secs => ${teacherNoticeEmailOutboxPiiRetentionMs / 1_000}),
            pii_purged_at = NULL,
            tombstone_expires_at = pg_catalog.clock_timestamp() + pg_catalog.make_interval(secs => ${teacherNoticeEmailOutboxTombstoneRetentionMs / 1_000})
        WHERE outbox.id IN (SELECT id FROM invalid_expired_leases)
        RETURNING outbox.id
      `;
      remainingQuarantine -= invalidExpiredLeaseRows.length;
      if (!teacherNoticeEmailOutboxDeadlineHasClaimReserve(deadline)) return null;
      await sql`
        WITH healthy_expired_leases AS (
          SELECT id
          FROM public.teacher_notice_email_outbox
          WHERE status = 'leased' AND lease_expires_at <= pg_catalog.clock_timestamp()
            AND lease_token IS NOT NULL AND lease_token <> ''
            AND provider_message_id IS NULL AND completed_at IS NULL
          ORDER BY first_enqueued_at, id
          FOR UPDATE SKIP LOCKED
          LIMIT ${teacherNoticeEmailOutboxInvalidQuarantineLimit}
        )
        UPDATE public.teacher_notice_email_outbox AS outbox
        SET status = CASE
              WHEN attempt_count >= ${teacherNoticeEmailOutboxMaxAttempts} OR first_enqueued_at <= pg_catalog.clock_timestamp() - pg_catalog.make_interval(secs => ${teacherNoticeEmailOutboxCutoffMs / 1_000})
                THEN 'dead-letter'
              ELSE 'retryable'
            END,
            next_attempt_at = CASE
              WHEN attempt_count >= ${teacherNoticeEmailOutboxMaxAttempts} OR first_enqueued_at <= pg_catalog.clock_timestamp() - pg_catalog.make_interval(secs => ${teacherNoticeEmailOutboxCutoffMs / 1_000})
                THEN next_attempt_at
              ELSE pg_catalog.clock_timestamp()
            END,
            last_error_code = CASE
              WHEN attempt_count >= ${teacherNoticeEmailOutboxMaxAttempts} OR first_enqueued_at <= pg_catalog.clock_timestamp() - pg_catalog.make_interval(secs => ${teacherNoticeEmailOutboxCutoffMs / 1_000})
                THEN 'delivery-window-expired'
              ELSE 'lease-expired'
            END,
            completed_at = CASE
              WHEN attempt_count >= ${teacherNoticeEmailOutboxMaxAttempts} OR first_enqueued_at <= pg_catalog.clock_timestamp() - pg_catalog.make_interval(secs => ${teacherNoticeEmailOutboxCutoffMs / 1_000})
                THEN pg_catalog.clock_timestamp()
              ELSE NULL
            END,
            pii_expires_at = CASE
              WHEN attempt_count >= ${teacherNoticeEmailOutboxMaxAttempts} OR first_enqueued_at <= pg_catalog.clock_timestamp() - pg_catalog.make_interval(secs => ${teacherNoticeEmailOutboxCutoffMs / 1_000})
                THEN pg_catalog.clock_timestamp() + pg_catalog.make_interval(secs => ${teacherNoticeEmailOutboxPiiRetentionMs / 1_000})
              ELSE NULL
            END,
            pii_purged_at = NULL,
            tombstone_expires_at = CASE
              WHEN attempt_count >= ${teacherNoticeEmailOutboxMaxAttempts} OR first_enqueued_at <= pg_catalog.clock_timestamp() - pg_catalog.make_interval(secs => ${teacherNoticeEmailOutboxCutoffMs / 1_000})
                THEN pg_catalog.clock_timestamp() + pg_catalog.make_interval(secs => ${teacherNoticeEmailOutboxTombstoneRetentionMs / 1_000})
              ELSE NULL
            END,
            lease_token = NULL,
            lease_expires_at = NULL,
            updated_at = pg_catalog.clock_timestamp()
        WHERE outbox.id IN (SELECT id FROM healthy_expired_leases)
      `;
      if (!teacherNoticeEmailOutboxDeadlineHasClaimReserve(deadline)) return null;
      const invalidDeliveryWindowRows = await sql<Array<{ id: string }>>`
        WITH invalid_delivery_window AS (
          SELECT id
          FROM public.teacher_notice_email_outbox
          WHERE status IN ('pending', 'retryable')
            AND (attempt_count >= ${teacherNoticeEmailOutboxMaxAttempts}
              OR first_enqueued_at <= pg_catalog.clock_timestamp() - pg_catalog.make_interval(secs => ${teacherNoticeEmailOutboxCutoffMs / 1_000}))
            AND (
              lease_token IS NOT NULL OR lease_expires_at IS NOT NULL
              OR provider_message_id IS NOT NULL OR completed_at IS NOT NULL
            )
          ORDER BY first_enqueued_at, id
          FOR UPDATE SKIP LOCKED
          LIMIT ${remainingQuarantine}
        )
        UPDATE public.teacher_notice_email_outbox AS outbox
        SET status = 'dead-letter', last_error_code = 'quarantined-invalid-row',
            completed_at = COALESCE(outbox.completed_at, pg_catalog.clock_timestamp()),
            lease_token = NULL, lease_expires_at = NULL, updated_at = pg_catalog.clock_timestamp(),
            pii_expires_at = pg_catalog.clock_timestamp() + pg_catalog.make_interval(secs => ${teacherNoticeEmailOutboxPiiRetentionMs / 1_000}),
            pii_purged_at = NULL,
            tombstone_expires_at = pg_catalog.clock_timestamp() + pg_catalog.make_interval(secs => ${teacherNoticeEmailOutboxTombstoneRetentionMs / 1_000})
        WHERE outbox.id IN (SELECT id FROM invalid_delivery_window)
        RETURNING outbox.id
      `;
      remainingQuarantine -= invalidDeliveryWindowRows.length;
      if (!teacherNoticeEmailOutboxDeadlineHasClaimReserve(deadline)) return null;
      await sql`
        WITH healthy_delivery_window AS (
          SELECT id
          FROM public.teacher_notice_email_outbox
          WHERE status IN ('pending', 'retryable')
            AND (attempt_count >= ${teacherNoticeEmailOutboxMaxAttempts}
              OR first_enqueued_at <= pg_catalog.clock_timestamp() - pg_catalog.make_interval(secs => ${teacherNoticeEmailOutboxCutoffMs / 1_000}))
            AND lease_token IS NULL AND lease_expires_at IS NULL
            AND provider_message_id IS NULL AND completed_at IS NULL
          ORDER BY first_enqueued_at, id
          FOR UPDATE SKIP LOCKED
          LIMIT ${teacherNoticeEmailOutboxInvalidQuarantineLimit}
        )
        UPDATE public.teacher_notice_email_outbox AS outbox
        SET status = 'dead-letter', last_error_code = 'delivery-window-expired',
            completed_at = COALESCE(outbox.completed_at, pg_catalog.clock_timestamp()), updated_at = pg_catalog.clock_timestamp(),
            pii_expires_at = pg_catalog.clock_timestamp() + pg_catalog.make_interval(secs => ${teacherNoticeEmailOutboxPiiRetentionMs / 1_000}),
            pii_purged_at = NULL,
            tombstone_expires_at = pg_catalog.clock_timestamp() + pg_catalog.make_interval(secs => ${teacherNoticeEmailOutboxTombstoneRetentionMs / 1_000})
        WHERE outbox.id IN (SELECT id FROM healthy_delivery_window)
      `;
      if (!teacherNoticeEmailOutboxDeadlineHasClaimReserve(deadline)) return null;
      for (let skipped = 0; skipped < remainingQuarantine; skipped += 1) {
        if (!teacherNoticeEmailOutboxDeadlineHasClaimReserve(deadline)) return null;
        const candidateRows = await sql<Array<Record<string, unknown>>>`
          SELECT * FROM public.teacher_notice_email_outbox
          WHERE status IN ('pending', 'retryable')
            AND next_attempt_at <= pg_catalog.clock_timestamp()
          ORDER BY first_enqueued_at, id
          FOR UPDATE SKIP LOCKED
          LIMIT 1
        `;
        if (!teacherNoticeEmailOutboxDeadlineHasClaimReserve(deadline)) return null;
        if (!candidateRows[0]) return null;
        let row: TeacherNoticeEmailOutboxRow;
        try {
          row = teacherNoticeEmailOutboxRowFromStorage(candidateRows[0]);
        } catch {
          const candidateId = candidateRows[0]?.id;
          if (!isTeacherNoticeEmailOutboxIdentifier(candidateId)) {
            throw new Error("Teacher notice email outbox contains an unaddressable invalid row.");
          }
          await sql`
            UPDATE public.teacher_notice_email_outbox
            SET status = 'dead-letter', last_error_code = 'quarantined-invalid-row', completed_at = COALESCE(completed_at, pg_catalog.clock_timestamp()),
                lease_token = NULL, lease_expires_at = NULL, updated_at = pg_catalog.clock_timestamp(),
                pii_expires_at = pg_catalog.clock_timestamp() + pg_catalog.make_interval(secs => ${teacherNoticeEmailOutboxPiiRetentionMs / 1_000}),
                pii_purged_at = NULL,
                tombstone_expires_at = pg_catalog.clock_timestamp() + pg_catalog.make_interval(secs => ${teacherNoticeEmailOutboxTombstoneRetentionMs / 1_000})
            WHERE id = ${candidateId} AND status IN ('pending', 'retryable')
          `;
          if (!teacherNoticeEmailOutboxDeadlineHasClaimReserve(deadline)) return null;
          continue;
        }
        if (!teacherNoticeEmailOutboxDeadlineHasClaimReserve(deadline)) return null;
        const scopedDatabase = await postgresTeacherNoticeEmailClaimDatabase(sql, row);
        if (!teacherNoticeEmailOutboxDeadlineHasClaimReserve(deadline)) return null;
        if (!scopedDatabase || !validateTeacherNoticeEmailOutboxClaim({ database: scopedDatabase, row })) {
          await sql`
            UPDATE public.teacher_notice_email_outbox
            SET status = 'dead-letter', last_error_code = 'authorization-changed', completed_at = pg_catalog.clock_timestamp(),
                lease_token = NULL, lease_expires_at = NULL, updated_at = pg_catalog.clock_timestamp(),
                pii_expires_at = pg_catalog.clock_timestamp() + pg_catalog.make_interval(secs => ${teacherNoticeEmailOutboxPiiRetentionMs / 1_000}),
                pii_purged_at = NULL,
                tombstone_expires_at = pg_catalog.clock_timestamp() + pg_catalog.make_interval(secs => ${teacherNoticeEmailOutboxTombstoneRetentionMs / 1_000})
            WHERE id = ${row.id} AND status IN ('pending', 'retryable')
          `;
          if (!teacherNoticeEmailOutboxDeadlineHasClaimReserve(deadline)) return null;
          continue;
        }
        if (row.status !== "pending" && row.status !== "retryable") {
          throw new Error("Teacher notice email outbox claim status changed unexpectedly.");
        }
        if (!teacherNoticeEmailOutboxDeadlineHasClaimReserve(deadline)) return null;
        const leaseToken = randomUUID();
        const leasedRows = await sql<Array<Record<string, unknown>>>`
          UPDATE public.teacher_notice_email_outbox
          SET status = 'leased', attempt_count = attempt_count + 1, lease_token = ${leaseToken},
              lease_expires_at = pg_catalog.clock_timestamp() + pg_catalog.make_interval(secs => ${teacherNoticeEmailOutboxLeaseMs / 1_000}),
              updated_at = pg_catalog.clock_timestamp()
          WHERE id = ${row.id} AND status IN ('pending', 'retryable')
          RETURNING *
        `;
        if (leasedRows.length !== 1) continue;
        const leased = teacherNoticeEmailOutboxRowFromStorage(leasedRows[0]);
        if (!leased.delivery) {
          throw new Error("Teacher notice email outbox leased row has no deliverable recipient.");
        }
        return {
          id: leased.id,
          leaseToken,
          attempt_count: leased.attempt_count,
          first_enqueued_at: leased.first_enqueued_at,
          previousStatus: row.status,
          previousAttemptCount: row.attempt_count,
          previousNextAttemptAt: row.next_attempt_at,
          delivery: leased.delivery
        };
      }
      return null;
    }, { storageCapabilityRequired: true });
  }

  const cutoffAt = new Date(Date.parse(now) - teacherNoticeEmailOutboxCutoffMs).toISOString();
  const terminalRetention = teacherNoticeEmailOutboxTerminalRetention(now);
  if (!teacherNoticeEmailOutboxDeadlineHasClaimReserve(deadline)) return null;
  return withSqliteImmediateTransaction((storage) => {
    if (!teacherNoticeEmailOutboxDeadlineHasClaimReserve(deadline)) return null;
    const latest = readNormalizedSqliteState(storage);
    if (!latest) throw new Error("Teacher notice email outbox authority snapshot is unavailable.");
    if (!teacherNoticeEmailOutboxDeadlineHasClaimReserve(deadline)) return null;
    storage.prepare(`
      DELETE FROM teacher_notice_email_outbox
      WHERE status IN ('provider-accepted', 'blocked', 'dead-letter')
        AND tombstone_expires_at <= ?
    `).run(now);
    storage.prepare(`
      UPDATE teacher_notice_email_outbox
      SET recipient_id = NULL, student_id = NULL, guardian_id = NULL, teacher_id = NULL,
          queued_by_id = NULL, class_id = NULL, email = NULL, locale = NULL,
          pii_purged_at = ?, updated_at = ?
      WHERE status IN ('provider-accepted', 'blocked', 'dead-letter')
        AND pii_purged_at IS NULL
        AND pii_expires_at <= ?
        AND tombstone_expires_at > ?
    `).run(now, now, now, now);
    if (!teacherNoticeEmailOutboxDeadlineHasClaimReserve(deadline)) return null;
    let remainingQuarantine = teacherNoticeEmailOutboxInvalidQuarantineLimit;
    const invalidExpiredLeaseResult = storage.prepare(`
      UPDATE teacher_notice_email_outbox
      SET status = 'dead-letter', last_error_code = 'quarantined-invalid-row',
          completed_at = COALESCE(completed_at, ?), lease_token = NULL,
          lease_expires_at = NULL, updated_at = ?, pii_expires_at = ?, pii_purged_at = NULL,
          tombstone_expires_at = ?
      WHERE rowid IN (
        SELECT rowid FROM teacher_notice_email_outbox
        WHERE status = 'leased' AND lease_expires_at <= ?
          AND (
            lease_token IS NULL OR lease_token = '' OR lease_expires_at IS NULL
            OR provider_message_id IS NOT NULL OR completed_at IS NOT NULL
          )
        ORDER BY first_enqueued_at, id LIMIT ?
      )
    `).run(now, now, terminalRetention.pii_expires_at, terminalRetention.tombstone_expires_at, now, remainingQuarantine);
    remainingQuarantine -= Number(invalidExpiredLeaseResult.changes);
    if (!teacherNoticeEmailOutboxDeadlineHasClaimReserve(deadline)) return null;
    storage.prepare(`
      UPDATE teacher_notice_email_outbox
      SET status = CASE WHEN attempt_count >= ? OR first_enqueued_at <= ? THEN 'dead-letter' ELSE 'retryable' END,
          next_attempt_at = CASE WHEN attempt_count >= ? OR first_enqueued_at <= ? THEN next_attempt_at ELSE ? END,
          last_error_code = CASE WHEN attempt_count >= ? OR first_enqueued_at <= ? THEN 'delivery-window-expired' ELSE 'lease-expired' END,
          completed_at = CASE WHEN attempt_count >= ? OR first_enqueued_at <= ? THEN ? ELSE NULL END,
          pii_expires_at = CASE WHEN attempt_count >= ? OR first_enqueued_at <= ? THEN ? ELSE NULL END,
          pii_purged_at = NULL,
          tombstone_expires_at = CASE WHEN attempt_count >= ? OR first_enqueued_at <= ? THEN ? ELSE NULL END,
          lease_token = NULL, lease_expires_at = NULL, updated_at = ?
      WHERE rowid IN (
        SELECT rowid FROM teacher_notice_email_outbox
        WHERE status = 'leased' AND lease_expires_at <= ?
          AND lease_token IS NOT NULL AND lease_token <> ''
          AND provider_message_id IS NULL AND completed_at IS NULL
        ORDER BY first_enqueued_at, id LIMIT ?
      )
    `).run(
      teacherNoticeEmailOutboxMaxAttempts, cutoffAt,
      teacherNoticeEmailOutboxMaxAttempts, cutoffAt, now,
      teacherNoticeEmailOutboxMaxAttempts, cutoffAt,
      teacherNoticeEmailOutboxMaxAttempts, cutoffAt, now,
      teacherNoticeEmailOutboxMaxAttempts, cutoffAt, terminalRetention.pii_expires_at,
      teacherNoticeEmailOutboxMaxAttempts, cutoffAt, terminalRetention.tombstone_expires_at,
      now, now, teacherNoticeEmailOutboxInvalidQuarantineLimit
    );
    if (!teacherNoticeEmailOutboxDeadlineHasClaimReserve(deadline)) return null;
    const invalidDeliveryWindowResult = storage.prepare(`
      UPDATE teacher_notice_email_outbox
      SET status = 'dead-letter', last_error_code = 'quarantined-invalid-row',
          completed_at = COALESCE(completed_at, ?), lease_token = NULL,
          lease_expires_at = NULL, updated_at = ?, pii_expires_at = ?, pii_purged_at = NULL,
          tombstone_expires_at = ?
      WHERE rowid IN (
        SELECT rowid FROM teacher_notice_email_outbox
        WHERE status IN ('pending', 'retryable')
          AND (attempt_count >= ? OR first_enqueued_at <= ?)
          AND (
            lease_token IS NOT NULL OR lease_expires_at IS NOT NULL
            OR provider_message_id IS NOT NULL OR completed_at IS NOT NULL
          )
        ORDER BY first_enqueued_at, id LIMIT ?
      )
    `).run(
      now, now, terminalRetention.pii_expires_at, terminalRetention.tombstone_expires_at,
      teacherNoticeEmailOutboxMaxAttempts, cutoffAt, remainingQuarantine
    );
    remainingQuarantine -= Number(invalidDeliveryWindowResult.changes);
    if (!teacherNoticeEmailOutboxDeadlineHasClaimReserve(deadline)) return null;
    storage.prepare(`
      UPDATE teacher_notice_email_outbox
      SET status = 'dead-letter', last_error_code = 'delivery-window-expired',
          completed_at = COALESCE(completed_at, ?), updated_at = ?,
          pii_expires_at = ?, pii_purged_at = NULL, tombstone_expires_at = ?
      WHERE rowid IN (
        SELECT rowid FROM teacher_notice_email_outbox
        WHERE status IN ('pending', 'retryable')
          AND (attempt_count >= ? OR first_enqueued_at <= ?)
          AND lease_token IS NULL AND lease_expires_at IS NULL
          AND provider_message_id IS NULL AND completed_at IS NULL
        ORDER BY first_enqueued_at, id LIMIT ?
      )
    `).run(
      now, now, terminalRetention.pii_expires_at, terminalRetention.tombstone_expires_at,
      teacherNoticeEmailOutboxMaxAttempts, cutoffAt,
      teacherNoticeEmailOutboxInvalidQuarantineLimit
    );
    if (!teacherNoticeEmailOutboxDeadlineHasClaimReserve(deadline)) return null;
    for (let skipped = 0; skipped < remainingQuarantine; skipped += 1) {
      if (!teacherNoticeEmailOutboxDeadlineHasClaimReserve(deadline)) return null;
      const candidate = storage.prepare(`
        SELECT * FROM teacher_notice_email_outbox
        WHERE status IN ('pending', 'retryable') AND next_attempt_at <= ?
        ORDER BY first_enqueued_at, id LIMIT 1
      `).get(now);
      if (!teacherNoticeEmailOutboxDeadlineHasClaimReserve(deadline)) return null;
      if (!candidate) return null;
      let row: TeacherNoticeEmailOutboxRow;
      try {
        row = teacherNoticeEmailOutboxRowFromStorage(candidate);
      } catch {
        const candidateId = (candidate as Record<string, unknown>).id;
        if (!isTeacherNoticeEmailOutboxIdentifier(candidateId)) {
          throw new Error("Teacher notice email outbox contains an unaddressable invalid row.");
        }
        storage.prepare(`
          UPDATE teacher_notice_email_outbox
          SET status = 'dead-letter', last_error_code = 'quarantined-invalid-row', completed_at = COALESCE(completed_at, ?),
              lease_token = NULL, lease_expires_at = NULL, updated_at = ?,
              pii_expires_at = ?, pii_purged_at = NULL, tombstone_expires_at = ?
          WHERE id = ? AND status IN ('pending', 'retryable')
        `).run(now, now, terminalRetention.pii_expires_at, terminalRetention.tombstone_expires_at, candidateId);
        if (!teacherNoticeEmailOutboxDeadlineHasClaimReserve(deadline)) return null;
        continue;
      }
      if (!teacherNoticeEmailOutboxDeadlineHasClaimReserve(deadline)) return null;
      if (!validateTeacherNoticeEmailOutboxClaim({ database: latest.database, row })) {
        storage.prepare(`
          UPDATE teacher_notice_email_outbox
          SET status = 'dead-letter', last_error_code = 'authorization-changed', completed_at = ?,
              lease_token = NULL, lease_expires_at = NULL, updated_at = ?,
              pii_expires_at = ?, pii_purged_at = NULL, tombstone_expires_at = ?
          WHERE id = ? AND status IN ('pending', 'retryable')
        `).run(now, now, terminalRetention.pii_expires_at, terminalRetention.tombstone_expires_at, row.id);
        if (!teacherNoticeEmailOutboxDeadlineHasClaimReserve(deadline)) return null;
        continue;
      }
      if (row.status !== "pending" && row.status !== "retryable") {
        throw new Error("Teacher notice email outbox claim status changed unexpectedly.");
      }
      if (!teacherNoticeEmailOutboxDeadlineHasClaimReserve(deadline)) return null;
      const leaseToken = randomUUID();
      const leaseExpiresAt = new Date(Date.parse(now) + teacherNoticeEmailOutboxLeaseMs).toISOString();
      const leased = storage.prepare(`
        UPDATE teacher_notice_email_outbox
        SET status = 'leased', attempt_count = attempt_count + 1, lease_token = ?,
            lease_expires_at = ?, updated_at = ?
        WHERE id = ? AND status IN ('pending', 'retryable')
      `).run(leaseToken, leaseExpiresAt, now, row.id);
      if (Number(leased.changes) !== 1) continue;
      if (!row.delivery) {
        throw new Error("Teacher notice email outbox leased row has no deliverable recipient.");
      }
      return {
        id: row.id,
        leaseToken,
        attempt_count: row.attempt_count + 1,
        first_enqueued_at: row.first_enqueued_at,
        previousStatus: row.status,
        previousAttemptCount: row.attempt_count,
        previousNextAttemptAt: row.next_attempt_at,
        delivery: row.delivery
      };
    }
    return null;
  });
}

async function releaseTeacherNoticeEmailOutboxItemWithoutProviderContact({
  id,
  leaseToken,
  now,
  previousStatus,
  previousAttemptCount,
  previousNextAttemptAt,
  deadline
}: {
  id: string;
  leaseToken: string;
  now: string;
  previousStatus: "pending" | "retryable";
  previousAttemptCount: number;
  previousNextAttemptAt: string;
  deadline: TeacherNoticeEmailOutboxDeadline;
}) {
  if (
    !isTeacherNoticeEmailOutboxIdentifier(id) ||
    !isTeacherNoticeEmailOutboxIdentifier(leaseToken) ||
    !isTeacherNoticeEmailOutboxRfc3339Timestamp(now) ||
    (previousStatus !== "pending" && previousStatus !== "retryable") ||
    !Number.isInteger(previousAttemptCount) || previousAttemptCount < 0 ||
    !isTeacherNoticeEmailOutboxRfc3339Timestamp(previousNextAttemptAt)
  ) {
    throw new Error("Teacher notice email outbox no-contact release is invalid.");
  }
  if (!teacherNoticeEmailOutboxDeadlineHasAnyTime(deadline)) return false;
  if (storageProvider === "postgres") {
    return withTeacherNoticeEmailOutboxPostgresDeadline(deadline, false, async (sql) => {
      if (!teacherNoticeEmailOutboxDeadlineHasAnyTime(deadline)) return false;
      const rows = await sql<Array<{ id: string }>>`
        UPDATE public.teacher_notice_email_outbox
        SET status = ${previousStatus}, attempt_count = ${previousAttemptCount},
            next_attempt_at = ${previousNextAttemptAt}, lease_token = NULL,
            lease_expires_at = NULL, updated_at = pg_catalog.clock_timestamp()
        WHERE id = ${id} AND status = 'leased' AND lease_token = ${leaseToken}
          AND attempt_count = ${previousAttemptCount + 1}
        RETURNING id
      `;
      return rows.length === 1;
    });
  }
  if (!teacherNoticeEmailOutboxDeadlineHasAnyTime(deadline)) return false;
  return withSqliteImmediateTransaction((storage) => {
    if (!teacherNoticeEmailOutboxDeadlineHasAnyTime(deadline)) return false;
    const result = storage.prepare(teacherNoticeEmailOutboxSqliteNoContactReleaseSql).run(
      previousStatus, previousAttemptCount, previousNextAttemptAt, now,
      id, leaseToken, previousAttemptCount + 1
    );
    return Number(result.changes) === 1;
  });
}

async function completeTeacherNoticeEmailOutboxItem({
  id,
  leaseToken,
  completion,
  now,
  deadline
}: {
  id: string;
  leaseToken: string;
  completion: TeacherNoticeEmailOutboxCompletion;
  now: string;
  deadline: TeacherNoticeEmailOutboxDeadline;
}) {
  if (
    !isTeacherNoticeEmailOutboxIdentifier(id) ||
    !isTeacherNoticeEmailOutboxIdentifier(leaseToken) ||
    !isTeacherNoticeEmailOutboxRfc3339Timestamp(now) ||
    !validateTeacherNoticeEmailOutboxCompletion(completion)
  ) {
    throw new Error("Teacher notice email outbox completion is invalid.");
  }
  const terminalRetention = completion.status === "retryable"
    ? { pii_expires_at: null, pii_purged_at: null, tombstone_expires_at: null }
    : teacherNoticeEmailOutboxTerminalRetention(now);
  if (storageProvider === "postgres") {
    return withTeacherNoticeEmailOutboxPostgresDeadline(deadline, false, async (sql) => {
      const rows = await sql<Array<{ id: string }>>`
        UPDATE public.teacher_notice_email_outbox
        SET status = ${completion.status}, provider_message_id = ${completion.providerMessageId},
            next_attempt_at = COALESCE(${completion.nextAttemptAt}, next_attempt_at),
            last_error_code = ${completion.errorCode}, last_http_status = ${completion.httpStatus},
            completed_at = CASE WHEN ${completion.status} = 'retryable' THEN NULL ELSE pg_catalog.clock_timestamp() END,
            lease_token = NULL, lease_expires_at = NULL, updated_at = pg_catalog.clock_timestamp(),
            pii_expires_at = CASE WHEN ${completion.status} = 'retryable' THEN NULL
              ELSE pg_catalog.clock_timestamp() + pg_catalog.make_interval(secs => ${teacherNoticeEmailOutboxPiiRetentionMs / 1_000}) END,
            pii_purged_at = NULL,
            tombstone_expires_at = CASE WHEN ${completion.status} = 'retryable' THEN NULL
              ELSE pg_catalog.clock_timestamp() + pg_catalog.make_interval(secs => ${teacherNoticeEmailOutboxTombstoneRetentionMs / 1_000}) END
        WHERE id = ${id} AND status = 'leased' AND lease_token = ${leaseToken}
        RETURNING id
      `;
      return rows.length === 1;
    }, {
      providerMessageId: completion.status === "provider-accepted"
        ? completion.providerMessageId
        : null
    });
  }
  return withSqliteImmediateTransaction((storage) => {
    const result = storage.prepare(`
      UPDATE teacher_notice_email_outbox
      SET status = ?, provider_message_id = ?, next_attempt_at = COALESCE(?, next_attempt_at),
          last_error_code = ?, last_http_status = ?, completed_at = ?, lease_token = NULL,
          lease_expires_at = NULL, updated_at = ?, pii_expires_at = ?, pii_purged_at = ?,
          tombstone_expires_at = ?
      WHERE id = ? AND status = 'leased' AND lease_token = ?
    `).run(
      completion.status, completion.providerMessageId, completion.nextAttemptAt, completion.errorCode,
      completion.httpStatus, completion.completedAt, now, terminalRetention.pii_expires_at,
      terminalRetention.pii_purged_at, terminalRetention.tombstone_expires_at, id, leaseToken
    );
    return Number(result.changes) === 1;
  });
}

const teacherNoticeEmailOutboxWorker = createTeacherNoticeEmailOutboxWorker({
  claimNext: claimTeacherNoticeEmailOutboxItem,
  releaseWithoutProviderContact: releaseTeacherNoticeEmailOutboxItemWithoutProviderContact,
  complete: completeTeacherNoticeEmailOutboxItem,
  deliver: deliverTeacherNoticeEmail
});

export async function deliverTeacherNoticeEmailOutboxBatch(limit = 10) {
  return teacherNoticeEmailOutboxWorker.runBatch(limit);
}

export async function recordTeacherNoticeEmailCronHeartbeatStarted(
  identity: TeacherNoticeEmailCronHeartbeatIdentity
): Promise<void> {
  if (storageProvider === "postgres") {
    const client = getPostgresClient();
    await migrateTeacherNoticeEmailCronHeartbeatPostgresSchema(client);
    await recordTeacherNoticeEmailCronHeartbeatStartedPostgres(client, identity);
    return;
  }
  await withSqliteImmediateTransaction((storage) => {
    recordTeacherNoticeEmailCronHeartbeatStartedSqlite(storage, identity);
  });
}

export async function recordTeacherNoticeEmailCronHeartbeatSucceeded(
  identity: TeacherNoticeEmailCronHeartbeatIdentity
): Promise<void> {
  if (storageProvider === "postgres") {
    await recordTeacherNoticeEmailCronHeartbeatSucceededPostgres(
      getPostgresClient(),
      identity
    );
    return;
  }
  await withSqliteImmediateTransaction((storage) => {
    recordTeacherNoticeEmailCronHeartbeatSucceededSqlite(storage, identity);
  });
}

export async function recordTeacherNoticeEmailCronHeartbeatFailed(
  identity: TeacherNoticeEmailCronHeartbeatIdentity
): Promise<void> {
  if (storageProvider === "postgres") {
    await recordTeacherNoticeEmailCronHeartbeatFailedPostgres(getPostgresClient(), identity);
    return;
  }
  await withSqliteImmediateTransaction((storage) => {
    recordTeacherNoticeEmailCronHeartbeatFailedSqlite(storage, identity);
  });
}

type PostgresAiTutorRateLimitEventRow = {
  created_at: unknown;
};

type PostgresAiTutorGovernanceEventRow = {
  action: unknown;
  capability: unknown;
  created_at: unknown;
  id: unknown;
  metadata_json: unknown;
  reason: unknown;
  user_id: unknown;
};

type PostgresAiTutorTokenUsageRow = {
  total_tokens: unknown;
};

type PostgresAiTutorLegacySnapshotMatchRow = {
  match_count: unknown;
  records_match: unknown;
  records_type: unknown;
};

function assertAiTutorLegacySnapshotMatch(
  row: PostgresAiTutorLegacySnapshotMatchRow | undefined,
  label: string
) {
  if (row?.records_type !== "array") {
    throw new Error(`AI Tutor legacy ${label} snapshot is unavailable.`);
  }
  const matchCount = Number(row.match_count);
  if (!Number.isInteger(matchCount) || matchCount < 0 || matchCount > 1 || row.records_match !== true) {
    throw new Error(`AI Tutor legacy ${label} snapshot contains a conflicting record.`);
  }
  return matchCount;
}

async function recordAITutorMessageFromPostgresJournal(
  record: AiGovernanceTutorMessageRecord
): Promise<true | undefined> {
  if (storageProvider !== "postgres") return undefined;
  await aiTutorPersistenceLane.run(() => getPostgresClient().begin(async (sql) => {
    const recordPayload = record as unknown as postgres.JSONValue;
    const transactionTimeouts = postgresMutationTransactionTimeouts();
    await sql`
      SELECT
        pg_catalog.set_config('search_path', 'pg_catalog, public', true),
        pg_catalog.set_config('lock_timeout', ${`${transactionTimeouts.lockTimeoutMs}ms`}, true),
        pg_catalog.set_config('statement_timeout', ${`${transactionTimeouts.statementTimeoutMs}ms`}, true)
    `;
    const storageCapability = await acquirePostgresStorageMutationCapability(
      sql as unknown as PostgresReadinessTransaction,
      currentPostgresStorageReadinessState()
    );
    // Returning from this transaction still yields true below: an erased
    // account is terminally handled and must not trigger snapshot fallback.
    if (!await lockExistingPostgresAccountData(sql, record.user_id)) return;
    const beforeRows = await sql<PostgresAiTutorLegacySnapshotMatchRow[]>`
      SELECT
        pg_catalog.jsonb_typeof(payload->'ai_tutor_messages') AS records_type,
        COUNT(existing_record)::text AS match_count,
        COALESCE(BOOL_AND(existing_record = ${sql.json(recordPayload)}::pg_catalog.jsonb), TRUE) AS records_match
      FROM public.app_state AS state
      LEFT JOIN LATERAL pg_catalog.jsonb_array_elements(
        CASE WHEN pg_catalog.jsonb_typeof(state.payload->'ai_tutor_messages') = 'array'
          THEN state.payload->'ai_tutor_messages' ELSE '[]'::pg_catalog.jsonb END
      ) AS existing_messages(existing_record)
        ON existing_record->>'id' = ${record.id}
      WHERE state.id = ${stateRecordId}
      GROUP BY state.payload
    `;
    const existingMatchCount = assertAiTutorLegacySnapshotMatch(beforeRows[0], "message");
    await sql`
      INSERT INTO public.ai_tutor_message_journal (id, user_id, created_at, record)
      VALUES (
        ${record.id},
        ${record.user_id},
        ${record.created_at},
        ${sql.json(recordPayload)}::pg_catalog.jsonb
      )
      ON CONFLICT (id) DO NOTHING
    `;
    const journalRows = await sql<Array<{ record_matches: boolean }>>`
      SELECT
        user_id = ${record.user_id}
        AND created_at = ${record.created_at}
        AND record = ${sql.json(recordPayload)}::pg_catalog.jsonb AS record_matches
      FROM public.ai_tutor_message_journal
      WHERE id = ${record.id}
    `;
    if (journalRows[0]?.record_matches !== true) {
      throw new Error("AI Tutor message journal contains a conflicting record.");
    }
    let currentRevision = storageCapability.previousRevision;
    if (existingMatchCount === 0) {
      const updatedStateRows = await sql<Array<{ revision: unknown }>>`
        UPDATE public.app_state AS state
        SET payload = pg_catalog.jsonb_set(
              state.payload,
              '{ai_tutor_messages}',
              (state.payload->'ai_tutor_messages') || pg_catalog.jsonb_build_array(${sql.json(recordPayload)}::pg_catalog.jsonb),
              true
            ),
            revision = state.revision + 1,
            updated_at = pg_catalog.now()
        WHERE state.id = ${stateRecordId}
          AND state.tenant_id = ${stateTenantId}
          AND state.state_kind = ${stateKind}
          AND state.schema_version = ${schemaVersion}
          AND state.revision = ${storageCapability.previousRevision}
        RETURNING state.revision
      `;
      const updatedRevision = safePostgresRevision(updatedStateRows[0]?.revision);
      if (updatedStateRows.length !== 1 || updatedRevision === null) {
        throw new Error("AI Tutor legacy message snapshot is unavailable.");
      }
      currentRevision = updatedRevision;
    }
    const afterRows = await sql<PostgresAiTutorLegacySnapshotMatchRow[]>`
      SELECT
        pg_catalog.jsonb_typeof(payload->'ai_tutor_messages') AS records_type,
        COUNT(existing_record)::text AS match_count,
        COALESCE(BOOL_AND(existing_record = ${sql.json(recordPayload)}::pg_catalog.jsonb), TRUE) AS records_match
      FROM public.app_state AS state
      LEFT JOIN LATERAL pg_catalog.jsonb_array_elements(state.payload->'ai_tutor_messages')
        AS existing_messages(existing_record)
        ON existing_record->>'id' = ${record.id}
      WHERE state.id = ${stateRecordId}
      GROUP BY state.payload
    `;
    if (assertAiTutorLegacySnapshotMatch(afterRows[0], "message") !== 1) {
      throw new Error("AI Tutor legacy message snapshot write could not be attested.");
    }
    await advancePostgresStorageReadinessAfterMutation(
      sql as unknown as PostgresReadinessTransaction,
      storageCapability,
      currentRevision
    );
  }));
  return true;
}

async function recordAITutorUsageFromPostgresJournal(
  record: AiGovernanceTutorUsageRecord
): Promise<true | undefined> {
  if (storageProvider !== "postgres") return undefined;
  const accountedTokens = record.total_tokens
    ?? (record.prompt_tokens ?? 0) + (record.completion_tokens ?? 0);
  await aiTutorPersistenceLane.run(() => getPostgresClient().begin(async (sql) => {
    const recordPayload = record as unknown as postgres.JSONValue;
    const transactionTimeouts = postgresMutationTransactionTimeouts();
    await sql`
      SELECT
        pg_catalog.set_config('search_path', 'pg_catalog, public', true),
        pg_catalog.set_config('lock_timeout', ${`${transactionTimeouts.lockTimeoutMs}ms`}, true),
        pg_catalog.set_config('statement_timeout', ${`${transactionTimeouts.statementTimeoutMs}ms`}, true)
    `;
    const storageCapability = await acquirePostgresStorageMutationCapability(
      sql as unknown as PostgresReadinessTransaction,
      currentPostgresStorageReadinessState()
    );
    // Returning from this transaction still yields true below: an erased
    // account is terminally handled and must not trigger snapshot fallback.
    if (!await lockExistingPostgresAccountData(sql, record.user_id)) return;
    const beforeRows = await sql<PostgresAiTutorLegacySnapshotMatchRow[]>`
      SELECT
        pg_catalog.jsonb_typeof(payload->'ai_tutor_usage') AS records_type,
        COUNT(existing_record)::text AS match_count,
        COALESCE(BOOL_AND(existing_record = ${sql.json(recordPayload)}::pg_catalog.jsonb), TRUE) AS records_match
      FROM public.app_state AS state
      LEFT JOIN LATERAL pg_catalog.jsonb_array_elements(
        CASE WHEN pg_catalog.jsonb_typeof(state.payload->'ai_tutor_usage') = 'array'
          THEN state.payload->'ai_tutor_usage' ELSE '[]'::pg_catalog.jsonb END
      ) AS existing_usage(existing_record)
        ON existing_record->>'id' = ${record.id}
      WHERE state.id = ${stateRecordId}
      GROUP BY state.payload
    `;
    const existingMatchCount = assertAiTutorLegacySnapshotMatch(beforeRows[0], "usage");
    await sql`
      INSERT INTO public.ai_tutor_usage_journal (
        id, user_id, created_at, accounted_tokens, record
      ) VALUES (
        ${record.id},
        ${record.user_id},
        ${record.created_at},
        ${accountedTokens},
        ${sql.json(recordPayload)}::pg_catalog.jsonb
      )
      ON CONFLICT (id) DO NOTHING
    `;
    const journalRows = await sql<Array<{ record_matches: boolean }>>`
      SELECT
        user_id = ${record.user_id}
        AND created_at = ${record.created_at}
        AND accounted_tokens = ${accountedTokens}
        AND record = ${sql.json(recordPayload)}::pg_catalog.jsonb AS record_matches
      FROM public.ai_tutor_usage_journal
      WHERE id = ${record.id}
    `;
    if (journalRows[0]?.record_matches !== true) {
      throw new Error("AI Tutor usage journal contains a conflicting record.");
    }
    let currentRevision = storageCapability.previousRevision;
    if (existingMatchCount === 0) {
      const updatedStateRows = await sql<Array<{ revision: unknown }>>`
        UPDATE public.app_state AS state
        SET payload = pg_catalog.jsonb_set(
              state.payload,
              '{ai_tutor_usage}',
              (state.payload->'ai_tutor_usage') || pg_catalog.jsonb_build_array(${sql.json(recordPayload)}::pg_catalog.jsonb),
              true
            ),
            revision = state.revision + 1,
            updated_at = pg_catalog.now()
        WHERE state.id = ${stateRecordId}
          AND state.tenant_id = ${stateTenantId}
          AND state.state_kind = ${stateKind}
          AND state.schema_version = ${schemaVersion}
          AND state.revision = ${storageCapability.previousRevision}
        RETURNING state.revision
      `;
      const updatedRevision = safePostgresRevision(updatedStateRows[0]?.revision);
      if (updatedStateRows.length !== 1 || updatedRevision === null) {
        throw new Error("AI Tutor legacy usage snapshot is unavailable.");
      }
      currentRevision = updatedRevision;
    }
    const afterRows = await sql<PostgresAiTutorLegacySnapshotMatchRow[]>`
      SELECT
        pg_catalog.jsonb_typeof(payload->'ai_tutor_usage') AS records_type,
        COUNT(existing_record)::text AS match_count,
        COALESCE(BOOL_AND(existing_record = ${sql.json(recordPayload)}::pg_catalog.jsonb), TRUE) AS records_match
      FROM public.app_state AS state
      LEFT JOIN LATERAL pg_catalog.jsonb_array_elements(state.payload->'ai_tutor_usage')
        AS existing_usage(existing_record)
        ON existing_record->>'id' = ${record.id}
      WHERE state.id = ${stateRecordId}
      GROUP BY state.payload
    `;
    if (assertAiTutorLegacySnapshotMatch(afterRows[0], "usage") !== 1) {
      throw new Error("AI Tutor legacy usage snapshot write could not be attested.");
    }
    await advancePostgresStorageReadinessAfterMutation(
      sql as unknown as PostgresReadinessTransaction,
      storageCapability,
      currentRevision
    );
  }));
  return true;
}

async function closeAiTutorPostgresClientsForIntegrationTest() {
  if (process.env.NODE_ENV !== "test") {
    throw new Error("Postgres client cleanup is available only to integration tests.");
  }
  await aiTutorGovernanceAdmissionPrimer.waitForActiveAttempt();
  const clients = Array.from(new Set([
    postgresClient,
    postgresReadinessClient,
    aiTutorAuthAdmissionPostgresClient,
    aiTutorPolicyAdmissionPostgresClient,
    aiTutorRateAdmissionPostgresClient
  ].filter((client): client is postgres.Sql => client !== null)));
  await Promise.all(clients.map((client) => client.end({ timeout: 5 })));
  postgresClient = null;
  postgresReadinessClient = null;
  aiTutorAuthAdmissionPostgresClient = null;
  aiTutorPolicyAdmissionPostgresClient = null;
  aiTutorRateAdmissionPostgresClient = null;
}

async function forcePostgresBootstrapForIntegrationTest() {
  if (process.env.NODE_ENV !== "test") {
    throw new Error("Postgres bootstrap forcing is available only to integration tests.");
  }
  await runPostgresBootstrapWithContentionRecovery({
    bootstrap: bootstrapPostgresStateTables,
    readCurrentMarker: hasCurrentPostgresSchemaMarker
  });
}

export const __userStoreAiTutorPostgresTestHooks = {
  closePostgresClients: closeAiTutorPostgresClientsForIntegrationTest,
  ensureSchema: ensurePostgresStateTable,
  forceBootstrap: forcePostgresBootstrapForIntegrationTest,
  recordMessage: recordAITutorMessageFromPostgresJournal,
  recordUsage: recordAITutorUsageFromPostgresJournal
};

const aiTutorAdmissionStatementTimeoutMs = boundedLLMNumber(
  process.env.AI_TUTOR_ADMISSION_STATEMENT_TIMEOUT_MS,
  1_500,
  250,
  4_000
);
const aiTutorAuthAdmissionStatementTimeoutMs = Math.min(
  aiTutorAdmissionStatementTimeoutMs,
  2_500
);
const aiTutorPolicyAdmissionStatementTimeoutMs = Math.min(
  aiTutorAdmissionStatementTimeoutMs,
  1_000
);
const aiTutorAuthAdmissionOperationTimeoutMs = boundedLLMNumber(
  process.env.AI_TUTOR_AUTH_ADMISSION_DEADLINE_MS,
  1_800,
  250,
  4_000
);
const aiTutorPolicyAdmissionOperationTimeoutMs = boundedLLMNumber(
  process.env.AI_TUTOR_CLASSROOM_POLICY_ADMISSION_DEADLINE_MS,
  1_500,
  250,
  4_000
);
const aiTutorRateAdmissionOperationTimeoutMs = boundedLLMNumber(
  process.env.AI_TUTOR_RATE_LIMIT_ADMISSION_DEADLINE_MS,
  2_000,
  250,
  4_000
);
const aiTutorAdmissionLockTimeoutMs = boundedLLMNumber(
  process.env.AI_TUTOR_ADMISSION_LOCK_TIMEOUT_MS,
  600,
  100,
  2_000
);
const aiTutorQuotaLookupTimeoutMs = boundedLLMNumber(
  process.env.AI_TUTOR_QUOTA_LOOKUP_TIMEOUT_MS,
  1_000,
  100,
  3_000
);
const aiTutorQuotaStatementTimeoutMs = Math.max(100, aiTutorQuotaLookupTimeoutMs - 250);

function throwIfAiTutorAdmissionAborted(signal?: AbortSignal) {
  if (!signal?.aborted) return;
  throw new DOMException("AI Tutor admission was aborted.", "AbortError");
}

function aiTutorAdmissionOperationSignal(signal: AbortSignal | undefined, timeoutMs: number) {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  return signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal;
}

type AiTutorAdmissionPostgresClientKind = "auth" | "policy" | "rate";

async function destroyAiTutorAdmissionPostgresClient(
  kind: AiTutorAdmissionPostgresClientKind,
  client: postgres.Sql
) {
  if (kind === "auth" && aiTutorAuthAdmissionPostgresClient === client) {
    aiTutorAuthAdmissionPostgresClient = null;
  } else if (kind === "policy" && aiTutorPolicyAdmissionPostgresClient === client) {
    aiTutorPolicyAdmissionPostgresClient = null;
  } else if (kind === "rate" && aiTutorRateAdmissionPostgresClient === client) {
    aiTutorRateAdmissionPostgresClient = null;
  }
  await client.end({ timeout: 0 });
}

function createAiTutorAdmissionPostgresClient({
  applicationName,
  connectTimeout
}: {
  applicationName: string;
  connectTimeout: number;
}) {
  if (!postgresUrl) {
    throw new Error("POSTGRES_URL is required for AI Tutor admission.");
  }
  const admissionUrl = new URL(postgresUrl);
  admissionUrl.searchParams.delete("statement_timeout");
  return postgres(admissionUrl.toString(), {
    max: 1,
    idle_timeout: 20,
    connect_timeout: connectTimeout,
    // postgres.js otherwise runs an internal pg_type discovery query after it
    // cancels connect_timeout. These admission lanes do not use array
    // parameters, so keep the entire first-connection path bounded by the
    // driver timeout instead of introducing an unbounded pre-query step.
    fetch_types: false,
    prepare: false,
    connection: {
      application_name: applicationName
    }
  });
}

function getAiTutorAuthAdmissionPostgresClient() {
  aiTutorAuthAdmissionPostgresClient ??= createAiTutorAdmissionPostgresClient({
    applicationName: "mais-ai-tutor-auth-admission",
    connectTimeout: 2
  });
  return aiTutorAuthAdmissionPostgresClient;
}

function getAiTutorPolicyAdmissionPostgresClient() {
  aiTutorPolicyAdmissionPostgresClient ??= createAiTutorAdmissionPostgresClient({
    applicationName: "mais-ai-tutor-policy-admission",
    // The route's AbortSignal still owns the 1.5s response budget. A two-second
    // driver timeout avoids prematurely failing otherwise viable cold
    // TCP/TLS/pooler handshakes while the slot remains held through cleanup.
    connectTimeout: 2
  });
  return aiTutorPolicyAdmissionPostgresClient;
}

function getAiTutorRateAdmissionPostgresClient() {
  aiTutorRateAdmissionPostgresClient ??= createAiTutorAdmissionPostgresClient({
    applicationName: "mais-ai-tutor-rate-admission",
    connectTimeout: 2
  });
  return aiTutorRateAdmissionPostgresClient;
}

const aiTutorGovernanceAdmissionPrimer = createAiTutorAdmissionConnectionPrimer(async () => {
  const establishConnection = async ({
    getClient,
    kind,
    operationTimeoutMs,
    slot,
    statementTimeoutMs
  }: {
    getClient: () => postgres.Sql;
    kind: AiTutorAdmissionPostgresClientKind;
    operationTimeoutMs: number;
    slot: ReturnType<typeof createAbortableAuthAdmissionSlot>;
    statementTimeoutMs: number;
  }) => {
    // postgres.js 3.4.x does not resolve a cold reserve() when fetch_types is
    // disabled. Prime with the same root begin/cleanup lifecycle used by the
    // admission transactions instead. The first user BEGIN follows the bounded
    // startup directly. A JS watchdog destroys and replaces this one-slot
    // client if BEGIN itself stalls; after BEGIN, the heartbeat also has a
    // transaction-local server timeout. This avoids Query.cancel().
    const operationSignal = aiTutorAdmissionOperationSignal(undefined, operationTimeoutMs);
    await slot.run(operationSignal, () => {
      const client = getClient();
      return runAbortBoundedAiTutorPostgresOperation({
        abortOperation: () => destroyAiTutorAdmissionPostgresClient(kind, client),
        operation: () => client.begin(async (sql) => {
          await sql`
            SELECT set_config(
              'statement_timeout',
              ${`${Math.max(100, statementTimeoutMs)}ms`},
              true
            )
          `;
          await sql`SELECT 1 AS ready`;
        }),
        signal: operationSignal
      });
    });
  };
  const results = await Promise.allSettled([
    establishConnection({
      getClient: getAiTutorPolicyAdmissionPostgresClient,
      kind: "policy",
      operationTimeoutMs: aiTutorPolicyAdmissionOperationTimeoutMs,
      slot: aiTutorPolicyAdmissionSlot,
      statementTimeoutMs: aiTutorPolicyAdmissionStatementTimeoutMs
    }),
    establishConnection({
      getClient: getAiTutorRateAdmissionPostgresClient,
      kind: "rate",
      operationTimeoutMs: aiTutorRateAdmissionOperationTimeoutMs,
      slot: aiTutorRateAdmissionSlot,
      statementTimeoutMs: Math.min(aiTutorAdmissionStatementTimeoutMs, 1_250)
    })
  ]);
  if (results.some((result) => result.status === "rejected")) {
    throw new Error("AI Tutor governance admission connection priming failed.");
  }
});

function primeAiTutorGovernanceAdmissionPostgresClients() {
  // Coalesce only a currently active handshake. A successful transaction must
  // not become a permanent readiness latch because postgres.js closes idle
  // sockets; each later auth request primes in parallel and transparently
  // reconnects when the one-slot admission pools have gone idle.
  void aiTutorGovernanceAdmissionPrimer.prime().catch(() => undefined);
}

async function resolveStudentAiTutorPolicyFromPostgresHotPath(
  userId: string,
  signal?: AbortSignal
): Promise<ClassAiTutorPolicy | undefined> {
  if (storageProvider !== "postgres") return undefined;

  const admissionSignal = aiTutorAdmissionOperationSignal(
    signal,
    aiTutorPolicyAdmissionOperationTimeoutMs
  );
  throwIfAiTutorAdmissionAborted(admissionSignal);
  return aiTutorPolicyAdmissionSlot.run(admissionSignal, () => {
    const client = getAiTutorPolicyAdmissionPostgresClient();
    return runAbortBoundedAiTutorPostgresOperation({
      abortOperation: () => destroyAiTutorAdmissionPostgresClient("policy", client),
      operation: () => client.begin(async (sql) => {
      throwIfAiTutorAdmissionAborted(admissionSignal);
      await runCancellableAiTutorAdmissionQuery({
        createQuery: () => sql`
          SELECT
            set_config('lock_timeout', ${`${Math.min(aiTutorAdmissionLockTimeoutMs, 500)}ms`}, true),
            set_config('statement_timeout', ${`${aiTutorPolicyAdmissionStatementTimeoutMs}ms`}, true)
        `,
        signal: admissionSignal
      });

      return runAiTutorPolicyAdmissionQuery({
        createQuery: () => sql<AiTutorPolicyAdmissionRow[]>`
          WITH schema_readiness AS (
            SELECT EXISTS (
              SELECT 1
              FROM auth_schema_migrations
              WHERE version = ${hotAuthSchemaVersion}
            ) AS schema_ready
          ), student AS (
            SELECT auth_user.role
            FROM auth_users AS auth_user
            CROSS JOIN schema_readiness
            WHERE schema_readiness.schema_ready
              AND auth_user.id = ${userId}
            LIMIT 1
          ), enrolled_classes AS (
            SELECT
              enrollment.class_id,
              teacher_class.teacher_id,
              teacher_class.updated_at
            FROM projection_class_enrollments AS enrollment
            LEFT JOIN projection_teacher_classes AS teacher_class
              ON teacher_class.id = enrollment.class_id
            CROSS JOIN schema_readiness
            WHERE schema_readiness.schema_ready
              AND enrollment.student_id = ${userId}
          ), resolved AS (
            SELECT
              TRUE AS schema_ready,
              student.role AS user_role,
              enrolled_class.class_id,
              enrolled_class.teacher_id,
              enrolled_class.updated_at,
              policy.record AS policy_record
            FROM schema_readiness
            LEFT JOIN student ON TRUE
            LEFT JOIN enrolled_classes AS enrolled_class ON TRUE
            LEFT JOIN projection_class_ai_tutor_policies AS policy
              ON policy.class_id = enrolled_class.class_id
            WHERE schema_readiness.schema_ready
          )
          SELECT * FROM resolved
          UNION ALL
          SELECT
            FALSE AS schema_ready,
            NULL::text AS user_role,
            NULL::text AS class_id,
            NULL::text AS teacher_id,
            NULL::text AS updated_at,
            NULL::jsonb AS policy_record
          FROM schema_readiness
          WHERE NOT schema_ready
          ORDER BY class_id ASC NULLS FIRST
        `,
        signal: admissionSignal
      });
      }),
      signal: admissionSignal
    });
  });
}

async function consumeAiCapabilityRateLimitFromPostgresHotPath({
  capability,
  rules,
  signal,
  userId,
  now
}: {
  capability: AiCapability;
  rules: AiCapabilityRateLimitRule[];
  signal?: AbortSignal;
  userId: string;
  now: Date;
}): Promise<AiCapabilityRateLimitDecision | undefined> {
  if (storageProvider !== "postgres" || capability !== "ai-tutor-chat") return undefined;
  const admissionSignal = aiTutorAdmissionOperationSignal(
    signal,
    aiTutorRateAdmissionOperationTimeoutMs
  );
  throwIfAiTutorAdmissionAborted(admissionSignal);
  const lockKey = `${userId}:${capability}`;

  return aiTutorRateAdmissionSlot.run(admissionSignal, () => {
    const client = getAiTutorRateAdmissionPostgresClient();
    return runAbortBoundedAiTutorPostgresOperation({
      abortOperation: () => destroyAiTutorAdmissionPostgresClient("rate", client),
      operation: () => client.begin("isolation level read committed", async (sql) => {
      const readinessRows = await runCancellableAiTutorAdmissionQuery({
        createQuery: () => sql<Array<{ schema_ready: boolean }>>`
          SELECT
            set_config('lock_timeout', ${`${Math.min(aiTutorAdmissionLockTimeoutMs, 500)}ms`}, true),
            set_config('statement_timeout', ${`${Math.min(aiTutorAdmissionStatementTimeoutMs, 1_250)}ms`}, true),
            EXISTS (
              SELECT 1 FROM auth_schema_migrations WHERE version = ${hotAuthSchemaVersion}
            ) AS schema_ready
        `,
        signal: admissionSignal
      });
      if (readinessRows[0]?.schema_ready !== true) {
        throw new Error("AI Tutor rate-limit schema is unavailable.");
      }
      const authorityInstalled = await lockLearnerAuthority(sql, "shared");
      throwIfAiTutorAdmissionAborted(admissionSignal);
      await runCancellableAiTutorAdmissionQuery({
        createQuery: () => postgresStudentActivitySharedLockQuery(sql),
        signal: admissionSignal
      });
      await runCancellableAiTutorAdmissionQuery({
        createQuery: () => postgresAccountDataLockQuery(sql, userId),
        signal: admissionSignal
      });
      const accountRows = await runCancellableAiTutorAdmissionQuery({
        createQuery: () => postgresAccountExistsQuery(sql, userId),
        signal: admissionSignal
      });
      if (accountRows[0]?.account_exists !== true) {
        // A handled denial prevents fallback from recreating an erased subject.
        return { allowed: false, reason: "rate-limit" as const, retryAfterSeconds: 0, remaining: 0, resetAt: now };
      }
      const rateActor = authorityInstalled ? mutationActorContext.getStore() ?? await requestMutationActor() : undefined;
      if (authorityInstalled) {
        const actor = rateActor;
        if (actor) {
          const actors = await runCancellableAiTutorAdmissionQuery({
            createQuery: () => sql<Array<{ allowed: boolean }>>`SELECT auth.role=${actor.role} AND auth.disabled_at IS NULL
              AND auth.session_revision=${actor.sessionRevision} AND account.generation=${actor.generation ?? null}::uuid
              AND account.mode<>'erased' AS allowed FROM public.auth_users auth JOIN learner_authority.accounts account ON account.user_id=auth.id
              WHERE auth.id=${actor.userId}`,
            signal: admissionSignal
          });
          if (actors.length !== 1 || actors[0].allowed !== true || (actor.expiresAt !== undefined && Date.now() >= actor.expiresAt)) {
            throw new LearnerAuthorityError("authority-actor-rejected", 401);
          }
        }
      }
      await runCancellableAiTutorAdmissionQuery({
        createQuery: () => sql`SELECT pg_advisory_xact_lock(hashtextextended(${lockKey}, 0))`,
        signal: admissionSignal
      });
      const clockRows = await runCancellableAiTutorAdmissionQuery({
        createQuery: () => sql<Array<{ decision_now: unknown }>>`
          SELECT clock_timestamp() AS decision_now
        `,
        signal: admissionSignal
      });
      const databaseNow = new Date(String(clockRows[0]?.decision_now ?? ""));
      const decisionNow = Number.isFinite(databaseNow.getTime()) ? databaseNow : now;
      const maxWindowMs = Math.max(60_000, ...rules.map((rule) => rule.windowMs));
      const retentionWindowMs = Math.max(maxWindowMs, 24 * 60 * 60 * 1_000);
      const oldestRelevantAt = new Date(decisionNow.getTime() - maxWindowMs).toISOString();
      const retentionCutoffAt = new Date(decisionNow.getTime() - retentionWindowMs).toISOString();
      const decisionNowIso = decisionNow.toISOString();

      const eventRows = await runCancellableAiTutorAdmissionQuery({
        createQuery: () => sql<PostgresAiTutorRateLimitEventRow[]>`
          SELECT created_at
          FROM ai_governance_rate_limit_events
          WHERE user_id = ${userId}
            AND capability = ${capability}
            AND action = 'request-admitted'
            AND created_at > ${oldestRelevantAt}
            AND created_at <= ${decisionNowIso}
          ORDER BY created_at ASC
        `,
        signal: admissionSignal
      });
      const nextDecision = evaluateAiCapabilityRateLimit({
        capability,
        events: eventRows.flatMap((row) => {
          if (typeof row.created_at !== "string" || !row.created_at.trim()) return [];
          return [{ capability, userId, createdAt: row.created_at }];
        }),
        now: decisionNow,
        rules,
        userId
      });
      const metadata = {
        remaining: nextDecision.remaining,
        resetAt: nextDecision.resetAt.toISOString(),
        retryAfterSeconds: nextDecision.retryAfterSeconds,
        ...(nextDecision.rule ? { rule: nextDecision.rule.name } : {})
      };

      await runCancellableAiTutorAdmissionQuery({
        createQuery: () => sql`
          INSERT INTO ai_governance_rate_limit_events (
            id, user_id, capability, action, reason, metadata_json, created_at
          ) VALUES (
            ${`ai-governance-${randomUUID()}`},
            ${userId},
            ${capability},
            ${nextDecision.allowed ? "request-admitted" : "rate-limit-blocked"},
            ${nextDecision.reason},
            ${JSON.stringify(metadata)}::jsonb,
            ${decisionNowIso}
          )
        `,
        signal: admissionSignal
      });
      await runCancellableAiTutorAdmissionQuery({
        createQuery: () => sql`
          DELETE FROM ai_governance_rate_limit_events
          WHERE user_id = ${userId}
            AND capability = ${capability}
            AND created_at <= ${retentionCutoffAt}
        `,
        signal: admissionSignal
      });
      await runCancellableAiTutorAdmissionQuery({
        createQuery: () => sql`
          DELETE FROM ai_governance_rate_limit_events
          WHERE id IN (
            SELECT id
            FROM ai_governance_rate_limit_events
            WHERE user_id = ${userId}
              AND capability = ${capability}
              AND action = 'rate-limit-blocked'
            ORDER BY created_at DESC, id DESC
            OFFSET 100
          )
        `,
        signal: admissionSignal
      });
      throwIfAiTutorAdmissionAborted(admissionSignal);
      validateMutationDeadline(rateActor);
      return nextDecision;
      }),
      signal: admissionSignal
    });
  });
}

async function getAITutorTokenUsageSinceFromPostgresHotPath(
  userId: string,
  sinceIso: string,
  signal?: AbortSignal
): Promise<number | undefined> {
  if (storageProvider !== "postgres") return undefined;

  const admissionSignal = signal ?? new AbortController().signal;
  throwIfAiTutorAdmissionAborted(admissionSignal);
  await ensurePostgresStateTable();
  throwIfAiTutorAdmissionAborted(admissionSignal);
  const rows = await getPostgresClient().begin(async (sql) => {
    await runCancellableAiTutorAdmissionQuery({
      createQuery: () => sql`
        SELECT set_config('statement_timeout', ${`${aiTutorQuotaStatementTimeoutMs}ms`}, true)
      `,
      signal: admissionSignal
    });
    return runCancellableAiTutorAdmissionQuery({
      createQuery: () => sql<PostgresAiTutorTokenUsageRow[]>`
        SELECT COALESCE(SUM(accounted_tokens), 0)::text AS total_tokens
        FROM ai_tutor_usage_journal
        WHERE user_id = ${userId}
          AND created_at >= ${sinceIso}
      `,
      signal: admissionSignal
    });
  });
  throwIfAiTutorAdmissionAborted(admissionSignal);

  const totalTokens = Number(rows[0]?.total_tokens ?? 0);
  if (!Number.isFinite(totalTokens)) {
    throw new Error("AI Tutor token usage aggregate is invalid.");
  }
  return totalTokens;
}

async function readAiTutorRateLimitEventsFromPostgresHotPath({
  now,
  windowMs
}: {
  now: Date;
  windowMs: number;
}): Promise<AIGovernanceEventRecord[] | undefined> {
  if (storageProvider !== "postgres") return undefined;

  await ensurePostgresStateTable();
  const nowIso = now.toISOString();
  const cutoffIso = new Date(now.getTime() - Math.max(0, windowMs)).toISOString();
  const rows = await getPostgresClient().begin(async (sql) => {
    await sql`
      SELECT
        set_config('lock_timeout', ${`${aiTutorAdmissionLockTimeoutMs}ms`}, true),
        set_config('statement_timeout', ${`${aiTutorAdmissionStatementTimeoutMs}ms`}, true)
    `;
    return sql<PostgresAiTutorGovernanceEventRow[]>`
      SELECT id, user_id, capability, action, reason, metadata_json, created_at
      FROM ai_governance_rate_limit_events
      WHERE capability = 'ai-tutor-chat'
        AND created_at > ${cutoffIso}
        AND created_at <= ${nowIso}
      ORDER BY created_at ASC
    `;
  });

  const events: AIGovernanceEventRecord[] = [];
  for (const row of rows) {
    if (
      typeof row.id !== "string"
      || typeof row.user_id !== "string"
      || row.capability !== "ai-tutor-chat"
      || (row.action !== "request-admitted" && row.action !== "rate-limit-blocked")
      || typeof row.reason !== "string"
      || typeof row.created_at !== "string"
    ) {
      continue;
    }

    const metadataJson = typeof row.metadata_json === "object"
      && row.metadata_json !== null
      && !Array.isArray(row.metadata_json)
      ? row.metadata_json as Record<string, unknown>
      : null;
    events.push({
      id: row.id,
      user_id: row.user_id,
      capability: "ai-tutor-chat",
      action: row.action,
      reason: row.reason,
      metadata_json: metadataJson,
      created_at: row.created_at
    });
  }
  return events;
}

const toAuthenticatedUser = (database: Database, user: UserRecord): AuthenticatedUser | null =>
  authenticatedUserFromAuthDatabaseFromAuthSessionPersistence({
    database,
    mediaObjectUrlForKey: mediaObjectAccessUrl,
    user
  });

const storageFreeExampleAuthenticatedUser = (userId: string): AuthenticatedUser | null =>
  storageFreeExampleAuthenticatedUserFromAuthSessionPersistence(userId, {
    exampleAccountSeeds: seededExampleAccountSeeds,
    fixedExampleScopeForUserId: fixedExampleAccountScopeForUserId,
    mediaObjectUrlForKey: mediaObjectAccessUrl
  });

const pilotPlatformLoopDataFromDatabase = pilotPlatformLoopDataBuilderFromAiGovernancePersistence<Database, UserRecord>({
  adaptiveStatesForUser,
  canUseParentArea: (user) => canUseParentAreaFromParentAccess(user),
  canUseTeacherArea: (user) => canUseTeacherArea(user),
  getAdaptiveLearningDecision: (input) => getAdaptiveLearningDecision(input),
  knowledgeComponentsForDatabase,
  parentSafeDraftsForPilot: (database, user) => parentSafeDraftsForPilotFromAiGovernancePersistence(database, user, {
    allowedStudentIdsForParent: (database, user) => parentChildSummariesForFromParentFoundation(
      database as unknown as ParentFoundationPersistenceDatabase,
      user as unknown as ParentFoundationUserRecord,
      buildParentChildSummaryForParentFoundation
    ).map((child) => child.student.id),
    parentSafeTeacherDraftFromNotice: (database, record, noticeOverride) => parentSafeTeacherDraftFromNoticeFromParentNotice(
      database as unknown as ParentNoticePersistenceDatabase,
      record,
      noticeOverride
    ),
    toTeacherNotice: (database, record) => toTeacherNoticeFromTeacherOpsNotice(
      database as unknown as TeacherOpsNoticePersistenceDatabase,
      record
    )
  }),
  teacherReviewQueueForPilot: (database, user) => teacherReviewQueueForPilotFromAiGovernancePersistence(database.teacher_review_lessons, {
    canAccessClass: (classId) => Boolean(teacherCanAccessClassFromTeacherOpsFoundation(database, user, classId)),
    parentSafeDraftForReviewLesson: (reviewLessonId) => parentSafeDraftForReviewLessonFromParentNotice(database, reviewLessonId)
  }),
  toAuthenticatedUser,
  userForId: (database, userId) => database.users.find((candidate) => candidate.id === userId) ?? null
});

const aiGovernancePersistenceStore = createAiGovernancePersistenceStore({
  aiTutorDatabaseContextFromDatabase: (database, userId, context) =>
    buildAITutorDatabaseContextFromDatabase(database as Database, userId, context),
  pilotPlatformLoopDataFromDatabase: (database, input) =>
    pilotPlatformLoopDataFromDatabase(database as Database, input),
  resolveStudentAiTutorPolicyBeforeSnapshot: resolveStudentAiTutorPolicyFromPostgresHotPath,
  consumeAiCapabilityRateLimitBeforeSnapshot: consumeAiCapabilityRateLimitFromPostgresHotPath,
  getAITutorTokenUsageSinceBeforeSnapshot: getAITutorTokenUsageSinceFromPostgresHotPath,
  recordAITutorMessageBeforeSnapshot: recordAITutorMessageFromPostgresJournal,
  recordAITutorUsageBeforeSnapshot: recordAITutorUsageFromPostgresJournal,
  readAiTutorRateLimitEventsAfterSnapshot: readAiTutorRateLimitEventsFromPostgresHotPath,
  readDatabase,
  mutateDatabase: async <T>(mutator: (database: AiGovernancePersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database));
    return result as T;
  }
});

const learnerProfilePersistenceStore = createLearnerProfilePersistenceStore({
  readDatabase: async () => {
    const database = await readDatabase();
    return database as LearnerProfilePersistenceDatabase;
  },
  mutateDatabase: async <T>(mutator: (database: LearnerProfilePersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database));
    return result as T;
  }
});

const accommodationsPersistenceStore = createAccommodationsPersistenceStore({
  readDatabase: async () => {
    const database = await readDatabase();
    return database as AccommodationsPersistenceDatabase;
  },
  mutateDatabase: async <T>(mutator: (database: AccommodationsPersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database as AccommodationsPersistenceDatabase));
    return result as T;
  }
});

const novaLensPersistenceStore = createNovaLensPersistenceStore({
  readDatabase,
  mutateDatabase: async <T>(mutator: (database: NovaLensPersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database));
    return result as T;
  },
  canViewRun: (database, viewer, run) => canViewNovaLensRunFromNovaLensPersistence(database, viewer, run)
});

const aiTutorTranscriptAccessPersistenceStore = createAiTutorTranscriptAccessPersistenceStore({
  readDatabase: async () => {
    const database = await readDatabase();
    return database as AITutorTranscriptAccessPersistenceDatabase;
  },
  mutateDatabase: async <T>(mutator: (database: AITutorTranscriptAccessPersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database as AITutorTranscriptAccessPersistenceDatabase));
    return result as T;
  }
});

const contentSafetyPersistenceStore = createContentSafetyPersistenceStore({
  readDatabase: async () => {
    const database = await readDatabase();
    return database as ContentSafetyPersistenceDatabase;
  },
  mutateDatabase: async <T>(mutator: (database: ContentSafetyPersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database));
    return result as T;
  }
});

const aiGovernanceUserStore = createAiGovernanceUserStore({
  aiGovernancePersistenceStore,
  novaLensPersistenceStore
});

type ParentPostgresScopedRow = {
  scope_ready: boolean;
  user_records: unknown;
  student_profile_records: unknown;
  user_setting_records: unknown;
  guardian_link_records: unknown;
  school_membership_records: unknown;
  topic_records: unknown;
  question_records: unknown;
  attempt_records: unknown;
  hot_attempt_records: unknown;
  mistake_records: unknown;
  hot_mistake_records: unknown;
  lesson_progress_records: unknown;
  learning_event_records: unknown;
  hot_learning_event_records: unknown;
  visualization_session_records: unknown;
  ai_tutor_message_records: unknown;
  teacher_class_records: unknown;
  class_enrollment_records: unknown;
  assignment_records: unknown;
  submission_records: unknown;
  assignment_submission_attempt_records: unknown;
  assignment_grading_run_records: unknown;
  assignment_teacher_review_records: unknown;
  teacher_message_records: unknown;
  teacher_message_entry_records: unknown;
  teacher_notice_records: unknown;
  teacher_notice_recipient_records: unknown;
  teacher_review_lesson_records: unknown;
  teacher_report_records: unknown;
  reward_point_ledger_records: unknown;
  reward_redemption_records: unknown;
  gamification_event_records: unknown;
};

const parentPostgresScopedCollectionKeys = [
  "user_records",
  "student_profile_records",
  "user_setting_records",
  "guardian_link_records",
  "school_membership_records",
  "topic_records",
  "question_records",
  "attempt_records",
  "hot_attempt_records",
  "mistake_records",
  "hot_mistake_records",
  "lesson_progress_records",
  "learning_event_records",
  "hot_learning_event_records",
  "visualization_session_records",
  "ai_tutor_message_records",
  "teacher_class_records",
  "class_enrollment_records",
  "assignment_records",
  "submission_records",
  "assignment_submission_attempt_records",
  "assignment_grading_run_records",
  "assignment_teacher_review_records",
  "teacher_message_records",
  "teacher_message_entry_records",
  "teacher_notice_records",
  "teacher_notice_recipient_records",
  "teacher_review_lesson_records",
  "teacher_report_records",
  "reward_point_ledger_records",
  "reward_redemption_records",
  "gamification_event_records"
] as const satisfies ReadonlyArray<Exclude<keyof ParentPostgresScopedRow, "scope_ready">>;

const parentPostgresScopedReadStatementTimeoutMs = 5_000;
const parentProjectionArray = projectionArrayFromTeacherOpsFoundation as <T>(value: unknown) => T[];

async function readParentPostgresScopedDatabase(parentId: string) {
  await ensurePostgresStateTable();
  await ensurePostgresStudentActivityTables();
  const rows = await getPostgresClient().begin(async (sql) => {
    await sql`
      SELECT set_config(
        'statement_timeout',
        ${`${parentPostgresScopedReadStatementTimeoutMs}ms`},
        true
      )
    `;
    return sql<ParentPostgresScopedRow[]>`
    WITH scoped_state AS MATERIALIZED (
      SELECT
        state.payload->'guardian_links' AS guardian_links,
        state.payload->'teacher_reports' AS teacher_reports,
        state.payload->'teacher_message_entries' AS teacher_message_entries,
        state.payload->'teacher_notices' AS teacher_notices,
        state.payload->'teacher_notice_recipients' AS teacher_notice_recipients,
        state.payload->'teacher_review_lessons' AS teacher_review_lessons,
        state.payload->'assignment_submission_attempts' AS assignment_submission_attempts,
        state.payload->'assignment_grading_runs' AS assignment_grading_runs
      FROM app_state AS state
      WHERE state.id = ${stateRecordId}
        AND state.tenant_id = ${stateTenantId}
        AND state.state_kind = ${stateKind}
        AND state.schema_version = ${schemaVersion}
        AND jsonb_typeof(state.payload) = 'object'
        AND jsonb_typeof(state.payload->'guardian_links') = 'array'
        AND jsonb_typeof(state.payload->'teacher_reports') = 'array'
        AND jsonb_typeof(state.payload->'teacher_message_entries') = 'array'
        AND jsonb_typeof(state.payload->'teacher_notices') = 'array'
        AND jsonb_typeof(state.payload->'teacher_notice_recipients') = 'array'
        AND jsonb_typeof(state.payload->'teacher_review_lessons') = 'array'
        AND jsonb_typeof(state.payload->'assignment_submission_attempts') = 'array'
        AND jsonb_typeof(state.payload->'assignment_grading_runs') = 'array'
      LIMIT 1
    ),
    authorized_parent AS (
      SELECT projected_user.record AS user_record
      FROM projection_users AS projected_user
      WHERE projected_user.id = ${parentId}
        AND projected_user.role = 'parent'
        AND projected_user.id IS NOT DISTINCT FROM projected_user.record->>'id'
        AND projected_user.role IS NOT DISTINCT FROM projected_user.record->>'role'
        AND NULLIF(projected_user.record->>'disabled_at', '') IS NULL
      LIMIT 1
    ),
    guardian_link_records AS (
      SELECT link_record
      FROM scoped_state
      CROSS JOIN authorized_parent
      CROSS JOIN LATERAL jsonb_array_elements(scoped_state.guardian_links)
        AS link_items(link_record)
      WHERE link_record->>'parent_id' = ${parentId}
        AND link_record->>'status' = 'active'
        AND COALESCE(link_record->>'student_id', '') <> ''
    ),
    student_ids AS (
      SELECT DISTINCT link_record->>'student_id' AS student_id
      FROM guardian_link_records
    ),
    class_enrollment_records AS (
      SELECT projected_enrollment.record AS enrollment_record
      FROM projection_class_enrollments AS projected_enrollment
      WHERE projected_enrollment.student_id IN (SELECT student_id FROM student_ids)
        AND projected_enrollment.id IS NOT DISTINCT FROM projected_enrollment.record->>'id'
        AND projected_enrollment.class_id IS NOT DISTINCT FROM projected_enrollment.record->>'class_id'
        AND projected_enrollment.student_id IS NOT DISTINCT FROM projected_enrollment.record->>'student_id'
    ),
    class_ids AS (
      SELECT DISTINCT enrollment_record->>'class_id' AS class_id
      FROM class_enrollment_records
      WHERE COALESCE(enrollment_record->>'class_id', '') <> ''
    ),
    teacher_class_records AS (
      SELECT projected_class.record AS class_record
      FROM projection_teacher_classes AS projected_class
      WHERE projected_class.id IN (SELECT class_id FROM class_ids)
        AND projected_class.id IS NOT DISTINCT FROM projected_class.record->>'id'
        AND projected_class.teacher_id IS NOT DISTINCT FROM projected_class.record->>'teacher_id'
        AND projected_class.grade IS NOT DISTINCT FROM projected_class.record->>'grade'
    ),
    teacher_report_records AS (
      SELECT report_record
      FROM scoped_state
      CROSS JOIN LATERAL jsonb_array_elements(scoped_state.teacher_reports)
        AS report_items(report_record)
      WHERE report_record->>'type' = 'parent-summary'
        AND report_record->>'student_id' IN (SELECT student_id FROM student_ids)
        AND (
          NULLIF(report_record->>'class_id', '') IS NULL
          OR report_record->>'class_id' IN (SELECT class_id FROM class_ids)
        )
    ),
    teacher_message_records AS (
      SELECT projected_message.record AS message_record
      FROM projection_teacher_messages AS projected_message
      WHERE projected_message.record->>'guardian_id' = ${parentId}
        AND projected_message.record->>'student_id' IN (SELECT student_id FROM student_ids)
        AND projected_message.id IS NOT DISTINCT FROM projected_message.record->>'id'
        AND projected_message.teacher_id IS NOT DISTINCT FROM projected_message.record->>'teacher_id'
        AND projected_message.class_id IS NOT DISTINCT FROM NULLIF(projected_message.record->>'class_id', '')
        AND projected_message.student_id IS NOT DISTINCT FROM projected_message.record->>'student_id'
        AND (
          NULLIF(projected_message.record->>'class_id', '') IS NULL
          OR projected_message.record->>'class_id' IN (SELECT class_id FROM class_ids)
        )
    ),
    message_thread_ids AS (
      SELECT DISTINCT message_record->>'id' AS thread_id
      FROM teacher_message_records
      WHERE COALESCE(message_record->>'id', '') <> ''
    ),
    teacher_message_entry_records AS (
      SELECT entry_record
      FROM scoped_state
      CROSS JOIN LATERAL jsonb_array_elements(scoped_state.teacher_message_entries)
        AS entry_items(entry_record)
      WHERE entry_record->>'thread_id' IN (SELECT thread_id FROM message_thread_ids)
        AND (
          entry_record->>'sender_id' = ${parentId}
          OR entry_record->>'recipient_id' = ${parentId}
        )
    ),
    teacher_notice_recipient_records AS (
      SELECT recipient_record
      FROM scoped_state
      CROSS JOIN LATERAL jsonb_array_elements(scoped_state.teacher_notice_recipients)
        AS recipient_items(recipient_record)
      WHERE recipient_record->>'guardian_id' = ${parentId}
        AND recipient_record->>'student_id' IN (SELECT student_id FROM student_ids)
    ),
    notice_ids AS (
      SELECT DISTINCT recipient_record->>'notice_id' AS notice_id
      FROM teacher_notice_recipient_records
      WHERE COALESCE(recipient_record->>'notice_id', '') <> ''
    ),
    teacher_notice_records AS (
      SELECT notice_record
      FROM scoped_state
      CROSS JOIN LATERAL jsonb_array_elements(scoped_state.teacher_notices)
        AS notice_items(notice_record)
      WHERE notice_record->>'id' IN (SELECT notice_id FROM notice_ids)
        AND (
          NULLIF(notice_record->>'class_id', '') IS NULL
          OR notice_record->>'class_id' IN (SELECT class_id FROM class_ids)
        )
    ),
    review_lesson_ids AS (
      SELECT DISTINCT notice_record->>'source_id' AS review_lesson_id
      FROM teacher_notice_records
      WHERE notice_record->>'source_kind' = 'teacher-review-lesson'
        AND COALESCE(notice_record->>'source_id', '') <> ''
    ),
    teacher_review_lesson_records AS (
      SELECT review_record
      FROM scoped_state
      CROSS JOIN LATERAL jsonb_array_elements(scoped_state.teacher_review_lessons)
        AS review_items(review_record)
      WHERE review_record->>'id' IN (SELECT review_lesson_id FROM review_lesson_ids)
    ),
    teacher_ids AS (
      SELECT class_record->>'teacher_id' AS teacher_id
      FROM teacher_class_records
      UNION
      SELECT report_record->>'generated_by' AS teacher_id
      FROM teacher_report_records
      UNION
      SELECT message_record->>'teacher_id' AS teacher_id
      FROM teacher_message_records
      UNION
      SELECT notice_record->>'teacher_id' AS teacher_id
      FROM teacher_notice_records
    ),
    relevant_user_ids AS (
      SELECT user_record->>'id' AS user_id
      FROM authorized_parent
      UNION
      SELECT student_id AS user_id
      FROM student_ids
      UNION
      SELECT teacher_id AS user_id
      FROM teacher_ids
      WHERE COALESCE(teacher_id, '') <> ''
    ),
    user_records AS (
      SELECT projected_user.record AS user_record
      FROM projection_users AS projected_user
      WHERE projected_user.id IN (SELECT user_id FROM relevant_user_ids)
        AND projected_user.id IS NOT DISTINCT FROM projected_user.record->>'id'
        AND projected_user.role IS NOT DISTINCT FROM projected_user.record->>'role'
    ),
    student_profile_records AS (
      SELECT projected_profile.record AS profile_record
      FROM projection_student_profiles AS projected_profile
      WHERE projected_profile.user_id IN (SELECT user_id FROM relevant_user_ids)
        AND projected_profile.user_id IS NOT DISTINCT FROM projected_profile.record->>'user_id'
        AND projected_profile.grade IS NOT DISTINCT FROM projected_profile.record->>'grade'
    ),
    user_setting_records AS (
      SELECT projected_settings.record AS settings_record
      FROM projection_user_settings AS projected_settings
      WHERE projected_settings.user_id IN (
        SELECT user_id
        FROM relevant_user_ids
        WHERE user_id = ${parentId} OR user_id IN (SELECT student_id FROM student_ids)
      )
    ),
    school_membership_records AS (
      SELECT projected_membership.record AS membership_record
      FROM projection_school_memberships AS projected_membership
      WHERE projected_membership.user_id IN (SELECT teacher_id FROM teacher_ids)
        AND projected_membership.class_id IN (SELECT class_id FROM class_ids)
        AND projected_membership.role = 'teacher'
        AND projected_membership.user_id IS NOT DISTINCT FROM projected_membership.record->>'user_id'
        AND projected_membership.class_id IS NOT DISTINCT FROM NULLIF(projected_membership.record->>'class_id', '')
        AND projected_membership.role IS NOT DISTINCT FROM projected_membership.record->>'role'
    ),
    assignment_records AS (
      SELECT projected_assignment.record AS assignment_record
      FROM projection_assignments AS projected_assignment
      WHERE projected_assignment.class_id IN (SELECT class_id FROM class_ids)
        AND projected_assignment.id IS NOT DISTINCT FROM projected_assignment.record->>'id'
        AND projected_assignment.class_id IS NOT DISTINCT FROM projected_assignment.record->>'class_id'
    ),
    assignment_ids AS (
      SELECT DISTINCT assignment_record->>'id' AS assignment_id
      FROM assignment_records
      WHERE COALESCE(assignment_record->>'id', '') <> ''
    ),
    submission_records AS (
      SELECT projected_submission.record AS submission_record
      FROM projection_submissions AS projected_submission
      WHERE projected_submission.student_id IN (SELECT student_id FROM student_ids)
        AND projected_submission.assignment_id IN (SELECT assignment_id FROM assignment_ids)
        AND projected_submission.id IS NOT DISTINCT FROM projected_submission.record->>'id'
        AND projected_submission.assignment_id IS NOT DISTINCT FROM projected_submission.record->>'assignment_id'
        AND projected_submission.student_id IS NOT DISTINCT FROM projected_submission.record->>'student_id'
    ),
    submission_ids AS (
      SELECT DISTINCT submission_record->>'id' AS submission_id
      FROM submission_records
      WHERE COALESCE(submission_record->>'id', '') <> ''
    ),
    assignment_teacher_review_records AS (
      SELECT projected_review.record AS review_record
      FROM projection_assignment_teacher_reviews AS projected_review
      WHERE projected_review.submission_id IN (SELECT submission_id FROM submission_ids)
    ),
    assignment_submission_attempt_records AS (
      SELECT attempt_record
      FROM scoped_state
      CROSS JOIN LATERAL jsonb_array_elements(scoped_state.assignment_submission_attempts)
        AS attempt_items(attempt_record)
      WHERE attempt_record->>'submission_id' IN (SELECT submission_id FROM submission_ids)
    ),
    assignment_grading_run_records AS (
      SELECT grading_record
      FROM scoped_state
      CROSS JOIN LATERAL jsonb_array_elements(scoped_state.assignment_grading_runs)
        AS grading_items(grading_record)
      WHERE grading_record->>'submission_id' IN (SELECT submission_id FROM submission_ids)
    ),
    snapshot_attempt_records AS (
      SELECT projected_attempt.record AS attempt_record
      FROM projection_attempts AS projected_attempt
      WHERE projected_attempt.user_id IN (SELECT student_id FROM student_ids)
    ),
    hot_attempt_records AS (
      SELECT jsonb_build_object(
        'id', id,
        'user_id', user_id,
        'question_id', question_id,
        'selected_answer', selected_answer,
        'is_correct', is_correct,
        'duration_seconds', duration_seconds,
        'created_at', created_at
      ) AS attempt_record
      FROM practice_attempts
      WHERE user_id IN (SELECT student_id FROM student_ids)
    ),
    snapshot_mistake_records AS (
      SELECT projected_mistake.record AS mistake_record
      FROM projection_mistake_book_items AS projected_mistake
      WHERE projected_mistake.user_id IN (SELECT student_id FROM student_ids)
    ),
    hot_mistake_records AS (
      SELECT jsonb_build_object(
        'user_id', user_id,
        'question_id', question_id,
        'last_selected_answer', last_selected_answer,
        'correct_answer', correct_answer,
        'wrong_attempts', wrong_attempts,
        'first_wrong_at', first_wrong_at,
        'last_attempt_at', last_attempt_at,
        'mastered', mastered
      ) AS mistake_record
      FROM mistake_book_items
      WHERE user_id IN (SELECT student_id FROM student_ids)
    ),
    snapshot_learning_event_records AS (
      SELECT projected_event.record AS event_record
      FROM projection_learning_events AS projected_event
      WHERE projected_event.user_id IN (SELECT student_id FROM student_ids)
    ),
    hot_learning_event_records AS (
      SELECT jsonb_build_object(
        'id', id,
        'user_id', user_id,
        'type', type,
        'source', source,
        'grade', grade,
        'topic_id', topic_id,
        'question_id', question_id,
        'duration_seconds', duration_seconds,
        'created_at', created_at
      ) AS event_record
      FROM learning_events
      WHERE user_id IN (SELECT student_id FROM student_ids)
    ),
    question_ids AS (
      SELECT attempt_record->>'question_id' AS question_id
      FROM snapshot_attempt_records
      UNION
      SELECT attempt_record->>'question_id' AS question_id
      FROM hot_attempt_records
      UNION
      SELECT mistake_record->>'question_id' AS question_id
      FROM snapshot_mistake_records
      UNION
      SELECT mistake_record->>'question_id' AS question_id
      FROM hot_mistake_records
      UNION
      SELECT event_record->>'question_id' AS question_id
      FROM snapshot_learning_event_records
      UNION
      SELECT event_record->>'question_id' AS question_id
      FROM hot_learning_event_records
    ),
    student_grades AS (
      SELECT profile_record->>'grade' AS grade
      FROM student_profile_records
      WHERE profile_record->>'user_id' IN (SELECT student_id FROM student_ids)
      UNION
      SELECT class_record->>'grade' AS grade
      FROM teacher_class_records
    ),
    topic_records AS (
      SELECT projected_topic.record AS topic_record
      FROM projection_topics AS projected_topic
      WHERE projected_topic.grade IN (
        SELECT grade
        FROM student_grades
        WHERE COALESCE(grade, '') <> ''
      )
    ),
    question_records AS (
      SELECT projected_question.record AS question_record
      FROM projection_questions AS projected_question
      WHERE projected_question.id IN (
        SELECT question_id
        FROM question_ids
        WHERE COALESCE(question_id, '') <> ''
      )
    )
    SELECT
      TRUE AS scope_ready,
      COALESCE((SELECT jsonb_agg(user_record) FROM user_records), '[]'::jsonb) AS user_records,
      COALESCE((SELECT jsonb_agg(profile_record) FROM student_profile_records), '[]'::jsonb) AS student_profile_records,
      COALESCE((SELECT jsonb_agg(settings_record) FROM user_setting_records), '[]'::jsonb) AS user_setting_records,
      COALESCE((SELECT jsonb_agg(link_record) FROM guardian_link_records), '[]'::jsonb) AS guardian_link_records,
      COALESCE((SELECT jsonb_agg(membership_record) FROM school_membership_records), '[]'::jsonb) AS school_membership_records,
      COALESCE((SELECT jsonb_agg(topic_record) FROM topic_records), '[]'::jsonb) AS topic_records,
      COALESCE((SELECT jsonb_agg(question_record) FROM question_records), '[]'::jsonb) AS question_records,
      COALESCE((SELECT jsonb_agg(attempt_record) FROM snapshot_attempt_records), '[]'::jsonb) AS attempt_records,
      COALESCE((SELECT jsonb_agg(attempt_record) FROM hot_attempt_records), '[]'::jsonb) AS hot_attempt_records,
      COALESCE((SELECT jsonb_agg(mistake_record) FROM snapshot_mistake_records), '[]'::jsonb) AS mistake_records,
      COALESCE((SELECT jsonb_agg(mistake_record) FROM hot_mistake_records), '[]'::jsonb) AS hot_mistake_records,
      COALESCE((
        SELECT jsonb_agg(record)
        FROM projection_lesson_progress
        WHERE user_id IN (SELECT student_id FROM student_ids)
      ), '[]'::jsonb) AS lesson_progress_records,
      COALESCE((SELECT jsonb_agg(event_record) FROM snapshot_learning_event_records), '[]'::jsonb) AS learning_event_records,
      COALESCE((SELECT jsonb_agg(event_record) FROM hot_learning_event_records), '[]'::jsonb) AS hot_learning_event_records,
      COALESCE((
        SELECT jsonb_agg(record)
        FROM projection_visualization_sessions
        WHERE user_id IN (SELECT student_id FROM student_ids)
      ), '[]'::jsonb) AS visualization_session_records,
      COALESCE((
        SELECT jsonb_agg(record)
        FROM ai_tutor_message_journal
        WHERE user_id IN (SELECT student_id FROM student_ids)
      ), '[]'::jsonb) AS ai_tutor_message_records,
      COALESCE((SELECT jsonb_agg(class_record) FROM teacher_class_records), '[]'::jsonb) AS teacher_class_records,
      COALESCE((SELECT jsonb_agg(enrollment_record) FROM class_enrollment_records), '[]'::jsonb) AS class_enrollment_records,
      COALESCE((SELECT jsonb_agg(assignment_record) FROM assignment_records), '[]'::jsonb) AS assignment_records,
      COALESCE((SELECT jsonb_agg(submission_record) FROM submission_records), '[]'::jsonb) AS submission_records,
      COALESCE((SELECT jsonb_agg(attempt_record) FROM assignment_submission_attempt_records), '[]'::jsonb) AS assignment_submission_attempt_records,
      COALESCE((SELECT jsonb_agg(grading_record) FROM assignment_grading_run_records), '[]'::jsonb) AS assignment_grading_run_records,
      COALESCE((SELECT jsonb_agg(review_record) FROM assignment_teacher_review_records), '[]'::jsonb) AS assignment_teacher_review_records,
      COALESCE((SELECT jsonb_agg(message_record) FROM teacher_message_records), '[]'::jsonb) AS teacher_message_records,
      COALESCE((SELECT jsonb_agg(entry_record) FROM teacher_message_entry_records), '[]'::jsonb) AS teacher_message_entry_records,
      COALESCE((SELECT jsonb_agg(notice_record) FROM teacher_notice_records), '[]'::jsonb) AS teacher_notice_records,
      COALESCE((SELECT jsonb_agg(recipient_record) FROM teacher_notice_recipient_records), '[]'::jsonb) AS teacher_notice_recipient_records,
      COALESCE((SELECT jsonb_agg(review_record) FROM teacher_review_lesson_records), '[]'::jsonb) AS teacher_review_lesson_records,
      COALESCE((SELECT jsonb_agg(report_record) FROM teacher_report_records), '[]'::jsonb) AS teacher_report_records,
      COALESCE((
        SELECT jsonb_agg(record)
        FROM (
          SELECT cold.id, cold.student_id, cold.created_at, cold.record
          FROM public.projection_reward_point_ledger AS cold
          WHERE NOT EXISTS (
            SELECT 1 FROM public.reward_point_ledger AS hot
            WHERE hot.student_id = cold.student_id
              AND (hot.id = cold.id OR (hot.source_key IS NOT NULL
                AND pg_catalog.btrim(hot.source_key, ${"\t\n\v\f\r \u00a0\u1680\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u2028\u2029\u202f\u205f\u3000\ufeff"}) <> ''
                AND hot.source_key = cold.record->>'source_key'))
          )
          UNION ALL
          SELECT hot.id, hot.student_id, hot.created_at::text AS created_at, pg_catalog.to_jsonb(hot) AS record
          FROM public.reward_point_ledger AS hot
          INNER JOIN public.auth_users AS account ON account.id = hot.student_id
        ) AS merged_reward_ledger
        WHERE student_id IN (SELECT student_id FROM student_ids)
      ), '[]'::jsonb) AS reward_point_ledger_records,
      COALESCE((
        SELECT jsonb_agg(record)
        FROM projection_reward_redemptions
        WHERE student_id IN (SELECT student_id FROM student_ids)
      ), '[]'::jsonb) AS reward_redemption_records,
      COALESCE((
        SELECT jsonb_agg(record)
        FROM projection_gamification_events
        WHERE student_id IN (SELECT student_id FROM student_ids)
      ), '[]'::jsonb) AS gamification_event_records
    FROM scoped_state
    CROSS JOIN authorized_parent
    LIMIT 1
    `;
  });

  if (await learnerAuthorityIsInstalled()) return readDatabase();
  const rawRow = rows[0];
  if (
    rawRow?.scope_ready !== true
    || parentPostgresScopedCollectionKeys.some((key) => !Array.isArray(rawRow[key]))
  ) {
    throw new Error("Parent Postgres scoped state is unavailable.");
  }
  const row = scopeParentPostgresCollections(rawRow, parentId);
  if (!row) {
    throw new Error("Parent Postgres scoped state is unavailable.");
  }

  const database = emptyTeacherDashboardDatabase({
    users: parentProjectionArray<UserRecord>(row.user_records),
    student_profiles: parentProjectionArray<StudentProfileRecord>(row.student_profile_records),
    user_settings: parentProjectionArray<UserSettingsRecord>(row.user_setting_records),
    guardian_links: parentProjectionArray<GuardianLinkRecord>(row.guardian_link_records),
    school_memberships: parentProjectionArray<SchoolMembershipRecord>(row.school_membership_records),
    topics: parentProjectionArray<TopicRecord>(row.topic_records),
    questions: parentProjectionArray<QuestionRecord>(row.question_records),
    attempts: parentProjectionArray<AttemptRecord>(row.attempt_records),
    mistakes: parentProjectionArray<MistakeRecordRow>(row.mistake_records),
    lesson_progress: parentProjectionArray<LessonProgressRecord>(row.lesson_progress_records),
    learning_events: parentProjectionArray<LearningEventRecord>(row.learning_event_records),
    visualization_sessions: parentProjectionArray<VisualizationSessionRecord>(row.visualization_session_records),
    ai_tutor_messages: parentProjectionArray<AITutorMessageRecord>(row.ai_tutor_message_records),
    teacher_classes: parentProjectionArray<TeacherClassRecord>(row.teacher_class_records),
    class_enrollments: parentProjectionArray<ClassEnrollmentRecord>(row.class_enrollment_records),
    assignments: parentProjectionArray<AssignmentRecord>(row.assignment_records),
    submissions: parentProjectionArray<SubmissionRecord>(row.submission_records),
    assignment_submission_attempts: parentProjectionArray<AssignmentSubmissionAttemptRecord>(row.assignment_submission_attempt_records),
    assignment_grading_runs: parentProjectionArray<AssignmentGradingRunRecord>(row.assignment_grading_run_records),
    assignment_teacher_reviews: parentProjectionArray<AssignmentTeacherReviewRecord>(row.assignment_teacher_review_records),
    teacher_messages: parentProjectionArray<TeacherMessageRecord>(row.teacher_message_records),
    teacher_message_entries: parentProjectionArray<TeacherMessageEntryRecord>(row.teacher_message_entry_records),
    teacher_notices: parentProjectionArray<TeacherNoticeRecord>(row.teacher_notice_records),
    teacher_notice_recipients: parentProjectionArray<TeacherNoticeRecipientRecord>(row.teacher_notice_recipient_records),
    teacher_review_lessons: parentProjectionArray<TeacherReviewLessonRecord>(row.teacher_review_lesson_records),
    teacher_reports: parentProjectionArray<TeacherReportRecord>(row.teacher_report_records),
    reward_point_ledger: parentProjectionArray<RewardPointLedgerRecord>(row.reward_point_ledger_records),
    reward_redemptions: parentProjectionArray<RewardRedemptionRecord>(row.reward_redemption_records),
    gamification_events: parentProjectionArray<GamificationEventRecord>(row.gamification_event_records)
  });
  const questionTopicIds = new Map(database.questions.map((question) => [question.id, question.topic_id]));
  overlayTeacherAnalyticsHotActivityRowsFromTeacherOpsOperations({
    database,
    hotAttempts: parentProjectionArray<AttemptRecord>(row.hot_attempt_records),
    hotLearningEvents: parentProjectionArray<LearningEventRecord>(row.hot_learning_event_records),
    hotMistakes: parentProjectionArray<MistakeRecordRow>(row.hot_mistake_records),
    lessonSlugForTopic,
    topicIdForQuestionId: (questionId) => questionTopicIds.get(questionId) ?? null
  });
  databaseIndexCache.delete(database);
  return database;
}

async function readParentDatabaseForRead(parentId: string) {
  if (storageProvider !== "postgres") return readDatabase();
  if (await learnerAuthorityIsInstalled()) return readDatabase();
  return readParentPostgresScopedDatabase(parentId);
}

const parentAccessPersistenceStore = createParentAccessPersistenceStore({
  readDatabase: async () => {
    const database = await readDatabase();
    return database as ParentAccessPersistenceDatabase;
  },
  mutateDatabase: async <T>(mutator: (database: ParentAccessPersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database));
    return result as T;
  }
});

const parentChildSummaryDependencies = {
  latestStudentActivityAt: latestStudentActivityAtFromStudentActivity,
  motivationSummaryForStudent: (
    database: Database,
    studentId: string,
    now: Date
  ) => buildGamificationSummaryForDatabaseFromPersistence(
    database as unknown as GamificationSummaryPersistenceDatabase,
    studentId,
    now
  ),
  parentReportsForStudent: parentReportsForStudentFromParentReport,
  questionForId,
  rewardSummaryForStudent: (
    database: Database,
    studentId: string
  ) => rewardSummaryForStudentFromPersistence(
    database as unknown as GamificationRewardRedemptionPersistenceDatabase,
    studentId
  ),
  studentAverageMastery: studentAverageMasteryFromStudentActivity,
  toAssignment: toAssignmentFromTeacherOpsAssignment,
  toStudentSession: toAuthenticatedUser,
  toSubmission: toSubmissionFromTeacherOpsAssignment,
  toTeacherClass: toTeacherClassFromTeacherOpsClass,
  topicRecordForId,
  toTopicWithProgress,
  weeklyActivityForStudent: (
    database: Database,
    studentId: string,
    days: number
  ) => buildParentWeeklyActivityFromParentFoundation(database, studentId, days)
};

const buildParentChildSummaryForParentFoundation = createParentChildSummaryBuilderFromParentFoundation(
  parentChildSummaryDependencies,
  (database: ParentFoundationPersistenceDatabase) => database as Database
);

class ParentAuthorityRequiresFullMutation extends Error {}
async function withParentAuthorityMutation<T>(legacy: () => Promise<T>, full: () => Promise<T>): Promise<T> {
  try { return await legacy(); }
  catch (error) {
    // The scoped adapter chooses this branch while holding admission and before
    // invoking its business callback. The full writer retains all scope checks.
    if (error instanceof ParentAuthorityRequiresFullMutation) return full();
    throw error;
  }
}
const parentPostgresScopedMutationAdapter = storageProvider === "postgres"
  ? createParentPostgresScopedMutationAdapter({
      ensureSchema: ensurePostgresStateTable,
      getClient: () => getPostgresClient() as unknown as ParentPostgresClient,
      acquireStorageMutationCapability: async (sql) => {
        const capability = await acquirePostgresStorageMutationCapability(
          sql as unknown as PostgresReadinessTransaction, currentPostgresStorageReadinessState());
        if (await hasAuthorityInstallation(sql as unknown as PostgresExecutor)) throw new ParentAuthorityRequiresFullMutation();
        return capability;
      },
      advanceStorageReadinessAfterMutation: (sql, capability, currentRevision) => (
        advancePostgresStorageReadinessAfterMutation(
          sql as unknown as PostgresReadinessTransaction,
          capability as PostgresStorageMutationCapability,
          currentRevision
        )
      ),
      state: {
        id: stateRecordId,
        tenantId: stateTenantId,
        stateKind,
        schemaVersion
      }
    })
  : null;

const parentNoticePersistenceStore = createParentNoticePersistenceStore({
  readDatabase: async () => {
    const database = await readDatabase();
    return database as ParentNoticePersistenceDatabase;
  },
  readParentDatabase: readParentDatabaseForRead,
  mutateDatabase: async <T>(mutator: (database: ParentNoticePersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database));
    return result as T;
  },
  ...(parentPostgresScopedMutationAdapter
    ? { mutateMutationDatabase: <T>(scope: Parameters<typeof parentPostgresScopedMutationAdapter.mutateNoticeDatabase>[0], mutator: (database: ParentNoticePersistenceDatabase) => T) =>
        withParentAuthorityMutation(() => parentPostgresScopedMutationAdapter.mutateNoticeDatabase(scope, mutator), async () => await mutateDatabase(mutator) as T) }
    : {}),
  getParentChildSummaries: (database, user) => parentChildSummariesForFromParentFoundation(
    database as unknown as ParentFoundationPersistenceDatabase,
    user as unknown as ParentFoundationUserRecord,
    buildParentChildSummaryForParentFoundation
  )
});

const parentReportPersistenceStore = createParentReportPersistenceStore({
  readDatabase: async () => {
    const database = await readDatabase();
    return database as ParentReportPersistenceDatabase;
  },
  readParentDatabase: readParentDatabaseForRead,
  getParentChildSummaries: (database, user) => parentChildSummariesForFromParentFoundation(
    database as unknown as ParentFoundationPersistenceDatabase,
    user as unknown as ParentFoundationUserRecord,
    buildParentChildSummaryForParentFoundation
  )
});

const parentMessagePersistenceStore = createParentMessagePersistenceStore({
  readDatabase: async () => {
    const database = await readDatabase();
    return database as ParentMessagePersistenceDatabase;
  },
  readParentDatabase: readParentDatabaseForRead,
  mutateDatabase: async <T>(mutator: (database: ParentMessagePersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database as ParentMessagePersistenceDatabase));
    return result as T;
  },
  ...(parentPostgresScopedMutationAdapter
    ? {
        mutateMutationDatabase: <T>(scope: Parameters<typeof parentPostgresScopedMutationAdapter.mutateMessageDatabase>[0], mutator: (database: ParentMessagePersistenceDatabase) => T) =>
          withParentAuthorityMutation(() => parentPostgresScopedMutationAdapter.mutateMessageDatabase(scope, mutator), async () => await mutateDatabase(mutator) as T),
        readMutationDatabase: async (scope: Parameters<typeof parentPostgresScopedMutationAdapter.readMessageDatabase>[0]) => {
          if (await learnerAuthorityIsInstalled()) return readDatabase();
          const database = await parentPostgresScopedMutationAdapter.readMessageDatabase(scope);
          return await learnerAuthorityIsInstalled() ? readDatabase() : database;
        }
      }
    : {}),
  getParentChildSummaries: (database, user) => parentChildSummariesForFromParentFoundation(
    database as unknown as ParentFoundationPersistenceDatabase,
    user as unknown as ParentFoundationUserRecord,
    buildParentChildSummaryForParentFoundation
  ),
  getParentReportsForStudent: (database, studentId) => parentReportsForStudentFromParentReport(
    database as unknown as ParentReportPersistenceDatabase,
    studentId
  )
});

const parentFoundationPersistenceStore = createParentFoundationPersistenceStore({
  readDatabase: async () => {
    const database = await readDatabase();
    return database as ParentFoundationPersistenceDatabase;
  },
  readParentDatabase: readParentDatabaseForRead,
  buildParentChildSummary: buildParentChildSummaryForParentFoundation,
  toGuardianLink: (database, link) => toGuardianLinkFromParentAccess(database as ParentAccessPersistenceDatabase, link),
  toParentSession: (database, user) => toAuthenticatedUser(database as Database, user as UserRecord)?.user ?? null
});

const parentUserStore = createParentUserStore({
  parentAccessPersistenceStore,
  parentFoundationPersistenceStore,
  parentMessagePersistenceStore,
  parentNoticePersistenceStore,
  parentReportPersistenceStore
});

const gamificationRewardRedemptionPersistenceStore = createGamificationRewardRedemptionPersistenceStore({
  readDatabase: async () => {
    const database = await readDatabase();
    return database as GamificationRewardRedemptionPersistenceDatabase;
  },
  mutateDatabase: async <T>(mutator: (database: GamificationRewardRedemptionPersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database as GamificationRewardRedemptionPersistenceDatabase));
    return result as T;
  }
});

const gamificationGamePersistenceStore = createGamificationGamePersistenceStore({
  readDatabase: async () => {
    const database = await readDatabase();
    return database as GamificationGamePersistenceDatabase;
  },
  mutateDatabase: async <T>(mutator: (database: GamificationGamePersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database as GamificationGamePersistenceDatabase));
    return result as T;
  },
  buildGamificationSummaryForStudent: (database, studentId) =>
    buildGamificationSummaryForDatabaseFromPersistence(
      database as unknown as GamificationSummaryPersistenceDatabase,
      studentId,
      new Date()
    )
});

const gamificationCollectionsPersistenceStore = createGamificationCollectionsPersistenceStore({
  readDatabase: async () => {
    const database = await readDatabase();
    return database as unknown as GameCollectionsPersistenceDatabase;
  }
});

const practiceGameRewardsStore = createPracticeGameRewardsStore({
  readDatabase: async () => {
    const database = await readDatabase();
    return database as GamificationGamePersistenceDatabase;
  },
  mutateDatabase: async <T>(mutator: (database: GamificationGamePersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database as GamificationGamePersistenceDatabase));
    return result as T;
  }
});

const dolphinLeapPersistenceStore = createDolphinLeapPersistenceStore({
  readDatabase: async () => {
    const database = await readDatabase();
    return database as unknown as DolphinLeapPersistenceDatabase;
  },
  mutateDatabase: async <T>(mutator: (database: DolphinLeapPersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database as unknown as DolphinLeapPersistenceDatabase));
    return result as T;
  }
});

const gamificationIslandPersistenceStore = createGamificationIslandPersistenceStore({
  readDatabase: async () => {
    const database = await readDatabase();
    return database as unknown as PracticeIslandPersistenceDatabase;
  },
  mutateDatabase: async <T>(mutator: (database: PracticeIslandPersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database as unknown as PracticeIslandPersistenceDatabase));
    return result as T;
  }
});

const gamificationCampaignPersistenceStore = createGamificationCampaignPersistenceStore({
  mutateDatabase: async <T>(mutator: (database: GamificationCampaignPersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database as GamificationCampaignPersistenceDatabase));
    return result as T;
  },
  buildTeacherGamificationData: (database, user, classId) =>
    buildTeacherGamificationDataForUser(
      database as unknown as GamificationSummaryPersistenceDatabase,
      user as unknown as GamificationSummaryPersistenceDatabase["users"][number],
      classId,
      new Date()
    )
});

type StudentDashboardProjectionRow = {
  user_record: unknown;
  topic_records: unknown;
  question_records: unknown;
  lesson_progress_records: unknown;
  snapshot_attempt_records: unknown;
  hot_attempt_records: unknown;
  snapshot_mistake_records: unknown;
  hot_mistake_records: unknown;
  snapshot_learning_event_records: unknown;
  hot_learning_event_records: unknown;
  visualization_event_records: unknown;
  visualization_session_records: unknown;
};

type StudentDashboardCacheEntry = {
  expiresAt: number;
  value: DashboardData;
};

const studentDashboardCache = new Map<string, StudentDashboardCacheEntry>();
const studentDashboardInflight = new Map<string, Promise<DashboardData | null | undefined>>();
const studentDashboardCacheVersions = new Map<string, number>();

function projectedStudentDashboardArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? value as T[] : [];
}

function studentDashboardCacheTtlMs() {
  const parsed = Number.parseInt(process.env.MAIS_STUDENT_DASHBOARD_CACHE_TTL_MS ?? "", 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 15_000;
}

function studentDashboardCurriculumCacheKey(curriculumTrack?: CurriculumScope) {
  if (!curriculumTrack) return "default";
  if (typeof curriculumTrack === "string") return curriculumTrack;
  return `${curriculumTrack.region}:${curriculumTrack.publisher ?? ""}`;
}

function studentDashboardCacheKey(
  userId: string,
  grade: GradeId,
  curriculumTrack?: CurriculumScope
) {
  return `${userId}\u0000${grade}\u0000${studentDashboardCurriculumCacheKey(curriculumTrack)}`;
}

function clearStudentDashboardCacheForUser(userId: string) {
  const prefix = `${userId}\u0000`;
  const keys = new Set<string>();
  for (const key of studentDashboardCache.keys()) {
    if (key.startsWith(prefix)) keys.add(key);
  }
  for (const key of studentDashboardInflight.keys()) {
    if (key.startsWith(prefix)) keys.add(key);
  }
  for (const key of studentDashboardCacheVersions.keys()) {
    if (key.startsWith(prefix)) keys.add(key);
  }

  for (const key of keys) {
    studentDashboardCacheVersions.set(key, (studentDashboardCacheVersions.get(key) ?? 0) + 1);
    studentDashboardCache.delete(key);
    studentDashboardInflight.delete(key);
  }
}

function mergeStudentDashboardRecordsBy<T>(
  snapshotRecords: T[],
  hotRecords: T[],
  keyFor: (record: T) => string | null
) {
  const unkeyed: T[] = [];
  const keyed = new Map<string, T>();

  for (const record of [...snapshotRecords, ...hotRecords]) {
    const key = keyFor(record);
    if (!key) {
      unkeyed.push(record);
      continue;
    }
    keyed.set(key, record);
  }

  return [...unkeyed, ...keyed.values()];
}

// Shared by Dashboard and Progress so both include projection_attempts and live practice_attempts.
async function readStudentLearnerAuthorityDatabase(userId: string): Promise<Database | undefined> {
  return getPostgresClient().begin("isolation level repeatable read", async sql => {
    await configurePostgresAccountWriteTransaction(sql);
    await lockLearnerAuthority(sql, "shared");
    const view = await readLearnerAuthorityView(sql, currentLearnerAuthorityContent(), userId);
    if (!view) return undefined;
    await validateMutationActor(view as unknown as Database, sql);
    return view as unknown as Database;
  });
}

async function loadStudentGradeActivityDatabaseFromPostgresProjection(
  userId: string,
  grade: GradeId
): Promise<StudentActivityPersistenceDatabase | null | undefined> {
  if (storageProvider !== "postgres") return undefined;
  // Active authority must stay on its bounded, fail-closed read path.
  if (await learnerAuthorityIsInstalled()) return readStudentLearnerAuthorityDatabase(userId);

  try {
    await ensurePostgresStateTable();
    const rows = await getPostgresClient()<StudentDashboardProjectionRow[]>`
      WITH user_match AS (
        SELECT record AS user_record
        FROM projection_users
        WHERE id = ${userId}
        LIMIT 1
      ),
      topic_records AS (
        SELECT record AS topic_record
        FROM projection_topics
        WHERE grade = ${grade}
        ORDER BY sort_order ASC
      ),
      grade_topic_ids AS (
        SELECT topic_record->>'id' AS topic_id
        FROM topic_records
      ),
      lesson_progress_records AS (
        SELECT record AS progress_record
        FROM projection_lesson_progress
        WHERE user_id = ${userId}
          AND topic_id IN (SELECT topic_id FROM grade_topic_ids)
      ),
      snapshot_attempt_records AS (
        SELECT record AS attempt_record
        FROM projection_attempts
        WHERE user_id = ${userId}
      ),
      snapshot_mistake_records AS (
        SELECT record AS mistake_record
        FROM projection_mistake_book_items
        WHERE user_id = ${userId}
      ),
      snapshot_learning_event_records AS (
        SELECT record AS event_record
        FROM projection_learning_events
        WHERE user_id = ${userId}
          AND (
            grade = ${grade}
            OR topic_id IN (SELECT topic_id FROM grade_topic_ids)
          )
      ),
      hot_attempt_records AS (
        SELECT jsonb_build_object(
          'id', id,
          'user_id', user_id,
          'question_id', question_id,
          'selected_answer', selected_answer,
          'is_correct', is_correct,
          'duration_seconds', duration_seconds,
          'created_at', created_at
        ) AS attempt_record
        FROM practice_attempts
        WHERE user_id = ${userId}
      ),
      hot_mistake_records AS (
        SELECT jsonb_build_object(
          'user_id', user_id,
          'question_id', question_id,
          'last_selected_answer', last_selected_answer,
          'correct_answer', correct_answer,
          'wrong_attempts', wrong_attempts,
          'first_wrong_at', first_wrong_at,
          'last_attempt_at', last_attempt_at,
          'mastered', mastered
        ) AS mistake_record
        FROM mistake_book_items
        WHERE user_id = ${userId}
      ),
      hot_learning_event_records AS (
        SELECT jsonb_build_object(
          'id', id,
          'user_id', user_id,
          'type', type,
          'source', source,
          'grade', grade,
          'topic_id', topic_id,
          'question_id', question_id,
          'duration_seconds', duration_seconds,
          'created_at', created_at
        ) AS event_record
        FROM learning_events
        WHERE user_id = ${userId}
          AND (
            grade = ${grade}
            OR topic_id IN (SELECT topic_id FROM grade_topic_ids)
          )
      ),
      hot_visualization_event_records AS (
        SELECT jsonb_build_object(
          'id', id,
          'user_id', user_id,
          'topic_id', topic_id,
          'source', source,
          'created_at', created_at
        ) AS event_record
        FROM learning_events
        WHERE user_id = ${userId}
          AND type LIKE 'visualization-%'
          AND topic_id IN (SELECT topic_id FROM grade_topic_ids)
      ),
      question_ids AS (
        SELECT attempt_record->>'question_id' AS question_id
        FROM snapshot_attempt_records
        WHERE attempt_record->>'question_id' IS NOT NULL
        UNION
        SELECT mistake_record->>'question_id' AS question_id
        FROM snapshot_mistake_records
        WHERE mistake_record->>'question_id' IS NOT NULL
        UNION
        SELECT event_record->>'question_id' AS question_id
        FROM snapshot_learning_event_records
        WHERE event_record->>'question_id' IS NOT NULL
        UNION
        SELECT attempt_record->>'question_id' AS question_id
        FROM hot_attempt_records
        WHERE attempt_record->>'question_id' IS NOT NULL
        UNION
        SELECT mistake_record->>'question_id' AS question_id
        FROM hot_mistake_records
        WHERE mistake_record->>'question_id' IS NOT NULL
        UNION
        SELECT event_record->>'question_id' AS question_id
        FROM hot_learning_event_records
        WHERE event_record->>'question_id' IS NOT NULL
      )
      SELECT
        user_match.user_record AS user_record,
        COALESCE((SELECT jsonb_agg(topic_record) FROM topic_records), '[]'::jsonb) AS topic_records,
        COALESCE((
          SELECT jsonb_agg(record)
          FROM projection_questions
          WHERE id IN (SELECT question_id FROM question_ids)
        ), '[]'::jsonb) AS question_records,
        COALESCE((SELECT jsonb_agg(progress_record) FROM lesson_progress_records), '[]'::jsonb) AS lesson_progress_records,
        COALESCE((SELECT jsonb_agg(attempt_record) FROM snapshot_attempt_records), '[]'::jsonb) AS snapshot_attempt_records,
        COALESCE((SELECT jsonb_agg(attempt_record) FROM hot_attempt_records), '[]'::jsonb) AS hot_attempt_records,
        COALESCE((SELECT jsonb_agg(mistake_record) FROM snapshot_mistake_records), '[]'::jsonb) AS snapshot_mistake_records,
        COALESCE((SELECT jsonb_agg(mistake_record) FROM hot_mistake_records), '[]'::jsonb) AS hot_mistake_records,
        COALESCE((SELECT jsonb_agg(event_record) FROM snapshot_learning_event_records), '[]'::jsonb) AS snapshot_learning_event_records,
        COALESCE((SELECT jsonb_agg(event_record) FROM hot_learning_event_records), '[]'::jsonb) AS hot_learning_event_records,
        COALESCE((
          SELECT jsonb_agg(event_record)
          FROM (
            SELECT record AS event_record
            FROM projection_visualization_events
            WHERE user_id = ${userId}
              AND topic_id IN (SELECT topic_id FROM grade_topic_ids)
            UNION ALL
            SELECT event_record
            FROM hot_visualization_event_records
          ) AS visualization_events(event_record)
        ), '[]'::jsonb) AS visualization_event_records,
        COALESCE((
          SELECT jsonb_agg(record)
          FROM projection_visualization_sessions
          WHERE user_id = ${userId}
            AND topic_id IN (SELECT topic_id FROM grade_topic_ids)
        ), '[]'::jsonb) AS visualization_session_records
      FROM user_match
      LIMIT 1
    `;

    if (await learnerAuthorityIsInstalled()) return undefined;
    const row = rows[0];
    if (!row) return undefined;

    const user = projectedUserRecordFromAuthSessionPersistence(row.user_record);
    if (!user || user.role !== "student") return null;

    const attempts = mergeStudentDashboardRecordsBy(
      projectedStudentDashboardArray<AttemptRecord>(row.snapshot_attempt_records),
      projectedStudentDashboardArray<AttemptRecord>(row.hot_attempt_records),
      (attempt) => attempt.id || null
    );
    const mistakes = mergeStudentDashboardRecordsBy(
      projectedStudentDashboardArray<MistakeRecordRow>(row.snapshot_mistake_records),
      projectedStudentDashboardArray<MistakeRecordRow>(row.hot_mistake_records),
      (mistake) => `${mistake.user_id}:${mistake.question_id}`
    );
    const learningEvents = mergeStudentDashboardRecordsBy(
      projectedStudentDashboardArray<LearningEventRecord>(row.snapshot_learning_event_records),
      projectedStudentDashboardArray<LearningEventRecord>(row.hot_learning_event_records),
      (event) => event.id || null
    );
    const dashboardDatabase: StudentActivityPersistenceDatabase = {
      attempts,
      learning_events: learningEvents,
      lesson_progress: projectedStudentDashboardArray<LessonProgressRecord>(row.lesson_progress_records),
      mistakes,
      questions: projectedStudentDashboardArray<QuestionRecord>(row.question_records),
      topics: projectedStudentDashboardArray<TopicRecord>(row.topic_records),
      visualization_events: projectedStudentDashboardArray<VisualizationEventRecord>(row.visualization_event_records),
      visualization_sessions: projectedStudentDashboardArray<VisualizationSessionRecord>(row.visualization_session_records)
    };

    return dashboardDatabase;
  } catch {
    return undefined;
  }
}

async function getStudentDashboardDataFromPostgresProjection(
  userId: string,
  grade: GradeId,
  curriculumTrack?: CurriculumScope
): Promise<DashboardData | null | undefined> {
  const database = await loadStudentGradeActivityDatabaseFromPostgresProjection(userId, grade);
  if (!database) return database;
  return dashboardDataForStudentActivityDatabase(database, userId, grade, curriculumTrack, {
    contentUnavailableForProfile: (profile, selectedGrade) =>
      adaptiveContentUnavailableFor(profile, selectedGrade) ?? contentUnavailableFor(profile, selectedGrade),
    now: () => new Date(),
    topicMatchesCurriculum: (topic, scope) =>
      isCurriculumTopic(topic as TopicRecord, scope as CurriculumScope)
  });
}

async function getStudentProgressDataFromPostgresProjection(
  userId: string,
  grade: GradeId,
  window?: string | null,
  curriculumTrack?: CurriculumScope
): Promise<ProgressData | null | undefined> {
  const database = await loadStudentGradeActivityDatabaseFromPostgresProjection(userId, grade);
  if (!database) return database;
  return progressDataForStudentActivityDatabase(database, userId, grade, window, curriculumTrack, {
    contentUnavailableForProfile: contentUnavailableFor,
    now: () => new Date(),
    topicMatchesCurriculum: (topic, scope) =>
      isCurriculumTopic(topic as TopicRecord, scope as CurriculumScope)
  });
}

async function getCachedStudentDashboardData(
  userId: string,
  grade: GradeId,
  curriculumTrack?: CurriculumScope
): Promise<DashboardData | null | undefined> {
  if (await learnerAuthorityIsInstalled()) {
    const database = await readStudentLearnerAuthorityDatabase(userId);
    if (!database) return undefined;
    return dashboardDataForStudentActivityDatabase(database, userId, grade, curriculumTrack ?? defaultCurriculumTrack, {
      contentUnavailableForProfile: (profile, targetGrade) => adaptiveContentUnavailableFor(profile, targetGrade) ?? contentUnavailableFor(profile, targetGrade),
      now: () => new Date(),
      topicMatchesCurriculum: (topic, scope) => isCurriculumTopic(topic as TopicRecord, scope as CurriculumScope)
    });
  }
  const key = studentDashboardCacheKey(userId, grade, curriculumTrack);
  const nowMs = Date.now();
  const cached = studentDashboardCache.get(key);
  if (cached && cached.expiresAt > nowMs) return cached.value;
  if (cached) studentDashboardCache.delete(key);

  const inFlight = studentDashboardInflight.get(key);
  if (inFlight) return inFlight;

  const startedVersion = studentDashboardCacheVersions.get(key) ?? 0;
  const request = getStudentDashboardDataFromPostgresProjection(userId, grade, curriculumTrack)
    .then((value) => {
      const ttlMs = studentDashboardCacheTtlMs();
      if (value && ttlMs > 0 && (studentDashboardCacheVersions.get(key) ?? 0) === startedVersion) {
        studentDashboardCache.set(key, {
          expiresAt: Date.now() + ttlMs,
          value
        });
      }
      return value;
    })
    .finally(() => {
      if (studentDashboardInflight.get(key) === request) {
        studentDashboardInflight.delete(key);
      }
    });

  studentDashboardInflight.set(key, request);
  return request;
}

const lessonAuthorityIds = new AsyncLocalStorage<string[]>();
function lessonAuthorityCreateId() {
  const ids = lessonAuthorityIds.getStore();
  if (!ids) return randomUUID();
  const id = ids.shift();
  if (!id) throw new LearnerAuthorityError("undeclared-authority-resource");
  return id;
}
function afterLessonProgressUpdated(database: Database, { userId, lesson, progress, firstCompletion, updatedAt }: {
  userId: string; lesson: LessonRecord; progress: LessonProgressRecord; firstCompletion: boolean; updatedAt: string;
}, createId: () => string = lessonAuthorityCreateId) {
    const typedDatabase = database as Database;
    const typedLesson = lesson as LessonRecord;
    const typedProgress = progress as LessonProgressRecord;
    if (firstCompletion) {
      updateAdaptiveStateFromLessonOutcome(typedDatabase, userId, typedLesson, typedProgress, updatedAt);
      invalidateAdaptiveRecommendationCache(typedDatabase, userId, typedLesson.grade, typedLesson.topic_id);
    }

    completeMatchingAssignmentsFromStudentActivityPersistence({
      database: typedDatabase,
      userId,
      contentType: "lesson",
      targetIds: [typedLesson.slug, typedLesson.topic_id],
      now: updatedAt,
      score: 100,
      graded: true,
      feedbackEn: "Marked complete from the linked lesson.",
      feedbackZh: "已按連結課節完成狀態記錄。"
    });

    if (firstCompletion) {
      awardLessonCompletionReward(typedDatabase, {
        userId,
        lesson: typedLesson,
        completedAt: updatedAt
      }, createId);
    }
    clearStudentDashboardCacheForUser(userId);

}

const studentActivityPersistenceStore = createStudentActivityPersistenceStore({
  contentUnavailableForProfile: contentUnavailableFor,
  defaultCurriculumTrack,
  translateLessonTextEn: translateHjbHighDisplayTextEn,
  getFastDashboardData: getCachedStudentDashboardData,
  getFastProgressData: getStudentProgressDataFromPostgresProjection,
  readDatabase: async () => {
    const database = await readDatabase();
    return database as StudentActivityPersistenceDatabase;
  },
  readPublicDatabase: () => readPublicContentDatabase() as StudentActivityPersistenceDatabase,
  mutateDatabase: async <T>(mutator: (database: StudentActivityPersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database));
    return result as T;
  },
  mutateLessonProgress: (input, mutator) => mutateLessonProgressDatabase(input, database => mutator(database)),
  afterAppend: (database, { userId, latestRecord }) => {
    maybeAwardLearningStreakReward(database as Database, userId, new Date(latestRecord.created_at));
    clearStudentDashboardCacheForUser(userId);
  },
  afterMarkMistakeMastered: (database, { userId, questionId, topic, masteredAt }) => {
    awardMistakeReviewReward(database as Database, {
      userId,
      questionId,
      topic: topic as TopicRecord | null,
      masteredAt
    });
    clearStudentDashboardCacheForUser(userId);
  },
  afterMarkVisualizationSession: (database, {
    userId,
    moduleId,
    topicId,
    wasCompleted,
    updatedAt
  }) => {
    const mutableDatabase = database as Database;
    completeMatchingAssignmentsFromStudentActivityPersistence({
      database: mutableDatabase,
      userId,
      contentType: "visualization",
      targetIds: [moduleId, topicId],
      now: updatedAt,
      score: 100,
      graded: true,
      feedbackEn: "Marked complete from the linked visualization session.",
      feedbackZh: "已按連結視覺化探索記錄完成。"
    });

    if (!wasCompleted) {
      const topic = topicRecordForId(mutableDatabase, topicId);
      awardVisualizationCompletionReward(mutableDatabase, {
        userId,
        moduleId,
        topicId,
        topic,
        completedAt: updatedAt
      });
    }
    clearStudentDashboardCacheForUser(userId);
  },
  afterMarkResourceViewed: (database, { userId, resourceId, viewedAt }) => {
    completeMatchingAssignmentsFromStudentActivityPersistence({
      database: database as Database,
      userId,
      contentType: "resource",
      targetIds: [resourceId],
      now: viewedAt,
      score: 100,
      graded: true,
      feedbackEn: "Resource opened by the student.",
      feedbackZh: "學生已開啟指定資源。"
    });
  },
  afterSubmitAssessment: (database, { userId, assessmentId, submittedAt, score, graded }) => {
    completeMatchingAssignmentsFromStudentActivityPersistence({
      database: database as Database,
      userId,
      contentType: "assessment",
      targetIds: [assessmentId],
      now: submittedAt,
      score,
      graded,
      feedbackEn: "Auto-graded from the linked assessment submission.",
      feedbackZh: "已按連結測驗提交自動批改。"
    });
  },
  questionAnswerMatches: (question, selectedAnswer) =>
    questionAnswerMatches(question as QuestionRecord, selectedAnswer),
  questionMatchesCurriculum: (question, curriculumTrack) =>
    isCurriculumQuestion(question as QuestionRecord, curriculumTrack as CurriculumScope),
  dashboardContentUnavailableForProfile: (profile, grade) =>
    adaptiveContentUnavailableFor(profile, grade) ?? contentUnavailableFor(profile, grade),
  topicMatchesCurriculum: (topic, curriculumTrack) =>
    isCurriculumTopic(topic as TopicRecord, curriculumTrack as CurriculumScope),
  clearDatabaseCache: (database) => {
    databaseIndexCache.delete(database as Database);
  },
  afterUpdateLessonProgress: (database, details) => afterLessonProgressUpdated(database as Database, {
    ...details, lesson: details.lesson as LessonRecord, progress: details.progress as LessonProgressRecord
  }),
  adaptiveLearningDecision: (input) =>
    getAdaptiveLearningDecisionFromCompatibility({
      ...input,
      curriculumTrack: input.curriculumTrack as CurriculumScope
    }),
  refreshAdaptiveLearningRecommendation: (input) =>
    refreshAdaptiveLearningRecommendationFromCompatibility({
      ...input,
      curriculumTrack: input.curriculumTrack as CurriculumScope
    }),
  getFastLessonEntryTarget: getFastPostgresLessonEntryTarget,
  logLessonEntryTargetPerf: logLessonPerf,
  nowMs: () => Date.now(),
  afterSubmitQuestionAttempt: (database, { userId, question, correct, now }) => {
    const mutableDatabase = database as Database;
    const questionRecord = question as QuestionRecord;
    updateAdaptiveStateFromAttempt(mutableDatabase, userId, questionRecord, correct, now);
    updatePracticeAssignmentSubmissionsFromAttempt(mutableDatabase, userId, questionRecord, correct, now);
    if (correct) maybeAwardPracticeAccuracyReward(mutableDatabase, userId, questionRecord, now);
    clearStudentDashboardCacheForUser(userId);
  }
});

const authSessionPersistenceStore = createAuthSessionPersistenceStore({
  readDatabase: async () => {
    const database = await readDatabase();
    return database as AuthSessionPersistenceDatabase;
  },
  mutateDatabase: async <T>(mutator: (database: AuthSessionPersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database as AuthSessionPersistenceDatabase));
    return result as T;
  },
  lookupBeforeRead: getAuthenticatedUserByIdFromHotTables,
  lookupSessionBeforeRead: (userId, sessionRevision, signal) => signal
    ? getAuthenticatedUserForSessionForAiTutorAdmissionFromPostgresHotPath(userId, sessionRevision, signal)
    : getAuthenticatedUserForSessionFromPostgresHotTables(userId, sessionRevision),
  lookupSessionRevisionBeforeRead: getActiveUserSessionRevisionFromPostgresHotTables,
  createId: () => randomUUID(),
  createResetToken: () => randomBytes(32).toString("base64url"),
  demoAccountSeeds: seededExampleAccountSeeds,
  demoPassword: getDemoPassword(),
  hashPassword: hashPasswordFromAuthSessionPersistence,
  hashPasswordResetToken: hashPasswordResetTokenFromAuthSessionPersistence,
  initialStudentLessonProgressRecords: emptyLessonProgressRecords,
  passwordMatches: (password, user) => passwordMatchesFromAuthSessionPersistence(password, user as UserRecord),
  passwordResetTokenMaxAgeMs,
  publicContentDatabaseForExampleLogin: () => readPublicContentDatabase() as AuthSessionPersistenceDatabase,
  authenticateUserForLoginBeforeSnapshot: async (username, password) =>
    await authenticateUserForLoginFromHotTables(username, password) ??
    await authenticateUserForLoginJsonbProjection(username, password),
  createPasswordResetRequestBeforeSnapshot: createPasswordResetRequestInPostgresHotTables,
  resetUserPasswordBeforeSnapshot: resetUserPasswordInPostgresHotTables,
  updateSettingsBeforeSnapshot: updateUserSettingsInPostgresHotTables,
  fixedExampleScopeForUserId: fixedExampleAccountScopeForUserId,
  applyFixedExampleAccountScope: (database, userId) => {
    applyFixedExampleAccountScopeFromAuthSessionPersistence(database as AuthSessionPersistenceDatabase, userId, {
      fixedExampleScopeForUserId: fixedExampleAccountScopeForUserId,
      internalExampleAccountSeedForUserId
    });
  },
  isGradeAllowedForCurriculumProfile: authGradeAllowedForCurriculumProfile,
  studentSelectedGradePolicy: canPersistStudentSelectedGrade,
  fallbackAuthenticatedUser: storageFreeExampleAuthenticatedUser,
  mediaObjectUrlForKey: mediaObjectAccessUrl
});

const authProvisioningPersistenceStore = createAuthProvisioningPersistenceStore({
  createId: (prefix) => `${prefix}-${randomUUID()}`,
  createTemporaryPassword: createTemporaryPasswordFromAuthProvisioning,
  ensureClassStudentWorkRecords: (database, classId, studentId, now) =>
    ensureClassStudentWorkRecordsFromTeacherOpsClass({
      classId,
      createId: () => randomUUID(),
      database: database as unknown as TeacherOpsClassPersistenceDatabase,
      now,
      studentId
    }),
  hashPassword: hashPasswordFromAuthSessionPersistence,
  initialStudentLessonProgressRecords: emptyLessonProgressRecords,
  mutateDatabase: async <T>(mutator: (database: AuthProvisioningPersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database as AuthProvisioningPersistenceDatabase));
    return result as T;
  },
  now: () => new Date(),
  readDatabase: async () => {
    const database = await readDatabase();
    return database as AuthProvisioningPersistenceDatabase;
  }
});

const authAdminStoragePersistenceStore = createAuthAdminStoragePersistenceStore({
  configuredDbPath,
  databaseDirectory: dbDirectory,
  databasePath: dbPath,
  getHotAuthReadinessSnapshot: getPostgresHotAuthReadinessSnapshot,
  hotAuthDataLayerSummary,
  isVercelRuntime: () => Boolean(process.env.VERCEL || process.env.VERCEL_ENV),
  mutateDatabase: async <T>(mutator: (database: AuthAdminStoragePersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database as AuthAdminStoragePersistenceDatabase));
    return result as T;
  },
  now: () => new Date(),
  postgresUrlConfigured: Boolean(postgresUrl),
  readDatabase: async () => {
    const database = await readDatabase();
    return database as AuthAdminStoragePersistenceDatabase;
  },
  runPostgresHotAuthBackfill: runPostgresHotAuthBackfillForAdmin,
  schemaVersion,
  stateKind,
  stateRecordId,
  stateTenantId,
  storageProvider
});

const authUserStore = createAuthUserStore({
  authAdminStoragePersistenceStore,
  authProvisioningPersistenceStore,
  authSessionPersistenceStore,
  isGradeAllowedForCurriculumProfile: authGradeAllowedForCurriculumProfile,
  learnerProfilePersistenceStore
});

const teacherReminderPolicy: TeacherReminderPolicy = {
  enabled: true,
  thresholds: ["due-24h", "overdue-0h", "overdue-24h", "overdue-72h"],
  quietHours: {
    start: "21:00",
    end: "07:00"
  }
};

const teacherOpsReportPersistenceStore = createTeacherOpsReportPersistenceStore({
  readDatabase: async () => {
    const database = await readDatabase();
    return database as TeacherOpsReportPersistenceDatabase;
  },
  mutateDatabase: async <T>(mutator: (database: TeacherOpsReportPersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database as TeacherOpsReportPersistenceDatabase));
    return result as T;
  }
});

const teacherOpsOperationsPersistenceStore = createTeacherOpsOperationsPersistenceStore({
  analyticsDataFromPostgresProjection: getTeacherAnalyticsDataFromPostgresProjection,
  buildAnalyticsData: (database, userId, selectedClassId) => buildTeacherAnalyticsDataFromDatabase(database as Database, userId, selectedClassId),
  buildDashboardData: (database, userId) => buildTeacherDashboardDataFromDatabase(database as Database, userId),
  classProjection: (database, teacherClass) => toTeacherClassFromTeacherOpsClass(database as Database, teacherClass as TeacherClassRecord),
  collaboratorsForClass: (database, teacherClass) => collaboratorsForClassFromTeacherOpsClassCollaborator({
    database: database as unknown as TeacherOpsClassCollaboratorPersistenceDatabase,
    teacherClass: teacherClass as Parameters<typeof collaboratorsForClassFromTeacherOpsClassCollaborator>[0]["teacherClass"],
    teacherDisplayName: (sourceDatabase, teacherId) => teacherDisplayNameFromTeacherOpsFoundation(sourceDatabase as unknown as Database, teacherId)
  }),
  dashboardDataFromPostgresProjection: getTeacherDashboardDataFromPostgresProjection,
  getNotificationSummary: getWeComNotificationSummary,
  isStorageFreeExampleTeacher,
  missingWorkForClasses: (database, classes) => missingWorkItemsForClassesFromTeacherOpsReminder({
    database: database as unknown as TeacherOpsReminderPersistenceDatabase,
    classes: classes as TeacherOpsReminderPersistenceDatabase["teacher_classes"],
    isSubmissionComplete: (submission) => isSubmissionCompleteFromTeacherOpsAssignment(submission as SubmissionRecord)
  }),
  noticeProjection: (database, notice) => toTeacherNoticeFromTeacherOpsNotice(
    database as unknown as TeacherOpsNoticePersistenceDatabase,
    notice as unknown as Parameters<typeof toTeacherNoticeFromTeacherOpsNotice>[1]
  ),
  now: () => new Date(),
  prepTeamProjection: (database, team) => toPrepTeamFromTeacherOpsPrepTeam({
    database: database as unknown as TeacherOpsPrepTeamPersistenceDatabase,
    record: team as Parameters<typeof toPrepTeamFromTeacherOpsPrepTeam>[0]["record"],
    teacherDisplayName: (sourceDatabase, teacherId) => teacherDisplayNameFromTeacherOpsFoundation(sourceDatabase as unknown as Database, teacherId)
  }),
  readDatabase: async () => {
    const database = await readDatabase();
    return database as TeacherOpsOperationsPersistenceDatabase;
  },
  reminderPolicy: teacherReminderPolicy,
  reminderRunProjection: (database, run) => toTeacherReminderRunFromTeacherOpsReminder(
    database as unknown as TeacherOpsReminderPersistenceDatabase,
    run
  ),
  rosterProfilesForClass: (database, classId) => rosterProfilesForClassFromTeacherOpsRosterProfile(database as Database, classId),
  storageFreeExampleDatabase: (userId) => databaseWithStorageFreeExampleAccount(readPublicContentDatabase(), userId) as TeacherOpsOperationsPersistenceDatabase | null,
  teacherSessionProjection: (database, user) => toAuthenticatedUser(database as Database, user as UserRecord)?.user ?? null,
  termArchiveProjection: (archive) =>
    toTermArchiveFromTeacherOpsTermArchive(archive as TeacherOpsTermArchivePersistenceDatabase["term_archives"][number])
});

const teacherOpsForumPersistenceStore = createTeacherOpsForumPersistenceStore({
  createId: (prefix) => `${prefix}-${randomUUID()}`,
  displayNameForUser: (database, userId) => {
    const sourceDatabase = database as Database;
    const user = sourceDatabase.users.find((candidate) => candidate.id === userId);
    return studentProfileFor(sourceDatabase, userId)?.name ?? user?.username ?? "MAIS member";
  },
  mutateDatabase: async <T>(mutator: (database: TeacherOpsForumPersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database as TeacherOpsForumPersistenceDatabase));
    return result as T;
  },
  now: () => new Date(),
  readDatabase: async () => {
    const database = await readDatabase();
    return database as TeacherOpsForumPersistenceDatabase;
  }
});

const teacherOpsTermArchivePersistenceStore = createTeacherOpsTermArchivePersistenceStore({
  createId: () => randomUUID(),
  now: () => new Date(),
  readDatabase: async () => {
    const database = await readDatabase();
    return database as TeacherOpsTermArchivePersistenceDatabase;
  },
  mutateDatabase: async <T>(mutator: (database: TeacherOpsTermArchivePersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database as TeacherOpsTermArchivePersistenceDatabase));
    return result as T;
  },
  isSubmissionComplete: (submission) => isSubmissionCompleteFromTeacherOpsAssignment(submission as SubmissionRecord),
  rosterProfilesForClass: (database, classId) => rosterProfilesForClassFromTeacherOpsRosterProfile(database as Database, classId),
  toAssignment: (database, assignment) => toAssignmentFromTeacherOpsAssignment(database as Database, assignment as AssignmentRecord),
  toSubmission: (database, submission) => toSubmissionFromTeacherOpsAssignment(database as Database, submission as SubmissionRecord)
});

const teacherOpsMasteryTargetPersistenceStore = createTeacherOpsMasteryTargetPersistenceStore({
  createId: () => randomUUID(),
  now: () => new Date(),
  readDatabase: async () => {
    const database = await readDatabase();
    return database as TeacherOpsMasteryTargetPersistenceDatabase;
  },
  mutateDatabase: async <T>(mutator: (database: TeacherOpsMasteryTargetPersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database as TeacherOpsMasteryTargetPersistenceDatabase));
    return result as T;
  },
  teacherDisplayName: (database, teacherId) => teacherDisplayNameFromTeacherOpsFoundation(database as Database, teacherId),
  topicIdsForClass: (database, teacherClass) => topicIdsForClass(database as Database, teacherClass as TeacherClassRecord)
});

function studentGroupDisplayName(database: Database, studentId: string) {
  const profile = studentProfileFor(database, studentId);
  if (profile?.name) return profile.name;
  const studentUser = database.users.find((candidate) => candidate.id === studentId);
  return studentUser?.username ?? studentId;
}

const teacherOpsStudentGroupPersistenceStore = createTeacherOpsStudentGroupPersistenceStore({
  createId: () => randomUUID(),
  now: () => new Date(),
  readDatabase: async () => {
    const database = await readDatabase();
    return database as TeacherOpsStudentGroupPersistenceDatabase;
  },
  mutateDatabase: async <T>(mutator: (database: TeacherOpsStudentGroupPersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database as TeacherOpsStudentGroupPersistenceDatabase));
    return result as T;
  },
  studentDisplayName: (database, studentId) => studentGroupDisplayName(database as Database, studentId),
  topicIdsForClass: (database, teacherClass) => topicIdsForClass(database as Database, teacherClass as TeacherClassRecord)
});

const teacherOpsLearningPathPersistenceStore = createTeacherOpsLearningPathPersistenceStore({
  createId: () => randomUUID(),
  now: () => new Date(),
  readDatabase: async () => {
    const database = await readDatabase();
    return database as TeacherOpsLearningPathPersistenceDatabase;
  },
  mutateDatabase: async <T>(mutator: (database: TeacherOpsLearningPathPersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database as TeacherOpsLearningPathPersistenceDatabase));
    return result as T;
  }
});

const teacherOpsStudentProfilePersistenceStore = createTeacherOpsStudentProfilePersistenceStore({
  now: () => new Date(),
  readDatabase: async () => {
    const database = await readDatabase();
    return database as TeacherOpsStudentProfilePersistenceDatabase;
  },
  studentSessionProjection: (database, user) => toAuthenticatedUser(database as Database, user as UserRecord)?.user ?? null,
  classProjection: (database, teacherClass) => toTeacherClassFromTeacherOpsClass(database as Database, teacherClass as TeacherClassRecord),
  guardianLinkProjection: (database, link) => toGuardianLinkFromParentAccess(database as ParentAccessPersistenceDatabase, link),
  assignmentProjection: (database, assignment) => toAssignmentFromTeacherOpsAssignment(database as Database, assignment as AssignmentRecord),
  submissionProjection: (database, submission) => toSubmissionFromTeacherOpsAssignment(database as Database, submission as SubmissionRecord),
  messageProjection: (database, message) => toTeacherMessageFromTeacherOpsInbox(database as Database, message as TeacherMessageRecord),
  mistakeProjection: (database, mistake) => toMistakeBookItem(database as Database, mistake as MistakeRecordRow),
  topicIdsForClass: (database, teacherClass) => topicIdsForClass(database as Database, teacherClass as TeacherClassRecord),
  topicTitleProjection: (database, topic) => localizedTopicTitleForRecord(topic as TopicRecord),
  topicLabelForQuestion: (database, question) => topicLabelFor(database as Database, question as QuestionRecord),
  masteryTargetProjection: (database, target) => toTeacherStudentMasteryTargetFromTeacherOpsMasteryTarget({
    database: database as unknown as TeacherOpsMasteryTargetPersistenceDatabase,
    record: target as TeacherOpsMasteryTargetPersistenceDatabase["teacher_mastery_targets"][number],
    teacherDisplayName: (sourceDatabase, teacherId) => teacherDisplayNameFromTeacherOpsFoundation(sourceDatabase as unknown as Database, teacherId)
  })
});

const teacherOpsClassCollaboratorPersistenceStore = createTeacherOpsClassCollaboratorPersistenceStore({
  createId: () => randomUUID(),
  now: () => new Date(),
  mutateDatabase: async <T>(mutator: (database: TeacherOpsClassCollaboratorPersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database as TeacherOpsClassCollaboratorPersistenceDatabase));
    return result as T;
  },
  teacherDisplayName: (database, teacherId) => teacherDisplayNameFromTeacherOpsFoundation(database as Database, teacherId)
});

const teacherOpsPrepTeamPersistenceStore = createTeacherOpsPrepTeamPersistenceStore({
  createId: () => randomUUID(),
  now: () => new Date(),
  mutateDatabase: async <T>(mutator: (database: TeacherOpsPrepTeamPersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database as TeacherOpsPrepTeamPersistenceDatabase));
    return result as T;
  },
  gradeIsValid: (grade) => validGrades.has(grade),
  teacherDisplayName: (database, teacherId) => teacherDisplayNameFromTeacherOpsFoundation(database as Database, teacherId)
});

const teacherOpsReminderPersistenceStore = createTeacherOpsReminderPersistenceStore({
  createId: () => randomUUID(),
  now: () => new Date(),
  mutateDatabaseWithNoticeOutbox: async (teacherId, mutator) => {
    return mutateDatabaseWithTeacherNoticeEmailOutbox(
      teacherId,
      (database) => mutator(database as unknown as TeacherOpsReminderPersistenceDatabase)
    );
  },
  teacherOperationClassRecordsFor: (database, user) => teacherOperationClassRecordsForFromTeacherOpsOperations(database as Database, user as UserRecord),
  teacherCanMutateOperationsClass: (database, user, classId) =>
    teacherCanMutateOperationsClassFromTeacherOpsOperations(database as Database, user as UserRecord, classId),
  missingWorkItemsForClasses: (database, classes) => missingWorkItemsForClassesFromTeacherOpsReminder({
    database: database as unknown as TeacherOpsReminderPersistenceDatabase,
    classes: classes as TeacherOpsReminderPersistenceDatabase["teacher_classes"],
    isSubmissionComplete: (submission) => isSubmissionCompleteFromTeacherOpsAssignment(submission as SubmissionRecord)
  }),
  createNoticeRecord: ({
    database,
    teacher,
    teacherClass,
    subject,
    body,
    audience,
    assignmentId,
    dueAt,
    studentIds,
    now
  }) => createNoticeRecordFromTeacherOpsNotice({
    database: database as unknown as TeacherOpsNoticePersistenceDatabase,
    teacher: teacher as TeacherOpsNoticePersistenceDatabase["users"][number],
    teacherClass: teacherClass as TeacherOpsNoticePersistenceDatabase["teacher_classes"][number],
    subject,
    body,
    audience,
    assignmentId,
    dueAt,
    studentIds,
    now,
    createId: randomUUID,
    getNotificationSummary: getWeComNotificationSummary
  }),
  sendNotice: (input) => teacherOpsNoticePersistenceStore.sendTeacherNotice(input),
  recordDeliveryResult: async ({ runId, status }) => {
    await mutateDatabase((database) => {
      const run = database.teacher_reminder_runs.find((candidate) => candidate.id === runId);
      if (run) run.status = status;
    });
  },
  toTeacherReminderRun: toTeacherReminderRunFromTeacherOpsReminder
});

const teacherOpsRosterProfilePersistenceStore = createTeacherOpsRosterProfilePersistenceStore({
  now: () => new Date(),
  mutateDatabase: async <T>(mutator: (database: TeacherOpsRosterProfilePersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database as TeacherOpsRosterProfilePersistenceDatabase));
    return result as T;
  }
});

const teacherOpsRosterImportPersistenceStore = createTeacherOpsRosterImportPersistenceStore({
  addSchoolMembership: (database, membership) => addSchoolMembershipFromAuthProvisioning(database as Database, membership as Omit<SchoolMembershipRecord, "id">),
  classCurriculumTrack: (database, teacherClass) => (
    curriculumTrackForProfile(curriculumProfileForClass(database as Database, teacherClass as TeacherClassRecord)) ?? undefined
  ),
  createId: (prefix) => `${prefix}-${randomUUID()}`,
  createTemporaryPassword: createTemporaryPasswordFromAuthProvisioning,
  defaultSettings: defaultSettingsFromAuthSessionPersistence,
  ensureClassStudentWorkRecords: (database, classId, studentId, now) => ensureClassStudentWorkRecordsFromTeacherOpsClass({
    classId,
    createId: () => randomUUID(),
    database: database as unknown as TeacherOpsClassPersistenceDatabase,
    now,
    studentId
  }),
  hashPassword: hashPasswordFromAuthSessionPersistence,
  mutateDatabase: async <T>(mutator: (database: TeacherOpsRosterImportPersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database as TeacherOpsRosterImportPersistenceDatabase));
    return result as T;
  },
  now: () => new Date(),
  readDatabase: async () => {
    const database = await readDatabase();
    return database as TeacherOpsRosterImportPersistenceDatabase;
  },
  rosterProfilesForClass: (database, classId) => rosterProfilesForClassFromTeacherOpsRosterProfile(database as Database, classId)
});

const teacherOpsFoundationPersistenceStore = createTeacherOpsFoundationPersistenceStore({
  readDatabase: async () => {
    const database = await readDatabase();
    return database as TeacherOpsFoundationPersistenceDatabase;
  },
  getStorageFreeTeacherShellData,
  getTeacherShellDataFromPostgresProjection,
  teacherSessionProjection: (database, user) => toAuthenticatedUser(database as Database, user as UserRecord)?.user ?? null,
  classProjection: (database, teacherClass) => toTeacherClassFromTeacherOpsClass(database as Database, teacherClass as TeacherClassRecord),
  assignmentProjection: (database, assignment) => toAssignmentFromTeacherOpsAssignment(database as Database, assignment as AssignmentRecord),
  messageProjection: (database, message) => toTeacherMessageFromTeacherOpsInbox(database as Database, message as TeacherMessageRecord),
  resourceProjection: (database, resource) =>
    toTeachingResourceFromTeacherOpsResource(
      database as unknown as TeacherOpsResourcePersistenceDatabase,
      resource as unknown as TeachingResourceRecord
    ),
  assessmentProjection: (database, assessment) => toAssessmentFromTeacherOpsAssessment(database as Database, assessment as AssessmentRecord)
});

const teacherOpsAssignmentPersistenceStore = createTeacherOpsAssignmentPersistenceStore({
  readDatabase: async () => {
    const database = await readDatabase();
    return database as TeacherOpsAssignmentPersistenceDatabase;
  },
  mutateDatabase: async <T>(mutator: (database: TeacherOpsAssignmentPersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database as TeacherOpsAssignmentPersistenceDatabase));
    return result as T;
  },
  createId: randomUUID,
  toAssignment: (database, assignment) => toAssignmentFromTeacherOpsAssignment(database as Database, assignment as AssignmentRecord),
  toTeacherClass: (database, teacherClass) => toTeacherClassFromTeacherOpsClass(database as Database, teacherClass as TeacherClassRecord),
  toSubmission: (database, submission) => toSubmissionFromTeacherOpsAssignment(database as Database, submission as SubmissionRecord)
});

const teacherOpsClassPersistenceStore = createTeacherOpsClassPersistenceStore({
  createId: () => randomUUID(),
  gradeIsValid: (grade) => validGrades.has(grade),
  readDatabase: async () => {
    const database = await readDatabase();
    return database as TeacherOpsClassPersistenceDatabase;
  },
  mutateDatabase: async <T>(mutator: (database: TeacherOpsClassPersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database as TeacherOpsClassPersistenceDatabase));
    return result as T;
  },
  normalizeUsername: normalizeUsernameFromAuthSessionPersistence,
  now: () => new Date(),
  studentProfileFor: (database, studentId) => studentProfileFor(database as Database, studentId) ?? null,
  topicIdsForClass: (database, teacherClass) => topicIdsForClass(database as Database, teacherClass as TeacherClassRecord),
  isSubmissionComplete: (submission) => isSubmissionCompleteFromTeacherOpsAssignment(submission as SubmissionRecord),
  groupsForClass: (database, classId) =>
    listTeacherStudentGroupsForClassFromTeacherOpsStudentGroup({
      database: database as unknown as TeacherOpsStudentGroupPersistenceDatabase,
      classId,
      studentDisplayName: (groupDatabase, studentId) =>
        studentGroupDisplayName(groupDatabase as unknown as Database, studentId)
    }),
  topicOptionsForClass: (database, teacherClass) => {
    const source = database as Database;
    const topicById = new Map(source.topics.map((topic) => [topic.id, topic]));
    return topicIdsForClass(source, teacherClass as TeacherClassRecord)
      .map((topicId) => {
        const topic = topicById.get(topicId);
        return topic ? { id: topicId, title: localizedTopicTitleForRecord(topic) } : null;
      })
      .filter((option): option is TeacherClassTopicOption => option !== null);
  },
  learningPathsForClass: (database, classId) =>
    listTeacherLearningPathsForClassFromTeacherOpsLearningPath({
      database: database as unknown as TeacherOpsLearningPathPersistenceDatabase,
      classId
    }),
  toAssignment: (database, assignment) => toAssignmentFromTeacherOpsAssignment(database as Database, assignment as AssignmentRecord),
  toClassEnrollment: (database, enrollment) => toClassEnrollmentFromTeacherOpsClass(database as Database, enrollment as ClassEnrollmentRecord),
  toTeacherClass: (database, teacherClass) => toTeacherClassFromTeacherOpsClass(database as Database, teacherClass as TeacherClassRecord)
});

const teacherOpsSubmissionPersistenceStore = createTeacherOpsSubmissionPersistenceStore({
  readDatabase: async () => {
    const database = await readDatabase();
    return database as TeacherOpsSubmissionPersistenceDatabase;
  },
  mutateDatabase: async <T>(mutator: (database: TeacherOpsSubmissionPersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database as TeacherOpsSubmissionPersistenceDatabase));
    return result as T;
  },
  createId: randomUUID,
  now: () => new Date(),
  createGradingRunRecord: (database, submission, assignment, attempt, now, actorId) =>
    buildAIAssignmentGradingRun(
      database as Database,
      submission as SubmissionRecord,
      assignment as AssignmentRecord,
      attempt as AssignmentSubmissionAttemptRecord | null,
      now,
      actorId
    ),
  toGradingRun: (_database, run) => toAssignmentGradingRunFromTeacherOpsAssignment(run as AssignmentGradingRunRecord),
  toSubmission: (database, submission) => toSubmissionFromTeacherOpsAssignment(database as Database, submission as SubmissionRecord)
});

const teacherOpsClassroomWorkSamplePersistenceStore = createTeacherOpsClassroomWorkSamplePersistenceStore({
  createId: randomUUID,
  mutateDatabase: async <T>(mutator: (database: TeacherOpsClassroomWorkSamplePersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database as TeacherOpsClassroomWorkSamplePersistenceDatabase));
    return result as T;
  },
  normalizeObjectKey: normalizeStoredMediaObjectKey,
  now: () => new Date(),
  toWorkSample: (database, sample) =>
    classroomWorkSamplesForSessionFromTeacherOpsLiveSession({
      database: database as unknown as TeacherOpsLiveSessionPersistenceDatabase,
      sessionId: sample.session_id,
      studentNameForLiveAction: (sessionDatabase, studentId) => liveStudentNameFromTeacherOpsLiveSession(sessionDatabase, studentId),
      mediaObjectUrlFromKey,
      normalizeObjectKey: normalizeStoredMediaObjectKey
    }).find((candidate) => candidate.id === sample.id) as ClassroomWorkSample
});

const teacherOpsLiveSessionPersistenceStore = createTeacherOpsLiveSessionPersistenceStore({
  createLiveToolStateRecord: (database, session, now) =>
    defaultToolStateRecordForSessionFromTeacherOpsLiveSession({
      database,
      session,
      nowIso: now,
      studentIdsForClass: liveStudentIdsForClassFromTeacherOpsLiveSession,
      studentNameForLiveAction: (sessionDatabase, studentId) => liveStudentNameFromTeacherOpsLiveSession(sessionDatabase, studentId)
    }),
  createId: randomUUID,
  defaultMathWorkbenchState: defaultMathWorkbenchStateFromTeacherOpsLiveSession,
  defaultPromptOptions: defaultLivePromptOptionsFromTeacherOpsLiveSession,
  defaultRandomCallState: defaultRandomCallStateFromTeacherOpsLiveSession,
  defaultScreenSyncState: defaultScreenSyncStateFromTeacherOpsLiveSession,
  ensureLiveToolStateRecord: (database, session, now) =>
    ensureLiveToolStateRecordFromTeacherOpsLiveSession({
      database,
      session,
      nowIso: now,
      studentIdsForClass: liveStudentIdsForClassFromTeacherOpsLiveSession,
      studentNameForLiveAction: (sessionDatabase, studentId) => liveStudentNameFromTeacherOpsLiveSession(sessionDatabase, studentId)
    }),
  mediaObjectKeyFromPayload: (value) => normalizeStoredMediaObjectKey(
    mediaObjectReferenceFromUnknown(value)?.objectKey
  ),
  mutateDatabase: async <T>(mutator: (database: TeacherOpsLiveSessionPersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database as TeacherOpsLiveSessionPersistenceDatabase));
    return result as T;
  },
  now: () => new Date(),
  readDatabase: async () => {
    const database = await readDatabase();
    return database as TeacherOpsLiveSessionPersistenceDatabase;
  },
  // No-ops to [] off the Postgres hot path; on it, carries the freshest
  // learning-event rows so the live roster does not lag the app-state snapshot.
  readHotLearningEventsForUsers: readLearningEventsFastForUsers,
  normalizeWhiteboardStroke: normalizeWhiteboardStrokeFromTeacherOpsLiveSession,
  resolveLiveSessionContext: (database, teacherClass, topicId) => {
    const curriculumProfile = curriculumProfileForClass(database as Database, teacherClass as TeacherClassRecord);
    const topic = (topicId
      ? (database as Database).topics.find((candidate) =>
          isCurriculumTopic(candidate, curriculumProfile) &&
          candidate.id === topicId &&
          candidate.grade === teacherClass.grade
        )
      : null) ??
      (database as Database).topics.find((candidate) =>
        isCurriculumTopic(candidate, curriculumProfile) &&
        candidate.grade === teacherClass.grade
      );
    const lesson = topic ? lessonForTopicFromStudentActivity(database as Database, topic.id) : null;
    const topicTitle = topic ? localizedTopicTitleForRecord(topic) : null;

    return {
      lessonSlug: lesson?.slug,
      lessonTitle: lesson
        ? { en: lesson.title_en, zh: lesson.title_zh }
        : { en: `${teacherClass.grade} lesson`, zh: `${teacherClass.grade} 課節` },
      topicId: topic?.id,
      topicTitle,
      visualizationTitle: topicTitle
        ? { en: `${topicTitle.en} visualization`, zh: `${topicTitle.zh} 視覺化` }
        : { en: "Current visualization", zh: "目前視覺化" }
    };
  },
  studentIdsForClass: liveStudentIdsForClassFromTeacherOpsLiveSession,
  studentNameForLiveAction: (database, studentId) => liveStudentNameFromTeacherOpsLiveSession(database, studentId),
  timerForClient: timerForClientFromTeacherOpsLiveSession,
  toClass: (database, teacherClass) => toTeacherClassFromTeacherOpsClass(database as Database, teacherClass as TeacherClassRecord),
  toClassroomLiveSession: (_database, input) => classroomLiveSessionFromTeacherOpsLiveSession(input),
  toLiveSession: (database, session) => teacherLiveSessionFromTeacherOpsLiveSession({
    database,
    session,
    livePromptFromRecord: livePromptFromTeacherOpsLiveSession,
    liveResponseSummary: (sessionDatabase, prompt) => liveResponseSummaryFromTeacherOpsLiveSession({
      database: sessionDatabase,
      prompt,
      studentNameForLiveAction: (responseDatabase, studentId) => liveStudentNameFromTeacherOpsLiveSession(responseDatabase, studentId)
    }),
    studentIdsForClass: liveStudentIdsForClassFromTeacherOpsLiveSession,
    studentNameForLiveAction: (sessionDatabase, studentId) => liveStudentNameFromTeacherOpsLiveSession(sessionDatabase, studentId),
    mediaObjectUrlFromKey,
    normalizeObjectKey: normalizeStoredMediaObjectKey,
    nowIso: new Date().toISOString()
  })
});

const studentActivityUserStore = createStudentActivityUserStore({
  getAdaptiveContentUnavailableForCurriculum: studentAdaptiveContentUnavailableForCurriculum,
  getContentUnavailableForCurriculum: studentContentUnavailableForCurriculum,
  studentActivityPersistenceStore,
  teacherOpsLearningPathPersistenceStore,
  teacherOpsLiveSessionPersistenceStore
});

const teacherOpsInboxPersistenceStore = createTeacherOpsInboxPersistenceStore({
  readDatabase: async () => {
    const database = await readDatabase();
    return database as TeacherOpsInboxPersistenceDatabase;
  },
  mutateDatabase: async <T>(mutator: (database: TeacherOpsInboxPersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database as TeacherOpsInboxPersistenceDatabase));
    return result as T;
  },
  createId: randomUUID,
  now: () => new Date(),
  toInboxThread: (database, thread) => buildInboxThread(database as Database, thread as TeacherMessageRecord)
});

const teacherOpsLessonKitPersistenceStore = createTeacherOpsLessonKitPersistenceStore({
  buildGenerationContext: (database, lessonKit, actorId) => lessonKitGenerationContext(database as Database, lessonKit as TeacherLessonKitRecord, actorId),
  buildInitialSections: (database, lessonKit) => {
    const context = lessonKitGenerationContext(database as Database, lessonKit as TeacherLessonKitRecord);
    return context ? buildDeterministicTeacherLessonKitSections(context) : [];
  },
  createId: randomUUID,
  createLiveJoinCode: (database, teacherClass) => generateLiveJoinCodeFromTeacherOpsLiveSession(
    database,
    teacherClass,
    randomUUID,
    () => new Date()
  ),
  generateSectionsWithAi: generateTeacherLessonKitSectionsWithAI,
  livePromptOptionsFor: defaultLivePromptOptionsFromTeacherOpsLiveSession,
  mutateDatabase: async <T>(mutator: (database: TeacherOpsLessonKitPersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database as TeacherOpsLessonKitPersistenceDatabase));
    return result as T;
  },
  normalizeSections: normalizeLessonKitSectionsFromTeacherOpsLessonKit,
  now: () => new Date(),
  readDatabase: async () => {
    const database = await readDatabase();
    return database as TeacherOpsLessonKitPersistenceDatabase;
  },
  resourceUploadDirectory: teacherResourceUploadDirectory,
  resolveLessonKitTopic: (database, teacherClass, topicId, publisher) => {
    const sourceDatabase = database as Database;
    const sourceClass = teacherClass as TeacherClassRecord;
    const topic = sourceDatabase.topics.find((candidate) =>
      candidate.id === topicId &&
      candidate.grade === sourceClass.grade &&
      isMainlandLessonKitTopic(candidate, publisher)
    );
    if (!topic) return null;

    const lesson = lessonForTopicFromStudentActivity(sourceDatabase, topic.id);
    const topicTitle = localizedTopicTitleForRecord(topic);
    return {
      id: topic.id,
      title: topicTitle,
      lesson: lesson
        ? {
            slug: lesson.slug,
            title: { en: lesson.title_en, zh: lesson.title_zh, zhHans: lesson.title_zh }
          }
        : undefined
    };
  },
  toTeacherClass: (database, teacherClass) => toTeacherClassFromTeacherOpsClass(database as Database, teacherClass as TeacherClassRecord),
  topicOptionsForClasses: (database, classRecords) => mainlandLessonKitTopicOptions(database as Database, classRecords as TeacherClassRecord[])
});

const teacherOpsNoticePersistenceStore = createTeacherOpsNoticePersistenceStore({
  readDatabase: async () => {
    const database = await readDatabase();
    return database as TeacherOpsNoticePersistenceDatabase;
  },
  mutateDatabase: async <T>(mutator: (database: TeacherOpsNoticePersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database as TeacherOpsNoticePersistenceDatabase));
    return result as T;
  },
  createId: randomUUID,
  now: () => new Date(),
  getNotificationSummary: getWeComNotificationSummary,
  queueNoticeEmail: queueTeacherNoticeEmail,
  sendNotification: sendWeComGroupNotification,
  toNotice: (database, notice) => toTeacherNoticeFromTeacherOpsNotice(database, notice)
});

const teacherOpsResourcePersistenceStore = createTeacherOpsResourcePersistenceStore({
  readDatabase: async () => {
    const database = await readDatabase();
    return database as TeacherOpsResourcePersistenceDatabase;
  },
  mutateDatabase: async <T>(mutator: (database: TeacherOpsResourcePersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database as TeacherOpsResourcePersistenceDatabase));
    return result as T;
  },
  createId: randomUUID,
  gradeIsValid: (grade) => validGrades.has(grade),
  difficultyIsActive: isActiveDifficulty,
  storeResourceFile: async ({ storedFileName, bytes }) => {
    const storagePath = path.join(teacherResourceUploadDirectory, storedFileName);
    await mkdir(teacherResourceUploadDirectory, { recursive: true });
    await writeFile(storagePath, Buffer.from(bytes));
    return storagePath;
  },
  resourceProjection: (database, resource) =>
    toTeachingResourceFromTeacherOpsResource(database as TeacherOpsResourcePersistenceDatabase, resource),
  topicMatchesUserCurriculum: (database, topic, user) => {
    const curriculumProfile = curriculumProfileForUser(database as Database, user.id);
    return isCurriculumTopic(topic as TopicRecord, curriculumProfile);
  },
  topicOptionProjection: (_database, topic) => topicOptionFor(topic as TopicRecord)
});

const teacherOpsAssessmentPersistenceStore = createTeacherOpsAssessmentPersistenceStore({
  createId: randomUUID,
  safeExportFileName: safeUploadFileNameFromTeacherOpsResource,
  buildReviewLessonDraft: buildTeacherReviewLessonDraft,
  enrichReviewLessonPlan: async (plan) => {
    const database = await readDatabase();
    return maybeEnrichTeacherReviewLessonPlanWithLLM(plan, classProviderRegion(database, plan.classId, plan.teacherId));
  },
  renderReviewLessonMarkdown: renderTeacherReviewLessonMarkdown,
  renderReviewLessonPptx: renderTeacherReviewLessonPptx,
  readDatabase: async () => {
    const database = await readDatabase();
    return database as TeacherOpsAssessmentPersistenceDatabase;
  },
  mutateDatabase: async <T>(mutator: (database: TeacherOpsAssessmentPersistenceDatabase) => T | Promise<T>) => {
    const result = await mutateDatabase((database) => mutator(database as TeacherOpsAssessmentPersistenceDatabase));
    return result as T;
  },
});

const teacherOpsUserStore = createTeacherOpsUserStore({
  parentAccessPersistenceStore,
  teacherOpsAssessmentPersistenceStore,
  teacherOpsAssignmentPersistenceStore,
  teacherOpsClassCollaboratorPersistenceStore,
  teacherOpsClassPersistenceStore,
  teacherOpsClassroomWorkSamplePersistenceStore,
  teacherOpsForumPersistenceStore,
  teacherOpsFoundationPersistenceStore,
  teacherOpsInboxPersistenceStore,
  teacherOpsLessonKitPersistenceStore,
  teacherOpsLiveSessionPersistenceStore,
  teacherOpsMasteryTargetPersistenceStore,
  teacherOpsStudentGroupPersistenceStore,
  teacherOpsLearningPathPersistenceStore,
  teacherOpsNoticePersistenceStore,
  teacherOpsOperationsPersistenceStore,
  teacherOpsPrepTeamPersistenceStore,
  teacherOpsReminderPersistenceStore,
  teacherOpsReportPersistenceStore,
  teacherOpsResourcePersistenceStore,
  teacherOpsRosterImportPersistenceStore,
  teacherOpsRosterProfilePersistenceStore,
  teacherOpsStudentProfilePersistenceStore,
  teacherOpsSubmissionPersistenceStore,
  teacherOpsTermArchivePersistenceStore,
  teacherReportPreviewToCsv: teacherReportPreviewToCsvFromTeacherOps,
  teacherReportPreviewToPdf: teacherReportPreviewToPdfFromTeacherOps
});

type StudentGamificationSummaryProjectionRow = {
  user_records: unknown;
  student_profile_records: unknown;
  attempt_records: unknown;
  hot_attempt_records: unknown;
  learning_event_records: unknown;
  hot_learning_event_records: unknown;
  lesson_progress_records: unknown;
  visualization_session_records: unknown;
  class_records: unknown;
  enrollment_records: unknown;
  reward_point_ledger_records: unknown;
  reward_redemption_records: unknown;
  gamification_event_records: unknown;
};

async function getStudentGamificationSummaryFromPostgresProjection(
  studentId: string
): Promise<GamificationSummary | null | undefined> {
  if (storageProvider !== "postgres") return undefined;
  if (await learnerAuthorityIsInstalled()) return undefined;

  try {
    await ensurePostgresStateTable();
    const rows = await getPostgresClient()<StudentGamificationSummaryProjectionRow[]>`
      WITH user_match AS (
        SELECT
          state.payload,
          user_items.user_record
        FROM app_state AS state
        CROSS JOIN LATERAL jsonb_array_elements(COALESCE(state.payload->'users', '[]'::jsonb)) AS user_items(user_record)
        WHERE state.id = ${stateRecordId}
          AND user_items.user_record->>'id' = ${studentId}
        LIMIT 1
      ),
      current_enrollment_records AS (
        SELECT enrollment_items.enrollment_record
        FROM user_match
        CROSS JOIN LATERAL jsonb_array_elements(COALESCE(user_match.payload->'class_enrollments', '[]'::jsonb)) AS enrollment_items(enrollment_record)
        WHERE enrollment_items.enrollment_record->>'student_id' = ${studentId}
      ),
      class_ids AS (
        SELECT enrollment_record->>'class_id' AS class_id
        FROM current_enrollment_records
        WHERE enrollment_record->>'class_id' IS NOT NULL
      ),
      classmate_enrollment_records AS (
        SELECT enrollment_items.enrollment_record
        FROM user_match
        CROSS JOIN LATERAL jsonb_array_elements(COALESCE(user_match.payload->'class_enrollments', '[]'::jsonb)) AS enrollment_items(enrollment_record)
        WHERE enrollment_items.enrollment_record->>'class_id' IN (SELECT class_id FROM class_ids)
      ),
      classmate_ids AS (
        SELECT ${studentId} AS student_id
        UNION
        SELECT enrollment_record->>'student_id' AS student_id
        FROM classmate_enrollment_records
        WHERE enrollment_record->>'student_id' IS NOT NULL
      ),
      snapshot_attempt_records AS (
        SELECT attempt_items.attempt_record
        FROM user_match
        CROSS JOIN LATERAL jsonb_array_elements(COALESCE(user_match.payload->'attempts', '[]'::jsonb)) AS attempt_items(attempt_record)
        WHERE attempt_items.attempt_record->>'user_id' IN (SELECT student_id FROM classmate_ids)
      ),
      snapshot_learning_event_records AS (
        SELECT event_items.event_record
        FROM user_match
        CROSS JOIN LATERAL jsonb_array_elements(COALESCE(user_match.payload->'learning_events', '[]'::jsonb)) AS event_items(event_record)
        WHERE event_items.event_record->>'user_id' IN (SELECT student_id FROM classmate_ids)
      ),
      hot_attempt_records AS (
        SELECT jsonb_build_object(
          'id', id,
          'user_id', user_id,
          'question_id', question_id,
          'selected_answer', selected_answer,
          'is_correct', is_correct,
          'duration_seconds', duration_seconds,
          'created_at', created_at
        ) AS attempt_record
        FROM practice_attempts
        WHERE user_id IN (SELECT student_id FROM classmate_ids)
      ),
      hot_learning_event_records AS (
        SELECT jsonb_build_object(
          'id', id,
          'user_id', user_id,
          'type', type,
          'source', source,
          'grade', grade,
          'topic_id', topic_id,
          'question_id', question_id,
          'duration_seconds', duration_seconds,
          'created_at', created_at
        ) AS event_record
        FROM learning_events
        WHERE user_id IN (SELECT student_id FROM classmate_ids)
      )
      SELECT
        COALESCE((
          SELECT jsonb_agg(user_record)
          FROM jsonb_array_elements(COALESCE(user_match.payload->'users', '[]'::jsonb)) AS user_items(user_record)
          WHERE user_record->>'id' IN (SELECT student_id FROM classmate_ids)
        ), '[]'::jsonb) AS user_records,
        COALESCE((
          SELECT jsonb_agg(profile_record)
          FROM jsonb_array_elements(COALESCE(user_match.payload->'student_profiles', '[]'::jsonb)) AS profile_items(profile_record)
          WHERE profile_record->>'user_id' IN (SELECT student_id FROM classmate_ids)
        ), '[]'::jsonb) AS student_profile_records,
        COALESCE((SELECT jsonb_agg(attempt_record) FROM snapshot_attempt_records), '[]'::jsonb) AS attempt_records,
        COALESCE((SELECT jsonb_agg(attempt_record) FROM hot_attempt_records), '[]'::jsonb) AS hot_attempt_records,
        COALESCE((SELECT jsonb_agg(event_record) FROM snapshot_learning_event_records), '[]'::jsonb) AS learning_event_records,
        COALESCE((SELECT jsonb_agg(event_record) FROM hot_learning_event_records), '[]'::jsonb) AS hot_learning_event_records,
        COALESCE((
          SELECT jsonb_agg(progress_record)
          FROM jsonb_array_elements(COALESCE(user_match.payload->'lesson_progress', '[]'::jsonb)) AS progress_items(progress_record)
          WHERE progress_record->>'user_id' IN (SELECT student_id FROM classmate_ids)
        ), '[]'::jsonb) AS lesson_progress_records,
        COALESCE((
          SELECT jsonb_agg(session_record)
          FROM jsonb_array_elements(COALESCE(user_match.payload->'visualization_sessions', '[]'::jsonb)) AS session_items(session_record)
          WHERE session_record->>'user_id' IN (SELECT student_id FROM classmate_ids)
        ), '[]'::jsonb) AS visualization_session_records,
        COALESCE((
          SELECT jsonb_agg(class_record)
          FROM jsonb_array_elements(COALESCE(user_match.payload->'teacher_classes', '[]'::jsonb)) AS class_items(class_record)
          WHERE class_record->>'id' IN (SELECT class_id FROM class_ids)
        ), '[]'::jsonb) AS class_records,
        COALESCE((SELECT jsonb_agg(enrollment_record) FROM classmate_enrollment_records), '[]'::jsonb) AS enrollment_records,
        COALESCE((
          SELECT jsonb_agg(ledger_record) FROM (
            SELECT ledger_record
            FROM jsonb_array_elements(COALESCE(user_match.payload->'reward_point_ledger', '[]'::jsonb)) AS ledger_items(ledger_record)
            WHERE ledger_record->>'student_id' = ${studentId}
              AND NOT EXISTS (SELECT 1 FROM public.reward_point_ledger AS hot
                WHERE hot.student_id = ledger_record->>'student_id'
                  AND (hot.id = ledger_record->>'id' OR (hot.source_key IS NOT NULL
                    AND pg_catalog.btrim(hot.source_key, ${"\t\n\v\f\r \u00a0\u1680\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u2028\u2029\u202f\u205f\u3000\ufeff"}) <> ''
                    AND hot.source_key = ledger_record->>'source_key')))
            UNION ALL
            SELECT pg_catalog.to_jsonb(hot) FROM public.reward_point_ledger AS hot
            INNER JOIN public.auth_users AS account ON account.id = hot.student_id
            WHERE hot.student_id = ${studentId}
          ) AS merged_rewards
        ), '[]'::jsonb) AS reward_point_ledger_records,
        COALESCE((
          SELECT jsonb_agg(redemption_record)
          FROM jsonb_array_elements(COALESCE(user_match.payload->'reward_redemptions', '[]'::jsonb)) AS redemption_items(redemption_record)
          WHERE redemption_record->>'student_id' = ${studentId}
        ), '[]'::jsonb) AS reward_redemption_records,
        COALESCE((
          SELECT jsonb_agg(event_record)
          FROM jsonb_array_elements(COALESCE(user_match.payload->'gamification_events', '[]'::jsonb)) AS event_items(event_record)
          WHERE event_record->>'student_id' IN (SELECT student_id FROM classmate_ids)
        ), '[]'::jsonb) AS gamification_event_records
      FROM user_match
      LIMIT 1
    `;

    if (await learnerAuthorityIsInstalled()) return undefined;
    const row = rows[0];
    if (!row) return undefined;

    const attempts = mergeStudentDashboardRecordsBy(
      projectionArray<AttemptRecord>(row.attempt_records),
      projectionArray<AttemptRecord>(row.hot_attempt_records),
      (attempt) => attempt.id || null
    );
    const learningEvents = mergeStudentDashboardRecordsBy(
      projectionArray<LearningEventRecord>(row.learning_event_records),
      projectionArray<LearningEventRecord>(row.hot_learning_event_records),
      (event) => event.id || null
    );
    const database: GamificationSummaryPersistenceDatabase = {
      users: projectionArray<UserRecord>(row.user_records),
      student_profiles: projectionArray<StudentProfileRecord>(row.student_profile_records),
      attempts,
      learning_events: learningEvents,
      lesson_progress: projectionArray<LessonProgressRecord>(row.lesson_progress_records),
      visualization_sessions: projectionArray<VisualizationSessionRecord>(row.visualization_session_records),
      class_enrollments: projectionArray<ClassEnrollmentRecord>(row.enrollment_records),
      teacher_classes: projectionArray<TeacherClassRecord>(row.class_records),
      reward_point_ledger: projectionArray<RewardPointLedgerRecord>(row.reward_point_ledger_records),
      reward_redemptions: projectionArray<RewardRedemptionRecord>(row.reward_redemption_records),
      gamification_events: projectionArray<GamificationEventRecord>(row.gamification_event_records),
      reward_campaigns: []
    };

    return buildGamificationSummaryForDatabaseFromPersistence(database, studentId, new Date());
  } catch {
    return undefined;
  }
}

const gamificationSummaryPersistenceStore = createGamificationSummaryPersistenceStore({
  getFastStudentGamificationSummary: getStudentGamificationSummaryFromPostgresProjection,
  readDatabase: async () => {
    const database = await readDatabase();
    return database as GamificationSummaryPersistenceDatabase;
  }
});

const gamificationUserStore = createGamificationUserStore({
  gamificationCampaignPersistenceStore,
  gamificationGamePersistenceStore,
  gamificationRewardRedemptionPersistenceStore,
  gamificationSummaryPersistenceStore
});

const seedTopicById = new Map(seedTopics.map((topic) => [topic.id, topic]));

const localizedTopicTitleForRecord: (topic: TopicRecord) => LocalizedText =
  localizedTopicTitleForRecordFromStudentActivity as (topic: TopicRecord) => LocalizedText;

const isCurriculumTopic: (topic: TopicRecord, scope: CurriculumScope) => boolean =
  curriculumContentMatchesScopeFromAvailability as (topic: TopicRecord, scope: CurriculumScope) => boolean;

function isDefaultCurriculumTopic(topic: TopicRecord) {
  return isCurriculumTopic(topic, defaultCurriculumTrack);
}

const isCurriculumQuestion: (question: QuestionRecord, scope: CurriculumScope) => boolean =
  curriculumContentMatchesScopeFromAvailability as (question: QuestionRecord, scope: CurriculumScope) => boolean;

function isDefaultCurriculumQuestion(question: QuestionRecord) {
  return isCurriculumQuestion(question, defaultCurriculumTrack);
}

const topicLabelFor: (database: Database, question: QuestionRecord) => LocalizedText =
  topicLabelForFromStudentActivity as (database: Database, question: QuestionRecord) => LocalizedText;

const toPublicQuestion: (database: Database, question: QuestionRecord) => PublicQuestion =
  toPublicQuestionFromStudentActivity as (database: Database, question: QuestionRecord) => PublicQuestion;

function knowledgeComponentTopics(database: Database, grade?: GradeId, curriculumTrack: CurriculumScope = defaultCurriculumProfile): Topic[] {
  return database.topics
    .filter((topic) => isCurriculumTopic(topic, curriculumTrack) && (!grade || topic.grade === grade))
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((topic) => toTopicWithProgress(database, null, topic));
}

function knowledgeComponentQuestions(database: Database, grade?: GradeId, curriculumTrack: CurriculumScope = defaultCurriculumProfile): PublicQuestion[] {
  return database.questions
    .filter((question) => isCurriculumQuestion(question, curriculumTrack) && (!grade || question.grade === grade))
    .map((question) => toPublicQuestion(database, question));
}

const seedOnlyLessonSkills = new Map<string, KnowledgeComponent[]>();
function knowledgeComponentsForDatabase(database: Database, grade?: GradeId, curriculumTrack: CurriculumScope = defaultCurriculumProfile): KnowledgeComponent[] {
  const sourceOnly = seedOnlyLessonContent && database.topics === seedOnlyLessonContent.topics
    && database.questions === seedOnlyLessonContent.questions;
  const key = JSON.stringify([grade ?? null, curriculumTrack]);
  const cached = sourceOnly ? seedOnlyLessonSkills.get(key) : undefined;
  if (cached) return cached;
  const skills = buildKnowledgeComponents({
    topics: knowledgeComponentTopics(database, grade, curriculumTrack),
    questions: knowledgeComponentQuestions(database, grade, curriculumTrack)
  });
  if (sourceOnly) seedOnlyLessonSkills.set(key, freezeLessonContextValue(skills));
  return skills;
}

function adaptiveStatesForUser(database: Database, userId: string) {
  return database.adaptive_skill_state
    .filter((record) => record.user_id === userId)
    .map(adaptiveSkillStateFromRecordFromStudentActivityPersistence);
}

function upsertAdaptiveSkillState(database: Database, userId: string, state: AdaptiveSkillState) {
  const record = adaptiveSkillStateToRecordFromStudentActivityPersistence(userId, state);
  const index = database.adaptive_skill_state.findIndex(
    (candidate) => candidate.user_id === userId && candidate.skill_id === state.skillId
  );

  if (index >= 0) {
    database.adaptive_skill_state[index] = record;
  } else {
    database.adaptive_skill_state.push(record);
  }
}

function adaptiveSkillForQuestion(database: Database, question: QuestionRecord) {
  const components = knowledgeComponentsForDatabase(database, question.grade, question.curriculum_track).filter((skill) => skill.topicId === question.topic_id);
  const stage = question.difficulty === "Low" ? "foundation" : question.difficulty === "Medium" ? "fluency" : "transfer";
  return components.find((skill) => skill.id === `${question.topic_id}:${stage}`) ?? components[0] ?? null;
}

function adaptiveSkillForStage(skills: KnowledgeComponent[], stage: "foundation" | "fluency" | "transfer") {
  return skills.find((skill) => skill.id.endsWith(`:${stage}`)) ?? null;
}

function applyAdaptiveEvidence({
  database,
  userId,
  skill,
  correct,
  now
}: {
  database: Database;
  userId: string;
  skill: KnowledgeComponent;
  correct: boolean;
  now: string;
}) {
  const existing = database.adaptive_skill_state.find(
    (record) => record.user_id === userId && record.skill_id === skill.id
  );
  const currentState = existing
    ? adaptiveSkillStateFromRecordFromStudentActivityPersistence(existing)
    : createInitialAdaptiveSkillState(skill.id, now);
  const nextState = updateAdaptiveState({
    state: currentState,
    correct,
    now,
    misconceptionTags: skill.misconceptionTags
  });

  upsertAdaptiveSkillState(database, userId, nextState);
}

function updateLessonProgressFromAdaptiveState(database: Database, userId: string, topicId: string, now: string) {
  const topic = topicRecordForId(database, topicId);
  if (!topic) return;

  const topicSkillIds = new Set(knowledgeComponentsForDatabase(database, topic.grade, topic.curriculum_track)
    .filter((skill) => skill.topicId === topicId)
    .map((skill) => skill.id));
  const states = database.adaptive_skill_state
    .filter((record) => record.user_id === userId && topicSkillIds.has(record.skill_id));
  if (!states.length) return;

  const mastery = Math.round((states.reduce((sum, state) => sum + state.p_mastery, 0) / states.length) * 100);
  const status: TopicStatus = mastery >= 85 ? "completed" : "in-progress";
  const existing = database.lesson_progress.find(
    (progress) => progress.user_id === userId && progress.topic_id === topicId
  );
  if (existing) {
    existing.lesson_slug = existing.lesson_slug ?? lessonSlugForTopic(topicId);
    existing.mastery = mastery;
    existing.status = status;
    existing.started_at = existing.started_at ?? now;
    existing.completed_at = status === "completed" ? existing.completed_at ?? now : null;
    existing.duration_seconds = existing.duration_seconds ?? null;
    existing.checklist_state = existing.checklist_state ?? {};
    existing.updated_at = now;
  } else {
    database.lesson_progress.push({
      user_id: userId,
      topic_id: topicId,
      lesson_slug: lessonSlugForTopic(topicId),
      status,
      mastery,
      started_at: now,
      completed_at: status === "completed" ? now : null,
      duration_seconds: null,
      checklist_state: {},
      updated_at: now
    });
  }

  awardPracticeDrivenLessonCompletion(database, userId, topicId, now);
}

// Progress can say "completed" before every skill is confirmed. Both automatic
// reward paths require confirmed topic mastery; retrying the award after later
// evidence is safe because the ledger key is shared with legacy completion.
function awardPracticeDrivenLessonCompletion(database: Database, userId: string, topicId: string, completedAt: string) {
  const progress = database.lesson_progress.find(
    (candidate) => candidate.user_id === userId && candidate.topic_id === topicId
  );
  if (progress?.status !== "completed") return;

  const topic = topicRecordForId(database, topicId);
  if (!topic) return;
  const topicSkills = knowledgeComponentsForDatabase(database, topic.grade, topic.curriculum_track)
    .filter((skill) => skill.topicId === topicId);
  if (!topicSkills.length || !topicSkills.every((skill) => {
    const state = database.adaptive_skill_state.find(
      (record) => record.user_id === userId && record.skill_id === skill.id
    );
    return state && isMasteryConfirmed({ pMastery: state.p_mastery, correctStreak: state.correct_streak });
  })) return;

  const slug = progress.lesson_slug ?? lessonSlugForTopic(topicId);
  const lesson = database.lessons.find((candidate) => candidate.slug === slug);
  awardLessonCompletionReward(database, {
    userId,
    lesson: lesson ?? {
      slug,
      title_en: topic?.title_en ?? slug,
      title_zh: topic?.title_zh ?? slug
    },
    completedAt
  });
}

function adaptiveCacheTopicId(topicId?: string | null) {
  return topicId?.trim() || null;
}

function invalidateAdaptiveRecommendationCache(
  database: Database,
  userId: string,
  grade: GradeId,
  topicId?: string | null
) {
  const normalizedTopicId = adaptiveCacheTopicId(topicId);
  database.adaptive_recommendation_cache = database.adaptive_recommendation_cache.filter((record) => {
    if (record.user_id !== userId || record.grade !== grade) return true;
    if (!normalizedTopicId) return false;
    return record.topic_id !== null && record.topic_id !== normalizedTopicId;
  });
}

function updateAdaptiveStateFromAttempt(database: Database, userId: string, question: QuestionRecord, correct: boolean, now: string) {
  const skill = adaptiveSkillForQuestion(database, question);
  if (!skill) {
    updateLessonProgressFromAttempts(database, userId, question, now);
    invalidateAdaptiveRecommendationCache(database, userId, question.grade, question.topic_id);
    return;
  }

  applyAdaptiveEvidence({ database, userId, skill, correct, now });
  updateLessonProgressFromAdaptiveState(database, userId, question.topic_id, now);
  invalidateAdaptiveRecommendationCache(database, userId, question.grade, question.topic_id);
}

function clampUnit(value: number) {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function lessonPracticeQuestionIds(database: Database, lesson: LessonRecord) {
  return new Set(
    database.lesson_blocks
      .filter((block) => block.lesson_slug === lesson.slug)
      .flatMap((block) => block.practice_question_ids ?? [])
  );
}

function lessonOutcomeMetrics(
  database: Database,
  userId: string,
  lesson: LessonRecord,
  progress: LessonProgressRecord
) {
  const practiceQuestionIds = lessonPracticeQuestionIds(database, lesson);
  const attempts = database.attempts.filter((attempt) => {
    if (attempt.user_id !== userId) return false;
    if (practiceQuestionIds.size) return practiceQuestionIds.has(attempt.question_id);
    return questionForId(database, attempt.question_id)?.topic_id === lesson.topic_id;
  });
  const attemptedQuestionIds = new Set(attempts.map((attempt) => attempt.question_id));
  const checklistValues = Object.values(progress.checklist_state ?? {});
  const checklistRatio = checklistValues.length
    ? checklistValues.filter(Boolean).length / checklistValues.length
    : progress.status === "completed"
      ? 1
      : 0;
  const questionCoverage = practiceQuestionIds.size
    ? attemptedQuestionIds.size / practiceQuestionIds.size
    : attempts.length
      ? 1
      : 0;
  const accuracy = attempts.length
    ? attempts.filter((attempt) => attempt.is_correct).length / attempts.length
    : null;
  const estimatedSeconds = Math.max(lesson.estimated_minutes * 60, 60);
  const attemptDurationSeconds = attempts.reduce((sum, attempt) => sum + (attempt.duration_seconds ?? 0), 0);
  const duration = progress.duration_seconds ?? (attemptDurationSeconds > 0 ? attemptDurationSeconds : null);
  const timeSignal =
    typeof duration === "number" && Number.isFinite(duration) && duration > 0
      ? duration < estimatedSeconds * 0.2
        ? 0.45
        : duration <= estimatedSeconds * 2
          ? 1
          : 0.8
      : 0.75;
  const accuracySignal = accuracy ?? (progress.status === "completed" ? 0.7 : 0.35);
  const score =
    clampUnit(checklistRatio) * 0.35 +
    clampUnit(accuracySignal) * 0.35 +
    clampUnit(questionCoverage) * 0.2 +
    clampUnit(timeSignal) * 0.1;

  return {
    score: clampUnit(score),
    accuracy,
    questionCoverage: clampUnit(questionCoverage),
    attemptCount: attempts.length
  };
}

function applyRepeatedAdaptiveEvidence({
  database,
  userId,
  skill,
  correct,
  now,
  count
}: {
  database: Database;
  userId: string;
  skill: KnowledgeComponent | null;
  correct: boolean;
  now: string;
  count: number;
}) {
  if (!skill) return;
  for (let index = 0; index < count; index += 1) {
    applyAdaptiveEvidence({ database, userId, skill, correct, now });
  }
}

function updateAdaptiveStateFromLessonOutcome(
  database: Database,
  userId: string,
  lesson: LessonRecord,
  progress: LessonProgressRecord,
  now: string
) {
  if (progress.status !== "completed") return;

  const lessonTopic = topicRecordForId(database, lesson.topic_id);
  const topicSkills = knowledgeComponentsForDatabase(database, lesson.grade, lessonTopic?.curriculum_track ?? defaultCurriculumTrack).filter((skill) => skill.topicId === lesson.topic_id);
  if (!topicSkills.length) return;

  const metrics = lessonOutcomeMetrics(database, userId, lesson, progress);
  const foundation = adaptiveSkillForStage(topicSkills, "foundation");
  const fluency = adaptiveSkillForStage(topicSkills, "fluency");
  const transfer = adaptiveSkillForStage(topicSkills, "transfer");

  if (metrics.score >= 0.75) {
    applyRepeatedAdaptiveEvidence({ database, userId, skill: foundation, correct: true, now, count: 2 });
  } else if (metrics.score >= 0.55) {
    applyRepeatedAdaptiveEvidence({ database, userId, skill: foundation, correct: true, now, count: 1 });
  } else if (metrics.attemptCount > 0 && metrics.accuracy !== null && metrics.accuracy < 0.5) {
    applyRepeatedAdaptiveEvidence({ database, userId, skill: foundation, correct: false, now, count: 1 });
  }

  if (metrics.attemptCount >= 2 && metrics.accuracy !== null && metrics.accuracy >= 0.75 && metrics.questionCoverage >= 0.25) {
    applyRepeatedAdaptiveEvidence({ database, userId, skill: fluency, correct: true, now, count: 1 });
  } else if (metrics.attemptCount >= 2 && metrics.accuracy !== null && metrics.accuracy < 0.5) {
    applyRepeatedAdaptiveEvidence({ database, userId, skill: fluency, correct: false, now, count: 1 });
  }

  if (metrics.attemptCount >= 3 && metrics.accuracy !== null && metrics.accuracy >= 0.9 && metrics.score >= 0.85) {
    applyRepeatedAdaptiveEvidence({ database, userId, skill: transfer, correct: true, now, count: 1 });
  }
}

function toTopicRecordTopic(topic: TopicRecord, progress?: LessonProgressRecord | null): Topic {
  const curriculumProfile = profileForRecord(topic);
  return {
    id: topic.id,
    curriculumTrack: topic.curriculum_track,
    curriculumProfile,
    region: topic.curriculum_region ?? curriculumProfile.region,
    publisher: topic.textbook_publisher,
    canonicalTopicId: topic.canonical_topic_id ?? topic.id,
    grade: topic.grade,
    ...(topic.course_id && topic.course_label_en && topic.course_label_zh ? {
      courseId: topic.course_id,
      courseLabel: {
        en: topic.course_label_en,
        zh: topic.course_label_zh,
        ...(topic.course_label_zh_hans ? { zhHans: topic.course_label_zh_hans } : {})
      }
    } : {}),
    title: localizedTopicTitleForRecord(topic),
    description: { en: topic.description_en, zh: topic.description_zh },
    status: progress?.status ?? "not-started",
    difficulty: topic.difficulty,
    minutes: topic.minutes,
    mastery: progress?.mastery ?? 0
  };
}

function toTopicWithProgress(database: Database, userId: string | null, topic: TopicRecord): Topic {
  const progress = userId
    ? indexesForDatabase(database).lessonProgressByUserTopicId.get(userTopicProgressKey(userId, topic.id))
    : null;
  const seedTopic = seedTopicById.get(topic.id);

  if (!progress && !userId && seedTopic) return seedTopic;
  return toTopicRecordTopic(topic, progress);
}

const lessonProgressFor = (
  database: Database,
  userId: string,
  lesson: LessonRecord
) => (
  lessonProgressForFromStudentActivity as unknown as (
    database: Database,
    userId: string,
    lesson: LessonRecord
  ) => LessonProgressRecord | null
)(database, userId, lesson) ?? undefined;

const toMistakeBookItem: (database: Database, mistake: MistakeRecordRow) => MistakeBookItem | null =
  toMistakeBookItemFromStudentActivity as (database: Database, mistake: MistakeRecordRow) => MistakeBookItem | null;

const updateLessonProgressFromAttempts = (
  database: Database,
  userId: string,
  question: QuestionRecord,
  now: string
) => {
  updateLessonProgressFromAttemptsFromStudentActivity({
    database,
    userId,
    question,
    now,
    lessonSlugForTopic,
    questionForId: (questionId) => questionForId(database, questionId)
  });
  awardPracticeDrivenLessonCompletion(database, userId, question.topic_id, now);
};

function updatePracticeAssignmentSubmissionsFromAttempt(
  database: Database,
  userId: string,
  question: QuestionRecord,
  correct: boolean,
  now: string
) {
  completeMatchingAssignmentsFromStudentActivityPersistence({
    database,
    userId,
    contentType: "practice",
    targetIds: [question.id, question.topic_id],
    now,
    score: correct ? 100 : 0,
    graded: true,
    feedbackEn: correct ? "Auto-graded from the linked practice attempt." : "Auto-graded. Review the explanation and try again if retakes are allowed.",
    feedbackZh: correct ? "已按連結練習自動批改。" : "已自動批改。如允許重做，請重溫解釋後再試。"
  });
}

const toAuthenticatedLoginResult = (database: Database, user: UserRecord): AuthenticatedLoginResult | { status: "invalid" } =>
  authenticatedLoginResultFromAuthDatabaseFromAuthSessionPersistence({
    database,
    mediaObjectUrlForKey: mediaObjectAccessUrl,
    user
  });

type HotAuthRows = {
  users: UserRecord[];
  studentProfiles: StudentProfileRecord[];
  userSettings: UserSettingsRecord[];
  passwordResetTokens: PasswordResetTokenRecord[];
};

export const __userStoreAuthHotTableTestHooks = {
  ...createAuthHotTableTestHooksFromAuthSessionPersistence({
    mediaObjectUrlForKey: mediaObjectAccessUrl,
    passwordMatches: (candidatePassword, user) => passwordMatchesFromAuthSessionPersistence(candidatePassword, user as UserRecord)
  })
};

// Expose the existing progress paths for isolated behavioral regressions.
let scopedLessonContextObserverForIntegrationTest: (() => void) | undefined;
export const __userStoreScopedLessonTestHooks = {
  compareOriginal: postgresLessonContentProjectionsMatch,
  compareCandidate: postgresLessonContentProjectionsMatchByRecord,
  mutate: mutateLessonProgressDatabase,
  fullMutate: mutateDatabase,
  observeContext: (observer?: () => void) => {
    if (process.env.NODE_ENV !== "test") throw new Error("Scoped lesson observation is available only to tests.");
    scopedLessonContextObserverForIntegrationTest = observer;
  },
  normalize: normalizeDatabase,
  normalizeSeedOnly: (database: Partial<Database>) => normalizeDatabase(database, normalizedSeedOnlyLessonContent()),
  compact: compactDatabaseForPostgres,
  compactSeedOnly: (database: Database) => compactSeedOnlyLessonDatabase(database, normalizedSeedOnlyLessonContent()),
  complete: postgresStorageSnapshotContractIsComplete,
  completeSeedOnly: (database: unknown) => postgresStorageSnapshotContractIsCompleteWithContent(database, normalizedSeedOnlyLessonContent()),
  normalizationMatches: scopedLessonNormalizationMatches,
  createContext: createScopedLessonContext,
  merge: mergeScopedLessonContext,
  patch: scopedPostgresLessonPayloadPatch,
  skills: knowledgeComponentsForDatabase,
  afterUpdate: afterLessonProgressUpdated
};

export const __userStoreLessonCompletionRewardTestHooks = {
  updateAdaptiveStateFromAttempt,
  updateLessonProgressFromAdaptiveState,
  updateLessonProgressFromAttempts
};

const canUseTeacherArea: (user?: UserRecord | null) => user is UserRecord =
  canUseTeacherAreaFromTeacherOpsFoundation as (user?: UserRecord | null) => user is UserRecord;

const studentProfileFor: (database: Database, userId: string) => StudentProfileRecord | undefined =
  studentProfileForFromAuthSessionPersistence as (database: Database, userId: string) => StudentProfileRecord | undefined;

export type FishingGameCompletionResult = {
  status: "awarded" | "duplicate" | "capped" | "not-eligible" | "invalid-run";
  reward: {
    xp: number;
    rewardPoints: number;
    label: LocalizedText;
  };
  coins: number;
  topicId: string;
  gamification: GamificationSummary | null;
};

export const completeFishingGame = gamificationUserStore.completeFishingGame;

export type AdventureIslandEligibility = {
  eligible: boolean;
  reason: "ready" | "need-round-context" | "need-attempts" | "need-accuracy" | "mixed-topic" | "already-completed" | "invalid-round";
  dayKey: string;
  topicId: string | null;
  topicTitle: LocalizedText | null;
  roundKey: string;
  roundQuestionCount: number;
  requiredQuestionCount: number;
  attemptCount: number;
  correctCount: number;
  accuracyPercent: number;
  alreadyCompleted: boolean;
  completedAt: string | null;
  postAdventurePracticeEligible: boolean;
  rewardPreview: {
    xp: number;
    rewardPoints: number;
  };
};

export type AdventureIslandCompletionResult = {
  status: "awarded" | "duplicate" | "capped" | "not-eligible" | "invalid-run";
  eligibility: AdventureIslandEligibility;
  reward: {
    xp: number;
    rewardPoints: number;
    label: LocalizedText;
  };
  gamification: GamificationSummary | null;
};

export const getAdventureIslandEligibility = gamificationUserStore.getAdventureIslandEligibility;

export const completeAdventureIsland = gamificationUserStore.completeAdventureIsland;

export const getStudentPracticeIslandStars = gamificationIslandPersistenceStore.getPracticeIslandStars;

export const getStudentGameCollections = gamificationCollectionsPersistenceStore.getGameCollections;

export const getStudentPracticeGameCollection = practiceGameRewardsStore.getPracticeGameCollection;

export const claimStudentPracticeGameRewards = practiceGameRewardsStore.claimPracticeGameRewards;

export const getStudentDolphinLeapProgress = dolphinLeapPersistenceStore.getDolphinLeapProgress;

export const recordStudentDolphinLeaps = dolphinLeapPersistenceStore.recordDolphinLeaps;

export const awardStudentPracticeIslandStars = gamificationIslandPersistenceStore.awardPracticeIslandStars;

export const isGradeAllowedForCurriculumProfile = authUserStore.isGradeAllowedForCurriculumProfile;

export const authenticatedUserForCredentials = authUserStore.authenticatedUserForCredentials;

export const authenticateUser = authUserStore.authenticateUser;

export const shouldRetryDemoLoginAfterFastInvalid = authUserStore.shouldRetryDemoLoginAfterFastInvalid;

type LoginAuthProjectionRow = {
  user_record: unknown;
  profile_record: unknown;
  settings_record: unknown;
};

async function authenticateUserForLoginFromHotTables(username: string, password: string): Promise<LoginAuthResult | null> {
  if (!postgresHotAuthTablesEnabled()) return null;

  const normalizedIdentifier = normalizeUsernameFromAuthSessionPersistence(username);
  const normalizedEmailIdentifier = isLikelyEmailFromAuthSessionPersistence(username) ? normalizeEmailFromAuthSessionPersistence(username) : "";

  try {
    await ensurePostgresStateTable();
    const sql = getPostgresClient();
    const candidateRows = await sql<Record<string, unknown>[]>`
      SELECT *
      FROM auth_users
      WHERE disabled_at IS NULL
        AND (
          normalized_username = ${normalizedIdentifier}
          OR normalized_email = ${normalizedIdentifier}
          OR (${normalizedEmailIdentifier} <> '' AND normalized_email = ${normalizedEmailIdentifier})
        )
      ORDER BY CASE
        WHEN ${normalizedEmailIdentifier} <> '' AND normalized_email = ${normalizedEmailIdentifier} THEN 0
        WHEN normalized_username = ${normalizedIdentifier} THEN 1
        WHEN normalized_email = ${normalizedIdentifier} THEN 2
        ELSE 3
      END
      LIMIT 8
    `;
    const candidateUsers = candidateRows.map(projectedUserRecordFromAuthSessionPersistence).filter((row): row is UserRecord => Boolean(row));
    if (!candidateUsers.length) return null;

    const hotRows = await readPostgresHotAuthRowsForUserIds(sql, candidateUsers.map((user) => user.id));
    const usersById = new Map(hotRows.users.map((user) => [user.id, user]));
    const orderedUsers = candidateUsers
      .map((candidate) => usersById.get(candidate.id))
      .filter((user): user is UserRecord => Boolean(user));

    // Async pbkdf2 verification keeps the login request from blocking the event loop
    // while it hashes (~20-25ms of CPU per attempt, longer under cold-start throttling).
    return await authenticatedUserForAuthHotRowsAsync({
      hotRows: {
        users: orderedUsers,
        studentProfiles: hotRows.studentProfiles,
        userSettings: hotRows.userSettings
      },
      mediaObjectUrlForKey: mediaObjectAccessUrl,
      username,
      password,
      passwordMatches: (candidatePassword, user) => authPasswordMatchesAsyncFromAuthSessionPersistence(candidatePassword, user as UserRecord)
    });
  } catch {
    return null;
  }
}

async function authenticateUserForLoginJsonbProjection(username: string, password: string): Promise<LoginAuthResult | null> {
  if (storageProvider !== "postgres") return null;

  const normalizedIdentifier = normalizeUsernameFromAuthSessionPersistence(username);
  const normalizedEmailIdentifier = isLikelyEmailFromAuthSessionPersistence(username) ? normalizeEmailFromAuthSessionPersistence(username) : "";

  try {
    await ensurePostgresStateTable();
    const sql = getPostgresClient();
    const rows = await sql<LoginAuthProjectionRow[]>`
      WITH candidate_users AS (
        SELECT
          state.payload,
          user_items.user_record
        FROM app_state AS state
        CROSS JOIN LATERAL jsonb_array_elements(COALESCE(state.payload->'users', '[]'::jsonb)) AS user_items(user_record)
        WHERE state.id = ${stateRecordId}
          AND COALESCE(user_items.user_record->>'disabled_at', '') = ''
          AND (
            user_items.user_record->>'normalized_username' = ${normalizedIdentifier}
            OR user_items.user_record->>'normalized_email' = ${normalizedIdentifier}
            OR (${normalizedEmailIdentifier} <> '' AND user_items.user_record->>'normalized_email' = ${normalizedEmailIdentifier})
          )
      )
      SELECT
        candidate_users.user_record AS user_record,
        profile_items.profile_record AS profile_record,
        settings_items.settings_record AS settings_record
      FROM candidate_users
      LEFT JOIN LATERAL (
        SELECT profile_record
        FROM jsonb_array_elements(COALESCE(candidate_users.payload->'student_profiles', '[]'::jsonb)) AS profile_items(profile_record)
        WHERE profile_record->>'user_id' = candidate_users.user_record->>'id'
        LIMIT 1
      ) AS profile_items ON TRUE
      LEFT JOIN LATERAL (
        SELECT settings_record
        FROM jsonb_array_elements(COALESCE(candidate_users.payload->'user_settings', '[]'::jsonb)) AS settings_items(settings_record)
        WHERE settings_record->>'user_id' = candidate_users.user_record->>'id'
        LIMIT 1
      ) AS settings_items ON TRUE
      ORDER BY CASE
        WHEN ${normalizedEmailIdentifier} <> '' AND candidate_users.user_record->>'normalized_email' = ${normalizedEmailIdentifier} THEN 0
        WHEN candidate_users.user_record->>'normalized_username' = ${normalizedIdentifier} THEN 1
        WHEN candidate_users.user_record->>'normalized_email' = ${normalizedIdentifier} THEN 2
        ELSE 3
      END
      LIMIT 8
    `;

    for (const row of rows) {
      const user = projectedUserRecordFromAuthSessionPersistence(row.user_record);
      if (!user || userIsDisabledFromAuthSessionPersistence(user) || !passwordMatchesFromAuthSessionPersistence(password, user)) continue;

      const profile = projectedStudentProfileRecordFromAuthSessionPersistence(row.profile_record);
      if (!profile) return { status: "invalid" as const };

      if (user.role === "student" && !normalizeCurriculumTrack(profile.curriculum_track)) {
        return {
          status: "requires-curriculum-track" as const,
          role: user.role,
          user: {
            id: user.id,
            name: profile.name,
            username: user.username,
            grade: profile.grade
          }
        };
      }

      const session = authenticatedUserFromAuthRecordsFromAuthSessionPersistence({
        mediaObjectUrlForKey: mediaObjectAccessUrl,
        profile,
        settingsRecord: projectedUserSettingsRecordFromAuthSessionPersistence(row.settings_record),
        user
      });
      return session
        ? { status: "authenticated" as const, session, sessionRevision: user.session_revision }
        : { status: "invalid" as const };
    }

    return { status: "invalid" as const };
  } catch {
    return null;
  }
}

async function withLoginAuthorityProof<T extends { status: string }>(username: string, operation: () => Promise<T>): Promise<T | { status: "invalid" }> {
  if (!await learnerAuthorityIsInstalled()) return operation();
  const identifier = normalizeUsernameFromAuthSessionPersistence(username);
  const proofs = await getPostgresClient()<Array<{ user_id: string; generation: string; session_revision: number }>>`
    SELECT account.user_id,account.generation,actor.session_revision FROM learner_authority.accounts account
    JOIN public.auth_users actor ON actor.id=account.user_id WHERE account.mode<>'erased'
      AND (actor.normalized_username=${identifier} OR actor.normalized_email=${identifier})`;
  const result = await operation();
  const authenticated = result as T & { session?: AuthenticatedUser; sessionRevision?: number; accountGeneration?: string };
  if (result.status !== "authenticated" || !authenticated.session || authenticated.accountGeneration) return result;
  const proof = proofs.find(row => row.user_id === authenticated.session!.user.id && row.session_revision === authenticated.sessionRevision);
  if (!proof) return { status: "invalid" };
  authenticated.accountGeneration = proof.generation;
  return result;
}
export const authenticateUserForLogin: { (username: string, password: string): Promise<LoginAuthResult> } =
  (username, password) => withLoginAuthorityProof(username, () => authUserStore.authenticateUserForLogin(username, password)) as Promise<LoginAuthResult>;

export async function authenticateGoogleIdentityForLogin({
  providerSubject,
  email,
  emailVerified,
  displayName,
  requestedRole,
  grade,
  curriculumProfile,
  language,
  parentalConsent,
  theme
}: {
  providerSubject: string;
  email: string;
  emailVerified: boolean;
  displayName?: string;
  requestedRole?: "student" | "parent" | "teacher";
  grade?: GradeId;
  curriculumProfile?: CurriculumProfile;
  language?: Language;
  /**
   * Guardian consent for a *new* student account. The OAuth redirect cannot
   * carry it today (it would put a guardian's name and email in a URL), so this
   * is currently only supplied by non-redirect callers; without it, new student
   * provisioning is refused rather than silently creating an unconsented child
   * account. Existing accounts logging in or linking are unaffected.
   */
  parentalConsent?: ParentalConsentRecord;
  theme?: ThemeMode;
}) {
  const subject = providerSubject.trim();
  const normalizedEmail = normalizeEmailFromAuthSessionPersistence(email);
  const trimmedEmail = email.trim().toLowerCase();
  const role = requestedRole === "parent" || requestedRole === "teacher" ? requestedRole : "student";
  const name = cleanStudentProfileNameFromAuthSessionPersistence(displayName || trimmedEmail.split("@")[0] || "Google User");

  if (!subject || !emailVerified || !trimmedEmail || !isLikelyEmailFromAuthSessionPersistence(trimmedEmail) || !name) {
    return { status: "invalid" as const };
  }

  return mutateDatabase((database) => {
    const now = new Date().toISOString();
    const existingIdentity = database.auth_identities.find((identity) =>
      identity.provider === "google" && identity.provider_subject === subject
    );
    if (existingIdentity) {
      const user = database.users.find((candidate) => candidate.id === existingIdentity.user_id);
      if (!user || userIsDisabledFromAuthSessionPersistence(user)) return { status: "invalid" as const };
      existingIdentity.last_login_at = now;
      existingIdentity.email_at_link = trimmedEmail;
      const session = toAuthenticatedUser(database, user);
      return session
        ? { status: "authenticated" as const, session, sessionRevision: user.session_revision }
        : { status: "invalid" as const };
    }

    const existingEmailUser = database.users.find((candidate) => candidate.normalized_email === normalizedEmail);
    if (existingEmailUser) {
      if (userIsDisabledFromAuthSessionPersistence(existingEmailUser)) return { status: "invalid" as const };
      database.auth_identities.push({
        provider: "google",
        provider_subject: subject,
        user_id: existingEmailUser.id,
        email_at_link: trimmedEmail,
        created_at: now,
        last_login_at: now
      });
      const session = toAuthenticatedUser(database, existingEmailUser);
      return session
        ? { status: "linked" as const, session, sessionRevision: existingEmailUser.session_revision }
        : { status: "invalid" as const };
    }

    if (role === "teacher") {
      return { status: "teacher-invite-required" as const };
    }

    if (role === "student" && !parentalConsent) {
      return { status: "parental-consent-required" as const };
    }

    const effectiveCurriculumProfile = role === "student" && curriculumProfile
      ? normalizeStoredCurriculumProfile({ region: curriculumProfile.region, publisher: curriculumProfile.publisher })
      : curriculumProfileForTrack(defaultCurriculumTrack);
    const effectiveCurriculumTrack = curriculumTrackForProfile(effectiveCurriculumProfile);
    const selectedGrade = role === "student" && grade && validGrades.has(grade) ? grade : "S3";
    if (role === "student" && (!grade || !validGrades.has(grade) || !curriculumProfile)) {
      return { status: "invalid" as const };
    }

    const hashedPassword = hashPasswordFromAuthSessionPersistence(`google:${subject}:${randomUUID()}:${randomBytes(16).toString("hex")}`);
    const userId = `${role}-${randomUUID()}`;
    const user: UserRecord = {
      id: userId,
      username: trimmedEmail,
      normalized_username: normalizeUsernameFromAuthSessionPersistence(trimmedEmail),
      email: trimmedEmail,
      normalized_email: normalizedEmail,
      password_hash: hashedPassword.hash,
      password_salt: hashedPassword.salt,
      password_must_change: false,
      session_revision: 1,
      disabled_at: null,
      role,
      created_at: now,
      ...(role === "student" && parentalConsent ? { parental_consent: parentalConsent } : {})
    };

    database.users.push(user);
    database.auth_identities.push({
      provider: "google",
      provider_subject: subject,
      user_id: userId,
      email_at_link: trimmedEmail,
      created_at: now,
      last_login_at: now
    });
    database.student_profiles.push({
      user_id: userId,
      name,
      grade: selectedGrade,
      curriculum_track: effectiveCurriculumTrack,
      curriculum_region: effectiveCurriculumProfile.region,
      textbook_publisher: effectiveCurriculumProfile.publisher,
      avatar_id: role === "parent" ? "theta" : defaultStudentAvatarIdFromAuthSessionPersistence
    });
    database.user_settings.push({
      user_id: userId,
      language: language && validLanguages.has(language) ? language : effectiveCurriculumProfile.region === "MAINLAND" ? "zh-Hans" : "en",
      theme: theme && validThemes.has(theme) ? theme : "dark",
      selected_grade: selectedGrade,
      updated_at: now
    });
    if (role === "student") {
      database.lesson_progress.push(...emptyLessonProgressRecords(userId, now));
    }

    const session = toAuthenticatedUser(database, user);
    return session
      ? { status: "created" as const, session, sessionRevision: user.session_revision }
      : { status: "invalid" as const };
  });
}

const databaseWithStorageFreeExampleAccount = (database: Database, userId: string): Database | null =>
  storageFreeExampleDatabaseFromAuthSessionPersistence(database, userId, {
    exampleAccountSeeds: seededExampleAccountSeeds,
    fixedExampleScopeForUserId: fixedExampleAccountScopeForUserId
  }) as Database | null;

function isStorageFreeExampleTeacher(userId: string) {
  const records = storageFreeExampleAccountRecordsFromAuthSessionPersistence(userId, {
    exampleAccountSeeds: seededExampleAccountSeeds,
    fixedExampleScopeForUserId: fixedExampleAccountScopeForUserId
  });
  return Boolean(records && canUseTeacherArea(records.user as UserRecord));
}

// Seeded example accounts authenticate through the storage-free fallback, so their
// sessions stay valid even when the mutable database has no matching user row. Write
// paths, however, look the user up in the database and reject the mutation. This
// provisions the missing example-account rows so those writes succeed.
export async function ensureExampleTeacherProvisioned(userId: string) {
  if (!isStorageFreeExampleTeacher(userId)) return false;

  const records = storageFreeExampleAccountRecordsFromAuthSessionPersistence(userId, {
    exampleAccountSeeds: seededExampleAccountSeeds,
    fixedExampleScopeForUserId: fixedExampleAccountScopeForUserId
  });
  if (!records) return false;

  return mutateDatabase((database) => {
    if (database.users.some((candidate) => candidate.id === userId)) return false;

    database.users.push(records.user as UserRecord);
    if (!database.student_profiles.some((candidate) => candidate.user_id === userId)) {
      database.student_profiles.push(records.profile as StudentProfileRecord);
    }
    if (!database.user_settings.some((candidate) => candidate.user_id === userId)) {
      database.user_settings.push(records.settings as UserSettingsRecord);
    }
    return true;
  });
}

type AuthenticateFlexibleExampleAccountForLogin = {
  (
    input: Parameters<typeof authUserStore.authenticateFlexibleExampleAccountForLogin>[0]
  ): Promise<LoginAuthResult | { status: "not-example-account" }>;
};

export const authenticateFlexibleExampleAccountForLogin: AuthenticateFlexibleExampleAccountForLogin =
  input => withLoginAuthorityProof(input.username, () => authUserStore.authenticateFlexibleExampleAccountForLogin(input)) as ReturnType<AuthenticateFlexibleExampleAccountForLogin>;

export const createStudentUser = authUserStore.createStudentUser;
export const createTeacherUser = authUserStore.createTeacherUser;

export const createParentUser = authUserStore.createParentUser;

type CompleteStudentCurriculumTrackSelection = {
  (input: Parameters<typeof authUserStore.completeStudentCurriculumTrackSelection>[0]): Promise<LoginAuthResult>;
};

export const completeStudentCurriculumTrackSelection: CompleteStudentCurriculumTrackSelection =
  input => withLoginAuthorityProof(input.username, () => authUserStore.completeStudentCurriculumTrackSelection(input)) as ReturnType<CompleteStudentCurriculumTrackSelection>;

export const validateSchoolProvisioning = authUserStore.validateSchoolProvisioning;
export const createSchoolProvisioningBatch = authUserStore.createSchoolProvisioningBatch;
export const getProvisioningBatchForAdmin = authUserStore.getProvisioningBatchForAdmin;
export const getProvisioningBatchCredentialCsvForAdmin = authUserStore.getProvisioningBatchCredentialCsvForAdmin;

export const changeAuthenticatedUserPassword = authUserStore.changeAuthenticatedUserPassword;

type PasswordResetRequestResult = {
  token: string;
  expiresAt: string;
  email?: string;
  username: string;
};

async function createPasswordResetRequestInPostgresHotTables(identifier: string): Promise<PasswordResetRequestResult | null | undefined> {
  if (!postgresHotAuthTablesEnabled()) return undefined;

  const normalizedIdentifier = normalizeUsernameFromAuthSessionPersistence(identifier);
  if (!normalizedIdentifier) return null;

  try {
    await ensurePostgresStateTable();
    return getPostgresClient().begin(async (sql) => {
      await sql`
        SELECT
          pg_catalog.set_config('search_path', 'pg_catalog, public', true),
          pg_catalog.set_config('lock_timeout', '1000ms', true),
          pg_catalog.set_config('statement_timeout', '5000ms', true)
      `;
      const storageCapability = await acquirePostgresStorageMutationCapability(
        sql as unknown as PostgresReadinessTransaction,
        currentPostgresStorageReadinessState()
      );

      const candidateRows = await sql<Record<string, unknown>[]>`
        SELECT *
        FROM public.auth_users
        WHERE disabled_at IS NULL
          AND (
            normalized_username = ${normalizedIdentifier}
            OR normalized_email = ${normalizedIdentifier}
          )
        ORDER BY CASE
          WHEN normalized_username = ${normalizedIdentifier} THEN 0
          WHEN normalized_email = ${normalizedIdentifier} THEN 1
          ELSE 2
        END
        LIMIT 1
      `;
      const user = candidateRows.map(projectedUserRecordFromAuthSessionPersistence).find((candidate): candidate is UserRecord => Boolean(candidate));
      if (!user) return null;

      const nowMs = Date.now();
      const nowIso = new Date(nowMs).toISOString();
      await sql`
        DELETE FROM public.auth_password_reset_tokens
        WHERE used_at IS NOT NULL
           OR expires_at !~ '^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$'
           OR expires_at <= ${nowIso}
      `;

      const resetToken = randomBytes(32).toString("base64url");
      const expiresAt = new Date(nowMs + passwordResetTokenMaxAgeMs).toISOString();
      const createdAt = nowIso;
      const tokenRecord: PasswordResetTokenRecord = {
        id: randomUUID(),
        user_id: user.id,
        token_hash: hashPasswordResetTokenFromAuthSessionPersistence(resetToken),
        expires_at: expiresAt,
        used_at: null,
        created_at: createdAt
      };
      const tokenRow = hotAuthPasswordResetTokenRows([tokenRecord])[0];
      const insertedTokenRows = await sql<Array<{ id: unknown }>>`
        INSERT INTO public.auth_password_reset_tokens ${sql([tokenRow], "id", "user_id", "token_hash", "expires_at", "used_at", "created_at")}
        RETURNING id
      `;
      if (insertedTokenRows.length !== 1 || insertedTokenRows[0]?.id !== tokenRecord.id) {
        throw new Error("The password reset token could not be persisted.");
      }
      const updatedStateRows = await sql<Array<{ revision: unknown }>>`
        UPDATE public.app_state AS state
        SET payload = pg_catalog.jsonb_set(
              state.payload,
              '{password_reset_tokens}',
              COALESCE((
                SELECT pg_catalog.jsonb_agg(token_record ORDER BY ordinal)
                FROM pg_catalog.jsonb_array_elements(
                  CASE
                    WHEN pg_catalog.jsonb_typeof(state.payload->'password_reset_tokens') = 'array'
                      THEN state.payload->'password_reset_tokens'
                    ELSE '[]'::pg_catalog.jsonb
                  END
                ) WITH ORDINALITY AS token_records(token_record, ordinal)
                WHERE pg_catalog.jsonb_typeof(token_record) = 'object'
                  AND COALESCE(token_record->>'used_at', '') = ''
                  AND COALESCE(token_record->>'expires_at', '')
                    ~ '^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$'
                  AND token_record->>'expires_at' > ${nowIso}
              ), '[]'::pg_catalog.jsonb) || pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object(
                'id', ${tokenRecord.id}::text,
                'user_id', ${tokenRecord.user_id}::text,
                'token_hash', ${tokenRecord.token_hash}::text,
                'expires_at', ${tokenRecord.expires_at}::text,
                'used_at', NULL::text,
                'created_at', ${tokenRecord.created_at}::text
              )),
              TRUE
            ),
            revision = revision + 1,
            updated_at = ${createdAt}
        WHERE state.id = ${stateRecordId}
          AND state.tenant_id = ${stateTenantId}
          AND state.state_kind = ${stateKind}
          AND state.schema_version = ${schemaVersion}
          AND state.revision = ${storageCapability.previousRevision}
        RETURNING state.revision
      `;
      const currentRevision = safePostgresRevision(updatedStateRows[0]?.revision);
      if (updatedStateRows.length !== 1 || currentRevision === null) {
        throw new Error("The password reset token could not be persisted to the state snapshot.");
      }
      await advancePostgresStorageReadinessAfterMutation(
        sql as unknown as PostgresReadinessTransaction,
        storageCapability,
        currentRevision
      );

      return { token: resetToken, expiresAt, email: user.email, username: user.username };
    });
  } catch {
    return null;
  }
}

export const createPasswordResetRequest = authUserStore.createPasswordResetRequest;

async function resetUserPasswordInPostgresHotTables(token: string, password: string) {
  if (!postgresHotAuthTablesEnabled()) return undefined;

  const trimmedToken = token.trim();
  if (!trimmedToken || password.length < 5) {
    return { status: "invalid" as const };
  }

  try {
    await ensurePostgresStateTable();
    const tokenHash = hashPasswordResetTokenFromAuthSessionPersistence(trimmedToken);
    return getPostgresClient().begin(async (sql) => {
      await sql`
        SELECT
          pg_catalog.set_config('search_path', 'pg_catalog, public', true),
          pg_catalog.set_config('lock_timeout', '1000ms', true),
          pg_catalog.set_config('statement_timeout', '5000ms', true)
      `;
      const storageCapability = await acquirePostgresStorageMutationCapability(
        sql as unknown as PostgresReadinessTransaction,
        currentPostgresStorageReadinessState()
      );

      const tokenRows = await sql<Record<string, unknown>[]>`
        SELECT *
        FROM public.auth_password_reset_tokens
        WHERE token_hash = ${tokenHash}
        LIMIT 1
        FOR UPDATE
      `;
      const resetToken = tokenRows.map(projectedPasswordResetTokenRecordFromAuthSessionPersistence).find((candidate): candidate is PasswordResetTokenRecord => Boolean(candidate));
      if (!resetToken) return { status: "invalid" as const };

      const nowMs = Date.now();
      const expiresAtMs = Date.parse(resetToken.expires_at);
      if (resetToken.used_at || !Number.isFinite(expiresAtMs) || expiresAtMs <= nowMs) {
        return { status: "invalid" as const };
      }

      const hotRows = await readPostgresHotAuthRowsForUserIds(sql, [resetToken.user_id]);
      const user = hotRows.users.find((candidate) => candidate.id === resetToken.user_id);
      const profile = hotRows.studentProfiles.find((candidate) => candidate.user_id === resetToken.user_id);
      if (!user || !profile) return { status: "invalid" as const };

      const hashedPassword = hashPasswordFromAuthSessionPersistence(password);
      const usedAt = new Date(nowMs).toISOString();
      const updatedUserRows = await sql<Array<{ session_revision: unknown }>>`
        UPDATE public.auth_users
        SET password_hash = ${hashedPassword.hash},
            password_salt = ${hashedPassword.salt},
            password_must_change = FALSE,
            session_revision = session_revision + 1
        WHERE id = ${user.id}
          AND disabled_at IS NULL
        RETURNING session_revision
      `;
      const sessionRevision = updatedUserRows[0]?.session_revision;
      if (
        updatedUserRows.length !== 1
        || !Number.isSafeInteger(sessionRevision)
        || (sessionRevision as number) < 1
      ) {
        return { status: "invalid" as const };
      }
      const updatedTokenRows = await sql<Array<{ id: unknown }>>`
        UPDATE public.auth_password_reset_tokens
        SET used_at = ${usedAt}
        WHERE user_id = ${resetToken.user_id}
          AND used_at IS NULL
        RETURNING id
      `;
      if (!updatedTokenRows.some((row) => row.id === resetToken.id)) {
        throw new Error("The password reset token could not be consumed.");
      }
      if (process.env.NODE_ENV === "test") {
        await __userStorePostgresStorageReadinessTestHooks.failPasswordResetBeforeStateWrite?.();
      }
      const updatedStateRows = await sql<Array<{ revision: unknown }>>`
        UPDATE public.app_state AS state
        SET payload = pg_catalog.jsonb_set(
              pg_catalog.jsonb_set(
                state.payload,
                '{users}',
                (
                  SELECT pg_catalog.jsonb_agg(
                    CASE
                      WHEN user_record->>'id' = ${user.id}
                        THEN user_record || pg_catalog.jsonb_build_object(
                          'password_hash', ${hashedPassword.hash}::text,
                          'password_salt', ${hashedPassword.salt}::text,
                          'password_must_change', FALSE,
                          'session_revision', ${sessionRevision as number}::integer
                        )
                      ELSE user_record
                    END
                    ORDER BY ordinal
                  )
                  FROM pg_catalog.jsonb_array_elements(state.payload->'users')
                    WITH ORDINALITY AS user_records(user_record, ordinal)
                ),
                FALSE
              ),
              '{password_reset_tokens}',
              COALESCE(
                (
                  SELECT pg_catalog.jsonb_agg(
                    CASE
                      WHEN token_record->>'user_id' = ${resetToken.user_id}
                        AND COALESCE(token_record->>'used_at', '') = ''
                        THEN token_record || pg_catalog.jsonb_build_object('used_at', ${usedAt}::text)
                      ELSE token_record
                    END
                    ORDER BY ordinal
                  )
                  FROM pg_catalog.jsonb_array_elements(
                    CASE
                      WHEN pg_catalog.jsonb_typeof(state.payload->'password_reset_tokens') = 'array'
                        THEN state.payload->'password_reset_tokens'
                      ELSE '[]'::pg_catalog.jsonb
                    END
                  ) WITH ORDINALITY AS token_records(token_record, ordinal)
                ),
                '[]'::pg_catalog.jsonb
              ),
              FALSE
            ),
            revision = revision + 1,
            updated_at = ${usedAt}
        WHERE state.id = ${stateRecordId}
          AND state.tenant_id = ${stateTenantId}
          AND state.state_kind = ${stateKind}
          AND state.schema_version = ${schemaVersion}
          AND state.revision = ${storageCapability.previousRevision}
          AND pg_catalog.jsonb_typeof(state.payload->'users') = 'array'
          AND EXISTS (
            SELECT 1
            FROM pg_catalog.jsonb_array_elements(state.payload->'users') AS user_records(user_record)
            WHERE user_record->>'id' = ${user.id}
          )
        RETURNING state.revision
      `;
      const currentRevision = safePostgresRevision(updatedStateRows[0]?.revision);
      if (updatedStateRows.length !== 1 || currentRevision === null) {
        throw new Error("The password reset user is missing from the state snapshot.");
      }
      await advancePostgresStorageReadinessAfterMutation(
        sql as unknown as PostgresReadinessTransaction,
        storageCapability,
        currentRevision
      );

      const session = authenticatedUserFromAuthRecordsFromAuthSessionPersistence({
        mediaObjectUrlForKey: mediaObjectAccessUrl,
        user: {
          ...user,
          password_hash: hashedPassword.hash,
          password_salt: hashedPassword.salt,
          password_must_change: false,
          session_revision: sessionRevision as number
        },
        profile,
        settingsRecord:
          hotRows.userSettings.find((candidate) => candidate.user_id === resetToken.user_id) ?? null
      });
      if (!session) throw new Error("The password reset session could not be projected.");
      const result: AuthPasswordResetResult = { status: "reset", session, sessionRevision: sessionRevision as number };
      await bindCommittedSessionGeneration(sql, result);
      return result;
    });
  } catch (error) {
    throw error;
  }
}

export const resetUserPassword = authUserStore.resetUserPassword;

async function getAuthenticatedUserByIdFromHotTables(userId: string) {
  if (!postgresHotAuthTablesEnabled()) return null;

  try {
    await ensurePostgresStateTable();
    const hotRows = await readPostgresHotAuthRowsForUserIds(getPostgresClient(), [userId]);
    const user = hotRows.users.find((candidate) => candidate.id === userId);
    const profile = hotRows.studentProfiles.find((candidate) => candidate.user_id === userId);
    if (!user || !profile) return null;

    return authenticatedUserFromAuthRecordsFromAuthSessionPersistence({
      mediaObjectUrlForKey: mediaObjectAccessUrl,
      profile,
      settingsRecord: hotRows.userSettings.find((candidate) => candidate.user_id === userId) ?? null,
      user
    });
  } catch {
    return null;
  }
}

async function getAuthenticatedUserForSessionFromPostgresHotTables(
  userId: string,
  sessionRevision: number
): Promise<AuthenticatedUser | null | undefined> {
  if (storageProvider !== "postgres") return undefined;
  if (!postgresHotAuthTablesEnabled()) return undefined;

  await ensurePostgresStateTable();
  const sql = getPostgresClient();
  const installed = await hasAuthorityInstallation(sql);
  const generation = sessionGenerationContext.getStore()?.value;
  if (installed !== (generation !== undefined)) return null;
  const generationPredicate = installed ? sql`EXISTS(SELECT 1 FROM learner_authority.accounts account
    WHERE account.user_id=auth_user.id AND account.generation=${generation!}::uuid AND account.mode<>'erased')` : sql`
      pg_catalog.to_regnamespace('learner_authority') IS NULL AND NOT EXISTS(SELECT 1 FROM pg_catalog.pg_attribute
        WHERE attrelid=pg_catalog.to_regclass('public.app_state') AND attname='learner_authority_installation' AND NOT attisdropped)`;
  const rows = await sql<AuthAdmissionJoinedRow[]>`
    SELECT
      TRUE AS schema_ready,
      to_jsonb(auth_user) AS user_record,
      CASE WHEN student_profile.user_id IS NULL THEN NULL ELSE to_jsonb(student_profile) END AS profile_record,
      CASE WHEN user_settings.user_id IS NULL THEN NULL ELSE to_jsonb(user_settings) END AS settings_record
    FROM auth_users AS auth_user
    LEFT JOIN auth_student_profiles AS student_profile
      ON student_profile.user_id = auth_user.id
    LEFT JOIN auth_user_settings AS user_settings
      ON user_settings.user_id = auth_user.id
    WHERE auth_user.id = ${userId}
      AND auth_user.session_revision = ${sessionRevision}
      AND auth_user.disabled_at IS NULL
      AND ${generationPredicate}
    LIMIT 1
  `;
  if (rows.length !== 1) return null;
  return mapAuthAdmissionJoinedRow(rows[0], { mediaObjectUrlForKey: mediaObjectAccessUrl });
}

async function getActiveUserSessionRevisionFromPostgresHotTables(
  userId: string
): Promise<number | null | undefined> {
  if (storageProvider !== "postgres") return undefined;
  if (!postgresHotAuthTablesEnabled()) return undefined;

  await ensurePostgresStateTable();
  const rows = await getPostgresClient()<Array<{ session_revision: unknown }>>`
    SELECT session_revision
    FROM auth_users
    WHERE id = ${userId}
      AND disabled_at IS NULL
    LIMIT 1
  `;
  const revision = rows[0]?.session_revision;
  return Number.isSafeInteger(revision) && (revision as number) >= 1 ? revision as number : null;
}

async function getAuthenticatedUserForSessionForAiTutorAdmissionFromPostgresHotPath(
  userId: string,
  sessionRevision: number,
  signal: AbortSignal
): Promise<AuthenticatedUser | null | undefined> {
  if (storageProvider !== "postgres") return undefined;
  if (!postgresHotAuthTablesEnabled()) {
    throw new Error("Postgres hot authentication tables are required for AI Tutor admission.");
  }

  const admissionSignal = aiTutorAdmissionOperationSignal(
    signal,
    aiTutorAuthAdmissionOperationTimeoutMs
  );
  const authenticated = await aiTutorAuthAdmissionSlot.run(admissionSignal, () => {
    const client = getAiTutorAuthAdmissionPostgresClient();
    return runAbortBoundedAiTutorPostgresOperation({
      abortOperation: () => destroyAiTutorAdmissionPostgresClient("auth", client),
      operation: () => client.begin(async (sql) => {
      throwIfAiTutorAdmissionAborted(admissionSignal);
      throwIfAiTutorAdmissionAborted(signal);
      await sql`
        SELECT set_config(
          'statement_timeout',
          ${`${aiTutorAuthAdmissionStatementTimeoutMs}ms`},
          true
        )
      `;
      throwIfAiTutorAdmissionAborted(signal);

      const [authority] = await runCancellableAiTutorAdmissionQuery({
        createQuery: () => sql<Array<{ present: boolean; namespace_present: boolean; anchor_present: boolean }>>`SELECT
          pg_catalog.to_regclass('learner_authority.control') IS NOT NULL AS present,
          pg_catalog.to_regnamespace('learner_authority') IS NOT NULL AS namespace_present,
          EXISTS(SELECT 1 FROM pg_catalog.pg_attribute WHERE attrelid=pg_catalog.to_regclass('public.app_state')
            AND attname='learner_authority_installation' AND NOT attisdropped) AS anchor_present`,
        signal: admissionSignal
      });
      if (!authority || ((authority.namespace_present || authority.anchor_present) && !(authority.present && authority.anchor_present))) throw new LearnerAuthorityError("learner-authority-schema-unavailable");
      const generation = sessionGenerationContext.getStore()?.value;
      if (authority.present !== (generation !== undefined)) return null;
      const generationPredicate = authority.present ? sql`EXISTS(SELECT 1 FROM learner_authority.accounts account
        WHERE account.user_id=auth_user.id AND account.generation=${generation!}::uuid AND account.mode<>'erased')` : sql`
          pg_catalog.to_regnamespace('learner_authority') IS NULL AND NOT EXISTS(SELECT 1 FROM pg_catalog.pg_attribute
            WHERE attrelid=pg_catalog.to_regclass('public.app_state') AND attname='learner_authority_installation' AND NOT attisdropped)`;

      return runCancellableAuthAdmissionQuery({
        createQuery: (lookupUserId) => sql<AuthAdmissionJoinedRow[]>`
        WITH schema_readiness AS (
          SELECT EXISTS (
            SELECT 1
            FROM auth_schema_migrations
            WHERE version = ${hotAuthSchemaVersion}
          ) AS schema_ready
        ), auth_projection AS (
          SELECT
            to_jsonb(auth_user) AS user_record,
            CASE
              WHEN student_profile.user_id IS NULL THEN NULL
              ELSE to_jsonb(student_profile)
            END AS profile_record,
            CASE
              WHEN user_settings.user_id IS NULL THEN NULL
              ELSE to_jsonb(user_settings)
            END AS settings_record
          FROM auth_users AS auth_user
          LEFT JOIN auth_student_profiles AS student_profile
            ON student_profile.user_id = auth_user.id
          LEFT JOIN auth_user_settings AS user_settings
            ON user_settings.user_id = auth_user.id
          CROSS JOIN schema_readiness
          WHERE schema_readiness.schema_ready
            AND auth_user.id = ${lookupUserId}
            AND auth_user.session_revision = ${sessionRevision}
            AND auth_user.disabled_at IS NULL
            AND ${generationPredicate}
          LIMIT 1
        )
        SELECT
          TRUE AS schema_ready,
          user_record,
          profile_record,
          settings_record
        FROM auth_projection
        UNION ALL
        SELECT
          FALSE AS schema_ready,
          NULL::jsonb AS user_record,
          NULL::jsonb AS profile_record,
          NULL::jsonb AS settings_record
        FROM schema_readiness
        WHERE NOT schema_ready
        `,
        mapRow: (row) => mapAuthAdmissionJoinedRow(row, {
          mediaObjectUrlForKey: mediaObjectAccessUrl
        }),
        signal: admissionSignal,
        userId
      });
      }),
      signal: admissionSignal
    });
  });
  // Let auth finish its own connection, query, and transaction cleanup before
  // starting the two governance handshakes. Each primer begin() is queued
  // synchronously, so the immediately following policy stage follows that
  // in-flight connection without making auth compete with two cold handshakes.
  primeAiTutorGovernanceAdmissionPostgresClients();
  return authenticated;
}

export const getAuthenticatedUserById = authUserStore.getAuthenticatedUserById;
const sessionGenerationContext = new AsyncLocalStorage<{ value?: string }>();
export async function getAuthenticatedUserForSession(userId: string, sessionRevision: number, signal?: AbortSignal, generation?: string) {
  if (generation !== undefined && !/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(generation)) return null;
  if (storageProvider !== "postgres" && generation !== undefined) return null;
  return sessionGenerationContext.run({ value: generation }, async () => {
    const authenticated = await authUserStore.getAuthenticatedUserForSession(userId, sessionRevision, signal);
    if (authenticated && storageProvider === "postgres" && !postgresHotAuthTablesEnabled()
      && (await getLearnerAuthoritySessionGeneration(userId) ?? undefined) !== generation) return null;
    return authenticated;
  });
}
export const getActiveUserSessionRevision = authUserStore.getActiveUserSessionRevision;
export const revokeAllUserSessions = authUserStore.revokeAllUserSessions;
export const setUserDisabledState = authUserStore.setUserDisabledState;

export const parentCanAccessStudent = parentUserStore.parentCanAccessStudent;

type TeacherShellData = Pick<TeacherFoundationData, "teacher" | "classes">;

type TeacherShellProjectionRow = {
  user_record: unknown;
  profile_record: unknown;
  settings_record: unknown;
  class_records: unknown;
  enrollment_records: unknown;
};

const projectionArray = projectionArrayFromTeacherOpsFoundation as <T>(value: unknown) => T[];

const teacherClassesFromProjectedRecords = (input: {
  classRecords: TeacherClassRecord[];
  enrollmentRecords: ClassEnrollmentRecord[];
  teacher: StudentSession;
}) => teacherClassesFromProjectedRecordsFromTeacherOpsFoundation(input);

async function getTeacherShellDataFromPostgresProjection(userId: string): Promise<TeacherShellData | null | undefined> {
  if (storageProvider !== "postgres") return undefined;

  try {
    await ensurePostgresStateTable();
    const rows = await getPostgresClient()<TeacherShellProjectionRow[]>`
      WITH user_match AS (
        SELECT record AS user_record
        FROM projection_users
        WHERE id = ${userId}
        LIMIT 1
      ),
      class_records AS (
        SELECT record AS class_record
        FROM projection_teacher_classes
        WHERE teacher_id = ${userId}
          OR EXISTS (
            SELECT 1
            FROM projection_school_memberships
            WHERE user_id = ${userId}
              AND class_id = projection_teacher_classes.id
              AND role IN ('teacher', 'admin')
          )
      )
      SELECT
        user_match.user_record AS user_record,
        (
          SELECT record
          FROM projection_student_profiles
          WHERE user_id = user_match.user_record->>'id'
          LIMIT 1
        ) AS profile_record,
        (
          SELECT record
          FROM projection_user_settings
          WHERE user_id = user_match.user_record->>'id'
          LIMIT 1
        ) AS settings_record,
        COALESCE((SELECT jsonb_agg(class_record) FROM class_records), '[]'::jsonb) AS class_records,
        COALESCE((
          SELECT jsonb_agg(record)
          FROM projection_class_enrollments
          WHERE class_id IN (
            SELECT class_record->>'id'
            FROM class_records
          )
        ), '[]'::jsonb) AS enrollment_records
      FROM user_match
      LIMIT 1
    `;

    const row = rows[0];
    if (!row) return undefined;

    const user = projectedUserRecordFromAuthSessionPersistence(row.user_record);
    if (!canUseTeacherArea(user)) return null;
    if (user.role === "admin") return undefined;

    const profile = projectedStudentProfileRecordFromAuthSessionPersistence(row.profile_record);
    if (!profile) return null;

    const session = authenticatedUserFromAuthRecordsFromAuthSessionPersistence({
      mediaObjectUrlForKey: mediaObjectAccessUrl,
      profile,
      settingsRecord: projectedUserSettingsRecordFromAuthSessionPersistence(row.settings_record),
      user
    });
    if (!session) return null;

    const classRecords = projectionArray<TeacherClassRecord>(row.class_records);
    if (classRecords.some((teacherClass) => teacherClass.teacher_id !== user.id)) return undefined;

    return {
      teacher: session.user,
      classes: teacherClassesFromProjectedRecords({
        classRecords,
        enrollmentRecords: projectionArray<ClassEnrollmentRecord>(row.enrollment_records),
        teacher: session.user
      })
    };
  } catch {
    return undefined;
  }
}

function getStorageFreeTeacherShellData(userId: string): TeacherShellData | null {
  if (!isStorageFreeExampleTeacher(userId)) return null;

  const database = databaseWithStorageFreeExampleAccount(readPublicContentDatabase(), userId);
  if (!database) return null;

  const user = database.users.find((candidate) => candidate.id === userId);
  if (!canUseTeacherArea(user)) return null;

  const teacher = toAuthenticatedUser(database, user);
  if (!teacher) return null;

  return {
    teacher: teacher.user,
    classes: teacherClassRecordsForFromTeacherOpsFoundation(database, user).map((teacherClass) => toTeacherClassFromTeacherOpsClass(database, teacherClass))
  };
}

export const getTeacherShellData = teacherOpsUserStore.getTeacherShellData;

export const getTeacherFoundationData = teacherOpsUserStore.getTeacherFoundationData;

const timestampOf: (value?: string | null) => number | null = timestampOfFromTeacherOpsOperations;

const teacherStudentIdsForClass: (database: Database, classId: string) => string[] =
  teacherStudentIdsForClassFromTeacherOpsClass as (database: Database, classId: string) => string[];

type TeacherDashboardProjectionRow = {
  user_record: unknown;
  student_profile_records: unknown;
  user_setting_records: unknown;
  topic_records: unknown;
  question_records: unknown;
  lesson_progress_records: unknown;
  class_records: unknown;
  enrollment_records: unknown;
  assignment_records: unknown;
  submission_records: unknown;
  teacher_review_records: unknown;
  teacher_message_records: unknown;
  mistake_records: unknown;
  attempt_records: unknown;
  learning_event_records: unknown;
  visualization_session_records: unknown;
  ai_tutor_message_records: unknown;
  reward_point_ledger_records: unknown;
  reward_redemption_records: unknown;
  hot_attempt_records: unknown;
  hot_mistake_records: unknown;
  hot_learning_event_records: unknown;
};

type TeacherAnalyticsProjectionRow = TeacherDashboardProjectionRow;

function emptyTeacherDashboardDatabase(overrides: Partial<Database>): Database {
  return {
    users: [],
    auth_identities: [],
    student_profiles: [],
    user_settings: [],
    learner_profiles: [],
    schools: [],
    school_memberships: [],
    provisioning_batches: [],
    provisioning_row_results: [],
    guardian_invitations: [],
    guardian_links: [],
    password_reset_tokens: [],
    topics: [],
    lessons: [],
    lesson_blocks: [],
    questions: [],
    attempts: [],
    mistakes: [],
    lesson_progress: [],
    teacher_mastery_targets: [],
    student_accommodations: [],
    teacher_student_groups: [],
    teacher_learning_paths: [],
    learning_path_step_progress: [],
    adaptive_skill_state: [],
    adaptive_recommendation_cache: [],
    visualization_events: [],
    learning_events: [],
    learning_event_clears: [],
    visualization_sessions: [],
    ai_tutor_messages: [],
    ai_tutor_usage: [],
    ai_governance_events: [],
    content_safety_flags: [],
    class_ai_tutor_policies: [],
    nova_lens_runs: [],
    nova_lens_policy: defaultNovaLensPolicyRecordFromNovaLensPersistence(),
    nova_lens_policy_events: [],
    ai_tutor_transcript_access_events: [],
    teacher_classes: [],
    class_enrollments: [],
    class_roster_profiles: [],
    assignments: [],
    deleted_assignment_ids: [],
    submissions: [],
    assignment_submission_attempts: [],
    assignment_grading_runs: [],
    assignment_teacher_reviews: [],
    teacher_messages: [],
    teacher_message_entries: [],
    teacher_notices: [],
    teacher_notice_recipients: [],
    teacher_notice_delivery_attempts: [],
    teacher_reminder_runs: [],
    teaching_resources: [],
    teacher_lesson_kits: [],
    teacher_review_lessons: [],
    teacher_class_collaborators: [],
    prep_teams: [],
    prep_team_shares: [],
    assessments: [],
    assessment_submissions: [],
    teacher_reports: [],
    term_archives: [],
    teacher_live_sessions: [],
    teacher_live_prompts: [],
    teacher_live_responses: [],
    classroom_work_samples: [],
    teacher_live_tool_states: [],
    reward_catalog: [],
    reward_point_ledger: [],
    reward_redemptions: [],
    gamification_events: [],
    reward_campaigns: [],
    forum_threads: [],
    forum_reports: [],
    forum_audit_events: [],
    forum_notifications: [],
    ...overrides
  };
}

const mergeTeacherAnalyticsRecordsBy = mergeTeacherAnalyticsRecordsByFromTeacherOpsOperations as <T>(
  records: T[],
  overlay: T[],
  keyFor: (record: T) => string | null
) => T[];

const upsertTeacherAnalyticsLessonProgressFromAttempts = (database: Database) => {
  upsertTeacherAnalyticsLessonProgressFromAttemptsFromTeacherOpsOperations({
    database,
    lessonSlugForTopic,
    topicIdForQuestionId: (questionId) => questionForId(database, questionId)?.topic_id ?? null
  });
};

const overlayTeacherAnalyticsHotActivityRows = (
  database: Database,
  hotAttempts: AttemptRecord[],
  hotMistakes: MistakeRecordRow[],
  hotLearningEvents: LearningEventRecord[]
) => {
  overlayTeacherAnalyticsHotActivityRowsFromTeacherOpsOperations({
    database,
    hotAttempts,
    hotLearningEvents,
    hotMistakes,
    lessonSlugForTopic,
    topicIdForQuestionId: (questionId) => questionForId(database, questionId)?.topic_id ?? null
  });
};

async function getTeacherDashboardDataFromPostgresProjection(userId: string): Promise<TeacherDashboardData | null | undefined> {
  if (storageProvider !== "postgres") return undefined;
  if (await learnerAuthorityIsInstalled()) return undefined;

  try {
    await ensurePostgresStateTable();
    const rows = await getPostgresClient()<TeacherDashboardProjectionRow[]>`
      WITH user_match AS (
        SELECT record AS user_record
        FROM projection_users
        WHERE id = ${userId}
        LIMIT 1
      ),
      class_records AS (
        SELECT record AS class_record
        FROM projection_teacher_classes
        WHERE teacher_id = ${userId}
          OR EXISTS (
            SELECT 1
            FROM projection_school_memberships
            WHERE user_id = ${userId}
              AND class_id = projection_teacher_classes.id
              AND role IN ('teacher', 'admin')
          )
      ),
      class_ids AS (
        SELECT class_record->>'id' AS class_id
        FROM class_records
      ),
      enrollment_records AS (
        SELECT record AS enrollment_record
        FROM projection_class_enrollments
        WHERE class_id IN (SELECT class_id FROM class_ids)
      ),
      student_ids AS (
        SELECT enrollment_record->>'student_id' AS student_id
        FROM enrollment_records
      ),
      relevant_user_ids AS (
        SELECT user_match.user_record->>'id' AS user_id
        FROM user_match
        UNION
        SELECT student_id AS user_id
        FROM student_ids
      ),
      assignment_records AS (
        SELECT record AS assignment_record
        FROM projection_assignments
        WHERE class_id IN (SELECT class_id FROM class_ids)
      ),
      assignment_ids AS (
        SELECT assignment_record->>'id' AS assignment_id
        FROM assignment_records
      ),
      submission_records AS (
        SELECT record AS submission_record
        FROM projection_submissions
        WHERE assignment_id IN (SELECT assignment_id FROM assignment_ids)
      ),
      submission_ids AS (
        SELECT submission_record->>'id' AS submission_id
        FROM submission_records
      ),
      snapshot_attempt_records AS (
        SELECT record AS attempt_record
        FROM projection_attempts
        WHERE user_id IN (SELECT student_id FROM student_ids)
      ),
      snapshot_mistake_records AS (
        SELECT record AS mistake_record
        FROM projection_mistake_book_items
        WHERE user_id IN (SELECT student_id FROM student_ids)
      ),
      snapshot_learning_event_records AS (
        SELECT record AS event_record
        FROM projection_learning_events
        WHERE user_id IN (SELECT student_id FROM student_ids)
      ),
      hot_attempt_records AS (
        SELECT jsonb_build_object(
          'id', id,
          'user_id', user_id,
          'question_id', question_id,
          'selected_answer', selected_answer,
          'is_correct', is_correct,
          'duration_seconds', duration_seconds,
          'created_at', created_at
        ) AS attempt_record
        FROM practice_attempts
        WHERE user_id IN (SELECT student_id FROM student_ids)
      ),
      hot_mistake_records AS (
        SELECT jsonb_build_object(
          'user_id', user_id,
          'question_id', question_id,
          'last_selected_answer', last_selected_answer,
          'correct_answer', correct_answer,
          'wrong_attempts', wrong_attempts,
          'first_wrong_at', first_wrong_at,
          'last_attempt_at', last_attempt_at,
          'mastered', mastered
        ) AS mistake_record
        FROM mistake_book_items
        WHERE user_id IN (SELECT student_id FROM student_ids)
      ),
      hot_learning_event_records AS (
        SELECT jsonb_build_object(
          'id', id,
          'user_id', user_id,
          'type', type,
          'source', source,
          'grade', grade,
          'topic_id', topic_id,
          'question_id', question_id,
          'duration_seconds', duration_seconds,
          'created_at', created_at
        ) AS event_record
        FROM learning_events
        WHERE user_id IN (SELECT student_id FROM student_ids)
      ),
      question_ids AS (
        SELECT attempt_record->>'question_id' AS question_id
        FROM snapshot_attempt_records
        WHERE attempt_record->>'question_id' IS NOT NULL
        UNION
        SELECT mistake_record->>'question_id' AS question_id
        FROM snapshot_mistake_records
        WHERE mistake_record->>'question_id' IS NOT NULL
        UNION
        SELECT event_record->>'question_id' AS question_id
        FROM snapshot_learning_event_records
        WHERE event_record->>'question_id' IS NOT NULL
        UNION
        SELECT attempt_record->>'question_id' AS question_id
        FROM hot_attempt_records
        WHERE attempt_record->>'question_id' IS NOT NULL
        UNION
        SELECT mistake_record->>'question_id' AS question_id
        FROM hot_mistake_records
        WHERE mistake_record->>'question_id' IS NOT NULL
        UNION
        SELECT event_record->>'question_id' AS question_id
        FROM hot_learning_event_records
        WHERE event_record->>'question_id' IS NOT NULL
      )
      SELECT
        user_match.user_record AS user_record,
        COALESCE((
          SELECT jsonb_agg(record)
          FROM projection_student_profiles
          WHERE user_id IN (SELECT user_id FROM relevant_user_ids)
        ), '[]'::jsonb) AS student_profile_records,
        COALESCE((
          SELECT jsonb_agg(record)
          FROM projection_user_settings
          WHERE user_id IN (SELECT user_id FROM relevant_user_ids)
        ), '[]'::jsonb) AS user_setting_records,
        COALESCE((SELECT jsonb_agg(record ORDER BY sort_order ASC) FROM projection_topics), '[]'::jsonb) AS topic_records,
        COALESCE((
          SELECT jsonb_agg(record)
          FROM projection_questions
          WHERE id IN (SELECT question_id FROM question_ids)
        ), '[]'::jsonb) AS question_records,
        COALESCE((
          SELECT jsonb_agg(record)
          FROM projection_lesson_progress
          WHERE user_id IN (SELECT student_id FROM student_ids)
        ), '[]'::jsonb) AS lesson_progress_records,
        COALESCE((SELECT jsonb_agg(class_record) FROM class_records), '[]'::jsonb) AS class_records,
        COALESCE((SELECT jsonb_agg(enrollment_record) FROM enrollment_records), '[]'::jsonb) AS enrollment_records,
        COALESCE((SELECT jsonb_agg(assignment_record) FROM assignment_records), '[]'::jsonb) AS assignment_records,
        COALESCE((SELECT jsonb_agg(submission_record) FROM submission_records), '[]'::jsonb) AS submission_records,
        COALESCE((
          SELECT jsonb_agg(record)
          FROM projection_assignment_teacher_reviews
          WHERE submission_id IN (SELECT submission_id FROM submission_ids)
        ), '[]'::jsonb) AS teacher_review_records,
        COALESCE((
          SELECT jsonb_agg(record)
          FROM projection_teacher_messages
          WHERE teacher_id = ${userId}
             OR class_id IN (SELECT class_id FROM class_ids)
        ), '[]'::jsonb) AS teacher_message_records,
        COALESCE((SELECT jsonb_agg(mistake_record) FROM snapshot_mistake_records), '[]'::jsonb) AS mistake_records,
        COALESCE((SELECT jsonb_agg(attempt_record) FROM snapshot_attempt_records), '[]'::jsonb) AS attempt_records,
        COALESCE((SELECT jsonb_agg(event_record) FROM snapshot_learning_event_records), '[]'::jsonb) AS learning_event_records,
        COALESCE((
          SELECT jsonb_agg(record)
          FROM projection_visualization_sessions
          WHERE user_id IN (SELECT student_id FROM student_ids)
        ), '[]'::jsonb) AS visualization_session_records,
        COALESCE((
          SELECT jsonb_agg(record)
          FROM ai_tutor_message_journal
          WHERE user_id IN (SELECT student_id FROM student_ids)
        ), '[]'::jsonb) AS ai_tutor_message_records,
        COALESCE((
          SELECT jsonb_agg(record)
          FROM (
          SELECT cold.id, cold.student_id, cold.created_at, cold.record
          FROM public.projection_reward_point_ledger AS cold
          WHERE NOT EXISTS (
            SELECT 1 FROM public.reward_point_ledger AS hot
            WHERE hot.student_id = cold.student_id
              AND (hot.id = cold.id OR (hot.source_key IS NOT NULL
                AND pg_catalog.btrim(hot.source_key, ${"\t\n\v\f\r \u00a0\u1680\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u2028\u2029\u202f\u205f\u3000\ufeff"}) <> ''
                AND hot.source_key = cold.record->>'source_key'))
          )
          UNION ALL
          SELECT hot.id, hot.student_id, hot.created_at::text AS created_at, pg_catalog.to_jsonb(hot) AS record
          FROM public.reward_point_ledger AS hot
          INNER JOIN public.auth_users AS account ON account.id = hot.student_id
        ) AS merged_reward_ledger
          WHERE student_id IN (SELECT student_id FROM student_ids)
        ), '[]'::jsonb) AS reward_point_ledger_records,
        COALESCE((
          SELECT jsonb_agg(record)
          FROM projection_reward_redemptions
          WHERE student_id IN (SELECT student_id FROM student_ids)
        ), '[]'::jsonb) AS reward_redemption_records,
        COALESCE((SELECT jsonb_agg(attempt_record) FROM hot_attempt_records), '[]'::jsonb) AS hot_attempt_records,
        COALESCE((SELECT jsonb_agg(mistake_record) FROM hot_mistake_records), '[]'::jsonb) AS hot_mistake_records,
        COALESCE((SELECT jsonb_agg(event_record) FROM hot_learning_event_records), '[]'::jsonb) AS hot_learning_event_records
      FROM user_match
      LIMIT 1
    `;

    if (await learnerAuthorityIsInstalled()) return undefined;
    const row = rows[0];
    if (!row) return undefined;

    const user = projectedUserRecordFromAuthSessionPersistence(row.user_record);
    if (!canUseTeacherArea(user)) return null;
    if (user.role === "admin") return undefined;

    const classRecords = projectionArray<TeacherClassRecord>(row.class_records);
    if (classRecords.some((teacherClass) => teacherClass.teacher_id !== user.id)) return undefined;

    const database = emptyTeacherDashboardDatabase({
      users: [user],
      student_profiles: projectionArray<StudentProfileRecord>(row.student_profile_records),
      user_settings: projectionArray<UserSettingsRecord>(row.user_setting_records),
      topics: projectionArray<TopicRecord>(row.topic_records),
      questions: projectionArray<QuestionRecord>(row.question_records),
      lesson_progress: projectionArray<LessonProgressRecord>(row.lesson_progress_records),
      teacher_classes: classRecords,
      class_enrollments: projectionArray<ClassEnrollmentRecord>(row.enrollment_records),
      assignments: projectionArray<AssignmentRecord>(row.assignment_records),
      submissions: projectionArray<SubmissionRecord>(row.submission_records),
      assignment_teacher_reviews: projectionArray<AssignmentTeacherReviewRecord>(row.teacher_review_records),
      teacher_messages: projectionArray<TeacherMessageRecord>(row.teacher_message_records),
      mistakes: projectionArray<MistakeRecordRow>(row.mistake_records),
      attempts: projectionArray<AttemptRecord>(row.attempt_records),
      learning_events: projectionArray<LearningEventRecord>(row.learning_event_records),
      visualization_sessions: projectionArray<VisualizationSessionRecord>(row.visualization_session_records),
      ai_tutor_messages: projectionArray<AITutorMessageRecord>(row.ai_tutor_message_records),
      reward_point_ledger: projectionArray<RewardPointLedgerRecord>(row.reward_point_ledger_records),
      reward_redemptions: projectionArray<RewardRedemptionRecord>(row.reward_redemption_records)
    });
    overlayTeacherAnalyticsHotActivityRows(
      database,
      projectionArray<AttemptRecord>(row.hot_attempt_records),
      projectionArray<MistakeRecordRow>(row.hot_mistake_records),
      projectionArray<LearningEventRecord>(row.hot_learning_event_records)
    );

    return buildTeacherDashboardDataFromDatabase(database, userId);
  } catch {
    return undefined;
  }
}

async function getTeacherAnalyticsDataFromPostgresProjection(
  userId: string,
  selectedClassId?: string | null
): Promise<TeacherAnalyticsData | null | undefined> {
  if (storageProvider !== "postgres") return undefined;
  if (await learnerAuthorityIsInstalled()) return undefined;

  try {
    await ensurePostgresStateTable();
    const rows = await getPostgresClient()<TeacherAnalyticsProjectionRow[]>`
      WITH user_match AS (
        SELECT record AS user_record
        FROM projection_users
        WHERE id = ${userId}
        LIMIT 1
      ),
      class_records AS (
        SELECT record AS class_record
        FROM projection_teacher_classes
        WHERE teacher_id = ${userId}
          OR EXISTS (
            SELECT 1
            FROM projection_school_memberships
            WHERE user_id = ${userId}
              AND class_id = projection_teacher_classes.id
              AND role IN ('teacher', 'admin')
          )
      ),
      class_ids AS (
        SELECT class_record->>'id' AS class_id
        FROM class_records
      ),
      enrollment_records AS (
        SELECT record AS enrollment_record
        FROM projection_class_enrollments
        WHERE class_id IN (SELECT class_id FROM class_ids)
      ),
      student_ids AS (
        SELECT enrollment_record->>'student_id' AS student_id
        FROM enrollment_records
      ),
      relevant_user_ids AS (
        SELECT user_match.user_record->>'id' AS user_id
        FROM user_match
        UNION
        SELECT student_id AS user_id
        FROM student_ids
      ),
      assignment_records AS (
        SELECT record AS assignment_record
        FROM projection_assignments
        WHERE class_id IN (SELECT class_id FROM class_ids)
      ),
      assignment_ids AS (
        SELECT assignment_record->>'id' AS assignment_id
        FROM assignment_records
      ),
      submission_records AS (
        SELECT record AS submission_record
        FROM projection_submissions
        WHERE assignment_id IN (SELECT assignment_id FROM assignment_ids)
      ),
      snapshot_attempt_records AS (
        SELECT record AS attempt_record
        FROM projection_attempts
        WHERE user_id IN (SELECT student_id FROM student_ids)
      ),
      snapshot_mistake_records AS (
        SELECT record AS mistake_record
        FROM projection_mistake_book_items
        WHERE user_id IN (SELECT student_id FROM student_ids)
      ),
      snapshot_learning_event_records AS (
        SELECT record AS event_record
        FROM projection_learning_events
        WHERE user_id IN (SELECT student_id FROM student_ids)
      ),
      hot_attempt_records AS (
        SELECT jsonb_build_object(
          'id', id,
          'user_id', user_id,
          'question_id', question_id,
          'selected_answer', selected_answer,
          'is_correct', is_correct,
          'duration_seconds', duration_seconds,
          'created_at', created_at
        ) AS attempt_record
        FROM practice_attempts
        WHERE user_id IN (SELECT student_id FROM student_ids)
      ),
      hot_mistake_records AS (
        SELECT jsonb_build_object(
          'user_id', user_id,
          'question_id', question_id,
          'last_selected_answer', last_selected_answer,
          'correct_answer', correct_answer,
          'wrong_attempts', wrong_attempts,
          'first_wrong_at', first_wrong_at,
          'last_attempt_at', last_attempt_at,
          'mastered', mastered
        ) AS mistake_record
        FROM mistake_book_items
        WHERE user_id IN (SELECT student_id FROM student_ids)
      ),
      hot_learning_event_records AS (
        SELECT jsonb_build_object(
          'id', id,
          'user_id', user_id,
          'type', type,
          'source', source,
          'grade', grade,
          'topic_id', topic_id,
          'question_id', question_id,
          'duration_seconds', duration_seconds,
          'created_at', created_at
        ) AS event_record
        FROM learning_events
        WHERE user_id IN (SELECT student_id FROM student_ids)
      ),
      question_ids AS (
        SELECT attempt_record->>'question_id' AS question_id
        FROM snapshot_attempt_records
        WHERE attempt_record->>'question_id' IS NOT NULL
        UNION
        SELECT mistake_record->>'question_id' AS question_id
        FROM snapshot_mistake_records
        WHERE mistake_record->>'question_id' IS NOT NULL
        UNION
        SELECT attempt_record->>'question_id' AS question_id
        FROM hot_attempt_records
        WHERE attempt_record->>'question_id' IS NOT NULL
        UNION
        SELECT mistake_record->>'question_id' AS question_id
        FROM hot_mistake_records
        WHERE mistake_record->>'question_id' IS NOT NULL
        UNION
        SELECT event_record->>'question_id' AS question_id
        FROM hot_learning_event_records
        WHERE event_record->>'question_id' IS NOT NULL
      )
      SELECT
        user_match.user_record AS user_record,
        COALESCE((
          SELECT jsonb_agg(record)
          FROM projection_student_profiles
          WHERE user_id IN (SELECT user_id FROM relevant_user_ids)
        ), '[]'::jsonb) AS student_profile_records,
        COALESCE((
          SELECT jsonb_agg(record)
          FROM projection_user_settings
          WHERE user_id IN (SELECT user_id FROM relevant_user_ids)
        ), '[]'::jsonb) AS user_setting_records,
        COALESCE((SELECT jsonb_agg(record ORDER BY sort_order ASC) FROM projection_topics), '[]'::jsonb) AS topic_records,
        COALESCE((
          SELECT jsonb_agg(record)
          FROM projection_questions
          WHERE id IN (SELECT question_id FROM question_ids)
        ), '[]'::jsonb) AS question_records,
        COALESCE((
          SELECT jsonb_agg(record)
          FROM projection_lesson_progress
          WHERE user_id IN (SELECT student_id FROM student_ids)
        ), '[]'::jsonb) AS lesson_progress_records,
        COALESCE((SELECT jsonb_agg(class_record) FROM class_records), '[]'::jsonb) AS class_records,
        COALESCE((SELECT jsonb_agg(enrollment_record) FROM enrollment_records), '[]'::jsonb) AS enrollment_records,
        COALESCE((SELECT jsonb_agg(assignment_record) FROM assignment_records), '[]'::jsonb) AS assignment_records,
        COALESCE((SELECT jsonb_agg(submission_record) FROM submission_records), '[]'::jsonb) AS submission_records,
        COALESCE((SELECT jsonb_agg(mistake_record) FROM snapshot_mistake_records), '[]'::jsonb) AS mistake_records,
        COALESCE((SELECT jsonb_agg(attempt_record) FROM snapshot_attempt_records), '[]'::jsonb) AS attempt_records,
        COALESCE((SELECT jsonb_agg(event_record) FROM snapshot_learning_event_records), '[]'::jsonb) AS learning_event_records,
        COALESCE((
          SELECT jsonb_agg(record)
          FROM projection_visualization_sessions
          WHERE user_id IN (SELECT student_id FROM student_ids)
        ), '[]'::jsonb) AS visualization_session_records,
        COALESCE((
          SELECT jsonb_agg(record)
          FROM ai_tutor_message_journal
          WHERE user_id IN (SELECT student_id FROM student_ids)
        ), '[]'::jsonb) AS ai_tutor_message_records,
        COALESCE((
          SELECT jsonb_agg(record)
          FROM (
          SELECT cold.id, cold.student_id, cold.created_at, cold.record
          FROM public.projection_reward_point_ledger AS cold
          WHERE NOT EXISTS (
            SELECT 1 FROM public.reward_point_ledger AS hot
            WHERE hot.student_id = cold.student_id
              AND (hot.id = cold.id OR (hot.source_key IS NOT NULL
                AND pg_catalog.btrim(hot.source_key, ${"\t\n\v\f\r \u00a0\u1680\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u2028\u2029\u202f\u205f\u3000\ufeff"}) <> ''
                AND hot.source_key = cold.record->>'source_key'))
          )
          UNION ALL
          SELECT hot.id, hot.student_id, hot.created_at::text AS created_at, pg_catalog.to_jsonb(hot) AS record
          FROM public.reward_point_ledger AS hot
          INNER JOIN public.auth_users AS account ON account.id = hot.student_id
        ) AS merged_reward_ledger
          WHERE student_id IN (SELECT student_id FROM student_ids)
        ), '[]'::jsonb) AS reward_point_ledger_records,
        COALESCE((
          SELECT jsonb_agg(record)
          FROM projection_reward_redemptions
          WHERE student_id IN (SELECT student_id FROM student_ids)
        ), '[]'::jsonb) AS reward_redemption_records,
        COALESCE((SELECT jsonb_agg(attempt_record) FROM hot_attempt_records), '[]'::jsonb) AS hot_attempt_records,
        COALESCE((SELECT jsonb_agg(mistake_record) FROM hot_mistake_records), '[]'::jsonb) AS hot_mistake_records,
        COALESCE((SELECT jsonb_agg(event_record) FROM hot_learning_event_records), '[]'::jsonb) AS hot_learning_event_records
      FROM user_match
      LIMIT 1
    `;

    if (await learnerAuthorityIsInstalled()) return undefined;
    const row = rows[0];
    if (!row) return null;

    const user = projectedUserRecordFromAuthSessionPersistence(row.user_record);
    if (!canUseTeacherArea(user)) return null;
    if (user.role === "admin") return undefined;

    const classRecords = projectionArray<TeacherClassRecord>(row.class_records);
    if (classRecords.some((teacherClass) => teacherClass.teacher_id !== user.id)) return undefined;

    const database = emptyTeacherDashboardDatabase({
      users: [user],
      student_profiles: projectionArray<StudentProfileRecord>(row.student_profile_records),
      user_settings: projectionArray<UserSettingsRecord>(row.user_setting_records),
      topics: projectionArray<TopicRecord>(row.topic_records),
      questions: projectionArray<QuestionRecord>(row.question_records),
      lesson_progress: projectionArray<LessonProgressRecord>(row.lesson_progress_records),
      teacher_classes: classRecords,
      class_enrollments: projectionArray<ClassEnrollmentRecord>(row.enrollment_records),
      assignments: projectionArray<AssignmentRecord>(row.assignment_records),
      submissions: projectionArray<SubmissionRecord>(row.submission_records),
      mistakes: projectionArray<MistakeRecordRow>(row.mistake_records),
      attempts: projectionArray<AttemptRecord>(row.attempt_records),
      learning_events: projectionArray<LearningEventRecord>(row.learning_event_records),
      visualization_sessions: projectionArray<VisualizationSessionRecord>(row.visualization_session_records),
      ai_tutor_messages: projectionArray<AITutorMessageRecord>(row.ai_tutor_message_records),
      reward_point_ledger: projectionArray<RewardPointLedgerRecord>(row.reward_point_ledger_records),
      reward_redemptions: projectionArray<RewardRedemptionRecord>(row.reward_redemption_records)
    });
    overlayTeacherAnalyticsHotActivityRows(
      database,
      projectionArray<AttemptRecord>(row.hot_attempt_records),
      projectionArray<MistakeRecordRow>(row.hot_mistake_records),
      projectionArray<LearningEventRecord>(row.hot_learning_event_records)
    );

    return buildTeacherAnalyticsDataFromDatabase(database, userId, selectedClassId);
  } catch {
    return undefined;
  }
}

const buildTeacherDashboardDataFromDatabase: (
  database: Database,
  userId: string
) => TeacherDashboardData | null = createTeacherOpsDashboardDataBuilder({
  now: () => new Date(),
  canUseTeacherArea: (user?: UserRecord | null): user is UserRecord => canUseTeacherArea(user),
  teacherSessionProjection: (database, user) =>
    toAuthenticatedUser(database as Database, user as UserRecord)?.user ?? null,
  classRecordsForUser: (database, user) =>
    teacherClassRecordsForFromTeacherOpsFoundation(database as Database, user as UserRecord),
  curriculumProfileForClass: (database, teacherClass) =>
    curriculumProfileForClass(database as Database, teacherClass as TeacherClassRecord),
  isCurriculumTopic: (topic, curriculumProfile) => isCurriculumTopic(topic as TopicRecord, curriculumProfile),
  localizedTopic: (topic) => localizedTopicTitleForRecord(topic as TopicRecord),
  teacherMessagesFor: (database, user, classIds) =>
    teacherMessagesForFromTeacherOpsInbox(database as Database, user as UserRecord, classIds),
  isSubmissionComplete: (submission) => isSubmissionCompleteFromTeacherOpsAssignment(submission as SubmissionRecord),
  needsTeacherGrading: (submission) => needsTeacherGradingFromTeacherOpsAssignment(submission as SubmissionRecord),
  needsCorrectionReview: (submission) => needsCorrectionReviewFromTeacherOpsAssignment(submission as SubmissionRecord),
  rewardSummary: (database, user, nowMs) =>
    teacherRewardDashboardSummaryFromPersistence(
      database as unknown as GamificationRewardRedemptionPersistenceDatabase,
      user as UserRecord,
      nowMs
    )
});

export const getTeacherDashboardData = teacherOpsUserStore.getTeacherDashboardData;

const average: (values: number[]) => number | null = averageFromTeacherOpsReport;

const localizedTopic: (topic: TopicRecord) => LocalizedText = localizedTopicTitleForRecord;

const topicIdsForClass: (database: Database, teacherClass: TeacherClassRecord) => string[] = (database, teacherClass) =>
  topicIdsForClassFromTeacherOpsClass({
    database,
    teacherClass,
    curriculumProfileForClass: (sourceDatabase, sourceClass) =>
      curriculumProfileForClass(sourceDatabase as Database, sourceClass as TeacherClassRecord),
    topicMatchesCurriculumProfile: (topic, curriculumProfile) =>
      isCurriculumTopic(topic as TopicRecord, curriculumProfile)
  });

const teacherClassStudentPairs: (
  database: Database,
  classRecords: TeacherClassRecord[]
) => Array<{ classId: string; studentId: string }> = teacherClassStudentPairsFromTeacherOpsReport as (
  database: Database,
  classRecords: TeacherClassRecord[]
) => Array<{ classId: string; studentId: string }>;

const buildTeacherAnalyticsDataFromDatabase: (
  database: Database,
  userId: string,
  selectedClassId?: string | null
) => TeacherAnalyticsData | null = createTeacherOpsAnalyticsDataBuilder({
  now: () => new Date(),
  classRecordsForUser: (database, user) =>
    teacherClassRecordsForFromTeacherOpsFoundation(database as Database, user as UserRecord),
  classProjection: (database, teacherClass) =>
    toTeacherClassFromTeacherOpsClass(database as Database, teacherClass as TeacherClassRecord),
  teacherClassStudentPairs: (database, classRecords) =>
    teacherClassStudentPairs(database as Database, classRecords as TeacherClassRecord[]),
  topicMastery: {
    teacherStudentIdsForClass: (database, classId) => teacherStudentIdsForClass(database as Database, classId),
    curriculumProfileForClass: (database, teacherClass) =>
      curriculumProfileForClass(database as Database, teacherClass as TeacherClassRecord),
    isCurriculumTopic: (topic, curriculumProfile) => isCurriculumTopic(topic as TopicRecord, curriculumProfile),
    localizedTopic: (topic) => localizedTopic(topic as TopicRecord),
    questionTopicIdForId: (database, questionId) => questionForId(database as Database, questionId)?.topic_id ?? null
  },
  studentRisks: {
    topicIdsForClass: (database, classRecord) => topicIdsForClass(database as Database, classRecord as TeacherClassRecord),
    classStudentSummary: (database, classRecord, studentId, nowMs) =>
      classStudentSummary(database as Database, classRecord as TeacherClassRecord, studentId, nowMs),
    latestStudentActivityAt: (database, studentId) =>
      latestStudentActivityAtFromStudentActivity(database as Database, studentId),
    studentAverageMastery: (database, studentId, topicIds) =>
      studentAverageMasteryFromStudentActivity(database as Database, studentId, topicIds),
    riskTagsForStudent: (database, studentId, topicIds, nowMs) =>
      riskTagsForStudent(database as Database, studentId, topicIds, nowMs),
    studentProfileFor: (database, studentId) => studentProfileFor(database as Database, studentId)
  },
  latestStudentActivityAt: (database, studentId) =>
    latestStudentActivityAtFromStudentActivity(database as Database, studentId),
  frequentMistakes: {
    teacherStudentIdsForClass: (database, classId) => teacherStudentIdsForClass(database as Database, classId),
    questionForId: (database, questionId) => questionForId(database as Database, questionId),
    topicLabelForQuestion: (database, question) => topicLabelFor(database as Database, question as QuestionRecord)
  }
});

export const getTeacherAnalyticsData = teacherOpsUserStore.getTeacherAnalyticsData;

export const createTeacherAnalyticsFollowUpAssignment = teacherOpsUserStore.createTeacherAnalyticsFollowUpAssignment;

export const getTeacherClasses = teacherOpsUserStore.getTeacherClasses;
export const getTeacherClassEnrollments = teacherOpsUserStore.getTeacherClassEnrollments;

export const getTeacherAssignmentSubmissions = teacherOpsUserStore.getTeacherAssignmentSubmissions;

export const getTeacherReports = teacherOpsUserStore.getTeacherReports;
export const getTeacherReportPreview = teacherOpsUserStore.getTeacherReportPreview;
export const getTeacherReportsData = teacherOpsUserStore.getTeacherReportsData;

export const teacherReportPreviewToCsv = teacherOpsUserStore.teacherReportPreviewToCsv;

export const saveTeacherReportPreview = teacherOpsUserStore.saveTeacherReportPreview;

export const teacherReportPreviewToPdf = teacherOpsUserStore.teacherReportPreviewToPdf;

export const getTeacherOperationsData = teacherOpsUserStore.getTeacherOperationsData;

export const createTeacherNotice = teacherOpsUserStore.createTeacherNotice;

export const sendTeacherNotice = teacherOpsUserStore.sendTeacherNotice;

export const getParentNoticeData = parentUserStore.getParentNoticeData;

export const acknowledgeParentNotice = parentUserStore.acknowledgeParentNotice;

export const validateTeacherRosterImport = teacherOpsUserStore.validateTeacherRosterImport;

export const commitTeacherRosterImport = teacherOpsUserStore.commitTeacherRosterImport;

export const updateClassRosterProfile = teacherOpsUserStore.updateClassRosterProfile;

export const upsertTeacherClassCollaborator = teacherOpsUserStore.upsertTeacherClassCollaborator;

export const createPrepTeam = teacherOpsUserStore.createPrepTeam;

export const createPrepTeamShare = teacherOpsUserStore.createPrepTeamShare;

export const createTermArchive = teacherOpsUserStore.createTermArchive;

export const getTermArchiveExport = teacherOpsUserStore.getTermArchiveExport;

export const runTeacherMissingWorkReminders = teacherOpsUserStore.runTeacherMissingWorkReminders;

export const getForumWorkspaceData = teacherOpsUserStore.getForumWorkspaceData;
export const createClassForumThread = teacherOpsUserStore.createClassForumThread;
export const addClassForumReply = teacherOpsUserStore.addClassForumReply;
export const addClassForumLivePulse = teacherOpsUserStore.addClassForumLivePulse;
export const updateClassForumThread = teacherOpsUserStore.updateClassForumThread;
export const reportClassForumContent = teacherOpsUserStore.reportClassForumContent;
export const markForumNotificationsRead = teacherOpsUserStore.markForumNotificationsRead;


export const setTeacherStudentMasteryTarget = teacherOpsUserStore.setTeacherStudentMasteryTarget;

export const clearTeacherStudentMasteryTarget = teacherOpsUserStore.clearTeacherStudentMasteryTarget;

// Per-student accommodations (IEP / 504). `getStudentAccommodations` is the read
// used by the student's own learning experience; the teacher-scoped reads/writes
// enforce the shared class-visibility rule. See accommodationsPersistence.ts.
export const getStudentAccommodations = accommodationsPersistenceStore.getStudentAccommodations;
export const getStudentAccommodationsProfileForTeacher = accommodationsPersistenceStore.getStudentAccommodationsProfileForTeacher;
export const setStudentAccommodationsForTeacher = accommodationsPersistenceStore.setStudentAccommodationsForTeacher;

export const createTeacherStudentGroup = teacherOpsUserStore.createTeacherStudentGroup;

export const updateTeacherStudentGroup = teacherOpsUserStore.updateTeacherStudentGroup;

export const deleteTeacherStudentGroup = teacherOpsUserStore.deleteTeacherStudentGroup;

export const setTeacherStudentGroupMasteryTarget = teacherOpsUserStore.setTeacherStudentGroupMasteryTarget;

export const clearTeacherStudentGroupMasteryTarget = teacherOpsUserStore.clearTeacherStudentGroupMasteryTarget;

export const createTeacherLearningPath = teacherOpsUserStore.createTeacherLearningPath;

export const updateTeacherLearningPath = teacherOpsUserStore.updateTeacherLearningPath;

export const deleteTeacherLearningPath = teacherOpsUserStore.deleteTeacherLearningPath;

export const getStudentLearningPaths = studentActivityUserStore.getStudentLearningPaths;

export const markStudentLearningPathStepComplete = studentActivityUserStore.markStudentLearningPathStepComplete;

const riskTagsForStudent: (
  database: Database,
  studentId: string,
  topicIds: string[],
  nowMs: number
) => TeacherStudentRiskTag[] = riskTagsForStudentFromTeacherOpsClass as (
  database: Database,
  studentId: string,
  topicIds: string[],
  nowMs: number
) => TeacherStudentRiskTag[];

const classStudentSummary = (
  database: Database,
  teacherClass: TeacherClassRecord,
  studentId: string,
  nowMs: number
): TeacherClassStudentSummary => classStudentSummaryFromTeacherOpsClass({
  database,
  isSubmissionComplete: isSubmissionCompleteFromTeacherOpsAssignment as (
    submission: TeacherOpsClassPersistenceDatabase["submissions"][number]
  ) => boolean,
  missingStudentName: "Unknown student",
  nowMs,
  studentProfileFor: studentProfileFor as unknown as (
    database: TeacherOpsClassPersistenceDatabase,
    studentId: string
  ) => { grade?: GradeId; name?: string } | null,
  studentId,
  teacherClass,
  topicIds: topicIdsForClass(database, teacherClass)
});

export const createTeacherClass = teacherOpsUserStore.createTeacherClass;

export const addStudentToTeacherClass = teacherOpsUserStore.addStudentToTeacherClass;

export const joinClassByInviteCode = teacherOpsUserStore.joinClassByInviteCode;

export const getTeacherClassDetailData = teacherOpsUserStore.getTeacherClassDetailData;

export const getTeacherStudentProfileData = teacherOpsUserStore.getTeacherStudentProfileData;
export const issueGuardianInvitationForTeacher = teacherOpsUserStore.issueGuardianInvitationForTeacher;
export const revokeGuardianLinkForTeacher = teacherOpsUserStore.revokeGuardianLinkForTeacher;
export const getStudentAiTutorTranscriptForTeacher = teacherOpsStudentProfilePersistenceStore.getStudentAiTutorTranscriptForTeacher;

export const getStudentRewardsData = gamificationUserStore.getStudentRewardsData;

export const getStudentGamificationSummary = gamificationUserStore.getStudentGamificationSummary;

export const getParentFoundationData = parentUserStore.getParentFoundationData;
export const getParentChildSummary = parentUserStore.getParentChildSummary;

export const getParentReportData = parentUserStore.getParentReportData;

export const getParentMessagesData = parentUserStore.getParentMessagesData;
export const findParentMessageCreateReplay = parentUserStore.findParentMessageCreateReplay;
export const createParentMessageThread = parentUserStore.createParentMessageThread;
export const findParentMessageReplyReplay = parentUserStore.findParentMessageReplyReplay;
export const replyToParentMessageThread = parentUserStore.replyToParentMessageThread;

export const linkParentToStudentByInviteCode = parentUserStore.linkParentToStudentByInviteCode;

export const requestRewardRedemption = gamificationUserStore.requestRewardRedemption;

export const getTeacherRewardsData = gamificationUserStore.getTeacherRewardsData;

export const getTeacherGamificationData = gamificationUserStore.getTeacherGamificationData;

export const createRewardCampaign = gamificationUserStore.createRewardCampaign;
export const updateRewardCampaign = gamificationUserStore.updateRewardCampaign;

export const awardTeacherRewardPoints = gamificationUserStore.awardTeacherRewardPoints;

export const updateTeacherRewardRedemption = gamificationUserStore.updateTeacherRewardRedemption;

export const getTeacherAssignments = teacherOpsUserStore.getTeacherAssignments;

const topicOptionFor = (record: TopicRecord) => topicOptionForFromTeacherOpsLessonKit(record);

export const getTeacherResourceLibraryData = teacherOpsUserStore.getTeacherResourceLibraryData;

export const createTeacherResource = teacherOpsUserStore.createTeacherResource;

export const getTeacherResourceDownloadData = teacherOpsUserStore.getTeacherResourceDownloadData;

const isMainlandLessonKitTopic = (topic: TopicRecord, publisher?: TextbookPublisher) =>
  isMainlandLessonKitTopicFromTeacherOpsLessonKit(topic, publisher);

const mainlandLessonKitTopicOptions = (database: Database, classRecords: TeacherClassRecord[]) =>
  mainlandLessonKitTopicOptionsFromTeacherOpsLessonKit(database, classRecords);

function lessonKitGenerationQuestions(
  database: Database,
  teacherClass: TeacherClassRecord,
  topic: TopicRecord,
  publisher: TextbookPublisher
): TeacherLessonKitGenerationQuestion[] {
  const profile: CurriculumProfile = { region: "MAINLAND", publisher };
  const canonicalTopicId = topic.canonical_topic_id ?? topic.id;
  return database.questions
    .filter((question) =>
      question.grade === teacherClass.grade &&
      isCurriculumQuestion(question, profile) &&
      (question.topic_id === topic.id || question.canonical_topic_id === canonicalTopicId)
    )
    .sort((a, b) => a.difficulty.localeCompare(b.difficulty) || a.id.localeCompare(b.id))
    .slice(0, 10)
    .map((question) => ({
      id: question.id,
      prompt: { en: question.prompt_en, zh: question.prompt_zh, zhHans: question.prompt_zh },
      answer: question.answer,
      explanation: { en: question.explanation_en, zh: question.explanation_zh, zhHans: question.explanation_zh },
      difficulty: question.difficulty
    }));
}

function lessonKitGenerationContext(
  database: Database,
  kit: TeacherLessonKitRecord,
  actorId?: string
): (TeacherLessonKitGenerationContext & { providerRegion: ProviderPolicyRegion }) | null {
  const teacherClass = database.teacher_classes.find((candidate) => candidate.id === kit.class_id);
  const topic = database.topics.find((candidate) => candidate.id === kit.topic_id && isMainlandLessonKitTopic(candidate, kit.textbook_publisher));
  if (!teacherClass || !topic) return null;

  const lesson = kit.lesson_slug
    ? database.lessons.find((candidate) => candidate.slug === kit.lesson_slug)
    : lessonForTopicFromStudentActivity(database, topic.id);
  const blocks = lesson
    ? database.lesson_blocks
        .filter((block) => block.lesson_slug === lesson.slug)
        .sort((a, b) => a.sort_order - b.sort_order)
        .slice(0, 6)
    : [];
  return {
    grade: kit.grade,
    providerRegion: classProviderRegion(database, kit.class_id, actorId),
    gradeLabel: formatGradeLabel(kit.grade, "zh-Hans", true),
    publisher: kit.textbook_publisher,
    publisherLabel: publisherLabels[kit.textbook_publisher],
    topicId: topic.id,
    topicTitle: localizedTopicTitleForRecord(topic),
    lessonTitle: { en: kit.lesson_title_en, zh: kit.lesson_title_zh, zhHans: kit.lesson_title_zh },
    lessonPeriod: kit.lesson_period,
    lessonType: kit.lesson_type,
    durationMinutes: kit.duration_minutes,
    lessonDescription: lesson ? { en: lesson.description_en, zh: lesson.description_zh, zhHans: lesson.description_zh } : undefined,
    lessonBlockSummaries: blocks.map((block) => ({
      en: `${block.title_en}: ${block.content_en ?? ""}`.trim(),
      zh: `${block.title_zh}：${block.content_zh ?? ""}`.trim(),
      zhHans: `${block.title_zh}：${block.content_zh ?? ""}`.trim()
    })),
    practiceQuestions: lessonKitGenerationQuestions(database, teacherClass, topic, kit.textbook_publisher)
  };
}

export const getTeacherLessonKitListData = teacherOpsUserStore.getTeacherLessonKitListData;

export const getTeacherLessonKitCreateData = teacherOpsUserStore.getTeacherLessonKitCreateData;

export const getTeacherLessonKitDetailData = teacherOpsUserStore.getTeacherLessonKitDetailData;

export const createTeacherLessonKit = teacherOpsUserStore.createTeacherLessonKit;

export const updateTeacherLessonKit = teacherOpsUserStore.updateTeacherLessonKit;

export const generateTeacherLessonKitWithAI = teacherOpsUserStore.generateTeacherLessonKitWithAI;

async function generateTeacherLessonKitSectionsWithAI(context: TeacherLessonKitGenerationContext & { providerRegion: ProviderPolicyRegion }) {
  const config = readRegionScopedGeneralProviderConfig(context.providerRegion);
  if (!config?.apiKey) return { status: "missing-config" as const };

  const messages: LLMProviderMessage[] = [
    {
      role: "system",
      content: "你只输出可解析 JSON。不得复制教材或教辅原文。所有内容必须便于教师审核。"
    },
    {
      role: "user",
      content: buildTeacherLessonKitLLMPrompt(context)
    }
  ];

  let data: unknown;
  try {
    const response = await fetchCompanyAllowedProvider(context.providerRegion, config.apiUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(buildLLMProviderRequestBody({
        model: config.model,
        messages,
        maxTokens: boundedLLMNumber(process.env.TEACHER_LESSON_KIT_MAX_TOKENS, 2600, 900, 5000),
        provider: config.provider,
        responseFormat: "json_object",
        deepSeekThinking: "disabled"
      }))
    });
    if (!response.ok) return { status: "provider-error" as const };
    data = await response.json();
  } catch {
    return { status: "provider-error" as const };
  }

  const sections = parseTeacherLessonKitSectionsFromLLM(extractLLMProviderReply(data));
  if (!sections) return { status: "invalid-output" as const };
  const usage = extractLLMProviderUsage(data);
  const finishReason = extractLLMProviderFinishReason(data);

  return {
    status: "generated" as const,
    sections,
    notesEn: `AI generated with ${config.model}; review required. Finish reason: ${finishReason ?? "unknown"}. Tokens: ${usage.totalTokens ?? "n/a"}.`,
    notesZh: `AI 已用 ${config.model} 生成；需教师审核。结束原因：${finishReason ?? "unknown"}。Token：${usage.totalTokens ?? "n/a"}。`
  };
}

export const publishTeacherLessonKit = teacherOpsUserStore.publishTeacherLessonKit;

export const getTeacherLiveSessionById = teacherOpsUserStore.getTeacherLiveSessionById;

export const createClassroomWorkSample = teacherOpsUserStore.createClassroomWorkSample;

export const updateClassroomWorkSampleStatus = teacherOpsUserStore.updateClassroomWorkSampleStatus;

export const getContentUnavailableForCurriculum = studentActivityUserStore.getContentUnavailableForCurriculum;

export const getAdaptiveContentUnavailableForCurriculum = studentActivityUserStore.getAdaptiveContentUnavailableForCurriculum;

export const getStudentResourceDetailData = studentActivityUserStore.getStudentResourceDetailData;

export const getStudentResourceDownloadData = studentActivityUserStore.getStudentResourceDownloadData;

export const markStudentResourceViewed = studentActivityUserStore.markStudentResourceViewed;

export const getTeacherAssessmentCreateData = teacherOpsUserStore.getTeacherAssessmentCreateData;

export const getTeacherAssessmentBuilderQuestions = teacherOpsUserStore.getTeacherAssessmentBuilderQuestions;

export const getTeacherAssessmentListData = teacherOpsUserStore.getTeacherAssessmentListData;

export const createTeacherAssessment = teacherOpsUserStore.createTeacherAssessment;

export const updateTeacherAssessment = teacherOpsUserStore.updateTeacherAssessment;

export const cloneTeacherAssessment = teacherOpsUserStore.cloneTeacherAssessment;

export const getTeacherAssessmentDetailData = teacherOpsUserStore.getTeacherAssessmentDetailData;

export const generateTeacherReviewLessonPlan = teacherOpsUserStore.generateTeacherReviewLessonPlan;

export const getTeacherReviewLessonDetailData = teacherOpsUserStore.getTeacherReviewLessonDetailData;

export const updateTeacherReviewLessonPlan = teacherOpsUserStore.updateTeacherReviewLessonPlan;

export const publishTeacherReviewLessonParentDraft = teacherOpsUserStore.publishTeacherReviewLessonParentDraft;

export const getTeacherReviewLessonExportData = teacherOpsUserStore.getTeacherReviewLessonExportData;

export const createReviewLessonRemediationAssessment = teacherOpsUserStore.createReviewLessonRemediationAssessment;

export const updateTeacherAssessmentAnalysisSettings = teacherOpsUserStore.updateTeacherAssessmentAnalysisSettings;

export const updateTeacherAssessmentSubmissionMarking = teacherOpsUserStore.updateTeacherAssessmentSubmissionMarking;

export const getTeacherAssessmentCsv = teacherOpsUserStore.getTeacherAssessmentCsv;

export const createTeacherAssignment = teacherOpsUserStore.createTeacherAssignment;
export const deleteTeacherAssignment = teacherOpsUserStore.deleteTeacherAssignment;
export const getTeacherAssignmentDetailData = teacherOpsUserStore.getTeacherAssignmentDetailData;

async function buildAIAssignmentGradingRun(database: Database, submission: SubmissionRecord, assignment: AssignmentRecord, attempt: AssignmentSubmissionAttemptRecord | null, now: string, actorId: string): Promise<AssignmentGradingRunRecord> {
  const fallback = deterministicAssignmentGradingRunFromTeacherOpsSubmission({
    database,
    submission,
    assignment,
    attempt,
    now,
    createId: randomUUID,
    questionAnswerMatches: (question, selectedAnswer) =>
      questionAnswerMatches(question as QuestionRecord, selectedAnswer)
  });
  const answerText = visibleAttemptTextFromTeacherOpsSubmission(attempt);
  if (!answerText) return fallback;

  const providerRegion = combineProviderPolicyRegions(
    storedUserProviderRegion(database, submission.student_id),
    classProviderRegion(database, assignment.class_id, actorId)
  );
  const config = readRegionScopedGeneralProviderConfig(providerRegion);
  if (!config?.apiKey) return fallback;

  const prompt = [
    "You are a math teacher grading one student assignment submission.",
    "Return strict JSON with keys: suggestedScore number 0-100 or null, confidence number 0-1, feedback { en, zh }, correctionRequest { en, zh }.",
    "Do not finalize the grade; the human teacher will review your suggestion.",
    `Assignment title: ${assignment.title_en}`,
    `Assignment description: ${assignment.description_en}`,
    `Content type: ${assignment.content_type}`,
    `Target id: ${assignment.target_id ?? "none"}`,
    `Student answer text: ${answerText}`
  ].join("\n");
  const messages: LLMProviderMessage[] = [
    { role: "system", content: "Grade conservatively and give concise bilingual feedback for a teacher to approve." },
    { role: "user", content: prompt }
  ];
  const timeoutMs = boundedLLMNumber(process.env.ASSIGNMENT_GRADING_LLM_TIMEOUT_MS, 20000, 1000, 60000);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchCompanyAllowedProvider(providerRegion, config.apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`
      },
      body: JSON.stringify(buildLLMProviderRequestBody({
        model: config.model,
        messages,
        maxTokens: 900,
        provider: config.provider,
        responseFormat: "json_object",
        deepSeekThinking: "disabled"
      })),
      signal: controller.signal
    });
    const payload: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      return {
        ...fallback,
        id: `grading-run-${randomUUID()}`,
        status: "failed",
        provider: "llm",
        model: config.model,
        error_code: `LLM_HTTP_${response.status}`,
        created_at: now
      };
    }

    const parsed = parseAssignmentGradingJsonFromTeacherOpsSubmission(extractLLMProviderReply(payload));
    if (!parsed) {
      return {
        ...fallback,
        id: `grading-run-${randomUUID()}`,
        status: "failed",
        provider: "llm",
        model: config.model,
        error_code: extractLLMProviderFinishReason(payload) ?? "LLM_FORMAT_ERROR",
        usage: extractLLMProviderUsage(payload),
        created_at: now
      };
    }

    return {
      id: `grading-run-${randomUUID()}`,
      submission_id: submission.id,
      attempt_id: attempt?.id ?? null,
      status: parsed.confidence !== null && parsed.confidence >= 0.65 ? "suggested" : "needs-review",
      provider: "llm",
      model: config.model,
      suggested_score: parsed.suggestedScore,
      confidence: parsed.confidence,
      feedback_en: parsed.feedbackEn,
      feedback_zh: parsed.feedbackZh || parsed.feedbackEn,
      correction_request_en: parsed.correctionRequestEn,
      correction_request_zh: parsed.correctionRequestZh || parsed.correctionRequestEn,
      usage: extractLLMProviderUsage(payload),
      created_at: now
    };
  } catch (error) {
    return {
      ...fallback,
      id: `grading-run-${randomUUID()}`,
      status: "failed",
      provider: "llm",
      model: config.model,
      error_code: error instanceof Error && error.name === "AbortError" ? "LLM_TIMEOUT" : "LLM_REQUEST_FAILED",
      created_at: now
    };
  } finally {
    clearTimeout(timeout);
  }
}

export const submitAssignmentWork = studentActivityUserStore.submitAssignmentWork;

export const createTeacherSubmissionGradingRun = teacherOpsUserStore.createTeacherSubmissionGradingRun;
export const reviewTeacherSubmission = teacherOpsUserStore.reviewTeacherSubmission;
export const updateTeacherSubmissionGrade = teacherOpsUserStore.updateTeacherSubmissionGrade;

export const getStudentAssignments = studentActivityUserStore.getStudentAssignments;
export const getStudentAssessmentDetailData = studentActivityUserStore.getStudentAssessmentDetailData;
export const submitStudentAssessment = studentActivityUserStore.submitStudentAssessment;

function buildInboxThread(database: Database, thread: TeacherMessageRecord): TeacherInboxThread {
  const profile = studentProfileFor(database, thread.student_id);
  const classRecord = thread.class_id ? database.teacher_classes.find((candidate) => candidate.id === thread.class_id) : null;
  const grade = profile?.grade ?? classRecord?.grade ?? "S3";
  const curriculumProfile = curriculumProfileForThread(database, thread);
  const topicIds = database.topics
    .filter((topic) => isCurriculumTopic(topic, curriculumProfile) && topic.grade === grade)
    .map((topic) => topic.id);
  const activeMistakes = database.mistakes
    .filter((mistake) => mistake.user_id === thread.student_id && !mistake.mastered)
    .sort((a, b) => b.last_attempt_at.localeCompare(a.last_attempt_at))
    .slice(0, 3)
    .map((mistake) => toMistakeBookItem(database, mistake))
    .filter((mistake): mistake is MistakeBookItem => Boolean(mistake));
  const currentAssignments = database.submissions
    .filter((submission) => submission.student_id === thread.student_id && submission.status !== "graded")
    .slice(0, 3)
    .map((submission) => {
      const assignment = database.assignments.find((candidate) => candidate.id === submission.assignment_id);
      const teacherClass = assignment ? database.teacher_classes.find((candidate) => candidate.id === assignment.class_id) : null;
      if (!assignment || !teacherClass) return null;
      return {
        assignment: toAssignmentFromTeacherOpsAssignment(database, assignment),
        submission: toSubmissionFromTeacherOpsAssignment(database, submission),
        className: teacherClass.name,
        classGrade: teacherClass.grade
      };
    })
    .filter((item): item is StudentAssignmentItem => Boolean(item));

  return {
    ...toTeacherMessageFromTeacherOpsInbox(database, thread),
    className: classRecord?.name,
    studentGrade: grade,
    messages: database.teacher_message_entries
      .filter((entry) => entry.thread_id === thread.id)
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((entry) => toTeacherMessageEntryFromTeacherOpsInbox(database, entry)),
    parentContext: thread.guardian_id
      ? {
          guardianId: thread.guardian_id,
          guardianName: studentProfileFor(database, thread.guardian_id)?.name ?? "Parent",
          category: normalizeParentMessageCategoryFromParentMessage(thread.parent_category),
          reportId: thread.report_id
        }
      : undefined,
    studentContext: {
      averageMastery: studentAverageMasteryFromStudentActivity(database, thread.student_id, topicIds),
      activeMistakes,
      currentAssignments
    }
  };
}

export const getTeacherInboxData = teacherOpsUserStore.getTeacherInboxData;
export const replyToTeacherMessageThread = teacherOpsUserStore.replyToTeacherMessageThread;
export const updateTeacherMessageThread = teacherOpsUserStore.updateTeacherMessageThread;

export const getStudentMessagesData = studentActivityUserStore.getStudentMessagesData;
export const createStudentMessageThread = studentActivityUserStore.createStudentMessageThread;
export const replyToStudentMessageThread = studentActivityUserStore.replyToStudentMessageThread;

export const getTeacherLiveData = teacherOpsUserStore.getTeacherLiveData;

export const getClassroomLiveRoster = teacherOpsUserStore.getClassroomLiveRoster;

export const startTeacherLiveSession = teacherOpsUserStore.startTeacherLiveSession;

export const endTeacherLiveSession = teacherOpsUserStore.endTeacherLiveSession;

export const getClassroomLiveSessionForStudent = studentActivityUserStore.getClassroomLiveSessionForStudent;

export const getClassroomLiveSessionForTeacherPreview = teacherOpsUserStore.getClassroomLiveSessionForTeacherPreview;

export const submitClassroomLiveResponse = studentActivityUserStore.submitClassroomLiveResponse;

export const updateTeacherLiveTool = teacherOpsUserStore.updateTeacherLiveTool;

export const submitClassroomLiveAction = studentActivityUserStore.submitClassroomLiveAction;

async function countPostgresHotAuthRows(sql: PostgresExecutor): Promise<AuthAdminStorageHotAuthCounts> {
  const rows = await sql<AuthAdminStorageHotAuthCounts[]>`
    SELECT
      (SELECT COUNT(*)::int FROM auth_users) AS auth_users,
      (SELECT COUNT(*)::int FROM auth_student_profiles) AS auth_student_profiles,
      (SELECT COUNT(*)::int FROM auth_user_settings) AS auth_user_settings,
      (SELECT COUNT(*)::int FROM auth_password_reset_tokens) AS auth_password_reset_tokens
  `;
  return rows[0] ?? {
    auth_users: 0,
    auth_student_profiles: 0,
    auth_user_settings: 0,
    auth_password_reset_tokens: 0
  };
}

async function postgresHotAuthReadinessCatalogIsComplete(
  sql: PostgresReadinessTransaction,
  primaryKeys: readonly PostgresHotAuthPrimaryKeyContract[] = postgresHotAuthPrimaryKeys
) {
  const primaryKeyAllowlistJson = serializePostgresHotAuthPrimaryKeyAllowlist(primaryKeys);
  if (!primaryKeyAllowlistJson) return false;
  const rows = await sql`
    /* postgres_hot_auth_readiness_catalog_probe */
    WITH required_columns(table_name, column_name, type_name, type_oid, is_nullable_int) AS (
      SELECT required.*
      FROM ROWS FROM (
        pg_catalog.unnest(${postgresHotAuthRequiredColumns.map((entry) => entry.table)}::text[]),
        pg_catalog.unnest(${postgresHotAuthRequiredColumns.map((entry) => entry.column)}::text[]),
        pg_catalog.unnest(${postgresHotAuthRequiredColumns.map((entry) => entry.type)}::text[]),
        pg_catalog.unnest(${postgresHotAuthRequiredColumns.map((entry) => postgresBuiltinTypeOids[entry.type])}::oid[]),
        pg_catalog.unnest(${postgresHotAuthRequiredColumns.map((entry) => entry.nullable ? 1 : 0)}::int4[])
      ) AS required(table_name, column_name, type_name, type_oid, is_nullable_int)
    ), required_primary_keys(table_name, primary_key_columns) AS (
      SELECT
        primary_key_entry.entry->>'table' AS table_name,
        ARRAY(
          SELECT primary_key_column.column_name
          FROM pg_catalog.jsonb_array_elements_text(primary_key_entry.entry->'columns') WITH ORDINALITY
            AS primary_key_column(column_name, ordinality)
          ORDER BY primary_key_column.ordinality
        )::pg_catalog.text[] AS primary_key_columns
      FROM pg_catalog.jsonb_array_elements(
        ${primaryKeyAllowlistJson}::pg_catalog.text::pg_catalog.jsonb
      ) WITH ORDINALITY
        AS primary_key_entry(entry, ordinality)
      ORDER BY primary_key_entry.ordinality
    )
    SELECT
      EXISTS (
        SELECT 1
        FROM public.auth_schema_migrations
        WHERE version = ${hotAuthSchemaVersion}
      )
      AND NOT EXISTS (
        SELECT 1
        FROM required_columns AS required
        LEFT JOIN pg_catalog.pg_namespace AS namespace
          ON namespace.nspname = 'public'
        LEFT JOIN pg_catalog.pg_class AS relation
          ON relation.relnamespace = namespace.oid
         AND relation.relname::text = required.table_name
         AND relation.relkind = 'r'
         AND relation.relpersistence = 'p'
         AND relation.relrowsecurity IS FALSE
         AND relation.relforcerowsecurity IS FALSE
        LEFT JOIN pg_catalog.pg_attribute AS attribute
          ON attribute.attrelid = relation.oid
         AND attribute.attname::text = required.column_name
         AND attribute.attnum > 0
         AND NOT attribute.attisdropped
        LEFT JOIN pg_catalog.pg_type AS column_type
          ON column_type.oid = attribute.atttypid
        LEFT JOIN pg_catalog.pg_namespace AS type_namespace
          ON type_namespace.oid = column_type.typnamespace
        WHERE relation.oid IS NULL
           OR attribute.attname IS NULL
           OR column_type.typname::text IS DISTINCT FROM required.type_name
           OR attribute.atttypid IS DISTINCT FROM required.type_oid
           OR type_namespace.nspname IS DISTINCT FROM 'pg_catalog'
           OR column_type.typtype IS DISTINCT FROM 'b'
           OR attribute.attnotnull IS DISTINCT FROM (required.is_nullable_int = 0)
      )
      AND NOT EXISTS (
        SELECT 1
        FROM required_primary_keys AS required
        LEFT JOIN pg_catalog.pg_namespace AS namespace
          ON namespace.nspname = 'public'
        LEFT JOIN pg_catalog.pg_class AS relation
          ON relation.relnamespace = namespace.oid
         AND relation.relname::text = required.table_name
         AND relation.relkind = 'r'
         AND relation.relpersistence = 'p'
         AND relation.relrowsecurity IS FALSE
         AND relation.relforcerowsecurity IS FALSE
        LEFT JOIN LATERAL (
          SELECT
            (
              SELECT COUNT(*)::integer
              FROM pg_catalog.pg_constraint AS counted_primary_constraint
              WHERE counted_primary_constraint.conrelid = relation.oid
                AND counted_primary_constraint.contype = 'p'
            ) AS primary_key_constraint_count,
            ARRAY(
              SELECT primary_key_attribute.attname::text
              FROM pg_catalog.unnest(primary_constraint.conkey) WITH ORDINALITY
                AS primary_key_column(attribute_number, ordinality)
              INNER JOIN pg_catalog.pg_attribute AS primary_key_attribute
                ON primary_key_attribute.attrelid = primary_constraint.conrelid
               AND primary_key_attribute.attnum = primary_key_column.attribute_number
               AND primary_key_attribute.attnum > 0
               AND NOT primary_key_attribute.attisdropped
              ORDER BY primary_key_column.ordinality
            ) AS primary_key_columns,
            primary_constraint.convalidated AS primary_key_validated,
            primary_constraint.condeferrable AS primary_key_deferrable,
            primary_constraint.condeferred AS primary_key_deferred,
            primary_index.indisprimary,
            primary_index.indisunique,
            primary_index.indimmediate,
            primary_index.indisvalid,
            primary_index.indisready,
            primary_index.indislive,
            primary_index.indpred IS NULL AS primary_index_nonpartial,
            primary_index.indexprs IS NULL AS primary_index_not_expression,
            primary_index_relation.relkind = 'i' AS primary_index_relation_kind_exact,
            primary_index_relation.relnamespace = relation.relnamespace
              AS primary_index_namespace_exact,
            primary_index_access_method.amname = 'btree' AS primary_index_access_method_exact,
            (
              SELECT COUNT(*) = 1
              FROM pg_catalog.pg_depend AS index_dependency
              WHERE index_dependency.classid = 'pg_catalog.pg_class'::pg_catalog.regclass
                AND index_dependency.objid = primary_constraint.conindid
                AND index_dependency.refclassid = 'pg_catalog.pg_constraint'::pg_catalog.regclass
                AND index_dependency.refobjid = primary_constraint.oid
                AND index_dependency.deptype = 'i'
            ) AS primary_index_dependency_exact
          FROM pg_catalog.pg_constraint AS primary_constraint
          LEFT JOIN pg_catalog.pg_index AS primary_index
            ON primary_index.indexrelid = primary_constraint.conindid
           AND primary_index.indrelid = relation.oid
          LEFT JOIN pg_catalog.pg_class AS primary_index_relation
            ON primary_index_relation.oid = primary_constraint.conindid
          LEFT JOIN pg_catalog.pg_am AS primary_index_access_method
            ON primary_index_access_method.oid = primary_index_relation.relam
          WHERE primary_constraint.conrelid = relation.oid
            AND primary_constraint.contype = 'p'
          GROUP BY
            primary_constraint.oid,
            primary_index.indexrelid,
            primary_index.indisprimary,
            primary_index.indisunique,
            primary_index.indimmediate,
            primary_index.indisvalid,
            primary_index.indisready,
            primary_index.indislive,
            primary_index.indpred,
            primary_index.indexprs,
            primary_index_relation.relkind,
            primary_index_relation.relnamespace,
            primary_index_access_method.amname
        ) AS primary_key ON TRUE
        WHERE relation.oid IS NULL
           OR primary_key.primary_key_constraint_count IS DISTINCT FROM 1
           OR primary_key.primary_key_columns IS DISTINCT FROM required.primary_key_columns
           OR primary_key.primary_key_validated IS DISTINCT FROM TRUE
           OR primary_key.primary_key_deferrable IS DISTINCT FROM FALSE
           OR primary_key.primary_key_deferred IS DISTINCT FROM FALSE
           OR primary_key.indisprimary IS DISTINCT FROM TRUE
           OR primary_key.indisunique IS DISTINCT FROM TRUE
           OR primary_key.indimmediate IS DISTINCT FROM TRUE
           OR primary_key.indisvalid IS DISTINCT FROM TRUE
           OR primary_key.indisready IS DISTINCT FROM TRUE
           OR primary_key.indislive IS DISTINCT FROM TRUE
           OR primary_key.primary_index_nonpartial IS DISTINCT FROM TRUE
           OR primary_key.primary_index_not_expression IS DISTINCT FROM TRUE
           OR primary_key.primary_index_relation_kind_exact IS DISTINCT FROM TRUE
           OR primary_key.primary_index_namespace_exact IS DISTINCT FROM TRUE
           OR primary_key.primary_index_access_method_exact IS DISTINCT FROM TRUE
           OR primary_key.primary_index_dependency_exact IS DISTINCT FROM TRUE
      ) AS schema_ready
  ` as Array<{ schema_ready: boolean }>;
  return rows[0]?.schema_ready === true;
}

async function countPostgresHotAuthReadinessRows(
  sql: PostgresReadinessTransaction
): Promise<AuthAdminStorageHotAuthCounts> {
  const rows = await sql`
    /* postgres_hot_auth_readiness_count_probe */
    SELECT
      (SELECT COUNT(*)::int FROM public.auth_users) AS auth_users,
      (SELECT COUNT(*)::int FROM public.auth_student_profiles) AS auth_student_profiles,
      (SELECT COUNT(*)::int FROM public.auth_user_settings) AS auth_user_settings,
      (SELECT COUNT(*)::int FROM public.auth_password_reset_tokens) AS auth_password_reset_tokens
  ` as AuthAdminStorageHotAuthCounts[];
  return rows[0] ?? {
    auth_users: 0,
    auth_student_profiles: 0,
    auth_user_settings: 0,
    auth_password_reset_tokens: 0
  };
}

export async function probePostgresDurableReadinessStrict(
  client: PostgresReadinessClient,
  state: PostgresStorageReadinessState,
  markerProbeContentionIsRetryable = false
) {
  return withBoundedPostgresReadinessTransaction(client, async (sql) => {
    if (!await postgresStorageReadinessCatalogIsComplete(sql)) return null;
    if (!await postgresStorageReadinessInvalidationIsComplete(sql)) return null;
    if (!await postgresStorageReadinessMarkerIsCurrent(sql, state)) return null;
    if (!await postgresHotAuthReadinessCatalogIsComplete(sql)) return null;
    return true;
  }, markerProbeContentionIsRetryable);
}

export async function countPostgresHotAuthRowsForAdminDiagnostics(
  client: PostgresReadinessClient
) {
  return withBoundedPostgresReadinessTransaction(client, async (sql) => {
    if (!await postgresHotAuthReadinessCatalogIsComplete(sql)) return null;
    return countPostgresHotAuthReadinessRows(sql);
  });
}

async function getPostgresHotAuthReadinessSnapshot({
  includeDiagnosticsCounts
}: {
  includeDiagnosticsCounts: boolean;
}) {
  if (storageProvider !== "postgres" || !postgresUrl) {
    return unavailableHotAuthReadinessSnapshotFromAuthAdminStoragePersistence(hotAuthDataLayerSummary());
  }

  try {
    const readiness = await runPostgresDurableReadinessWithinDeadline(
      includeDiagnosticsCounts
    );
    if (!readiness.durableReady || (includeDiagnosticsCounts && !readiness.counts)) {
      return unavailableHotAuthReadinessSnapshotFromAuthAdminStoragePersistence(hotAuthDataLayerSummary());
    }
    return {
      ...hotAuthDataLayerSummary(),
      tablesReady: true as const,
      counts: readiness.counts
    };
  } catch {
    return unavailableHotAuthReadinessSnapshotFromAuthAdminStoragePersistence(hotAuthDataLayerSummary());
  }
}

async function runPostgresHotAuthBackfillForAdmin(userId: string) {
  try {
    await ensurePostgresStateTable();
    if (await learnerAuthorityIsInstalled()) throw new LearnerAuthorityError("authority-backfill-requires-maintenance");
    return getPostgresClient().begin(async (sql) => {
      const rows = await selectPostgresStateRows(sql, true);
      if (
        rows.length !== 1
        || !postgresStorageSnapshotContractIsComplete(rows[0]?.payload)
      ) {
        throw new Error("Postgres storage snapshot is incomplete.");
      }
      const parsed = rows[0] ? parseStoredStatePayload(rows[0].payload) : null;
      if (!hasCoreTables(parsed)) {
        throw new Error("Postgres storage snapshot is incomplete.");
      }
      const database = normalizeDatabase(parsed);
      const actor = database.users.find((candidate) => candidate.id === userId);
      if (actor?.role !== "admin") {
        return {
          status: "forbidden" as const,
          provider: "postgres" as const
        };
      }

      const before = await countPostgresHotAuthRows(sql);
      await syncPostgresHotAuthTablesWith(sql, database);
      const after = await countPostgresHotAuthRows(sql);

      return {
        status: "backfilled" as const,
        provider: "postgres" as const,
        readEnabled: postgresHotAuthTablesEnabled(),
        sourceCounts: hotAuthSourceCountsFromAuthAdminStoragePersistence(database),
        before,
        after
      };
    });
  } catch {
    return {
      status: "postgres-unavailable" as const,
      provider: "postgres" as const
    };
  }
}

export const buildRedactedAdminStorageSnapshot = authUserStore.buildRedactedAdminStorageSnapshot;

export async function exportDatabaseSnapshotForAdmin(userId: string) {
  const snapshot = await authUserStore.exportDatabaseSnapshotForAdmin(userId);
  if (!snapshot || !await learnerAuthorityIsInstalled()) return snapshot;
  return { ...snapshot, storageAuthority: { contract: "mais-learner-authority-v1", view: "compatibility", restoreSupported: false } };
}

export const backfillPostgresHotAuthTablesForAdmin = authUserStore.backfillPostgresHotAuthTablesForAdmin;

export const cleanupTemporaryBootstrapAdminsForAdmin = authUserStore.cleanupTemporaryBootstrapAdminsForAdmin;

export const getStorageReadinessSnapshot = authUserStore.getStorageReadinessSnapshot;

export type DeleteUserAccountResult =
  | { status: "deleted"; summary: AccountDeletionSummary; mediaPurge: MediaPurgeResult }
  | { status: "not-found" }
  | { status: "blocked"; blockers: AccountDeletionBlocker[] };

/**
 * Erases a user and every record they are the subject of.
 *
 * Runs through `mutateDatabase`, which writes a full state snapshot — that is
 * deliberate: the snapshot write is what re-syncs the Postgres hot-auth and
 * projection tables with delete-not-in semantics, so the account also
 * disappears from the read fast paths. A hot-row fast path write would leave
 * the deleted rows live in those tables.
 */
export async function deleteUserAccount(userId: string, options: { requiredRole?: UserRole; requireDeletedAccount?: boolean; expectedGeneration?: string } = {}): Promise<DeleteUserAccountResult> {
  const root = mediaStoreRoot();
  const ownerHash = mediaOwnerHash(userId);
  let admission: MediaErasureAdmission | null = null;
  let admissionOperationId: string | null = null;
  let admittedSummary: AccountDeletionSummary | null = null;
  const canonicalMutation = <T>(operation: (database: Database, sql?: PostgresExecutor) => T | Promise<T>) =>
    storageProvider === "postgres" ? mutatePostgresAccountData(userId, operation) : mutateDatabase(operation);
  let result: DeleteUserAccountResult;
  try {
    result = await canonicalMutation(async (database, sql): Promise<DeleteUserAccountResult> => {
      const user = database.users.find((candidate) => candidate.id === userId);
      if (user && sql && await hasAuthorityInstallation(sql) && options.expectedGeneration !== undefined) {
        const [account] = await sql<Array<{ generation: string }>>`SELECT generation FROM learner_authority.accounts WHERE user_id=${userId} AND mode<>'erased'`;
        if (account?.generation !== options.expectedGeneration) throw new LearnerAuthorityError("authority-subject-changed", 409);
      }
      // Cleanup retries must never become a fresh deletion after a stale route
      // lookup. Prove canonical absence while holding the account mutation lock.
      if (options.requireDeletedAccount && user) return { status: "not-found" };
      const existing = await readMediaOwnerErasure(root, ownerHash);
      if (options.requiredRole && (user ?? existing)?.role !== options.requiredRole) return { status: "not-found" };
      if (!user) {
        if (!existing) return { status: "not-found" };
        // Canonical absence under the same account/snapshot lock also recovers
        // an interrupted postcommit marker update for any self-deleted role.
        admission = existing;
        await commitMediaOwnerErasure(root, existing);
        return { status: "deleted", summary: { userId, removed: {}, scrubbed: {}, totalRemoved: 0 }, mediaPurge: { status: "pending", filesRemoved: 0, inspected: 0 } };
      }
      const blockers = assessAccountDeletion(database as unknown as Record<string, unknown>, userId, user.role);
      if (blockers.length) return { status: "blocked", blockers };
      if (existing) {
        // A previous interrupted/rolled-back operation may be recovered only
        // because this fresh canonical locked snapshot proves the same account
        // exists. A committed or different-account marker is never cleared.
        if (!await rollbackMediaOwnerErasure(root, existing, user)) throw new MediaErasureBusyError("Media owner erasure needs canonical recovery.");
      }
      admissionOperationId = randomUUID();
      admission = await admitMediaOwnerErasure(root, user, admissionOperationId);
      admittedSummary = deleteUserFromDatabase(database as unknown as Record<string, unknown>, userId);
      if (sql) await erasePostgresAccountData(sql, userId);
      return { status: "deleted", summary: admittedSummary, mediaPurge: { status: "pending", filesRemoved: 0, inspected: 0 } };
    });
  } catch (error) {
    // Admission can have reached disk before an fsync acknowledgement fails.
    // Only this operation's marker may enter rollback/commit recovery.
    if (!admission && admissionOperationId) {
      try {
        const own = await readMediaOwnerErasure(root, ownerHash);
        if (own?.operationId === admissionOperationId) admission = own;
      } catch { /* Keep ambiguous admission fail-closed for a canonical retry. */ }
    }
    if (!admission) throw error;
    let confirmedDeleted = false;
    try {
      await mutationActorContext.exit(() => runAccountErasureRecovery(() => canonicalMutation(async (database) => {
        const current = database.users.find((candidate) => candidate.id === userId) ?? null;
        if (current) await rollbackMediaOwnerErasure(root, admission!, current);
        else { await commitMediaOwnerErasure(root, admission!); confirmedDeleted = true; }
      })));
    } catch { /* Ambiguous state keeps this operation's durable admission. No success claim. */ }
    if (!confirmedDeleted) throw error;
    // A commit acknowledgement may have failed. Fresh canonical absence is the
    // authority; the route must clear the now-dead cookie even if purge fails.
    result = { status: "deleted", summary: admittedSummary ?? { userId, removed: {}, scrubbed: {}, totalRemoved: 0 }, mediaPurge: { status: "pending", filesRemoved: 0, inspected: 0 } };
  }
  if (result.status !== "deleted" || !admission) return result;
  try {
    await mutationActorContext.exit(() => runAccountErasureRecovery(() => canonicalMutation(async (database) => {
      if (database.users.some((candidate) => candidate.id === userId)) throw new Error("Account erasure is not committed.");
      await commitMediaOwnerErasure(root, admission!);
    })));
    result.mediaPurge = await purgeMediaObjects(root, { ownerHash, limit: 200 });
  } catch {
    result.mediaPurge = { status: "pending", filesRemoved: 0, inspected: 0, reason: "filesystem-error" };
  }
  return result;
}


/** Subject-access export of everything the platform holds about one account. */
export async function exportUserAccountData(userId: string): Promise<AccountDataExport | null> {
  if (storageProvider === "postgres") {
    await ensurePostgresStateTable();
    return getPostgresClient().begin("isolation level repeatable read", async sql => {
      const installed = await lockLearnerAuthority(sql, "shared");
      await postgresStudentActivitySharedLockQuery(sql);
      const database = await readPostgresDatabaseFrom(sql, true);
      await validateMutationActor(database, sql);
      if (!database.users.some(user => user.id === userId)) return null;
      const exported = buildAccountDataExport(database as unknown as Record<string, unknown>, userId, new Date().toISOString());
      if (installed) {
        const [account] = await sql<Array<{ generation: string }>>`SELECT generation FROM learner_authority.accounts WHERE user_id=${userId} AND mode<>'erased'`;
        if (!account) throw new LearnerAuthorityError("authority-account-identity-mismatch");
        for (const table of ["accounts", "states", "receipts", "journal", "invalidations", "claims"] as const) {
          const ownerColumn = table === "claims" ? "owner" : "user_id";
          const rows = await sql.unsafe<Array<{ record: unknown }>>(`SELECT to_jsonb(value) AS record FROM learner_authority.${table} value WHERE ${ownerColumn}=$1 AND generation=$2::uuid`, [userId, account.generation]);
          if (rows.length) exported.tables[`learner_authority.${table}`] = rows.map(row => row.record);
        }
        exported.scope.includedTables = Object.keys(exported.tables);
        exported.scope.note += " Includes the current account generation's authority and operation records; this subject-access export is not a restore package.";
      }
      return exported;
    });
  }
  const database = await readDatabase();
  if (!database.users.some((candidate) => candidate.id === userId)) return null;
  return buildAccountDataExport(database as unknown as Record<string, unknown>, userId, new Date().toISOString());
}

export async function authorizeTeacherMediaRead(teacherId: string, metadata: StoredMediaObjectMetadata) {
  return canTeacherReadMediaObject(await readDatabase(), teacherId, metadata);
}

async function updateUserSettingsInPostgresHotTables(
  userId: string,
  patch: Partial<{ language: Language; theme: ThemeMode; selectedGrade: GradeId }>
) {
  if (!postgresHotAuthTablesEnabled()) return null;
  if (await learnerAuthorityIsInstalled()) return null;

  try {
    await ensurePostgresStateTable();
    return getPostgresClient().begin("isolation level read committed", async (sql) => {
      await configurePostgresAccountWriteTransaction(sql);
      await acquirePostgresStorageMutationCapability(
        sql as unknown as PostgresReadinessTransaction,
        currentPostgresStorageReadinessState()
      );
      if (!await lockExistingPostgresAccountData(sql, userId)) return null;
      const hotRows = await readPostgresHotAuthRowsForUserIds(sql, [userId]);
      const user = hotRows.users.find((candidate) => candidate.id === userId);
      const profile = hotRows.studentProfiles.find((candidate) => candidate.user_id === userId);
      if (!user || !profile) return null;

      const fixedExampleScope = fixedExampleAccountScopeForUserId(userId);
      const nextProfile: StudentProfileRecord = fixedExampleScope
        ? {
            ...profile,
            name: user.username,
            grade: fixedExampleScope.grade,
            curriculum_track: curriculumTrackForProfile(fixedExampleScope.curriculumProfile),
            curriculum_region: fixedExampleScope.curriculumProfile.region,
            textbook_publisher: fixedExampleScope.curriculumProfile.publisher,
            avatar_id: isValidStudentAvatarIdFromAuthSessionPersistence(profile.avatar_id) ? profile.avatar_id : defaultStudentAvatarIdFromAuthSessionPersistence
          }
        : profile;

      if (fixedExampleScope) {
        const profileRow = hotAuthStudentProfileRows([nextProfile])[0];
        await sql`
          INSERT INTO auth_student_profiles ${sql([profileRow], "user_id", "name", "grade", "curriculum_track", "curriculum_region", "textbook_publisher", "parent_invite_code", "avatar_id", "avatar_image_data_url", "avatar_media_object_key")}
          ON CONFLICT (user_id) DO UPDATE SET
            name = excluded.name,
            grade = excluded.grade,
            curriculum_track = excluded.curriculum_track,
            curriculum_region = excluded.curriculum_region,
            textbook_publisher = excluded.textbook_publisher,
            parent_invite_code = excluded.parent_invite_code,
            avatar_id = excluded.avatar_id,
            avatar_image_data_url = excluded.avatar_image_data_url,
            avatar_media_object_key = excluded.avatar_media_object_key
        `;
      }

      const currentSettings =
        hotRows.userSettings.find((candidate) => candidate.user_id === userId) ?? defaultSettingsFromAuthSessionPersistence(userId, nextProfile.grade);
      const profileCurriculumProfile = fixedExampleScope?.curriculumProfile ?? profileForRecord(nextProfile);
      const canUpdateSelectedGrade = Boolean(
        patch.selectedGrade && authGradeAllowedForCurriculumProfile(patch.selectedGrade, profileCurriculumProfile)
      );
      const nextSettings: UserSettingsRecord = {
        ...currentSettings,
        language: patch.language && validLanguages.has(patch.language) ? patch.language : currentSettings.language,
        theme: patch.theme && validThemes.has(patch.theme) ? patch.theme : currentSettings.theme,
        selected_grade: selectedGradeForSettingsUpdateFromAuthSessionPersistence({
          currentSelectedGrade: currentSettings.selected_grade,
          fixedExampleGrade: fixedExampleScope?.grade,
          profileGrade: nextProfile.grade,
          requestedGrade: patch.selectedGrade,
          requestedGradeAllowed: canUpdateSelectedGrade,
          studentSelectedGradePolicy: canPersistStudentSelectedGrade,
          user: {
            id: user.id,
            role: user.role,
            curriculumProfile: profileCurriculumProfile
          }
        }),
        updated_at: new Date().toISOString()
      };
      const settingRow = hotAuthUserSettingRows([nextSettings])[0];
      await sql`
        INSERT INTO auth_user_settings ${sql([settingRow], "user_id", "language", "theme", "selected_grade", "updated_at")}
        ON CONFLICT (user_id) DO UPDATE SET
          language = excluded.language,
          theme = excluded.theme,
          selected_grade = excluded.selected_grade,
          updated_at = excluded.updated_at
      `;

      return authenticatedUserFromAuthRecordsFromAuthSessionPersistence({
        mediaObjectUrlForKey: mediaObjectAccessUrl,
        profile: nextProfile,
        settingsRecord: nextSettings,
        user
      });
    });
  } catch {
    return null;
  }
}

export const updateUserSettings = authUserStore.updateUserSettings;
export const updateUserProfile = authUserStore.updateUserProfile;

export const getLearnerProfile = authUserStore.getLearnerProfile;
export const updateLearnerProfile = authUserStore.updateLearnerProfile;

export const getPublicQuestions = studentActivityUserStore.getPublicQuestions;

function buildAdaptiveGenerationContext(
  database: Database,
  userId: string,
  grade: GradeId,
  topicId?: string | null,
  curriculumTrack: CurriculumScope = defaultCurriculumProfile
) {
  // Cross-grade diagnostic backtracking: for the CCSS-aligned track we widen the pool to
  // include the immediately-earlier grade(s), so a weak on-grade skill can route to the
  // specific earlier-grade prerequisite it depends on (via the CCSS coherence DAG). The
  // earlier grades are backtrack-only — they never drive new on-grade content selection.
  const primaryTopicRecords = database.topics
    .filter((topic) => isCurriculumTopic(topic, curriculumTrack) && topic.grade === grade)
    .sort((a, b) => a.sort_order - b.sort_order);
  const prerequisiteGrades = primaryTopicRecords.some((topic) => topic.id.startsWith("us-ca-math"))
    ? prerequisiteGradesForGrade(grade)
    : [];
  const gradeSet = new Set<GradeId>([grade, ...prerequisiteGrades]);

  const topicRecords = prerequisiteGrades.length
    ? database.topics
        .filter((topic) => isCurriculumTopic(topic, curriculumTrack) && gradeSet.has(topic.grade))
        .sort((a, b) => a.sort_order - b.sort_order)
    : primaryTopicRecords;
  const topics = topicRecords.map((topic) => toTopicWithProgress(database, userId, topic));
  const questions = database.questions
    .filter((question) => isCurriculumQuestion(question, curriculumTrack) && gradeSet.has(question.grade))
    .map((question) => toPublicQuestion(database, question));
  const lessons = topicRecords
    .map((topic) => lessonForTopicFromStudentActivity(database, topic.id))
    .filter((lesson): lesson is LessonRecord => Boolean(lesson))
    .map((lesson) =>
      lessonSummaryForFromStudentActivity(
        database,
        userId,
        lesson,
        translateHjbHighDisplayTextEn,
        seedTopicById.get(lesson.topic_id) ?? null
      )
    );
  const components = buildKnowledgeComponents({ topics, questions });
  const generated = generateAdaptiveCandidates({
    components,
    states: adaptiveStatesForUser(database, userId),
    topics,
    lessons,
    questions,
    grade,
    topicId
  });

  return {
    generated,
    topics,
    questions,
    lessons,
    components
  };
}

function findAdaptiveCacheRecord(
  database: Database,
  {
    userId,
    grade,
    topicId,
    candidateSignature
  }: {
    userId: string;
    grade: GradeId;
    topicId?: string | null;
    candidateSignature: string;
  }
) {
  const normalizedTopicId = adaptiveCacheTopicId(topicId);
  return database.adaptive_recommendation_cache.find((record) =>
    record.user_id === userId &&
    record.grade === grade &&
    record.topic_id === normalizedTopicId &&
    record.candidate_signature === candidateSignature
  ) ?? null;
}

function composeDecisionWithCache({
  generated,
  cacheRecord,
  providerFallback
}: {
  generated: ReturnType<typeof generateAdaptiveCandidates>;
  cacheRecord?: AdaptiveRecommendationCacheRecord | null;
  providerFallback: { status: AdaptiveLLMStatus; provider?: string; model?: string };
}) {
  const deterministicCandidate = generated.candidates.find((candidate) => candidate.candidateId === generated.deterministicCandidateId) ?? generated.candidates[0] ?? null;
  if (!deterministicCandidate) return null;

  if (cacheRecord?.status === "ready" && cacheRecord.recommendation_json) {
    const validated = validateLLMAdaptiveRecommendation({
      recommendation: cacheRecord.recommendation_json,
      candidates: generated.candidates
    });
    if (validated.valid && validated.candidate && validated.recommendation) {
      return composeAdaptiveDecisionFromCandidate({
        candidate: validated.candidate,
        deterministicCandidateId: generated.deterministicCandidateId,
        skillMap: generated.skillMap,
        dueReviews: generated.dueReviews,
        candidateSignature: generated.candidateSignature,
        llmStatus: "ready",
        llmRecommendation: validated.recommendation,
        provider: cacheRecord.provider ?? providerFallback.provider,
        model: cacheRecord.model ?? providerFallback.model,
        finishReason: cacheRecord.finish_reason
      });
    }

      return composeAdaptiveDecisionFromCandidate({
        candidate: deterministicCandidate,
      deterministicCandidateId: generated.deterministicCandidateId,
      skillMap: generated.skillMap,
      dueReviews: generated.dueReviews,
      candidateSignature: generated.candidateSignature,
        llmStatus: "rejected",
        provider: cacheRecord.provider ?? providerFallback.provider,
        model: cacheRecord.model ?? providerFallback.model,
        error: validated.reason ?? "cached-recommendation-invalid",
        errorKind: classifyAdaptiveLLMError("rejected", validated.reason),
        finishReason: cacheRecord.finish_reason
      });
    }

  const status = cacheRecord?.status ?? providerFallback.status;
  return composeAdaptiveDecisionFromCandidate({
    candidate: deterministicCandidate,
    deterministicCandidateId: generated.deterministicCandidateId,
    skillMap: generated.skillMap,
    dueReviews: generated.dueReviews,
    candidateSignature: generated.candidateSignature,
    llmStatus: status,
    provider: cacheRecord?.provider ?? providerFallback.provider,
    model: cacheRecord?.model ?? providerFallback.model,
    error: cacheRecord?.error ?? undefined,
    errorKind: cacheRecord?.error_kind ?? classifyAdaptiveLLMError(status, cacheRecord?.error),
    finishReason: cacheRecord?.finish_reason
  });
}

type AdaptiveRefreshRateLimitState = {
  timestamps: number[];
};

const adaptiveRefreshRateLimits = new Map<string, AdaptiveRefreshRateLimitState>();
const defaultAdaptiveMaxRequestsPerMinute = 3;
const defaultAdaptiveMaxRequestsPerHour = 20;
const defaultAdaptiveMaxCompletionTokens = 1200;
const defaultAdaptiveProviderTimeoutMs = 30000;
const adaptiveRagPromptVersion = "adaptive-rag-v1";
const adaptiveRagMaxTopicPacks = 4;
const adaptiveRagMaxEvidenceTextLength = 8000;
const adaptiveRagMaxEvidenceTextPerTopic = 2400;

function checkAdaptiveRefreshRateLimit(userId: string, now = Date.now()) {
  const maxPerMinute = boundedLLMNumber(process.env.ADAPTIVE_LLM_MAX_REQUESTS_PER_MINUTE, defaultAdaptiveMaxRequestsPerMinute, 1, 30);
  const maxPerHour = boundedLLMNumber(process.env.ADAPTIVE_LLM_MAX_REQUESTS_PER_HOUR, defaultAdaptiveMaxRequestsPerHour, 1, 120);
  const state = adaptiveRefreshRateLimits.get(userId) ?? { timestamps: [] };
  const recent = state.timestamps.filter((timestamp) => now - timestamp < 60 * 60 * 1000);
  const recentMinute = recent.filter((timestamp) => now - timestamp < 60 * 1000);

  if (recentMinute.length >= maxPerMinute || recent.length >= maxPerHour) return false;

  recent.push(now);
  adaptiveRefreshRateLimits.set(userId, { timestamps: recent });
  return true;
}

function localizedFromRecord(value: unknown, fallback: LocalizedText): LocalizedText {
  return isLocalizedRecord(value) ? value : fallback;
}

function extractJsonObjectText(value: string) {
  const trimmed = value.trim().replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) return trimmed;
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  return start >= 0 && end > start ? trimmed.slice(start, end + 1) : trimmed;
}

function parseAdaptiveLLMRecommendation(reply: string): { recommendation: AdaptiveLLMRecommendation | null; error?: string } {
  if (!reply.trim()) return { recommendation: null, error: "empty-reply" };

  try {
    const parsed = JSON.parse(extractJsonObjectText(reply)) as Record<string, unknown>;
    return {
      recommendation: {
        selectedCandidateId: typeof parsed.selectedCandidateId === "string" ? parsed.selectedCandidateId : "",
        questionIds: Array.isArray(parsed.questionIds) ? parsed.questionIds.filter((questionId): questionId is string => typeof questionId === "string") : undefined,
        learnerReason: localizedFromRecord(parsed.learnerReason, { en: "", zh: "" }),
        teacherAuditNote: localizedFromRecord(parsed.teacherAuditNote, { en: "", zh: "" }),
        signalsUsed: Array.isArray(parsed.signalsUsed) ? parsed.signalsUsed.filter((signal): signal is string => typeof signal === "string") : [],
        confidenceExplanation: localizedFromRecord(parsed.confidenceExplanation, { en: "", zh: "" })
      }
    };
  } catch {
    return { recommendation: null, error: "invalid-json" };
  }
}

function adaptiveCandidateFeature(candidate: AdaptiveLearningCandidate) {
  return {
    candidateId: candidate.candidateId,
    action: candidate.action,
    baseScore: candidate.baseScore,
    hardGuardFlags: candidate.hardGuardFlags,
    topicId: candidate.topic.id,
    ragEvidenceTopicId: candidate.topic.id,
    topicTitle: candidate.topic.title,
    skillId: candidate.skill.id,
    skillTitle: candidate.skill.title,
    difficulty: candidate.skill.difficulty,
    masteryProbability: candidate.summary.state.pMastery,
    attemptCount: candidate.summary.state.attemptCount,
    correctStreak: candidate.summary.state.correctStreak,
    wrongStreak: candidate.summary.state.wrongStreak,
    nextReviewAt: candidate.summary.state.nextReviewAt,
    misconceptionTags: candidate.summary.state.misconceptionTags,
    questionIds: candidate.questionIds,
    questionMix: candidate.questions.map((question) => ({
      id: question.id,
      difficulty: question.difficulty,
      type: question.type,
      topicId: question.topicId
    }))
  };
}

type AdaptiveRagStatus = "ready" | "unavailable" | "unsupported";
type AdaptiveRagDifficultyBand = "foundation" | "core" | "challenge" | "exam";
type AdaptiveRagIntent = "tutor-explain" | "generate-question" | "generate-lesson" | "exam-practice" | "diagnose-mistake";
type AdaptiveUnitedStatesRagIntent = "tutor-explain" | "generate-question" | "generate-lesson" | "diagnose-mistake" | "assessment-design";
type AdaptiveRagLayer = {
  label: string;
  cardIds: string[];
  cardCount: number;
};
type AdaptiveRagTopicEvidence = {
  topicId: string;
  topicTitle: LocalizedText;
  candidateIds: string[];
  status: Exclude<AdaptiveRagStatus, "unsupported">;
  layers: AdaptiveRagLayer[];
  safeUse: string[];
  evidenceText: string;
};
type AdaptiveRagEvidence = {
  status: AdaptiveRagStatus;
  signature: string;
  policy: {
    safeCardsOnly: true;
    rawSourceTextAllowed: false;
    sourceLocatorsAllowed: false;
    embeddingPayloadAllowed: false;
    answerOrSolutionAccessAllowed: false;
    questionGenerationAllowed: false;
    maxTopicPacks: number;
    maxEvidenceTextCharacters: number;
  };
  byTopic: AdaptiveRagTopicEvidence[];
};

function uniqueNonEmpty(values: Array<string | undefined | null>, limit = 10) {
  return Array.from(new Set(values.map((value) => value?.trim()).filter((value): value is string => Boolean(value)))).slice(0, limit);
}

function adaptiveRagDifficultyBand(difficulty: Difficulty): AdaptiveRagDifficultyBand {
  if (difficulty === "Low") return "foundation";
  if (difficulty === "High") return "challenge";
  return "core";
}

function adaptiveRagIntent(candidate: AdaptiveLearningCandidate): AdaptiveRagIntent {
  if (candidate.action === "lesson") return "generate-lesson";
  if (candidate.action === "repair") return "diagnose-mistake";
  if (candidate.skill.difficulty === "High" || candidate.action === "challenge" || candidate.action === "review") return "exam-practice";
  return "tutor-explain";
}

function adaptiveUnitedStatesRagIntent(candidate: AdaptiveLearningCandidate): AdaptiveUnitedStatesRagIntent {
  const intent = adaptiveRagIntent(candidate);
  if (intent === "exam-practice") return "assessment-design";
  return intent;
}

function adaptiveRagConceptIds(candidate: AdaptiveLearningCandidate) {
  const skillTopicId = candidate.skill.topicId;
  const skillRoot = candidate.skill.id.split(":")[0] ?? skillTopicId;
  return uniqueNonEmpty([
    candidate.topic.canonicalTopicId,
    candidate.topic.id,
    skillTopicId,
    skillRoot,
    candidate.topic.title.en,
    candidate.topic.title.zh,
    ...candidate.skill.misconceptionTags,
    ...candidate.summary.state.misconceptionTags
  ], 8);
}

function adaptiveRagUnitTitle(candidate: AdaptiveLearningCandidate) {
  return candidate.topic.title.zh || candidate.topic.title.en || candidate.topic.id;
}

function adaptiveRagLayer(label: string, cards: Array<{ id: string }>): AdaptiveRagLayer {
  const cardIds = uniqueNonEmpty(cards.map((card) => card.id), 12);
  return {
    label,
    cardIds,
    cardCount: cards.length
  };
}

function adaptiveRagLayersForUnitedStates(cards: Array<{ id: string; cardKind?: string }>) {
  const grouped = new Map<string, Array<{ id: string }>>();
  for (const card of cards) {
    const label = card.cardKind ? `us-${card.cardKind}` : "us-safe-card";
    grouped.set(label, [...(grouped.get(label) ?? []), card]);
  }
  return Array.from(grouped.entries()).map(([label, layerCards]) => adaptiveRagLayer(label, layerCards));
}

function sanitizeAdaptiveEvidenceText(text: string) {
  const blockedLinePatterns = [
    /\bOCR\b/i,
    /source locators?/i,
    /embeddings?/i,
    /source-document excerpts?/i,
    /machine-extracted/i,
    /extracted source text/i,
    /source archives?/i,
    /page screenshots?/i,
    /screenshots?/i,
    /\bpage\s+\d+\b/i,
    /\bp\.\s*\d+/i,
    /answer key/i,
    /official solution/i,
    /\banswers?\b/i,
    /\bsolutions?\b/i,
    /答案/,
    /解析/
  ];
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .filter((line) => !blockedLinePatterns.some((pattern) => pattern.test(line)));

  return lines.join("\n").trim();
}

function truncateAdaptiveEvidenceText(text: string, maxLength: number) {
  if (text.length <= maxLength) return text;
  const suffix = "\n[truncated to adaptive RAG budget]";
  return `${text.slice(0, Math.max(0, maxLength - suffix.length)).trim()}${suffix}`;
}

function adaptiveRagSignature(input: unknown) {
  return createHash("sha1").update(JSON.stringify(input)).digest("hex");
}

function buildAdaptiveRagTopicEvidence({
  candidates,
  curriculumTrack,
  curriculumProfile,
  remainingEvidenceBudget
}: {
  candidates: AdaptiveLearningCandidate[];
  curriculumTrack: CurriculumTrack;
  curriculumProfile: CurriculumProfile;
  remainingEvidenceBudget: number;
}): AdaptiveRagTopicEvidence | null {
  const candidate = candidates[0];
  if (!candidate || remainingEvidenceBudget <= 0) return null;

  const conceptIds = adaptiveRagConceptIds(candidate);
  const limit = 3;
  const maxEvidenceText = Math.min(adaptiveRagMaxEvidenceTextPerTopic, remainingEvidenceBudget);
  const difficultyBand = adaptiveRagDifficultyBand(candidate.skill.difficulty);
  const topicTitle = candidate.topic.title;
  const candidateIds = candidates.map((item) => item.candidateId);
  let layers: AdaptiveRagLayer[] = [];
  let evidenceText = "";

  if (curriculumTrack === "MAINLAND_PEP_HIGH") {
    if (curriculumProfile.publisher === "MAINLAND_HJB") {
      if (isMainlandHjbJuniorGrade(candidate.topic.grade)) {
        const pack = buildMainlandHjbJuniorEvidencePack({
          grade: candidate.topic.grade,
          unitTitle: adaptiveRagUnitTitle(candidate),
          conceptIds,
          intent: adaptiveRagIntent(candidate),
          difficultyBand,
          limit
        });
        layers = [
          adaptiveRagLayer("mainland-hjb-junior-textbook", pack.cards)
        ].filter((layer) => layer.cardCount > 0);
        evidenceText = pack.evidenceText;
      } else if (isMainlandHjbHighGrade(candidate.topic.grade)) {
        const pack = buildMainlandHjbHighEvidencePack({
          grade: candidate.topic.grade,
          chapter: adaptiveRagUnitTitle(candidate),
          conceptIds,
          intent: adaptiveRagIntent(candidate),
          difficultyBand,
          limit
        });
        layers = [
          adaptiveRagLayer("mainland-hjb-textbook", pack.textbookCards),
          adaptiveRagLayer("mainland-shared-secondary-exam-pattern", pack.examPatternCards)
        ].filter((layer) => layer.cardCount > 0);
        evidenceText = pack.evidenceText;
      }
    } else {
      const pack = getMainlandPepEvidencePack({
        grade: candidate.topic.grade,
        unitTitle: adaptiveRagUnitTitle(candidate),
        conceptIds,
        intent: adaptiveRagIntent(candidate),
        difficultyBand,
        limit
      });
      layers = [
        adaptiveRagLayer("mainland-curriculum", pack.cards),
        adaptiveRagLayer("mainland-primary-paper-pattern", pack.primaryExamPatternCards),
        adaptiveRagLayer("mainland-junior-paper-pattern", pack.juniorPaperPatternCards),
        adaptiveRagLayer("mainland-junior-exam-pattern", pack.juniorExamPatternCards),
        adaptiveRagLayer("mainland-secondary-exam-pattern", pack.secondaryExamPatternCards)
      ].filter((layer) => layer.cardCount > 0);
      evidenceText = pack.evidenceText;
    }
  } else if (curriculumTrack === "HK") {
    const pack = buildHongKongMathEvidencePack({
      grade: candidate.topic.grade,
      topicId: candidate.topic.canonicalTopicId ?? candidate.topic.id,
      conceptIds,
      intent: adaptiveRagIntent(candidate),
      difficultyBand,
      curriculumProfile,
      limit
    });
    layers = [
      adaptiveRagLayer("hk-curriculum", pack.curriculumCards),
      adaptiveRagLayer("hk-textbook", pack.textbookCards),
      adaptiveRagLayer("hk-exam-pattern", pack.examPatternCards)
    ].filter((layer) => layer.cardCount > 0);
    evidenceText = pack.evidenceText;
  } else if (curriculumTrack === "US_CA_MATH" || curriculumTrack === "US_NC_MATH" || curriculumTrack === "US_AR_MATH" || curriculumTrack === "US_FL_MATH") {
    const usDifficultyBand = difficultyBand === "exam" ? "assessment" : difficultyBand;
    const pack = buildUnitedStatesMathEvidencePack({
      curriculumTrack,
      grade: candidate.topic.grade,
      topicId: candidate.topic.canonicalTopicId ?? candidate.topic.id,
      conceptIds,
      intent: adaptiveUnitedStatesRagIntent(candidate),
      difficultyBand: usDifficultyBand,
      limit
    });
    layers = adaptiveRagLayersForUnitedStates(pack.cards);
    evidenceText = pack.evidenceText;
  }

  const sanitizedEvidence = truncateAdaptiveEvidenceText(sanitizeAdaptiveEvidenceText(evidenceText), maxEvidenceText);

  return {
    topicId: candidate.topic.id,
    topicTitle,
    candidateIds,
    status: layers.length ? "ready" : "unavailable",
    layers,
    safeUse: ["safe-card-only", "original-MAIS-output-only", "no-source-reconstruction", "guarded-rerank-only"],
    evidenceText: sanitizedEvidence || "Safe card layer metadata is available; protected source artifacts are not included."
  };
}

function buildAdaptiveRagEvidence({
  generated,
  grade,
  curriculumTrack
}: {
  generated: ReturnType<typeof generateAdaptiveCandidates>;
  grade: GradeId;
  curriculumTrack: CurriculumScope;
}): AdaptiveRagEvidence {
  const resolvedTrack = curriculumTrackForScope(curriculumTrack);
  const curriculumProfile = curriculumProfileForScope(curriculumTrack);
  const policy: AdaptiveRagEvidence["policy"] = {
    safeCardsOnly: true,
    rawSourceTextAllowed: false,
    sourceLocatorsAllowed: false,
    embeddingPayloadAllowed: false,
    answerOrSolutionAccessAllowed: false,
    questionGenerationAllowed: false,
    maxTopicPacks: adaptiveRagMaxTopicPacks,
    maxEvidenceTextCharacters: adaptiveRagMaxEvidenceTextLength
  };

  if (!["HK", "MAINLAND_PEP_HIGH", "US_CA_MATH", "US_NC_MATH", "US_AR_MATH", "US_FL_MATH"].includes(resolvedTrack)) {
    const signature = adaptiveRagSignature({ version: adaptiveRagPromptVersion, grade, resolvedTrack, status: "unsupported" });
    return { status: "unsupported", signature, policy, byTopic: [] };
  }

  const candidatesByTopic = new Map<string, AdaptiveLearningCandidate[]>();
  for (const candidate of generated.candidates) {
    const existing = candidatesByTopic.get(candidate.topic.id);
    if (existing) {
      existing.push(candidate);
    } else if (candidatesByTopic.size < adaptiveRagMaxTopicPacks) {
      candidatesByTopic.set(candidate.topic.id, [candidate]);
    }
  }

  let remainingEvidenceBudget = adaptiveRagMaxEvidenceTextLength;
  const byTopic: AdaptiveRagTopicEvidence[] = [];
  for (const candidates of candidatesByTopic.values()) {
    const topicEvidence = buildAdaptiveRagTopicEvidence({
      candidates,
      curriculumTrack: resolvedTrack,
      curriculumProfile,
      remainingEvidenceBudget
    });
    if (!topicEvidence) continue;
    remainingEvidenceBudget -= topicEvidence.evidenceText.length;
    byTopic.push(topicEvidence);
    if (remainingEvidenceBudget <= 0) break;
  }

  const status: AdaptiveRagStatus = byTopic.some((topic) => topic.status === "ready")
    ? "ready"
    : byTopic.length
      ? "unavailable"
      : "unavailable";
  const signature = adaptiveRagSignature({
    version: adaptiveRagPromptVersion,
    grade,
    resolvedTrack,
    status,
    byTopic: byTopic.map((topic) => ({
      topicId: topic.topicId,
      layers: topic.layers.map((layer) => [layer.label, layer.cardIds]),
      evidenceText: topic.evidenceText
    }))
  });

  return {
    status,
    signature,
    policy,
    byTopic
  };
}

function adaptiveLLMCacheSignature(candidateSignature: string, ragEvidence: AdaptiveRagEvidence) {
  const hash = createHash("sha1")
    .update(`${adaptiveRagPromptVersion}:${candidateSignature}:${ragEvidence.signature}`)
    .digest("hex");
  return `${adaptiveRagPromptVersion}:${hash}`;
}

function adaptiveLLMFeaturePack({
  database,
  userId,
  grade,
  topicId,
  curriculumTrack,
  generated,
  ragEvidence,
  cacheSignature
}: {
  database: Database;
  userId: string;
	  grade: GradeId;
	  topicId?: string | null;
	  curriculumTrack: CurriculumScope;
	  generated: ReturnType<typeof generateAdaptiveCandidates>;
  ragEvidence: AdaptiveRagEvidence;
  cacheSignature: string;
	}) {
  const gradeTopicIds = new Set(database.topics.filter((topic) => isCurriculumTopic(topic, curriculumTrack) && topic.grade === grade).map((topic) => topic.id));
  const attempts = database.attempts.filter((attempt) => {
    const question = questionForId(database, attempt.question_id);
    return attempt.user_id === userId && Boolean(question && gradeTopicIds.has(question.topic_id));
  });
  const correctAttempts = attempts.filter((attempt) => attempt.is_correct).length;
  const activeMistakes = database.mistakes.filter((mistake) => {
    const question = questionForId(database, mistake.question_id);
    return mistake.user_id === userId && !mistake.mastered && Boolean(question && gradeTopicIds.has(question.topic_id));
  });
  const events = database.learning_events
    .filter((event) => event.user_id === userId && event.grade === grade)
    .map(eventRecordToAnalyticsEventFromStudentActivityPersistence);

	  return {
    policy: {
      authority: "guarded-rerank-only",
      canSelectOnlyGeneratedCandidateIds: true,
      canOnlyReorderExistingQuestionIds: true,
      noQuestionGeneration: true,
      noAnswerOrSolutionAccess: true
    },
	    curriculumTrack: curriculumTrackForScope(curriculumTrack),
	    curriculumProfile: curriculumProfileForScope(curriculumTrack),
    grade,
    topicId: adaptiveCacheTopicId(topicId),
    candidateSignature: generated.candidateSignature,
    promptVersion: adaptiveRagPromptVersion,
    cacheSignature,
    deterministicCandidateId: generated.deterministicCandidateId,
    candidates: generated.candidates.map(adaptiveCandidateFeature),
    ragEvidence,
    dueReviewCount: generated.dueReviews.length,
    recentPerformance: {
      totalAttempts: attempts.length,
      accuracy: attempts.length ? Math.round((correctAttempts / attempts.length) * 100) : null,
      activeMistakeCount: activeMistakes.length,
      activeMistakeTopicIds: Array.from(new Set(activeMistakes
        .map((mistake) => questionForId(database, mistake.question_id)?.topic_id)
        .filter((id): id is string => Boolean(id))))
        .slice(0, 8)
    },
    analyticsSummary: summarizeLearningAnalytics(events, { windowDays: analyticsWindowDays })
  };
}

function buildAdaptiveLLMMessages(featurePack: ReturnType<typeof adaptiveLLMFeaturePack>): LLMProviderMessage[] {
  const example = JSON.stringify({
    selectedCandidateId: featurePack.deterministicCandidateId,
    questionIds: [],
    learnerReason: { en: "The deterministic candidate remains the safest next step.", zh: "確定性候選仍是最安全的下一步。" },
    teacherAuditNote: { en: "Selected from the provided candidates only.", zh: "只從已提供的候選方案中選取。" },
    signalsUsed: ["deterministicCandidateId", "masteryProbability"],
    confidenceExplanation: { en: "The recommendation preserves the BKT guardrails.", zh: "此建議保留 BKT 防護規則。" }
  });

  return [
    {
      role: "system",
      content: [
        "You are the MAIS Hybrid Adaptive Engine V3 reranker.",
        "You must preserve the deterministic BKT guardrails.",
        "Return only one minified JSON object. Do not wrap it in Markdown fences.",
        "You may select only one candidateId from the provided candidates.",
        "selectedCandidateId must exactly match one provided candidates[].candidateId string.",
        "If the deterministic recommendation is still best, return deterministicCandidateId as selectedCandidateId.",
        "You may reorder or subset only existing questionIds from the selected candidate.",
        "Do not invent topics, skills, questions, answers, or hidden solution content.",
        "ragEvidence is MAIS-safe curriculum, textbook, and exam-pattern context for judging the next learning action only.",
        "Do not quote, reconstruct, paraphrase, or use ragEvidence to create new questions, answers, solutions, source examples, source layouts, or hidden source content.",
        "When ragEvidence.status is ready, signalsUsed must include at least one evidence signal such as ragEvidence, curriculumEvidence, textbookEvidence, or examPatternEvidence.",
        "Return only strict JSON with keys: selectedCandidateId, questionIds, learnerReason, teacherAuditNote, signalsUsed, confidenceExplanation.",
        "learnerReason, teacherAuditNote, and confidenceExplanation must each be objects with en and zh strings.",
        `Example JSON shape: ${example}`
      ].join("\n")
    },
    {
      role: "user",
      content: JSON.stringify(featurePack)
    }
  ];
}

function upsertAdaptiveRecommendationCache(
  database: Database,
  input: {
    userId: string;
    grade: GradeId;
    topicId?: string | null;
    candidateSignature: string;
    status: AdaptiveLLMStatus;
    recommendation?: AdaptiveLLMRecommendation | null;
    selectedCandidateId?: string | null;
    questionIds?: string[];
    provider?: string | null;
    model?: string | null;
    promptTokens?: number | null;
    completionTokens?: number | null;
    totalTokens?: number | null;
    error?: string | null;
    errorKind?: AdaptiveEngineErrorKind | null;
    finishReason?: string | null;
    now?: string;
  }
) {
  const now = input.now ?? new Date().toISOString();
  const topicId = adaptiveCacheTopicId(input.topicId);
  const id = createHash("sha1")
    .update(`${input.userId}:${input.grade}:${topicId ?? "all"}:${input.candidateSignature}`)
    .digest("hex");
  const record: AdaptiveRecommendationCacheRecord = {
    id: `adaptive-${id}`,
    user_id: input.userId,
    grade: input.grade,
    topic_id: topicId,
    candidate_signature: input.candidateSignature,
    status: input.status,
    selected_candidate_id: input.selectedCandidateId ?? input.recommendation?.selectedCandidateId ?? null,
    question_ids: input.questionIds ?? input.recommendation?.questionIds ?? [],
    recommendation_json: input.recommendation ?? null,
    provider: input.provider ?? null,
    model: input.model ?? null,
    prompt_tokens: input.promptTokens ?? null,
    completion_tokens: input.completionTokens ?? null,
    total_tokens: input.totalTokens ?? null,
    error: input.error ?? null,
    error_kind: input.errorKind ?? null,
    finish_reason: input.finishReason ?? null,
    created_at: now,
    updated_at: now
  };
  const index = database.adaptive_recommendation_cache.findIndex((candidate) => candidate.id === record.id);
  if (index >= 0) {
    record.created_at = database.adaptive_recommendation_cache[index].created_at;
    database.adaptive_recommendation_cache[index] = record;
  } else {
    database.adaptive_recommendation_cache.push(record);
  }
}

async function getAdaptiveLearningDecisionFromCompatibility({
  userId,
  grade,
  topicId,
	  curriculumTrack = defaultCurriculumTrack
	}: {
	  userId: string;
	  grade: GradeId;
	  topicId?: string | null;
	  curriculumTrack?: CurriculumScope;
}): Promise<AdaptiveLearningDecision | null> {
  if (adaptiveContentUnavailableFor(curriculumTrack, grade)) return null;

  const database = await readDatabase();
  const { generated } = buildAdaptiveGenerationContext(database, userId, grade, topicId, curriculumTrack);
  const providerRegion = combineProviderPolicyRegions(storedUserProviderRegion(database, userId),
    providerPolicyRegionFromProfile(typeof curriculumTrack === "string" ? { curriculumTrack } : curriculumTrack ?? {}));
  const providerConfig = readRegionScopedGeneralProviderConfig(providerRegion) ?? { ...readLLMProviderConfig(), apiKey: undefined };
  const ragEvidence = buildAdaptiveRagEvidence({ generated, grade, curriculumTrack });
  const cacheSignature = adaptiveLLMCacheSignature(generated.candidateSignature, ragEvidence);
  const cacheRecord = findAdaptiveCacheRecord(database, {
    userId,
    grade,
    topicId,
    candidateSignature: cacheSignature
  });
  return composeDecisionWithCache({
    generated,
    cacheRecord,
    providerFallback: {
      status: providerConfig.apiKey ? "pending" : "disabled",
      provider: providerConfig.provider,
      model: providerConfig.model
    }
  });
}

/**
 * Diagnostic placement — serves a short probe blueprint and seeds BKT priors so a fresh
 * learner's knowledge map is accurate on day one instead of a flat 0.35 everywhere.
 * `needsPlacement` is true only for a learner with no adaptive history yet (so it never
 * re-prompts once the map is seeded, whether by placement or by real practice).
 */
export async function getDiagnosticPlacementBlueprint({
  userId,
  grade,
  curriculumTrack = defaultCurriculumTrack
}: {
  userId: string;
  grade: GradeId;
  curriculumTrack?: CurriculumScope;
}): Promise<{ needsPlacement: boolean; probes: PlacementProbe[] }> {
  if (adaptiveContentUnavailableFor(curriculumTrack, grade)) return { needsPlacement: false, probes: [] };

  const database = await readDatabase();
  const { components } = buildAdaptiveGenerationContext(database, userId, grade, null, curriculumTrack);
  const probes = buildPlacementBlueprint({ components, learnerGrade: grade });
  const hasAdaptiveHistory = database.adaptive_skill_state.some((record) => record.user_id === userId);
  return { needsPlacement: probes.length > 0 && !hasAdaptiveHistory, probes };
}

/**
 * Applies placement responses: seeds every skill's prior (grade-level for unprobed skills,
 * real BKT evidence for answered probes, with one-hop propagation across the prerequisite
 * DAG) and persists them. An empty `responses` array still seeds grade-level priors, so a
 * learner who skips the check still gets an informed — rather than flat — starting map.
 */
export async function applyDiagnosticPlacement({
  userId,
  grade,
  responses,
  curriculumTrack = defaultCurriculumTrack
}: {
  userId: string;
  grade: GradeId;
  responses: PlacementResponse[];
  curriculumTrack?: CurriculumScope;
}): Promise<{ seededCount: number; recommendedStartSkillId: string | null }> {
  if (adaptiveContentUnavailableFor(curriculumTrack, grade)) {
    return { seededCount: 0, recommendedStartSkillId: null };
  }

  return mutateDatabase((database) => {
    const { components } = buildAdaptiveGenerationContext(database, userId, grade, null, curriculumTrack);
    if (!components.length) return { seededCount: 0, recommendedStartSkillId: null };
    const seeded = seedStatesFromPlacement({ components, responses, learnerGrade: grade });
    for (const state of seeded.states) {
      upsertAdaptiveSkillState(database, userId, state);
    }
    return { seededCount: seeded.states.length, recommendedStartSkillId: seeded.recommendedStartSkillId };
  });
}

async function refreshAdaptiveLearningRecommendationFromCompatibility({
  userId,
  grade,
  topicId,
	  curriculumTrack = defaultCurriculumTrack
	}: {
	  userId: string;
	  grade: GradeId;
	  topicId?: string | null;
	  curriculumTrack?: CurriculumScope;
}): Promise<{ status: AdaptiveLLMStatus; decision: AdaptiveLearningDecision | null; error?: string; reason?: "content-unavailable"; contentUnavailable?: LocalizedText }> {
  const adaptiveContentUnavailable = adaptiveContentUnavailableFor(curriculumTrack, grade);
  if (adaptiveContentUnavailable) {
    return {
      status: "failed",
      decision: null,
      reason: "content-unavailable",
      contentUnavailable: adaptiveContentUnavailable,
      error: "No adaptive learning decision is available because this curriculum content is not open yet."
    };
  }

  const database = await readDatabase();
  const providerRegion = combineProviderPolicyRegions(storedUserProviderRegion(database, userId),
    providerPolicyRegionFromProfile(typeof curriculumTrack === "string" ? { curriculumTrack } : curriculumTrack ?? {}));
  const providerConfig = readRegionScopedGeneralProviderConfig(providerRegion) ?? { ...readLLMProviderConfig(), apiKey: undefined };
  const { generated } = buildAdaptiveGenerationContext(database, userId, grade, topicId, curriculumTrack);
  const ragEvidence = buildAdaptiveRagEvidence({ generated, grade, curriculumTrack });
  const cacheSignature = adaptiveLLMCacheSignature(generated.candidateSignature, ragEvidence);
  const deterministicDecision = composeDecisionWithCache({
    generated,
    cacheRecord: null,
    providerFallback: {
      status: providerConfig.apiKey ? "pending" : "disabled",
      provider: providerConfig.provider,
      model: providerConfig.model
    }
  });
  if (!deterministicDecision) {
    const contentUnavailable = contentUnavailableFor(curriculumTrack, grade);
    if (contentUnavailable) {
      return {
        status: "failed",
        decision: null,
        reason: "content-unavailable",
        contentUnavailable,
        error: "No adaptive learning decision is available because this curriculum content is not open yet."
      };
    }

    return { status: "failed", decision: null, error: "No adaptive candidates available." };
  }

  const existing = findAdaptiveCacheRecord(database, {
    userId,
    grade,
    topicId,
    candidateSignature: cacheSignature
  });
  if (existing?.status === "ready") {
    return {
      status: "ready",
      decision: await getAdaptiveLearningDecisionFromCompatibility({ userId, grade, topicId, curriculumTrack })
    };
  }

  if (!providerConfig.apiKey) {
    await mutateDatabase((mutable) => {
      upsertAdaptiveRecommendationCache(mutable, {
        userId,
        grade,
        topicId,
        candidateSignature: cacheSignature,
        status: "disabled",
        provider: providerConfig.provider,
        model: providerConfig.model,
        error: "Missing DEEPSEEK_API_KEY.",
        errorKind: "configuration"
      });
    });
    return {
      status: "disabled",
      decision: await getAdaptiveLearningDecisionFromCompatibility({ userId, grade, topicId, curriculumTrack }),
      error: "Missing DEEPSEEK_API_KEY."
    };
  }

  if (!checkAdaptiveRefreshRateLimit(userId)) {
    await mutateDatabase((mutable) => {
      upsertAdaptiveRecommendationCache(mutable, {
        userId,
        grade,
        topicId,
        candidateSignature: cacheSignature,
        status: "failed",
        provider: providerConfig.provider,
        model: providerConfig.model,
        error: "Adaptive LLM refresh rate limit exceeded.",
        errorKind: "rate-limit"
      });
    });
    return {
      status: "failed",
      decision: await getAdaptiveLearningDecisionFromCompatibility({ userId, grade, topicId, curriculumTrack }),
      error: "Adaptive LLM refresh rate limit exceeded."
    };
  }

  const featurePack = adaptiveLLMFeaturePack({ database, userId, grade, topicId, curriculumTrack, generated, ragEvidence, cacheSignature });
  const messages = buildAdaptiveLLMMessages(featurePack);
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    boundedLLMNumber(process.env.ADAPTIVE_LLM_PROVIDER_TIMEOUT_MS, defaultAdaptiveProviderTimeoutMs, 250, 60000)
  );

  try {
    const providerResponse = await fetchCompanyAllowedProvider(providerRegion, providerConfig.apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${providerConfig.apiKey}`
      },
      body: JSON.stringify(buildLLMProviderRequestBody({
        model: providerConfig.model,
        provider: providerConfig.provider,
        messages,
        responseFormat: "json_object",
        deepSeekThinking: "disabled",
        maxTokens: boundedLLMNumber(
          process.env.ADAPTIVE_LLM_MAX_COMPLETION_TOKENS,
          defaultAdaptiveMaxCompletionTokens,
          160,
          1400
        )
      })),
      signal: controller.signal
    });

    if (!providerResponse.ok) {
      const error = `LLM provider returned HTTP ${providerResponse.status}.`;
      await mutateDatabase((mutable) => {
        upsertAdaptiveRecommendationCache(mutable, {
          userId,
          grade,
          topicId,
          candidateSignature: cacheSignature,
          status: "failed",
          provider: providerConfig.provider,
          model: providerConfig.model,
          error,
          errorKind: "provider"
        });
      });
      return {
        status: "failed",
        decision: await getAdaptiveLearningDecisionFromCompatibility({ userId, grade, topicId, curriculumTrack }),
        error
      };
    }

    const data: unknown = await providerResponse.json();
    const reply = extractLLMProviderReply(data);
    const usage = extractLLMProviderUsage(data);
    const finishReason = extractLLMProviderFinishReason(data);
    const parsedRecommendation = parseAdaptiveLLMRecommendation(reply);
    const validated = validateLLMAdaptiveRecommendation({
      recommendation: parsedRecommendation.recommendation,
      candidates: generated.candidates
    });

    if (!validated.valid || !validated.recommendation) {
      const error = parsedRecommendation.error ?? validated.reason ?? "Invalid LLM recommendation.";
      await mutateDatabase((mutable) => {
        upsertAdaptiveRecommendationCache(mutable, {
          userId,
          grade,
          topicId,
          candidateSignature: cacheSignature,
          status: "rejected",
          provider: providerConfig.provider,
          model: providerConfig.model,
          promptTokens: usage.promptTokens,
          completionTokens: usage.completionTokens,
          totalTokens: usage.totalTokens,
          error,
          errorKind: classifyAdaptiveLLMError("rejected", error) ?? "format",
          finishReason
        });
      });
      return {
        status: "rejected",
        decision: await getAdaptiveLearningDecisionFromCompatibility({ userId, grade, topicId, curriculumTrack }),
        error
      };
    }

    const recommendation = validated.recommendation;
    await mutateDatabase((mutable) => {
      upsertAdaptiveRecommendationCache(mutable, {
        userId,
        grade,
        topicId,
        candidateSignature: cacheSignature,
        status: "ready",
        recommendation,
        selectedCandidateId: recommendation.selectedCandidateId,
        questionIds: recommendation.questionIds,
        provider: providerConfig.provider,
        model: providerConfig.model,
        promptTokens: usage.promptTokens,
        completionTokens: usage.completionTokens,
        totalTokens: usage.totalTokens,
        finishReason
      });
    });

    return {
      status: "ready",
      decision: await getAdaptiveLearningDecisionFromCompatibility({ userId, grade, topicId, curriculumTrack })
    };
  } catch (error) {
    const message = error instanceof Error && error.name === "AbortError"
      ? "LLM provider request timed out."
      : "LLM provider request failed.";
    await mutateDatabase((mutable) => {
      upsertAdaptiveRecommendationCache(mutable, {
        userId,
        grade,
        topicId,
        candidateSignature: cacheSignature,
        status: "failed",
        provider: providerConfig.provider,
        model: providerConfig.model,
        error: message,
        errorKind: "provider"
      });
    });
    return {
      status: "failed",
      decision: await getAdaptiveLearningDecisionFromCompatibility({ userId, grade, topicId, curriculumTrack }),
      error: message
    };
  } finally {
    clearTimeout(timeout);
  }
}

export const getAdaptiveLearningDecision = studentActivityUserStore.getAdaptiveLearningDecision;
export const refreshAdaptiveLearningRecommendation = studentActivityUserStore.refreshAdaptiveLearningRecommendation;

export type AdaptiveUniverseSnapshot = {
  topics: Array<{ id: string; grade: GradeId }>;
  states: Array<{ skillId: string; pMastery: number; attemptCount: number; correctStreak: number; nextReviewAt: string | null }>;
  generatedAt: string;
};

export async function getAdaptiveUniverseSnapshot({
  userId,
  curriculumTrack = defaultCurriculumProfile
}: {
  userId: string;
  curriculumTrack?: CurriculumScope;
}): Promise<AdaptiveUniverseSnapshot> {
  const database = await readDatabase();
  const topics = database.topics
    .filter((topic) => isCurriculumTopic(topic, curriculumTrack))
    .map((topic) => ({ id: topic.id, grade: topic.grade as GradeId }));
  const topicIds = new Set(topics.map((topic) => topic.id));
  const states = adaptiveStatesForUser(database, userId)
    .filter((state) => {
      const separator = state.skillId.lastIndexOf(":");
      return topicIds.has(separator === -1 ? state.skillId : state.skillId.slice(0, separator));
    })
    .map((state) => ({
      skillId: state.skillId,
      pMastery: state.pMastery,
      attemptCount: state.attemptCount,
      correctStreak: state.correctStreak,
      nextReviewAt: state.nextReviewAt
    }));
  return { topics, states, generatedAt: new Date().toISOString() };
}

export type TeacherClassSkyMaterials = {
  className: string;
  classGrade: GradeId;
  curriculumTrack: CurriculumTrack | null;
  studentCount: number;
  topics: Array<{ id: string; grade: GradeId }>;
  /** Anonymous per-student state lists — aggregated before leaving the API layer. */
  students: Array<{
    grade: GradeId;
    states: Array<{ skillId: string; pMastery: number; attemptCount: number; correctStreak: number; nextReviewAt: string | null }>;
  }>;
  generatedAt: string;
};

export async function getTeacherClassSkyMaterials({
  teacherId,
  classId
}: {
  teacherId: string;
  classId: string;
}): Promise<TeacherClassSkyMaterials | null> {
  const enrollments = await getTeacherClassEnrollments(teacherId, classId);
  if (!enrollments) return null;
  const classes = await getTeacherClasses(teacherId);
  const teacherClass = classes?.find((candidate) => candidate.id === classId) ?? null;
  if (!teacherClass) return null;

  const database = await readDatabase();
  const curriculumScope = (teacherClass.curriculumProfile ?? teacherClass.curriculumTrack ?? defaultCurriculumProfile) as CurriculumScope;
  const topics = database.topics
    .filter((topic) => isCurriculumTopic(topic, curriculumScope))
    .map((topic) => ({ id: topic.id, grade: topic.grade as GradeId }));
  const topicIds = new Set(topics.map((topic) => topic.id));

  const students = enrollments.map((enrollment) => ({
    grade: enrollment.studentGrade,
    states: adaptiveStatesForUser(database, enrollment.studentId)
      .filter((state) => {
        const separator = state.skillId.lastIndexOf(":");
        return topicIds.has(separator === -1 ? state.skillId : state.skillId.slice(0, separator));
      })
      .map((state) => ({
        skillId: state.skillId,
        pMastery: state.pMastery,
        attemptCount: state.attemptCount,
        correctStreak: state.correctStreak,
        nextReviewAt: state.nextReviewAt
      }))
  }));

  return {
    className: teacherClass.name,
    classGrade: teacherClass.grade,
    curriculumTrack: teacherClass.curriculumTrack ?? null,
    studentCount: enrollments.length,
    topics,
    students,
    generatedAt: new Date().toISOString()
  };
}

/**
 * Consolidated gradebook grid for one class: every graded item (assignments and
 * assessments) as columns, every enrolled student as a row. Ownership is enforced
 * by `getTeacherClassEnrollments`, which returns null when the teacher does not
 * own the class; the database is then read once to assemble the grid.
 */
export async function getTeacherGradebookData({
  teacherId,
  classId
}: {
  teacherId: string;
  classId: string;
}): Promise<TeacherGradebookData | null> {
  const enrollments = await getTeacherClassEnrollments(teacherId, classId);
  if (!enrollments) return null;
  const classes = await getTeacherClasses(teacherId);
  const teacherClass = classes?.find((candidate) => candidate.id === classId) ?? null;
  if (!teacherClass) return null;

  const database = await readDatabase();

  const students = [...enrollments]
    .sort((a, b) => a.studentName.localeCompare(b.studentName))
    .map((enrollment) => ({ studentId: enrollment.studentId, studentName: enrollment.studentName }));

  const assignments = database.assignments
    .filter((assignment) => assignment.class_id === classId)
    .map((assignment) => ({
      id: assignment.id,
      title: { en: assignment.title_en, zh: assignment.title_zh },
      status: assignment.status,
      dueAt: assignment.due_at,
      countsTowardsGrade: assignment.count_towards_grade,
      createdAt: assignment.created_at,
      submissions: database.submissions
        .filter((submission) => submission.assignment_id === assignment.id)
        .map((submission) => ({
          studentId: submission.student_id,
          status: submission.status,
          score: submission.score
        }))
    }));

  const assessments = database.assessments
    .filter((assessment) => assessment.class_id === classId)
    .map((assessment) => ({
      id: assessment.id,
      title: { en: assessment.title_en, zh: assessment.title_zh },
      type: assessment.type,
      status: assessment.status,
      closesAt: assessment.closes_at,
      weight: assessment.grade_weight,
      createdAt: assessment.created_at,
      submissions: database.assessment_submissions
        .filter((submission) => submission.assessment_id === assessment.id)
        .map((submission) => ({
          studentId: submission.student_id,
          status: submission.status,
          attemptNumber: submission.attempt_number,
          score: submission.score,
          maxScore: submission.max_score
        }))
    }));

  return buildTeacherGradebook({
    class: { id: teacherClass.id, name: teacherClass.name, grade: teacherClass.grade },
    students,
    assignments,
    assessments
  });
}

export async function getTeacherGradebookCsv({
  teacherId,
  classId
}: {
  teacherId: string;
  classId: string;
}): Promise<string | null> {
  const data = await getTeacherGradebookData({ teacherId, classId });
  if (!data) return null;
  return gradebookToCsv(data);
}

export async function submitQuestionAttempt(input: Parameters<typeof studentActivityUserStore.submitQuestionAttempt>[0] & {
  expectedSessionRevision?: number; expectedAccountGeneration?: string
}) {
  if (input.expectedSessionRevision === undefined) return studentActivityUserStore.submitQuestionAttempt(input);
  return mutationActorContext.run({ userId: input.userId, sessionRevision: input.expectedSessionRevision,
    generation: input.expectedAccountGeneration, role: "student" }, () => studentActivityUserStore.submitQuestionAttempt(input));
}

export const getMistakes = studentActivityUserStore.getMistakes;
export const markMistakeMastered = studentActivityUserStore.markMistakeMastered;
export const deleteMistake = studentActivityUserStore.deleteMistake;
export const clearMistakesForUser = studentActivityUserStore.clearMistakesForUser;

export const appendLearningEvents = studentActivityUserStore.appendLearningEvents;
export async function clearLearningEventsForUser(userId: string, clearedAt?: string): Promise<void> {
  if (storageProvider !== "postgres") {
    await studentActivityUserStore.clearLearningEventsForUser(userId, clearedAt);
    return;
  }
  // DDL/readiness work precedes both the global capability and account lock.
  await ensurePostgresStudentActivityTables();
  await mutatePostgresAccountData(userId, async (database, sql) => {
    if (!database.users.some((user) => user.id === userId)) return;
    await sql`SELECT set_config('mais.learner_authority_reset_user',${userId},true)`;
    const times = [
      ...(database.learning_event_clears ?? []).filter((clear) => clear.user_id === userId).map((clear) => clear.cleared_at),
      ...(database.learning_events ?? []).filter((event) => event.user_id === userId).map((event) => event.created_at)
    ].map(Date.parse).filter(Number.isFinite);
    const floor = times.length ? new Date(times.reduce((latest, value) => Math.max(latest, value), 0)).toISOString() : undefined;
    const cutoff = await resetPostgresLearningEventsInTransaction(sql, userId, clearedAt, floor);
    database.learning_events = (database.learning_events ?? []).filter((event) => event.user_id !== userId);
    database.visualization_events = (database.visualization_events ?? []).filter((event) => event.user_id !== userId);
    database.learning_event_clears = [
      ...(database.learning_event_clears ?? []).filter((clear) => clear.user_id !== userId),
      { user_id: userId, cleared_at: cutoff }
    ];
  });
}
export const getAnalyticsSummary = studentActivityUserStore.getAnalyticsSummary;
export const getAnalyticsExport = studentActivityUserStore.getAnalyticsExport;

export const getDashboardData = studentActivityUserStore.getDashboardData;

export const getProgressData = studentActivityUserStore.getProgressData;

export const getRoadmapData = studentActivityUserStore.getRoadmapData;

async function getFastPostgresLessonEntryTarget(
  userId: string,
  grade: GradeId,
  curriculumTrack: CurriculumScope = defaultCurriculumProfile
): Promise<LessonEntryTarget | null | undefined> {
  if (storageProvider !== "postgres") return undefined;
  if (await learnerAuthorityIsInstalled()) return undefined;

  const profile = curriculumProfileForScope(curriculumTrack);
  if (!curriculumContentEnabledFor(profile)) return null;
  const track = curriculumTrackForProfile(profile);

  try {
    await ensurePostgresStateTable();
    const sql = getPostgresClient();
    const rows = await sql<Array<{ slug: string | null; grade: string | null; topic_id: string | null }>>`
      WITH state AS (
        SELECT payload
        FROM app_state
        WHERE id = ${stateRecordId}
      ),
      matching_topics AS (
        SELECT
          topic_items.topic_record,
          COALESCE((topic_items.topic_record->>'sort_order')::integer, 999999) AS topic_sort_order
        FROM state
        CROSS JOIN LATERAL jsonb_array_elements(COALESCE(state.payload->'topics', '[]'::jsonb)) AS topic_items(topic_record)
        WHERE topic_items.topic_record->>'grade' = ${grade}
          AND CASE
            WHEN topic_items.topic_record->>'curriculum_track' = 'MAINLAND_PEP_HIGH'
              THEN COALESCE(topic_items.topic_record->>'textbook_publisher', 'MAINLAND_PEP') = ${profile.publisher}
            WHEN topic_items.topic_record->>'curriculum_track' IN ('US_CA_MATH', 'US_NC_MATH', 'US_AR_MATH', 'US_FL_MATH')
              THEN topic_items.topic_record->>'curriculum_track' = ${track}
            WHEN topic_items.topic_record->>'curriculum_track' = 'HK'
              THEN ${profile.region} = 'HK'
            WHEN topic_items.topic_record ? 'textbook_publisher'
              THEN topic_items.topic_record->>'textbook_publisher' = ${profile.publisher}
            WHEN topic_items.topic_record ? 'curriculum_region'
              THEN topic_items.topic_record->>'curriculum_region' = ${profile.region}
            ELSE FALSE
          END
      ),
      lesson_candidates AS (
        SELECT
          ROW_NUMBER() OVER (
            ORDER BY matching_topics.topic_sort_order, matching_topics.topic_record->>'id'
          ) - 1 AS candidate_index,
          matching_topics.topic_record,
          lesson_items.lesson_record
        FROM state
        CROSS JOIN matching_topics
        JOIN LATERAL (
          SELECT lesson_record
          FROM jsonb_array_elements(COALESCE(state.payload->'lessons', '[]'::jsonb)) AS lesson_items(lesson_record)
          WHERE lesson_record->>'topic_id' = matching_topics.topic_record->>'id'
          ORDER BY lesson_record->>'slug'
          LIMIT 1
        ) AS lesson_items ON TRUE
      ),
      candidates_with_progress AS (
        SELECT
          lesson_candidates.*,
          progress_items.progress_record,
          COALESCE(progress_items.progress_record->>'status', 'not-started') AS progress_status,
          COALESCE(
            progress_items.progress_record->>'updated_at',
            progress_items.progress_record->>'started_at',
            progress_items.progress_record->>'completed_at',
            ''
          ) AS progress_timestamp,
          (
            progress_items.progress_record IS NOT NULL AND
            COALESCE(progress_items.progress_record->>'status', 'not-started') <> 'completed' AND
            (
              COALESCE(progress_items.progress_record->>'status', 'not-started') <> 'not-started' OR
              COALESCE(NULLIF(progress_items.progress_record->>'mastery', '')::numeric, 0) > 0 OR
              COALESCE(NULLIF(progress_items.progress_record->>'duration_seconds', '')::numeric, 0) > 0 OR
              NULLIF(progress_items.progress_record->>'started_at', '') IS NOT NULL
            )
          ) AS has_active_progress
        FROM state
        CROSS JOIN lesson_candidates
        LEFT JOIN LATERAL (
          SELECT progress_record
          FROM jsonb_array_elements(COALESCE(state.payload->'lesson_progress', '[]'::jsonb)) AS progress_items(progress_record)
          WHERE progress_record->>'user_id' = ${userId}
            AND (
              progress_record->>'lesson_slug' = lesson_candidates.lesson_record->>'slug' OR
              progress_record->>'topic_id' = lesson_candidates.lesson_record->>'topic_id'
            )
          ORDER BY COALESCE(progress_record->>'updated_at', progress_record->>'started_at', progress_record->>'completed_at', '') DESC
          LIMIT 1
        ) AS progress_items ON TRUE
      ),
      completed_anchor AS (
        SELECT MAX(candidate_index) AS candidate_index
        FROM candidates_with_progress
        WHERE progress_status = 'completed'
      ),
      ranked_candidates AS (
        SELECT
          candidates_with_progress.*,
          CASE
            WHEN has_active_progress THEN 0
            WHEN (SELECT candidate_index FROM completed_anchor) IS NOT NULL
              AND candidate_index > (SELECT candidate_index FROM completed_anchor) THEN 1
            WHEN (SELECT candidate_index FROM completed_anchor) IS NOT NULL
              AND candidate_index = (SELECT candidate_index FROM completed_anchor) THEN 2
            ELSE 3
          END AS entry_rank
        FROM candidates_with_progress
      )
      SELECT
        lesson_record->>'slug' AS slug,
        COALESCE(lesson_record->>'grade', topic_record->>'grade') AS grade,
        lesson_record->>'topic_id' AS topic_id
      FROM ranked_candidates
      ORDER BY
        entry_rank,
        CASE WHEN entry_rank = 0 THEN progress_timestamp END DESC,
        CASE WHEN entry_rank = 1 THEN candidate_index END ASC,
        CASE WHEN entry_rank = 2 THEN candidate_index END DESC,
        CASE WHEN entry_rank = 3 THEN candidate_index END ASC
      LIMIT 1
    `;

    if (await learnerAuthorityIsInstalled()) return undefined;
    const row = rows[0];
    if (!row?.slug || !row.topic_id || !validGrades.has(row.grade as GradeId)) return null;

    return {
      href: lessonHrefForSlug(row.slug),
      slug: row.slug,
      grade: row.grade as GradeId,
      topicId: row.topic_id
    };
  } catch {
    return undefined;
  }
}

export const getLessonEntryTarget = studentActivityUserStore.getLessonEntryTarget;

export const getLessonEntryTargetForLogin = studentActivityUserStore.getLessonEntryTargetForLogin;

export const getLessonBySlug = studentActivityUserStore.getLessonBySlug;

export const updateLessonProgress = studentActivityUserStore.updateLessonProgress;

export const markVisualizationSession = studentActivityUserStore.markVisualizationSession;
export const listVisualizationSessionsForUser = studentActivityUserStore.listVisualizationSessionsForUser;

export const recordAITutorMessage = aiGovernanceUserStore.recordAITutorMessage;
export const recordAITutorUsage = aiGovernanceUserStore.recordAITutorUsage;
export const getAITutorTokenUsageSince = aiGovernanceUserStore.getAITutorTokenUsageSince;
export const getClassAiTutorPolicyForTeacher = aiGovernanceUserStore.getClassAiTutorPolicyForTeacher;
export const updateClassAiTutorPolicy = aiGovernanceUserStore.updateClassAiTutorPolicy;
export const resolveStudentAiTutorPolicy = aiGovernanceUserStore.resolveStudentAiTutorPolicy;
export const consumeAiCapabilityRateLimit = aiGovernanceUserStore.consumeAiCapabilityRateLimit;
export const recordAiGovernanceEvent = aiGovernanceUserStore.recordAiGovernanceEvent;
export const getAiGovernanceSummaryForAdmin = aiGovernanceUserStore.getAiGovernanceSummaryForAdmin;
export const getPilotPlatformLoopData = aiGovernanceUserStore.getPilotPlatformLoopData;

export const getNovaLensPolicy = aiGovernanceUserStore.getNovaLensPolicy;
export const listNovaLensPolicyEventsForAdmin = aiGovernanceUserStore.listNovaLensPolicyEventsForAdmin;
export const updateNovaLensPolicy = aiGovernanceUserStore.updateNovaLensPolicy;
export const recordNovaLensRun = aiGovernanceUserStore.recordNovaLensRun;
export const listNovaLensRunsForUser = aiGovernanceUserStore.listNovaLensRunsForUser;

export const recordAiTutorTranscriptAccess = aiTutorTranscriptAccessPersistenceStore.recordAiTutorTranscriptAccess;
export const listAiTutorTranscriptAccessForViewer = aiTutorTranscriptAccessPersistenceStore.listAiTutorTranscriptAccessForViewer;

export const recordContentSafetyFlag = contentSafetyPersistenceStore.recordContentSafetyFlag;
export const listContentSafetyAlertsForViewer = contentSafetyPersistenceStore.listContentSafetyAlertsForViewer;
export const countOpenContentSafetyAlertsForViewer = contentSafetyPersistenceStore.countOpenContentSafetyAlertsForViewer;
export const updateContentSafetyFlagStatus = contentSafetyPersistenceStore.updateContentSafetyFlagStatus;


export type {
  AITutorDataScope,
  AITutorDatabaseContextOptions,
  AITutorDatabaseContextResult
};

async function buildAITutorDatabaseContextFromDatabase(
  database: Database,
  userId: string,
  context?: AITutorDatabaseContextOptions
): Promise<AITutorDatabaseContextResult> {
  const lines: string[] = ["Database-backed personalization:"];
  const fallbackLines: string[] = [];
  const includedScopes: AITutorDataScope[] = [];
  const deniedScopes: AITutorDataScope[] = [];
  const language = context?.language ?? "en";
  const user = database.users.find((candidate) => candidate.id === userId) ?? null;
  const authenticated = user ? toAuthenticatedUser(database, user) : null;
  const scopeSet = aiTutorRequestedScopeSetFromAiGovernancePersistence(context?.dataScopes);
  const { requestedQuestion, requestedTopic } = aiTutorRequestedDatabaseRecordsFromAiGovernancePersistence({
    context,
    database,
    questionForId,
    topicRecordForId
  });
  const {
    subjectCurriculumTrack,
    subjectGrade,
    subjectName,
    subjectUserId,
    targetStudentId,
    verifiedTargetProfile
  } = await aiTutorDatabaseContextSubjectFromAiGovernancePersistence({
    authenticated,
    context,
    defaultCurriculumTrack,
    resolveTeacherStudentProfile: getTeacherStudentProfileData,
    user,
    userId
  });
  const scopeAccess = aiTutorContextScopeAccessFromAiGovernancePersistence({
    targetStudentId,
    user,
    userId,
    verifiedTargetProfile
  });
  let providerPolicyRegion = combineProviderPolicyRegions(
    storedUserProviderRegion(database, userId),
    storedUserProviderRegion(database, subjectUserId)
  );
  const providerHistory = trustedTutorProviderHistory(database.ai_tutor_messages, userId);
  providerPolicyRegion = combineProviderPolicyRegions(providerPolicyRegion, ...providerHistory.map(message => message.providerPolicyRegion));

  lines.push(...tutorCurriculumPolicyLinesFromAiGovernancePersistence(subjectCurriculumTrack));

  const { topicId, question } = aiTutorRequestedCurriculumContextFromAiGovernancePersistence({
    isCurriculumQuestion,
    isCurriculumTopic,
    requestedQuestion,
    requestedTopic,
    subjectCurriculumTrack
  });

  if (question) {
    lines.push(...tutorCurrentQuestionContextLinesFromAiGovernancePersistence({
      allowAnswerReference: context?.allowAnswerReference,
      answer: question.answer,
      explanation: question.explanation_en,
      prompt: question.prompt_en,
      topicLabel: topicLabelFor(database, question).en
    }));
  }

  const lessonContext = aiTutorLessonContextInputFromAiGovernancePersistence(database, {
    isCurriculumTopic,
    lessonForTopic: (topicId) => lessonForTopicFromStudentActivity(database, topicId),
    lessonProgressFor: (lesson) => lessonProgressFor(database, userId, lesson),
    lessonSlug: context?.lessonSlug,
    subjectCurriculumTrack,
    topicForLesson: (lesson) => topicRecordForId(database, lesson.topic_id),
    topicId
  });
  if (lessonContext) {
    lines.push(...tutorLessonProgressContextLinesFromAiGovernancePersistence({
      mastery: lessonContext.mastery,
      status: lessonContext.status,
      title: lessonContext.title
    }));
  }

  lines.push(...tutorRecentAttemptContextLinesFromAiGovernancePersistence(
    aiTutorRecentAttemptContextInputsFromAiGovernancePersistence(database, {
      isCurriculumQuestion,
      questionForId: (questionId) => questionForId(database, questionId),
      subjectCurriculumTrack,
      topicId,
      topicLabelForQuestion: (question) => topicLabelFor(database, question).en,
      userId
    })
  ));

  lines.push(...tutorRecentMistakeContextLinesFromAiGovernancePersistence(
    aiTutorRecentMistakeContextInputsFromAiGovernancePersistence(database, {
      isCurriculumQuestion,
      questionForId: (questionId) => questionForId(database, questionId),
      subjectCurriculumTrack,
      topicId,
      userId
    })
  ));

  lines.push(...tutorRecentTutorMessageContextLinesFromAiGovernancePersistence(
    providerHistory
  ));

  const studentDashboardContext = await aiTutorStudentDashboardScopeContextFromAiGovernancePersistence({
    canReadStudentDashboard: scopeAccess.canReadStudentDashboard,
    getDashboardData: () => getDashboardData(subjectUserId, subjectGrade, subjectCurriculumTrack),
    grade: subjectGrade,
    language,
    learnerName: subjectName,
    scopeSet
  });
  mergeAiTutorScopeContextResultFromAiGovernancePersistence(
    { deniedScopes, fallbackLines, includedScopes, lines },
    studentDashboardContext
  );

  const teacherDashboardContext = await aiTutorTeacherDashboardScopeContextFromAiGovernancePersistence({
    canReadTeacherDashboard: scopeAccess.canReadTeacherDashboard,
    getTeacherDashboardData: async () => {
      const dashboard = await getTeacherDashboardData(userId);
      if (dashboard) {
        providerPolicyRegion = combineProviderPolicyRegions(providerPolicyRegion,
          ...dashboard.classSummaries.map(summary => classProviderRegion(database, summary.classId, userId)));
      }
      return dashboard;
    },
    language,
    scopeSet
  });
  mergeAiTutorScopeContextResultFromAiGovernancePersistence(
    { deniedScopes, fallbackLines, includedScopes, lines },
    teacherDashboardContext
  );

  const teacherStudentProfileContext = aiTutorTeacherStudentProfileScopeContextFromAiGovernancePersistence({
    canReadTeacherStudentProfile: scopeAccess.canReadTeacherStudentProfile,
    language,
    profile: verifiedTargetProfile,
    scopeSet
  });
  mergeAiTutorScopeContextResultFromAiGovernancePersistence(
    { deniedScopes, fallbackLines, includedScopes, lines },
    teacherStudentProfileContext
  );

  const adaptiveEngineContext = await aiTutorAdaptiveEngineScopeContextFromAiGovernancePersistence({
    canReadAdaptiveEngine: scopeAccess.canReadAdaptiveEngine,
    curriculumTrack: subjectCurriculumTrack,
    getAdaptiveLearningDecision,
    grade: subjectGrade,
    language,
    learnerName: subjectName,
    scopeSet,
    topicId,
    userId: subjectUserId
  });
  mergeAiTutorScopeContextResultFromAiGovernancePersistence(
    { deniedScopes, fallbackLines, includedScopes, lines },
    adaptiveEngineContext
  );

  return aiTutorDatabaseContextResultFromAiGovernancePersistence({
    deniedScopes,
    fallbackLines,
    includedScopes,
    lines,
    subjectUserId,
    providerPolicyRegion,
    providerHistory: providerHistory.map(({ role, content }) => ({ role, content }))
  });
}

export const buildAITutorDatabaseContext = aiGovernanceUserStore.buildAITutorDatabaseContext;

export const isValidQuestionFilter = isValidQuestionFilterFromQuestionFilter;
