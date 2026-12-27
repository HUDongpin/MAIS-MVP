import type { ReactNode } from "react";
import type { SpriteId } from "./kidPlayModel";

/** Hand-drawn SVG pieces for the play labs. Every sprite fills a 100 × 100 box. */

export const ink = "#2b2350";

/** Fill and outline pairs, indexed by the model's `tone`. */
export const tones: Array<[string, string]> = [
  ["#f5713c", "#c44a1a"],
  ["#36a3e6", "#1873b0"],
  ["#5bbd62", "#338a3c"],
  ["#9a6be0", "#6c3fb5"],
  ["#ffc233", "#cf8a00"]
];

const drawings: Record<SpriteId, ReactNode> = {
  apple: (
    <>
      <path d="M50 30C36 18 12 26 12 54c0 24 18 40 30 38 5-1 11-1 16 0 12 2 30-14 30-38 0-28-24-36-38-24Z" fill="#e5383b" stroke="#a81f28" strokeWidth="4" />
      <path d="M28 40c-6 5-8 13-6 21" fill="none" stroke="#ff9a94" strokeWidth="7" strokeLinecap="round" />
      <path d="M50 30c0-9 2-15 7-21" fill="none" stroke="#7a4a21" strokeWidth="6" strokeLinecap="round" />
      <path d="M57 19c8-11 22-11 28-6-5 11-17 15-28 6Z" fill="#6cbf4b" stroke="#3f8a2c" strokeWidth="3" />
    </>
  ),
  orange: (
    <>
      <circle cx="50" cy="55" r="38" fill="#ff9a2e" stroke="#d56a00" strokeWidth="4" />
      <path d="M26 46c3-8 9-13 16-15" fill="none" stroke="#ffd08f" strokeWidth="7" strokeLinecap="round" />
      <circle cx="60" cy="68" r="2.5" fill="#d56a00" /><circle cx="70" cy="56" r="2.5" fill="#d56a00" /><circle cx="48" cy="76" r="2.5" fill="#d56a00" />
      <path d="M50 20c6-14 24-15 32-9-5 13-20 18-32 9Z" fill="#6cbf4b" stroke="#3f8a2c" strokeWidth="3" />
      <circle cx="50" cy="20" r="4" fill="#3f8a2c" />
    </>
  ),
  poppy: (
    <>
      <path d="M50 56c2 16 0 28-4 40" fill="none" stroke="#3f9a45" strokeWidth="6" strokeLinecap="round" />
      <path d="M49 82c8-13 20-14 28-11-6 11-17 16-28 11Z" fill="#6cbf4b" />
      <path d="M50 56C22 60 12 38 20 18c12 0 22 8 30 20 8-12 18-20 30-20 8 20-2 42-30 38Z" fill="#ff8a1f" stroke="#d95f00" strokeWidth="4" strokeLinejoin="round" />
      <path d="M50 56C38 46 36 26 50 10c14 16 12 36 0 46Z" fill="#ffab3d" stroke="#d95f00" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="50" cy="49" r="7" fill="#ffe08a" />
    </>
  ),
  shell: (
    <>
      <path d="M50 90 12 48C10 24 30 12 50 12s40 12 38 36L50 90Z" fill="#ffb3c7" stroke="#d9668a" strokeWidth="4" strokeLinejoin="round" />
      <path d="M50 88V16M50 88 30 20M50 88 70 20M50 88 15 36M50 88 85 36" stroke="#d9668a" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M36 84h28l-6 10H42l-6-10Z" fill="#ffd4e0" stroke="#d9668a" strokeWidth="4" strokeLinejoin="round" />
    </>
  ),
  starfish: (
    <g transform="translate(4 -1) scale(.92)">
      <path d="M50 8c7 0 9 22 15 27s28 3 30 10-17 16-19 24 9 26 3 30-20-12-29-12-23 16-29 12 5-22 3-30S3 52 5 45s24-5 30-10S43 8 50 8Z" fill="#ffcf4a" stroke="#d99000" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="42" cy="48" r="4.5" fill={ink} /><circle cx="58" cy="48" r="4.5" fill={ink} />
      <path d="M43 59c4 5 10 5 14 0" fill="none" stroke={ink} strokeWidth="4" strokeLinecap="round" />
    </g>
  ),
  ladybug: (
    <>
      <path d="M40 18 32 6M60 18 68 6" stroke={ink} strokeWidth="4" strokeLinecap="round" />
      <circle cx="50" cy="26" r="16" fill={ink} />
      <circle cx="50" cy="59" r="35" fill="#f0453a" stroke="#ad1f1c" strokeWidth="4" />
      <path d="M50 25v68" stroke={ink} strokeWidth="4" />
      <circle cx="33" cy="48" r="7" fill={ink} /><circle cx="67" cy="48" r="7" fill={ink} /><circle cx="33" cy="72" r="7" fill={ink} /><circle cx="67" cy="72" r="7" fill={ink} />
      <circle cx="44" cy="22" r="4" fill="#fff" /><circle cx="56" cy="22" r="4" fill="#fff" />
    </>
  ),
  duck: (
    <>
      <path d="M14 58c12 4 20 0 28-4 14-6 44-6 50 10 2 16-16 28-40 28S12 78 14 58Z" fill="#ffd23f" stroke="#d99a00" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="66" cy="34" r="23" fill="#ffd23f" stroke="#d99a00" strokeWidth="4" />
      <path d="M44 54c8 3 36 3 44-2l2 12-50 4 4-14Z" fill="#ffd23f" />
      <path d="M85 33c9 0 13 3 13 7s-6 6-13 5V33Z" fill="#ff8a1f" stroke="#d95f00" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="72" cy="29" r="4.5" fill={ink} />
      <path d="M32 68c8 9 22 9 30 0" fill="none" stroke="#d99a00" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  acorn: (
    <>
      <path d="M22 44c0 28 14 44 28 52 14-8 28-24 28-52H22Z" fill="#d9964a" stroke="#96591c" strokeWidth="4" strokeLinejoin="round" />
      <path d="M12 44c0-20 18-30 38-30s38 10 38 30c0 5-76 5-76 0Z" fill="#8a5527" stroke="#5e3713" strokeWidth="4" strokeLinejoin="round" />
      <path d="M50 14c0-5 1-8 4-11" stroke="#5e3713" strokeWidth="6" strokeLinecap="round" />
      <path d="M34 56c0 9 3 17 7 23" fill="none" stroke="#f2c184" strokeWidth="6" strokeLinecap="round" />
      <path d="m28 34 8-8m6 10 8-8m6 8 8-8" stroke="#b97b45" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  fish: (
    <>
      <path d="M72 50 95 28c4 14 4 30 0 44L72 50Z" fill="#1f86c9" stroke="#125e91" strokeWidth="4" strokeLinejoin="round" />
      <path d="M6 50c10-22 28-30 44-28 14 1 26 12 32 28-6 16-18 27-32 28-16 2-34-6-44-28Z" fill="#45b4ee" stroke="#125e91" strokeWidth="4" />
      <path d="M44 24c6 14 6 38 0 52M60 28c5 12 5 32 0 44" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="6" strokeLinecap="round" />
      <circle cx="25" cy="44" r="7" fill="#fff" /><circle cx="24" cy="44" r="4" fill={ink} />
      <path d="M17 58c4 3 8 3 11 0" fill="none" stroke="#125e91" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  cookie: (
    <>
      <circle cx="50" cy="50" r="40" fill="#e3a857" stroke="#a86c21" strokeWidth="4" />
      <circle cx="36" cy="36" r="7" fill="#5b3418" /><circle cx="64" cy="32" r="6" fill="#5b3418" /><circle cx="70" cy="58" r="7" fill="#5b3418" />
      <circle cx="44" cy="62" r="7" fill="#5b3418" /><circle cx="26" cy="58" r="5" fill="#5b3418" /><circle cx="58" cy="78" r="5" fill="#5b3418" />
    </>
  ),
  leaf: (
    <>
      <path d="M14 84C6 40 34 10 88 12c4 50-24 82-68 74" fill="#7ccf5a" stroke="#3f8a2c" strokeWidth="4" strokeLinejoin="round" />
      <path d="M8 94c18-24 38-42 62-60M36 62l4-22M36 62l24 2M54 45l3-18M54 45l20 1" fill="none" stroke="#3f8a2c" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  pumpkin: (
    <>
      <path d="M50 28c-2-10 0-16 8-21" fill="none" stroke="#4b8a35" strokeWidth="9" strokeLinecap="round" />
      <ellipse cx="50" cy="60" rx="44" ry="34" fill="#ff8f2b" stroke="#c95b00" strokeWidth="4" />
      <path d="M50 27c-16 14-16 52 0 66M50 27c16 14 16 52 0 66M28 32c-14 16-14 42 0 56M72 32c14 16 14 42 0 56" fill="none" stroke="#c95b00" strokeWidth="3.5" />
    </>
  )
};

/** One sprite, placed inside a bigger drawing. */
export function SpriteAt({ sprite, x, y, size, faded = false }: { sprite: SpriteId; x: number; y: number; size: number; faded?: boolean }) {
  return (
    <svg x={x} y={y} width={size} height={size} viewBox="0 0 100 100" opacity={faded ? 0.32 : 1}>
      {drawings[sprite]}
    </svg>
  );
}

/** One sprite on its own. */
export function Sprite({ sprite, className }: { sprite: SpriteId; className?: string }) {
  return <svg viewBox="0 0 100 100" className={className} aria-hidden="true" focusable="false">{drawings[sprite]}</svg>;
}

export type BearMood = "ready" | "happy" | "thinking";

/** Sunny, a grizzly cub: the friend who asks every question. */
export function BearFigure({ mood = "ready" }: { mood?: BearMood }) {
  return (
    <>
      <circle cx="24" cy="24" r="14" fill="#a8703c" stroke="#6e431c" strokeWidth="4" /><circle cx="76" cy="24" r="14" fill="#a8703c" stroke="#6e431c" strokeWidth="4" />
      <circle cx="24" cy="25" r="6" fill="#f0c08c" /><circle cx="76" cy="25" r="6" fill="#f0c08c" />
      <ellipse cx="50" cy="52" rx="38" ry="36" fill="#b97f47" stroke="#6e431c" strokeWidth="4" />
      <ellipse cx="50" cy="65" rx="20" ry="16" fill="#f6d6ae" />
      <ellipse cx="50" cy="57" rx="7" ry="5" fill={ink} />
      {mood === "happy" ? (
        <>
          <path d="M28 47c3-6 10-6 13 0M59 47c3-6 10-6 13 0" fill="none" stroke={ink} strokeWidth="4.5" strokeLinecap="round" />
          <path d="M39 66c4 11 18 11 22 0Z" fill="#c8323a" stroke={ink} strokeWidth="3.5" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <circle cx={mood === "thinking" ? 37 : 34} cy={mood === "thinking" ? 43 : 46} r="5" fill={ink} />
          <circle cx={mood === "thinking" ? 69 : 66} cy={mood === "thinking" ? 43 : 46} r="5" fill={ink} />
          <path d={mood === "thinking" ? "M44 70h12" : "M42 68c4 6 12 6 16 0"} fill="none" stroke={ink} strokeWidth="4" strokeLinecap="round" />
        </>
      )}
      <circle cx="21" cy="60" r="5.5" fill="#ff9d7a" opacity=".75" /><circle cx="79" cy="60" r="5.5" fill="#ff9d7a" opacity=".75" />
    </>
  );
}

export function Bear({ mood, className }: { mood?: BearMood; className?: string }) {
  return <svg viewBox="0 0 100 94" className={className} aria-hidden="true" focusable="false"><BearFigure mood={mood} /></svg>;
}

export function Frog({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 90" className={className} aria-hidden="true" focusable="false">
      <ellipse cx="18" cy="76" rx="16" ry="9" fill="#3c9a46" /><ellipse cx="82" cy="76" rx="16" ry="9" fill="#3c9a46" />
      <ellipse cx="50" cy="56" rx="38" ry="29" fill="#66c85a" stroke="#2f7d38" strokeWidth="4" />
      <circle cx="30" cy="22" r="15" fill="#66c85a" stroke="#2f7d38" strokeWidth="4" /><circle cx="70" cy="22" r="15" fill="#66c85a" stroke="#2f7d38" strokeWidth="4" />
      <circle cx="30" cy="22" r="8" fill="#fff" /><circle cx="70" cy="22" r="8" fill="#fff" /><circle cx="31" cy="23" r="4.5" fill={ink} /><circle cx="69" cy="23" r="4.5" fill={ink} />
      <path d="M28 56c10 14 34 14 44 0" fill="none" stroke="#2f7d38" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

export function Star({ filled, className }: { filled: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true" focusable="false">
      <path d="m50 8 13 27 30 4-22 21 6 30-27-15-27 15 6-30L7 39l30-4L50 8Z" fill={filled ? "#ffc233" : "#ffffff"} fillOpacity={filled ? 1 : 0.7} stroke={filled ? "#cf8a00" : "#8fa6bd"} strokeWidth="6" strokeLinejoin="round" />
    </svg>
  );
}

export type SceneId = "meadow" | "orchard" | "beach" | "redwoods";

const tinyPoppy = (x: number, y: number) => (
  <g key={`${x}-${y}`}><path d={`M${x} ${y}v26`} stroke="#3f9a45" strokeWidth="4" /><circle cx={x} cy={y} r="9" fill="#ff8a1f" /><circle cx={x} cy={y} r="3.5" fill="#ffe08a" /></g>
);
const tree = (x: number, y: number) => (
  <g key={x}><rect x={x - 9} y={y} width="18" height="70" rx="6" fill="#96622f" /><circle cx={x} cy={y - 14} r="50" fill="#4fae55" />
    <circle cx={x - 22} cy={y - 24} r="8" fill="#ff9a2e" /><circle cx={x + 18} cy={y - 32} r="8" fill="#ff9a2e" /><circle cx={x + 4} cy={y + 4} r="8" fill="#ff9a2e" /></g>
);
const redwood = (x: number, height: number, shade: string) => (
  <g key={x}><rect x={x - 11} y={560 - height} width="22" height={height} fill="#a4512f" />
    <path d={`M${x} ${500 - height}l62 150h-34l44 110H${x - 72}l44-110h-34Z`} fill={shade} /></g>
);

/** The California backdrop behind a grade's games. Decorative only. */
export function Scene({ scene }: { scene: SceneId }) {
  const sky = { meadow: ["#bfe8ff", "#f2fbff"], orchard: ["#ffe6b3", "#fff8e6"], beach: ["#aee4f7", "#eafaff"], redwoods: ["#cfe9e4", "#f3fbf5"] }[scene];
  return (
    <svg viewBox="0 0 1200 600" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full" aria-hidden="true" focusable="false">
      <defs><linearGradient id={`kidplay-${scene}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={sky[0]} /><stop offset="1" stopColor={sky[1]} /></linearGradient></defs>
      <rect width="1200" height="600" fill={`url(#kidplay-${scene})`} />
      {scene === "redwoods" ? null : <circle cx="1090" cy="96" r="50" fill="#ffd84d" />}
      <g fill="#fff" opacity=".85"><ellipse cx="560" cy="80" rx="70" ry="22" /><ellipse cx="600" cy="64" rx="42" ry="24" /><ellipse cx="880" cy="140" rx="56" ry="17" /></g>
      {scene === "meadow" ? (
        <><path d="M0 470c200-90 420-70 620-20s400 30 580-50v200H0Z" fill="#bfe58f" /><path d="M0 530c260-60 520-40 760-10s320 0 440-30v110H0Z" fill="#8fd16a" />
          {[[60, 548], [150, 566], [1060, 540], [1140, 556], [980, 566]].map(([x, y]) => tinyPoppy(x, y))}</>
      ) : null}
      {scene === "orchard" ? (
        <><path d="M0 480c300-70 800-70 1200 0v120H0Z" fill="#d8e88a" />{[80, 1120].map((x) => tree(x, 470))}<path d="M0 545c300-40 800-40 1200 0v55H0Z" fill="#a9d66c" /></>
      ) : null}
      {scene === "beach" ? (
        <><rect y="450" width="1200" height="90" fill="#4bb8dd" /><path d="M0 470q50-18 100 0t100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="6" />
          <path d="M0 525c300-30 800-30 1200 0v75H0Z" fill="#ffe0a3" /><SpriteAt sprite="shell" x={60} y={542} size={40} /><SpriteAt sprite="starfish" x={1080} y={538} size={46} /></>
      ) : null}
      {scene === "redwoods" ? (
        <>{[[40, 330, "#7fb79a"], [200, 250, "#9ccab2"], [1000, 250, "#9ccab2"], [1160, 340, "#7fb79a"]].map(([x, height, shade]) => redwood(x as number, height as number, shade as string))}
          <path d="M0 540c300-40 800-40 1200 0v60H0Z" fill="#86c17c" /></>
      ) : null}
    </svg>
  );
}
