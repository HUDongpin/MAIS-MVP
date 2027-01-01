"use client";

import { useState, type ReactNode } from "react";
import { useSettings } from "@/components/providers/AppProviders";
import {
  islandOutcome, islandRounds, islandWay, isIslandSpot,
  type IslandOutcome, type IslandSpot
} from "@/lib/practiceGames/adventureIsland";
import { GameFrame, Stepper } from "./kit/GameFrame";
import type { GameRules } from "./kit/gameProgress";
import { RewardShelf } from "./kit/RewardShelf";
import { rewardCopy } from "./kit/rewardCopy";
import { useRewards, type Rewards } from "./kit/useRewards";
import styles from "./kit/gameKit.module.css";
import { fillText, signed, type Blanks } from "./kit/gameText";
import { useGame, usePlayback, useSceneSize, useStudentId, type Game } from "./kit/useGame";
import { islandCopy as copy, islandGoals, islandHints, islandIntros, islandWins } from "./practiceGameCopy";

const rules: GameRules<IslandSpot> = { id: "adventure-island", ways: islandRounds.map(({ treasures }) => treasures.length), isMove: isIslandSpot };
const camp: IslandSpot = { x: 0, y: 0 };

type Dig = {
  spot: IslandSpot;
  /** How many steps of the walk are done, across first. */
  walked: number;
  outcome: IslandOutcome | null;
  repeated: boolean;
};

const spotText = ({ x, y }: IslandSpot) => `(${signed(x)}, ${signed(y)})`;

/** Where the explorer is after some steps of a walk, across first. */
function along({ x, y }: IslandSpot, steps: number): IslandSpot {
  const across = Math.min(Math.abs(x), steps);
  return { x: Math.sign(x) * across, y: Math.sign(y) * Math.max(0, Math.min(Math.abs(y), steps - across)) };
}

const Explorer = () => (
  <>
    <ellipse cy="17" rx="13" ry="4" fill="#000" opacity=".2" />
    <path d="M-10 16Q-13-3 0-3Q13-3 10 16Z" fill="#c73d22" /><path d="M-5 16V8M5 16V8" stroke="#6b2013" strokeWidth="2" />
    <circle cy="-9" r="10" fill="#f3b27a" /><circle cx="-3.500" cy="-8" r="1.700" fill="#33291a" /><circle cx="3.500" cy="-8" r="1.700" fill="#33291a" />
    <path d="M-3-4Q0-1.500 3-4" stroke="#33291a" strokeWidth="1.600" fill="none" strokeLinecap="round" />
    <path d="M-15-13H15Q9-17 8-17Q7-25 0-25Q-7-25-8-17Q-9-17-15-13Z" fill="#7a5a2a" />
  </>
);
const Chest = () => (
  <>
    <path d="M-13-2Q-13-13 0-13Q13-13 13-2Z" fill="#9a5b22" stroke="#4f2b0c" strokeWidth="2" transform="rotate(-16 -13 -2)" />
    <ellipse cy="-2" rx="11" ry="4.500" fill="#ffd84d" /><circle cx="-4" cy="-5" r="3" fill="#ffe98a" /><circle cx="4" cy="-5" r="3" fill="#ffc928" />
    <rect x="-13" y="-1" width="26" height="13" rx="2" fill="#b56d2b" stroke="#4f2b0c" strokeWidth="2" /><rect x="-3" y="-1" width="6" height="7" fill="#ffd84d" />
  </>
);
const Palm = () => (
  <>
    <path d="M-2 14Q2 0-1-9" stroke="#8a5a2b" strokeWidth="5" fill="none" strokeLinecap="round" />
    <path d="M-1-9Q-12-20-20-8Q-10-12-1-9ZM-1-9Q-10-25 1-26Q1-16-1-9ZM-1-9Q10-22 19-10Q8-13-1-9ZM-1-9Q-13-7-14 3Q-8-4-1-9ZM-1-9Q11-7 13 3Q7-4-1-9Z" fill="#2f8f46" stroke="#1d6a31" strokeWidth="1" />
  </>
);
const Totem = () => (
  <>
    <path d="M-20-9L-10-4V3L-20-1ZM20-9L10-4V3L20-1Z" fill="#e0a02c" stroke="#5c2a10" strokeWidth="1.5" />
    <rect x="-10" y="-23" width="20" height="38" rx="5" fill="#b5572a" stroke="#5c2a10" strokeWidth="2" />
    <circle cx="-4" cy="-14" r="3.200" fill="#fff" /><circle cx="4" cy="-14" r="3.200" fill="#fff" /><circle cx="-4" cy="-14" r="1.500" fill="#33160a" /><circle cx="4" cy="-14" r="1.500" fill="#33160a" />
    <path d="M-5-5H5M-5 4H5M-5 9H5" stroke="#ffd84d" strokeWidth="3" strokeLinecap="round" />
  </>
);

