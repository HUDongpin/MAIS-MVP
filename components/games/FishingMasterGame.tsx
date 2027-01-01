"use client";

import { useState, type ReactNode } from "react";
import { useSettings } from "@/components/providers/AppProviders";
import {
  fishingMaxColumns, fishingMaxRows, fishingOutcome, fishingRounds, fishingWay, isFishingNet, ropeAround,
  type FishingNet, type FishingOutcome
} from "@/lib/practiceGames/fishingMaster";
import { GameFrame, Stepper } from "./kit/GameFrame";
import type { GameRules } from "./kit/gameProgress";
import { RewardShelf } from "./kit/RewardShelf";
import { rewardCopy } from "./kit/rewardCopy";
import { useRewards, type Rewards } from "./kit/useRewards";
import styles from "./kit/gameKit.module.css";
import { fillText, type Blanks } from "./kit/gameText";
import { useGame, usePlayback, useSceneSize, useStudentId, type Game } from "./kit/useGame";
import { fishingCopy as copy, fishingGoals, fishingHints, fishingIntros, fishingWins } from "./practiceGameCopy";

const rules: GameRules<FishingNet> = { id: "fishing-master", ways: fishingRounds.map(({ ways }) => ways), isMove: isFishingNet };

type Cast = { net: FishingNet; rowsFilled: number; outcome: FishingOutcome | null; repeated: boolean };

function Fish({ turned = false }: { turned?: boolean }) {
  return (
    <g transform={turned ? "scale(-1 1)" : undefined}>
      <path d="M-13 0C-8-10 8-11 15 0C8 11-8 10-13 0ZM-10 0L-20-8Q-17 0-20 8Z" fill="var(--fish)" stroke="#8f3f0c" strokeOpacity=".35" />
      <circle cx="7" cy="-3" r="2.2" fill="#33160a" />
    </g>
  );
}

