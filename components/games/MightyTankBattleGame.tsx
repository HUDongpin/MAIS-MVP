"use client";

import { useState, type ReactNode } from "react";
import { useSettings } from "@/components/providers/AppProviders";
import {
  isTankTurn, tankMaxTurnFor, tankOutcome, tankRobots, tankRobotsHit, tankRounds, tankShots, tankStep, tankWay,
  type TankOutcome, type TankTurn
} from "@/lib/practiceGames/tankBattle";
import { Choices, GameFrame, Stepper } from "./kit/GameFrame";
import type { GameRules } from "./kit/gameProgress";
import styles from "./kit/gameKit.module.css";
import { fillText, type Blanks } from "./kit/gameText";
import { useGame, usePlayback, useSceneSize, useStudentId, type Game } from "./kit/useGame";
import { tankCopy as copy, tankGoals, tankHints, tankIntros, tankWins } from "./practiceGameCopy";

const rules: GameRules<TankTurn> = { id: "mighty-tank-battle", ways: tankRounds.map(({ ways }) => ways), isMove: isTankTurn };

/** What the scene shows while, and after, the tank fires. Before that, the turret follows the chosen turn. */
type Shot = {
  /** Degrees turned so far, counted along the turn. */
  turned: number;
  /** A paint ball on its way: its angle, and how far it has flown from 0 to 1. */
  ball: { angle: number; distance: number } | null;
  splats: number[];
  outcome: TankOutcome | null;
  repeated: boolean;
};

const radians = (degrees: number) => (degrees * Math.PI) / 180;

function Robot({ painted }: { painted: boolean }) {
  return (
    <>
      <path d="M0-17V-25" stroke="#5b6672" strokeWidth="3" /><circle cy="-26" r="3.5" fill="var(--go)" />
      <rect x="-15" y="-18" width="30" height="21" rx="6" fill="#dfe6ec" stroke="#5b6672" strokeWidth="2" />
      <rect x="-11" y="5" width="22" height="13" rx="4" fill="#b9c5cf" stroke="#5b6672" strokeWidth="2" />
      {painted ? (
        <>
          <path d="M-19-9Q-22-21-9-20Q-3-28 5-20Q19-22 17-9Q25 0 13 4Q10 14 1 7Q-9 13-12 3Q-24 0-19-9Z" fill="var(--paint)" />
          <path d="M-9-8q3.500-5 7 0M2-8q3.500-5 7 0M-6-2Q0 5 6-2" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
        </>
      ) : (
        <><circle cx="-6" cy="-8" r="3" fill="#26361a" /><circle cx="6" cy="-8" r="3" fill="#26361a" /></>
      )}
    </>
  );
}

const splatPath = "M-10-3Q-13-11-5-10Q0-16 5-10Q13-11 10-3Q15 3 7 5Q4 12-2 7Q-10 10-9 3Q-16 1-10-3Z";

