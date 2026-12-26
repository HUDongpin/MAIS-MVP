"use client";

import { useState } from "react";
import { MathCheck } from "@/components/lesson/ccss/MathCheck";
import { Figure } from "@/components/lesson/ccss/Figure";

const UNIT = 26;
type Bar = { name: string; color: string; len: number };

/** One true sentence about three strips already sorted by length, ties included. */
export function orderSentence(sorted: readonly { name: string; len: number }[]): string {
  const [low, mid, high] = sorted;
  if (low.len === high.len) return `All three strips are the same length: ${low.len} ${low.len === 1 ? "unit" : "units"}.`;
  if (low.len === mid.len) return `The ${low.name} and ${mid.name} strips are the same length, and the ${high.name} strip is longer than both — so the ${high.name} strip is the longest of all.`;
  if (mid.len === high.len) return `The ${mid.name} and ${high.name} strips are the same length, and both are longer than the ${low.name} strip — so the ${low.name} strip is the shortest of all.`;
  return `The ${high.name} strip is longer than the ${mid.name}, and the ${mid.name} is longer than the ${low.name} — so the ${high.name} strip is the longest of all.`;
}

/** The rank label of a strip; strips that tie for a place share its label. */
export function rankLabel(sorted: readonly { len: number }[], rank: number): string {
  const { len } = sorted[rank];
  if (sorted[0].len === sorted[2].len) return "same";
  return len === sorted[0].len ? "shortest" : len === sorted[2].len ? "longest" : "middle";
}

export default function Lesson() {
  const [bars, setBars] = useState<Bar[]>([
    { name: "red", color: "var(--band-early)", len: 5 },
    { name: "blue", color: "var(--band-middle)", len: 8 },
    { name: "green", color: "var(--band-high)", len: 3 },
  ]);

  const sorted = [...bars].sort((a, b) => a.len - b.len);
  const setLen = (i: number, len: number) => setBars((prev) => prev.map((b, j) => (j === i ? { ...b, len } : b)));

  return (
    <div className="prose-lesson max-w-none">
      <p>
        To measure length, lay down <strong>same-size units</strong>{" "}end to end
        and count them. To put objects in order, compare their lengths — shortest
        to longest.
      </p>

      <Figure caption="Each strip is made of unit tiles. Count the tiles to measure; the lengths are stacked shortest to longest.">
        <div className="flex flex-col items-center gap-6">
          <div className="flex w-full flex-col gap-3">
            {sorted.map((bar, rank) => (
              <div key={bar.name} className="flex items-center gap-3">
                <span className="w-16 shrink-0 text-right text-xs font-bold uppercase text-[var(--ink-faint)]">
                  {rankLabel(sorted, rank)}
                </span>
                <div className="flex gap-0.5">
                  {Array.from({ length: bar.len }, (_, i) => (
                    <div key={i} className="rounded-sm border border-white/50" style={{ width: UNIT, height: 24, background: bar.color }} />
                  ))}
                </div>
                <span className="text-sm font-bold" style={{ color: bar.color }}>{bar.len} {bar.len === 1 ? "unit" : "units"}</span>
              </div>
            ))}
          </div>

          <p className="m-0 max-w-md text-center text-[15px] font-semibold text-[var(--ink-soft)]">
            {orderSentence(sorted)}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-6">
            {bars.map((bar, i) => (
              <div key={bar.name} className="flex flex-col items-center gap-1">
                <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: bar.color }}>{bar.name}: {bar.len}</span>
                <input type="range" min={1} max={10} value={bar.len} onChange={(e) => setLen(i, Number(e.target.value))} className="w-32" style={{ accentColor: bar.color }} aria-label={`${bar.name} length`} />
              </div>
            ))}
          </div>
        </div>
      </Figure>

      <h2>Same units, laid end to end</h2>
      <p>
        The tiles must all be the <strong>same size</strong>{" "}and have no gaps.
        Then the number of tiles is the length. Longer strips need more tiles.
      </p>

      <MathCheck>
        <p>
          A length can be given as a <strong>whole number of same-size units</strong>{" "}
          laid end to end with no gaps or overlaps (1.MD.A.2). To{" "}
          <strong>order three objects</strong>{" "}by length you compare them — and if
          one strip is longer than a second, and the second is longer than a
          third, then the first is longer than the third too (1.MD.A.1). That last step is comparing lengths{" "}
          <em>indirectly</em>.
        </p>
      </MathCheck>
    </div>
  );
}