function FishingScene({ fish, net, cast, finale, label }: { fish: number; net: FishingNet; cast: Cast | null; finale: boolean; label: string }) {
  const { ref, width, height } = useSceneSize();
  const wide = width >= 640;
  const water = height * (wide ? 0.25 : 0.22);
  const area = wide
    ? { x: 28, y: water + 22, w: width * 0.58 - 60, h: height - water - 40 }
    : { x: 12, y: water + 14, w: width - 60, h: (height - water) * 0.62 };
  const size = Math.min(wide ? 46 : 32, area.w / net.columns, area.h / net.rows);
  const netX = area.x + (area.w - size * net.columns) / 2;
  const school = wide
    ? { x: width * 0.62, y: water + 62, w: width * 0.38 - 30, h: height - water - 100, columns: 6 }
    : { x: 20, y: area.y + area.h + 22, w: width - 40, h: height - area.y - area.h - 30, columns: 12 };
  const schoolRows = Math.ceil(fish / school.columns);
  const caught = cast ? Math.min(fish, cast.rowsFilled * net.columns) : 0;
  const holes = net.rows * net.columns;

  const place = (index: number) => {
    if (index < caught) {
      return { x: netX + size * ((index % net.columns) + 0.5), y: area.y + size * (Math.floor(index / net.columns) + 0.5), scale: Math.min(1, size / 40) };
    }
    const row = Math.floor(index / school.columns);
    return {
      x: school.x + (school.w / school.columns) * ((index % school.columns) + 0.5) + (row % 2 ? 5 : -5),
      y: school.y + (schoolRows > 1 ? (row / (schoolRows - 1)) * Math.min(school.h, schoolRows * 34) : 0),
      scale: wide ? 0.85 : 0.6
    };
  };

  const finaleNets = [[3, 4], [3, 6], [4, 7], [1, 11], [6, 6], [4, 6]];
  const perLine = wide ? 6 : 3;

  return (
    <svg ref={ref} className={styles.scene} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} data-testid="fishing-scene">
      <defs>
        <linearGradient id="fishing-sky" x2="0" y2="1"><stop stopColor="var(--head)" /><stop offset="1" stopColor="var(--sky2)" /></linearGradient>
        <linearGradient id="fishing-sea" x2="0" y2="1"><stop stopColor="var(--sea)" /><stop offset="1" stopColor="var(--sea2)" /></linearGradient>
      </defs>
      <rect width={width} height={water + 4} fill="url(#fishing-sky)" />
      <rect y={water} width={width} height={height - water} fill="url(#fishing-sea)" />
      <path d={`M${width * 0.7} ${water}L${width * 0.58} ${height}H${width * 0.78}L${width * 0.8} ${water}Z`} fill="#fff" opacity=".07" />
      <g transform={`translate(${finale ? width / 2 : netX + (size * net.columns) / 2} ${water}) scale(${wide ? 1 : 0.72})`}>
        <path d="M4-22V-84" stroke="var(--hull2)" strokeWidth="5" strokeLinecap="round" />
        <path d="M9-82Q50-62 46-28H9Z" fill="#fffaf0" /><path d="M-1-76Q-34-54-32-28H-1Z" fill="var(--go)" />
        <path d="M-64-20H68Q58 14 34 15H-34Q-56 12-64-20Z" fill="var(--hull)" /><path d="M-61-10H65L62-2H-58Z" fill="var(--hull2)" />
      </g>
      <path d={`M0 ${water + 6}q${width / 8} -7 ${width / 4} 0t${width / 4} 0t${width / 4} 0t${width / 4} 0v8H0Z`} fill="var(--sea)" opacity=".6" />

      {finale ? finaleNets.map(([rows, columns], index) => {
        const cell = wide ? Math.min(20, (width - 140) / 42) : Math.min(13, (width - 70) / 24);
        const line = Math.floor(index / perLine);
        const before = finaleNets.slice(line * perLine, index).reduce((total, [, c]) => total + c * cell + 22, 0);
        const total = finaleNets.slice(line * perLine, line * perLine + perLine).reduce((sum, [, c]) => sum + c * cell + 22, -22);
        const x = (width - total) / 2 + before;
        const y = water + (wide ? 50 : 20 + line * ((height - water) / 2 - 6));
        return (
          <g key={index}>
            {Array.from({ length: rows * columns }, (_, hole) => (
              <rect key={hole} x={x + (hole % columns) * cell} y={y + Math.floor(hole / columns) * cell} width={cell} height={cell} fill="var(--fish)" stroke="var(--rope)" strokeWidth="1.5" />
            ))}
            <text x={x + (columns * cell) / 2} y={y + rows * cell + (wide ? 22 : 17)} textAnchor="middle" fill="#fff" fontSize="17">{rows * columns}</text>
          </g>
        );
      }) : (
        <>
          <g stroke="var(--rope)" strokeWidth="2.5" fill="#fff" fillOpacity=".1">
            {Array.from({ length: holes }, (_, hole) => (
              <rect key={hole} x={netX + size * (hole % net.columns)} y={area.y + size * Math.floor(hole / net.columns)} width={size} height={size} />
            ))}
          </g>
          {cast?.outcome === "empty-holes" ? Array.from({ length: holes - fish }, (_, index) => {
            const hole = fish + index;
            return <circle key={hole} data-testid="fishing-empty-hole" cx={netX + size * ((hole % net.columns) + 0.5)} cy={area.y + size * (Math.floor(hole / net.columns) + 0.5)} r={size * 0.26} fill="none" stroke="#fff" strokeWidth="2.5" strokeDasharray="4 4" />;
          }) : null}
          {cast ? Array.from({ length: Math.min(cast.rowsFilled, Math.ceil(fish / net.columns)) }, (_, row) => (
            <text key={row} x={netX + size * net.columns + 8} y={area.y + size * (row + 0.5) + 6} fill="#fff" fontSize={Math.min(18, size)}>{Math.min(fish, (row + 1) * net.columns)}</text>
          )) : null}
          {caught < fish ? (
            <text x={wide ? school.x + school.w / 2 : width - 16} y={wide ? school.y - 26 : school.y - 14} textAnchor={wide ? "middle" : "end"} fill="#fff" fontSize={wide ? 26 : 18}>{fish - caught}</text>
          ) : null}
          {Array.from({ length: fish }, (_, index) => {
            const { x, y, scale } = place(index);
            return (
              <g key={index} className={styles.glide} style={{ transform: `translate(${x}px, ${y}px) scale(${scale})` }} data-caught={index < caught}>
                <Fish turned={index >= caught} />
              </g>
            );
          })}
        </>
      )}
    </svg>
  );
}

