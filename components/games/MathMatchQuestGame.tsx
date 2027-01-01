"use client";

import { Fragment, useState, type CSSProperties, type ReactNode } from "react";
import { useSettings } from "@/components/providers/AppProviders";
import {
  canJoinLink, dealMatchBoard, dropMatchTiles, isMatchLink, matchColumns, matchMaxLink, matchOutcome, matchResult, matchRounds, matchWay,
  type MatchLink, type MatchOperation, type MatchOutcome
} from "@/lib/practiceGames/matchQuest";
import { cn } from "@/lib/utils";
import { Choices, GameFrame } from "./kit/GameFrame";
import type { GameRules } from "./kit/gameProgress";
import styles from "./kit/gameKit.module.css";
import { fill, fillText, Fraction, type Blanks } from "./kit/gameText";
import { useGame, usePlayback, useStudentId, type Game } from "./kit/useGame";
import { matchCopy as copy, matchGoals, matchHints, matchIntros } from "./practiceGameCopy";

const rules: GameRules<MatchLink> = { id: "math-match-quest", ways: matchRounds.map(({ ways }) => ways), isMove: isMatchLink };
const colors = ["#ffb3c7", "#ffd166", "#9be7a5", "#8fd8ff", "#d5b8ff", "#ffbe98", "#8ee8dc", "#f3e27a", "#f6a8ea"];
const signs: Record<MatchOperation, string> = { "+": "+", x: "×" };

type Tried = { outcome: MatchOutcome; repeated: boolean; gap: number; result: number } | null;

/** Fractions are stored in eighths and always shown in their simplest form. */
function simplest(value: number, parts: number): [number, number] {
  const divide = (a: number, b: number): number => (b ? divide(b, a % b) : a);
  const common = divide(value, parts);
  return [value / common, parts / common];
}

function Whale({ happy, children }: { happy: boolean; children: ReactNode }) {
  return (
    <svg className={styles.whale} viewBox="0 0 470 74" aria-hidden="true">
      <path d="M20 74Q24 16 120 12H350Q446 16 450 74Z" fill="var(--whale)" />
      <path d="M235 12V2M235 4Q224-4 216 5M235 4Q246-4 254 5" stroke="#8fe3ff" strokeWidth="5" fill="none" strokeLinecap="round" />
      {happy ? <path d="M84 44q12-16 24 0M362 44q12-16 24 0" stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" /> : (
        <><circle cx="96" cy="40" r="13" fill="#fff" /><circle cx="374" cy="40" r="13" fill="#fff" /><circle cx="99" cy="42" r="6.500" fill="#1d1440" /><circle cx="371" cy="42" r="6.500" fill="#1d1440" /></>
      )}
      <rect x="175" y="16" width="120" height="48" rx="20" fill="#fff" />
      <text x="235" y="50" textAnchor="middle" fill="#1d1440" fontSize="32" fontWeight="800">{children}</text>
    </svg>
  );
}

