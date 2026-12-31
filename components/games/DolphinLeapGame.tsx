"use client";

import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useSettings } from "@/components/providers/AppProviders";
import {
  dolphinLeapMarksReachFish,
  dolphinLeapMaxParts,
  dolphinLeapOutcome,
  dolphinLeapRecentLimit,
  dolphinLeapRounds,
  isDolphinLeapLeap,
  isDolphinLeapRoundComplete,
  type DolphinLeapFraction,
  type DolphinLeapLeap,
  type DolphinLeapProgress
} from "@/lib/dolphinLeap";
import { createDolphinLeapQueue, type DolphinLeapSaveState } from "@/lib/dolphinLeapQueue";
import { cn } from "@/lib/utils";
import type { LocalizedText } from "@/types";
import styles from "./DolphinLeapGame.module.css";
import { DolphinLeapScene, FishShape, hopMilliseconds, reducedMotion, type DolphinLeapLanding, type DolphinLeapSceneHandle } from "./DolphinLeapScene";
import { dolphinLeapCopy as copy, dolphinLeapRoundGoals, dolphinLeapRoundIntros } from "./dolphinLeapCopy";
import { createDolphinLeapSound, readDolphinLeapSoundSettings, type DolphinLeapSound, type DolphinLeapSoundSettings } from "./dolphinLeapSound";

type Translate = (text: LocalizedText) => string;
type SaveState = "idle" | "load-failed" | DolphinLeapSaveState;
type Play = {
  round: number;
  parts: number;
  jumps: number;
  /** Numbers of parts that reached the fish. An unfinished round keeps them. */
  ways: number[];
  misses: number;
  landing: DolphinLeapLanding | null;
  /** The same way was used twice, so no second fish was eaten. */
  repeated: boolean;
  finale: boolean;
};

const progressUrl = "/api/gamification/dolphin-leap";
/** After this long, the child may play even if earlier progress has not arrived. */
const loadMilliseconds = 5000;

const startRound = (round: number, ways: number[] = []): Play => ({
  round, parts: 1, jumps: 1, ways, misses: 0, landing: null, repeated: false, finale: false
});
const jumpsToTarget = (round: number, parts: number) =>
  (dolphinLeapRounds[round].target[0] * parts) / dolphinLeapRounds[round].target[1];

function fill(template: string, values: Record<string, ReactNode>) {
  return template.split(/\{(\w+)\}/).map((piece, index) => (
    <Fragment key={index}>{index % 2 ? values[piece] : piece}</Fragment>
  ));
}
const fillText = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name]));

function Fraction({ value: [top, bottom], t }: { value: DolphinLeapFraction; t: Translate }) {
  return (
    <span className={styles.fraction} role="img" aria-label={fillText(t(copy.fraction), { top, bottom })}>
      <span>{top}</span><span>{bottom}</span>
    </span>
  );
}

function jumpsText(t: Translate, { jumps, parts }: { jumps: number; parts: number }, one: LocalizedText = copy.oneJump, many: LocalizedText = copy.manyJumps) {
  return fill(t(jumps === 1 ? one : many), {
    jumps,
    size: parts === 1 ? t(copy.wholeSize) : <Fraction value={[1, parts]} t={t} />,
    landed: <Fraction value={[jumps, parts]} t={t} />
  });
}

