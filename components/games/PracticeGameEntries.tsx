"use client";

import Link from "next/link";
import { useSettings } from "@/components/providers/AppProviders";
import { practiceGameHrefs } from "@/lib/gameBasedLearning";
import { entryCopy as copy } from "./practiceGameCopy";

/** In order of the youngest grade each game suits. */
const entries = [
  {
    id: "math-match-quest",
    href: practiceGameHrefs.mathMatchQuest,
    title: copy.matchTitle,
    body: copy.matchBody,
    grades: copy.matchGrades,
    picture: (
      <>
        <path d="M-15-11H15V13" fill="none" stroke="#1d8f9c" strokeWidth="6" />
        {[[-15, -11, "#ffd166"], [15, -11, "#ffd166"], [-15, 13, "#dff4ff"], [15, 13, "#ffd166"]].map(([x, y, fill]) => (
          <rect key={`${x},${y}`} x={Number(x) - 11} y={Number(y) - 10} width="22" height="20" rx="6" fill={String(fill)} stroke="#0b5f8a" strokeWidth="3" />
        ))}
        <path d="M-19-11H-11M-15-15V-7M11-11H19M15-15V-7M11 13H19M15 9V17" stroke="#7a4a00" strokeWidth="3" strokeLinecap="round" />
      </>
    )
  },
  {
    id: "fishing-master",
    href: practiceGameHrefs.fishingMaster,
    title: copy.fishingTitle,
    body: copy.fishingBody,
    grades: copy.fishingGrades,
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
    id: "dolphin-leap",
    href: practiceGameHrefs.dolphinLeap,
    title: copy.dolphinTitle,
    body: copy.dolphinBody,
    grades: copy.dolphinGrades,
    picture: (
      <g transform="translate(1.500 2) scale(.48)">
        <path d="M-40 6L-63-7Q-55 5-60 21Q-48 17-35 11ZM-4-20Q-11-37-27-38Q-19-27-23-12ZM-46 8C-32-13-8-26 18-19C30-16 36-10 40-4L55-1Q59 4 52 6L36 8C18 17-16 15-46 8Z" fill="#3f6f96" />
        <path d="M52 6L36 8C18 17-16 15-34 10C-10 10 12 8 28 2Q40 5 52 6Z" fill="#dcecf5" />
        <circle cx="27" cy="-6" r="3.2" fill="#0b2237" />
      </g>
    )
  },
  {
    id: "mighty-tank-battle",
    href: practiceGameHrefs.mightyTankBattle,
    title: copy.tankTitle,
    body: copy.tankBody,
    grades: copy.tankGrades,
    picture: (
      <>
        <path d="M0 2L21-19" stroke="#2f6b3c" strokeWidth="8" strokeLinecap="round" />
        <path d="M-13 6A13 13 0 0 1 13 6Z" fill="#4c9a5b" stroke="#2f6b3c" strokeWidth="3" />
        <rect x="-26" y="6" width="52" height="16" rx="8" fill="#4c9a5b" stroke="#2f6b3c" strokeWidth="3" />
        {[-16, 0, 16].map((x) => <circle key={x} cx={x} cy="14" r="4" fill="#dff4ff" />)}
        <circle cx="26" cy="-23" r="4" fill="#e0457b" />
      </>
    )
  },
  {
    id: "adventure-island",
    href: practiceGameHrefs.adventureIsland,
    title: copy.islandTitle,
    body: copy.islandBody,
    grades: copy.islandGrades,
    picture: (
      <>
        <rect x="-28" y="-24" width="56" height="48" rx="12" fill="#ffe3a1" stroke="#1d8f9c" strokeWidth="3" />
        <path d="M-19 15H19M-19 15V-15" stroke="#7a5a2a" strokeWidth="3" strokeLinecap="round" />
        <path d="M-17 13H6V-4" fill="none" stroke="#b3361d" strokeWidth="3" strokeDasharray="2 5" strokeLinecap="round" />
        <path d="M0-14L12-4M12-14L0-4" stroke="#c73d22" strokeWidth="4.500" strokeLinecap="round" />
      </>
    )
  },
  {
    id: "virus-blaster",
    href: practiceGameHrefs.virusBlaster,
    title: copy.virusTitle,
    body: copy.virusBody,
    grades: copy.virusGrades,
    picture: (
      <>
        {[0, 45, 90, 135].map((turn) => (
          <path key={turn} d="M0-23V23" transform={`rotate(${turn})`} stroke="#6b3fa0" strokeWidth="5" strokeLinecap="round" />
        ))}
        <circle r="16" fill="#a678de" stroke="#6b3fa0" strokeWidth="3" />
        <circle cx="-6" cy="-3" r="3" fill="#23103d" /><circle cx="6" cy="-3" r="3" fill="#23103d" />
        <path d="M-6 6Q0 11 6 6" fill="none" stroke="#23103d" strokeWidth="2.500" strokeLinecap="round" />
      </>
    )
  }
] as const;

/** Every game is open to every student: no score unlocks them. */
export function PracticeGameEntries() {
  const { t } = useSettings();
  return (
    <section
      aria-labelledby="practice-games-title"
      data-testid="practice-games"
      className="mt-4 rounded-[24px] border border-white/70 bg-white/90 p-4 shadow-[0_14px_30px_rgba(8,47,73,0.14)] dark:border-white/10 dark:bg-slate-900/90 dark:shadow-none sm:p-5"
    >
      <h2 id="practice-games-title" className="text-xl font-black leading-tight text-blue-950 dark:text-white">{t(copy.heading)}</h2>
      <p className="mt-1 text-sm font-semibold leading-5 text-slate-600 dark:text-slate-300">{t(copy.intro)}</p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {entries.map((entry) => (
          <li key={entry.id}>
            <Link
              href={entry.href}
              prefetch={false}
              data-testid={`${entry.id}-entry`}
              className="focus-ring flex h-full items-center gap-3 rounded-[18px] border border-sky-100 bg-sky-50 p-3 transition hover:-translate-y-0.5 hover:border-sky-300 dark:border-white/10 dark:bg-slate-800 dark:hover:border-sky-500"
            >
              <svg aria-hidden="true" viewBox="-32 -28 64 56" className="w-16 shrink-0 rounded-2xl bg-white p-1">{entry.picture}</svg>
              <span className="min-w-0 flex-1">
                <span className="block text-base font-black leading-tight text-blue-950 dark:text-white">{t(entry.title)}</span>
                <span className="mt-1 block text-sm font-semibold leading-5 text-slate-600 dark:text-slate-300">{t(entry.body)}</span>
                <span className="mt-1 block text-xs font-black text-sky-800 dark:text-sky-200">{t(entry.grades)}</span>
              </span>
              <span aria-hidden="true" className="shrink-0 rounded-full bg-[#d9431e] px-4 py-2 text-sm font-black text-white">{t(copy.play)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
