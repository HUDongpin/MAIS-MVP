"use client";

import { useSettings } from "@/components/providers/AppProviders";
import { rewardCollection, type RewardAward } from "@/lib/practiceGames/rewards";
import { rewardCopy as copy, rewardNames } from "./rewardCopy";
import styles from "./gameKit.module.css";
import { fillText } from "./text";
import type { Rewards } from "./useRewards";

const fish = (body: string, light: string) => (
  <><path d="M-14 0C-8-11 9-12 16 0C9 12-8 11-14 0ZM-11 0L-22-9Q-19 0-22 9Z" fill={body} /><path d="M-6-6Q-2 0-6 6M1-8Q5 0 1 8" stroke={light} strokeWidth="2.5" fill="none" /><circle cx="9" cy="-3" r="2" fill="#1d1a2b" /></>
);
const pictures: Record<string, React.ReactNode> = {
  smallFish: <g transform="scale(.72)">{fish("#ff8a3d", "#ffd2a8")}</g>,
  blueFish: fish("#3b82d6", "#bfe0ff"),
  goldFish: fish("#f0b400", "#fff2b3"),
  octopus: <><path d="M-12 4Q-14-17 0-17Q14-17 12 4Q18 9 14 15Q9 14 8 7Q7 16 2 16Q0 11 0 7Q0 11-2 16Q-7 16-8 7Q-9 14-14 15Q-18 9-12 4Z" fill="#a855c7" /><circle cx="-5" cy="-5" r="2.300" fill="#fff" /><circle cx="5" cy="-5" r="2.300" fill="#fff" /></>,
  lobster: <><path d="M-6-12Q0-17 6-12L5 9L9 16H-9L-5 9ZM-7-7Q-17-7-16-16Q-9-17-8-11M7-7Q17-7 16-16Q9-17 8-11" fill="#d63a2f" /><path d="M-5-1H5M-5 5H5" stroke="#ffb4a8" strokeWidth="2" /></>,
  stingray: <><path d="M0-14Q11-10 19 2Q8 5 2 9Q3 15 9 18Q0 18-2 9Q-8 5-19 2Q-11-10 0-14Z" fill="#5f7f95" /><circle cx="-4" cy="-4" r="1.800" fill="#fff" /><circle cx="4" cy="-4" r="1.800" fill="#fff" /></>,
  shark: <><path d="M-20 1L-24-9L-13-3Q-6-9-1-9L4-18L8-8Q17-6 21 2Q12 10-4 8L-8 15L-10 6L-13 4L-22 11Z" fill="#71879b" /><path d="M9 4L18 3Q11 8 4 7Z" fill="#fff" /><circle cx="12" cy="-2" r="1.800" fill="#1d1a2b" /></>,
  "4,3": <><circle r="15" fill="#c98a2b" /><circle r="11" fill="#fff6dc" /><path d="M0-9L3 0H-3Z" fill="#c73d22" /><path d="M0 9L3 0H-3Z" fill="#33506b" /></>,
  "2,5": <><path d="M-17 3Q-17-14 0-14Q17-14 17 3Q0 16-17 3Z" fill="#f2a7bd" /><path d="M0 7L-9-9M0 7V-13M0 7L9-9" stroke="#c9658a" strokeWidth="2" /><circle cy="5" r="5" fill="#fff" stroke="#d9d2e6" /></>,
  "5,3": <path d="M-16 10L-18-9L-8-1L0-14L8-1L18-9L16 10ZM-16 12H16V16H-16Z" fill="#f0b400" stroke="#9a6a00" strokeWidth="1.500" />,
  "-4,2": <><path d="M-10-12H10L18-3L0 16L-18-3Z" fill="#2fb7a3" /><path d="M-18-3H18M-10-12L-5-3L0 16L5-3L10-12" stroke="#c9fff5" strokeWidth="1.500" fill="none" /></>,
  "-3,-2": <><path d="M-5-9Q-17 0-13 10Q-9 16 0 16Q9 16 13 10Q17 0 5-9Z" fill="#a8703a" /><path d="M-6-10H6L9-16H-9Z" fill="#7a4d22" /><circle cy="4" r="5.500" fill="#ffd84d" /></>,
  "3,2": <><path d="M-4-3A9 9 0 1 1-2 5" fill="none" stroke="#c98a2b" strokeWidth="5" transform="translate(-3 -3)" /><path d="M3 2L16 12M10 8L13 4M14 11L17 7" stroke="#c98a2b" strokeWidth="5" strokeLinecap="round" /></>,
  "-5,2": <><path d="M-17-9L-6-14L6-9L17-14V9L6 14L-6 9L-17 14Z" fill="#f4dfa8" stroke="#a07a3a" strokeWidth="1.500" /><path d="M-11 5Q-5-5 1 1T9-4" stroke="#c73d22" strokeWidth="2.500" strokeDasharray="3 3" fill="none" /><path d="M8-8L13-3M13-8L8-3" stroke="#c73d22" strokeWidth="2.500" /></>
};

export function RewardShelf({ rewards }: { rewards: Rewards }) {
  const { t } = useSettings();
  const all = rewardCollection(rewards.game);
  const name = (find: string) => t(rewardNames[find]);
  const news = (award: RewardAward) => {
    const values = { find: name(award.find), xp: award.xp, points: award.rewardPoints };
    return [
      award.isNew ? fillText(t(copy.added), values) : "",
      award.waiting ? t(copy.waiting) : "",
      award.xp > 0 ? fillText(t(copy.paid), values) : "",
      award.badge ? t(copy.badge) : ""
    ].filter(Boolean).join(t(copy.gap));
  };

  return (
    <div className={styles.shelf} role="group" aria-label={t(rewards.game === "fishing-master" ? copy.fishTitle : copy.islandTitle)} data-testid="game-rewards">
      <div className={styles.shelfTop}>
        <b>{t(rewards.game === "fishing-master" ? copy.fishTitle : copy.islandTitle)}</b>
        <span data-testid="game-reward-count">{rewards.signedIn ? fillText(t(copy.count), { have: rewards.collection.length, all: all.length }) : t(copy.signIn)}</span>
      </div>
      <ul>
        {all.map((find) => {
          const have = rewards.collection.includes(find);
          return (
            <li key={find} data-have={have}>
              <svg viewBox="-24 -20 48 40" role="img" aria-label={have ? name(find) : t(copy.notYet)}>{pictures[find]}</svg>
            </li>
          );
        })}
      </ul>
      <p role="status" data-testid="game-reward-news">
        {rewards.problem === "retry" ? t(rewards.safe ? copy.retry : copy.unsaved) : rewards.problem === "signed-out" ? t(rewards.safe ? copy.signedOut : copy.unsavedSignedOut) : rewards.awards.map(news).join(t(copy.gap))}
      </p>
    </div>
  );
}
