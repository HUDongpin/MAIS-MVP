"use client";

import { useState, type ReactNode } from "react";
import { useSettings } from "@/components/providers/AppProviders";
import {
  isVirusBeams, resolveVirusBeams, virusAfter, virusMaxAmount, virusRounds, virusSize, virusWay,
  type VirusOperation, type VirusResult, type VirusStep
} from "@/lib/practiceGames/virusBlaster";
import { Choices, GameFrame, Stepper } from "./kit/GameFrame";
import type { GameRules } from "./kit/gameProgress";
import styles from "./kit/gameKit.module.css";
import { fillText, type Blanks } from "./kit/gameText";
import { useGame, usePlayback, useSceneSize, useStudentId, type Game } from "./kit/useGame";
import { virusCopy as copy, virusGoals, virusHints, virusIntros } from "./practiceGameCopy";

const rules: GameRules<VirusStep[]> = { id: "virus-blaster", ways: virusRounds.map(({ ways }) => ways), isMove: isVirusBeams };

const signs: Record<VirusOperation, string> = { "+": "+", "-": "−", x: "×", "/": "÷" };
const stepText = ({ operation, amount }: VirusStep) => `${signs[operation]} ${amount}`;
const openingBeam: VirusStep = { operation: "+", amount: 1 };
/** More cells than this would only be a blur. The number still tells the truth. */
const mostCells = 72;

type Blast = {
  size: number;
  /** While a ÷ beam works, the cells stand in this many equal groups. */
  groups: number;
  beam: boolean;
  bounced: boolean;
  result: VirusResult | null;
  repeated: boolean;
};

function Eyes({ happy }: { happy: boolean }) {
  return happy
    ? <path d="M-15 0q6-9 12 0M3 0q6-9 12 0" fill="none" stroke="#1c3a10" strokeWidth="3.500" strokeLinecap="round" />
    : <><circle cx="-9" r="8" fill="#fff" /><circle cx="9" r="8" fill="#fff" /><circle cx="-7" cy="1" r="3.500" fill="#1c3a10" /><circle cx="7" cy="1" r="3.500" fill="#1c3a10" /></>;
}

