"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useReadAloud } from "@/components/practice/useReadAloud";
import type { Language } from "@/types";
import { speakable } from "./kidPlayModel";

type Note = [frequency: number, startsAt: number, seconds: number];

const tunes = {
  tap: [[660, 0, 0.07]],
  right: [[523, 0, 0.12], [659, 0.1, 0.12], [784, 0.2, 0.22]],
  // A soft low "hmm", never a buzzer.
  oops: [[294, 0, 0.12], [262, 0.12, 0.16]],
  party: [[523, 0, 0.12], [659, 0.12, 0.12], [784, 0.24, 0.12], [1047, 0.36, 0.4]]
} satisfies Record<string, Note[]>;

/**
 * The lab's voice and little chimes, behind one speaker switch. Questions are
 * read aloud because most of these players cannot read them yet.
 */
export function useKidSound(language: Language) {
  const { speak, stop, supported } = useReadAloud(language);
  const [on, setOn] = useState(true);
  const audioRef = useRef<AudioContext | null>(null);

  useEffect(() => () => { void audioRef.current?.close().catch(() => undefined); audioRef.current = null; }, []);

  const play = useCallback((tune: keyof typeof tunes) => {
    if (!on || typeof window === "undefined" || !window.AudioContext) return;
    try {
      const audio = (audioRef.current ??= new window.AudioContext());
      if (audio.state === "suspended") void audio.resume();
      for (const [frequency, startsAt, seconds] of tunes[tune]) {
        const tone = audio.createOscillator();
        const volume = audio.createGain();
        const start = audio.currentTime + startsAt;
        tone.type = "triangle";
        tone.frequency.value = frequency;
        volume.gain.setValueAtTime(0.0001, start);
        volume.gain.exponentialRampToValueAtTime(0.12, start + 0.015);
        volume.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
        tone.connect(volume).connect(audio.destination);
        tone.start(start);
        tone.stop(start + seconds + 0.02);
      }
    } catch {
      // Sound is a treat, never a requirement.
    }
  }, [on]);

  const say = useCallback((value: string) => {
    if (on) speak(speakable(value, language));
  }, [language, on, speak]);

  const toggle = useCallback(() => {
    setOn((current) => {
      if (current) stop();
      return !current;
    });
  }, [stop]);

  return useMemo(() => ({ on, play, say, stop, supported, toggle }), [on, play, say, stop, supported, toggle]);
}

export type KidSound = ReturnType<typeof useKidSound>;