function IslandScene({ round, dig, holes, found, finale, label }: {
  round: number; dig: Dig | null; holes: IslandSpot[]; found: string[]; finale: boolean; label: string;
}) {
  const { ref, width, height } = useSceneSize();
  const { map, clue, treasures, landmarks } = finale ? { ...islandRounds[3], clue: "numbers", landmarks: [], map: { left: -6, right: 6, down: -3, up: 6 } } : islandRounds[round];
  const columns = map.right - map.left;
  const rows = map.up - map.down;
  const unit = Math.min((width - 62) / columns, (height - 62) / rows, 58);
  const x0 = (width - unit * columns) / 2 - map.left * unit + (map.left === 0 ? 6 : 0);
  const y0 = (height + unit * rows) / 2 + map.down * unit - (map.down === 0 ? 4 : 0);
  const at = ({ x, y }: IslandSpot) => ({ x: x0 + x * unit, y: y0 - y * unit });
  const scale = Math.max(0.62, Math.min(1, unit / 44));
  const put = (spot: IslandSpot, size = scale) => `translate(${at(spot).x} ${at(spot).y}) scale(${size})`;
  const left = at({ x: map.left, y: 0 }).x;
  const right = at({ x: map.right, y: 0 }).x;
  const top = at({ x: 0, y: map.up }).y;
  const bottom = at({ x: 0, y: map.down }).y;
  const edge = 25;
  const walker = dig ? along(dig.spot, dig.walked) : camp;
  const turn = dig ? along(dig.spot, Math.min(dig.walked, Math.abs(dig.spot.x))) : camp;
  const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => from + index);
  const chests = finale ? islandRounds.flatMap((definition) => definition.treasures) : treasures.filter((spot) => found.includes(islandWay(spot)));
  const label0 = { fill: "var(--line)", fontSize: unit < 30 ? 12 : 15, textAnchor: "middle" as const };

  return (
    <svg ref={ref} className={styles.scene} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} data-testid="island-scene">
      <rect width={width} height={height} fill="var(--water)" />
      <path d={range(0, Math.ceil(width / 90)).flatMap((column) => range(0, 4).map((row) => `M${column * 90 + (row % 2) * 45 - 20} ${18 + row * (height / 4.6)}q9-7 18 0t18 0`)).join("")} fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="2.5" strokeLinecap="round" />
      <rect x={left - edge - 4} y={top - edge - 2} width={right - left + 2 * edge + 8} height={bottom - top + 2 * edge + 4} rx="44" fill="var(--sand)" stroke="var(--water2)" strokeWidth="4" />
      <rect x={left} y={top} width={right - left} height={bottom - top} rx="20" fill="var(--grass)" />
      <path d={range(map.left, map.right).map((x) => `M${at({ x, y: 0 }).x} ${top}V${bottom}`).join("") + range(map.down, map.up).map((y) => `M${left} ${at({ x: 0, y }).y}H${right}`).join("")} stroke="var(--line)" strokeOpacity=".32" strokeWidth="1.5" />
      {clue === "mirror" ? <path d={`M${x0} ${top - edge}V${bottom + edge}`} stroke="var(--water)" strokeWidth={Math.min(20, unit * 0.5)} /> : null}
      <path d={`M${left} ${y0}H${right}M${x0} ${top}V${bottom}`} stroke={clue === "mirror" ? "var(--water2)" : "var(--line)"} strokeWidth="3" strokeLinecap="round" />
      {range(map.left, map.right).map((x) => x || map.left === 0 ? <text key={`x${x}`} x={at({ x, y: 0 }).x} y={y0 + 17} {...label0}>{signed(x)}</text> : null)}
      {range(map.down, map.up).map((y) => y ? <text key={`y${y}`} x={x0 - 12} y={at({ x: 0, y }).y + 5} {...label0}>{signed(y)}</text> : null)}

      {clue === "shown" && !chests.length ? <path d="M-11-11L11 11M11-11L-11 11" transform={put(treasures[0])} stroke="var(--go)" strokeWidth="7" strokeLinecap="round" /> : null}
      <g transform={put(camp, scale * 0.9)}><path d="M-19 11L0-19L19 11Z" fill="#fff6dc" stroke="#7a5a2a" strokeWidth="2.500" strokeLinejoin="round" /><path d="M-6 11L0-4L6 11Z" fill="#7a5a2a" /></g>
      {landmarks.map((spot, index) => <g key={index} transform={put(spot)}>{clue === "halfway" ? <Palm /> : <Totem />}</g>)}
      {holes.map((spot, index) => (
        <ellipse key={index} data-testid="island-hole" cx={at(spot).x} cy={at(spot).y} rx={11 * scale} ry={7 * scale} fill="#5a3b18" stroke="#3b2409" strokeWidth="1.5" />
      ))}
      {chests.map((spot) => (
        <g key={islandWay(spot)} data-testid="island-chest" transform={put(spot, finale ? scale * 0.8 : scale * 1.1)}><Chest /></g>
      ))}
      {finale ? chests.map((spot) => {
        // Two chests can sit side by side, so their labels take turns above and below.
        const { x, y } = at(spot);
        const above = spot.x % 2 === 0;
        return <text key={islandWay(spot)} x={x} y={above ? y - 15 : y + 25} {...label0} fill="var(--ink)">{spotText(spot)}</text>;
      }) : (
        <>
          {dig ? <path d={`M${at(camp).x} ${at(camp).y}L${at(turn).x} ${at(turn).y}L${at(walker).x} ${at(walker).y}`} fill="none" stroke="var(--trail)" strokeWidth="4" strokeDasharray="2 8" strokeLinecap="round" /> : null}
          <g transform={`translate(${at(walker).x + (dig?.outcome ? 17 * scale : 0)} ${at(walker).y - 8 * scale}) scale(${scale})`} data-testid="island-explorer" data-spot={islandWay(walker)}><Explorer /></g>
          {dig?.outcome && dig.outcome !== "hit" ? (
            <g transform={`translate(${Math.min(width - 42, Math.max(42, at(dig.spot).x))} ${at(dig.spot).y - 50 * scale})`}>
              <path d="M-32-17H32q7 0 7 7V4q0 7-7 7H6L0 18L-6 11H-32q-7 0-7-7V-10q0-7 7-7Z" fill="var(--card)" stroke="var(--ink)" strokeWidth="1.5" />
              <text y="3" textAnchor="middle" fill="var(--ink)" fontSize="16">{spotText(dig.spot)}</text>
            </g>
          ) : null}
        </>
      )}
    </svg>
  );
}