function VirusScene({ round, blast, caught, finale, label }: { round: number; blast: Blast; caught: boolean; finale: boolean; label: string }) {
  const { ref, width, height } = useSceneSize();
  const { growth } = virusRounds[round];
  const small = width < 560;
  const bench = height - 42;

  // How it grew, written as a chain: the start is unknown until the answer is checked.
  const check = blast.result?.check != null ? [blast.result.sizes.at(-1)!] : null;
  let broken: number | null = null;
  for (const step of check ? growth : []) {
    const next = virusAfter(check!.at(-1)!, step);
    if (next === null) {
      // Cells can't be cut, and a box that says 2.5 shows why.
      if (step.operation === "/") broken = Math.round((check!.at(-1)! / step.amount) * 100) / 100;
      break;
    }
    check!.push(next);
  }
  const grownAgain = check && check.length > growth.length ? check.at(-1)! : null;
  const boxes = growth.map((_, index) => check?.[index] ?? (index ? broken ?? "" : "?"));
  const boxWidth = small ? 48 : 64;
  const gap = small ? 58 : 84;
  const chainWidth = boxWidth * (growth.length + 1) + gap * growth.length;
  const chainX = (width - chainWidth) / 2;
  const wrongAgain = grownAgain !== null && grownAgain !== virusSize(round);

  const centerX = small ? width * 0.6 : width * 0.54;
  const centerY = (72 + bench) / 2 + 12;
  const room = Math.min((bench - 92) / 2, width * 0.24) - 8;
  const shown = Math.min(mostCells, blast.size);
  const spacing = Math.min(13, room / Math.sqrt(Math.max(virusSize(round), shown, 12)));
  const body = Math.max(26, spacing * Math.sqrt(shown) + 9);
  const total = Math.min(mostCells, Math.max(virusSize(round), blast.size));
  const cell = (index: number) => {
    const groups = blast.groups;
    const inGroup = Math.floor(index / groups);
    const group = index % groups;
    const away = groups > 1 ? room * 0.72 : 0;
    const around = (group / groups) * 2 * Math.PI - Math.PI / 2;
    const distance = spacing * Math.sqrt(inGroup + 0.5) * (groups > 1 ? 0.8 : 1);
    return {
      x: centerX + Math.cos(around) * away * 1.25 + Math.cos(inGroup * 2.4) * distance,
      y: centerY + Math.sin(around) * away + Math.sin(inGroup * 2.4) * distance
    };
  };
  const bot = { x: small ? 44 : width * 0.17, y: bench - 34 };

  return (
    <svg ref={ref} className={styles.scene} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} data-testid="virus-scene" data-size={blast.size}>
      <rect width={width} height={height} fill="var(--wall)" />
      <rect y={bench} width={width} height={height - bench} fill="var(--bench)" /><rect y={bench} width={width} height="7" fill="var(--bench2)" />
      {small ? null : (
        <g transform={`translate(${width * 0.9} ${bench})`}>
          <path d="M-22 0L-9-40V-62H9V-40L22 0Z" fill="#fff" opacity=".6" stroke="var(--bench2)" strokeWidth="3" strokeLinejoin="round" /><path d="M-18-3L-11-25H11L18-3Z" fill="var(--go)" opacity=".75" />
        </g>
      )}

      {finale ? virusRounds.map(({ start }, index) => {
        const x = (width / 6) * (index + 0.5);
        const jar = Math.min(1, width / 6 / 104);
        return (
          <g key={index} transform={`translate(${x} ${bench}) scale(${jar})`}>
            <rect x="-40" y="-118" width="80" height="116" rx="16" fill="#fff" opacity=".55" stroke="var(--bench2)" strokeWidth="4" /><rect x="-34" y="-132" width="68" height="17" rx="6" fill="var(--go)" />
            <circle cy="-44" r="28" fill="var(--germ)" stroke="var(--germ2)" strokeWidth="3" /><g transform="translate(0 -50)"><Eyes happy /></g>
            <text y="-88" textAnchor="middle" fill="#0f3a34" fontSize="24">{start}</text>
          </g>
        );
      }) : (
        <>
          <g fontSize={small ? 17 : 22} textAnchor="middle">
            {growth.map((step, index) => {
              const from = chainX + index * (boxWidth + gap) + boxWidth;
              return (
                <g key={index}>
                  <path d={`M${from + 5} 44H${from + gap - 7}m-7-6l7 6l-7 6`} fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                  <text x={from + gap / 2} y="32" fill="var(--ink)">{stepText(step)}</text>
                </g>
              );
            })}
            {[...boxes, virusSize(round)].map((value, index, all) => {
              const last = index === all.length - 1;
              const wrong = last && wrongAgain;
              return (
                <g key={index} transform={`translate(${chainX + index * (boxWidth + gap)} 22)`}>
                  <rect width={boxWidth} height="42" rx="12" fill="var(--card)" stroke={check && !last && index < check.length ? "var(--go)" : "var(--dial)"} strokeWidth="3" />
                  <text x={boxWidth / 2} y="29" fill="var(--ink)" textDecoration={wrong ? "line-through" : undefined}>{value}</text>
                  {wrong ? <text x={boxWidth / 2} y="62" fill="var(--go)">{grownAgain}</text> : null}
                </g>
              );
            })}
          </g>

          {caught ? <><rect x={centerX - body - 24} y={centerY - body - 40} width={2 * body + 48} height={bench - centerY + body + 38} rx="22" fill="#fff" opacity=".5" stroke="var(--bench2)" strokeWidth="4" /><rect x={centerX - body - 14} y={centerY - body - 56} width={2 * body + 28} height="18" rx="7" fill="var(--go)" /></> : null}
          {blast.groups === 1 ? (
            <g transform={`translate(${centerX} ${centerY})`} className={styles.glide}>
              {Array.from({ length: 12 }, (_, index) => (
                <g key={index} transform={`rotate(${index * 30 + 15})`}><path d={`M${body - 3} 0H${body + 9}`} stroke="var(--germ2)" strokeWidth="5" strokeLinecap="round" /><circle cx={body + 10} r="4.500" fill="var(--germ2)" /></g>
              ))}
              <circle r={body} fill="var(--germ)" fillOpacity=".45" stroke="var(--germ2)" strokeWidth="3" />
            </g>
          ) : null}
          {Array.from({ length: total }, (_, index) => {
            const { x, y } = cell(index);
            return (
              <circle key={index} className={styles.glide} r={Math.max(3, spacing * 0.72)} fill="var(--germ)" stroke="var(--germ2)" strokeWidth="1.5"
                style={{ transform: index < shown ? `translate(${x}px, ${y}px)` : `translate(${x}px, ${y - 60}px) scale(.2)`, opacity: index < shown ? 1 : 0 }} />
            );
          })}
          {blast.groups === 1 ? <g transform={`translate(${centerX} ${centerY - body + 4})`}><Eyes happy={caught || blast.bounced} /></g> : null}
          <g transform={`translate(${Math.min(width - 34, centerX + body + 40)} ${centerY + body * 0.5})`}>
            <rect x="-27" y="-19" width="54" height="37" rx="12" fill="var(--card)" stroke="var(--germ2)" strokeWidth="2.5" /><text y="8" textAnchor="middle" fill="var(--ink)" fontSize="23" data-testid="virus-size">{blast.size}</text>
          </g>

          {blast.beam ? <path d={blast.bounced ? `M${bot.x + 30} ${bot.y - 12}L${centerX - body - 8} ${centerY}L${centerX - body - 70} ${centerY - 74}` : `M${bot.x + 30} ${bot.y - 12}L${centerX - body} ${centerY}`} fill="none" stroke="var(--go)" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="14 9" /> : null}
          <g transform={`translate(${bot.x} ${bot.y}) scale(${small ? 0.8 : 1.1})`}>
            <rect x="-24" y="8" width="48" height="24" rx="10" fill="var(--bot2)" /><path d="M-13 32h26" stroke="#1d3a78" strokeWidth="6" strokeLinecap="round" />
            <rect x="-28" y="-30" width="56" height="40" rx="18" fill="var(--bot)" stroke="var(--bot2)" strokeWidth="3" /><rect x="-20" y="-22" width="40" height="23" rx="11" fill="#12305e" />
            <circle cx="-8" cy="-11" r="3.500" fill="#7ff0ff" /><circle cx="8" cy="-11" r="3.500" fill="#7ff0ff" /><path d="M0-30v-9" stroke="var(--bot2)" strokeWidth="3" /><circle cy="-41" r="4" fill="var(--go)" />
          </g>
        </>
      )}
    </svg>
  );
}

