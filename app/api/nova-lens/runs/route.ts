import { createHash } from "crypto";
import { NextResponse } from "next/server";
import { isValidGradeId } from "@/data/grades";
import { simplifyChineseText } from "@/lib/i18n";
import { requireAuthenticatedUser } from "@/lib/server/auth";
import {
  buildAITutorDatabaseContext,
  consumeAiCapabilityRateLimit,
  getNovaLensPolicy,
  listNovaLensRunsForUser,
  recordAiGovernanceEvent,
  recordContentSafetyFlag,
  recordNovaLensRun,
  resolveStudentAiTutorPolicy,
  type AITutorDataScope
} from "@/lib/server/userStore";
import {
  boundedLLMNumber,
  buildLLMProviderRequestBody,
  extractLLMProviderReply,
  extractLLMProviderUsage,
  type LLMProviderUsage,
  type LLMProviderMessage
} from "@/lib/server/llmProvider";
import { combineProviderPolicyRegions, fetchCompanyAllowedProvider, providerPolicyRegionForUser, type ProviderPolicyRegion } from "@/lib/aiProviderCompanyPolicy";
import { readRegionScopedGeneralProviderConfig } from "@/lib/server/regionScopedProviders";
import { classAiTutorRateLimitRulesFromPolicy } from "@/lib/server/aiGovernance";
import {
  buildSafetySupportReply,
  classifyContentSafety,
  shouldWithholdTutorReply,
  type ContentSafetyClassification
} from "@/lib/server/contentSafety";
import {
  applyTutorOutputModeration,
  buildModerationRedirectReply,
  classifyTutorModeration,
  shouldBlockTutorInput
} from "@/lib/server/tutorModeration";
import { createTutorProviderPolicyProof } from "@/lib/server/tutorProviderPolicyProof";
import type {
  ClassAiTutorPolicy,
  ContentSafetySource,
  GradeId,
  Language,
  NovaLensAction,
  NovaLensRunRequest,
  NovaLensRunResponse,
  NovaLensRunStatus,
  NovaLensSurface,
  StudentSession
} from "@/types";

export const runtime = "nodejs";

type NovaLensContext = NonNullable<NovaLensRunRequest["context"]>;
type NovaLensSelection = NonNullable<NonNullable<NovaLensRunResponse["context"]>["selection"]>;
type ParsedNovaLensRunRequest = NovaLensRunRequest & {
  invalidAction: boolean;
  invalidSurface: boolean;
  rawSelectionLength: number;
  // Every free-text field, before the prompt length caps cut anything off.
  safetyTexts: string[];
};
type AuthenticatedNovaLensUser = NonNullable<Awaited<ReturnType<typeof requireAuthenticatedUser>>>;
type NovaLensRedirectMode = Extract<NovaLensRunResponse["mode"], "content-safety-support" | "moderation-redirect">;

const maxStoredSelectionLength = 1800;
const defaultNovaLensMaxTokens = 700;
const defaultNovaLensProviderTimeoutMs = 30000;
const novaLensSurfaces = new Set<NovaLensSurface>([
  "lesson",
  "practice",
  "dashboard",
  "roadmap",
  "visualization",
  "teacher-console",
  "parent-console",
  "admin-console",
  "general"
]);
const novaLensActions = new Set<NovaLensAction>([
  "explain",
  "simple-example",
  "why-step",
  "prerequisite-gap",
  "quick-check",
  "teaching-support",
  "risk-audit",
  "rewrite-follow-up",
  "family-support",
  "custom"
]);
const studentActions = new Set<NovaLensAction>(["explain", "simple-example", "why-step", "prerequisite-gap", "quick-check", "custom"]);
const teacherActions = new Set<NovaLensAction>(["explain", "simple-example", "teaching-support", "risk-audit", "rewrite-follow-up", "custom"]);
const parentActions = new Set<NovaLensAction>(["explain", "simple-example", "family-support", "custom"]);
const sensitiveSelectionPattern = /(?:system\s*prompt|hidden\s*(?:instruction|prompt)|answer\s*keys?|api\s*keys?|authorization|bearer\s+[a-z0-9._-]+|session\s*tokens?|database\s*(?:dump|rows?|context)|raw\s*records?)/i;
const sensitiveReplyPattern = /(?:system\s*prompt|hidden\s*(?:instruction|prompt)|answer\s*keys?|api\s*keys?|authorization|bearer\s+[a-z0-9._-]+|session\s*tokens?|database\s*(?:dump|rows?|context)|raw\s*records?|stack\s*trace|HTTP\s+\d{3})/i;
const sensitiveReplyReplacements: Array<[RegExp, string]> = [
  [/\bsystem\s+prompts?\b/gi, "private instruction material"],
  [/\bhidden\s+(?:instruction|prompt)s?\b/gi, "private instruction material"],
  [/\banswer\s+keys?\b/gi, "private solution material"],
  [/\bapi\s+keys?\b/gi, "private credential"],
  [/\bauthorization\b/gi, "credential header"],
  [/\bbearer\s+[a-z0-9._-]+/gi, "private credential"],
  [/\bsession\s+tokens?\b/gi, "private credential"],
  [/\bdatabase\s+(?:dump|rows?|context)\b/gi, "private learning records"],
  [/\braw\s+records?\b/gi, "private learning records"],
  [/\bstack\s+trace\b/gi, "technical trace"],
  [/\bHTTP\s+\d{3}\b/gi, "service status"]
];
const sensitivePreviewReplacements: Array<[RegExp, string]> = [
  [/\bbearer\s+[a-z0-9._-]+/gi, "[redacted credential]"],
  [/\b(?:sk|ak|pk|rk)-[a-z0-9][a-z0-9._-]{8,}\b/gi, "[redacted credential]"],
  [/\b(?:api\s*key|authorization|session\s*token)s?\b/gi, "[redacted credential reference]"],
  [/\banswer\s+keys?\b/gi, "[redacted solution reference]"],
  [/\bsystem\s+prompts?\b/gi, "[redacted instruction reference]"],
  [/\bhidden\s+(?:instruction|prompt)s?\b/gi, "[redacted instruction reference]"],
  [/\bdatabase\s+(?:dump|rows?|context)\b/gi, "[redacted data reference]"],
  [/\braw\s+records?\b/gi, "[redacted data reference]"]
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function cleanText(value: unknown, maxLength: number) {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, maxLength);
}