function IslandRoundView({ game, rewards }: { game: Game<IslandSpot>; rewards: Rewards }) {
  const { t } = useSettings();
  const { round, finale } = game;
  const definition = islandRounds[round];
  const { map, clue, landmarks, treasures } = definition;
  const [spot, setSpot] = useState<IslandSpot>(camp);
  const [dig, setDig] = useState<Dig | null>(null);
  const [holes, setHoles] = useState<IslandSpot[]>([]);
  const [misses, setMisses] = useState(0);
  const playback = usePlayback();
  const busy = dig !== null && dig.outcome === null;
  const line = (template: Parameters<typeof t>[0], values: Blanks = {}) => fillText(t(template), values);

  const change = (field: keyof IslandSpot) => (value: number) => {
    setSpot({ ...spot, [field]: value });
    setDig(null);
    game.play("tick", 0, Math.abs(value), value > spot[field]);
  };

  const walkAndDig = async () => {
    const run = playback();
    const steps = Math.abs(spot.x) + Math.abs(spot.y);
    setDig({ spot, walked: 0, outcome: null, repeated: false });
    for (let step = 1; step <= steps; step += 1) {
      await run.tween(170, (progress) => setDig({ spot, walked: step - 1 + progress, outcome: null, repeated: false }));
      game.play("count", 0, step);
    }
    await run.wait(150);
    game.play("dig", 0);
    await run.wait(380);
    const outcome = islandOutcome(round, spot);
    const { fresh, repeated, roundDone } = game.settle(spot, outcome === "hit" ? islandWay(spot) : null);
    rewards.clearNews();
    if (outcome === "hit") rewards.claim({ round, move: spot });
    setDig({ spot, walked: steps, outcome, repeated });
    if (outcome !== "hit") {
      setHoles([...holes.slice(-5), spot]);
      setMisses(misses + 1);
      game.play("miss", 0);
    } else if (fresh) game.play("win", 0, roundDone);
    else game.play("happy", 0);
  };

  const whyMissed = (): string[] => {
    const [first, second] = landmarks;
    const { outcome } = dig!;
    if (outcome === "swapped") return [t(copy.swapped)];
    if (outcome === "wrong-side") return [t(copy.wrongSide)];
    if (clue === "halfway") {
      return [line(copy.halfway, {
        a: Math.abs(spot.x - first.x), b: Math.abs(spot.x - second.x), c: Math.abs(spot.y - first.y), d: Math.abs(spot.y - second.y)
      })];
    }
    if (clue === "mirror") {
      if (outcome === "off-row") return [t(copy.mirrorRow)];
      return [spot.x > 0 ? t(copy.mirrorSame) : line(copy.mirrorFar, { a: Math.abs(first.x), b: Math.abs(spot.x) })];
    }
    if (clue === "same-row") {
      if (outcome === "off-row") return [t(copy.rowOff)];
      return [spot.x === first.x ? t(copy.rowTotem) : line(copy.rowFar, { a: Math.abs(spot.x - first.x) })];
    }
    const [treasure] = treasures;
    return [
      ...(treasure.x > spot.x ? [t(copy.farRight)] : treasure.x < spot.x ? [t(copy.farLeft)] : []),
      ...(treasure.y > spot.y ? [t(copy.farUp)] : treasure.y < spot.y ? [t(copy.farDown)] : [])
    ];
  };

  const say: ReactNode[] = [];
  if (finale) say.push(t(copy.finale));
  else if (!dig) say.push(t(islandIntros[round]));
  else if (dig.outcome === "hit") say.push(t(dig.repeated ? copy.repeated : game.won ? islandWins[round] : copy.oneMore));
  else if (dig.outcome) {
    say.push(line(copy.dugAt, { x: signed(spot.x), y: signed(spot.y) }), ...whyMissed());
    if (misses > 1) say.push(t(islandHints[round]));
  }

  const spots = landmarks.map(spotText).join(", ");
  const sceneLabel = finale
    ? line(copy.sceneFinale, { spots: islandRounds.flatMap((each) => each.treasures).map(spotText).join(", ") })
    : [
      line(copy.scene, { left: signed(map.left), right: map.right, down: signed(map.down), up: map.up }),
      ...(clue === "shown" ? [line(copy.sceneX, treasures[0])] : []),
      ...(clue === "halfway" ? [line(copy.scenePalms, { spots })] : []),
      ...(clue === "mirror" ? [t(copy.sceneRiver)] : []),
      ...(clue === "mirror" || clue === "same-row" ? [line(copy.sceneTotem, { spots })] : [])
    ].join(" ");

  return (
    <GameFrame
      game={game}
      theme="island"
      title={copy.title}
      icon={<path d="M-12-2Q-12-11 0-11Q12-11 12-2V10H-12ZM-12-1H12M-2-1V4H2V-1" />}
      goal={t(finale ? copy.finaleGoal : islandGoals[round])}
      wayLabel={(way) => `(${way.split(",").map(Number).map(signed).join(", ")})`}
      scene={<IslandScene round={round} dig={dig} holes={holes} found={game.ways} finale={finale} label={sceneLabel} />}
      say={say}
      controls={<>
        <Stepper name="across" label={t(copy.across)} unit={t(spot.x < 0 ? copy.stepsLeft : copy.stepsRight)} value={spot.x} shown={signed(spot.x)} min={map.left} max={map.right} disabled={busy} less={t(copy.goLeft)} more={t(copy.goRight)} onChange={change("x")} />
        <Stepper name="up" label={t(map.down < 0 ? copy.up : copy.upOnly)} unit={t(spot.y < 0 ? copy.stepsDown : copy.stepsUp)} value={spot.y} shown={signed(spot.y)} min={map.down} max={map.up} disabled={busy} less={t(copy.goDown)} more={t(copy.goUp)} onChange={change("y")} />
      </>}
      go={{ label: copy.dig, detail: line(copy.spot, { x: signed(spot.x), y: signed(spot.y) }), disabled: busy, onGo: () => void walkAndDig() }}
      grownUps={[copy.about, rewardCopy.aboutIsland, copy.tip]}
      rewards={<RewardShelf rewards={rewards} />}
      describeMove={spotText}
    />
  );
}

function IslandBoard({ studentId }: { studentId: string | null }) {
  const game = useGame(rules, "stroll", studentId);
  const rewards = useRewards("adventure-island", studentId);
  return <IslandRoundView key={`${game.round}-${game.visit}`} game={game} rewards={rewards} />;
}

export function AdventureIslandGame() {
  const studentId = useStudentId();
  return <IslandBoard key={studentId ?? "guest"} studentId={studentId} />;
}
