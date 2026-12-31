"use client";

import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { dolphinLeapRounds, type DolphinLeapFraction, type DolphinLeapOutcome } from "@/lib/dolphinLeap";
import styles from "./DolphinLeapGame.module.css";

export type DolphinLeapLanding = { jumps: number; parts: number; outcome: DolphinLeapOutcome };
export type DolphinLeapSceneHandle = {
  /** Resolves true when the dolphin lands, or false if the leap was cancelled. */
  leap: (jumps: number, parts: number, onHop: (hop: number) => void) => Promise<boolean>;
  splash: (place: number, big: boolean) => void;
  /** A fish leaps into the dolphin's mouth and is gone. `fishLeft` counts the ones still waiting. */
  eat: (fishLeft: number) => void;
  cancel: () => void;
};
type SceneProps = {
  round: number;
  parts: number;
  fishLeft: number;
  landing: DolphinLeapLanding | null;
  finale: boolean;
  label: string;
};

const svgNamespace = "http://www.w3.org/2000/svg";

export function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
export function hopMilliseconds(jumps: number) {
  return Math.max(170, Math.min(620, 3000 / jumps));
}

export function FishShape() {
  return (
    <>
      <path d="M-15 0C-9-12 9-13 17 0C9 13-9 12-15 0Z" />
      <path d="M-12 0L-25-10Q-21 0-25 10Z" />
      <circle cx="8" cy="-3" r="2.4" style={{ fill: "#0b3550", stroke: "none" }} />
    </>
  );
}

function SceneFraction({ x, y, value: [top, bottom], size = 20, color = "#fff" }: { x: number; y: number; value: DolphinLeapFraction; size?: number; color?: string }) {
  return (
    <g fill={color} fontWeight="800" fontSize={size} textAnchor="middle">
      <text x={x} y={y}>{top}</text>
      <path d={`M${x - size * 0.62} ${y + size * 0.24}h${size * 1.24}`} stroke={color} strokeWidth="2.5" />
      <text x={x} y={y + size * 1.13}>{bottom}</text>
    </g>
  );
}

