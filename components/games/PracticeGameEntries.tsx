"use client";

import Link from "next/link";
import { useSettings } from "@/components/providers/AppProviders";
import { studentPracticeGameHrefs } from "@/lib/gameBasedLearning";
import { entryCopy as copy } from "./practiceGameCopy";

const entries = [
  {
    id: "fishing-master",
    href: studentPracticeGameHrefs.fishingMaster,
    title: copy.fishingTitle,
    body: copy.fishingBody,
    picture: (
      <>
        <path d="M-26-22H26V22H-26ZM-26 0H26M-9-22V22M9-22V22" fill="#dff4ff" stroke="#0b5f8a" strokeWidth="3" />
        {[[-17, -11], [0, -11], [17, -11], [-17, 11], [0, 11], [17, 11]].map(([x, y]) => (
          <path key={`${x},${y}`} d={`M${x - 5} ${y}q5-6 11 0q-6 6-11 0l-3-3v6Z`} fill="#ff8a3d" />
        ))}
      </>
    )
  },
  {
    id: "adventure-island",
    href: studentPracticeGameHrefs.adventureIsland,
    title: copy.islandTitle,
    body: copy.islandBody,
    picture: (
      <>
        <rect x="-28" y="-24" width="56" height="48" rx="12" fill="#ffe3a1" stroke="#1d8f9c" strokeWidth="3" />
        <path d="M-19 15H19M-19 15V-15" stroke="#7a5a2a" strokeWidth="3" strokeLinecap="round" />
        <path d="M-17 13H6V-4" fill="none" stroke="#b3361d" strokeWidth="3" strokeDasharray="2 5" strokeLinecap="round" />
        <path d="M0-14L12-4M12-14L0-4" stroke="#c73d22" strokeWidth="4.500" strokeLinecap="round" />
      </>
    )
  }
] as const;

/** Like Dolphin Leap, these games are open to every student: no score unlocks them. */
export function PracticeGameEntries() {
  const { t } = useSettings();
  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-2">
      {entries.map((entry) => (
        <Link
          key={entry.id}
          href={entry.href}
          prefetch={false}
          data-testid={`${entry.id}-entry`}
          className="focus-ring flex items-center gap-4 rounded-[20px] border border-white/70 bg-white/95 p-4 text-slate-900 shadow-[0_14px_30px_rgba(8,47,73,0.14)] dark:border-white/10 dark:bg-slate-900/80 dark:text-white dark:shadow-none transition hover:-translate-y-0.5"
        >
          <svg aria-hidden="true" viewBox="-32 -28 64 56" className="w-16 shrink-0">{entry.picture}</svg>
          <span className="min-w-0 flex-1">
            <span className="block text-lg font-black leading-tight text-blue-950 dark:text-white">{t(entry.title)}</span>
            <span className="mt-1 block text-sm font-semibold leading-5 text-slate-600 dark:text-slate-300">{t(entry.body)}</span>
          </span>
          <span aria-hidden="true" className="shrink-0 rounded-full bg-[#d9431e] px-5 py-3 text-sm font-black text-white">{t(copy.play)}</span>
        </Link>
      ))}
    </div>
  );
}