function TankScene({ round, turn, shot, finale, label }: { round: number; turn: TankTurn; shot: Shot | null; finale: boolean; label: string }) {
  const { ref, width, height } = useSceneSize();
  const definition = tankRounds[finale ? 5 : round];
  const full = Boolean(definition.bothDirections || definition.robots);
  const small = width < 500;
  const radius = full ? Math.min(width / 2 - 44, height / 2 - 42) : Math.min(width / 2 - 48, height - 104);
  const tight = radius < 110;
  const centerX = width / 2;
  const centerY = full ? height / 2 : Math.min(height - 46, (height + radius) / 2 + 6);
  const at = (angle: number, distance: number) => ({
    x: centerX + Math.cos(radians(angle)) * distance,
    y: centerY - Math.sin(radians(angle)) * distance
  });
  const ray = (angle: number, from: number, to: number) => {
    const a = at(angle, from);
    const b = at(angle, to);
    return `M${a.x} ${a.y}L${b.x} ${b.y}`;
  };
  /** An arc that turns left from one angle by a signed number of degrees. Short pieces avoid flips past 180°. */
  const arc = (from: number, sweep: number, distance: number) => {
    const pieces = Math.max(1, Math.ceil(Math.abs(sweep) / 6));
    return `M${Array.from({ length: pieces + 1 }, (_, index) => {
      const { x, y } = at(from + (sweep * index) / pieces, distance);
      return `${x.toFixed(1)} ${y.toFixed(1)}`;
    }).join("L")}`;
  };

  const swept = finale ? 0 : (turn.direction === "right" ? -1 : 1) * (shot?.turned ?? turn.degrees);
  const turret = definition.start + swept;
  const hit = new Set(finale ? tankRobots(5) : shot?.splats ?? []);
  const fog = definition.fogAngle !== undefined && shot?.outcome !== "hit" && !finale;
  const ball = shot?.ball ? at(shot.ball.angle, 34 + shot.ball.distance * (radius - 34)) : null;
  const robots = tankRobots(finale ? 5 : round);
  const halfway = at(definition.start + swept / 2, radius * 0.56);

  return (
    <svg ref={ref} className={styles.scene} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} data-testid="tank-scene" data-turret={Math.round(turret)}>
      <rect width={width} height={height} fill="var(--field)" />
      {Array.from({ length: Math.ceil(width / 80) }, (_, index) => <rect key={index} x={index * 80} width="40" height={height} fill="var(--field2)" opacity=".35" />)}
      <path
        d={full ? `${arc(0, 360, radius + 24)}Z` : `${arc(0, 180, radius + 24)}Z`}
        fill="var(--card)" opacity=".62"
      />
      <path d={arc(0, full ? 360 : 180, radius - 22)} fill="none" stroke="var(--line)" strokeWidth="2.5" />
      {definition.fogAngle !== undefined ? null : Array.from({ length: full ? 36 : 19 }, (_, index) => index * 10).map((angle) => (
        <path key={angle} d={ray(angle, radius - 22, radius - (angle % 90 ? (angle % 30 ? 32 : 37) : 46))} stroke="var(--line)" strokeWidth={angle % 90 ? 2 : 4} strokeLinecap="round" />
      ))}
      {definition.fogAngle !== undefined || finale ? null : (full ? [0, 90, 180, 270] : [0, 90, 180]).map((angle) => {
        const { x, y } = at(angle, radius - (tight ? 56 : angle % 180 ? 64 : 72));
        return <text key={angle} x={x} y={y + 6} textAnchor="middle" fill="var(--line)" fontSize={tight ? 12 : small ? 14 : 18}>{angle}°</text>;
      })}
      {definition.fogAngle !== undefined && !finale ? (
        <>
          <path d={ray(0, 30, radius + 16) + ray(180, 30, radius + 16)} stroke="var(--line)" strokeWidth="3" strokeDasharray="8 7" />
          <path d={ray(definition.target, 34, radius - 24)} stroke="var(--line)" strokeWidth="2.5" strokeDasharray="3 6" />
          <path d={arc(definition.target, definition.fogAngle, radius * 0.4)} fill="none" stroke="var(--go)" strokeWidth="5" />
          <text x={at(180 - definition.fogAngle / 2, radius * 0.56).x} y={at(180 - definition.fogAngle / 2, radius * 0.56).y + 6} textAnchor="middle" fill="var(--line)" fontSize="20">{definition.fogAngle}°</text>
        </>
      ) : null}
      {definition.start ? (
        <>
          <path d={ray(definition.start, 34, radius - 24)} stroke="var(--line)" strokeWidth="2.5" strokeDasharray="3 6" />
          <text x={at(definition.start, radius + 6).x} y={at(definition.start, radius + 6).y + 6} textAnchor="middle" fill="var(--line)" fontSize="18">{definition.start}°</text>
        </>
      ) : null}

      {!finale ? (
        <>
          <path d={arc(definition.start, swept, radius * 0.46)} fill="none" stroke="var(--paint)" strokeWidth="5" strokeLinecap="round" />
          {shot?.outcome && !definition.robots ? (
            <g transform={`translate(${halfway.x} ${halfway.y})`}>
              <rect x="-27" y="-15" width="54" height="29" rx="10" fill="var(--card)" stroke="var(--paint)" strokeWidth="2" />
              <text y="6" textAnchor="middle" fill="var(--ink)" fontSize="18">{turn.degrees}°</text>
            </g>
          ) : null}
        </>
      ) : null}
      {(shot?.splats ?? []).filter((angle) => !robots.includes(angle)).map((angle, index) => {
        const { x, y } = at(angle, radius);
        return <path key={index} d={splatPath} transform={`translate(${x} ${y})`} fill="var(--paint)" data-testid="tank-splat" />;
      })}
      {robots.map((angle) => {
        const { x, y } = at(angle, radius);
        return (
          <g key={angle} transform={`translate(${x} ${y + 3}) scale(${small ? 0.8 : 1})`} data-testid="tank-robot" data-painted={hit.has(angle)}>
            <Robot painted={hit.has(angle)} />
          </g>
        );
      })}
      {fog ? (
        <g fill="#fff" opacity=".55">
          {[20, 52, 85, 112].map((angle) => {
            const { x, y } = at(angle, radius * 0.86);
            return <path key={angle} d="M-46 12Q-58-8-36-13Q-28-34-4-25Q16-38 28-18Q54-18 48 4Q46 16 30 14H-34Z" transform={`translate(${x} ${y}) scale(${small ? 0.75 : 1.15})`} />;
          })}
        </g>
      ) : null}
      <g transform={`translate(${centerX} ${centerY}) scale(${tight ? 0.58 : small ? 0.82 : 1})`}>
        <rect x="-31" y="-25" width="62" height="11" rx="5" fill="var(--tank2)" /><rect x="-31" y="14" width="62" height="11" rx="5" fill="var(--tank2)" />
        <path d="M-22-25v11M-8-25v11M6-25v11M20-25v11M-22 14v11M-8 14v11M6 14v11M20 14v11" stroke="var(--tank)" strokeWidth="2" />
        <rect x="-26" y="-18" width="52" height="36" rx="10" fill="var(--tank)" />
        <g transform={`rotate(${-turret})`}>
          <rect x="6" y="-6" width="36" height="12" rx="5" fill="var(--tank2)" /><rect x="36" y="-8" width="9" height="16" rx="3" fill="var(--paint)" />
          <circle r="15" fill="var(--tank2)" />
        </g>
        <circle r="8" fill="var(--paint)" />
      </g>
      {ball ? <circle cx={ball.x} cy={ball.y} r="9" fill="var(--paint)" /> : null}
    </svg>
  );
}