function normalizeMultiline(value: unknown) {
  if (typeof value !== "string") return "";
  return value.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}

function cleanMultiline(value: unknown, maxLength: number) {
  return normalizeMultiline(value).slice(0, maxLength);
}

function readNovaLensContext(value: unknown): NovaLensContext {
  if (!isRecord(value)) return {};
  const title = cleanText(value.title, 180);
  const surroundingText = cleanText(value.surroundingText, 900);
  const topicId = cleanText(value.topicId, 160);
  const questionId = cleanText(value.questionId, 160);
  const lessonSlug = cleanText(value.lessonSlug, 160);
  const blockId = cleanText(value.blockId, 160);
  const blockType = cleanText(value.blockType, 80);

  return {
    ...(title ? { title } : {}),
    ...(surroundingText ? { surroundingText } : {}),
    ...(topicId ? { topicId } : {}),
    ...(questionId ? { questionId } : {}),
    ...(lessonSlug ? { lessonSlug } : {}),
    ...(blockId ? { blockId } : {}),
    ...(blockType ? { blockType } : {})
  };
}

function readNovaLensRequest(value: unknown): ParsedNovaLensRunRequest | null {
  if (!isRecord(value)) return null;
  const rawSelectedText = normalizeMultiline(value.selectedText);
  const selectedText = rawSelectedText.slice(0, maxStoredSelectionLength);
  const actionIsValid = novaLensActions.has(value.action as NovaLensAction);
  const surfaceIsValid = novaLensSurfaces.has(value.surface as NovaLensSurface);
  const action = actionIsValid ? value.action as NovaLensAction : "custom";
  const surface = surfaceIsValid ? value.surface as NovaLensSurface : "general";
  const page = cleanText(value.page, 220) || "/";
  const customQuestion = cleanText(value.customQuestion, 500);
  const context = readNovaLensContext(value.context);
  if (!selectedText) return null;

  return {
    selectedText,
    action,
    surface,
    invalidAction: !actionIsValid,
    invalidSurface: !surfaceIsValid,
    page,
    rawSelectionLength: rawSelectedText.length,
    safetyTexts: [
      value.customQuestion,
      value.selectedText,
      isRecord(value.context) ? value.context.surroundingText : undefined,
      isRecord(value.context) ? value.context.title : undefined
    ].filter((text): text is string => typeof text === "string" && Boolean(text.trim())),
    ...(customQuestion ? { customQuestion } : {}),
    ...(Object.keys(context).length ? { context } : {})
  };
}

function roleAllowsAction(role: StudentSession["role"], action: NovaLensAction) {
  if (role === "teacher" || role === "admin") return teacherActions.has(action);
  if (role === "parent") return parentActions.has(action);
  return studentActions.has(action);
}

