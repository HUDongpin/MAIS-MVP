"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { useSettings } from "@/components/providers/AppProviders";
import { recordAuthFunnelEvent } from "@/lib/authFunnelClient";
import { curriculumProfileForPublisher, curriculumTrackForProfile, isTextbookPublisher, publisherLabels, regionLabels } from "@/lib/curriculumProfile";
import { formatGradeLabelForCurriculum } from "@/lib/i18n";
import type { CurriculumProfile, CurriculumRegion, Grade, GradeId, TextbookPublisher } from "@/types";

const copy = {
  title: { en: "New student: sign up with Google", zh: "新學生：使用 Google 註冊", zhHans: "新学生：使用 Google 注册" },
  help: {
    en: "A student account is an account for a child, so a parent or legal guardian needs to fill in this form. Then choose the student's Google account.",
    zh: "學生帳戶是供兒童使用的帳戶，因此須由家長或法定監護人填寫此表格，然後選擇學生的 Google 帳戶。",
    zhHans: "学生账号是供儿童使用的账号，因此须由家长或法定监护人填写此表格，然后选择学生的 Google 账号。"
  },
  course: { en: "Course", zh: "課程", zhHans: "课程" },
  grade: { en: "Grade", zh: "年級", zhHans: "年级" },
  gradePlaceholder: { en: "Choose a grade", zh: "選擇年級", zhHans: "选择年级" },
  guardianName: { en: "Name of consenting parent or guardian", zh: "同意的家長或監護人姓名", zhHans: "同意的家长或监护人姓名" },
  guardianEmail: { en: "Parent or guardian email (optional)", zh: "家長或監護人電郵（選填）", zhHans: "家长或监护人邮箱（选填）" },
  relationship: { en: "Relationship to the student", zh: "與學生的關係", zhHans: "与学生的关系" },
  parent: { en: "Parent", zh: "家長", zhHans: "家长" },
  legalGuardian: { en: "Legal guardian", zh: "法定監護人", zhHans: "法定监护人" },
  acknowledge: {
    en: "I am the student's parent or legal guardian. I have read the Privacy Policy and Terms of Service and I consent to this account being created.",
    zh: "本人是該學生的家長或法定監護人。本人已閱讀私隱政策及服務條款，並同意建立此帳戶。",
    zhHans: "本人是该学生的家长或法定监护人。本人已阅读隐私政策及服务条款，并同意创建此账号。"
  },
  legalPrompt: { en: "Read our", zh: "請閱讀我們的", zhHans: "请阅读我们的" },
  privacy: { en: "Privacy Policy", zh: "私隱政策", zhHans: "隐私政策" },
  terms: { en: "Terms of Service", zh: "服務條款", zhHans: "服务条款" },
  submit: { en: "Agree and continue with Google", zh: "同意並使用 Google 繼續", zhHans: "同意并使用 Google 继续" },
  submitting: { en: "Opening Google...", zh: "正在開啟 Google...", zhHans: "正在打开 Google..." },
  errors: {
    setup: {
      en: "Google sign-in is not configured for this environment yet.",
      zh: "此環境尚未設定 Google 登入。",
      zhHans: "此环境尚未设置 Google 登录。"
    },
    details: {
      en: "Check the grade and the parent or guardian details, then try again.",
      zh: "請檢查年級和家長或監護人資料，然後再試一次。",
      zhHans: "请检查年级和家长或监护人资料，然后再试一次。"
    },
    generic: {
      en: "Could not open Google sign-up. Try again in a moment.",
      zh: "暫時未能開啟 Google 註冊，請稍後再試。",
      zhHans: "暂时未能打开 Google 注册，请稍后再试。"
    }
  }
} as const;

const labelClass = "text-sm font-semibold text-slate-700 dark:text-slate-200";
const fieldClass =
  "focus-ring min-h-12 w-full rounded-2xl border border-slate-200/80 bg-white/80 px-4 py-3 text-sm font-semibold text-slate-950 shadow-sm outline-none transition dark:border-white/10 dark:bg-white/[0.06] dark:text-white";
const optionClass = "bg-white text-slate-950 dark:bg-slate-950 dark:text-white";
const linkClass = "focus-ring rounded-full px-1 font-bold text-cyan-700 underline-offset-4 hover:underline dark:text-cyan-200";