function TankRoundView({ game }: { game: Game<TankTurn> }) {
  const { t } = useSettings();
  const { round, finale } = game;
  const definition = tankRounds[round];
  const [turn, setTurn] = useState<TankTurn>({ degrees: tankStep, direction: "left" });
  const [shot, setShot] = useState<Shot | null>(null);
  const [misses, setMisses] = useState(0);
  const playback = usePlayback();
  const busy = shot !== null && shot.outcome === null;
  const line = (template: Parameters<typeof t>[0], values: Blanks = {}) => fillText(t(template), values);

  const change = (next: TankTurn) => {
    setTurn(next);
    setShot(null);
    game.play("tick", 0, Math.round(next.degrees / 30), next.degrees >= turn.degrees);
  };

  const fire = async () => {
    const run = playback();
    const shots = tankShots(round, turn);
    const splats: number[] = [];
    const painted = tankRobots(round);
    let last: Shot = { turned: turn.degrees, ball: null, splats, outcome: null, repeated: false };
    const show = (change: Partial<Shot>) => setShot(last = { ...last, ...change });
    show({});
    for (const [index, angle] of shots.entries()) {
      const from = index * turn.degrees;
      // The turret is already aimed for the first shot. Only the repeats still have to turn.
      if (index) await run.tween(330, (progress) => show({ turned: from + turn.degrees * progress }));
      game.play("whoosh", 0);
      await run.tween(shots.length > 1 ? 150 : 320, (progress) => show({ ball: { angle, distance: progress } }));
      const first = !splats.includes(angle);
      splats.push(angle);
      show({ ball: null, splats: [...splats] });
      if (painted.includes(angle) && first) game.play("count", 0, splats.length);
      else game.play("splash", 0, false);
    }
    await run.wait(250);
    const outcome = tankOutcome(round, turn);
    const { fresh, repeated, roundDone } = game.settle(turn, outcome === "hit" ? tankWay(turn, round) : null);
    show({ outcome, repeated });
    if (outcome !== "hit") {
      setMisses(misses + 1);
      game.play("miss", 0);
    } else if (fresh) game.play("win", 0, roundDone);
    else game.play("happy", 0);
  };

  const describe = ({ degrees, direction }: TankTurn, at: number) => tankRounds[at].robots
    ? line(copy.detailRepeat, { degrees, robots: tankRounds[at].robots! })
    : line(direction === "left" ? copy.detailLeft : copy.detailRight, { degrees });

  const say: ReactNode[] = [];
  if (finale) say.push(t(copy.finale));
  else if (!shot) say.push(t(tankIntros[round]));
  else if (shot.outcome) {
    const { outcome } = shot;
    if (outcome === "missed-some") say.push(line(copy.some, { degrees: turn.degrees, hit: tankRobotsHit(round, turn).length }));
    else if (outcome !== "hit") {
      say.push(line(copy.pointsAt, { angle: tankShots(round, turn)[0] }), t(outcome === "before" ? copy.before : copy.past));
    } else if (shot.repeated) say.push(t(definition.robots ? copy.repeated : copy.repeatedWay));
    else say.push(t(game.won ? tankWins[round] : definition.robots ? copy.oneMoreTurn : copy.oneMoreWay));
    if (outcome !== "hit" && misses > 1) say.push(t(tankHints[round]));
  }

  const sceneLabel = definition.robots || finale ? t(copy.sceneRobots)
    : definition.fogAngle ? line(copy.sceneFog, { fog: definition.fogAngle })
      : game.won ? line(copy.scene, { start: definition.start, target: definition.target })
        : line(copy.sceneUnread, { start: definition.start, marks: definition.target / 10 });

  return (
    <GameFrame
      game={game}
      theme="tank"
      title={copy.title}
      icon={<><path d="M-9-13H9V2H-9ZM-6 5H6V13H-6Z" /><path d="M-3.500-7v2M3.500-7v2" /></>}
      goal={t(finale ? copy.finaleGoal : tankGoals[round])}
      wayLabel={(way) => {
        const [direction, degrees] = way.split(":");
        return degrees ? `${t(direction === "left" ? copy.left : copy.right)} ${degrees}°` : `${way}°`;
      }}
      scene={<TankScene round={round} turn={turn} shot={shot} finale={finale} label={sceneLabel} />}
      say={say}
      controls={
        <Stepper name="turn" label={t(copy.turn)} value={turn.degrees} shown={`${turn.degrees}°`} min={tankStep} max={tankMaxTurnFor(round)} step={tankStep} slider disabled={busy} less={t(copy.less)} more={t(copy.more)} onChange={(degrees) => change({ ...turn, degrees })}>
          {definition.bothDirections ? (
            <Choices label={t(copy.direction)} value={turn.direction} disabled={busy} options={[{ value: "left", label: t(copy.left) }, { value: "right", label: t(copy.right) }]} onChange={(direction) => change({ ...turn, direction })} />
          ) : null}
        </Stepper>
      }
      go={{ label: copy.fire, detail: describe(turn, round), disabled: busy, onGo: () => void fire() }}
      grownUps={[copy.about, copy.tip]}
      describeMove={describe}
    />
  );
}

function TankBoard({ studentId }: { studentId: string | null }) {
  const game = useGame(rules, "street", studentId);
  return <TankRoundView key={`${game.round}-${game.visit}`} game={game} />;
}

export function MightyTankBattleGame() {
  const studentId = useStudentId();
  return <TankBoard key={studentId ?? "guest"} studentId={studentId} />;
}
