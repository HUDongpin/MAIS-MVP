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

/** `flight` is how far the net has flown from the boat (0) to the fish (1). */
type Cast = { flight: number; net: FishingNet; rowsFilled: number; outcome: FishingOutcome | null; repeated: boolean };

function Fish({ turned = false }: { turned?: boolean }) {
  return (
    <g transform={turned ? "scale(-1 1)" : undefined}>
      <path d="M-13 0C-8-10 8-11 15 0C8 11-8 10-13 0ZM-10 0L-20-8Q-17 0-20 8Z" fill="var(--fish)" stroke="#8f3f0c" strokeOpacity=".35" />
      <circle cx="7" cy="-3" r="2.2" fill="#33160a" />
    </g>
  );
}

function FishingScene({ fish, school, net, cast, finale, label }: { fish: number; school: readonly string[]; net: FishingNet; cast: Cast | null; finale: boolean; label: string }) {
  const { ref, width, height } = useSceneSize();
  const wide = width >= 640;
  const water = height * (wide ? 0.25 : 0.22);
  const depth = height - water;
  // The net is built beside the boat, and lands where the fish are.
  const boatSide = wide
    ? { x: 24, y: water + 30, w: width * 0.36 - 24, h: depth - 48 }
    : { x: 12, y: water + 20, w: width * 0.5 - 12, h: depth * 0.34 };
  const fishSide = wide
    ? { x: width * 0.4, y: water + 20, w: width * 0.6 - 56, h: depth - 36 }
    : { x: 12, y: water + depth * 0.34 + 32, w: width - 52, h: depth * 0.66 - 42 };
  const fit = (side: typeof boatSide, largest: number) => Math.min(largest, side.w / net.columns, side.h / net.rows);
  const packed = fit(boatSide, wide ? 30 : 22);
  const size = fit(fishSide, wide ? 46 : 32);
  // A phone is narrow, so the net lands on the right, away from the boat.
  const netX = fishSide.x + (fishSide.w - size * net.columns) / (wide ? 2 : 1);
  const netY = fishSide.y + (fishSide.h - size * net.rows) / 2;
  const boatX = finale ? width / 2 : boatSide.x + boatSide.w / 2;
  const boatScale = wide ? 1 : 0.72;

  const flight = cast?.flight ?? 0;
  const landed = flight === 1;
  const between = (from: number, to: number) => from + (to - from) * flight;
  const arc = Math.sin(Math.PI * flight);
  const flying = {
    x: between(boatX, netX + (size * net.columns) / 2),
    y: between(boatSide.y + (packed * net.rows) / 2, netY + (size * net.rows) / 2) - arc * height * 0.34,
    scale: between(packed / size, 1),
    turn: arc * -16
  };

  const holes = net.rows * net.columns;
  const caught = cast ? Math.min(fish, cast.rowsFilled * net.columns) : 0;
  // Once the net is down, fish with no hole dart away to the boat's side.
  const escaping = landed ? Math.max(0, fish - holes) : 0;
  // Before the throw the school swims in its round's own shape, one square per fish.
  const spots = school.flatMap((row, y) => [...row].flatMap((spot, x) => (spot === "#" ? [{ x, y }] : [])));
  const shapeIn = (side: typeof boatSide, largest: number) => {
    const room = side === fishSide && wide ? 34 : 0;
    const cell = Math.min(largest, side.w / school[0].length, (side.h - room) / school.length);
    const across = cell * school[0].length;
    return {
      x: side.x + (side.w - across) / (wide || side === boatSide ? 2 : 1),
      y: side.y + Math.max(room, (side.h - cell * school.length) / (side === boatSide ? 4 : 2)),
      across,
      cell
    };
  };
  const shape = shapeIn(fishSide, wide ? 40 : 24);
  const before = shapeIn(boatSide, wide ? 24 : 14);
  const squares = ({ x, y, cell }: typeof shape) => spots.map((spot) => (
    <rect key={`${spot.x},${spot.y}`} x={x + cell * spot.x} y={y + cell * spot.y} width={cell} height={cell} />
  ));
  const escapedAcross = Math.min(boatSide.w, wide ? 312 : 168);
  const escaped = { x: boatSide.x + (wide ? (boatSide.w - escapedAcross) / 2 : 0), y: boatSide.y + (wide ? 46 : 8) };
  const escapedGap = Math.min(wide ? 34 : 26, (boatSide.h - (wide ? 46 : 14)) / Math.max(1, Math.ceil(escaping / 6) - 1));

  const place = (index: number) => {
    if (index < caught) {
      return { x: netX + size * ((index % net.columns) + 0.5), y: netY + size * (Math.floor(index / net.columns) + 0.5), scale: Math.min(1, size / 40) };
    }
    if (index >= fish - escaping) {
      const late = index - (fish - escaping);
      const row = Math.floor(late / 6);
      return { x: escaped.x + (escapedAcross / 6) * ((late % 6) + 0.5) + (row % 2 ? 5 : -5), y: escaped.y + row * escapedGap, scale: wide ? 0.85 : 0.6 };
    }
    const { x, y, cell } = shape;
    return { x: x + cell * (spots[index].x + 0.5), y: y + cell * (spots[index].y + 0.5), scale: Math.min(0.85, cell / 40) };
  };
  const count = landed
    ? { fish: escaping, x: wide ? escaped.x + escapedAcross / 2 : escaped.x + escapedAcross + 10, y: escaped.y + (wide ? -26 : 6), anchor: wide ? "middle" : "start" } as const
    : { fish, x: wide ? shape.x + shape.across / 2 : shape.x - 12, y: wide ? shape.y - 12 : shape.y + shape.cell / 2 + 6, anchor: wide ? "middle" : "end" } as const;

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
      <g transform={`translate(${boatX} ${water}) scale(${boatScale})`}>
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
          {landed ? null : <g data-testid="fishing-school" fill="#fff" fillOpacity=".13">{squares(shape)}</g>}
          {cast?.outcome === "hit" ? <g data-testid="fishing-school-before" fill="#fff" fillOpacity=".13" stroke="#fff" strokeOpacity=".7" strokeDasharray="3 3">{squares(before)}</g> : null}
          {cast?.outcome === "empty-holes" ? Array.from({ length: holes - fish }, (_, index) => {
            const hole = fish + index;
            return <circle key={hole} data-testid="fishing-empty-hole" cx={netX + size * ((hole % net.columns) + 0.5)} cy={netY + size * (Math.floor(hole / net.columns) + 0.5)} r={size * 0.26} fill="none" stroke="#fff" strokeWidth="2.5" strokeDasharray="4 4" />;
          }) : null}
          {cast ? Array.from({ length: Math.min(cast.rowsFilled, Math.ceil(fish / net.columns)) }, (_, row) => (
            <text key={row} x={netX + size * net.columns + 8} y={netY + size * (row + 0.5) + 6} fill="#fff" fontSize={Math.min(18, size)}>{Math.min(fish, (row + 1) * net.columns)}</text>
          )) : null}
          {count.fish ? <text x={count.x} y={count.y} textAnchor={count.anchor} fill="#fff" fontSize={wide ? 26 : 18}>{count.fish}</text> : null}
          {Array.from({ length: fish }, (_, index) => {
            const { x, y, scale } = place(index);
            return (
              <g key={index} className={styles.glide} style={{ transform: `translate(${x}px, ${y}px) scale(${scale})` }} data-caught={index < caught}>
                <Fish turned={index >= caught} />
              </g>
            );
          })}
          <path d={`M${boatX + 40 * boatScale} ${water - 14}Q${(boatX + flying.x) / 2} ${Math.min(water, flying.y) - arc * 20} ${flying.x} ${flying.y - (size * net.rows * flying.scale) / 2}`} fill="none" stroke="var(--rope)" strokeWidth="2" />
          <g
            data-testid="fishing-net"
            data-at={landed ? "fish" : cast ? "air" : "boat"}
            transform={`translate(${flying.x} ${flying.y}) rotate(${flying.turn}) scale(${flying.scale}) translate(${(-size * net.columns) / 2} ${(-size * net.rows) / 2})`}
            stroke="var(--rope)" strokeWidth="2.5" fill="#fff" fillOpacity=".1"
          >
            {Array.from({ length: holes }, (_, hole) => (
              <rect key={hole} x={size * (hole % net.columns)} y={size * Math.floor(hole / net.columns)} width={size} height={size} vectorEffect="non-scaling-stroke" />
            ))}
          </g>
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
    const fly = (flight: number) => setCast({ flight, net, rowsFilled: 0, outcome: null, repeated: false });
    fly(0);
    game.play("whoosh", 0);
    await run.tween(750, fly);
    game.play("splash", 0, false);
    await run.wait(300);
    const rows = Math.min(net.rows, Math.ceil(definition.fish / net.columns));
    for (let row = 1; row <= rows; row += 1) {
      setCast({ flight: 1, net, rowsFilled: row, outcome: null, repeated: false });
      game.play("count", 0, row - 1);
      await run.wait(330);
    }
    await run.wait(250);
    const { fresh, repeated, roundDone } = game.settle(net, outcome === "hit" ? fishingWay(net) : null);
    rewards.clearNews();
    if (outcome === "hit") rewards.claim({ round, move: net });
    setCast({ flight: 1, net, rowsFilled: net.rows, outcome, repeated });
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
    if (cast.outcome === "hit" && !cast.repeated) say.push(line(copy.sameFish, { fish: definition.fish }));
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
      scene={<FishingScene fish={definition.fish} school={definition.school} net={net} cast={cast} finale={finale} label={finale ? t(copy.sceneFinale) : line(copy.scene, { fish: definition.fish, ...net })} />}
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