function landingMessage(t: Translate, play: Play): ReactNode[] {
  const { landing, round, ways, misses } = play;
  if (!landing) return [t(dolphinLeapRoundIntros[round])];
  const definition = dolphinLeapRounds[round];
  const sentences: ReactNode[] = [jumpsText(t, landing, copy.landedOne, copy.landedMany)];

  if (landing.outcome !== "hit") {
    sentences.push(t(landing.outcome === "past" ? copy.past : copy.before));
    sentences.push(t(misses < 2 ? copy.whatChange : ways.includes(landing.parts) ? copy.hintNewWay : dolphinLeapMarksReachFish(round, landing.parts) ? copy.hintJumps : copy.hintParts));
    return sentences;
  }
  if (play.repeated) return [...sentences, t(copy.sameWay)];
  if (landing.parts !== definition.target[1]) {
    sentences.push(fill(t(copy.sameSpot), { target: <Fraction value={definition.target} t={t} /> }));
  } else if (definition.mystery) sentences.push(t(copy.mysterySolved));

  if (!isDolphinLeapRoundComplete(round, ways)) sentences.push(t(copy.gulpOneLeft));
  else if (ways.length > 1) {
    const [first, second] = ways.map((parts) => <Fraction key={parts} value={[jumpsToTarget(round, parts), parts]} t={t} />);
    sentences.push(fill(t(copy.gulpTwoNames), { first, second }));
  } else sentences.push(t(copy.gulp));
  return sentences;
}

function useSavedLeaps(studentId: string | null, onLoaded: (progress: DolphinLeapProgress) => void) {
  const [saveState, setSaveState] = useState<SaveState>("idle");
  // Leaping waits for earlier progress, so a way found before is never forgotten.
  const [ready, setReady] = useState(!studentId);
  const loaded = useRef(onLoaded);
  loaded.current = onLoaded;
  const [queue] = useState(() => createDolphinLeapQueue({
    onState: setSaveState,
    send: async (leaps) => {
      if (!studentId) return "refused";
      const response = await fetch(progressUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-MAIS-Expected-User-Id": studentId },
        body: JSON.stringify({ leaps }),
        // Lets a save finish even if the page closes while it is on its way.
        keepalive: true
      });
      return response.ok ? "saved" : response.status >= 500 ? "retry" : "refused";
    }
  }));

  useEffect(() => {
    if (!studentId) return;
    const controller = new AbortController();
    let left = false;
    const tooSlow = window.setTimeout(() => controller.abort(), loadMilliseconds);
    queue.open();
    void (async () => {
      try {
        const response = await fetch(progressUrl, {
          cache: "no-store",
          headers: { "X-MAIS-Expected-User-Id": studentId },
          signal: controller.signal
        });
        if (!response.ok) throw new Error("Progress unavailable.");
        const progress = await response.json() as Partial<DolphinLeapProgress>;
        if (left) return;
        loaded.current({
          completedRounds: (progress.completedRounds ?? []).filter((round) => Boolean(dolphinLeapRounds[round])),
          foundParts: dolphinLeapRounds.map((_, round) => progress.foundParts?.[round] ?? []),
          recentLeaps: (progress.recentLeaps ?? []).filter(isDolphinLeapLeap)
        });
      } catch {
        if (!left) setSaveState("load-failed");
      }
      window.clearTimeout(tooSlow);
      if (!left) setReady(true);
    })();
    const leave = () => void queue.leave();
    window.addEventListener("pagehide", leave);
    return () => {
      left = true;
      window.clearTimeout(tooSlow);
      controller.abort();
      window.removeEventListener("pagehide", leave);
      queue.close();
      leave();
    };
  }, [queue, studentId]);

  const remember = useCallback((leap: DolphinLeapLeap) => {
    if (!studentId) return;
    queue.add(leap);
    // "Progress saved" is only true while nothing new is waiting.
    setSaveState((current) => (current === "saved" ? "idle" : current));
  }, [queue, studentId]);
  return { ready, remember, save: queue.save, saveState };
}