export const DolphinLeapScene = forwardRef<DolphinLeapSceneHandle, SceneProps>(function DolphinLeapScene(
  { round, parts, fishLeft, landing, finale, label },
  ref
) {
  const svgRef = useRef<SVGSVGElement>(null);
  const dolphinRef = useRef<SVGGElement>(null);
  const trailRef = useRef<SVGGElement>(null);
  const splashRef = useRef<SVGGElement>(null);
  const mealRef = useRef<SVGGElement>(null);
  const runRef = useRef(0);
  const leapingRef = useRef(false);
  const [{ width, height }, setSize] = useState({ width: 800, height: 400 });

  const definition = dolphinLeapRounds[round];
  const wholes = finale ? 2 : definition.wholes;
  const narrow = width < 500;
  const lineY = height * (finale ? 0.3 : 0.47);
  const padding = narrow ? 34 : Math.max(76, (width - 1000) / 2 + 30);
  const xOf = useCallback((place: number) => padding + (place / wholes) * (width - 2 * padding), [padding, wholes, width]);
  const targetX = xOf(definition.target[0] / definition.target[1]);
  const fishY = height - (narrow ? 82 : 98);
  const restingPlace = finale || !landing ? 0 : landing.jumps / landing.parts;
  const jumpHeight = (jumpParts: number) => Math.min(lineY * 0.62, Math.max(16, ((xOf(1) - xOf(0)) / jumpParts) * 0.55));
  const arcPath = (hop: number, jumpParts: number) => {
    const from = xOf(hop / jumpParts);
    const to = xOf((hop + 1) / jumpParts);
    return `M${from} ${lineY - 4}Q${(from + to) / 2} ${lineY - 4 - 2 * jumpHeight(jumpParts)} ${to} ${lineY - 4}`;
  };
  const placeDolphin = useCallback((x: number, y: number, turn = 0) => {
    dolphinRef.current?.setAttribute("transform", `translate(${x} ${y}) rotate(${turn}) scale(${narrow ? 0.72 : 1})`);
  }, [narrow]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const measure = () => setSize((current) => {
      const next = { width: svg.clientWidth || 800, height: svg.clientHeight || 400 };
      return next.width === current.width && next.height === current.height ? current : next;
    });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(svg);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    if (!leapingRef.current) placeDolphin(xOf(restingPlace), lineY - 12);
  }, [lineY, placeDolphin, restingPlace, xOf]);

  // Each animation frame stops itself once a newer action has started.
  const animate = (run: number, milliseconds: number, draw: (progress: number) => void) => new Promise<boolean>((resolve) => {
    const startedAt = performance.now();
    const frame = (time: number) => {
      if (run !== runRef.current) return resolve(false);
      const progress = Math.min(1, Math.max(0, time - startedAt) / milliseconds);
      draw(progress);
      if (progress < 1) requestAnimationFrame(frame);
      else resolve(true);
    };
    requestAnimationFrame(frame);
  });
  const clearDrawings = () => {
    for (const layer of [trailRef, splashRef, mealRef]) layer.current?.replaceChildren();
  };

  useImperativeHandle(ref, () => ({
    async leap(jumps, jumpParts, onHop) {
      const run = ++runRef.current;
      clearDrawings();
      if (reducedMotion()) return true;
      leapingRef.current = true;
      const milliseconds = hopMilliseconds(jumps);
      const height = jumpHeight(jumpParts);
      for (let hop = 0; hop < jumps; hop += 1) {
        const from = xOf(hop / jumpParts);
        const to = xOf((hop + 1) / jumpParts);
        const landed = await animate(run, milliseconds, (progress) => placeDolphin(
          from + (to - from) * progress,
          lineY - 12 - 4 * height * progress * (1 - progress),
          (progress - 0.5) * Math.min(80, height * 1.3)
        ));
        if (!landed) return false;
        const arc = document.createElementNS(svgNamespace, "path");
        arc.setAttribute("d", arcPath(hop, jumpParts));
        trailRef.current?.append(arc);
        onHop(hop + 1);
      }
      trailRef.current?.replaceChildren();
      leapingRef.current = false;
      return true;
    },
    splash(place, big) {
      const layer = splashRef.current;
      if (!layer || reducedMotion()) return;
      const x = xOf(place);
      const count = big ? 16 : 9;
      const drops = Array.from({ length: count }, (_, index) => {
        const drop = document.createElementNS(svgNamespace, "circle");
        const speed = (big ? 95 : 60) * (0.6 + (0.4 * ((index * 7) % 5)) / 4);
        drop.setAttribute("fill", big && speed > 80 ? "var(--sun)" : "#fff");
        return { drop, speed, angle: -Math.PI * (0.12 + (0.76 * index) / (count - 1)) };
      });
      layer.replaceChildren(...drops.map(({ drop }) => drop));
      void animate(runRef.current, 650, (progress) => {
        for (const { drop, speed, angle } of drops) {
          drop.setAttribute("cx", String(x + Math.cos(angle) * speed * progress));
          drop.setAttribute("cy", String(lineY + Math.sin(angle) * speed * progress + 110 * progress * progress));
          drop.setAttribute("r", String((big ? 6 : 4) * (1 - progress * 0.6)));
        }
        if (progress === 1) layer.replaceChildren();
      });
    },
    eat(left) {
      const layer = mealRef.current;
      const fish = svgRef.current?.querySelector("[data-fish-shape]");
      if (!layer || !fish || reducedMotion()) return;
      const run = runRef.current;
      const scale = narrow ? 0.72 : 1;
      const fromY = fishY - 26 * left;
      const mouthX = targetX + 50 * scale;
      const mouthY = lineY - 12;
      const meal = fish.cloneNode(true) as SVGGElement;
      meal.removeAttribute("id");
      layer.replaceChildren(meal);
      void animate(run, 480, (progress) => {
        const rest = 1 - progress;
        const x = rest * rest * targetX + 2 * rest * progress * (mouthX + 46 * scale) + progress * progress * mouthX;
        const y = rest * rest * fromY + 2 * rest * progress * (mouthY - 70 * scale) + progress * progress * mouthY;
        meal.setAttribute("transform", `translate(${x} ${y}) rotate(${-80 + progress * 230}) scale(${1.15 - 0.6 * progress})`);
      }).then((swallowed) => {
        layer.replaceChildren();
        if (!swallowed) return;
        void animate(run, 320, (progress) => placeDolphin(
          targetX,
          lineY - 12 - 9 * Math.sin(progress * Math.PI),
          -13 * Math.sin(progress * Math.PI * 2)
        ));
      });
    },
    cancel() {
      runRef.current += 1;
      leapingRef.current = false;
      clearDrawings();
      placeDolphin(xOf(restingPlace), lineY - 12);
    }
  }));

  useEffect(() => () => { runRef.current += 1; }, []);

  const eaten = fishLeft === 0;
  const missedAt = landing && !finale && landing.outcome !== "hit" ? xOf(landing.jumps / landing.parts) : null;
  const dolphinTop = lineY - 12 - 38 * (narrow ? 0.72 : 1);

  return (
    <svg
      ref={svgRef}
      className={styles.sea}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={label}
      data-testid="dolphin-leap-scene"
      data-fish-left={finale ? 0 : fishLeft}
    >
      <defs>
        <linearGradient id="dolphin-leap-sky" x2="0" y2="1"><stop stopColor="var(--sky)" /><stop offset="1" stopColor="var(--sky2)" /></linearGradient>
        <linearGradient id="dolphin-leap-sea" x2="0" y2="1"><stop stopColor="var(--sea)" /><stop offset="1" stopColor="var(--sea2)" /></linearGradient>
        <g id="dolphin-leap-fish" data-fish-shape fill="var(--fish)"><FishShape /></g>
      </defs>
      <rect width={width} height={lineY + 2} fill="url(#dolphin-leap-sky)" />
      <circle cx={width * 0.84} cy={lineY * 0.42} r={lineY * 0.2} fill="var(--sun)" />
      <path d={`M${width * 0.06} ${lineY}Q${width * 0.13} ${lineY - 46} ${width * 0.19} ${lineY - 30}Q${width * 0.25} ${lineY - 72} ${width * 0.33} ${lineY}Z`} fill="var(--isle)" opacity=".75" />
      <path d={`M${width * 0.66} ${lineY}Q${width * 0.75} ${lineY - 34} ${width * 0.86} ${lineY}Z`} fill="var(--isle)" opacity=".5" />
      <rect y={lineY} width={width} height={height - lineY} fill="url(#dolphin-leap-sea)" />
      <path d={`M${width * 0.7} ${lineY}L${width * 0.55} ${height}H${width * 0.75}L${width * 0.78} ${lineY}Z`} fill="#fff" opacity=".07" />
      <path d={`M0 ${height}V${height - 14}Q${width * 0.2} ${height - 36} ${width * 0.45} ${height - 14}T${width} ${height - 20}V${height}Z`} fill="var(--sand)" />
      <path d={`M${width * 0.04} ${height - 16}v-34m0 18l-10-12m10 4l11-14M${width * 0.95} ${height - 16}v-28m0 14l-10-11m10 4l9-12`} stroke="var(--go)" strokeWidth="6" strokeLinecap="round" fill="none" opacity=".8" />

      <path d={`M${xOf(0)} ${lineY}H${xOf(wholes)}`} stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      {finale ? null : Array.from({ length: parts * wholes + 1 }, (_, mark) => mark % parts ? (
        <path key={mark} d={`M${xOf(mark / parts)} ${lineY - 10}v20`} stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      ) : null)}
      {Array.from({ length: wholes + 1 }, (_, whole) => (
        <g key={whole}>
          <circle cx={xOf(whole)} cy={lineY} r="9" fill="var(--go)" stroke="#fff" strokeWidth="3" />
          <text x={xOf(whole)} y={lineY + 33} textAnchor="middle" fill="#fff" fontSize="22" fontWeight="800">{whole}</text>
        </g>
      ))}

      {finale ? [...dolphinLeapRounds]
        .sort((a, b) => a.target[0] / a.target[1] - b.target[0] / b.target[1])
        .map(({ target }, index) => {
          const x = xOf(target[0] / target[1]);
          const y = lineY + 30 + (index % 3) * ((height - lineY - 112) / 2);
          return (
            <g key={target.join("/")}>
              <path d={`M${x} ${lineY}V${y}`} stroke="#fff" strokeWidth="2" strokeDasharray="3 5" opacity=".7" />
              <circle cx={x} cy={y} r="6" fill="var(--fish)" stroke="#fff" strokeWidth="2" />
              <SceneFraction x={x} y={y + 25} value={target} size={15} />
            </g>
          );
        }) : (
        <>
          <path d={`M${targetX} ${lineY + 6}V${eaten ? fishY + 8 : fishY - 16 - 26 * (fishLeft - 1)}`} stroke="#fff" strokeWidth="2.5" strokeDasharray="4 6" />
          {Array.from({ length: fishLeft }, (_, index) => (
            <use key={index} href="#dolphin-leap-fish" data-testid="dolphin-leap-fish" transform={`translate(${targetX} ${fishY - 26 * index}) scale(1.15)`} />
          ))}
          {definition.mystery && !eaten
            ? <text x={targetX} y={fishY + 40} textAnchor="middle" fill="#fff" fontSize="28" fontWeight="800">?</text>
            : <SceneFraction x={targetX} y={fishY + 32} value={definition.target} />}
        </>
      )}

      <g fill="none" stroke="var(--ink)" strokeWidth="3" strokeDasharray="2 7" strokeLinecap="round">
        {landing && !finale ? Array.from({ length: landing.jumps }, (_, hop) => <path key={hop} d={arcPath(hop, landing.parts)} />) : null}
        <g ref={trailRef} />
      </g>
      <g ref={splashRef} />
      <g ref={mealRef} />
      <g ref={dolphinRef} data-testid="dolphin-leap-dolphin">
        <path d="M-40 6L-63-7Q-55 5-60 21Q-48 17-35 11Z" fill="var(--body)" />
        <path d="M-4-20Q-11-37-27-38Q-19-27-23-12Z" fill="var(--body)" />
        <path d="M-46 8C-32-13-8-26 18-19C30-16 36-10 40-4L55-1Q59 4 52 6L36 8C18 17-16 15-46 8Z" fill="var(--body)" />
        <path d="M52 6L36 8C18 17-16 15-34 10C-10 10 12 8 28 2Q40 5 52 6Z" fill="var(--belly)" />
        <path d="M4 8Q-2 24-17 27Q-14 15-10 7Z" fill="var(--body)" stroke="var(--sea2)" strokeOpacity=".35" />
        <circle cx="27" cy="-6" r="3.2" fill="#0b2237" />
        <circle cx="28" cy="-7" r="1.1" fill="#fff" />
      </g>
      {/* A bubble over the dolphin stays at the true landing spot, clear of the fish and the whole numbers. */}
      {landing && missedAt !== null ? (
        <g data-testid="dolphin-leap-landing" transform={`translate(${missedAt} ${dolphinTop})`}>
          <path d="M-12-56h24q8 0 8 8v32q0 8-8 8h-6l-6 7-6-7h-6q-8 0-8-8v-32q0-8 8-8Z" fill="var(--card)" stroke="var(--ink)" strokeWidth="1.5" />
          <SceneFraction x={0} y={-36} value={[landing.jumps, landing.parts]} size={18} color="var(--ink)" />
        </g>
      ) : null}
      <path d={`M0 ${lineY + 9}q${width / 8} -7 ${width / 4} 0t${width / 4} 0t${width / 4} 0t${width / 4} 0v7H0Z`} fill="var(--sea)" opacity=".5" pointerEvents="none" />
    </svg>
  );
});
