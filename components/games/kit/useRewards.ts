"use client";

import { useEffect, useRef, useState } from "react";
import type { RewardAward, RewardGame, RewardMove, RewardResult } from "@/lib/practiceGames/rewards";
import { createRewardQueue } from "./rewardQueue";

const rewardsUrl = "/api/gamification/practice-games";

export type Rewards = ReturnType<typeof useRewards>;

/** The child's collection, and what the last win paid. Guests play the same game without it. */
export function useRewards(game: RewardGame, studentId: string | null) {
  const [collection, setCollection] = useState<string[]>([]);
  const [awards, setAwards] = useState<RewardAward[]>([]);
  const [problem, setProblem] = useState<"none" | "retry" | "signed-out">("none");
  const queue = useRef<ReturnType<typeof createRewardQueue> | null>(null);

  useEffect(() => {
    if (!studentId) return;
    const storageKey = `mais-practice-game-rewards:${game}:${studentId}`;
    const headers = { "Content-Type": "application/json", "X-MAIS-Expected-User-Id": studentId };
    const addToCollection = (finds: string[]) => setCollection((current) => [...new Set([...current, ...finds])]);
    let memory: string | null = null;
    const player = createRewardQueue({
      game,
      load: () => {
        try { return window.localStorage.getItem(storageKey); } catch { return null; }
      },
      store: (pending) => {
        memory = pending;
        try { window.localStorage.setItem(storageKey, memory); } catch { /* Kept in memory until the page closes. */ }
      },
      send: async (moves) => {
        const response = await fetch(rewardsUrl, { method: "POST", headers, body: JSON.stringify({ game, moves }), keepalive: true });
        if (response.ok) return await response.json() as RewardResult;
        return response.status >= 500 ? "retry" : "signed-out";
      },
      onState: (state) => {
        setProblem(state.problem);
        if (state.collection) addToCollection(state.collection);
        const news = state.awards?.filter((award) => award.isNew || award.xp > 0 || award.waiting);
        if (news?.length) setAwards(news);
      }
    });
    queue.current = player;
    let left = false;
    void (async () => {
      try {
        const response = await fetch(`${rewardsUrl}?game=${game}`, { cache: "no-store", headers });
        if (response.ok && !left) addToCollection((await response.json() as RewardResult).collection);
      } catch {
        // The shelf fills in with the next win.
      }
      if (!left) void player.flush();
    })();
    return () => {
      left = true;
      player.close();
      queue.current = null;
    };
  }, [game, studentId]);

  return {
    game,
    signedIn: studentId !== null,
    collection,
    awards,
    problem,
    claim(move: RewardMove) { queue.current?.claim(move); },
    clearNews() { setAwards([]); }
  };
}