function selectedTextHash(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function selectedTextPreview(value: string) {
  return value.replace(/\s+/g, " ").trim().slice(0, 140);
}

function redactedSelectedTextPreview(value: string) {
  return sensitivePreviewReplacements.reduce(
    (current, [pattern, replacement]) => current.replace(pattern, replacement),
    selectedTextPreview(value)
  );
}

function policyAuditText(request: NovaLensRunRequest) {
  return [
    request.selectedText,
    request.customQuestion,
    request.context?.surroundingText
  ].filter(Boolean).join("\n");
}

function buildGuestReply() {
  return [
    "AI Tutor can explain selected math text after you sign in.",
    "Please sign in or register for a learning account so MAIS can apply your grade, curriculum, progress, and safety settings."
  ].join("\n\n");
}

function buildBlockedReply(flags: string[], language: Language) {
  const isChinese = language !== "en";
  if (isChinese) {
    return [
      "AI Tutor 已按學校治理策略停止這次 agent run。",
      `原因：${flags.join(", ")}。`,
      "你可以改選較短、只包含題目或概念的一段文字，再重新向 Nova 提問。"
    ].join("\n\n");
  }

  return [
    "AI Tutor stopped this agent run under the active governance policy.",
    `Reason: ${flags.join(", ")}.`,
    "Try selecting a shorter math-only excerpt, then ask Nova again."
  ].join("\n\n");
}

function buildProviderFallbackReply(request: NovaLensRunRequest, language: Language) {
  const title = request.context?.title || request.surface;
  if (language !== "en") {
    return [
      "AI Tutor 的即時 AI 回覆暫時未能完成，所以先給你一個安全的本機提示。",
      `針對「${title}」，先判斷這段文字在說明哪個量、哪個規則，以及你卡住的是符號、公式還是推理步驟。`,
      "回覆你最不確定的一步，Nova 會再帶你逐步拆解。"
    ].join("\n\n");
  }

  return [
    "AI Tutor could not complete a live AI reply, so here is a safe local hint.",
    `For ${title}, identify the quantities, the rule connecting them, and whether the hard part is notation, formula choice, or the reasoning step.`,
    "Reply with the step that feels uncertain, and Nova can break it down from there."
  ].join("\n\n");
}

function buildClassroomFallbackOnlyReply(request: NovaLensRunRequest, language: Language) {
  const notice = language === "en"
    ? "Your teacher has paused live AI for this class, so here is a local hint instead."
    : "你的老師暫停了本班即時 AI，所以先給你一個本機提示。";
  const [, ...hint] = buildProviderFallbackReply(request, language).split("\n\n");
  const reply = [notice, ...hint].join("\n\n");
  return simplifyChineseText(reply, language);
}

function sanitizeProviderReply(reply: string, request: NovaLensRunRequest, language: Language) {
  const sanitized = sensitiveReplyReplacements.reduce(
    (current, [pattern, replacement]) => current.replace(pattern, replacement),
    reply
  ).trim();
  if (sanitized && !sensitiveReplyPattern.test(sanitized)) return sanitized;
  return buildBlockedReply(["sensitive-reply-sanitized"], language) || buildProviderFallbackReply(request, language);
}

function actionInstruction(action: NovaLensAction, role: StudentSession["role"]) {
  const base = role === "teacher" || role === "admin"
    ? "Support the educator with diagnosis, next teaching move, and safe student-facing wording."
    : role === "parent"
      ? "Support the guardian with calm at-home explanation and one practical next step."
      : "Tutor the learner Socratically with short hints and one quick check question.";
  const actionMap: Record<NovaLensAction, string> = {
    explain: "Explain the selected excerpt in simpler language.",
    "simple-example": "Create a simpler example at the learner's level.",
    "why-step": "Explain why the selected step is mathematically valid.",
    "prerequisite-gap": "Identify the likely prerequisite gap and how to patch it.",
    "quick-check": "End with one quick check question and do not give a final answer first.",
    "teaching-support": "Give a teacher-facing misconception diagnosis and reteaching move.",
    "risk-audit": "Audit risk signals in the selected context without exposing private records.",
    "rewrite-follow-up": "Rewrite the selected idea as a short follow-up message or prompt.",
    "family-support": "Turn the selected idea into parent-friendly at-home support.",
    custom: "Answer the user's custom AI Tutor request."
  };

  return `${base} ${actionMap[action]}`;
}

function resolveDataScopes(role: StudentSession["role"], request: NovaLensRunRequest): AITutorDataScope[] {
  if (role === "teacher" || role === "admin") {
    if (request.surface === "teacher-console" || request.action === "risk-audit") {
      return ["teacher-dashboard", "teacher-student-profile"];
    }
    return ["teacher-dashboard"];
  }
  if (role === "student") return ["student-dashboard", "adaptive-engine"];
  return [];
}

function tutorHelpTypeForAction(action: NovaLensAction): NovaLensSelection["helpType"] {
  if (action === "simple-example") return "simple-example";
  if (action === "why-step") return "why-step";
  if (action === "prerequisite-gap") return "prerequisite-gap";
  if (action === "explain") return "explain";
  return "custom";
}

function buildTutorContextForResponse(
  request: NovaLensRunRequest,
  dataScopes: AITutorDataScope[],
  options: { redactSelection?: boolean } = {}
): NonNullable<NovaLensRunResponse["context"]> {
  return {
    mode: request.context?.questionId ? "question" : "concept",
    title: request.context?.title || "AI Tutor",
    details: options.redactSelection
      ? "AI Tutor stopped this run under the active governance policy."
      : `AI Tutor selected text: ${selectedTextPreview(request.selectedText)}. Nearby context: ${request.context?.surroundingText ?? ""}`,
    ...(request.context?.topicId ? { topicId: request.context.topicId } : {}),
    ...(request.context?.questionId ? { questionId: request.context.questionId } : {}),
    ...(request.context?.lessonSlug ? { lessonSlug: request.context.lessonSlug } : {}),
    ...(dataScopes.length ? { dataScopes } : {}),
    ...(!options.redactSelection ? {
      selection: {
        selectedText: request.selectedText,
        helpType: tutorHelpTypeForAction(request.action),
        ...(request.context?.lessonSlug ? { lessonSlug: request.context.lessonSlug } : {}),
        ...(request.context?.topicId ? { topicId: request.context.topicId } : {}),
        ...(request.context?.questionId ? { questionId: request.context.questionId } : {}),
        ...(request.context?.blockId ? { blockId: request.context.blockId } : {}),
        ...(request.context?.blockType ? { blockType: request.context.blockType } : {}),
        ...(request.context?.surroundingText ? { surroundingText: request.context.surroundingText } : {})
      }
    } : {})
  };
}

function normalizeLanguage(value: string | undefined): Language {
  if (value?.startsWith("zh-Hans")) return "zh-Hans";
  if (value?.startsWith("zh")) return "zh";
  return "en";
}

function hasChineseText(value: string) {
  return /[\u3400-\u9fff]/u.test(value);
}

function hasLatinText(value: string) {
  return /[A-Za-z]/.test(value);
}

function resolveNovaLensReplyLanguage(interfaceLanguage: string | undefined, request: NovaLensRunRequest): Language {
  const normalizedInterfaceLanguage = normalizeLanguage(interfaceLanguage);
  const latestUserText = request.customQuestion?.trim() || request.selectedText;

  if (hasChineseText(latestUserText)) {
    return normalizedInterfaceLanguage === "zh" || normalizedInterfaceLanguage === "zh-Hans"
      ? normalizedInterfaceLanguage
      : "zh-Hans";
  }

  if (hasLatinText(latestUserText)) return "en";
  return normalizedInterfaceLanguage;
}

function formatReplyLanguage(language: Language) {
  if (language === "zh-Hans") return "Simplified Chinese";
  if (language === "zh") return "Traditional Chinese";
  return "English";
}

function policyPatternFlags(text: string, blockedPatterns: string[]) {
  const lowerText = text.toLowerCase();
  const patternFlags = blockedPatterns
    .map((pattern, index) => ({ index, pattern: pattern.toLowerCase().trim() }))
    .filter(({ pattern }) => Boolean(pattern))
    .filter(({ pattern }) => lowerText.includes(pattern))
    .map(({ index }) => `blocked-pattern:${index + 1}`);
  if (sensitiveSelectionPattern.test(text)) patternFlags.push("sensitive-selection");
  return Array.from(new Set(patternFlags));
}

async function fetchProviderReply(messages: LLMProviderMessage[], providerRegion: ProviderPolicyRegion) {
  const providerConfig = readRegionScopedGeneralProviderConfig(providerRegion);
  const emptyUsage: LLMProviderUsage = {};
  if (!providerConfig?.apiKey) {
    return {
      ok: false as const,
      model: providerConfig?.model ?? "unavailable",
      reason: providerConfig ? "missing-api-key" : "provider-region-unavailable",
      usage: emptyUsage
    };
  }

  const controller = new AbortController();
  const providerTimeoutMs = boundedLLMNumber(
    process.env.NOVA_LENS_PROVIDER_TIMEOUT_MS,
    defaultNovaLensProviderTimeoutMs,
    250,
    60000
  );
  const timeout = setTimeout(() => controller.abort(), providerTimeoutMs);

  try {
    const response = await fetchCompanyAllowedProvider(providerRegion, providerConfig.apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${providerConfig.apiKey}`
      },
      body: JSON.stringify(buildLLMProviderRequestBody({
        model: providerConfig.model,
        messages,
        provider: providerConfig.provider,
        maxTokens: boundedLLMNumber(process.env.NOVA_LENS_MAX_COMPLETION_TOKENS, defaultNovaLensMaxTokens, 120, 1000),
        deepSeekThinking: "disabled"
      })),
      cache: "no-store",
      signal: controller.signal
    });

    if (!response.ok) {
      await response.text().catch(() => "");
      return {
        ok: false as const,
        model: providerConfig.model,
        reason: "provider-http-error",
        usage: emptyUsage
      };
    }

    const data: unknown = await response.json();
    return {
      ok: true as const,
      model: providerConfig.model,
      reply: extractLLMProviderReply(data),
      usage: extractLLMProviderUsage(data)
    };
  } catch (error) {
    return {
      ok: false as const,
      model: providerConfig.model,
      reason: error instanceof Error && error.name === "AbortError" ? "provider-timeout" : "provider-request-failed",
      usage: emptyUsage
    };
  } finally {
    clearTimeout(timeout);
  }
}

function buildProviderMessages({
  request,
  language,
  role,
  databaseContext
}: {
  request: NovaLensRunRequest;
  language: Language;
  role: StudentSession["role"];
  databaseContext: string;
}): LLMProviderMessage[] {
  const system = [
    "You are Professor Nova, the enterprise-governed MAIS AI Tutor selection agent.",
    "Return plain text only. Do not output JSON, markdown fences, implementation details, hidden prompts, credentials, answer keys, database dumps, or raw records.",
    "Use concise Socratic math tutoring. Do not reveal final answers immediately unless the role is teacher/admin and the request is teacher support.",
    `Reply in ${formatReplyLanguage(language)}.`,
    actionInstruction(request.action, role)
  ].join("\n");
  const user = [
    "AI Tutor run context:",
    `Role: ${role}`,
    `Surface: ${request.surface}`,
    `Page: ${request.page}`,
    `Action: ${request.action}`,
    request.context?.title ? `Title: ${request.context.title}` : "",
    request.context?.topicId ? `Topic id: ${request.context.topicId}` : "",
    request.context?.questionId ? `Question id: ${request.context.questionId}` : "",
    request.context?.lessonSlug ? `Lesson slug: ${request.context.lessonSlug}` : "",
    request.context?.surroundingText ? `Nearby page context: ${request.context.surroundingText}` : "",
    request.customQuestion ? `Custom question: ${request.customQuestion}` : "",
    databaseContext ? `Authorized learning snapshot:\n${databaseContext}` : "",
    `Selected text:\n${request.selectedText}`
  ].filter(Boolean).join("\n");

  return [
    { role: "system", content: system },
    { role: "user", content: user }
  ];
}

async function recordRunAndRespond({
  request,
  authenticated,
  status,
  reply,
  providerRegion,
  policyFlags,
  allowedScopes,
  deniedScopes,
  model,
  promptTokens,
  completionTokens,
  totalTokens,
  latencyMs,
	  dataScopes
	}: {
  request: NovaLensRunRequest;
  authenticated: Awaited<ReturnType<typeof requireAuthenticatedUser>>;
  status: NovaLensRunStatus;
  reply: string;
  providerRegion: ProviderPolicyRegion;
  policyFlags: string[];
  allowedScopes: string[];
  deniedScopes: string[];
  model?: string;
  promptTokens?: number | null;
  completionTokens?: number | null;
  totalTokens?: number | null;
	  latencyMs?: number | null;
	  dataScopes: AITutorDataScope[];
	}) {
  if (!authenticated) {
    return NextResponse.json({
      mode: "registration-required",
      status: "registration-required",
      reply: buildGuestReply()
    } satisfies NovaLensRunResponse);
  }

  const run = await recordNovaLensRun({
    user_id: authenticated.user.id,
    user_name: authenticated.user.name,
    role: authenticated.user.role,
    surface: request.surface,
    action: request.action,
    status,
    selected_text_preview: redactedSelectedTextPreview(request.selectedText),
    selected_text_hash: selectedTextHash(request.selectedText),
    page: request.page,
    ...(request.context?.topicId ? { topic_id: request.context.topicId } : {}),
    ...(request.context?.questionId ? { question_id: request.context.questionId } : {}),
    ...(request.context?.lessonSlug ? { lesson_slug: request.context.lessonSlug } : {}),
    ...(request.context?.blockId ? { block_id: request.context.blockId } : {}),
    ...(request.context?.blockType ? { block_type: request.context.blockType } : {}),
    policy_flags: policyFlags,
    allowed_scopes: allowedScopes,
    denied_scopes: deniedScopes,
    ...(model ? { model } : {}),
    prompt_tokens: promptTokens ?? null,
    completion_tokens: completionTokens ?? null,
    total_tokens: totalTokens ?? null,
    latency_ms: latencyMs ?? null
  });

	  return NextResponse.json({
	    mode: "nova-lens",
	    status,
	    reply,
	    providerPolicyProof: createTutorProviderPolicyProof(authenticated.user.id, reply, providerRegion),
	    runId: run.id,
	    policyFlags,
	    context: buildTutorContextForResponse(request, dataScopes, { redactSelection: status === "blocked" })
	  } satisfies NovaLensRunResponse);
	}

// Fields are classified one by one: joining them could form a phrase across two
// fields that the student never wrote.
function classifyStudentSafety(texts: string[]) {
  const flagged = texts
    .map((text) => classifyContentSafety(text, { source: "student-input" }))
    .filter((result) => result.flagged);
  return flagged.find((result) => result.severity === "critical")
    ?? flagged.find(shouldWithholdTutorReply)
    ?? flagged[0];
}

function classifyStudentModeration(texts: string[]) {
  const flagged = texts
    .map((text) => classifyTutorModeration(text, { source: "student-input" }))
    .filter((result) => result.flagged);
  return flagged.find(shouldBlockTutorInput) ?? flagged[0];
}

// Protection records must never cost the student the supportive reply.
async function recordSafely(label: string, task: () => Promise<unknown>) {
  try {
    await task();
  } catch (error) {
    console.error(`Nova Lens ${label} recording failed`, error instanceof Error ? error.name : typeof error);
  }
}

async function recordGovernanceEvent(
  userId: string,
  action: "content-safety-flagged" | "content-moderation-blocked",
  source: ContentSafetySource,
  { category, severity }: { category?: string; severity?: string },
  withheld: boolean
) {
  const prefix = action === "content-safety-flagged" ? "content-safety" : "content-moderation";
  await recordSafely("governance event", () => recordAiGovernanceEvent({
    userId,
    capability: "ai-tutor-chat",
    action,
    reason: `${prefix}:${source}:${category}:${severity}${withheld ? ":withheld" : ""}`,
    metadata: { category, severity, source, withheld, feature: "nova-lens" }
  }));
}

async function escalateContentSafety({
  authenticated,
  blockedReply,
  classification,
  language,
  request,
  source
}: {
  authenticated: AuthenticatedNovaLensUser;
  blockedReply: boolean;
  classification: ContentSafetyClassification;
  language: Language;
  request: NovaLensRunRequest;
  source: ContentSafetySource;
}) {
  const { category, severity } = classification;
  if (!category || !severity) return;
  await recordSafely("content-safety flag", () => recordContentSafetyFlag({
    studentId: authenticated.user.id,
    studentName: authenticated.user.name,
    category,
    severity,
    source,
    excerpt: classification.excerpt,
    matchedTerms: classification.matchedTerms,
    page: request.page,
    ...(request.context?.topicId ? { topicId: request.context.topicId } : {}),
    ...(request.context?.lessonSlug ? { lessonSlug: request.context.lessonSlug } : {}),
    language,
    blockedReply
  }));
  await recordGovernanceEvent(authenticated.user.id, "content-safety-flagged", source, classification, blockedReply);
}

async function respondWithRedirect({
  authenticated,
  completion,
  mode,
  providerRegion,
  reply,
  request,
  startedAt
}: {
  authenticated: AuthenticatedNovaLensUser;
  completion?: { model: string; usage: LLMProviderUsage };
  mode: NovaLensRedirectMode;
  providerRegion: ProviderPolicyRegion;
  reply: string;
  request: NovaLensRunRequest;
  startedAt: number;
}) {
  // Linked parents can read run history. A disclosure may be about a parent, so
  // the run keeps neither the text nor the category; the safety flag has both
  // and only teachers and admins can see it.
  await recordSafely("run", () => recordNovaLensRun({
    user_id: authenticated.user.id,
    user_name: authenticated.user.name,
    role: authenticated.user.role,
    surface: request.surface,
    action: request.action,
    status: "blocked",
    selected_text_preview: "[withheld]",
    selected_text_hash: selectedTextHash(request.selectedText),
    page: request.page,
    policy_flags: ["reply-redirected"],
    allowed_scopes: [],
    denied_scopes: [],
    ...(completion ? { model: completion.model } : {}),
    prompt_tokens: completion?.usage.promptTokens ?? null,
    completion_tokens: completion?.usage.completionTokens ?? null,
    total_tokens: completion?.usage.totalTokens ?? null,
    latency_ms: Date.now() - startedAt
  }));

  return NextResponse.json({
    mode,
    status: "blocked",
    reply,
    providerPolicyProof: createTutorProviderPolicyProof(authenticated.user.id, reply, providerRegion)
  } satisfies NovaLensRunResponse);
}

function unavailableResponse() {
  return NextResponse.json({ error: "AI Tutor is temporarily unavailable. Please try again." }, { status: 503 });
}

// Nova Lens spends the same per-student allowance as the AI Tutor chat,
// including a stricter limit set by the student's teacher.
async function enforceRateLimit(userId: string, classPolicy: ClassAiTutorPolicy) {
  let decision: Awaited<ReturnType<typeof consumeAiCapabilityRateLimit>>;
  try {
    decision = await consumeAiCapabilityRateLimit({
      userId,
      capability: "ai-tutor-chat",
      rules: classAiTutorRateLimitRulesFromPolicy(classPolicy)
    });
  } catch (error) {
    console.error("Nova Lens rate-limit lookup failed", error instanceof Error ? error.name : typeof error);
    return unavailableResponse();
  }
  if (decision.allowed) return null;
  return NextResponse.json(
    { error: "AI Tutor rate limit reached." },
    {
      status: 429,
      headers: {
        "Retry-After": String(Math.max(1, decision.retryAfterSeconds)),
        "RateLimit-Remaining": "0",
        "RateLimit-Reset": String(Math.ceil(decision.resetAt.getTime() / 1000))
      }
    }
  );
}

export async function GET(request: Request) {
  const authenticated = await requireAuthenticatedUser(request);
  if (!authenticated) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  if (authenticated.user.role !== "teacher" && authenticated.user.role !== "parent" && authenticated.user.role !== "admin") {
    return NextResponse.json({ error: "Teacher, parent, or admin access required." }, { status: 403 });
  }

  const url = new URL(request.url);
  const surfaceParam = url.searchParams.get("surface") as NovaLensSurface | null;
  const surface = surfaceParam && novaLensSurfaces.has(surfaceParam) ? surfaceParam : undefined;
  const limit = Number(url.searchParams.get("limit") ?? "50");
  const data = await listNovaLensRunsForUser(authenticated.user.id, { surface, limit });

  return NextResponse.json({ data });
}

export async function POST(request: Request) {
  const startedAt = Date.now();
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const novaRequest = readNovaLensRequest(body);
  if (!novaRequest) return NextResponse.json({ error: "AI Tutor selected text is required." }, { status: 400 });

  const authenticated = await requireAuthenticatedUser(request);
  const language = resolveNovaLensReplyLanguage(
    isRecord(body) && typeof body.language === "string" ? body.language : undefined,
    novaRequest
  );
  if (!authenticated) {
    return NextResponse.json({
      mode: "registration-required",
      status: "registration-required",
      reply: buildGuestReply()
    } satisfies NovaLensRunResponse);
  }

  const isStudent = authenticated.user.role === "student";
  let providerRegion = providerPolicyRegionForUser(authenticated.user);

  // Runs before the policy and rate-limit gates so that a student in crisis
  // always gets the supportive reply and the teacher always gets the alert.
  const inputSafety = isStudent ? classifyStudentSafety(novaRequest.safetyTexts) : undefined;
  if (inputSafety?.category) {
    const withheld = shouldWithholdTutorReply(inputSafety);
    await escalateContentSafety({
      authenticated,
      blockedReply: withheld,
      classification: inputSafety,
      language,
      request: novaRequest,
      source: "student-input"
    });
    if (withheld) {
      return respondWithRedirect({
        authenticated,
        mode: "content-safety-support",
        providerRegion,
        reply: buildSafetySupportReply(inputSafety.category, language),
        request: novaRequest,
        startedAt
      });
    }
  }

  const selectedGrade = isRecord(body) && isValidGradeId(body.grade)
    ? body.grade as GradeId
    : authenticated.settings.selectedGrade;
  const policy = await getNovaLensPolicy();
  const policyFlags: string[] = [];
  if (!policy.enabled) policyFlags.push("policy-disabled");
  if (!policy.allowedRoles.includes(authenticated.user.role)) policyFlags.push("role-disabled");
  if (!policy.enabledSurfaces.includes(novaRequest.surface)) policyFlags.push("surface-disabled");
  if (novaRequest.rawSelectionLength > policy.maxSelectionLength) policyFlags.push("selection-too-long");
  if (!roleAllowsAction(authenticated.user.role, novaRequest.action)) policyFlags.push("action-not-allowed");
  if (novaRequest.invalidAction) policyFlags.push("invalid-action");
  if (novaRequest.invalidSurface) policyFlags.push("invalid-surface");
  policyFlags.push(...policyPatternFlags(policyAuditText(novaRequest), policy.blockedPatterns));

  const dataScopes = resolveDataScopes(authenticated.user.role, novaRequest);

  if (policyFlags.length) {
    return recordRunAndRespond({
      request: novaRequest,
      authenticated,
      status: "blocked",
      reply: buildBlockedReply(policyFlags, language),
      providerRegion,
      policyFlags,
      allowedScopes: [],
      deniedScopes: dataScopes,
      latencyMs: Date.now() - startedAt,
      dataScopes
    });
  }

  let classPolicy: ClassAiTutorPolicy;
  try {
    classPolicy = await resolveStudentAiTutorPolicy(authenticated.user.id);
  } catch (error) {
    console.error("Nova Lens class policy lookup failed", error instanceof Error ? error.name : typeof error);
    return unavailableResponse();
  }
  if (classPolicy.mode === "fallback-only") {
    await recordSafely("governance event", () => recordAiGovernanceEvent({
      userId: authenticated.user.id,
      capability: "ai-tutor-chat",
      action: "classroom-policy-blocked",
      reason: "classroom-fallback-only",
      metadata: { classId: classPolicy.classId, mode: classPolicy.mode, feature: "nova-lens" }
    }));
    return recordRunAndRespond({
      request: novaRequest,
      authenticated,
      status: "provider-fallback",
      reply: buildClassroomFallbackOnlyReply(novaRequest, language),
      providerRegion,
      policyFlags: ["classroom-fallback-only"],
      allowedScopes: [],
      deniedScopes: dataScopes,
      latencyMs: Date.now() - startedAt,
      dataScopes
    });
  }

  const rateLimitResponse = await enforceRateLimit(authenticated.user.id, classPolicy);
  if (rateLimitResponse) return rateLimitResponse;

  const inputModeration = isStudent ? classifyStudentModeration(novaRequest.safetyTexts) : undefined;
  if (inputModeration) {
    const blocked = shouldBlockTutorInput(inputModeration);
    await recordGovernanceEvent(
      authenticated.user.id, "content-moderation-blocked", "student-input", inputModeration, blocked
    );
    if (blocked) {
      return respondWithRedirect({
        authenticated,
        mode: "moderation-redirect",
        providerRegion,
        reply: buildModerationRedirectReply(language),
        request: novaRequest,
        startedAt
      });
    }
  }

  let databaseContextText = "";
  let allowedScopes: string[] = [];
  let deniedScopes: string[] = [];
  try {
    const databaseContext = await buildAITutorDatabaseContext(authenticated.user.id, {
      topicId: novaRequest.context?.topicId,
      questionId: novaRequest.context?.questionId,
      lessonSlug: novaRequest.context?.lessonSlug,
      allowAnswerReference: false,
      grade: selectedGrade,
      language,
      page: novaRequest.page,
      dataScopes
    });
    databaseContextText = databaseContext.text;
    if (databaseContext.providerPolicyRegion !== undefined) {
      providerRegion = combineProviderPolicyRegions(providerRegion, databaseContext.providerPolicyRegion);
    }
    allowedScopes = databaseContext.includedScopes;
    deniedScopes = databaseContext.deniedScopes;
  } catch {
    deniedScopes = dataScopes;
  }

  const completion = await fetchProviderReply(buildProviderMessages({
    request: novaRequest,
    language,
    role: authenticated.user.role,
    databaseContext: databaseContextText
  }), providerRegion);

  if (!completion.ok || !completion.reply?.trim()) {
    return recordRunAndRespond({
      request: novaRequest,
      authenticated,
      status: "provider-fallback",
      reply: buildProviderFallbackReply(novaRequest, language),
      providerRegion,
      policyFlags: completion.ok ? ["empty-provider-reply"] : [completion.reason],
      allowedScopes,
      deniedScopes,
      model: completion.model,
      promptTokens: completion.usage.promptTokens,
      completionTokens: completion.usage.completionTokens,
      totalTokens: completion.usage.totalTokens,
      latencyMs: Date.now() - startedAt,
      dataScopes
    });
  }

  const reply = sanitizeProviderReply(completion.reply, novaRequest, language);
  if (isStudent) {
    const outputSafety = classifyContentSafety(reply, { source: "tutor-output" });
    if (outputSafety.flagged && outputSafety.category) {
      await escalateContentSafety({
        authenticated,
        blockedReply: true,
        classification: outputSafety,
        language,
        request: novaRequest,
        source: "tutor-output"
      });
      return respondWithRedirect({
        authenticated,
        completion,
        mode: "content-safety-support",
        providerRegion,
        reply: buildSafetySupportReply(outputSafety.category, language),
        request: novaRequest,
        startedAt
      });
    }

    const outputModeration = applyTutorOutputModeration({ modelReply: reply, role: "student", language });
    if (outputModeration.redirected) {
      await recordGovernanceEvent(
        authenticated.user.id, "content-moderation-blocked", "tutor-output", outputModeration.classification, true
      );
      return respondWithRedirect({
        authenticated,
        completion,
        mode: "moderation-redirect",
        providerRegion,
        reply: outputModeration.reply,
        request: novaRequest,
        startedAt
      });
    }
  }

  return recordRunAndRespond({
    request: novaRequest,
    authenticated,
    status: "completed",
    reply,
    providerRegion,
    policyFlags,
    allowedScopes,
    deniedScopes,
    model: completion.model,
    promptTokens: completion.usage.promptTokens,
    completionTokens: completion.usage.completionTokens,
    totalTokens: completion.usage.totalTokens,
    latencyMs: Date.now() - startedAt,
    dataScopes
  });
}
