"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSettings } from "@/components/providers/AppProviders";
import {
  createDolphinLeapSound,
  readDolphinLeapSoundSettings,
  type DolphinLeapSound,
  type DolphinLeapSoundSettings,
  type GameSongName
} from "../dolphinLeapSound";
import { emptyProgress, mergeProgress, openRoundProgress, readProgress, settleMove, type GameProgress, type GameRules } from "./gameProgress";

export type Game<M> = ReturnType<typeof useGame<M>>;

export const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The signed-in student, or null. Used as a key, so each child on a shared computer has their own game. */
export function useStudentId() {
  const { currentUser } = useSettings();
  return currentUser?.role === "student" ? currentUser.id : null;
}

/** Rounds, finished ways, sound and saving: everything the games have in common. */
export function useGame<M>(rules: GameRules<M>, song: GameSongName, studentId: string | null) {
  const storageKey = `mais-practice-game:${rules.id}:${studentId ?? "guest"}`;
  const [progress, setProgress] = useState<GameProgress<M>>(() => emptyProgress(rules));
  const [place, setPlace] = useState({ round: 0, visit: 0, finale: false });
  const [saved, setSaved] = useState<"idle" | "saved" | "failed">("idle");
  const [settings, setSettings] = useState<DolphinLeapSoundSettings>({ music: true, sound: true });
  const sound = useRef<DolphinLeapSound | null>(null);

  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(storageKey);
    } catch {
      setSaved("failed");
    }
    const earlier = readProgress(rules, stored);
    setProgress(earlier);
    const next = rules.ways.findIndex((_, round) => !earlier.done.includes(round));
    setPlace({ round: Math.max(0, next), visit: 1, finale: false });
  }, [rules, storageKey]);

  useEffect(() => {
    const settingsNow = readDolphinLeapSoundSettings();
    setSettings(settingsNow);
    const player = createDolphinLeapSound(settingsNow, song);
    sound.current = player;
    return () => {
      sound.current = null;
      player.close();
    };
  }, [song]);
  useEffect(() => { sound.current?.setLevel(progress.done.length); }, [progress.done]);

  const { round, visit, finale } = place;
  const ways = progress.ways[round];
  const allDone = progress.done.length === rules.ways.length;

  const openRound = useCallback((next: number) => {
    setProgress((current) => openRoundProgress(current, next));
    setPlace((current) => ({ round: next, visit: current.visit + 1, finale: false }));
  }, []);

  return {
    rules,
    round,
    /** Changes whenever a round is opened, so each round starts fresh. */
    visit,
    finale,
    ways,
    done: progress.done,
    log: progress.log,
    won: !finale && ways.length >= rules.ways[round],
    allDone,
    saved,
    settings,
    openRound,

    /** Records a move. `way` names how the goal was reached, or is null for a miss. */
    settle(move: M, way: string | null) {
      const { next, ...result } = settleMove(rules, progress, round, move, way);
      setProgress(next);
      try {
        const stored = readProgress(rules, window.localStorage.getItem(storageKey));
        window.localStorage.setItem(storageKey, JSON.stringify(mergeProgress(stored, next)));
        setSaved("saved");
      } catch {
        setSaved("failed");
      }
      return result;
    },

    /** The big button after a win: next round, then the finale, then a fresh game. */
    next() {
      sound.current?.play("pop", 0);
      if (finale) {
        setProgress({ ...emptyProgress(rules), log: progress.log });
        setPlace({ round: 0, visit: visit + 1, finale: false });
      } else if (allDone) {
        sound.current?.play("win", 0.1, true);
        setPlace({ round, visit: visit + 1, finale: true });
      } else {
        let next = round;
        do next = (next + 1) % rules.ways.length; while (progress.done.includes(next));
        openRound(next);
      }
    },

    wake() { sound.current?.wake(); },
    play: ((...sounds: unknown[]) =>
      (sound.current?.play as ((...values: unknown[]) => void) | undefined)?.(...sounds)) as DolphinLeapSound["play"],
    toggle(name: keyof DolphinLeapSoundSettings) {
      const next = { ...settings, [name]: !settings[name] };
      setSettings(next);
      sound.current?.setSettings(next);
    }
  };
}

/**
 * Runs one animation at a time. Starting another, or leaving the round, drops
 * the old one: its promise never settles, so nothing after it runs.
 */
export function usePlayback() {
  const run = useRef(0);
  useEffect(() => () => { run.current += 1; }, []);
  return useCallback(() => {
    const mine = ++run.current;
    return {
      tween: (milliseconds: number, draw: (progress: number) => void) => new Promise<void>((resolve) => {
        if (reducedMotion()) {
          draw(1);
          return resolve();
        }
        const startedAt = performance.now();
        const frame = (time: number) => {
          if (mine !== run.current) return;
          const progress = Math.min(1, Math.max(0, time - startedAt) / milliseconds);
          draw(progress);
          if (progress < 1) requestAnimationFrame(frame);
          else resolve();
        };
        requestAnimationFrame(frame);
      }),
      wait: (milliseconds: number) => new Promise<void>((resolve) => {
        window.setTimeout(() => { if (mine === run.current) resolve(); }, reducedMotion() ? 0 : milliseconds);
      })
    };
  }, []);
}

/** The scene's own size in pixels, so drawings stay sharp and never stretch. */
export function useSceneSize() {
  const ref = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ width: 800, height: 400 });
  useEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const measure = () => setSize((current) => {
      const next = { width: svg.clientWidth || 800, height: svg.clientHeight || 400 };
      return next.width === current.width && next.height === current.height ? current : next;
    });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(svg);
    return () => observer.disconnect();
  }, []);
  return { ref, ...size };
}