function FishingRoundView({ game, rewards }: { game: Game<FishingNet>; rewards: Rewards }) {
  const { t } = useSettings();
  const { round, finale } = game;
  const definition = fishingRounds[round];
  const [net, setNet] = useState<FishingNet>({ rows: definition.rows ?? 1, columns: 1 });
  const [cast, setCast] = useState<Cast | null>(null);
  const [misses, setMisses] = useState(0);
  const playback = usePlayback();
  const busy = cast !== null && cast.outcome === null;
  const line = (template: Parameters<typeof t>[0], values: Blanks = {}) => fillText(t(template), { ...values });

  const change = (field: keyof FishingNet) => (value: number) => {
    setNet({ ...net, [field]: value });
    setCast(null);
    game.play("tick", 0, value - 1, value > net[field]);
  };

  const throwNet = async () => {
    const run = playback();
    const outcome = fishingOutcome(round, net);
    setCast({ net, rowsFilled: 0, outcome: null, repeated: false });
    game.play("whoosh", 0);
    await run.wait(350);
    game.play("splash", 0, false);
    const rows = Math.min(net.rows, Math.ceil(definition.fish / net.columns));
    for (let row = 1; row <= rows; row += 1) {
      setCast({ net, rowsFilled: row, outcome: null, repeated: false });
      game.play("count", 0, row - 1);
      await run.wait(330);
    }
    await run.wait(250);
    const { fresh, repeated, roundDone } = game.settle(net, outcome === "hit" ? fishingWay(net) : null);
    rewards.clearNews();
    if (outcome === "hit") rewards.claim({ round, move: net });
    setCast({ net, rowsFilled: net.rows, outcome, repeated });
    if (outcome !== "hit") {
      setMisses(misses + 1);
      game.play("miss", 0);
    } else if (fresh) game.play("win", 0, roundDone);
    else game.play("happy", 0);
  };

  const say: ReactNode[] = [];
  const holes = net.rows * net.columns;
  if (finale) say.push(t(copy.finale));
  else if (!cast) say.push(t(fishingIntros[round]));
  else if (cast.outcome) {
    say.push(line(net.rows === 1 ? copy.holdsOne : copy.holds, { ...net, holes }));
    if (cast.outcome === "left-over") say.push(line(definition.fish - holes === 1 ? copy.leftOne : copy.left, { left: definition.fish - holes }));
    if (cast.outcome === "empty-holes") say.push(line(holes - definition.fish === 1 ? copy.emptyOne : copy.empty, { empty: holes - definition.fish }));
    if (cast.outcome === "not-square") say.push(t(copy.notSquare));
    if (cast.outcome === "wrong-rope") say.push(line(ropeAround(net) > definition.rope! ? copy.ropeLong : copy.ropeShort, { ...net, rope: ropeAround(net), have: definition.rope! }));
    if (cast.outcome === "hit") say.push(t(cast.repeated ? copy.repeated : game.won ? fishingWins[round] : copy.oneMore));
    else if (misses > 1) say.push(t(fishingHints[round]));
  }

  return (
    <GameFrame
      game={game}
      theme="fishing"
      title={copy.title}
      icon={<path d="M-12 0C-7-9 7-10 14 0C7 10-7 9-12 0ZM-9 0L-16-7V7Z" />}
      goal={t(finale ? copy.finaleGoal : fishingGoals[round])}
      wayLabel={(way) => way.replace("x", " × ")}
      scene={<FishingScene fish={definition.fish} net={net} cast={cast} finale={finale} label={finale ? t(copy.sceneFinale) : line(copy.scene, { fish: definition.fish, ...net })} />}
      say={say}
      controls={<>
        <Stepper name="rows" label={t(copy.rows)} unit={definition.rows ? t(copy.rowsFixed) : undefined} value={net.rows} min={definition.rows ?? 1} max={definition.rows ?? fishingMaxRows} disabled={busy} less={t(copy.fewerRows)} more={t(copy.moreRows)} onChange={change("rows")} />
        <Stepper name="columns" label={t(copy.columns)} value={net.columns} min={1} max={fishingMaxColumns} disabled={busy} less={t(copy.fewerColumns)} more={t(copy.moreColumns)} onChange={change("columns")} />
      </>}
      go={{ label: copy.cast, detail: line(net.rows === 1 ? copy.detailOne : copy.detail, { ...net }), disabled: busy, onGo: () => void throwNet() }}
      grownUps={[copy.about, rewardCopy.aboutFishing, copy.tip]}
      rewards={<RewardShelf rewards={rewards} />}
      describeMove={(move) => line(move.rows === 1 ? copy.detailOne : copy.detail, { ...move })}
    />
  );
}

function FishingBoard({ studentId }: { studentId: string | null }) {
  const game = useGame(rules, "sea", studentId);
  const rewards = useRewards("fishing-master", studentId);
  return <FishingRoundView key={`${game.round}-${game.visit}`} game={game} rewards={rewards} />;
}

export function FishingMasterGame() {
  const studentId = useStudentId();
  return <FishingBoard key={studentId ?? "guest"} studentId={studentId} />;
}