export function GoogleStudentSignUp({
  publisherGroups,
  gradeOptionsFor,
  defaultPublisher,
  next
}: {
  publisherGroups: readonly { region: CurriculumRegion; publishers: readonly TextbookPublisher[] }[];
  gradeOptionsFor: (profile: CurriculumProfile) => Grade[];
  defaultPublisher: TextbookPublisher;
  next: string;
}) {
  const { language, t, theme } = useSettings();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [publisher, setPublisher] = useState(defaultPublisher);
  // Left blank on purpose: a default would silently enrol the child in the wrong grade.
  const [grade, setGrade] = useState<GradeId | "">("");
  const [error, setError] = useState<keyof typeof copy.errors | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const profile = curriculumProfileForPublisher(publisher);
  const gradeOptions = gradeOptionsFor(profile);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    headingRef.current?.scrollIntoView({ block: "center" });
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;
    const form = new FormData(event.currentTarget);
    setError(null);
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/auth/google/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          publisher,
          grade,
          language,
          theme,
          next: next || undefined,
          parentalConsent: {
            acknowledged: form.get("acknowledged") === "on",
            guardianName: form.get("guardianName"),
            guardianEmail: form.get("guardianEmail") || undefined,
            relationship: form.get("relationship")
          }
        })
      });
      const body = (await response.json().catch(() => null)) as { authorizationUrl?: string; code?: string } | null;
      if (response.ok && body?.authorizationUrl) {
        recordAuthFunnelEvent("login_google_start", "student");
        window.location.assign(body.authorizationUrl);
        return;
      }
      setError(body?.code === "google-setup-missing" ? "setup" : response.status === 400 ? "details" : "generic");
    } catch {
      setError("generic");
    }
    setIsSubmitting(false);
  };

  return (
    <form
      onSubmit={handleSubmit}
      aria-labelledby="google-sign-up-title"
      className="mt-6 grid gap-4 rounded-2xl border border-cyan-300/45 bg-cyan-400/10 p-4"
    >
      <div>
        <h2 id="google-sign-up-title" ref={headingRef} tabIndex={-1} className="text-base font-bold text-slate-900 outline-none dark:text-white">
          {t(copy.title)}
        </h2>
        <p className="mt-1 text-sm font-medium leading-6 text-slate-600 dark:text-slate-300">{t(copy.help)}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid content-start gap-2">
          <span className={labelClass}>{t(copy.course)}</span>
          <select
            value={publisher}
            onChange={(event) => {
              const nextPublisher = event.target.value;
              if (!isTextbookPublisher(nextPublisher)) return;
              setPublisher(nextPublisher);
              if (!gradeOptionsFor(curriculumProfileForPublisher(nextPublisher)).some((option) => option.id === grade)) setGrade("");
            }}
            className={fieldClass}
          >
            {publisherGroups.map((group) => (
              <optgroup key={group.region} label={t(regionLabels[group.region])} className={optionClass}>
                {group.publishers.map((option) => (
                  <option key={option} value={option} className={optionClass}>{t(publisherLabels[option])}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="grid content-start gap-2">
          <span className={labelClass}>{t(copy.grade)}</span>
          <select value={grade} onChange={(event) => setGrade(event.target.value as GradeId | "")} required className={fieldClass}>
            <option value="" className={optionClass}>{t(copy.gradePlaceholder)}</option>
            {gradeOptions.map((option) => (
              <option key={option.id} value={option.id} className={optionClass}>
                {formatGradeLabelForCurriculum(option.id, language, curriculumTrackForProfile(profile))}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="grid gap-2">
        <span className={labelClass}>{t(copy.guardianName)}</span>
        <input name="guardianName" autoComplete="name" required maxLength={120} className={fieldClass} />
      </label>
      <label className="grid gap-2">
        <span className={labelClass}>{t(copy.relationship)}</span>
        <select name="relationship" defaultValue="parent" className={fieldClass}>
          <option value="parent" className={optionClass}>{t(copy.parent)}</option>
          <option value="legal-guardian" className={optionClass}>{t(copy.legalGuardian)}</option>
        </select>
      </label>
      <label className="grid gap-2">
        <span className={labelClass}>{t(copy.guardianEmail)}</span>
        <input name="guardianEmail" type="email" autoComplete="email" maxLength={254} className={fieldClass} />
      </label>

      <label className="flex items-start gap-3 text-sm font-medium leading-6 text-slate-700 dark:text-slate-200">
        <input name="acknowledged" type="checkbox" required className="focus-ring mt-1 h-5 w-5 shrink-0 rounded" />
        <span>{t(copy.acknowledge)}</span>
      </label>
      <p className="flex flex-wrap items-center gap-x-2 text-sm font-medium text-slate-600 dark:text-slate-300">
        <span>{t(copy.legalPrompt)}</span>
        <Link href="/privacy" target="_blank" className={linkClass}>{t(copy.privacy)}</Link>
        <Link href="/terms" target="_blank" className={linkClass}>{t(copy.terms)}</Link>
      </p>

      {error ? (
        <p role="alert" className="rounded-2xl border border-rose-300/60 bg-rose-500/10 px-4 py-3 text-sm font-semibold text-rose-700 dark:text-rose-200">
          {t(copy.errors[error])}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isSubmitting}
        className="focus-ring inline-flex min-h-12 w-full items-center justify-center rounded-full bg-slate-950 px-5 py-3 font-bold text-white shadow-lg shadow-slate-900/10 transition disabled:cursor-not-allowed disabled:opacity-55 dark:bg-white dark:text-slate-950"
      >
        {t(isSubmitting ? copy.submitting : copy.submit)}
      </button>
    </form>
  );
}
