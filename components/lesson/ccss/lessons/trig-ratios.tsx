"use client";

import { useState } from "react";
import { MathCheck } from "@/components/lesson/ccss/MathCheck";
import { Figure } from "@/components/lesson/ccss/Figure";
import { approxText, equalsText } from "@/components/lesson/ccss/lessonMath";

const ACCENT = "var(--band-high)";
const r2 = (n: number) => Math.round(n * 100) / 100;

export default function Lesson() {
  const [angle, setAngle] = useState(37);
  const rad = (angle * Math.PI) / 180;
  const sin = Math.sin(rad), cos = Math.cos(rad), tan = Math.tan(rad);
  // Draw the triangle with the chosen angle: right angle at (30, 140), θ at the right end of the base.
  const k = Math.min(150 / cos, 110 / sin);
  const adj = r2(k * cos), opp = r2(k * sin);
  const comp = 90 - angle;

  return (
    <div className="prose-lesson max-w-none">
      <p>
        In a right triangle the ratios of sides depend <em>only on the angle</em>,
        not the size — because all right triangles with that angle are similar. Those
        fixed ratios are <strong>sine, cosine, and tangent</strong>. SOH-CAH-TOA
        names them.
      </p>

      <Figure caption="For angle θ: sin = opp/hyp, cos = adj/hyp, tan = opp/adj — the same for any similar right triangle.">
        <div className="flex flex-col items-center gap-6">
          <svg className="mx-auto h-auto max-w-full" width={240} height={170} viewBox="0 0 240 170" role="img" aria-label="right triangle trig ratios">
            <polygon points={`30,140 ${30 + adj},140 30,${r2(140 - opp)}`} fill={ACCENT} fillOpacity={0.12} stroke={ACCENT} strokeWidth={2.5} />
            <rect x={30} y={128} width={12} height={12} fill="none" stroke="var(--ink-soft)" strokeWidth={1.5} />
            <text x={36 + adj} y={138} fontSize={12} fill="var(--band-upper)">θ = {angle}°</text>
            <text x={30 + adj / 2} y={158} textAnchor="middle" fontSize={11} fill="var(--ink-faint)">adjacent</text>
            <text x={18} y={140 - opp / 2} textAnchor="middle" fontSize={11} fill="var(--ink-faint)" transform={`rotate(-90 18 ${140 - opp / 2})`}>opposite</text>
            <text x={38 + adj / 2} y={134 - opp / 2} fontSize={11} fill="var(--ink-faint)">hyp</text>
          </svg>

          <div className="grid grid-cols-3 gap-3 text-center font-mono">
            <Cell label="sin θ" value={approxText(sin, 2)} />
            <Cell label="cos θ" value={approxText(cos, 2)} />
            <Cell label="tan θ" value={approxText(tan, 2)} />
          </div>

          <div className="rounded-xl bg-[var(--surface-2)] px-6 py-2 text-center text-sm">
            Complementary angle: sin({angle}°) = cos({comp}°) <strong style={{ color: ACCENT }}>{equalsText(sin, 2)}</strong>
          </div>

          <Slider label="angle θ" value={angle} onChange={setAngle} />
        </div>
      </Figure>

      <h2>Ratios from similarity</h2>
      <p>
        Scale a right triangle up or down and every side scales together, so
        opp/hyp is unchanged — that&apos;s why sin θ {equalsText(sin, 2)} is a property of the{" "}
        <em>angle</em>. Notice sin θ = cos(90° − θ): the opposite side for θ is the
        adjacent side for its complement. That&apos;s the origin of the name
        "co-sine" (complement&apos;s sine).
      </p>

      <MathCheck>
        <p>
          Because all right triangles sharing an acute angle are{" "}
          <strong>similar</strong>, the side ratios are fixed, <em>defining</em>{" "}
          sine, cosine, and tangent (G-SRT.6). The{" "}
          <strong>complementary-angle relationship</strong>{" "}sin θ = cos(90° − θ)
          (G-SRT.7) follows directly from swapping which leg is "opposite."
        </p>
      </MathCheck>
    </div>
  );
}

function Cell({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-[var(--surface-2)] px-3 py-2">
      <div className="text-[10px] uppercase text-[var(--ink-faint)]">{label}</div>
      <div className="text-xl font-black" style={{ color: ACCENT }}>{value}</div>
    </div>
  );
}

function Slider({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-faint)]">{label}: <span style={{ color: ACCENT }}>{value}°</span></span>
      <input type="range" min={15} max={75} step={1} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-56" style={{ accentColor: ACCENT }} aria-label={label} />
    </div>
  );
}