function VirusRoundView({ game }: { game: Game<VirusStep[]> }) {
  const { t } = useSettings();
  const { round, finale } = game;
  const { growth } = virusRounds[round];
  const virus = virusSize(round);
  const resting: Blast = { size: virus, groups: 1, beam: false, bounced: false, result: null, repeated: false };
  const [beams, setBeams] = useState<VirusStep[]>(() => growth.map(() => openingBeam));
  const [blast, setBlast] = useState<Blast>(resting);
  const [firing, setFiring] = useState(false);
  const [misses, setMisses] = useState(0);
  const playback = usePlayback();
  const line = (template: Parameters<typeof t>[0], values: Blanks = {}) => fillText(t(template), values);
  const plan = (steps: readonly VirusStep[]) => (steps.length === 1 ? stepText(steps[0]) : line(copy.then, { first: stepText(steps[0]), second: stepText(steps[1]) }));

  const change = (index: number, part: Partial<VirusStep>) => {
    const next = beams.map((beam, at) => (at === index ? { ...beam, ...part } : beam));
    setBeams(next);
    setBlast(resting);
    game.play("tick", 0, next[index].amount - 1, next[index].amount >= beams[index].amount);
  };

  const fire = async () => {
    const run = playback();
    const result = resolveVirusBeams(round, beams);
    setFiring(true);
    let state = resting;
    const show = (part: Partial<Blast>) => setBlast(state = { ...state, ...part });
    show({});
    await run.wait(200);
    for (const [index, { operation, amount }] of beams.entries()) {
      if (index > result.sizes.length) break;
      game.play("beam", 0);
      const size = result.sizes[index];
      if (size === undefined) {
        show({ beam: true, bounced: true });
        game.play("bounce", 0.15);
        await run.wait(700);
        show({ beam: false });
        break;
      }
      show({ beam: true });
      await run.wait(330);
      if (operation === "/" && amount > 1) {
        show({ groups: amount, beam: false });
        game.play("count", 0, amount);
        await run.wait(800);
      }
      show({ size, groups: 1, beam: false });
      game.play("gulp", 0);
      await run.wait(650);
    }
    const { fresh, repeated, roundDone } = game.settle(beams, result.outcome === "hit" ? virusWay(beams) : null);
    show({ result, repeated });
    setFiring(false);
    if (result.outcome !== "hit") {
      setMisses(misses + 1);
      game.play("miss", 0);
    } else if (fresh) game.play("win", 0, roundDone);
    else game.play("happy", 0);
  };

  const sum = (start: number, steps: readonly VirusStep[], sizes: readonly number[]) =>
    steps.slice(0, sizes.length).map((step, index) => `${index ? sizes[index - 1] : start} ${stepText(step)} = ${sizes[index]}`).join(", ");

  const say: ReactNode[] = [];
  const { result } = blast;
  if (finale) say.push(t(copy.finale));
  else if (!result) say.push(firing ? null : t(virusIntros[round]));
  else {
    const { outcome, sizes, check } = result;
    const size = sizes.at(-1) ?? virus;
    if (outcome === "cannot-split" || outcome === "too-many") {
      if (sizes.length) say.push(line(copy.sumSoFar, { line: sum(virus, beams, sizes) }));
      say.push(line(outcome === "cannot-split" ? copy.cannotSplit : copy.tooMany, { size, amount: beams[sizes.length].amount }));
    } else {
      const grown: number[] = [];
      for (const step of growth) {
        const next = virusAfter(grown.at(-1) ?? size, step);
        if (next === null) break;
        grown.push(next);
      }
      say.push(line(copy.reached, { line: sum(virus, beams, sizes), size }));
      if (outcome === "wrong-size" && grown.length < growth.length) {
        say.push(line(copy.cannotGrow, { size: grown.at(-1) ?? size, amount: growth[grown.length].amount }));
      } else if (outcome === "wrong-size") say.push(line(copy.checkWrong, { check: sum(size, growth, grown), virus }));
      else if (outcome === "lucky") say.push(t(copy.lucky));
      else if (blast.repeated) say.push(t(copy.repeated));
      else say.push(line(copy.checkRight, { check: sum(size, growth, grown) }), ...(game.won ? [] : [t(copy.oneMore)]));
    }
    if (outcome !== "hit" && outcome !== "lucky" && misses > 1) say.push(t(virusHints[round]));
  }

  const names: Record<VirusOperation, string> = { "+": t(copy.add), "-": t(copy.subtract), x: t(copy.multiply), "/": t(copy.divide) };
  const growthText = [t(copy.unknownStart), ...growth.map(stepText), `= ${virus}`].join(" ");

  return (
    <GameFrame
      game={game}
      theme="virus"
      title={copy.title}
      icon={<><circle r="8" /><path d="M0-8V-14M0 8V14M-8 0H-14M8 0H14M-5.700-5.700L-10-10M5.700 5.700L10 10M5.700-5.700L10-10M-5.700 5.700L-10 10" /></>}
      goal={t(finale ? copy.finaleGoal : virusGoals[round])}
      wayLabel={(way) => way.split(" ").map((step) => `${signs[step[0] as VirusOperation]} ${step.slice(1)}`).join(", ")}
      scene={<VirusScene round={round} blast={blast} caught={result?.outcome === "hit"} finale={finale} label={finale ? t(copy.sceneFinale) : line(copy.scene, { size: blast.size, growth: growthText })} />}
      say={say}
      controls={beams.map((beam, index) => (
        <Stepper
          key={index}
          name={`amount-${index + 1}`}
          label={t(beams.length === 1 ? copy.beam : index ? copy.secondBeam : copy.firstBeam)}
          value={beam.amount}
          shown={stepText(beam)}
          min={1}
          max={virusMaxAmount}
          disabled={firing}
          less={t(copy.less)}
          more={t(copy.more)}
          onChange={(amount) => change(index, { amount })}
        >
          <Choices
            label={t(beams.length === 1 ? copy.beam : index ? copy.secondBeam : copy.firstBeam)}
            value={beam.operation}
            disabled={firing}
            options={(["+", "-", "x", "/"] as const).map((value) => ({ value, label: signs[value], name: names[value] }))}
            onChange={(operation) => change(index, { operation })}
          />
        </Stepper>
      ))}
      go={{ label: copy.blast, detail: plan(beams), disabled: firing, onGo: () => void fire() }}
      grownUps={[copy.about, copy.tip]}
      describeMove={plan}
    />
  );
}

function VirusBoard({ studentId }: { studentId: string | null }) {
  const game = useGame(rules, "stroll", studentId);
  return <VirusRoundView key={`${game.round}-${game.visit}`} game={game} />;
}

export function MathVirusBlasterGame() {
  const studentId = useStudentId();
  return <VirusBoard key={studentId ?? "guest"} studentId={studentId} />;
}