function MatchRoundView({ game }: { game: Game<MatchLink> }) {
  const { t } = useSettings();
  const { round, finale, ways } = game;
  const definition = matchRounds[round];
  // The page is drawn once before it loads, so the very first board must always be the same.
  const [board, setBoard] = useState(() => dealMatchBoard(round, ways, game.visit ? Math.random : (() => {
    let seed = 7;
    return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  })()));
  const [link, setLink] = useState<number[]>([]);
  const [sign, setSign] = useState<MatchOperation>(definition.operation === "x" ? "x" : "+");
  const [tried, setTried] = useState<Tried>(null);
  const [notice, setNotice] = useState<ReactNode>(null);
  const [popping, setPopping] = useState(false);
  const [fresh, setFresh] = useState<number[]>([]);
  const [misses, setMisses] = useState(0);
  const playback = usePlayback();
  const line = (template: Parameters<typeof t>[0], values: Blanks = {}) => fillText(t(template), values);

  const showIn = (value: number, parts?: number): ReactNode => {
    if (!parts) return value;
    const [top, bottom] = simplest(value, parts);
    return bottom === 1 ? top : <Fraction top={top} bottom={bottom} t={t} />;
  };
  const show = (value: number) => showIn(value, definition.parts);
  const spoken = (value: number) => {
    if (!definition.parts) return String(value);
    const [top, bottom] = simplest(value, definition.parts);
    return bottom === 1 ? String(top) : line(copy.over, { top, bottom });
  };
  const sentence = (values: readonly number[], operation: MatchOperation, parts = definition.parts) => values.map((value, index) => (
    <Fragment key={index}>{index ? ` ${signs[operation]} ` : null}{showIn(value, parts)}</Fragment>
  ));

  const tap = (cell: number) => {
    if (popping || game.won) return;
    const at = link.indexOf(cell);
    if (at < 0 && !canJoinLink(link, cell)) {
      setNotice(t(link.length >= matchMaxLink ? copy.full : copy.notTouching));
      game.play("bounce", 0);
      return;
    }
    // Taking a tile out also takes out the tiles linked after it, so the link never breaks apart.
    setLink(at < 0 ? [...link, cell] : link.slice(0, at));
    setTried(null);
    setNotice(null);
    setFresh([]);
    if (at < 0) game.play("count", 0, link.length);
    else game.play("tick", 0, at, false);
  };

  const values = link.map((cell) => board[cell]);
  const match = async () => {
    const run = playback();
    const move: MatchLink = { values, operation: sign };
    const outcome = matchOutcome(round, move);
    const way = matchWay(round, move);
    const result = game.settle(move, outcome === "hit" ? way : null);
    const total = matchResult(move);
    setNotice(null);
    setTried({ outcome, repeated: result.repeated, gap: Math.abs(definition.target - total), result: total });
    if (outcome !== "hit") {
      setMisses(misses + 1);
      game.play("miss", 0);
      return;
    }
    if (!result.fresh) return game.play("happy", 0);
    game.play("gulp", 0);
    game.play("win", 0.2, result.roundDone);
    setPopping(true);
    await run.wait(300);
    setBoard(dropMatchTiles(round, board, link, [...ways, way], Math.random));
    setFresh(link.flatMap((cell) => Array.from({ length: Math.floor(cell / matchColumns) + 1 }, (_, row) => row * matchColumns + (cell % matchColumns))));
    setLink([]);
    setPopping(false);
  };

  const say: ReactNode[] = [];
  const choice = definition.operation === "either";
  const target = show(definition.target);
  if (finale) say.push(t(copy.finale));
  else if (notice) say.push(notice);
  else if (!tried) say.push(t(matchIntros[round]));
  else if (tried.outcome === "hit") {
    say.push(tried.repeated ? t(choice ? copy.repeatedSign : copy.repeated)
      : game.won ? fill(t(copy.win), { count: definition.ways, target })
        : choice ? t(copy.gulpSign) : fill(t(copy.gulp), { target }));
  } else {
    say.push(fill(t(copy.makes), { result: show(tried.result) }), fill(t(tried.outcome === "under" ? copy.under : copy.tooMuch), { gap: show(tried.gap) }), t(misses > 1 ? matchHints[round] : copy.fixLink));
  }

  const scene = finale ? (
    <div className={styles.sea}>
      <Whale happy>♥</Whale>
      <div className={styles.tiles}>
        {matchRounds.map(({ target: made, parts }, index) => (
          <span key={index} className={styles.tile} style={{ "--tile": colors[index] } as CSSProperties}>{parts ? made / parts : made}</span>
        ))}
      </div>
    </div>
  ) : (
    <div className={styles.sea}>
      <Whale happy={tried?.outcome === "hit"}>{definition.parts ? 1 : definition.target}</Whale>
      <div className={styles.tiles} role="group" aria-label={t(copy.board)}>
        {board.map((value, cell) => {
          const order = link.indexOf(cell);
          return (
            <button
              key={cell}
              type="button"
              className={cn(styles.tile, popping && order >= 0 && styles.popping, fresh.includes(cell) && styles.fresh)}
              style={{ "--tile": colors[definition.tiles.indexOf(value) % colors.length] } as CSSProperties}
              aria-pressed={order >= 0}
              aria-label={line(copy.tile, { value: spoken(value), row: Math.floor(cell / matchColumns) + 1, column: (cell % matchColumns) + 1 })}
              data-testid="match-tile"
              data-value={value}
              onClick={() => tap(cell)}
            >
              <span aria-hidden="true">{show(value)}</span>
              {order >= 0 ? <span className={styles.order} aria-hidden="true">{order + 1}</span> : null}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <GameFrame
      game={game}
      theme="match"
      title={copy.title}
      icon={<path d="M-13 2Q-13-9 0-9Q9-9 11-1L15-6V7L10 4Q7 10-1 10Q-12 10-13 2ZM-6-1v.1" />}
      goal={t(finale ? copy.finaleGoal : matchGoals[round])}
      wayLabel={(way) => way === "+" || way === "x" ? signs[way] : sentence(way.split(" ").map(Number), sign)}
      scene={scene}
      say={say}
      controls={
        <div className={cn(styles.box, styles.wide)} role="group" aria-label={t(copy.link)}>
          <span>{t(copy.link)}</span>
          {choice ? <Choices label={t(copy.sign)} value={sign} disabled={popping} options={[{ value: "+", label: t(copy.adding) }, { value: "x", label: t(copy.multiplying) }]} onChange={(next) => { setSign(next); setTried(null); game.play("tick", 0, 4, next === "x"); }} /> : null}
          <div className={styles.chain} data-testid="match-link" aria-live="polite">
            {link.length ? <span>{sentence(values, sign)}{link.length > 1 ? <> = {tried ? show(tried.result) : "?"}</> : null}</span> : <small>{t(copy.empty)}</small>}
          </div>
        </div>
      }
      go={{ label: copy.match, detail: link.length < 2 ? t(copy.needTwo) : line(copy.tiles, { count: link.length }), disabled: popping || link.length < 2, onGo: () => void match() }}
      grownUps={[copy.about, copy.tip]}
      describeMove={(move, logged) => {
        const parts = matchRounds[logged].parts;
        return move.values.map((value) => (parts ? simplest(value, parts).join("/") : value)).join(` ${signs[move.operation]} `);
      }}
    />
  );
}

function MatchBoard({ studentId }: { studentId: string | null }) {
  const game = useGame(rules, "street", studentId);
  return <MatchRoundView key={`${game.round}-${game.visit}`} game={game} />;
}

export function MathMatchQuestGame() {
  const studentId = useStudentId();
  return <MatchBoard key={studentId ?? "guest"} studentId={studentId} />;
}
