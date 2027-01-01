"use client";

import Link from "next/link";
import { useSettings } from "@/components/providers/AppProviders";
import { studentPracticeGameHrefs } from "@/lib/gameBasedLearning";
import { dolphinLeapCopy as copy } from "./dolphinLeapCopy";

/** Open to every student: no score or practice round unlocks it. */
export function DolphinLeapEntry() {
  const { t } = useSettings();
  return (
    <Link
      href={studentPracticeGameHrefs.dolphinLeap}
      prefetch={false}
      data-testid="dolphin-leap-entry"
      className="focus-ring mt-4 flex items-center gap-4 rounded-[20px] border border-white/70 bg-white/95 p-4 text-slate-900 shadow-[0_14px_30px_rgba(8,47,73,0.14)] dark:border-white/10 dark:bg-slate-900/80 dark:text-white dark:shadow-none transition hover:-translate-y-0.5"
    >
      <svg aria-hidden="true" viewBox="-66 -42 126 74" className="w-16 shrink-0 sm:w-20">
        <path d="M-40 6L-63-7Q-55 5-60 21Q-48 17-35 11ZM-4-20Q-11-37-27-38Q-19-27-23-12ZM-46 8C-32-13-8-26 18-19C30-16 36-10 40-4L55-1Q59 4 52 6L36 8C18 17-16 15-46 8Z" fill="#3f6f96" />
        <path d="M52 6L36 8C18 17-16 15-34 10C-10 10 12 8 28 2Q40 5 52 6Z" fill="#dcecf5" />
        <circle cx="27" cy="-6" r="3.2" fill="#0b2237" />
      </svg>
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-black leading-tight text-blue-950 dark:text-white">{t(copy.entryTitle)}</span>
        <span className="mt-1 block text-sm font-semibold leading-5 text-slate-600 dark:text-slate-300">{t(copy.entryBody)}</span>
      </span>
      <span aria-hidden="true" className="shrink-0 rounded-full bg-[#d9431e] px-5 py-3 text-sm font-black text-white">{t(copy.entryAction)}</span>
    </Link>
  );
}
