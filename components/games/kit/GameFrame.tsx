"use client";

import { Fragment, type ReactNode } from "react";
import { useSettings } from "@/components/providers/AppProviders";
import { cn } from "@/lib/utils";
import type { LocalizedText } from "@/types";
import styles from "./gameKit.module.css";
import { frameCopy } from "./frameCopy";
import { fillText } from "./text";
import type { Game } from "./useGame";

export type GameTheme = "fishing" | "match" | "tank" | "island" | "virus";

type GameFrameProps<M> = {
  game: Game<M>;
  theme: GameTheme;
  title: LocalizedText;
  /** Drawn in a −16 to 16 box. */
  icon: ReactNode;
  goal: ReactNode;
  /** Labels for the ways found, shown beside the goal when a round needs more than one. */
  wayLabel?: (way: string) => ReactNode;
  scene: ReactNode;
  /** Sentences for the line under the scene. Empty while something is moving. */
  say: ReactNode[];
  controls: ReactNode;
  go: { label: LocalizedText; detail?: ReactNode; disabled?: boolean; onGo: () => void };
  grownUps: LocalizedText[];
  /** The collection, for games that give rewards. */
  rewards?: ReactNode;
  describeMove: (move: M, round: number) => string;
};

/** The same page for every game: goal, scene, one line of talk, controls and one big button. */
export function GameFrame<M>({ game, theme, title, icon, goal, wayLabel, scene, say, controls, go, grownUps, rewards, describeMove }: GameFrameProps<M>) {
  const { t } = useSettings();
  const { rules, round, finale, ways, won } = game;
  const titleId = `game-${rules.id}-title`;
  const over = finale || won;
  const needed = rules.ways[round];
  const disabled = !over && go.disabled;

  return (
    <section
      className={cn(styles.game, styles[theme])}
      aria-labelledby={titleId}
      data-testid={`game-${rules.id}`}
      data-round={finale ? "finale" : round + 1}
      onPointerDownCapture={game.wake}
      onClickCapture={game.wake}
      onKeyDownCapture={game.wake}
    >
      <div className={styles.header}>
        <div className={styles.top}>
          <h1 id={titleId} className={styles.title}>{t(title)}</h1>
          <nav className={styles.rounds} aria-label={t(frameCopy.rounds)}>
            {rules.ways.map((_, index) => {
              const done = game.done.includes(index);
              return (
                <button
                  key={index}
                  type="button"
                  aria-current={index === round && !finale ? "step" : undefined}
                  aria-label={`${fillText(t(frameCopy.round), { n: index + 1 })}${done ? `, ${t(frameCopy.finished)}` : ""}`}
                  data-done={done}
                  onClick={() => { game.play("pop", 0); game.openRound(index); }}
                >
                  <svg viewBox="-17 -17 34 34" aria-hidden="true">{icon}</svg>
                </button>
              );
            })}
          </nav>
        </div>
        <h2 className={styles.goal}>
          {goal}
          {!finale && needed > 1 && wayLabel ? Array.from({ length: needed }, (_, index) => ways[index] ? (
            <span key={index} className={styles.way} data-testid="game-way"><span>{wayLabel(ways[index])}</span></span>
          ) : (
            <span key={index} className={cn(styles.way, styles.wayMissing)} role="img" aria-label={t(frameCopy.wayMissing)} />
          )) : null}
        </h2>
      </div>
      {scene}
      <div className={styles.panelBody}>
        <p className={styles.say} aria-live="polite" data-testid="game-message">
          {say.map((sentence, index) => <Fragment key={index}>{sentence}{t(frameCopy.sentenceGap)}</Fragment>)}
        </p>
        <div className={styles.controls}>
          {over ? null : controls}
          <button
            type="button"
            className={styles.go}
            aria-disabled={disabled || undefined}
            data-testid="game-go"
            onClick={() => { if (over) game.next(); else if (!disabled) go.onGo(); }}
          >
            {finale ? t(frameCopy.playAgain) : won ? t(game.allDone ? frameCopy.seeAll : frameCopy.nextRound) : (
              <>{t(go.label)}{go.detail ? <small>{go.detail}</small> : null}</>
            )}
          </button>
        </div>
        {rewards}
        <div className={styles.footer}>
          {(["music", "sound"] as const).map((name) => (
            <button key={name} type="button" aria-pressed={game.settings[name]} onClick={() => game.toggle(name)}>
              {t(name === "music" ? frameCopy.music : frameCopy.sounds)}: {t(game.settings[name] ? frameCopy.on : frameCopy.off)}
            </button>
          ))}
          <span className={styles.status} role="status" data-testid="game-save" data-save-state={game.saved}>
            {game.saved === "saved" ? t(frameCopy.saved) : game.saved === "failed" ? t(frameCopy.saveFailed) : ""}
          </span>
        </div>
        <details className={styles.grownUps}>
          <summary>{t(frameCopy.grownUps)}</summary>
          {grownUps.map((line, index) => <p key={index}>{t(line)}</p>)}
          <p><b>{t(frameCopy.recentMoves)}</b></p>
          {game.log.length ? (
            <ol data-testid="game-log">
              {game.log.map(({ round: logged, move, hit }, index) => (
                <li key={index}>{fillText(t(frameCopy.round), { n: logged + 1 })}: {describeMove(move, logged)}, {t(hit ? frameCopy.worked : frameCopy.missed)}</li>
              ))}
            </ol>
          ) : <p>{t(frameCopy.noMoves)}</p>}
        </details>
      </div>
    </section>
  );
}

export function Stepper({ name, label, unit, value, shown = value, min, max, step = 1, disabled = false, less, more, slider = false, children, onChange }: {
  name: string; label: string; unit?: string; value: number; shown?: ReactNode; min: number; max: number; step?: number; disabled?: boolean;
  less: string; more: string; slider?: boolean; children?: ReactNode; onChange: (value: number) => void;
}) {
  return (
    <div className={cn(styles.box, (slider || Boolean(children)) && styles.wide)} role="group" aria-label={label}>
      <span>{label}</span>
      {children}
      <div className={styles.stepper}>
        <button type="button" aria-label={less} disabled={disabled || value - step < min} onClick={() => onChange(value - step)}>−</button>
        <b data-testid={`game-${name}`} data-value={value} aria-live="polite">{shown}</b>
        <button type="button" aria-label={more} disabled={disabled || value + step > max} onClick={() => onChange(value + step)}>+</button>
      </div>
      {slider ? (
        <input className={styles.slider} type="range" aria-label={label} min={min} max={max} step={step} value={value} disabled={disabled} onChange={(event) => onChange(Number(event.target.value))} />
      ) : unit ? <span>{unit}</span> : null}
    </div>
  );
}

export function Choices<T extends string>({ label, options, value, disabled, onChange }: {
  label: string; options: ReadonlyArray<{ value: T; label: string; name?: string }>; value: T; disabled?: boolean; onChange: (value: T) => void;
}) {
  return (
    <div className={styles.choices} role="group" aria-label={label}>
      {options.map((option) => (
        <button key={option.value} type="button" aria-pressed={option.value === value} aria-label={option.name} disabled={disabled} onClick={() => onChange(option.value)}>{option.label}</button>
      ))}
    </div>
  );
}
