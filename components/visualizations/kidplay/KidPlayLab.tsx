"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSettings } from "@/components/providers/AppProviders";
import { hasKidPlayLab, kidPlayLabs, type KidPlayTopicId } from "@/data/kidPlayLabs";
import type { FeaturedLabDefinition } from "@/data/visualizationLabs";
import { cn } from "@/lib/utils";
import type { LearningAnalyticsEventSource, LocalizedText } from "@/types";
import { Bear, Scene, Star } from "./KidPlayArt";
import { createRng, handsOnGamesFirst, kidPlayGames, roundsPerGame } from "./kidPlayModel";
import { Picture } from "./KidPlayPicture";
import { sceneFor } from "./kidPlayScenes";
import { Stage } from "./KidPlayStages";
import { useKidSound } from "./useKidSound";

/**
 * A play lab: pick a picture, hear one short question, tap, earn a star.
 *
 * Rules every screen keeps, because the players are five to nine:
 * - one question at a time, read aloud, with nothing to scroll or drag;
 * - a wrong try is never marked down — it turns on a picture hint, and a round
 *   can always be finished, so every child reaches five stars;
 * - no timer, no score, nothing moves on by itself.
 *
 * It satisfies the same host contract as the signature benches: a
 * `[data-viz-surface]` holding a `[data-viz-mark]`, a reset control, and
 * learning events under the lab's own analytics source.
 */

const newSeed = () => Math.floor(Math.random() * 0xffffffff);
const tryAgain: LocalizedText = { en: "Not yet. Look again!", zh: "還差一點，再看看！", zhHans: "还差一点，再看看！" };

type KidPlayLabOptions = {
  /** Where learning events say they came from when no lab is given. */
  analyticsSource?: LearningAnalyticsEventSource;
  /** Puts building, hopping and counting games before picture cards. */
  handsOnFirst?: boolean;
  /** The main button after five stars. Without it, that button opens the next game. */
  finish?: { label: LocalizedText; onSelect: () => void };
};
type KidPlayLabProps = KidPlayLabOptions & { lab?: FeaturedLabDefinition | null; labId?: string; topicId: string };

export function KidPlayLab({ lab = null, labId, topicId, ...options }: KidPlayLabProps) {
  const resolvedTopicId = lab?.topicId ?? topicId;
  if (!hasKidPlayLab(resolvedTopicId)) return null;
  return <KidPlayGames key={resolvedTopicId} lab={lab} labId={lab?.labId ?? labId ?? resolvedTopicId} topicId={resolvedTopicId} {...options} />;
}