function DolphinLeapBoard({ studentId }: { studentId: string | null }) {
  const { t } = useSettings();
  const [play, setPlay] = useState<Play>(() => startRound(0));
  const [eatenRounds, setEatenRounds] = useState<number[]>([]);
  const [recentLeaps, setRecentLeaps] = useState<DolphinLeapLeap[]>([]);
  const [unfinishedWays, setUnfinishedWays] = useState<Record<number, number[]>>({});
  const [leaping, setLeaping] = useState(false);
  const [settings, setSettings] = useState<DolphinLeapSoundSettings>({ music: true, sound: true });
  const scene = useRef<DolphinLeapSceneHandle>(null);
  const sound = useRef<DolphinLeapSound | null>(null);
  const started = useRef(false);

  const { ready, remember, save, saveState } = useSavedLeaps(studentId, (progress) => {
    setEatenRounds((current) => [...new Set([...current, ...progress.completedRounds])]);
    setRecentLeaps((current) => [...progress.recentLeaps, ...current].slice(-dolphinLeapRecentLimit));
    const unfinished = Object.fromEntries(progress.foundParts.flatMap((found, round) =>
      found.length && !progress.completedRounds.includes(round) ? [[round, found]] : []));
    setUnfinishedWays(unfinished);
    // Pick up at the first fish still waiting, unless the child is already playing.
    const next = dolphinLeapRounds.findIndex((_, round) => !progress.completedRounds.includes(round));
    if (!started.current && next >= 0) setPlay(startRound(next, unfinished[next]));
    else setPlay((current) => ({ ...current, ways: unfinished[current.round] ?? [] }));
  });

  useEffect(() => {
    const saved = readDolphinLeapSoundSettings();
    setSettings(saved);
    const player = createDolphinLeapSound(saved);
    sound.current = player;
    return () => {
      sound.current = null;
      player.close();
    };
  }, []);
  useEffect(() => { sound.current?.setLevel(eatenRounds.length); }, [eatenRounds]);

  const { round, parts, jumps, ways, landing, finale } = play;
  const definition = dolphinLeapRounds[round];
  const won = isDolphinLeapRoundComplete(round, ways);
  const allEaten = eatenRounds.length === dolphinLeapRounds.length;
  const fishLeft = Math.max(0, definition.ways - ways.length);
  const locked = leaping || won || finale;

  const openRound = (next: number) => {
    started.current = true;
    scene.current?.cancel();
    setLeaping(false);
    setPlay(startRound(next, unfinishedWays[next]));
    void save();
  };

  const change = (field: "parts" | "jumps", step: 1 | -1) => {
    started.current = true;
    scene.current?.cancel();
    const next = { ...play, [field]: play[field] + step, landing: null, repeated: false };
    next.jumps = Math.min(next.jumps, next.parts * definition.wholes);
    setPlay(next);
    sound.current?.play("tick", 0, next[field] - 1, step > 0);
  };

  const leap = async () => {
    started.current = true;
    setLeaping(true);
    setPlay({ ...play, landing: null, repeated: false });
    const still = reducedMotion();
    sound.current?.play("squeak", 0);
    sound.current?.quietMusic(still ? 0.3 : (jumps * hopMilliseconds(jumps)) / 1000);
    const finished = await scene.current?.leap(jumps, parts, (hop) => sound.current?.play("hop", 0, hop / parts, hop % parts === 0));
    if (!finished) return;

    const move: DolphinLeapLeap = { round, jumps, parts };
    const outcome = dolphinLeapOutcome(move);
    const hit = outcome === "hit";
    const repeated = hit && ways.includes(parts);
    const nextWays = hit && !repeated ? [...ways, parts] : ways;
    const roundDone = isDolphinLeapRoundComplete(round, nextWays);
    setLeaping(false);
    setPlay({ ...play, ways: nextWays, misses: play.misses + (hit ? 0 : 1), landing: { jumps, parts, outcome }, repeated });
    setRecentLeaps((current) => [...current, move].slice(-dolphinLeapRecentLimit));
    remember(move);
    if (hit && !repeated) {
      setUnfinishedWays((current) => ({ ...current, [round]: roundDone ? [] : nextWays }));
      if (roundDone) setEatenRounds((current) => [...new Set([...current, round])]);
      void save();
    }

    if (still) sound.current?.play("hop", 0, jumps / parts, jumps % parts === 0);
    sound.current?.play("splash", 0, hit);
    scene.current?.splash(jumps / parts, hit);
    if (hit && !repeated) {
      scene.current?.eat(definition.ways - nextWays.length);
      const swallow = still ? 0.1 : 0.46;
      sound.current?.play("gulp", swallow);
      sound.current?.play("win", swallow + 0.25, roundDone);
      sound.current?.play("squeak", swallow + (roundDone ? 1.6 : 1), 3);
    } else if (hit) sound.current?.play("happy", 0.3);
    else sound.current?.play("miss", 0.4);
  };

  const onGo = () => {
    if (leaping || !ready) return;
    if (!finale && !won) return void leap();
    sound.current?.play("pop", 0);
    if (finale) {
      // A fresh game. The fish already saved for this child stay saved.
      setEatenRounds([]);
      openRound(0);
    } else if (allEaten) {
      scene.current?.cancel();
      sound.current?.play("win", 0.1, true);
      setPlay({ ...startRound(round), finale: true });
    } else {
      let next = round;
      do next = (next + 1) % dolphinLeapRounds.length; while (eatenRounds.includes(next));
      openRound(next);
    }
  };

  const toggle = (name: keyof DolphinLeapSoundSettings) => {
    const next = { ...settings, [name]: !settings[name] };
    setSettings(next);
    sound.current?.setSettings(next);
  };

  const spot = fillText(t(copy.fraction), { top: definition.target[0], bottom: definition.target[1] });
  const sceneLabel = finale ? t(copy.sceneFinale) : [
    fillText(t(copy.sceneLine), { wholes: definition.wholes, parts }),
    won ? fillText(t(copy.sceneEaten), { spot })
      : definition.mystery ? t(copy.sceneMystery)
        : fillText(t(copy.sceneFish), { spot, count: fishLeft })
  ].join(" ");
  const status = !studentId ? t(copy.signIn)
    : !ready ? t(copy.loading)
      : saveState === "saving" ? t(copy.saving)
        : saveState === "saved" ? t(copy.saved)
          : saveState === "failed" ? t(copy.saveFailed)
            : saveState === "refused" ? t(copy.saveRefused)
              : saveState === "load-failed" ? t(copy.loadFailed) : "";

  const stepper = (field: "parts" | "jumps", value: number, max: number, before: LocalizedText, after: LocalizedText, fewer: LocalizedText, more: LocalizedText) => (
    <div className={styles.box} role="group" aria-label={t(before)}>
      <span>{t(before)}</span>
      <div className={styles.stepper}>
        <button type="button" aria-label={t(fewer)} disabled={locked || value <= 1} onClick={() => change(field, -1)}>−</button>
        <b data-testid={`dolphin-leap-${field}`} aria-live="polite">{value}</b>
        <button type="button" aria-label={t(more)} disabled={locked || value >= max} onClick={() => change(field, 1)}>+</button>
      </div>
      <span>{t(after)}</span>
    </div>
  );

  return (
    <section
      className={styles.game}
      aria-labelledby="dolphin-leap-title"
      data-testid="dolphin-leap"
      data-round={finale ? "finale" : round + 1}
      onPointerDownCapture={() => sound.current?.wake()}
      onClickCapture={() => sound.current?.wake()}
      onKeyDownCapture={() => sound.current?.wake()}
    >
      <div className={styles.header}>
        <div className={styles.top}>
          <h1 id="dolphin-leap-title" className={styles.title}>{t(copy.title)}</h1>
          <nav className={styles.rounds} aria-label={t(copy.rounds)}>
            {dolphinLeapRounds.map((_, index) => {
              const eaten = eatenRounds.includes(index);
              return (
                <button
                  key={index}
                  type="button"
                  aria-current={index === round && !finale ? "step" : undefined}
                  aria-label={`${fillText(t(copy.round), { n: index + 1 })}${eaten ? `, ${t(copy.fishEaten)}` : ""}`}
                  data-eaten={eaten}
                  onClick={() => openRound(index)}
                >
                  <svg viewBox="-28 -16 48 32" className={eaten ? undefined : styles.uneaten} aria-hidden="true"><FishShape /></svg>
                </button>
              );
            })}
          </nav>
        </div>
        <h2 className={styles.goal}>
          {finale ? t(copy.finaleGoal) : fill(t(dolphinLeapRoundGoals[round]), { target: <Fraction value={definition.target} t={t} /> })}
          {!finale && definition.ways > 1 ? Array.from({ length: definition.ways }, (_, index) => ways[index] ? (
            <span key={index} className={styles.way}><Fraction value={[jumpsToTarget(round, ways[index]), ways[index]]} t={t} /></span>
          ) : (
            <span key={index} className={cn(styles.way, styles.wayMissing)} role="img" aria-label={t(copy.wayMissing)} />
          )) : null}
        </h2>
      </div>
      <DolphinLeapScene ref={scene} round={round} parts={parts} fishLeft={fishLeft} landing={landing} finale={finale} label={sceneLabel} />
      <div className={styles.panel}>
        <p className={styles.say} aria-live="polite" data-testid="dolphin-leap-message">
          {leaping ? null : finale ? t(copy.finale) : landingMessage(t, play).map((sentence, index) => <Fragment key={index}>{sentence}{t(copy.sentenceGap)}</Fragment>)}
        </p>
        <div className={styles.controls}>
          {finale ? null : stepper("parts", parts, dolphinLeapMaxParts, copy.cut, parts === 1 ? copy.part : copy.equalParts, copy.fewerParts, copy.moreParts)}
          {finale ? null : stepper("jumps", jumps, parts * definition.wholes, copy.jump, jumps === 1 ? copy.part : copy.parts, copy.fewerJumps, copy.moreJumps)}
          <button type="button" className={cn(styles.go, finale && styles.goWide)} aria-disabled={leaping || !ready} data-testid="dolphin-leap-go" onClick={onGo}>
            {finale ? t(copy.playAgain) : won ? t(allEaten ? copy.seeAll : copy.nextFish) : <>{t(copy.leap)}<small>{jumpsText(t, { jumps, parts })}</small></>}
          </button>
        </div>
        <div className={styles.footer}>
          {(["music", "sound"] as const).map((name) => (
            <button key={name} type="button" aria-pressed={settings[name]} onClick={() => toggle(name)}>
              {t(name === "music" ? copy.music : copy.sounds)}: {t(settings[name] ? copy.on : copy.off)}
            </button>
          ))}
          <span className={styles.status} role="status" data-testid="dolphin-leap-save" data-save-state={saveState}>{status}</span>
        </div>
        <details className={styles.grownUps}>
          <summary>{t(copy.grownUps)}</summary>
          <p>{t(copy.grownUpsAbout)}</p>
          <p>{t(copy.grownUpsTip)}</p>
          <p><b>{t(copy.recentLeaps)}</b></p>
          {recentLeaps.length ? (
            <ol data-testid="dolphin-leap-log">
              {recentLeaps.map((move, index) => {
                const outcome = dolphinLeapOutcome(move);
                return (
                  <li key={index}>
                    {fillText(t(copy.round), { n: move.round + 1 })}: {jumpsText(t, move)}, {t(outcome === "hit" ? copy.logHit : outcome === "past" ? copy.logPast : copy.logBefore)}
                  </li>
                );
              })}
            </ol>
          ) : <p>{t(copy.noLeaps)}</p>}
        </details>
      </div>
    </section>
  );
}

export function DolphinLeapGame() {
  const { currentUser } = useSettings();
  const studentId = currentUser?.role === "student" ? currentUser.id : null;
  // A new child on the same computer starts with their own fish.
  return <DolphinLeapBoard key={studentId ?? "guest"} studentId={studentId} />;
}