function KidPlayGames({ lab, labId, topicId, analyticsSource: hostSource = "visualization-lab", handsOnFirst = false, finish }:
  KidPlayLabOptions & { lab: FeaturedLabDefinition | null; labId: string; topicId: KidPlayTopicId }) {
  const { language, recordLearningEvent, t, text } = useSettings();
  const sound = useKidSound(language);
  const games = useMemo(() => (handsOnFirst ? handsOnGamesFirst(kidPlayGames[topicId]) : kidPlayGames[topicId]), [handsOnFirst, topicId]);
  const [gameIndex, setGameIndex] = useState(0);
  const [seed, setSeed] = useState(newSeed);
  const [roundIndex, setRoundIndex] = useState(0);
  const [won, setWon] = useState(false);
  const [misses, setMisses] = useState(0);
  const [note, setNote] = useState<LocalizedText | null>(null);
  const [finishedGames, setFinishedGames] = useState<string[]>([]);
  const nextRef = useRef<HTMLButtonElement>(null);
  const stageRef = useRef<HTMLElement>(null);
  // Browsers block speech until the first tap, and a lab should not talk to an
  // empty chair: questions read themselves aloud only once the child is playing.
  const playingRef = useRef(false);

  const game = games[gameIndex];
  const rounds = useMemo(() => game.make(createRng(seed)), [game, seed]);
  const round = rounds[Math.min(roundIndex, roundsPerGame - 1)];
  const party = roundIndex >= roundsPerGame;
  const stars = Math.min(roundsPerGame, roundIndex + (won ? 1 : 0));
  const analyticsSource = lab?.analyticsSource ?? hostSource;

  useEffect(() => {
    recordLearningEvent({ type: "visualization-probe", source: analyticsSource, topicId });
  }, [analyticsSource, recordLearningEvent, topicId]);

  const { say, play } = sound;
  const prompt = text(round.prompt);
  useEffect(() => {
    if (playingRef.current && !party) say(prompt);
    // Speak when the question changes, not when the voice switch does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameIndex, seed, roundIndex]);

  useEffect(() => {
    if (won) nextRef.current?.focus({ preventScroll: true });
  }, [won]);

  const startGame = useCallback((index: number) => {
    playingRef.current = true;
    setGameIndex(index);
    setSeed(newSeed());
    setRoundIndex(0);
    setWon(false);
    setMisses(0);
    setNote(null);
  }, []);

  const startOver = () => {
    recordLearningEvent({ type: "visualization-reset", source: analyticsSource, topicId });
    startGame(gameIndex);
  };
  const handleWin = () => {
    playingRef.current = true;
    setWon(true);
    setNote(null);
    play("right");
    say(text(round.praise));
  };
  const handleMiss = (message?: LocalizedText) => {
    playingRef.current = true;
    setMisses((count) => count + 1);
    setNote(message ?? tryAgain);
    say(text(message ?? tryAgain));
  };
  const goNext = () => {
    const last = roundIndex + 1 >= roundsPerGame;
    setRoundIndex(roundIndex + 1);
    setWon(false);
    setMisses(0);
    setNote(null);
    if (last) {
      play("party");
      say(t({ en: "You got five stars!", zh: "你得到五顆星！", zhHans: "你得到五颗星！" }));
      setFinishedGames((current) => (current.includes(game.id) ? current : [...current, game.id]));
    }
    stageRef.current?.focus({ preventScroll: true });
  };
  const nextGame = (gameIndex + 1) % games.length;

  return (
    <div data-viz-kid-play-lab data-viz-lab-id={labId} data-kidplay-game={game.id} className="kidplay text-[#2b2350]" style={{ colorScheme: "light" }}>
      <div role="group" aria-label={t({ en: "Games", zh: "遊戲", zhHans: "游戏" })} className="mb-4 grid gap-1.5 sm:gap-4" style={{ gridTemplateColumns: `repeat(${games.length}, minmax(0, 1fr))` }}>
        {games.map((item, index) => (
          <button key={item.id} type="button" aria-pressed={index === gameIndex} data-kidplay-game-button={item.id}
            onClick={() => { play("tap"); startGame(index); }}
            className={cn("kidplay-toy relative flex min-h-[92px] flex-col items-center justify-center gap-1.5 rounded-2xl p-1 text-center sm:rounded-3xl sm:p-2", index === gameIndex ? "kidplay-chosen" : "bg-white")}>
            <Picture visual={item.icon} className="h-10 w-full sm:h-12" />
            <span className="text-[13px] font-black leading-tight sm:text-lg">{text(item.name)}</span>
            {finishedGames.includes(item.id) ? <Star filled className="absolute -right-1.5 -top-2 h-9 w-9" /> : null}
          </button>
        ))}
      </div>

      <section ref={stageRef} tabIndex={-1} data-viz-surface data-viz-surface-kind="kid-play" aria-label={text(kidPlayLabs[topicId].title)}
        className="relative isolate overflow-hidden rounded-[2rem] border-4 border-white shadow-[0_0_0_3px_#bcd3e6] outline-none">
        <Scene scene={sceneFor(topicId)} />
        <div data-viz-mark data-viz-name="play stage" data-viz-lab-id={labId} data-viz-value={`${game.id}:${roundIndex + 1}`} className="relative flex min-h-[560px] flex-col items-center gap-4 px-2 py-3 sm:gap-5 sm:p-6">
          <div className="flex w-full items-center justify-between gap-2">
            <div role="img" data-kidplay-stars={stars} aria-label={t({ en: `${stars} of ${roundsPerGame} stars`, zh: `${roundsPerGame} 顆星中的 ${stars} 顆`, zhHans: `${roundsPerGame} 颗星中的 ${stars} 颗` })} className="flex">
              {Array.from({ length: roundsPerGame }, (_, index) => <Star key={index} filled={index < stars} className={cn("h-7 w-7 sm:h-11 sm:w-11", index === stars - 1 && "kidplay-pop")} />)}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={sound.toggle} aria-pressed={sound.on} data-kidplay-sound aria-label={t({ en: "Sound", zh: "聲音", zhHans: "声音" })} className="kidplay-toy flex h-11 w-11 items-center justify-center rounded-2xl bg-white sm:h-12 sm:w-12 text-2xl">
                <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" />{sound.on ? <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /> : <path d="m17 9 5 6m0-6-5 6" />}</svg>
              </button>
              <button type="button" onClick={startOver} data-viz-reset-model aria-label={t({ en: "Start over", zh: "重新開始", zhHans: "重新开始" })} className="kidplay-toy flex h-11 w-11 items-center justify-center rounded-2xl bg-white sm:h-12 sm:w-12">
                <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.6-5.9M20 3v5h-5" /></svg>
              </button>
            </div>
          </div>

          {party ? (
            <div data-kidplay-party className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
              <Confetti />
              <Bear mood="happy" className="kidplay-dance h-40 w-40 sm:h-48 sm:w-48" />
              <p role="status" className="text-3xl font-black sm:text-5xl">{t({ en: "You got 5 stars!", zh: "你得到 5 顆星！", zhHans: "你得到 5 颗星！" })}</p>
              <div className="flex flex-wrap justify-center gap-3">
                <button type="button" onClick={() => startGame(gameIndex)} data-kidplay-again className="kidplay-toy min-h-[64px] rounded-2xl bg-white px-6 text-2xl font-black">{t({ en: "Play again", zh: "再玩一次", zhHans: "再玩一次" })}</button>
                <button type="button" onClick={() => startGame(nextGame)} data-kidplay-next-game className={cn("kidplay-toy flex min-h-[64px] items-center gap-3 rounded-2xl px-6 text-2xl font-black", finish ? "bg-white" : "kidplay-go")}>{text(games[nextGame].name)} <span aria-hidden="true">▶</span></button>
                {finish ? <button type="button" onClick={finish.onSelect} data-kidplay-finish className="kidplay-toy kidplay-go flex min-h-[64px] items-center gap-3 rounded-2xl px-6 text-2xl font-black">{text(finish.label)} <span aria-hidden="true">▶</span></button> : null}
              </div>
            </div>
          ) : (
            <>
              <div className="flex w-full max-w-3xl items-center justify-center gap-2 sm:gap-4">
                <Bear mood={won ? "happy" : note ? "thinking" : "ready"} className="h-16 w-16 shrink-0 sm:h-24 sm:w-24" />
                <div className="flex min-h-[64px] items-center gap-3 rounded-3xl border-[3px] border-[#2b2350] bg-white px-4 py-2.5 sm:px-6">
                  <h3 data-kidplay-prompt className="text-xl font-black leading-snug sm:text-3xl">{prompt}</h3>
                  {sound.supported ? (
                    <button type="button" disabled={!sound.on} onClick={() => { playingRef.current = true; say(prompt); }} data-kidplay-listen aria-label={t({ en: "Hear it", zh: "聽一聽", zhHans: "听一听" })} className="kidplay-toy kidplay-listen flex h-12 w-12 shrink-0 items-center justify-center rounded-full">
                      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7L8 5Z" /></svg>
                    </button>
                  ) : null}
                </div>
              </div>

              <div key={`${game.id}-${seed}-${roundIndex}`} className="flex w-full flex-1 flex-col items-center justify-center gap-4 sm:gap-5">
                <Stage round={round} locked={won} misses={misses} onMiss={handleMiss} onStep={() => setNote(null)} onWin={handleWin} sound={sound} />
              </div>

              {/* Always the same height, so an answer never makes the page jump. */}
              <div aria-live="polite" className="flex min-h-[132px] w-full sm:min-h-[76px] max-w-3xl items-center justify-center gap-4">
                {won ? (
                  <div data-kidplay-praise className="kidplay-pop flex w-full flex-col items-center gap-2.5 rounded-3xl bg-[#dff5dc] px-4 pb-4 pt-2.5 text-center sm:flex-row sm:justify-between sm:gap-3 sm:px-6 sm:py-2.5 sm:text-left">
                    <span className="min-w-0 flex-1 text-lg font-black leading-snug sm:text-2xl">{text(round.praise)}</span>
                    <button ref={nextRef} type="button" onClick={goNext} data-kidplay-next className="kidplay-toy kidplay-go flex min-h-[56px] items-center gap-2 rounded-2xl px-6 text-2xl font-black">{t({ en: "Next", zh: "下一題", zhHans: "下一题" })} <span aria-hidden="true">▶</span></button>
                  </div>
                ) : note ? <p data-kidplay-note className="kidplay-pop rounded-3xl bg-[#fff4c7] px-6 py-3 text-lg font-black sm:text-2xl">{text(note)}</p> : null}
              </div>
            </>
          )}
        </div>
      </section>
      <KidPlayStyles />
    </div>
  );
}

function Confetti() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: 26 }, (_, index) => (
        <span key={index} className="kidplay-confetti absolute -top-6 h-4 w-3 rounded-sm" style={{ left: `${(index * 37) % 100}%`, background: ["#f5713c", "#36a3e6", "#5bbd62", "#9a6be0", "#ffc233"][index % 5], animationDelay: `${(index % 9) * 0.12}s` }} />
      ))}
    </div>
  );
}

/** Chunky toy buttons and gentle motion. Reduced-motion is handled app-wide in globals.css. */
function KidPlayStyles() {
  return (
    <style jsx global>{`
      .kidplay { font-family: ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", Nunito, "Trebuchet MS", system-ui, sans-serif; -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
      .kidplay-paper { background: rgba(255, 255, 255, 0.9); border-radius: 1.75rem; }
      .kidplay-toy { border: 3px solid #2b2350; box-shadow: 0 5px 0 #2b2350; transition: transform 0.08s, box-shadow 0.08s, opacity 0.2s; }
      .kidplay-toy:not(:disabled):hover { transform: translateY(-2px); box-shadow: 0 7px 0 #2b2350; }
      .kidplay-toy:not(:disabled):active { transform: translateY(5px); box-shadow: 0 0 0 #2b2350; }
      /* Resting buttons stay solid: a see-through one lets the scenery muddle its label. */
      .kidplay-toy:disabled { cursor: default; background: #e8eef3; border-color: #a5b1be; box-shadow: 0 5px 0 #a5b1be; color: #7d8996; }
      .kidplay-toy:disabled > svg { opacity: 0.45; }
      .kidplay button:focus-visible, .kidplay-slice:focus-visible { outline: 5px solid #1873b0; outline-offset: 3px; }
      .kidplay-go { background: #ffc233; }
      .kidplay-chosen { background: #ffe9ae; transform: translateY(5px); box-shadow: 0 0 0 #2b2350; }
      .kidplay-listen { background: #c4e6fb; }
      .kidplay-toy.kidplay-right:disabled { background: #c9f0c5; border-color: #2c7a35; box-shadow: 0 5px 0 #2c7a35; color: #2b2350; animation: kidplay-pop 0.35s ease-out; }
      .kidplay-toy.kidplay-right:disabled > svg { opacity: 1; }
      .kidplay-toy.kidplay-wrong:disabled { animation: kidplay-shake 0.4s; }
      .kidplay-nudge { animation: kidplay-nudge 1s ease-in-out infinite; }
      .kidplay-basket { background: repeating-linear-gradient(90deg, #f0c583 0 18px, #e8b36a 18px 36px); }
      .kidplay-toy.kidplay-basket:disabled { background: repeating-linear-gradient(90deg, #f0c583 0 18px, #e8b36a 18px 36px); color: #2b2350; }
      .kidplay-toy.kidplay-basket.kidplay-wrong:disabled { opacity: 0.45; }
      .kidplay-thing:not(:disabled):active { scale: 0.92; }
      .kidplay-badge { display: flex; height: 2.1rem; min-width: 2.1rem; align-items: center; justify-content: center; border: 3px solid #2b2350; border-radius: 999px; background: #ffc233; font-size: 1.15rem; font-weight: 900; animation: kidplay-pop 0.3s ease-out; }
      .kidplay-cell { display: flex; align-items: center; justify-content: center; margin: -1.5px; border: 3px solid #2b2350; background: #fff; }
      .kidplay-cell:not(:disabled):hover { background: #fff4c7; }
      .kidplay-slice { cursor: pointer; }
      .kidplay-slice:hover path { fill-opacity: 0.8; }
      .kidplay-bubble { border: 5px solid; transition: transform 0.15s, opacity 0.2s; }
      .kidplay-bubble:not(:disabled):hover { transform: scale(1.06); }
      .kidplay-popped { opacity: 0; transform: scale(1.5); }
      .kidplay-shake { animation: kidplay-shake 0.4s; }
      .kidplay-pop { animation: kidplay-pop 0.35s ease-out; }
      .kidplay-hop { animation: kidplay-hop 0.25s ease-out; }
      .kidplay-dance { animation: kidplay-dance 0.9s ease-in-out infinite alternate; }
      .kidplay-confetti { animation: kidplay-fall 2.4s ease-in both; }
      @keyframes kidplay-pop { 0% { transform: scale(0.6); opacity: 0; } 70% { transform: scale(1.08); } 100% { transform: scale(1); opacity: 1; } }
      @keyframes kidplay-shake { 25% { transform: translateX(-7px); } 50% { transform: translateX(6px); } 75% { transform: translateX(-4px); } }
      @keyframes kidplay-nudge { 50% { transform: scale(1.07); } }
      @keyframes kidplay-hop { 50% { transform: translateY(-26px); } }
      @keyframes kidplay-dance { from { transform: rotate(-7deg); } to { transform: rotate(7deg) translateY(-8px); } }
      @keyframes kidplay-fall { to { transform: translateY(760px) rotate(540deg); opacity: 0; } }
    `}</style>
  );
}
